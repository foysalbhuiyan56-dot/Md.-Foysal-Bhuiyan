import {
  BrandProfile,
  CropRegion,
  DesignTemplate,
  ImageFilters,
  OutputFormat,
  PlatformCategory,
  ProcessingConfig,
} from '../types/studio';
import { getMimeForFormat } from '../utils/imageHelpers';
import { composeStudioScene } from '../utils/layerRenderer';
import { computePixelHeuristics, PixelHeuristicsResult } from '../utils/qcAnalyzer';

export interface WorkerTargetSpec {
  presetId: string;
  presetName: string;
  platform: PlatformCategory;
  width: number;
  height: number;
  ratioLabel: string;
  filters?: ImageFilters;
  format?: OutputFormat;
  maxFileSizeKB?: number | null;
  dpi?: number;
  safeZonePercent?: number;
}

export interface WorkerProcessRequest {
  jobId: string;
  originalBlob: Blob;
  logoBlob: Blob | null;
  bgBlobs: Record<string, Blob>;
  config: ProcessingConfig;
  brand: BrandProfile;
  template: DesignTemplate | null;
  cropOverride: CropRegion | null;
  filtersOverride: ImageFilters | null;
  textOverrides: Record<string, string> | null;
  targets?: WorkerTargetSpec[];
}

export interface WorkerVariantResult {
  presetId: string;
  presetName: string;
  platform: PlatformCategory;
  ratioLabel: string;
  outputBuffer?: ArrayBuffer;
  outputBlob?: Blob;
  outputMime: string;
  previewThumbBuffer?: ArrayBuffer;
  previewThumbBlob?: Blob;
  outputWidth: number;
  outputHeight: number;
  qualityUsed: number;
  formatUsed: OutputFormat;
  heuristics?: PixelHeuristicsResult;
  samplePixels?: Uint8ClampedArray;
  sampleWidth?: number;
  sampleHeight?: number;
  durationMs: number;
}

export interface WorkerProcessResponse {
  jobId: string;
  ok: boolean;
  error?: string;
  outputBlob?: Blob;
  outputBuffer?: ArrayBuffer;
  outputMime?: string;
  previewThumbBlob?: Blob;
  previewThumbBuffer?: ArrayBuffer;
  sourceWidth?: number;
  sourceHeight?: number;
  outputWidth?: number;
  outputHeight?: number;
  qualityUsed?: number;
  formatUsed?: OutputFormat;
  heuristics?: PixelHeuristicsResult;
  samplePixels?: Uint8ClampedArray;
  sampleWidth?: number;
  sampleHeight?: number;
  durationMs?: number;
  variants?: WorkerVariantResult[];
}

