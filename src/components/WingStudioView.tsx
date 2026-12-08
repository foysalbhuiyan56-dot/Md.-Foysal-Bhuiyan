import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  Check,
  Eye,
  FolderPlus,
  Globe,
  Layers,
  Lock,
  Package,
  Plus,
  RefreshCw,
  Save,
  Share2,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { getStudioWingTheme } from '../utils/wingThemes';
import { getRecommendationForCategory } from '../data/bengaliRecommendations';
import {
  BRANDING_WING_CATEGORIES,
  MAX_BATCH_IMAGES,
  PRODUCT_WING_CATEGORIES,
  SOCIAL_WING_CATEGORIES,
  WEBSITE_WING_CATEGORIES,
} from '../data/presets';
import {
  BackgroundPreset,
  BrandProfile,
  DesignTemplate,
  ProcessingConfig,
  StudioImageItem,
  StudioWing,
  UILanguage,
} from '../types/studio';
import { TemplateLiveCard } from './TemplateLiveCard';
import { FbPostStandardBuilder } from './FbPostStandardBuilder';
import type { StudioDeepLinkTarget } from '../utils/studioSearchEngine';

interface WingStudioViewProps {
  wing: StudioWing;
  language: UILanguage;
  activeBrand?: BrandProfile;
  items: StudioImageItem[];
  canUpload: boolean;
  canDuplicate?: boolean;
  canExport?: boolean;
  isReadOnlyPreview?: boolean;
  isUploading: boolean;
  uploadProgress: { done: number; total: number } | null;
  templates: DesignTemplate[];
  backgrounds: BackgroundPreset[];
  selectedTemplateIds: string[];
  favoriteTemplateIds: string[];
  config: ProcessingConfig;
  deepLink?: StudioDeepLinkTarget | null;
  externalSearchQuery?: string;
  pendingFbImageHandoff?: { imageUrl: string; title: string; nonce: number } | null;
  onConsumeFbImageHandoff?: () => void;
  wingBarNode?: React.ReactNode;
  taskAiStripNode?: React.ReactNode;
  onBlockedAction?: (msg: string) => void;
  onUpdateConfig: (patch: Partial<ProcessingConfig>) => void;
  onFilesAdded: (files: FileList | File[]) => void;
  onAddGeneratedFilesToBatch?: (files: File[]) => void;
  onOpenUploadManager: () => void;
  onToggleSelectTemplate: (id: string) => void;
  onToggleFavoriteTemplate: (id: string) => void;
  onCustomizeTemplate: (template: DesignTemplate) => void;
  onDuplicateTemplate: (template: DesignTemplate) => void;
  onSubmitApproval: (template: DesignTemplate) => void;
  onApplyCustomDimension: (w: number, h: number, label?: string) => void;
  onSaveDimensionPreset: (name: string, w: number, h: number, cat: string) => void;
  onSendToBulkGenerator: (selectedCategories: Array<{ category: string; quantity: number }>) => void;
}

const WING_META: Record<
  StudioWing,
  { titleEn: string; titleBn: string; descEn: string; descBn: string; cats: readonly string[] }
