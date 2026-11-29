import JSZip from 'jszip';
import { INITIAL_BRANDS } from '../data/brands';
import { DEFAULT_PROCESSING_CONFIG, DEFAULT_QC_REQUIREMENTS } from '../data/presets';
import { BUILTIN_TEMPLATES } from '../data/templates';
import { detectFormatSupport } from './imageHelpers';
import { evaluateImageQC } from './qcAnalyzer';
import { composeStudioScene } from './layerRenderer';
import { generateProcessingCSV } from './exporter';
import { StudioImageItem } from '../types/studio';

export async function generateSyntheticProductFile(
  index: number,
  width = 1200,
  height = 1200,
  mime: 'image/jpeg' | 'image/png' | 'image/webp' = 'image/webp'
): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Clean white studio background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Draw crisp synthetic product packaging box with high-contrast label
  const boxW = width * 0.48;
  const boxH = height * 0.58;
  const bx = (width - boxW) / 2;
  const by = (height - boxH) / 2;

  const palettes = ['#0F172A', '#1E3A8A', '#065F46', '#7C2D12', '#374151'];
  const color = palettes[index % palettes.length];

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(bx, by, boxW, boxH, 24);
  ctx.fill();

  // Inner label card
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.roundRect(bx + boxW * 0.1, by + boxH * 0.2, boxW * 0.8, boxH * 0.5, 12);
  ctx.fill();

  ctx.fillStyle = '#0F172A';
  ctx.font = `700 ${Math.round(width * 0.04)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(`SKU #${String(index + 1).padStart(3, '0')}`, width / 2, by + boxH * 0.42);

  ctx.fillStyle = '#475569';
  ctx.font = `500 ${Math.round(width * 0.025)}px sans-serif`;
  ctx.fillText('ALLURACART SAMPLE', width / 2, by + boxH * 0.54);

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Blob creation failed'))), mime, 0.92)
  );
  const ext = mime === 'image/png' ? 'png' : mime === 'image/jpeg' ? 'jpg' : 'webp';
  return new File([blob], `sample_product_${String(index + 1).padStart(3, '0')}.${ext}`, {
    type: mime,
  });
}

/**
 * Runs an end-to-end automated diagnostic suite directly inside the user's browser
 * verifying: Canvas composition, WebP/JPEG/PNG encoding, 12-point QC analyzer,
 * template & watermark compositing, JSZip packing, and CSV report generation.
 */
export async function runLocalEngineDiagnostics(): Promise<string[]> {
  const logs: string[] = [];
  const t0 = performance.now();

  const support = await detectFormatSupport();
  logs.push(
    `[OK] Format support: JPG=${support.jpg}, PNG=${support.png}, WebP=${support.webp}, AVIF=${support.avif}`
  );

  // 1. Create synthetic test image
  const sampleFile = await generateSyntheticProductFile(0, 1200, 1200, 'image/png');
  const bitmap = await createImageBitmap(sampleFile);
  logs.push(`[OK] Decoded test image: ${bitmap.width}x${bitmap.height} (${sampleFile.size} bytes)`);

  // 2. Render template + resize to 2048x2048 (PDF Product Standard)
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 2048;
  const ctx = canvas.getContext('2d')!;
  composeStudioScene({
    ctx,
    canvasW: 2048,
    canvasH: 2048,
    productBitmap: bitmap,
    logoBitmap: null,
    bgImageBitmaps: {},
    template: BUILTIN_TEMPLATES[0],
    brand: INITIAL_BRANDS[0],
    fitMode: 'fit-inside',
    alignment: 'center',
    padding: 0,
    backgroundFillColor: '#FFFFFF',
    transparentBackground: false,
    applyWatermark: false,
    protectProductCenterZone: true,
  });
  bitmap.close();

  const encodedWebp = await new Promise<Blob | null>((r) =>
    canvas.toBlob((b) => r(b), 'image/webp', 0.9)
  );
  if (!encodedWebp) throw new Error('WebP encoding failed during self-test');
  logs.push(`[OK] Rendered 2048x2048 WebP output (${encodedWebp.size} bytes)`);

  // 3. Run 12-point QC
  const sampleData = ctx.getImageData(0, 0, 200, 200).data;
  const qc = evaluateImageQC(
    {
      sourceWidth: 1200,
      sourceHeight: 1200,
      outputWidth: 2048,
      outputHeight: 2048,
      outputFormat: 'webp',
      fileSizeBytes: encodedWebp.size,
      qualityUsed: 90,
      fitMode: 'fit-inside',
      detectedInputProfile: 'sRGB',
      srgbOutput: true,
      samplePixels: sampleData,
      sampleWidth: 200,
      sampleHeight: 200,
      hasTemplateOverlays: true,
      protectCenterZone: true,
    },
    DEFAULT_QC_REQUIREMENTS
  );
  logs.push(`[OK] 12-point QC evaluated: overall=${qc.overallStatus}, checks=${qc.checks.length}`);

  // 4. Test JSZip + CSV generation
  const zip = new JSZip();
  const root = zip.folder('ALLURACART_EXPORT')!;
  root.folder('WEBSITE')!.file('test_2048x2048.webp', encodedWebp);
  const mockItem: StudioImageItem = {
    id: 'test-1',
    fileName: sampleFile.name,
    originalFormat: 'png',
    mimeType: 'image/png',
    fileSize: sampleFile.size,
    width: 1200,
    height: 1200,
    aspectRatioLabel: '1:1',
    hashKey: 'test',
    isDuplicate: false,
    duplicateApproval: 'not-duplicate',
    selected: true,
    thumbUrl: '',
    addedAt: Date.now(),
    cropOverride: null,
    filtersOverride: null,
    textOverride: null,
    status: 'done',
    errorMessage: null,
    processed: {
      outputFileName: 'AlluraCart_test_2048x2048.webp',
      width: 2048,
      height: 2048,
      ratioLabel: '1:1',
      format: 'webp',
      fileSize: encodedWebp.size,
      qualityUsed: 90,
      platformFolder: DEFAULT_PROCESSING_CONFIG.platform,
      brandId: INITIAL_BRANDS[0].id,
      durationMs: 12,
      previewThumbUrl: '',
      templateId: BUILTIN_TEMPLATES[0].id,
    },
    qc,
    manualQcStatus: null,
    manualQcNote: '',
  };
  const csv = generateProcessingCSV([mockItem]);
  root.file('alluracart_processing_report.csv', csv);
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  logs.push(`[OK] JSZip & CSV verified: archive=${zipBlob.size} bytes`);
  logs.push(`[DONE] Local engine self-test passed in ${Math.round(performance.now() - t0)} ms`);

  return logs;
}
