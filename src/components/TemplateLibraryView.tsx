import React, { useEffect, useMemo, useState } from 'react';
import { CheckSquare, Copy, Layers, Lock, Plus, Search, Sparkles, Square, Upload } from 'lucide-react';
import { DesignTemplate, DeviceTargetType, StudioWing, UILanguage } from '../types/studio';
import { TemplateLiveCard } from './TemplateLiveCard';
import type { StudioDeepLinkTarget } from '../utils/studioSearchEngine';

interface TemplateLibraryViewProps {
  language: UILanguage;
  templates: DesignTemplate[];
  selectedTemplateIds: string[];
  favoriteTemplateIds: string[];
  approvedTemplateIds: string[];
  canDuplicate?: boolean;
  canUpload?: boolean;
  isReadOnlyPreview?: boolean;
  deepLink?: StudioDeepLinkTarget | null;
  externalSearchQuery?: string;
  wingBarNode?: React.ReactNode;
  taskAiStripNode?: React.ReactNode;
  onBlockedAction?: (msg: string) => void;
  onToggleSelect: (id: string) => void;
  onSelectAllMatching: (ids: string[]) => void;
  onClearSelected: () => void;
  onToggleFavorite: (id: string) => void;
  onCustomizeTemplate: (template: DesignTemplate) => void;
  onDuplicateTemplate: (template: DesignTemplate) => void;
  onSubmitApproval: (template: DesignTemplate) => void;
  onCreateCustomTemplate: (name: string, category: string, wing: StudioWing) => void;
  onUploadTemplateAsset: (file: File) => void;
  onSendSelectedToBulk: () => void;
}