> = {
  website: {
    titleEn: 'Website Design Studio Wing (12 Categories · 600 Templates)',
    titleBn: 'ওয়েবসাইট ডিজাইন স্টুডিও উইং (১২টি ক্যাটাগরি · ৬০০ টেমপ্লেট)',
    descEn:
      'Design Hero Banners, Sliders, Category Strips, Brand Stores, Popups, Mobile Hero & Trust Bars with full custom dimensions and Bengali AI recommendations.',
    descBn:
      'হিরো ব্যানার, স্লাইডার, ক্যাটাগরি, ব্র্যান্ড স্টোর, পপ-আপ, মোবাইল হিরো ও ট্রাস্ট ব্যানার তৈরি করুন—সম্পূর্ণ কাস্টম মাপ ও বাংলা পরামর্শসহ।',
    cats: WEBSITE_WING_CATEGORIES,
  },
  social: {
    titleEn: 'Social Media Design Studio (12 Categories · 120 Templates)',
    titleBn: 'সোশ্যাল মিডিয়া ডিজাইন স্টুডিও (১২টি ক্যাটাগরি · ১২০ টেমপ্লেট)',
    descEn:
      'Produce Facebook, Instagram, LinkedIn, YouTube, Pinterest, and custom social posts with safe zones and multi-brand styling.',
    descBn:
      'ফেসবুক, ইনস্টাগ্রাম, লিংকডইন, ইউটিউব এবং পিন্টারেস্টের জন্য সেফ-জোনসহ ব্র্যান্ডেড ডিজাইন তৈরি করুন।',
    cats: SOCIAL_WING_CATEGORIES,
  },
  branding: {
    titleEn: 'Branding & Corporate Design Studio (10 Categories · 100 Templates)',
    titleBn: 'ব্র্যান্ডিং ও কর্পোরেট ডিজাইন স্টুডিও (১০টি ক্যাটাগরি · ১০০ টেমপ্লেট)',
    descEn:
      'Create Logos, Brand Identity Marks, Business Cards, Letterheads, Stationery, Product Packaging, Labels, and Brand Guidelines.',
    descBn:
      'লোগো, ব্র্যান্ড আইডেন্টিটি, বিজনেস কার্ড, লেটারহেড, প্যাকেজিং, লেবেল ও কর্পোরেট স্টেশনারি ডিজাইন করুন।',
    cats: BRANDING_WING_CATEGORIES,
  },
  product: {
    titleEn: 'Product Image Design Studio (8 Categories · 80 Templates)',
    titleBn: 'প্রোডাক্ট ইমেজ ডিজাইন স্টুডিও (৮টি ক্যাটাগরি · ৮০ টেমপ্লেট)',
    descEn:
      'Generate marketplace product shots, feature callouts, specification grids, comparison cards, lifestyle scenes, and catalog thumbnails.',
    descBn:
      'ই-কমার্স প্রোডাক্ট ছবি, ফিচার গ্রাফিক, স্পেসিফিকেশন কার্ড, কম্পারিজন ও ক্যাটালগ ইমেজ তৈরি করুন।',
    cats: PRODUCT_WING_CATEGORIES,
  },
};

