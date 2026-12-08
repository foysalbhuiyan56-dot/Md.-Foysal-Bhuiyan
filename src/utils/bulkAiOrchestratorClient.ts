import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import { getStoredAuthToken } from './adminAuthClient';
import { triggerBlobDownload } from './exporter';

export type UnifiedPluginId =
  | 'sku-image-sourcing'
  | 'bulk-price-intel'
  | 'bulk-copy-hashtags'
  | 'fb-4size-bulk-render'
  | 'master-strategy-8in1'
  | 'wing-template-dispatch';

export interface BulkProductRow {
  rowIndex: number;
  sku: string;
  title: string;
  category?: string;
  brand?: string;
}

export interface PlannedPipelineStep {
  stepNumber: number;
  pluginId: UnifiedPluginId | string;
  actionTitleBn: string;
  actionTitleEn: string;
  targetPlatforms?: string[];
}

export interface UnifiedPipelinePlan {
  summaryBn: string;
  summaryEn: string;
  steps: PlannedPipelineStep[];
}

export interface VerifiedWebImageItem {
  id: string;
  originalImageUrl: string;
  proxiedUrl: string;
  sourcePageUrl: string;
  sourceDomain: string;
  sourceTitle: string;
  width: number;
  height: number;
  aspectRatioLabel: string;
  mimeType: string;
  fileSizeBytes: number;
}

export interface BulkSkuImageResult {
  sku: string;
  title: string;
  images: VerifiedWebImageItem[];
  groundedSourcesCount: number;
  error?: string;
}

export interface BulkPriceMatrixRow {
  sku: string;
  title: string;
  platform: string;
  mrp: string;
  salePrice: string;
  discountPct: string;
  currency: string;
  stockNote: string;
  sourceUrl: string;
  sourceDomain: string;
  checkedAt: string;
}

export interface BulkCopyOutputRow {
  sku: string;
  title: string;
  headlineBn: string;
  captionBn: string;
  headlineEn: string;
  ctaBn: string;
  hashtags: string;
}

export interface BulkJobCheckpoint {
  savedAt: number;
  prompts: string[];
  products: BulkProductRow[];
  plan: UnifiedPipelinePlan | null;
  nextImageCursor: number;
  nextPriceCursor: number;
  nextCopyCursor: number;
  skuImages: BulkSkuImageResult[];
  priceRows: BulkPriceMatrixRow[];
  copyRows: BulkCopyOutputRow[];
  targetPlatforms: string[];
}

export const MAX_BULK_ROWS = 2000;
const CHECKPOINT_KEY = 'allura_unified_bulk_ai_checkpoint_v1';

export const SAMPLE_BULK_PRODUCTS: BulkProductRow[] = [
  { rowIndex: 1, sku: 'ALR-1001', title: 'CeraVe Foaming Facial Cleanser 236ml', category: 'Skincare', brand: 'CeraVe' },
  { rowIndex: 2, sku: 'ALR-1002', title: 'The Ordinary Niacinamide 10% + Zinc 1% 30ml', category: 'Skincare', brand: 'The Ordinary' },
  { rowIndex: 3, sku: 'ALR-1003', title: 'COSRX Advanced Snail 96 Mucin Power Essence 100ml', category: 'Skincare', brand: 'COSRX' },
  { rowIndex: 4, sku: 'ALR-1004', title: 'Anker Soundcore R50i True Wireless Earbuds', category: 'Electronics', brand: 'Anker' },
  { rowIndex: 5, sku: 'ALR-1005', title: 'Logitech M331 Silent Plus Wireless Mouse', category: 'Accessories', brand: 'Logitech' },
  { rowIndex: 6, sku: 'ALR-1006', title: 'Sundarban Natural Raw Honeycomb Honey 500g', category: 'Organic Food', brand: 'AlluraCart' },
  { rowIndex: 7, sku: 'ALR-1007', title: 'Aarong Cotton Jamdani Unstitched Three Piece', category: 'Fashion', brand: 'Aarong' },
  { rowIndex: 8, sku: 'ALR-1008', title: 'Philips Hair Straightener HP8302 Essential', category: 'Personal Care', brand: 'Philips' },
  { rowIndex: 9, sku: 'ALR-1009', title: 'Garnier Micellar Cleansing Water Pink 400ml', category: 'Skincare', brand: 'Garnier' },
  { rowIndex: 10, sku: 'ALR-1010', title: 'Walton Primo S8 Mini Android Smartphone', category: 'Electronics', brand: 'Walton' },
];

