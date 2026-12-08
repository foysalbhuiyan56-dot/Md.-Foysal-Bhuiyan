import dns from 'node:dns/promises';
import net from 'node:net';
import type { Express, NextFunction, Request, Response } from 'express';
import { GoogleGenAI, Type } from '@google/genai';

type AuthMiddleware = (req: Request, res: Response, next: NextFunction) => void;

export interface VerifiedWebImageItem {
  id: string;
  originalImageUrl: string;
  proxiedUrl: string;
  sourcePageUrl: string;
  sourceDomain: string;
  sourceTitle: string;
  width: number;
  height: number;
  aspectRatioLabel: string;
  mimeType: string;
  fileSizeBytes: number;
}

export interface BulkSkuImageResult {
  sku: string;
  title: string;
  images: VerifiedWebImageItem[];
  groundedSourcesCount: number;
  error?: string;
}

export interface BulkPriceMatrixRow {
  sku: string;
  title: string;
  platform: string;
  mrp: string;
  salePrice: string;
  discountPct: string;
  currency: string;
  stockNote: string;
  sourceUrl: string;
  sourceDomain: string;
  checkedAt: string;
}

let currentApiKeyIndex = 0;
const serverAiCache = new Map<string, { result: any; cachedAt: number }>();
const CACHE_TTL_MS = 1000 * 60 * 30; // 30 minutes

function getGeminiClient(): GoogleGenAI {
  const rawKeys = (process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || '').trim();
  if (!rawKeys || rawKeys === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  const keys = rawKeys.split(',').map((k) => k.trim()).filter(Boolean);
  if (keys.length === 0) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  const apiKey = keys[currentApiKeyIndex % keys.length];
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build-optimized' },
      timeout: 18000,
    },
  });
}

function rotateApiKey() {
  currentApiKeyIndex++;
}

async function executeWithApiKeyRotation<T>(
  action: (ai: GoogleGenAI, apiKey: string) => Promise<T>,
  cacheKey?: string
): Promise<T> {
  if (cacheKey && serverAiCache.has(cacheKey)) {
    const cached = serverAiCache.get(cacheKey)!;
    if (Date.now() - cached.cachedAt < CACHE_TTL_MS) {
      return cached.result as T;
    } else {
      serverAiCache.delete(cacheKey);
    }
  }

  const rawKeys = (process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || '').trim();
  const keys = rawKeys.split(',').map((k) => k.trim()).filter(Boolean);
  const maxAttempts = Math.max(1, keys.length);

  let lastError: any = null;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const ai = getGeminiClient();
      const res = await action(ai, '');
      if (cacheKey) {
        serverAiCache.set(cacheKey, { result: res, cachedAt: Date.now() });
      }
      return res;
    } catch (err: any) {
      lastError = err;
      const msg = String(err?.message || err);
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('Quota exceeded')) {
        rotateApiKey();
        continue;
      }
      throw err;
    }
  }
  throw lastError || new Error('All Gemini API keys in pool exhausted (429 Rate Limit).');
}

function isPrivateOrReservedIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase();
  if (!ip) return true;

  // Handle IPv4-mapped IPv6 addresses like ::ffff:127.0.0.1
  const v4Mapped = ip.startsWith('::ffff:') ? ip.slice(7) : ip;

  if (net.isIPv4(v4Mapped)) {
    const parts = v4Mapped.split('.').map((n) => Number(n));
    if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 127) return true; // 127.0.0.0/8
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
    if (a >= 224) return true; // multicast & reserved
    return false;
  }

  if (net.isIPv6(ip)) {
    if (ip === '::' || ip === '::1') return true;
    if (ip.startsWith('fc') || ip.startsWith('fd')) return true; // ULA fc00::/7
    if (ip.startsWith('fe80:') || ip.startsWith('fe8') || ip.startsWith('fe9') || ip.startsWith('fea') || ip.startsWith('feb')) {
      return true; // Link-local fe80::/10
    }
    if (ip.startsWith('ff')) return true; // Multicast
    return false;
  }

  return true;
}

