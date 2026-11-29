import {
  FitMode,
  OutputFormat,
  QCCheckDetail,
  QCReport,
  QCRequirements,
  QCStatus,
} from '../types/studio';
import { formatBytes, parseRatioString } from './imageHelpers';

export interface PixelHeuristicsResult {
  laplacianVariance: number;
  borderWhitePercent: number;
  hasTransparency: boolean;
  blockinessScore: number;
  productCenterCoverage: number;
}

export interface PixelMetricsInput {
  sourceWidth: number;
  sourceHeight: number;
  outputWidth: number;
  outputHeight: number;
  outputFormat: OutputFormat;
  fileSizeBytes: number;
  qualityUsed: number;
  fitMode: FitMode;
  detectedInputProfile: string;
  srgbOutput: boolean;
  /** Sampled ImageData (e.g. max 128px-240px dimension) for fast pixel analysis */
  samplePixels?: Uint8ClampedArray;
  sampleWidth?: number;
  sampleHeight?: number;
  /** Precomputed heuristics inside Web Worker to avoid transferring raw pixel buffers */
  precomputedHeuristics?: PixelHeuristicsResult;
  hasTemplateOverlays: boolean;
  protectCenterZone: boolean;
}

export function computePixelHeuristics(
  pixels: Uint8ClampedArray,
  w: number,
  h: number
): PixelHeuristicsResult {
  const total = w * h;
  if (total === 0) {
    return {
      laplacianVariance: 0,
      borderWhitePercent: 0,
      hasTransparency: false,
      blockinessScore: 0,
      productCenterCoverage: 0,
    };
  }

  const luma = new Float32Array(total);
  let hasTransparency = false;

  for (let i = 0; i < total; i++) {
    const idx = i * 4;
    const r = pixels[idx];
    const g = pixels[idx + 1];
    const b = pixels[idx + 2];
    const a = pixels[idx + 3];
    if (a < 252) hasTransparency = true;
    luma[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  // 1. Laplacian variance on interior pixels (sharpness / blur heuristic)
  let sumLap = 0;
  let sumLapSq = 0;
  let lapCount = 0;
  for (let y = 1; y < h - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const c = row + x;
      const lap =
        luma[c - w] + luma[c + w] + luma[c - 1] + luma[c + 1] - 4 * luma[c];
      sumLap += lap;
      sumLapSq += lap * lap;
      lapCount++;
    }
  }
  const meanLap = lapCount > 0 ? sumLap / lapCount : 0;
  const laplacianVariance =
    lapCount > 0 ? Math.max(0, sumLapSq / lapCount - meanLap * meanLap) : 0;

  // 2. White background compliance on outer 8% perimeter strip
  const marginX = Math.max(2, Math.floor(w * 0.08));
  const marginY = Math.max(2, Math.floor(h * 0.08));
  let borderTotal = 0;
  let borderWhite = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (x < marginX || x >= w - marginX || y < marginY || y >= h - marginY) {
        borderTotal++;
        const idx = (y * w + x) * 4;
        const r = pixels[idx];
        const g = pixels[idx + 1];
        const b = pixels[idx + 2];
        const a = pixels[idx + 3];
        if (a > 240 && r >= 242 && g >= 242 && b >= 242) {
          borderWhite++;
        }
      }
    }
  }
  const borderWhitePercent = borderTotal > 0 ? (borderWhite / borderTotal) * 100 : 0;

  // 3. 8x8 block boundary discontinuity heuristic (compression artifacts)
  let blockDiffSum = 0;
  let blockDiffCount = 0;
  let nonBlockDiffSum = 0;
  let nonBlockDiffCount = 0;

  for (let y = 1; y < h - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const diff = Math.abs(luma[row + x] - luma[row + x - 1]);
      if (x % 8 === 0) {
        blockDiffSum += diff;
        blockDiffCount++;
      } else {
        nonBlockDiffSum += diff;
        nonBlockDiffCount++;
      }
    }
  }
  const avgBlockDiff = blockDiffCount > 0 ? blockDiffSum / blockDiffCount : 0;
  const avgNonBlockDiff = nonBlockDiffCount > 0 ? nonBlockDiffSum / nonBlockDiffCount : 0;
  const blockinessScore = Math.max(0, (avgBlockDiff - avgNonBlockDiff) * 3.5);

  // 4. Product center visibility heuristic (non-flat content ratio inside central 50% box)
  const cx0 = Math.floor(w * 0.25);
  const cx1 = Math.floor(w * 0.75);
  const cy0 = Math.floor(h * 0.25);
  const cy1 = Math.floor(h * 0.75);
  let centerMean = 0;
  let centerCount = 0;
  for (let y = cy0; y < cy1; y++) {
    for (let x = cx0; x < cx1; x++) {
      centerMean += luma[y * w + x];
      centerCount++;
    }
  }
  centerMean = centerCount > 0 ? centerMean / centerCount : 0;
  let centerActive = 0;
  for (let y = cy0; y < cy1; y++) {
    for (let x = cx0; x < cx1; x++) {
      if (Math.abs(luma[y * w + x] - centerMean) > 12) {
        centerActive++;
      }
    }
  }
  const productCenterCoverage = centerCount > 0 ? (centerActive / centerCount) * 100 : 0;

  return {
    laplacianVariance: Math.round(laplacianVariance * 10) / 10,
    borderWhitePercent: Math.round(borderWhitePercent * 10) / 10,
    hasTransparency,
    blockinessScore: Math.round(blockinessScore * 10) / 10,
    productCenterCoverage: Math.round(productCenterCoverage * 10) / 10,
  };
}

