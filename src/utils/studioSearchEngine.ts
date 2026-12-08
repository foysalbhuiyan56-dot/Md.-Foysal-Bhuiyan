import { AI_TOOLS_CATALOG, AI_TOOL_CATEGORIES } from '../data/aiToolsCatalog';
import {
  BRANDING_WING_CATEGORIES,
  PRODUCT_WING_CATEGORIES,
  SOCIAL_WING_CATEGORIES,
  WEBSITE_WING_CATEGORIES,
} from '../data/presets';
import {
  BrandProfile,
  DesignTemplate,
  NavigationTab,
  StudioProjectRecord,
  UILanguage,
} from '../types/studio';
import { NAV_LABELS } from './i18n';

export type SearchItemGroup =
  | 'wing'
  | 'sector'
  | 'ai-tool'
  | 'template'
  | 'asset-project'
  | 'setting';

export interface StudioDeepLinkTarget {
  nonce: number;
  tab: NavigationTab;
  sector?: string;
  category?: string;
  toolId?: string;
  workbenchMode?: 'orchestrator' | 'roleplay' | 'thinking' | 'forecast';
  templateId?: string;
  brandId?: string;
  projectId?: string;
  label?: string;
}

export interface UnifiedSearchEntry {
  id: string;
  group: SearchItemGroup;
  tab: NavigationTab;
  titleBn: string;
  titleEn: string;
  subtitleBn: string;
  subtitleEn: string;
  keywords: string;
  deepLink: Omit<StudioDeepLinkTarget, 'nonce' | 'label'>;
  urlPreview: string;
  priority: number;
}

export interface MainWingSlideItem {
  tab: NavigationTab;
  titleBn: string;
  titleEn: string;
  shortLabelBn: string;
  shortLabelEn: string;
  keywords: string;
  urlPreview: string;
}

const BN_CHAR_PHONETIC_MAP: Record<string, string> = {
  অ: 'o',
  আ: 'a',
  ই: 'i',
  ঈ: 'i',
  উ: 'u',
  ঊ: 'u',
  ঋ: 'ri',
  এ: 'e',
  ঐ: 'oi',
  ও: 'o',
  ঔ: 'ou',
  'া': 'a',
  'ি': 'i',
  'ী': 'i',
  'ু': 'u',
  'ূ': 'u',
  'ৃ': 'ri',
  'ে': 'e',
  'ৈ': 'oi',
  'ো': 'o',
  'ৌ': 'ou',
  '্': '',
  'ং': 'ng',
  'ঃ': 'h',
  'ঁ': 'n',
  ক: 'k',
  খ: 'kh',
  গ: 'g',
  ঘ: 'gh',
  ঙ: 'ng',
  চ: 'ch',
  ছ: 'ch',
  জ: 'j',
  ঝ: 'jh',
  ঞ: 'n',
  ট: 't',
  ঠ: 'th',
  ড: 'd',
  ঢ: 'dh',
  ণ: 'n',
  ত: 't',
  থ: 'th',
  দ: 'd',
  ধ: 'dh',
  ন: 'n',
  প: 'p',
  ফ: 'f',
  ব: 'b',
  ভ: 'bh',
  ম: 'm',
  য: 'j',
  র: 'r',
  ল: 'l',
  শ: 'sh',
  ষ: 'sh',
  স: 's',
  হ: 'h',
  ড়: 'r',
  ঢ়: 'rh',
  য়: 'y',
  ৎ: 't',
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

/**
 * Normalize English + Banglish spelling variations so different transliterations
 * (e.g., "oyebsait", "website", "wbsite", "soshal", "social", "daunlod", "download")
 * converge onto a shared phonetic signature.
 */
export function normalizePhoneticLatin(input: string): string {
  const lower = input.toLowerCase().trim();
  if (!lower) return '';

  // Convert any Bangla script characters first
  let converted = '';
  for (let i = 0; i < lower.length; i++) {
    const ch = lower[i];
    if (ch === 'ক' && lower[i + 1] === '্' && lower[i + 2] === 'ষ') {
      converted += 'kh';
      i += 2;
      continue;
    }
    if (ch === 'জ' && lower[i + 1] === '্' && lower[i + 2] === 'ঞ') {
      converted += 'gg';
      i += 2;
      continue;
    }
    converted += BN_CHAR_PHONETIC_MAP[ch] ?? ch;
  }

  return converted
    .replace(/[০-৯]/g, (d) => BN_CHAR_PHONETIC_MAP[d] || d)
    .replace(/ph/g, 'f')
    .replace(/bh/g, 'v')
    .replace(/sh/g, 's')
    .replace(/ch/g, 'c')
    .replace(/kh/g, 'k')
    .replace(/gh/g, 'g')
    .replace(/th/g, 't')
    .replace(/dh/g, 'd')
    .replace(/ee|ea/g, 'i')
    .replace(/oo|ou/g, 'u')
    .replace(/oy|oi/g, 'o')
    .replace(/ai|ay|ey|ei/g, 'e')
    .replace(/z/g, 'j')
    .replace(/q/g, 'k')
    .replace(/w/g, 'o')
    .replace(/c(?=[eiy])/g, 's')
    .replace(/c/g, 'k')
    .replace(/(.)\1+/g, '$1')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeRawText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[০-৯]/g, (d) => BN_CHAR_PHONETIC_MAP[d] || d)
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function boundedEditDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 3) return 99;
  const dp = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