function buildAuthHeaders(json = true): HeadersInit {
  const token = getStoredAuthToken();
  const headers: Record<string, string> = {};
  if (json) headers['Content-Type'] = 'application/json';
  if (token) headers['x-allura-auth-token'] = token;
  return headers;
}

function sanitizeSlug(raw: string, fallback = 'SKU'): string {
  const cleaned = (raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  return cleaned || fallback;
}

export function escapeFormulaSafeCsvCell(raw: unknown): string {
  const str = String(raw ?? '');
  const guarded = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(guarded)) {
    return `"${guarded.replace(/"/g, '""')}"`;
  }
  return guarded;
}

function pickFieldByAliases(row: Record<string, unknown>, aliases: string[]): string {
  const entries = Object.entries(row);
  for (const alias of aliases) {
    for (const [k, v] of entries) {
      const normalizedKey = k.trim().toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]+/g, '');
      if (normalizedKey === alias || normalizedKey.includes(alias)) {
        const val = String(v ?? '').trim();
        if (val) return val;
      }
    }
  }
  return '';
}

export async function parseAttachedBulkProductFile(file: File): Promise<{
  rows: BulkProductRow[];
  columns: string[];
  totalFound: number;
}> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';

  if (ext === 'txt') {
    const text = await file.text();
    const rows = parseBulkPastedLines(text);
    return {
      rows: rows.slice(0, MAX_BULK_ROWS),
      columns: ['SKU', 'Title'],
      totalFound: rows.length,
    };
  }

  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('Spreadsheet does not contain any readable worksheet.');
  }
  const sheet = workbook.Sheets[firstSheetName];
  const rawObjects = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: false,
  });

  if (rawObjects.length === 0) {
    // Try headerless array-of-arrays fallback
    const rawMatrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
    const fallbackRows: BulkProductRow[] = [];
    for (let i = 0; i < rawMatrix.length; i++) {
      const cols = rawMatrix[i].map((c) => String(c ?? '').trim()).filter(Boolean);
      if (cols.length === 0) continue;
      if (cols.length === 1) {
        fallbackRows.push({
          rowIndex: fallbackRows.length + 1,
          sku: `SKU-${String(fallbackRows.length + 1).padStart(4, '0')}`,
          title: cols[0],
        });
      } else {
        fallbackRows.push({
          rowIndex: fallbackRows.length + 1,
          sku: sanitizeSlug(cols[0], `SKU-${fallbackRows.length + 1}`),
          title: cols[1],
          category: cols[2] || undefined,
          brand: cols[3] || undefined,
        });
      }
    }
    return {
      rows: fallbackRows.slice(0, MAX_BULK_ROWS),
      columns: ['SKU', 'Title'],
      totalFound: fallbackRows.length,
    };
  }

  const detectedColumns = Object.keys(rawObjects[0] || {});
  const parsed: BulkProductRow[] = [];

  for (let i = 0; i < rawObjects.length; i++) {
    const r = rawObjects[i];
    const skuRaw = pickFieldByAliases(r, [
      'sku',
      'skucode',
      'code',
      'productcode',
      'itemcode',
      'id',
      'এসকেইউ',
    ]);
    let titleRaw = pickFieldByAliases(r, [
      'producttitle',
      'title',
      'productname',
      'name',
      'itemname',
      'product',
      'item',
      'description',
      'পণ্য',
      'নাম',
    ]);

    if (!titleRaw) {
      const nonEmptyValues = Object.values(r)
        .map((v) => String(v ?? '').trim())
        .filter(Boolean);
      if (nonEmptyValues.length >= 2) {
        titleRaw = nonEmptyValues[1];
      } else if (nonEmptyValues.length === 1) {
        titleRaw = nonEmptyValues[0];
      }
    }

    if (!titleRaw || titleRaw.length < 2) continue;

    const categoryRaw = pickFieldByAliases(r, ['category', 'cat', 'type', 'ক্যাটাগরি']);
    const brandRaw = pickFieldByAliases(r, ['brand', 'manufacturer', 'ব্র্যান্ড']);

    parsed.push({
      rowIndex: parsed.length + 1,
      sku: sanitizeSlug(skuRaw, `SKU-${String(parsed.length + 1).padStart(4, '0')}`),
      title: titleRaw.slice(0, 220),
      category: categoryRaw || undefined,
      brand: brandRaw || undefined,
    });
  }

  return {
    rows: parsed.slice(0, MAX_BULK_ROWS),
    columns: detectedColumns,
    totalFound: parsed.length,
  };
}

