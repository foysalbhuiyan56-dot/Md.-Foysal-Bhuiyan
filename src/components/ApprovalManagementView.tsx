import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  History,
  MessageSquare,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  DesignApprovalRecord,
  DesignApprovalStatus,
  EmployeeRole,
  RolePermissions,
  StudioImageItem,
  UILanguage,
} from '../types/studio';

interface ApprovalManagementViewProps {
  language: UILanguage;
  records: DesignApprovalRecord[];
  items: StudioImageItem[];
  currentRole: EmployeeRole;
  permissions: RolePermissions;
  wingBarNode?: React.ReactNode;
  taskAiStripNode?: React.ReactNode;
  onStatusChange: (
    recordId: string,
    newStatus: DesignApprovalStatus,
    comment: string
  ) => void;
  onRestoreVersion: (recordId: string, versionNumber: number) => void;
  onDuplicateDesignRecord: (recordId: string) => void;
  onEditDesignRecord: (record: DesignApprovalRecord) => void;
  onBulkApproveDuplicateImages: (approve: boolean) => void;
  onToggleSingleDuplicateImage: (id: string, approve: boolean) => void;
}

const STATUS_BADGE: Record<DesignApprovalStatus, string> = {
  Draft: 'bg-slate-100 text-slate-700 border-slate-200',
  Submitted: 'bg-blue-50 text-blue-700 border-blue-200',
  'Under Review': 'bg-amber-50 text-amber-800 border-amber-200',
  'Changes Requested': 'bg-orange-50 text-orange-800 border-orange-200',
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-red-50 text-red-700 border-red-200',
  Archived: 'bg-slate-200 text-slate-600 border-slate-300',
};