export const WingStudioView: React.FC<WingStudioViewProps> = ({
  wing,
  language,
  activeBrand,
  items,
  canUpload,
  canDuplicate = false,
  canExport = true,
  isReadOnlyPreview = false,
  isUploading,
  uploadProgress,
  templates,
  backgrounds,
  selectedTemplateIds,
  favoriteTemplateIds,
  config,
  deepLink = null,
  externalSearchQuery = '',
  pendingFbImageHandoff = null,
  onConsumeFbImageHandoff,
  wingBarNode,
  taskAiStripNode,
  onBlockedAction,
  onUpdateConfig,
  onFilesAdded,
  onAddGeneratedFilesToBatch,
  onOpenUploadManager,
  onToggleSelectTemplate,
  onToggleFavoriteTemplate,
  onCustomizeTemplate,
  onDuplicateTemplate,
  onSubmitApproval,
  onApplyCustomDimension,
  onSaveDimensionPreset,
  onSendToBulkGenerator,
}) => {
  const meta = WING_META[wing];
  const wingTheme = getStudioWingTheme(wing);
  const WingIcon =
    wing === 'website'
      ? Globe
      : wing === 'social'
      ? Share2
      : wing === 'branding'
      ? Briefcase
      : Package;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    if (folderInputRef.current) {
      folderInputRef.current.setAttribute('webkitdirectory', '');
      folderInputRef.current.setAttribute('directory', '');
    }
  }, []);

  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>(meta.cats[0]);
  const [selectedCategories, setSelectedCategories] = useState<Record<string, number>>({
    [meta.cats[0]]: 10,
  });
  const [recIgnored, setRecIgnored] = useState(false);
  const [recVariantIdx, setRecVariantIdx] = useState(0);
  const [customW, setCustomW] = useState<number>(config.width || 1920);
  const [customH, setCustomH] = useState<number>(config.height || 600);
  const [presetNameInput, setPresetNameInput] = useState('');
  const [showTemplateCount, setShowTemplateCount] = useState(12);
  const [onlyExclusive, setOnlyExclusive] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const allCategories = useMemo(
    () => [...meta.cats, ...customCategories],
    [meta.cats, customCategories]
  );

  const [socialSubMode, setSocialSubMode] = useState<'fb-builder' | 'categories'>(() =>
    deepLink?.category && deepLink.category !== 'Facebook Post' && deepLink?.sector !== 'fb-post-builder'
      ? 'categories'
      : 'fb-builder'
  );

  // Sync active category if wing switches
  const resolvedCategory = allCategories.includes(activeCategory) ? activeCategory : allCategories[0];

  useEffect(() => {
    if (!deepLink) return;
    if (wing === 'social' && deepLink.tab === 'social-studio') {
      if (deepLink.sector === 'fb-post-builder' || deepLink.category === 'Facebook Post') {
        setSocialSubMode('fb-builder');
      } else if (deepLink.category) {
        setSocialSubMode('categories');
      }
    }
    if (deepLink.category && allCategories.includes(deepLink.category)) {
      setActiveCategory(deepLink.category);
    }
  }, [deepLink, allCategories, wing]);

  useEffect(() => {
    if (wing === 'social' && pendingFbImageHandoff?.imageUrl) {
      setSocialSubMode('fb-builder');
    }
  }, [wing, pendingFbImageHandoff?.nonce]);

  useEffect(() => {
    if (wing === 'social' && externalSearchQuery.trim().length > 0) {
      setSocialSubMode('categories');
    }
  }, [wing, externalSearchQuery]);

  const visibleCategories = useMemo(() => {
    const q = externalSearchQuery.trim().toLowerCase();
    if (!q) return allCategories;
    const matched = allCategories.filter((cat) => cat.toLowerCase().includes(q));
    return matched.length > 0 ? matched : allCategories;
  }, [allCategories, externalSearchQuery]);

  const recommendation = useMemo(
    () => getRecommendationForCategory(resolvedCategory, wing),
    [resolvedCategory, wing]
  );

  const wingTemplates = useMemo(() => {
    const q = externalSearchQuery.trim().toLowerCase();
    const basePool = q
      ? templates.filter((tpl) => (tpl.wing || 'website') === wing)
      : (() => {
          const exact = templates.filter(
            (tpl) =>
              tpl.category === resolvedCategory ||
              (tpl.wing === wing && customCategories.includes(resolvedCategory))
          );
          return exact.length > 0 ? exact : templates.filter((tpl) => tpl.wing === wing);
        })();
    const scoped = q
      ? basePool.filter(
          (tpl) =>
            tpl.name.toLowerCase().includes(q) ||
            tpl.category.toLowerCase().includes(q) ||
            (tpl.styleTag || '').toLowerCase().includes(q) ||
            (tpl.colorFamily || '').toLowerCase().includes(q)
        )
      : basePool;
    return onlyExclusive ? scoped.filter((tpl) => tpl.isExclusive) : scoped;
  }, [templates, resolvedCategory, wing, customCategories, onlyExclusive, externalSearchQuery]);

  const ratioDisplay = useMemo(() => {
    const w = Math.max(1, customW);
    const h = Math.max(1, customH);
    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
    const g = gcd(w, h);
    return `${Math.round(w / g)}:${Math.round(h / g)} (${(w / h).toFixed(2)}:1)`;
  }, [customW, customH]);

  const toggleCategoryChecked = (cat: string) => {
    setSelectedCategories((prev) => {
      const next = { ...prev };
      if (next[cat] !== undefined) delete next[cat];
      else next[cat] = 10;
      return next;
    });
  };

  const handleAddCustomCategory = () => {
    const trimmed = newCategoryInput.trim();
    if (!trimmed) return;
    if (!allCategories.includes(trimmed)) {
      setCustomCategories((prev) => [...prev, trimmed]);
    }
    setActiveCategory(trimmed);
    setSelectedCategories((prev) => ({ ...prev, [trimmed]: 10 }));
    setNewCategoryInput('');
  };

  const selectedCategoryEntries = Object.entries(selectedCategories).map(([category, quantity]) => ({
    category,
    quantity,
  }));

  const activeDimSuggestion =
    recommendation.suggestedDimensions[recVariantIdx % recommendation.suggestedDimensions.length];

  return (
    <div className="space-y-6">
      {/* Wing Header */}
      <div className={`border ${wingTheme.borderTint} ${wingTheme.surfaceTint} rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4`}>
        <div className="flex items-start gap-3.5 max-w-3xl">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${wingTheme.iconBadge}`}>
            <WingIcon className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-slate-900">
              {language === 'bn' ? meta.titleBn : meta.titleEn}
            </h1>
            <p className="text-xs text-slate-700 leading-relaxed">
              {language === 'bn' ? meta.descBn : meta.descEn}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={selectedCategoryEntries.length === 0 || isReadOnlyPreview}
            onClick={() => {
              if (isReadOnlyPreview) {
                onBlockedAction?.('এক্সেস নেই আপনার — এই উইংয়ে বাল্ক জেনারেট করতে আগে এক্সেস রিকোয়েস্ট পাঠান।');
                return;
              }
              onSendToBulkGenerator(selectedCategoryEntries);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg disabled:opacity-40 whitespace-nowrap ${wingTheme.buttonClass}`}
          >
            <Layers className="w-3.5 h-3.5" />
            {language === 'bn'
              ? `বাল্ক জেনারেটরে পাঠান (${selectedCategoryEntries.length}টি ক্যাটাগরি)`
              : `Send ${selectedCategoryEntries.length} Categories to Bulk Generator`}
          </button>
        </div>
      </div>

      {wingBarNode}
      {taskAiStripNode}

      {wing === 'social' && (
        <div className="bg-white border border-slate-200 rounded-xl p-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSocialSubMode('fb-builder')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
                socialSubMode === 'fb-builder'
                  ? 'bg-gradient-to-r from-amber-600 via-orange-600 to-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {language === 'bn'
                ? '১-ক্লিক FB পোস্ট স্ট্যান্ডার্ড স্টুডিও (1:1 · 4:5 · 1200×630 · 9:16)'
                : '1-Click FB Post Standard Studio (4 Sizes)'}
            </button>
            <button
              type="button"
              onClick={() => setSocialSubMode('categories')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
                socialSubMode === 'categories'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              {language === 'bn'
                ? 'সব সোশ্যাল ক্যাটাগরি ও ১২০টি টেমপ্লেট'
                : 'All 12 Social Categories & 120 Templates'}
            </button>
          </div>
          <span className="text-[11px] text-slate-500 px-2">
            {language === 'bn'
              ? 'আসল ছবি + নির্ভুল বাংলা/ইংরেজি অটো লেআউট'
              : 'Real Product Photo + Precision Bangla/EN Layout'}
          </span>
        </div>
      )}

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg px-4 py-2.5 text-xs flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="text-emerald-700 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {wing === 'social' && socialSubMode === 'fb-builder' && activeBrand && (
        <FbPostStandardBuilder
          language={language}
          brand={activeBrand}
          items={items}
          canExport={canExport}
          isReadOnlyPreview={isReadOnlyPreview}
          pendingImageHandoff={pendingFbImageHandoff}
          onConsumeImageHandoff={onConsumeFbImageHandoff}
          onBlockedAction={onBlockedAction}
          onAddGeneratedFilesToBatch={onAddGeneratedFilesToBatch}
          onNotify={(msg) => setNotice(msg)}
        />
      )}

      {(wing !== 'social' || socialSubMode === 'categories') && (
      <>
      {/* Direct Inline Bulk Product File Input & Quick SKU Queue */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (canUpload && !isReadOnlyPreview) setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          if (isReadOnlyPreview || !canUpload) {
            onBlockedAction?.('এক্সেস নেই আপনার — আপলোড করতে অ্যাডমিনের কাছে এক্সেস রিকোয়েস্ট পাঠান।');
            return;
          }
          if (e.dataTransfer.files?.length) {
            onFilesAdded(e.dataTransfer.files);
            setNotice(
              language === 'bn'
                ? `${e.dataTransfer.files.length}টি ফাইল ইনপুট নেওয়া হয়েছে।`
                : `Queued ${e.dataTransfer.files.length} dropped file(s).`
            );
          }
        }}
        className={`bg-white border rounded-xl p-6 space-y-4 transition-colors ${
          dragActive ? `${wingTheme.borderTint} ${wingTheme.surfaceTint}` : 'border-slate-200'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,.psd,.pdf,.zip,.svg"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) {
              onFilesAdded(e.target.files);
              e.target.value = '';
            }
          }}
        />
        <input
          ref={folderInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) {
              onFilesAdded(e.target.files);
              e.target.value = '';
            }
          }}
        />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-slate-900">
              {language === 'bn'
                ? '১. বাল্ক প্রোডাক্ট ফাইল ইনপুট ও SKU কিউ (সর্বোচ্চ ২,০০০ ফাইল)'
                : '1. Direct Bulk Product Input & SKU Queue (Up to 2,000 Files)'}
            </h2>
            <p className="text-xs text-slate-500">
              {language === 'bn'
                ? 'সরাসরি এই উইং থেকেই একাধিক ছবি (JPG/PNG/WebP/SVG), ফোল্ডার, PSD, PDF বা ZIP ড্র্যাগ বা বাছাই করে যোগ করুন। আপলোডকৃত প্রোডাক্ট দিয়েই সব ডিজাইন তৈরি হবে।'
                : 'Drop or add multiple product images (JPG/PNG/WebP/SVG), folders, PSD, PDF, or ZIP archives directly inside this Creative Wing.'}
            </p>
          </div>

          {canUpload && !isReadOnlyPreview ? (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isUploading || items.length >= MAX_BATCH_IMAGES}
                onClick={() => fileInputRef.current?.click()}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg disabled:opacity-40 whitespace-nowrap ${wingTheme.buttonClass}`}
              >
                <Upload className="w-3.5 h-3.5" />
                {language === 'bn' ? 'ফাইল যোগ করুন (Bulk Add)' : 'Add Product Files'}
              </button>
              <button
                type="button"
                disabled={isUploading || items.length >= MAX_BATCH_IMAGES}
                onClick={() => folderInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 disabled:opacity-40 whitespace-nowrap"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                {language === 'bn' ? 'পুরো ফোল্ডার যোগ করুন' : 'Add Folder'}
              </button>
              <button
                type="button"
                onClick={onOpenUploadManager}
                className="px-3 py-2 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 whitespace-nowrap"
              >
                {language === 'bn' ? 'ফুল কিউ দেখুন' : 'Full Upload Manager'}
              </button>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg">
              <Lock className="w-3.5 h-3.5" />
              {language === 'bn'
                ? 'এই অ্যাকাউন্টের ফাইল আপলোড অনুমতি লক করা'
                : 'Upload action locked for this role'}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
          <div className="text-slate-600 tabular-nums">
            {language === 'bn'
              ? `মোট প্রোডাক্ট জমা আছে: ${items.length} / ${MAX_BATCH_IMAGES} · ড্রপজোন সক্রিয় (JPG, PNG, WebP, SVG, PSD, PDF, ZIP)`
              : `Queued Products: ${items.length} / ${MAX_BATCH_IMAGES} · Drag & drop active (JPG, PNG, WebP, SVG, PSD, PDF, ZIP)`}
          </div>
          {isUploading && uploadProgress && (
            <div className="font-mono text-blue-700 font-semibold tabular-nums">
              {language === 'bn'
                ? `আপলোড হচ্ছে: ${uploadProgress.done}/${uploadProgress.total}`
                : `Importing: ${uploadProgress.done}/${uploadProgress.total}`}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {items.slice(0, 8).map((item) => (
              <div
                key={item.id}
                className="w-16 shrink-0 border border-slate-200 rounded-lg p-1 bg-slate-50"
                title={item.fileName}
              >
                {item.thumbUrl ? (
                  <img
                    src={item.thumbUrl}
                    alt={item.fileName}
                    className="w-14 h-12 object-cover rounded"
                  />
                ) : (
                  <div className="w-14 h-12 rounded bg-slate-200 flex items-center justify-center text-[10px] text-slate-600 font-mono">
                    {item.originalFormat.toUpperCase()}
                  </div>
                )}
                <div className="text-[10px] text-slate-700 truncate mt-1">{item.fileName}</div>
              </div>
            ))}
            {items.length > 8 && (
              <button
                type="button"
                onClick={onOpenUploadManager}
                className="px-3 py-4 text-xs font-mono font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 shrink-0 tabular-nums"
              >
                +{items.length - 8} {language === 'bn' ? 'আরও' : 'more'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Multi-Category Picker + Quantity Matrix */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              {language === 'bn'
                ? '২. একাধিক ডিজাইন ক্যাটাগরি ও সংখ্যা নির্বাচন করুন'
                : '2. Multi-Category Selection & Target Quantities'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {language === 'bn'
                ? 'একই প্রজেক্টে এক বা একাধিক ক্যাটাগরি টিক দিন, নিজের কাস্টম ক্যাটাগরি যোগ করুন এবং প্রতিটি ক্যাটাগরিতে ক্লিক করে তার টেমপ্লেট দেখুন।'
                : 'Check one or multiple categories, set quantities, or click any category name to inspect its templates & recommendations.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newCategoryInput}
              onChange={(e) => setNewCategoryInput(e.target.value)}
              placeholder={language === 'bn' ? 'নতুন কাস্টম ক্যাটাগরি…' : 'Add custom category…'}
              className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            />
            <button
              type="button"
              onClick={handleAddCustomCategory}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
          {visibleCategories.map((cat) => {
            const checked = selectedCategories[cat] !== undefined;
            const isActive = resolvedCategory === cat;
            return (
              <div
                key={cat}
                className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 transition-colors ${
                  isActive
                    ? `${wingTheme.borderTint} ${wingTheme.surfaceTint}`
                    : checked
                    ? 'border-slate-300 bg-slate-50'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCategoryChecked(cat)}
                    aria-label={`Include ${cat}`}
                    className="rounded border-slate-300 shrink-0"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory(cat);
                      setRecIgnored(false);
                      setShowTemplateCount(12);
                    }}
                    className="text-left text-xs font-medium text-slate-800 hover:text-blue-700 truncate"
                    title={cat}
                  >
                    {cat}
                  </button>
                </div>
                {checked && (
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={selectedCategories[cat]}
                    onChange={(e) =>
                      setSelectedCategories((prev) => ({
                        ...prev,
                        [cat]: Math.max(1, Math.min(500, Number(e.target.value) || 1)),
                      }))
                    }
                    className="w-14 px-1.5 py-1 text-xs font-mono border border-slate-300 rounded bg-white text-right tabular-nums shrink-0"
                    title="Target designs quantity"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bengali AI-Assisted Design Recommendation Engine (SOP §8) + Custom Measurement Box */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-semibold text-slate-900">
                বাংলা ডিজাইন পরামর্শ সিস্টেম (Optional AI-Assisted Recommendation)
              </h2>
            </div>
            {recIgnored ? (
              <button
                type="button"
                onClick={() => setRecIgnored(false)}
                className="text-xs font-medium text-blue-700 hover:underline"
              >
                Show Recommendation Again
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRecVariantIdx((v) => v + 1)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200"
                >
                  <RefreshCw className="w-3 h-3" />
                  Replace
                </button>
                <button
                  type="button"
                  onClick={() => setRecIgnored(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-600 bg-white border border-slate-200 rounded-md hover:bg-slate-50"
                >
                  <X className="w-3 h-3" />
                  Ignore
                </button>
              </div>
            )}
          </div>

          {!recIgnored ? (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                <div className="text-sm font-bold text-slate-900">{recommendation.headlineBn}</div>
                <p className="text-xs text-slate-600 leading-relaxed">{recommendation.useCaseBn}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-2">
                  <div className="font-semibold text-slate-900">প্রস্তাবিত মাপ (Suggested Dimensions):</div>
                  <div className="flex flex-wrap gap-1.5">
                    {recommendation.suggestedDimensions.map((dim) => (
                      <button
                        key={dim.label}
                        type="button"
                        onClick={() => {
                          setCustomW(dim.width);
                          setCustomH(dim.height);
                          onApplyCustomDimension(dim.width, dim.height, `${resolvedCategory} (${dim.width}×${dim.height})`);
                          setNotice(`মাপ প্রয়োগ করা হয়েছে: ${dim.width}×${dim.height} px`);
                        }}
                        className="px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:border-blue-600 hover:bg-blue-50 text-slate-800 font-mono text-[11px]"
                      >
                        {dim.label}
                      </button>
                    ))}
                  </div>

                  <div className="font-semibold text-slate-900 pt-2">প্রস্তাবিত ডিজাইন স্টাইল:</div>
                  <div className="text-slate-600 leading-relaxed">
                    {recommendation.suggestedStyles.join(' · ')}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="font-semibold text-slate-900">প্রস্তাবিত Background:</div>
                  <div className="text-slate-600 leading-relaxed">
                    {recommendation.suggestedBackgrounds.join(' · ')}
                  </div>

                  <div className="font-semibold text-slate-900 pt-2">প্রস্তাবিত Layout:</div>
                  <ul className="space-y-1 text-slate-600 list-disc list-inside">
                    {recommendation.suggestedLayoutsBn.map((ly) => (
                      <li key={ly}>{ly}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setCustomW(activeDimSuggestion.width);
                    setCustomH(activeDimSuggestion.height);
                    onApplyCustomDimension(activeDimSuggestion.width, activeDimSuggestion.height, resolvedCategory);
                    setNotice(
                      `প্রস্তাবিত মাপ (${activeDimSuggestion.width}×${activeDimSuggestion.height}) ও স্টাইল নির্বাচিত হয়েছে।`
                    );
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg ${wingTheme.buttonClass}`}
                >
                  <Check className="w-3.5 h-3.5" />
                  Select Recommended ({activeDimSuggestion.width}×{activeDimSuggestion.height})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (wingTemplates[0]) onCustomizeTemplate(wingTemplates[0]);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Customize in Editor
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSaveDimensionPreset(
                      `${resolvedCategory} Preset`,
                      activeDimSuggestion.width,
                      activeDimSuggestion.height,
                      resolvedCategory
                    );
                    setNotice(`Saved "${resolvedCategory} Preset" to Custom Measurement Presets.`);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save as Preset
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 text-xs text-slate-500 bg-slate-50 rounded-lg">
              পরামর্শ হাইড করা হয়েছে। আপনার নিজের ইচ্ছামতো মাপ, টেমপ্লেট ও ব্যাকগ্রাউন্ড বেছে নিন।
            </div>
          )}
        </div>

        {/* Universal Custom Dimension & Measurement Quick Panel */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Custom Dimensions (কোনো মাপের সীমাবদ্ধতা নেই)
          </h2>
          <p className="text-xs text-slate-500">
            যেকোনো Width × Height (যেমন 750×1000, 1920×600, 2400×2400, 4000×4000) ব্যবহার করুন।
          </p>

          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs space-y-1">
              <span className="text-slate-600 font-medium">Width (px)</span>
              <input
                type="number"
                min={64}
                max={8000}
                value={customW}
                onChange={(e) => setCustomW(Math.max(16, Number(e.target.value) || 16))}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </label>
            <label className="text-xs space-y-1">
              <span className="text-slate-600 font-medium">Height (px)</span>
              <input
                type="number"
                min={64}
                max={8000}
                value={customH}
                onChange={(e) => setCustomH(Math.max(16, Number(e.target.value) || 16))}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </label>
          </div>

          <div className="text-xs text-slate-600 font-mono tabular-nums bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
            Actual Ratio: {ratioDisplay}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { label: '1K (1080)', w: 1080, h: 1080 },
              { label: '2K (2400)', w: 2400, h: 2400 },
              { label: '4K (3840×2160)', w: 3840, h: 2160 },
              { label: 'Hero 1920×600', w: 1920, h: 600 },
              { label: 'Mobile 750×1000', w: 750, h: 1000 },
            ].map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => {
                  setCustomW(q.w);
                  setCustomH(q.h);
                  onApplyCustomDimension(q.w, q.h, resolvedCategory);
                }}
                className="px-2 py-1 text-[11px] font-mono bg-slate-100 hover:bg-slate-200 rounded text-slate-700"
              >
                {q.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="text"
              value={presetNameInput}
              onChange={(e) => setPresetNameInput(e.target.value)}
              placeholder="Preset name…"
              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
            />
            <button
              type="button"
              onClick={() => {
                onApplyCustomDimension(customW, customH, resolvedCategory);
                if (presetNameInput.trim()) {
                  onSaveDimensionPreset(presetNameInput.trim(), customW, customH, resolvedCategory);
                  setPresetNameInput('');
                }
                setNotice(`Applied ${customW}×${customH} px to active workspace.`);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap ${wingTheme.buttonClass}`}
            >
              Apply Size
            </button>
          </div>
        </div>
      </div>

      {/* Category Templates Grid */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              {resolvedCategory} Templates ({wingTemplates.length} Available)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {language === 'bn'
                ? 'যেকোনো ১টি বা একাধিক টেমপ্লেট সিলেক্ট করুন, অথবা Edit / Duplicate করে নিজের মতো সাজিয়ে নিন। মূল টেমপ্লেট কখনো পরিবর্তন হয় না।'
                : 'Select 1 or multiple templates, or Duplicate/Edit safely without mutating built-in templates.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setOnlyExclusive((v) => !v);
                setShowTemplateCount(12);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                onlyExclusive
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {language === 'bn' ? 'এক্সক্লুসিভ ডিজাইন' : 'Exclusive Signature'}
            </button>
            <div className="text-xs text-slate-600 tabular-nums">
              Showing {Math.min(showTemplateCount, wingTemplates.length)} of {wingTemplates.length} ·{' '}
              {backgrounds.length} backgrounds ready
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {wingTemplates.slice(0, showTemplateCount).map((tpl) => (
            <TemplateLiveCard
              key={tpl.id}
              template={tpl}
              selected={selectedTemplateIds.includes(tpl.id)}
              favorite={favoriteTemplateIds.includes(tpl.id)}
              approved={tpl.isApproved}
              canDuplicate={canDuplicate}
              onToggleSelect={() => onToggleSelectTemplate(tpl.id)}
              onToggleFavorite={() => onToggleFavoriteTemplate(tpl.id)}
              onCustomize={() => {
                if (isReadOnlyPreview) {
                  onBlockedAction?.('এক্সেস নেই আপনার — কাস্টমাইজ করতে আগে এক্সেস রিকোয়েস্ট পাঠান।');
                  return;
                }
                onUpdateConfig({ width: customW, height: customH });
                onCustomizeTemplate(tpl);
              }}
              onDuplicate={() => onDuplicateTemplate(tpl)}
              onSubmitApproval={() => onSubmitApproval(tpl)}
            />
          ))}
        </div>

        {showTemplateCount < wingTemplates.length && (
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowTemplateCount((c) => Math.min(wingTemplates.length, c + 12))}
              className="px-4 py-2 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200"
            >
              Load 12 More ({wingTemplates.length - showTemplateCount} remaining)
            </button>
            <button
              type="button"
              onClick={() => setShowTemplateCount(wingTemplates.length)}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Show All {wingTemplates.length} Templates
            </button>
          </div>
        )}
      </div>
      </>
      )}
    </div>
  );
};