export const TemplateLibraryView: React.FC<TemplateLibraryViewProps> = ({
  language,
  templates,
  selectedTemplateIds,
  favoriteTemplateIds,
  approvedTemplateIds,
  canDuplicate = false,
  canUpload = true,
  isReadOnlyPreview = false,
  deepLink = null,
  externalSearchQuery,
  wingBarNode,
  taskAiStripNode,
  onBlockedAction,
  onToggleSelect,
  onSelectAllMatching,
  onClearSelected,
  onToggleFavorite,
  onCustomizeTemplate,
  onDuplicateTemplate,
  onSubmitApproval,
  onCreateCustomTemplate,
  onUploadTemplateAsset,
  onSendSelectedToBulk,
}) => {
  const [search, setSearch] = useState('');
  const [wingFilter, setWingFilter] = useState<'ALL' | StudioWing>('website');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [colorFilter, setColorFilter] = useState<string>('ALL');
  const [styleFilter, setStyleFilter] = useState<string>('ALL');
  const [deviceFilter, setDeviceFilter] = useState<'ALL' | DeviceTargetType>('ALL');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [onlyApproved, setOnlyApproved] = useState(false);
  const [onlyExclusive, setOnlyExclusive] = useState(false);
  const [pageSize, setPageSize] = useState(24);
  const [newName, setNewName] = useState('');

  useEffect(() => {
    if (!deepLink || deepLink.tab !== 'templates') return;
    if (
      deepLink.sector === 'website' ||
      deepLink.sector === 'social' ||
      deepLink.sector === 'branding' ||
      deepLink.sector === 'product'
    ) {
      setWingFilter(deepLink.sector);
    } else if (deepLink.templateId) {
      setWingFilter('ALL');
    }
    if (deepLink.category) {
      setCategoryFilter(deepLink.category);
    }
  }, [deepLink]);

  useEffect(() => {
    if (externalSearchQuery === undefined) return;
    setSearch(externalSearchQuery);
    if (externalSearchQuery.trim().length > 0 && !deepLink?.sector) {
      setWingFilter('ALL');
    }
  }, [externalSearchQuery, deepLink?.sector]);

  const wingScoped = useMemo(
    () => (wingFilter === 'ALL' ? templates : templates.filter((t) => (t.wing || 'website') === wingFilter)),
    [templates, wingFilter]
  );

  const availableCategories = useMemo(
    () => Array.from(new Set(wingScoped.map((t) => t.category))),
    [wingScoped]
  );
  const availableColors = useMemo(
    () => Array.from(new Set(templates.map((t) => t.colorFamily).filter(Boolean) as string[])),
    [templates]
  );
  const availableStyles = useMemo(
    () => Array.from(new Set(templates.map((t) => t.styleTag).filter(Boolean) as string[])),
    [templates]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return wingScoped.filter((t) => {
      if (categoryFilter !== 'ALL' && t.category !== categoryFilter) return false;
      if (colorFilter !== 'ALL' && t.colorFamily !== colorFilter) return false;
      if (styleFilter !== 'ALL' && t.styleTag !== styleFilter) return false;
      if (deviceFilter !== 'ALL' && t.deviceType !== deviceFilter) return false;
      if (onlyFavorites && !favoriteTemplateIds.includes(t.id)) return false;
      if (onlyApproved && !t.isApproved && !approvedTemplateIds.includes(t.id)) return false;
      if (onlyExclusive && !t.isExclusive) return false;
      if (
        q &&
        !t.name.toLowerCase().includes(q) &&
        !t.category.toLowerCase().includes(q) &&
        !(t.inspirationRef || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    wingScoped,
    categoryFilter,
    colorFilter,
    styleFilter,
    deviceFilter,
    onlyFavorites,
    onlyApproved,
    onlyExclusive,
    favoriteTemplateIds,
    approvedTemplateIds,
    search,
  ]);

  const visible = filtered.slice(0, pageSize);

  return (
    <div className="space-y-6">
      {/* Top Studio Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {language === 'bn'
              ? `টেমপ্লেট সিলেকশন স্টুডিও (${templates.length}টি টেমপ্লেট)`
              : `Template Selection Studio (${templates.length} Templates)`}
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            {language === 'bn'
              ? '৬০০টি ওয়েবসাইট ব্যানার টেমপ্লেট (১২ ক্যাটাগরি × ৫০) এবং ৩০০+ সোশ্যাল, ব্র্যান্ডিং ও প্রোডাক্ট টেমপ্লেট। যেকোনো সংখ্যায় সিলেক্ট বা ডুপ্লিকেট করুন।'
              : '600 Website Banner Templates (12 categories × 50) + Social, Branding & Product collections. Select any subset, duplicate safely, or submit for approval.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSelectAllMatching(filtered.slice(0, 100).map((t) => t.id))}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <CheckSquare className="w-3.5 h-3.5" />
            Select Visible ({Math.min(100, filtered.length)})
          </button>
          <button
            type="button"
            onClick={onClearSelected}
            disabled={selectedTemplateIds.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap"
          >
            <Square className="w-3.5 h-3.5" />
            Deselect All ({selectedTemplateIds.length})
          </button>
          <button
            type="button"
            disabled={selectedTemplateIds.length === 0 || isReadOnlyPreview}
            onClick={() => {
              if (isReadOnlyPreview) {
                onBlockedAction?.('এক্সেস নেই আপনার — বাল্ক জেনারেটরে পাঠাতে আগে এক্সেস রিকোয়েস্ট পাঠান।');
                return;
              }
              onSendSelectedToBulk();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white rounded-lg disabled:opacity-40 whitespace-nowrap"
            style={{ backgroundColor: 'var(--brand-accent)' }}
          >
            <Layers className="w-3.5 h-3.5" />
            Use Selected ({selectedTemplateIds.length})
          </button>
        </div>
      </div>

      {wingBarNode}
      {taskAiStripNode}

      {/* Filters & Custom Template Creation */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {(['website', 'social', 'branding', 'product', 'ALL'] as const).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => {
                setWingFilter(w);
                setCategoryFilter('ALL');
                setPageSize(24);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                wingFilter === w
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {w === 'ALL'
                ? `All (${templates.length})`
                : w === 'website'
                ? `Website (${templates.filter((t) => t.wing === 'website').length})`
                : w === 'social'
                ? `Social (${templates.filter((t) => t.wing === 'social').length})`
                : w === 'branding'
                ? `Branding (${templates.filter((t) => t.wing === 'branding').length})`
                : `Product (${templates.filter((t) => t.wing === 'product').length})`}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="lg:col-span-2 relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search template, inspiration, or category…"
              className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Categories ({availableCategories.length})</option>
            {availableCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={colorFilter}
            onChange={(e) => setColorFilter(e.target.value)}
            className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Colors</option>
            {availableColors.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={styleFilter}
            onChange={(e) => setStyleFilter(e.target.value)}
            className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Styles</option>
            {availableStyles.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={deviceFilter}
            onChange={(e) => setDeviceFilter(e.target.value as 'ALL' | DeviceTargetType)}
            className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Devices</option>
            <option value="Desktop">Desktop</option>
            <option value="Square">Square</option>
            <option value="Mobile Portrait">Mobile Portrait</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyFavorites}
                onChange={(e) => setOnlyFavorites(e.target.checked)}
                className="rounded border-slate-300"
              />
              Favorites Only ({favoriteTemplateIds.length})
            </label>
            <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyApproved}
                onChange={(e) => setOnlyApproved(e.target.checked)}
                className="rounded border-slate-300"
              />
              Approved Reusable Only
            </label>
            <label className="inline-flex items-center gap-1.5 font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md cursor-pointer">
              <input
                type="checkbox"
                checked={onlyExclusive}
                onChange={(e) => setOnlyExclusive(e.target.checked)}
                className="rounded border-amber-300"
              />
              <Sparkles className="w-3 h-3 text-amber-600" />
              Exclusive Signature Only ({wingScoped.filter((t) => t.isExclusive).length})
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={newName}
              disabled={isReadOnlyPreview}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New custom template name…"
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
            />
            <button
              type="button"
              disabled={isReadOnlyPreview || !newName.trim()}
              onClick={() => {
                if (isReadOnlyPreview) {
                  onBlockedAction?.('এক্সেস নেই আপনার — নতুন টেমপ্লেট তৈরি করতে এক্সেস রিকোয়েস্ট পাঠান।');
                  return;
                }
                if (!newName.trim()) return;
                onCreateCustomTemplate(
                  newName.trim(),
                  categoryFilter !== 'ALL' ? categoryFilter : 'Central Hero Banner',
                  wingFilter === 'ALL' ? 'website' : wingFilter
                );
                setNewName('');
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 disabled:opacity-40"
            >
              {isReadOnlyPreview ? <Lock className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              Create Custom
            </button>
            {canUpload && !isReadOnlyPreview ? (
              <label className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload Asset
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUploadTemplateAsset(file);
                    e.target.value = '';
                  }}
                />
              </label>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg">
                <Lock className="w-3 h-3" />
                {language === 'bn' ? 'আপলোড লক' : 'Upload Locked'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Results Grid */}
      <div className="text-xs text-slate-600 tabular-nums flex items-center justify-between">
        <span>
          Showing {visible.length} of {filtered.length} matching templates
        </span>
        {selectedTemplateIds.length > 0 && (
          <span className="inline-flex items-center gap-1 text-blue-700 font-medium">
            <Copy className="w-3.5 h-3.5" />
            {selectedTemplateIds.length} templates selected for bulk variation or export
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {visible.map((tpl) => (
          <TemplateLiveCard
            key={tpl.id}
            template={tpl}
            selected={selectedTemplateIds.includes(tpl.id)}
            favorite={favoriteTemplateIds.includes(tpl.id)}
            approved={Boolean(tpl.isApproved || approvedTemplateIds.includes(tpl.id))}
            canDuplicate={canDuplicate}
            onToggleSelect={() => onToggleSelect(tpl.id)}
            onToggleFavorite={() => onToggleFavorite(tpl.id)}
            onCustomize={() => {
              if (isReadOnlyPreview) {
                onBlockedAction?.('এক্সেস নেই আপনার — ডিজাইন এডিট করতে এক্সেস রিকোয়েস্ট পাঠান।');
                return;
              }
              onCustomizeTemplate(tpl);
            }}
            onDuplicate={() => onDuplicateTemplate(tpl)}
            onSubmitApproval={() => onSubmitApproval(tpl)}
          />
        ))}
      </div>

      {pageSize < filtered.length && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => setPageSize((s) => s + 24)}
            className="px-5 py-2.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Load 24 More Templates ({filtered.length - pageSize} remaining)
          </button>
        </div>
      )}
    </div>
  );
};
