import { UILanguage } from '../types/studio';

export interface NavItemCopy {
  en: string;
  bn: string;
}

export const NAV_LABELS: Record<string, NavItemCopy> = {
  overview: { en: 'Dashboard Overview', bn: 'ড্যাশবোর্ড ওভারভিউ' },
  'website-studio': { en: 'Website Design Studio', bn: 'ওয়েবসাইট ডিজাইন স্টুডিও' },
  'social-studio': { en: 'Social Media Studio', bn: 'সোশ্যাল মিডিয়া স্টুডিও' },
  'branding-studio': { en: 'Branding & Corporate', bn: 'ব্র্যান্ডিং ও কর্পোরেট' },
  'product-studio': { en: 'Product Image Studio', bn: 'প্রোডাক্ট ইমেজ স্টুডিও' },
  templates: { en: 'Template Library (600+)', bn: 'টেমপ্লেট লাইব্রেরি (৬০০+)' },
  backgrounds: { en: 'Background Library', bn: 'ব্যাকগ্রাউন্ড লাইব্রেরি' },
  brands: { en: 'Brand Asset Library', bn: 'ব্র্যান্ড অ্যাসেট লাইব্রেরি' },
  'bulk-generator': { en: 'Bulk Design Generator', bn: 'বাল্ক ডিজাইন জেনারেটর' },
  studio: { en: 'Custom Design Editor', bn: 'কাস্টম ডিজাইন এডিটর' },
  upload: { en: 'File Upload Manager', bn: 'ফাইল আপলোড ম্যানেজার' },
  presets: { en: 'Image Processing Studio', bn: 'ইমেজ প্রসেসিং ও মাপ' },
  qc: { en: 'Quality Checker', bn: 'কোয়ালিটি চেকার' },
  approvals: { en: 'Approval Management', bn: 'ডিজাইন এপ্রুভাল ম্যানেজার' },
  export: { en: 'Download Center', bn: 'ডাউনলোড ও পিসি ফোল্ডার' },
  projects: { en: 'Project Management', bn: 'প্রজেক্ট ম্যানেজমেন্ট' },
  history: { en: 'Processing History', bn: 'প্রসেসিং হিস্ট্রি' },
  activity: { en: 'Employee Activity', bn: 'কর্মী অ্যাক্টিভিটি লগ' },
  settings: { en: 'Settings & Permissions', bn: 'সেটিংস ও পারমিশন' },
  'admin-control': { en: 'Admin Control Tower', bn: 'অ্যাডমিন কন্ট্রোল টাওয়ার' },
  'ai-tools': { en: 'Ai Tools (2,000+ Free Hub)', bn: 'ফ্রি ২,০০০+ টুলস ও মাস্টার হাব' },
  'google-images': { en: 'Google Image Search Gallery', bn: 'গুগল ইমেজ সার্চ গ্যালারি' },
  'access-studio': { en: 'Gmail & Phone Access Filter', bn: 'Gmail ও ফোন এক্সেস ফিল্টার' },
  'master-automation': { en: 'Master Wings Automation (12 Wings)', bn: '১২টি মাস্টার উইং অটোমেশন' },
  'whitelist-admin': { en: 'Super Admin 20-Email Whitelist', bn: 'সুপার অ্যাডমিন ২০-ইমেইল হোয়াইটলিস্ট' },
  'order-tracker': { en: 'Order & Customer Auto-Reply', bn: 'অর্ডার ট্র্যাকার ও অটো-রিপ্লাই' },
  'gmail-controller': { en: 'Gmail Controller & Bulk Wing', bn: 'জি-মেইল কন্ট্রোলার ও বাল্ক উইং' },
};

export const UI_COPY = {
  appName: {
    en: 'AlluraVentures Global',
    bn: 'অ্যালুরাভেঞ্চারস গ্লোবাল (AlluraVentures Global)',
  },
  freeBanner: {
    en: '100% Free & Local Browser Processing · Zero Paid APIs · Target: up to 2,000 Images/Batch',
    bn: '১০০% ফ্রি ও লোকাল ব্রাউজার ইঞ্জিন · কোনো পেইড API নেই · ব্যাচে লক্ষ্যমাত্রা ২,০০০ ছবি পর্যন্ত',
  },
  processBatch: {
    en: 'Process Batch',
    bn: 'ব্যাচ প্রসেস করুন',
  },
  selectLanguage: {
    en: 'Language',
    bn: 'ভাষা',
  },
  activeRole: {
    en: 'Active Role',
    bn: 'বর্তমান রোল',
  },
  noPermissionTitle: {
    en: 'Permission restricted for current role',
    bn: 'বর্তমান রোলের জন্য এই কাজের অনুমতি নেই',
  },
};

export function t(lang: UILanguage, copy: NavItemCopy): string {
  return lang === 'bn' ? copy.bn : copy.en;
}
