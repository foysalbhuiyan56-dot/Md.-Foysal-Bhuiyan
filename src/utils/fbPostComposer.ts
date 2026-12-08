import JSZip from 'jszip';
import { BrandProfile } from '../types/studio';
import { computeRenderBox, drawRoundedRectPath, drawWatermarkLogo } from './layerRenderer';
import { triggerBlobDownload } from './exporter';

export type FbStandardFormatId = 'fb-square' | 'fb-portrait' | 'fb-landscape' | 'fb-story';

export type FbPostThemeId = 'hero-split' | 'offer-spotlight' | 'minimal-white' | 'royal-luxury';

export type FbExportFormat = 'png' | 'jpg' | 'webp';

export interface FbStandardFormatSpec {
  id: FbStandardFormatId;
  ratioBadge: string;
  titleEn: string;
  titleBn: string;
  useCaseBn: string;
  useCaseEn: string;
  width: number;
  height: number;
  safeMarginPct: number;
  storyTopGuardPct?: number;
  storyBottomGuardPct?: number;
}

export const FB_STANDARD_FORMATS: FbStandardFormatSpec[] = [
  {
    id: 'fb-square',
    ratioBadge: '1:1',
    titleEn: 'Square Feed Post',
    titleBn: 'স্কয়ার ফিড পোস্ট (1:1)',
    useCaseBn: 'ফেসবুক পেজ ও ক্যারোসেল ফিড',
    useCaseEn: 'Page Feed & Carousel Ads',
    width: 1080,
    height: 1080,
    safeMarginPct: 7,
  },
  {
    id: 'fb-portrait',
    ratioBadge: '4:5',
    titleEn: 'Mobile Portrait Feed',
    titleBn: 'মোবাইল পোর্ট্রেট ফিড (4:5)',
    useCaseBn: 'মোবাইল ফিডে সর্বোচ্চ জায়গা ও এনগেজমেন্ট',
    useCaseEn: 'Max Mobile Feed Engagement',
    width: 1080,
    height: 1350,
    safeMarginPct: 7,
  },
  {
    id: 'fb-landscape',
    ratioBadge: '1.91:1',
    titleEn: 'Wide Link / Ad Banner',
    titleBn: 'ওয়াইড লিংক / অ্যাড (1200×630)',
    useCaseBn: 'লিংক শেয়ার, বুস্ট ও অ্যাড প্রিভিউ',
    useCaseEn: 'Link Preview & Boosted Ads',
    width: 1200,
    height: 630,
    safeMarginPct: 6,
  },
  {
    id: 'fb-story',
    ratioBadge: '9:16',
    titleEn: 'Story & Reel Cover',
    titleBn: 'স্টোরি ও রিলস কভার (9:16)',
    useCaseBn: 'ফেসবুক স্টোরি ও রিলস সেফ-জোন',
    useCaseEn: 'FB Story & Reels Safe-Zone',
    width: 1080,
    height: 1920,
    safeMarginPct: 7,
    storyTopGuardPct: 14,
    storyBottomGuardPct: 14,
  },
];

export interface FbThemeMeta {
  id: FbPostThemeId;
  nameBn: string;
  nameEn: string;
  descBn: string;
  bgStart: string;
  bgEnd: string;
  panelBg: string;
  panelBorder: string;
  headingColor: string;
  bodyColor: string;
  kickerBg: string;
  kickerText: string;
  accentBg: string;
  accentText: string;
  priceCardBg: string;
  priceText: string;
  isDark: boolean;
}

