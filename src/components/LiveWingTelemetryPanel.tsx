import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CalendarClock,
  CheckCircle2,
  KeyRound,
  Radio,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { WORKSPACE_OWNER_NAME, WingAccessRequest, WingLiveSummaryEntry } from '../types/admin';
import {
  AdminOverviewResponse,
  adminResolveWingAccessRequest,
  fetchAdminOverview,
} from '../utils/adminAuthClient';
import { UILanguage } from '../types/studio';

interface LiveWingTelemetryPanelProps {
  language: UILanguage;
  isSuperAdmin: boolean;
  overview?: AdminOverviewResponse | null;
  onRefreshOverview?: () => Promise<void> | void;
  titleContext?: 'tower' | 'settings' | 'activity';
  onStatusMessage?: (msg: string) => void;
}

export const LiveWingTelemetryPanel: React.FC<LiveWingTelemetryPanelProps> = ({
  language,
  isSuperAdmin,
  overview: externalOverview,
  onRefreshOverview,
  titleContext = 'tower',
  onStatusMessage,
}) => {
  const [localOverview, setLocalOverview] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [nowClock, setNowClock] = useState(() => new Date());
  const [wingFilter, setWingFilter] = useState<'all' | 'active' | 'with-activity'>('all');
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  const overview = externalOverview !== undefined ? externalOverview : localOverview;

  const loadSelf = useCallback(async () => {
    if (!isSuperAdmin) return;
    if (onRefreshOverview) {
      await onRefreshOverview();
      return;
    }
    setLoading(true);
    try {
      const data = await fetchAdminOverview(false);
      setLocalOverview(data);
    } catch {
      // silent retry on next tick
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin, onRefreshOverview]);

  useEffect(() => {
    if (!isSuperAdmin || externalOverview !== undefined) return;
    void loadSelf();
    const poll = window.setInterval(() => {
      void loadSelf();
    }, 8000);
    return () => window.clearInterval(poll);
  }, [isSuperAdmin, externalOverview, loadSelf]);

  useEffect(() => {
    const tick = window.setInterval(() => setNowClock(new Date()), 1000);
    return () => window.clearInterval(tick);
  }, []);

  if (!isSuperAdmin) return null;

  const wingSummary: WingLiveSummaryEntry[] = overview?.wingLiveSummary || [];
  const accessRequests: WingAccessRequest[] = overview?.accessRequests || [];
  const pendingAccessReqs = accessRequests.filter((r) => r.status === 'pending');

  const filteredWings = wingSummary.filter((w) => {
    if (wingFilter === 'active') return w.activeUsers.length > 0;
    if (wingFilter === 'with-activity') return w.activeUsers.length > 0 || w.totalEvents > 0;
    return true;
  });

  const liveDateDisplay = nowClock.toLocaleDateString(language === 'bn' ? 'bn-BD' : 'en-GB', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const liveTimeDisplay = nowClock.toLocaleTimeString('en-GB', { hour12: false });
  const isoDateToday = nowClock.toISOString().slice(0, 10);

  const handleResolve = async (req: WingAccessRequest, decision: 'approve' | 'reject') => {
    setResolvingId(req.id);
    try {
      await adminResolveWingAccessRequest(req.id, decision);
      onStatusMessage?.(
        decision === 'approve'
          ? `Approved "${req.targetLabel}" access for ${req.displayName}.`
          : `Rejected "${req.targetLabel}" request from ${req.displayName}.`
      );
      await loadSelf();
    } catch (err) {
      onStatusMessage?.(err instanceof Error ? err.message : 'Unable to resolve request.');
    } finally {
      setResolvingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Live Date & Admin Exclusivity Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Radio className="w-3 h-3 animate-pulse" />
              {language === 'bn' ? 'লাইভ ফিল্ড ডেটা ভিউ' : 'LIVE FIELD DATA STREAM'}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-slate-900 text-white">
              <ShieldCheck className="w-3 h-3 text-emerald-400" />
              Admin Only: {WORKSPACE_OWNER_NAME}
            </span>
          </div>
          <h2 className="text-base font-bold text-slate-900">
            {language === 'bn'
              ? titleContext === 'settings'
                ? 'সকল উইং-এর লাইভ ডেট, লাইভ ডেটা ভিউ ও সেক্টর এক্সেস রিকোয়েস্ট'
                : titleContext === 'activity'
                ? 'সকল উইং ও কর্মীদের লাইভ ডেট-ভিত্তিক ফিল্ড অ্যাক্টিভিটি'
                : 'সকল উইং-এর লাইভ ডেট ও প্রতি ক্ষেত্রের লাইভ ডেটা মনিটর'
              : 'All-Wing Live Date & Per-Field Data Monitor'}
          </h2>
          <p className="text-[11px] text-slate-600">
            {language === 'bn'
              ? 'প্রতিটি উইং ও কাজের ক্ষেত্রের রিয়েল-টাইম আপডেট, সক্রিয় কর্মী ও তারিখ শুধুমাত্র সুপার-অ্যাডমিনের জন্য দৃশ্যমান।'
              : 'Live date timestamps, active wing operators, and field counters visible exclusively to Super-Admin.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-right">
            <div className="flex items-center justify-end gap-1.5 text-[11px] text-slate-500 font-medium">
              <CalendarClock className="w-3.5 h-3.5 text-blue-600" />
              <span>{liveDateDisplay}</span>
            </div>
            <div className="text-sm font-bold font-mono text-slate-900 tabular-nums">
              {isoDateToday} · {liveTimeDisplay}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadSelf()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Sync
          </button>
        </div>
      </div>

      {/* Pending Sector / Wing Work Access Requests Queue (shown in Settings & Permissions + Admin Control Tower) */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {pendingAccessReqs.length > 0 && (
          <div className="px-5 py-2.5 bg-amber-100/90 border-b border-amber-300 text-xs font-bold text-amber-950 flex flex-wrap items-center justify-between gap-2">
            <span>
              {language === 'bn'
                ? `নতুন এক্সেস রিকোয়েস্ট এসেছে — প্লিজ চেক করুন! (${pendingAccessReqs.length}টি পেন্ডিং)`
                : `New access request received — Please check! (${pendingAccessReqs.length} pending)`}
            </span>
          </div>
        )}
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-amber-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              {language === 'bn'
                ? `সেক্টর ও উইং কাজের এক্সেস রিকোয়েস্ট (${pendingAccessReqs.length}টি পেন্ডিং)`
                : `Wing / Sector Work Access Requests (${pendingAccessReqs.length} Pending)`}
            </h3>
          </div>
          <span className="text-[11px] text-slate-500">
            Routed to Admin Control Tower &amp; Access Filter
          </span>
        </div>

        {accessRequests.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            {language === 'bn'
              ? 'কোনো কর্মী এখনো অতিরিক্ত উইং বা কাজের এক্সেস রিকোয়েস্ট পাঠায়নি।'
              : 'No wing or sector access requests submitted yet.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {accessRequests.slice(0, 20).map((req) => (
              <div
                key={req.id}
                className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs hover:bg-slate-50/60"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900">{req.displayName}</span>
                    <span className="font-mono text-[11px] text-slate-600">({req.identifier})</span>
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-medium">
                      {req.targetLabel}
                    </span>
                    {req.desiredRole && (
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-semibold">
                        Role: {req.desiredRole}
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                        req.status === 'pending'
                          ? 'bg-amber-100 text-amber-800'
                          : req.status === 'approved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {req.status === 'approved'
                        ? 'Access Given'
                        : req.status === 'rejected'
                        ? 'Access Denied'
                        : 'Requested'}
                    </span>
                  </div>
                  <div className="text-slate-700">{req.reason}</div>
                  <div className="text-[11px] font-mono text-slate-500">
                    Date: {req.dateStr} · {new Date(req.requestedAt).toLocaleString()}
                    {req.permissionKey ? ` · Perm: ${req.permissionKey}` : ''}
                  </div>
                </div>

                {req.status === 'pending' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={resolvingId === req.id}
                      onClick={() => void handleResolve(req, 'approve')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {language === 'bn' ? 'একসেপ্ট (Access Given)' : 'Approve'}
                    </button>
                    <button
                      type="button"
                      disabled={resolvingId === req.id}
                      onClick={() => void handleResolve(req, 'reject')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      {language === 'bn' ? 'বাতিল (Access Denied)' : 'Reject'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Per-Wing Live Date & Live Field Data Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              {language === 'bn'
                ? 'প্রতিটি উইং ও ক্ষেত্রের লাইভ ডেটা টেবিল (All Wings Live Matrix)'
                : 'Per-Wing & Per-Field Live Data Matrix'}
            </h3>
          </div>
          <div className="flex items-center gap-1 text-[11px] bg-slate-100 p-1 rounded-lg">
            {(
              [
                ['all', language === 'bn' ? 'সব উইং' : 'All Wings'],
                ['active', language === 'bn' ? 'এখন লাইভ' : 'Live Active'],
                ['with-activity', language === 'bn' ? 'অ্যাক্টিভ লগসহ' : 'With Events'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setWingFilter(id)}
                className={`px-2.5 py-1 rounded-md font-medium ${
                  wingFilter === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4">Wing / Sector</th>
                <th className="py-2.5 px-3">Live Status &amp; Operators</th>
                <th className="py-2.5 px-3 text-right">Live Fields (Uploads / Done / QC)</th>
                <th className="py-2.5 px-3 text-right">Today / Total Events</th>
                <th className="py-2.5 px-4">Live Date &amp; Last Activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {filteredWings.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    {language === 'bn'
                      ? 'এই ফিল্টারে কোনো সক্রিয় উইং নেই।'
                      : 'No wings match this live filter.'}
                  </td>
                </tr>
              ) : (
                filteredWings.map((w) => {
                  const hasLive = w.activeUsers.length > 0;
                  return (
                    <tr key={w.wingId} className={hasLive ? 'bg-emerald-50/30' : 'hover:bg-slate-50'}>
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-slate-900">
                          {language === 'bn' ? `${w.labelBn} · ${w.labelEn}` : w.labelEn}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500">/{w.wingId}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        {hasLive ? (
                          <div className="space-y-1">
                            {w.activeUsers.map((u) => (
                              <div key={u.userId} className="flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                                <span className="font-semibold text-slate-900">{u.displayName}</span>
                                <span className="text-[11px] font-mono text-slate-500">
                                  ({u.role})
                                </span>
                                {u.fieldMetrics?.activeBrandName && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono">
                                    {u.fieldMetrics.activeBrandName}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">Standby (0 online)</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-[11px] text-slate-700">
                        <div>
                          In: <strong>{w.liveFieldTotals.uploadedItems}</strong> · Done:{' '}
                          <strong>{w.liveFieldTotals.processedDone}</strong>
                        </div>
                        <div className="text-slate-500">
                          QC P/F: {w.liveFieldTotals.qcPass}/{w.liveFieldTotals.qcFail} · Proj:{' '}
                          {w.liveFieldTotals.projectsCount}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        <span className="font-semibold text-slate-900">{w.eventsToday}</span>{' '}
                        <span className="text-slate-400">/ {w.totalEvents}</span>
                      </td>
                      <td className="py-2.5 px-4 text-[11px]">
                        {w.lastEventAt ? (
                          <div>
                            <div className="font-mono text-slate-800">
                              {w.lastDateStr || isoDateToday} ·{' '}
                              {new Date(w.lastEventAt).toLocaleTimeString()}
                            </div>
                            <div className="text-slate-500 truncate max-w-[230px]">
                              {w.lastActor ? `${w.lastActor}: ` : ''}
                              {w.lastDetails || 'Active'}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400">No events recorded yet</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
