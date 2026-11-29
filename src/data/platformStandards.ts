import {
  ImageFilters,
  MultiPlatformId,
  MultiPlatformPublishConfig,
  OutputFormat,
  PlatformCategory,
} from '../types/studio';
import type { WorkerTargetSpec } from '../workers/imageWorker';

export interface MultiPlatformStandardSpec {
  id: MultiPlatformId;
  platformCategory: PlatformCategory;
  name: string;
  nameBn: string;
  width: number;
  height: number;
  ratioLabel: string;
  dpi: number;
  recommendedFormat: OutputFormat;
  maxFileSizeKB: number | null;
  safeZonePercent: number;
  autoFilters: ImageFilters;
  standardNoteEn: string;
  standardNoteBn: string;
}

export const MULTI_PLATFORM_STANDARDS: MultiPlatformStandardSpec[] = [
  {
    id: 'google',
    platformCategory: 'GOOGLE',
    name: 'Google Display & Shopping',
    nameBn: 'গুগল ডিসপ্লে ও শপিং',
    width: 1200,
    height: 1200,
    ratioLabel: '1:1',
    dpi: 72,
    recommendedFormat: 'jpg',
    maxFileSizeKB: 150,
    safeZonePercent: 8,
    autoFilters: { brightness: 102, contrast: 104, saturation: 102, sharpness: 18 },
    standardNoteEn: '1200×1200 · 1:1 · sRGB 72 DPI · ≤150 KB Shopping Feed Standard',
    standardNoteBn: '১২০০×১২০০ · ১:১ · ৭২ DPI · ≤১৫০ KB (Google Feed স্ট্যান্ডার্ড)',
  },
  {
    id: 'meta',
    platformCategory: 'META',
    name: 'Meta Ads (FB + IG Cross)',
    nameBn: 'মেটা অ্যাডস (FB + IG)',
    width: 1080,
    height: 1350,
    ratioLabel: '4:5',
    dpi: 72,
    recommendedFormat: 'jpg',
    maxFileSizeKB: 500,
    safeZonePercent: 10,
    autoFilters: { brightness: 103, contrast: 105, saturation: 104, sharpness: 20 },
    standardNoteEn: '1080×1350 · 4:5 Portrait · 10% Safe Zone · High-CTR Feed Spec',
    standardNoteBn: '১০৮০×১৩৫০ · ৪:৫ রেশিও · ১০% সেফ জোন · হাই-CTR মেটা স্ট্যান্ডার্ড',
  },
  {
    id: 'facebook',
    platformCategory: 'FACEBOOK',
    name: 'Facebook Feed & Post',
    nameBn: 'ফেসবুক পোস্ট ও ফিড',
    width: 1440,
    height: 1800,
    ratioLabel: '4:5',
    dpi: 72,
    recommendedFormat: 'png',
    maxFileSizeKB: 900,
    safeZonePercent: 8,
    autoFilters: { brightness: 102, contrast: 104, saturation: 103, sharpness: 16 },
    standardNoteEn: '1440×1800 · 4:5 HD · Lossless PNG · Mobile & Desktop Feed Safe',
    standardNoteBn: '১৪৪০×১৮০০ · ৪:৫ HD · লসলেস PNG · ফেসবুক ফিড স্ট্যান্ডার্ড',
  },
  {
    id: 'instagram',
    platformCategory: 'INSTAGRAM',
    name: 'Instagram Feed Portrait',
    nameBn: 'ইনস্টাগ্রাম ৪:৫ ফিড',
    width: 1080,
    height: 1350,
    ratioLabel: '4:5',
    dpi: 72,
    recommendedFormat: 'jpg',
    maxFileSizeKB: 650,
    safeZonePercent: 8,
    autoFilters: { brightness: 104, contrast: 105, saturation: 106, sharpness: 22 },
    standardNoteEn: '1080×1350 · 4:5 · Crisp Color Boost · Zero Cropping Risk',
    standardNoteBn: '১০৮০×১৩৫০ · ৪:৫ রেশিও · প্রাণবন্ত কালার ও শার্পনেস স্ট্যান্ডার্ড',
  },
  {
    id: 'youtube',
    platformCategory: 'YOUTUBE',
    name: 'YouTube HD Thumbnail',
    nameBn: 'ইউটিউব HD থাম্বনেইল',
    width: 1280,
    height: 720,
    ratioLabel: '16:9',
    dpi: 72,
    recommendedFormat: 'jpg',
    maxFileSizeKB: 1950,
    safeZonePercent: 8,
    autoFilters: { brightness: 105, contrast: 108, saturation: 108, sharpness: 25 },
    standardNoteEn: '1280×720 · 16:9 · <2 MB · High-Contrast Thumbnail Standard',
    standardNoteBn: '১২৮০×৭২০ · ১৬:৯ · ২ MB-এর নিচে · ইউটিউব থাম্বনেইল স্ট্যান্ডার্ড',
  },
  {
    id: 'linkedin',
    platformCategory: 'LINKEDIN',
    name: 'LinkedIn Corporate Post',
    nameBn: 'লিঙ্কডইন কর্পোরেট পোস্ট',
    width: 1200,
    height: 627,
    ratioLabel: '1.91:1',
    dpi: 96,
    recommendedFormat: 'png',
    maxFileSizeKB: 1200,
    safeZonePercent: 7,
    autoFilters: { brightness: 101, contrast: 103, saturation: 100, sharpness: 15 },
    standardNoteEn: '1200×627 · 1.91:1 · 96 DPI · Corporate Clarity Standard',
    standardNoteBn: '১২০০×৬২৭ · ১.৯১:১ · ৯৬ DPI · প্রফেশনাল কর্পোরেট স্ট্যান্ডার্ড',
  },
  {
    id: 'tiktok',
    platformCategory: 'TIKTOK',
    name: 'TikTok Vertical Cover',
    nameBn: 'টিকটক ভার্টিক্যাল কভার',
    width: 1080,
    height: 1920,
    ratioLabel: '9:16',
    dpi: 72,
    recommendedFormat: 'jpg',
    maxFileSizeKB: 800,
    safeZonePercent: 14,
    autoFilters: { brightness: 104, contrast: 106, saturation: 106, sharpness: 22 },
    standardNoteEn: '1080×1920 · 9:16 Full Vertical · 14% UI Overlay Safe Zone',
    standardNoteBn: '১০৮০×১৯২০ · ৯:১৬ ভার্টিক্যাল · ১৪% সেফ জোন · টিকটক স্ট্যান্ডার্ড',
  },
  {
    id: 'whatsapp',
    platformCategory: 'WHATSAPP',
    name: 'WhatsApp Catalog & Status',
    nameBn: 'হোয়াটসঅ্যাপ ক্যাটালগ',
    width: 1080,
    height: 1080,
    ratioLabel: '1:1',
    dpi: 72,
    recommendedFormat: 'jpg',
    maxFileSizeKB: 350,
    safeZonePercent: 8,
    autoFilters: { brightness: 103, contrast: 104, saturation: 103, sharpness: 18 },
    standardNoteEn: '1080×1080 · 1:1 · ≤350 KB Fast Chat Load · WhatsApp Business Spec',
    standardNoteBn: '১০৮০×১০৮০ · ১:১ · ≤৩৫০ KB দ্রুত লোড · হোয়াটসঅ্যাপ স্ট্যান্ডার্ড',
  },
  {
    id: 'messenger',
    platformCategory: 'MESSENGER',
    name: 'Messenger Promo Card',
    nameBn: 'মেসেঞ্জার প্রোমো কার্ড',
    width: 1200,
    height: 628,
    ratioLabel: '1.91:1',
    dpi: 72,
    recommendedFormat: 'jpg',
    maxFileSizeKB: 400,
    safeZonePercent: 8,
    autoFilters: { brightness: 102, contrast: 104, saturation: 103, sharpness: 16 },
    standardNoteEn: '1200×628 · 1.91:1 · ≤400 KB · Messenger Inbox Preview Spec',
    standardNoteBn: '১২০০×৬২৮ · ১.৯১:১ · ≤৪০০ KB · মেসেঞ্জার কার্ড স্ট্যান্ডার্ড',
  },
  {
    id: 'imo',
    platformCategory: 'IMO',
    name: 'Imo Fast-Share Square',
    nameBn: 'ইমো ফাস্ট-শেয়ার ইমেজ',
    width: 800,
    height: 800,
    ratioLabel: '1:1',
    dpi: 72,
    recommendedFormat: 'jpg',
    maxFileSizeKB: 250,
    safeZonePercent: 8,
    autoFilters: { brightness: 104, contrast: 105, saturation: 103, sharpness: 20 },
    standardNoteEn: '800×800 · 1:1 · ≤250 KB Low-Bandwidth Crisp Spec',
    standardNoteBn: '৮০০×৮০০ · ১:১ · ≤২৫০ KB · দ্রুত ইমো শেয়ার স্ট্যান্ডার্ড',
  },
  {
    id: 'website',
    platformCategory: 'WEBSITE',
    name: 'Website All Wings Master',
    nameBn: 'ওয়েবসাইট সকল উইং মাস্টার',
    width: 1920,
    height: 1080,
    ratioLabel: '16:9',
    dpi: 96,
    recommendedFormat: 'webp',
    maxFileSizeKB: 450,
    safeZonePercent: 6,
    autoFilters: { brightness: 100, contrast: 102, saturation: 101, sharpness: 14 },
    standardNoteEn: '1920×1080 · 16:9 · 96 DPI WebP · Retains Detail Across All Website Wings',
    standardNoteBn: '১৯২০×১০৮০ · ১৬:৯ · ৯৬ DPI WebP · ওয়েবসাইটের সকল উইং স্ট্যান্ডার্ড',
  },
];

