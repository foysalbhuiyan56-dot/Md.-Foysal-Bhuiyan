import JSZip from 'jszip';
import {
  BrandProfile,
  DeviceTargetType,
  ExportFolderStructure,
  OutputFormat,
  PlatformCategory,
  ProcessedVariantOutput,
  QCStatus,
  StudioImageItem,
} from '../types/studio';
import { sanitizeBaseName } from './imageHelpers';
import { getProcessedBlob, getProcessedBytesBatch } from './storage';
import { formatCustomExportFilename } from './variationEngine';

export type ExportScope =
  | 'all'
  | 'selected'
  | 'pass'
  | 'warning'
  | 'fail'
  | 'by-platform'
  | 'by-brand'
  | 'by-format';

export type ExportNamingMode = 'default' | 'brand-category-serial' | 'custom-prefix' | 'original';

export interface ExportOptions {
  scope: ExportScope;
  filterPlatform?: PlatformCategory;
  filterBrandId?: string;
  filterFormat?: OutputFormat;
  filterCategory?: string;
  filterDeviceType?: DeviceTargetType | 'ALL';
  filterTemplateId?: string;
  namingMode?: ExportNamingMode;
  customPrefix?: string;
  brands: BrandProfile[];
  folderStructure?: ExportFolderStructure;
  includeQcFolderCopies?: boolean;
  sliceStart?: number;
  sliceEnd?: number;
  partLabel?: string;
}

export interface ExportableEntry {
  item: StudioImageItem;
  variant: ProcessedVariantOutput | null;
  storageKey: string;
  outputFileName: string;
  width: number;
  height: number;
  ratioLabel: string;
  format: OutputFormat;
  fileSize: number;
  qualityUsed: number;
  platformFolder: PlatformCategory;
  brandId: string;
  presetName: string;
  categoryName?: string;
  deviceType?: DeviceTargetType;
  qcStatus: QCStatus;
}

export function getEffectiveQCStatus(item: StudioImageItem): QCStatus {
  if (item.manualQcStatus) return item.manualQcStatus;
  if (item.qc) return item.qc.overallStatus;
  return 'FAIL';
}

export function getVariantEffectiveQCStatus(
  item: StudioImageItem,
  variant: ProcessedVariantOutput
): QCStatus {
  if (variant.manualQcStatus) return variant.manualQcStatus;
  if (item.manualQcStatus) return item.manualQcStatus;
  if (variant.qc) return variant.qc.overallStatus;
  return 'FAIL';
}

export function collectExportEntries(
  items: StudioImageItem[],
  opts: ExportOptions
): ExportableEntry[] {
  const entries: ExportableEntry[] = [];
  let serialCounter = 1;

  for (const item of items) {
    if (opts.scope === 'selected' && !item.selected) continue;

    const variants =
      item.processedVariants && item.processedVariants.length > 0
        ? item.processedVariants
        : item.processed
        ? [
            {
              ...item.processed,
              presetId: 'primary',
              presetName: 'Primary Output',
              storageKey: item.id,
              qc: item.qc,
              manualQcStatus: item.manualQcStatus,
            } as ProcessedVariantOutput,
          ]
        : [];

    for (const v of variants) {
      const qcStatus = getVariantEffectiveQCStatus(item, v);
      if (opts.scope === 'pass' && qcStatus !== 'PASS') continue;
      if (opts.scope === 'warning' && qcStatus !== 'WARNING') continue;
      if (opts.scope === 'fail' && qcStatus !== 'FAIL') continue;
      if (opts.scope === 'by-platform' && v.platformFolder !== opts.filterPlatform) continue;
      if (opts.scope === 'by-brand' && v.brandId !== opts.filterBrandId) continue;
      if (opts.scope === 'by-format' && v.format !== opts.filterFormat) continue;
      if (
        opts.filterCategory &&
        opts.filterCategory !== 'ALL' &&
        (v.categoryName || v.presetName) !== opts.filterCategory
      ) {
        continue;
      }
      if (
        opts.filterDeviceType &&
        opts.filterDeviceType !== 'ALL' &&
        v.deviceType !== opts.filterDeviceType
      ) {
        continue;
      }
      if (
        opts.filterTemplateId &&
        opts.filterTemplateId !== 'ALL' &&
        v.templateId !== opts.filterTemplateId
      ) {
        continue;
      }

      let finalFileName = v.outputFileName;
      if (opts.namingMode && opts.namingMode !== 'default') {
        const brandName =
          opts.brands.find((b) => b.id === v.brandId)?.name || 'AlluraCart';
        finalFileName = formatCustomExportFilename({
          pattern: opts.namingMode,
          prefix: opts.customPrefix || 'Allura',
          brandName,
          categoryName: v.categoryName || v.presetName || 'Design',
          serial: serialCounter,
          originalName: item.fileName,
          ext: v.format,
          templateId: v.templateId,
        });
      }
      serialCounter++;

      entries.push({
        item,
        variant: v,
        storageKey: v.storageKey || item.id,
        outputFileName: finalFileName,
        width: v.width,
        height: v.height,
        ratioLabel: v.ratioLabel,
        format: v.format,
        fileSize: v.fileSize,
        qualityUsed: v.qualityUsed,
        platformFolder: v.platformFolder,
        brandId: v.brandId,
        presetName: v.presetName || 'Output',
        categoryName: v.categoryName,
        deviceType: v.deviceType,
        qcStatus,
      });
    }
  }

  return entries;
}

