import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, SkipForward, X } from 'lucide-react';
import { StudioImageItem } from '../types/studio';
import { formatBytes } from '../utils/imageHelpers';

interface DuplicateApprovalModalProps {
  pendingDuplicates: StudioImageItem[];
  uniqueCount: number;
  onConfirmDecision: (approvedIds: string[], rejectedIds: string[]) => void;
  onClose: () => void;
}

export const DuplicateApprovalModal: React.FC<DuplicateApprovalModalProps> = ({
  pendingDuplicates,
  uniqueCount,
  onConfirmDecision,
  onClose,
}) => {
  const [checkedIds, setCheckedIds] = useState<Set<string>>(() => new Set());

  const allChecked =
    pendingDuplicates.length > 0 && checkedIds.size === pendingDuplicates.length;

  const summary = useMemo(() => {
    const approvedCount = checkedIds.size;
    const skippedCount = pendingDuplicates.length - approvedCount;
    return { approvedCount, skippedCount };
  }, [checkedIds.size, pendingDuplicates.length]);

  const toggleItem = (id: string) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleApproveAll = () => {
    onConfirmDecision(
      pendingDuplicates.map((d) => d.id),
      []
    );
  };

  const handleSkipAllDuplicates = () => {
    onConfirmDecision(
      [],
      pendingDuplicates.map((d) => d.id)
    );
  };

  const handleApplySelection = () => {
    const approved: string[] = [];
    const rejected: string[] = [];
    pendingDuplicates.forEach((d) => {
      if (checkedIds.has(d.id)) approved.push(d.id);
      else rejected.push(d.id);
    });
    onConfirmDecision(approved, rejected);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dup-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[86vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4 text-amber-700" />
            </div>
            <div>
              <h2 id="dup-modal-title" className="text-sm font-semibold text-slate-900">
                Duplicate Images Found — Approval Required ({pendingDuplicates.length})
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                {pendingDuplicates.length} duplicate or identical files (same pixels or file
                signature) are awaiting your confirmation. Approve them to process together, or
                skip them to complete the {uniqueCount} unique images through QC and Export.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
            aria-label="Close duplicate approval dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Selection Bar */}
        <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-slate-600 tabular-nums">
            Ready unique: <strong className="text-slate-900">{uniqueCount}</strong> · Pending
            duplicates: <strong className="text-amber-700">{pendingDuplicates.length}</strong>
          </div>
          <button
            onClick={() =>
              setCheckedIds(
                allChecked ? new Set() : new Set(pendingDuplicates.map((d) => d.id))
              )
            }
            className="text-xs font-medium text-slate-700 hover:text-slate-900 underline"
          >
            {allChecked ? 'Uncheck All Duplicates' : 'Check All to Approve'}
          </button>
        </div>

        {/* Duplicate List (capped at 100 visible rows for fast rendering at 2,000 scale) */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 px-6">
          {pendingDuplicates.slice(0, 100).map((item) => {
            const isChecked = checkedIds.has(item.id);
            return (
              <label
                key={item.id}
                className="py-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/70"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleItem(item.id)}
                    className="w-4 h-4 rounded border-slate-300 shrink-0"
                  />
                  {item.thumbUrl ? (
                    <img
                      src={item.thumbUrl}
                      alt={item.fileName}
                      className="w-10 h-10 object-cover rounded border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded border border-slate-200 bg-slate-100 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {item.fileName}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums flex flex-wrap items-center gap-1.5">
                      <span>
                        {item.width}×{item.height} px
                      </span>
                      <span>·</span>
                      <span>{formatBytes(item.fileSize)}</span>
                      <span>·</span>
                      <span className="text-amber-700">
                        {item.duplicateReason || 'Duplicate match'}
                        {item.duplicateOfFileName ? ` (${item.duplicateOfFileName})` : ''}
                      </span>
                    </div>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-mono font-medium shrink-0 ${
                    isChecked ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  {isChecked ? 'Will Approve' : 'Will Skip'}
                </span>
              </label>
            );
          })}
          {pendingDuplicates.length > 100 && (
            <div className="py-3 text-center text-xs text-slate-500">
              Showing first 100 of {pendingDuplicates.length} duplicate items. Bulk actions below apply to all {pendingDuplicates.length} items.
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
          <button
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 whitespace-nowrap"
          >
            Cancel
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {summary.approvedCount > 0 && summary.skippedCount > 0 && (
              <button
                onClick={handleApplySelection}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 whitespace-nowrap"
              >
                Process {uniqueCount + summary.approvedCount} (Skip {summary.skippedCount})
              </button>
            )}

            <button
              onClick={handleSkipAllDuplicates}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 whitespace-nowrap"
            >
              <SkipForward className="w-3.5 h-3.5" />
              Skip Duplicates &amp; Process {uniqueCount} Unique
            </button>

            <button
              onClick={handleApproveAll}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg whitespace-nowrap"
              style={{ backgroundColor: 'var(--brand-accent)' }}
            >
              <Check className="w-3.5 h-3.5" />
              Approve Duplicates &amp; Run All ({uniqueCount + pendingDuplicates.length})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
