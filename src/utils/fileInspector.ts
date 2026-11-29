import JSZip from 'jszip';
import { FileCompatibilityTier, FileInspectionMeta } from '../types/studio';

const DIRECT_IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'svg', 'ico', 'avif']);
const CONVERTIBLE_VIDEO_EXTS = new Set(['mp4', 'mov', 'webm', 'avi', 'mkv']);
const CONVERTIBLE_AUDIO_EXTS = new Set(['mp3', 'wav', 'aac', 'm4a']);
const CONVERTIBLE_DOC_EXTS = new Set(['pdf', 'txt', 'csv']);
const EXTERNAL_DOC_EXTS = new Set(['doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'rtf']);
const EXTERNAL_DESIGN_EXTS = new Set(['psd', 'ai', 'cdr', 'eps', 'indd', 'sketch', 'fig']);
const ARCHIVE_EXTS = new Set(['zip', '7z', 'rar']);
const HEIC_EXTS = new Set(['heic', 'heif']);

function detectMagicSignature(bytes: Uint8Array): string {
  if (bytes.length < 4) return 'Empty/Too Small';
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'PNG';
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'JPEG';
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) return 'GIF';
  if (bytes[0] === 0x42 && bytes[1] === 0x4d) return 'BMP';
  if (bytes[0] === 0x00 && bytes[1] === 0x00 && bytes[2] === 0x01 && bytes[3] === 0x00) return 'ICO';
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'WebP';
  }
  if (bytes.length >= 12 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
    const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
    if (brand.includes('avif')) return 'AVIF';
    if (brand.includes('heic') || brand.includes('heix') || brand.includes('mif1')) return 'HEIC';
    return 'ISO-BMFF/MP4';
  }
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) return 'PDF';
  if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) return 'ZIP';
  if (bytes[0] === 0x38 && bytes[1] === 0x42 && bytes[2] === 0x50 && bytes[3] === 0x53) return 'PSD';
  if (bytes[0] === 0x52 && bytes[1] === 0x61 && bytes[2] === 0x72 && bytes[3] === 0x21) return 'RAR';
  if (bytes[0] === 0x37 && bytes[1] === 0x7a && bytes[2] === 0xbc && bytes[3] === 0xaf) return '7Z';
  if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) return 'MP3';

  const headText = new TextDecoder('utf-8', { fatal: false })
    .decode(bytes.slice(0, Math.min(256, bytes.length)))
    .trimStart();
  if (headText.startsWith('<svg') || headText.startsWith('<?xml')) {
    if (headText.toLowerCase().includes('<script')) {
      return 'SVG (Blocked Script)';
    }
    return 'SVG';
  }
  return 'Binary/Text';
}

