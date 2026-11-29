import {
  BrandProfile,
  DesignLayer,
  DesignTemplate,
  PlatformCategory,
  StudioWing,
  TemplateCategory,
} from '../types/studio';
import { computeAspectRatioLabel } from './imageHelpers';

export interface CanvaConnectionStatus {
  backendAvailable: boolean;
  connected: boolean;
  authMode: 'oauth' | 'env-token' | 'unconfigured';
  accountLabel: string | null;
  oauthConfigured: boolean;
  hasEnvToken: boolean;
  redirectUri: string;
}

export interface CanvaTemplateItem {
  id: string;
  title: string;
  sourceType: 'brand-template' | 'design';
  thumbnailUrl: string | null;
  width: number;
  height: number;
  createdAt: number;
  updatedAt: number;
  editUrl: string | null;
  viewUrl: string | null;
  pageCount?: number;
}

export async function fetchCanvaIntegrationStatus(): Promise<CanvaConnectionStatus> {
  try {
    const res = await fetch('./api/canva/status', {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      throw new Error('Backend proxy unavailable');
    }
    return (await res.json()) as CanvaConnectionStatus;
  } catch {
    return {
      backendAvailable: false,
      connected: false,
      authMode: 'unconfigured',
      accountLabel: null,
      oauthConfigured: false,
      hasEnvToken: false,
      redirectUri: `${window.location.origin}/auth/callback`,
    };
  }
}

export async function requestCanvaAuthUrl(): Promise<{ url: string; redirectUri: string }> {
  const res = await fetch('./api/canva/auth/url', {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });
  const data = (await res.json()) as { url?: string; redirectUri?: string; error?: string };
  if (!res.ok || !data.url) {
    throw new Error(data.error || 'Failed to generate Canva OAuth authorization URL.');
  }
  return { url: data.url, redirectUri: data.redirectUri || `${window.location.origin}/auth/callback` };
}

export async function disconnectCanvaAccount(): Promise<void> {
  const res = await fetch('./api/canva/disconnect', {
    method: 'POST',
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error('Failed to disconnect Canva account.');
  }
}

export async function fetchCanvaTemplates(params: {
  query?: string;
  source?: 'all' | 'brand-templates' | 'designs';
}): Promise<{ items: CanvaTemplateItem[]; warnings: string[]; authMode: string }> {
  const qs = new URLSearchParams();
  if (params.query?.trim()) qs.set('query', params.query.trim());
  if (params.source) qs.set('source', params.source);

  const res = await fetch(`./api/canva/templates?${qs.toString()}`, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      'Canva proxy endpoint (/api/canva/templates) requires running the Express server (`npm run dev` or `npm start`).'
    );
  }
  const data = (await res.json()) as {
    items?: CanvaTemplateItem[];
    warnings?: string[];
    authMode?: string;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || `Canva API request failed (HTTP ${res.status}).`);
  }
  return {
    items: Array.isArray(data.items) ? data.items : [],
    warnings: Array.isArray(data.warnings) ? data.warnings : [],
    authMode: data.authMode || 'oauth',
  };
}