export function scoreTextMatch(
  queryRaw: string,
  targetTexts: string[],
  basePriority = 0
): number {
  const rawQ = normalizeRawText(queryRaw);
  const phonQ = normalizePhoneticLatin(queryRaw);
  if (!rawQ && !phonQ) return 10 + basePriority;

  const combinedRaw = normalizeRawText(targetTexts.join(' '));
  const combinedPhon = normalizePhoneticLatin(targetTexts.join(' '));
  const phonTokens = combinedPhon.split(' ').filter(Boolean);
  const queryPhonTokens = phonQ.split(' ').filter(Boolean);
  const queryRawTokens = rawQ.split(' ').filter(Boolean);

  let score = 0;

  if (rawQ && combinedRaw === rawQ) score += 160;
  else if (rawQ && combinedRaw.startsWith(rawQ)) score += 120;
  else if (rawQ && combinedRaw.includes(rawQ)) score += 90;

  if (phonQ && combinedPhon === phonQ) score += 140;
  else if (phonQ && combinedPhon.startsWith(phonQ)) score += 105;
  else if (phonQ && combinedPhon.includes(phonQ)) score += 80;

  // Token-level exact / prefix / fuzzy matching
  if (queryPhonTokens.length > 0) {
    let matchedTokens = 0;
    for (const qt of queryPhonTokens) {
      if (qt.length < 2) {
        if (phonTokens.some((pt) => pt.startsWith(qt))) {
          score += 18;
          matchedTokens++;
        }
        continue;
      }
      if (phonTokens.some((pt) => pt === qt)) {
        score += 48;
        matchedTokens++;
      } else if (phonTokens.some((pt) => pt.startsWith(qt) || pt.includes(qt))) {
        score += 34;
        matchedTokens++;
      } else if (qt.length >= 4) {
        const fuzzyHit = phonTokens.some(
          (pt) => pt.length >= 3 && boundedEditDistance(qt, pt) <= (qt.length >= 7 ? 2 : 1)
        );
        if (fuzzyHit) {
          score += 24;
          matchedTokens++;
        }
      }
    }
    if (matchedTokens === queryPhonTokens.length) score += 35;
  }

  if (queryRawTokens.length > 0) {
    let rawHits = 0;
    for (const rt of queryRawTokens) {
      if (combinedRaw.includes(rt)) {
        score += 25;
        rawHits++;
      }
    }
    if (rawHits === queryRawTokens.length) score += 25;
  }

  if (score <= 0) return 0;
  return score + basePriority;
}

