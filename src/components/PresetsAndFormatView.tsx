import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Globe,
  Info,
  Layers,
  Lock,
  Save,
  Square,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_PDF_SUITE_IDS,
  LEGACY_SIZE_PRESETS,
  PDF_SPEC_PRESETS,
  SIZE_PRESETS,
  WEBSITE_BANNER_PRESETS,
} from '../data/presets';
import {
  AlignmentMode,
  CustomDimensionPreset,
  FitMode,
  FormatSupportMap,
  OutputFormat,
  PdfSpecGroup,
  ProcessingConfig,
  UILanguage,
} from '../types/studio';
import { computeAspectRatioLabel, parseRatioString } from '../utils/imageHelpers';

interface PresetsAndFormatViewProps {
  language: UILanguage;
  config: ProcessingConfig;
  formatSupport: FormatSupportMap;
  customDimensions: CustomDimensionPreset[];
  canDelete?: boolean;
  isReadOnlyPreview?: boolean;
  wingBarNode?: React.ReactNode;
  taskAiStripNode?: React.ReactNode;
  onBlockedAction?: (msg: string) => void;
  onChange: (patch: Partial<ProcessingConfig>) => void;
  onSaveCustomDimension: (preset: Omit<CustomDimensionPreset, 'id' | 'createdAt'>) => void;
  onDeleteCustomDimension: (id: string) => void;
}

const PDF_GROUPS: Array<{ id: PdfSpecGroup; title: string; subtitle: string }> = [
  {
    id: 'ecommerce',
    title: '01. E-Commerce Elements',
    subtitle: 'Product Zoom (2048×2048), Thumbnails (300×300), Categories & Hero Banners',
  },
  {
    id: 'profile',
    title: '02. Profile Photos',
    subtitle: 'Universal 400×400, IG/FB 320×320, LinkedIn/X 400×400, YouTube 800×800, TikTok 200×200',
  },
  {
    id: 'cover',
    title: '03. Cover Photos & Headers',
    subtitle: 'Facebook 851×315, LinkedIn 1584×396, X 1500×500, YouTube 2560×1440',
  },
  {
    id: 'feed',
    title: '04. Feed Posts',
    subtitle: 'Square 1080×1080 (1:1), Vertical 1080×1350 (4:5), Landscape 1200×630',
  },
  {
    id: 'reels-stories',
    title: '05. Reels, Stories & Short-Form Covers',
    subtitle: '9:16 Cover / Thumbnail stills (1080×1920) for IG Reels/Stories, FB Reels, TikTok & YT Shorts',
  },
  {
    id: 'video-youtube',
    title: '06. YouTube & Video Still Frames',
    subtitle: 'YouTube Thumbnail 1280×720, Full HD 1920×1080, and 4K 3840×2160 still graphics',
  },
];

const FIT_MODES: Array<{ id: FitMode; label: string; desc: string }> = [
  { id: 'fit-inside', label: 'Fit Inside', desc: 'Preserves entire product without cropping' },
  { id: 'crop-fill', label: 'Crop to Fill', desc: 'Fills target frame using alignment' },
  { id: 'center-crop', label: 'Center Crop', desc: 'Crops evenly around center subject' },
  { id: 'background-fill', label: 'Background Fill', desc: 'Fits inside with custom canvas fill' },
  { id: 'stretch', label: 'Stretch', desc: 'Forces exact dimensions (may distort!)' },
];

const ALIGNMENTS: AlignmentMode[] = [
  'top-left',
  'top',
  'top-right',
  'left',
  'center',
  'right',
  'bottom-left',
  'bottom',
  'bottom-right',
];

const QUALITY_PRESETS: Array<100 | 95 | 90 | 85 | 80> = [100, 95, 90, 85, 80];

