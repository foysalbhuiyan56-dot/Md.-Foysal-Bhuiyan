import { NavigationTab, StudioWing } from '../types/studio';

export interface WingVisualTheme {
  id: string;
  accentHex: string;
  surfaceTint: string;
  borderTint: string;
  iconBadge: string;
  navActiveClass: string;
  buttonClass: string;
  indicatorDot: string;
  labelEn: string;
  labelBn: string;
}

export const WING_THEMES: Record<string, { gradient: string; badge: string; border: string; text: string }> = {
  // Official Master Wings
  'AlluraVentures Global': {
    gradient: 'from-[#0B132B] via-slate-900 to-[#D4AF37]',
    badge: 'bg-[#0B132B] text-[#D4AF37]',
    border: 'border-amber-400',
    text: 'text-[#0B132B]',
  },
  'AlluraCart': {
    gradient: 'from-[#0B132B] via-[#FF7F00] to-[#FFD700]',
    badge: 'bg-[#FF7F00] text-white',
    border: 'border-orange-400',
    text: 'text-[#FF7F00]',
  },
  'Alluracartbd': {
    gradient: 'from-[#065F46] via-[#DC2626] to-[#FF7F00]',
    badge: 'bg-emerald-700 text-white',
    border: 'border-emerald-400',
    text: 'text-emerald-700',
  },
  'AlluraExpress': {
    gradient: 'from-[#0B132B] via-red-600 to-amber-400',
    badge: 'bg-red-600 text-white',
    border: 'border-red-400',
    text: 'text-red-600',
  },
  'AlluraBeautyCare': {
    gradient: 'from-[#0B132B] via-pink-700 to-[#D4AF37]',
    badge: 'bg-[#D4AF37] text-[#0B132B]',
    border: 'border-amber-300',
    text: 'text-[#D4AF37]',
  },
  'ELVYN': {
    gradient: 'from-[#0B132B] via-[#1E293B] to-[#D4AF37]',
    badge: 'bg-[#0B132B] text-[#D4AF37]',
    border: 'border-[#D4AF37]',
    text: 'text-[#B45309]',
  },
  'Pure Harvest BD': {
    gradient: 'from-[#065F46] via-emerald-600 to-teal-500',
    badge: 'bg-[#065F46] text-white',
    border: 'border-emerald-400',
    text: 'text-emerald-700',
  },
  'PureBD Food': {
    gradient: 'from-[#065F46] via-amber-700 to-emerald-600',
    badge: 'bg-emerald-800 text-amber-200',
    border: 'border-amber-400',
    text: 'text-emerald-800',
  },
  'NaturaVey': {
    gradient: 'from-[#065F46] via-teal-600 to-cyan-600',
    badge: 'bg-teal-700 text-white',
    border: 'border-teal-400',
    text: 'text-teal-700',
  },
  'Allura Publications': {
    gradient: 'from-[#0B132B] via-slate-800 to-[#D4AF37]',
    badge: 'bg-[#0B132B] text-[#D4AF37]',
    border: 'border-amber-400',
    text: 'text-[#0B132B]',
  },
  'AlluraFood': {
    gradient: 'from-[#0B132B] via-orange-600 to-amber-500',
    badge: 'bg-orange-600 text-white',
    border: 'border-orange-400',
    text: 'text-orange-600',
  },
  'Marketplace B2B Sales': {
    gradient: 'from-[#0B132B] via-blue-900 to-[#D4AF37]',
    badge: 'bg-blue-800 text-amber-300',
    border: 'border-blue-400',
    text: 'text-blue-900',
  },

  // Legacy Studio Tabs
  'Allura AI Hub': {
    gradient: 'from-[#FF7F00] via-pink-600 to-purple-700',
    badge: 'bg-[#FF7F00] text-white',
    border: 'border-orange-400',
    text: 'text-[#FF7F00]',
  },
  'Website Design Studio': {
    gradient: 'from-blue-900 via-indigo-700 to-cyan-600',
    badge: 'bg-indigo-700 text-white',
    border: 'border-cyan-400',
    text: 'text-indigo-700',
  },
  'Social Media Studio': {
    gradient: 'from-rose-600 via-pink-600 to-fuchsia-600',
    badge: 'bg-rose-600 text-white',
    border: 'border-pink-400',
    text: 'text-rose-600',
  },
  'Branding & Corporate': {
    gradient: 'from-slate-900 via-slate-800 to-amber-600',
    badge: 'bg-slate-900 text-amber-400',
    border: 'border-amber-500',
    text: 'text-slate-900',
  },
  'Product Image Studio': {
    gradient: 'from-[#FF8C00] via-amber-500 to-orange-600',
    badge: 'bg-[#FF8C00] text-white',
    border: 'border-amber-400',
    text: 'text-[#FF8C00]',
  },
  'Template Library (800+)': {
    gradient: 'from-emerald-700 via-teal-600 to-cyan-700',
    badge: 'bg-emerald-700 text-white',
    border: 'border-emerald-400',
    text: 'text-emerald-700',
  },
  'Background Library': {
    gradient: 'from-slate-700 via-purple-700 to-violet-600',
    badge: 'bg-violet-700 text-white',
    border: 'border-violet-400',
    text: 'text-violet-700',
  },
  'Brand Asset Library': {
    gradient: 'from-rose-800 via-red-700 to-amber-600',
    badge: 'bg-rose-800 text-white',
    border: 'border-rose-400',
    text: 'text-rose-800',
  },
  'Google Image Search Gallery': {
    gradient: 'from-sky-700 via-blue-600 to-cyan-500',
    badge: 'bg-sky-600 text-white',
    border: 'border-sky-400',
    text: 'text-sky-700',
  },
};

