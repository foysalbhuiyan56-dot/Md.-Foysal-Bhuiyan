import {
  DesignLayer,
  DesignTemplate,
  DeviceTargetType,
  PatternKind,
  PlatformCategory,
  StudioWing,
  TemplateCategory,
  WebsiteTemplateCategory,
} from '../types/studio';
import {
  BRANDING_WING_CATEGORIES,
  PRODUCT_WING_CATEGORIES,
  SOCIAL_WING_CATEGORIES,
  WEBSITE_WING_CATEGORIES,
} from './presets';

interface PaletteSpec {
  colorFamily: string;
  bg1: string;
  bg2: string;
  surface: string;
  primary: string;
  accent: string;
  textMain: string;
  textSub: string;
  badgeText: string;
  pattern: PatternKind;
}

const PALETTES: PaletteSpec[] = [
  { colorFamily: 'Slate & Cobalt', bg1: '#F8FAFC', bg2: '#E2E8F0', surface: '#FFFFFF', primary: '#0F172A', accent: '#2563EB', textMain: '#0F172A', textSub: '#475569', badgeText: '#FFFFFF', pattern: 'spotlight' },
  { colorFamily: 'Midnight Navy', bg1: '#0F172A', bg2: '#1E293B', surface: '#1E293B', primary: '#38BDF8', accent: '#0284C7', textMain: '#F8FAFC', textSub: '#CBD5E1', badgeText: '#FFFFFF', pattern: 'grid' },
  { colorFamily: 'Crimson Deal', bg1: '#FEF2F2', bg2: '#FEE2E2', surface: '#FFFFFF', primary: '#991B1B', accent: '#DC2626', textMain: '#450A0A', textSub: '#7F1D1D', badgeText: '#FFFFFF', pattern: 'diagonal' },
  { colorFamily: 'Tangerine Retail', bg1: '#FFF7ED', bg2: '#FFEDD5', surface: '#FFFFFF', primary: '#C2410C', accent: '#EA580C', textMain: '#431407', textSub: '#7C2D12', badgeText: '#FFFFFF', pattern: 'spotlight' },
  { colorFamily: 'Emerald Fresh', bg1: '#ECFDF5', bg2: '#D1FAE5', surface: '#FFFFFF', primary: '#064E3B', accent: '#059669', textMain: '#022C22', textSub: '#047857', badgeText: '#FFFFFF', pattern: 'dots' },
  { colorFamily: 'Rose Beauty', bg1: '#FFF1F2', bg2: '#FCE7F3', surface: '#FFFFFF', primary: '#9F1239', accent: '#E11D48', textMain: '#4C0519', textSub: '#881337', badgeText: '#FFFFFF', pattern: 'radial-glow' },
  { colorFamily: 'Onyx Luxury Gold', bg1: '#18181B', bg2: '#27272A', surface: '#27272A', primary: '#FBBF24', accent: '#D97706', textMain: '#FAFAFA', textSub: '#D4D4D8', badgeText: '#18181B', pattern: 'arch' },
  { colorFamily: 'Royal Indigo', bg1: '#1E1B4B', bg2: '#312E81', surface: '#312E81', primary: '#A5B4FC', accent: '#6366F1', textMain: '#FFFFFF', textSub: '#C7D2FE', badgeText: '#FFFFFF', pattern: 'waves' },
  { colorFamily: 'Warm Ivory Book', bg1: '#FEFCE8', bg2: '#FEF3C7', surface: '#FFFFFF', primary: '#78350F', accent: '#D97706', textMain: '#451A03', textSub: '#78350F', badgeText: '#FFFFFF', pattern: 'dots' },
  { colorFamily: 'Clinical Teal', bg1: '#F0FDFA', bg2: '#CCFBF1', surface: '#FFFFFF', primary: '#134E4A', accent: '#0D9488', textMain: '#042F2E', textSub: '#115E59', badgeText: '#FFFFFF', pattern: 'grid' },
];