export const FB_THEME_PRESETS: Record<FbPostThemeId, FbThemeMeta> = {
  'hero-split': {
    id: 'hero-split',
    nameBn: 'হিরো স্প্লিট প্রোমো',
    nameEn: 'Hero Split Promo',
    descBn: 'সোনালী ও গভীর নেভি কনট্রাস্ট — প্রিমিয়াম ই-কমার্স পোস্ট',
    bgStart: '#FFFDF7',
    bgEnd: '#FEF3C7',
    panelBg: '#FFFFFF',
    panelBorder: '#FDE68A',
    headingColor: '#0F172A',
    bodyColor: '#475569',
    kickerBg: '#FEF3C7',
    kickerText: '#92400E',
    accentBg: '#D97706',
    accentText: '#FFFFFF',
    priceCardBg: '#FFFBEB',
    priceText: '#B45309',
    isDark: false,
  },
  'offer-spotlight': {
    id: 'offer-spotlight',
    nameBn: 'অফার ও প্রাইস স্পটলাইট',
    nameEn: 'Offer & Price Spotlight',
    descBn: 'অরেঞ্জ ও সবুজ কনভার্শন কার্ড — ফ্ল্যাশ সেল ও ডিসকাউন্ট',
    bgStart: '#FFF7ED',
    bgEnd: '#ECFDF5',
    panelBg: '#FFFFFF',
    panelBorder: '#FED7AA',
    headingColor: '#0F172A',
    bodyColor: '#334155',
    kickerBg: '#FFEDD5',
    kickerText: '#9A3412',
    accentBg: '#059669',
    accentText: '#FFFFFF',
    priceCardBg: '#ECFDF5',
    priceText: '#047857',
    isDark: false,
  },
  'minimal-white': {
    id: 'minimal-white',
    nameBn: 'মিনিমাল হোয়াইট স্টুডিও',
    nameEn: 'Minimal White Studio',
    descBn: 'পরিষ্কার সাদা স্টুডিও লেআউট ও শার্প টাইপোগ্রাফি',
    bgStart: '#FFFFFF',
    bgEnd: '#F8FAFC',
    panelBg: '#FFFFFF',
    panelBorder: '#E2E8F0',
    headingColor: '#0F172A',
    bodyColor: '#475569',
    kickerBg: '#F1F5F9',
    kickerText: '#1E293B',
    accentBg: '#0F172A',
    accentText: '#FFFFFF',
    priceCardBg: '#F8FAFC',
    priceText: '#0F172A',
    isDark: false,
  },
  'royal-luxury': {
    id: 'royal-luxury',
    nameBn: 'ডার্ক রয়্যাল লাক্সারি',
    nameEn: 'Dark Royal Luxury',
    descBn: 'ডার্ক অবসিডিয়ান ও মেটালিক গোল্ড ফিনিশ',
    bgStart: '#0B1120',
    bgEnd: '#1E293B',
    panelBg: '#162033',
    panelBorder: '#D97706',
    headingColor: '#F8FAFC',
    bodyColor: '#CBD5E1',
    kickerBg: '#78350F',
    kickerText: '#FDE68A',
    accentBg: '#F59E0B',
    accentText: '#0F172A',
    priceCardBg: '#1E293B',
    priceText: '#FBBF24',
    isDark: true,
  },
};

export interface FbPostStandardBrief {
  productTag: string;
  headline: string;
  subheadline: string;
  priceText: string;
  oldPriceText: string;
  discountBadge: string;
  ctaLabel: string;
  themeId: FbPostThemeId;
  customAccentColor: string;
  removeWhiteBg: boolean;
  softShadow: boolean;
  applyBrandLogo: boolean;
  showSafeZone: boolean;
  exportFormat: FbExportFormat;
}

export const DEFAULT_FB_BRIEF_BN: FbPostStandardBrief = {
  productTag: 'প্রিমিয়াম কালেকশন · ১০০% অরিজিনাল',
  headline: 'সুন্দরবনের খাঁটি মধু\nএখন বিশেষ অফারে!',
  subheadline: 'সরাসরি সংগ্রহ করা প্রাকৃতিক ও ল্যাব-টেস্টেড। সারাদেশে দ্রুত হোম ডেলিভারি।',
  priceText: '৳৯৫০',
  oldPriceText: '৳১,৩৫০',
  discountBadge: '৩০% ছাড়',
  ctaLabel: 'এখনই অর্ডার করুন',
  themeId: 'hero-split',
  customAccentColor: '',
  removeWhiteBg: false,
  softShadow: true,
  applyBrandLogo: true,
  showSafeZone: false,
  exportFormat: 'png',
};

export const SAMPLE_FB_BRIEFS: Array<{
  id: string;
  labelBn: string;
  labelEn: string;
  brief: Partial<FbPostStandardBrief>;
}> = [
  {
    id: 'bn-promo',
    labelBn: 'বাংলা ই-কমার্স অফার',
    labelEn: 'Bangla E-Commerce Offer',
    brief: {
      productTag: 'প্রিমিয়াম কালেকশন · ১০০% অরিজিনাল',
      headline: 'সুন্দরবনের খাঁটি মধু\nএখন বিশেষ অফারে!',
      subheadline: 'সরাসরি সংগ্রহ করা প্রাকৃতিক ও ল্যাব-টেস্টেড। সারাদেশে দ্রুত হোম ডেলিভারি।',
      priceText: '৳৯৫০',
      oldPriceText: '৳১,৩৫০',
      discountBadge: '৩০% ছাড়',
      ctaLabel: 'এখনই অর্ডার করুন',
      themeId: 'hero-split',
    },
  },
  {
    id: 'bn-gadget',
    labelBn: 'স্মার্ট গ্যাজেট / ওয়াচ',
    labelEn: 'Smart Gadget Launch',
    brief: {
      productTag: 'NEW ARRIVAL · ২ বছরের ওয়ারেন্টি',
      headline: 'নতুন স্মার্ট ওয়াচ সিরিজ\nসীমিত সময়ের ফ্ল্যাশ সেল',
      subheadline: 'AMOLED ডিসপ্লে, ৭ দিন ব্যাটারি ব্যাকআপ ও ওয়াটার-রেজিস্ট্যান্ট বিল্ড।',
      priceText: '৳২,৪৯০',
      oldPriceText: '৳৩,৪৯০',
      discountBadge: 'ফ্রি ডেলিভারি',
      ctaLabel: 'ইনবক্সে অর্ডার করুন',
      themeId: 'royal-luxury',
    },
  },
  {
    id: 'en-clean',
    labelBn: 'ইংরেজি মিনিমাল ব্র্যান্ড',
    labelEn: 'English Minimal Studio',
    brief: {
      productTag: 'FLAGSHIP STUDIO EDITION',
      headline: 'Clean Daily Essentials\nBuilt to Last',
      subheadline: 'Crafted with dermatologist-tested botanical extracts. Free express shipping nationwide.',
      priceText: '$39.00',
      oldPriceText: '$55.00',
      discountBadge: 'SAVE 29%',
      ctaLabel: 'Shop Now',
      themeId: 'minimal-white',
    },
  },
];

