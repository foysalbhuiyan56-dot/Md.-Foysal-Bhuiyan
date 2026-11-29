import Pica from 'pica';
import { DEFAULT_PDF_SUITE_IDS, SIZE_PRESETS } from '../data/presets';
import {
  BatchTelemetryState,
  BrandProfile,
  DesignTemplate,
  OutputFormat,
  ProcessedVariantOutput,
  ProcessingConfig,
  QCRequirements,
  StudioImageItem,
} from '../types/studio';
import {
  buildOutputFileName,
  computeAspectRatioLabel,
  detectColorProfileFromBlob,
  getMimeForFormat,
} from './imageHelpers';
import { composeStudioScene } from './layerRenderer';
import { computeAdaptiveSchedule, sampleMemoryState } from './memoryMonitor';
import { computePixelHeuristics, evaluateImageQC } from './qcAnalyzer';
import { getOriginalBlob, getStorageEstimate, saveProcessedBlobsBatch } from './storage';
import type {
  WorkerProcessRequest,
  WorkerProcessResponse,
  WorkerTargetSpec,
  WorkerVariantResult,
} from '../workers/imageWorker';

const picaInstance = (Pica as unknown as (opts?: unknown) => {
  resize: (
    from: HTMLCanvasElement | HTMLImageElement | ImageBitmap,
    to: HTMLCanvasElement,
    options?: { quality?: 0 | 1 | 2 | 3 }
  ) => Promise<HTMLCanvasElement>;
})();

async function dataUrlToBlob(dataUrl: string | null): Promise<Blob | null> {
  if (!dataUrl) return null;
  try {
    const res = await fetch(dataUrl);
    return await res.blob();
  } catch {
    return null;
  }
}

async function loadHtmlImage(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Unable to decode image'));
    };
    img.src = url;
  });
}

export function resolveBatchTargets(config: ProcessingConfig): WorkerTargetSpec[] {
  if (config.executionMode === 'pdf-suite') {
    const ids =
      config.enabledPdfPresetIds && config.enabledPdfPresetIds.length > 0
        ? config.enabledPdfPresetIds
        : DEFAULT_PDF_SUITE_IDS;
    const found = ids
      .map((id) => SIZE_PRESETS.find((p) => p.id === id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));

    if (found.length > 0) {
      return found.map((p) => ({
        presetId: p.id,
        presetName: p.name,
        platform: p.platform,
        width: p.width,
        height: p.height,
        ratioLabel: p.ratioLabel,
      }));
    }
  }

  const singlePreset = SIZE_PRESETS.find((p) => p.id === config.activePresetId);
  return [
    {
      presetId: singlePreset?.id || config.activePresetId || 'custom',
      presetName: singlePreset?.name || `Custom ${config.width}×${config.height}`,
      platform: config.platform,
      width: Math.max(16, Math.round(config.width)),
      height: Math.max(16, Math.round(config.height)),
      ratioLabel: config.customRatio,
    },
  ];
}

