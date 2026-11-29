import React from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Lock,
  Save,
  Send,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { ClickPermissionKey } from '../types/admin';
import { UILanguage, WingWorkStatus } from '../types/studio';

export type WingStatusFilterChip =
  | 'ALL'
  | 'save'
  | 'edit'
  | 'not-save'
  | 'access-given'
  | 'access-denied'
  | 'requested';

interface WingActionNotificationBarProps {
  language: UILanguage;
  wingId: string;
  wingLabelBn: string;
  wingLabelEn: string;
  isSuperAdmin: boolean;
  hasAccess: boolean;
  hasPendingRequest?: boolean;
  isDirty?: boolean;
  isDownloading?: boolean;
  isRunning?: boolean;
  activeFilter?: WingStatusFilterChip;
  onFilterChange?: (chip: WingStatusFilterChip) => void;
  onSave?: () => void;
  onEdit?: () => void;
  onMarkNotSaved?: () => void;
  onRequestAccess?: (wing: string, permKey?: ClickPermissionKey | null, label?: string) => void;
  permissionKey?: ClickPermissionKey | null;
  lastSavedAt?: number | null;
}

export const WingActionNotificationBar: React.FC<WingActionNotificationBarProps> = ({
  language,
  wingId,
  wingLabelBn,
  wingLabelEn,
  isSuperAdmin,
  hasAccess,
  hasPendingRequest = false,
  isDirty = false,
  isDownloading = false,
  isRunning = false,
  activeFilter = 'ALL',
  onFilterChange,
  onSave,
  onEdit,
  onMarkNotSaved,
  onRequestAccess,
  permissionKey = null,
  lastSavedAt = null,
}) => {
  const workStatus: WingWorkStatus = !hasAccess && !isSuperAdmin
    ? hasPendingRequest
      ? 'requested'
      : 'access-denied'
    : isDirty
    ? 'not-saved'
    : 'saved';

  const filterChips: Array<{ id: WingStatusFilterChip; labelBn: string; labelEn: string }> = [
    { id: 'ALL', labelBn: 'সব', labelEn: 'All' },
    { id: 'save', labelBn: 'সেভ (Save)', labelEn: 'Save' },
    { id: 'edit', labelBn: 'এডিট (Edit)', labelEn: 'Edit' },
    { id: 'not-save', labelBn: 'সেভ নয় (Not-Save)', labelEn: 'Not-Save' },
    { id: 'access-given', labelBn: 'এক্সেস আছে (Access Given)', labelEn: 'Access Given' },
    { id: 'access-denied', labelBn: 'এক্সেস নেই (Access Denied)', labelEn: 'Access Denied' },
    { id: 'requested', labelBn: 'রিকোয়েস্ট (Requested)', labelEn: 'Requested' },
  ];

  // Live Bengali Status Notification
  let liveNoticeBn = `${wingLabelBn}: পরিবর্তন সেভ করা আছে।`;
  let liveNoticeEn = `${wingLabelEn}: All changes saved.`;
  let noticeTone = 'bg-emerald-50 border-emerald-200 text-emerald-900';

  if (isDownloading) {
    liveNoticeBn = `${wingLabelBn} — ডাউনলোড চলছে... অনুগ্রহ করে অপেক্ষা করুন।`;
    liveNoticeEn = `${wingLabelEn} — Download running... please wait.`;
    noticeTone = 'bg-blue-50 border-blue-200 text-blue-900';
  } else if (isRunning) {
    liveNoticeBn = `${wingLabelBn} — কাজ চলছে... প্রসেসিং সম্পন্ন না হওয়া পর্যন্ত অপেক্ষা করুন।`;
    liveNoticeEn = `${wingLabelEn} — Task running...`;
    noticeTone = 'bg-indigo-50 border-indigo-200 text-indigo-900';
  } else if (!hasAccess && !isSuperAdmin) {
    if (hasPendingRequest) {
      liveNoticeBn = `${wingLabelBn} — রিকোয়েস্ট পাঠিয়েছি। অ্যাডমিন চেক করে অনুমোদন দিলে কাজ শুরু করতে পারবেন।`;
      liveNoticeEn = `${wingLabelEn} — Access requested, awaiting Admin approval.`;
      noticeTone = 'bg-amber-50 border-amber-200 text-amber-950';
    } else {
      liveNoticeBn = `${wingLabelBn} — এক্সেস নেই আপনার। সব অংশ প্রিভিউ দেখতে পারবেন; কাজ করতে চাইলে এক্সেস রিকোয়েস্ট পাঠান।`;
      liveNoticeEn = `${wingLabelEn} — You do not have access (Read-Only Preview). Send an access request.`;
      noticeTone = 'bg-rose-50 border-rose-200 text-rose-950';
    }
  } else if (isDirty) {
    liveNoticeBn = `${wingLabelBn} — অসংরক্ষিত পরিবর্তন রয়েছে (Not-Save)। কাজ হারানো এড়াতে এখনই Save করুন।`;
    liveNoticeEn = `${wingLabelEn} — Unsaved edits (Not-Save). Save now.`;
    noticeTone = 'bg-amber-50 border-amber-200 text-amber-950';
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-xs">
      {/* Row 1: Wing Access & Work Status Badges + Primary Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-slate-900">
            {language === 'bn' ? wingLabelBn : wingLabelEn}
          </span>

          {hasAccess || isSuperAdmin ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold text-[11px]">
              <ShieldCheck className="w-3.5 h-3.5" />
              Access Given · {language === 'bn' ? 'এক্সেস চালু' : 'Active'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-rose-800 font-semibold text-[11px]">
              <XCircle className="w-3.5 h-3.5" />
              Access Denied · {language === 'bn' ? 'এক্সেস নেই আপনার' : 'Read-Only Preview'}
            </span>
          )}

          {hasPendingRequest && !hasAccess && !isSuperAdmin && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 font-semibold text-[11px]">
              <Clock className="w-3.5 h-3.5" />
              Requested · {language === 'bn' ? 'রিকোয়েস্ট পাঠিয়েছি' : 'Pending Review'}
            </span>
          )}

          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border text-[11px] font-semibold ${
              workStatus === 'not-saved'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            {workStatus === 'not-saved'
              ? 'Not-Save'
              : lastSavedAt
              ? `Saved · ${new Date(lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
              : 'Save Ready'}
          </span>
        </div>

        {/* Wing-Wise Action Buttons: Save, Edit, Not-Save, Request Access */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {onSave && (
            <button
              type="button"
              disabled={!hasAccess && !isSuperAdmin}
              onClick={onSave}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold ${
                hasAccess || isSuperAdmin
                  ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              {language === 'bn' ? 'সেভ (Save)' : 'Save'}
            </button>
          )}

          {onEdit && (
            <button
              type="button"
              disabled={!hasAccess && !isSuperAdmin}
              onClick={onEdit}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium border ${
                hasAccess || isSuperAdmin
                  ? 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                  : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              {language === 'bn' ? 'এডিট (Edit)' : 'Edit'}
            </button>
          )}

          {onMarkNotSaved && (hasAccess || isSuperAdmin) && (
            <button
              type="button"
              onClick={onMarkNotSaved}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-medium border ${
                isDirty
                  ? 'bg-amber-100 border-amber-300 text-amber-950'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Not-Save
            </button>
          )}

          {!isSuperAdmin && !hasAccess && onRequestAccess && (
            <button
              type="button"
              onClick={() => onRequestAccess(wingId, permissionKey, wingLabelBn)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-semibold bg-blue-700 text-white hover:bg-blue-800"
            >
              <Send className="w-3.5 h-3.5" />
              {language === 'bn' ? 'এক্সেস রিকোয়েস্ট পাঠান' : 'Request Wing Access'}
            </button>
          )}

          {!isSuperAdmin && !hasAccess && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-500 text-[11px]">
              <Lock className="w-3 h-3" />
              Preview Only
            </span>
          )}
        </div>
      </div>

      {/* Row 2: Live Bengali Wing Notification Strip */}
      <div className={`px-3.5 py-2 rounded-lg border text-xs flex flex-wrap items-center justify-between gap-2 ${noticeTone}`}>
        <div className="flex items-center gap-2 font-medium">
          {isDownloading ? (
            <Download className="w-4 h-4 animate-bounce shrink-0" />
          ) : isRunning ? (
            <Clock className="w-4 h-4 animate-spin shrink-0" />
          ) : (
            <Bell className="w-4 h-4 shrink-0" />
          )}
          <span>{language === 'bn' ? liveNoticeBn : liveNoticeEn}</span>
        </div>
        {(hasAccess || isSuperAdmin) && !isDirty && !isDownloading && !isRunning && (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Ready
          </span>
        )}
      </div>

      {/* Row 3: Wing-Wise Status Filter Chips */}
      {onFilterChange && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100 text-[11px]">
          <span className="font-semibold text-slate-500 mr-1">
            {language === 'bn' ? 'স্ট্যাটাস ফিল্টার:' : 'Wing Filter:'}
          </span>
          {filterChips.map((c) => {
            const active = activeFilter === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onFilterChange(c.id)}
                className={`px-2.5 py-1 rounded-md border font-medium transition-colors ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {language === 'bn' ? c.labelBn : c.labelEn}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