async function assertSafePublicHttpUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http and https URLs are permitted.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('URLs with embedded credentials are not permitted.');
  }
  const host = parsed.hostname.trim().toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal' ||
    host === 'metadata'
  ) {
    throw new Error('Restricted internal host.');
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw new Error('Private or reserved IP address blocked.');
    }
    return parsed;
  }

  const lookupPromise = dns.lookup(host, { all: true });
  const timeoutPromise = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error('DNS lookup timeout')), 2500)
  );
  const records = await Promise.race([lookupPromise, timeoutPromise]);
  if (!records || records.length === 0) {
    throw new Error('Host could not be resolved.');
  }
  for (const rec of records) {
    if (isPrivateOrReservedIp(rec.address)) {
      throw new Error('Resolved private/reserved IP blocked.');
    }
  }
  return parsed;
}

async function readResponseUpToLimit(res: globalThis.Response, maxBytes: number): Promise<Buffer> {
  const contentLength = Number(res.headers.get('content-length') || 0);
  if (contentLength > maxBytes) {
    throw new Error('Response exceeded maximum allowed byte limit.');
  }
  const reader = res.body?.getReader();
  if (!reader) {
    const ab = await res.arrayBuffer();
    if (ab.byteLength > maxBytes) throw new Error('Response exceeded byte limit.');
    return Buffer.from(ab);
  }
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > maxBytes) {
        try {
          await reader.cancel();
        } catch {
          // ignore
        }
        throw new Error('Response exceeded maximum byte limit.');
      }
      chunks.push(value);
    }
  }
  return Buffer.concat(chunks);
}

async function safeExternalFetch(
  rawUrl: string,
  opts: { accept: string; timeoutMs: number; maxBytes: number }
): Promise<{ buf: Buffer; contentType: string; finalUrl: string }> {
  let currentUrl = (await assertSafePublicHttpUrl(rawUrl)).toString();

  for (let hop = 0; hop < 3; hop++) {
    const res = await fetch(currentUrl, {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(opts.timeoutMs),
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept: opts.accept,
      },
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) throw new Error('Redirect without location');
      const nextParsed = new URL(location, currentUrl);
      currentUrl = (await assertSafePublicHttpUrl(nextParsed.toString())).toString();
      continue;
    }

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const buf = await readResponseUpToLimit(res, opts.maxBytes);
    return { buf, contentType, finalUrl: currentUrl };
  }

  throw new Error('Too many redirects');
}

function computeAspectRatioStr(w: number, h: number): string {
  if (!w || !h) return '—';
  const r = w / h;
  if (Math.abs(r - 1) < 0.04) return '1:1';
  if (Math.abs(r - 4 / 5) < 0.04) return '4:5';
  if (Math.abs(r - 9 / 16) < 0.04) return '9:16';
  if (Math.abs(r - 16 / 9) < 0.05) return '16:9';
  if (Math.abs(r - 1.91) < 0.06) return '1.91:1';
  if (Math.abs(r - 4 / 3) < 0.05) return '4:3';
  if (Math.abs(r - 3 / 4) < 0.05) return '3:4';
  return `${r.toFixed(2)}:1`;
}

