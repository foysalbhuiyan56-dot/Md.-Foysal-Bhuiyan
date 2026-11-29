import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Layers,
  Link2,
  Lock,
  Search,
  Sparkles,
  UserCheck,
  Wand2,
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

interface AiToolsHubViewProps {
  language: UILanguage;
  currentUser: SafeAuthUser;
  canCopyOrDownload: boolean;
  onUserUpdated: (updated: SafeAuthUser) => void;
  onNavigate: (tab: NavigationTab) => void;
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
  onUserUpdated,
  onNavigate,
}) => {
  const defaultAccountLabel =
    currentUser.email || currentUser.phone || currentUser.identifier || '';

  const [selectedCategory, setSelectedCategory] = useState<'ALL' | AiToolCategoryId>('ALL');
  const [wingFilter, setWingFilter] = useState<'ALL' | NavigationTab>('ALL');
  const [visibleCount, setVisibleCount] = useState<number>(24);
  const [searchQuery, setSearchQuery] = useState('');
  const [accountHandleDraft, setAccountHandleDraft] = useState(defaultAccountLabel);
  const [perToolDrafts, setPerToolDrafts] = useState<Record<string, string>>({});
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
      const hay = `${tool.name} ${tool.useCaseBn} ${tool.useCaseEn} ${catNames}`.toLowerCase();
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
            ? `${tool.name} আপনার অ্যাকাউন্ট (${chosenHandle || defaultAccountLabel})-এ যুক্ত হয়েছে।`
            : `${tool.name} আপনার অ্যাকাউন্ট তালিকা থেকে সরানো হয়েছে।`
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
          ? `সফলভাবে সব ${res.boundCount}টি ইউনিক ফ্রি AI টুল আপনার অ্যাকাউন্ট (${handle})-এ স্বয়ংক্রিয়ভাবে যুক্ত করা হয়েছে।`
          : `Auto-linked all ${res.boundCount} unique Free AI tools to ${handle}.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Auto-bind failed.');
    } finally {
      setBindingAll(false);
    }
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
    <div className="space-y-6">
      {/* Header */}
      <div className="border border-teal-200 bg-teal-50/70 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start gap-3.5 max-w-3xl">
          <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
            <Wand2 className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-slate-900">
              {language === 'bn'
                ? `ফ্রি AI টুলস হাব — ${AI_TOOLS_CATALOG.length}টি ইউনিক টুল (${AI_TOOL_CATEGORIES.length}টি ক্যাটাগরি · ডাবল ছাড়া)`
                : `Ai Tools (Free) Hub — ${AI_TOOLS_CATALOG.length} Unique Deduplicated Tools (${AI_TOOL_CATEGORIES.length} Categories)`}
            </h1>
            <p className="text-xs text-slate-700 leading-relaxed">
              {language === 'bn'
                ? `সব ${AI_TOOLS_CATALOG.length}টি ফ্রি AI টুল পেমেন্ট/টাকা ছাড়া ও কোনো ডুপ্লিকেট ছাড়া যুক্ত করা হয়েছে। এই AI টুলগুলো সম্পূর্ণ ঐচ্ছিক (Optional): চাইলে আপনার মেইল/অ্যাকাউন্ট থেকে চালাতে ও সেভ করতে পারবেন, আর ব্যবহার না করলে AI ছাড়াই সব উইংয়ে স্বাভাবিকভাবে কাজ করতে পারবেন।`
                : `All ${AI_TOOLS_CATALOG.length} payment-free AI tools are deduplicated and cross-tagged by wing. Usage is completely optional — connect your own email if desired, or work directly in the studio without AI.`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowContentGenerator((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-teal-900 bg-white border border-teal-200 rounded-lg hover:bg-teal-50 whitespace-nowrap"
          >
            <Wand2 className="w-3.5 h-3.5 text-teal-700" />
            {language === 'bn'
              ? '৫০০ কন্টেন্ট ও হ্যাশট্যাগ জেনারেটর ($0)'
              : '500 Content & Hashtag Builder ($0)'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('brands')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5" />
            {language === 'bn'
              ? 'লোকাল বাল্ক ওয়াটারমার্ক স্টুডিও'
              : 'Local Watermark Studio'}
          </button>
        </div>
      </div>

      {/* Logged-In Email / Mobile Account Identity & Auto-Bind Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1 text-xs">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <UserCheck className="w-4 h-4 text-emerald-600" />
            <span>
              {language === 'bn'
                ? `সক্রিয় লগ-ইন অ্যাকাউন্ট: ${defaultAccountLabel}`
                : `Active Signed-In Account: ${defaultAccountLabel}`}
            </span>
          </div>
          <div className="text-slate-600 tabular-nums">
            {language === 'bn'
              ? `মোট ইউনিক AI টুল: ${AI_TOOLS_CATALOG.length}টি · আপনার অ্যাকাউন্টে সেভড: ${boundCount}/${AI_TOOLS_CATALOG.length}টি · ডুপ্লিকেট: ০টি`
              : `Unique Catalog: ${AI_TOOLS_CATALOG.length} Tools · Bound to Your Account: ${boundCount}/${AI_TOOLS_CATALOG.length} · Duplicates: 0`}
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
              ? `সব ${AI_TOOLS_CATALOG.length}টি টুলে আমার এই অ্যাকাউন্ট বাইন্ড করুন`
              : `Auto-Bind All ${AI_TOOLS_CATALOG.length} Tools to My Account`}
          </button>
        </div>
      </div>

      {/* Optional Use Bangla Banner */}
      <div className="bg-blue-50 border border-blue-200 text-blue-950 rounded-xl px-4 py-3 text-xs leading-relaxed">
        {language === 'bn'
          ? 'ঐচ্ছিক ব্যবহার (Optional): প্রতিটি কাজের জন্য প্রাসঙ্গিক ফ্রি AI টুলগুলো স্বাভাবিকভাবে দেখানো হয় — চাইলে আপনার নিজের মেইল/অ্যাকাউন্ট থেকে ব্যবহার করতে পারবেন, আর না চাইলে AI ছাড়াই সরাসরি স্টুডিওতে কাজ করতে পারবেন। সবগুলো টুল ১০০% ফ্রি (৳০) ও ডাবল ছাড়া।'
          : 'Optional Usage: Free AI tools appear alongside every wing for convenience. Connect from your own email/account anytime, or skip AI entirely and work directly inside the studio.'}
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
                {language === 'bn'
                  ? 'অফলাইন ৫০০ কাস্টমাইজড কন্টেন্ট ও হ্যাশট্যাগ ব্যাচ বিল্ডার ($0 Forever)'
                  : 'Offline 500 Customized Content & Hashtag Batch Builder ($0 Forever)'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {language === 'bn'
                  ? 'কোনো পেইড API ছাড়াই একসাথে ৫০০ রো বাংলা/ইংরেজি ক্যাপশন ও হ্যাশট্যাগ তৈরি করে ChatGPT / Google Sheets / Canva Bulk Create-এ ব্যবহার করুন।'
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
                  className="w-24 px-2.5 py-2 border border-slate-300 rounded-lg font-mono"
                />
                <button
                  type="button"
                  onClick={handleGenerateContentRows}
                  className="flex-1 px-3 py-2 font-semibold text-white rounded-lg whitespace-nowrap"
                  style={{ backgroundColor: 'var(--brand-accent)' }}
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

      {/* Search, Wing & Category Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleCount(24);
              }}
              placeholder={
                language === 'bn'
                  ? 'AI টুলের নাম বা কাজের ধরন লিখে খুঁজুন…'
                  : 'Search AI tool name or use-case…'
              }
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            />
          </div>
          <div className="text-xs text-slate-600 tabular-nums">
            {language === 'bn'
              ? `প্রদর্শিত হচ্ছে ${Math.min(visibleCount, filteredTools.length)} / ${filteredTools.length}টি ইউনিক ফ্রি AI টুল`
              : `Showing ${Math.min(visibleCount, filteredTools.length)} of ${filteredTools.length} unique Free AI tools`}
          </div>
        </div>

        {/* Wing filter chips */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="font-semibold text-slate-500 mr-1">
            {language === 'bn' ? 'কাজ/উইং ফিল্টার:' : 'Wing Filter:'}
          </span>
          {(
            [
              { id: 'ALL', label: 'All Wings' },
              { id: 'website-studio', label: 'Website Wing' },
              { id: 'social-studio', label: 'Social Wing' },
              { id: 'branding-studio', label: 'Branding Wing' },
              { id: 'product-studio', label: 'Product Wing' },
              { id: 'bulk-generator', label: 'Bulk Generator' },
              { id: 'studio', label: 'Design Studio' },
              { id: 'backgrounds', label: 'Backgrounds' },
              { id: 'export', label: 'Download Center' },
            ] as Array<{ id: 'ALL' | NavigationTab; label: string }>
          ).map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => {
                setWingFilter(w.id);
                setVisibleCount(24);
              }}
              className={`px-2.5 py-1 rounded-md border font-medium transition-colors ${
                wingFilter === w.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {w.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('ALL');
              setVisibleCount(24);
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
              selectedCategory === 'ALL'
                ? 'bg-teal-700 text-white border-teal-700'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {language === 'bn'
              ? `সবগুলো ইউনিক AI (${categoryCounts.ALL})`
              : `All Unique Tools (${categoryCounts.ALL})`}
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
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                  active
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {language === 'bn' ? cat.titleBn : cat.titleEn} ({categoryCounts[cat.id]})
              </button>
            );
          })}
        </div>
      </div>

      {/* Deduplicated AI Tools Grid */}
      {filteredTools.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <div className="text-sm font-semibold text-slate-900">
            {language === 'bn' ? 'কোনো মিল পাওয়া যায়নি' : 'No matching AI tools'}
          </div>
          <p className="text-xs text-slate-500">
            {language === 'bn'
              ? 'সার্চ টেক্সট পরিবর্তন করুন অথবা সব ক্যাটাগরি নির্বাচন করুন।'
              : 'Clear your search query or select All Unique Tools.'}
          </p>
        </div>
      ) : (
        <>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredTools.slice(0, visibleCount).map((tool) => {
            const boundEntry = boundMap[tool.id];
            const isBound = Boolean(boundEntry);
            const currentHandleVal =
              perToolDrafts[tool.id] ?? boundEntry?.accountHandle ?? accountHandleDraft ?? defaultAccountLabel;
            const categoryText = tool.categories
              .map((cid) => {
                const meta = AI_TOOL_CATEGORIES.find((c) => c.id === cid);
                return meta ? (language === 'bn' ? meta.titleBn : meta.titleEn) : cid;
              })
              .join(' · ');

            return (
              <div
                key={tool.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900 truncate">{tool.name}</h3>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {language === 'bn' ? tool.freePlanNoteBn : tool.freePlanNoteEn}
                      </div>
                    </div>
                    <a
                      href={tool.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 shrink-0"
                    >
                      {language === 'bn' ? 'ওপেন করুন' : 'Open'}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {language === 'bn' ? tool.useCaseBn : tool.useCaseEn}
                  </p>

                  <div className="text-[11px] text-slate-500 leading-snug pt-1 border-t border-slate-100">
                    {categoryText}
                  </div>
                </div>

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
                        ? language === 'bn'
                          ? `সেভড: ${boundEntry.accountHandle}`
                          : `Bound: ${boundEntry.accountHandle}`
                        : language === 'bn'
                        ? 'আপনার লগ-ইন অ্যাকাউন্ট দিয়ে যুক্ত করুন'
                        : 'Ready for your account'}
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
                        ? language === 'bn'
                          ? 'সেভ করা আছে'
                          : 'Saved'
                        : language === 'bn'
                        ? 'যুক্ত করুন'
                        : 'Save Account'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {visibleCount < filteredTools.length && (
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setVisibleCount((c) => Math.min(filteredTools.length, c + 24))}
              className="px-4 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              {language === 'bn'
                ? `আরও ২৪টি দেখুন (বাকি ${filteredTools.length - visibleCount}টি)`
                : `Load 24 More (${filteredTools.length - visibleCount} remaining)`}
            </button>
            <button
              type="button"
              onClick={() => setVisibleCount(filteredTools.length)}
              className="px-4 py-2 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100"
            >
              {language === 'bn'
                ? `সব ${filteredTools.length}টি টুল দেখান`
                : `Show All ${filteredTools.length} Tools`}
            </button>
          </div>
        )}
        </>
      )}
    </div>
  );
};