export const getWingTheme = (wing: string) =>
  WING_THEMES[wing] || WING_THEMES['AlluraCart'] || WING_THEMES['Allura AI Hub'];

const ROYAL_BLUE_THEME: WingVisualTheme = {
  id: 'website',
  accentHex: '#1D4ED8',
  surfaceTint: 'bg-blue-50/70',
  borderTint: 'border-blue-200',
  iconBadge: 'bg-blue-100 text-blue-700',
  navActiveClass: 'bg-blue-700 text-white',
  buttonClass: 'bg-blue-700 hover:bg-blue-800 text-white',
  indicatorDot: 'bg-blue-600',
  labelEn: 'Website Wing',
  labelBn: 'ওয়েবসাইট উইং',
};

const VIVID_VIOLET_THEME: WingVisualTheme = {
  id: 'social',
  accentHex: '#6D28D9',
  surfaceTint: 'bg-violet-50/70',
  borderTint: 'border-violet-200',
  iconBadge: 'bg-violet-100 text-violet-700',
  navActiveClass: 'bg-violet-700 text-white',
  buttonClass: 'bg-violet-700 hover:bg-violet-800 text-white',
  indicatorDot: 'bg-violet-600',
  labelEn: 'Social Media Wing',
  labelBn: 'সোশ্যাল মিডিয়া উইং',
};

const RICH_AMBER_THEME: WingVisualTheme = {
  id: 'branding',
  accentHex: '#B45309',
  surfaceTint: 'bg-amber-50/70',
  borderTint: 'border-amber-200',
  iconBadge: 'bg-amber-100 text-amber-800',
  navActiveClass: 'bg-amber-700 text-white',
  buttonClass: 'bg-amber-700 hover:bg-amber-800 text-white',
  indicatorDot: 'bg-amber-600',
  labelEn: 'Branding Wing',
  labelBn: 'ব্র্যান্ডিং উইং',
};

const PLAY_EMERALD_THEME: WingVisualTheme = {
  id: 'product',
  accentHex: '#047857',
  surfaceTint: 'bg-emerald-50/70',
  borderTint: 'border-emerald-200',
  iconBadge: 'bg-emerald-100 text-emerald-700',
  navActiveClass: 'bg-emerald-700 text-white',
  buttonClass: 'bg-emerald-700 hover:bg-emerald-800 text-white',
  indicatorDot: 'bg-emerald-600',
  labelEn: 'Product Wing',
  labelBn: 'প্রোডাক্ট উইং',
};