let fontsReadyPromise: Promise<void> | null = null;

export async function ensureStudioFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  if (!fontsReadyPromise) {
    fontsReadyPromise = Promise.allSettled([
      document.fonts.load('700 42px "Noto Sans Bengali"'),
      document.fonts.load('600 28px "Noto Sans Bengali"'),
      document.fonts.load('700 42px "Plus Jakarta Sans"'),
      document.fonts.ready,
    ]).then(() => undefined);
  }
  await fontsReadyPromise;
}

/**
 * Generates a crisp studio demo product canvas so users can preview the 4-ratio
 * builder immediately even before uploading their own photo.
 */
export function createDemoProductCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 900;
  c.height = 900;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  // Clean subtle studio pedestal background
  const bg = ctx.createRadialGradient(450, 400, 60, 450, 450, 480);
  bg.addColorStop(0, '#FFFFFF');
  bg.addColorStop(1, '#F1F5F9');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 900, 900);

  // Soft floor ellipse shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.beginPath();
  ctx.ellipse(450, 720, 210, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden amber serum/honey bottle silhouette
  const jarGrad = ctx.createLinearGradient(290, 260, 610, 700);
  jarGrad.addColorStop(0, '#FDE68A');
  jarGrad.addColorStop(0.45, '#F59E0B');
  jarGrad.addColorStop(1, '#B45309');
  ctx.fillStyle = jarGrad;
  drawRoundedRectPath(ctx, 295, 295, 310, 400, 56);
  ctx.fill();

  // Specular glass highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  drawRoundedRectPath(ctx, 325, 325, 48, 330, 24);
  ctx.fill();

  // Metallic dark cap
  const capGrad = ctx.createLinearGradient(345, 165, 555, 295);
  capGrad.addColorStop(0, '#334155');
  capGrad.addColorStop(0.5, '#0F172A');
  capGrad.addColorStop(1, '#1E293B');
  ctx.fillStyle = capGrad;
  drawRoundedRectPath(ctx, 345, 175, 210, 128, 22);
  ctx.fill();

  // Gold collar ring
  ctx.fillStyle = '#FBBF24';
  drawRoundedRectPath(ctx, 335, 278, 230, 24, 10);
  ctx.fill();

  // Minimalist front label
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRectPath(ctx, 340, 415, 220, 190, 18);
  ctx.fill();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 28px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
  ctx.fillText('ALLURA GOLD', 450, 478);
  ctx.fillStyle = '#B45309';
  ctx.font = '600 22px "Noto Sans Bengali", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('১০০% খাঁটি', 450, 522);
  ctx.fillStyle = '#64748B';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('STUDIO RESERVE · 500G', 450, 562);

  return c;
}

interface WrappedTextFit {
  lines: string[];
  fontSize: number;
  lineHeight: number;
}

function fitMultilineText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxHeight: number,
  startFontSize: number,
  minFontSize: number,
  fontWeight: string,
  fontFamily: string,
  lineHeightRatio = 1.24
): WrappedTextFit {
  const cleanText = text.trim();
  if (!cleanText) return { lines: [], fontSize: startFontSize, lineHeight: startFontSize * lineHeightRatio };

  const buildLines = (fs: number): string[] => {
    ctx.font = `${fontWeight} ${fs}px ${fontFamily}`;
    const result: string[] = [];
    const paragraphs = cleanText.split(/\r?\n/);
    for (const para of paragraphs) {
      const words = para.trim().split(/\s+/).filter(Boolean);
      if (words.length === 0) continue;
      let current = '';
      for (const word of words) {
        const candidate = current ? `${current} ${word}` : word;
        if (ctx.measureText(candidate).width > maxWidth && current) {
          result.push(current);
          current = word;
        } else {
          current = candidate;
        }
      }
      if (current) result.push(current);
    }
    return result;
  };

  let fs = startFontSize;
  let lines = buildLines(fs);
  while (fs > minFontSize && lines.length * fs * lineHeightRatio > maxHeight) {
    fs = Math.max(minFontSize, Math.floor(fs * 0.91));
    lines = buildLines(fs);
  }

  return {
    lines,
    fontSize: fs,
    lineHeight: fs * lineHeightRatio,
  };
}

function drawFittedTextBlock(
  ctx: CanvasRenderingContext2D,
  fit: WrappedTextFit,
  x: number,
  y: number,
  maxWidth: number,
  align: 'left' | 'center' | 'right',
  color: string,
  fontWeight: string,
  fontFamily: string
): number {
  if (fit.lines.length === 0) return 0;
  ctx.save();
  ctx.font = `${fontWeight} ${fit.fontSize}px ${fontFamily}`;
  ctx.fillStyle = color;
  ctx.textBaseline = 'top';
  ctx.textAlign = align;
  const anchorX = align === 'center' ? x + maxWidth / 2 : align === 'right' ? x + maxWidth : x;
  fit.lines.forEach((line, idx) => {
    ctx.fillText(line, anchorX, y + idx * fit.lineHeight, maxWidth);
  });
  ctx.restore();
  return fit.lines.length * fit.lineHeight;
}