async function encodeWithTargetSize(
  canvas: OffscreenCanvas,
  mime: string,
  initialQuality: number,
  maxFileSizeKB: number | null,
  format: OutputFormat
): Promise<{ blob: Blob; qualityUsed: number }> {
  const qNorm = Math.max(0.1, Math.min(1, initialQuality / 100));
  let blob = await canvas.convertToBlob({ type: mime, quality: qNorm });

  if (!maxFileSizeKB || format === 'png' || blob.size <= maxFileSizeKB * 1024) {
    return { blob, qualityUsed: initialQuality };
  }

  let low = 15;
  let high = initialQuality;
  let bestBlob = blob;
  let bestQ = initialQuality;

  for (let iter = 0; iter < 6; iter++) {
    const mid = Math.round((low + high) / 2);
    const testBlob = await canvas.convertToBlob({
      type: mime,
      quality: Math.max(0.1, Math.min(1, mid / 100)),
    });
    if (testBlob.size <= maxFileSizeKB * 1024) {
      bestBlob = testBlob;
      bestQ = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
    if (low > high) break;
  }

  if (bestBlob.size > maxFileSizeKB * 1024) {
    const minBlob = await canvas.convertToBlob({ type: mime, quality: 0.15 });
    if (minBlob.size < bestBlob.size) {
      return { blob: minBlob, qualityUsed: 15 };
    }
  }

  return { blob: bestBlob, qualityUsed: bestQ };
}

self.onmessage = async (event: MessageEvent<WorkerProcessRequest>) => {
  const start = performance.now();
  const req = event.data;

  try {
    if (typeof OffscreenCanvas === 'undefined') {
      throw new Error('OffscreenCanvas not supported in this browser worker');
    }

    const productBitmap = await createImageBitmap(req.originalBlob);
    const sourceWidth = productBitmap.width;
    const sourceHeight = productBitmap.height;

    const logoBitmap = req.logoBlob ? await createImageBitmap(req.logoBlob) : null;
    const bgBitmaps: Record<string, ImageBitmap> = {};
    for (const [k, b] of Object.entries(req.bgBlobs)) {
      bgBitmaps[k] = await createImageBitmap(b);
    }

    const targetList: WorkerTargetSpec[] =
      req.targets && req.targets.length > 0
        ? req.targets
        : [
            {
              presetId: req.config.activePresetId || 'custom',
              presetName: 'Target Output',
              platform: req.config.platform,
              width: Math.max(16, Math.round(req.config.width)),
              height: Math.max(16, Math.round(req.config.height)),
              ratioLabel: req.config.customRatio,
            },
          ];

    const effectiveFilters = req.filtersOverride || req.config.filters;
    const applyWatermark =
      req.brand.watermark.enabled &&
      (req.config.applyBrandLogoInBulk || !req.template);
    const mime = getMimeForFormat(req.config.format);

    const variants: WorkerVariantResult[] = [];
    const transferables: Transferable[] = [];

    for (const tgt of targetList) {
      const vStart = performance.now();
      const outW = Math.max(16, Math.round(tgt.width));
      const outH = Math.max(16, Math.round(tgt.height));
      const targetFormat = tgt.format || req.config.format;
      const targetMime = getMimeForFormat(targetFormat);
      const targetMaxKB = tgt.maxFileSizeKB !== undefined ? tgt.maxFileSizeKB : req.config.maxFileSizeKB;
      const targetFilters = tgt.filters || effectiveFilters;

      const canvas = new OffscreenCanvas(outW, outH);
      const ctx = canvas.getContext('2d', {
        alpha: targetFormat === 'png' || targetFormat === 'webp' || targetFormat === 'avif',
        colorSpace: req.config.srgbOutput ? 'srgb' : undefined,
      });
      if (!ctx) throw new Error('Unable to acquire 2D OffscreenCanvas context');

      composeStudioScene({
        ctx,
        canvasW: outW,
        canvasH: outH,
        productBitmap,
        logoBitmap,
        bgImageBitmaps: bgBitmaps,
        template: req.config.applyActiveTemplateInBulk ? req.template : null,
        brand: req.brand,
        fitMode: req.config.fitMode,
        alignment: req.config.alignment,
        padding: req.config.padding,
        backgroundFillColor: req.config.backgroundFillColor,
        transparentBackground:
          req.config.transparentBackground &&
          (targetFormat === 'png' || targetFormat === 'webp' || targetFormat === 'avif'),
        cropOverride: req.cropOverride,
        filters: targetFilters,
        textOverrides: req.textOverrides,
        applyWatermark,
        protectProductCenterZone: req.config.protectProductCenterZone,
      });

      // Single compact 128px canvas serves both pixel QC heuristics and preview thumbnail
      const sampleScale = Math.min(1, 128 / Math.max(outW, outH));
      const sw = Math.max(16, Math.round(outW * sampleScale));
      const sh = Math.max(16, Math.round(outH * sampleScale));
      const sampleCanvas = new OffscreenCanvas(sw, sh);
      const sCtx = sampleCanvas.getContext('2d');
      let heuristics: PixelHeuristicsResult;
      if (sCtx) {
        sCtx.imageSmoothingEnabled = true;
        sCtx.imageSmoothingQuality = 'medium';
        sCtx.drawImage(canvas, 0, 0, sw, sh);
        const samplePixels = sCtx.getImageData(0, 0, sw, sh).data;
        heuristics = computePixelHeuristics(samplePixels, sw, sh);
      } else {
        heuristics = computePixelHeuristics(new Uint8ClampedArray(0), 0, 0);
      }

      const [previewThumbBlob, encodedResult] = await Promise.all([
        sampleCanvas.convertToBlob({ type: 'image/webp', quality: 0.65 }),
        encodeWithTargetSize(
          canvas,
          targetMime,
          req.config.quality,
          targetMaxKB,
          targetFormat
        ),
      ]);
      const { blob: outputBlob, qualityUsed } = encodedResult;

      // Immediately release OffscreenCanvas GPU/RAM buffers
      sampleCanvas.width = 0;
      sampleCanvas.height = 0;
      canvas.width = 0;
      canvas.height = 0;

      const [outputBuffer, previewThumbBuffer] = await Promise.all([
        outputBlob.arrayBuffer(),
        previewThumbBlob.arrayBuffer(),
      ]);

      transferables.push(outputBuffer, previewThumbBuffer);
      variants.push({
        presetId: tgt.presetId,
        presetName: tgt.presetName,
        platform: tgt.platform,
        ratioLabel: tgt.ratioLabel,
        outputBuffer,
        outputMime: outputBlob.type || targetMime || mime,
        previewThumbBuffer,
        outputWidth: outW,
        outputHeight: outH,
        qualityUsed,
        formatUsed: targetFormat,
        heuristics,
        durationMs: Math.round(performance.now() - vStart),
      });
    }

    // Free input bitmaps after all variants are rendered
    productBitmap.close();
    if (logoBitmap) logoBitmap.close();
    Object.values(bgBitmaps).forEach((bm) => bm.close());

    const primary = variants[0];
    const response: WorkerProcessResponse = {
      jobId: req.jobId,
      ok: true,
      outputBuffer: primary.outputBuffer,
      outputMime: primary.outputMime,
      previewThumbBuffer: primary.previewThumbBuffer,
      sourceWidth,
      sourceHeight,
      outputWidth: primary.outputWidth,
      outputHeight: primary.outputHeight,
      qualityUsed: primary.qualityUsed,
      formatUsed: primary.formatUsed,
      heuristics: primary.heuristics,
      durationMs: Math.round(performance.now() - start),
      variants,
    };

    self.postMessage(response, { transfer: transferables });
  } catch (err) {
    const response: WorkerProcessResponse = {
      jobId: req.jobId,
      ok: false,
      error: err instanceof Error ? err.message : 'Worker processing failed',
      durationMs: Math.round(performance.now() - start),
    };
    self.postMessage(response);
  }
};
