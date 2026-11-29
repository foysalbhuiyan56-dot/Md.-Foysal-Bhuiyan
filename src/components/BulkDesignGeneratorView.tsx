import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  FolderPlus,
  Layers,
  Lock,
  Monitor,
  Play,
  Plus,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { resolveMultiPlatformTargets } from '../data/platformStandards';
import {
  BackgroundPreset,
  BrandProfile,
  BulkCategorySelection,
  DesignTemplate,
  DeviceTargetType,
  MultiPlatformPublishConfig,
  StudioImageItem,
  StudioWing,
  UILanguage,
} from '../types/studio';
import {
  RESPONSIVE_DEVICE_TARGETS,
  recomposeLayersForTarget,
} from '../utils/variationEngine';
import { MultiPlatformPublisherPanel } from './MultiPlatformPublisherPanel';

interface BulkDesignGeneratorViewProps {
  language: UILanguage;
  items: StudioImageItem[];
  templates: DesignTemplate[];
  backgrounds: BackgroundPreset[];
  activeBrand: BrandProfile;
  selectedTemplateIds: string[];
  selectedBackgroundIds: string[];
  isGenerating: boolean;
  canUpload?: boolean;
  canDelete?: boolean;
  isReadOnlyPreview?: boolean;
  isUploading?: boolean;
  uploadProgress?: { done: number; total: number } | null;
  multiPlatformConfig: MultiPlatformPublishConfig;
  onChangeMultiPlatformConfig: (next: MultiPlatformPublishConfig) => void;
  onGenerateMultiPlatform?: () => Promise<void>;
  wingBarNode?: React.ReactNode;
  taskAiStripNode?: React.ReactNode;
  onBlockedAction?: (msg: string) => void;
  onFilesAdded?: (files: FileList | File[]) => void;
  incomingCategories?: Array<{ category: string; quantity: number; wing: StudioWing }> | null;
  onConsumeIncomingCategories?: () => void;
  onGenerateBulkDesigns: (params: {
    categories: BulkCategorySelection[];
    variationDevices: DeviceTargetType[];
    variationCap: number;
    useVariationMatrix: boolean;
    colorComboIndices: number[];
    sourceItemIds: string[];
  }) => Promise<void>;
  onPreviewResponsiveLayout: (template: DesignTemplate, device: DeviceTargetType, w: number, h: number) => void;
}

const DEFAULT_CATEGORIES: BulkCategorySelection[] = [
  {
    category: 'Central Hero Banner',
    wing: 'website',
    enabled: true,
    quantity: 5,
    templateId: 'web-1-01',
    backgroundId: 'bg-6-1',
    width: 1920,
    height: 600,
    primaryColor: '#0F172A',
    accentColor: '#2563EB',
    headlineOverride: 'FLAGSHIP COLLECTION 2026',
  },
  {
    category: 'Homepage Slider',
    wing: 'website',
    enabled: true,
    quantity: 5,
    templateId: 'web-2-01',
    backgroundId: 'bg-2-2',
    width: 1920,
    height: 650,
    primaryColor: '#1E293B',
    accentColor: '#EA580C',
    headlineOverride: 'SEASONAL MEGA OFFER',
  },
  {
    category: 'Brand Banner',
    wing: 'website',
    enabled: false,
    quantity: 5,
    templateId: 'web-5-01',
    backgroundId: 'bg-5-1',
    width: 1200,
    height: 400,
    primaryColor: '#0F172A',
    accentColor: '#1D4ED8',
    headlineOverride: 'OFFICIAL BRAND STORE',
  },
  {
    category: 'Mobile Website Banner',
    wing: 'website',
    enabled: true,
    quantity: 5,
    templateId: 'web-10-01',
    backgroundId: 'bg-6-3',
    width: 750,
    height: 1000,
    primaryColor: '#0F172A',
    accentColor: '#2563EB',
    headlineOverride: 'MOBILE EXCLUSIVE DEAL',
  },
  {
    category: 'Facebook Post',
    wing: 'social',
    enabled: false,
    quantity: 5,
    templateId: 'soc-1-01',
    backgroundId: 'bg-2-1',
    width: 1080,
    height: 1080,
    primaryColor: '#1D4ED8',
    accentColor: '#F97316',
    headlineOverride: 'TODAY ONLY OFFER',
  },
];

