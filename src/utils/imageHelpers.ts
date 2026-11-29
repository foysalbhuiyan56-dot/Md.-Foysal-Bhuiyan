import { FormatSupportMap, OutputFormat } from '../types/studio';

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / Math.pow(1024, i);
  return `${val >= 100 ? Math.round(val) : val.toFixed(1)} ${units[i]}`;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function computeAspectRatioLabel(width: number, height: number): string {
  if (!width || !height) return '—';
  const ratio = width / height;
  if (Math.abs(ratio - 1) < 0.015) return '1:1';
  if (Math.abs(ratio - 4 / 5) < 0.015) return '4:5';
  if (Math.abs(ratio - 9 / 16) < 0.015) return '9:16';
  if (Math.abs(ratio - 16 / 9) < 0.02) return '16:9';
  if (Math.abs(ratio - 1.91) < 0.03) return '1.91:1';
  if (Math.abs(ratio - 3 / 2) < 0.02) return '3:2';
  if (Math.abs(ratio - 2 / 3) < 0.02) return '2:3';
  const divisor = gcd(width, height);
  const w = Math.round(width / divisor);
  const h = Math.round(height / divisor);
  if (w <= 30 && h <= 30) return `${w}:${h}`;
  return `${ratio.toFixed(2)}:1`;
}

export function parseRatioString(ratioStr: string): number | null {
  if (!ratioStr || ratioStr === 'any' || ratioStr === 'free') return null;
  const parts = ratioStr.split(':').map((n) => parseFloat(n.trim()));
  if (parts.length !== 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1]) || parts[1] <= 0) {
    return null;
  }
  return parts[0] / parts[1];
}

export function getMimeForFormat(format: OutputFormat): string {
  switch (format) {
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    case 'avif':
      return 'image/avif';
  }
}

export function getExtensionForFormat(format: OutputFormat): string {
  switch (format) {
    case 'jpg':
      return 'jpg';
    case 'jpeg':
      return 'jpeg';
    case 'png':
      return 'png';
    case 'webp':
      return 'webp';
    case 'avif':
      return 'avif';
  }
}

let cachedSupport: FormatSupportMap | null = null;

export async function detectFormatSupport(): Promise<FormatSupportMap> {
  if (cachedSupport) return cachedSupport;
  const testCanvas = document.createElement('canvas');
  testCanvas.width = 4;
  testCanvas.height = 4;
  const ctx = testCanvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 4, 4);
  }

  const checkMime = (mime: string): Promise<boolean> =>
    new Promise((resolve) => {
      try {
        testCanvas.toBlob(
          (blob) => {
            resolve(Boolean(blob && blob.type === mime && blob.size > 0));
          },
          mime,
          0.85
        );
      } catch {
        resolve(false);
      }
    });

  const [jpeg, png, webp, avif] = await Promise.all([
    checkMime('image/jpeg'),
    checkMime('image/png'),
    checkMime('image/webp'),
    checkMime('image/avif'),
  ]);

  cachedSupport = {
    jpg: jpeg,
    jpeg,
    png,
    webp,
    avif,
  };
  return cachedSupport;
}

/**
 * Extracts basic metadata, fast 16x16 pixel content fingerprint, and creates a small 180px
 * preview thumbnail without holding full-resolution bitmaps in memory.
 */
export async function inspectAndThumbnailBlob(
  blob: Blob,
  maxThumbDim = 180
): Promise<{
  width: number;
  height: number;
  thumbUrl: string;
  profileHint: string;
  contentFingerprint: string;
}> {
  const profileHint = await detectColorProfileFromBlob(blob);
  const bitmap = await createImageBitmap(blob);
  const width = bitmap.width;
  const height = bitmap.height;

  const scale = Math.min(1, maxThumbDim / Math.max(width, height));
  const tw = Math.max(1, Math.round(width * scale));
  const th = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = tw;
  canvas.height = th;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'medium';
    ctx.drawImage(bitmap, 0, 0, tw, th);
  }

  // Fast 16x16 quantized grayscale fingerprint + exact pixel dimensions
  let contentFingerprint = `${width}x${height}`;
  try {
    const fpCanvas = document.createElement('canvas');
    fpCanvas.width = 16;
    fpCanvas.height = 16;
    const fpCtx = fpCanvas.getContext('2d');
    if (fpCtx) {
      fpCtx.drawImage(bitmap, 0, 0, 16, 16);
      const data = fpCtx.getImageData(0, 0, 16, 16).data;
      let hash = '';
      for (let i = 0; i < data.length; i += 16) {
        const lum = Math.round((0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 16);
        hash += lum.toString(16);
      }
      contentFingerprint = `${width}x${height}__${hash}`;
    }
    fpCanvas.width = 0;
    fpCanvas.height = 0;
  } catch {
    contentFingerprint = `${width}x${height}__${blob.size}`;
  }

  bitmap.close();

  const thumbBlob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/webp', 0.72)
  );
  const thumbUrl = thumbBlob ? URL.createObjectURL(thumbBlob) : canvas.toDataURL('image/jpeg', 0.7);
  canvas.width = 0;
  canvas.height = 0;
  return { width, height, thumbUrl, profileHint, contentFingerprint };
}

/**
 * Inspects initial file bytes for ICC profile / sRGB / AdobeRGB / Display P3 markers
 * where detectable in browser without external EXIF libraries.
 */
export async function detectColorProfileFromBlob(blob: Blob): Promise<string> {
  try {
    const slice = blob.slice(0, 65536);
    const buffer = await slice.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const text = new TextDecoder('latin1').decode(bytes);
    if (text.includes('Display P3') || text.includes('Apple Wide Color')) {
      return 'Display P3 (converted to sRGB on canvas)';
    }
    if (text.includes('Adobe RGB')) {
      return 'Adobe RGB (converted to sRGB on canvas)';
    }
    if (text.includes('ICC_PROFILE')) {
      return 'Embedded ICC Profile (normalized to sRGB)';
    }
    if (text.includes('sRGB') || text.includes('sRGB IEC61966')) {
      return 'sRGB IEC61966-2.1';
    }
    return 'Untagged / Browser Default sRGB';
  } catch {
    return 'Undetectable (Canvas outputs sRGB)';
  }
}

export function sanitizeBaseName(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  const base = idx > 0 ? fileName.slice(0, idx) : fileName;
  return base.replace(/[^a-zA-Z0-9._-]+/g, '_');
}

export function buildOutputFileName(
  originalName: string,
  width: number,
  height: number,
  format: OutputFormat,
  brandPrefix?: string,
  presetTag?: string
): string {
  const base = sanitizeBaseName(originalName);
  const ext = getExtensionForFormat(format);
  const prefix = brandPrefix ? `${sanitizeBaseName(brandPrefix)}_` : '';
  const tag = presetTag ? `_${presetTag.replace(/[^a-zA-Z0-9_-]+/g, '_')}` : '';
  return `${prefix}${base}${tag}_${width}x${height}.${ext}`;
}