export function filterItemsForExport(
  items: StudioImageItem[],
  opts: ExportOptions
): StudioImageItem[] {
  const processedOnly = items.filter(
    (i) => i.processed !== null || (i.processedVariants && i.processedVariants.length > 0)
  );
  switch (opts.scope) {
    case 'all':
      return processedOnly;
    case 'selected':
      return processedOnly.filter((i) => i.selected);
    case 'pass':
      return processedOnly.filter((i) => getEffectiveQCStatus(i) === 'PASS');
    case 'warning':
      return processedOnly.filter((i) => getEffectiveQCStatus(i) === 'WARNING');
    case 'fail':
      return processedOnly.filter((i) => getEffectiveQCStatus(i) === 'FAIL');
    case 'by-platform':
      return processedOnly.filter(
        (i) =>
          i.processed?.platformFolder === opts.filterPlatform ||
          i.processedVariants?.some((v) => v.platformFolder === opts.filterPlatform)
      );
    case 'by-brand':
      return processedOnly.filter((i) => i.processed?.brandId === opts.filterBrandId);
    case 'by-format':
      return processedOnly.filter((i) => i.processed?.format === opts.filterFormat);
  }
}

function escapeCsvCell(val: string | number | null | undefined): string {
  const str = val === null || val === undefined ? '' : String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateProcessingCSV(items: StudioImageItem[]): string {
  const headers = [
    'Original filename',
    'Preset / Placement',
    'Output filename',
    'Width',
    'Height',
    'Ratio',
    'Format',
    'File size (bytes)',
    'Quality settings',
    'QC status',
    'Duplicate approval',
    'Error messages',
  ];

  const rows: string[] = [];

  for (const item of items) {
    const variants =
      item.processedVariants && item.processedVariants.length > 0
        ? item.processedVariants
        : null;

    if (variants) {
      for (const v of variants) {
        rows.push(
          [
            escapeCsvCell(item.fileName),
            escapeCsvCell(v.presetName),
            escapeCsvCell(v.outputFileName),
            escapeCsvCell(v.width),
            escapeCsvCell(v.height),
            escapeCsvCell(v.ratioLabel),
            escapeCsvCell(v.format.toUpperCase()),
            escapeCsvCell(v.fileSize),
            escapeCsvCell(`${v.qualityUsed}%`),
            escapeCsvCell(getVariantEffectiveQCStatus(item, v)),
            escapeCsvCell(item.duplicateApproval),
            escapeCsvCell(item.errorMessage || ''),
          ].join(',')
        );
      }
    } else {
      const p = item.processed;
      const qcStatus = p
        ? getEffectiveQCStatus(item)
        : item.duplicateApproval === 'rejected'
        ? 'SKIPPED_DUPLICATE'
        : item.status === 'error'
        ? 'FAIL'
        : 'PENDING';
      rows.push(
        [
          escapeCsvCell(item.fileName),
          escapeCsvCell(p ? 'Primary Output' : '—'),
          escapeCsvCell(p?.outputFileName || ''),
          escapeCsvCell(p?.width ?? item.width),
          escapeCsvCell(p?.height ?? item.height),
          escapeCsvCell(p?.ratioLabel ?? item.aspectRatioLabel),
          escapeCsvCell(p?.format?.toUpperCase() || item.originalFormat.toUpperCase()),
          escapeCsvCell(p?.fileSize ?? item.fileSize),
          escapeCsvCell(p ? `${p.qualityUsed}%` : ''),
          escapeCsvCell(qcStatus),
          escapeCsvCell(item.duplicateApproval),
          escapeCsvCell(item.errorMessage || ''),
        ].join(',')
      );
    }
  }

  return [headers.join(','), ...rows].join('\n');
}

export type GlobalDownloadGate = (blob: Blob, fileName: string) => Promise<boolean>;

let _globalDownloadGate: GlobalDownloadGate | null = null;

export function setGlobalDownloadGate(handler: GlobalDownloadGate | null): void {
  _globalDownloadGate = handler;
}

export async function triggerBlobDownload(
  blob: Blob,
  fileName: string,
  keepAliveMs = 120000
): Promise<string> {
  if (!(blob instanceof Blob) || blob.size === 0) {
    throw new Error('Download failed: generated file is empty or unreadable.');
  }

  let safeBlob = blob;
  if (blob.size < 25 * 1024 * 1024) {
    try {
      const buf = await blob.arrayBuffer();
      safeBlob = new Blob([buf], { type: blob.type || 'application/octet-stream' });
    } catch {
      safeBlob = blob;
    }
  }

  if (_globalDownloadGate) {
    const allowed = await _globalDownloadGate(safeBlob, fileName);
    if (!allowed) {
      throw new Error('Download cancelled.');
    }
  }

  try {
    const url = URL.createObjectURL(safeBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (keepAliveMs > 0) {
      setTimeout(() => URL.revokeObjectURL(url), keepAliveMs);
    }
    return url;
  } catch {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Unable to convert file for download.'));
      reader.readAsDataURL(safeBlob);
    });
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return dataUrl;
  }
}

