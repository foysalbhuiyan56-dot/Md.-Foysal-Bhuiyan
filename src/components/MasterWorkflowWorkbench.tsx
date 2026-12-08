import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  BrainCircuit,
  Check,
  Copy,
  Download,
  FileText,
  Lock,
  MessageSquare,
  Palette,
  Play,
  Send,
  ShoppingBag,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { UILanguage } from '../types/studio';
import { triggerBlobDownload } from '../utils/exporter';
import {
  buildOfflineMasterResult,
  computeForecastScenarios,
  executeMasterOrchestrator,
  formatForecastCsv,
  formatMasterReportMarkdown,
  type ForecastInputs,
  type MasterWorkflowResult,
  type RoleplayPersonaId,
  type WorkflowGoalId,
} from '../utils/masterOrchestrator';

export type WorkbenchMode = 'orchestrator' | 'roleplay' | 'thinking' | 'forecast';

interface MasterWorkflowWorkbenchProps {
  language: UILanguage;
  activeBrief: string;
  onChangeBrief: (next: string) => void;
  canCopyOrDownload: boolean;
  initialMode?: WorkbenchMode;
  mode?: WorkbenchMode;
  onModeChange?: (next: WorkbenchMode) => void;
  onFilterCatalogByKeyword?: (keyword: string) => void;
}

interface RoleplayTurn {
  speaker: 'counterparty' | 'you';
  textBn: string;
  textEn: string;
  tacticLabel?: string;
}

const PERSONA_OPTIONS: Array<{
  id: RoleplayPersonaId;
  labelBn: string;
  labelEn: string;
  openerBn: string;
  openerEn: string;
}> = [
  {
    id: 'skeptical-buyer',
    labelBn: 'সন্দেহপ্রবণ অনলাইন ক্রেতা',
    labelEn: 'Skeptical Online Buyer',
    openerBn: '"অনলাইনে অর্ডার করলে ছবির মতো জিনিস পাবো তো? অন্য পেজে তো ৩০০ টাকা কমে দেখলাম!"',
    openerEn: '"Will it match the photos? Another page offers the same look for 300 BDT less!"',
  },
  {
    id: 'wholesale-dealer',
    labelBn: 'হোলসেল ও ডিস্ট্রিবিউটর ডিলার',
    labelEn: 'Wholesale Bulk Dealer',
    openerBn: '"৫০ পিস নেবো, কিন্তু রেট ২০% কমাতে হবে আর অর্ধেক টাকা মাল বিক্রির পর দেবো।"',
    openerEn: '"I can buy 50 units, but I need 20% off and 50% credit after sell-through."',
  },
  {
    id: 'enterprise-b2b',
    labelBn: 'কর্পোরেট ও B2B ক্লায়েন্ট',
    labelEn: 'Enterprise B2B Buyer',
    openerBn: '"আপনাদের ব্র্যান্ডিং ও ক্যাটালগ মান ভালো, কিন্তু আমাদের টিম বলছে ইন-হাউস করলেই খরচ কমবে।"',
    openerEn: '"Your quality looks sharp, though our procurement team thinks handling it in-house is cheaper."',
  },
  {
    id: 'investor-qa',
    labelBn: 'কঠোর বিনিয়োগকারী (Investor Q&A)',
    labelEn: 'Tough Investor Q&A',
    openerBn: '"ফেসবুক অ্যাড খরচ দিনদিন বাড়ছে—আপনাদের ব্যবসার আসল Moat বা রিপিট-অর্ডার লাভ কোথায়?"',
    openerEn: '"Ad CPMs keep climbing—where is your real defensible moat and repeat buyer profit?"',
  },
  {
    id: 'supplier-delay',
    labelBn: 'বিলম্বিত সাপ্লায়ার নেগোসিয়েশন',
    labelEn: 'Delayed Supplier SLA',
    openerBn: '"বন্দর জটিলতার কারণে মাল পৌঁছাতে আরও ১২ দিন দেরি হবে, আগের রেটে এখন দিতে পারছি না।"',
    openerEn: '"Shipment is delayed 12 extra days at customs, and raw material costs pushed our quote up."',
  },
];

