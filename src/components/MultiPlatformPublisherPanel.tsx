import React from 'react';
import {
  CheckSquare,
  Sliders,
  Sparkles,
  Sun,
} from 'lucide-react';
import { MULTI_PLATFORM_STANDARDS } from '../data/platformStandards';
import {
  MultiPlatformId,
  MultiPlatformPublishConfig,
  OutputFormat,
  UILanguage,
} from '../types/studio';

interface MultiPlatformPublisherPanelProps {
  language: UILanguage;
  value: MultiPlatformPublishConfig;
  onChange: (next: MultiPlatformPublishConfig) => void;
}

export const MultiPlatformPublisherPanel: React.FC<MultiPlatformPublisherPanelProps> = ({
  language,
  value,
  onChange,
}) => {
  const togglePlatform = (id: MultiPlatformId) => {
    const exists = value.selectedPlatforms.includes(id);
    const nextList = exists
      ? value.selectedPlatforms.filter((p) => p !== id)
      : [...value.selectedPlatforms, id];
    onChange({
      ...value,
      selectedPlatforms: nextList,
    });
  };

  const selectAll = () => {
    onChange({
      ...value,
      selectedPlatforms: MULTI_PLATFORM_STANDARDS.map((s) => s.id),
    });
  };

  const clearAll = () => {
    onChange({
      ...value,
      selectedPlatforms: [],
    });
  };

  const brightnessDelta = value.customBrightness - 100;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-blue-700" />
            {language === 'bn'
              ? 'মাল্টি-প্ল্যাটফর্ম সিলেক্টর (Google, Meta, FB, IG, YouTube, TikTok, WhatsApp, Messenger, Imo, Website)'
              : 'Multi-Platform Publisher (11 Platforms + Auto Standard vs Custom)'}
          </h2>
          <p className="text-[11px] text-slate-600 mt-0.5">
            {language === 'bn'
              ? 'একাধিক প্ল্যাটফর্ম মার্ক করুন — Customize চালু থাকলে আপনার মাপ ও ব্রাইটনেস হবে, আর বন্ধ থাকলে অটোমেটিক প্রতিটি প্ল্যাটফর্মের স্ট্যান্ডার্ড রেশিও, পিক্সেল ও রেজোলিউশন বজায় থাকবে।'
              : 'Mark multiple platforms: enable Customize for uniform manual specs, or leave OFF for Automatic Platform Standards (pixels, ratio, DPI, brightness & max KB).'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={selectAll}
            className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 font-medium"
          >
            {language === 'bn' ? 'সব ১১টি মার্ক করুন' : 'Mark All 11'}
          </button>
          <button
            type="button"
            onClick={clearAll}
            className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
          >
            {language === 'bn' ? 'মুছুন' : 'Clear'}
          </button>
        </div>
      </div>

      {/* 11 Platform Checkboxes */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
        {MULTI_PLATFORM_STANDARDS.map((spec) => {
          const checked = value.selectedPlatforms.includes(spec.id);
          return (
            <label
              key={spec.id}
              className={`p-2.5 rounded-lg border text-xs cursor-pointer flex items-start gap-2.5 transition-colors ${
                checked
                  ? 'bg-blue-50/70 border-blue-500 text-slate-900'
                  : 'bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => togglePlatform(spec.id)}
                className="mt-0.5 rounded border-slate-300 text-blue-700"
              />
              <div className="min-w-0">
                <div className="font-semibold truncate">
                  {language === 'bn' ? spec.nameBn : spec.name}
                </div>
                <div className="text-[10px] text-slate-500 font-mono truncate">
                  {value.customizeMode
                    ? `${value.customWidth}×${value.customHeight} (Custom)`
                    : `${spec.width}×${spec.height} · ${spec.ratioLabel} · ${spec.dpi} DPI`}
                </div>
              </div>
            </label>
          );
        })}
      </div>

      {/* Mode Switch: Auto Standard vs Customize Mode */}
      <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs">
          {value.customizeMode ? (
            <Sliders className="w-4 h-4 text-blue-700 shrink-0" />
          ) : (
            <Sparkles className="w-4 h-4 text-emerald-700 shrink-0" />
          )}
          <div>
            <div className="font-bold text-slate-900">
              {value.customizeMode
                ? language === 'bn'
                  ? 'কাস্টমাইজ মোড চালু — আপনার সেট করা সাইজ ও ব্রাইটনেস সব প্ল্যাটফর্মে প্রযোজ্য হবে'
                  : 'Customize Mode ON — Custom dimensions & brightness applied to all marked platforms'
                : language === 'bn'
                ? 'অটো প্ল্যাটফর্ম স্ট্যান্ডার্ড চালু — প্রতিটি প্ল্যাটফর্ম নিজস্ব সাইজ, রেশিও, পিক্সেল ও রেজোলিউশন বজায় রাখবে'
                : 'Auto Platform Standard ON — Each marked platform enforces its exact official ratio, pixels, DPI & brightness'}
            </div>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-300 cursor-pointer text-xs font-semibold text-slate-800 shrink-0">
          <input
            type="checkbox"
            checked={value.customizeMode}
            onChange={(e) =>
              onChange({
                ...value,
                customizeMode: e.target.checked,
              })
            }
            className="rounded border-slate-300 text-blue-700"
          />
          <span>{language === 'bn' ? 'কাস্টমাইজ অপশন (Customize)' : 'Customize Options'}</span>
        </label>
      </div>

      {/* Custom Controls when Customize Mode is ON */}
      {value.customizeMode && (
        <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/40 space-y-4 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Width (px)</span>
              <input
                type="number"
                min={100}
                max={6000}
                value={value.customWidth}
                onChange={(e) =>
                  onChange({ ...value, customWidth: Math.max(100, Number(e.target.value) || 1200) })
                }
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Height (px)</span>
              <input
                type="number"
                min={100}
                max={6000}
                value={value.customHeight}
                onChange={(e) =>
                  onChange({ ...value, customHeight: Math.max(100, Number(e.target.value) || 1200) })
                }
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Resolution (DPI)</span>
              <select
                value={value.customDpi}
                onChange={(e) => onChange({ ...value, customDpi: Number(e.target.value) || 72 })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
              >
                <option value={72}>72 DPI (Web Fast)</option>
                <option value={96}>96 DPI (HD Display)</option>
                <option value={150}>150 DPI (High Detail)</option>
                <option value={300}>300 DPI (Print Quality)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Format</span>
              <select
                value={value.customFormat}
                onChange={(e) => onChange({ ...value, customFormat: e.target.value as OutputFormat })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
              >
                <option value="png">PNG (Lossless)</option>
                <option value="jpg">JPG (Web Standard)</option>
                <option value="webp">WebP (Lightweight)</option>
                <option value="avif">AVIF (Ultra Compact)</option>
              </select>
            </label>
          </div>

          {/* Brightness +/- Slider + Contrast, Saturation, Sharpness */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            <label className="space-y-1">
              <span className="font-semibold text-slate-800 flex items-center justify-between">
                <span className="inline-flex items-center gap-1">
                  <Sun className="w-3.5 h-3.5 text-amber-600" />
                  {language === 'bn' ? 'ব্রাইটনেস কমানো/বাড়ানো' : 'Brightness'}
                </span>
                <span className="font-mono text-blue-700">
                  {brightnessDelta >= 0 ? `+${brightnessDelta}%` : `${brightnessDelta}%`}
                </span>
              </span>
              <input
                type="range"
                min={50}
                max={150}
                value={value.customBrightness}
                onChange={(e) =>
                  onChange({ ...value, customBrightness: Number(e.target.value) })
                }
                className="w-full accent-blue-700"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-slate-800 flex items-center justify-between">
                <span>{language === 'bn' ? 'কনট্রাস্ট' : 'Contrast'}</span>
                <span className="font-mono">{value.customContrast}%</span>
              </span>
              <input
                type="range"
                min={60}
                max={150}
                value={value.customContrast}
                onChange={(e) => onChange({ ...value, customContrast: Number(e.target.value) })}
                className="w-full accent-blue-700"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-slate-800 flex items-center justify-between">
                <span>{language === 'bn' ? 'স্যাচুরেশন' : 'Saturation'}</span>
                <span className="font-mono">{value.customSaturation}%</span>
              </span>
              <input
                type="range"
                min={50}
                max={160}
                value={value.customSaturation}
                onChange={(e) => onChange({ ...value, customSaturation: Number(e.target.value) })}
                className="w-full accent-blue-700"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-slate-800 flex items-center justify-between">
                <span>{language === 'bn' ? 'শার্পনেস (রেজোলিউশন)' : 'Sharpness'}</span>
                <span className="font-mono">{value.customSharpness}</span>
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={value.customSharpness}
                onChange={(e) => onChange({ ...value, customSharpness: Number(e.target.value) })}
                className="w-full accent-blue-700"
              />
            </label>
          </div>
        </div>
      )}

      {/* Auto Standard Preview Table when Customize OFF */}
      {!value.customizeMode && value.selectedPlatforms.length > 0 && (
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-[11px] text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-2 px-3">Platform</th>
                <th className="py-2 px-3">Pixels (W×H)</th>
                <th className="py-2 px-3">Ratio</th>
                <th className="py-2 px-3">DPI / Format</th>
                <th className="py-2 px-3">Auto Brightness &amp; Clarity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {MULTI_PLATFORM_STANDARDS.filter((s) => value.selectedPlatforms.includes(s.id)).map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="py-1.5 px-3 font-semibold text-slate-900">
                    {language === 'bn' ? s.nameBn : s.name}
                  </td>
                  <td className="py-1.5 px-3 font-mono">
                    {s.width}×{s.height}
                  </td>
                  <td className="py-1.5 px-3 font-mono">{s.ratioLabel}</td>
                  <td className="py-1.5 px-3 font-mono">
                    {s.dpi} DPI · {s.recommendedFormat.toUpperCase()}
                    {s.maxFileSizeKB ? ` (≤${s.maxFileSizeKB}KB)` : ''}
                  </td>
                  <td className="py-1.5 px-3 text-slate-600">
                    Bright {s.autoFilters.brightness}% · Sharp +{s.autoFilters.sharpness} · Safe {s.safeZonePercent}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
