import React, { Suspense, lazy, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Copy,
  Download,
  FolderOpen,
  History,
  Lock,
  Plus,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  BrandProfile,
  DesignApprovalRecord,
  DesignTemplate,
  EmployeeActivityEntry,
  EmployeeRole,
  ProcessingJobLog,
  RolePermissions,
  StudioImageItem,
  StudioProjectRecord,
  StudioWing,
  UILanguage,
} from '../types/studio';

const TeamSyncPanel = lazy(() =>
  import('./TeamSyncPanel').then((m) => ({ default: m.TeamSyncPanel }))
);
const CanvaIntegrationsPanel = lazy(() =>
  import('./CanvaIntegrationsPanel').then((m) => ({ default: m.CanvaIntegrationsPanel }))
);
import { LiveWingTelemetryPanel } from './LiveWingTelemetryPanel';

/* ----------------------------- Project Management ----------------------------- */
interface ProjectsViewProps {
  language: UILanguage;
  projects: StudioProjectRecord[];
  activeProjectId: string | null;
  items?: StudioImageItem[];
  approvalRecords?: DesignApprovalRecord[];
  processingHistory?: ProcessingJobLog[];
  activityLog?: EmployeeActivityEntry[];
  actorName?: string;
  actorRole?: EmployeeRole;
  syncWebhookUrl?: string;
  lastSyncAt?: number | null;
  onSaveWebhookUrl?: (url: string) => void;
  onApplySyncedState?: (merged: {
    projects: StudioProjectRecord[];
    approvalRecords: DesignApprovalRecord[];
    processingHistory: ProcessingJobLog[];
    activityLog: EmployeeActivityEntry[];
    items: StudioImageItem[];
    summaryText: string;
    syncedAt: number;
  }) => void;
  canDuplicateProject?: boolean;
  canDeleteProject?: boolean;
  canDownload?: boolean;
  canUseTeamSync?: boolean;
  isReadOnlyPreview?: boolean;
  wingBarNode?: React.ReactNode;
  taskAiStripNode?: React.ReactNode;
  onBlockedAction?: (msg: string) => void;
  onCreateProject: (name: string, wing: StudioWing) => void;
  onOpenProject: (projectId: string) => void;
  onDuplicateProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onExportProjectsJson: () => void;
  onImportProjectsJson: (file: File) => void;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  language,
  projects,
  activeProjectId,
  items = [],
  approvalRecords = [],
  processingHistory = [],
  activityLog = [],
  actorName = 'Studio Producer',
  actorRole = 'Administrator',
  syncWebhookUrl = '',
  lastSyncAt = null,
  onSaveWebhookUrl,
  onApplySyncedState,
  canDuplicateProject = false,
  canDeleteProject = false,
  canDownload = false,
  canUseTeamSync = true,
  isReadOnlyPreview = false,
  wingBarNode,
  taskAiStripNode,
  onBlockedAction,
  onCreateProject,
  onOpenProject,
  onDuplicateProject,
  onDeleteProject,
  onExportProjectsJson,
  onImportProjectsJson,
}) => {
  const [name, setName] = useState('');
  const [wing, setWing] = useState<StudioWing>('website');

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {language === 'bn' ? 'প্রজেক্ট ম্যানেজমেন্ট' : 'Project Management'}
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Save, reopen, duplicate, or export projects as local JSON backups (100% browser IndexedDB).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!canDownload}
            onClick={onExportProjectsJson}
            title={
              canDownload
                ? 'Export local JSON backup'
                : 'Locked — Download permission required (Request via My Account)'
            }
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border ${
              canDownload
                ? 'text-slate-700 bg-white border-slate-300 hover:bg-slate-50'
                : 'text-slate-400 bg-slate-100 border-slate-200 cursor-not-allowed'
            }`}
          >
            {canDownload ? <Download className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            Export JSON Backup
          </button>
          <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Import JSON
            <input
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onImportProjectsJson(f);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </div>

      {wingBarNode}
      {taskAiStripNode}

      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={name}
          disabled={isReadOnlyPreview}
          onChange={(e) => setName(e.target.value)}
          placeholder="New project name (e.g., Eid Campaign Hero Banners)…"
          className="flex-1 min-w-[220px] px-3 py-2 text-xs border border-slate-300 rounded-lg disabled:bg-slate-100"
        />
        <select
          value={wing}
          disabled={isReadOnlyPreview}
          onChange={(e) => setWing(e.target.value as StudioWing)}
          className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
        >
          <option value="website">Website Wing</option>
          <option value="social">Social Media Wing</option>
          <option value="branding">Branding Wing</option>
          <option value="product">Product Wing</option>
        </select>
        <button
          type="button"
          disabled={isReadOnlyPreview || !name.trim()}
          onClick={() => {
            if (isReadOnlyPreview) {
              onBlockedAction?.('এক্সেস নেই আপনার — প্রজেক্ট সেভ করতে আগে এক্সেস রিকোয়েস্ট পাঠান।');
              return;
            }
            if (!name.trim()) return;
            onCreateProject(name.trim(), wing);
            setName('');
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white rounded-lg disabled:opacity-45"
          style={{ backgroundColor: 'var(--brand-accent)' }}
        >
          <Plus className="w-3.5 h-3.5" />
          Save Current Workspace as Project
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map((p) => {
          const isActive = p.id === activeProjectId;
          return (
            <div
              key={p.id}
              className={`bg-white border rounded-xl p-5 space-y-3 ${
                isActive ? 'border-blue-600 ring-1 ring-blue-600' : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-slate-900">{p.name}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Wing: {p.wing.toUpperCase()} · {p.approvalStatus} · By {p.createdBy}
                  </div>
                </div>
                {isActive && (
                  <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                    Active
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-600 tabular-nums">
                Outputs: {p.generatedCount} / Target: {p.targetCount} · Updated{' '}
                {new Date(p.updatedAt).toLocaleDateString()}
              </div>
              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onOpenProject(p.id)}
                  className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white rounded-md"
                  style={{ backgroundColor: 'var(--brand-accent)' }}
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  Open
                </button>
                <button
                  type="button"
                  disabled={!canDuplicateProject}
                  onClick={() => onDuplicateProject(p.id)}
                  className={`px-2.5 py-1.5 text-xs rounded-md ${
                    canDuplicateProject
                      ? 'text-slate-700 bg-slate-100 hover:bg-slate-200'
                      : 'text-slate-400 bg-slate-100 opacity-60 cursor-not-allowed'
                  }`}
                  title={
                    canDuplicateProject
                      ? 'Duplicate Project'
                      : 'Locked — Only Admin holds full duplicate & copy rights'
                  }
                >
                  {canDuplicateProject ? (
                    <Copy className="w-3.5 h-3.5" />
                  ) : (
                    <Lock className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  disabled={!canDeleteProject}
                  onClick={() => onDeleteProject(p.id)}
                  className={`px-2.5 py-1.5 text-xs rounded-md ${
                    canDeleteProject
                      ? 'text-red-600 bg-red-50 hover:bg-red-100'
                      : 'text-slate-400 bg-slate-100 opacity-60 cursor-not-allowed'
                  }`}
                  title={
                    canDeleteProject
                      ? 'Delete Project'
                      : 'Locked — Only Admin holds delete rights'
                  }
                >
                  {canDeleteProject ? (
                    <Trash2 className="w-3.5 h-3.5" />
                  ) : (
                    <Lock className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {onSaveWebhookUrl && onApplySyncedState && canUseTeamSync && (
        <Suspense
          fallback={
            <div className="bg-white border border-slate-200 rounded-xl p-4 text-xs text-slate-500">
              Loading Team Cloud Sync…
            </div>
          }
        >
          <TeamSyncPanel
            language={language}
            items={items}
            projects={projects}
            approvalRecords={approvalRecords}
            processingHistory={processingHistory}
            activityLog={activityLog}
            activeProjectId={activeProjectId}
            actorName={actorName}
            actorRole={actorRole}
            webhookUrl={syncWebhookUrl}
            lastSyncAt={lastSyncAt}
            onSaveWebhookUrl={onSaveWebhookUrl}
            onApplySyncedState={onApplySyncedState}
          />
        </Suspense>
      )}
    </div>
  );
};

/* ----------------------------- Processing History ----------------------------- */
export const HistoryView: React.FC<{
  language: UILanguage;
  history: ProcessingJobLog[];
}> = ({ language, history }) => (
  <div className="space-y-6">
    <div className="bg-white border border-slate-200 rounded-xl p-6">
      <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
        <History className="w-5 h-5 text-blue-600" />
        {language === 'bn' ? 'প্রসেসিং জব হিস্ট্রি' : 'Processing History'}
      </h1>
      <p className="text-xs text-slate-600 mt-1">
        Every batch processing and bulk design generation run recorded with timing, success/failure metrics, and operator identity.
      </p>
    </div>

    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {history.length === 0 ? (
        <div className="p-10 text-center text-xs text-slate-500">
          No completed processing jobs yet. Run a batch from File Upload Manager or Bulk Design Generator.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Project / Job</th>
                <th className="py-3 px-4">Categories</th>
                <th className="py-3 px-4 text-right">Inputs</th>
                <th className="py-3 px-4 text-right">Outputs</th>
                <th className="py-3 px-4 text-right">Duration</th>
                <th className="py-3 px-4 text-right">Peak Heap</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Operator</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {history.map((h) => (
                <tr key={h.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 text-slate-500">
                    {new Date(h.finishedAt).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-slate-900">{h.projectName}</td>
                  <td className="py-2.5 px-4 text-slate-600">{h.categorySummary}</td>
                  <td className="py-2.5 px-4 text-right">
                    {h.totalInputs}
                    {h.skipped ? ` (+${h.skipped} skipped)` : ''}
                  </td>
                  <td className="py-2.5 px-4 text-right font-semibold">{h.generatedOutputs}</td>
                  <td className="py-2.5 px-4 text-right font-mono">
                    {((h.elapsedMs ?? h.finishedAt - h.startedAt) / 1000).toFixed(1)}s
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono text-slate-600">
                    {h.peakHeapMB ? `${h.peakHeapMB} MB` : '—'}
                  </td>
                  <td className="py-2.5 px-4">
                    <span
                      className={`font-medium ${
                        h.status === 'Completed'
                          ? 'text-emerald-700'
                          : h.status === 'Partial'
                          ? 'text-amber-700'
                          : 'text-red-700'
                      }`}
                    >
                      {h.status}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-slate-600">
                    {h.actorName} ({h.actorRole})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  </div>
);

/* ----------------------------- Employee Activity & Staff KPI ----------------------------- */
interface StaffKpiRow {
  actorName: string;
  role: EmployeeRole;
  uploads: number;
  designEdits: number;
  batchJobs: number;
  generatedOutputs: number;
  approvalsSubmitted: number;
  approvalsDecided: number;
  exportsAndDownloads: number;
  totalActions: number;
  lastActiveAt: number;
}

export const ActivityLogView: React.FC<{
  language: UILanguage;
  logs: EmployeeActivityEntry[];
  processingHistory?: ProcessingJobLog[];
  approvalRecords?: DesignApprovalRecord[];
  activeActorName?: string;
  activeRole?: EmployeeRole;
  isSuperAdmin?: boolean;
}> = ({
  language,
  logs,
  processingHistory = [],
  approvalRecords = [],
  activeActorName = 'Studio Producer',
  activeRole = 'Administrator',
  isSuperAdmin = false,
}) => {
  const [selectedOperator, setSelectedOperator] = useState<string>('ALL');
  const [selectedAction, setSelectedAction] = useState<string>('ALL');

  const staffMap = new Map<string, StaffKpiRow>();
  const ensureStaff = (name: string, role: EmployeeRole): StaffKpiRow => {
    const cleanName = name.trim() || 'Studio Producer';
    const existing = staffMap.get(cleanName);
    if (existing) return existing;
    const initial: StaffKpiRow = {
      actorName: cleanName,
      role,
      uploads: 0,
      designEdits: 0,
      batchJobs: 0,
      generatedOutputs: 0,
      approvalsSubmitted: 0,
      approvalsDecided: 0,
      exportsAndDownloads: 0,
      totalActions: 0,
      lastActiveAt: 0,
    };
    staffMap.set(cleanName, initial);
    return initial;
  };

  if (activeActorName) {
    ensureStaff(activeActorName, activeRole);
  }

  for (const entry of logs) {
    const row = ensureStaff(entry.actorName, entry.role);
    row.role = entry.role;
    row.totalActions += 1;
    if (entry.timestamp > row.lastActiveAt) row.lastActiveAt = entry.timestamp;
    if (entry.actionType === 'Upload') row.uploads += 1;
    else if (
      entry.actionType === 'Design Create' ||
      entry.actionType === 'Design Edit' ||
      entry.actionType === 'Template Duplicate'
    ) {
      row.designEdits += 1;
    } else if (entry.actionType === 'Submit Approval') {
      row.approvalsSubmitted += 1;
    } else if (
      entry.actionType === 'Approve' ||
      entry.actionType === 'Reject' ||
      entry.actionType === 'Request Changes'
    ) {
      row.approvalsDecided += 1;
    } else if (entry.actionType === 'Export' || entry.actionType === 'Download') {
      row.exportsAndDownloads += 1;
    }
  }

  for (const job of processingHistory) {
    const row = ensureStaff(job.actorName, job.actorRole);
    row.batchJobs += 1;
    row.generatedOutputs += job.generatedOutputs || 0;
    const ts = job.finishedAt || job.startedAt;
    if (ts > row.lastActiveAt) row.lastActiveAt = ts;
  }

  const submittedByActor = new Map<string, number>();
  const decidedByActor = new Map<string, number>();
  for (const rec of approvalRecords) {
    ensureStaff(rec.createdBy, rec.createdByRole);
    submittedByActor.set(rec.createdBy, (submittedByActor.get(rec.createdBy) || 0) + 1);
    const createdRow = staffMap.get(rec.createdBy.trim() || 'Studio Producer');
    if (createdRow && rec.updatedAt > createdRow.lastActiveAt) {
      createdRow.lastActiveAt = rec.updatedAt;
    }
    for (const c of rec.comments) {
      if (
        c.action === 'Approved' ||
        c.action === 'Rejected' ||
        c.action === 'Changes Requested'
      ) {
        ensureStaff(c.author, c.role);
        decidedByActor.set(c.author, (decidedByActor.get(c.author) || 0) + 1);
        const reviewerRow = staffMap.get(c.author.trim() || 'Studio Producer');
        if (reviewerRow && c.timestamp > reviewerRow.lastActiveAt) {
          reviewerRow.lastActiveAt = c.timestamp;
        }
      }
    }
  }
  for (const [actor, count] of submittedByActor.entries()) {
    const row = staffMap.get(actor.trim() || 'Studio Producer');
    if (row) row.approvalsSubmitted = Math.max(row.approvalsSubmitted, count);
  }
  for (const [actor, count] of decidedByActor.entries()) {
    const row = staffMap.get(actor.trim() || 'Studio Producer');
    if (row) row.approvalsDecided = Math.max(row.approvalsDecided, count);
  }

  const scorecardRows = Array.from(staffMap.values()).sort(
    (a, b) =>
      b.generatedOutputs - a.generatedOutputs ||
      b.totalActions - a.totalActions ||
      b.lastActiveAt - a.lastActiveAt
  );

  const operatorNames = scorecardRows.map((r) => r.actorName);
  const actionTypes = Array.from(new Set(logs.map((l) => l.actionType)));

  const filteredLogs = logs.filter((entry) => {
    const matchActor = selectedOperator === 'ALL' || entry.actorName === selectedOperator;
    const matchAction = selectedAction === 'ALL' || entry.actionType === selectedAction;
    return matchActor && matchAction;
  });

  const totalTeamOutputs = scorecardRows.reduce((acc, r) => acc + r.generatedOutputs, 0);
  const totalTeamBatches = scorecardRows.reduce((acc, r) => acc + r.batchJobs, 0);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Activity className="w-5 h-5 text-blue-600" />
            {language === 'bn'
              ? 'কর্মী KPI স্কোরকার্ড ও অ্যাক্টিভিটি অডিট লগ'
              : 'Individual Staff KPI Scorecard & Activity Audit Log'}
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            {language === 'bn'
              ? 'প্রতিটি কর্মীর আপলোড, ডিজাইন এডিট, ব্যাচ আউটপুট, অ্যাপ্রুভাল এবং এক্সপোর্ট পারফরম্যান্স রিয়েল-টাইমে ট্র্যাক করুন।'
              : 'Tracks per-operator uploads, design edits, batch outputs, approval decisions, and exports from local & synced history.'}
          </p>
        </div>
        <div className="text-xs text-slate-600 border border-slate-200 rounded-lg px-3 py-2 bg-slate-50">
          {language === 'bn' ? 'অ্যাক্টিভ অপারেটর:' : 'Active Operator:'}{' '}
          <span className="font-semibold text-slate-900">{activeActorName}</span>{' '}
          <span className="text-slate-500">({activeRole})</span>
        </div>
      </div>

      {/* Super-Admin Exclusive Live Date & All-Wing Field Activity Matrix */}
      <LiveWingTelemetryPanel
        language={language}
        isSuperAdmin={isSuperAdmin}
        titleContext="activity"
      />

      {/* Team KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
            {language === 'bn' ? 'মোট অ্যাক্টিভ স্টাফ' : 'Tracked Staff'}
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {scorecardRows.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
            {language === 'bn' ? 'ব্যাচ জব রান' : 'Batch Jobs Run'}
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {totalTeamBatches}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
            {language === 'bn' ? 'মোট জেনারেটেড আউটপুট' : 'Outputs Produced'}
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {totalTeamOutputs}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
            {language === 'bn' ? 'মোট অডিট ইভেন্ট' : 'Total Audit Actions'}
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {logs.length}
          </div>
        </div>
      </div>

      {/* Individual Staff KPI Scorecard Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              {language === 'bn'
                ? 'ইন্ডিভিজুয়াল কর্মী KPI স্কোরকার্ড (অপারেটর অনুযায়ী)'
                : 'Individual Staff KPI Scorecard'}
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {language === 'bn'
                ? 'যেকোনো কর্মীর রো-তে ক্লিক করলে নিচের অডিট লগ ফিল্টার হবে।'
                : 'Click any staff row to filter the audit log below by that operator.'}
            </p>
          </div>
          {selectedOperator !== 'ALL' && (
            <button
              type="button"
              onClick={() => setSelectedOperator('ALL')}
              className="px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100"
            >
              {language === 'bn' ? 'সব কর্মী দেখুন' : 'Show All Staff'}
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">{language === 'bn' ? 'অপারেটর ও রোল' : 'Operator & Role'}</th>
                <th className="py-3 px-3 text-right">{language === 'bn' ? 'আপলোড' : 'Uploads'}</th>
                <th className="py-3 px-3 text-right">{language === 'bn' ? 'ডিজাইন এডিট' : 'Design Edits'}</th>
                <th className="py-3 px-3 text-right">{language === 'bn' ? 'ব্যাচ জব' : 'Batch Jobs'}</th>
                <th className="py-3 px-3 text-right">{language === 'bn' ? 'আউটপুট' : 'Outputs'}</th>
                <th className="py-3 px-3 text-right">{language === 'bn' ? 'জমা' : 'Submitted'}</th>
                <th className="py-3 px-3 text-right">{language === 'bn' ? 'সিদ্ধান্ত' : 'Decided'}</th>
                <th className="py-3 px-3 text-right">{language === 'bn' ? 'এক্সপোর্ট' : 'Exports'}</th>
                <th className="py-3 px-3 text-right">{language === 'bn' ? 'মোট কাজ' : 'Actions'}</th>
                <th className="py-3 px-4">{language === 'bn' ? 'সর্বশেষ সক্রিয়' : 'Last Active'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {scorecardRows.map((row) => {
                const isSelected = selectedOperator === row.actorName;
                return (
                  <tr
                    key={row.actorName}
                    onClick={() =>
                      setSelectedOperator((prev) =>
                        prev === row.actorName ? 'ALL' : row.actorName
                      )
                    }
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span className="font-semibold text-slate-900">{row.actorName}</span>{' '}
                      <span className="text-slate-500">· {row.role}</span>
                      {row.actorName === activeActorName && (
                        <span className="ml-2 text-[10px] font-semibold text-blue-700">
                          {language === 'bn' ? '(বর্তমান)' : '(Current)'}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono">{row.uploads}</td>
                    <td className="py-2.5 px-3 text-right font-mono">{row.designEdits}</td>
                    <td className="py-2.5 px-3 text-right font-mono">{row.batchJobs}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-900">
                      {row.generatedOutputs}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono">{row.approvalsSubmitted}</td>
                    <td className="py-2.5 px-3 text-right font-mono">{row.approvalsDecided}</td>
                    <td className="py-2.5 px-3 text-right font-mono">{row.exportsAndDownloads}</td>
                    <td className="py-2.5 px-3 text-right font-mono">{row.totalActions}</td>
                    <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap">
                      {row.lastActiveAt > 0
                        ? new Date(row.lastActiveAt).toLocaleString()
                        : language === 'bn'
                        ? 'এখনো কোনো কাজ নেই'
                        : 'No actions yet'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Filterable Activity Audit Log */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-slate-900">
            {language === 'bn' ? 'বিস্তারিত অ্যাক্টিভিটি অডিট লগ' : 'Employee Activity Audit Log'}
          </h2>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="inline-flex items-center gap-1.5 text-slate-600">
              <span>{language === 'bn' ? 'কর্মী:' : 'Staff:'}</span>
              <select
                aria-label="Filter audit log by staff operator"
                value={selectedOperator}
                onChange={(e) => setSelectedOperator(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-300 rounded-md bg-white text-slate-800"
              >
                <option value="ALL">
                  {language === 'bn' ? `সব কর্মী (${operatorNames.length})` : `All Staff (${operatorNames.length})`}
                </option>
                {operatorNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label className="inline-flex items-center gap-1.5 text-slate-600">
              <span>{language === 'bn' ? 'কাজের ধরন:' : 'Action:'}</span>
              <select
                aria-label="Filter audit log by action type"
                value={selectedAction}
                onChange={(e) => setSelectedAction(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-300 rounded-md bg-white text-slate-800"
              >
                <option value="ALL">
                  {language === 'bn' ? `সব অ্যাকশন (${logs.length})` : `All Actions (${logs.length})`}
                </option>
                {actionTypes.map((act) => (
                  <option key={act} value={act}>
                    {act}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            {logs.length === 0
              ? 'No recorded employee actions yet. Upload files, run a batch, or export deliverables to populate your Individual Staff KPI metrics.'
              : 'No actions match the selected staff/action filter.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4">User &amp; Role</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 text-slate-500 tabular-nums whitespace-nowrap">
                      {new Date(entry.timestamp).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                      {entry.actorName} · <span className="text-slate-500">{entry.role}</span>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11px] text-blue-700 whitespace-nowrap">
                      {entry.actionType}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700">{entry.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

/* ----------------------------- Settings, RBAC & Cost Transparency ----------------------------- */
const ROLES: EmployeeRole[] = [
  'Administrator',
  'Designer',
  'Editor',
  'Reviewer',
  'Approver',
  'Viewer',
];

export const SettingsPermissionsView: React.FC<{
  language: UILanguage;
  onChangeLanguage: (lang: UILanguage) => void;
  currentRole: EmployeeRole;
  actorName: string;
  isSuperAdmin?: boolean;
  canConnectTools?: boolean;
  canvaToolEnabled?: boolean;
  onChangeRole: (role: EmployeeRole) => void;
  onChangeActorName: (name: string) => void;
  rolePermissions: Record<EmployeeRole, RolePermissions>;
  onToggleRolePermission: (role: EmployeeRole, key: keyof RolePermissions) => void;
  activeBrand?: BrandProfile;
  onImportCanvaTemplates?: (templates: DesignTemplate[], openFirstInStudio?: boolean) => void;
  deepLinkSector?: string | null;
}> = ({
  language,
  onChangeLanguage,
  currentRole,
  actorName,
  isSuperAdmin = false,
  canConnectTools = false,
  canvaToolEnabled = true,
  onChangeRole,
  onChangeActorName,
  rolePermissions,
  onToggleRolePermission,
  activeBrand,
  onImportCanvaTemplates,
  deepLinkSector = null,
}) => {
  const canManage = isSuperAdmin && rolePermissions[currentRole].canDeleteOrManageSettings;

  useEffect(() => {
    if (!deepLinkSector) return;
    const id = deepLinkSector === 'canva' ? 'settings-canva-section' : deepLinkSector === 'rbac' ? 'settings-rbac-section' : '';
    if (!id) return;
    const timer = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [deepLinkSector]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Shield className="w-5 h-5 text-blue-600" />
          {language === 'bn'
            ? 'সেটিংস, কর্মী রোল ও জিরো-কস্ট আর্কিটেকচার'
            : 'Settings, Role Permissions & Zero-Cost Architecture'}
        </h1>
        <p className="text-xs text-slate-600 mt-1">
          {isSuperAdmin
            ? 'Super-Admin Administration (Foysal Bhuiyan): View Live Wing Data & Dates, Approve Wing/Sector Access Requests, configure 6-role RBAC rules, and manage workspace tool connections.'
            : 'Locked — Only Foysal Bhuiyan holds rights to modify roles, connect/remove tools, or edit permissions.'}
        </p>
      </div>

      {/* Super-Admin Live Date, All-Wing Field View & Wing Access Requests Queue */}
      <LiveWingTelemetryPanel
        language={language}
        isSuperAdmin={isSuperAdmin}
        titleContext="settings"
      />

      {/* Active Session Operator & Language */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white border border-slate-200 rounded-xl p-6 text-xs">
        <label className="space-y-1.5">
          <span className="font-semibold text-slate-800 block">Operator / Employee Name</span>
          <input
            type="text"
            value={actorName}
            disabled={!isSuperAdmin}
            onChange={(e) => onChangeActorName(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg disabled:bg-slate-100"
          />
        </label>
        <label className="space-y-1.5">
          <span className="font-semibold text-slate-800 block">
            Active Role {!isSuperAdmin && '(Locked by Admin)'}
          </span>
          <select
            value={currentRole}
            disabled={!isSuperAdmin}
            onChange={(e) => onChangeRole(e.target.value as EmployeeRole)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1.5">
          <span className="font-semibold text-slate-800 block">Interface Language (ভাষা)</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onChangeLanguage('bn')}
              className={`flex-1 py-2 rounded-lg border font-medium ${
                language === 'bn' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              বাংলা + English
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              className={`flex-1 py-2 rounded-lg border font-medium ${
                language === 'en' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              English Only
            </button>
          </div>
        </label>
      </div>

      {/* Integrations Panel (Canva Connect OAuth & Proxy Template Sync) */}
      {activeBrand && onImportCanvaTemplates && canvaToolEnabled && (
        <div id="settings-canva-section">
          <Suspense
            fallback={
              <div className="bg-white border border-slate-200 rounded-xl p-4 text-xs text-slate-500">
                Loading Integrations Panel…
              </div>
            }
          >
            <CanvaIntegrationsPanel
              language={language}
              activeBrand={activeBrand}
              canManageSettings={isSuperAdmin || canConnectTools}
              onImportTemplates={onImportCanvaTemplates}
            />
          </Suspense>
        </div>
      )}

      {/* Role Permission Matrix */}
      <div id="settings-rbac-section" className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            6-Role Permission Matrix
          </h2>
          {!canManage && (
            <span className="inline-flex items-center gap-1 text-xs text-amber-700">
              <Lock className="w-3.5 h-3.5" />
              Switch to Administrator role to edit matrix
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Role</th>
                <th className="py-2.5 px-3 text-center">Upload</th>
                <th className="py-2.5 px-3 text-center">Edit Design</th>
                <th className="py-2.5 px-3 text-center">Duplicate Tpl</th>
                <th className="py-2.5 px-3 text-center">Submit Approval</th>
                <th className="py-2.5 px-3 text-center">Approve / Reject</th>
                <th className="py-2.5 px-3 text-center">Download</th>
                <th className="py-2.5 px-3 text-center">Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ROLES.map((role) => {
                const perms = rolePermissions[role];
                const keys: Array<keyof RolePermissions> = [
                  'canUpload',
                  'canEditDesign',
                  'canDuplicateTemplate',
                  'canSubmitApproval',
                  'canApproveOrReject',
                  'canExportDownload',
                  'canDeleteOrManageSettings',
                ];
                return (
                  <tr key={role} className={role === currentRole ? 'bg-blue-50/40' : ''}>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">{role}</td>
                    {keys.map((k) => (
                      <td key={k} className="py-2.5 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={perms[k]}
                          disabled={!canManage}
                          onChange={() => onToggleRolePermission(role, k)}
                          className="rounded border-slate-300"
                        />
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Zero-Cost Policy & Honest Technical Limitations Report (SOP §26 & §28) */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          ৳0 Zero-Cost Open-Source Stack &amp; Browser Capability Disclosure
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-lg bg-emerald-50/50 border border-emerald-200 space-y-1.5">
            <div className="font-semibold text-emerald-900">100% Free &amp; Open-Source Modules Active (৳0)</div>
            <ul className="space-y-1 text-emerald-950 list-disc list-inside">
              <li>Canvas / OffscreenCanvas + Web Workers + Pica (MIT License)</li>
              <li>JSZip (MIT / GPLv3) + File System Access API (Direct PC Folder)</li>
              <li>IndexedDB Local Storage (Workspaces, Projects, Approval History)</li>
              <li>600 Website Templates + 300 Wing Templates + 140+ Studio Backgrounds</li>
              <li>Rule-Based Bengali AI Design Recommendation Engine (Offline)</li>
              <li>Magic-Byte File Inspector &amp; Path-Safe ZIP Archive Extractor</li>
            </ul>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="font-semibold text-slate-900">Honest Browser &amp; Format Limitations</div>
            <ul className="space-y-1 text-slate-700 list-disc list-inside">
              <li>Paid APIs / Cloud DBs: None used (৳0). Multi-user sync is local per browser unless JSON backup shared.</li>
              <li>Proprietary PSD / AI / INDD / Sketch / DOCX / RAR / 7Z files cannot be natively edited in browsers; export PNG/SVG/JPG or ZIP instead.</li>
              <li>Batch 2,000 processing speed &amp; RAM depend on user device CPU/disk; use Direct PC Folder in Chrome/Edge for largest batches.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
