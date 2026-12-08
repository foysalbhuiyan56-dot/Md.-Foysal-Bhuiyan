import { NavigationTab } from '../types/studio';

export type RoyalColorTone = 'golden' | 'orange' | 'green' | 'yellow';

export interface RoyalWingStyle {
  tone: RoyalColorTone;
  toneLabelBn: string;
  toneLabelEn: string;
  chipIdleClass: string;
  chipActiveClass: string;
  iconIdleClass: string;
  iconActiveClass: string;
  accentDotHex: string;
  borderAccentHex: string;
}

const ROYAL_TONE_STYLES: Record<RoyalColorTone, RoyalWingStyle> = {
  golden: {
    tone: 'golden',
    toneLabelBn: 'রয়্যাল গোল্ডেন',
    toneLabelEn: 'Royal Gold',
    chipIdleClass:
      'bg-gradient-to-r from-amber-50 via-yellow-50 to-amber-100/80 text-amber-950 border-amber-300/90 hover:from-amber-100 hover:to-amber-200/80 hover:border-amber-500',
    chipActiveClass:
      'bg-gradient-to-r from-amber-700 via-amber-600 to-yellow-600 text-white border-amber-800 shadow-sm',
    iconIdleClass: 'bg-amber-200/75 text-amber-900',
    iconActiveClass: 'bg-white/20 text-amber-50',
    accentDotHex: '#B45309',
    borderAccentHex: '#D97706',
  },
  orange: {
    tone: 'orange',
    toneLabelBn: 'রয়্যাল অরেঞ্জ',
    toneLabelEn: 'Royal Orange',
    chipIdleClass:
      'bg-gradient-to-r from-orange-50 via-amber-50 to-orange-100/80 text-orange-950 border-orange-300/90 hover:from-orange-100 hover:to-orange-200/80 hover:border-orange-500',
    chipActiveClass:
      'bg-gradient-to-r from-orange-700 via-orange-600 to-amber-600 text-white border-orange-800 shadow-sm',
    iconIdleClass: 'bg-orange-200/75 text-orange-900',
    iconActiveClass: 'bg-white/20 text-orange-50',
    accentDotHex: '#C2410C',
    borderAccentHex: '#EA580C',
  },
  green: {
    tone: 'green',
    toneLabelBn: 'রয়্যাল গ্রিন',
    toneLabelEn: 'Royal Emerald',
    chipIdleClass:
      'bg-gradient-to-r from-emerald-50 via-green-50 to-emerald-100/80 text-emerald-950 border-emerald-300/90 hover:from-emerald-100 hover:to-emerald-200/80 hover:border-emerald-500',
    chipActiveClass:
      'bg-gradient-to-r from-emerald-800 via-emerald-700 to-green-600 text-white border-emerald-900 shadow-sm',
    iconIdleClass: 'bg-emerald-200/75 text-emerald-900',
    iconActiveClass: 'bg-white/20 text-emerald-50',
    accentDotHex: '#047857',
    borderAccentHex: '#059669',
  },
  yellow: {
    tone: 'yellow',
    toneLabelBn: 'রয়্যাল ইয়েলো',
    toneLabelEn: 'Imperial Yellow',
    chipIdleClass:
      'bg-gradient-to-r from-yellow-50 via-amber-50 to-yellow-100/85 text-yellow-950 border-yellow-400/90 hover:from-yellow-100 hover:to-amber-100 hover:border-yellow-600',
    chipActiveClass:
      'bg-gradient-to-r from-yellow-600 via-amber-500 to-orange-500 text-white border-yellow-700 shadow-sm',
    iconIdleClass: 'bg-yellow-200/85 text-yellow-950',
    iconActiveClass: 'bg-white/20 text-yellow-50',
    accentDotHex: '#A16207',
    borderAccentHex: '#CA8A04',
  },
};

const TAB_ROYAL_TONE_MAP: Record<NavigationTab, RoyalColorTone> = {
  overview: 'golden',
  'master-automation': 'golden',
  'website-studio': 'yellow',
  'social-studio': 'orange',
  'branding-studio': 'golden',
  'product-studio': 'green',
  'ai-tools': 'green',
  'google-images': 'yellow',
  'bulk-generator': 'orange',
  templates: 'yellow',
  backgrounds: 'green',
  brands: 'golden',
  presets: 'yellow',
  studio: 'orange',
  upload: 'green',
  qc: 'yellow',
  approvals: 'orange',
  export: 'green',
  'order-tracker': 'green',
  'whitelist-admin': 'golden',
  projects: 'golden',
  history: 'yellow',
  'access-studio': 'orange',
  'gmail-controller': 'green',
  activity: 'green',
  settings: 'yellow',
  'admin-control': 'golden',
};

export function getRoyalWingStyle(tab: NavigationTab): RoyalWingStyle {
  const tone = TAB_ROYAL_TONE_MAP[tab] || 'golden';
  return ROYAL_TONE_STYLES[tone];
}

export function getRoyalToneByKey(tone: RoyalColorTone): RoyalWingStyle {
  return ROYAL_TONE_STYLES[tone];
}

export interface WorldwideStandardMeta {
  standardLabelBn: string;
  standardLabelEn: string;
  tierBadge: string;
  specGuidanceBn: string;
  specGuidanceEn: string;
  zeroCostTag: string;
}

