import { BrandProfile, StudioWing, UILanguage } from '../types/studio';

export interface LocalBgRemovalResult {
  blob: Blob;
  dataUrl: string;
  method: 'webgpu' | 'wasm' | 'offline-chroma-matte';
  durationMs: number;
  note: string;
}

export interface AiBackdropResult {
  dataUrl: string;
  source: 'pollinations' | 'offline-rule-studio';
  promptUsed: string;
  note: string;
}

export function buildAiVisualPrompt(params: {
  productName?: string;
  wing?: StudioWing;
  language: UILanguage;
  brand: BrandProfile;
  styleTag?: string;
}): string {
  const subject = (params.productName || 'flagship e-commerce product')
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[_-]+/g, ' ');
  const style = params.styleTag || 'minimalist studio lighting, soft plinth shadow, editorial clean composition';
  const palette = `${params.brand.primaryColor} & ${params.brand.accentColor}`;
  return `Clean commercial creative studio backdrop for ${subject}, ${params.wing || 'website'} hero banner, ${style}, brand palette accents ${palette}, high contrast center negative space, crisp 2K commercial photography, no watermark, no text`;
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Failed to encode image as DataURL'));
    r.readAsDataURL(blob);
  });
}

async function offlineBorderChromaRemoval(blob: Blob): Promise<Blob> {
  const url = URL.createObjectURL(blob);
  const canvas = document.createElement('canvas');
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Decode failed'));
      el.src = url;
    });
    const maxSide = 1200;
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight, 1));
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas unavailable');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = imgData.data;
    // Sample corner pixel as backdrop color reference
    const bgR = d[0];
    const bgG = d[1];
    const bgB = d[2];
    const tol = 38;
    for (let i = 0; i < d.length; i += 4) {
      const dist =
        Math.abs(d[i] - bgR) + Math.abs(d[i + 1] - bgG) + Math.abs(d[i + 2] - bgB);
      if (dist < tol) {
        d[i + 3] = 0;
      } else if (dist < tol * 1.5) {
        d[i + 3] = Math.round(((dist - tol) / (tol * 0.5)) * d[i + 3]);
      }
    }
    ctx.putImageData(imgData, 0, 0);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG encode failed'))), 'image/png');
    });
  } finally {
    URL.revokeObjectURL(url);
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function removeBackgroundLocal(
  sourceBlob: Blob,
  onProgress?: (stage: string) => void
): Promise<LocalBgRemovalResult> {
  const startedAt = performance.now();
  const hasWebGpu = typeof navigator !== 'undefined' && 'gpu' in navigator;
  const preferredDevice: 'webgpu' | 'wasm' = hasWebGpu ? 'webgpu' : 'wasm';

  try {
    onProgress?.(`Loading Transformers.js (${preferredDevice.toUpperCase()}) model…`);
    const { pipeline, RawImage, env } = await import('@huggingface/transformers');
    env.allowLocalModels = false;

    const remover = await pipeline('background-removal', 'briaai/RMBG-1.4', {
      device: preferredDevice,
    });

    onProgress?.('Running local background segmentation…');
    const rawImg = await RawImage.fromBlob(sourceBlob);
    const output = (await remover(rawImg)) as Array<{ toBlob?: () => Promise<Blob> }> | { toBlob?: () => Promise<Blob> };
    const first = Array.isArray(output) ? output[0] : output;
    if (!first || typeof first.toBlob !== 'function') {
      throw new Error('Unexpected segmentation output');
    }
    const pngBlob = await first.toBlob();
    const dataUrl = await blobToDataUrl(pngBlob);
    return {
      blob: pngBlob,
      dataUrl,
      method: preferredDevice,
      durationMs: Math.round(performance.now() - startedAt),
      note: `Removed background locally using Transformers.js (${preferredDevice.toUpperCase()}) at $0 cost.`,
    };
  } catch (err) {
    onProgress?.('Offline/model-cache fallback: applying edge chroma-matte cutout…');
    const fallbackBlob = await offlineBorderChromaRemoval(sourceBlob);
    const dataUrl = await blobToDataUrl(fallbackBlob);
    const errMsg = err instanceof Error ? err.message : 'Model offline';
    return {
      blob: fallbackBlob,
      dataUrl,
      method: 'offline-chroma-matte',
      durationMs: Math.round(performance.now() - startedAt),
      note: `Applied instant offline edge-matte cutout (${errMsg.slice(0, 60)}).`,
    };
  }
}

export function composeOfflineAiStudioBackdrop(params: {
  width: number;
  height: number;
  brand: BrandProfile;
  language: UILanguage;
}): string {
  const canvas = document.createElement('canvas');
  try {
    const w = Math.max(320, Math.min(1600, params.width));
    const h = Math.max(320, Math.min(1600, params.height));
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, params.brand.primaryColor || '#0F172A');
    grad.addColorStop(0.55, params.brand.secondaryColor || '#1E293B');
    grad.addColorStop(1, params.brand.accentColor || '#1D4ED8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Soft studio radial key light in center-top
    const rad = ctx.createRadialGradient(w * 0.5, h * 0.42, w * 0.04, w * 0.5, h * 0.48, w * 0.58);
    rad.addColorStop(0, 'rgba(255,255,255,0.28)');
    rad.addColorStop(0.6, 'rgba(255,255,255,0.06)');
    rad.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);

    // Subtle geometric studio plinth highlight
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.78, w * 0.34, h * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();

    return canvas.toDataURL('image/jpeg', 0.9);
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function generateFreeAiBackdrop(params: {
  prompt: string;
  width: number;
  height: number;
  brand: BrandProfile;
  language: UILanguage;
  offlineOnly?: boolean;
}): Promise<AiBackdropResult> {
  const safeW = Math.max(384, Math.min(1280, Math.round(params.width)));
  const safeH = Math.max(384, Math.min(1280, Math.round(params.height)));

  if (!params.offlineOnly && typeof navigator !== 'undefined' && navigator.onLine !== false) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7500);
    try {
      const seed = Math.floor(Date.now() % 999999);
      const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(
        params.prompt
      )}?width=${safeW}&height=${safeH}&seed=${seed}&nologo=true`;
      const res = await fetch(url, { signal: controller.signal, mode: 'cors' });
      if (res.ok) {
        const blob = await res.blob();
        if (blob.size > 512 && blob.type.startsWith('image/')) {
          const dataUrl = await blobToDataUrl(blob);
          return {
            dataUrl,
            source: 'pollinations',
            promptUsed: params.prompt,
            note: 'Generated free keyless studio backdrop via Pollinations.ai.',
          };
        }
      }
    } catch {
      // Fall back cleanly to offline studio generator
    } finally {
      clearTimeout(timer);
    }
  }

  const offlineDataUrl = composeOfflineAiStudioBackdrop({
    width: safeW,
    height: safeH,
    brand: params.brand,
    language: params.language,
  });

  return {
    dataUrl: offlineDataUrl,
    source: 'offline-rule-studio',
    promptUsed: params.prompt,
    note:
      params.language === 'bn'
        ? 'অফলাইন ব্র্যান্ড স্টুডিও লাইটিং ব্যাকড্রপ তৈরি হয়েছে (পলিনেশনস অফলাইন/ব্লকড ফলব্যাক)।'
        : 'Generated offline brand studio lighting backdrop (keyless Pollinations fallback).',
  };
}