export const WING_BANGLISH_ALIASES: Record<NavigationTab, string> = {
  overview:
    'overview dashboard home মূল পাতা ড্যাশবোর্ড ওভারভিউ ওভারভিও hom dashbord mul pata suru',
  'access-studio':
    'gmail phone access filter login permission জিমেইল ফোন এক্সেস ফিল্টার পারমিশন লগইন ekses gimail fon parmission',
  'gmail-controller':
    'gmail controller bulk wing accounts relay inbox dispatch জিমেইল কন্ট্রোলার বাল্ক উইং অ্যাকাউন্ট রিলের ইনবক্স',
  'master-automation':
    'master wings automation alluracart alluraexpress allurabeautycare pure harvest bd purebd food naturavey publications allurafood marketplace b2b bulk banner reels google sync মাস্টার উইংস অটোমেশন ব্যানার রিলস',
  'website-studio':
    'website hero banner slider ecommerce store landing ওয়েবসাইট ডিজাইন ব্যানার স্লাইডার ইকমার্স ওয়েব স্টোর oyebsait wepsite wbsite web banar slider',
  'social-studio':
    'social media facebook instagram youtube linkedin tiktok post reels story সোশ্যাল মিডিয়া ফেসবুক ইনস্টাগ্রাম ইউটিউব পোস্ট রিলস স্টোরি soshal soshial sosal fesbuk instgram youtub',
  'branding-studio':
    'branding corporate logo business card letterhead packaging label ব্র্যান্ডিং কর্পোরেট লোগো কার্ড প্যাকেজিং লেবেল brending brnding korporet logo bizness card',
  'product-studio':
    'product image ecommerce marketplace mockup catalog white background প্রোডাক্ট ইমেজ ছবি পণ্য ক্যাটালগ মকআপ prodakt prduct ponno chobi katalog',
  templates:
    'templates library 600 design layouts টেমপ্লেট লাইব্রেরি ৬০০ ডিজাইন ফরম্যাট templet tamplate tamplet dizain',
  backgrounds:
    'backgrounds backdrop studio gradient remove bg ব্যাকগ্রাউন্ড পটভূমি রঙ গ্রেডিয়েন্ট bekground bakground backgrund bg rimuv',
  brands:
    'brand asset logo kit watermark color palette ব্র্যান্ড অ্যাসেট লোগো কিট ওয়াটারমার্ক কালার brnd aset watarmark',
  'ai-tools':
    'ai tools hub 2000 master workflow orchestrator roleplay negotiation thinking forecast report bulk prompt mrp sale price sku image এআই টুলস হাব ২০০০ মাস্টার ওয়ার্কফ্লো রোলপ্লে নেগোসিয়েশন থিংকিং ফোরকাস্ট রিপোর্ট বাল্ক প্রমপ্ট দাম তালিকা',
  'google-images':
    'google image search gallery title product photo resolution download source link গুগল ইমেজ সার্চ ছবি ডাউনলোড টাইটেল রেজোলিউশন',
  presets:
    'presets custom dimension size ratio dpi format resize প্রিসেট কাস্টম মাপ সাইজ রেশিও রিসাইজ priset map saij resio risaij',
  'bulk-generator':
    'bulk generator 2000 multi platform batch auto create বাল্ক জেনারেটর ২০০০ মাল্টি প্ল্যাটফর্ম ব্যাচ অটো balk bulk 2000 barch batch',
  studio:
    'custom design editor canvas layers text color এডিটর কাস্টম ডিজাইন ক্যানভাস লেয়ার লেখা কালার editer edittor kanvas leyar',
  upload:
    'upload files zip images folder bulk import আপলোড ফাইল জিপ ছবি ফোল্ডার ইমপোর্ট aplod appload fail filder',
  qc:
    'quality checker qc inspect resolution blur check কোয়ালিটি চেকার কিউসি মান যাচাই রেজোলিউশন koyaliti kuality chekar man',
  approvals:
    'approval review signoff duplicate approve reject অ্যাপ্রুভাল অনুমোদন রিভিউ ডুপ্লিকেট epruval onumodon riviu',
  export:
    'export download zip folder pc save output এক্সপোর্ট ডাউনলোড জিপ ফোল্ডার পিসি সেভ eksport daunlod downlod daunload foulder',
  projects:
    'projects backup json sync folder save প্রজেক্ট ম্যানেজমেন্ট ব্যাকআপ সিঙ্ক সেভ projekt projeckt prozeckt bekup',
  history:
    'history past jobs log processing timeline হিস্ট্রি ইতিহাস পুরোনো কাজ লগ histri itihas',
  activity:
    'employee activity staff log tracking ক্রিয়াকলাপ কর্মী অ্যাক্টিভিটি লগ ট্র্যাকিং kormi aktivity kria',
  settings:
    'settings permissions canva oauth role rbac সেটিংস পারমিশন ক্যানভা রোল কানেক্ট setings seting kenba canba rol',
  'admin-control':
    'admin control tower super admin live monitor users audit vault অ্যাডমিন কন্ট্রোল টাওয়ার লাইভ মনিটর ইউজার অডিট ভল্ট edmin admyn kontral tawar',
  'order-tracker':
    'customer query auto reply order delivery tracking payment cod bkash nagad কাস্টমার অটো রিপ্লাই অর্ডার ডেলিভারি পেমেন্ট ট্র্যাকিং',
  'whitelist-admin':
    'super admin 20 email whitelist team member access audit log সুপার অ্যাডমিন ২০ ইমেইল হোয়াইটলিস্ট মেম্বার লগ',
};

const MAIN_WING_SHORT_LABELS: Record<NavigationTab, { bn: string; en: string }> = {
  overview: { bn: 'ওভারভিউ', en: 'Overview' },
  'master-automation': { bn: '১২ উইংস অটোমেশন', en: 'Master Wings' },
  'website-studio': { bn: 'ওয়েবসাইট উইং', en: 'Website Wing' },
  'social-studio': { bn: 'সোশ্যাল উইং', en: 'Social Wing' },
  'branding-studio': { bn: 'ব্র্যান্ডিং উইং', en: 'Branding Wing' },
  'product-studio': { bn: 'প্রোডাক্ট উইং', en: 'Product Wing' },
  'ai-tools': { bn: '২,০০০+ AI হাব', en: '2,000+ AI Hub' },
  'google-images': { bn: 'গুগল ইমেজ সার্চ', en: 'Google Images' },
  'bulk-generator': { bn: 'বাল্ক ২০০০', en: 'Bulk 2000' },
  templates: { bn: 'টেমপ্লেট (৬০০+)', en: 'Templates' },
  studio: { bn: 'ডিজাইন এডিটর', en: 'Editor' },
  backgrounds: { bn: 'ব্যাকগ্রাউন্ড', en: 'Backgrounds' },
  brands: { bn: 'ব্র্যান্ড কিট', en: 'Brand Kit' },
  presets: { bn: 'মাপ ও প্রিসেট', en: 'Sizes & Presets' },
  upload: { bn: 'ফাইল আপলোড', en: 'Upload' },
  qc: { bn: 'কোয়ালিটি (QC)', en: 'QC Check' },
  approvals: { bn: 'অ্যাপ্রুভাল', en: 'Approvals' },
  export: { bn: 'ডাউনলোড', en: 'Export' },
  'order-tracker': { bn: 'অর্ডার ও অটো-রিপ্লাই', en: 'Orders & Reply' },
  'whitelist-admin': { bn: '২০ ইমেইল হোয়াইটলিস্ট', en: '20 Whitelist' },
  projects: { bn: 'প্রজেক্টস', en: 'Projects' },
  history: { bn: 'হিস্ট্রি', en: 'History' },
  'access-studio': { bn: 'এক্সেস ফিল্টার', en: 'Access Filter' },
  'gmail-controller': { bn: 'জি-মেইল কন্ট্রোলার', en: 'Gmail Controller' },
  activity: { bn: 'অ্যাক্টিভিটি', en: 'Activity' },
  settings: { bn: 'সেটিংস ও রোল', en: 'Settings' },
  'admin-control': { bn: 'অ্যাডমিন টাওয়ার', en: 'Admin Tower' },
};

