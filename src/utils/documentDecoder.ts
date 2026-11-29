import { sanitizeBaseName } from './imageHelpers';

export type DecodedDocumentResult =
  | {
      status: 'decoded';
      file: File;
      sourceExt: string;
      sourceSignature: 'PSD' | 'PDF' | 'AI-PDF';
      pageCount: number;
      noteBn: string;
      noteEn: string;
    }
  | {
      status: 'legacy-warning';
      sourceExt: string;
      signature: string;
      noteBn: string;
      noteEn: string;
    };

export function isDecodableDesignOrPdf(file: File): boolean {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  return ext === 'psd' || ext === 'pdf' || ext === 'ai' || ext === 'cdr';
}

function hasMagicBytes(bytes: Uint8Array, prefix: number[]): boolean {
  if (bytes.length < prefix.length) return false;
  for (let i = 0; i < prefix.length; i++) {
    if (bytes[i] !== prefix[i]) return false;
  }
  return true;
}

async function canvasToPngFile(canvas: HTMLCanvasElement, outName: string): Promise<File> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b && b.size > 0 ? resolve(b) : reject(new Error('PNG encode failed'))),
      'image/png'
    );
  });
  return new File([blob], outName, { type: 'image/png' });
}

async function decodePsdFile(file: File): Promise<DecodedDocumentResult> {
  const buffer = await file.arrayBuffer();
  const head = new Uint8Array(buffer, 0, Math.min(8, buffer.byteLength));
  // 8BPS
  if (!hasMagicBytes(head, [0x38, 0x42, 0x50, 0x53])) {
    return {
      status: 'legacy-warning',
      sourceExt: 'psd',
      signature: 'Invalid PSD Header',
      noteBn: 'ফাইলটি .psd হিসেবে নামাঙ্কিত হলেও বৈধ 8BPS PSD হেডার পাওয়া যায়নি।',
      noteEn: 'File ends with .psd but does not contain a valid 8BPS Photoshop signature.',
    };
  }

  const { readPsd } = await import('ag-psd');
  const psd = readPsd(buffer, {
    skipThumbnail: true,
    useImageData: false,
  });

  const srcCanvas = psd.canvas as HTMLCanvasElement | undefined;
  let exportCanvas: HTMLCanvasElement | null = null;
  try {
    const w = psd.width || srcCanvas?.width || 0;
    const h = psd.height || srcCanvas?.height || 0;
    if (w <= 0 || h <= 0) {
      throw new Error('PSD dimensions are empty.');
    }

    if (srcCanvas && srcCanvas.width > 0 && srcCanvas.height > 0) {
      const cap = 2400;
      const scale = Math.min(1, cap / Math.max(srcCanvas.width, srcCanvas.height));
      if (scale < 1) {
        exportCanvas = document.createElement('canvas');
        exportCanvas.width = Math.max(1, Math.round(srcCanvas.width * scale));
        exportCanvas.height = Math.max(1, Math.round(srcCanvas.height * scale));
        const ctx = exportCanvas.getContext('2d');
        ctx?.drawImage(srcCanvas, 0, 0, exportCanvas.width, exportCanvas.height);
      } else {
        exportCanvas = srcCanvas;
      }
    } else if (psd.children && psd.children.length > 0) {
      exportCanvas = document.createElement('canvas');
      const cap = 2400;
      const scale = Math.min(1, cap / Math.max(w, h));
      exportCanvas.width = Math.max(1, Math.round(w * scale));
      exportCanvas.height = Math.max(1, Math.round(h * scale));
      const ctx = exportCanvas.getContext('2d');
      if (ctx) {
        for (const layer of psd.children) {
          if (layer.hidden || !layer.canvas) continue;
          ctx.save();
          ctx.globalAlpha = typeof layer.opacity === 'number' ? layer.opacity : 1;
          ctx.drawImage(
            layer.canvas,
            Math.round((layer.left || 0) * scale),
            Math.round((layer.top || 0) * scale),
            Math.round(layer.canvas.width * scale),
            Math.round(layer.canvas.height * scale)
          );
          ctx.restore();
        }
      }
    } else {
      return {
        status: 'legacy-warning',
        sourceExt: 'psd',
        signature: 'PSD (No Composite)',
        noteBn: 'PSD ফাইলে কম্পোজিট প্রিভিউ নেই (Maximize Compatibility চালু করে সেভ করুন)।',
        noteEn: 'PSD lacks composite image data. Re-save in Photoshop with Maximize Compatibility.',
      };
    }

    const outFile = await canvasToPngFile(
      exportCanvas,
      `${sanitizeBaseName(file.name)}_psd.png`
    );
    return {
      status: 'decoded',
      file: outFile,
      sourceExt: 'psd',
      sourceSignature: 'PSD',
      pageCount: 1,
      noteBn: `${file.name} (PSD ${w}×${h}) সফলভাবে PNG-তে ডিকোড হয়েছে।`,
      noteEn: `Decoded PSD (${w}×${h}) to editable PNG cleanly via local ag-psd engine.`,
    };
  } finally {
    if (exportCanvas) {
      exportCanvas.width = 0;
      exportCanvas.height = 0;
    }
    if (srcCanvas && srcCanvas !== exportCanvas) {
      srcCanvas.width = 0;
      srcCanvas.height = 0;
    }
  }
}