const THINKING_MODELS = [
  {
    id: 'first-principles',
    nameBn: '১. ফার্স্ট প্রিন্সিপলস (First Principles)',
    nameEn: '1. First Principles',
    questionBn: 'সব প্রচলিত নিয়ম ভুলে গেলে এই কাজের ৩টি অপরিহার্য মৌলিক সত্য কী?',
    questionEn: 'Strip away industry habits—what are the 3 non-negotiable truths here?',
    placeholderBn: 'যেমন: ক্রেতা আসল পণ্যের গ্যারান্টি ও দ্রুত ডেলিভারি ছাড়া কিছু চায় না…',
    placeholderEn: 'E.g. Buyers only optimize for trust proof + fast delivery + clear outcome…',
  },
  {
    id: 'second-order',
    nameBn: '২. দ্বিতীয় ও তৃতীয় স্তরের প্রভাব (Second-Order)',
    nameEn: '2. Second-Order Effects',
    questionBn: 'আজকের এই সিদ্ধান্ত বা ডিসকাউন্টের ১ মাস ও ৬ মাস পর কী ফলাফল হবে?',
    questionEn: 'If we run this tactic today, what happens in 30 days and 180 days?',
    placeholderBn: 'যেমন: বড় ছাড় দিলে আজ সেল বাড়বে, কিন্তু পরের মাসে ফুল প্রাইসে কেউ কিনতে চাইবে না…',
    placeholderEn: 'E.g. Heavy discounting spikes day-1 volume but trains buyers to wait for sales…',
  },
  {
    id: 'inversion',
    nameBn: '৩. ইনভার্সন ও প্রি-মর্টেম (Pre-Mortem)',
    nameEn: '3. Inversion & Pre-Mortem',
    questionBn: 'ধরুন ৬ মাস পর এই প্রজেক্টটি ব্যর্থ হয়েছে—কোন ৩টি ভুলে ব্যর্থ হতে পারে?',
    questionEn: 'Assume it failed 6 months from now—what 3 failure modes killed it?',
    placeholderBn: 'যেমন: (ক) COD রিটার্ন ১৫% ছাড়ানো (খ) ল্যান্ডিং পেজ লোড স্লো হওয়া (গ) ফলোআপ না করা…',
    placeholderEn: 'E.g. (1) Unverified COD returns >15%, (2) Slow checkout UX, (3) Zero retention loop…',
  },
  {
    id: 'game-theory',
    nameBn: '৪. গেম থিওরি ও প্রতিযোগী প্রতিক্রিয়া',
    nameEn: '4. Game Theory Payoff',
    questionBn: 'আমরা দাম বাড়ালে বা ফ্রি ডেলিভারি দিলে প্রধান প্রতিযোগীরা পাল্টা কী চাল দেবে?',
    questionEn: 'If we change price or bundle terms, how will top 2 competitors counter-move?',
    placeholderBn: 'যেমন: প্রতিযোগীরা দাম কমালে আমরা দাম না কমিয়ে বোনাস গিফট ও ওয়ারেন্টি কার্ড দেবো…',
    placeholderEn: 'E.g. Rather than matching price cuts, we counter with 2-pack value add + warranty…',
  },
  {
    id: 'blue-ocean',
    nameBn: '৫. ব্লু ওশান ERRC স্ট্র্যাটেজি',
    nameEn: '5. Blue Ocean ERRC Matrix',
    questionBn: 'কী বাদ দেবো (Eliminate), কী কমাবো (Reduce), কী বাড়াবো (Raise), কী নতুন আনবো (Create)?',
    questionEn: 'What industry friction will we Eliminate, Reduce, Raise, and Create newly?',
    placeholderBn: 'Eliminate: অস্পষ্ট প্রোডাক্ট ছবি · Create: আনবক্সিং রিটার্ন-মুক্ত গ্যারান্টি…',
    placeholderEn: 'Eliminate: generic stock photos · Create: localized live-demo proof cards…',
  },
  {
    id: 'swot-tows',
    nameBn: '৬. SWOT থেকে বাস্তব TOWS অ্যাকশন',
    nameEn: '6. SWOT-to-TOWS Action Plan',
    questionBn: 'আমাদের নিজস্ব শক্তিকে কাজে লাগিয়ে বাজারের কোন সুযোগ সবচেয়ে দ্রুত নেওয়া সম্ভব?',
    questionEn: 'How does our internal strength directly capture the highest-leverage opportunity?',
    placeholderBn: 'নিজস্ব স্টুডিও ইমেজ ক্যাপাসিটি দিয়ে সপ্তাহে ১০০টি নতুন ক্রিয়েটিভ টেস্ট করা…',
    placeholderEn: 'Use bulk creative production speed to out-test slower competitors 5:1…',
  },
];

