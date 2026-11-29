import React, { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Lock, Mail, Phone, Send, ShieldCheck, X } from 'lucide-react';
import {
  ClickPermissionKey,
  SafeAuthUser,
  WORKSPACE_OWNER_NAME,
  WingAccessRequest,
} from '../types/admin';
import { EmployeeRole, UILanguage } from '../types/studio';
import {
  fetchMyAccessRequests,
  requestCredentialChange,
  submitWingAccessRequest,
} from '../utils/adminAuthClient';

const REQUESTABLE_STAFF_ROLES: EmployeeRole[] = [
  'Designer',
  'Editor',
  'Reviewer',
  'Approver',
  'Viewer',
];

interface WingAccessOption {
  wingId: string;
  permissionKey: ClickPermissionKey;
  labelEn: string;
  labelBn: string;
}

export const WING_ACCESS_REQUEST_OPTIONS: WingAccessOption[] = [
  { wingId: 'website-studio', permissionKey: 'tab_wing_website', labelEn: 'Website Design Studio Wing', labelBn: 'ওয়েবসাইট ডিজাইন স্টুডিও উইং' },
  { wingId: 'social-studio', permissionKey: 'tab_wing_social', labelEn: 'Social Media Studio Wing', labelBn: 'সোশ্যাল মিডিয়া স্টুডিও উইং' },
  { wingId: 'branding-studio', permissionKey: 'tab_wing_branding', labelEn: 'Branding & Corporate Wing', labelBn: 'ব্র্যান্ডিং ও কর্পোরেট উইং' },
  { wingId: 'product-studio', permissionKey: 'tab_wing_product', labelEn: 'Product Image Studio Wing', labelBn: 'প্রোডাক্ট ইমেজ স্টুডিও উইং' },
  { wingId: 'bulk-generator', permissionKey: 'tab_bulk', labelEn: 'Bulk 2000 Design Generator', labelBn: 'বাল্ক ২০০০ জেনারেটর' },
  { wingId: 'studio', permissionKey: 'tab_studio', labelEn: 'Custom Design Editor', labelBn: 'ডিজাইন এডিটর' },
  { wingId: 'upload', permissionKey: 'action_upload', labelEn: 'Upload Files & Batch Input', labelBn: 'ফাইল আপলোড ও ব্যাচ ইনপুট' },
  { wingId: 'export', permissionKey: 'action_download', labelEn: 'Download / Export Files Permission', labelBn: 'ডাউনলোড / এক্সপোর্ট অনুমতি' },
  { wingId: 'projects', permissionKey: 'action_duplicate_project_tpl', labelEn: 'Copy / Duplicate Project & Templates', labelBn: 'প্রজেক্ট ও টেমপ্লেট কপি অনুমতি' },
  { wingId: 'presets', permissionKey: 'tab_processing', labelEn: 'Image Processing Presets', labelBn: 'ইমেজ প্রসেসিং প্রিসেট' },
  { wingId: 'qc', permissionKey: 'tab_qc', labelEn: 'Quality Checker (QC)', labelBn: 'কোয়ালিটি চেকার (QC)' },
  { wingId: 'approvals', permissionKey: 'tab_approval', labelEn: 'Approval Management', labelBn: 'অ্যাপ্রুভাল ম্যানেজমেন্ট' },
  { wingId: 'integrations', permissionKey: 'action_connect_tools', labelEn: 'Connect Workspace Tools', labelBn: 'টুলস কানেক্ট অনুমতি' },
];

interface MyAccountChangeModalProps {
  language: UILanguage;
  user: SafeAuthUser;
  initialSection?: 'credentials' | 'wing-access';
  prefillRequest?: {
    wing: string;
    permissionKey?: ClickPermissionKey | null;
    targetLabel: string;
  } | null;
  onUserUpdated: (updated: SafeAuthUser) => void;
  onClose: () => void;
}