export const ApprovalManagementView: React.FC<ApprovalManagementViewProps> = ({
  language,
  records,
  items,
  currentRole,
  permissions,
  wingBarNode,
  taskAiStripNode,
  onStatusChange,
  onRestoreVersion,
  onDuplicateDesignRecord,
  onEditDesignRecord,
  onBulkApproveDuplicateImages,
  onToggleSingleDuplicateImage,
}) => {
  const [tab, setTab] = useState<'design-workflow' | 'duplicate-images'>('design-workflow');
  const [statusFilter, setStatusFilter] = useState<'ALL' | DesignApprovalStatus>('ALL');
  const [selectedId, setSelectedId] = useState<string>(records[0]?.id || '');
  const [commentInput, setCommentInput] = useState('');
  const [compareVersionA, setCompareVersionA] = useState<number>(1);

  const duplicateImages = useMemo(() => items.filter((i) => i.isDuplicate), [items]);
  const pendingDupImages = duplicateImages.filter((i) => i.duplicateApproval === 'pending');

  const filteredRecords = useMemo(
    () =>
      statusFilter === 'ALL'
        ? records
        : records.filter((r) => r.status === statusFilter),
    [records, statusFilter]
  );

  const activeRecord = useMemo(
    () => records.find((r) => r.id === selectedId) || filteredRecords[0] || null,
    [records, selectedId, filteredRecords]
  );

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {language === 'bn'
              ? 'ডিজাইন ও ডুপ্লিকেট এপ্রুভাল ম্যানেজমেন্ট'
              : 'Design Approval Workflow & Duplicate Governance'}
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            {language === 'bn'
              ? 'মূল টেমপ্লেট সুরক্ষিত রেখে ডুপ্লিকেট ডিজাইন এডিট, সাবমিট, রিভিউ, ভার্সন হিস্ট্রি ও ডুপ্লিকেট ইমেজ এপ্রুভাল পরিচালনা করুন।'
              : '7-state workflow (Draft → Submitted → Under Review → Changes Requested → Approved / Rejected / Archived) + version snapshots + duplicate file approvals.'}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setTab('design-workflow')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${
              tab === 'design-workflow' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Design Approvals ({records.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('duplicate-images')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${
              tab === 'duplicate-images' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Duplicate Images ({duplicateImages.length})
          </button>
        </div>
      </div>

      {wingBarNode}
      {taskAiStripNode}

      {tab === 'design-workflow' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Queue */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">Submission Queue</h2>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'ALL' | DesignApprovalStatus)}
                className="px-2 py-1 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="ALL">All Statuses</option>
                {(
                  [
                    'Draft',
                    'Submitted',
                    'Under Review',
                    'Changes Requested',
                    'Approved',
                    'Rejected',
                    'Archived',
                  ] as DesignApprovalStatus[]
                ).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {filteredRecords.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
                No design submissions match this filter. Duplicate a template from Template Library or Wing Studio and submit for approval.
              </div>
            ) : (
              <div className="space-y-2 max-h-[540px] overflow-y-auto">
                {filteredRecords.map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => setSelectedId(rec.id)}
                    className={`w-full text-left p-3 rounded-lg border transition-colors space-y-1 ${
                      activeRecord?.id === rec.id
                        ? 'border-blue-600 bg-blue-50/50'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 truncate">
                        {rec.title}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-medium rounded border shrink-0 ${
                          STATUS_BADGE[rec.status]
                        }`}
                      >
                        {rec.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {rec.category} · {rec.width}×{rec.height} · v{rec.versions.length}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      By {rec.createdBy} ({rec.createdByRole})
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Review, Versions & Actions */}
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            {activeRecord ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-slate-900">{activeRecord.title}</h2>
                      <span
                        className={`px-2 py-0.5 text-[11px] font-medium rounded border ${
                          STATUS_BADGE[activeRecord.status]
                        }`}
                      >
                        {activeRecord.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1 tabular-nums">
                      Source Template: {activeRecord.sourceTemplateName} (Protected) ·{' '}
                      {activeRecord.width}×{activeRecord.height} px · {activeRecord.deviceType}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={!permissions.canEditDesign}
                      onClick={() => onEditDesignRecord(activeRecord)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 disabled:opacity-40"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Customize Copy
                    </button>
                    <button
                      type="button"
                      disabled={!permissions.canDuplicateTemplate}
                      onClick={() => onDuplicateDesignRecord(activeRecord.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Clone Version
                    </button>
                  </div>
                </div>

                {/* Comment & Workflow Buttons */}
                <div className="space-y-3">
                  <label className="text-xs font-medium text-slate-700 block">
                    Review Note / Revision Comment (Role: <strong>{currentRole}</strong>)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={commentInput}
                      onChange={(e) => setCommentInput(e.target.value)}
                      placeholder="Add approval decision note or requested changes…"
                      className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={!permissions.canSubmitApproval}
                      onClick={() => {
                        onStatusChange(
                          activeRecord.id,
                          'Submitted',
                          commentInput || 'Submitted duplicate design for review.'
                        );
                        setCommentInput('');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 disabled:opacity-40"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      Submit for Approval
                    </button>

                    <button
                      type="button"
                      disabled={!permissions.canApproveOrReject}
                      onClick={() => {
                        onStatusChange(
                          activeRecord.id,
                          'Under Review',
                          commentInput || 'Marked under active review.'
                        );
                        setCommentInput('');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 disabled:opacity-40"
                    >
                      Under Review
                    </button>

                    <button
                      type="button"
                      disabled={!permissions.canApproveOrReject}
                      onClick={() => {
                        onStatusChange(
                          activeRecord.id,
                          'Changes Requested',
                          commentInput || 'Adjust typography / margins and resubmit.'
                        );
                        setCommentInput('');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-orange-800 bg-orange-50 border border-orange-200 rounded-lg hover:bg-orange-100 disabled:opacity-40"
                    >
                      Request Changes
                    </button>

                    <button
                      type="button"
                      disabled={!permissions.canApproveOrReject}
                      onClick={() => {
                        onStatusChange(
                          activeRecord.id,
                          'Approved',
                          commentInput || 'Approved and promoted to Approved Template Library.'
                        );
                        setCommentInput('');
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg disabled:opacity-40"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve &amp; Publish to Library
                    </button>

                    <button
                      type="button"
                      disabled={!permissions.canApproveOrReject}
                      onClick={() => {
                        onStatusChange(
                          activeRecord.id,
                          'Rejected',
                          commentInput || 'Rejected for brand compliance.'
                        );
                        setCommentInput('');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-40"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Reject
                    </button>
                  </div>
                </div>

                {/* Version History & Compare */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-200">
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5" />
                      Version History ({activeRecord.versions.length})
                    </div>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {activeRecord.versions.map((ver) => (
                        <div
                          key={ver.version}
                          className="p-2.5 border border-slate-200 rounded-lg flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900">
                              v{ver.version} · {ver.width}×{ver.height}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">{ver.note}</div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => setCompareVersionA(ver.version)}
                              className="px-2 py-1 text-[10px] border border-slate-200 rounded hover:bg-slate-100"
                            >
                              Compare
                            </button>
                            <button
                              type="button"
                              disabled={!permissions.canEditDesign}
                              onClick={() => onRestoreVersion(activeRecord.id, ver.version)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[10px] bg-slate-100 rounded hover:bg-slate-200 disabled:opacity-40"
                            >
                              <RotateCcw className="w-3 h-3" />
                              Restore
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Audit Comments & Version Diff */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5" />
                      Approval Trail &amp; Compare (v{compareVersionA} vs Current)
                    </div>
                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-700">
                      Current Layers: {activeRecord.layers.length} · Compare Base v{compareVersionA} Layers:{' '}
                      {activeRecord.versions.find((v) => v.version === compareVersionA)?.layers.length ||
                        activeRecord.layers.length}
                    </div>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                      {activeRecord.comments.map((c) => (
                        <div key={c.id} className="p-2 border border-slate-100 rounded text-[11px]">
                          <div className="flex items-center justify-between text-slate-500">
                            <span className="font-semibold text-slate-800">
                              {c.author} ({c.role}) · {c.action}
                            </span>
                            <span className="tabular-nums">
                              {new Date(c.timestamp).toLocaleTimeString()}
                            </span>
                          </div>
                          <div className="text-slate-700 mt-0.5">{c.comment}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="p-10 text-center text-xs text-slate-500">
                Select a design submission on the left to review, comment, restore versions, or approve.
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Duplicate Image Files Approval Panel */
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                Duplicate Uploaded Images ({duplicateImages.length} detected · {pendingDupImages.length} pending)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Approve duplicate files individually or in bulk before batch generation, or reject to exclude them safely.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={duplicateImages.length === 0}
                onClick={() => onBulkApproveDuplicateImages(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 disabled:opacity-40"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Approve All Duplicates
              </button>
              <button
                type="button"
                disabled={duplicateImages.length === 0}
                onClick={() => onBulkApproveDuplicateImages(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-40"
              >
                Skip All Duplicates
              </button>
            </div>
          </div>

          {duplicateImages.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
              No duplicate images in the current upload queue.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {duplicateImages.map((img) => (
                <div
                  key={img.id}
                  className="p-3 border border-slate-200 rounded-lg flex items-center gap-3"
                >
                  {img.thumbUrl ? (
                    <img
                      src={img.thumbUrl}
                      alt={img.fileName}
                      className="w-12 h-12 rounded object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded bg-slate-100 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-slate-900 truncate">{img.fileName}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {img.duplicateReason || 'Duplicate file'}
                    </div>
                    <div className="flex items-center gap-2 mt-1.5">
                      <button
                        type="button"
                        onClick={() => onToggleSingleDuplicateImage(img.id, true)}
                        className={`px-2 py-0.5 text-[10px] font-medium rounded border ${
                          img.duplicateApproval === 'approved'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleSingleDuplicateImage(img.id, false)}
                        className={`px-2 py-0.5 text-[10px] font-medium rounded border ${
                          img.duplicateApproval === 'rejected'
                            ? 'bg-red-600 text-white border-red-600'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        Skip
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
