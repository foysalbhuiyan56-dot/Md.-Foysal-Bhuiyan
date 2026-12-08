import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Check,
  CheckCircle2,
  Cpu,
  Database,
  Download,
  FileArchive,
  HardDrive,
  Layers,
  Power,
  RefreshCw,
  RotateCcw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Upload,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { BackgroundPreset, BrandProfile, CustomDimensionPreset, DesignTemplate, StudioProjectRecord, UILanguage } from '../types/studio';
import {
  clearRollbackSnapshot,
  DEFAULT_SAFE_MODE_CONFIG,
  exportWorkspaceSnapshot,
  FivePointHealthReport,
  getRollbackSnapshot,
  getSafeModeConfig,
  HealthProbeItem,
  runFivePointHealthProbe,
  SafeModeConfig,
  saveRollbackSnapshot,
  saveSafeModeConfig,
  validateWorkspaceSnapshot,
  WorkspaceSnapshot,
} from '../utils/systemResilience';

interface SystemHealthPanelProps {
  language: UILanguage;
  isSuperAdmin?: boolean;
  brands?: BrandProfile[];
  customTemplates?: DesignTemplate[];
  customBackgrounds?: BackgroundPreset[];
  customDimensions?: CustomDimensionPreset[];
  projects?: StudioProjectRecord[];
  onRestoreSnapshot?: (snapshot: WorkspaceSnapshot) => void;
  onCloseModal?: () => void;
}