export const MasterWorkflowWorkbench: React.FC<MasterWorkflowWorkbenchProps> = ({
  language,
  activeBrief,
  onChangeBrief,
  canCopyOrDownload,
  initialMode = 'orchestrator',
  mode: controlledMode,
  onModeChange,
  onFilterCatalogByKeyword,
}) => {
  const [internalMode, setInternalMode] = useState<WorkbenchMode>(initialMode);
  const mode = controlledMode ?? internalMode;
  const setMode = (next: WorkbenchMode) => {
    setInternalMode(next);
    onModeChange?.(next);
  };
  const [goal, setGoal] = useState<WorkflowGoalId>('ecommerce-growth');
  const [persona, setPersona] = useState<RoleplayPersonaId>('skeptical-buyer');
  const [isRunning, setIsRunning] = useState(false);
  const [sourceLabel, setSourceLabel] = useState<'gemini' | 'offline-engine'>('offline-engine');
  const [result, setResult] = useState<MasterWorkflowResult>(() =>
    buildOfflineMasterResult(activeBrief, 'ecommerce-growth', 'skeptical-buyer')
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Roleplay interactive conversation state
  const [roleplayHistory, setRoleplayHistory] = useState<RoleplayTurn[]>(() => {
    const p = PERSONA_OPTIONS[0];
    return [{ speaker: 'counterparty', textBn: p.openerBn, textEn: p.openerEn }];
  });
  const [customReply, setCustomReply] = useState('');
  const [confidenceScore, setConfidenceScore] = useState(72);

  // Thinking canvas notes
  const [selectedModelId, setSelectedModelId] = useState(THINKING_MODELS[0].id);
  const [thinkingNotes, setThinkingNotes] = useState<Record<string, string>>({});

  // Data Forecast reactive inputs
  const [forecastInputs, setForecastInputs] = useState<ForecastInputs>({
    monthlyVisitors: 30000,
    conversionRatePct: 2.4,
    aovBdt: 1450,
    adSpendBdt: 40000,
    cogsPct: 40,
    returnRatePct: 7,
    courierFeeBdt: 95,
  });

  const forecastRows = useMemo(() => computeForecastScenarios(forecastInputs), [forecastInputs]);

  const handleRunMaster = async () => {
    const clean = activeBrief.trim() || 'AlluraCart Organic Skincare & Gadgets Launch';
    if (!activeBrief.trim()) onChangeBrief(clean);
    setIsRunning(true);
    try {
      const out = await executeMasterOrchestrator({
        brief: clean,
        goal,
        persona,
      });
      setResult(out.result);
      setSourceLabel(out.source);
    } finally {
      setIsRunning(false);
    }
  };

  const handleCopyText = async (key: string, text: string) => {
    if (!canCopyOrDownload) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard permission blocks
    }
  };

  const handleDownloadMarkdown = () => {
    if (!canCopyOrDownload) return;
    const md = formatMasterReportMarkdown(activeBrief || 'Studio Project', goal, result, forecastRows);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    void triggerBlobDownload(blob, 'allura_master_workflow_report.md', 100);
  };

  const handleDownloadForecastCsv = () => {
    if (!canCopyOrDownload) return;
    const csv = formatForecastCsv(forecastRows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    void triggerBlobDownload(blob, 'allura_90day_forecast_scenarios.csv', 100);
  };

  const switchPersona = (nextId: RoleplayPersonaId) => {
    setPersona(nextId);
    const found = PERSONA_OPTIONS.find((p) => p.id === nextId) || PERSONA_OPTIONS[0];
    setRoleplayHistory([{ speaker: 'counterparty', textBn: found.openerBn, textEn: found.openerEn }]);
    setConfidenceScore(70);
  };

  const applyRoleplayTactic = (tactic: 'value-anchor' | 'risk-reversal' | 'data-proof' | 'batna') => {
    const briefName = activeBrief.trim() || 'আমাদের প্রোডাক্ট/সার্ভিস';
    const responseBank: Record<
      typeof tactic,
      { youBn: string; youEn: string; counterBn: string; counterEn: string; delta: number; label: string }
    > = {
      'value-anchor': {
        label: 'Value & Bundle Anchor',
        youBn: `${briefName}-এ আমরা মূল কোয়ালিটি ধরে রাখি। তবে আপনি ২ পিস/বড় প্যাকে নিলে ইউনিটপ্রতি ১৫% সাশ্রয় + ডেলিভারি ফ্রি পাবেন—মোট খরচ কমে আসবে।`,
        youEn: `With ${briefName}, we protect raw quality while offering a 2-unit bundle that saves 15% per unit + free shipping.`,
        counterBn: '"হুম, ২ পিস নিলে ফ্রি ডেলিভারি পাওয়া গেলে মোট হিসাবটা যুক্তিসঙ্গত লাগছে। কোয়ালিটি খারাপ হলে কী ব্যবস্থা?"',
        counterEn: '"Okay, saving 15% with free shipping makes more sense. What happens if a unit arrives damaged?"',
        delta: 11,
      },
      'risk-reversal': {
        label: 'Zero-Risk Guarantee',
        youBn: 'একদমই চিন্তা করবেন না—১ টাকাও অগ্রিম ছাড়া ডেলিভারি ম্যানের সামনে প্যাক খুলে যাচাই করে টাকা দেবেন, সাথে ৭ দিনের ইনস্ট্যান্ট রিপ্লেসমেন্ট গ্যারান্টি।',
        youEn: 'Zero upfront risk: inspect inside the box before paying the courier, backed by our 7-day instant replacement warranty.',
        counterBn: '"চেক করে নেওয়ার সুযোগ থাকলে তো ভরসা পাওয়া যায়। আজকে কনফার্ম করলে কবে নাগাদ হাতে পাবো?"',
        counterEn: '"Open-box verification removes my worry. If I confirm today, when does dispatch happen?"',
        delta: 14,
      },
      'data-proof': {
        label: 'Verified Data Proof',
        youBn: 'গত ৯০ দিনে ১,২০০+ রিপিট অর্ডার ও ৯৪% পজিটিভ রিভিউ রেট প্রমাণ করে কেন রেগুলার কাস্টমাররা ফেরত আসে।',
        youEn: 'Over 1,200 repeat orders in 90 days with a 94% satisfaction rate show why customers stick with us.',
        counterBn: '"ডাটা আর রিভিউ শক্তিশালী দেখাচ্ছে। আমি ছোট একটি টেস্ট অর্ডার দিয়ে শুরু করতে চাই।"',
        counterEn: '"Those numbers are solid. Let us start with a controlled pilot order first."',
        delta: 9,
      },
      batna: {
        label: 'Firm Walk-Away BATNA',
        youBn: 'আমাদের সর্বনিম্ন প্রফিট মার্জিন নীতি অনুযায়ী এর নিচে গেলে মান ধরে রাখা সম্ভব নয়; তাই আমরা আপনার সুবিধা অনুযায়ী ছোট কোয়ান্টিটিতে সেরা রেট দিচ্ছি।',
        youEn: 'Our quality floor prevents dropping below this margin, so I can offer our best tier on a smaller starter batch instead.',
        counterBn: '"ঠিক আছে, আপনার অবস্থান স্পষ্ট। তাহলে স্টার্টার ব্যাচের ফাইনাল ইনভয়েসটা পাঠিয়ে দিন।"',
        counterEn: '"Understood—your boundary is clear. Send the final starter invoice so we can proceed."',
        delta: 12,
      },
    };
    const picked = responseBank[tactic];
    setRoleplayHistory((prev) => [
      ...prev,
      { speaker: 'you', textBn: picked.youBn, textEn: picked.youEn, tacticLabel: picked.label },
      { speaker: 'counterparty', textBn: picked.counterBn, textEn: picked.counterEn },
    ]);
    setConfidenceScore((s) => Math.min(99, s + picked.delta));
  };

  const submitCustomRoleplay = (e: React.FormEvent) => {
    e.preventDefault();
    const text = customReply.trim();
    if (!text) return;
    setRoleplayHistory((prev) => [
      ...prev,
      { speaker: 'you', textBn: text, textEn: text, tacticLabel: 'Custom Response' },
      {
        speaker: 'counterparty',
        textBn:
          '"আপনার পয়েন্ট পরিষ্কার—এবার ডেলিভারি টাইমলাইন, পেমেন্ট শর্ত ও রিটার্ন গ্যারান্টি এক লাইনে নিশ্চিত করলে আমি চূড়ান্ত করতে প্রস্তুত।"',
        textEn:
          '"Clear point—confirm final delivery lead time, payment terms, and guarantee in one line so I can sign off."',
      },
    ]);
    setCustomReply('');
    setConfidenceScore((s) => Math.min(98, s + 6));
  };

  const activeThinkingModel =
    THINKING_MODELS.find((m) => m.id === selectedModelId) || THINKING_MODELS[0];

  const baseForecast = forecastRows[1];

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Top Workbench Header & Segmented Mode Switcher */}
      <div className="px-6 py-4 bg-slate-50/80 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Sparkles className="w-4 h-4 text-teal-700" />
            <h2 className="text-sm font-bold text-slate-900">
              মাস্টার AI ওয়ার্কফ্লো ও রোলপ্লে ইঞ্জিন · Master Workflow & Strategy Workbench
            </h2>
          </div>
          <p className="text-xs text-slate-600">
            {language === 'bn'
              ? 'যেকোনো একটি কাজ লিখলে এক ক্লিকে Spec, Design/Color, Website, Data Forecast, E-Commerce Tactics, Negotiation, Deep Thinking ও Executive Report তৈরি হয়।'
              : 'Submit 1 brief to synthesize Spec, Design/Color, Landing CRO, Forecast, Tactics, Negotiation, Deep Thinking & Executive Report together.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(
            [
              {
                id: 'orchestrator',
                bn: 'এক-ক্লিক মাস্টার ইঞ্জিন',
                en: 'Master Engine',
                icon: Sparkles,
              },
              {
                id: 'roleplay',
                bn: 'নেগোসিয়েশন রোলপ্লে',
                en: 'Roleplay Arena',
                icon: MessageSquare,
              },
              {
                id: 'thinking',
                bn: 'ডিপ থিঙ্কিং ও থিওরি',
                en: 'Deep Thinking',
                icon: BrainCircuit,
              },
              {
                id: 'forecast',
                bn: 'ফোরকাস্ট ও রিপোর্ট',
                en: 'Forecast & Report',
                icon: BarChart3,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-semibold transition-colors ${
                  active
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? tab.bn : tab.en}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Persistent Active Brief & Run Controls */}
      <div className="px-6 py-4 border-b border-slate-200 bg-white space-y-3">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end text-xs">
          <label className="lg:col-span-6 space-y-1">
            <span className="font-semibold text-slate-800 block">
              আপনার কাজের বিবরণ লিখুন · Active Project Brief (সব ২,১০০+ টুলে অটো-প্রম্পট হবে)
            </span>
            <input
              type="text"
              value={activeBrief}
              onChange={(e) => onChangeBrief(e.target.value)}
              placeholder="উদাহরণ: অর্গানিক স্কিনকেয়ার লঞ্চ ও ১-পেজ COD ল্যান্ডিং + মেটা অ্যাড গ্রোথ…"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white text-slate-900"
            />
          </label>

          <label className="lg:col-span-3 space-y-1">
            <span className="font-semibold text-slate-700 block">
              লক্ষ্য / Goal Mode
            </span>
            <select
              value={goal}
              onChange={(e) => setGoal(e.target.value as WorkflowGoalId)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-slate-800"
            >
              <option value="ecommerce-growth">E-Commerce Sales & ROAS · অনলাইন বিক্রয় বৃদ্ধি</option>
              <option value="brand-launch">New Product Launch · নতুন ব্র্যান্ড লঞ্চ</option>
              <option value="b2b-wholesale">B2B Wholesale Closing · ডিল ও নেগোসিয়েশন</option>
              <option value="conversion-audit">Landing Page CRO Audit · কনভার্সন বাড়ানো</option>
            </select>
          </label>

          <div className="lg:col-span-3 flex items-center gap-2">
            <button
              type="button"
              disabled={isRunning}
              onClick={() => void handleRunMaster()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              {isRunning
                ? language === 'bn'
                  ? 'সব ডোমেইন সমন্বয় হচ্ছে…'
                  : 'Orchestrating 8 Domains…'
                : language === 'bn'
                ? 'সবগুলো একসাথে রান করুন'
                : 'Run All 8 Domains'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-slate-700">দ্রুত নমুনা / Quick Presets:</span>
            {[
              'Organic Hair Oil E-Commerce Launch & Landing Funnel',
              'Smartwatch Festive Flash Sale & Negotiation',
              'Corporate B2B Packaging & Wholesale Deal',
            ].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => onChangeBrief(sample)}
                className="text-teal-700 hover:underline font-medium"
              >
                {sample}
              </button>
            ))}
          </div>
          <span className="tabular-nums">
            Engine: {sourceLabel === 'gemini' ? 'Gemini AI + Allura 8-Stage Pipeline' : 'Allura $0 Offline Bilingual Engine'}
          </span>
        </div>
      </div>

      {/* Mode 1: One-Click 8-Domain Master Workflow Output */}
      {mode === 'orchestrator' && (
        <div className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-800">
              {language === 'bn'
                ? '৮টি সমন্বিত ডোমেইন আউটপুট (বাংলা + English সমান গুরুত্ব)'
                : '8-Domain Unified Execution Matrix (Equal Bangla + English)'}
            </span>
            {canCopyOrDownload ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void handleCopyText(
                      'master-md',
                      formatMasterReportMarkdown(activeBrief || 'Studio Project', goal, result, forecastRows)
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 font-medium"
                >
                  {copiedId === 'master-md' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedId === 'master-md' ? 'Copied Report' : 'Copy Full Report'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadMarkdown}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800 font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download .MD Report
                </button>
              </div>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md">
                <Lock className="w-3 h-3" />
                Admin Lock: Copy & Download locked by Super-Admin
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* Stage 1: Spec & Build */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-2 bg-slate-50/40">
              <div className="font-bold text-slate-900">{result.specBuild.titleBn}</div>
              <div className="text-[11px] font-medium text-teal-800">{result.specBuild.titleEn}</div>
              <p className="text-slate-700 leading-relaxed">{result.specBuild.summaryBn}</p>
              <p className="text-slate-500 leading-relaxed">{result.specBuild.summaryEn}</p>
              <ul className="space-y-1 pt-1 border-t border-slate-200/80 text-slate-700">
                {result.specBuild.checklist.map((item, idx) => (
                  <li key={idx}>• {item}</li>
                ))}
              </ul>
            </div>

            {/* Stage 2: Design & Color */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-2.5 bg-slate-50/40">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900">{result.designColor.titleBn}</div>
                  <div className="text-[11px] font-medium text-teal-800">{result.designColor.titleEn}</div>
                </div>
                <Palette className="w-4 h-4 text-slate-500 shrink-0" />
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {result.designColor.paletteHex.map((hex) => (
                  <div key={hex} className="flex items-center gap-1.5 border border-slate-200 bg-white rounded-md px-2 py-1">
                    <span
                      className="w-4 h-4 rounded-xs border border-slate-300 shrink-0"
                      style={{ backgroundColor: hex }}
                    />
                    <span className="font-mono text-[11px] text-slate-800">{hex}</span>
                  </div>
                ))}
              </div>
              <p className="text-slate-700">{result.designColor.typographyBn}</p>
              <p className="text-slate-500">{result.designColor.typographyEn}</p>
              <p className="text-slate-700 pt-1 border-t border-slate-200/80">
                {result.designColor.visualDirectionBn} · {result.designColor.visualDirectionEn}
              </p>
            </div>

            {/* Stage 3: Website & Landing CRO */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-2 bg-slate-50/40">
              <div className="font-bold text-slate-900">{result.websiteLanding.titleBn}</div>
              <div className="text-[11px] font-medium text-teal-800">{result.websiteLanding.titleEn}</div>
              <div className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1">
                <div className="font-semibold text-slate-900">{result.websiteLanding.headlineBn}</div>
                <div className="text-slate-600">{result.websiteLanding.headlineEn}</div>
              </div>
              <p className="text-slate-600">{result.websiteLanding.subheadlineBn}</p>
              <ul className="space-y-1 pt-1 border-t border-slate-200/80 text-slate-700">
                {result.websiteLanding.croSteps.map((step, idx) => (
                  <li key={idx}>• {step}</li>
                ))}
              </ul>
            </div>

            {/* Stage 4: Data & Forecast */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-2.5 bg-slate-50/40">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900">{result.dataForecast.titleBn}</div>
                  <div className="text-[11px] font-medium text-teal-800">{result.dataForecast.titleEn}</div>
                </div>
                <TrendingUp className="w-4 h-4 text-slate-500 shrink-0" />
              </div>
              <div className="grid grid-cols-2 gap-2 tabular-nums">
                {result.dataForecast.kpis.map((kpi, idx) => (
                  <div key={idx} className="p-2 rounded-lg bg-white border border-slate-200">
                    <div className="text-[11px] text-slate-500 truncate">{kpi.labelBn}</div>
                    <div className="text-[10px] text-slate-400 truncate">{kpi.labelEn}</div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">{kpi.target}</div>
                  </div>
                ))}
              </div>
              <p className="text-slate-600">
                {result.dataForecast.projectionNoteBn} · {result.dataForecast.projectionNoteEn}
              </p>
            </div>

            {/* Stage 5: E-Commerce & Online Tactics */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-2 bg-slate-50/40">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900">{result.ecommerceTactics.titleBn}</div>
                  <div className="text-[11px] font-medium text-teal-800">{result.ecommerceTactics.titleEn}</div>
                </div>
                <ShoppingBag className="w-4 h-4 text-slate-500 shrink-0" />
              </div>
              <div className="space-y-2">
                {result.ecommerceTactics.tactics.map((tac, idx) => (
                  <div key={idx} className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-0.5">
                    <div className="text-[10px] font-bold uppercase tracking-wide text-teal-700">
                      {tac.channel}
                    </div>
                    <div className="text-slate-800">{tac.hookBn}</div>
                    <div className="text-slate-500">{tac.hookEn}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Stage 6: Comms & Negotiation */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-2 bg-slate-50/40">
              <div className="font-bold text-slate-900">{result.commsNegotiation.titleBn}</div>
              <div className="text-[11px] font-medium text-teal-800">{result.commsNegotiation.titleEn}</div>
              <div className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1">
                <div className="text-slate-800">{result.commsNegotiation.openingScriptBn}</div>
                <div className="text-slate-500">{result.commsNegotiation.openingScriptEn}</div>
              </div>
              <div className="space-y-1.5">
                {result.commsNegotiation.objectionReplies.map((obj, idx) => (
                  <div key={idx} className="p-2 rounded-lg bg-white border border-slate-200">
                    <div className="font-semibold text-slate-900">{obj.objectionBn}</div>
                    <div className="text-slate-700 mt-0.5">{obj.replyBn}</div>
                    <div className="text-slate-500">{obj.replyEn}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Stage 7: Deep Thinking & Theory */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-2 bg-slate-50/40">
              <div className="font-bold text-slate-900">{result.ideasThinking.titleBn}</div>
              <div className="text-[11px] font-medium text-teal-800">{result.ideasThinking.titleEn}</div>
              <div className="space-y-2">
                {result.ideasThinking.models.map((mod, idx) => (
                  <div key={idx} className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <div className="font-semibold text-slate-900">{mod.modelName}</div>
                    <div className="text-slate-700 mt-0.5">{mod.insightBn}</div>
                    <div className="text-slate-500">{mod.insightEn}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Stage 8: Executive Report & Recommended Hub Tools */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-2.5 bg-slate-50/40">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900">{result.executiveReportRoleplay.titleBn}</div>
                  <div className="text-[11px] font-medium text-teal-800">
                    {result.executiveReportRoleplay.titleEn}
                  </div>
                </div>
                <FileText className="w-4 h-4 text-slate-500 shrink-0" />
              </div>
              <p className="text-slate-800 leading-relaxed">{result.executiveReportRoleplay.execSummaryBn}</p>
              <p className="text-slate-500 leading-relaxed">{result.executiveReportRoleplay.execSummaryEn}</p>
              <div className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1">
                <div className="text-slate-800">{result.executiveReportRoleplay.roleplayPromptBn}</div>
                <div className="text-slate-500">{result.executiveReportRoleplay.roleplayPromptEn}</div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {result.executiveReportRoleplay.recommendedToolNames.map((toolName) => (
                  <button
                    key={toolName}
                    type="button"
                    onClick={() => onFilterCatalogByKeyword?.(toolName.split(' ')[0])}
                    className="text-[11px] font-semibold text-teal-700 hover:underline"
                  >
                    ↗ {toolName}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mode 2: Interactive Negotiation & Communication Roleplay Arena */}
      {mode === 'roleplay' && (
        <div className="p-6 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {PERSONA_OPTIONS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => switchPersona(p.id)}
                  className={`px-3 py-1.5 rounded-lg border font-semibold transition-colors ${
                    persona === p.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {language === 'bn' ? p.labelBn : p.labelEn}
                </button>
              ))}
            </div>
            <div className="text-xs font-semibold text-slate-800 tabular-nums">
              Deal Close Readiness: <span className="text-teal-700">{confidenceScore}%</span>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl bg-slate-50/70 p-4 space-y-3 max-h-80 overflow-y-auto">
            {roleplayHistory.map((turn, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-lg border ${
                  turn.speaker === 'counterparty'
                    ? 'bg-white border-slate-200 text-slate-800'
                    : 'bg-teal-50/70 border-teal-200 text-slate-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wide text-slate-500 mb-1">
                  <span>
                    {turn.speaker === 'counterparty'
                      ? 'Counterparty · প্রতিপক্ষ'
                      : `Your Move · আপনার উত্তর${turn.tacticLabel ? ` (${turn.tacticLabel})` : ''}`}
                  </span>
                  {canCopyOrDownload && (
                    <button
                      type="button"
                      onClick={() => void handleCopyText(`rp-${idx}`, `${turn.textBn}\n${turn.textEn}`)}
                      className="text-teal-700 hover:underline normal-case font-semibold"
                    >
                      {copiedId === `rp-${idx}` ? 'Copied' : 'Copy'}
                    </button>
                  )}
                </div>
                <div className="text-slate-900 leading-relaxed">{turn.textBn}</div>
                <div className="text-slate-600 mt-1">{turn.textEn}</div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-700">দ্রুত কৌশল বেছে নিন / Apply Tactic:</span>
            <button
              type="button"
              onClick={() => applyRoleplayTactic('value-anchor')}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 font-medium text-slate-800"
            >
              Value Bundle Anchor · কম্বো ভ্যালু
            </button>
            <button
              type="button"
              onClick={() => applyRoleplayTactic('risk-reversal')}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 font-medium text-slate-800"
            >
              Open-Box Guarantee · ঝুঁকিমুক্ত গ্যারান্টি
            </button>
            <button
              type="button"
              onClick={() => applyRoleplayTactic('data-proof')}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 font-medium text-slate-800"
            >
              Review Data Proof · প্রমাণ দেখান
            </button>
            <button
              type="button"
              onClick={() => applyRoleplayTactic('batna')}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 font-medium text-slate-800"
            >
              Firm Margin BATNA · দৃঢ় সীমা
            </button>
          </div>

          <form onSubmit={submitCustomRoleplay} className="flex gap-2">
            <input
              type="text"
              value={customReply}
              onChange={(e) => setCustomReply(e.target.value)}
              placeholder="আপনার নিজের উত্তর লিখুন বাংলা বা ইংরেজিতে… / Write your counter-offer…"
              className="flex-1 px-3 py-2 border border-slate-300 rounded-lg bg-white text-slate-900"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 text-white font-semibold hover:bg-teal-800"
            >
              <Send className="w-3.5 h-3.5" />
              Test Reply
            </button>
          </form>
        </div>
      )}

      {/* Mode 3: Deep Thinking & Strategic Theory Canvas */}
      {mode === 'thinking' && (
        <div className="p-6 space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {THINKING_MODELS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedModelId(m.id)}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  selectedModelId === m.id
                    ? 'bg-teal-50 border-teal-300 text-slate-900'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="font-bold">{m.nameBn}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{m.nameEn}</div>
              </button>
            ))}
          </div>

          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
            <div>
              <div className="font-bold text-slate-900">{activeThinkingModel.questionBn}</div>
              <div className="text-slate-600 mt-0.5">{activeThinkingModel.questionEn}</div>
            </div>
            <textarea
              rows={4}
              value={thinkingNotes[activeThinkingModel.id] || ''}
              onChange={(e) =>
                setThinkingNotes((prev) => ({ ...prev, [activeThinkingModel.id]: e.target.value }))
              }
              placeholder={`${activeThinkingModel.placeholderBn}\n${activeThinkingModel.placeholderEn}`}
              className="w-full p-3 border border-slate-300 rounded-lg bg-white text-slate-900 leading-relaxed"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500">
                Active Context: {activeBrief || 'Allura Studio Project'}
              </span>
              {canCopyOrDownload && (
                <button
                  type="button"
                  onClick={() =>
                    void handleCopyText(
                      'thinking-note',
                      `# ${activeThinkingModel.nameEn} (${activeThinkingModel.nameBn})\nBrief: ${activeBrief}\nQ: ${activeThinkingModel.questionBn}\nNotes:\n${
                        thinkingNotes[activeThinkingModel.id] || activeThinkingModel.placeholderBn
                      }`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 font-semibold"
                >
                  {copiedId === 'thinking-note' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  Copy Strategy Canvas
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mode 4: Interactive Data Forecast & Executive Report Builder */}
      {mode === 'forecast' && (
        <div className="p-6 space-y-5 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {(
              [
                { key: 'monthlyVisitors', labelBn: 'মাসিক ভিজিটর', labelEn: 'Monthly Traffic', step: 500 },
                { key: 'conversionRatePct', labelBn: 'কনভার্সন (%)', labelEn: 'CVR (%)', step: 0.1 },
                { key: 'aovBdt', labelBn: 'গড় অর্ডার (৳)', labelEn: 'AOV (BDT)', step: 50 },
                { key: 'adSpendBdt', labelBn: 'মাসিক অ্যাড (৳)', labelEn: 'Ad Spend (BDT)', step: 1000 },
                { key: 'cogsPct', labelBn: 'পণ্য খরচ (%)', labelEn: 'COGS (%)', step: 1 },
                { key: 'returnRatePct', labelBn: 'রিটার্ন (%)', labelEn: 'Return (%)', step: 0.5 },
                { key: 'courierFeeBdt', labelBn: 'কুরিয়ার ফি (৳)', labelEn: 'Courier (BDT)', step: 5 },
              ] as Array<{ key: keyof ForecastInputs; labelBn: string; labelEn: string; step: number }>
            ).map((field) => (
              <label key={field.key} className="space-y-1">
                <span className="font-semibold text-slate-800 block truncate">{field.labelBn}</span>
                <span className="text-[10px] text-slate-500 block truncate">{field.labelEn}</span>
                <input
                  type="number"
                  step={field.step}
                  value={forecastInputs[field.key]}
                  onChange={(e) =>
                    setForecastInputs((prev) => ({
                      ...prev,
                      [field.key]: Number(e.target.value),
                    }))
                  }
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono tabular-nums bg-white"
                />
              </label>
            ))}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 tabular-nums">
            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70">
              <div className="text-[11px] text-slate-500">Base 30d Delivered Orders</div>
              <div className="text-base font-bold text-slate-900 mt-0.5">
                {baseForecast.deliveredOrders30d.toLocaleString()}
              </div>
            </div>
            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70">
              <div className="text-[11px] text-slate-500">Base 30d Revenue</div>
              <div className="text-base font-bold text-slate-900 mt-0.5">
                ৳{baseForecast.netDeliveredRevenue30dBdt.toLocaleString()}
              </div>
            </div>
            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70">
              <div className="text-[11px] text-slate-500">Base 90d Net Profit</div>
              <div
                className={`text-base font-bold mt-0.5 ${
                  baseForecast.netProfit90dBdt >= 0 ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                ৳{baseForecast.netProfit90dBdt.toLocaleString()}
              </div>
            </div>
            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70">
              <div className="text-[11px] text-slate-500">Base Blended ROAS</div>
              <div className="text-base font-bold text-teal-700 mt-0.5">{baseForecast.roas}x</div>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Scenario · ধাপ</th>
                  <th className="py-2.5 px-3 text-right">30d Orders</th>
                  <th className="py-2.5 px-3 text-right">Delivered</th>
                  <th className="py-2.5 px-3 text-right">Net Revenue</th>
                  <th className="py-2.5 px-3 text-right">30d Profit</th>
                  <th className="py-2.5 px-3 text-right">90d Profit</th>
                  <th className="py-2.5 px-3 text-right">ROAS</th>
                  <th className="py-2.5 px-3 text-right">Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {forecastRows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-semibold text-slate-900">
                      {r.labelBn} · {r.labelEn}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono">{r.orders30d.toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-right font-mono">{r.deliveredOrders30d.toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-right font-mono">
                      ৳{r.netDeliveredRevenue30dBdt.toLocaleString()}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono font-semibold ${
                        r.netProfit30dBdt >= 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      ৳{r.netProfit30dBdt.toLocaleString()}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono font-semibold ${
                        r.netProfit90dBdt >= 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      ৳{r.netProfit90dBdt.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-teal-700 font-semibold">{r.roas}x</td>
                    <td className="py-2.5 px-3 text-right font-mono">{r.marginPct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-slate-500">
              {language === 'bn'
                ? 'এই ফোরকাস্ট ও সব কৌশল সরাসরি Markdown এবং CSV রিপোর্টে ডাউনলোড করা যাবে।'
                : 'Export full bilingual strategy + 90-day scenario forecast in Markdown or CSV.'}
            </span>
            {canCopyOrDownload ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadForecastCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Forecast CSV
                </button>
                <button
                  type="button"
                  onClick={handleDownloadMarkdown}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800 font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Executive Report (.MD)
                </button>
              </div>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md">
                <Lock className="w-3 h-3" />
                Admin Lock: Forecast export restricted to Admin
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