const COLOR_COMBOS = [
  { label: 'Brand Default', primary: '#0F172A', accent: '#2563EB' },
  { label: 'Flash Crimson', primary: '#7F1D1D', accent: '#DC2626' },
  { label: 'Emerald Fresh', primary: '#064E3B', accent: '#059669' },
  { label: 'Luxury Gold', primary: '#18181B', accent: '#D97706' },
  { label: 'Tangerine Retail', primary: '#9A3412', accent: '#EA580C' },
];

export const BulkDesignGeneratorView: React.FC<BulkDesignGeneratorViewProps> = ({
  language,
  items,
  templates,
  backgrounds,
  activeBrand,
  selectedTemplateIds,
  selectedBackgroundIds,
  isGenerating,
  canUpload = true,
  canDelete = false,
  isReadOnlyPreview = false,
  isUploading = false,
  uploadProgress = null,
  multiPlatformConfig,
  onChangeMultiPlatformConfig,
  onGenerateMultiPlatform,
  wingBarNode,
  taskAiStripNode,
  onBlockedAction,
  onFilesAdded,
  incomingCategories,
  onConsumeIncomingCategories,
  onGenerateBulkDesigns,
  onPreviewResponsiveLayout,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const [rows, setRows] = useState<BulkCategorySelection[]>(DEFAULT_CATEGORIES);
  const [mode, setMode] = useState<'category-qty' | 'variation-matrix' | 'multi-platform'>('category-qty');
  const [selectedDevices, setSelectedDevices] = useState<DeviceTargetType[]>([
    'Desktop',
    'Mobile Portrait',
  ]);
  const [selectedColorCombos, setSelectedColorCombos] = useState<number[]>([0, 1]);
  const [variationCap, setVariationCap] = useState<number>(40);
  const [selectedSourceMode, setSelectedSourceMode] = useState<'selected' | 'all' | 'first-5'>('first-5');
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  useEffect(() => {
    if (folderInputRef.current) {
      folderInputRef.current.setAttribute('webkitdirectory', '');
      folderInputRef.current.setAttribute('directory', '');
    }
  }, []);

  useEffect(() => {
    if (!incomingCategories || incomingCategories.length === 0) return;
    const mapped: BulkCategorySelection[] = incomingCategories.map((entry) => {
      const matchedTpl =
        templates.find((t) => t.category === entry.category) ||
        templates.find((t) => t.wing === entry.wing) ||
        templates[0];
      return {
        category: entry.category,
        wing: entry.wing,
        enabled: true,
        quantity: entry.quantity,
        templateId: matchedTpl?.id || 'web-1-01',
        backgroundId: backgrounds[0]?.id || 'bg-6-1',
        width: matchedTpl?.baseWidth || 1200,
        height: matchedTpl?.baseHeight || 1200,
        primaryColor: activeBrand.primaryColor,
        accentColor: activeBrand.accentColor,
        headlineOverride: entry.category.toUpperCase(),
      };
    });
    setRows(mapped);
    setMode('category-qty');
    setSyncNotice(
      language === 'bn'
        ? `Creative Wing থেকে ${mapped.length}টি ক্যাটাগরি এবং ${items.length}টি আপলোডকৃত ফাইল লোড হয়েছে।`
        : `Loaded ${mapped.length} selected categories and ${items.length} uploaded file(s) from Creative Wing.`
    );
    onConsumeIncomingCategories?.();
  }, [
    incomingCategories,
    templates,
    backgrounds,
    activeBrand.primaryColor,
    activeBrand.accentColor,
    items.length,
    language,
    onConsumeIncomingCategories,
  ]);

  const sourceItems = useMemo(() => {
    if (selectedSourceMode === 'selected') return items.filter((i) => i.selected);
    if (selectedSourceMode === 'all') return items;
    return items.slice(0, 5);
  }, [items, selectedSourceMode]);

  const enabledRows = rows.filter((r) => r.enabled);
  const categoryQtyTotal = enabledRows.reduce((acc, r) => acc + r.quantity, 0);
  const multiPlatformTargets = useMemo(
    () => resolveMultiPlatformTargets(multiPlatformConfig),
    [multiPlatformConfig]
  );

  const effectiveTemplatesCount = Math.max(1, selectedTemplateIds.length);
  const effectiveBackgroundsCount = Math.max(1, selectedBackgroundIds.length);
  const rawCombinationCount =
    Math.max(1, sourceItems.length) *
    effectiveTemplatesCount *
    effectiveBackgroundsCount *
    Math.max(1, selectedColorCombos.length) *
    Math.max(1, selectedDevices.length);
  const cappedVariationCount = Math.min(variationCap, rawCombinationCount);

  const toggleDevice = (d: DeviceTargetType) => {
    setSelectedDevices((prev) =>
      prev.includes(d) ? (prev.length > 1 ? prev.filter((x) => x !== d) : prev) : [...prev, d]
    );
  };

  const toggleColorCombo = (idx: number) => {
    setSelectedColorCombos((prev) =>
      prev.includes(idx) ? (prev.length > 1 ? prev.filter((x) => x !== idx) : prev) : [...prev, idx]
    );
  };

  const handleAddRow = () => {
    const firstTpl = templates[0];
    setRows((prev) => [
      ...prev,
      {
        category: 'Offer and Promotional Banner',
        wing: 'website' as StudioWing,
        enabled: true,
        quantity: 5,
        templateId: firstTpl?.id || 'web-3-01',
        backgroundId: backgrounds[0]?.id || null,
        width: 1600,
        height: 500,
        primaryColor: activeBrand.primaryColor,
        accentColor: activeBrand.accentColor,
        headlineOverride: 'CUSTOM PROMO BANNER',
      },
    ]);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {language === 'bn'
              ? 'বাল্ক ডিজাইন ও ভ্যারিয়েশন জেনারেটর (Responsive Engine)'
              : 'Bulk Design, Variation & Responsive Layout Generator'}
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            {language === 'bn'
              ? 'একসাথে একাধিক ক্যাটাগরি, পরিমাণ, টেমপ্লেট, ব্যাকগ্রাউন্ড এবং Desktop/Laptop/Tablet/Mobile লেআউট তৈরি করে সরাসরি Download Center-এ পাঠান।'
              : 'Produce multi-category banners, controlled template/background/color variations, and recomposed Desktop/Tablet/Mobile outputs directly to Download Center.'}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setMode('category-qty')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${
              mode === 'category-qty' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Category Quantities
          </button>
          <button
            type="button"
            onClick={() => setMode('variation-matrix')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${
              mode === 'variation-matrix' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Variation Combinator
          </button>
          <button
            type="button"
            onClick={() => setMode('multi-platform')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${
              mode === 'multi-platform' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            {language === 'bn'
              ? `১১ প্ল্যাটফর্ম (${multiPlatformConfig.selectedPlatforms.length})`
              : `11-Platform Auto (${multiPlatformConfig.selectedPlatforms.length})`}
          </button>
        </div>
      </div>

      {wingBarNode}
      {taskAiStripNode}

      {syncNotice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg px-4 py-2.5 text-xs flex items-center justify-between">
          <span>{syncNotice}</span>
          <button
            type="button"
            onClick={() => setSyncNotice(null)}
            className="text-emerald-700 hover:underline"
          >
            {language === 'bn' ? 'বন্ধ করুন' : 'Dismiss'}
          </button>
        </div>
      )}

      {/* Source Images Scope + Direct Bulk File Upload */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,.psd,.pdf,.zip,.svg"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length && onFilesAdded) {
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
            if (e.target.files?.length && onFilesAdded) {
              onFilesAdded(e.target.files);
              e.target.value = '';
            }
          }}
        />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="font-semibold text-slate-900">
              {language === 'bn'
                ? `সোর্স প্রোডাক্ট ইমেজ (${items.length}টি আপলোড · ${sourceItems.length}টি সক্রিয়)`
                : `Source Product Images (${items.length} uploaded · ${sourceItems.length} active for generation)`}
            </div>
            <div className="text-slate-500 mt-0.5">
              {items.length === 0
                ? language === 'bn'
                  ? 'এখনো কোনো প্রোডাক্ট ছবি যোগ করা হয়নি — সরাসরি এখান থেকে ফাইল বা ফোল্ডার যোগ করুন অথবা স্বয়ংক্রিয় কার্ডে তৈরি হবে।'
                  : 'No images uploaded yet — add files below directly or generator will synthesize clean placeholder product cards.'
                : language === 'bn'
                ? 'আপনার আপলোড করা প্রতিটি প্রোডাক্ট ও ব্র্যান্ড লোগো দিয়েই লোকাল ক্যানভাসে ডিজাইন তৈরি হবে।'
                : 'Each generated design renders onto real Canvas/OffscreenCanvas using your uploaded products & brand logo.'}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onFilesAdded && canUpload && !isReadOnlyPreview && (
              <>
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-white rounded-lg disabled:opacity-40"
                  style={{ backgroundColor: 'var(--brand-accent)' }}
                >
                  <Upload className="w-3.5 h-3.5" />
                  {language === 'bn' ? 'ফাইল যোগ' : 'Add Files'}
                </button>
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => folderInputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 font-medium text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 disabled:opacity-40"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  {language === 'bn' ? 'ফোল্ডার' : 'Folder'}
                </button>
              </>
            )}
            {(['first-5', 'selected', 'all'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setSelectedSourceMode(m)}
                className={`px-3 py-1.5 rounded-lg border font-medium ${
                  selectedSourceMode === m
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                {m === 'first-5'
                  ? 'Sample First 5'
                  : m === 'selected'
                  ? `Selected (${items.filter((i) => i.selected).length})`
                  : `All (${items.length})`}
              </button>
            ))}
          </div>
        </div>
        {isUploading && uploadProgress && (
          <div className="text-blue-700 font-mono text-[11px] tabular-nums">
            Uploading: {uploadProgress.done}/{uploadProgress.total}
          </div>
        )}
      </div>

      {mode === 'category-qty' ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Multi-Category Quantity Planner (Total Target: {categoryQtyTotal} Designs)
              </h2>
              <p className="text-xs text-slate-500">
                Configure independent Template, Background, Dimensions, Headline &amp; Quantity per category.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddRow}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Category Row
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3">Use</th>
                  <th className="py-2 px-2">Category</th>
                  <th className="py-2 px-2">Template</th>
                  <th className="py-2 px-2">Background</th>
                  <th className="py-2 px-2">Width × Height</th>
                  <th className="py-2 px-2">Headline</th>
                  <th className="py-2 px-2 text-right">Qty</th>
                  <th className="py-2 pl-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-3">
                      <input
                        type="checkbox"
                        checked={row.enabled}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, enabled: e.target.checked } : r))
                          )
                        }
                        className="rounded border-slate-300"
                      />
                    </td>
                    <td className="py-2.5 px-2 font-medium text-slate-900 min-w-[170px]">
                      <input
                        type="text"
                        value={row.category}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, category: e.target.value } : r))
                          )
                        }
                        className="w-full px-2 py-1 border border-slate-200 rounded bg-white"
                      />
                    </td>
                    <td className="py-2.5 px-2 min-w-[180px]">
                      <select
                        value={row.templateId}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, templateId: e.target.value } : r))
                          )
                        }
                        className="w-full px-2 py-1 border border-slate-200 rounded bg-white"
                      >
                        {templates.slice(0, 80).map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-2 min-w-[160px]">
                      <select
                        value={row.backgroundId || ''}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, backgroundId: e.target.value || null } : r
                            )
                          )
                        }
                        className="w-full px-2 py-1 border border-slate-200 rounded bg-white"
                      >
                        <option value="">Template Default</option>
                        {backgrounds.slice(0, 60).map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-2 font-mono whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          value={row.width}
                          onChange={(e) =>
                            setRows((prev) =>
                              prev.map((r, i) =>
                                i === idx ? { ...r, width: Number(e.target.value) || 800 } : r
                              )
                            )
                          }
                          className="w-16 px-1.5 py-1 border border-slate-200 rounded"
                        />
                        <span>×</span>
                        <input
                          type="number"
                          value={row.height}
                          onChange={(e) =>
                            setRows((prev) =>
                              prev.map((r, i) =>
                                i === idx ? { ...r, height: Number(e.target.value) || 600 } : r
                              )
                            )
                          }
                          className="w-16 px-1.5 py-1 border border-slate-200 rounded"
                        />
                      </div>
                    </td>
                    <td className="py-2.5 px-2 min-w-[160px]">
                      <input
                        type="text"
                        value={row.headlineOverride}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, headlineOverride: e.target.value } : r
                            )
                          )
                        }
                        className="w-full px-2 py-1 border border-slate-200 rounded"
                      />
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      <input
                        type="number"
                        min={1}
                        max={400}
                        value={row.quantity}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((r, i) =>
                              i === idx
                                ? { ...r, quantity: Math.max(1, Math.min(400, Number(e.target.value) || 1)) }
                                : r
                            )
                          )
                        }
                        className="w-16 px-2 py-1 border border-slate-200 rounded text-right font-mono"
                      />
                    </td>
                    <td className="py-2.5 pl-2">
                      {canDelete ? (
                        <button
                          type="button"
                          onClick={() => setRows((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1 text-slate-400 hover:text-red-600"
                          title="Remove row"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onBlockedAction?.('ডিলিট করা ব্লক করা হয়েছে — শুধুমাত্র Admin ডিলিট করতে পারবেন।')
                          }
                          className="p-1 text-slate-300 cursor-not-allowed"
                          title="ডিলিট লক (শুধুমাত্র অ্যাডমিন)"
                        >
                          <Lock className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : mode === 'multi-platform' ? (
        <MultiPlatformPublisherPanel
          language={language}
          value={multiPlatformConfig}
          onChange={onChangeMultiPlatformConfig}
        />
      ) : (
        /* Multiple Variation Combinator + Responsive Design Recomposer */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-semibold text-slate-900">
                Controlled Variation Selector (No Blind Explosion)
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              Selected Templates: <strong>{effectiveTemplatesCount}</strong> · Selected Backgrounds:{' '}
              <strong>{effectiveBackgroundsCount}</strong> · Color Combos:{' '}
              <strong>{selectedColorCombos.length}</strong> · Devices:{' '}
              <strong>{selectedDevices.length}</strong>
            </p>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-800">Color Combinations</div>
              <div className="flex flex-wrap gap-2">
                {COLOR_COMBOS.map((combo, idx) => {
                  const active = selectedColorCombos.includes(idx);
                  return (
                    <button
                      key={combo.label}
                      type="button"
                      onClick={() => toggleColorCombo(idx)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs rounded-lg border ${
                        active ? 'border-blue-600 bg-blue-50 text-slate-900 font-medium' : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ background: `linear-gradient(135deg, ${combo.primary}, ${combo.accent})` }}
                      />
                      {combo.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-800 block">
                Max Variations Cap ({variationCap} max outputs)
              </label>
              <input
                type="range"
                min={5}
                max={350}
                step={5}
                value={variationCap}
                onChange={(e) => setVariationCap(Number(e.target.value))}
                className="w-full"
              />
              <div className="text-xs text-slate-500 tabular-nums">
                Raw Matrix: {rawCombinationCount} → Controlled Output Target: <strong>{cappedVariationCount}</strong>
              </div>
            </div>
          </div>

          {/* Responsive Design Generator (SOP §16) */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Monitor className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-semibold text-slate-900">
                Responsive Multi-Device Generator (Smart Recomposition)
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              Automatically recomposes text, product, and logo layout coordinates for each viewport instead of stretching Desktop onto Mobile.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {RESPONSIVE_DEVICE_TARGETS.map((spec) => {
                const active = selectedDevices.includes(spec.device);
                return (
                  <div
                    key={spec.device}
                    className={`p-3 rounded-lg border flex items-center justify-between gap-2 ${
                      active ? 'border-blue-600 bg-blue-50/50' : 'border-slate-200'
                    }`}
                  >
                    <label className="flex items-center gap-2 text-xs cursor-pointer min-w-0">
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() => toggleDevice(spec.device)}
                        className="rounded border-slate-300"
                      />
                      <span className="truncate font-medium text-slate-800">
                        {language === 'bn' ? spec.labelBn : spec.label}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const base = templates[0];
                        if (base) {
                          const recomposed: DesignTemplate = {
                            ...base,
                            baseWidth: spec.width,
                            baseHeight: spec.height,
                            deviceType: spec.device,
                            layers: recomposeLayersForTarget(base.layers, spec.width, spec.height),
                          };
                          onPreviewResponsiveLayout(recomposed, spec.device, spec.width, spec.height);
                        }
                      }}
                      className="px-2 py-1 text-[10px] font-medium bg-white border border-slate-200 rounded hover:bg-slate-100 shrink-0"
                    >
                      Edit
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Pre-Run Generation Summary Confirmation */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 text-xs">
          <div className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-slate-700" />
            Estimated Output Summary:{' '}
            <span className="tabular-nums text-blue-700">
              {mode === 'category-qty'
                ? `${categoryQtyTotal} Designs`
                : mode === 'multi-platform'
                ? `${Math.max(1, sourceItems.length) * multiPlatformTargets.length} Platform Outputs (${multiPlatformTargets.length} targets/item)`
                : `${cappedVariationCount} Designs`}
            </span>
          </div>
          <div className="text-slate-500">
            {mode === 'category-qty'
              ? `${enabledRows.length} active categories (${enabledRows.map((r) => `${r.category}×${r.quantity}`).join(', ')})`
              : mode === 'multi-platform'
              ? multiPlatformConfig.customizeMode
                ? `${multiPlatformConfig.selectedPlatforms.length} marked platforms · Custom Mode (${multiPlatformConfig.customWidth}×${multiPlatformConfig.customHeight}, Brightness ${multiPlatformConfig.customBrightness}%)`
                : `${multiPlatformConfig.selectedPlatforms.length} marked platforms · Auto Platform Standard (Dimension, Ratio, DPI, Brightness & Max KB)`
              : `${effectiveTemplatesCount} templates × ${effectiveBackgroundsCount} backgrounds × ${selectedDevices.length} devices (capped at ${variationCap})`}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {!summaryOpen ? (
            <button
              type="button"
              disabled={
                isGenerating ||
                isReadOnlyPreview ||
                (mode === 'category-qty' && enabledRows.length === 0) ||
                (mode === 'multi-platform' && multiPlatformTargets.length === 0)
              }
              onClick={() => {
                if (isReadOnlyPreview) {
                  onBlockedAction?.('এক্সেস নেই আপনার — বাল্ক জেনারেট করতে এক্সেস রিকোয়েস্ট পাঠান।');
                  return;
                }
                setSummaryOpen(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white rounded-lg disabled:opacity-40"
              style={{ backgroundColor: 'var(--brand-accent)' }}
            >
              <Layers className="w-4 h-4" />
              {mode === 'multi-platform'
                ? language === 'bn'
                  ? 'মাল্টি-প্ল্যাটফর্ম স্ট্যান্ডার্ড প্রিভিউ ও জেনারেট'
                  : 'Preview & Generate Multi-Platform'
                : 'Preview & Confirm Bulk Generation'}
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSummaryOpen(false)}
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isGenerating || isReadOnlyPreview}
                onClick={async () => {
                  setSummaryOpen(false);
                  if (isReadOnlyPreview) {
                    onBlockedAction?.('এক্সেস নেই আপনার — আগে অ্যাডমিনের কাছে এক্সেস রিকোয়েস্ট পাঠান।');
                    return;
                  }
                  if (mode === 'multi-platform' && onGenerateMultiPlatform) {
                    await onGenerateMultiPlatform();
                    return;
                  }
                  await onGenerateBulkDesigns({
                    categories: enabledRows,
                    variationDevices: selectedDevices,
                    variationCap,
                    useVariationMatrix: mode === 'variation-matrix',
                    colorComboIndices: selectedColorCombos,
                    sourceItemIds: sourceItems.map((i) => i.id),
                  });
                }}
                className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" />
                {isGenerating ? 'Generating…' : 'Confirm & Generate All'}
              </button>
            </div>
          )}
        </div>
      </div>

      {summaryOpen && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-xs text-blue-950 flex items-start gap-2.5">
          <Check className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
          <div>
            <strong>Generation Pre-Flight Confirmation:</strong> Ready to render{' '}
            <strong>
              {mode === 'category-qty'
                ? categoryQtyTotal
                : mode === 'multi-platform'
                ? Math.max(1, sourceItems.length) * multiPlatformTargets.length
                : cappedVariationCount}
            </strong>{' '}
            high-resolution graphics locally into IndexedDB and populate Download Center + Processing History. Original files remain untouched.
          </div>
        </div>
      )}
    </div>
  );
};
