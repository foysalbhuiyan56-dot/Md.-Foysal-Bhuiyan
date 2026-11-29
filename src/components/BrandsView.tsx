import React, { useRef, useState } from 'react';
import { Check, Lock, Plus, Trash2, Upload } from 'lucide-react';
import { AVAILABLE_FONTS, SIZE_PRESETS } from '../data/presets';
import { BrandProfile } from '../types/studio';

interface BrandsViewProps {
  brands: BrandProfile[];
  activeBrandId: string;
  canDelete?: boolean;
  isReadOnlyPreview?: boolean;
  wingBarNode?: React.ReactNode;
  taskAiStripNode?: React.ReactNode;
  onBlockedAction?: (msg: string) => void;
  onSelectActiveBrand: (id: string) => void;
  onAddBrand: (name: string) => void;
  onUpdateBrand: (id: string, patch: Partial<BrandProfile>) => void;
  onDeleteBrand: (id: string) => void;
}

export const BrandsView: React.FC<BrandsViewProps> = ({
  brands,
  activeBrandId,
  canDelete = false,
  isReadOnlyPreview = false,
  wingBarNode,
  taskAiStripNode,
  onBlockedAction,
  onSelectActiveBrand,
  onAddBrand,
  onUpdateBrand,
  onDeleteBrand,
}) => {
  const [newBrandName, setNewBrandName] = useState('');
  const logoInputRef = useRef<HTMLInputElement>(null);

  const selectedBrand =
    brands.find((b) => b.id === activeBrandId) || brands[0];

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedBrand) return;
    const reader = new FileReader();
    reader.onload = () => {
      onUpdateBrand(selectedBrand.id, { logoDataUrl: String(reader.result) });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const toggleDefaultPreset = (presetId: string) => {
    if (!selectedBrand) return;
    const exists = selectedBrand.defaultPresetIds.includes(presetId);
    const next = exists
      ? selectedBrand.defaultPresetIds.filter((x) => x !== presetId)
      : [...selectedBrand.defaultPresetIds, presetId];
    onUpdateBrand(selectedBrand.id, { defaultPresetIds: next });
  };

  return (
    <div className="space-y-6">
      {wingBarNode}
      {taskAiStripNode}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Brand List */}
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Brand Profiles</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Logos and colors are never invented automatically—upload official brand logos and
            configure exact palettes below.
          </p>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={newBrandName}
            disabled={isReadOnlyPreview}
            onChange={(e) => setNewBrandName(e.target.value)}
            placeholder="New brand name…"
            className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg disabled:bg-slate-100"
          />
          <button
            onClick={() => {
              if (isReadOnlyPreview) {
                onBlockedAction?.('এক্সেস নেই আপনার — ব্র্যান্ড তৈরি করতে আগে এক্সেস রিকোয়েস্ট পাঠান।');
                return;
              }
              if (!newBrandName.trim()) return;
              onAddBrand(newBrandName.trim());
              setNewBrandName('');
            }}
            disabled={!newBrandName.trim() || isReadOnlyPreview}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white rounded-lg disabled:opacity-40"
            style={{ backgroundColor: 'var(--brand-accent)' }}
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
        </div>

        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
          {brands.map((brand) => {
            const active = brand.id === selectedBrand?.id;
            return (
              <div
                key={brand.id}
                onClick={() => onSelectActiveBrand(brand.id)}
                className={`px-3.5 py-2.5 cursor-pointer flex items-center justify-between gap-2 ${
                  active ? 'bg-blue-50/60' : 'bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-3 h-3 rounded-sm border border-slate-300 shrink-0"
                    style={{ backgroundColor: brand.accentColor }}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {brand.name}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {brand.logoDataUrl ? 'Logo uploaded' : 'No logo uploaded'}
                    </div>
                  </div>
                </div>
                {active && <Check className="w-4 h-4 text-blue-700 shrink-0" />}
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Brand Configuration */}
      {selectedBrand && (
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Configure: {selectedBrand.name}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Active brand accent color updates the studio interface accent dynamically.
              </p>
            </div>
            {brands.length > 1 && (
              <button
                disabled={!canDelete}
                onClick={() => {
                  if (!canDelete) {
                    onBlockedAction?.('ব্র্যান্ড ডিলিট করা লক আছে — শুধুমাত্র Admin ডিলিট করতে পারবেন।');
                    return;
                  }
                  onDeleteBrand(selectedBrand.id);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {canDelete ? <Trash2 className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                Delete Brand
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Identity & Logo Upload */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Brand Name
                </label>
                <input
                  type="text"
                  value={selectedBrand.name}
                  onChange={(e) =>
                    onUpdateBrand(selectedBrand.id, { name: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Official Brand Logo (PNG / SVG / WebP)
                </label>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/svg+xml,image/webp,image/jpeg"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <div className="p-4 border border-slate-200 rounded-lg bg-checkerboard flex items-center justify-between gap-4">
                  {selectedBrand.logoDataUrl ? (
                    <img
                      src={selectedBrand.logoDataUrl}
                      alt={`${selectedBrand.name} logo`}
                      className="max-h-14 max-w-[160px] object-contain"
                    />
                  ) : (
                    <span className="text-xs text-slate-500">
                      No logo configured yet
                    </span>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => logoInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Upload Logo
                    </button>
                    {selectedBrand.logoDataUrl && (
                      <button
                        disabled={!canDelete}
                        onClick={() => {
                          if (!canDelete) {
                            onBlockedAction?.('লোগো ডিলিট করা লক আছে — শুধুমাত্র Admin ডিলিট করতে পারবেন।');
                            return;
                          }
                          onUpdateBrand(selectedBrand.id, { logoDataUrl: null });
                        }}
                        className="px-2.5 py-1.5 text-xs text-red-600 bg-white border border-slate-200 rounded-lg hover:bg-red-50 disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        {canDelete ? 'Remove' : 'Locked'}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Default Typography
                </label>
                <select
                  value={selectedBrand.fontFamily}
                  onChange={(e) =>
                    onUpdateBrand(selectedBrand.id, { fontFamily: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  {AVAILABLE_FONTS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Colors & Watermark */}
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Primary Color
                  </label>
                  <input
                    type="color"
                    value={selectedBrand.primaryColor}
                    onChange={(e) =>
                      onUpdateBrand(selectedBrand.id, { primaryColor: e.target.value })
                    }
                    className="w-full h-9 border border-slate-300 rounded cursor-pointer"
                  />
                  <div className="text-[11px] font-mono text-slate-600 mt-1">
                    {selectedBrand.primaryColor}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Secondary Color
                  </label>
                  <input
                    type="color"
                    value={selectedBrand.secondaryColor}
                    onChange={(e) =>
                      onUpdateBrand(selectedBrand.id, { secondaryColor: e.target.value })
                    }
                    className="w-full h-9 border border-slate-300 rounded cursor-pointer"
                  />
                  <div className="text-[11px] font-mono text-slate-600 mt-1">
                    {selectedBrand.secondaryColor}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    UI &amp; Brand Accent
                  </label>
                  <input
                    type="color"
                    value={selectedBrand.accentColor}
                    onChange={(e) =>
                      onUpdateBrand(selectedBrand.id, { accentColor: e.target.value })
                    }
                    className="w-full h-9 border border-slate-300 rounded cursor-pointer"
                  />
                  <div className="text-[11px] font-mono text-slate-600 mt-1">
                    {selectedBrand.accentColor}
                  </div>
                </div>
              </div>

              <div className="p-4 border border-slate-200 rounded-lg space-y-3">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedBrand.watermark.enabled}
                    onChange={(e) =>
                      onUpdateBrand(selectedBrand.id, {
                        watermark: {
                          ...selectedBrand.watermark,
                          enabled: e.target.checked,
                        },
                      })
                    }
                    className="rounded border-slate-300"
                  />
                  Apply Brand Logo Watermark on Bulk Export
                </label>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">
                      Watermark Position
                    </label>
                    <select
                      value={selectedBrand.watermark.position}
                      onChange={(e) =>
                        onUpdateBrand(selectedBrand.id, {
                          watermark: {
                            ...selectedBrand.watermark,
                            position: e.target.value as BrandProfile['watermark']['position'],
                          },
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                    >
                      <option value="bottom-right">Bottom Right</option>
                      <option value="bottom-left">Bottom Left</option>
                      <option value="top-right">Top Right</option>
                      <option value="top-left">Top Left</option>
                      <option value="center">Center</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">
                      Scale ({selectedBrand.watermark.scalePercent}% width)
                    </label>
                    <input
                      type="range"
                      min={5}
                      max={35}
                      value={selectedBrand.watermark.scalePercent}
                      onChange={(e) =>
                        onUpdateBrand(selectedBrand.id, {
                          watermark: {
                            ...selectedBrand.watermark,
                            scalePercent: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-600 mb-1">
                    Opacity ({Math.round(selectedBrand.watermark.opacity * 100)}%)
                  </label>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={Math.round(selectedBrand.watermark.opacity * 100)}
                    onChange={(e) =>
                      onUpdateBrand(selectedBrand.id, {
                        watermark: {
                          ...selectedBrand.watermark,
                          opacity: Number(e.target.value) / 100,
                        },
                      })
                    }
                    className="w-full"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Default Social Presets */}
          <div className="pt-4 border-t border-slate-200 space-y-2">
            <div className="text-xs font-semibold text-slate-900">
              Preferred Social Media &amp; Storefront Presets
            </div>
            <div className="flex flex-wrap gap-2">
              {SIZE_PRESETS.map((p) => {
                const checked = selectedBrand.defaultPresetIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    onClick={() => toggleDefaultPreset(p.id)}
                    className={`px-2.5 py-1 text-[11px] rounded-md border ${
                      checked
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {p.platform}: {p.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