export function evaluateImageQC(
  input: PixelMetricsInput,
  reqs: QCRequirements
): QCReport {
  const heuristics =
    input.precomputedHeuristics ||
    computePixelHeuristics(
      input.samplePixels || new Uint8ClampedArray(0),
      input.sampleWidth || 1,
      input.sampleHeight || 1
    );

  const outputRatio = input.outputWidth / Math.max(1, input.outputHeight);
  const targetRatioVal = parseRatioString(reqs.requiredRatio) ?? outputRatio;
  const ratioDiff = Math.abs(outputRatio - targetRatioVal) / targetRatioVal;
  const upscaleFactor = Math.max(
    input.outputWidth / Math.max(1, input.sourceWidth),
    input.outputHeight / Math.max(1, input.sourceHeight)
  );

  const checks: QCCheckDetail[] = [];

  // 1. Resolution (Technical)
  const resOk =
    input.outputWidth >= reqs.minWidth && input.outputHeight >= reqs.minHeight;
  checks.push({
    id: 'resolution',
    label: '1. Resolution',
    kind: 'technical',
    status: resOk ? 'PASS' : 'FAIL',
    measuredValue: `${input.outputWidth} × ${input.outputHeight} px`,
    requirement: `>= ${reqs.minWidth} × ${reqs.minHeight} px`,
    note: resOk
      ? 'Output pixel dimensions meet configured minimum.'
      : 'Output dimensions are below required minimum threshold.',
  });

  // 2. Aspect Ratio (Technical)
  const ratioOk = reqs.requiredRatio === 'any' || ratioDiff <= reqs.ratioTolerance;
  checks.push({
    id: 'aspect-ratio',
    label: '2. Aspect Ratio',
    kind: 'technical',
    status: ratioOk ? 'PASS' : 'FAIL',
    measuredValue: `${outputRatio.toFixed(3)}:1`,
    requirement:
      reqs.requiredRatio === 'any'
        ? 'Any ratio'
        : `${reqs.requiredRatio} (±${Math.round(reqs.ratioTolerance * 100)}%)`,
    note: ratioOk
      ? 'Aspect ratio aligns with target platform specification.'
      : 'Aspect ratio deviates beyond allowed tolerance.',
  });

  // 3. File Format (Technical)
  const formatNorm = (f: OutputFormat) => (f === 'jpeg' ? 'jpg' : f);
  const formatOk =
    reqs.requiredFormat === 'any' ||
    formatNorm(input.outputFormat) === formatNorm(reqs.requiredFormat);
  checks.push({
    id: 'file-format',
    label: '3. File Format',
    kind: 'technical',
    status: formatOk ? 'PASS' : 'FAIL',
    measuredValue: input.outputFormat.toUpperCase(),
    requirement:
      reqs.requiredFormat === 'any' ? 'Any supported' : reqs.requiredFormat.toUpperCase(),
    note: formatOk
      ? 'Encoded MIME format matches policy.'
      : 'Output format does not match required format.',
  });

  // 4. File Size & Quality Setting (Technical)
  const sizeExceeded =
    reqs.maxFileSizeKB !== null && input.fileSizeBytes > reqs.maxFileSizeKB * 1024;
  const qualityBelowMin =
    input.outputFormat !== 'png' && input.qualityUsed < reqs.minQualitySetting;
  checks.push({
    id: 'file-size',
    label: '4. File Size & Encoder Quality',
    kind: 'technical',
    status: sizeExceeded ? 'FAIL' : qualityBelowMin ? 'WARNING' : 'PASS',
    measuredValue: `${formatBytes(input.fileSizeBytes)} (Encoder ${input.qualityUsed}%)`,
    requirement: `${
      reqs.maxFileSizeKB ? `<= ${reqs.maxFileSizeKB} KB` : 'No cap'
    } · Min encoder ${reqs.minQualitySetting}%`,
    note: sizeExceeded
      ? 'File size exceeds maximum KB limit.'
      : qualityBelowMin
      ? 'Encoder quality setting was lowered below minimum policy (possibly due to max-KB cap).'
      : 'File size and encoder setting within limits.',
  });

  // 5. Blur / Edge Sharpness (Heuristic)
  const blurStatus: QCStatus =
    heuristics.laplacianVariance < reqs.minSharpnessVariance * 0.55
      ? 'FAIL'
      : heuristics.laplacianVariance < reqs.minSharpnessVariance
      ? 'WARNING'
      : 'PASS';
  checks.push({
    id: 'blur',
    label: '5. Blur / Edge Sharpness',
    kind: 'heuristic',
    status: blurStatus,
    measuredValue: `Laplacian var ${heuristics.laplacianVariance}`,
    requirement: `>= ${reqs.minSharpnessVariance} variance`,
    note: 'Heuristic pixel variance estimate only (cannot guarantee 100% blur-free optics; soft studio bokeh can lower variance).',
  });

  // 6. Pixelation / Upscaling (Technical + Heuristic)
  const upscaleStatus: QCStatus =
    upscaleFactor > reqs.disallowUpscalingAbove * 1.35
      ? 'FAIL'
      : upscaleFactor > reqs.disallowUpscalingAbove
      ? 'WARNING'
      : 'PASS';
  checks.push({
    id: 'pixelation',
    label: '6. Pixelation & Upscale Ratio',
    kind: 'technical',
    status: upscaleStatus,
    measuredValue: `${upscaleFactor.toFixed(2)}× (${input.sourceWidth}×${input.sourceHeight} -> ${input.outputWidth}×${input.outputHeight})`,
    requirement: `<= ${reqs.disallowUpscalingAbove.toFixed(2)}× upscale`,
    note:
      upscaleStatus === 'PASS'
        ? 'Source resolution supports target output cleanly.'
        : 'Source image was upscaled above safe threshold; inspect for pixelation.',
  });

  // 7. Image Distortion (Technical)
  const sourceRatio = input.sourceWidth / Math.max(1, input.sourceHeight);
  const stretchDistortion =
    input.fitMode === 'stretch' && Math.abs(sourceRatio - outputRatio) / outputRatio > 0.04;
  checks.push({
    id: 'distortion',
    label: '7. Geometric Distortion',
    kind: 'technical',
    status: stretchDistortion ? 'FAIL' : 'PASS',
    measuredValue: stretchDistortion
      ? `Stretched (${sourceRatio.toFixed(2)} -> ${outputRatio.toFixed(2)})`
      : '1:1 pixel aspect preserved',
    requirement: 'No non-uniform stretching',
    note: stretchDistortion
      ? 'Stretch fit mode altered natural product proportions.'
      : 'Natural aspect ratio preserved.',
  });

  // 8. Transparency (Technical)
  const transViolation = reqs.disallowTransparency && heuristics.hasTransparency;
  checks.push({
    id: 'transparency',
    label: '8. Alpha Transparency',
    kind: 'technical',
    status: transViolation ? 'WARNING' : 'PASS',
    measuredValue: heuristics.hasTransparency ? 'Transparent pixels detected' : 'Opaque (Alpha 255)',
    requirement: reqs.disallowTransparency ? 'Opaque background required' : 'Allowed',
    note: transViolation
      ? 'Transparent regions present where opaque background is preferred.'
      : 'Alpha channel state matches configuration.',
  });

  // 9. Color Profile (Technical)
  checks.push({
    id: 'color-profile',
    label: '9. Color Profile & sRGB',
    kind: 'technical',
    status: input.srgbOutput ? 'PASS' : 'WARNING',
    measuredValue: `Input: ${input.detectedInputProfile}`,
    requirement: 'sRGB Web Standard Output',
    note: 'Browser Canvas 2D renders in sRGB; embedded ICC metadata is stripped upon re-encoding.',
  });

  // 10. White Background Compliance (Heuristic)
  let whiteBgStatus: QCStatus = 'PASS';
  if (reqs.requireWhiteBackground) {
    if (heuristics.borderWhitePercent < reqs.whiteBgThresholdPercent * 0.7) {
      whiteBgStatus = 'FAIL';
    } else if (heuristics.borderWhitePercent < reqs.whiteBgThresholdPercent) {
      whiteBgStatus = 'WARNING';
    }
  }
  checks.push({
    id: 'white-bg',
    label: '10. White Background Compliance',
    kind: 'heuristic',
    status: whiteBgStatus,
    measuredValue: `${heuristics.borderWhitePercent}% near-white perimeter`,
    requirement: reqs.requireWhiteBackground
      ? `>= ${reqs.whiteBgThresholdPercent}% border white`
      : 'Optional (disabled)',
    note: 'Heuristic perimeter luminance check (RGB >= 242).',
  });

  // 11. Crop & Product Visibility (Heuristic)
  const visibilityLow = heuristics.productCenterCoverage < 12;
  const overlayRisk = input.hasTemplateOverlays && !input.protectCenterZone;
  checks.push({
    id: 'visibility',
    label: '11. Crop & Product Visibility',
    kind: 'heuristic',
    status: visibilityLow || overlayRisk ? 'WARNING' : 'PASS',
    measuredValue: `${heuristics.productCenterCoverage}% center subject detail`,
    requirement: 'Central product region clear & visible',
    note: overlayRisk
      ? 'Template applied without Center Safe-Zone guard; verify overlays do not cover product.'
      : visibilityLow
      ? 'Low tonal contrast in center frame; verify crop framing.'
      : 'Center frame contains distinct subject detail.',
  });

  // 12. Compression Artifacts (Heuristic)
  const artifactStatus: QCStatus =
    input.outputFormat === 'png'
      ? 'PASS'
      : heuristics.blockinessScore > reqs.maxBlockinessScore * 1.4
      ? 'FAIL'
      : heuristics.blockinessScore > reqs.maxBlockinessScore
      ? 'WARNING'
      : 'PASS';
  checks.push({
    id: 'artifacts',
    label: '12. Compression Artifacts',
    kind: 'heuristic',
    status: artifactStatus,
    measuredValue: `Block score ${heuristics.blockinessScore}`,
    requirement: `<= ${reqs.maxBlockinessScore} discontinuity index`,
    note: 'Heuristic 8×8 block-boundary gradient estimate for lossy compression banding/blocking.',
  });

  const hasFail = checks.some((c) => c.status === 'FAIL');
  const hasWarn = checks.some((c) => c.status === 'WARNING');
  const overallStatus: QCStatus = hasFail ? 'FAIL' : hasWarn ? 'WARNING' : 'PASS';

  return {
    overallStatus,
    checkedAt: new Date().toISOString(),
    checks,
    metrics: {
      outputWidth: input.outputWidth,
      outputHeight: input.outputHeight,
      outputRatio: Math.round(outputRatio * 1000) / 1000,
      targetRatio: Math.round(targetRatioVal * 1000) / 1000,
      fileSizeBytes: input.fileSizeBytes,
      laplacianVariance: heuristics.laplacianVariance,
      upscaleFactor: Math.round(upscaleFactor * 100) / 100,
      borderWhitePercent: heuristics.borderWhitePercent,
      hasTransparency: heuristics.hasTransparency,
      blockinessScore: heuristics.blockinessScore,
      productCenterCoverage: heuristics.productCenterCoverage,
      detectedInputProfile: input.detectedInputProfile,
    },
  };
}