async function fetchProxiedThumbnailDataUrl(thumbnailUrl: string): Promise<string | null> {
  try {
    const res = await fetch(
      `./api/canva/thumbnail?url=${encodeURIComponent(thumbnailUrl)}`,
      { credentials: 'include' }
    );
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob || blob.size < 64) return null;
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Thumbnail encode failed'));
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function resolveWingMetadata(wing: StudioWing): {
  category: TemplateCategory;
  platform: PlatformCategory;
} {
  switch (wing) {
    case 'social':
      return { category: 'Instagram Post', platform: 'INSTAGRAM' };
    case 'branding':
      return { category: 'Brand Identity', platform: 'WEBSITE' };
    case 'product':
      return { category: 'Product Feature Graphic', platform: 'WEBSITE' };
    default:
      return { category: 'Central Hero Banner', platform: 'WEBSITE' };
  }
}

export async function convertCanvaItemToStudioTemplate(
  item: CanvaTemplateItem,
  wing: StudioWing,
  brand: BrandProfile
): Promise<DesignTemplate> {
  const baseWidth = Math.max(300, Math.min(4000, item.width || 1200));
  const baseHeight = Math.max(300, Math.min(4000, item.height || 1200));
  const { category, platform } = resolveWingMetadata(wing);

  const thumbDataUrl = item.thumbnailUrl
    ? await fetchProxiedThumbnailDataUrl(item.thumbnailUrl)
    : null;

  const bgLayer: DesignLayer = {
    id: `canva-bg-${item.id}`,
    type: 'background',
    name: thumbDataUrl ? 'Canva Design Backdrop' : 'Brand Gradient Backdrop',
    visible: true,
    locked: false,
    x: 0,
    y: 0,
    width: 100,
    height: 100,
    opacity: 1,
    rotation: 0,
    fillType: thumbDataUrl ? 'image' : 'gradient',
    gradientStart: brand.primaryColor || '#0F172A',
    gradientEnd: brand.accentColor || '#1D4ED8',
    gradientAngle: 135,
    backgroundImageDataUrl: thumbDataUrl,
    overlayColor: '#0F172A',
    overlayOpacity: thumbDataUrl ? 0.12 : 0,
  };

  const productLayer: DesignLayer = {
    id: `canva-prod-${item.id}`,
    type: 'product',
    name: 'Product Slot (Canva Frame)',
    visible: true,
    locked: false,
    x: 52,
    y: 12,
    width: 42,
    height: 76,
    opacity: 1,
    rotation: 0,
    productPadding: 12,
    productShadow: true,
    productBorderRadius: 16,
  };

  const headlineLayer: DesignLayer = {
    id: `canva-title-${item.id}`,
    type: 'text',
    name: 'Headline',
    visible: true,
    locked: false,
    x: 6,
    y: 22,
    width: 42,
    height: 28,
    opacity: 1,
    rotation: 0,
    text: item.title.slice(0, 48) || brand.name,
    fontFamily: brand.fontFamily || 'Plus Jakarta Sans',
    fontSize: 56,
    fontWeight: '700',
    textColor: '#FFFFFF',
    textAlign: 'left',
    lineHeight: 1.15,
  };

  const ctaLayer: DesignLayer = {
    id: `canva-cta-${item.id}`,
    type: 'text',
    name: 'CTA Badge',
    visible: true,
    locked: false,
    x: 6,
    y: 58,
    width: 28,
    height: 12,
    opacity: 1,
    rotation: 0,
    text: 'SHOP NOW',
    fontFamily: brand.fontFamily || 'Plus Jakarta Sans',
    fontSize: 28,
    fontWeight: '700',
    textColor: '#FFFFFF',
    textAlign: 'center',
    fillColor: brand.accentColor || '#2563EB',
    borderRadius: 10,
  };

  return {
    id: `canva-${item.sourceType}-${item.id}`,
    name: `${item.title} (Canva)`,
    wing,
    category,
    styleTag: item.sourceType === 'brand-template' ? 'Canva Brand Template' : 'Canva Design',
    inspirationRef: item.editUrl || item.viewUrl || 'Canva Connect API',
    deviceType:
      baseWidth > baseHeight * 1.15
        ? 'Desktop'
        : baseHeight > baseWidth * 1.15
        ? 'Mobile Portrait'
        : 'Square',
    recommendedPlatform: platform,
    baseWidth,
    baseHeight,
    ratioLabel: computeAspectRatioLabel(baseWidth, baseHeight),
    isCustom: true,
    isFavorite: false,
    isApproved: false,
    brandId: brand.id,
    layers: [bgLayer, productLayer, headlineLayer, ctaLayer],
  };
}

/* ------------------ Zero-Credential Canva Web Account & Export Sync ------------------ */
export interface CanvaSavedDesignLink {
  id: string;
  title: string;
  url: string;
  thumbnailUrl: string | null;
  addedAt: number;
}

export interface CanvaWebAccountState {
  email: string;
  linkedAt: number | null;
  savedLinks: CanvaSavedDesignLink[];
}

const CANVA_WEB_STORAGE_KEY = 'alluracart_canva_web_account_v1';

export function loadSavedCanvaWebAccount(): CanvaWebAccountState {
  try {
    const raw = localStorage.getItem(CANVA_WEB_STORAGE_KEY);
    if (!raw) return { email: '', linkedAt: null, savedLinks: [] };
    const parsed = JSON.parse(raw) as Partial<CanvaWebAccountState>;
    return {
      email: typeof parsed.email === 'string' ? parsed.email : '',
      linkedAt: typeof parsed.linkedAt === 'number' ? parsed.linkedAt : null,
      savedLinks: Array.isArray(parsed.savedLinks) ? parsed.savedLinks : [],
    };
  } catch {
    return { email: '', linkedAt: null, savedLinks: [] };
  }
}

export function saveCanvaWebAccount(state: CanvaWebAccountState): CanvaWebAccountState {
  try {
    localStorage.setItem(CANVA_WEB_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota issue
  }
  return state;
}

export async function previewCanvaShareLink(url: string): Promise<{
  publicPreviewAvailable: boolean;
  title: string;
  thumbnailUrl: string | null;
  url: string;
}> {
  const cleanUrl = url.trim();
  const fallback = {
    publicPreviewAvailable: false,
    title: cleanUrl.split('/').filter(Boolean).slice(-2, -1)[0]?.replace(/-/g, ' ') || 'Canva Design Link',
    thumbnailUrl: null,
    url: cleanUrl,
  };
  try {
    const parsed = new URL(cleanUrl);
    const host = parsed.hostname.toLowerCase();
    if (parsed.protocol !== 'https:' || (host !== 'canva.com' && !host.endsWith('.canva.com'))) {
      throw new Error('Please enter a valid https://www.canva.com/... link.');
    }
    if (!navigator.onLine) return fallback;
    const res = await fetch('./api/canva/link-preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ url: parsed.toString() }),
    });
    if (!res.ok) return fallback;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return fallback;
    return (await res.json()) as {
      publicPreviewAvailable: boolean;
      title: string;
      thumbnailUrl: string | null;
      url: string;
    };
  } catch (err) {
    if (err instanceof Error && err.message.includes('canva.com')) {
      throw err;
    }
    return fallback;
  }
}

async function blobToDataUrlAndDims(blob: Blob): Promise<{ dataUrl: string; width: number; height: number }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image data'));
    reader.readAsDataURL(blob);
  });

  const dims = await new Promise<{ width: number; height: number }>((resolve) => {
    const img = new Image();
    img.onload = () =>
      resolve({
        width: img.naturalWidth || 1200,
        height: img.naturalHeight || 1200,
      });
    img.onerror = () => resolve({ width: 1200, height: 1200 });
    img.src = dataUrl;
  });

  return { dataUrl, ...dims };
}

