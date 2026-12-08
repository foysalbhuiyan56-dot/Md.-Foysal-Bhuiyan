import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Briefcase,
  Globe,
  Image as ImageIcon,
  Layers,
  Mic,
  Package,
  Palette,
  Search,
  Share2,
  ShoppingBag,
  Sparkles,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { voiceAssistant } from '../utils/voiceAssistant';
import { AI_TOOLS_CATALOG, AI_TOOL_CATEGORIES } from '../data/aiToolsCatalog';
import {
  BRANDING_WING_CATEGORIES,
  PRODUCT_WING_CATEGORIES,
  SOCIAL_WING_CATEGORIES,
  WEBSITE_WING_CATEGORIES,
} from '../data/presets';
import {
  BackgroundPreset,
  BrandProfile,
  DesignTemplate,
  NavigationTab,
  StudioImageItem,
  StudioProjectRecord,
  UILanguage,
} from '../types/studio';
import { NAV_LABELS } from '../utils/i18n';
import {
  StudioDeepLinkTarget,
  UnifiedSearchEntry,
  getSearchGroupLabel,
  scoreTextMatch,
} from '../utils/studioSearchEngine';
import { getWingTheme } from '../utils/wingThemes';

function resolveWingThemeKey(tab: NavigationTab, label: string): string {
  if (tab === 'ai-tools' || label === 'AI Tools (2,000+ Free Paid)') {
    return 'Allura AI Hub';
  }
  return label;
}

export interface StudioWingNavOption {
  tab: NavigationTab;
  label: string;
  labelBn: string;
  wingKey?: 'website' | 'social' | 'branding' | 'product';
  icon: typeof Globe;
}

export const STUDIO_WING_OPTIONS: StudioWingNavOption[] = [
  {
    tab: 'master-automation',
    label: 'Master Wings Automation',
    labelBn: 'মাস্টার উইংস অটোমেশন',
    icon: Zap,
  },
  {
    tab: 'website-studio',
    label: 'Website Design Studio',
    labelBn: 'ওয়েবসাইট ডিজাইন স্টুডিও',
    wingKey: 'website',
    icon: Globe,
  },
  {
    tab: 'social-studio',
    label: 'Social Media Studio',
    labelBn: 'সোশ্যাল মিডিয়া স্টুডিও',
    wingKey: 'social',
    icon: Share2,
  },
  {
    tab: 'branding-studio',
    label: 'Branding & Corporate',
    labelBn: 'ব্র্যান্ডিং ও কর্পোরেট',
    wingKey: 'branding',
    icon: Briefcase,
  },
  {
    tab: 'product-studio',
    label: 'Product Image Studio',
    labelBn: 'প্রোডাক্ট ইমেজ স্টুডিও',
    wingKey: 'product',
    icon: Package,
  },
  {
    tab: 'templates',
    label: 'Template Library (800+)',
    labelBn: 'টেমপ্লেট লাইব্রেরি (৮০০+)',
    icon: Layers,
  },
  {
    tab: 'backgrounds',
    label: 'Background Library',
    labelBn: 'ব্যাকগ্রাউন্ড লাইব্রেরি',
    icon: Palette,
  },
  {
    tab: 'brands',
    label: 'Brand Asset Library',
    labelBn: 'ব্র্যান্ড অ্যাসেট লাইব্রেরি',
    icon: Briefcase,
  },
  {
    tab: 'ai-tools',
    label: 'AI Tools (2,000+ Free Paid)',
    labelBn: 'এআই টুলস (২,০০০+ ফ্রি পেইড)',
    icon: Wand2,
  },
  {
    tab: 'google-images',
    label: 'Google Image Search Gallery',
    labelBn: 'গুগল ইমেজ সার্চ গ্যালারি',
    icon: ImageIcon,
  },
  {
    tab: 'order-tracker',
    label: 'Orders & Auto-Reply',
    labelBn: 'অর্ডার ও অটো-রিপ্লাই',
    icon: ShoppingBag,
  },
];