const ORDERED_SLIDE_TABS: NavigationTab[] = [
  'overview',
  'master-automation',
  'website-studio',
  'social-studio',
  'branding-studio',
  'product-studio',
  'ai-tools',
  'google-images',
  'bulk-generator',
  'templates',
  'studio',
  'backgrounds',
  'brands',
  'presets',
  'upload',
  'qc',
  'approvals',
  'export',
  'order-tracker',
  'projects',
  'history',
  'access-studio',
  'gmail-controller',
  'whitelist-admin',
  'admin-control',
  'settings',
  'activity',
];

export function buildSlidingMainWings(
  canAccessTab: (tab: NavigationTab) => boolean
): MainWingSlideItem[] {
  const result: MainWingSlideItem[] = [];
  for (const tab of ORDERED_SLIDE_TABS) {
    if (!canAccessTab(tab)) continue;
    const nav = NAV_LABELS[tab];
    const short = MAIN_WING_SHORT_LABELS[tab];
    result.push({
      tab,
      titleBn: nav?.bn || short.bn,
      titleEn: nav?.en || short.en,
      shortLabelBn: short.bn,
      shortLabelEn: short.en,
      keywords: WING_BANGLISH_ALIASES[tab] || '',
      urlPreview: `?tab=${tab}`,
    });
  }
  return result;
}

