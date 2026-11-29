import {
  BackgroundPreset,
  DesignLayer,
  DesignTemplate,
  DeviceTargetType,
} from '../types/studio';

export interface ResponsiveDeviceSpec {
  device: DeviceTargetType;
  label: string;
  labelBn: string;
  width: number;
  height: number;
}

export const RESPONSIVE_DEVICE_TARGETS: ResponsiveDeviceSpec[] = [
  { device: 'Desktop', label: 'Desktop Hero (1920×600)', labelBn: 'ডেস্কটপ (১৯২০×৬০০)', width: 1920, height: 600 },
  { device: 'Laptop', label: 'Laptop Storefront (1440×500)', labelBn: 'ল্যাপটপ (১৪৪০×৫০০)', width: 1440, height: 500 },
  { device: 'Tablet', label: 'Tablet Banner (1024×500)', labelBn: 'ট্যাবলেট (১০২৪×৫০০)', width: 1024, height: 500 },
  { device: 'Mobile Portrait', label: 'Mobile Portrait (750×1000)', labelBn: 'মোবাইল পোর্ট্রেট (৭৫০×১০০০)', width: 750, height: 1000 },
  { device: 'Mobile Landscape', label: 'Mobile Landscape (1000×560)', labelBn: 'মোবাইল ল্যান্ডস্কেপ (১০০০×৫৬০)', width: 1000, height: 560 },
  { device: 'Square', label: 'Square Universal (1200×1200)', labelBn: 'বর্গাকার (১২০০×১২০০)', width: 1200, height: 1200 },
];

/**
 * Intelligently recompose template layer geometry when adapting across Desktop, Tablet, and Mobile
 * instead of stretching/distorting text or products.
 */
export function recomposeLayersForTarget(
  layers: DesignLayer[],
  targetWidth: number,
  targetHeight: number
): DesignLayer[] {
  const ratio = targetWidth / Math.max(1, targetHeight);
  const isWide = ratio >= 1.85;
  const isPortrait = ratio < 0.92;

  return layers.map((layer) => {
    const clone: DesignLayer = { ...layer };
    if (clone.type === 'background') {
      return { ...clone, x: 0, y: 0, width: 100, height: 100 };
    }

    if (isPortrait) {
      if (clone.type === 'logo') return { ...clone, x: 34, y: 4, width: 32, height: 8 };
      if (clone.type === 'product') return { ...clone, x: 10, y: 30, width: 80, height: 42 };
      if (clone.id.includes('headline')) {
        return { ...clone, x: 8, y: 14, width: 84, height: 13, textAlign: 'center', fontSize: Math.min(46, clone.fontSize || 42) };
      }
      if (clone.id.includes('subtitle')) {
        return { ...clone, x: 10, y: 74, width: 80, height: 8, textAlign: 'center', fontSize: 24 };
      }
      if (clone.id.includes('cta-bg')) return { ...clone, x: 24, y: 85, width: 52, height: 8 };
      if (clone.id.includes('cta-text')) return { ...clone, x: 26, y: 87.2, width: 48, height: 5, textAlign: 'center' };
      if (clone.id.includes('kicker') || clone.id.includes('accent')) return { ...clone, visible: false };
    }

    if (isWide) {
      if (clone.type === 'product') return { ...clone, x: 64, y: 10, width: 30, height: 80 };
      if (clone.id.includes('headline')) return { ...clone, x: 6, y: 28, width: 52, height: 20, textAlign: 'left' };
      if (clone.id.includes('subtitle')) return { ...clone, x: 6, y: 52, width: 52, height: 14, textAlign: 'left' };
      if (clone.id.includes('cta-bg')) return { ...clone, x: 6, y: 71, width: 20, height: 15 };
      if (clone.id.includes('cta-text')) return { ...clone, x: 7, y: 74.5, width: 18, height: 9, textAlign: 'center' };
      if (clone.type === 'logo') return { ...clone, x: 50, y: 10, width: 11, height: 14 };
    }

    return clone;
  });
}

export function applyBackgroundToTemplate(
  template: DesignTemplate,
  bg: BackgroundPreset
): DesignTemplate {
  const nextLayers = template.layers.map((layer) => {
    if (layer.type !== 'background') return { ...layer };
    return {
      ...layer,
      fillType: bg.fillType,
      fillColor: bg.fillColor,
      gradientStart: bg.gradientStart,
      gradientEnd: bg.gradientEnd,
      gradientAngle: bg.gradientAngle,
      patternKind: bg.patternKind,
      patternColor: bg.patternColor,
      patternOpacity: bg.patternOpacity,
      overlayColor: bg.overlayColor,
      overlayOpacity: bg.overlayOpacity,
      backgroundImageDataUrl: bg.imageDataUrl ?? null,
    };
  });

  return {
    ...template,
    layers: nextLayers,
  };
}

export interface NamingTokenInput {
  pattern: 'custom-prefix' | 'original' | 'brand-category-serial';
  prefix: string;
  brandName: string;
  categoryName: string;
  serial: number;
  originalName: string;
  ext: string;
  templateId?: string | null;
}

export function formatCustomExportFilename(input: NamingTokenInput): string {
  const clean = (s: string) =>
    s
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'Asset';
  const serialStr = String(input.serial).padStart(3, '0');
  const baseOrig = clean(input.originalName.replace(/\.[^/.]+$/, ''));

  if (input.pattern === 'original') {
    return `${baseOrig}_${serialStr}.${input.ext}`;
  }
  if (input.pattern === 'custom-prefix') {
    return `${clean(input.prefix)}_${clean(input.categoryName)}_${serialStr}.${input.ext}`;
  }
  return `${clean(input.brandName)}_${clean(input.categoryName)}_${serialStr}.${input.ext}`;
}