export function createDefaultMultiPlatformConfig(): MultiPlatformPublishConfig {
  return {
    selectedPlatforms: ['facebook', 'instagram'],
    customizeMode: false,
    customWidth: 1200,
    customHeight: 1200,
    customRatioLabel: '1:1',
    customDpi: 96,
    customBrightness: 100,
    customContrast: 100,
    customSaturation: 100,
    customSharpness: 15,
    customFormat: 'png',
    customMaxFileSizeKB: null,
  };
}

/**
 * Resolves batch worker targets when Multi-Platform checkboxes are used:
 * - customizeMode === true: Uses user's exact width/height, brightness, contrast, saturation, sharpness, format across every selected platform.
 * - customizeMode === false: Auto-enforces every platform's standard dimensions, ratio, DPI, brightness/contrast/sharpness, format, and max KB.
 */
export function resolveMultiPlatformTargets(
  publishConfig: MultiPlatformPublishConfig
): WorkerTargetSpec[] {
  const specs = publishConfig.selectedPlatforms
    .map((pid) => MULTI_PLATFORM_STANDARDS.find((s) => s.id === pid))
    .filter((s): s is MultiPlatformStandardSpec => Boolean(s));

  if (specs.length === 0) return [];

  return specs.map((spec) => {
    if (publishConfig.customizeMode) {
      return {
        presetId: `mp-custom-${spec.id}`,
        presetName: `${spec.name} (Custom)`,
        platform: spec.platformCategory,
        width: Math.max(64, Math.round(publishConfig.customWidth)),
        height: Math.max(64, Math.round(publishConfig.customHeight)),
        ratioLabel: publishConfig.customRatioLabel || `${publishConfig.customWidth}:${publishConfig.customHeight}`,
        dpi: publishConfig.customDpi,
        safeZonePercent: spec.safeZonePercent,
        format: publishConfig.customFormat,
        maxFileSizeKB: publishConfig.customMaxFileSizeKB,
        filters: {
          brightness: publishConfig.customBrightness,
          contrast: publishConfig.customContrast,
          saturation: publishConfig.customSaturation,
          sharpness: publishConfig.customSharpness,
        },
      };
    }

    return {
      presetId: `mp-auto-${spec.id}`,
      presetName: `${spec.name} (Auto Standard)`,
      platform: spec.platformCategory,
      width: spec.width,
      height: spec.height,
      ratioLabel: spec.ratioLabel,
      dpi: spec.dpi,
      safeZonePercent: spec.safeZonePercent,
      format: spec.recommendedFormat,
      maxFileSizeKB: spec.maxFileSizeKB,
      filters: { ...spec.autoFilters },
    };
  });
}