export function buildUnifiedSearchIndex(params: {
  canAccessTab: (tab: NavigationTab) => boolean;
  isSuperAdmin: boolean;
  templates: DesignTemplate[];
  brands: BrandProfile[];
  projects: StudioProjectRecord[];
}): UnifiedSearchEntry[] {
  const { canAccessTab, isSuperAdmin, templates, brands, projects } = params;
  const entries: UnifiedSearchEntry[] = [];

  // 1. All Permitted Main Wings
  for (const tab of ORDERED_SLIDE_TABS) {
    if (!canAccessTab(tab)) continue;
    const nav = NAV_LABELS[tab];
    entries.push({
      id: `wing-${tab}`,
      group: 'wing',
      tab,
      titleBn: nav?.bn || tab,
      titleEn: nav?.en || tab,
      subtitleBn: 'মেইন উইং — ক্লিক করলেই সরাসরি ল্যান্ড করবে',
      subtitleEn: 'Main Wing — Click to land & work directly',
      keywords: `${nav?.bn || ''} ${nav?.en || ''} ${WING_BANGLISH_ALIASES[tab] || ''}`,
      deepLink: { tab },
      urlPreview: `?tab=${tab}`,
      priority: 40,
    });
  }

  // 2. Creative Wing Sub-Sectors (Website, Social, Branding, Product categories)
  const wingSectorGroups: Array<{
    tab: NavigationTab;
    wingLabelBn: string;
    wingLabelEn: string;
    categories: readonly string[];
    extraBanglish: string;
  }> = [
    {
      tab: 'website-studio',
      wingLabelBn: 'ওয়েবসাইট উইং সেক্টর',
      wingLabelEn: 'Website Wing Sector',
      categories: WEBSITE_WING_CATEGORIES,
      extraBanglish: 'website banner slider ecommerce category web store popup hero',
    },
    {
      tab: 'social-studio',
      wingLabelBn: 'সোশ্যাল উইং সেক্টর',
      wingLabelEn: 'Social Wing Sector',
      categories: SOCIAL_WING_CATEGORIES,
      extraBanglish: 'social facebook instagram youtube linkedin tiktok reel story post',
    },
    {
      tab: 'branding-studio',
      wingLabelBn: 'ব্র্যান্ডিং উইং সেক্টর',
      wingLabelEn: 'Branding Wing Sector',
      categories: BRANDING_WING_CATEGORIES,
      extraBanglish: 'branding logo business card packaging letterhead label identity',
    },
    {
      tab: 'product-studio',
      wingLabelBn: 'প্রোডাক্ট উইং সেক্টর',
      wingLabelEn: 'Product Wing Sector',
      categories: PRODUCT_WING_CATEGORIES,
      extraBanglish: 'product marketplace catalog white bg callout spec comparison',
    },
  ];

  for (const wg of wingSectorGroups) {
    if (!canAccessTab(wg.tab)) continue;
    if (wg.tab === 'social-studio') {
      entries.push({
        id: 'sector-social-fb-post-builder',
        group: 'sector',
        tab: 'social-studio',
        titleBn: '১-ক্লিক FB পোস্ট স্ট্যান্ডার্ড ইমেজ বিল্ডার (1:1 · 4:5 · 1200×630 · 9:16)',
        titleEn: '1-Click FB Post Standard Image Builder (1:1 · 4:5 · 1200×630 · 9:16)',
        subtitleBn: 'আসল প্রোডাক্ট ছবি + নির্ভুল বাংলা/ইংরেজি ৪-রেশিও অটো লেআউট',
        subtitleEn: 'Real Product Photo + Bangla/EN Auto Layout in All 4 FB Sizes',
        keywords:
          'facebook post fb post standard image create 1:1 4:5 1200x630 9:16 bangla builder ফেসবুক পোস্ট স্ট্যান্ডার্ড ইমেজ বানানো পোষ্ট',
        deepLink: { tab: 'social-studio', sector: 'fb-post-builder', category: 'Facebook Post' },
        urlPreview: '?tab=social-studio&sector=fb-post-builder',
        priority: 39,
      });
    }
    for (const cat of wg.categories) {
      entries.push({
        id: `sector-${wg.tab}-${cat}`,
        group: 'sector',
        tab: wg.tab,
        titleBn: `${cat} (${wg.wingLabelBn})`,
        titleEn: `${cat} (${wg.wingLabelEn})`,
        subtitleBn: `${wg.wingLabelBn} · সরাসরি ক্যাটাগরি ল্যান্ডিং`,
        subtitleEn: `${wg.wingLabelEn} · Direct Category Landing`,
        keywords: `${cat} ${wg.wingLabelBn} ${wg.wingLabelEn} ${wg.extraBanglish}`,
        deepLink: { tab: wg.tab, category: cat },
        urlPreview: `?tab=${wg.tab}&cat=${encodeURIComponent(cat)}`,
        priority: 28,
      });
    }
  }

  // 3. AI Tools Hub Sub-Sectors (Master Workbench Modes + 15 Domain Categories)
  if (canAccessTab('ai-tools')) {
    entries.push(
      {
        id: 'sector-unified-bulk-hub',
        group: 'sector',
        tab: 'ai-tools',
        titleBn: 'ইউনিফায়েড মাস্টার AI বাল্ক কমান্ড হাব (১–১০ প্রমপ্ট + ফাইল)',
        titleEn: 'Unified Master AI Bulk Command Hub (1–10 Prompts + Catalog)',
        subtitleBn: 'সব AI টুল একসাথে কানেক্ট করে ৫০০–২,০০০ SKU কাজ চালান',
        subtitleEn: 'Connect all AI plugins under 1–10 prompts for 500–2,000 SKUs',
        keywords:
          'unified master bulk ai 10 prompts connect plugin csv excel ফাইল সব এআই টুল একসাথে প্রমপ্ট বাল্ক',
        deepLink: { tab: 'ai-tools', sector: 'bulk-hub' },
        urlPreview: '?tab=ai-tools&sector=bulk-hub',
        priority: 41,
      },
      {
        id: 'sector-bulk-sku-images',
        group: 'sector',
        tab: 'ai-tools',
        titleBn: '৫০০+ SKU ওয়াইজড গুগল ইমেজ ফাইন্ডার ও ZIP প্যাক',
        titleEn: '500+ SKU-Wise Google Image Finder & ZIP Pack',
        subtitleBn: 'CSV/Excel ফাইল দিয়ে গুগল থেকে SKU ফোল্ডার আকারে আসল ছবি সংগ্রহ',
        subtitleEn: 'Source verified Google product images per SKU folder into ZIP',
        keywords:
          '500 sku image finder google zip folder product photo প্রডাক্ট ইমেজ স্কু ফাইল জিপ',
        deepLink: { tab: 'ai-tools', sector: 'sku-images' },
        urlPreview: '?tab=ai-tools&sector=sku-images',
        priority: 40,
      },
      {
        id: 'sector-bulk-price-matrix',
        group: 'sector',
        tab: 'ai-tools',
        titleBn: '১,০০০+ প্রোডাক্ট মাল্টি-প্ল্যাটফর্ম MRP ও Sale Price শিট',
        titleEn: '1,000+ Product Multi-Platform MRP & Sale Price Sheet',
        subtitleBn: 'Daraz, Chaldal, Shajgoj, Pickaboo ও Amazon দাম তুলনা Excel/CSV',
        subtitleEn: 'Live MRP & Sale Price comparison across platforms as Excel/CSV',
        keywords:
          '1000 product mrp sale price daraz chaldal amazon excel csv দাম তালিকা এমআরপি সেল প্রাইস',
        deepLink: { tab: 'ai-tools', sector: 'price-matrix' },
        urlPreview: '?tab=ai-tools&sector=price-matrix',
        priority: 40,
      }
    );

    const workbenchSectors: Array<{
      id: string;
      mode: 'orchestrator' | 'roleplay' | 'thinking' | 'forecast';
      titleBn: string;
      titleEn: string;
      keywords: string;
    }> = [
      {
        id: 'wb-orchestrator',
        mode: 'orchestrator',
        titleBn: 'মাস্টার AI ওয়ার্কফ্লো ইঞ্জিন (সব টুলস একসাথে)',
        titleEn: 'Master AI Workflow Orchestrator (8-in-1 Synthesis)',
        keywords:
          'master workflow orchestrator combine all tools bangla report ecommerce spec color landing মাস্টার ওয়ার্কফ্লো একসাথে সব কাজ',
      },
      {
        id: 'wb-roleplay',
        mode: 'roleplay',
        titleBn: 'রোলপ্লে ও নেগোসিয়েশন সিমুলেটর',
        titleEn: 'Roleplay, Tactics & Negotiation Simulator',
        keywords:
          'roleplay negotiation tactics communication sales buyer pitch রোলপ্লে নেগোসিয়েশন কৌশল rolple negesiation kothopokothon',
      },
      {
        id: 'wb-thinking',
        mode: 'thinking',
        titleBn: 'ডিপ থিংকিং, থিওরি ও স্ট্র্যাটেজি ল্যাব',
        titleEn: 'Deep Thinking, First-Principles & Theory Lab',
        keywords:
          'highly thinking deep thinking theory idea six hats strategy ডিপ থিংকিং থিওরি আইডিয়া চিন্তা ভাবনা',
      },
      {
        id: 'wb-forecast',
        mode: 'forecast',
        titleBn: 'ডেটা অ্যানালাইসিস, ফোরকাস্টিং ও রিপোর্ট',
        titleEn: 'Data Analysis, Forecasting & Report Builder',
        keywords:
          'data analysis forecasting report roi metrics ecommerce ডেটা অ্যানালাইসিস ফোরকাস্টিং রিপোর্ট forcasting riport',
      },
    ];

    for (const wb of workbenchSectors) {
      entries.push({
        id: wb.id,
        group: 'sector',
        tab: 'ai-tools',
        titleBn: wb.titleBn,
        titleEn: wb.titleEn,
        subtitleBn: 'AI মাস্টার ওয়ার্কবেঞ্চ · তাৎক্ষণিক রান মোড',
        subtitleEn: 'AI Master Workbench · Instant Launch Mode',
        keywords: `${wb.titleBn} ${wb.titleEn} ${wb.keywords}`,
        deepLink: { tab: 'ai-tools', workbenchMode: wb.mode, sector: wb.mode },
        urlPreview: `?tab=ai-tools&sector=${wb.mode}`,
        priority: 36,
      });
    }

    for (const cat of AI_TOOL_CATEGORIES) {
      entries.push({
        id: `ai-cat-${cat.id}`,
        group: 'sector',
        tab: 'ai-tools',
        titleBn: `${cat.titleBn} (ফ্রি AI ক্যাটাগরি)`,
        titleEn: `${cat.titleEn} (Free AI Category)`,
        subtitleBn: `${cat.subtitleBn}`,
        subtitleEn: `${cat.subtitleEn}`,
        keywords: `${cat.titleBn} ${cat.titleEn} ${cat.subtitleBn} ${cat.subtitleEn} ${cat.id} ai tools`,
        deepLink: { tab: 'ai-tools', category: cat.id, sector: cat.id },
        urlPreview: `?tab=ai-tools&cat=${encodeURIComponent(cat.id)}`,
        priority: 26,
      });
    }
  }

  // 4. Admin Control Tower & Settings Sub-Sectors (Super-Admin Only)
  if (isSuperAdmin && canAccessTab('admin-control')) {
    const adminSectors: Array<{
      sector: string;
      titleBn: string;
      titleEn: string;
      keywords: string;
    }> = [
      {
        sector: 'live',
        titleBn: 'অ্যাডমিন লাইভ মনিটর ও উইং ট্র্যাকার',
        titleEn: 'Admin Live Monitor & Active Staff Telemetry',
        keywords: 'live monitor online users active wing date লাইভ মনিটর কে কোথায় কাজ করছে',
      },
      {
        sector: 'users',
        titleBn: 'টিম ইউজার, পাসওয়ার্ড ও উইং অ্যাক্সেস অনুমোদন',
        titleEn: 'Users, Passwords & Wing Access Approvals',
        keywords:
          'users staff team approval request permission gmail phone ইউজার অ্যাপ্রুভাল পাসওয়ার্ড পারমিশন রিকোয়েস্ট',
      },
      {
        sector: 'audit',
        titleBn: 'সার্ভার অডিট ও ক্লিক অ্যাক্টিভিটি লগ',
        titleEn: 'Server Audit Trail & Click Activity Logs',
        keywords: 'audit logs history security blocked attempts অডিট লগ হিস্ট্রি',
      },
      {
        sector: 'downloads',
        titleBn: 'ডাউনলোড ভল্ট ও ইমেইল ফাইল রিলে',
        titleEn: 'Download Vault & Relayed Exports',
        keywords: 'downloads vault files relay backup ডাউনলোড ভল্ট ফাইল',
      },
      {
        sector: 'system',
        titleBn: 'অ্যাডমিন সিস্টেম সেটআপ, শেয়ার লিংক ও ZIP এক্সপোর্ট',
        titleEn: 'System Config, Share Links & Source/Netlify ZIP',
        keywords:
          'system config netlify drop source zip share link apps script নেটলিফাই জিপ শেয়ার লিংক কনফিগ',
      },
    ];
    for (const s of adminSectors) {
      entries.push({
        id: `admin-sec-${s.sector}`,
        group: 'setting',
        tab: 'admin-control',
        titleBn: s.titleBn,
        titleEn: s.titleEn,
        subtitleBn: 'অ্যাডমিন কন্ট্রোল টাওয়ার সেক্টর',
        subtitleEn: 'Admin Control Tower Section',
        keywords: `${s.titleBn} ${s.titleEn} ${s.keywords}`,
        deepLink: { tab: 'admin-control', sector: s.sector },
        urlPreview: `?portal=admin&tab=admin-control&sector=${s.sector}`,
        priority: 34,
      });
    }
  }

  if (isSuperAdmin && canAccessTab('settings')) {
    entries.push(
      {
        id: 'setting-canva',
        group: 'setting',
        tab: 'settings',
        titleBn: 'Canva OAuth ও টেমপ্লেট ইমপোর্ট সেটিংস',
        titleEn: 'Canva OAuth & Template Import Settings',
        subtitleBn: 'সেটিংস ও পারমিশন · ক্যানভা ইন্টিগ্রেশন',
        subtitleEn: 'Settings & Permissions · Canva Integration',
        keywords: 'canva oauth connect import templates ক্যানভা সেটিংস kenba',
        deepLink: { tab: 'settings', sector: 'canva' },
        urlPreview: '?portal=admin&tab=settings&sector=canva',
        priority: 30,
      },
      {
        id: 'setting-rbac',
        group: 'setting',
        tab: 'settings',
        titleBn: '৬-রোল RBAC পারমিশন ম্যাট্রিক্স',
        titleEn: '6-Role RBAC Permission Matrix',
        subtitleBn: 'সেটিংস ও পারমিশন · রোল কন্ট্রোল',
        subtitleEn: 'Settings & Permissions · Role Control',
        keywords: 'rbac role permission designer editor reviewer approver viewer রোল পারমিশন',
        deepLink: { tab: 'settings', sector: 'rbac' },
        urlPreview: '?portal=admin&tab=settings&sector=rbac',
        priority: 29,
      }
    );
  }

  // 5. Templates (scoped by permission on 'templates' tab)
  if (canAccessTab('templates')) {
    const sampleSeen = new Set<string>();
    for (const tpl of templates) {
      // Keep index compact & snappy: prioritize custom, exclusive, or first 2 per category/wing
      const bucketKey = `${tpl.wing || 'website'}::${tpl.category}`;
      if (!tpl.isCustom && !tpl.isExclusive && sampleSeen.has(bucketKey)) continue;
      sampleSeen.add(bucketKey);
      entries.push({
        id: `tpl-${tpl.id}`,
        group: 'template',
        tab: 'templates',
        titleBn: `${tpl.name} (${tpl.category})`,
        titleEn: `${tpl.name} · ${tpl.category}`,
        subtitleBn: `${tpl.wing || 'website'} টেমপ্লেট · ${tpl.baseWidth}×${tpl.baseHeight}px`,
        subtitleEn: `${tpl.wing || 'website'} Template · ${tpl.baseWidth}×${tpl.baseHeight}px`,
        keywords: `${tpl.name} ${tpl.category} ${tpl.wing || ''} ${tpl.styleTag || ''} ${tpl.colorFamily || ''} template templet`,
        deepLink: { tab: 'templates', templateId: tpl.id, category: tpl.category, sector: tpl.wing || 'website' },
        urlPreview: `?tab=templates&cat=${encodeURIComponent(tpl.category)}`,
        priority: tpl.isCustom ? 22 : 14,
      });
    }
  }

  // 6. Brands & Saved Projects (scoped by permissions)
  if (canAccessTab('brands')) {
    for (const b of brands) {
      entries.push({
        id: `brand-${b.id}`,
        group: 'asset-project',
        tab: 'brands',
        titleBn: `${b.name} (ব্র্যান্ড প্রোফাইল)`,
        titleEn: `${b.name} (Brand Profile)`,
        subtitleBn: `প্রাইমারি ${b.primaryColor} · অ্যাকসেন্ট ${b.accentColor}`,
        subtitleEn: `Primary ${b.primaryColor} · Accent ${b.accentColor}`,
        keywords: `${b.name} brand logo watermark color ব্র্যান্ড লোগো`,
        deepLink: { tab: 'brands', brandId: b.id },
        urlPreview: `?tab=brands&brand=${encodeURIComponent(b.id)}`,
        priority: 18,
      });
    }
  }

  if (canAccessTab('projects')) {
    for (const p of projects) {
      entries.push({
        id: `proj-${p.id}`,
        group: 'asset-project',
        tab: 'projects',
        titleBn: `${p.name} (প্রজেক্ট)`,
        titleEn: `${p.name} (Project)`,
        subtitleBn: `${p.wing} উইং · টার্গেট ${p.targetCount}টি ডিজাইন`,
        subtitleEn: `${p.wing} Wing · Target ${p.targetCount} designs`,
        keywords: `${p.name} ${p.wing} project প্রজেক্ট`,
        deepLink: { tab: 'projects', projectId: p.id },
        urlPreview: `?tab=projects&project=${encodeURIComponent(p.id)}`,
        priority: 18,
      });
    }
  }

  return entries;
}

