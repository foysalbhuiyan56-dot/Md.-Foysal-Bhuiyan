import React, { useState } from 'react';
import {
  Check,
  CloudUpload,
  Code2,
  Copy,
  Download,
  RefreshCw,
  Upload,
} from 'lucide-react';
import {
  DesignApprovalRecord,
  EmployeeActivityEntry,
  EmployeeRole,
  ProcessingJobLog,
  StudioImageItem,
  StudioProjectRecord,
  TeamSyncDeltaPayload,
  UILanguage,
} from '../types/studio';
import {
  buildTeamSyncDelta,
  GOOGLE_APPS_SCRIPT_CODE,
  mergeTeamSyncDelta,
  pullDeltaFromSheetsWebhook,
  pushDeltaToSheetsWebhook,
} from '../utils/teamSync';
import { triggerBlobDownload } from '../utils/exporter';

interface TeamSyncPanelProps {
  language: UILanguage;
  items: StudioImageItem[];
  projects: StudioProjectRecord[];
  approvalRecords: DesignApprovalRecord[];
  processingHistory: ProcessingJobLog[];
  activityLog: EmployeeActivityEntry[];
  activeProjectId: string | null;
  actorName: string;
  actorRole: EmployeeRole;
  webhookUrl: string;
  lastSyncAt: number | null;
  onSaveWebhookUrl: (url: string) => void;
  onApplySyncedState: (merged: {
    projects: StudioProjectRecord[];
    approvalRecords: DesignApprovalRecord[];
    processingHistory: ProcessingJobLog[];
    activityLog: EmployeeActivityEntry[];
    items: StudioImageItem[];
    summaryText: string;
    syncedAt: number;
  }) => void;
}

