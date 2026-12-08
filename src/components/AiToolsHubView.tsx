import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Layers,
  Link2,
  Lock,
  RotateCcw,
  Search,
  Sparkles,
  UserCheck,
  Wand2,
  Zap,
} from 'lucide-react';
import {
  AI_TOOLS_CATALOG,
  AI_TOOL_CATEGORIES,
  AiToolCategoryId,
  FreeAiToolEntry,
} from '../data/aiToolsCatalog';
import { SafeAuthUser } from '../types/admin';
import { NavigationTab, UILanguage } from '../types/studio';
import {
  bindAllAiToolsToMyAccount,
  saveMyAiToolBinding,
} from '../utils/adminAuthClient';
import { triggerBlobDownload } from '../utils/exporter';
import { buildPromptForTool } from '../utils/masterOrchestrator';
import { MasterWorkflowWorkbench, type WorkbenchMode } from './MasterWorkflowWorkbench';
import { UnifiedMasterBulkAiHub } from './UnifiedMasterBulkAiHub';
import { AdvancedCampaignBannerStudio } from './AdvancedCampaignBannerStudio';
import { ColorDesignPaletteStudio } from './ColorDesignPaletteStudio';
import { StudioHooksManagerView } from './StudioHooksManagerView';
import type { StudioDeepLinkTarget } from '../utils/studioSearchEngine';

interface AiToolsHubViewProps {
  language: UILanguage;
  currentUser: SafeAuthUser;
  canCopyOrDownload: boolean;
  deepLink?: StudioDeepLinkTarget | null;
  externalSearchQuery?: string;
  onUserUpdated: (updated: SafeAuthUser) => void;
  onNavigate: (tab: NavigationTab) => void;
  onSendImageToFbStudio?: (payload: { imageUrl: string; title: string }) => void;
  onAddFilesToBatch?: (files: File[]) => void;
}

interface GeneratedContentRow {
  index: number;
  title: string;
  captionBn: string;
  hashtags: string;
  cta: string;
}

const ANGLE_TEMPLATES_BN = [
  'নতুন কালেকশন লঞ্চ অফার',
  'সেরা মান ও সাশ্রয়ী মূল্য গ্যারান্টি',
  'আজকের ফ্ল্যাশ ডিল স্পেশাল',
  'প্রিমিয়াম কাস্টমার রিভিউ হাইলাইট',
  'সীমিত স্টক — এখনই অর্ডার করুন',
  'ফ্রি হোম ডেলিভারি ও ক্যাশ অন ডেলিভারি',
  'উৎসব ও গিফটিং স্পেশাল প্যাক',
  'দৈনন্দিন ব্যবহারের সেরা সমাধান',
  '১০০% অরিজিনাল প্রোডাক্ট নিশ্চয়তা',
  'স্পেশাল কম্বো সেভিংস প্যাক',
];

const CTA_VARIATIONS_BN = [
  'ইনবক্সে অর্ডার করুন এখনই',
  'ওয়েবসাইট ভিজিট করে কালেকশন দেখুন',
  'সীমিত সময়ের অফারটি লুফে নিন',
  'বিস্তারিত জানতে মেসেজ দিন',
  'আজই আপনার প্রিয় পণ্যটি নিশ্চিত করুন',
];

const ANGLE_TEMPLATES_EN = [
  'New Collection Arrival Highlight',
  'Best Value & Verified Quality Guarantee',
  'Limited-Time Flash Deal Spotlight',
  'Top Rated Customer Favorite Pick',
  'Express Nationwide Delivery Ready',
  'Festive Gift Bundle Edition',
  'Daily Essential Upgrade',
  '100% Authentic Brand Assurance',
  'Special Multi-Pack Savings Offer',
  'Trending Season Bestseller',
];