interface FilteredWingMatch {
  id: string;
  kind: 'Tool' | 'Template' | 'Category' | 'Asset';
  kindBn: string;
  title: string;
  subtitle: string;
  score: number;
  deepLink: Omit<StudioDeepLinkTarget, 'nonce'>;
  brandIdToSelect?: string;
}

export interface GlobalStudioSearchBarProps {
  activeTab: NavigationTab;
  language: UILanguage;
  query: string;
  onQueryChange: (nextQuery: string) => void;
  onSelectWing: (tab: NavigationTab) => void;
  onLandDeepLink: (target: StudioDeepLinkTarget) => void;
  canAccessTab?: (tab: NavigationTab) => boolean;
  templates: DesignTemplate[];
  backgrounds: BackgroundPreset[];
  brands: BrandProfile[];
  projects?: StudioProjectRecord[];
  items?: StudioImageItem[];
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

export const GlobalStudioSearchBar: React.FC<GlobalStudioSearchBarProps> = memo(({
  activeTab,
  language,
  query,
  onQueryChange,
  onSelectWing,
  onLandDeepLink,
  canAccessTab,
  templates,
  backgrounds,
  brands,
  projects = [],
  items = [],
  inputRef,
}) => {
  const sliderRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<Partial<Record<NavigationTab, HTMLButtonElement | null>>>({});
  const localInputRef = useRef<HTMLInputElement | null>(null);
  const resolvedInputRef = inputRef || localInputRef;
  const [resultsCollapsed, setResultsCollapsed] = useState(false);
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  const [micListening, setMicListening] = useState(false);
  const voiceSupported = useMemo(() => voiceAssistant.isSupported(), []);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 75);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const unsub = voiceAssistant.subscribe((listening) => {
      setMicListening(listening);
    });
    return unsub;
  }, []);

  const visibleWings = useMemo(
    () =>
      STUDIO_WING_OPTIONS.filter((opt) => (canAccessTab ? canAccessTab(opt.tab) : true)),
    [canAccessTab]
  );

  const activeWingOption = useMemo(
    () => STUDIO_WING_OPTIONS.find((w) => w.tab === activeTab) || null,
    [activeTab]
  );

  const activeBadgeLabel = activeWingOption
    ? activeWingOption.label
    : NAV_LABELS[activeTab]?.en || 'Dashboard Overview';

  const activeTheme = useMemo(
    () => getWingTheme(resolveWingThemeKey(activeTab, activeBadgeLabel)),
    [activeTab, activeBadgeLabel]
  );

  // Auto-center the active Studio Wing tab whenever activeTab syncs from sidebar or bar
  useEffect(() => {
    const activeBtn = buttonRefs.current[activeTab];
    if (activeBtn) {
      activeBtn.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [activeTab]);

  // Re-open live results dropdown when typing
  useEffect(() => {
    if (query.trim().length > 0) {
      setResultsCollapsed(false);
    }
  }, [query]);

  const handleWingClick = (opt: StudioWingNavOption, el?: HTMLElement | null) => {
    onSelectWing(opt.tab);
    el?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  };

  // Dynamically filter tools, templates, categories, and assets inside the selected Studio Wing
  const wingMatches = useMemo<FilteredWingMatch[]>(() => {
    const q = debouncedQuery.trim();
    if (!q) return [];

    const results: FilteredWingMatch[] = [];
    const targetWingTab = activeWingOption ? activeWingOption.tab : 'ALL';

    const matchesWing = (tab: NavigationTab) =>
      targetWingTab === 'ALL' || targetWingTab === tab;

    // 1. Creative Wing Categories / Sectors
    const sectorCollections: Array<{ tab: NavigationTab; cats: readonly string[]; wingName: string }> = [
      { tab: 'website-studio', cats: WEBSITE_WING_CATEGORIES, wingName: 'Website Design Studio' },
      { tab: 'social-studio', cats: SOCIAL_WING_CATEGORIES, wingName: 'Social Media Studio' },
      { tab: 'branding-studio', cats: BRANDING_WING_CATEGORIES, wingName: 'Branding & Corporate' },
      { tab: 'product-studio', cats: PRODUCT_WING_CATEGORIES, wingName: 'Product Image Studio' },
    ];

    for (const group of sectorCollections) {
      if (!matchesWing(group.tab)) continue;
      if (canAccessTab && !canAccessTab(group.tab)) continue;
      for (const cat of group.cats) {
        const s = scoreTextMatch(q, [cat, group.wingName], 28);
        if (s > 0) {
          results.push({
            id: `cat-${group.tab}-${cat}`,
            kind: 'Category',
            kindBn: 'ক্যাটাগরি',
            title: cat,
            subtitle: `${group.wingName} · Direct Sector`,
            score: s,
            deepLink: { tab: group.tab, category: cat, label: cat },
          });
        }
      }
    }

    // 2. Templates inside the active Studio Wing (or Template Library 800+)
    if (
      matchesWing('templates') ||
      matchesWing('website-studio') ||
      matchesWing('social-studio') ||
      matchesWing('branding-studio') ||
      matchesWing('product-studio')
    ) {
      const wingKey = activeWingOption?.wingKey;
      for (const tpl of templates) {
        if (wingKey && (tpl.wing || 'website') !== wingKey) continue;
        const s = scoreTextMatch(
          q,
          [tpl.name, tpl.category, tpl.wing || '', tpl.styleTag || '', tpl.colorFamily || ''],
          tpl.isCustom ? 26 : 16
        );
        if (s > 0) {
          const targetTab: NavigationTab =
            activeWingOption?.tab === 'templates'
              ? 'templates'
              : tpl.wing === 'social'
              ? 'social-studio'
              : tpl.wing === 'branding'
              ? 'branding-studio'
              : tpl.wing === 'product'
              ? 'product-studio'
              : 'website-studio';
          results.push({
            id: `tpl-${tpl.id}`,
            kind: 'Template',
            kindBn: 'টেমপ্লেট',
            title: tpl.name,
            subtitle: `${tpl.category} · ${tpl.baseWidth}×${tpl.baseHeight}px`,
            score: s,
            deepLink: {
              tab: targetTab,
              templateId: tpl.id,
              category: tpl.category,
              sector: tpl.wing || 'website',
              label: tpl.name,
            },
          });
        }
      }
    }

    // 3. Background Library Assets
    if (matchesWing('backgrounds')) {
      for (const bg of backgrounds) {
        const s = scoreTextMatch(q, [bg.name, bg.nameBn, bg.collection, bg.fillType], 22);
        if (s > 0) {
          results.push({
            id: `bg-${bg.id}`,
            kind: 'Asset',
            kindBn: 'ব্যাকগ্রাউন্ড',
            title: language === 'bn' ? bg.nameBn : bg.name,
            subtitle: `${bg.collection} · ${bg.fillType}`,
            score: s,
            deepLink: { tab: 'backgrounds', category: bg.collection, label: bg.name },
          });
        }
      }
    }

    // 4. Brand Asset Library + Uploaded SKU Items + Projects
    if (
      matchesWing('brands') ||
      matchesWing('branding-studio') ||
      matchesWing('product-studio') ||
      targetWingTab === 'ALL'
    ) {
      for (const b of brands) {
        const s = scoreTextMatch(q, [b.name, b.fontFamily, b.notes || '', 'brand logo watermark'], 24);
        if (s > 0) {
          results.push({
            id: `brand-${b.id}`,
            kind: 'Asset',
            kindBn: 'ব্র্যান্ড অ্যাসেট',
            title: b.name,
            subtitle: `${b.fontFamily} · Primary ${b.primaryColor}`,
            score: s,
            deepLink: { tab: 'brands', brandId: b.id, label: b.name },
            brandIdToSelect: b.id,
          });
        }
      }

      for (const it of items.slice(0, 400)) {
        const s = scoreTextMatch(q, [it.fileName, it.originalFormat, it.status], 20);
        if (s > 0) {
          results.push({
            id: `item-${it.id}`,
            kind: 'Asset',
            kindBn: 'SKU ফাইল',
            title: it.fileName,
            subtitle: `${it.width}×${it.height}px · ${it.status}`,
            score: s,
            deepLink: {
              tab: targetWingTab === 'ALL' ? 'product-studio' : (targetWingTab as NavigationTab),
              label: it.fileName,
            },
          });
        }
      }
    }

    if (targetWingTab === 'ALL') {
      for (const p of projects) {
        const s = scoreTextMatch(q, [p.name, p.wing, 'project'], 18);
        if (s > 0) {
          results.push({
            id: `proj-${p.id}`,
            kind: 'Asset',
            kindBn: 'প্রজেক্ট',
            title: p.name,
            subtitle: `${p.wing} · ${p.targetCount} designs`,
            score: s,
            deepLink: { tab: 'projects', projectId: p.id, label: p.name },
          });
        }
      }
    }

    // 5. AI Tools (2,000+ Free Paid) — scoped to AI Tools tab OR recommended tools for the active wing
    if (
      matchesWing('ai-tools') ||
      matchesWing('website-studio') ||
      matchesWing('social-studio') ||
      matchesWing('branding-studio') ||
      matchesWing('product-studio')
    ) {
      if (matchesWing('ai-tools')) {
        for (const cat of AI_TOOL_CATEGORIES) {
          const s = scoreTextMatch(q, [cat.titleEn, cat.titleBn, cat.subtitleEn, cat.id], 25);
          if (s > 0) {
            results.push({
              id: `aicat-${cat.id}`,
              kind: 'Category',
              kindBn: 'AI ক্যাটাগরি',
              title: language === 'bn' ? cat.titleBn : cat.titleEn,
              subtitle: language === 'bn' ? cat.subtitleBn : cat.subtitleEn,
              score: s,
              deepLink: { tab: 'ai-tools', category: cat.id, sector: cat.id, label: cat.titleEn },
            });
          }
        }
      }

      let toolHits = 0;
      for (const tool of AI_TOOLS_CATALOG) {
        if (
          activeWingOption &&
          activeWingOption.tab !== 'ai-tools' &&
          !tool.recommendedWings.includes(activeWingOption.tab)
        ) {
          continue;
        }
        const s = scoreTextMatch(
          q,
          [
            tool.name,
            tool.nameBn || '',
            tool.useCaseEn,
            tool.useCaseBn,
            tool.freePlanNoteEn,
            tool.freePlanNoteBn,
          ],
          tool.isBuiltInWorkbench ? 28 : 14
        );
        if (s > 0) {
          toolHits++;
          results.push({
            id: `tool-${tool.id}`,
            kind: 'Tool',
            kindBn: 'AI টুল',
            title: tool.name,
            subtitle: `${language === 'bn' ? tool.freePlanNoteBn : tool.freePlanNoteEn} · ${language === 'bn' ? tool.useCaseBn : tool.useCaseEn}`,
            score: s,
            deepLink: {
              tab: 'ai-tools',
              toolId: tool.id,
              category: tool.categories[0],
              workbenchMode:
                tool.workbenchMode === 'roleplay'
                  ? 'roleplay'
                  : tool.workbenchMode === 'thinking'
                  ? 'thinking'
                  : tool.workbenchMode === 'forecast' || tool.workbenchMode === 'report'
                  ? 'forecast'
                  : tool.isBuiltInWorkbench
                  ? 'orchestrator'
                  : undefined,
              label: tool.name,
            },
          });
          if (toolHits >= 18) break;
        }
      }
    }

    // 6. Google Image Search Gallery quick-action match
    if (matchesWing('google-images')) {
      results.push({
        id: 'google-img-direct-query',
        kind: 'Tool',
        kindBn: 'গুগল ইমেজ সার্চ',
        title: `Search Google Images for "${q}"`,
        subtitle: 'Open Google Image Search Gallery with this query',
        score: 99,
        deepLink: { tab: 'google-images', sector: q, label: q },
      });
    }

    results.sort((a, b) => b.score - a.score);
    return results.slice(0, 12);
  }, [
    debouncedQuery,
    activeWingOption,
    canAccessTab,
    templates,
    backgrounds,
    brands,
    items,
    projects,
    language,
  ]);

  const showLivePanel = debouncedQuery.trim().length > 0 && !resultsCollapsed;

  return (
    <section aria-label="Global Studio Search & Wing Navigation" className="w-full">
      <div className={`p-[2px] rounded-2xl bg-gradient-to-r ${activeTheme.gradient} shadow-sm transition-all`}>
        <div className="rounded-[14px] bg-white/95 p-3 space-y-2.5">
          {/* Top Row: Search Input + Active Wing Badge */}
          <div className="flex flex-wrap items-center gap-2">
            <label className={`flex-1 min-w-[220px] flex items-center bg-white rounded-xl border ${activeTheme.border} px-3 py-2 transition-colors`}>
              <Search className={`w-4 h-4 ${activeTheme.text} mr-2 shrink-0`} />
              <input
                ref={resolvedInputRef}
                type="text"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                onFocus={() => {
                  if (query.trim().length > 0) setResultsCollapsed(false);
                }}
                placeholder={
                  language === 'bn'
                    ? `${activeBadgeLabel}-এর ভেতর টুল, টেমপ্লেট বা অ্যাসেট খুঁজুন…`
                    : `Filter tools, templates & assets inside ${activeBadgeLabel}…`
                }
                className="w-full text-sm text-slate-900 placeholder:text-slate-400 bg-transparent focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => onQueryChange('')}
                  aria-label="Clear search"
                  className="p-0.5 text-slate-400 hover:text-slate-700 rounded"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              {voiceSupported && (
                <button
                  type="button"
                  onClick={() => {
                    voiceAssistant.setLanguage(language);
                    voiceAssistant.toggleListening();
                  }}
                  aria-label={language === 'bn' ? 'ভয়েস সার্চ' : 'Voice search'}
                  title={language === 'bn' ? 'ভয়েস সার্চ / কমান্ড' : 'Voice Search (EN / বাংলা)'}
                  className={`ml-1 p-1 rounded-lg transition-colors ${
                    micListening
                      ? 'bg-red-100 text-red-600 animate-pulse'
                      : 'text-slate-400 hover:text-[#0B132B] hover:bg-slate-100'
                  }`}
                >
                  <Mic className="w-4 h-4" />
                </button>
              )}
            </label>

            <span className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold shrink-0 whitespace-nowrap shadow-xs ${activeTheme.badge}`}>
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              {activeBadgeLabel}
            </span>
          </div>

          {/* Horizontal Sliding Row of All Studio Wings */}
          <div
            ref={sliderRef}
            onWheel={(e) => {
              if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                e.currentTarget.scrollLeft += e.deltaY;
              }
            }}
            className="flex items-center gap-2 overflow-x-auto pt-2 border-t border-slate-200/70 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none]"
          >
            {visibleWings.map((w) => {
              const isActive = activeTab === w.tab;
              const Icon = w.icon;
              const btnTheme = getWingTheme(resolveWingThemeKey(w.tab, w.label));
              return (
                <button
                  key={w.tab}
                  ref={(el) => {
                    buttonRefs.current[w.tab] = el;
                  }}
                  type="button"
                  onClick={(e) => handleWingClick(w, e.currentTarget)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition border ${
                    isActive
                      ? `${btnTheme.badge} border-transparent shadow-xs`
                      : 'bg-slate-100 text-slate-700 border-transparent hover:bg-slate-200/80 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{w.label}</span>
                </button>
              );
            })}
          </div>

          {/* Dynamic Live Filtered Results inside the Selected Studio Wing */}
          {showLivePanel && (
            <div className="bg-white border border-slate-200 rounded-xl p-2.5 space-y-2 shadow-xs">
              <div className="flex items-center justify-between px-1 text-[11px] text-slate-500">
                <span className="font-medium text-slate-700">
                  {language === 'bn'
                    ? `${activeBadgeLabel}-এ ফিল্টার করা ফলাফল (${wingMatches.length})`
                    : `Filtered inside ${activeBadgeLabel} (${wingMatches.length})`}
                </span>
                <button
                  type="button"
                  onClick={() => setResultsCollapsed(true)}
                  className="text-slate-500 hover:text-slate-900 font-medium"
                >
                  {language === 'bn' ? 'বন্ধ করুন' : 'Hide'}
                </button>
              </div>

              {wingMatches.length === 0 ? (
                <div className="px-2 py-3 text-xs text-slate-500 text-center">
                  {language === 'bn'
                    ? `"${query}" এর জন্য এই উইংয়ে কোনো মিল পাওয়া যায়নি। অন্য উইংয়ে ক্লিক করেও দেখতে পারেন।`
                    : `No matches for "${query}" inside ${activeBadgeLabel}. Click another Studio Wing tab above to search there.`}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-60 overflow-y-auto">
                  {wingMatches.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        onLandDeepLink({
                          nonce: Date.now(),
                          ...m.deepLink,
                        });
                        setResultsCollapsed(true);
                      }}
                      className="text-left px-2.5 py-2 rounded-lg border border-slate-200 hover:border-slate-400 hover:bg-slate-50 transition flex items-start justify-between gap-2 group"
                    >
                      <div className="min-w-0">
                        <div className={`text-[10px] font-semibold ${activeTheme.text}`}>
                          {language === 'bn' ? m.kindBn : m.kind}
                        </div>
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {m.title}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{m.subtitle}</div>
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-900 shrink-0 mt-0.5" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
});

export const SidebarQuickSearchBox: React.FC<{
  language?: UILanguage;
  query: string;
  onChangeQuery: (q: string) => void;
  quickMatches: UnifiedSearchEntry[];
  onJumpToEntry: (entry: UnifiedSearchEntry) => void;
  onOpenFullPalette: () => void;
}> = ({
  language = 'bn',
  query,
  onChangeQuery,
  quickMatches,
  onJumpToEntry,
  onOpenFullPalette,
}) => {
  return (
    <div className="px-3 py-2 border-b border-slate-100 space-y-1.5">
      <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus-within:border-[#FF7F00] focus-within:bg-white transition-colors">
        <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => onChangeQuery(e.target.value)}
          placeholder={language === 'bn' ? 'সার্চ (Ctrl+K)…' : 'Quick search…'}
          className="w-full text-xs bg-transparent text-slate-800 placeholder:text-slate-400 focus:outline-none"
        />
        {query ? (
          <button
            type="button"
            onClick={() => onChangeQuery('')}
            className="text-slate-400 hover:text-slate-700"
            aria-label="Clear sidebar search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenFullPalette}
            className="text-[10px] font-mono text-slate-400 hover:text-slate-700 border border-slate-200 bg-white px-1 rounded"
            title="Focus Top Search Bar"
          >
            ⌘K
          </button>
        )}
      </div>

      {query.trim().length > 0 && quickMatches.length > 0 && (
        <div className="max-h-52 overflow-y-auto space-y-1 bg-white border border-slate-200 rounded-lg p-1.5 shadow-sm">
          {quickMatches.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => {
                onJumpToEntry(entry);
                onChangeQuery('');
              }}
              className="w-full text-left px-2 py-1.5 rounded-md hover:bg-orange-50 transition"
            >
              <div className="text-[10px] font-medium text-slate-400">
                {getSearchGroupLabel(entry.group, language)}
              </div>
              <div className="text-xs font-medium text-slate-900 truncate">
                {language === 'bn' ? entry.titleBn : entry.titleEn}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default GlobalStudioSearchBar;
