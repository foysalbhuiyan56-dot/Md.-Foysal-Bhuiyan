import {
  BackgroundPreset,
  BatchRecoveryCheckpoint,
  BrandProfile,
  CustomDimensionPreset,
  DesignApprovalRecord,
  DesignTemplate,
  EmployeeActivityEntry,
  EmployeeRole,
  ProcessingConfig,
  ProcessingJobLog,
  QCRequirements,
  RolePermissions,
  StudioImageItem,
  StudioProjectRecord,
  UILanguage,
} from '../types/studio';

const DB_NAME = 'alluracart_image_studio_v1';
const DB_VERSION = 1;

const STORE_ORIGINALS = 'originals';
const STORE_PROCESSED = 'processed';
const STORE_STATE = 'project_state';

interface StoredBinaryRecord {
  buffer: ArrayBuffer;
  type: string;
}

// Lightweight fallback cache for recent items
const memoryProcessedCache = new Map<string, StoredBinaryRecord>();

export interface PersistedWorkspacePayload {
  items: Array<
    Omit<StudioImageItem, 'thumbUrl' | 'processed'> & {
      thumbDataUrl?: string;
      processed:
        | (Omit<NonNullable<StudioImageItem['processed']>, 'previewThumbUrl'> & {
            previewThumbDataUrl?: string;
          })
        | null;
    }
  >;
  brands: BrandProfile[];
  activeBrandId: string;
  customTemplates: DesignTemplate[];
  activeTemplateId: string | null;
  config: ProcessingConfig;
  qcRequirements: QCRequirements;
  updatedAt: number;
  // Extended Allura Ventures Studio – Bulk 2000 state
  language?: UILanguage;
  currentRole?: EmployeeRole;
  actorName?: string;
  rolePermissions?: Record<EmployeeRole, RolePermissions>;
  customDimensions?: CustomDimensionPreset[];
  customBackgrounds?: BackgroundPreset[];
  favoriteTemplateIds?: string[];
  approvedTemplateIds?: string[];
  approvalRecords?: DesignApprovalRecord[];
  projects?: StudioProjectRecord[];
  activeProjectId?: string | null;
  processingHistory?: ProcessingJobLog[];
  activityLog?: EmployeeActivityEntry[];
  totalDownloadsCount?: number;
  syncWebhookUrl?: string;
  lastSyncAt?: number | null;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_ORIGINALS)) {
        db.createObjectStore(STORE_ORIGINALS);
      }
      if (!db.objectStoreNames.contains(STORE_PROCESSED)) {
        db.createObjectStore(STORE_PROCESSED);
      }
      if (!db.objectStoreNames.contains(STORE_STATE)) {
        db.createObjectStore(STORE_STATE);
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onclose = () => {
        dbPromise = null;
      };
      resolve(db);
    };
    req.onerror = () => {
      dbPromise = null;
      reject(req.error);
    };
  });
  return dbPromise;
}

async function withStore<T>(
  storeName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    const req = fn(store);
    let result: T;
    req.onsuccess = () => {
      result = req.result;
      if (mode === 'readonly') {
        resolve(result);
      }
    };
    req.onerror = () => reject(req.error);
    if (mode === 'readwrite') {
      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
    }
  });
}

async function toStoredRecord(blob: Blob): Promise<StoredBinaryRecord> {
  const buffer = await blob.arrayBuffer();
  return {
    buffer,
    type: blob.type || 'application/octet-stream',
  };
}

function recordToBlob(raw: unknown, fallbackMime = 'image/webp'): Blob | undefined {
  if (!raw) return undefined;
  if (raw instanceof Blob) {
    return raw;
  }
  if (
    typeof raw === 'object' &&
    raw !== null &&
    'buffer' in raw &&
    (raw as StoredBinaryRecord).buffer instanceof ArrayBuffer
  ) {
    const rec = raw as StoredBinaryRecord;
    return new Blob([rec.buffer], { type: rec.type || fallbackMime });
  }
  if (raw instanceof ArrayBuffer) {
    return new Blob([raw], { type: fallbackMime });
  }
  if (ArrayBuffer.isView(raw)) {
    const copy = new Uint8Array(raw.byteLength);
    copy.set(new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength));
    return new Blob([copy.buffer], {
      type: fallbackMime,
    });
  }
  return undefined;
}

export async function saveOriginalBlob(id: string, blob: Blob): Promise<void> {
  const record = await toStoredRecord(blob);
  await withStore(STORE_ORIGINALS, 'readwrite', (store) => store.put(record, id));
}