export const AiToolsHubView: React.FC<AiToolsHubViewProps> = ({
  language,
  currentUser,
  canCopyOrDownload,
  deepLink = null,
  externalSearchQuery,
  onUserUpdated,
  onNavigate,
  onSendImageToFbStudio,
  onAddFilesToBatch,
}) => {
  const defaultAccountLabel =
    currentUser.email || currentUser.phone || currentUser.identifier || '';

  const workbenchTopRef = useRef<HTMLDivElement | null>(null);
  const [showUnifiedBulkHub, setShowUnifiedBulkHub] = useState(true);
  const [showHooksManager, setShowHooksManager] = useState(true);
  const [showMasterWorkbench, setShowMasterWorkbench] = useState(true);
  const [workbenchMode, setWorkbenchMode] = useState<WorkbenchMode>('orchestrator');
  const [activeBrief, setActiveBrief] = useState(
    'AlluraCart Organic Skincare Launch & Landing Conversion'
  );

  const [selectedCategory, setSelectedCategory] = useState<'ALL' | AiToolCategoryId>('ALL');
  const [wingFilter, setWingFilter] = useState<'ALL' | NavigationTab>('ALL');
  const [visibleCount, setVisibleCount] = useState<number>(24);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!deepLink || deepLink.tab !== 'ai-tools') return;
    if (
      deepLink.sector === 'bulk-hub' ||
      deepLink.sector === 'sku-images' ||
      deepLink.sector === 'price-matrix'
    ) {
      setShowUnifiedBulkHub(true);
      window.setTimeout(() => {
        workbenchTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
    if (deepLink.workbenchMode) {
      setShowMasterWorkbench(true);
      setWorkbenchMode(deepLink.workbenchMode);
      window.setTimeout(() => {
        workbenchTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
    if (deepLink.category) {
      const catMatch = AI_TOOL_CATEGORIES.find((c) => c.id === deepLink.category);
      if (catMatch) setSelectedCategory(catMatch.id);
    }
    if (deepLink.toolId) {
      const toolMatch = AI_TOOLS_CATALOG.find((t) => t.id === deepLink.toolId);
      if (toolMatch) {
        setSearchQuery(toolMatch.name);
        setWingFilter('ALL');
        if (!deepLink.category && toolMatch.categories[0]) {
          setSelectedCategory(toolMatch.categories[0]);
        }
      }
    }
  }, [deepLink]);

  useEffect(() => {
    if (externalSearchQuery !== undefined) {
      setSearchQuery(externalSearchQuery);
    }
  }, [externalSearchQuery]);
  const [accountHandleDraft, setAccountHandleDraft] = useState(defaultAccountLabel);
  const [perToolDrafts, setPerToolDrafts] = useState<Record<string, string>>({});
  const [expandedPromptId, setExpandedPromptId] = useState<string | null>(null);
  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null);
  const [savingToolId, setSavingToolId] = useState<string | null>(null);
  const [bindingAll, setBindingAll] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Offline 500-Row Customized Content & Hashtag Batch Generator state
  const [showContentGenerator, setShowContentGenerator] = useState(false);
  const [batchProductTopic, setBatchProductTopic] = useState('AlluraCart Organic Skincare & Gadgets');
  const [batchBrandTag, setBatchBrandTag] = useState('#AlluraCart');
  const [batchRowCount, setBatchRowCount] = useState<number>(500);
  const [generatedRows, setGeneratedRows] = useState<GeneratedContentRow[]>([]);
  const [copiedMatrix, setCopiedMatrix] = useState(false);

  const boundMap = currentUser.aiToolAccounts || {};
  const boundCount = useMemo(
    () => AI_TOOLS_CATALOG.filter((tool) => Boolean(boundMap[tool.id])).length,
    [boundMap]
  );

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return AI_TOOLS_CATALOG.filter((tool) => {
      if (selectedCategory !== 'ALL' && !tool.categories.includes(selectedCategory)) {
        return false;
      }
      if (wingFilter !== 'ALL' && !tool.recommendedWings.includes(wingFilter)) {
        return false;
      }
      if (!q) return true;
      const catNames = tool.categories
        .map((cid) => {
          const m = AI_TOOL_CATEGORIES.find((c) => c.id === cid);
          return m ? `${m.titleBn} ${m.titleEn}` : '';
        })
        .join(' ');
      const hay = `${tool.name} ${tool.nameBn || ''} ${tool.useCaseBn} ${tool.useCaseEn} ${catNames}`.toLowerCase();
      return hay.includes(q);
    });
  }, [selectedCategory, wingFilter, searchQuery]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { ALL: AI_TOOLS_CATALOG.length };
    for (const cat of AI_TOOL_CATEGORIES) {
      map[cat.id] = AI_TOOLS_CATALOG.filter((t) => t.categories.includes(cat.id)).length;
    }
    return map;
  }, []);

  const handleToggleBindTool = async (tool: FreeAiToolEntry, nextConnected: boolean) => {
    setErrorMsg(null);
    setSavingToolId(tool.id);
    const chosenHandle = (
      perToolDrafts[tool.id] ??
      boundMap[tool.id]?.accountHandle ??
      accountHandleDraft ??
      defaultAccountLabel
    ).trim();
    try {
      const res = await saveMyAiToolBinding({
        toolId: tool.id,
        connected: nextConnected,
        accountHandle: chosenHandle || defaultAccountLabel,
      });
      onUserUpdated(res.user);
      setNotice(
        language === 'bn'
          ? nextConnected
            ? `${tool.nameBn || tool.name} আপনার অ্যাকাউন্ট (${chosenHandle || defaultAccountLabel})-এ যুক্ত হয়েছে।`
            : `${tool.nameBn || tool.name} আপনার অ্যাকাউন্ট তালিকা থেকে সরানো হয়েছে।`
          : nextConnected
          ? `Linked ${tool.name} to your account (${chosenHandle || defaultAccountLabel}).`
          : `Unlinked ${tool.name} from your workspace.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save AI tool binding.');
    } finally {
      setSavingToolId(null);
    }
  };

  const handleAutoBindAll = async () => {
    setErrorMsg(null);
    setBindingAll(true);
    const handle = (accountHandleDraft || defaultAccountLabel).trim();
    try {
      const res = await bindAllAiToolsToMyAccount({
        toolIds: AI_TOOLS_CATALOG.map((t) => t.id),
        accountHandle: handle,
      });
      onUserUpdated(res.user);
      setNotice(
        language === 'bn'
          ? `সফলভাবে সব ${res.boundCount.toLocaleString()}টি ইউনিক ফ্রি ডোমেইন ও AI টুল আপনার অ্যাকাউন্ট (${handle})-এ স্বয়ংক্রিয়ভাবে যুক্ত করা হয়েছে।`
          : `Auto-linked all ${res.boundCount.toLocaleString()} unique Free AI & Domain tools to ${handle}.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Auto-bind failed.');
    } finally {
      setBindingAll(false);
    }
  };

  const handleCopyToolPrompt = async (tool: FreeAiToolEntry, openExternal = false) => {
    const promptText = buildPromptForTool(tool, activeBrief, language);
    setExpandedPromptId(tool.id);
    if (canCopyOrDownload) {
      try {
        await navigator.clipboard.writeText(promptText);
        setCopiedPromptId(tool.id);
        setTimeout(() => setCopiedPromptId(null), 2000);
      } catch {
        // ignore clipboard unavailability
      }
    }
    if (openExternal && !tool.isBuiltInWorkbench) {
      window.open(tool.url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleLaunchBuiltInWorkbench = (tool: FreeAiToolEntry) => {
    const nextMode: WorkbenchMode =
      tool.workbenchMode === 'roleplay'
        ? 'roleplay'
        : tool.workbenchMode === 'thinking'
        ? 'thinking'
        : tool.workbenchMode === 'forecast' || tool.workbenchMode === 'report'
        ? 'forecast'
        : 'orchestrator';
    setShowMasterWorkbench(true);
    setWorkbenchMode(nextMode);
    workbenchTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('ALL');
    setWingFilter('ALL');
    setVisibleCount(24);
  };

  const handleGenerateContentRows = () => {
    const targetCount = Math.max(10, Math.min(500, Number(batchRowCount) || 500));
    const cleanTopic = batchProductTopic.trim() || 'Allura Ventures Product';
    const baseTag = batchBrandTag.trim().startsWith('#')
      ? batchBrandTag.trim()
      : `#${batchBrandTag.trim().replace(/\s+/g, '') || 'AlluraCart'}`;

    const baseWords = cleanTopic
      .replace(/[^\w\s\u0980-\u09FF]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2)
      .slice(0, 4);

    const dynamicTags = baseWords.map((w) => `#${w.replace(/\s+/g, '')}`);

    const out: GeneratedContentRow[] = [];
    for (let i = 0; i < targetCount; i++) {
      const angleBn = ANGLE_TEMPLATES_BN[i % ANGLE_TEMPLATES_BN.length];
      const angleEn = ANGLE_TEMPLATES_EN[i % ANGLE_TEMPLATES_EN.length];
      const cta = CTA_VARIATIONS_BN[i % CTA_VARIATIONS_BN.length];
      const batchCode = String(i + 1).padStart(3, '0');
      const captionBn =
        language === 'bn'
          ? `[#${batchCode}] ${cleanTopic} — ${angleBn}। ${cta}। (${defaultAccountLabel})`
          : `[#${batchCode}] ${cleanTopic} — ${angleEn}. Verified Shop Collection.`;

      const tagSet = Array.from(
        new Set([
          baseTag,
          ...dynamicTags,
          '#OnlineShoppingBD',
          '#BestQuality',
          i % 2 === 0 ? '#FlashOffer' : '#TrendingNow',
          i % 3 === 0 ? '#SmartDeal' : '#Ecommerce',
        ])
      ).join(' ');

      out.push({
        index: i + 1,
        title: `${cleanTopic} · ${angleEn} #${batchCode}`,
        captionBn,
        hashtags: tagSet,
        cta,
      });
    }
    setGeneratedRows(out);
  };

  const exportRowsCsv = () => {
    if (!canCopyOrDownload || generatedRows.length === 0) return;
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const csv = [
      'No,Campaign Title,Caption,Hashtags,CTA',
      ...generatedRows.map((r) =>
        [String(r.index), esc(r.title), esc(r.captionBn), esc(r.hashtags), esc(r.cta)].join(',')
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    void triggerBlobDownload(blob, `ai_500_content_hashtags_${generatedRows.length}.csv`, 100);
  };

  const handleCopyMatrix = async () => {
    if (!canCopyOrDownload || generatedRows.length === 0) return;
    const text = generatedRows
      .slice(0, 50)
      .map((r) => `${r.index}. ${r.captionBn} ${r.hashtags}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMatrix(true);
      setTimeout(() => setCopiedMatrix(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6" ref={workbenchTopRef}>
      {/* Header */}
      <div className="border border-teal-200 bg-teal-50/70 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start gap-3.5 max-w-3xl">
          <div className="w-10 h-10 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0">
            <Wand2 className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 tabular-nums">
              ২,০০০+ ডোমেইন টুলস ডিরেক্টরি ও মাস্টার ওয়ার্কফ্লো ইঞ্জিন ({AI_TOOLS_CATALOG.length.toLocaleString()} টি ইউনিক টুল · ৳০)
            </h1>
            <div className="text-xs font-semibold text-teal-900 tabular-nums">
              {AI_TOOLS_CATALOG.length.toLocaleString()} Deduplicated Free Domain Tools ({AI_TOOL_CATEGORIES.length} Categories) · Prompt Automation & Master Pipeline
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              {language === 'bn'
                ? 'স্পেক ও বিল্ড, ডিজাইন ও কালার, ওয়েবসাইট ও ল্যান্ডিং CRO, ডেটা ফোরকাস্ট, ই-কমার্স ট্যাকটিকস, নেগোসিয়েশন, ডিপ থিঙ্কিং এবং রোলপ্লে-রিপোর্ট—সব কাজ একসাথে বা আলাদা টুলে চালান সম্পূর্ণ ফ্রিতে (৳০)।'
                : 'Unified Spec, Design/Color, Website CRO, Data Forecast, E-Commerce Tactics, Negotiation, Deep Thinking & Roleplay/Reports — all deduplicated at $0.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowUnifiedBulkHub((s) => !s)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border whitespace-nowrap ${
              showUnifiedBulkHub
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-900 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            {language === 'bn'
              ? showUnifiedBulkHub
                ? 'মাস্টার বাল্ক কমান্ড হাব খোলা'
                : 'মাস্টার বাল্ক কমান্ড হাব'
              : showUnifiedBulkHub
              ? 'Unified Bulk Hub Open'
              : 'Open Unified Bulk Hub'}
          </button>
          <button
            type="button"
            onClick={() => setShowMasterWorkbench((s) => !s)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border whitespace-nowrap ${
              showMasterWorkbench
                ? 'bg-teal-700 text-white border-teal-700'
                : 'bg-white text-teal-900 border-teal-200 hover:bg-teal-50'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {language === 'bn'
              ? showMasterWorkbench
                ? '৮-ইন-১ ওয়ার্কবেঞ্চ খোলা'
                : '৮-ইন-১ ওয়ার্কবেঞ্চ খুলুন'
              : showMasterWorkbench
              ? '8-in-1 Workbench Open'
              : 'Open 8-in-1 Workbench'}
          </button>
          <button
            type="button"
            onClick={() => setShowContentGenerator((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-teal-900 bg-white border border-teal-200 rounded-lg hover:bg-teal-50 whitespace-nowrap"
          >
            <Wand2 className="w-3.5 h-3.5 text-teal-700" />
            {language === 'bn'
              ? '৫০০ কন্টেন্ট ও হ্যাশট্যাগ ($0)'
              : '500 Content & Hashtags ($0)'}
          </button>
          <button
            type="button"
            onClick={() => setShowHooksManager((s) => !s)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border whitespace-nowrap transition-colors ${
              showHooksManager
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Zap className={`w-3.5 h-3.5 ${showHooksManager ? 'text-teal-400' : 'text-slate-600'}`} />
            {language === 'bn'
              ? showHooksManager
                ? 'হুকস ও অটোমেশন (সক্রিয়)'
                : 'হুকস ও অটোমেশন হাব'
              : showHooksManager
              ? 'Hooks Engine (Active)'
              : 'Hooks Engine'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('brands')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5" />
            {language === 'bn' ? 'লোকাল ওয়াটারমার্ক' : 'Local Watermark'}
          </button>
        </div>
      </div>

      {/* Claude Code Hooks Architecture & Lifecycle Automation Hub ($0) */}
      {showHooksManager && (
        <StudioHooksManagerView language={language} />
      )}

      {/* Unified Master AI Bulk Command Hub (1-10 Prompts + Attached File -> All AI Plugins) */}
      {showUnifiedBulkHub && (
        <UnifiedMasterBulkAiHub
          language={language}
          canCopyOrDownload={canCopyOrDownload}
          activeBrief={activeBrief}
          onChangeBrief={setActiveBrief}
          deepSector={deepLink?.tab === 'ai-tools' ? deepLink.sector : undefined}
          onNavigate={onNavigate}
          onOpenMasterStrategy8in1={() => {
            setShowMasterWorkbench(true);
            setWorkbenchMode('orchestrator');
          }}
          onSendImageToFbStudio={onSendImageToFbStudio}
          onAddFilesToBatch={onAddFilesToBatch}
        />
      )}

      {/* Advanced Website, Brand & Campaign Banner Studio ($0) */}
      <AdvancedCampaignBannerStudio language={language} brandName={defaultAccountLabel || 'AlluraVentures Global'} />

      {/* Color Design & Brand Palette Studio ($0) */}
      <ColorDesignPaletteStudio language={language} />

      {/* Master 8-Domain Workflow, Roleplay, Deep Thinking & Forecast Workbench */}
      {showMasterWorkbench && (
        <MasterWorkflowWorkbench
          language={language}
          activeBrief={activeBrief}
          onChangeBrief={setActiveBrief}
          canCopyOrDownload={canCopyOrDownload}
          mode={workbenchMode}
          onModeChange={setWorkbenchMode}
          onFilterCatalogByKeyword={(kw) => {
            setSearchQuery(kw);
            setSelectedCategory('ALL');
            setVisibleCount(24);
          }}
        />
      )}

      {/* Logged-In Email / Mobile Account Identity & Auto-Bind Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1 text-xs">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <UserCheck className="w-4 h-4 text-emerald-600" />
            <span>
              {language === 'bn'
                ? `সক্রিয় অ্যাকাউন্ট / Active Identity: ${defaultAccountLabel}`
                : `Active Signed-In Account: ${defaultAccountLabel}`}
            </span>
          </div>
          <div className="text-slate-600 tabular-nums">
            মোট ইউনিক টুল: {AI_TOOLS_CATALOG.length.toLocaleString()} · আপনার অ্যাকাউন্টে সেভড: {boundCount.toLocaleString()}/{AI_TOOLS_CATALOG.length.toLocaleString()} · ডুপ্লিকেট: ০ · 100% Free ($0)
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={accountHandleDraft}
            onChange={(e) => setAccountHandleDraft(e.target.value)}
            placeholder={language === 'bn' ? 'আপনার Email বা Mobile নং…' : 'Email or Mobile for tools…'}
            className="px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg bg-white min-w-[220px]"
          />
          <button
            type="button"
            disabled={bindingAll}
            onClick={() => void handleAutoBindAll()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg disabled:opacity-50 whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {bindingAll
              ? language === 'bn'
                ? 'বাইন্ড হচ্ছে…'
                : 'Binding…'
              : language === 'bn'
              ? `সব ${AI_TOOLS_CATALOG.length.toLocaleString()}টি টুল অ্যাকাউন্টে যুক্ত করুন`
              : `Auto-Bind All ${AI_TOOLS_CATALOG.length.toLocaleString()} Tools`}
          </button>
        </div>
      </div>

      {/* Optional Use Bilingual Banner */}
      <div className="bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-4 py-3 text-xs leading-relaxed">
        <strong>ঐচ্ছিক ব্যবহার · Optional Usage:</strong> প্রতিটি টুল কার্ডে বাংলা ও ইংরেজি নির্দেশনা ও স্বয়ংক্রিয় প্রম্পট দেওয়া আছে। চাইলে আপনার নিজের ইমেইল দিয়ে বাইন্ড ও ওপেন করুন, অথবা AI ছাড়াই সরাসরি স্টুডিও ওয়ার্কবেঞ্চে কাজ করুন।
      </div>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg px-4 py-2.5 text-xs flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="text-emerald-700 hover:underline">
            {language === 'bn' ? 'বন্ধ করুন' : 'Dismiss'}
          </button>
        </div>
      )}
      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-900 rounded-lg px-4 py-2.5 text-xs flex items-center justify-between">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} className="text-red-700 hover:underline">
            {language === 'bn' ? 'বন্ধ করুন' : 'Dismiss'}
          </button>
        </div>
      )}

      {/* Built-In $0 Offline 500-Row Customized Content & Hashtag Batch Generator */}
      {showContentGenerator && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                অফলাইন ৫০০ কাস্টমাইজড কন্টেন্ট ও হ্যাশট্যাগ বিল্ডার · Offline 500 Content & Hashtag Builder ($0)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {language === 'bn'
                  ? 'কোনো পেইড API ছাড়াই একসাথে ৫০০ রো বাংলা/ইংরেজি ক্যাপশন ও হ্যাশট্যাগ তৈরি করে Google Sheets / Canva Bulk Create-এ ব্যবহার করুন।'
                  : 'Generate up to 500 customized caption & hashtag rows locally at $0 for Bulk Create & Social campaigns.'}
              </p>
            </div>
            {!canCopyOrDownload && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md">
                <Lock className="w-3 h-3" />
                {language === 'bn'
                  ? 'Admin লক সক্রিয়: কপি/CSV এক্সপোর্ট কেবল Admin-এর জন্য'
                  : 'Admin Lock: Copy/CSV export restricted to Admin'}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
            <label className="space-y-1 md:col-span-2">
              <span className="font-medium text-slate-700">
                {language === 'bn' ? 'প্রোডাক্ট বা ক্যাম্পেইনের নাম' : 'Product / Campaign Topic'}
              </span>
              <input
                type="text"
                value={batchProductTopic}
                onChange={(e) => setBatchProductTopic(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-slate-700">
                {language === 'bn' ? 'মূল ব্র্যান্ড হ্যাশট্যাগ' : 'Primary Brand Hashtag'}
              </span>
              <input
                type="text"
                value={batchBrandTag}
                onChange={(e) => setBatchBrandTag(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-slate-700">
                {language === 'bn' ? 'রো সংখ্যা (১০–৫০০)' : 'Rows Count (10–500)'}
              </span>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={10}
                  max={500}
                  value={batchRowCount}
                  onChange={(e) => setBatchRowCount(Math.max(10, Math.min(500, Number(e.target.value) || 500)))}
                  className="w-24 px-2.5 py-2 border border-slate-300 rounded-lg font-mono tabular-nums"
                />
                <button
                  type="button"
                  onClick={handleGenerateContentRows}
                  className="flex-1 px-3 py-2 font-semibold text-white rounded-lg whitespace-nowrap bg-teal-700 hover:bg-teal-800"
                >
                  {language === 'bn' ? 'জেনারেট করুন' : 'Generate'}
                </button>
              </div>
            </label>
          </div>

          {generatedRows.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-800 tabular-nums">
                  {language === 'bn'
                    ? `মোট ${generatedRows.length}টি রো প্রস্তুত (প্রথম ২৫টি প্রিভিউ)`
                    : `Generated ${generatedRows.length} rows (showing first 25 preview)`}
                </span>
                {canCopyOrDownload && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopyMatrix()}
                      className="inline-flex items-center gap-1 px-3 py-1.5 font-medium text-slate-800 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200"
                    >
                      {copiedMatrix ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedMatrix ? 'Copied First 50' : 'Copy Batch'}
                    </button>
                    <button
                      type="button"
                      onClick={exportRowsCsv}
                      className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download {generatedRows.length}-Row CSV
                    </button>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto max-h-64 border border-slate-200 rounded-lg">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 sticky top-0">
                    <tr>
                      <th className="py-2 px-3">#</th>
                      <th className="py-2 px-3">Caption</th>
                      <th className="py-2 px-3">Hashtags</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {generatedRows.slice(0, 25).map((r) => (
                      <tr key={r.index} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-mono text-slate-500">{r.index}</td>
                        <td className="py-2 px-3 text-slate-800">{r.captionBn}</td>
                        <td className="py-2 px-3 font-mono text-blue-700">{r.hashtags}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Search, Wing & 15-Category Directory Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-lg">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleCount(24);
              }}
              placeholder="টুল, ডোমেইন, নেগোসিয়েশন, কালার, ফোরকাস্ট বা বাংলা/ইংরেজি কীওয়ার্ড লিখে খুঁজুন…"
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            />
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-600 tabular-nums">
            <span>
              প্রদর্শিত: <strong>{Math.min(visibleCount, filteredTools.length).toLocaleString()}</strong> /{' '}
              <strong>{filteredTools.length.toLocaleString()}</strong> ইউনিক ফ্রি টুল
            </span>
            {(searchQuery || selectedCategory !== 'ALL' || wingFilter !== 'ALL') && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 text-teal-700 hover:underline font-semibold"
              >
                <RotateCcw className="w-3 h-3" />
                রিসেট / Reset
              </button>
            )}
          </div>
        </div>

        {/* Wing filter buttons */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="font-semibold text-slate-500 mr-1">
            উইং ফিল্টার · Wing:
          </span>
          {(
            [
              { id: 'ALL', label: 'All Wings · সব' },
              { id: 'overview', label: 'Overview · ড্যাশবোর্ড' },
              { id: 'website-studio', label: 'Website · ওয়েবসাইট' },
              { id: 'social-studio', label: 'Social · সোশ্যাল' },
              { id: 'branding-studio', label: 'Branding · ব্র্যান্ডিং' },
              { id: 'product-studio', label: 'Product · প্রোডাক্ট' },
              { id: 'bulk-generator', label: 'Bulk · বাল্ক' },
              { id: 'projects', label: 'Projects · প্রজেক্ট' },
              { id: 'approvals', label: 'Approvals · অ্যাপ্রুভাল' },
              { id: 'studio', label: 'Canvas · ডিজাইন' },
              { id: 'export', label: 'Export · ডাউনলোড' },
            ] as Array<{ id: 'ALL' | NavigationTab; label: string }>
          ).map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => {
                setWingFilter(w.id);
                setVisibleCount(24);
              }}
              className={`px-2.5 py-1 rounded-lg border font-medium transition-colors ${
                wingFilter === w.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {w.label}
            </button>
          ))}
        </div>

        {/* 15-Category Directory Selector */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('ALL');
              setVisibleCount(24);
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors tabular-nums ${
              selectedCategory === 'ALL'
                ? 'bg-teal-700 text-white border-teal-700'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            সব ক্যাটাগরি · All ({categoryCounts.ALL.toLocaleString()})
          </button>

          {AI_TOOL_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.id);
                  setVisibleCount(24);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors tabular-nums text-left ${
                  active
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
                title={`${cat.subtitleBn} — ${cat.subtitleEn}`}
              >
                {language === 'bn' ? cat.titleBn : cat.titleEn} ({(categoryCounts[cat.id] || 0).toLocaleString()})
              </button>
            );
          })}
        </div>
      </div>

      {/* Deduplicated Equal-Bilingual Tool Directory Grid */}
      {filteredTools.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <div className="text-sm font-semibold text-slate-900">
            কোনো মিল পাওয়া যায়নি · No matching tools
          </div>
          <p className="text-xs text-slate-500">
            সার্চ টেক্সট বা ফিল্টার পরিবর্তন করুন অথবা সব টুল দেখতে রিসেট করুন।
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            সব টুল দেখান · Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredTools.slice(0, visibleCount).map((tool) => {
              const boundEntry = boundMap[tool.id];
              const isBound = Boolean(boundEntry);
              const currentHandleVal =
                perToolDrafts[tool.id] ?? boundEntry?.accountHandle ?? accountHandleDraft ?? defaultAccountLabel;
              const categoryMeta = AI_TOOL_CATEGORIES.find((c) => c.id === tool.primaryCategory);
              const promptPreview = buildPromptForTool(tool, activeBrief, language);
              const isPromptExpanded = expandedPromptId === tool.id;
              const isPromptCopied = copiedPromptId === tool.id;

              return (
                <div
                  key={tool.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3.5"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 leading-snug">
                          {tool.nameBn || tool.name}
                        </h3>
                        <div className="text-[11px] font-semibold text-teal-800 truncate">
                          {tool.name}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                          {tool.freePlanNoteBn} · {tool.freePlanNoteEn}
                        </div>
                      </div>

                      {tool.isBuiltInWorkbench ? (
                        <button
                          type="button"
                          onClick={() => handleLaunchBuiltInWorkbench(tool)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 shrink-0"
                        >
                          <Sparkles className="w-3 h-3" />
                          {language === 'bn' ? 'চালান' : 'Launch'}
                        </button>
                      ) : (
                        <a
                          href={tool.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 shrink-0"
                        >
                          {language === 'bn' ? 'ওপেন' : 'Open'}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>

                    {/* Equal Bangla + English Task Guidance */}
                    <div className="space-y-1 text-xs leading-relaxed">
                      <p className="text-slate-800">{tool.useCaseBn}</p>
                      <p className="text-[11px] text-slate-500">{tool.useCaseEn}</p>
                    </div>

                    {/* Unboxed clean category metadata line */}
                    {categoryMeta && (
                      <div className="text-[11px] text-slate-500 pt-1.5 border-t border-slate-100 truncate">
                        {categoryMeta.titleBn} · {categoryMeta.titleEn}
                      </div>
                    )}

                    {/* Prompt Automation Action & Inline Preview */}
                    <div className="pt-1 flex flex-wrap items-center gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedPromptId((prev) => (prev === tool.id ? null : tool.id))
                        }
                        className="font-semibold text-slate-700 hover:text-teal-700 hover:underline"
                      >
                        {isPromptExpanded
                          ? 'প্রম্পট লুকান · Hide Prompt'
                          : 'প্রম্পট অটোমেশন · Auto Prompt'}
                      </button>
                      {!tool.isBuiltInWorkbench && (
                        <>
                          <span className="text-slate-300">·</span>
                          <button
                            type="button"
                            onClick={() => void handleCopyToolPrompt(tool, true)}
                            className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline"
                          >
                            {isPromptCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            {canCopyOrDownload
                              ? isPromptCopied
                                ? 'কপি হয়েছে · Opened'
                                : 'প্রম্পট কপি ও ওপেন · Copy & Open'
                              : 'প্রম্পট দেখুন ও ওপেন · Preview & Open'}
                          </button>
                        </>
                      )}
                    </div>

                    {isPromptExpanded && (
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-700 space-y-1.5">
                        <div className="font-mono whitespace-pre-wrap break-words leading-relaxed">
                          {promptPreview}
                        </div>
                        {canCopyOrDownload ? (
                          <button
                            type="button"
                            onClick={() => void handleCopyToolPrompt(tool, false)}
                            className="inline-flex items-center gap-1 text-teal-700 font-semibold hover:underline"
                          >
                            {isPromptCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            {isPromptCopied ? 'Copied to Clipboard' : 'Copy Prompt Text'}
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] text-amber-800">
                            <Lock className="w-3 h-3" />
                            Admin copy lock active (prompt visible for manual use)
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Personal Email / Account Binding Footer */}
                  <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
                    <div className="flex items-center gap-1.5">
                      <Link2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <input
                        type="text"
                        value={currentHandleVal}
                        onChange={(e) =>
                          setPerToolDrafts((prev) => ({ ...prev, [tool.id]: e.target.value }))
                        }
                        placeholder={defaultAccountLabel}
                        className="flex-1 min-w-0 px-2.5 py-1.5 text-[11px] font-mono border border-slate-200 rounded-md bg-slate-50 focus:bg-white"
                        aria-label={`${tool.name} account handle`}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500 truncate">
                        {isBound
                          ? `সেভড · Bound: ${boundEntry.accountHandle}`
                          : 'অ্যাকাউন্ট যুক্ত করুন · Ready'}
                      </span>
                      <button
                        type="button"
                        disabled={savingToolId === tool.id}
                        onClick={() => void handleToggleBindTool(tool, !isBound)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md border transition-colors shrink-0 ${
                          isBound
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {isBound && <Check className="w-3 h-3" />}
                        {savingToolId === tool.id
                          ? 'Saving…'
                          : isBound
                          ? 'সেভড · Saved'
                          : 'যুক্ত করুন · Save'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {visibleCount < filteredTools.length && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2 tabular-nums">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => Math.min(filteredTools.length, c + 48))}
                className="px-4 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                আরও ৪৮টি দেখুন · Load 48 More ({(filteredTools.length - visibleCount).toLocaleString()} বাকি)
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(filteredTools.length)}
                className="px-4 py-2 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100"
              >
                সব {filteredTools.length.toLocaleString()}টি দেখান · Show All
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
