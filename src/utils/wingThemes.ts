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
      return DEEP_INDIGO_THEME;
    case 'templates':
    case 'backgrounds':
    case 'brands':
    case 'presets':
    case 'bulk-generator':
    case 'studio':
    case 'upload':
    case 'export':
      return PRODUCTION_CYAN_THEME;
    case 'qc':
    case 'approvals':
      return ROSE_APPROVAL_THEME;
    default:
      return SLATE_ADMIN_THEME;
  }
}