async function decodePdfOrPdfBackedAi(
  file: File,
  ext: 'pdf' | 'ai'
): Promise<DecodedDocumentResult> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const isPdfHeader = hasMagicBytes(bytes, [0x25, 0x50, 0x44, 0x46]); // %PDF

  if (!isPdfHeader) {
    return {
      status: 'legacy-warning',
      sourceExt: ext,
      signature: ext === 'ai' ? 'AI (Legacy PostScript)' : 'Invalid PDF Header',
      noteBn:
        ext === 'ai'
          ? 'পুরোনো PostScript .AI ফাইলে PDF কম্প্যাটিবিলিটি নেই — Illustrator থেকে PDF বা PNG/SVG এক্সপোর্ট করুন।'
          : 'বৈধ %PDF- হেডার পাওয়া যায়নি।',
      noteEn:
        ext === 'ai'
          ? 'Legacy PostScript .AI lacks PDF stream. Save with "Create PDF Compatible File" or export PNG/SVG.'
          : 'File does not start with a valid %PDF- signature.',
    };
  }

  const pdfjsLib = await import('pdfjs-dist');
  const workerMod = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;

  const loadingTask = pdfjsLib.getDocument({
    data: bytes,
    useSystemFonts: true,
  });

  const doc = await loadingTask.promise;
  let canvas: HTMLCanvasElement | null = null;
  let page: Awaited<ReturnType<typeof doc.getPage>> | null = null;

  try {
    page = await doc.getPage(1);
    const baseVp = page.getViewport({ scale: 1 });
    const maxDim = Math.max(baseVp.width, baseVp.height, 1);
    const targetLongSide = Math.min(2400, Math.max(1200, Math.round(maxDim * 2)));
    const scale = targetLongSide / maxDim;
    const viewport = page.getViewport({ scale });

    canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable for PDF rendering.');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvasContext: ctx,
      viewport,
      canvas,
    }).promise;

    const suffix = ext === 'ai' ? '_ai' : '_pdf_p1';
    const outFile = await canvasToPngFile(canvas, `${sanitizeBaseName(file.name)}${suffix}.png`);

    return {
      status: 'decoded',
      file: outFile,
      sourceExt: ext,
      sourceSignature: ext === 'ai' ? 'AI-PDF' : 'PDF',
      pageCount: doc.numPages,
      noteBn: `${file.name} (${ext.toUpperCase()} পৃষ্ঠা ১/${doc.numPages}) সফলভাবে PNG-তে ডিকোড হয়েছে।`,
      noteEn: `Decoded ${ext.toUpperCase()} page 1/${doc.numPages} (${canvas.width}×${canvas.height}) to editable PNG via pdfjs-dist.`,
    };
  } finally {
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
    try {
      page?.cleanup();
    } catch {
      // ignore
    }
    try {
      await doc.cleanup();
      await loadingTask.destroy();
    } catch {
      // ignore
    }
  }
}

export async function decodeDocumentToPngFile(file: File): Promise<DecodedDocumentResult> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';

  if (ext === 'cdr') {
    return {
      status: 'legacy-warning',
      sourceExt: 'cdr',
      signature: 'CDR (CorelDRAW)',
      noteBn:
        'সতর্কতা: CorelDRAW (.CDR) প্রোপ্রাইটারি ফরম্যাট ব্রাউজারে সরাসরি ডিকোড হয় না — CorelDRAW থেকে PNG/SVG/PDF হিসেবে এক্সপোর্ট করে আপলোড করুন।',
      noteEn:
        'Safe warning: Legacy CorelDRAW (.CDR) is a proprietary binary format. Export as PNG, SVG, or PDF from CorelDRAW.',
    };
  }

  if (ext === 'psd') {
    return decodePsdFile(file);
  }

  if (ext === 'pdf' || ext === 'ai') {
    return decodePdfOrPdfBackedAi(file, ext);
  }

  return {
    status: 'legacy-warning',
    sourceExt: ext,
    signature: ext.toUpperCase(),
    noteBn: `.${ext.toUpperCase()} ফরম্যাট এখানে ডিকোডযোগ্য নয়।`,
    noteEn: `.${ext.toUpperCase()} is not a decodable design/PDF source.`,
  };
}
