import { BatchSizeLimit, MemoryPressureLevel, ProcessingConfig } from '../types/studio';

export interface MemorySnapshot {
  heapUsedMB: number | null;
  heapLimitMB: number | null;
  heapRatio: number | null;
  deviceMemoryGB: number | null;
  hardwareThreads: number;
  pressure: MemoryPressureLevel;
}

interface PerformanceMemoryLike {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
}

export function sampleMemoryState(): MemorySnapshot {
  const perf = performance as unknown as { memory?: PerformanceMemoryLike };
  const nav = navigator as unknown as { deviceMemory?: number; hardwareConcurrency?: number };

  const deviceMemoryGB = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null;
  const hardwareThreads = Math.max(1, nav.hardwareConcurrency || 4);

  if (perf?.memory && perf.memory.jsHeapSizeLimit > 0) {
    const heapUsedMB = Math.round((perf.memory.usedJSHeapSize / (1024 * 1024)) * 10) / 10;
    const heapLimitMB = Math.round((perf.memory.jsHeapSizeLimit / (1024 * 1024)) * 10) / 10;
    const heapRatio = perf.memory.usedJSHeapSize / perf.memory.jsHeapSizeLimit;

    let pressure: MemoryPressureLevel = 'low';
    if (heapRatio >= 0.72 || heapUsedMB >= 750) {
      pressure = 'high';
    } else if (heapRatio >= 0.5 || heapUsedMB >= 420) {
      pressure = 'moderate';
    }

    return {
      heapUsedMB,
      heapLimitMB,
      heapRatio,
      deviceMemoryGB,
      hardwareThreads,
      pressure,
    };
  }

  // Fallback heuristic on browsers without performance.memory (Firefox/Safari)
  const pressure: MemoryPressureLevel =
    deviceMemoryGB !== null && deviceMemoryGB <= 4 ? 'moderate' : 'low';

  return {
    heapUsedMB: null,
    heapLimitMB: null,
    heapRatio: null,
    deviceMemoryGB,
    hardwareThreads,
    pressure,
  };
}

export function computeAdaptiveSchedule(params: {
  remainingCount: number;
  requestedConcurrency: number;
  batchSizeLimit: BatchSizeLimit;
  variantCount: number;
  maxOutputDim?: number;
  snapshot: MemorySnapshot;
}): {
  chunkSize: number;
  concurrency: number;
  yieldMs: number;
  pressure: MemoryPressureLevel;
} {
  const { remainingCount, requestedConcurrency, batchSizeLimit, variantCount, maxOutputDim = 1024, snapshot } =
    params;
  const maxSafeThreads = Math.max(1, Math.min(4, snapshot.hardwareThreads, requestedConcurrency));

  // Multi-variant PDF suite produces up to 17 outputs per item; keep chunks tighter
  if (variantCount > 4) {
    const chunkSize =
      snapshot.pressure === 'high' ? 4 : snapshot.pressure === 'moderate' ? 8 : 12;
    const concurrency = snapshot.pressure === 'high' ? 1 : Math.min(2, maxSafeThreads);
    const yieldMs = snapshot.pressure === 'high' ? 90 : 35;
    return {
      chunkSize: Math.min(remainingCount, chunkSize),
      concurrency,
      yieldMs,
      pressure: snapshot.pressure,
    };
  }

  let baseChunk = 50;
  if (batchSizeLimit <= 50) baseChunk = 25;
  else if (batchSizeLimit <= 100) baseChunk = 30;
  else if (batchSizeLimit <= 250) baseChunk = 40;
  else baseChunk = 50;

  // Enforce tighter micro-batches for 2K/4K high-pixel streaming
  if (maxOutputDim >= 3600) {
    baseChunk = Math.min(baseChunk, 20);
  } else if (maxOutputDim >= 2000) {
    baseChunk = Math.min(baseChunk, 50);
  }

  if (snapshot.pressure === 'high') {
    return {
      chunkSize: Math.min(remainingCount, 12),
      concurrency: 1,
      yieldMs: 90,
      pressure: 'high',
    };
  }

  if (snapshot.pressure === 'moderate') {
    return {
      chunkSize: Math.min(remainingCount, Math.min(25, baseChunk)),
      concurrency: Math.min(2, maxSafeThreads),
      yieldMs: 40,
      pressure: 'moderate',
    };
  }

  // Low pressure: controlled pool <= 3 for large single-output or 2K/4K batches to keep peak RAM bounded
  const concurrency =
    remainingCount >= 250 || maxOutputDim >= 2000 ? Math.min(3, maxSafeThreads) : maxSafeThreads;
  return {
    chunkSize: Math.min(remainingCount, baseChunk),
    concurrency,
    yieldMs: maxOutputDim >= 2000 ? 25 : 18,
    pressure: 'low',
  };
}

export function buildConfigSignature(
  config: ProcessingConfig,
  brandId: string,
  templateId: string | null
): string {
  const targetPart =
    config.executionMode === 'pdf-suite'
      ? `pdf:${[...(config.enabledPdfPresetIds || [])].sort().join(',')}`
      : `single:${config.width}x${config.height}:${config.fitMode}:${config.alignment}:${config.padding}`;
  const tplPart = config.applyActiveTemplateInBulk && templateId ? templateId : 'no-tpl';
  const wmPart = config.applyBrandLogoInBulk ? 'wm1' : 'wm0';
  return `${targetPart}|${config.format}:q${config.quality}:kb${config.maxFileSizeKB ?? 'none'}|${brandId}|${tplPart}|${wmPart}|b${config.filters.brightness}:c${config.filters.contrast}:s${config.filters.saturation}`;
}