export const PresetsAndFormatView: React.FC<PresetsAndFormatViewProps> = ({
  language,
  config,
  formatSupport,
  customDimensions,
  canDelete = false,
  isReadOnlyPreview = false,
  wingBarNode,
  taskAiStripNode,
  onBlockedAction,
  onChange,
  onSaveCustomDimension,
  onDeleteCustomDimension,
}) => {
  const [showLegacy, setShowLegacy] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState('');
  const [presetCatInput, setPresetCatInput] = useState('Central Hero Banner');

  const enabledSet = new Set(config.enabledPdfPresetIds || DEFAULT_PDF_SUITE_IDS);
  const orientation =
    config.width > config.height
      ? 'Landscape'
      : config.height > config.width
      ? 'Portrait'
      : 'Square';
  const liveRatio = computeAspectRatioLabel(config.width, config.height);

  const selectSinglePreset = (presetId: string) => {
    const p = SIZE_PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    onChange({
      executionMode: 'single-preset',
      activePresetId: p.id,
      platform: p.platform,
      width: p.width,
      height: p.height,
      customRatio: p.ratioLabel,
    });
  };

  const togglePdfPresetInSuite = (presetId: string) => {
    const next = new Set(enabledSet);
    if (next.has(presetId)) {
      if (next.size > 1) next.delete(presetId);
    } else {
      next.add(presetId);
    }
    const preset = SIZE_PRESETS.find((x) => x.id === presetId);
    onChange({
      enabledPdfPresetIds: Array.from(next),
      ...(preset
        ? {
            activePresetId: preset.id,
            platform: preset.platform,
            width: preset.width,
            height: preset.height,
            customRatio: preset.ratioLabel,
          }
        : {}),
    });
  };

  const applyPdfGroupPack = (pack: 'core' | 'all' | 'ecommerce' | 'social' | 'website') => {
    let ids: string[] = [];
    if (pack === 'core') {
      ids = [...DEFAULT_PDF_SUITE_IDS];
    } else if (pack === 'all') {
      ids = PDF_SPEC_PRESETS.map((p) => p.id);
    } else if (pack === 'ecommerce') {
      ids = PDF_SPEC_PRESETS.filter((p) => p.pdfGroup === 'ecommerce').map((p) => p.id);
    } else if (pack === 'website') {
      ids = WEBSITE_BANNER_PRESETS.map((p) => p.id);
    } else {
      ids = PDF_SPEC_PRESETS.filter((p) => p.pdfGroup !== 'ecommerce').map((p) => p.id);
    }
    onChange({
      executionMode: 'pdf-suite',
      enabledPdfPresetIds: ids,
    });
  };

  const handleWidthChange = (newW: number) => {
    const w = Math.max(16, Math.min(8000, newW || 16));
    if (config.maintainAspectRatio) {
      const ratio = parseRatioString(config.customRatio) || config.width / config.height;
      const newH = Math.max(16, Math.round(w / ratio));
      onChange({
        executionMode: 'single-preset',
        activePresetId: 'custom',
        platform: 'CUSTOM',
        width: w,
        height: newH,
      });
    } else {
      onChange({
        executionMode: 'single-preset',
        activePresetId: 'custom',
        platform: 'CUSTOM',
        width: w,
        customRatio: computeAspectRatioLabel(w, config.height),
      });
    }
  };

  const handleHeightChange = (newH: number) => {
    const h = Math.max(16, Math.min(8000, newH || 16));
    if (config.maintainAspectRatio) {
      const ratio = parseRatioString(config.customRatio) || config.width / config.height;
      const newW = Math.max(16, Math.round(h * ratio));
      onChange({
        executionMode: 'single-preset',
        activePresetId: 'custom',
        platform: 'CUSTOM',
        width: newW,
        height: h,
      });
    } else {
      onChange({
        executionMode: 'single-preset',
        activePresetId: 'custom',
        platform: 'CUSTOM',
        height: h,
        customRatio: computeAspectRatioLabel(config.width, h),
      });
    }
  };

  const applyResolutionTier = (targetLongSide: number) => {
    const ratio = config.width / Math.max(1, config.height);
    const w = ratio >= 1 ? targetLongSide : Math.max(16, Math.round(targetLongSide * ratio));
    const h = ratio >= 1 ? Math.max(16, Math.round(targetLongSide / ratio)) : targetLongSide;
    onChange({
      executionMode: 'single-preset',
      activePresetId: 'custom',
      width: w,
      height: h,
      customRatio: computeAspectRatioLabel(w, h),
    });
  };

  const handleRatioSelect = (ratioStr: string) => {
    const r = parseRatioString(ratioStr);
    if (r) {
      const newH = Math.max(16, Math.round(config.width / r));
      onChange({
        activePresetId: 'custom',
        customRatio: ratioStr,
        height: newH,
        maintainAspectRatio: true,
      });
    } else {
      onChange({ customRatio: ratioStr, maintainAspectRatio: false });
    }
  };

  return (
    <div className="space-y-6">
      {wingBarNode}
      {taskAiStripNode}
      {/* Custom Dimensions, 1K/2K/4K, DPI, Safe Area & Saved Presets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {language === 'bn'
                  ? 'কাস্টম মাপ ও রেশিও ইঞ্জিন (কোনো সীমাবদ্ধতা নেই)'
                  : 'Universal Custom Dimension & Measurement Engine'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Enter any Width × Height (e.g., 750×1000, 1080×1440, 2400×2400, 4000×4000), scale to 1K/2K/4K, or save reusable presets.
              </p>
            </div>
            <span className="text-[11px] font-mono bg-slate-100 text-slate-800 px-2 py-1 rounded">
              {orientation} · {liveRatio}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Width (px)</label>
              <input
                type="number"
                min={16}
                max={8000}
                value={config.width}
                onChange={(e) => handleWidthChange(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Height (px)</label>
              <input
                type="number"
                min={16}
                max={8000}
                value={config.height}
                onChange={(e) => handleHeightChange(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Aspect Ratio</label>
              <select
                value={config.customRatio}
                onChange={(e) => handleRatioSelect(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg bg-white"
              >
                {[
                  '1:1',
                  '4:5',
                  '3:4',
                  '5:6',
                  '9:16',
                  '16:9',
                  '1.91:1',
                  '2:1',
                  '2.95:1',
                  '3:1',
                  '3.2:1',
                  '4:1',
                  '3:2',
                  '2:3',
                  'free',
                ].map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 1K / 2K / 4K, DPI, Safe Area, Margins */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Resolution Tier</label>
              <div className="flex gap-1">
                {[
                  { label: '1K', px: 1024 },
                  { label: '2K', px: 2048 },
                  { label: '4K', px: 3840 },
                ].map((tier) => (
                  <button
                    key={tier.label}
                    type="button"
                    onClick={() => applyResolutionTier(tier.px)}
                    className="flex-1 py-1.5 text-[11px] font-mono border border-slate-300 rounded hover:bg-slate-100"
                  >
                    {tier.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Print / Export DPI</label>
              <select
                value={config.dpi || 72}
                onChange={(e) => onChange({ dpi: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-lg bg-white"
              >
                <option value={72}>72 DPI (Web)</option>
                <option value={150}>150 DPI</option>
                <option value={300}>300 DPI (Print)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Safe Area (%)</label>
              <input
                type="number"
                min={0}
                max={30}
                value={config.safeZonePercent ?? 8}
                onChange={(e) => onChange({ safeZonePercent: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Outer Margin (px)</label>
              <input
                type="number"
                min={0}
                max={300}
                value={config.marginPx ?? 0}
                onChange={(e) => onChange({ marginPx: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={config.maintainAspectRatio}
              onChange={(e) => onChange({ maintainAspectRatio: e.target.checked })}
              className="rounded border-slate-300"
            />
            Maintain Aspect Ratio automatically when changing Width or Height
          </label>

          {/* Fit Modes */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700">Fit, Cropping &amp; Framing Mode</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {FIT_MODES.map((m) => {
                const active = config.fitMode === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => onChange({ fitMode: m.id })}
                    className={`text-left p-2.5 rounded-lg border ${
                      active
                        ? 'border-blue-600 bg-blue-50/50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs font-semibold text-slate-900">{m.label}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{m.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {config.fitMode === 'stretch' && (
            <div className="flex items-start gap-2.5 p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">Distortion Warning:</span> Stretch mode alters proportions when ratios differ.
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">Canvas Padding (px)</span>
                <span className="font-mono tabular-nums text-slate-900">{config.padding} px</span>
              </div>
              <input
                type="range"
                min={0}
                max={240}
                step={4}
                value={config.padding}
                onChange={(e) => onChange({ padding: Number(e.target.value) })}
                className="w-full"
              />

              <label className="block text-xs font-medium text-slate-700 pt-2">
                Background Fill Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={config.backgroundFillColor}
                  onChange={(e) => onChange({ backgroundFillColor: e.target.value })}
                  disabled={config.transparentBackground}
                  className="w-9 h-9 rounded border border-slate-300 cursor-pointer disabled:opacity-40"
                />
                <input
                  type="text"
                  value={config.backgroundFillColor}
                  onChange={(e) => onChange({ backgroundFillColor: e.target.value })}
                  disabled={config.transparentBackground}
                  className="flex-1 px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-slate-700">
                Subject Alignment Grid
              </span>
              <div className="grid grid-cols-3 gap-1.5 w-36">
                {ALIGNMENTS.map((al) => (
                  <button
                    key={al}
                    onClick={() => onChange({ alignment: al })}
                    className={`h-8 text-[10px] font-mono rounded border ${
                      config.alignment === al
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                    title={al}
                  >
                    {al
                      .split('-')
                      .map((w) => w[0].toUpperCase())
                      .join('')}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Save Custom Measurement Preset */}
          <div className="pt-3 border-t border-slate-200 space-y-2">
            <div className="text-xs font-semibold text-slate-900">
              {language === 'bn' ? 'কাস্টম মাপের প্রিসেট সেভ করুন' : 'Save Current Custom Measurement Preset'}
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={presetNameInput}
                onChange={(e) => setPresetNameInput(e.target.value)}
                placeholder="Preset name (e.g., Daraz Mobile Hero 2400)"
                className="flex-1 min-w-[160px] px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={presetCatInput}
                onChange={(e) => setPresetCatInput(e.target.value)}
                placeholder="Category"
                className="w-36 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
              <button
                type="button"
                onClick={() => {
                  if (!presetNameInput.trim()) return;
                  onSaveCustomDimension({
                    name: presetNameInput.trim(),
                    width: config.width,
                    height: config.height,
                    dpi: config.dpi || 72,
                    ratioLabel: liveRatio,
                    orientation,
                    safeZonePercent: config.safeZonePercent ?? 8,
                    marginPx: config.marginPx ?? 0,
                    paddingPx: config.padding,
                    appliedCategories: [presetCatInput.trim() || 'Website'],
                  });
                  setPresetNameInput('');
                }}
                disabled={!presetNameInput.trim()}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white rounded-lg disabled:opacity-40"
                style={{ backgroundColor: 'var(--brand-accent)' }}
              >
                <Save className="w-3.5 h-3.5" />
                Save Preset
              </button>
            </div>

            {customDimensions.length > 0 && (
              <div className="space-y-1.5 pt-2">
                {customDimensions.map((cd) => (
                  <div
                    key={cd.id}
                    className="flex items-center justify-between gap-2 p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          executionMode: 'single-preset',
                          activePresetId: 'custom',
                          width: cd.width,
                          height: cd.height,
                          dpi: cd.dpi,
                          customRatio: cd.ratioLabel,
                          safeZonePercent: cd.safeZonePercent,
                          marginPx: cd.marginPx,
                          padding: cd.paddingPx,
                        })
                      }
                      className="text-left flex-1 truncate hover:text-blue-700"
                    >
                      <strong>{cd.name}</strong> ·{' '}
                      <span className="font-mono">
                        {cd.width}×{cd.height} ({cd.orientation}, {cd.dpi} DPI)
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={!canDelete}
                      onClick={() => {
                        if (!canDelete) {
                          onBlockedAction?.('প্রিসেট ডিলিট করা লক আছে — শুধুমাত্র Admin ডিলিট করতে পারবেন।');
                          return;
                        }
                        onDeleteCustomDimension(cd.id);
                      }}
                      className="text-slate-400 hover:text-red-600 p-1 disabled:opacity-45 disabled:cursor-not-allowed"
                      title={canDelete ? 'Delete preset' : 'ডিলিট লক (শুধুমাত্র অ্যাডমিন)'}
                    >
                      {canDelete ? <Trash2 className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Image Format & Encoder Quality */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900">
            Output Format &amp; Encoder Quality
          </h2>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700">Output Format</label>
            <div className="grid grid-cols-5 gap-2">
              {(['jpg', 'jpeg', 'png', 'webp', 'avif'] as OutputFormat[]).map((fmt) => {
                const supported = formatSupport[fmt];
                const active = config.format === fmt;
                return (
                  <button
                    key={fmt}
                    disabled={!supported}
                    onClick={() =>
                      onChange({
                        format: fmt,
                        ...(fmt === 'jpg' || fmt === 'jpeg'
                          ? { transparentBackground: false }
                          : {}),
                      })
                    }
                    className={`py-2 px-2 rounded-lg border text-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                      active
                        ? 'border-blue-600 bg-blue-50/60 text-slate-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs font-mono font-semibold uppercase">{fmt}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      {supported ? 'Ready' : 'N/A'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700">
                Encoder Quality Setting
              </label>
              <span className="text-xs font-mono font-semibold text-slate-900 tabular-nums">
                {config.format === 'png' ? 'Lossless (PNG)' : `${config.quality}%`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {QUALITY_PRESETS.map((q) => (
                <button
                  key={q}
                  disabled={config.format === 'png'}
                  onClick={() => onChange({ qualityPreset: q, quality: q })}
                  className={`px-3 py-1.5 text-xs font-mono rounded-lg border disabled:opacity-40 ${
                    config.qualityPreset === q && config.quality === q
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {q}%
                </button>
              ))}
            </div>

            <input
              type="range"
              min={15}
              max={100}
              disabled={config.format === 'png'}
              value={config.quality}
              onChange={(e) =>
                onChange({ qualityPreset: 'custom', quality: Number(e.target.value) })
              }
              className="w-full disabled:opacity-40"
            />

            <div className="flex items-start gap-2 p-3 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-600">
              <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <span>
                Logos and products are automatically fitted cleanly inside updated dimensions so changing canvas ratio never distorts aspect ratios unless Stretch mode is explicitly selected.
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Max File Size Target (KB, optional)
              </label>
              <input
                type="number"
                min={20}
                max={20000}
                placeholder="No cap (e.g. 500)"
                value={config.maxFileSizeKB ?? ''}
                onChange={(e) =>
                  onChange({
                    maxFileSizeKB: e.target.value ? Math.max(20, Number(e.target.value)) : null,
                  })
                }
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>

            <div className="space-y-2.5 text-xs text-slate-700">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.transparentBackground}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    onChange({
                      transparentBackground: checked,
                      ...(checked && (config.format === 'jpg' || config.format === 'jpeg')
                        ? { format: 'png' }
                        : {}),
                    });
                  }}
                  className="rounded border-slate-300"
                />
                Preserve transparent background (auto PNG)
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.srgbOutput}
                  onChange={(e) => onChange({ srgbOutput: e.target.checked })}
                  className="rounded border-slate-300"
                />
                Force sRGB web color output
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.stripMetadata}
                  onChange={(e) => onChange({ stripMetadata: e.target.checked })}
                  className="rounded border-slate-300"
                />
                Strip EXIF metadata on export
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* SOP 12 Recommended Website Banner Presets */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Globe className="w-4 h-4 text-blue-600" />
              Website Design Wing Recommended Banner Presets (12 Starting Sizes)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Starting presets inspired by Amazon, Daraz, Rokomari, Shajgoj &amp; Flipkart — switch or enter any custom dimensions above anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={() => applyPdfGroupPack('website')}
            className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200"
          >
            Select All 12 Website Sizes in Suite
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
          {WEBSITE_BANNER_PRESETS.map((preset) => {
            const isChecked =
              config.executionMode === 'pdf-suite'
                ? enabledSet.has(preset.id)
                : config.activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  config.executionMode === 'pdf-suite'
                    ? togglePdfPresetInSuite(preset.id)
                    : selectSinglePreset(preset.id)
                }
                className={`text-left p-3 rounded-lg border transition-colors ${
                  isChecked
                    ? 'border-blue-600 bg-blue-50/50'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 truncate">
                    {preset.name}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">{preset.ratioLabel}</span>
                </div>
                <div className="text-[11px] font-mono text-slate-700 mt-1 tabular-nums">
                  {preset.width} × {preset.height} px · {preset.deviceType}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Existing PDF Multi-Platform Suite Preserved */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900">
              E-Commerce &amp; Social Media PDF Size Standard
            </h2>
            <p className="text-xs text-slate-600">
              Preserved multi-platform PDF suite rulebook saved locally across sessions.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
            <button
              onClick={() => onChange({ executionMode: 'pdf-suite' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                config.executionMode === 'pdf-suite'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Multi-Platform Suite ({enabledSet.size} sizes / file)
            </button>
            <button
              onClick={() => onChange({ executionMode: 'single-preset' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                config.executionMode === 'single-preset'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Square className="w-3.5 h-3.5" />
              Single Size Mode ({config.width}×{config.height})
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
          <button
            onClick={() => applyPdfGroupPack('core')}
            className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100"
          >
            Core PDF Suite ({DEFAULT_PDF_SUITE_IDS.length})
          </button>
          <button
            onClick={() => applyPdfGroupPack('all')}
            className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100"
          >
            All PDF Sizes ({PDF_SPEC_PRESETS.length})
          </button>
          <button
            onClick={() => applyPdfGroupPack('ecommerce')}
            className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100"
          >
            E-Commerce Only (6)
          </button>
          <button
            onClick={() => applyPdfGroupPack('social')}
            className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100"
          >
            Social Media Only (17)
          </button>
        </div>

        <div className="space-y-6 pt-2">
          {PDF_GROUPS.map((grp) => {
            const list = PDF_SPEC_PRESETS.filter((p) => p.pdfGroup === grp.id);
            return (
              <div key={grp.id} className="space-y-2.5">
                <div className="border-b border-slate-200 pb-1.5">
                  <div className="text-xs font-semibold text-slate-900">{grp.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{grp.subtitle}</div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {list.map((preset) => {
                    const isChecked =
                      config.executionMode === 'pdf-suite'
                        ? enabledSet.has(preset.id)
                        : config.activePresetId === preset.id;

                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          config.executionMode === 'pdf-suite'
                            ? togglePdfPresetInSuite(preset.id)
                            : selectSinglePreset(preset.id)
                        }
                        className={`text-left p-3.5 rounded-lg border transition-colors flex flex-col justify-between gap-2 ${
                          isChecked
                            ? 'border-blue-600 bg-blue-50/50'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2 min-w-0">
                            <span
                              className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                isChecked
                                  ? 'bg-slate-900 border-slate-900 text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {isChecked && <Check className="w-3 h-3" />}
                            </span>
                            <span className="text-xs font-semibold text-slate-900 leading-snug">
                              {preset.name}
                            </span>
                          </div>
                          <span className="text-[11px] font-mono text-slate-600 tabular-nums shrink-0">
                            {preset.ratioLabel}
                          </span>
                        </div>

                        <div className="pl-6 space-y-0.5">
                          <div className="text-[11px] font-mono text-slate-800 tabular-nums">
                            {preset.width} × {preset.height} px · {preset.platform}
                          </div>
                          {preset.safeZoneNote && (
                            <div className="text-[11px] text-amber-800">{preset.safeZoneNote}</div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Collapsible Legacy Presets */}
        <div className="pt-3 border-t border-slate-200">
          <button
            type="button"
            onClick={() => setShowLegacy((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900"
          >
            {showLegacy ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            Legacy Presets ({LEGACY_SIZE_PRESETS.length} original presets preserved)
          </button>

          {showLegacy && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 mt-3">
              {LEGACY_SIZE_PRESETS.map((preset) => {
                const isChecked =
                  config.executionMode === 'pdf-suite'
                    ? enabledSet.has(preset.id)
                    : config.activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      config.executionMode === 'pdf-suite'
                        ? togglePdfPresetInSuite(preset.id)
                        : selectSinglePreset(preset.id)
                    }
                    className={`text-left p-3 rounded-lg border transition-colors ${
                      isChecked
                        ? 'border-blue-600 bg-blue-50/50'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 truncate">
                        {preset.name}
                      </span>
                      <span className="text-[11px] font-mono text-slate-600 tabular-nums">
                        {preset.ratioLabel}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-700 mt-1 tabular-nums">
                      {preset.width} × {preset.height} px
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