export async function inspectUniversalFile(file: File): Promise<FileInspectionMeta> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const slice = new Uint8Array(await file.slice(0, 512).arrayBuffer());
  const sig = detectMagicSignature(slice);

  if (sig === 'SVG (Blocked Script)') {
    return {
      compatibilityTier: 'unsupported-external',
      detectedSignature: sig,
      extensionMatched: false,
      fileGroup: 'image',
      securityNoteBn: 'সতর্কতা: SVG ফাইলের ভেতর <script> কোড থাকায় নিরাপত্তার জন্য ব্লক করা হয়েছে।',
      securityNoteEn: 'Blocked for security: embedded <script> tag detected in SVG.',
    };
  }

  if (DIRECT_IMAGE_EXTS.has(ext) || ['PNG', 'JPEG', 'GIF', 'BMP', 'WebP', 'AVIF', 'SVG', 'ICO'].includes(sig)) {
    const valid =
      sig === 'PNG' ||
      sig === 'JPEG' ||
      sig === 'GIF' ||
      sig === 'BMP' ||
      sig === 'WebP' ||
      sig === 'AVIF' ||
      sig === 'SVG' ||
      sig === 'ICO';
    return {
      compatibilityTier: valid ? 'directly-supported' : 'supported-conversion',
      detectedSignature: sig,
      extensionMatched: valid,
      fileGroup: 'image',
      securityNoteBn: valid
        ? `যাচাইকৃত ${sig} ইমেজ — সরাসরি ব্রাউজারে প্রসেসিংয়ের জন্য প্রস্তুত।`
        : `এক্সটেনশন (.${ext}) এবং ফাইলের হেডার (${sig}) হুবহু মেলেনি; ডিকোড চেষ্টা করা হবে।`,
      securityNoteEn: valid
        ? `Verified ${sig} image signature — ready for direct browser processing.`
        : `Extension (.${ext}) differs from detected byte signature (${sig}).`,
    };
  }

  if (ext === 'zip' || sig === 'ZIP') {
    let entriesCount = 0;
    try {
      const zip = await JSZip.loadAsync(file);
      entriesCount = Object.keys(zip.files).filter((k) => !zip.files[k].dir).length;
    } catch {
      entriesCount = 0;
    }
    return {
      compatibilityTier: 'supported-conversion',
      detectedSignature: sig,
      extensionMatched: sig === 'ZIP',
      fileGroup: 'archive',
      archiveEntriesCount: entriesCount,
      securityNoteBn: `ZIP আর্কাইভ (${entriesCount}টি ফাইল) — নিরাপদে ভেতরের ইমেজ ফাইল এক্সট্র্যাক্ট করা যাবে।`,
      securityNoteEn: `ZIP archive (${entriesCount} files) — supported images can be safely extracted.`,
    };
  }

  if (ext === 'pdf' || sig === 'PDF') {
    const rawText = new TextDecoder('latin1').decode(await file.slice(0, Math.min(file.size, 250000)).arrayBuffer());
    const matches = rawText.match(/\/Type\s*\/Page\b/g);
    const pageCount = matches ? matches.length : 1;
    return {
      compatibilityTier: 'supported-conversion',
      detectedSignature: sig,
      extensionMatched: sig === 'PDF',
      fileGroup: 'document',
      pageCount,
      securityNoteBn: `PDF ডকুমেন্ট (~${pageCount} পৃষ্ঠা) — মেটাডাটা পড়া গেছে। সরাসরি ছবি সম্পাদনার জন্য PNG/JPG এক্সপোর্ট ব্যবহার করুন।`,
      securityNoteEn: `PDF document (~${pageCount} pages) inspected. Export pages to PNG/JPG for pixel editing.`,
    };
  }

  if (CONVERTIBLE_DOC_EXTS.has(ext)) {
    return {
      compatibilityTier: 'supported-conversion',
      detectedSignature: sig,
      extensionMatched: true,
      fileGroup: 'document',
      securityNoteBn: `${ext.toUpperCase()} টেক্সট/ডেটা ফাইল — প্রিভিউ ও ব্যাচ লিস্ট ইমপোর্টের জন্য উপযুক্ত।`,
      securityNoteEn: `${ext.toUpperCase()} text/tabular file — previewable locally.`,
    };
  }

  if (CONVERTIBLE_VIDEO_EXTS.has(ext)) {
    return {
      compatibilityTier: 'supported-conversion',
      detectedSignature: sig,
      extensionMatched: true,
      fileGroup: 'video',
      securityNoteBn: `${ext.toUpperCase()} ভিডিও — ব্রাউজারে সাপোর্ট থাকলে ডিউরেশন ও স্টিল-ফ্রেম থাম্বনেইল নেওয়া যাবে।`,
      securityNoteEn: `${ext.toUpperCase()} video — browser codec frame snapshot supported where decoded.`,
    };
  }

  if (CONVERTIBLE_AUDIO_EXTS.has(ext)) {
    return {
      compatibilityTier: 'supported-conversion',
      detectedSignature: sig,
      extensionMatched: true,
      fileGroup: 'audio',
      securityNoteBn: `${ext.toUpperCase()} অডিও — ব্রাউজারে ডিউরেশন পড়া যাবে (ইমেজ ক্যানভাসে এডিটযোগ্য নয়)।`,
      securityNoteEn: `${ext.toUpperCase()} audio — duration metadata readable; not editable on image canvas.`,
    };
  }

  if (HEIC_EXTS.has(ext) || sig === 'HEIC') {
    return {
      compatibilityTier: 'unsupported-external',
      detectedSignature: sig,
      extensionMatched: true,
      fileGroup: 'image',
      securityNoteBn: 'HEIC/HEIF ফরম্যাট বেশিরভাগ ওয়েব ব্রাউজারে সরাসরি ডিকোড হয় না — JPG বা PNG-তে কনভার্ট করে আপলোড করুন।',
      securityNoteEn: 'HEIC/HEIF is not natively decodable in most desktop browsers — convert to JPG/PNG first.',
    };
  }

  if (EXTERNAL_DESIGN_EXTS.has(ext)) {
    return {
      compatibilityTier: 'unsupported-external',
      detectedSignature: sig,
      extensionMatched: true,
      fileGroup: 'design',
      securityNoteBn: `.${ext.toUpperCase()} প্রোপ্রাইটারি ডিজাইন ফাইল সরাসরি ব্রাউজারে এডিট করা যায় না। Photoshop/Illustrator/Figma থেকে PNG বা SVG এক্সপোর্ট করুন।`,
      securityNoteEn: `Proprietary .${ext.toUpperCase()} design file requires external desktop app; export PNG/SVG to edit here.`,
    };
  }

  if (EXTERNAL_DOC_EXTS.has(ext) || ARCHIVE_EXTS.has(ext)) {
    return {
      compatibilityTier: 'unsupported-external',
      detectedSignature: sig,
      extensionMatched: true,
      fileGroup: ARCHIVE_EXTS.has(ext) ? 'archive' : 'document',
      securityNoteBn: `.${ext.toUpperCase()} ফরম্যাট সরাসরি এডিট বা আনপ্যাক ব্রাউজারে সমর্থিত নয় (ZIP বা PNG/JPG ব্যবহার করুন)।`,
      securityNoteEn: `.${ext.toUpperCase()} requires external application (use ZIP or PNG/JPG/SVG).`,
    };
  }

  return {
    compatibilityTier: 'unsupported-external',
    detectedSignature: sig,
    extensionMatched: false,
    fileGroup: 'document',
    securityNoteBn: 'অসমর্থিত বা অজানা ফাইল ফরম্যাট। নিরাপদ PNG, JPG, WebP, SVG বা ZIP আপলোড করুন।',
    securityNoteEn: 'Unsupported file type. Upload verified PNG, JPG, WebP, SVG, or ZIP files.',
  };
}