export async function convertCanvaExportFileToTemplates(
  file: File,
  wing: StudioWing,
  brand: BrandProfile
): Promise<DesignTemplate[]> {
  const lower = file.name.toLowerCase();
  const baseTitle = file.name.replace(/\.[^/.]+$/, '');
  const { category, platform } = resolveWingMetadata(wing);

  let decodedBlobs: Array<{ name: string; blob: Blob }> = [];
  if (lower.endsWith('.pdf') || lower.endsWith('.psd')) {
    const { decodeDocumentToPngFile } = await import('./documentDecoder');
    const docRes = await decodeDocumentToPngFile(file);
    if (docRes.status !== 'decoded') {
      throw new Error(docRes.noteEn || 'Could not decode pages from exported Canva PDF/PSD.');
    }
    decodedBlobs = [{ name: docRes.file.name.replace(/\.[^/.]+$/, ''), blob: docRes.file }];
  } else {
    decodedBlobs = [{ name: baseTitle, blob: file }];
  }

  const out: DesignTemplate[] = [];
  for (let i = 0; i < decodedBlobs.length; i++) {
    const entry = decodedBlobs[i];
    const { dataUrl, width, height } = await blobToDataUrlAndDims(entry.blob);
    const w = Math.max(300, Math.min(4000, width));
    const h = Math.max(300, Math.min(4000, height));
    const tplId = `canva-export-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`;

    const bgLayer: DesignLayer = {
      id: `${tplId}-bg`,
      type: 'background',
      name: 'Canva Export Artwork',
      visible: true,
      locked: false,
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      opacity: 1,
      rotation: 0,
      fillType: 'image',
      gradientStart: brand.primaryColor || '#0F172A',
      gradientEnd: brand.accentColor || '#1D4ED8',
      gradientAngle: 135,
      backgroundImageDataUrl: dataUrl,
      overlayColor: '#0F172A',
      overlayOpacity: 0,
    };

    const productLayer: DesignLayer = {
      id: `${tplId}-prod`,
      type: 'product',
      name: 'Product Slot (Overlay)',
      visible: true,
      locked: false,
      x: 54,
      y: 14,
      width: 40,
      height: 72,
      opacity: 1,
      rotation: 0,
      productPadding: 10,
      productShadow: true,
      productBorderRadius: 14,
    };

    const headlineLayer: DesignLayer = {
      id: `${tplId}-headline`,
      type: 'text',
      name: 'Headline Overlay',
      visible: true,
      locked: false,
      x: 6,
      y: 18,
      width: 44,
      height: 24,
      opacity: 1,
      rotation: 0,
      text: entry.name.slice(0, 42) || brand.name,
      fontFamily: brand.fontFamily || 'Plus Jakarta Sans',
      fontSize: 52,
      fontWeight: '700',
      textColor: '#FFFFFF',
      textAlign: 'left',
      lineHeight: 1.15,
    };

    out.push({
      id: tplId,
      name: `${entry.name} (Canva Export)`,
      wing,
      category,
      styleTag: 'Canva Direct Export',
      inspirationRef: 'Zero-Key Canva Export Import',
      deviceType:
        w > h * 1.15 ? 'Desktop' : h > w * 1.15 ? 'Mobile Portrait' : 'Square',
      recommendedPlatform: platform,
      baseWidth: w,
      baseHeight: h,
      ratioLabel: computeAspectRatioLabel(w, h),
      isCustom: true,
      isFavorite: false,
      isApproved: false,
      brandId: brand.id,
      layers: [bgLayer, productLayer, headlineLayer],
    });
  }

  return out;
}
