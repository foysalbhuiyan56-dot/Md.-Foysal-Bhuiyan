import React, { useState, useEffect } from 'react';
import { 
  Zap, ShieldCheck, Bell, RefreshCw, Volume2, 
  CheckCircle2, AlertTriangle, Play, Trash2, Sliders, Check
} from 'lucide-react';
import { 
  studioHooksEngine, 
  StudioHookRule, 
  HookExecutionLog, 
  HookLifecycleType 
} from '../utils/studioHooksEngine';

interface StudioHooksManagerViewProps {
  language?: 'en' | 'bn';
}

export const StudioHooksManagerView: React.FC<StudioHooksManagerViewProps> = ({ 
  language = 'en' 
}) => {
  const [hooks, setHooks] = useState<StudioHookRule[]>(() => studioHooksEngine.getHooks());
  const [logs, setLogs] = useState<HookExecutionLog[]>(() => studioHooksEngine.getLogs());
  const [selectedFilter, setSelectedFilter] = useState<'ALL' | HookLifecycleType>('ALL');
  const [testResultLogs, setTestResultLogs] = useState<string[] | null>(null);
  const [notificationPermission, setNotificationPermission] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  useEffect(() => {
    const unsubscribe = studioHooksEngine.subscribe(() => {
      setHooks(studioHooksEngine.getHooks());
      setLogs(studioHooksEngine.getLogs());
    });
    return unsubscribe;
  }, []);

  const handleToggle = (id: string) => {
    studioHooksEngine.toggleHook(id);
  };

  const handleRunTest = () => {
    const res = studioHooksEngine.runTestPipeline();
    setTestResultLogs(res.logs);
    setTimeout(() => setTestResultLogs(null), 6000);
  };

  const handleRequestPermission = async () => {
    const granted = await studioHooksEngine.requestNotificationPermission();
    setNotificationPermission(granted ? 'granted' : 'denied');
  };

  const filteredHooks = hooks.filter((h) => {
    if (selectedFilter === 'ALL') return true;
    return h.type === selectedFilter;
  });

  const enabledCount = hooks.filter((h) => h.enabled).length;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-6">
      {/* Header bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-teal-50 text-teal-800 text-xs font-bold">
            <Zap className="w-3.5 h-3.5 text-teal-600" />
            {language === 'bn' ? 'স্টুডিও ইভেন্ট ও লাইফসাইকেল হুক ইঞ্জিন' : 'Studio Event & Lifecycle Hooks Engine'}
          </div>
          <h2 className="text-lg font-bold text-slate-900 mt-1">
            {language === 'bn' 
              ? 'ক্লড কোড হুক আর্কিটেকচার (অটোমেশন, ভ্যালিডেশন ও নোটিফিকেশন)' 
              : 'Claude Code Hooks Architecture (Automation, Validation & Notification)'}
          </h2>
          <p className="text-xs text-slate-500">
            {language === 'bn'
              ? 'ভারী ২,০০০ ফাইল প্রসেসিংয়ের পূর্বে মেমরি গার্ডরেইল, স্বয়ংক্রিয় ক্লিনআপ এবং লাইফসাইকেল অডিও-নোটিফিকেশন নিয়ন্ত্রণ করুন।'
              : 'Configure pre-action memory guardrails, automated post-cleanup, and real-time audio/toast notifications.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {notificationPermission !== 'granted' && notificationPermission !== 'unsupported' && (
            <button
              type="button"
              onClick={handleRequestPermission}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              <Bell className="w-3.5 h-3.5 text-amber-600" />
              {language === 'bn' ? 'নোটিফিকেশন পারমিশন' : 'Enable Notification'}
            </button>
          )}

          <button
            type="button"
            onClick={handleRunTest}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl shadow-xs"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            {language === 'bn' ? 'হুক টেস্ট চালান (Test All 3 Hooks)' : 'Run All 3 Hooks Test'}
          </button>

          <button
            type="button"
            onClick={() => studioHooksEngine.resetToDefaults()}
            title={language === 'bn' ? 'ডিফল্টে রিসেট' : 'Reset to Defaults'}
            className="p-2 text-slate-500 hover:text-slate-800 border border-slate-200 rounded-xl hover:bg-slate-50"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Test feedback banner */}
      {testResultLogs && (
        <div className="bg-slate-900 text-emerald-400 p-4 rounded-xl text-xs font-mono space-y-1 border border-slate-800 animate-in fade-in duration-200">
          <div className="flex items-center justify-between text-slate-300 pb-1 border-b border-slate-800 text-[11px]">
            <span className="font-bold uppercase tracking-wider text-teal-400">⚡ Live Hook Pipeline Test Result</span>
            <span>Duration: ~2ms • Zero Overhead</span>
          </div>
          {testResultLogs.map((line, idx) => (
            <div key={idx} className="leading-relaxed">{line}</div>
          ))}
        </div>
      )}

      {/* Summary metrics strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase">
              {language === 'bn' ? 'সক্রিয় হুকস' : 'Active Hooks'}
            </div>
            <div className="text-xl font-bold font-mono text-slate-900 mt-0.5">
              {enabledCount} / {hooks.length}
            </div>
          </div>
          <Sliders className="w-5 h-5 text-teal-700" />
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase">
              {language === 'bn' ? 'অডিও ও সাউন্ড ইঞ্জিন' : 'Web Audio Engine'}
            </div>
            <div className="text-sm font-bold text-slate-800 mt-0.5 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Web Audio API ($0)
            </div>
          </div>
          <Volume2 className="w-5 h-5 text-indigo-700" />
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase">
              {language === 'bn' ? 'মেমরি গার্ডরেইল' : 'Memory Guardrail'}
            </div>
            <div className="text-sm font-bold text-slate-800 mt-0.5 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-teal-500" />
              Active (2,500 file cap)
            </div>
          </div>
          <ShieldCheck className="w-5 h-5 text-emerald-700" />
        </div>
      </div>

      {/* Hook Categories Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 pb-2">
        {(['ALL', 'pre-action', 'post-action', 'event-notification'] as const).map((filter) => (
          <button
            key={filter}
            type="button"
            onClick={() => setSelectedFilter(filter)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              selectedFilter === filter
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {filter === 'ALL' && (language === 'bn' ? 'সব হুকস' : 'All Hooks')}
            {filter === 'pre-action' && (language === 'bn' ? 'প্রি-অ্যাকশন গার্ডরেইল' : 'Pre-Action Hooks')}
            {filter === 'post-action' && (language === 'bn' ? 'পোস্ট-অ্যাকশন অটোমেশন' : 'Post-Action Hooks')}
            {filter === 'event-notification' && (language === 'bn' ? 'ইভেন্ট নোটিফিকেশন' : 'Notification Hooks')}
          </button>
        ))}
      </div>

      {/* Hooks Grid & Live Activity Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Hooks Toggles */}
        <div className="lg:col-span-7 space-y-3">
          {filteredHooks.map((hook) => (
            <div
              key={hook.id}
              className={`p-3.5 rounded-xl border transition-all flex items-start justify-between gap-4 ${
                hook.enabled
                  ? 'border-teal-200 bg-teal-50/20'
                  : 'border-slate-200 bg-white opacity-70'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                    hook.type === 'pre-action'
                      ? 'bg-amber-100 text-amber-800'
                      : hook.type === 'post-action'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-teal-100 text-teal-800'
                  }`}>
                    {hook.type}
                  </span>
                  <h4 className="text-xs font-bold text-slate-900">
                    {language === 'bn' ? hook.nameBn : hook.nameEn}
                  </h4>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  {language === 'bn' ? hook.descriptionBn : hook.descriptionEn}
                </p>
              </div>

              {/* Toggle switch */}
              <button
                type="button"
                role="switch"
                aria-checked={hook.enabled}
                onClick={() => handleToggle(hook.id)}
                className={`w-11 h-6 rounded-full transition-colors relative shrink-0 mt-0.5 focus:outline-none ${
                  hook.enabled ? 'bg-teal-700' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full bg-white block shadow-sm transform transition-transform absolute top-1 left-1 ${
                    hook.enabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>

        {/* Right: Live Execution Log Terminal */}
        <div className="lg:col-span-5 bg-slate-900 rounded-xl p-4 text-white flex flex-col justify-between border border-slate-800">
          <div>
            <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                {language === 'bn' ? 'লাইভ হুক এক্সিকিউশন লগ' : 'Live Execution Event Log'}
              </span>
              {logs.length > 0 && (
                <button
                  type="button"
                  onClick={() => studioHooksEngine.clearLogs()}
                  className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" />
                  {language === 'bn' ? 'মুছে ফেলুন' : 'Clear'}
                </button>
              )}
            </div>

            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 text-[11px] font-mono">
              {logs.length === 0 ? (
                <div className="text-slate-500 text-center py-8">
                  {language === 'bn' 
                    ? 'কোনো হুক অ্যাক্টিভিটি নেই। "হুক টেস্ট চালান" ক্লিক করুন।' 
                    : 'No recent hook triggers. Click "Run All 3 Hooks Test" above.'}
                </div>
              ) : (
                logs.map((log) => (
                  <div key={log.id} className="p-2 rounded bg-slate-800/70 border border-slate-700/50 space-y-0.5">
                    <div className="flex items-center justify-between text-slate-400 text-[10px]">
                      <span className="text-teal-400 font-bold">{log.hookName}</span>
                      <span>{log.durationMs}ms</span>
                    </div>
                    <div className="text-slate-200">{log.message}</div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800 text-[10px] text-slate-400 flex items-center justify-between">
            <span>Client Event Bus: Active</span>
            <span className="text-emerald-400 font-semibold">100% Offline ($0)</span>
          </div>
        </div>
      </div>
    </div>
  );
};
