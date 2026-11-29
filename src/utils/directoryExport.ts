import {
  BulkZipVolumeResult,
  collectExportEntries,
  DirectExportError,
  exportBulkZipAutoSafe,
  ExportOptions,
  generateProcessingCSV,
  isDirectDirectoryPickerSupported,
} from './exporter';
import { sanitizeBaseName } from './imageHelpers';
import { getProcessedBlob } from './storage';
import { ExportFolderStructure, StudioImageItem } from '../types/studio';

interface FsPermissionDescriptor {
  mode?: 'read' | 'readwrite';
}

export interface PersistedDirectoryHandle {
  name: string;
  queryPermission?: (desc?: FsPermissionDescriptor) => Promise<PermissionState>;
  requestPermission?: (desc?: FsPermissionDescriptor) => Promise<PermissionState>;
  getDirectoryHandle: (
    name: string,
    options?: { create?: boolean }
  ) => Promise<PersistedDirectoryHandle>;
  getFileHandle: (
    name: string,
    options?: { create?: boolean }
  ) => Promise<{
    createWritable: () => Promise<{
      write: (data: Blob | Uint8Array | string) => Promise<void>;
      close: () => Promise<void>;
    }>;
  }>;
}

const FS_DB_NAME = 'alluracart_fs_handles_v1';
const FS_STORE = 'handles';
const EXPORT_DIR_KEY = 'saved_export_directory';

function openHandleDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(FS_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(FS_STORE)) {
        db.createObjectStore(FS_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveDirectoryHandle(handle: PersistedDirectoryHandle): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  const db = await openHandleDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(FS_STORE, 'readwrite');
    tx.objectStore(FS_STORE).put(handle, EXPORT_DIR_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadSavedDirectoryHandle(): Promise<PersistedDirectoryHandle | null> {
  if (typeof indexedDB === 'undefined') return null;
  try {
    const db = await openHandleDb();
    return await new Promise<PersistedDirectoryHandle | null>((resolve, reject) => {
      const tx = db.transaction(FS_STORE, 'readonly');
      const req = tx.objectStore(FS_STORE).get(EXPORT_DIR_KEY);
      req.onsuccess = () => resolve((req.result as PersistedDirectoryHandle) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function clearSavedDirectoryHandle(): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    const db = await openHandleDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(FS_STORE, 'readwrite');
      tx.objectStore(FS_STORE).delete(EXPORT_DIR_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore cleanup failures
  }
}

export async function verifyDirectoryPermission(
  handle: PersistedDirectoryHandle,
  requestIfPrompt = false
): Promise<boolean> {
  try {
    if (handle.queryPermission) {
      const current = await handle.queryPermission({ mode: 'readwrite' });
      if (current === 'granted') return true;
      if (current === 'denied') return false;
    }
    if (requestIfPrompt && handle.requestPermission) {
      const asked = await handle.requestPermission({ mode: 'readwrite' });
      return asked === 'granted';
    }
    return false;
  } catch {
    return false;
  }
}

export function isOpfsSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.storage !== 'undefined' &&
    typeof navigator.storage.getDirectory === 'function'
  );
}

const OPFS_STAGE_DIR = 'alluracart_export_stage';

export async function stageBlobInOpfs(fileName: string, blob: Blob): Promise<boolean> {
  if (!isOpfsSupported()) return false;
  try {
    const root = await navigator.storage.getDirectory();
    const stageDir = await root.getDirectoryHandle(OPFS_STAGE_DIR, { create: true });
    const fileHandle = await stageDir.getFileHandle(fileName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(blob);
    await writable.close();
    return true;
  } catch {
    return false;
  }
}

export async function cleanupOpfsStage(): Promise<void> {
  if (!isOpfsSupported()) return;
  try {
    const root = await navigator.storage.getDirectory();
    await root.removeEntry(OPFS_STAGE_DIR, { recursive: true });
  } catch {
    // stage may not exist
  }
}

function makeUniqueName(name: string, used: Set<string>): string {
  if (!used.has(name)) {
    used.add(name);
    return name;
  }
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : '';
  let n = 2;
  while (used.has(`${base}_${n}${ext}`)) {
    n++;
  }
  const unique = `${base}_${n}${ext}`;
  used.add(unique);
  return unique;
}

async function writeToPickedRoot(
  pickedRoot: PersistedDirectoryHandle,
  allItems: StudioImageItem[],
  opts: ExportOptions,
  onProgress?: (percent: number, stage: string, written: number, total: number) => void,
  abortSignal?: AbortSignal
): Promise<{
  writtenCount: number;
  missingCount: number;
  folderName: string;
  canceled: boolean;
}> {
  const matchedEntries = collectExportEntries(allItems, opts);
  if (matchedEntries.length === 0) {
    throw new Error('No processed outputs match the selected export filter.');
  }

  const exportRoot = await pickedRoot.getDirectoryHandle('ALLURACART_EXPORT', { create: true });
  const folderMode: ExportFolderStructure = opts.folderStructure || 'by-platform';
  const includeQcCopies = opts.includeQcFolderCopies ?? false;

  const subDirHandles: Record<string, PersistedDirectoryHandle> = {};
  const getSubDir = async (name: string): Promise<PersistedDirectoryHandle> => {
    if (!subDirHandles[name]) {
      subDirHandles[name] = await exportRoot.getDirectoryHandle(name, { create: true });
    }
    return subDirHandles[name];
  };

  const usedNamesByFolder: Record<string, Set<string>> = {};
  let writtenCount = 0;
  let missingCount = 0;
  const total = matchedEntries.length;

  for (let i = 0; i < total; i++) {
    if (abortSignal?.aborted) {
      return {
        writtenCount,
        missingCount,
        folderName: `${pickedRoot.name}/ALLURACART_EXPORT`,
        canceled: true,
      };
    }

    const entry = matchedEntries[i];
    const expectedMime =
      entry.format === 'png'
        ? 'image/png'
        : entry.format === 'webp'
        ? 'image/webp'
        : entry.format === 'avif'
        ? 'image/avif'
        : 'image/jpeg';

    const blob = await getProcessedBlob(entry.storageKey, expectedMime);
    if (!blob || blob.size === 0) {
      missingCount++;
      continue;
    }

    const folderKey =
      folderMode === 'by-file'
        ? sanitizeBaseName(entry.item.fileName)
        : entry.platformFolder || 'WEBSITE';

    usedNamesByFolder[folderKey] = usedNamesByFolder[folderKey] || new Set();
    const uniqueName = makeUniqueName(entry.outputFileName, usedNamesByFolder[folderKey]);

    const targetDir = await getSubDir(folderKey);
    const fileHandle = await targetDir.getFileHandle(uniqueName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(blob);
    await writable.close();

    if (includeQcCopies) {
      const qcKey = entry.qcStatus;
      const qcTrack = `QC:${qcKey}`;
      usedNamesByFolder[qcTrack] = usedNamesByFolder[qcTrack] || new Set();
      const qcName = makeUniqueName(entry.outputFileName, usedNamesByFolder[qcTrack]);
      const qcDir = await getSubDir(qcKey);
      const qcHandle = await qcDir.getFileHandle(qcName, { create: true });
      const qcWritable = await qcHandle.createWritable();
      await qcWritable.write(blob);
      await qcWritable.close();
    }

    writtenCount++;
    if (onProgress && (i % 5 === 0 || i === total - 1)) {
      onProgress(
        Math.round(((i + 1) / total) * 100),
        `Streaming ${writtenCount} / ${total} files directly to ${pickedRoot.name}/ALLURACART_EXPORT`,
        writtenCount,
        total
      );
    }

    if ((i + 1) % 25 === 0) {
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  const csvText = generateProcessingCSV(allItems);
  const csvHandle = await exportRoot.getFileHandle('alluracart_processing_report.csv', {
    create: true,
  });
  const csvWritable = await csvHandle.createWritable();
  await csvWritable.write(new Blob([csvText], { type: 'text/csv;charset=utf-8;' }));
  await csvWritable.close();

  return {
    writtenCount,
    missingCount,
    folderName: `${pickedRoot.name}/ALLURACART_EXPORT`,
    canceled: false,
  };
}

export type DirectoryOrFallbackResult =
  | {
      mode: 'direct-folder';
      writtenCount: number;
      missingCount: number;
      folderName: string;
      canceled: boolean;
      reusedSavedHandle: boolean;
    }
  | {
      mode: 'zip-fallback';
      reason: string;
      volumes: BulkZipVolumeResult[];
      isMultiVolume: boolean;
    };

export async function exportWithSavedDirectoryOrZipFallback(
  allItems: StudioImageItem[],
  opts: ExportOptions,
  options: {
    preferSavedHandle?: boolean;
    onProgress?: (percent: number, stage: string) => void;
    abortSignal?: AbortSignal;
  } = {}
): Promise<DirectoryOrFallbackResult> {
  const { preferSavedHandle = true, onProgress, abortSignal } = options;

  if (isDirectDirectoryPickerSupported()) {
    try {
      let handle: PersistedDirectoryHandle | null = null;
      let reusedSavedHandle = false;

      if (preferSavedHandle) {
        const saved = await loadSavedDirectoryHandle();
        if (saved && (await verifyDirectoryPermission(saved, true))) {
          handle = saved;
          reusedSavedHandle = true;
        }
      }

      if (!handle) {
        const picker = (
          window as unknown as {
            showDirectoryPicker: (cfg?: { mode?: 'read' | 'readwrite' }) => Promise<PersistedDirectoryHandle>;
          }
        ).showDirectoryPicker;
        handle = await picker({ mode: 'readwrite' });
        await saveDirectoryHandle(handle);
      }

      const directRes = await writeToPickedRoot(
        handle,
        allItems,
        opts,
        (pct, stage) => onProgress?.(pct, stage),
        abortSignal
      );

      return {
        mode: 'direct-folder',
        ...directRes,
        reusedSavedHandle,
      };
    } catch (err) {
      const name = err instanceof DOMException ? err.name : err instanceof Error ? err.name : '';
      if (name === 'AbortError') {
        throw new DirectExportError('USER_CANCELLED', 'Folder selection cancelled.');
      }
      if (name !== 'SecurityError' && name !== 'NotAllowedError') {
        throw err;
      }
      // Fall through cleanly to chunked ZIP fallback when iframe blocks directory picker
      onProgress?.(4, 'Directory picker restricted in preview iframe — switching to Safe Chunked ZIP…');
    }
  } else {
    onProgress?.(4, 'Folder picker unavailable — switching to Safe Chunked ZIP…');
  }

  await stageBlobInOpfs('export_manifest.json', new Blob([JSON.stringify({ ts: Date.now() })])).catch(
    () => false
  );
  const zipRes = await exportBulkZipAutoSafe(allItems, opts, onProgress);
  await cleanupOpfsStage();

  return {
    mode: 'zip-fallback',
    reason: isDirectDirectoryPickerSupported()
      ? 'Directory picker was restricted inside embedded frame; automatically saved as chunked ZIP archive.'
      : 'Browser does not support showDirectoryPicker; automatically saved as chunked ZIP archive.',
    volumes: zipRes.volumes,
    isMultiVolume: zipRes.isMultiVolume,
  };
}