async function processOnMainThreadWithPica(
  item: StudioImageItem,
  originalBlob: Blob,
  logoBlob: Blob | null,
  bgBlobs: Record<string, Blob>,
  config: ProcessingConfig,
  brand: BrandProfile,
  template: DesignTemplate | null,
  targets: WorkerTargetSpec[]
): Promise<WorkerProcessResponse> {
  const start = performance.now();
  const productImg = await loadHtmlImage(originalBlob);
  const logoImg = logoBlob ? await loadHtmlImage(logoBlob) : null;
  const bgImgs: Record<string, HTMLImageElement> = {};
  for (const [k, b] of Object.entries(bgBlobs)) {
    bgImgs[k] = await loadHtmlImage(b);
  }

  const mime = getMimeForFormat(config.format);
  const variants: WorkerVariantResult[] = [];

  for (const tgt of targets) {
    const vStart = performance.now();
    const outW = Math.max(16, Math.round(tgt.width));
    const outH = Math.max(16, Math.round(tgt.height));
    const targetFormat = tgt.format || config.format;
    const targetMime = getMimeForFormat(targetFormat);
    const targetMaxKB = tgt.maxFileSizeKB !== undefined ? tgt.maxFileSizeKB : config.maxFileSizeKB;
    const targetFilters = item.filtersOverride || tgt.filters || config.filters;

    const outCanvas = document.createElement('canvas');
    outCanvas.width = outW;
    outCanvas.height = outH;
    const sampleCanvas = document.createElement('canvas');
    const thumbCanvas = document.createElement('canvas');

    try {
      const ctx = outCanvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D unavailable');

      if (!config.applyActiveTemplateInBulk && config.fitMode === 'stretch' && !item.cropOverride && !tgt.filters) {
        const srcCanvas = document.createElement('canvas');
        try {
          srcCanvas.width = productImg.naturalWidth;
          srcCanvas.height = productImg.naturalHeight;
          const sCtx = srcCanvas.getContext('2d');
          sCtx?.drawImage(productImg, 0, 0);
          await picaInstance.resize(srcCanvas, outCanvas, { quality: 3 });
        } finally {
          srcCanvas.width = 0;
          srcCanvas.height = 0;
        }
      } else {
        composeStudioScene({
          ctx,
          canvasW: outW,
          canvasH: outH,
          productBitmap: productImg,
          logoBitmap: logoImg,
          bgImageBitmaps: bgImgs,
          template: config.applyActiveTemplateInBulk ? template : null,
          brand,
          fitMode: config.fitMode,
          alignment: config.alignment,
          padding: config.padding,
          backgroundFillColor: config.backgroundFillColor,
          transparentBackground:
            config.transparentBackground &&
            (targetFormat === 'png' || targetFormat === 'webp' || targetFormat === 'avif'),
          cropOverride: item.cropOverride,
          filters: targetFilters,
          textOverrides: item.textOverride,
          applyWatermark: brand.watermark.enabled && (config.applyBrandLogoInBulk || !template),
          protectProductCenterZone: config.protectProductCenterZone,
        });
      }

      const sampleScale = Math.min(1, 128 / Math.max(outW, outH));
      const sw = Math.max(16, Math.round(outW * sampleScale));
      const sh = Math.max(16, Math.round(outH * sampleScale));
      sampleCanvas.width = sw;
      sampleCanvas.height = sh;
      await picaInstance.resize(outCanvas, sampleCanvas, { quality: 2 });
      const samplePixels =
        sampleCanvas.getContext('2d')?.getImageData(0, 0, sw, sh).data ||
        new Uint8ClampedArray(sw * sh * 4);
      const heuristics = computePixelHeuristics(samplePixels, sw, sh);

      const thumbScale = Math.min(1, 140 / Math.max(outW, outH));
      const tw = Math.max(16, Math.round(outW * thumbScale));
      const th = Math.max(16, Math.round(outH * thumbScale));
      thumbCanvas.width = tw;
      thumbCanvas.height = th;
      thumbCanvas.getContext('2d')?.drawImage(outCanvas, 0, 0, tw, th);
      const previewThumbBlob = await new Promise<Blob | null>((r) =>
        thumbCanvas.toBlob((b) => r(b), 'image/webp', 0.68)
      );

      const toBlobQ = (q: number) =>
        new Promise<Blob>((resolve, reject) =>
          outCanvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error('Encoding failed'))),
            targetMime,
            Math.max(0.1, Math.min(1, q / 100))
          )
        );

      let qualityUsed = config.quality;
      let outputBlob = await toBlobQ(qualityUsed);
      if (targetMaxKB && targetFormat !== 'png' && outputBlob.size > targetMaxKB * 1024) {
        let low = 15;
        let high = config.quality;
        for (let i = 0; i < 6; i++) {
          const mid = Math.round((low + high) / 2);
          const test = await toBlobQ(mid);
          if (test.size <= targetMaxKB * 1024) {
            outputBlob = test;
            qualityUsed = mid;
            low = mid + 1;
          } else {
            high = mid - 1;
          }
        }
      }

      variants.push({
        presetId: tgt.presetId,
        presetName: tgt.presetName,
        platform: tgt.platform,
        ratioLabel: tgt.ratioLabel,
        outputBlob,
        outputMime: outputBlob.type || targetMime || mime,
        previewThumbBlob: previewThumbBlob || undefined,
        outputWidth: outW,
        outputHeight: outH,
        qualityUsed,
        formatUsed: targetFormat,
        heuristics,
        durationMs: Math.round(performance.now() - vStart),
      });
    } finally {
      sampleCanvas.width = 0;
      sampleCanvas.height = 0;
      thumbCanvas.width = 0;
      thumbCanvas.height = 0;
      outCanvas.width = 0;
      outCanvas.height = 0;
    }
  }

  const primary = variants[0];
  return {
    jobId: item.id,
    ok: true,
    outputBlob: primary.outputBlob,
    previewThumbBlob: primary.previewThumbBlob,
    sourceWidth: productImg.naturalWidth,
    sourceHeight: productImg.naturalHeight,
    outputWidth: primary.outputWidth,
    outputHeight: primary.outputHeight,
    qualityUsed: primary.qualityUsed,
    formatUsed: primary.formatUsed,
    heuristics: primary.heuristics,
    durationMs: Math.round(performance.now() - start),
    variants,
  };
}