export const SystemHealthPanel: React.FC<SystemHealthPanelProps> = ({
  language,
  isSuperAdmin = true,
  brands = [],
  customTemplates = [],
  customBackgrounds = [],
  customDimensions = [],
  projects = [],
  onRestoreSnapshot,
  onCloseModal,
}) => {
  const [report, setReport] = useState<FivePointHealthReport | null>(null);
  const [probing, setProbing] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [safeMode, setSafeMode] = useState<SafeModeConfig>(() => getSafeModeConfig());
  const [rollbackSnapshot, setRollbackSnapshot] = useState<WorkspaceSnapshot | null>(() =>
    getRollbackSnapshot()
  );

  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [exportingSnapshot, setExportingSnapshot] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Online / Offline live event listener
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const triggerProbe = async () => {
    setProbing(true);
    setErrorMsg(null);
    try {
      const rep = await runFivePointHealthProbe();
      setReport(rep);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Health probe failed');
    } finally {
      setProbing(false);
    }
  };

  useEffect(() => {
    void triggerProbe();
  }, []);

  const handleToggleSafeModeKey = (key: keyof SafeModeConfig) => {
    const next: SafeModeConfig = { ...safeMode, [key]: !safeMode[key] };
    setSafeMode(next);
    saveSafeModeConfig(next);
    setNotice(
      language === 'bn'
        ? 'সেফ-মোড কনফিগারেশন আপডেট হয়েছে।'
        : 'Safe mode configuration updated.'
    );
  };

  const handleExportSnapshot = async () => {
    setExportingSnapshot(true);
    setErrorMsg(null);
    try {
      const fileName = await exportWorkspaceSnapshot({
        brands,
        customTemplates,
        customBackgrounds,
        customDimensions,
        projects,
        safeModeConfig: safeMode,
      });
      setNotice(
        language === 'bn'
          ? `সফলভাবে সুরক্ষিত স্টেট ব্যাকআপ ডাউনলোড হয়েছে: ${fileName}`
          : `Exported safe workspace state snapshot: ${fileName}`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setExportingSnapshot(false);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setNotice(null);

    try {
      const text = await file.text();
      const validation = validateWorkspaceSnapshot(text);
      if (!validation.valid || !validation.data) {
        setErrorMsg(validation.error || 'Invalid snapshot file');
        return;
      }

      // Automatically save current state into rollback snapshot first
      const currentSnapshot: WorkspaceSnapshot = {
        schemaVersion: 1,
        appIdentifier: 'alluraventures-global',
        exportedAt: Date.now(),
        appName: 'AlluraVentures Global Studio',
        brands,
        customTemplates,
        customBackgrounds,
        customDimensions,
        projects,
        safeModeConfig: safeMode,
      };
      saveRollbackSnapshot(currentSnapshot);
      setRollbackSnapshot(currentSnapshot);

      // Apply the validated restore
      onRestoreSnapshot?.(validation.data);
      if (validation.data.safeModeConfig) {
        setSafeMode(validation.data.safeModeConfig);
        saveSafeModeConfig(validation.data.safeModeConfig);
      }

      setNotice(
        language === 'bn'
          ? `সফলভাবে স্টেট রিস্টোর হয়েছে (${validation.summary})। রোলব্যাক ব্যাকআপ প্রস্তুত রয়েছে।`
          : `Snapshot restored successfully (${validation.summary}). Automatic rollback point created.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to parse snapshot file');
    } finally {
      e.target.value = '';
    }
  };

  const handleRollback = () => {
    if (!rollbackSnapshot) return;
    try {
      onRestoreSnapshot?.(rollbackSnapshot);
      if (rollbackSnapshot.safeModeConfig) {
        setSafeMode(rollbackSnapshot.safeModeConfig);
        saveSafeModeConfig(rollbackSnapshot.safeModeConfig);
      }
      clearRollbackSnapshot();
      setRollbackSnapshot(null);
      setNotice(
        language === 'bn'
          ? 'আগের সুরক্ষিত অবস্থায় সফলভাবে রোলব্যাক সম্পন্ন হয়েছে।'
          : 'Successfully rolled back to the previous safe snapshot.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Rollback failed');
    }
  };

  const renderStatusBadge = (status: HealthProbeItem['status']) => {
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 text-emerald-700" />
            ACTIVE
          </span>
        );
      case 'offline-ready':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <Database className="w-3 h-3 text-amber-700" />
            OFFLINE-READY
          </span>
        );
      case 'needs-config':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
            <Shield className="w-3 h-3 text-blue-700" />
            LOCAL-FIRST
          </span>
        );
      case 'error':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
            <AlertCircle className="w-3 h-3 text-rose-700" />
            ALERT
          </span>
        );
    }
  };

  const probeItems = report
    ? [
        report.coreStudio,
        report.localStorage,
        report.cloudFirebase,
        report.backendRoutes,
        report.exportEngine,
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 rounded-2xl p-6 text-white flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-sm">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600/40 border border-indigo-400/30 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold">
                {language === 'bn'
                  ? 'সিস্টেম রেজিলিয়েন্স ও ৫-পয়েন্ট লাইভ সেফটি শিল্ড'
                  : 'System Resilience & 5-Point Live Safety Shield'}
              </h2>
              <div className="text-[11px] text-slate-300">
                {language === 'bn'
                  ? '১০০% ফ্রি ও লোকাল ব্রাউজার আর্কিটেকচার · অফলাইন অটো ফলব্যাক · মডিউল সেফগার্ড'
                  : 'Zero Paid APIs · Offline-First Auto Fallback · Fault-Tolerant Isolation'}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Live Network Badge */}
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold ${
              isOnline
                ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                : 'bg-amber-950/60 border-amber-500/40 text-amber-300'
            }`}
          >
            {isOnline ? (
              <>
                <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                <span>Online (Sync Active)</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                <span>Offline (Local Engine Active)</span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => void triggerProbe()}
            disabled={probing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-lg transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${probing ? 'animate-spin' : ''}`} />
            {probing ? 'Probing…' : 'Probe Now'}
          </button>

          {onCloseModal && (
            <button
              type="button"
              onClick={onCloseModal}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs flex items-center justify-between gap-2">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-emerald-700 font-semibold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-900 rounded-xl text-xs flex items-center justify-between gap-2">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-rose-700 font-semibold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 5-Point Live System Health Monitor Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-600" />
            {language === 'bn'
              ? '৫-পয়েন্ট লাইভ সিস্টেম হেলথ মনিটর'
              : '5-Point Live System Health Monitor'}
          </h3>
          <span className="text-[11px] text-slate-500 tabular-nums">
            {report
              ? `Checked at ${new Date(report.checkedAt).toLocaleTimeString()}`
              : 'Checking live system points…'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
          {probeItems.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between space-y-2.5 shadow-xs hover:border-slate-300 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="font-semibold text-xs text-slate-900">
                  {language === 'bn' ? item.nameBn : item.nameEn}
                </div>
                {renderStatusBadge(item.status)}
              </div>

              <div className="text-[11px] text-slate-600 leading-relaxed">
                {language === 'bn' ? item.noteBn : item.noteEn}
              </div>

              {item.metrics && (
                <div className="pt-2 border-t border-slate-100 text-[10px] font-mono text-slate-500 tabular-nums">
                  {item.metrics}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Module Kill-Switch / Safe Mode */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
              <Power className="w-4 h-4 text-emerald-600" />
              {language === 'bn'
                ? 'মডিউল কিল-সুইচ ও সেফ মোড (Module Kill-Switch & Safe Mode)'
                : 'Module Kill-Switch & Safe Mode Controls'}
            </h3>
            <p className="text-xs text-slate-500">
              {language === 'bn'
                ? 'কম র‍্যামের ডিভাইস বা দুর্বল ইন্টারনেটে হেভি মডিউলগুলো বন্ধ রেখে অ্যাপ সম্পূর্ণ স্মুথ রাখুন।'
                : 'Toggle heavy or memory-intensive features locally for smooth running on low-memory or offline devices.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleToggleSafeModeKey('safeModeEnabled')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-bold rounded-lg border transition-colors ${
              safeMode.safeModeEnabled
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            {safeMode.safeModeEnabled ? 'Global Safe Mode: ON' : 'Global Safe Mode: OFF'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          {[
            {
              key: 'disableBulk2000' as const,
              labelEn: 'Limit Bulk 2000 Batching',
              labelBn: 'বাল্ক ২০০০ মেমোরি সীমা',
              descEn: 'Caps batch processing for low-memory browser stability',
              descBn: 'ব্রাউজার মেমোরি ক্র্যাশ প্রতিরোধে ব্যাচ সীমা সীমিত রাখে',
            },
            {
              key: 'disableHeavyFilters' as const,
              labelEn: 'Bypass Heavy Canvas Filters',
              labelBn: 'হেভি ইমেজ ফিল্টার ম্যাট্রিক্স অফ',
              descEn: 'Skips CPU-heavy pixel convolutions during preview',
              descBn: 'প্রিভিউতে প্রসেসর-ভারী পিক্সেল ফিল্টার হিসাব বাদ দেয়',
            },
            {
              key: 'offlineOnlyCatalog' as const,
              labelEn: 'Offline-First Catalog Only',
              labelBn: 'অফলাইন-ফার্স্ট ক্যাশ মোড',
              descEn: 'Prevents waiting on external network links',
              descBn: 'ধীরগতির ইন্টারনেট থাকলে অফলাইন লোকাল ক্যাশ ব্যবহার করে',
            },
            {
              key: 'lowMemoryWorkers' as const,
              labelEn: 'Single-Thread Execution',
              labelBn: '১টি থ্রেডে কাজ চালান',
              descEn: 'Limits concurrency to 1 for battery and RAM savings',
              descBn: 'কনকারেন্সি ১-এ রেখে ব্যাটারি ও র‍্যাম খরচ বাঁচায়',
            },
          ].map((item) => {
            const active = safeMode[item.key];
            return (
              <div
                key={item.key}
                onClick={() => handleToggleSafeModeKey(item.key)}
                className={`p-3.5 rounded-xl border text-xs cursor-pointer transition-all flex flex-col justify-between space-y-2 select-none ${
                  active
                    ? 'border-emerald-500 bg-emerald-50/70 text-emerald-950'
                    : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-1 font-semibold">
                  <span>{language === 'bn' ? item.labelBn : item.labelEn}</span>
                  <span
                    className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center text-[9px] ${
                      active
                        ? 'bg-emerald-600 border-emerald-700 text-white'
                        : 'bg-white border-slate-300 text-transparent'
                    }`}
                  >
                    ✓
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  {language === 'bn' ? item.descBn : item.descEn}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Safe Snapshot Backup & Restore */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-blue-600" />
              {language === 'bn'
                ? 'সেফ স্টেট স্ন্যাপশট ব্যাকআপ ও রিস্টোর'
                : 'Safe Snapshot Backup & Validated Restore'}
            </h3>
            <p className="text-xs text-slate-500">
              {language === 'bn'
                ? '১ ক্লিকে সম্পূর্ণ অ্যাপ স্টেট (.json) ডাউনলোড করুন এবং যেকোনো সময় যাচাইকৃত ইমপোর্ট বা পূর্বের ব্যাকআপে রোলব্যাক করুন।'
                : '1-click JSON state export and validated import with automatic rollback protection.'}
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleFileSelect}
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={exportingSnapshot}
              onClick={() => void handleExportSnapshot()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors shadow-sm disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              {exportingSnapshot
                ? 'Exporting…'
                : language === 'bn'
                ? 'স্টেট স্ন্যাপশট ডাউনলোড (.json)'
                : 'Download Snapshot (.json)'}
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors shadow-sm"
            >
              <Upload className="w-3.5 h-3.5 text-blue-700" />
              {language === 'bn' ? 'ফাইল থেকে রিস্টোর' : 'Restore from JSON'}
            </button>
          </div>
        </div>

        {/* Rollback Notification Card */}
        {rollbackSnapshot && (
          <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
            <div className="space-y-0.5">
              <div className="font-bold flex items-center gap-1.5">
                <RotateCcw className="w-4 h-4 text-amber-700" />
                {language === 'bn'
                  ? 'পূর্ববর্তী কাজের রোলব্যাক পয়েন্ট সংরক্ষিত আছে'
                  : 'Previous Rollback Snapshot Available'}
              </div>
              <div className="text-[11px] text-amber-800">
                {language === 'bn'
                  ? `রিস্টোরের আগের স্টেট (${new Date(rollbackSnapshot.exportedAt).toLocaleTimeString()}): ${rollbackSnapshot.brands.length} Brands, ${rollbackSnapshot.customTemplates.length} Templates`
                  : `State before restore (${new Date(rollbackSnapshot.exportedAt).toLocaleTimeString()}): ${rollbackSnapshot.brands.length} Brands, ${rollbackSnapshot.customTemplates.length} Templates`}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRollback}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-amber-800 hover:bg-amber-900 rounded-lg transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {language === 'bn' ? 'আগের অবস্থায় ফেরত যান (Undo)' : 'Undo & Rollback'}
              </button>
              <button
                type="button"
                onClick={() => {
                  clearRollbackSnapshot();
                  setRollbackSnapshot(null);
                }}
                className="px-2.5 py-1.5 text-xs text-amber-800 hover:underline"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