export function parseBulkPastedLines(rawText: string): BulkProductRow[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const out: BulkProductRow[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (out.length >= MAX_BULK_ROWS) break;

    let sku = '';
    let title = line;

    const sepMatch = line.match(/^([A-Za-z0-9._-]{2,40})\s*(?:\||,|\t|::|->)\s*(.+)$/);
    if (sepMatch) {
      sku = sanitizeSlug(sepMatch[1]);
      title = sepMatch[2].trim();
    } else {
      sku = `SKU-${String(out.length + 1).padStart(4, '0')}`;
    }

    // Skip obvious CSV header row if pasted
    if (i === 0 && /^(sku|code|id)$/i.test(sku) && /^(title|product|name)/i.test(title)) {
      continue;
    }
    if (title.length < 2) continue;

    out.push({
      rowIndex: out.length + 1,
      sku,
      title: title.slice(0, 220),
    });
  }
  return out;
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: unknown = null;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(res.ok ? 'Invalid server JSON response.' : `Server HTTP ${res.status}`);
  }
  if (!res.ok) {
    const errMsg =
      data && typeof data === 'object' && typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed (HTTP ${res.status})`;
    throw new Error(errMsg);
  }
  return data as T;
}

export async function planUnifiedBulkPipeline(params: {
  prompts: string[];
  rowCount: number;
  columns: string[];
}): Promise<UnifiedPipelinePlan> {
  const res = await fetch('./api/bulk-ai/plan-pipeline', {
    method: 'POST',
    credentials: 'include',
    headers: buildAuthHeaders(true),
    body: JSON.stringify(params),
  });
  const data = await parseJsonOrThrow<{ ok: boolean; plan: UnifiedPipelinePlan }>(res);
  return data.plan;
}

export async function fetchSkuImageChunk(params: {
  items: Array<{ sku: string; title: string }>;
  maxImagesPerSku?: number;
}): Promise<BulkSkuImageResult[]> {
  const res = await fetch('./api/bulk-ai/sku-images', {
    method: 'POST',
    credentials: 'include',
    headers: buildAuthHeaders(true),
    body: JSON.stringify(params),
  });
  const data = await parseJsonOrThrow<{ ok: boolean; results: BulkSkuImageResult[] }>(res);
  return data.results || [];
}

export async function fetchPriceMatrixChunk(params: {
  items: Array<{ sku: string; title: string; category?: string }>;
  targetPlatforms?: string[];
}): Promise<BulkPriceMatrixRow[]> {
  const res = await fetch('./api/bulk-ai/price-matrix', {
    method: 'POST',
    credentials: 'include',
    headers: buildAuthHeaders(true),
    body: JSON.stringify(params),
  });
  const data = await parseJsonOrThrow<{ ok: boolean; rows: BulkPriceMatrixRow[] }>(res);
  return data.rows || [];
}

export async function fetchCopyBatchChunk(params: {
  items: Array<{ sku: string; title: string; category?: string }>;
  instruction: string;
}): Promise<BulkCopyOutputRow[]> {
  const res = await fetch('./api/bulk-ai/copy-batch', {
    method: 'POST',
    credentials: 'include',
    headers: buildAuthHeaders(true),
    body: JSON.stringify(params),
  });
  const data = await parseJsonOrThrow<{ ok: boolean; rows: BulkCopyOutputRow[] }>(res);
  return data.rows || [];
}

export async function fetchProxiedImageBlob(proxiedUrl: string): Promise<Blob> {
  const res = await fetch(proxiedUrl, {
    method: 'GET',
    credentials: 'include',
    headers: buildAuthHeaders(false),
  });
  if (!res.ok) {
    throw new Error(`Image proxy error (HTTP ${res.status})`);
  }
  const blob = await res.blob();
  if (!blob || blob.size === 0) {
    throw new Error('Downloaded image was empty.');
  }
  return blob;
}

function extensionFromMime(mimeType: string): string {
  const lower = (mimeType || '').toLowerCase();
  if (lower.includes('png')) return 'png';
  if (lower.includes('webp')) return 'webp';
  if (lower.includes('gif')) return 'gif';
  if (lower.includes('avif')) return 'avif';
  return 'jpg';
}

export async function downloadSkuImagesBulkZip(
  results: BulkSkuImageResult[],
  onProgress?: (done: number, total: number) => void
): Promise<{ packedFiles: number; failedFiles: number; zipFileName: string }> {
  const zip = new JSZip();
  const root = zip.folder('ALLURA_SKU_IMAGES')!;

  const jobs: Array<{ sku: string; title: string; idx: number; img: VerifiedWebImageItem }> = [];
  for (const r of results) {
    r.images.forEach((img, idx) => {
      jobs.push({ sku: r.sku, title: r.title, idx: idx + 1, img });
    });
  }

  if (jobs.length === 0) {
    throw new Error('No verified images available to pack into ZIP.');
  }

  const manifestRows: string[] = [
    'SKU,Product Title,File Path,Width,Height,Aspect Ratio,MIME,Source Domain,Source URL',
  ];

  let packedFiles = 0;
  let failedFiles = 0;
  const BATCH_SIZE = 4;

  for (let i = 0; i < jobs.length; i += BATCH_SIZE) {
    const slice = jobs.slice(i, i + BATCH_SIZE);
    await Promise.all(
      slice.map(async (job) => {
        const skuFolder = sanitizeSlug(job.sku, 'SKU');
        const ext = extensionFromMime(job.img.mimeType);
        const relPath = `${skuFolder}/${skuFolder}_${job.idx}.${ext}`;
        try {
          const blob = await fetchProxiedImageBlob(job.img.proxiedUrl);
          const bytes = new Uint8Array(await blob.arrayBuffer());
          root.file(relPath, bytes, { compression: 'STORE' });
          packedFiles++;
          manifestRows.push(
            [
              escapeFormulaSafeCsvCell(job.sku),
              escapeFormulaSafeCsvCell(job.title),
              escapeFormulaSafeCsvCell(relPath),
              String(job.img.width),
              String(job.img.height),
              escapeFormulaSafeCsvCell(job.img.aspectRatioLabel),
              escapeFormulaSafeCsvCell(job.img.mimeType),
              escapeFormulaSafeCsvCell(job.img.sourceDomain),
              escapeFormulaSafeCsvCell(job.img.sourcePageUrl),
            ].join(',')
          );
        } catch {
          failedFiles++;
        }
      })
    );
    onProgress?.(Math.min(jobs.length, i + slice.length), jobs.length);
  }

  if (packedFiles === 0) {
    throw new Error('Could not fetch image bytes from external hosts for ZIP export.');
  }

  root.file('sku_image_manifest.csv', `\uFEFF${manifestRows.join('\n')}`, {
    compression: 'DEFLATE',
  });

  const zipBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'STORE',
    streamFiles: true,
  });

  const stamp = new Date().toISOString().slice(0, 10);
  const zipFileName = `ALLURA_SKU_IMAGES_${results.length}SKUs_${stamp}.zip`;
  await triggerBlobDownload(zipBlob, zipFileName, 0);

  return { packedFiles, failedFiles, zipFileName };
}

export async function downloadVerifiedGalleryZip(
  items: Array<{ label: string; img: VerifiedWebImageItem }>,
  zipNamePrefix = 'ALLURA_GOOGLE_IMAGES'
): Promise<number> {
  if (items.length === 0) throw new Error('Select at least 1 image.');
  const zip = new JSZip();
  let packed = 0;

  for (let i = 0; i < items.length; i++) {
    const entry = items[i];
    const ext = extensionFromMime(entry.img.mimeType);
    const base = sanitizeSlug(entry.label, 'image');
    const fileName = `${String(i + 1).padStart(2, '0')}_${base}_${entry.img.width}x${entry.img.height}.${ext}`;
    try {
      const blob = await fetchProxiedImageBlob(entry.img.proxiedUrl);
      const bytes = new Uint8Array(await blob.arrayBuffer());
      zip.file(fileName, bytes, { compression: 'STORE' });
      packed++;
    } catch {
      // skip single unreachable image
    }
  }

  if (packed === 0) {
    throw new Error('None of the selected images could be downloaded for ZIP.');
  }

  const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
  const stamp = new Date().toISOString().slice(0, 10);
  await triggerBlobDownload(zipBlob, `${zipNamePrefix}_${packed}pcs_${stamp}.zip`, 0);
  return packed;
}

export async function downloadPriceMatrixFile(
  rows: BulkPriceMatrixRow[],
  format: 'xlsx' | 'csv'
): Promise<string> {
  if (rows.length === 0) {
    throw new Error('No pricing rows available to export.');
  }
  const stamp = new Date().toISOString().slice(0, 10);

  if (format === 'xlsx') {
    const sheetRows = rows.map((r) => ({
      SKU: r.sku,
      'Product Title': r.title,
      Platform: r.platform,
      MRP: r.mrp,
      'Sale Price': r.salePrice,
      'Discount %': r.discountPct,
      Currency: r.currency,
      'Stock / Status': r.stockNote,
      Domain: r.sourceDomain,
      'Source URL': r.sourceUrl,
      'Checked At': r.checkedAt,
    }));
    const ws = XLSX.utils.json_to_sheet(sheetRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'MRP_vs_Sale_Price');
    const arrayOut = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
    const blob = new Blob([arrayOut], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const fileName = `ALLURA_MRP_SALE_MATRIX_${rows.length}rows_${stamp}.xlsx`;
    await triggerBlobDownload(blob, fileName, 0);
    return fileName;
  }

  const header = [
    'SKU',
    'Product Title',
    'Platform',
    'MRP',
    'Sale Price',
    'Discount %',
    'Currency',
    'Stock / Status',
    'Domain',
    'Source URL',
    'Checked At',
  ].join(',');

  const body = rows.map((r) =>
    [
      escapeFormulaSafeCsvCell(r.sku),
      escapeFormulaSafeCsvCell(r.title),
      escapeFormulaSafeCsvCell(r.platform),
      escapeFormulaSafeCsvCell(r.mrp),
      escapeFormulaSafeCsvCell(r.salePrice),
      escapeFormulaSafeCsvCell(r.discountPct),
      escapeFormulaSafeCsvCell(r.currency),
      escapeFormulaSafeCsvCell(r.stockNote),
      escapeFormulaSafeCsvCell(r.sourceDomain),
      escapeFormulaSafeCsvCell(r.sourceUrl),
      escapeFormulaSafeCsvCell(r.checkedAt),
    ].join(',')
  );

  const blob = new Blob([`\uFEFF${[header, ...body].join('\n')}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const fileName = `ALLURA_MRP_SALE_MATRIX_${rows.length}rows_${stamp}.csv`;
  await triggerBlobDownload(blob, fileName, 0);
  return fileName;
}