const INSPIRATIONS = [
  'Amazon Retail Precision',
  'Flipkart Flash Showcase',
  'Daraz Campaign Grid',
  'Rokomari Editorial Shelf',
  'Shajgoj Beauty Spotlight',
  'Cartup Minimal Commerce',
  'MedEasy Clinical Trust',
  'The Mall Luxury Flagship',
  'eBay Spotlight Card',
];

const STYLE_TAGS = [
  'Modern E-commerce',
  'Minimalist',
  'Premium Corporate',
  'Promotional',
  'Lifestyle',
];

type LayoutVariant = 0 | 1 | 2 | 3 | 4;

const WEBSITE_CAT_SPECS: Record<
  WebsiteTemplateCategory,
  { width: number; height: number; device: DeviceTargetType; titleEn: string; titleBn: string; cta: string; sub: string }
> = {
  'Central Hero Banner': { width: 1920, height: 600, device: 'Desktop', titleEn: 'SIGNATURE COLLECTION', titleBn: 'নতুন ফ্ল্যাগশিপ কালেকশন', cta: 'SHOP NOW', sub: 'Curated bestsellers with verified quality & express dispatch' },
  'Homepage Slider': { width: 1920, height: 650, device: 'Desktop', titleEn: 'SEASONAL SHOWCASE', titleBn: 'স্পেশাল স্লাইডার অফার', cta: 'EXPLORE DEALS', sub: 'Limited-time storewide highlights curated for your catalog' },
  'Offer and Promotional Banner': { width: 1600, height: 500, device: 'Desktop', titleEn: 'FLASH OFFER · SAVE 30%', titleBn: 'মেগা ছাড় · ৩০% পর্যন্ত', cta: 'CLAIM OFFER', sub: 'Instant checkout discount on featured catalog items' },
  'Category Banner': { width: 1200, height: 400, device: 'Desktop', titleEn: 'DEPARTMENT SPOTLIGHT', titleBn: 'ক্যাটাগরি স্পটলাইট', cta: 'VIEW CATEGORY', sub: 'Explore top-rated essentials across verified sellers' },
  'Brand Banner': { width: 1200, height: 400, device: 'Desktop', titleEn: 'OFFICIAL BRAND STORE', titleBn: 'অফিশিয়াল ব্র্যান্ড স্টোর', cta: 'VISIT STORE', sub: '100% authentic catalog directly from brand headquarters' },
  'Popup Banner': { width: 800, height: 800, device: 'Square', titleEn: 'WELCOME · 15% OFF', titleBn: 'ওয়েলকাম অফার ১৫% ছাড়', cta: 'UNLOCK NOW', sub: 'Apply welcome voucher on your first order today' },
  'Logo and Brand Identity': { width: 1000, height: 1000, device: 'Square', titleEn: 'BRAND IDENTITY MARK', titleBn: 'ব্র্যান্ড আইডেন্টিটি মার্ক', cta: 'OFFICIAL SEAL', sub: 'Consistent storefront watermark & brand signature' },
  'Product Promotional Banner': { width: 1200, height: 1200, device: 'Square', titleEn: 'FEATURED BESTSELLER', titleBn: 'সেরা প্রোডাক্ট প্রোমো', cta: 'ORDER TODAY', sub: 'High-resolution showcase built for conversion' },
  'Desktop Website Banner': { width: 1600, height: 500, device: 'Desktop', titleEn: 'CURATED DESKTOP PICKS', titleBn: 'ডেস্কটপ ওয়েব ব্যানার', cta: 'SHOP COLLECTION', sub: 'Crisp wide-viewport merchandising banner' },
  'Mobile Website Banner': { width: 750, height: 1000, device: 'Mobile Portrait', titleEn: 'MOBILE EXCLUSIVE', titleBn: 'মোবাইল অ্যাপ এক্সক্লুসিভ', cta: 'TAP TO SHOP', sub: 'Large-type mobile banner optimized for vertical scroll' },
  'Campaign and Seasonal Banner': { width: 1920, height: 600, device: 'Desktop', titleEn: 'FESTIVAL MEGA CAMPAIGN', titleBn: 'উৎসব মেগা ক্যাম্পেইন', cta: 'SHOP CAMPAIGN', sub: 'Festive collection offers across all flagship categories' },
  'Trust and Service Banner': { width: 1200, height: 300, device: 'Desktop', titleEn: 'EXPRESS DELIVERY & WARRANTY', titleBn: 'দ্রুত ডেলিভারি ও গ্যারান্টি', cta: 'VERIFIED CARE', sub: 'Authentic products · Easy returns · Nationwide express shipping' },
};