export const TeamSyncPanel: React.FC<TeamSyncPanelProps> = ({
  language,
  items,
  projects,
  approvalRecords,
  processingHistory,
  activityLog,
  activeProjectId,
  actorName,
  actorRole,
  webhookUrl,
  lastSyncAt,
  onSaveWebhookUrl,
  onApplySyncedState,
}) => {
  const [draftUrl, setDraftUrl] = useState(webhookUrl);
  const [showScript, setShowScript] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_CODE);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2500);
    } catch {
      setShowScript(true);
      setErrorMsg('Clipboard blocked — copy Code.gs manually from the box below.');
    }
  };

  const buildPayload = () =>
    buildTeamSyncDelta({
      items,
      projects,
      approvalRecords,
      processingHistory,
      activityLog,
      activeProjectId,
      actorName,
      actorRole,
    });

  const handlePush = async () => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      onSaveWebhookUrl(draftUrl.trim());
      const payload = buildPayload();
      const res = await pushDeltaToSheetsWebhook(draftUrl, payload);
      setStatusMsg(
        `Pushed metadata delta (${payload.projects.length} projects, ${payload.approvalRecords.length} approvals, ${payload.itemStatuses.length} item QC statuses) at ${new Date(
          res.savedAt
        ).toLocaleTimeString()}.`
      );
      onApplySyncedState({
        projects,
        approvalRecords,
        processingHistory,
        activityLog,
        items,
        summaryText: 'Pushed team sync delta to Google Sheets webhook',
        syncedAt: res.savedAt,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Push sync failed.');
    } finally {
      setBusy(false);
    }
  };

  const handlePullAndMerge = async () => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      onSaveWebhookUrl(draftUrl.trim());
      const incoming = await pullDeltaFromSheetsWebhook(draftUrl);
      if (!incoming) {
        setStatusMsg('Remote sheet log is currently empty. Push from a workstation first.');
        return;
      }
      const merged = mergeTeamSyncDelta(
        { projects, approvalRecords, processingHistory, activityLog, items },
        incoming
      );
      const summaryText = `Merged remote delta from ${incoming.actorName} (${merged.stats.projectsMerged} projects, ${merged.stats.approvalsMerged} approvals, ${merged.stats.itemsPatched} QC statuses updated)`;
      onApplySyncedState({
        ...merged,
        summaryText,
        syncedAt: Date.now(),
      });
      setStatusMsg(summaryText);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Pull sync failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleExportDeltaJson = async () => {
    const payload = buildPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const fileName = `allura_team_delta_${new Date().toISOString().slice(0, 10)}.json`;
    try {
      await triggerBlobDownload(blob, fileName, 4000);
      setStatusMsg(
        `Exported offline JSON delta (${payload.projects.length} projects, ${payload.approvalRecords.length} approvals, ${payload.itemStatuses.length} QC statuses — 0 heavy blobs).`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  const handleImportDeltaJson = async (file: File) => {
    setErrorMsg(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as TeamSyncDeltaPayload;
      const merged = mergeTeamSyncDelta(
        { projects, approvalRecords, processingHistory, activityLog, items },
        parsed
      );
      const summaryText = `Merged offline JSON delta from ${parsed.actorName || 'teammate'} (${merged.stats.projectsMerged} projects, ${merged.stats.approvalsMerged} approvals, ${merged.stats.itemsPatched} QC statuses)`;
      onApplySyncedState({
        ...merged,
        summaryText,
        syncedAt: Date.now(),
      });
      setStatusMsg(summaryText);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid JSON Delta file.');
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {language === 'bn'
              ? '৳০ টিম ক্লাউড সিঙ্ক (Google Sheets ওয়েবহুক + অফলাইন JSON ডেল্টা)'
              : '$0 Team Cloud Sync (Google Sheets Webhook + Offline JSON Delta)'}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Syncs lightweight project metadata, QC verdicts, duplicate approvals, and job logs with zero paid servers or heavy image uploads.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyScript}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100"
          >
            {copiedScript ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedScript ? 'Copied Code.gs' : '1-Click Copy Code.gs'}
          </button>
          <button
            type="button"
            onClick={() => setShowScript((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            <Code2 className="w-3.5 h-3.5" />
            {showScript ? 'Hide Setup' : 'View Setup'}
          </button>
        </div>
      </div>

      {showScript && (
        <div className="p-4 bg-slate-900 text-slate-100 rounded-lg space-y-2 text-[11px]">
          <div className="text-slate-300">
            Google Sheets → Extensions → Apps Script → Paste Code.gs → Deploy Web App (Anyone) → Paste URL below:
          </div>
          <pre className="font-mono overflow-x-auto max-h-56 leading-relaxed text-emerald-200">
            {GOOGLE_APPS_SCRIPT_CODE}
          </pre>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
        <div className="lg:col-span-7">
          <input
            type="url"
            value={draftUrl}
            onChange={(e) => setDraftUrl(e.target.value)}
            onBlur={() => onSaveWebhookUrl(draftUrl.trim())}
            placeholder="https://script.google.com/macros/s/.../exec"
            aria-label="Google Sheets Webhook URL"
            className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
          />
        </div>
        <div className="lg:col-span-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy || !draftUrl.trim()}
            onClick={handlePush}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white rounded-lg disabled:opacity-45"
            style={{ backgroundColor: 'var(--brand-accent)' }}
          >
            <CloudUpload className="w-3.5 h-3.5" />
            Push to Sheet
          </button>
          <button
            type="button"
            disabled={busy || !draftUrl.trim()}
            onClick={handlePullAndMerge}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-45"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Pull &amp; Merge
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportDeltaJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" />
            Export Offline JSON Delta
          </button>
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Import &amp; Merge Delta
            <input
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImportDeltaJson(f);
                e.target.value = '';
              }}
            />
          </label>
        </div>
        <span className="text-[11px] text-slate-500 font-mono">
          {lastSyncAt ? `Last Sync: ${new Date(lastSyncAt).toLocaleString()}` : 'Not synced yet (Local IDB)'}
        </span>
      </div>

      {statusMsg && (
        <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-900">
          {errorMsg}
        </div>
      )}
    </div>
  );
};