export async function downloadSingleVariantBlob(
  storageKey: string,
  outputFileName: string,
  format: OutputFormat
): Promise<void> {
  const expectedMime =
    format === 'png'
      ? 'image/png'
      : format === 'webp'
      ? 'image/webp'
      : format === 'avif'
      ? 'image/avif'
      : 'image/jpeg';
  const blob = await getProcessedBlob(storageKey, expectedMime);
  if (!blob) {
    throw new Error(
      'Processed output not found in local browser storage. Please re-process this image.'
    );
  }
  await triggerBlobDownload(blob, outputFileName);
}

export async function downloadSingleProcessedImage(item: StudioImageItem): Promise<void> {
  const firstVariant = item.processedVariants?.[0];
  if (firstVariant) {
    await downloadSingleVariantBlob(
      firstVariant.storageKey,
      firstVariant.outputFileName,
      firstVariant.format
    );
    return;
  }
  if (!item.processed) {
    throw new Error('Image has not been processed yet.');
  }
  await downloadSingleVariantBlob(item.id, item.processed.outputFileName, item.processed.format);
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

export async function exportBulkZip(
  allItems: StudioImageItem[],
  opts: ExportOptions,
  onProgress?: (percent: number, stage: string) => void
): Promise<{
  fileCount: number;
  zipSizeBytes: number;
  zipFileName: string;
  downloadUrl: string;
  missingCount: number;
}> {
  const allEntries = collectExportEntries(allItems, opts);
  const matchedEntries =
    opts.sliceStart !== undefined || opts.sliceEnd !== undefined
      ? allEntries.slice(opts.sliceStart || 0, opts.sliceEnd)
      : allEntries;

  if (matchedEntries.length === 0) {
    throw new Error('No processed outputs match the selected export filter.');
  }

  const folderMode: ExportFolderStructure = opts.folderStructure || 'by-platform';
  const includeQcCopies = opts.includeQcFolderCopies ?? false;

  const zip = new JSZip();
  const root = zip.folder('ALLURACART_EXPORT');
  if (!root) throw new Error('Failed to create ZIP root folder.');

  const platformFolders: Record<string, JSZip> = {};
  const getPlatformFolder = (platformKey: string): JSZip => {
    const key = platformKey || 'WEBSITE';
    if (!platformFolders[key]) {
      platformFolders[key] = root.folder(key)!;
    }
    return platformFolders[key];
  };

  const qcFolders: Partial<Record<QCStatus, JSZip>> = {};
  const getQcFolder = (qc: QCStatus): JSZip => {
    if (!qcFolders[qc]) {
      qcFolders[qc] = root.folder(qc)!;
    }
    return qcFolders[qc]!;
  };

  const fileFolders: Record<string, JSZip> = {};
  const usedNamesByFolder: Record<string, Set<string>> = {};
  const usedQcNames: Record<string, Set<string>> = {};
  let packedCount = 0;
  let missingCount = 0;
  const progressStep = Math.max(5, Math.floor(matchedEntries.length / 60));

  const IDB_READ_CHUNK = 80;
  for (let start = 0; start < matchedEntries.length; start += IDB_READ_CHUNK) {
    const slice = matchedEntries.slice(start, start + IDB_READ_CHUNK);
    const bytesMap = await getProcessedBytesBatch(slice.map((e) => e.storageKey));

    for (let offset = 0; offset < slice.length; offset++) {
      const i = start + offset;
      const entry = slice[offset];
      let bytes = bytesMap.get(entry.storageKey);
      if (!bytes || bytes.byteLength === 0) {
        const expectedMime =
          entry.format === 'png'
            ? 'image/png'
            : entry.format === 'webp'
            ? 'image/webp'
            : entry.format === 'avif'
            ? 'image/avif'
            : 'image/jpeg';
        const fallbackBlob = await getProcessedBlob(entry.storageKey, expectedMime);
        if (!fallbackBlob || fallbackBlob.size === 0) {
          missingCount++;
          continue;
        }
        bytes = new Uint8Array(await fallbackBlob.arrayBuffer());
      }

      if (folderMode === 'by-file') {
        const folderName = sanitizeBaseName(entry.item.fileName);
        if (!fileFolders[folderName]) {
          fileFolders[folderName] = root.folder(folderName)!;
        }
        const key = `file:${folderName}`;
        usedNamesByFolder[key] = usedNamesByFolder[key] || new Set();
        const uniqueName = makeUniqueName(entry.outputFileName, usedNamesByFolder[key]);
        fileFolders[folderName].file(uniqueName, bytes, { compression: 'STORE' });
      } else {
        const platformKey = entry.platformFolder || 'WEBSITE';
        usedNamesByFolder[platformKey] = usedNamesByFolder[platformKey] || new Set();
        const uniqueName = makeUniqueName(entry.outputFileName, usedNamesByFolder[platformKey]);
        getPlatformFolder(platformKey).file(uniqueName, bytes, { compression: 'STORE' });
      }

      if (includeQcCopies) {
        const qcKey = entry.qcStatus;
        usedQcNames[qcKey] = usedQcNames[qcKey] || new Set();
        const qcFileName = makeUniqueName(entry.outputFileName, usedQcNames[qcKey]);
        getQcFolder(qcKey).file(qcFileName, bytes, { compression: 'STORE' });
      }

      packedCount++;

      if (onProgress && (i % progressStep === 0 || i === matchedEntries.length - 1)) {
        onProgress(
          Math.round(((i + 1) / matchedEntries.length) * 65),
          `Packing ${i + 1} / ${matchedEntries.length} outputs`
        );
      }
    }

    bytesMap.clear();
    await new Promise((r) => setTimeout(r, 0));
  }

  if (packedCount === 0) {
    throw new Error(
      'No processed image bytes could be retrieved from local browser storage. Please re-process your batch.'
    );
  }

  const csvText = generateProcessingCSV(allItems);
  root.file('alluracart_processing_report.csv', csvText, { compression: 'DEFLATE' });

  const zipBlob = await zip.generateAsync(
    {
      type: 'blob',
      compression: 'STORE',
      streamFiles: true,
    },
    (meta) => {
      if (onProgress) {
        onProgress(65 + Math.round(meta.percent * 0.35), 'Finalizing ZIP archive');
      }
    }
  );

  const stamp = new Date().toISOString().slice(0, 10);
  const partSuffix = opts.partLabel ? `_${opts.partLabel}` : '';
  const zipFileName = `ALLURACART_EXPORT_${opts.scope.toUpperCase()}${partSuffix}_${stamp}.zip`;

  const downloadUrl = await triggerBlobDownload(zipBlob, zipFileName, 0);

  return {
    fileCount: packedCount,
    zipSizeBytes: zipBlob.size,
    zipFileName,
    downloadUrl,
    missingCount,
  };
}

export interface BulkZipVolumeResult {
  fileCount: number;
  zipSizeBytes: number;
  zipFileName: string;
  downloadUrl: string;
  missingCount: number;
}

const SAFE_SINGLE_ZIP_BYTES = 380 * 1024 * 1024;
const SAFE_SINGLE_ZIP_FILES = 2500;

export async function exportBulkZipAutoSafe(
  allItems: StudioImageItem[],
  opts: ExportOptions,
  onProgress?: (percent: number, stage: string) => void
): Promise<{
  volumes: BulkZipVolumeResult[];
  isMultiVolume: boolean;
}> {
  const allEntries = collectExportEntries(allItems, opts);
  if (allEntries.length === 0) {
    throw new Error('No processed outputs match the selected export filter.');
  }

  const totalBytes = allEntries.reduce((sum, e) => sum + (e.fileSize || 0), 0);
  if (totalBytes <= SAFE_SINGLE_ZIP_BYTES && allEntries.length <= SAFE_SINGLE_ZIP_FILES) {
    const single = await exportBulkZip(allItems, opts, onProgress);
    return { volumes: [single], isMultiVolume: false };
  }

  const slices: Array<{ start: number; end: number }> = [];
  let start = 0;
  let runningBytes = 0;
  let runningCount = 0;

  for (let i = 0; i < allEntries.length; i++) {
    const entry = allEntries[i];
    const nextItemId = i + 1 < allEntries.length ? allEntries[i + 1].item.id : null;
    runningBytes += entry.fileSize || 0;
    runningCount++;

    const isItemBoundary = nextItemId !== entry.item.id;
    if (
      isItemBoundary &&
      (runningBytes >= 300 * 1024 * 1024 || runningCount >= 1800) &&
      i + 1 < allEntries.length
    ) {
      slices.push({ start, end: i + 1 });
      start = i + 1;
      runningBytes = 0;
      runningCount = 0;
    }
  }
  if (start < allEntries.length) {
    slices.push({ start, end: allEntries.length });
  }

  const volumes: BulkZipVolumeResult[] = [];
  for (let vIdx = 0; vIdx < slices.length; vIdx++) {
    const sl = slices[vIdx];
    const volRes = await exportBulkZip(
      allItems,
      {
        ...opts,
        sliceStart: sl.start,
        sliceEnd: sl.end,
        partLabel: slices.length > 1 ? `PART_${vIdx + 1}_OF_${slices.length}` : opts.partLabel,
      },
      (pct, stage) => {
        if (onProgress) {
          const overall = Math.round(((vIdx + pct / 100) / slices.length) * 100);
          onProgress(overall, `Volume ${vIdx + 1}/${slices.length}: ${stage}`);
        }
      }
    );
    volumes.push(volRes);
    await new Promise((r) => setTimeout(r, 150));
  }

  return { volumes, isMultiVolume: volumes.length > 1 };
}

interface FsWritableStream {
  write: (data: Blob | Uint8Array | string) => Promise<void>;
  close: () => Promise<void>;
}

interface FsFileHandle {
  createWritable: () => Promise<FsWritableStream>;
}

interface FsDirectoryHandle {
  name: string;
  getDirectoryHandle: (
    name: string,
    options?: { create?: boolean }
  ) => Promise<FsDirectoryHandle>;
  getFileHandle: (name: string, options?: { create?: boolean }) => Promise<FsFileHandle>;
}

export type DirectExportErrorCode = 'UNSUPPORTED' | 'IFRAME_BLOCKED' | 'USER_CANCELLED';

export class DirectExportError extends Error {
  code: DirectExportErrorCode;
  constructor(code: DirectExportErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

export function isDirectDirectoryPickerSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker ===
      'function'
  );
}

export async function exportDirectToDirectory(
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
  if (!isDirectDirectoryPickerSupported()) {
    throw new DirectExportError(
      'UNSUPPORTED',
      'Direct PC folder saving is supported in Chrome or Microsoft Edge. Use Download ZIP instead.'
    );
  }

  const matchedEntries = collectExportEntries(allItems, opts);
  if (matchedEntries.length === 0) {
    throw new Error('No processed outputs match the selected export filter.');
  }

  let pickedRoot: FsDirectoryHandle;
  try {
    const picker = (
      window as unknown as {
        showDirectoryPicker: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<FsDirectoryHandle>;
      }
    ).showDirectoryPicker;
    pickedRoot = await picker({ mode: 'readwrite' });
  } catch (err) {
    const name = err instanceof DOMException ? err.name : err instanceof Error ? err.name : '';
    if (name === 'AbortError') {
      throw new DirectExportError('USER_CANCELLED', 'Folder selection cancelled.');
    }
    if (name === 'SecurityError' || name === 'NotAllowedError') {
      throw new DirectExportError(
        'IFRAME_BLOCKED',
        'Direct PC folder access is restricted inside an embedded preview window. Open the Shared/App URL in a full Chrome or Edge tab to save directly to your PC folder, or click Download ZIP below.'
      );
    }
    throw err;
  }

  const exportRoot = await pickedRoot.getDirectoryHandle('ALLURACART_EXPORT', { create: true });
  const folderMode: ExportFolderStructure = opts.folderStructure || 'by-platform';
  const includeQcCopies = opts.includeQcFolderCopies ?? false;

  const subDirHandles: Record<string, FsDirectoryHandle> = {};
  const getSubDir = async (name: string): Promise<FsDirectoryHandle> => {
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
        `Saving ${writtenCount} / ${total} files directly to ${pickedRoot.name}/ALLURACART_EXPORT`,
        writtenCount,
        total
      );
    }

    if ((i + 1) % 20 === 0) {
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

export async function downloadAppSourceZip(): Promise<void> {
  let token = '';
  try {
    token = localStorage.getItem('alluracart_auth_token_v1') || '';
  } catch {
    // ignore storage errors
  }
  const res = await fetch('./api/admin/export-source-zip', {
    credentials: 'include',
    headers: token ? { 'x-allura-auth-token': token } : undefined,
  });
  if (!res.ok) {
    let msg = `Unable to fetch source archive (HTTP ${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) msg = data.error;
    } catch {
      // ignore non-json
    }
    throw new Error(msg);
  }
  const buf = await res.arrayBuffer();
  const blob = new Blob([buf], { type: 'application/zip' });
  await triggerBlobDownload(blob, 'alluraventures-global-full-a2z-source.zip');
}

export async function downloadNetlifyReadyZip(): Promise<void> {
  let token = '';
  try {
    token = localStorage.getItem('alluracart_auth_token_v1') || '';
  } catch {
    // ignore storage errors
  }
  const res = await fetch('./api/admin/export-netlify-zip', {
    credentials: 'include',
    headers: token ? { 'x-allura-auth-token': token } : undefined,
  });
  if (!res.ok) {
    let msg = `Unable to fetch Netlify deploy archive (HTTP ${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) msg = data.error;
    } catch {
      // ignore non-json
    }
    throw new Error(msg);
  }
  const buf = await res.arrayBuffer();
  const blob = new Blob([buf], { type: 'application/zip' });
  await triggerBlobDownload(blob, 'alluraventures-global-netlify-deploy.zip');
}