function buildLayersForLayout(
  variant: LayoutVariant,
  pal: PaletteSpec,
  width: number,
  height: number,
  headline: string,
  subtitle: string,
  ctaLabel: string,
  fontIndex: number
): DesignLayer[] {
  const isWide = width / Math.max(1, height) >= 2.0;
  const isTall = height > width * 1.15;
  const font = fontIndex % 2 === 0 ? 'Plus Jakarta Sans' : 'DM Sans';

  const bgLayer: DesignLayer = {
    id: 'l-bg',
    type: 'background',
    name: 'Studio Background',
    visible: true,
    locked: false,
    x: 0,
    y: 0,
    width: 100,
    height: 100,
    opacity: 1,
    rotation: 0,
    fillType: 'gradient',
    fillColor: pal.bg1,
    gradientStart: pal.bg1,
    gradientEnd: pal.bg2,
    gradientAngle: 125 + variant * 15,
    patternKind: pal.pattern,
    patternColor: pal.accent,
    patternOpacity: 0.14,
  };

  if (isWide) {
    // Wide Website Banner geometries (1920x600, 1600x500, 1200x400, 1200x300)
    const productOnLeft = variant === 1 || variant === 4;
    const productX = productOnLeft ? 5 : variant === 2 ? 36 : 64;
    const productW = variant === 2 ? 28 : 30;
    const textX = productOnLeft ? 40 : 6;
    const textW = productOnLeft ? 54 : variant === 2 ? 30 : 52;

    return [
      bgLayer,
      {
        id: 'l-accent-card',
        type: 'shape',
        name: 'Accent Strip',
        visible: variant !== 3,
        locked: false,
        x: variant === 2 ? 68 : textX,
        y: 14,
        width: variant === 2 ? 26 : 16,
        height: 12,
        opacity: 0.95,
        rotation: 0,
        shapeKind: 'rounded-rect',
        fillType: 'solid',
        fillColor: pal.accent,
        borderRadius: 12,
      },
      {
        id: 'l-kicker',
        type: 'text',
        name: 'Kicker Badge Text',
        visible: variant !== 3,
        locked: false,
        x: (variant === 2 ? 68 : textX) + 1.5,
        y: 16.5,
        width: variant === 2 ? 23 : 14,
        height: 8,
        opacity: 1,
        rotation: 0,
        text: variant % 2 === 0 ? 'NEW ARRIVAL' : 'LIMITED OFFER',
        fontFamily: font,
        fontSize: 22,
        fontWeight: '700',
        textColor: pal.badgeText,
        textAlign: 'left',
      },
      {
        id: 'l-product',
        type: 'product',
        name: 'Product Subject',
        visible: true,
        locked: false,
        x: productX,
        y: 10,
        width: productW,
        height: 80,
        opacity: 1,
        rotation: 0,
        productPadding: 6,
        productBorderRadius: 16,
        productShadow: true,
      },
      {
        id: 'l-headline',
        type: 'text',
        name: 'Main Headline',
        visible: true,
        locked: false,
        x: textX,
        y: 31,
        width: textW,
        height: 20,
        opacity: 1,
        rotation: 0,
        text: headline,
        fontFamily: font,
        fontSize: 56,
        fontWeight: '700',
        textColor: pal.textMain,
        textAlign: 'left',
      },
      {
        id: 'l-subtitle',
        type: 'text',
        name: 'Supporting Copy',
        visible: true,
        locked: false,
        x: textX,
        y: 53,
        width: textW,
        height: 14,
        opacity: 0.9,
        rotation: 0,
        text: subtitle,
        fontFamily: 'DM Sans',
        fontSize: 26,
        fontWeight: '400',
        textColor: pal.textSub,
        textAlign: 'left',
      },
      {
        id: 'l-cta-bg',
        type: 'shape',
        name: 'CTA Button Shape',
        visible: true,
        locked: false,
        x: textX,
        y: 72,
        width: 19,
        height: 15,
        opacity: 1,
        rotation: 0,
        shapeKind: 'rounded-rect',
        fillType: 'solid',
        fillColor: pal.primary,
        borderRadius: 14,
      },
      {
        id: 'l-cta-text',
        type: 'text',
        name: 'CTA Label',
        visible: true,
        locked: false,
        x: textX + 1,
        y: 75.5,
        width: 17,
        height: 9,
        opacity: 1,
        rotation: 0,
        text: ctaLabel,
        fontFamily: font,
        fontSize: 24,
        fontWeight: '700',
        textColor: pal.badgeText,
        textAlign: 'center',
      },
      {
        id: 'l-logo',
        type: 'logo',
        name: 'Brand Logo',
        visible: true,
        locked: false,
        x: productOnLeft ? 83 : 51,
        y: 12,
        width: 11,
        height: 14,
        opacity: 1,
        rotation: 0,
      },
    ];
  }

  if (isTall) {
    // Mobile Portrait (750x1000, 1080x1920)
    return [
      bgLayer,
      {
        id: 'l-logo',
        type: 'logo',
        name: 'Brand Logo',
        visible: true,
        locked: false,
        x: 34,
        y: 4,
        width: 32,
        height: 8,
        opacity: 1,
        rotation: 0,
      },
      {
        id: 'l-headline',
        type: 'text',
        name: 'Mobile Headline',
        visible: true,
        locked: false,
        x: 8,
        y: 14,
        width: 84,
        height: 13,
        opacity: 1,
        rotation: 0,
        text: headline,
        fontFamily: font,
        fontSize: 48,
        fontWeight: '700',
        textColor: pal.textMain,
        textAlign: 'center',
      },
      {
        id: 'l-product',
        type: 'product',
        name: 'Product Showcase',
        visible: true,
        locked: false,
        x: 10,
        y: 28,
        width: 80,
        height: 46,
        opacity: 1,
        rotation: 0,
        productPadding: 8,
        productBorderRadius: 18,
        productShadow: true,
      },
      {
        id: 'l-subtitle',
        type: 'text',
        name: 'Mobile Subtitle',
        visible: true,
        locked: false,
        x: 10,
        y: 77,
        width: 80,
        height: 8,
        opacity: 0.9,
        rotation: 0,
        text: subtitle,
        fontFamily: 'DM Sans',
        fontSize: 25,
        fontWeight: '500',
        textColor: pal.textSub,
        textAlign: 'center',
      },
      {
        id: 'l-cta-bg',
        type: 'shape',
        name: 'Mobile CTA Button',
        visible: true,
        locked: false,
        x: 24,
        y: 87,
        width: 52,
        height: 8,
        opacity: 1,
        rotation: 0,
        shapeKind: 'rounded-rect',
        fillType: 'solid',
        fillColor: pal.accent,
        borderRadius: 16,
      },
      {
        id: 'l-cta-text',
        type: 'text',
        name: 'CTA Text',
        visible: true,
        locked: false,
        x: 26,
        y: 89.2,
        width: 48,
        height: 5,
        opacity: 1,
        rotation: 0,
        text: ctaLabel,
        fontFamily: font,
        fontSize: 26,
        fontWeight: '700',
        textColor: pal.badgeText,
        textAlign: 'center',
      },
    ];
  }

  // Square / balanced creative (1080x1080, 1200x1200, 800x800, 2400x2400)
  return [
    bgLayer,
    {
      id: 'l-header-strip',
      type: 'shape',
      name: 'Top Brand Bar',
      visible: variant !== 3,
      locked: false,
      x: 6,
      y: 5,
      width: 88,
      height: 11,
      opacity: 0.96,
      rotation: 0,
      shapeKind: 'rounded-rect',
      fillType: 'solid',
      fillColor: pal.primary,
      borderRadius: 12,
    },
    {
      id: 'l-headline',
      type: 'text',
      name: 'Headline',
      visible: true,
      locked: false,
      x: 9,
      y: 7.5,
      width: 62,
      height: 7,
      opacity: 1,
      rotation: 0,
      text: headline,
      fontFamily: font,
      fontSize: 34,
      fontWeight: '700',
      textColor: variant !== 3 ? pal.badgeText : pal.textMain,
      textAlign: 'left',
    },
    {
      id: 'l-logo',
      type: 'logo',
      name: 'Brand Logo',
      visible: true,
      locked: false,
      x: 75,
      y: 6.5,
      width: 15,
      height: 8,
      opacity: 1,
      rotation: 0,
    },
    {
      id: 'l-product',
      type: 'product',
      name: 'Product Subject',
      visible: true,
      locked: false,
      x: 12,
      y: 20,
      width: 76,
      height: 60,
      opacity: 1,
      rotation: 0,
      productPadding: 4,
      productBorderRadius: 14,
      productShadow: true,
    },
    {
      id: 'l-cta-bg',
      type: 'shape',
      name: 'Bottom CTA',
      visible: true,
      locked: false,
      x: 28,
      y: 84,
      width: 44,
      height: 9,
      opacity: 1,
      rotation: 0,
      shapeKind: 'rounded-rect',
      fillType: 'solid',
      fillColor: pal.accent,
      borderRadius: 14,
    },
    {
      id: 'l-cta-text',
      type: 'text',
      name: 'CTA Text',
      visible: true,
      locked: false,
      x: 30,
      y: 86.2,
      width: 40,
      height: 5,
      opacity: 1,
      rotation: 0,
      text: ctaLabel,
      fontFamily: font,
      fontSize: 24,
      fontWeight: '700',
      textColor: pal.badgeText,
      textAlign: 'center',
    },
  ];
}