function drawPillTag(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  bgColor: string,
  textColor: string,
  fontSize: number,
  fontFamily: string,
  centered = false
): { width: number; height: number } {
  const clean = text.trim();
  if (!clean) return { width: 0, height: 0 };
  ctx.save();
  ctx.font = `700 ${fontSize}px ${fontFamily}`;
  const padX = Math.round(fontSize * 0.9);
  const padY = Math.round(fontSize * 0.45);
  const textW = Math.min(maxW - padX * 2, ctx.measureText(clean).width);
  const boxW = Math.min(maxW, textW + padX * 2);
  const boxH = Math.round(fontSize + padY * 2);
  const drawX = centered ? x + (maxW - boxW) / 2 : x;

  ctx.fillStyle = bgColor;
  drawRoundedRectPath(ctx, drawX, y, boxW, boxH, Math.round(boxH * 0.28));
  ctx.fill();

  ctx.fillStyle = textColor;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(clean, drawX + boxW / 2, y + boxH / 2 + 1, boxW - padX);
  ctx.restore();
  return { width: boxW, height: boxH };
}

function drawProductShowcase(
  ctx: CanvasRenderingContext2D,
  productSource: CanvasImageSource & { width: number; height: number },
  x: number,
  y: number,
  w: number,
  h: number,
  theme: FbThemeMeta,
  brief: FbPostStandardBrief,
  discountBadgeText: string
) {
  ctx.save();
  const radius = Math.round(Math.min(w, h) * 0.06);

  if (brief.softShadow) {
    ctx.shadowColor = theme.isDark ? 'rgba(0, 0, 0, 0.55)' : 'rgba(15, 23, 42, 0.16)';
    ctx.shadowBlur = Math.round(Math.min(w, h) * 0.08);
    ctx.shadowOffsetY = Math.round(Math.min(w, h) * 0.03);
  }

  ctx.fillStyle = theme.panelBg;
  drawRoundedRectPath(ctx, x, y, w, h, radius);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = theme.panelBorder;
  ctx.lineWidth = Math.max(2, Math.round(Math.min(w, h) * 0.006));
  ctx.stroke();

  // Clip inside product card
  ctx.save();
  drawRoundedRectPath(ctx, x + 2, y + 2, w - 4, h - 4, Math.max(4, radius - 2));
  ctx.clip();

  const innerPad = Math.round(Math.min(w, h) * 0.045);
  const box = computeRenderBox(
    productSource.width,
    productSource.height,
    x,
    y,
    w,
    h,
    'fit-inside',
    'center',
    innerPad
  );

  // If user wants light/white backdrop removal, process on an offscreen temp canvas cleanly
  if (brief.removeWhiteBg && typeof document !== 'undefined') {
    try {
      const tmp = document.createElement('canvas');
      tmp.width = Math.max(1, Math.round(box.dw));
      tmp.height = Math.max(1, Math.round(box.dh));
      const tCtx = tmp.getContext('2d');
      if (tCtx) {
        tCtx.drawImage(productSource, box.sx, box.sy, box.sw, box.sh, 0, 0, tmp.width, tmp.height);
        const imgData = tCtx.getImageData(0, 0, tmp.width, tmp.height);
        const data = imgData.data;
        const minVal = 228;
        for (let p = 0; p < data.length; p += 4) {
          if (data[p] >= minVal && data[p + 1] >= minVal && data[p + 2] >= minVal) {
            data[p + 3] = 0;
          }
        }
        tCtx.putImageData(imgData, 0, 0);
        ctx.drawImage(tmp, box.dx, box.dy, box.dw, box.dh);
      } else {
        ctx.drawImage(productSource, box.sx, box.sy, box.sw, box.sh, box.dx, box.dy, box.dw, box.dh);
      }
      tmp.width = 0;
      tmp.height = 0;
    } catch {
      ctx.drawImage(productSource, box.sx, box.sy, box.sw, box.sh, box.dx, box.dy, box.dw, box.dh);
    }
  } else {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(productSource, box.sx, box.sy, box.sw, box.sh, box.dx, box.dy, box.dw, box.dh);
  }
  ctx.restore();

  // Optional corner discount seal
  if (discountBadgeText.trim()) {
    const badgeFont = Math.max(18, Math.round(Math.min(w, h) * 0.056));
    const accent = brief.customAccentColor || theme.accentBg;
    drawPillTag(
      ctx,
      discountBadgeText.trim(),
      x + Math.round(w * 0.045),
      y + Math.round(h * 0.045),
      w * 0.72,
      accent,
      theme.accentText,
      badgeFont,
      '"Noto Sans Bengali", "Plus Jakarta Sans", sans-serif',
      false
    );
  }

  ctx.restore();
}