export async function saveOriginalBlobsBatch(
  items: Array<{ id: string; blob: Blob }>
): Promise<void> {
  if (items.length === 0) return;
  const prepared = await Promise.all(
    items.map(async (entry) => ({
      id: entry.id,
      record: await toStoredRecord(entry.blob),
    }))
  );
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_ORIGINALS, 'readwrite');
    const store = tx.objectStore(STORE_ORIGINALS);
    prepared.forEach((p) => store.put(p.record, p.id));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
  });
}

export async function getOriginalBlob(id: string): Promise<Blob | undefined> {
  const raw = await withStore<unknown>(STORE_ORIGINALS, 'readonly', (store) => store.get(id));
  return recordToBlob(raw);
}

export async function deleteOriginalBlob(id: string): Promise<void> {
  await withStore(STORE_ORIGINALS, 'readwrite', (store) => store.delete(id));
}

export async function saveProcessedBlob(id: string, blob: Blob): Promise<void> {
  const record = await toStoredRecord(blob);
  if (record.buffer.byteLength <= 2 * 1024 * 1024) {
    memoryProcessedCache.set(id, record);
    if (memoryProcessedCache.size > 30) {
      const oldestKey = memoryProcessedCache.keys().next().value;
      if (oldestKey !== undefined) memoryProcessedCache.delete(oldestKey);
    }
  }
  await withStore(STORE_PROCESSED, 'readwrite', (store) => store.put(record, id));
}

export async function saveProcessedBlobsBatch(
  entries: Array<{ id: string; blob: Blob }>
): Promise<void> {
  if (entries.length === 0) return;
  const prepared = await Promise.all(
    entries.map(async (entry) => ({
      id: entry.id,
      record: await toStoredRecord(entry.blob),
    }))
  );
  for (const p of prepared) {
    if (p.record.buffer.byteLength <= 2 * 1024 * 1024) {
      memoryProcessedCache.set(p.id, p.record);
      if (memoryProcessedCache.size > 30) {
        const oldestKey = memoryProcessedCache.keys().next().value;
        if (oldestKey !== undefined) memoryProcessedCache.delete(oldestKey);
      }
    }
  }
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PROCESSED, 'readwrite');
    const store = tx.objectStore(STORE_PROCESSED);
    prepared.forEach((p) => store.put(p.record, p.id));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
  });
}

export async function getProcessedBlob(
  id: string,
  expectedMime = 'image/webp'
): Promise<Blob | undefined> {
  const cached = memoryProcessedCache.get(id);
  if (cached) {
    return new Blob([cached.buffer], { type: cached.type || expectedMime });
  }
  const raw = await withStore<unknown>(STORE_PROCESSED, 'readonly', (store) => store.get(id));
  return recordToBlob(raw, expectedMime);
}

function recordToUint8Array(raw: unknown): Uint8Array | undefined {
  if (!raw) return undefined;
  if (
    typeof raw === 'object' &&
    raw !== null &&
    'buffer' in raw &&
    (raw as StoredBinaryRecord).buffer instanceof ArrayBuffer
  ) {
    return new Uint8Array((raw as StoredBinaryRecord).buffer);
  }
  if (raw instanceof ArrayBuffer) {
    return new Uint8Array(raw);
  }
  if (ArrayBuffer.isView(raw)) {
    return new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
  }
  return undefined;
}

export async function getProcessedBytesBatch(
  ids: string[]
): Promise<Map<string, Uint8Array>> {
  const out = new Map<string, Uint8Array>();
  if (ids.length === 0) return out;

  const missingIds: string[] = [];
  for (const id of ids) {
    const cached = memoryProcessedCache.get(id);
    if (cached) {
      out.set(id, new Uint8Array(cached.buffer));
    } else {
      missingIds.push(id);
    }
  }
  if (missingIds.length === 0) return out;

  const db = await openDB();
  const pendingBlobs: Array<{ id: string; blob: Blob }> = [];

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PROCESSED, 'readonly');
    const store = tx.objectStore(STORE_PROCESSED);
    let settled = false;

    for (const id of missingIds) {
      const req = store.get(id);
      req.onsuccess = () => {
        const raw = req.result;
        if (raw instanceof Blob) {
          pendingBlobs.push({ id, blob: raw });
        } else {
          const u8 = recordToUint8Array(raw);
          if (u8 && u8.byteLength > 0) out.set(id, u8);
        }
      };
    }

    tx.oncomplete = () => {
      if (!settled) {
        settled = true;
        resolve();
      }
    };
    tx.onerror = () => {
      if (!settled) {
        settled = true;
        reject(tx.error);
      }
    };
    tx.onabort = () => {
      if (!settled) {
        settled = true;
        reject(tx.error || new Error('IndexedDB batch read aborted'));
      }
    };
  });

  if (pendingBlobs.length > 0) {
    const converted = await Promise.all(
      pendingBlobs.map(async (p) => ({
        id: p.id,
        bytes: new Uint8Array(await p.blob.arrayBuffer()),
      }))
    );
    for (const c of converted) {
      if (c.bytes.byteLength > 0) out.set(c.id, c.bytes);
    }
  }

  return out;
}