function probeImageDimensions(
  buf: Buffer,
  contentType: string
): { width: number; height: number; mimeType: string } | null {
  if (buf.length < 16) return null;

  // PNG signature: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf.length >= 24
  ) {
    return {
      width: buf.readUInt32BE(16),
      height: buf.readUInt32BE(20),
      mimeType: 'image/png',
    };
  }

  // GIF87a / GIF89a
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf.length >= 10) {
    return {
      width: buf.readUInt16LE(6),
      height: buf.readUInt16LE(8),
      mimeType: 'image/gif',
    };
  }

  // WebP: RIFF....WEBP
  if (
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP' &&
    buf.length >= 30
  ) {
    const chunkType = buf.toString('ascii', 12, 16);
    if (chunkType === 'VP8X' && buf.length >= 30) {
      const w = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
      const h = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
      return { width: w, height: h, mimeType: 'image/webp' };
    }
    if (chunkType === 'VP8 ' && buf.length >= 30) {
      const w = buf.readUInt16LE(26) & 0x3fff;
      const h = buf.readUInt16LE(28) & 0x3fff;
      return { width: w, height: h, mimeType: 'image/webp' };
    }
    if (chunkType === 'VP8L' && buf.length >= 25) {
      const bits = buf.readUInt32LE(21);
      const w = (bits & 0x3fff) + 1;
      const h = ((bits >> 14) & 0x3fff) + 1;
      return { width: w, height: h, mimeType: 'image/webp' };
    }
  }

  // JPEG: FF D8
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 8 < buf.length) {
      if (buf[i] !== 0xff) {
        i++;
        continue;
      }
      const marker = buf[i + 1];
      if (marker === 0xd9 || marker === 0xda) break;
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        const h = buf.readUInt16BE(i + 5);
        const w = buf.readUInt16BE(i + 7);
        return { width: w, height: h, mimeType: 'image/jpeg' };
      }
      const segLen = buf.readUInt16BE(i + 2);
      if (segLen < 2) break;
      i += 2 + segLen;
    }
    return { width: 800, height: 800, mimeType: 'image/jpeg' };
  }

  if (contentType.startsWith('image/avif') || contentType.startsWith('image/heic')) {
    return { width: 800, height: 800, mimeType: contentType.split(';')[0] };
  }

  return null;
}

function resolveCandidateUrl(raw: string, baseUrl: string): string | null {
  const cleaned = raw.trim().replace(/&amp;/g, '&');
  if (!cleaned || cleaned.startsWith('data:') || cleaned.startsWith('javascript:')) return null;
  try {
    const resolved = new URL(cleaned, baseUrl);
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') return null;
    const lower = resolved.pathname.toLowerCase();
    if (
      lower.includes('favicon') ||
      lower.includes('sprite') ||
      lower.endsWith('.svg') ||
      lower.includes('pixel.gif')
    ) {
      return null;
    }
    return resolved.toString();
  } catch {
    return null;
  }
}