function generateWebsiteTemplates600(): DesignTemplate[] {
  const result: DesignTemplate[] = [];
  let globalIdx = 1;

  WEBSITE_WING_CATEGORIES.forEach((cat, catIdx) => {
    const spec = WEBSITE_CAT_SPECS[cat];
    // 50 unique functional templates per Website Design Category = 600 total
    for (let i = 0; i < 50; i++) {
      const pal = PALETTES[(catIdx + i) % PALETTES.length];
      const variant = (i % 5) as LayoutVariant;
      const styleTag = STYLE_TAGS[i % STYLE_TAGS.length];
      const inspirationRef = INSPIRATIONS[(i + catIdx) % INSPIRATIONS.length];
      const numStr = String(i + 1).padStart(2, '0');
      const id = `web-${catIdx + 1}-${numStr}`;
      const ratioStr = `${(spec.width / spec.height).toFixed(2).replace(/\.00$/, '')}:1`;

      result.push({
        id,
        name: `${cat} #${numStr} — ${pal.colorFamily}`,
        nameBn: `${spec.titleBn} #${numStr} (${styleTag})`,
        wing: 'website',
        category: cat,
        styleTag,
        inspirationRef,
        deviceType: spec.device,
        colorFamily: pal.colorFamily,
        recommendedPlatform: 'WEBSITE',
        baseWidth: spec.width,
        baseHeight: spec.height,
        ratioLabel: ratioStr,
        isCustom: false,
        isFavorite: i < 2,
        isApproved: true,
        brandId: null,
        layers: buildLayersForLayout(
          variant,
          pal,
          spec.width,
          spec.height,
          spec.titleEn,
          spec.sub,
          spec.cta,
          i
        ),
      });
      globalIdx++;
    }
  });

  void globalIdx;
  return result;
}