export function runUnifiedStudioSearch(params: {
  query: string;
  groupFilter: 'ALL' | SearchItemGroup;
  baseEntries: UnifiedSearchEntry[];
  canAccessAiTools: boolean;
  limit?: number;
}): UnifiedSearchEntry[] {
  const { query, groupFilter, baseEntries, canAccessAiTools, limit = 36 } = params;
  const trimmed = query.trim();
  const scored: Array<{ item: UnifiedSearchEntry; score: number }> = [];

  for (const item of baseEntries) {
    if (groupFilter !== 'ALL' && item.group !== groupFilter) continue;
    if (!trimmed) {
      scored.push({ item, score: item.priority + (item.group === 'wing' ? 50 : 0) });
      continue;
    }
    const s = scoreTextMatch(
      trimmed,
      [item.titleBn, item.titleEn, item.subtitleBn, item.subtitleEn, item.keywords],
      item.priority
    );
    if (s > 0) scored.push({ item, score: s });
  }

  // Dynamically search across all 2,183+ AI Tools when user has permission & query is non-empty (or AI Tools filter chosen)
  if (canAccessAiTools && (groupFilter === 'ALL' || groupFilter === 'ai-tool')) {
    const qActive = Boolean(trimmed);
    let aiMatchesChecked = 0;
    for (const tool of AI_TOOLS_CATALOG) {
      if (!qActive && aiMatchesChecked >= 12) break;
      const catNames = tool.categories
        .map((cid) => {
          const c = AI_TOOL_CATEGORIES.find((x) => x.id === cid);
          return c ? `${c.titleBn} ${c.titleEn}` : cid;
        })
        .join(' ');
      const toolScore = qActive
        ? scoreTextMatch(
            trimmed,
            [
              tool.name,
              tool.nameBn || '',
              tool.useCaseBn,
              tool.useCaseEn,
              catNames,
              tool.isBuiltInWorkbench ? 'builtin workbench roleplay orchestrator forecast report' : '',
            ],
            tool.isBuiltInWorkbench ? 28 : 10
          )
        : tool.isBuiltInWorkbench
        ? 30
        : 12;

      if (toolScore > 0) {
        aiMatchesChecked++;
        const firstCat = tool.categories[0];
        scored.push({
          item: {
            id: `aitool-${tool.id}`,
            group: 'ai-tool',
            tab: 'ai-tools',
            titleBn: tool.nameBn ? `${tool.nameBn} (${tool.name})` : tool.name,
            titleEn: tool.name,
            subtitleBn: `${tool.useCaseBn}`,
            subtitleEn: `${tool.useCaseEn}`,
            keywords: `${tool.name} ${tool.nameBn || ''} ${catNames}`,
            deepLink: {
              tab: 'ai-tools',
              toolId: tool.id,
              category: firstCat,
              workbenchMode:
                tool.workbenchMode === 'roleplay'
                  ? 'roleplay'
                  : tool.workbenchMode === 'thinking'
                  ? 'thinking'
                  : tool.workbenchMode === 'forecast' || tool.workbenchMode === 'report'
                  ? 'forecast'
                  : undefined,
            },
            urlPreview: `?tab=ai-tools&tool=${encodeURIComponent(tool.id)}`,
            priority: 12,
          },
          score: toolScore,
        });
      }
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((x) => x.item);
}

export function getSearchGroupLabel(group: SearchItemGroup, language: UILanguage): string {
  switch (group) {
    case 'wing':
      return language === 'bn' ? 'মেইন উইং' : 'Main Wing';
    case 'sector':
      return language === 'bn' ? 'সেক্টর / ক্যাটাগরি' : 'Sector / Category';
    case 'ai-tool':
      return language === 'bn' ? 'ফ্রি AI টুল' : 'Free AI Tool';
    case 'template':
      return language === 'bn' ? 'টেমপ্লেট' : 'Template';
    case 'asset-project':
      return language === 'bn' ? 'ব্র্যান্ড / প্রজেক্ট' : 'Brand / Project';
    case 'setting':
      return language === 'bn' ? 'সেটিংস ও অ্যাডমিন' : 'Settings & Admin';
  }
}