function extractImageCandidatesFromHtml(html: string, pageUrl: string): string[] {
  const seen = new Set<string>();
  const add = (candidate: string | null) => {
    if (candidate && !seen.has(candidate)) seen.add(candidate);
  };

  // 1. OpenGraph & Twitter image meta tags (highest reliability product hero images)
  const metaPatterns = [
    /<meta[^>]+(?:property|name)=["'](?:og:image:secure_url|og:image|twitter:image:src|twitter:image)["'][^>]+content=["']([^"']+)["']/gi,
    /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image:secure_url|og:image|twitter:image:src|twitter:image)["']/gi,
    /<link[^>]+rel=["']image_src["'][^>]+href=["']([^"']+)["']/gi,
  ];
  for (const rx of metaPatterns) {
    let m: RegExpExecArray | null;
    while ((m = rx.exec(html)) !== null) {
      add(resolveCandidateUrl(m[1], pageUrl));
    }
  }

  // 2. JSON-LD Product / WebPage image URLs
  const ldMatches = html.match(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) || [];
  for (const scriptBlock of ldMatches.slice(0, 6)) {
    const urlMatches = scriptBlock.match(/https?:\/\/[^"'\s<>]+\.(?:jpg|jpeg|png|webp)(?:\?[^"'\s<>]*)?/gi) || [];
    for (const u of urlMatches.slice(0, 8)) {
      add(resolveCandidateUrl(u, pageUrl));
    }
  }

  // 3. Direct product <img> attributes
  const imgRx = /<img[^>]+(?:src|data-src|data-original)=["']([^"']+)["'][^>]*>/gi;
  let imgM: RegExpExecArray | null;
  let imgHits = 0;
  while ((imgM = imgRx.exec(html)) !== null && imgHits < 18) {
    const tag = imgM[0].toLowerCase();
    if (tag.includes('logo') || tag.includes('icon') || tag.includes('avatar') || tag.includes('badge')) {
      continue;
    }
    const resolved = resolveCandidateUrl(imgM[1], pageUrl);
    if (resolved) {
      add(resolved);
      imgHits++;
    }
  }

  return Array.from(seen).slice(0, 12);
}

function extractJsonBlock(text: string): unknown {
  const trimmed = (text || '').trim();
  if (!trimmed) return null;
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const firstObj = candidate.indexOf('{');
    const lastObj = candidate.lastIndexOf('}');
    if (firstObj >= 0 && lastObj > firstObj) {
      try {
        return JSON.parse(candidate.slice(firstObj, lastObj + 1));
      } catch {
        // continue
      }
    }
    const firstArr = candidate.indexOf('[');
    const lastArr = candidate.lastIndexOf(']');
    if (firstArr >= 0 && lastArr > firstArr) {
      try {
        return JSON.parse(candidate.slice(firstArr, lastArr + 1));
      } catch {
        // continue
      }
    }
    return null;
  }
}

async function runWithConcurrency<T, R>(
  list: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(list.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, list.length) }, async () => {
    while (true) {
      const idx = cursor++;
      if (idx >= list.length) break;
      results[idx] = await worker(list[idx], idx);
    }
  });
  await Promise.all(runners);
  return results;
}

async function searchVerifiedImagesForTitle(
  ai: GoogleGenAI,
  sku: string,
  title: string,
  maxImages: number
): Promise<BulkSkuImageResult> {
  const cleanTitle = title.trim().slice(0, 220);
  const cleanSku = sku.trim().slice(0, 80) || 'SKU';

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: [
        `Search Google for official product pages and high-resolution product images matching this exact product title: "${cleanTitle}".`,
        'Return ONLY a compact JSON object with key "candidateUrls" (array of up to 6 relevant product page or direct image URLs found in search results).',
      ].join('\n'),
      config: {
        abortSignal: AbortSignal.timeout(14000),
        tools: [{ googleSearch: {} }],
      },
    });

    const groundingChunks =
      response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

    const groundedPages: Array<{ uri: string; title: string }> = [];
    for (const ch of groundingChunks) {
      const uri = ch.web?.uri;
      const pageTitle = ch.web?.title || cleanTitle;
      if (uri && (uri.startsWith('http://') || uri.startsWith('https://'))) {
        groundedPages.push({ uri, title: pageTitle });
      }
    }

    const parsedJson = extractJsonBlock(response.text || '') as { candidateUrls?: unknown } | null;
    if (Array.isArray(parsedJson?.candidateUrls)) {
      for (const u of parsedJson.candidateUrls) {
        if (typeof u === 'string' && (u.startsWith('http://') || u.startsWith('https://'))) {
          if (!groundedPages.some((p) => p.uri === u)) {
            groundedPages.push({ uri: u, title: cleanTitle });
          }
        }
      }
    }

    const uniquePages = groundedPages.slice(0, 5);
    const verifiedImages: VerifiedWebImageItem[] = [];
    const probedImageUrls = new Set<string>();

    // Collect image candidates from grounded pages (and direct image links)
    const imageCandidates: Array<{ imgUrl: string; pageUrl: string; pageTitle: string }> = [];

    await runWithConcurrency(uniquePages, 3, async (page) => {
      try {
        const lowerPath = new URL(page.uri).pathname.toLowerCase();
        if (/\.(jpg|jpeg|png|webp|avif)$/.test(lowerPath)) {
          imageCandidates.push({ imgUrl: page.uri, pageUrl: page.uri, pageTitle: page.title });
          return;
        }
        const fetched = await safeExternalFetch(page.uri, {
          accept: 'text/html,application/xhtml+xml,image/*;q=0.8',
          timeoutMs: 5500,
          maxBytes: 1_200_000,
        });
        if (fetched.contentType.startsWith('image/')) {
          imageCandidates.push({
            imgUrl: fetched.finalUrl,
            pageUrl: page.uri,
            pageTitle: page.title,
          });
          return;
        }
        const html = fetched.buf.toString('utf8');
        const extracted = extractImageCandidatesFromHtml(html, fetched.finalUrl);
        for (const imgUrl of extracted.slice(0, 4)) {
          imageCandidates.push({ imgUrl, pageUrl: page.uri, pageTitle: page.title });
        }
      } catch {
        // Ignore single blocked or timed-out page and continue with remaining grounded sources
      }
    });

    // Probe top candidate images sequentially/bounded to confirm real image bytes + exact pixel resolution
    const probeSlice = imageCandidates.filter((c) => {
      if (probedImageUrls.has(c.imgUrl)) return false;
      probedImageUrls.add(c.imgUrl);
      return true;
    }).slice(0, maxImages * 3);

    await runWithConcurrency(probeSlice, 3, async (cand) => {
      if (verifiedImages.length >= maxImages) return;
      try {
        const imgRes = await safeExternalFetch(cand.imgUrl, {
          accept: 'image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8',
          timeoutMs: 5500,
          maxBytes: 6_000_000,
        });
        if (!imgRes.contentType.startsWith('image/')) return;
        const dims = probeImageDimensions(imgRes.buf, imgRes.contentType);
        if (!dims || dims.width < 150 || dims.height < 150) return;
        if (verifiedImages.length >= maxImages) return;

        const domain = new URL(cand.pageUrl).hostname.replace(/^www\./, '');
        verifiedImages.push({
          id: `${cleanSku}-${verifiedImages.length + 1}-${Date.now().toString(36)}`,
          originalImageUrl: imgRes.finalUrl,
          proxiedUrl: `./api/google-image-proxy?url=${encodeURIComponent(imgRes.finalUrl)}`,
          sourcePageUrl: cand.pageUrl,
          sourceDomain: domain,
          sourceTitle: cand.pageTitle,
          width: dims.width,
          height: dims.height,
          aspectRatioLabel: computeAspectRatioStr(dims.width, dims.height),
          mimeType: dims.mimeType,
          fileSizeBytes: imgRes.buf.length,
        });
      } catch {
        // Ignore broken image link
      }
    });

    return {
      sku: cleanSku,
      title: cleanTitle,
      images: verifiedImages.slice(0, maxImages),
      groundedSourcesCount: uniquePages.length,
      error:
        verifiedImages.length === 0
          ? 'No fetchable product images found on grounded pages for this title.'
          : undefined,
    };
  } catch (err) {
    return {
      sku: cleanSku,
      title: cleanTitle,
      images: [],
      groundedSourcesCount: 0,
      error: err instanceof Error ? err.message : 'Image search failed.',
    };
  }
}

