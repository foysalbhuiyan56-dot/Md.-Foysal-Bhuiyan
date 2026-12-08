import React, { useEffect, useMemo, useState } from 'react';
import { Check, Palette, Plus, Search, Upload } from 'lucide-react';
import { BACKGROUND_COLLECTIONS } from '../data/backgrounds';
import {
  BackgroundCollectionName,
  BackgroundPreset,
  PatternKind,
  UILanguage,
} from '../types/studio';

interface BackgroundLibraryViewProps {
  language: UILanguage;
  backgrounds: BackgroundPreset[];
  selectedBackgroundIds: string[];
  isReadOnlyPreview?: boolean;
  externalSearchQuery?: string;
  wingBarNode?: React.ReactNode;
  taskAiStripNode?: React.ReactNode;
  onBlockedAction?: (msg: string) => void;
  onToggleSelectBackground: (id: string) => void;
  onApplyBackgroundToActiveTemplate: (bg: BackgroundPreset) => void;
  onSaveCustomBackground: (bg: BackgroundPreset) => void;
}

function hexToRgbString(hex: string): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return 'rgb(255, 255, 255)';
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
}

export const BackgroundLibraryView: React.FC<BackgroundLibraryViewProps> = ({
  language,
  backgrounds,
  selectedBackgroundIds,
  isReadOnlyPreview = false,
  externalSearchQuery,
  wingBarNode,
  taskAiStripNode,
  onBlockedAction,
  onToggleSelectBackground,
  onApplyBackgroundToActiveTemplate,
  onSaveCustomBackground,
}) => {
  const [collectionFilter, setCollectionFilter] = useState<'ALL' | BackgroundCollectionName>('ALL');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (externalSearchQuery !== undefined) {
      setSearch(externalSearchQuery);
    }
  }, [externalSearchQuery]);
  const [customName, setCustomName] = useState('Custom Studio Backdrop');
  const [fillType, setFillType] = useState<'solid' | 'gradient'>('gradient');
  const [color1, setColor1] = useState('#0F172A');
  const [color2, setColor2] = useState('#1D4ED8');
  const [angle, setAngle] = useState(135);
  const [pattern, setPattern] = useState<PatternKind>('spotlight');
  const [patternColor, setPatternColor] = useState('#60A5FA');
  const [patternOpacity, setPatternOpacity] = useState(0.2);
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return backgrounds.filter((b) => {
      if (collectionFilter !== 'ALL' && b.collection !== collectionFilter) return false;
      if (
        q &&
        !b.name.toLowerCase().includes(q) &&
        !b.nameBn.toLowerCase().includes(q) &&
        !b.collection.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [backgrounds, collectionFilter, search]);

  const handleUploadBgImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const customBg: BackgroundPreset = {
        id: `bg-upload-${Date.now()}`,
        name: file.name.replace(/\.[^/.]+$/, ''),
        nameBn: `কাস্টম ব্যাকগ্রাউন্ড (${file.name})`,
        collection: 'Custom Uploaded Backgrounds',
        fillType: 'image',
        fillColor: '#FFFFFF',
        gradientStart: '#FFFFFF',
        gradientEnd: '#E2E8F0',
        gradientAngle: 135,
        patternKind: 'none',
        patternColor: '#0F172A',
        patternOpacity: 0,
        imageDataUrl: reader.result,
        isCustom: true,
      };
      onSaveCustomBackground(customBg);
      onApplyBackgroundToActiveTemplate(customBg);
      setNotice(`আপলোডকৃত ব্যাকগ্রাউন্ড "${customBg.name}" সেভ ও প্রয়োগ করা হয়েছে।`);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {language === 'bn'
              ? `ব্যাকগ্রাউন্ড ডিজাইন লাইব্রেরি (${backgrounds.length}+ স্টুডিও ব্যাকগ্রাউন্ড)`
              : `Background Design Library (${backgrounds.length}+ Studio Backdrops)`}
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            {language === 'bn'
              ? '১৫টি ক্যাটাগরিতে সলিড কালার, গ্র্যাডিয়েন্ট, টেক্সচার, ওয়েভ, স্পটলাইট ও কাস্টম ছবি আপলোডের সুবিধা। যেকোনো ব্যাকগ্রাউন্ড কাস্টমাইজ ও সেভ করুন।'
              : '15 collections including Solid, Gradient, Abstract, Minimalist, Corporate, E-commerce, Healthcare, Seasonal, Texture & Custom Uploaded Backdrops.'}
          </p>
        </div>

        <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white rounded-lg cursor-pointer shrink-0 whitespace-nowrap" style={{ backgroundColor: 'var(--brand-accent)' }}>
          <Upload className="w-3.5 h-3.5" />
          Upload Custom Background
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              if (isReadOnlyPreview) {
                onBlockedAction?.('এক্সেস নেই আপনার — ব্যাকগ্রাউন্ড আপলোড করতে এক্সেস রিকোয়েস্ট পাঠান।');
                return;
              }
              const f = e.target.files?.[0];
              if (f) handleUploadBgImage(f);
              e.target.value = '';
            }}
          />
        </label>
      </div>

      {wingBarNode}
      {taskAiStripNode}

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg px-4 py-2.5 text-xs flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Custom HEX / RGB / Gradient / Pattern Designer */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              Custom Background Builder (HEX / RGB / Gradient / Pattern)
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-medium text-slate-700">Name</span>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-slate-700">Fill Type</span>
              <select
                value={fillType}
                onChange={(e) => setFillType(e.target.value as 'solid' | 'gradient')}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="solid">Solid Color</option>
                <option value="gradient">Linear Gradient</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-medium text-slate-700">Primary HEX</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={color1}
                  onChange={(e) => setColor1(e.target.value)}
                  className="w-9 h-9 rounded border border-slate-300"
                />
                <input
                  type="text"
                  value={color1}
                  onChange={(e) => setColor1(e.target.value)}
                  className="w-full px-2 py-1.5 font-mono border border-slate-300 rounded-lg"
                />
              </div>
            </label>
            <label className="space-y-1">
              <span className="font-medium text-slate-700">End HEX / Angle</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={color2}
                  onChange={(e) => setColor2(e.target.value)}
                  disabled={fillType === 'solid'}
                  className="w-9 h-9 rounded border border-slate-300 disabled:opacity-40"
                />
                <input
                  type="number"
                  min={0}
                  max={360}
                  value={angle}
                  onChange={(e) => setAngle(Number(e.target.value) || 0)}
                  className="w-full px-2 py-1.5 font-mono border border-slate-300 rounded-lg"
                  title="Gradient Angle"
                />
              </div>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-medium text-slate-700">Studio Pattern Overlay</span>
              <select
                value={pattern}
                onChange={(e) => setPattern(e.target.value as PatternKind)}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="none">None</option>
                <option value="spotlight">Spotlight Glow</option>
                <option value="radial-glow">Center Radial Glow</option>
                <option value="dots">Halftone Dots</option>
                <option value="grid">Architectural Grid</option>
                <option value="diagonal">Diagonal Lines</option>
                <option value="waves">Fluid Waves</option>
                <option value="arch">Minimal Studio Arch</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-medium text-slate-700">Pattern Color</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={patternColor}
                  onChange={(e) => setPatternColor(e.target.value)}
                  className="w-9 h-9 rounded border border-slate-300"
                />
                <span className="text-[11px] font-mono text-slate-500">{hexToRgbString(color1)}</span>
              </div>
            </label>
            <label className="space-y-1">
              <span className="font-medium text-slate-700">
                Pattern Opacity ({Math.round(patternOpacity * 100)}%)
              </span>
              <input
                type="range"
                min={0.05}
                max={0.6}
                step={0.05}
                value={patternOpacity}
                onChange={(e) => setPatternOpacity(Number(e.target.value))}
                className="w-full mt-2"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                const bg: BackgroundPreset = {
                  id: `bg-custom-${Date.now()}`,
                  name: customName.trim() || 'Custom Backdrop',
                  nameBn: customName.trim() || 'কাস্টম ব্যাকগ্রাউন্ড',
                  collection: 'Custom Uploaded Backgrounds',
                  fillType,
                  fillColor: color1,
                  gradientStart: color1,
                  gradientEnd: color2,
                  gradientAngle: angle,
                  patternKind: pattern,
                  patternColor,
                  patternOpacity,
                  isCustom: true,
                };
                onSaveCustomBackground(bg);
                onApplyBackgroundToActiveTemplate(bg);
                setNotice(`Saved & applied "${bg.name}" to active template.`);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white rounded-lg"
              style={{ backgroundColor: 'var(--brand-accent)' }}
            >
              <Plus className="w-3.5 h-3.5" />
              Save &amp; Apply to Active Design
            </button>
          </div>
        </div>

        {/* Live Custom Backdrop Swatch */}
        <div className="flex flex-col gap-2">
          <div className="text-xs font-medium text-slate-700">Live Backdrop Preview</div>
          <div
            className="flex-1 min-h-[150px] rounded-xl border border-slate-200 relative overflow-hidden flex items-end p-4"
            style={
              fillType === 'gradient'
                ? { background: `linear-gradient(${angle}deg, ${color1}, ${color2})` }
                : { backgroundColor: color1 }
            }
          >
            <div className="bg-white/90 backdrop-blur px-2.5 py-1 rounded text-[11px] font-mono text-slate-900">
              {fillType === 'solid' ? color1 : `${color1} → ${color2} (${angle}°)`} · {pattern}
            </div>
          </div>
        </div>
      </div>

      {/* Collection Tabs & Search */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search backgrounds…"
              className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
          <div className="text-xs text-slate-600 tabular-nums">
            Showing {filtered.length} backgrounds · {selectedBackgroundIds.length} selected for multi-variation
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCollectionFilter('ALL')}
            className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg border ${
              collectionFilter === 'ALL'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            All ({backgrounds.length})
          </button>
          {BACKGROUND_COLLECTIONS.map((col) => (
            <button
              key={col}
              type="button"
              onClick={() => setCollectionFilter(col)}
              className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg border ${
                collectionFilter === col
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              {col}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3">
          {filtered.map((bg) => {
            const selected = selectedBackgroundIds.includes(bg.id);
            const swatchStyle: React.CSSProperties =
              bg.fillType === 'image' && bg.imageDataUrl
                ? { backgroundImage: `url(${bg.imageDataUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
                : bg.fillType === 'gradient'
                ? { background: `linear-gradient(${bg.gradientAngle}deg, ${bg.gradientStart}, ${bg.gradientEnd})` }
                : { backgroundColor: bg.fillColor };
            return (
              <div
                key={bg.id}
                className={`border rounded-xl overflow-hidden bg-white flex flex-col ${
                  selected ? 'border-blue-600 ring-1 ring-blue-600' : 'border-slate-200'
                }`}
              >
                <div
                  onClick={() => onToggleSelectBackground(bg.id)}
                  className="h-24 w-full cursor-pointer relative border-b border-slate-100"
                  style={swatchStyle}
                >
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => onToggleSelectBackground(bg.id)}
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`Select ${bg.name}`}
                    className="absolute top-2 left-2 w-4 h-4 rounded border-slate-300 bg-white/90"
                  />
                </div>
                <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-900 truncate">{bg.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {language === 'bn' ? bg.nameBn : bg.collection}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 mt-0.5 truncate">
                      {bg.fillColor} · {bg.patternKind}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onApplyBackgroundToActiveTemplate(bg);
                      setNotice(`Applied "${bg.name}" to active design template.`);
                    }}
                    className="w-full inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md"
                  >
                    <Check className="w-3 h-3" />
                    Apply to Active
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