class WorkerPool {
  private workers: Worker[] = [];
  private busy = new Set<Worker>();
  private workerJob = new Map<Worker, string>();
  private pending = new Map<
    string,
    { resolve: (res: WorkerProcessResponse) => void; reject: (err: Error) => void }
  >();
  private rrIdx = 0;

  private spawnWorker(): Worker {
    const w = new Worker(new URL('../workers/imageWorker.ts', import.meta.url), {
      type: 'module',
    });
    w.onmessage = (e: MessageEvent<WorkerProcessResponse>) => {
      this.busy.delete(w);
      this.workerJob.delete(w);
      const handler = this.pending.get(e.data.jobId);
      if (handler) {
        this.pending.delete(e.data.jobId);
        handler.resolve(e.data);
      }
    };
    w.onerror = () => {
      const failedJobId = this.workerJob.get(w);
      this.busy.delete(w);
      this.workerJob.delete(w);
      if (failedJobId) {
        const handler = this.pending.get(failedJobId);
        if (handler) {
          this.pending.delete(failedJobId);
          handler.resolve({
            jobId: failedJobId,
            ok: false,
            error: 'Worker crashed; falling back to main-thread Pica engine.',
          });
        }
      }
      this.workers = this.workers.filter((item) => item !== w);
      try {
        w.terminate();
      } catch {
        // ignore termination error
      }
    };
    return w;
  }

  ensureSize(count: number) {
    const target = Math.max(1, Math.min(8, count));
    while (this.workers.length < target) {
      this.workers.push(this.spawnWorker());
    }
  }

  async runJob(req: WorkerProcessRequest, concurrency: number): Promise<WorkerProcessResponse> {
    this.ensureSize(concurrency);
    let worker = this.workers.find((w) => !this.busy.has(w));
    if (!worker) {
      worker = this.workers[this.rrIdx % this.workers.length];
      this.rrIdx++;
    }
    this.busy.add(worker);
    this.workerJob.set(worker, req.jobId);
    return new Promise((resolve, reject) => {
      this.pending.set(req.jobId, { resolve, reject });
      worker.postMessage(req);
    });
  }

  terminateAll() {
    this.workers.forEach((w) => w.terminate());
    this.workers = [];
    this.busy.clear();
    this.workerJob.clear();
    this.pending.clear();
  }
}

const pool = new WorkerPool();

export interface BatchProgressEvent {
  completed: number;
  total: number;
  succeeded: number;
  failed: number;
}