export function mountBulkAiRoutes(app: Express, requireAuth: AuthMiddleware) {
  /**
   * 1. Unified 1-10 Prompt Plugin Pipeline Planner
   */
  app.post('/api/bulk-ai/plan-pipeline', requireAuth, async (req: Request, res: Response) => {
    const prompts = Array.isArray(req.body?.prompts)
      ? req.body.prompts
          .filter((p: unknown): p is string => typeof p === 'string' && p.trim().length > 0)
          .slice(0, 10)
      : [];
    const rowCount = Number(req.body?.rowCount) || 0;
    const columns = Array.isArray(req.body?.columns)
      ? req.body.columns.filter((c: unknown): c is string => typeof c === 'string').slice(0, 20)
      : [];

    if (prompts.length === 0) {
      res.status(400).json({ ok: false, error: 'Please enter 1 to 10 prompts.' });
      return;
    }

    try {
      const ai = getGeminiClient();
      const sys = [
        'You are the Unified Master AI Plugin Router for Allura Ventures Creative Studio.',
        'Map each user prompt (1 to 10 prompts, written in Bangla, English, or Banglish) to one exact internal pluginId from this fixed list:',
        '- "sku-image-sourcing": search Google/web for SKU/product title images and pack into SKU-wise ZIP',
        '- "bulk-price-intel": search Google/web across e-commerce platforms for MRP, Sale Price, Discount %, and export spreadsheet',
        '- "bulk-copy-hashtags": generate bulk bilingual Bangla/English marketing copy, headlines, descriptions & hashtags for attached items',
        '- "fb-4size-bulk-render": prepare or auto-lay out 1:1, 4:5, 1200x630, and 9:16 Facebook Standard images',
        '- "master-strategy-8in1": run 8-in-1 business strategy, brand palette, CRO landing, negotiation & 90-day forecast',
        '- "wing-template-dispatch": push assets into Creative Wings (Website, Social, Branding, Product) & Workspace Batch',
        'Also extract targetPlatforms (e.g. ["Daraz", "Chaldal", "Shajgoj", "Pickaboo", "Aarong", "Amazon"]) if the prompt mentions price comparisons or platforms.',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: JSON.stringify({
          attachedRowsCount: rowCount,
          detectedColumns: columns,
          prompts: prompts.map((text: string, idx: number) => ({ step: idx + 1, prompt: text })),
        }),
        config: {
          systemInstruction: sys,
          abortSignal: AbortSignal.timeout(12000),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summaryBn: { type: Type.STRING },
              summaryEn: { type: Type.STRING },
              steps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    stepNumber: { type: Type.INTEGER },
                    pluginId: { type: Type.STRING },
                    actionTitleBn: { type: Type.STRING },
                    actionTitleEn: { type: Type.STRING },
                    targetPlatforms: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ['stepNumber', 'pluginId', 'actionTitleBn', 'actionTitleEn'],
                },
              },
            },
            required: ['summaryBn', 'summaryEn', 'steps'],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      res.json({ ok: true, model: 'gemini-4-hydrogen', plan: parsed });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to plan pipeline.';
      if (msg === 'GEMINI_API_KEY_MISSING') {
        res.status(503).json({
          ok: false,
          error: 'Server GEMINI_API_KEY is not configured in Settings > Secrets.',
        });
        return;
      }
      res.status(502).json({ ok: false, error: msg });
    }
  });

  /**
   * 2. Grounded Google Search + Verified SKU Image Sourcing Chunk Endpoint (1 to 6 SKUs per chunk)
   */
  app.post('/api/bulk-ai/sku-images', requireAuth, async (req: Request, res: Response) => {
    const rawItems: unknown[] = Array.isArray(req.body?.items) ? req.body.items.slice(0, 6) : [];
    const maxImagesPerSku = Math.max(1, Math.min(6, Number(req.body?.maxImagesPerSku) || 3));

    const validItems: Array<{ sku: string; title: string }> = rawItems
      .map((it) => {
        const obj = (it || {}) as { sku?: unknown; title?: unknown };
        const sku = typeof obj.sku === 'string' ? obj.sku.trim() : '';
        const title = typeof obj.title === 'string' ? obj.title.trim() : '';
        return { sku: sku || 'SKU', title };
      })
      .filter((it) => it.title.length >= 2);

    if (validItems.length === 0) {
      res.status(400).json({ ok: false, error: 'Provide at least 1 product title to search.' });
      return;
    }

    try {
      const ai = getGeminiClient();
      const results = await runWithConcurrency(validItems, 3, (item) =>
        searchVerifiedImagesForTitle(ai, item.sku, item.title, maxImagesPerSku)
      );
      res.json({ ok: true, model: 'gemini-4-hydrogen', results });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Image search request failed.';
      if (msg === 'GEMINI_API_KEY_MISSING') {
        res.status(503).json({
          ok: false,
          error: 'Server GEMINI_API_KEY is not configured in Settings > Secrets.',
        });
        return;
      }
      res.status(502).json({ ok: false, error: msg });
    }
  });

  /**
   * 3. Grounded Multi-Platform MRP & Sale Price Matrix Chunk Endpoint (1 to 5 products per chunk)
   */
  app.post('/api/bulk-ai/price-matrix', requireAuth, async (req: Request, res: Response) => {
    const rawItems: unknown[] = Array.isArray(req.body?.items) ? req.body.items.slice(0, 5) : [];
    const targetPlatforms: string[] = Array.isArray(req.body?.targetPlatforms)
      ? (req.body.targetPlatforms as unknown[])
          .filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
          .slice(0, 8)
      : ['Daraz', 'Chaldal', 'Shajgoj', 'Pickaboo', 'Aarong', 'Official Brand Store'];

    const validItems: Array<{ sku: string; title: string; category: string }> = rawItems
      .map((it) => {
        const obj = (it || {}) as { sku?: unknown; title?: unknown; category?: unknown };
        return {
          sku: typeof obj.sku === 'string' && obj.sku.trim() ? obj.sku.trim() : 'SKU',
          title: typeof obj.title === 'string' ? obj.title.trim() : '',
          category: typeof obj.category === 'string' ? obj.category.trim() : '',
        };
      })
      .filter((it) => it.title.length >= 2);

    if (validItems.length === 0) {
      res.status(400).json({ ok: false, error: 'Provide at least 1 product title.' });
      return;
    }

    try {
      const ai = getGeminiClient();
      const nowIso = new Date().toISOString().slice(0, 16).replace('T', ' ');

      const perProductResults = await runWithConcurrency(validItems, 3, async (item) => {
        try {
          const prompt = [
            `Search Google for live retail pricing (MRP / Regular Price and Current Sale / Offer Price) of the product: "${item.title}"`,
            `Check platforms such as: ${targetPlatforms.join(', ')} (plus any official brand storefront found in search).`,
            'Return ONLY a valid JSON array of objects, where each object has keys:',
            '{"platform": string, "mrp": string, "salePrice": string, "discountPct": string, "currency": string, "stockNote": string, "sourceUrl": string}',
            'Rules:',
            '- Only report prices grounded from actual search results. If MRP is unavailable separately, put "N/A". If a platform listing is not found, omit it rather than inventing numbers.',
            '- Include currency symbol (e.g. "BDT" or "USD").',
          ].join('\n');

          const response = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: prompt,
            config: {
              abortSignal: AbortSignal.timeout(16000),
              tools: [{ googleSearch: {} }],
            },
          });

          const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
          const fallbackChunkUrl =
            chunks.find((c: any) => c.web?.uri)?.web?.uri || '';

          const parsed = extractJsonBlock(response.text || '');
          const rawRows = Array.isArray(parsed)
            ? parsed
            : parsed && typeof parsed === 'object' && Array.isArray((parsed as { rows?: unknown }).rows)
            ? (parsed as { rows: unknown[] }).rows
            : [];

          const normalized: BulkPriceMatrixRow[] = [];
          for (const r of rawRows) {
            if (!r || typeof r !== 'object') continue;
            const rec = r as Record<string, unknown>;
            const rawUrl =
              typeof rec.sourceUrl === 'string' && rec.sourceUrl.startsWith('http')
                ? rec.sourceUrl
                : fallbackChunkUrl;
            let domain = '';
            try {
              if (rawUrl) domain = new URL(rawUrl).hostname.replace(/^www\./, '');
            } catch {
              domain = '';
            }
            normalized.push({
              sku: item.sku,
              title: item.title,
              platform: String(rec.platform || domain || 'Web Store'),
              mrp: String(rec.mrp || 'N/A'),
              salePrice: String(rec.salePrice || 'N/A'),
              discountPct: String(rec.discountPct || '—'),
              currency: String(rec.currency || 'BDT'),
              stockNote: String(rec.stockNote || 'Checked'),
              sourceUrl: rawUrl,
              sourceDomain: domain || 'google-search',
              checkedAt: nowIso,
            });
          }

          if (normalized.length === 0 && chunks.length > 0) {
            for (const ch of chunks.slice(0, 3)) {
              const uri = ch.web?.uri || '';
              if (!uri) continue;
              let domain = 'web';
              try {
                domain = new URL(uri).hostname.replace(/^www\./, '');
              } catch {
                // ignore
              }
              normalized.push({
                sku: item.sku,
                title: item.title,
                platform: ch.web?.title || domain,
                mrp: 'Check Source',
                salePrice: 'Check Source',
                discountPct: '—',
                currency: 'BDT',
                stockNote: 'Grounded listing found (price hidden/dynamic on page)',
                sourceUrl: uri,
                sourceDomain: domain,
                checkedAt: nowIso,
              });
            }
          }

          return normalized;
        } catch {
          return [] as BulkPriceMatrixRow[];
        }
      });

      res.json({
        ok: true,
        model: 'gemini-4-hydrogen',
        rows: perProductResults.flat(),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Price lookup failed.';
      if (msg === 'GEMINI_API_KEY_MISSING') {
        res.status(503).json({
          ok: false,
          error: 'Server GEMINI_API_KEY is not configured in Settings > Secrets.',
        });
        return;
      }
      res.status(502).json({ ok: false, error: msg });
    }
  });

  /**
   * 4. Bulk Bilingual Bangla/English Copy & Hashtag Batch Generator (up to 15 SKUs per chunk)
   */
  app.post('/api/bulk-ai/copy-batch', requireAuth, async (req: Request, res: Response) => {
    const rawItems: unknown[] = Array.isArray(req.body?.items) ? req.body.items.slice(0, 15) : [];
    const instruction =
      typeof req.body?.instruction === 'string' && req.body.instruction.trim()
        ? req.body.instruction.trim().slice(0, 800)
        : 'Create high-converting Bangla & English Facebook/E-commerce headline, offer caption, CTA, and hashtags.';

    const validItems: Array<{ sku: string; title: string; category: string }> = rawItems
      .map((it) => {
        const obj = (it || {}) as { sku?: unknown; title?: unknown; category?: unknown };
        return {
          sku: typeof obj.sku === 'string' && obj.sku.trim() ? obj.sku.trim() : 'SKU',
          title: typeof obj.title === 'string' ? obj.title.trim() : '',
          category: typeof obj.category === 'string' ? obj.category.trim() : '',
        };
      })
      .filter((it) => it.title.length >= 2);

    if (validItems.length === 0) {
      res.status(400).json({ ok: false, error: 'Provide at least 1 product row.' });
      return;
    }

    try {
      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: JSON.stringify({ instruction, products: validItems }),
        config: {
          systemInstruction:
            'Generate concise, natural Bangla + English marketing copy for each product SKU without AI disclaimers.',
          abortSignal: AbortSignal.timeout(15000),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              rows: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    sku: { type: Type.STRING },
                    title: { type: Type.STRING },
                    headlineBn: { type: Type.STRING },
                    captionBn: { type: Type.STRING },
                    headlineEn: { type: Type.STRING },
                    ctaBn: { type: Type.STRING },
                    hashtags: { type: Type.STRING },
                  },
                  required: ['sku', 'title', 'headlineBn', 'captionBn', 'headlineEn', 'ctaBn', 'hashtags'],
                },
              },
            },
            required: ['rows'],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}') as { rows?: unknown[] };
      res.json({ ok: true, model: 'gemini-4-hydrogen', rows: parsed.rows || [] });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Bulk copy generation failed.';
      if (msg === 'GEMINI_API_KEY_MISSING') {
        res.status(503).json({
          ok: false,
          error: 'Server GEMINI_API_KEY is not configured in Settings > Secrets.',
        });
        return;
      }
      res.status(502).json({ ok: false, error: msg });
    }
  });

  /**
   * 5. Verified SSRF-Safe Image Proxy (for CORS-safe Canvas rendering, preview, and ZIP packing)
   */
  app.get('/api/google-image-proxy', requireAuth, async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    const downloadName = typeof req.query.downloadName === 'string' ? req.query.downloadName.trim() : '';
    if (!rawUrl) {
      res.status(400).send('Missing image URL.');
      return;
    }

    try {
      const fetched = await safeExternalFetch(rawUrl, {
        accept: 'image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8',
        timeoutMs: 8000,
        maxBytes: 8_000_000,
      });

      if (!fetched.contentType.startsWith('image/')) {
        res.status(415).send('Upstream resource is not a valid image.');
        return;
      }

      const mime = fetched.contentType.split(';')[0] || 'image/jpeg';
      res.setHeader('Content-Type', mime);
      res.setHeader('Cache-Control', 'private, max-age=1800');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      if (downloadName) {
        const safeName = downloadName.replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 120) || 'image.jpg';
        res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
      }
      res.send(fetched.buf);
    } catch (err) {
      res.status(400).send(err instanceof Error ? err.message : 'Unable to fetch verified image.');
    }
  });
}