function generateWingCollectionTemplates(
  wing: StudioWing,
  categories: readonly string[],
  perCategory: number,
  prefix: string
): DesignTemplate[] {
  const list: DesignTemplate[] = [];
  categories.forEach((cat, catIdx) => {
    const isPortrait =
      cat.includes('Story') ||
      cat.includes('Reel') ||
      cat.includes('Pin') ||
      cat.includes('Letterhead') ||
      cat.includes('Poster');
    const isWide =
      cat.includes('Cover') ||
      cat.includes('Channel Art') ||
      cat.includes('Business Card') ||
      cat.includes('Presentation');

    const w = isWide ? 1600 : isPortrait ? 1080 : 1200;
    const h = isWide ? 600 : isPortrait ? 1920 : 1200;
    const device: DeviceTargetType = isWide
      ? 'Desktop'
      : isPortrait
      ? 'Mobile Portrait'
      : 'Square';
    const platform: PlatformCategory = cat.includes('Facebook')
      ? 'FACEBOOK'
      : cat.includes('Instagram')
      ? 'INSTAGRAM'
      : cat.includes('LinkedIn')
      ? 'LINKEDIN'
      : cat.includes('YouTube')
      ? 'YOUTUBE'
      : wing === 'website'
      ? 'WEBSITE'
      : 'CUSTOM';

    for (let i = 0; i < perCategory; i++) {
      const pal = PALETTES[(catIdx * 3 + i) % PALETTES.length];
      const numStr = String(i + 1).padStart(2, '0');
      list.push({
        id: `${prefix}-${catIdx + 1}-${numStr}`,
        name: `${cat} #${numStr} — ${pal.colorFamily}`,
        nameBn: `${cat} #${numStr}`,
        wing,
        category: cat as TemplateCategory,
        styleTag: STYLE_TAGS[i % STYLE_TAGS.length],
        inspirationRef: INSPIRATIONS[(catIdx + i) % INSPIRATIONS.length],
        deviceType: device,
        colorFamily: pal.colorFamily,
        recommendedPlatform: platform,
        baseWidth: w,
        baseHeight: h,
        ratioLabel: `${w}:${h}`,
        isCustom: false,
        isExclusive: i === 0 || i === 1,
        isFavorite: i === 0,
        isApproved: true,
        brandId: null,
        layers: buildLayersForLayout(
          (i % 5) as LayoutVariant,
          pal,
          w,
          h,
          cat.toUpperCase(),
          `${pal.colorFamily} studio template ready for brand & product customization`,
          wing === 'branding' ? 'OFFICIAL BRAND' : 'SHOP NOW',
          i
        ),
      });
    }
  });
  return list;
}

/**
 * 600 Website Templates (12 categories × 50)
 * + 120 Social Media Templates (12 × 10)
 * + 100 Branding & Corporate Templates (10 × 10)
 * + 80 Product Design Templates (8 × 10)
 * = 900 Procedural Functional Studio Templates
 */
export const WEBSITE_600_TEMPLATES: DesignTemplate[] = generateWebsiteTemplates600();

export const SOCIAL_120_TEMPLATES: DesignTemplate[] = generateWingCollectionTemplates(
  'social',
  SOCIAL_WING_CATEGORIES,
  10,
  'soc'
);

export const BRANDING_100_TEMPLATES: DesignTemplate[] = generateWingCollectionTemplates(
  'branding',
  BRANDING_WING_CATEGORIES,
  10,
  'brd'
);

export const PRODUCT_80_TEMPLATES: DesignTemplate[] = generateWingCollectionTemplates(
  'product',
  PRODUCT_WING_CATEGORIES,
  10,
  'prd'
);

export const ALL_WING_TEMPLATES: DesignTemplate[] = [
  ...WEBSITE_600_TEMPLATES,
  ...SOCIAL_120_TEMPLATES,
  ...BRANDING_100_TEMPLATES,
  ...PRODUCT_80_TEMPLATES,
];