export async function downloadCopyBatchFile(
  rows: BulkCopyOutputRow[],
  format: 'xlsx' | 'csv'
): Promise<string> {
  if (rows.length === 0) {
    throw new Error('No generated copy rows available to export.');
  }
  const stamp = new Date().toISOString().slice(0, 10);

  if (format === 'xlsx') {
    const sheetRows = rows.map((r) => ({
      SKU: r.sku,
      'Product Title': r.title,
      'Bangla Headline': r.headlineBn,
      'Bangla Caption': r.captionBn,
      'English Headline': r.headlineEn,
      'CTA (BN)': r.ctaBn,
      Hashtags: r.hashtags,
    }));
    const ws = XLSX.utils.json_to_sheet(sheetRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Bulk_Marketing_Copy');
    const arrayOut = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
    const blob = new Blob([arrayOut], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const fileName = `ALLURA_BULK_COPY_${rows.length}SKUs_${stamp}.xlsx`;
    await triggerBlobDownload(blob, fileName, 0);
    return fileName;
  }

  const header = 'SKU,Product Title,Bangla Headline,Bangla Caption,English Headline,CTA,Hashtags';
  const body = rows.map((r) =>
    [
      escapeFormulaSafeCsvCell(r.sku),
      escapeFormulaSafeCsvCell(r.title),
      escapeFormulaSafeCsvCell(r.headlineBn),
      escapeFormulaSafeCsvCell(r.captionBn),
      escapeFormulaSafeCsvCell(r.headlineEn),
      escapeFormulaSafeCsvCell(r.ctaBn),
      escapeFormulaSafeCsvCell(r.hashtags),
    ].join(',')
  );

  const blob = new Blob([`\uFEFF${[header, ...body].join('\n')}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const fileName = `ALLURA_BULK_COPY_${rows.length}SKUs_${stamp}.csv`;
  await triggerBlobDownload(blob, fileName, 0);
  return fileName;
}

export function saveBulkJobCheckpoint(cp: BulkJobCheckpoint): void {
  try {
    const compact: BulkJobCheckpoint = {
      ...cp,
      products: cp.products.slice(0, MAX_BULK_ROWS),
      skuImages: cp.skuImages.slice(-1000),
      priceRows: cp.priceRows.slice(-3000),
      copyRows: cp.copyRows.slice(-1500),
    };
    localStorage.setItem(CHECKPOINT_KEY, JSON.stringify(compact));
  } catch {
    // ignore storage quota limit
  }
}

export function loadBulkJobCheckpoint(): BulkJobCheckpoint | null {
  try {
    const raw = localStorage.getItem(CHECKPOINT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BulkJobCheckpoint;
    if (!parsed || !Array.isArray(parsed.products)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearBulkJobCheckpoint(): void {
  try {
    localStorage.removeItem(CHECKPOINT_KEY);
  } catch {
    // ignore
  }
}