function drawPriceAndCtaBlock(
  ctx: CanvasRenderingContext2D,
  brief: FbPostStandardBrief,
  theme: FbThemeMeta,
  x: number,
  y: number,
  w: number,
  h: number,
  centered: boolean,
  fontFamily: string
) {
  const accentBg = brief.customAccentColor || theme.accentBg;
  const hasPrice = Boolean(brief.priceText.trim() || brief.oldPriceText.trim());
  const ctaText = brief.ctaLabel.trim();

  const priceFs = Math.max(24, Math.min(54, Math.round(h * 0.42)));
  const oldPriceFs = Math.max(16, Math.round(priceFs * 0.56));
  const ctaFs = Math.max(20, Math.min(34, Math.round(h * 0.27)));

  if (centered) {
    // Stacked centered Price row + CTA button
    let cursorY = y;
    if (hasPrice) {
      ctx.save();
      ctx.font = `700 ${priceFs}px ${fontFamily}`;
      const pW = brief.priceText.trim() ? ctx.measureText(brief.priceText.trim()).width : 0;
      ctx.font = `500 ${oldPriceFs}px ${fontFamily}`;
      const oW = brief.oldPriceText.trim() ? ctx.measureText(brief.oldPriceText.trim()).width : 0;
      const gap = pW && oW ? Math.round(priceFs * 0.4) : 0;
      const totalW = pW + gap + oW;
      let px = x + (w - totalW) / 2;

      if (brief.priceText.trim()) {
        ctx.font = `700 ${priceFs}px ${fontFamily}`;
        ctx.fillStyle = theme.priceText;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(brief.priceText.trim(), px, cursorY);
        px += pW + gap;
      }
      if (brief.oldPriceText.trim()) {
        ctx.font = `500 ${oldPriceFs}px ${fontFamily}`;
        ctx.fillStyle = theme.bodyColor;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        const oy = cursorY + (priceFs - oldPriceFs) * 0.65;
        ctx.fillText(brief.oldPriceText.trim(), px, oy);
        ctx.strokeStyle = theme.bodyColor;
        ctx.lineWidth = Math.max(2, Math.round(oldPriceFs * 0.08));
        ctx.beginPath();
        ctx.moveTo(px - 2, oy + oldPriceFs * 0.52);
        ctx.lineTo(px + oW + 2, oy + oldPriceFs * 0.52);
        ctx.stroke();
      }
      ctx.restore();
      cursorY += priceFs + Math.round(h * 0.14);
    }

    if (ctaText) {
      const btnW = Math.min(w, Math.max(w * 0.54, ctaFs * 10));
      const btnH = Math.min(h - (cursorY - y), Math.max(52, Math.round(ctaFs * 2.1)));
      const bx = x + (w - btnW) / 2;
      ctx.save();
      ctx.fillStyle = accentBg;
      drawRoundedRectPath(ctx, bx, cursorY, btnW, btnH, Math.round(btnH * 0.24));
      ctx.fill();
      ctx.fillStyle = theme.accentText;
      ctx.font = `700 ${ctaFs}px ${fontFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ctaText, bx + btnW / 2, cursorY + btnH / 2 + 1, btnW - 28);
      ctx.restore();
    }
    return;
  }

  // Left-aligned row or compact two-line stack for wide/square left column
  let curY = y;
  if (hasPrice) {
    ctx.save();
    let px = x;
    if (brief.priceText.trim()) {
      ctx.font = `700 ${priceFs}px ${fontFamily}`;
      ctx.fillStyle = theme.priceText;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(brief.priceText.trim(), px, curY);
      px += ctx.measureText(brief.priceText.trim()).width + Math.round(priceFs * 0.35);
    }
    if (brief.oldPriceText.trim()) {
      ctx.font = `500 ${oldPriceFs}px ${fontFamily}`;
      ctx.fillStyle = theme.bodyColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const oy = curY + (priceFs - oldPriceFs) * 0.65;
      const oW = ctx.measureText(brief.oldPriceText.trim()).width;
      ctx.fillText(brief.oldPriceText.trim(), px, oy);
      ctx.strokeStyle = theme.bodyColor;
      ctx.lineWidth = Math.max(2, Math.round(oldPriceFs * 0.08));
      ctx.beginPath();
      ctx.moveTo(px - 2, oy + oldPriceFs * 0.52);
      ctx.lineTo(px + oW + 2, oy + oldPriceFs * 0.52);
      ctx.stroke();
    }
    ctx.restore();
    curY += priceFs + Math.round(h * 0.14);
  }

  if (ctaText) {
    ctx.save();
    ctx.font = `700 ${ctaFs}px ${fontFamily}`;
    const measured = ctx.measureText(ctaText).width;
    const btnW = Math.min(w, Math.max(220, measured + ctaFs * 2.4));
    const btnH = Math.min(Math.max(48, h - (curY - y)), Math.max(48, Math.round(ctaFs * 2.05)));
    ctx.fillStyle = accentBg;
    drawRoundedRectPath(ctx, x, curY, btnW, btnH, Math.round(btnH * 0.24));
    ctx.fill();
    ctx.fillStyle = theme.accentText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ctaText, x + btnW / 2, curY + btnH / 2 + 1, btnW - 24);
    ctx.restore();
  }
}

export interface RenderFbPostParams {
  canvas: HTMLCanvasElement;
  format: FbStandardFormatSpec;
  brief: FbPostStandardBrief;
  productSource: CanvasImageSource & { width: number; height: number };
  brand: BrandProfile;
  logoBitmap: ImageBitmap | HTMLImageElement | null;
  includeSafeZoneOverlay?: boolean;
  previewScale?: number;
}

/**
 * Deterministic multi-ratio composer for the 4 official Facebook standard image dimensions.
 * Guarantees crisp Unicode Bangla + English rendering via Canvas 2D.
 */
export async function renderFbStandardPost(params: RenderFbPostParams): Promise<void> {
  await ensureStudioFontsLoaded();

  const {
    canvas,
    format,
    brief,
    productSource,
    brand,
    logoBitmap,
    includeSafeZoneOverlay = false,
    previewScale = 1,
  } = params;

  const W = Math.round(format.width * previewScale);
  const H = Math.round(format.height * previewScale);
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const theme = FB_THEME_PRESETS[brief.themeId] || FB_THEME_PRESETS['hero-split'];
  const accent = brief.customAccentColor || theme.accentBg;
  const fontFamily = '"Noto Sans Bengali", "Plus Jakarta Sans", sans-serif';

  // Work in logical target coordinates (format.width × format.height) via uniform transform
  ctx.save();
  ctx.scale(previewScale, previewScale);
  const cw = format.width;
  const ch = format.height;

  // 1. Clean Studio Gradient Background
  const bgGrad = ctx.createLinearGradient(0, 0, cw, ch);
  bgGrad.addColorStop(0, theme.bgStart);
  bgGrad.addColorStop(1, theme.bgEnd);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, cw, ch);

  // Subtle decorative editorial glow (non-intrusive)
  ctx.save();
  const glowX = format.id === 'fb-landscape' ? cw * 0.78 : cw * 0.85;
  const glowY = format.id === 'fb-landscape' ? ch * 0.5 : ch * 0.2;
  const glowRad = Math.max(cw, ch) * 0.45;
  const rGrad = ctx.createRadialGradient(glowX, glowY, 0, glowX, glowY, glowRad);
  rGrad.addColorStop(0, theme.isDark ? 'rgba(245, 158, 11, 0.14)' : 'rgba(245, 158, 11, 0.10)');
  rGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = rGrad;
  ctx.fillRect(0, 0, cw, ch);
  ctx.restore();

  // Top subtle accent bar
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, cw, Math.max(8, Math.round(Math.min(cw, ch) * 0.008)));

  const pad = Math.round(Math.min(cw, ch) * (format.safeMarginPct / 100));

  // 2. Per-Ratio Dedicated Geometry Layout
  if (format.id === 'fb-landscape') {
    // 1200x630 — Left Copy Column + Right Showcase Product
    const leftX = pad;
    const leftW = Math.round(cw * 0.48);
    const prodX = Math.round(cw * 0.55);
    const prodW = cw - prodX - pad;
    const prodY = pad;
    const prodH = ch - pad * 2;

    drawProductShowcase(ctx, productSource, prodX, prodY, prodW, prodH, theme, brief, brief.discountBadge);

    let cy = pad + 6;
    if (brief.productTag.trim()) {
      const tagRes = drawPillTag(
        ctx,
        brief.productTag,
        leftX,
        cy,
        leftW,
        theme.kickerBg,
        theme.kickerText,
        18,
        fontFamily,
        false
      );
      cy += tagRes.height + 18;
    }

    const headFit = fitMultilineText(ctx, brief.headline, leftW, 175, 48, 28, '700', fontFamily, 1.2);
    const headUsedH = drawFittedTextBlock(
      ctx,
      headFit,
      leftX,
      cy,
      leftW,
      'left',
      theme.headingColor,
      '700',
      fontFamily
    );
    cy += headUsedH + 14;

    if (brief.subheadline.trim()) {
      const subFit = fitMultilineText(ctx, brief.subheadline, leftW, 92, 22, 16, '500', fontFamily, 1.35);
      const subH = drawFittedTextBlock(
        ctx,
        subFit,
        leftX,
        cy,
        leftW,
        'left',
        theme.bodyColor,
        '500',
        fontFamily
      );
      cy += subH + 18;
    }

    const footerH = Math.max(118, ch - pad - cy);
    drawPriceAndCtaBlock(
      ctx,
      brief,
      theme,
      leftX,
      Math.min(cy, ch - pad - 118),
      leftW,
      footerH,
      false,
      fontFamily
    );
  } else if (format.id === 'fb-story') {
    // 1080x1920 — Vertical Safe-Zone Story / Reel Cover (top & bottom 14% clear for FB UI)
    const topSafe = Math.round(ch * ((format.storyTopGuardPct || 14) / 100));
    const botSafe = Math.round(ch * ((format.storyBottomGuardPct || 14) / 100));
    const innerW = cw - pad * 2;
    let cy = topSafe;

    if (brief.productTag.trim()) {
      const tagRes = drawPillTag(
        ctx,
        brief.productTag,
        pad,
        cy,
        innerW,
        theme.kickerBg,
        theme.kickerText,
        28,
        fontFamily,
        true
      );
      cy += tagRes.height + 28;
    }

    const headFit = fitMultilineText(ctx, brief.headline, innerW, 250, 72, 42, '700', fontFamily, 1.22);
    const headH = drawFittedTextBlock(
      ctx,
      headFit,
      pad,
      cy,
      innerW,
      'center',
      theme.headingColor,
      '700',
      fontFamily
    );
    cy += headH + 22;

    if (brief.subheadline.trim()) {
      const subFit = fitMultilineText(ctx, brief.subheadline, innerW * 0.9, 130, 32, 22, '500', fontFamily, 1.35);
      const subH = drawFittedTextBlock(
        ctx,
        subFit,
        pad + innerW * 0.05,
        cy,
        innerW * 0.9,
        'center',
        theme.bodyColor,
        '500',
        fontFamily
      );
      cy += subH + 30;
    }

    const ctaZoneH = 220;
    const prodH = Math.max(440, ch - botSafe - ctaZoneH - cy - 28);
    drawProductShowcase(ctx, productSource, pad, cy, innerW, prodH, theme, brief, brief.discountBadge);

    const ctaStartY = cy + prodH + 32;
    drawPriceAndCtaBlock(
      ctx,
      brief,
      theme,
      pad,
      ctaStartY,
      innerW,
      Math.max(170, ch - botSafe - ctaStartY),
      true,
      fontFamily
    );
  } else if (format.id === 'fb-portrait') {
    // 1080x1350 — Portrait 4:5 Feed (Max Mobile Engagement)
    const innerW = cw - pad * 2;
    let cy = pad;

    if (brief.productTag.trim()) {
      const tagRes = drawPillTag(
        ctx,
        brief.productTag,
        pad,
        cy,
        innerW,
        theme.kickerBg,
        theme.kickerText,
        24,
        fontFamily,
        true
      );
      cy += tagRes.height + 22;
    }

    const headFit = fitMultilineText(ctx, brief.headline, innerW, 200, 60, 36, '700', fontFamily, 1.2);
    const headH = drawFittedTextBlock(
      ctx,
      headFit,
      pad,
      cy,
      innerW,
      'center',
      theme.headingColor,
      '700',
      fontFamily
    );
    cy += headH + 16;

    if (brief.subheadline.trim()) {
      const subFit = fitMultilineText(ctx, brief.subheadline, innerW * 0.92, 100, 27, 20, '500', fontFamily, 1.34);
      const subH = drawFittedTextBlock(
        ctx,
        subFit,
        pad + innerW * 0.04,
        cy,
        innerW * 0.92,
        'center',
        theme.bodyColor,
        '500',
        fontFamily
      );
      cy += subH + 22;
    }

    const footerH = 185;
    const prodH = Math.max(420, ch - pad - footerH - cy - 24);
    drawProductShowcase(ctx, productSource, pad, cy, innerW, prodH, theme, brief, brief.discountBadge);

    const footerY = cy + prodH + 24;
    drawPriceAndCtaBlock(
      ctx,
      brief,
      theme,
      pad,
      footerY,
      innerW,
      Math.max(150, ch - pad - footerY),
      true,
      fontFamily
    );
  } else {
    // 1080x1080 — Balanced Square Feed (Top Kicker + Headline, Split/Showcase Middle, Bottom Action Bar)
    const innerW = cw - pad * 2;
    let cy = pad;

    if (brief.productTag.trim()) {
      const tagRes = drawPillTag(
        ctx,
        brief.productTag,
        pad,
        cy,
        innerW * 0.85,
        theme.kickerBg,
        theme.kickerText,
        22,
        fontFamily,
        false
      );
      cy += tagRes.height + 18;
    }

    // Middle split area: Left copy (48%) + Right Product Showcase (48%)
    const leftW = Math.round(innerW * 0.47);
    const prodX = pad + Math.round(innerW * 0.51);
    const prodW = innerW - Math.round(innerW * 0.51);
    const bodyHeight = ch - pad - cy;

    drawProductShowcase(
      ctx,
      productSource,
      prodX,
      cy,
      prodW,
      bodyHeight,
      theme,
      brief,
      brief.discountBadge
    );

    const headFit = fitMultilineText(ctx, brief.headline, leftW, 250, 52, 30, '700', fontFamily, 1.22);
    const headH = drawFittedTextBlock(
      ctx,
      headFit,
      pad,
      cy + 8,
      leftW,
      'left',
      theme.headingColor,
      '700',
      fontFamily
    );
    let leftY = cy + 8 + headH + 20;

    if (brief.subheadline.trim()) {
      const subFit = fitMultilineText(ctx, brief.subheadline, leftW, 180, 26, 18, '500', fontFamily, 1.36);
      const subH = drawFittedTextBlock(
        ctx,
        subFit,
        pad,
        leftY,
        leftW,
        'left',
        theme.bodyColor,
        '500',
        fontFamily
      );
      leftY += subH + 26;
    }

    const remainH = Math.max(155, ch - pad - leftY);
    drawPriceAndCtaBlock(
      ctx,
      brief,
      theme,
      pad,
      Math.min(leftY, ch - pad - 155),
      leftW,
      remainH,
      false,
      fontFamily
    );
  }

  // 3. Brand Logo Watermark (if enabled & available)
  if (brief.applyBrandLogo && logoBitmap) {
    drawWatermarkLogo(ctx, logoBitmap, cw, ch, {
      ...brand.watermark,
      position: format.id === 'fb-story' ? 'top-right' : 'top-right',
      marginPercent: format.id === 'fb-story' ? 5 : 4.5,
      scalePercent: format.id === 'fb-landscape' ? 10 : 12,
      opacity: 0.92,
    });
  }

  // 4. Preview-Only Safe-Zone Overlay (never baked into exports)
  if (includeSafeZoneOverlay && brief.showSafeZone) {
    ctx.save();
    ctx.setLineDash([12, 8]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
    ctx.strokeRect(pad, pad, cw - pad * 2, ch - pad * 2);

    if (format.id === 'fb-story') {
      const topG = Math.round(ch * ((format.storyTopGuardPct || 14) / 100));
      const botG = Math.round(ch * ((format.storyBottomGuardPct || 14) / 100));
      ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
      ctx.fillRect(0, 0, cw, topG);
      ctx.fillRect(0, ch - botG, cw, botG);
      ctx.setLineDash([]);
      ctx.fillStyle = '#B91C1C';
      ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FB STORY UI SAFE-ZONE GUARD (14% TOP/BOTTOM)', cw / 2, topG - 22);
    }
    ctx.restore();
  }

  ctx.restore();
}

export function getFbMimeType(format: FbExportFormat): string {
  if (format === 'jpg') return 'image/jpeg';
  if (format === 'webp') return 'image/webp';
  return 'image/png';
}

export async function renderFbFormatToBlob(params: {
  format: FbStandardFormatSpec;
  brief: FbPostStandardBrief;
  productSource: CanvasImageSource & { width: number; height: number };
  brand: BrandProfile;
  logoBitmap: ImageBitmap | HTMLImageElement | null;
}): Promise<Blob> {
  const offscreen = document.createElement('canvas');
  await renderFbStandardPost({
    canvas: offscreen,
    format: params.format,
    brief: params.brief,
    productSource: params.productSource,
    brand: params.brand,
    logoBitmap: params.logoBitmap,
    includeSafeZoneOverlay: false,
    previewScale: 1,
  });

  const mime = getFbMimeType(params.brief.exportFormat);
  const blob = await new Promise<Blob>((resolve, reject) => {
    offscreen.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('Failed to encode FB standard image.'));
      },
      mime,
      params.brief.exportFormat === 'png' ? undefined : 0.94
    );
  });

  offscreen.width = 0;
  offscreen.height = 0;
  return blob;
}

export async function downloadSingleFbStandardImage(params: {
  format: FbStandardFormatSpec;
  brief: FbPostStandardBrief;
  productSource: CanvasImageSource & { width: number; height: number };
  brand: BrandProfile;
  logoBitmap: ImageBitmap | HTMLImageElement | null;
}): Promise<string> {
  const blob = await renderFbFormatToBlob(params);
  const brandSlug = (params.brand.name || 'Allura').replace(/[^a-zA-Z0-9_-]+/g, '_');
  const fileName = `${brandSlug}_FB_${params.format.width}x${params.format.height}.${params.brief.exportFormat}`;
  await triggerBlobDownload(blob, fileName);
  return fileName;
}

export async function downloadAllFourFbZip(params: {
  brief: FbPostStandardBrief;
  productSource: CanvasImageSource & { width: number; height: number };
  brand: BrandProfile;
  logoBitmap: ImageBitmap | HTMLImageElement | null;
}): Promise<{ zipName: string; totalBytes: number }> {
  const zip = new JSZip();
  const folder = zip.folder('FB_STANDARD_4_PACK');
  if (!folder) throw new Error('Unable to create ZIP folder.');

  const brandSlug = (params.brand.name || 'Allura').replace(/[^a-zA-Z0-9_-]+/g, '_');
  for (const fmt of FB_STANDARD_FORMATS) {
    const blob = await renderFbFormatToBlob({
      format: fmt,
      brief: params.brief,
      productSource: params.productSource,
      brand: params.brand,
      logoBitmap: params.logoBitmap,
    });
    const fileName = `${brandSlug}_FB_${fmt.width}x${fmt.height}_${fmt.id.replace('fb-', '')}.${params.brief.exportFormat}`;
    folder.file(fileName, blob, { compression: 'STORE' });
  }

  const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
  const stamp = new Date().toISOString().slice(0, 10);
  const zipName = `${brandSlug}_FB_Post_Standard_4Sizes_${stamp}.zip`;
  await triggerBlobDownload(zipBlob, zipName);
  return { zipName, totalBytes: zipBlob.size };
}