export function getWingWorldwideStandardMeta(tab: NavigationTab): WorldwideStandardMeta {
  switch (tab) {
    case 'website-studio':
    case 'overview':
      return {
        standardLabelBn: 'গ্লোবাল ই-কমার্স ও শপিফাই ফ্ল্যাগশিপ স্ট্যান্ডার্ড',
        standardLabelEn: 'Worldwide E-Commerce & Shopify Flagship Standard (2048×1024 / 1920×600)',
        tierBadge: 'Royal Gold Tier 1 (গ্লোবাল স্ট্যান্ডার্ড)',
        specGuidanceBn: 'আমাজন, শপিফাই ও গুগল মার্চেন্টে হাই-কনভার্টিং হিরো ও স্লাইডারের জন্য ১০০% সার্টিফাইড।',
        specGuidanceEn: 'Certified for high-converting hero sliders across Shopify, Amazon & Google Merchant.',
        zeroCostTag: '$0 Free Client-Side Turbo',
      };
    case 'social-studio':
      return {
        standardLabelBn: 'গ্লোবাল সোশ্যাল ও অমনিচ্যানেল এড স্ট্যান্ডার্ড',
        standardLabelEn: 'Worldwide Social & Omnichannel Ad Standard (1080×1920 / 1080×1350 / 1080×1080)',
        tierBadge: 'Royal Orange Tier 1 (সোশ্যাল স্ট্যান্ডার্ড)',
        specGuidanceBn: 'টিকটক শপ, ইনস্টাগ্রাম রিলস, ফেসবুক ও লিংকডইন স্পনসরড এডের জন্য আদর্শ অ্যাসপেক্ট রেশিও।',
        specGuidanceEn: 'Optimized full-bleed viewport coverage for TikTok Shop, Instagram Reels, and Meta Ads.',
        zeroCostTag: '$0 Free Client-Side Turbo',
      };
    case 'product-studio':
      return {
        standardLabelBn: 'আমাজন ও ওয়ালমার্ট প্রোডাক্ট শোকেস স্ট্যান্ডার্ড',
        standardLabelEn: 'Worldwide Amazon & Walmart 2.4K Showcase Standard (2000×2000 / 2400×2400)',
        tierBadge: 'Royal Emerald Tier 1 (প্রোডাক্ট স্ট্যান্ডার্ড)',
        specGuidanceBn: 'আল্ট্রা-শার্প জুম ও পিওর ব্যাকগ্রাউন্ড আইসোলেশন সহ মাল্টি-এঙ্গেল প্রোডাক্ট ডিসপ্লে।',
        specGuidanceEn: 'Ultra-sharp lossless zoom and pure background isolation compliant with Amazon US/Global.',
        zeroCostTag: '$0 Free Client-Side Turbo',
      };
    case 'branding-studio':
      return {
        standardLabelBn: 'ইন্টারন্যাশনাল করপোরেট ও ভেক্টর আইডেন্টিটি স্ট্যান্ডার্ড',
        standardLabelEn: 'Worldwide Corporate Identity & Vector Asset Standard (Lossless Resolution)',
        tierBadge: 'Imperial Yellow Tier 1 (ব্র্যান্ডিং স্ট্যান্ডার্ড)',
        specGuidanceBn: 'বিজনেস কার্ড, লেটারহেড, প্রোডাক্ট প্যাকেজিং ও প্যাকেজিং লেবেলে গ্লোবাল ভেক্টর কোয়ালিটি।',
        specGuidanceEn: 'Global vector and lossless CMYK/RGB compatibility for packaging, labels, and stationery.',
        zeroCostTag: '$0 Free Client-Side Turbo',
      };
    default:
      return {
        standardLabelBn: 'অলুরাভেনচার্স গ্লোবাল এন্টারপ্রাইজ স্ট্যান্ডার্ড',
        standardLabelEn: 'AlluraVentures Global Enterprise Standard ($0 Cost Architecture)',
        tierBadge: 'Royal Tier 1 Master ($0 Architecture)',
        specGuidanceBn: 'ক্লায়েন্ট-সাইড অফলাইন অটোমেশন, জিরো পেইড API সাবস্ক্রিপশন ও সর্বোচ্চ গতি।',
        specGuidanceEn: 'Client-side offline automation, zero paid API overhead, and hardware-accelerated rendering.',
        zeroCostTag: '$0 Free Client-Side Turbo',
      };
  }
}

export const WORLDWIDE_PRODUCT_CATEGORY_STANDARDS = [
  {
    id: 'hero-showcase',
    titleEn: 'Central Hero Showcase',
    titleBn: 'সেন্ট্রাল হিরো শোকেস',
    dimensions: '1920×600 / 2048×1024',
    aspectRatio: '3.2:1 / 2:1',
    standardDesc: 'Amazon US & Shopify Flagship Hero Display',
  },
  {
    id: 'product-zoom-2k',
    titleEn: 'Ultra-Sharp 2K Product Tile',
    titleBn: 'আল্ট্রা-শার্প ২কে প্রোডাক্ট টাইল',
    dimensions: '2000×2000 / 2400×2400',
    aspectRatio: '1:1 Square',
    standardDesc: 'Lossless Hi-Res Zoom for E-Commerce Merchandising',
  },
  {
    id: 'social-vertical-bleed',
    titleEn: 'Full-Bleed Vertical Story & Reel',
    titleBn: 'ফুল-স্ক্রিন ভার্টিকাল স্টোরি ও রিল',
    dimensions: '1080×1920',
    aspectRatio: '9:16 Vertical',
    standardDesc: 'TikTok Shop, Instagram Reels & YouTube Shorts Standard',
  },
  {
    id: 'mobile-feed-ad',
    titleEn: 'High-Engagement Mobile Screen Ad',
    titleBn: 'ম্যাক্সিমাম ভিউপোর্ট মোবাইল এড',
    dimensions: '1080×1350',
    aspectRatio: '4:5 Feed',
    standardDesc: 'Meta & Instagram Sponsored Mobile Real Estate',
  },
] as const;
