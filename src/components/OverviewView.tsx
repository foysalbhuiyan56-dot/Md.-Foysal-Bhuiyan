import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Cpu,
  Download,
  FileArchive,
  FolderKanban,
  Globe,
  HardDrive,
  Layers,
  Mail,
  Package,
  Palette,
  Play,
  RefreshCw,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Sparkles,
  Upload,
  Zap,
} from 'lucide-react';
import {
  BatchTelemetryState,
  BrandProfile,
  DesignApprovalRecord,
  EmployeeActivityEntry,
  FormatSupportMap,
  NavigationTab,
  ProcessingConfig,
  ProcessingJobLog,
  StudioImageItem,
  StudioProjectRecord,
  UILanguage,
} from '../types/studio';
import { MAX_BATCH_IMAGES } from '../data/presets';
import { getEffectiveQCStatus, downloadAppSourceZip, downloadNetlifyReadyZip } from '../utils/exporter';
import { formatBytes } from '../utils/imageHelpers';
import { MemorySnapshot, sampleMemoryState } from '../utils/memoryMonitor';
import { getStorageEstimate } from '../utils/storage';
import { getTabWingTheme } from '../utils/wingThemes';

interface OverviewViewProps {
  language: UILanguage;
  items: StudioImageItem[];
  activeBrand: BrandProfile;
  config: ProcessingConfig;
  formatSupport: FormatSupportMap;
  storageInfo: { usageMB: number; quotaMB: number } | null;
  isProcessing: boolean;
  batchTelemetry?: BatchTelemetryState | null;
  projects: StudioProjectRecord[];
  approvalRecords: DesignApprovalRecord[];
  processingHistory: ProcessingJobLog[];
  activityLog: EmployeeActivityEntry[];
  totalDownloadsCount: number;
  totalTemplatesCount: number;
  totalBackgroundsCount: number;
  onNavigate: (tab: NavigationTab) => void;
  onRunBatch: () => void;
  onRunDiagnostics: () => Promise<string[]>;
  onOpenSelfTest?: () => void;
  isSuperAdmin?: boolean;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  language,
  items,
  activeBrand,
  config,
  formatSupport,
  storageInfo,
  isProcessing,
  batchTelemetry = null,
  projects,
  approvalRecords,
  processingHistory,
  activityLog,
  totalDownloadsCount,
  totalTemplatesCount,
  totalBackgroundsCount,
  onNavigate,
  onRunBatch,
  onRunDiagnostics,
  onOpenSelfTest,
  isSuperAdmin = false,
}) => {
  const [diagLog, setDiagLog] = useState<string[] | null>(null);
  const [diagRunning, setDiagRunning] = useState(false);
  const [liveMem, setLiveMem] = useState<MemorySnapshot>(() => sampleMemoryState());
  const [liveQuota, setLiveQuota] = useState<{ usageMB: number; quotaMB: number } | null>(
    storageInfo
  );

  const refreshEngineHealth = useCallback(async () => {
    setLiveMem(sampleMemoryState());
    const est = await getStorageEstimate().catch(() => null);
    if (est) setLiveQuota(est);
  }, []);

  useEffect(() => {
    if (storageInfo) setLiveQuota(storageInfo);
  }, [storageInfo]);

  useEffect(() => {
    refreshEngineHealth();
    const timer = setInterval(() => {
      refreshEngineHealth();
    }, 1800);
    return () => clearInterval(timer);
  }, [refreshEngineHealth, isProcessing]);

  const totalCount = items.length;
  const processedItems = items.filter(
    (i) => i.processed !== null || (i.processedVariants && i.processedVariants.length > 0)
  );
  const generatedDesignsCount = processedItems.reduce(
    (acc, i) => acc + (i.processedVariants?.length || (i.processed ? 1 : 0)),
    0
  );
  const processingJobsCount =
    items.filter((i) => i.status === 'processing' || i.status === 'queued').length +
    (isProcessing ? 1 : 0);
  const completedJobsCount =
    processingHistory.filter((h) => h.status === 'Completed').length +
    (processedItems.length > 0 && processingHistory.length === 0 ? 1 : 0);
  const failedJobsCount =
    items.filter((i) => i.status === 'error').length +
    processingHistory.reduce((acc, h) => acc + (h.failed > 0 ? 1 : 0), 0);

  const pendingDupCount = items.filter(
    (i) => i.isDuplicate && i.duplicateApproval === 'pending'
  ).length;
  const pendingApprovalsCount =
    approvalRecords.filter(
      (r) => r.status === 'Submitted' || r.status === 'Under Review' || r.status === 'Changes Requested'
    ).length + pendingDupCount;
  const approvedDesignsCount = approvalRecords.filter((r) => r.status === 'Approved').length;

  const passCount = processedItems.filter((i) => getEffectiveQCStatus(i) === 'PASS').length;
  const warnCount = processedItems.filter((i) => getEffectiveQCStatus(i) === 'WARNING').length;
  const failCount =
    processedItems.filter((i) => getEffectiveQCStatus(i) === 'FAIL').length +
    items.filter((i) => i.status === 'error').length;

  const totalInputBytes = items.reduce((acc, i) => acc + i.fileSize, 0);
  const totalOutputBytes = processedItems.reduce(
    (acc, i) =>
      acc +
      (i.processedVariants?.length
        ? i.processedVariants.reduce((s, v) => s + v.fileSize, 0)
        : i.processed?.fileSize || 0),
    0
  );

  const handleDiagnostics = async () => {
    setDiagRunning(true);
    try {
      const log = await onRunDiagnostics();
      setDiagLog(log);
    } finally {
      setDiagRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-[#FCFBF7] via-white to-[#F5EFE0]/70 border border-[#C4A462]/60 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 shadow-xs">
        <div className="space-y-2.5 max-w-3xl">
          <p className="text-xs font-medium text-[#0B182E]/70">
            {language === 'bn'
              ? `১০০% ফ্রি ও লোকাল ব্রাউজার ইঞ্জিন (৳০) · ${totalTemplatesCount}+ টেমপ্লেট · ${totalBackgroundsCount}+ ব্যাকগ্রাউন্ড · ব্যাচ লক্ষ্যমাত্রা ${MAX_BATCH_IMAGES} ছবি`
              : `Zero-Cost Local Browser Engine (৳0) · ${totalTemplatesCount}+ Templates · ${totalBackgroundsCount}+ Backdrops · Target: up to ${MAX_BATCH_IMAGES} Images/Batch`}
          </p>
          <div className="flex flex-wrap items-center gap-3.5">
            <img
              src="./pwa-192x192.png"
              alt="AlluraVentures Global Official AVG Logo"
              className="w-12 h-12 rounded-xl shadow-sm shrink-0 border border-[#C4A462]/75 object-cover bg-[#FCFBF7]"
            />
            <div className="min-w-0">
              <h1 className="text-2xl font-bold text-[#0B182E] tracking-tight">
                {language === 'bn'
                  ? 'অ্যালুরাভেঞ্চারস গ্লোবাল (AlluraVentures Global)'
                  : 'AlluraVentures Global'}
              </h1>
              <p className="text-[11px] font-semibold tracking-wide text-[#9A7B38] uppercase">
                Elevating Enterprises, Expanding Horizons.
              </p>
            </div>
            <img
              src="./logo-banner.png"
              alt="AlluraVentures Global Brand Lockup"
              className="hidden sm:block h-12 w-auto rounded-lg border border-[#C4A462]/55 shadow-xs object-contain bg-[#FCFBF7]"
            />
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            {language === 'bn'
              ? 'একই প্ল্যাটফর্মে ওয়েবসাইট ব্যানার (৬০০+ টেমপ্লেট), সোশ্যাল মিডিয়া, ব্র্যান্ডিং, প্রোডাক্ট ডিজাইন, কাস্টম মাপ (1K/2K/4K), বাংলা AI পরামর্শ, ৭-ধাপের এপ্রুভাল ওয়ার্কার ফ্লো এবং পিসি ফোল্ডার/ZIP ডাউনলোড।'
              : 'All-in-one browser creative production suite for Website Banners (600 templates), Social Media, Corporate Branding, Product Graphics, Custom Dimensions, Bengali AI Recommendations, Approval Governance, and Bulk Export.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={() => onNavigate('website-studio')}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 whitespace-nowrap"
          >
            <Globe className="w-4 h-4" />
            {language === 'bn' ? 'ওয়েবসাইট উইং' : 'Website Wing'}
          </button>
          <button
            onClick={() => onNavigate('upload')}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            {language === 'bn' ? 'ফাইল আপলোড' : 'Upload Files'}
          </button>
          <button
            onClick={onRunBatch}
            disabled={isProcessing || totalCount === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white rounded-lg disabled:opacity-50 whitespace-nowrap"
            style={{ backgroundColor: 'var(--brand-accent)' }}
          >
            <Play className="w-4 h-4" />
            {isProcessing
              ? language === 'bn'
                ? 'প্রসেস চলছে…'
                : 'Processing…'
              : language === 'bn'
              ? `ব্যাচ প্রসেস (${totalCount})`
              : `Process Batch (${totalCount})`}
          </button>
        </div>
      </div>

      {/* SOP Mandatory 10 Dashboard KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {[
          {
            label: language === 'bn' ? 'মোট প্রজেক্ট' : 'Total Projects',
            value: projects.length,
            sub:
              language === 'bn'
                ? `${totalTemplatesCount}+ টেমপ্লেট প্রস্তুত`
                : `${totalTemplatesCount} templates ready`,
            tab: 'projects' as NavigationTab,
          },
          {
            label: language === 'bn' ? 'আপলোডকৃত ফাইল' : 'Uploaded Files',
            value: totalCount,
            sub:
              language === 'bn'
                ? `${formatBytes(totalInputBytes)} / লক্ষ্যমাত্রা ${MAX_BATCH_IMAGES}`
                : `${formatBytes(totalInputBytes)} / target cap ${MAX_BATCH_IMAGES}`,
            tab: 'upload' as NavigationTab,
          },
          {
            label: language === 'bn' ? 'তৈরিকৃত ডিজাইন' : 'Generated Designs',
            value: generatedDesignsCount,
            sub:
              language === 'bn'
                ? `${processedItems.length}টি ফাইল থেকে ${formatBytes(totalOutputBytes)}`
                : `${formatBytes(totalOutputBytes)} across ${processedItems.length} inputs`,
            tab: 'export' as NavigationTab,
          },
          {
            label: language === 'bn' ? 'সম্পন্ন জব' : 'Completed Jobs',
            value: completedJobsCount,
            sub: `PASS ${passCount} · WARN ${warnCount}`,
            tab: 'history' as NavigationTab,
          },
          {
            label: language === 'bn' ? 'চলমান জব' : 'Processing Jobs',
            value: processingJobsCount,
            sub:
              language === 'bn'
                ? `${config.concurrency}টি ওয়েব ওয়ার্কার সক্রিয়`
                : `${config.concurrency} Web Workers active`,
            tab: 'upload' as NavigationTab,
          },
          {
            label: language === 'bn' ? 'ব্যর্থ জব' : 'Failed Jobs',
            value: failedJobsCount,
            sub: `QC FAIL: ${failCount}`,
            tab: 'qc' as NavigationTab,
          },
          {
            label: language === 'bn' ? 'অপেক্ষমাণ এপ্রুভাল' : 'Pending Approvals',
            value: pendingApprovalsCount,
            sub:
              language === 'bn'
                ? `${pendingDupCount}টি ডুপ্লিকেট ফাইল`
                : `${pendingDupCount} duplicate files`,
            tab: 'approvals' as NavigationTab,
          },
          {
            label: language === 'bn' ? 'অনুমোদিত ডিজাইন' : 'Approved Designs',
            value: approvedDesignsCount,
            sub: language === 'bn' ? 'ব্যবহার ও এক্সপোর্টের জন্য প্রস্তুত' : 'Ready for reuse & export',
            tab: 'approvals' as NavigationTab,
          },
          {
            label: language === 'bn' ? 'মোট ডাউনলোড' : 'Total Downloads',
            value: totalDownloadsCount,
            sub: language === 'bn' ? 'ZIP, ফোল্ডার ও সিঙ্গেল' : 'ZIP, Direct Folder & Single',
            tab: 'export' as NavigationTab,
          },
          isSuperAdmin
            ? {
                label: language === 'bn' ? 'সাম্প্রতিক অ্যাক্টিভিটি' : 'Recent Activities',
                value: activityLog.length,
                sub: `${activeBrand.name} · ${config.format.toUpperCase()}`,
                tab: 'activity' as NavigationTab,
              }
            : {
                label: language === 'bn' ? 'ব্যাচ ক্যাপাসিটি' : 'Batch Capacity',
                value: MAX_BATCH_IMAGES,
                sub: `${activeBrand.name} · ${config.format.toUpperCase()}`,
                tab: 'upload' as NavigationTab,
              },
        ].map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => onNavigate(kpi.tab)}
            className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-slate-400 transition-colors"
          >
            <div className="text-[11px] font-medium text-slate-500">{kpi.label}</div>
            <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">{kpi.value}</div>
            <div className="mt-1 text-[11px] text-slate-500 truncate tabular-nums">{kpi.sub}</div>
          </button>
        ))}
      </div>

      {/* Creative Studios & Wings Grid */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {language === 'bn'
                ? 'মাল্টি-উইং ক্রিয়েটিভ স্টুডিও মডিউলসমূহ'
                : 'Creative Studio Wings & Production Modules'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {language === 'bn'
                ? 'ওয়েবসাইট, সোশ্যাল মিডিয়া, ব্র্যান্ডিং, প্রোডাক্ট, বাল্ক জেনারেটর এবং ব্যাকগ্রাউন্ড লাইব্রেরিতে সরাসরি প্রবেশ করুন।'
                : 'Launch any specialized wing with full custom dimensions, multi-template selection, and non-destructive duplication.'}
            </p>
          </div>
          <span className="text-xs font-mono text-slate-600">
            {language === 'bn' ? 'অ্যাক্টিভ ব্র্যান্ড:' : 'Active Brand:'} <strong>{activeBrand.name}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {[
            {
              tab: 'website-studio' as NavigationTab,
              icon: Globe,
              title: language === 'bn' ? '১. ওয়েবসাইট ডিজাইন উইং (৬০০ টেমপ্লেট)' : '1. Website Design Studio (600 Templates)',
              desc:
                language === 'bn'
                  ? '১২টি ওয়েবসাইট ক্যাটাগরি × ৫০ টেমপ্লেট (হিরো, স্লাইডার, পপআপ, মোবাইল ও ট্রাস্ট ব্যানার)।'
                  : '12 website categories × 50 templates (Hero, Slider, Category, Brand, Popup, Mobile, Trust).',
            },
            {
              tab: 'social-studio' as NavigationTab,
              icon: Share2,
              title: language === 'bn' ? '২. সোশ্যাল মিডিয়া স্টুডিও (১২০)' : '2. Social Media Studio (120 Templates)',
              desc:
                language === 'bn'
                  ? 'ফেসবুক, ইনস্টাগ্রাম, লিংকডইন, ইউটিউব, টিকটক শপ ও কাস্টম সোশ্যাল ফ্রেম।'
                  : 'Facebook, Instagram, LinkedIn, YouTube, Pinterest & custom social frames.',
            },
            {
              tab: 'branding-studio' as NavigationTab,
              icon: Briefcase,
              title: language === 'bn' ? '৩. ব্র্যান্ডিং ও কর্পোরেট (১০০)' : '3. Branding & Corporate (100 Templates)',
              desc:
                language === 'bn'
                  ? 'লোগো, বিজনেস কার্ড, লেটারহেড, প্যাকেজিং, লেবেল ও কর্পোরেট ব্র্যান্ড গাইডলাইন।'
                  : 'Logos, Business Cards, Letterheads, Packaging, Labels & Brand Guidelines.',
            },
            {
              tab: 'product-studio' as NavigationTab,
              icon: Package,
              title: language === 'bn' ? '৪. প্রোডাক্ট ইমেজ স্টুডিও (৮০)' : '4. Product Image Studio (80 Templates)',
              desc:
                language === 'bn'
                  ? 'আমাজন ২কে জুম, ফিচার গ্রাফিক্স, তুলনা কার্ড ও মার্কেটপ্লেস ক্যাটালগ ইমেজ।'
                  : 'Feature Graphics, Comparison Cards, Lifestyle Creatives & Marketplace Catalogs.',
            },
            {
              tab: 'master-automation' as NavigationTab,
              icon: Zap,
              title: language === 'bn' ? '৫. মাস্টার অটোমেশন ও টার্বো ইঞ্জিন' : '5. Master Automation & Turbo Engine',
              desc:
                language === 'bn'
                  ? '০ খরচে ক্লায়েন্ট-সাইড টার্বো ক্যানভাস ও ১১টি প্ল্যাটফর্মে এক-ক্লিকে অটো-রেন্ডারিং।'
                  : 'Zero-cost client-side turbo canvas & one-click rendering across 11 global platforms.',
            },
            {
              tab: 'bulk-generator' as NavigationTab,
              icon: Sparkles,
              title: language === 'bn' ? '৬. বাল্ক ডিজাইন জেনারেটর (লক্ষ্য ২,০০০)' : '6. Bulk Design & Variation Generator',
              desc:
                language === 'bn'
                  ? 'মাল্টিপল ক্যাটাগরি সিলেক্ট করে একসাথে পিসি, ট্যাবলেট ও মোবাইল ভ্যারিয়েন্ট তৈরি।'
                  : 'Select multiple categories, set per-category quantities & render Desktop/Tablet/Mobile variants.',
            },
            {
              tab: 'backgrounds' as NavigationTab,
              icon: Palette,
              title: language === 'bn' ? `৭. ব্যাকগ্রাউন্ড লাইব্রেরি (${totalBackgroundsCount}+)` : `7. Background Library (${totalBackgroundsCount}+ Presets)`,
              desc:
                language === 'bn'
                  ? '১৫টি কালেকশন, HEX/RGB গ্রেডিয়েন্ট ও প্যাটার্ন বিল্ডারসহ কাস্টম ব্যাকড্রপ আপলোড।'
                  : '15 collections, HEX/RGB gradient/pattern builder, plus custom backdrop image upload.',
            },
            {
              tab: 'templates' as NavigationTab,
              icon: Layers,
              title: language === 'bn' ? '৮. টেমপ্লেট সিলেকশন স্টুডিও' : '8. Template Selection Studio',
              desc:
                language === 'bn'
                  ? 'স্টাইল, কালার ও ডিভাইস অনুযায়ী ফিল্টার, ডুপ্লিকেট এবং পছন্দের টেমপ্লেট সেভ।'
                  : 'Multi-select templates, filter by style/color/device, duplicate, favorite & reuse approved.',
            },
            {
              tab: 'presets' as NavigationTab,
              icon: Sliders,
              title: language === 'bn' ? '৯. কাস্টম মাপ ও প্রসেসিং ইঞ্জিন' : '9. Custom Dimension & 1K/2K/4K Engine',
              desc:
                language === 'bn'
                  ? 'আনলিমিটেড Width×Height, DPI, সেফ জোন % ও গ্লোবাল মার্কেটপ্লেস প্রিসেট।'
                  : 'Unlimited Width×Height, DPI, Safe Zone %, saved measurement presets & 17+ PDF sizes.',
            },
            {
              tab: 'approvals' as NavigationTab,
              icon: ShieldCheck,
              title: language === 'bn' ? '১০. এপ্রুভাল ও ভার্সন কন্ট্রোল' : '10. Approval Workflow & Duplicate Audit',
              desc:
                language === 'bn'
                  ? '৭-ধাপের লাইফসাইকেল (Draft → Approved), ভার্সন রিস্টোর ও ডুপ্লিকেট ইমেজ অডিট।'
                  : '7-state lifecycle (Draft → Approved/Rejected), version restore & duplicate image approvals.',
            },
            {
              tab: 'order-tracker' as NavigationTab,
              icon: ShoppingBag,
              title: language === 'bn' ? '১১. কাস্টমার কুয়েরি ও অর্ডার ট্র্যাকার' : '11. Customer Query & Order Tracker',
              desc:
                language === 'bn'
                  ? 'অর্ডার, কাস্টমার কুয়েরি ও সেলস স্ট্যাটাস রিয়েল-টাইমে ট্র্যাক ও ম্যানেজ করুন।'
                  : 'Track and manage customer inquiries, live orders, and sales pipeline status.',
            },
            {
              tab: 'gmail-controller' as NavigationTab,
              icon: Mail,
              title: language === 'bn' ? '১২. জিমেইল কন্ট্রোলার ও বাল্ক উইং' : '12. Gmail Controller & Bulk Wing',
              desc:
                language === 'bn'
                  ? 'সাইলেন্ট ইমেইল রিলে, রিপোর্ট ও জিমেইল-ভিত্তিক বাল্ক উইং অটোমেশন পরিচালনা।'
                  : 'Manage silent email relay, reports, and Gmail-integrated bulk wing automation.',
            },
          ].map((card) => {
            const Icon = card.icon;
            const theme = getTabWingTheme(card.tab);
            return (
              <button
                key={card.tab}
                onClick={() => onNavigate(card.tab)}
                className={`text-left p-4 border rounded-xl hover:border-slate-400 transition-colors flex items-start gap-3 bg-white ${theme.borderTint}`}
              >
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${theme.iconBadge}`}>
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-slate-900 flex items-center justify-between gap-2">
                    <span className="truncate">{card.title}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{card.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Split: Recent Employee Activities (Admin Only) / Studio Quick Launch + Local Engine Capabilities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          {isSuperAdmin ? (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-slate-700" />
                  {language === 'bn' ? 'সাম্প্রতিক কর্মী অ্যাক্টিভিটি' : 'Recent Activity Feed'}
                </h2>
                <button
                  onClick={() => onNavigate('activity')}
                  className="text-xs font-medium text-blue-700 hover:underline"
                >
                  {language === 'bn' ? 'সব দেখুন →' : 'View full log →'}
                </button>
              </div>

              {activityLog.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
                  {language === 'bn'
                    ? 'এখনো কোনো অ্যাক্টিভিটি রেকর্ড হয়নি। ফাইল আপলোড, ডিজাইন জেনারেট বা এপ্রুভাল শুরু করুন।'
                    : 'No recorded actions yet. Upload files, generate designs, or submit an approval to populate the audit feed.'}
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {activityLog.slice(0, 6).map((act) => (
                    <div key={act.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900">{act.actorName}</span>{' '}
                        <span className="text-slate-500">({act.role})</span> ·{' '}
                        <span className="font-mono text-[11px] text-blue-700">{act.actionType}</span>
                        <div className="text-slate-600 truncate mt-0.5">{act.summary}</div>
                      </div>
                      <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                        {new Date(act.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blue-700" />
                  {language === 'bn' ? 'ক্রিয়েটিভ উইং ও ওয়ার্কফ্লো শর্টকাট' : 'Creative Wing & Workflow Quick Access'}
                </h2>
                <button
                  onClick={() => onNavigate('access-studio')}
                  className="text-xs font-medium text-blue-700 hover:underline"
                >
                  {language === 'bn' ? 'উইং এক্সেস দেখুন →' : 'Check Wing Access →'}
                </button>
              </div>
              <div className="p-5 border border-slate-200 bg-slate-50 rounded-lg text-xs text-slate-600 leading-relaxed">
                {language === 'bn'
                  ? 'আপনি যেকোনো ক্রিয়েটিভ উইং (ওয়েবসাইট, সোশ্যাল, ব্র্যান্ডিং, প্রোডাক্ট ও AI টুলস) ব্রাউজ করতে পারবেন এবং প্রয়োজনীয় কোনো উইং লক থাকলে Gmail ও ফোন এক্সেস ফিল্টার থেকে এক্সেস রিকোয়েস্ট পাঠাতে পারবেন।'
                  : 'Browse all creative wings (Website, Social, Branding, Product & Free AI Tools) and submit a wing access request anytime from Gmail & Phone Studio Access if a needed wing is locked.'}
              </div>
            </>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
            <button
              onClick={() => onNavigate('upload')}
              className="p-3 text-left border border-slate-200 rounded-lg hover:bg-slate-50 flex items-center gap-2.5"
            >
              <Upload className="w-4 h-4 text-slate-700 shrink-0" />
              <span className="text-xs font-medium text-slate-800">
                {language === 'bn' ? 'আপলোড ম্যানেজার (২,০০০)' : 'Upload Manager (Target 2000)'}
              </span>
            </button>
            <button
              onClick={() => onNavigate('projects')}
              className="p-3 text-left border border-slate-200 rounded-lg hover:bg-slate-50 flex items-center gap-2.5"
            >
              <FolderKanban className="w-4 h-4 text-slate-700 shrink-0" />
              <span className="text-xs font-medium text-slate-800">
                {language === 'bn' ? `প্রজেক্ট সমূহ (${projects.length})` : `Projects (${projects.length})`}
              </span>
            </button>
            <button
              onClick={() => onNavigate('export')}
              className="p-3 text-left border border-slate-200 rounded-lg hover:bg-slate-50 flex items-center gap-2.5"
            >
              <FileArchive className="w-4 h-4 text-slate-700 shrink-0" />
              <span className="text-xs font-medium text-slate-800">
                {language === 'bn' ? 'ডাউনলোড ও এক্সপোর্ট সেন্টার' : 'Download Center'}
              </span>
            </button>
          </div>
        </div>

        {/* Right Stack: Real-Time Engine Health + Local Engine Capabilities */}
        <div className="space-y-6">
          {/* Engine Health Widget */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-slate-700" />
                  {language === 'bn' ? 'ইঞ্জিন হেলথ (RAM বনাম কোটা)' : 'Engine Health'}
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {language === 'bn'
                    ? 'লাইভ মেমোরি, স্টোরেজ কোটা ও অ্যাক্টিভ ওয়ার্কার থ্রেড'
                    : 'Real-time RAM, storage quota & worker threads'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  refreshEngineHealth();
                }}
                className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50"
                title="Refresh Engine Health telemetry"
                aria-label="Refresh Engine Health telemetry"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>

            {(() => {
              const effHeapUsed = batchTelemetry?.heapUsedMB ?? liveMem.heapUsedMB;
              const effHeapLimit = batchTelemetry?.heapLimitMB ?? liveMem.heapLimitMB;
              const effPressure = batchTelemetry?.memoryPressure ?? liveMem.pressure;
              const ramPct =
                effHeapUsed !== null && effHeapLimit && effHeapLimit > 0
                  ? Math.min(100, Math.round((effHeapUsed / effHeapLimit) * 100))
                  : null;

              const quotaUsed = batchTelemetry?.quotaUsedMB ?? liveQuota?.usageMB ?? null;
              const quotaTotal = batchTelemetry?.quotaTotalMB ?? liveQuota?.quotaMB ?? null;
              const quotaPct =
                quotaUsed !== null && quotaTotal && quotaTotal > 0
                  ? Math.min(100, Math.round((quotaUsed / quotaTotal) * 1000) / 10)
                  : null;

              const activeWorkerCount = isProcessing
                ? batchTelemetry?.adaptiveConcurrency ?? Math.min(4, config.concurrency)
                : 0;
              const workerCap = Math.max(1, Math.min(8, config.concurrency));

              const pressureLabel =
                effPressure === 'high'
                  ? 'HIGH'
                  : effPressure === 'moderate'
                  ? 'MODERATE'
                  : 'NOMINAL';

              return (
                <div className="space-y-3.5 text-xs">
                  {/* RAM Usage */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-600 font-medium">JS Heap RAM</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {effHeapUsed !== null && effHeapLimit
                          ? `${effHeapUsed} / ${effHeapLimit} MB`
                          : 'Device Protected'}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full transition-all"
                        style={{
                          width: `${ramPct !== null ? ramPct : 14}%`,
                          backgroundColor:
                            effPressure === 'high'
                              ? '#DC2626'
                              : effPressure === 'moderate'
                              ? '#D97706'
                              : '#16A34A',
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500">
                      <span>
                        Pressure:{' '}
                        <strong
                          className={
                            effPressure === 'high'
                              ? 'text-red-700'
                              : effPressure === 'moderate'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }
                        >
                          {pressureLabel}
                        </strong>
                      </span>
                      <span>
                        {batchTelemetry?.peakHeapMB
                          ? `Peak: ${batchTelemetry.peakHeapMB} MB`
                          : liveMem.deviceMemoryGB
                          ? `Device: ~${liveMem.deviceMemoryGB} GB`
                          : '60s Sample'}
                      </span>
                    </div>
                  </div>

                  {/* Storage Quota */}
                  <div className="pt-2.5 border-t border-slate-100 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-600 font-medium flex items-center gap-1.5">
                        <HardDrive className="w-3.5 h-3.5 text-slate-500" />
                        Storage Quota
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {quotaUsed !== null && quotaTotal
                          ? `${quotaUsed} / ${quotaTotal} MB`
                          : 'Estimating…'}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-slate-700 transition-all"
                        style={{ width: `${Math.max(quotaPct ? 2 : 0, Math.min(100, quotaPct || 0))}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500">
                      <span>{quotaPct !== null ? `${quotaPct}% used` : 'IndexedDB + OPFS'}</span>
                      <span>{quotaTotal ? `${Math.max(0, Math.round(quotaTotal - (quotaUsed || 0)))} MB free` : 'Local'}</span>
                    </div>
                  </div>

                  {/* Active Worker Thread Count */}
                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-slate-600 font-medium">Active Worker Threads</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                        {isProcessing && batchTelemetry
                          ? `Chunk ${batchTelemetry.currentChunk}/${batchTelemetry.totalChunks} (max ${batchTelemetry.adaptiveChunkSize}/chunk)`
                          : `Idle · ${liveMem.hardwareThreads} CPU cores available`}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <div
                        className={`text-sm font-bold ${
                          isProcessing ? 'text-emerald-700' : 'text-slate-900'
                        }`}
                      >
                        {activeWorkerCount} / {workerCap}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {isProcessing ? 'ACTIVE' : 'STANDBY'}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Local Environment Capabilities */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              {language === 'bn' ? 'লোকাল ব্রাউজার ইঞ্জিন স্ট্যাটাস' : 'Local Engine Capabilities'}
            </h2>
            <dl className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-600">Web Workers &amp; OffscreenCanvas</dt>
                <dd className="font-mono font-medium text-slate-900">
                  {typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined'
                    ? 'Supported'
                    : 'Main-Thread Fallback'}
                </dd>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-600">JPEG / PNG / WebP Encoding</dt>
                <dd className="font-mono font-medium text-emerald-700">
                  {formatSupport.jpeg && formatSupport.png && formatSupport.webp
                    ? 'All Supported'
                    : 'Partial'}
                </dd>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-600">AVIF Browser Encoding</dt>
                <dd
                  className={`font-mono font-medium ${
                    formatSupport.avif ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {formatSupport.avif ? 'Supported' : 'Browser Dependent'}
                </dd>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <dt className="text-slate-600">IndexedDB Local Persistence</dt>
                <dd className="font-mono font-medium text-slate-900">
                  {liveQuota
                    ? `${liveQuota.usageMB} MB / ${liveQuota.quotaMB} MB`
                    : 'Active'}
                </dd>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <dt className="text-slate-600">Zero-Cost Runtime Cost</dt>
                <dd className="font-mono font-semibold text-emerald-700">৳0 (100% Free/OSS)</dd>
              </div>
            </dl>

            <div className="pt-2 border-t border-slate-200 space-y-2">
              <button
                onClick={handleDiagnostics}
                disabled={diagRunning}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {diagRunning ? 'Running Local Engine Self-Test…' : 'Run Local Engine Self-Test'}
              </button>
              {onOpenSelfTest && (
                <button
                  onClick={onOpenSelfTest}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-blue-800 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Open Self-Test &amp; 2K Benchmark Modal
                </button>
              )}
              {isSuperAdmin && (
                <div className="space-y-2 pt-1">
                  <button
                    onClick={() => {
                      downloadAppSourceZip().catch((e) => console.error(e));
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Full A-to-Z Code + Backup Guide (ZIP)
                  </button>
                  <button
                    onClick={() => {
                      downloadNetlifyReadyZip().catch((e) => console.error(e));
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 whitespace-nowrap"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    Download Netlify Custom Domain Build (ZIP)
                  </button>
                </div>
              )}
              {diagLog && (
                <div className="bg-slate-900 text-slate-100 rounded-lg p-3 text-[11px] font-mono space-y-1 max-h-40 overflow-y-auto">
                  {diagLog.map((line, i) => (
                    <div key={i}>{line}</div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