export async function processImageBatch(params: {
  items: StudioImageItem[];
  config: ProcessingConfig;
  brand: BrandProfile;
  template: DesignTemplate | null;
  qcRequirements: QCRequirements;
  abortSignal: AbortSignal;
  configSignature?: string;
  targetsOverride?: WorkerTargetSpec[];
  skippedCount?: number;
  isPaused?: () => boolean;
  waitWhilePaused?: (signal: AbortSignal) => Promise<void>;
  onItemStart: (id: string) => void;
  onItemComplete: (
    id: string,
    update: Partial<StudioImageItem>
  ) => void;
  onChunkComplete?: (
    chunkSucceededIds: string[],
    chunkFailedIds: string[],
    telemetry: BatchTelemetryState
  ) => Promise<void> | void;
  onProgress: (p: BatchProgressEvent) => void;
  onTelemetry?: (t: BatchTelemetryState) => void;
}): Promise<BatchTelemetryState> {
  const {
    items,
    config,
    brand,
    template,
    qcRequirements,
    abortSignal,
    configSignature,
    targetsOverride,
    skippedCount = 0,
    isPaused,
    waitWhilePaused,
    onItemStart,
    onItemComplete,
    onChunkComplete,
    onProgress,
    onTelemetry,
  } = params;

  const startedAt = performance.now();
  const total = items.length;
  let peakHeapMB = 0;
  let cachedQuota = await getStorageEstimate().catch(() => null);

  const buildTelemetry = (overrides: Partial<BatchTelemetryState> = {}): BatchTelemetryState => {
    const snap = sampleMemoryState();
    if (snap.heapUsedMB !== null && snap.heapUsedMB > peakHeapMB) {
      peakHeapMB = snap.heapUsedMB;
    }
    return {
      completed: 0,
      total,
      succeeded: 0,
      failed: 0,
      skipped: skippedCount,
      currentChunk: 0,
      totalChunks: 1,
      adaptiveChunkSize: Math.min(total, config.batchSizeLimit || 500),
      adaptiveConcurrency: config.concurrency,
      memoryPressure: snap.pressure,
      heapUsedMB: snap.heapUsedMB,
      heapLimitMB: snap.heapLimitMB,
      peakHeapMB,
      quotaUsedMB: cachedQuota?.usageMB ?? null,
      quotaTotalMB: cachedQuota?.quotaMB ?? null,
      elapsedMs: Math.round(performance.now() - startedAt),
      paused: Boolean(isPaused?.()),
      ...overrides,
    };
  };

  if (total === 0) {
    const emptyT = buildTelemetry();
    onTelemetry?.(emptyT);
    return emptyT;
  }

  const targets = targetsOverride && targetsOverride.length > 0 ? targetsOverride : resolveBatchTargets(config);
  const isMultiVariant = targets.length > 1;
  const maxOutputDim = Math.max(...targets.map((t) => Math.max(t.width, t.height)), 1024);

  const logoBlob = await dataUrlToBlob(brand.logoDataUrl);
  const bgBlobs: Record<string, Blob> = {};
  if (template && config.applyActiveTemplateInBulk) {
    for (const layer of template.layers) {
      if (layer.type === 'background' && layer.fillType === 'image' && layer.backgroundImageDataUrl) {
        const b = await dataUrlToBlob(layer.backgroundImageDataUrl);
        if (b) bgBlobs[layer.id] = b;
      }
    }
  }

  const logoIsSvg = Boolean(brand.logoDataUrl && brand.logoDataUrl.startsWith('data:image/svg+xml'));
  const canUseWorker = typeof OffscreenCanvas !== 'undefined' && !logoIsSvg;

  let completed = 0;
  let succeeded = 0;
  let failed = 0;
  let offset = 0;
  let chunkIndex = 0;

  while (offset < total && !abortSignal.aborted) {
    if (isPaused?.() && waitWhilePaused) {
      onTelemetry?.(
        buildTelemetry({
          completed,
          succeeded,
          failed,
          currentChunk: chunkIndex,
          paused: true,
        })
      );
      await waitWhilePaused(abortSignal);
      if (abortSignal.aborted) break;
    }

    const snap = sampleMemoryState();
    if (snap.heapUsedMB !== null && snap.heapUsedMB > peakHeapMB) {
      peakHeapMB = snap.heapUsedMB;
    }

    const remainingCount = total - offset;
    const schedule = computeAdaptiveSchedule({
      remainingCount,
      requestedConcurrency: config.concurrency,
      batchSizeLimit: config.batchSizeLimit || 2000,
      variantCount: targets.length,
      maxOutputDim,
      snapshot: snap,
    });

    chunkIndex++;
    const estRemainingChunks = Math.ceil(remainingCount / Math.max(1, schedule.chunkSize));
    const totalChunks = chunkIndex - 1 + estRemainingChunks;
    const chunkItems = items.slice(offset, offset + schedule.chunkSize);
    offset += chunkItems.length;

    const chunkSucceededIds: string[] = [];
    const chunkFailedIds: string[] = [];
    const chunkBlobsToPersist: Array<{ id: string; blob: Blob }> = [];
    let chunkCursor = 0;

    onTelemetry?.(
      buildTelemetry({
        completed,
        succeeded,
        failed,
        currentChunk: chunkIndex,
        totalChunks,
        adaptiveChunkSize: chunkItems.length,
        adaptiveConcurrency: schedule.concurrency,
        memoryPressure: schedule.pressure,
        paused: false,
      })
    );

    const runChunkWorker = async (): Promise<void> => {
      while (chunkCursor < chunkItems.length && !abortSignal.aborted) {
        if (isPaused?.() && waitWhilePaused) {
          onTelemetry?.(
            buildTelemetry({
              completed,
              succeeded,
              failed,
              currentChunk: chunkIndex,
              totalChunks,
              adaptiveChunkSize: chunkItems.length,
              adaptiveConcurrency: schedule.concurrency,
              memoryPressure: schedule.pressure,
              paused: true,
            })
          );
          await waitWhilePaused(abortSignal);
          if (abortSignal.aborted || chunkCursor >= chunkItems.length) break;
        }

        const current = chunkItems[chunkCursor++];
        if (!current) break;
        onItemStart(current.id);

        try {
          const originalBlob = await getOriginalBlob(current.id);
          if (!originalBlob) {
            throw new Error('Original file blob missing from IndexedDB. Re-upload this file.');
          }

          const profileHint = await detectColorProfileFromBlob(originalBlob);

          let result: WorkerProcessResponse;
          if (canUseWorker) {
            result = await pool.runJob(
              {
                jobId: current.id,
                originalBlob,
                logoBlob,
                bgBlobs,
                config,
                brand,
                template,
                cropOverride: current.cropOverride,
                filtersOverride: current.filtersOverride,
                textOverrides: current.textOverride,
                targets,
              },
              schedule.concurrency
            );
            if (!result.ok) {
              result = await processOnMainThreadWithPica(
                current,
                originalBlob,
                logoBlob,
                bgBlobs,
                config,
                brand,
                template,
                targets
              );
            }
          } else {
            result = await processOnMainThreadWithPica(
              current,
              originalBlob,
              logoBlob,
              bgBlobs,
              config,
              brand,
              template,
              targets
            );
          }

          const variantResults = result.variants;
          if (!result.ok || !variantResults || variantResults.length === 0) {
            throw new Error(result.error || 'Unknown image processing failure');
          }

          const processedVariants: ProcessedVariantOutput[] = [];

          for (let vIdx = 0; vIdx < variantResults.length; vIdx++) {
            const v = variantResults[vIdx];
            const finalBlob =
              v.outputBlob ||
              (v.outputBuffer
                ? new Blob([v.outputBuffer], {
                    type: v.outputMime || getMimeForFormat(config.format),
                  })
                : null);

            if (!finalBlob) continue;

            const storageKey = isMultiVariant ? `${current.id}__${v.presetId}` : current.id;
            chunkBlobsToPersist.push({ id: storageKey, blob: finalBlob });

            const outW = v.outputWidth;
            const outH = v.outputHeight;
            const formatUsed: OutputFormat = v.formatUsed || config.format;
            const qualityUsed = v.qualityUsed ?? config.quality;

            const thumbBlob =
              v.previewThumbBlob ||
              (v.previewThumbBuffer
                ? new Blob([v.previewThumbBuffer], { type: 'image/webp' })
                : null);

            const prevThumb = current.processedVariants?.[vIdx]?.previewThumbUrl;
            if (prevThumb && prevThumb.startsWith('blob:') && prevThumb !== current.thumbUrl) {
              URL.revokeObjectURL(prevThumb);
            }
            if (
              vIdx === 0 &&
              current.processed?.previewThumbUrl &&
              current.processed.previewThumbUrl.startsWith('blob:') &&
              current.processed.previewThumbUrl !== current.thumbUrl &&
              current.processed.previewThumbUrl !== prevThumb
            ) {
              URL.revokeObjectURL(current.processed.previewThumbUrl);
            }

            const previewThumbUrl = thumbBlob
              ? URL.createObjectURL(thumbBlob)
              : current.thumbUrl;

            const variantQcReqs: QCRequirements = isMultiVariant
              ? {
                  ...qcRequirements,
                  minWidth: outW,
                  minHeight: outH,
                  requiredRatio: v.ratioLabel || computeAspectRatioLabel(outW, outH),
                }
              : qcRequirements;

            const variantQc = evaluateImageQC(
              {
                sourceWidth: result.sourceWidth || current.width,
                sourceHeight: result.sourceHeight || current.height,
                outputWidth: outW,
                outputHeight: outH,
                outputFormat: formatUsed,
                fileSizeBytes: finalBlob.size,
                qualityUsed,
                fitMode: config.fitMode,
                detectedInputProfile: profileHint,
                srgbOutput: config.srgbOutput,
                precomputedHeuristics: v.heuristics || result.heuristics,
                samplePixels: v.samplePixels,
                sampleWidth: v.sampleWidth,
                sampleHeight: v.sampleHeight,
                hasTemplateOverlays: Boolean(config.applyActiveTemplateInBulk && template),
                protectCenterZone: config.protectProductCenterZone,
              },
              variantQcReqs
            );

            const presetTag = isMultiVariant ? v.presetId.replace(/^pdf-/, '') : undefined;
            const outputFileName = buildOutputFileName(
              current.fileName,
              outW,
              outH,
              formatUsed,
              brand.name,
              presetTag
            );

            processedVariants.push({
              presetId: v.presetId,
              presetName: v.presetName,
              storageKey,
              outputFileName,
              width: outW,
              height: outH,
              ratioLabel: computeAspectRatioLabel(outW, outH),
              format: formatUsed,
              fileSize: finalBlob.size,
              qualityUsed,
              platformFolder: v.platform,
              brandId: brand.id,
              durationMs: v.durationMs || 0,
              previewThumbUrl,
              templateId: config.applyActiveTemplateInBulk && template ? template.id : null,
              qc: variantQc,
              manualQcStatus: null,
            });
          }

          if (processedVariants.length === 0) {
            throw new Error('No variant blobs produced during image encoding');
          }

          // Flush periodically inside large multi-variant chunks so memory stays bounded
          if (chunkBlobsToPersist.length >= 25) {
            const batchSlice = chunkBlobsToPersist.splice(0, chunkBlobsToPersist.length);
            await saveProcessedBlobsBatch(batchSlice);
          }

          const primaryVariant =
            processedVariants.find((pv) => pv.presetId === 'pdf-ecom-product') ||
            processedVariants[0];

          succeeded++;
          completed++;
          chunkSucceededIds.push(current.id);

          onItemComplete(current.id, {
            status: 'done',
            errorMessage: null,
            lastConfigSignature: configSignature,
            processed: {
              outputFileName: primaryVariant.outputFileName,
              width: primaryVariant.width,
              height: primaryVariant.height,
              ratioLabel: primaryVariant.ratioLabel,
              format: primaryVariant.format,
              fileSize: primaryVariant.fileSize,
              qualityUsed: primaryVariant.qualityUsed,
              platformFolder: primaryVariant.platformFolder,
              brandId: primaryVariant.brandId,
              durationMs: result.durationMs || primaryVariant.durationMs,
              previewThumbUrl: primaryVariant.previewThumbUrl,
              templateId: primaryVariant.templateId,
            },
            processedVariants,
            qc: primaryVariant.qc,
          });
        } catch (err) {
          failed++;
          completed++;
          chunkFailedIds.push(current.id);
          onItemComplete(current.id, {
            status: 'error',
            errorMessage: err instanceof Error ? err.message : 'Processing failed',
          });
        }

        onProgress({ completed, total, succeeded, failed });
      }
    };

    const activeWorkers = Math.max(1, Math.min(schedule.concurrency, chunkItems.length));
    await Promise.all(Array.from({ length: activeWorkers }, () => runChunkWorker()));

    // Flush remaining blobs from this micro-chunk to IndexedDB before releasing chunk references
    if (chunkBlobsToPersist.length > 0) {
      await saveProcessedBlobsBatch(chunkBlobsToPersist.splice(0, chunkBlobsToPersist.length));
    }
    cachedQuota = await getStorageEstimate().catch(() => cachedQuota);

    const chunkTelemetry = buildTelemetry({
      completed,
      succeeded,
      failed,
      currentChunk: chunkIndex,
      totalChunks,
      adaptiveChunkSize: chunkItems.length,
      adaptiveConcurrency: schedule.concurrency,
      memoryPressure: schedule.pressure,
      paused: Boolean(isPaused?.()),
    });

    onTelemetry?.(chunkTelemetry);
    await onChunkComplete?.(chunkSucceededIds, chunkFailedIds, chunkTelemetry);

    // Yield briefly between micro-chunks so V8 / Canvas GC reclaims memory cleanly
    if (offset < total && !abortSignal.aborted) {
      await new Promise((r) => setTimeout(r, schedule.yieldMs));
    }
  }

  // Terminate worker pool after large runs or abort to immediately drop worker RAM to 0
  if (abortSignal.aborted || total >= 150) {
    pool.terminateAll();
  }

  const finalTelemetry = buildTelemetry({
    completed,
    succeeded,
    failed,
    currentChunk: chunkIndex,
    totalChunks: Math.max(1, chunkIndex),
    adaptiveConcurrency: 0,
    paused: false,
  });
  onTelemetry?.(finalTelemetry);
  return finalTelemetry;
}