/**
 * Safely extract supported image files from a ZIP archive while preventing path traversal (../).
 */
export async function safelyExtractImagesFromZip(
  zipFile: File,
  maxEntries = 300
): Promise<{ files: File[]; skippedReasons: string[] }> {
  const zip = await JSZip.loadAsync(zipFile);
  const files: File[] = [];
  const skippedReasons: string[] = [];

  for (const [entryPath, entry] of Object.entries(zip.files)) {
    if (entry.dir) continue;
    // Security check: reject path traversal or hidden system files
    if (entryPath.includes('..') || entryPath.startsWith('/') || entryPath.includes('__MACOSX')) {
      skippedReasons.push(`Blocked unsafe archive path: ${entryPath}`);
      continue;
    }
    if (files.length >= maxEntries) {
      skippedReasons.push(`Reached safe archive extraction cap (${maxEntries} files).`);
      break;
    }
    const baseName = entryPath.split('/').pop() || entryPath;
    const ext = baseName.split('.').pop()?.toLowerCase() || '';
    if (!['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'svg'].includes(ext)) {
      skippedReasons.push(`Skipped non-image entry: ${baseName}`);
      continue;
    }
    const blob = await entry.async('blob');
    const mime =
      ext === 'png'
        ? 'image/png'
        : ext === 'webp'
        ? 'image/webp'
        : ext === 'svg'
        ? 'image/svg+xml'
        : ext === 'gif'
        ? 'image/gif'
        : ext === 'bmp'
        ? 'image/bmp'
        : 'image/jpeg';
    files.push(new File([blob], baseName, { type: mime }));
  }

  return { files, skippedReasons };
}