export async function deleteProcessedBlob(id: string): Promise<void> {
  memoryProcessedCache.delete(id);
  await withStore(STORE_PROCESSED, 'readwrite', (store) => store.delete(id));
}

export async function deleteProcessedVariantsForItem(
  itemId: string,
  storageKeys: string[] = []
): Promise<void> {
  const keysToDelete = Array.from(new Set([itemId, ...storageKeys]));
  keysToDelete.forEach((k) => memoryProcessedCache.delete(k));
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PROCESSED, 'readwrite');
    const store = tx.objectStore(STORE_PROCESSED);
    keysToDelete.forEach((k) => store.delete(k));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function resolveWorkspaceKey(scopeUserId?: string): string {
  return scopeUserId ? `workspace_${scopeUserId}` : 'workspace';
}

export async function saveWorkspaceState(
  payload: PersistedWorkspacePayload,
  scopeUserId?: string
): Promise<void> {
  const key = resolveWorkspaceKey(scopeUserId);
  await withStore(STORE_STATE, 'readwrite', (store) => store.put(payload, key));
}

export async function loadWorkspaceState(
  scopeUserId?: string,
  fallbackLegacyForSuperAdmin = false
): Promise<PersistedWorkspacePayload | undefined> {
  const key = resolveWorkspaceKey(scopeUserId);
  const scoped = await withStore<PersistedWorkspacePayload | undefined>(
    STORE_STATE,
    'readonly',
    (store) => store.get(key)
  );
  if (scoped || !fallbackLegacyForSuperAdmin || key === 'workspace') {
    return scoped;
  }
  return withStore<PersistedWorkspacePayload | undefined>(STORE_STATE, 'readonly', (store) =>
    store.get('workspace')
  );
}

export async function clearAllStudioData(): Promise<void> {
  memoryProcessedCache.clear();
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_ORIGINALS, STORE_PROCESSED, STORE_STATE], 'readwrite');
    tx.objectStore(STORE_ORIGINALS).clear();
    tx.objectStore(STORE_PROCESSED).clear();
    tx.objectStore(STORE_STATE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getStorageEstimate(): Promise<{ usageMB: number; quotaMB: number } | null> {
  if (!navigator.storage || !navigator.storage.estimate) return null;
  try {
    const est = await navigator.storage.estimate();
    return {
      usageMB: Math.round(((est.usage || 0) / (1024 * 1024)) * 10) / 10,
      quotaMB: Math.round(((est.quota || 0) / (1024 * 1024)) * 10) / 10,
    };
  } catch {
    return null;
  }
}

const CHECKPOINT_STORAGE_KEY = 'allura_batch_checkpoint_v1';

function resolveCheckpointKey(scopeUserId?: string): string {
  return scopeUserId ? `${CHECKPOINT_STORAGE_KEY}_${scopeUserId}` : CHECKPOINT_STORAGE_KEY;
}

export function saveBatchCheckpoint(checkpoint: BatchRecoveryCheckpoint, scopeUserId?: string): void {
  try {
    localStorage.setItem(resolveCheckpointKey(scopeUserId), JSON.stringify(checkpoint));
  } catch {
    // Fallback gracefully if localStorage quota is temporarily full
  }
}

export function loadBatchCheckpoint(scopeUserId?: string): BatchRecoveryCheckpoint | null {
  try {
    const raw = localStorage.getItem(resolveCheckpointKey(scopeUserId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BatchRecoveryCheckpoint;
    if (!parsed || !Array.isArray(parsed.targetIds)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearBatchCheckpoint(scopeUserId?: string): void {
  try {
    localStorage.removeItem(resolveCheckpointKey(scopeUserId));
  } catch {
    // ignore
  }
}