export const MyAccountChangeModal: React.FC<MyAccountChangeModalProps> = ({
  language,
  user,
  initialSection = 'credentials',
  prefillRequest = null,
  onUserUpdated,
  onClose,
}) => {
  const [section, setSection] = useState<'credentials' | 'wing-access'>(
    prefillRequest ? 'wing-access' : initialSection
  );

  // Credential change state
  const [requestedEmail, setRequestedEmail] = useState('');
  const [requestedPhone, setRequestedPhone] = useState('');
  const [requestedPassword, setRequestedPassword] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Wing / sector access request state
  const initialOption =
    WING_ACCESS_REQUEST_OPTIONS.find(
      (o) =>
        (prefillRequest?.permissionKey && o.permissionKey === prefillRequest.permissionKey) ||
        (prefillRequest?.wing && o.wingId === prefillRequest.wing)
    ) || WING_ACCESS_REQUEST_OPTIONS[0];

  const [selectedPermKey, setSelectedPermKey] = useState<ClickPermissionKey>(
    initialOption.permissionKey
  );
  const [desiredRole, setDesiredRole] = useState<EmployeeRole>('Editor');
  const [accessReason, setAccessReason] = useState(
    prefillRequest?.targetLabel
      ? `আমার কাজের জন্য "${prefillRequest.targetLabel}" এর এক্সেস প্রয়োজন।`
      : ''
  );
  const [myRequests, setMyRequests] = useState<WingAccessRequest[]>([]);

  useEffect(() => {
    if (user.isSuperAdmin) return;
    void fetchMyAccessRequests()
      .then((res) => setMyRequests(res.requests || []))
      .catch(() => {});
  }, [user.isSuperAdmin]);

  const handleSubmitCredential = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await requestCredentialChange({
        requestedEmail,
        requestedPhone,
        requestedPassword,
        message,
      });
      onUserUpdated(res.user);
      setRequestedEmail('');
      setRequestedPhone('');
      setRequestedPassword('');
      setMessage('');
      setNotice(
        language === 'bn'
          ? 'আপনার তথ্য পরিবর্তনের রিকোয়েস্ট পাঠানো হয়েছে। অনুমোদন পেলেই নতুন তথ্য চালু হবে।'
          : res.message
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send change request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitAccessRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const opt =
        WING_ACCESS_REQUEST_OPTIONS.find((o) => o.permissionKey === selectedPermKey) ||
        WING_ACCESS_REQUEST_OPTIONS[0];
      const res = await submitWingAccessRequest({
        requestedWing: opt.wingId,
        permissionKey: opt.permissionKey,
        targetLabel: language === 'bn' ? opt.labelBn : opt.labelEn,
        reason: accessReason.trim(),
        desiredRole,
      });
      setMyRequests((prev) => [res.request, ...prev]);
      setAccessReason('');
      setNotice(
        language === 'bn'
          ? `"${opt.labelBn}" এর এক্সেস রিকোয়েস্ট সফলভাবে অনুমোদনের জন্য পাঠানো হয়েছে।`
          : res.message
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit access request.');
    } finally {
      setSubmitting(false);
    }
  };

  const pending = user.pendingCredentialChange;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl overflow-hidden shadow-lg max-h-[90vh] flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              {language === 'bn'
                ? 'আমার অ্যাকাউন্ট ও এক্সেস রিকোয়েস্ট'
                : 'My Account & Access Requests'}
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {user.displayName} · {user.isSuperAdmin ? 'Super-Admin' : user.role}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs overflow-y-auto">
          {/* Read-only own metadata */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5 text-slate-700">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" /> Current Email
              </span>
              <span className="font-mono text-slate-900">{user.email || '—'}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5" /> Current Phone
              </span>
              <span className="font-mono text-slate-900">{user.phone || '—'}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5" /> Role Access
              </span>
              <span className="font-medium text-slate-900">
                {user.isSuperAdmin ? 'Unrestricted Super-Admin' : `${user.role} (Managed by ${WORKSPACE_OWNER_NAME})`}
              </span>
            </div>
          </div>

          {!user.isSuperAdmin && (
            <>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    setSection('credentials');
                    setNotice(null);
                    setErrorMsg(null);
                  }}
                  className={`py-1.5 px-2 rounded-md font-medium ${
                    section === 'credentials' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {language === 'bn' ? 'ইমেইল / পাসওয়ার্ড পরিবর্তন' : 'Credentials Change'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSection('wing-access');
                    setNotice(null);
                    setErrorMsg(null);
                  }}
                  className={`py-1.5 px-2 rounded-md font-medium ${
                    section === 'wing-access' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {language === 'bn' ? 'উইং / কাজের এক্সেস রিকোয়েস্ট' : 'Wing / Sector Access'}
                </button>
              </div>

              {section === 'credentials' && (
                <>
                  {pending && (
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-[11px] text-amber-950 space-y-1">
                      <div className="font-semibold">
                        {language === 'bn'
                          ? 'অ্যাডমিন অনুমোদনের অপেক্ষায় থাকা রিকোয়েস্ট:'
                          : 'Pending Admin Approval:'}
                      </div>
                      <div className="font-mono">
                        {pending.requestedEmail && `Email: ${pending.requestedEmail} · `}
                        {pending.requestedPhone && `Phone: ${pending.requestedPhone} · `}
                        {pending.hasPasswordChange && 'New Password requested'}
                      </div>
                      <div className="text-amber-800">
                        Sent {new Date(pending.requestedAt).toLocaleString()}
                      </div>
                    </div>
                  )}

                  <form onSubmit={handleSubmitCredential} className="space-y-3">
                    <div className="text-[11px] text-slate-600">
                      {language === 'bn'
                        ? 'ইমেইল, ফোন নম্বর বা পাসওয়ার্ড পরিবর্তন করতে চাইলে এখান থেকে রিকোয়েস্ট পাঠান। অনুমোদন ছাড়া পরিবর্তন চালু হবে না।'
                        : 'Submit a request to update your Email, Phone, or Password for your account.'}
                    </div>

                    <label className="block space-y-1">
                      <span className="font-medium text-slate-700">New Login Email (optional)</span>
                      <input
                        type="email"
                        value={requestedEmail}
                        onChange={(e) => setRequestedEmail(e.target.value)}
                        placeholder="new-email@example.com"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="font-medium text-slate-700">New Phone Number (optional)</span>
                      <input
                        type="tel"
                        value={requestedPhone}
                        onChange={(e) => setRequestedPhone(e.target.value)}
                        placeholder="01XXXXXXXXX"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="font-medium text-slate-700">New Password (optional, min 4 chars)</span>
                      <input
                        type="password"
                        minLength={4}
                        value={requestedPassword}
                        onChange={(e) => setRequestedPassword(e.target.value)}
                        placeholder="Enter requested new password"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="font-medium text-slate-700">Message to Administration</span>
                      <textarea
                        rows={2}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Reason for Email/Phone/Password update…"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg resize-none"
                      />
                    </label>

                    {notice && (
                      <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-[11px] text-emerald-900 flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{notice}</span>
                      </div>
                    )}

                    {errorMsg && (
                      <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-[11px] text-red-900">
                        {errorMsg}
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={onClose}
                        className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
                      >
                        Close
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {submitting
                          ? 'Sending…'
                          : language === 'bn'
                          ? 'অনুমোদনের জন্য পাঠান'
                          : `Send Request to ${WORKSPACE_OWNER_NAME}`}
                      </button>
                    </div>
                  </form>
                </>
              )}

              {section === 'wing-access' && (
                <div className="space-y-4">
                  <form onSubmit={handleSubmitAccessRequest} className="space-y-3">
                    <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-lg text-[11px] text-blue-900 flex items-start gap-2">
                      <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-blue-700" />
                      <span>
                        {language === 'bn'
                          ? 'আপনার কাজ অনুযায়ী নিচের তালিকা থেকে প্রয়োজনীয় উইং ও কাজের ধরন বেছে এক্সেস রিকোয়েস্ট পাঠান (অ্যাডমিন অনুমোদন দিলে চালু হবে)।'
                          : 'Request access for any Creative Wing, Workflow, or Action you need for your work.'}
                      </span>
                    </div>

                    <label className="block space-y-1">
                      <span className="font-medium text-slate-700">
                        {language === 'bn'
                          ? 'প্রয়োজনীয় উইং / সেক্টর / কাজ নির্বাচন করুন'
                          : 'Select Needed Wing / Sector / Action'}
                      </span>
                      <select
                        value={selectedPermKey}
                        onChange={(e) => setSelectedPermKey(e.target.value as ClickPermissionKey)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                      >
                        {WING_ACCESS_REQUEST_OPTIONS.map((opt) => (
                          <option key={opt.permissionKey} value={opt.permissionKey}>
                            {language === 'bn' ? `${opt.labelBn} (${opt.labelEn})` : opt.labelEn}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block space-y-1">
                      <span className="font-medium text-slate-700">
                        {language === 'bn'
                          ? 'আপনার কাজের রোল (Desired Work Role — Admin রোল অনুমোদিত নয়)'
                          : 'Desired Work Role (Staff Only)'}
                      </span>
                      <select
                        value={desiredRole}
                        onChange={(e) => setDesiredRole(e.target.value as EmployeeRole)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                      >
                        {REQUESTABLE_STAFF_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block space-y-1">
                      <span className="font-medium text-slate-700">
                        {language === 'bn'
                          ? 'কেন এই এক্সেস প্রয়োজন? (বিস্তারিত লিখুন)'
                          : 'Reason / Project Task Details'}
                      </span>
                      <textarea
                        rows={3}
                        required
                        value={accessReason}
                        onChange={(e) => setAccessReason(e.target.value)}
                        placeholder={
                          language === 'bn'
                            ? 'উদাহরণ: প্রোডাক্ট উইং-এ আজকের ব্যানার আপলোড ও এক্সপোর্ট করতে হবে…'
                            : 'Explain which task or wing you need access to…'
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg resize-none"
                      />
                    </label>

                    {notice && (
                      <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-[11px] text-emerald-900 flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{notice}</span>
                      </div>
                    )}

                    {errorMsg && (
                      <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-[11px] text-red-900">
                        {errorMsg}
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={onClose}
                        className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
                      >
                        Close
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        {submitting
                          ? 'Sending…'
                          : language === 'bn'
                          ? 'এক্সেস রিকোয়েস্ট পাঠান'
                          : 'Submit Access Request'}
                      </button>
                    </div>
                  </form>

                  {myRequests.length > 0 && (
                    <div className="pt-3 border-t border-slate-200 space-y-2">
                      <div className="text-[11px] font-semibold text-slate-700">
                        {language === 'bn' ? 'আপনার পাঠানো রিকোয়েস্টসমূহ' : 'My Submitted Requests'}
                      </div>
                      <div className="space-y-1.5 max-h-40 overflow-y-auto">
                        {myRequests.map((r) => (
                          <div
                            key={r.id}
                            className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between gap-2 text-[11px]"
                          >
                            <div className="min-w-0">
                              <div className="font-medium text-slate-900 truncate">
                                {r.targetLabel}
                              </div>
                              <div className="text-slate-500 truncate">{r.reason}</div>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded font-semibold uppercase text-[10px] shrink-0 ${
                                r.status === 'pending'
                                  ? 'bg-amber-100 text-amber-800'
                                  : r.status === 'approved'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-red-100 text-red-800'
                              }`}
                            >
                              {language === 'bn'
                                ? r.status === 'pending'
                                  ? 'রিকোয়েস্ট পাঠিয়েছি'
                                  : r.status === 'approved'
                                  ? 'Access Given'
                                  : 'Access Denied'
                                : r.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