const OCEAN_TEAL_THEME: WingVisualTheme = {
  id: 'ai-tools',
  accentHex: '#0F766E',
  surfaceTint: 'bg-teal-50/70',
  borderTint: 'border-teal-200',
  iconBadge: 'bg-teal-100 text-teal-700',
  navActiveClass: 'bg-teal-700 text-white',
  buttonClass: 'bg-teal-700 hover:bg-teal-800 text-white',
  indicatorDot: 'bg-teal-600',
  labelEn: 'Ai Tools Hub',
  labelBn: 'AI টুলস হাব',
};

const DEEP_INDIGO_THEME: WingVisualTheme = {
  id: 'access-studio',
  accentHex: '#4338CA',
  surfaceTint: 'bg-indigo-50/70',
  borderTint: 'border-indigo-200',
  iconBadge: 'bg-indigo-100 text-indigo-700',
  navActiveClass: 'bg-indigo-700 text-white',
  buttonClass: 'bg-indigo-700 hover:bg-indigo-800 text-white',
  indicatorDot: 'bg-indigo-600',
  labelEn: 'Gmail & Phone Filter',
  labelBn: 'Gmail ও ফোন ফিল্টার',
};

const PRODUCTION_CYAN_THEME: WingVisualTheme = {
  id: 'production',
  accentHex: '#0369A1',
  surfaceTint: 'bg-sky-50/70',
  borderTint: 'border-sky-200',
  iconBadge: 'bg-sky-100 text-sky-700',
  navActiveClass: 'bg-sky-700 text-white',
  buttonClass: 'bg-sky-700 hover:bg-sky-800 text-white',
  indicatorDot: 'bg-sky-600',
  labelEn: 'Production Engine',
  labelBn: 'প্রোডাকশন ইঞ্জিন',
};

const ROSE_APPROVAL_THEME: WingVisualTheme = {
  id: 'qc-approval',
  accentHex: '#BE123C',
  surfaceTint: 'bg-rose-50/70',
  borderTint: 'border-rose-200',
  iconBadge: 'bg-rose-100 text-rose-700',
  navActiveClass: 'bg-rose-700 text-white',
  buttonClass: 'bg-rose-700 hover:bg-rose-800 text-white',
  indicatorDot: 'bg-rose-600',
  labelEn: 'QC & Approval',
  labelBn: 'কোয়ালিটি ও অ্যাপ্রুভাল',
};

const SLATE_ADMIN_THEME: WingVisualTheme = {
  id: 'admin',
  accentHex: '#0F172A',
  surfaceTint: 'bg-slate-50',
  borderTint: 'border-slate-300',
  iconBadge: 'bg-slate-100 text-slate-700',
  navActiveClass: 'bg-slate-900 text-white',
  buttonClass: 'bg-slate-900 hover:bg-slate-800 text-white',
  indicatorDot: 'bg-slate-800',
  labelEn: 'Studio Workspace',
  labelBn: 'স্টুডিও ওয়ার্কস্পেস',
};

export function getStudioWingTheme(wing: StudioWing): WingVisualTheme {
  switch (wing) {
    case 'website':
      return ROYAL_BLUE_THEME;
    case 'social':
      return VIVID_VIOLET_THEME;
    case 'branding':
      return RICH_AMBER_THEME;
    case 'product':
      return PLAY_EMERALD_THEME;
  }
}

export function getTabWingTheme(tab: NavigationTab): WingVisualTheme {
  switch (tab) {
    case 'master-automation':
      return RICH_AMBER_THEME;
    case 'order-tracker':
      return PLAY_EMERALD_THEME;
    case 'whitelist-admin':
      return DEEP_INDIGO_THEME;
    case 'website-studio':
      return ROYAL_BLUE_THEME;
    case 'social-studio':
      return VIVID_VIOLET_THEME;
    case 'branding-studio':
      return RICH_AMBER_THEME;
    case 'product-studio':
      return PLAY_EMERALD_THEME;
    case 'ai-tools':
      return OCEAN_TEAL_THEME;
    case 'access-studio':
    case 'gmail-controller':
      return DEEP_INDIGO_THEME;
    case 'templates':
    case 'backgrounds':
    case 'brands':
    case 'presets':
    case 'bulk-generator':
    case 'studio':
    case 'upload':
    case 'export':
    case 'google-images':
      return PRODUCTION_CYAN_THEME;
    case 'qc':
    case 'approvals':
      return ROSE_APPROVAL_THEME;
    default:
      return SLATE_ADMIN_THEME;
  }
}
