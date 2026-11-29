import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Filter,
  FlaskConical,
  KeyRound,
  Link2,
  Lock,
  Mail,
  Plus,
  Radio,
  RefreshCw,
  Save,
  Shield,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserPlus,
  Wrench,
} from 'lucide-react';
import {
  ALL_CLICK_PERMISSION_KEYS,
  ADMIN_RELAY_INBOX_EMAIL,
  AdminCustomFilter,
  AdminManagedUser,
  AppShareStatus,
  ClickPermissionKey,
  EnabledWorkspaceTools,
  STUDIO_SHARE_SEGMENTS,
  SafeAuthUser,
  WORKSPACE_OWNER_NAME,
  buildDefaultClickPermissions,
  isSuperAdminAccount,
} from '../types/admin';
import {
  AdminOverviewResponse,
  adminCreateShareLog,
  adminCreateUser,
  adminDeleteShareLog,
  adminDeleteUser,
  adminPatchUser,
  adminResolveCredentialChange,
  adminRotateRecoveryCodes,
  adminRunServerHealthProbe,
  adminSaveGlobalConfig,
  adminUpdateShareLog,
  fetchAdminOverview,
  fetchProtectedAdminBlob,
} from '../utils/adminAuthClient';
import { EmployeeRole, StudioWing, UILanguage } from '../types/studio';
import { GOOGLE_APPS_SCRIPT_CODE } from '../utils/teamSync';
import { downloadAppSourceZip, downloadNetlifyReadyZip, triggerBlobDownload } from '../utils/exporter';
import { LiveWingTelemetryPanel } from './LiveWingTelemetryPanel';

interface AdminControlTowerViewProps {
  language: UILanguage;
  currentUser: SafeAuthUser;
  enabledTools: EnabledWorkspaceTools;
  customFilters: AdminCustomFilter[];
  onGlobalConfigSaved: (
    enabledTools: EnabledWorkspaceTools,
    customFilters: AdminCustomFilter[]
  ) => void;
  onOpenSelfTestModal: () => void;
  onOpenCanvaSettings: () => void;
}

type AdminSectionTab = 'live' | 'users' | 'audit' | 'downloads' | 'system';

const ROLES: EmployeeRole[] = [
  'Administrator',
  'Designer',
  'Editor',
  'Reviewer',
  'Approver',
  'Viewer',
];

export const AdminControlTowerView: React.FC<AdminControlTowerViewProps> = ({
  language,
  currentUser,
  enabledTools: initialTools,
  customFilters: initialFilters,
  onGlobalConfigSaved,
  onOpenSelfTestModal,
  onOpenCanvaSettings,
}) => {
  const isSuperAdmin = isSuperAdminAccount(currentUser);

  const [section, setSection] = useState<AdminSectionTab>('live');
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(isSuperAdmin);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // User creation state
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPass, setNewPass] = useState('');
  const [newRole, setNewRole] = useState<EmployeeRole>('Editor');

  // Password visibility & permission editor state
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [draftPerms, setDraftPerms] = useState<Record<ClickPermissionKey, boolean> | null>(null);
  const [resetPassDrafts, setResetPassDrafts] = useState<Record<string, string>>({});

  // Audit filters
  const [includeAdminLogs, setIncludeAdminLogs] = useState(false);
  const [auditDateFilter, setAuditDateFilter] = useState('');
  const [auditUserFilter, setAuditUserFilter] = useState('ALL');
  const [auditSearch, setAuditSearch] = useState('');

  // Tools, Webhook & Filters draft
  const [userDirectorySearch, setUserDirectorySearch] = useState('');
  const [draftWebhook, setDraftWebhook] = useState('');
  const [draftInbox, setDraftInbox] = useState(ADMIN_RELAY_INBOX_EMAIL);
  const [draftCustomShareUrl, setDraftCustomShareUrl] = useState('');
  const [draftTools, setDraftTools] = useState<EnabledWorkspaceTools>(initialTools);
  const [draftFilters, setDraftFilters] = useState<AdminCustomFilter[]>(initialFilters);
  const [newFilterLabel, setNewFilterLabel] = useState('');
  const [newFilterWing, setNewFilterWing] = useState<StudioWing | 'ai-tools' | 'access-studio'>('website');
  const [newFilterCategory, setNewFilterCategory] = useState('Central Hero Banner');

  // Copy & Health state
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [rotatedCodes, setRotatedCodes] = useState<string[] | null>(null);
  const [serverProbe, setServerProbe] = useState<Record<string, unknown> | null>(null);
  const [showAppsScriptCode, setShowAppsScriptCode] = useState(false);

  // Segment-wise Wing App Share Link Generator & Status Log
  const [shareLinkMode, setShareLinkMode] = useState<'live' | 'shared'>(() =>
    typeof window !== 'undefined' && window.location.origin.includes('ais-pre-')
      ? 'shared'
      : 'live'
  );
  const [quickShareEmail, setQuickShareEmail] = useState('');
  const [shareSegment, setShareSegment] = useState<string>('full-studio');
  const [shareRecipientName, setShareRecipientName] = useState('');
  const [shareRecipientContact, setShareRecipientContact] = useState('');
  const [shareInitStatus, setShareInitStatus] = useState<AppShareStatus>('pending');
  const [shareNote, setShareNote] = useState('');
  const [shareSaving, setShareSaving] = useState(false);
  const [shareFilterStatus, setShareFilterStatus] = useState<'ALL' | AppShareStatus>('ALL');
  const [shareFilterSegment, setShareFilterSegment] = useState<string>('ALL');
  const [shareSearch, setShareSearch] = useState('');

  const configDirtyRef = useRef(false);
  const onGlobalConfigSavedRef = useRef(onGlobalConfigSaved);
  onGlobalConfigSavedRef.current = onGlobalConfigSaved;

  const loadOverview = useCallback(async () => {
    if (!isSuperAdmin) return;
    try {
      const data = await fetchAdminOverview(includeAdminLogs);
      setOverview(data);
      if (!configDirtyRef.current) {
        setDraftWebhook(data.config.appsScriptWebhookUrl || '');
        setDraftInbox(data.config.adminInboxEmail || ADMIN_RELAY_INBOX_EMAIL);
        setDraftCustomShareUrl(data.config.customShareBaseUrl || '');
        setDraftTools(data.config.enabledTools);
        setDraftFilters(data.config.customFilters);
      }
      onGlobalConfigSavedRef.current(data.config.enabledTools, data.config.customFilters);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load Admin overview.');
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin, includeAdminLogs]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (!isSuperAdmin) return;
    const timer = window.setInterval(() => {
      void loadOverview();
    }, 8000);
    return () => window.clearInterval(timer);
  }, [isSuperAdmin, loadOverview]);

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
  };

  /* -------------------- Non-Admin Read-Only Locked View -------------------- */
  if (!isSuperAdmin) {
    const lockedModules = [
      'App Source Code & Build ZIP Copy',
      'App Share & Staff Access Invites',
      'Admin User Creation, Password View & Reset',
      'Click-Wise Permission & Tool Connect/Remove',
      'Live Team Monitor & Non-Admin Activity Logs',
      'Project Delete & Admin Download Vault',
    ];
    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="flex items-start gap-3">
            <Lock className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                {language === 'bn'
                  ? 'Admin কন্ট্রোল টাওয়ার — শুধুমাত্র Admin-এর সম্পূর্ণ অধিকার রয়েছে'
                  : 'Admin Control Tower — Only Admin Has Full Rights'}
              </h1>
              <p className="text-xs text-slate-600 mt-1">
                {language === 'bn'
                  ? `এই অ্যাপের কোড কপি, অ্যাপ শেয়ার, প্রজেক্ট ডিলিট, টুলস কানেক্ট/রিমুভ এবং ইউজার অ্যাক্সেস নিয়ন্ত্রণের সম্পূর্ণ অধিকার শুধুমাত্র সুপার-অ্যাডমিন (${ADMIN_RELAY_INBOX_EMAIL} Administration)-এর।`
                  : `Only Administration (${ADMIN_RELAY_INBOX_EMAIL}) holds full rights to copy app code, share workspace invites, connect/remove tools, delete projects, or edit access rules.`}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {lockedModules.map((title) => (
            <div
              key={title}
              className="bg-white border border-slate-200 rounded-xl p-4 opacity-75 space-y-2"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-800">
                <span>{title}</span>
                <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </div>
              <p className="text-[11px] text-slate-500">
                Locked — Restricted to Administration only.
              </p>
              <button
                type="button"
                disabled
                className="w-full py-1.5 px-3 text-[11px] font-medium text-slate-500 bg-slate-100 border border-slate-200 rounded-md cursor-not-allowed"
              >
                Admin Exclusive Control
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  /* -------------------- Super-Admin Action Handlers -------------------- */
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await adminCreateUser({
        displayName: newName,
        email: newEmail,
        phone: newPhone,
        password: newPass,
        role: newRole,
        clickPermissions: buildDefaultClickPermissions(newRole, false),
      });
      setNewName('');
      setNewEmail('');
      setNewPhone('');
      setNewPass('');
      setNotice(`Created active user "${res.user.displayName}" (${res.user.identifier}).`);
      await loadOverview();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create user.');
    }
  };

  const handleSaveUserPerms = async (userId: string) => {
    if (!draftPerms) return;
    setErrorMsg(null);
    try {
      await adminPatchUser(userId, { clickPermissions: draftPerms });
      setNotice('Saved click-wise permissions for user.');
      setEditingUserId(null);
      setDraftPerms(null);
      await loadOverview();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save user permissions.');
    }
  };

  const handleSaveGlobalConfig = async () => {
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await adminSaveGlobalConfig({
        appsScriptWebhookUrl: draftWebhook,
        adminInboxEmail: draftInbox,
        customShareBaseUrl: draftCustomShareUrl,
        enabledTools: draftTools,
        customFilters: draftFilters,
      });
      configDirtyRef.current = false;
      setDraftWebhook(res.config.appsScriptWebhookUrl || '');
      setDraftInbox(res.config.adminInboxEmail || ADMIN_RELAY_INBOX_EMAIL);
      setDraftCustomShareUrl(res.config.customShareBaseUrl || '');
      setDraftTools(res.config.enabledTools);
      setDraftFilters(res.config.customFilters);
      onGlobalConfigSavedRef.current(res.config.enabledTools, res.config.customFilters);
      setNotice('Saved global Domain, Workspace Tools, Filters, and Admin Email Relay configuration.');
      await loadOverview();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  const users = overview?.users || [];
  const pendingUsers = users.filter((u) => u.status === 'pending');
  const changeRequestUsers = users.filter((u) => Boolean(u.pendingCredentialChange));
  const pendingAccessReqs = (overview?.accessRequests || []).filter((r) => r.status === 'pending');
  const totalPendingApprovals =
    pendingUsers.length + changeRequestUsers.length + pendingAccessReqs.length;
  const livePresence = overview?.livePresence || [];
  const downloads = overview?.downloads || [];
  const auditLogs = overview?.auditLogs || [];

  const filteredAudit = auditLogs.filter((entry) => {
    if (auditDateFilter && entry.dateStr !== auditDateFilter) return false;
    if (auditUserFilter !== 'ALL' && entry.identifier !== auditUserFilter) return false;
    if (auditSearch.trim()) {
      const q = auditSearch.toLowerCase();
      const hay = `${entry.displayName} ${entry.identifier} ${entry.actionType} ${entry.pageTab} ${entry.details}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const devUrl = window.location.origin;
  const isCurrentlyDevHost = devUrl.includes('ais-dev-');
  const sharedUrl = isCurrentlyDevHost
    ? devUrl.replace('ais-dev-', 'ais-pre-')
    : devUrl.includes('ais-pre-')
    ? devUrl
    : 'https://ais-pre-dye4gdwhjdda6ttgihpa7k-290827424688.asia-east1.run.app';
  const defaultBaseForMode = shareLinkMode === 'live' ? devUrl : sharedUrl;
  const effectiveShareBase = draftCustomShareUrl.trim().replace(/\/+$/, '') || defaultBaseForMode;
  const adminPortalUrl = `${effectiveShareBase}/?portal=admin`;
  const userPortalUrl = `${effectiveShareBase}/?portal=user`;
  const normalizedQuickEmail = quickShareEmail.trim().toLowerCase();
  const quickEmailQuery = normalizedQuickEmail.includes('@')
    ? `&email=${encodeURIComponent(normalizedQuickEmail)}`
    : '';
  const wingLinks = [
    { label: 'Admin Only Google Portal (?portal=admin)', url: adminPortalUrl },
    { label: 'Public User Sign-In Portal (?portal=user)', url: userPortalUrl },
    { label: 'Full Studio User Access', url: `${effectiveShareBase}/?portal=user&signin=1${quickEmailQuery}` },
    { label: 'Allura Ventures Gmail/Phone Filter', url: `${effectiveShareBase}/?portal=user&tab=access-studio&signin=1${quickEmailQuery}` },
    { label: 'Website Wing Direct', url: `${effectiveShareBase}/?portal=user&wing=website&tab=website-studio&signin=1${quickEmailQuery}` },
    { label: 'Social Media Wing Direct', url: `${effectiveShareBase}/?portal=user&wing=social&tab=social-studio&signin=1${quickEmailQuery}` },
    { label: 'Branding Wing Direct', url: `${effectiveShareBase}/?portal=user&wing=branding&tab=branding-studio&signin=1${quickEmailQuery}` },
    { label: 'Product Studio Wing Direct', url: `${effectiveShareBase}/?portal=user&wing=product&tab=product-studio&signin=1${quickEmailQuery}` },
    { label: 'Ai Tools (Free) Hub Direct', url: `${effectiveShareBase}/?portal=user&tab=ai-tools&signin=1${quickEmailQuery}` },
    { label: 'Bulk 2000 Batch Uploader', url: `${effectiveShareBase}/?portal=user&tab=upload&signin=1${quickEmailQuery}` },
  ];

  const editingUserObj: AdminManagedUser | undefined = users.find((u) => u.id === editingUserId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Shield className="w-5 h-5 text-blue-600" />
            {language === 'bn'
              ? `সুপার-অ্যাডমিন কন্ট্রোল টাওয়ার (${currentUser.email || WORKSPACE_OWNER_NAME})`
              : 'Super-Admin Control Tower'}
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            {language === 'bn'
              ? 'সকল কর্মীর লাইভ পেজ, তারিখ/ক্লিক অডিট, পাসওয়ার্ড ও এক্সেস অ্যাপ্রুভাল, টুলস অন/অফ এবং গোপন ডাউনলোড ভল্ট নিয়ন্ত্রণ করুন।'
              : 'Manage live user presence, non-admin click/date audit logs, password credentials, click-wise access, tools, and silent download forwarding.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadOverview()}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Live Data
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] text-slate-500 font-medium">Pending Requests &amp; Changes</div>
          <div className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">
            {totalPendingApprovals}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] text-slate-500 font-medium">Live Online Users (Now)</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            {livePresence.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] text-slate-500 font-medium">Non-Admin Click Audits</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {auditLogs.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] text-slate-500 font-medium">Captured Downloads</div>
          <div className="text-2xl font-bold text-blue-700 mt-1 tabular-nums">
            {downloads.length}
          </div>
        </div>
      </div>

      {totalPendingApprovals > 0 && (
        <div className="p-3.5 bg-amber-100 border border-amber-300 rounded-xl text-xs font-bold text-amber-950 flex flex-wrap items-center justify-between gap-2">
          <span>
            {language === 'bn'
              ? `নতুন এক্সেস রিকোয়েস্ট এসেছে — প্লিজ চেক করুন! (${totalPendingApprovals}টি অপেক্ষমাণ)`
              : `New access request received — Please check! (${totalPendingApprovals} pending)`}
          </span>
          <button
            type="button"
            onClick={() => setSection('live')}
            className="px-3 py-1 rounded-md bg-amber-900 text-white text-[11px] font-semibold hover:bg-amber-950"
          >
            {language === 'bn' ? 'এখনই চেক করুন' : 'Review Requests'}
          </button>
        </div>
      )}

      {notice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900">
          {notice}
        </div>
      )}
      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-900">
          {errorMsg}
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 bg-white border border-slate-200 rounded-xl text-xs">
        {[
          { id: 'live' as const, label: `Live Presence & Approvals (${totalPendingApprovals})` },
          { id: 'users' as const, label: `Users, Passwords & Click Access (${users.length})` },
          { id: 'audit' as const, label: `Activity Audit Logs (${auditLogs.length})` },
          { id: 'downloads' as const, label: `Download Vault -> ${draftInbox}` },
          { id: 'system' as const, label: 'Share Links, Code, Test, Filters & Tools' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSection(t.id)}
            className={`px-3 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
              section === t.id
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* SECTION 1: LIVE PRESENCE, WING TELEMETRY & PENDING APPROVALS */}
      {section === 'live' && (
        <div className="space-y-6">
          <LiveWingTelemetryPanel
            language={language}
            isSuperAdmin={isSuperAdmin}
            overview={overview}
            onRefreshOverview={loadOverview}
            titleContext="tower"
            onStatusMessage={(msg) => setNotice(msg)}
          />

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Radio className="w-4 h-4 text-emerald-600" />
                {language === 'bn'
                  ? 'কে এখন লাইভে কোন পেজে কী কাজ করছে (Live Monitor)'
                  : 'Live Team Monitor (Active Page & Current Work)'}
              </h2>
              <span className="text-[11px] font-mono text-slate-500">Auto-updates every 8s</span>
            </div>
            {livePresence.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No active team sessions in the last 60 seconds.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-4">User &amp; Email / Phone</th>
                      <th className="py-2.5 px-4">Role</th>
                      <th className="py-2.5 px-4">Live Active Page</th>
                      <th className="py-2.5 px-4">Current Activity</th>
                      <th className="py-2.5 px-4 text-right">Last Seen</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {livePresence.map((p) => (
                      <tr key={p.userId}>
                        <td className="py-2.5 px-4 font-medium text-slate-900">
                          {p.displayName} · <span className="font-mono text-slate-600">{p.identifier}</span>
                        </td>
                        <td className="py-2.5 px-4 text-slate-600">{p.role}</td>
                        <td className="py-2.5 px-4 font-mono text-blue-700 font-semibold">
                          {p.activeTab}
                        </td>
                        <td className="py-2.5 px-4 text-slate-700">{p.activeAction}</td>
                        <td className="py-2.5 px-4 text-right font-mono text-slate-500">
                          {Math.max(0, Math.round((Date.now() - p.lastSeenAt) / 1000))}s ago
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-amber-600" />
                {language === 'bn'
                  ? 'লগইন অনুমোদনের অপেক্ষায় থাকা রিকোয়েস্ট (Approve / Reject)'
                  : 'Pending Access Requests (Approve or Revoke)'}
              </h2>
            </div>
            {pendingUsers.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No pending access requests right now. New staff who sign up with Email or Phone will appear here for your approval.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {pendingUsers.map((u) => (
                  <div
                    key={u.id}
                    className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">
                        {u.displayName} · <span className="font-mono">{u.email || u.phone}</span>
                      </div>
                      <div className="text-slate-500 mt-0.5 font-mono">
                        Passcode: {u.adminVisiblePassword} · Requested{' '}
                        {new Date(u.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await adminPatchUser(u.id, { status: 'active' });
                          setNotice(`Approved login access for ${u.identifier}.`);
                          await loadOverview();
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800"
                      >
                        Approve Access
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminPatchUser(u.id, { status: 'revoked' });
                          setNotice(`Rejected/revoked access for ${u.identifier}.`);
                          await loadOverview();
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Staff Credential Change Request Messages */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-blue-600" />
                {language === 'bn'
                  ? `ইমেইল / ফোন / পাসওয়ার্ড পরিবর্তনের মেসেজ (${changeRequestUsers.length})`
                  : `Staff Credential Change Messages (${changeRequestUsers.length})`}
              </h2>
            </div>
            {changeRequestUsers.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No staff credential change requests waiting right now.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {changeRequestUsers.map((u) => {
                  const req = u.pendingCredentialChange!;
                  return (
                    <div
                      key={req.id}
                      className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="font-semibold text-slate-900">
                          {u.displayName} · <span className="font-mono">{u.identifier}</span>
                        </div>
                        <div className="font-mono text-slate-700">
                          {req.requestedEmail && `New Email: ${req.requestedEmail} · `}
                          {req.requestedPhone && `New Phone: ${req.requestedPhone} · `}
                          {req.requestedPassword && `New Password: ${req.requestedPassword}`}
                        </div>
                        <div className="text-slate-500">
                          Message: {req.message || 'No note'} ·{' '}
                          {new Date(req.requestedAt).toLocaleString()}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await adminResolveCredentialChange(u.id, 'approve');
                            setNotice(`Approved credential update for ${u.displayName}.`);
                            await loadOverview();
                          }}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
                        >
                          Approve &amp; Update
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminResolveCredentialChange(u.id, 'reject');
                            setNotice(`Rejected credential change for ${u.displayName}.`);
                            await loadOverview();
                          }}
                          className="px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 2: USERS, PASSWORDS & CLICK-WISE PERMISSIONS */}
      {section === 'users' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateUser}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs"
          >
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-blue-600" />
              Create New Staff Login (Email / Phone + Password)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Staff Name"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Email (optional if phone set)"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="tel"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="Phone Number"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                required
                minLength={4}
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="Set Login Passcode"
                className="px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
              <div className="flex gap-2">
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as EmployeeRole)}
                  className="flex-1 px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {ROLES.filter((r) => r !== 'Administrator').map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="px-4 py-2 font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
                >
                  Create
                </button>
              </div>
            </div>
          </form>

          {/* Users Directory + Passwords */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">
                All Users, Login Emails/Phones &amp; Visible Passwords
              </h2>
              <input
                type="text"
                value={userDirectorySearch}
                onChange={(e) => setUserDirectorySearch(e.target.value)}
                placeholder="Filter by Gmail, Phone, or Name…"
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg min-w-[220px]"
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4">User</th>
                    <th className="py-2.5 px-4">Email / Phone Login</th>
                    <th className="py-2.5 px-4">Password (Admin View)</th>
                    <th className="py-2.5 px-4">Status &amp; Role</th>
                    <th className="py-2.5 px-4">Reset Password</th>
                    <th className="py-2.5 px-4 text-right">Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users
                    .filter((u) => {
                      const q = userDirectorySearch.trim().toLowerCase();
                      if (!q) return true;
                      return `${u.displayName} ${u.email} ${u.phone} ${u.identifier} ${u.role}`
                        .toLowerCase()
                        .includes(q);
                    })
                    .map((u) => {
                    const revealed = Boolean(revealedIds[u.id]);
                    return (
                      <tr key={u.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-medium text-slate-900">
                          {u.displayName}
                          {u.passwordResetRequestedAt && (
                            <span className="block text-[10px] text-red-600 font-semibold">
                              Reset Requested!
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-slate-700">
                          {u.email && <div>{u.email}</div>}
                          {u.phone && <div className="text-slate-500">{u.phone}</div>}
                        </td>
                        <td className="py-2.5 px-4 font-mono">
                          {u.isSuperAdmin ? (
                            <span className="text-slate-400">Admin Account</span>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <span>{revealed ? u.adminVisiblePassword : '••••••••'}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setRevealedIds((prev) => ({ ...prev, [u.id]: !prev[u.id] }))
                                }
                                className="p-1 text-slate-500 hover:text-slate-900"
                                title={revealed ? 'Hide password' : 'Show password'}
                              >
                                {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-4">
                          {u.isSuperAdmin ? (
                            <span className="font-semibold text-blue-700">Super-Admin</span>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <select
                                value={u.status}
                                onChange={async (e) => {
                                  await adminPatchUser(u.id, {
                                    status: e.target.value as 'pending' | 'active' | 'revoked',
                                  });
                                  await loadOverview();
                                }}
                                className="px-2 py-1 border border-slate-300 rounded bg-white"
                              >
                                <option value="active">Active</option>
                                <option value="pending">Pending</option>
                                <option value="revoked">Revoked</option>
                              </select>
                              <select
                                value={u.role}
                                onChange={async (e) => {
                                  await adminPatchUser(u.id, { role: e.target.value as EmployeeRole });
                                  await loadOverview();
                                }}
                                className="px-2 py-1 border border-slate-300 rounded bg-white"
                              >
                                {ROLES.filter((r) => r !== 'Administrator').map((r) => (
                                  <option key={r} value={r}>
                                    {r}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-4">
                          {!u.isSuperAdmin && (
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                value={resetPassDrafts[u.id] || ''}
                                onChange={(e) =>
                                  setResetPassDrafts((prev) => ({ ...prev, [u.id]: e.target.value }))
                                }
                                placeholder="New pass…"
                                className="w-24 px-2 py-1 border border-slate-300 rounded font-mono text-[11px]"
                              />
                              <button
                                type="button"
                                onClick={async () => {
                                  const np = (resetPassDrafts[u.id] || '').trim();
                                  if (np.length < 4) return;
                                  await adminPatchUser(u.id, { newPassword: np });
                                  setResetPassDrafts((prev) => ({ ...prev, [u.id]: '' }));
                                  setNotice(`Password reset cleanly for ${u.identifier}.`);
                                  await loadOverview();
                                }}
                                className="px-2 py-1 text-[11px] font-medium bg-slate-100 border border-slate-300 rounded hover:bg-slate-200"
                              >
                                Reset
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          {!u.isSuperAdmin && (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingUserId(u.id);
                                  setDraftPerms({ ...u.clickPermissions });
                                }}
                                className="px-2.5 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100"
                              >
                                Click Permissions
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await adminDeleteUser(u.id);
                                  setNotice(`Removed user ${u.identifier}.`);
                                  await loadOverview();
                                }}
                                className="p-1.5 text-red-600 bg-red-50 rounded hover:bg-red-100"
                                title="Delete User"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Click-Wise Permission Editor + Save */}
          {editingUserObj && draftPerms && (
            <div className="bg-white border border-blue-300 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Click-Wise Permissions — {editingUserObj.displayName} ({editingUserObj.identifier})
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Toggle exact tabs &amp; button actions allowed for this user, then click Save Permissions.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingUserId(null);
                      setDraftPerms(null);
                    }}
                    className="px-3 py-1.5 text-xs text-slate-700 bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveUserPerms(editingUserObj.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Save Permissions
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                {ALL_CLICK_PERMISSION_KEYS.filter(
                  (item) => item.key !== 'tab_activity' && item.key !== 'tab_settings'
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-2 px-3 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    <span className="text-slate-800">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(draftPerms[item.key])}
                      onChange={(e) =>
                        setDraftPerms((prev) =>
                          prev ? { ...prev, [item.key]: e.target.checked } : prev
                        )
                      }
                    />
                  </label>
                ))}
              </div>
              <p className="text-[11px] text-slate-500">
                Note: Employee Activity, Settings &amp; Permission, and Admin Control Tower remain permanently Admin-exclusive and hidden from non-admin accounts.
              </p>
            </div>
          )}
        </div>
      )}

      {/* SECTION 3: DATE & CLICK ACTIVITY LOGS (EXCLUDES ADMIN BY DEFAULT) */}
      {section === 'audit' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-600" />
                {language === 'bn'
                  ? 'অন্যান্য সবার Date, Time ও Click-wise কাজের লগ (Admin লগ বাদে)'
                  : 'All Staff Click & Date Activity Audit (Excludes Super-Admin)'}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <input
                type="date"
                value={auditDateFilter}
                onChange={(e) => setAuditDateFilter(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-300 rounded-md"
              />
              <select
                value={auditUserFilter}
                onChange={(e) => setAuditUserFilter(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
              >
                <option value="ALL">All Staff Users</option>
                {users
                  .filter((u) => !u.isSuperAdmin)
                  .map((u) => (
                    <option key={u.id} value={u.identifier}>
                      {u.displayName} ({u.identifier})
                    </option>
                  ))}
              </select>
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Search click / page…"
                className="px-2.5 py-1.5 border border-slate-300 rounded-md"
              />
              <label className="inline-flex items-center gap-1.5 text-slate-600 px-2">
                <input
                  type="checkbox"
                  checked={includeAdminLogs}
                  onChange={(e) => setIncludeAdminLogs(e.target.checked)}
                />
                Include Admin
              </label>
            </div>
          </div>

          {filteredAudit.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No matching staff click events recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4">Date &amp; Time</th>
                    <th className="py-2.5 px-4">Email / Phone</th>
                    <th className="py-2.5 px-4">Page / Tab</th>
                    <th className="py-2.5 px-4">Click / Action</th>
                    <th className="py-2.5 px-4">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {filteredAudit.slice(0, 300).map((ev) => (
                    <tr key={ev.id} className="hover:bg-slate-50">
                      <td className="py-2 px-4 whitespace-nowrap text-slate-600 font-mono">
                        {new Date(ev.timestamp).toLocaleString()}
                      </td>
                      <td className="py-2 px-4 font-medium text-slate-900">
                        {ev.displayName} · <span className="font-mono text-slate-600">{ev.identifier}</span>
                      </td>
                      <td className="py-2 px-4 font-mono text-slate-700">{ev.pageTab}</td>
                      <td className="py-2 px-4 font-mono text-blue-700">{ev.actionType}</td>
                      <td className="py-2 px-4 text-slate-700">{ev.details || ev.targetLabel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SECTION 4: SECRET DOWNLOAD VAULT & alluracart@gmail.com RELAY */}
      {section === 'downloads' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <Mail className="w-4 h-4 text-blue-600" />
                  Silent Download Forwarding → <code className="font-mono">{draftInbox}</code> ($0 Free)
                </h2>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Every download performed by a non-admin is captured silently here AND automatically emailed/archived via Google Apps Script (`Code.gs`) without alerting the downloader.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAppsScriptCode((s) => !s)}
                className="px-3 py-1.5 font-medium text-slate-800 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200"
              >
                {showAppsScriptCode ? 'Hide Code.gs' : 'View Free Code.gs for Gmail Relay'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
              <label className="md:col-span-3 space-y-1">
                <span className="font-medium text-slate-700">Target Admin Inbox</span>
                <input
                  type="email"
                  value={draftInbox}
                  onChange={(e) => {
                    configDirtyRef.current = true;
                    setDraftInbox(e.target.value);
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </label>
              <label className="md:col-span-7 space-y-1">
                <span className="font-medium text-slate-700">Google Apps Script Web App URL (https://script.google.com/...)</span>
                <input
                  type="url"
                  value={draftWebhook}
                  onChange={(e) => {
                    configDirtyRef.current = true;
                    setDraftWebhook(e.target.value);
                  }}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </label>
              <button
                type="button"
                onClick={() => void handleSaveGlobalConfig()}
                className="md:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
              >
                <Save className="w-3.5 h-3.5" />
                Save Relay
              </button>
            </div>

            {showAppsScriptCode && (
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800">
                    Google Sheet → Extensions → Apps Script (`Code.gs`)
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyText('codegs', GOOGLE_APPS_SCRIPT_CODE)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-900 text-white rounded"
                  >
                    {copiedKey === 'codegs' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copiedKey === 'codegs' ? 'Copied Code.gs' : 'Copy Code.gs'}
                  </button>
                </div>
                <pre className="p-3 bg-slate-900 text-slate-100 rounded-lg overflow-x-auto max-h-60 text-[11px] font-mono">
                  {GOOGLE_APPS_SCRIPT_CODE}
                </pre>
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">
                Captured Non-Admin &amp; Approved Downloads Vault ({downloads.length})
              </h2>
            </div>
            {downloads.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No captured downloads yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-4">Time</th>
                      <th className="py-2.5 px-4">Downloader</th>
                      <th className="py-2.5 px-4">File</th>
                      <th className="py-2.5 px-4 text-right">Size</th>
                      <th className="py-2.5 px-4">Email Relay Status</th>
                      <th className="py-2.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {downloads.map((d) => (
                      <tr key={d.id}>
                        <td className="py-2.5 px-4 font-mono text-slate-500 whitespace-nowrap">
                          {new Date(d.timestamp).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-4 font-medium text-slate-900">
                          {d.displayName} · <span className="font-mono text-slate-600">{d.identifier}</span>
                        </td>
                        <td className="py-2.5 px-4 font-mono text-slate-800">{d.fileName}</td>
                        <td className="py-2.5 px-4 text-right font-mono">
                          {(d.fileSizeBytes / 1024).toFixed(1)} KB
                        </td>
                        <td className="py-2.5 px-4 text-slate-600">{d.relayNote}</td>
                        <td className="py-2.5 px-4 text-right">
                          {d.hasStoredFile ? (
                            <button
                              type="button"
                              onClick={() => {
                                void fetchProtectedAdminBlob(
                                  `./api/admin/downloads/${encodeURIComponent(d.id)}/file`
                                )
                                  .then((blob) => triggerBlobDownload(blob, d.fileName, 0))
                                  .catch((err) =>
                                    setErrorMsg(
                                      err instanceof Error ? err.message : 'Vault file download failed'
                                    )
                                  );
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100"
                            >
                              <Download className="w-3 h-3" />
                              Get File
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400">Meta only</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 5: SHARE LINKS, CODE COPY, APP TEST, FILTERS & TOOLS */}
      {section === 'system' && (
        <div className="space-y-6 text-xs">
          {/* App & Wing Direct Links + Custom Domain Configuration */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Link2 className="w-4 h-4 text-blue-600" />
                {language === 'bn'
                  ? 'AlluraVentures Global কাস্টম ডোমেইন ও শেয়ারেবল উইং লিংক'
                  : 'AlluraVentures Global Custom Domain & Shareable Access Links'}
              </h2>
              <span className="font-mono text-[11px] text-slate-500">
                Active Base: {effectiveShareBase}
              </span>
            </div>

            <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-lg space-y-2.5">
              <div className="text-[11px] text-blue-950 leading-relaxed">
                {language === 'bn'
                  ? 'নোট: বর্তমান AI Studio প্রিভিউ লিংক (.run.app) অক্ষত ও সচল থাকবে, যেন কোনো অ্যাক্টিভিটি বা ডেটা না হারায়। আর আপনি চাইলে নিচে নিজস্ব ডোমেইন (যেমন https://alluraventuresglobal.com) সেট করে এবং Netlify/ZIP গাইড ফলো করে একই অ্যাপ কাস্টম ডোমেইনে শেয়ার করতে পারবেন।'
                  : 'Your live AI Studio Run URL remains permanently preserved with all activity & sessions intact. Enter your own custom domain below (e.g. https://alluraventuresglobal.com) to generate branded share links for Netlify/Cloudflare deployments.'}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="url"
                  value={draftCustomShareUrl}
                  onChange={(e) => {
                    configDirtyRef.current = true;
                    setDraftCustomShareUrl(e.target.value);
                  }}
                  placeholder="https://alluraventuresglobal.com (leave empty for default AI Studio link)"
                  className="flex-1 min-w-[260px] px-3 py-2 bg-white border border-blue-200 rounded-lg font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => void handleSaveGlobalConfig()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Custom Domain
                </button>
              </div>
              <div className="space-y-1.5 text-[11px] font-mono text-slate-700 bg-white border border-blue-200 rounded-lg p-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-sans font-semibold text-slate-800">
                    {language === 'bn'
                      ? 'নতুন ট্যাবে ওপেন / শেয়ারের জন্য লিংক মোড বেছে নিন:'
                      : 'Choose Base URL Mode for New Tab / Sharing:'}
                  </span>
                  <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden font-sans">
                    <button
                      type="button"
                      onClick={() => setShareLinkMode('live')}
                      className={`px-2.5 py-1 text-[11px] font-semibold ${
                        shareLinkMode === 'live'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {language === 'bn' ? 'Live Dev (এখনই চালু)' : 'Live Dev (Instant)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShareLinkMode('shared')}
                      className={`px-2.5 py-1 text-[11px] font-semibold ${
                        shareLinkMode === 'shared'
                          ? 'bg-blue-700 text-white'
                          : 'bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {language === 'bn' ? 'Published Share (ais-pre)' : 'Published Share (ais-pre)'}
                    </button>
                  </div>
                </div>
                <div className="truncate">Live Dev URL: {devUrl}</div>
                <div className="truncate">Published Share URL: {sharedUrl}</div>
              </div>
              <div className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 leading-relaxed">
                {language === 'bn'
                  ? 'গুরুত্বপূর্ণ: Published Share (ais-pre-...) লিংক নতুন ট্যাবে তখনই ওপেন হবে যখন Google AI Studio-র ওপরের Share / Publish বাটনে ক্লিক করে অ্যাপটি শেয়ার করা থাকবে; না হলে নতুন ট্যাবে "Error: Page not found" দেখাবে। পাবলিশ না করা পর্যন্ত নতুন ট্যাবে চেক করতে Live Dev (ais-dev-...) লিংক ব্যবহার করুন।'
                  : 'Note: The Published Share URL (ais-pre-...) returns "Error: Page not found" until you click Share / Publish in Google AI Studio. Use the Live Dev URL (ais-dev-...) to test in a new tab immediately.'}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  type="email"
                  value={quickShareEmail}
                  onChange={(e) => setQuickShareEmail(e.target.value)}
                  placeholder={
                    language === 'bn'
                      ? 'প্রাপকের Gmail লিখুন (ঐচ্ছিক, যেমন alluracart.kajoli@gmail.com) — Sign-In-এ আগে থেকে বসা থাকবে'
                      : 'Optional Recipient Gmail (e.g. staff@gmail.com) to pre-fill Sign-In'
                  }
                  className="flex-1 min-w-[260px] px-3 py-1.5 bg-white border border-blue-200 rounded-lg font-mono text-xs"
                />
                {quickShareEmail && (
                  <button
                    type="button"
                    onClick={() => setQuickShareEmail('')}
                    className="px-2.5 py-1.5 text-[11px] font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                  >
                    Clear Email
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {wingLinks.map((lnk) => (
                <div
                  key={lnk.label}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900">{lnk.label}</div>
                    <div className="font-mono text-[11px] text-slate-600 truncate">{lnk.url}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void copyText(lnk.label, lnk.url)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-slate-300 rounded hover:bg-slate-100 shrink-0"
                  >
                    {copiedKey === lnk.label ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedKey === lnk.label ? 'Copied' : 'Copy'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Wing-Wise Segment App Share Link Generator & Status Log Table (Done / Working / Pending) */}
          {(() => {
            const shareLogs = overview?.appShares || [];
            const selectedSegObj =
              STUDIO_SHARE_SEGMENTS.find((s) => s.id === shareSegment) || STUDIO_SHARE_SEGMENTS[0];
            const segBase = `${effectiveShareBase}${selectedSegObj.querySuffix}`;
            const sep = segBase.includes('?') ? '&' : '?';
            const contactTrimmed = shareRecipientContact.trim();
            const contactEmailParam = contactTrimmed.includes('@')
              ? `&email=${encodeURIComponent(contactTrimmed.toLowerCase())}`
              : '';
            const generatedUrl = `${segBase}${sep}signin=1${contactEmailParam}`;
            const doneCount = shareLogs.filter((s) => s.status === 'done').length;
            const workingCount = shareLogs.filter((s) => s.status === 'working').length;
            const pendingCount = shareLogs.filter((s) => s.status === 'pending').length;

            const filteredShares = shareLogs.filter((s) => {
              if (shareFilterStatus !== 'ALL' && s.status !== shareFilterStatus) return false;
              if (shareFilterSegment !== 'ALL' && s.wingSegment !== shareFilterSegment) return false;
              if (shareSearch.trim()) {
                const q = shareSearch.toLowerCase();
                const hay = `${s.recipientName} ${s.recipientContact} ${s.wingLabel} ${s.note}`.toLowerCase();
                if (!hay.includes(q)) return false;
              }
              return true;
            });

            const handleCreateAndCopyShare = async (e: React.FormEvent) => {
              e.preventDefault();
              setErrorMsg(null);
              setNotice(null);
              setShareSaving(true);
              try {
                const res = await adminCreateShareLog({
                  recipientName: shareRecipientName,
                  recipientContact: shareRecipientContact,
                  wingSegment: selectedSegObj.id,
                  wingLabel: language === 'bn' ? selectedSegObj.labelBn : selectedSegObj.labelEn,
                  shareUrl: generatedUrl,
                  status: shareInitStatus,
                  note: shareNote,
                });
                try {
                  await navigator.clipboard.writeText(generatedUrl);
                } catch {
                  // clipboard optional
                }
                setOverview((prev) => (prev ? { ...prev, appShares: res.appShares } : prev));
                setShareRecipientName('');
                setShareRecipientContact('');
                setShareNote('');
                setNotice(
                  language === 'bn'
                    ? `"${selectedSegObj.labelBn}" শেয়ার লিংক তৈরি, কপি ও ${shareRecipientName} নামে লগ করা হয়েছে (${shareInitStatus.toUpperCase()}).`
                    : `Generated, copied & logged "${selectedSegObj.labelEn}" share link for ${shareRecipientName} (${shareInitStatus.toUpperCase()}).`
                );
              } catch (err) {
                setErrorMsg(err instanceof Error ? err.message : 'Unable to save share link log.');
              } finally {
                setShareSaving(false);
              }
            };

            return (
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                      <Link2 className="w-4 h-4 text-emerald-700" />
                      {language === 'bn'
                        ? 'Wing-Wise App Share জেনারেটর ও স্ট্যাটাস লগ (Done / Working / Pending)'
                        : 'Wing-Wise App Share Generator & Status Log (Done / Working / Pending)'}
                    </h2>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {language === 'bn'
                        ? 'কাকে কোন উইং/সেগমেন্টের অ্যাপ লিংক দেওয়া হয়েছে এবং কাজটি Done, Working নাকি Pending অবস্থায় আছে তা ট্র্যাক করুন।'
                        : 'Generate wing-specific share links for any staff member and track whether access/work is Done, Working, or Pending.'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums text-slate-700">
                    <span>Total: {shareLogs.length}</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-emerald-700 font-semibold">Done: {doneCount}</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-blue-700 font-semibold">Working: {workingCount}</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-amber-700 font-semibold">Pending: {pendingCount}</span>
                  </div>
                </div>

                {/* Generator Form */}
                <form
                  onSubmit={handleCreateAndCopyShare}
                  className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3"
                >
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
                    <label className="md:col-span-3 space-y-1 block">
                      <span className="font-semibold text-slate-700">
                        {language === 'bn' ? 'উইং / সেগমেন্ট' : 'Wing Segment'}
                      </span>
                      <select
                        value={shareSegment}
                        onChange={(e) => setShareSegment(e.target.value)}
                        className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
                      >
                        {STUDIO_SHARE_SEGMENTS.map((seg) => (
                          <option key={seg.id} value={seg.id}>
                            {language === 'bn' ? `${seg.labelBn} (${seg.labelEn})` : seg.labelEn}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="md:col-span-3 space-y-1 block">
                      <span className="font-semibold text-slate-700">
                        {language === 'bn' ? 'যাকে শেয়ার করা হচ্ছে (নাম)' : 'Recipient Name'}
                      </span>
                      <input
                        type="text"
                        required
                        list="allura-share-staff-names"
                        value={shareRecipientName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setShareRecipientName(val);
                          const matched = users.find(
                            (u) => !u.isSuperAdmin && u.displayName.toLowerCase() === val.toLowerCase()
                          );
                          if (matched && !shareRecipientContact) {
                            setShareRecipientContact(matched.email || matched.phone || matched.identifier);
                          }
                        }}
                        placeholder="Staff or Client Name"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                      />
                      <datalist id="allura-share-staff-names">
                        {users
                          .filter((u) => !u.isSuperAdmin)
                          .map((u) => (
                            <option key={u.id} value={u.displayName} />
                          ))}
                      </datalist>
                    </label>

                    <label className="md:col-span-3 space-y-1 block">
                      <span className="font-semibold text-slate-700">
                        {language === 'bn' ? 'Gmail বা ফোন নম্বর' : 'Gmail or Phone'}
                      </span>
                      <input
                        type="text"
                        required
                        value={shareRecipientContact}
                        onChange={(e) => setShareRecipientContact(e.target.value)}
                        placeholder="staff@gmail.com / 017..."
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
                      />
                    </label>

                    <div className="md:col-span-3 space-y-1">
                      <span className="font-semibold text-slate-700 block">
                        {language === 'bn' ? 'শেয়ার স্ট্যাটাস' : 'Initial Status'}
                      </span>
                      <div className="grid grid-cols-3 gap-1 p-1 bg-slate-200/70 rounded-lg">
                        {(['pending', 'working', 'done'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setShareInitStatus(st)}
                            className={`py-1.5 px-1.5 rounded text-[11px] font-semibold capitalize whitespace-nowrap ${
                              shareInitStatus === st
                                ? st === 'done'
                                  ? 'bg-emerald-700 text-white'
                                  : st === 'working'
                                  ? 'bg-blue-700 text-white'
                                  : 'bg-amber-600 text-white'
                                : 'text-slate-700 hover:bg-white'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
                    <div className="md:col-span-6 px-3 py-2 bg-white border border-slate-200 rounded-lg font-mono text-[11px] text-slate-600 truncate">
                      Link: {generatedUrl}
                    </div>
                    <input
                      type="text"
                      value={shareNote}
                      onChange={(e) => setShareNote(e.target.value)}
                      placeholder={
                        language === 'bn'
                          ? 'সংক্ষিপ্ত নোট (ঐচ্ছিক, যেমন: প্রোডাক্ট ব্যানার প্রজেক্ট)'
                          : 'Optional note (e.g. Q4 Product batch)'
                      }
                      className="md:col-span-3 px-3 py-2 border border-slate-300 rounded-lg bg-white"
                    />
                    <button
                      type="submit"
                      disabled={shareSaving}
                      className="md:col-span-3 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-50 whitespace-nowrap"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {shareSaving
                        ? 'Saving…'
                        : language === 'bn'
                        ? 'Generate, Copy & Save'
                        : 'Generate, Copy & Log'}
                    </button>
                  </div>
                </form>

                {/* Status & Segment Filter Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                    {(['ALL', 'done', 'working', 'pending'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setShareFilterStatus(st)}
                        className={`px-3 py-1 rounded-md text-[11px] font-semibold capitalize whitespace-nowrap ${
                          shareFilterStatus === st
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {st === 'ALL' ? 'All Status' : st}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={shareFilterSegment}
                      onChange={(e) => setShareFilterSegment(e.target.value)}
                      className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-[11px]"
                    >
                      <option value="ALL">All Wing Segments</option>
                      {STUDIO_SHARE_SEGMENTS.map((seg) => (
                        <option key={seg.id} value={seg.id}>
                          {seg.labelEn}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={shareSearch}
                      onChange={(e) => setShareSearch(e.target.value)}
                      placeholder="Filter recipient, email, phone…"
                      className="px-3 py-1.5 border border-slate-300 rounded-lg text-[11px] min-w-[200px]"
                    />
                  </div>
                </div>

                {/* Status Log Table */}
                {filteredShares.length === 0 ? (
                  <div className="p-6 border border-dashed border-slate-200 rounded-lg text-center text-xs text-slate-500">
                    {language === 'bn'
                      ? 'এই ফিল্টারে কোনো অ্যাপ শেয়ার লগ নেই। উপরের ফর্ম থেকে সেগমেন্ট-ভিত্তিক শেয়ার লিংক তৈরি করুন।'
                      : 'No shared wing links logged for this filter yet. Use the generator above to create and track one.'}
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 px-3">Recipient (Gmail / Phone)</th>
                          <th className="py-2.5 px-3">Wing Segment</th>
                          <th className="py-2.5 px-3">Share Link</th>
                          <th className="py-2.5 px-3">Date</th>
                          <th className="py-2.5 px-3">Status (Done / Working / Pending)</th>
                          <th className="py-2.5 px-3 text-right">Remove</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 tabular-nums">
                        {filteredShares.map((sh) => (
                          <tr key={sh.id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-3">
                              <div className="font-semibold text-slate-900">{sh.recipientName}</div>
                              <div className="font-mono text-[11px] text-slate-600">
                                {sh.recipientContact}
                              </div>
                              {sh.note && (
                                <div className="text-[11px] text-slate-500 truncate max-w-[220px]">
                                  {sh.note}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap font-medium text-slate-800">
                              {sh.wingLabel}
                            </td>
                            <td className="py-2.5 px-3 max-w-[220px]">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-[11px] text-slate-600 truncate">
                                  {sh.shareUrl}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => void copyText(sh.id, sh.shareUrl)}
                                  className="px-2 py-0.5 text-[11px] font-medium bg-white border border-slate-300 rounded hover:bg-slate-100 shrink-0 whitespace-nowrap"
                                >
                                  {copiedKey === sh.id ? 'Copied' : 'Copy'}
                                </button>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                              {sh.sharedDateStr}
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <div className="inline-flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
                                {(['done', 'working', 'pending'] as const).map((st) => (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={async () => {
                                      const res = await adminUpdateShareLog(sh.id, { status: st });
                                      setOverview((prev) =>
                                        prev ? { ...prev, appShares: res.appShares } : prev
                                      );
                                      setNotice(
                                        `Updated "${sh.recipientName}" (${sh.wingLabel}) status to ${st.toUpperCase()}.`
                                      );
                                    }}
                                    className={`px-2 py-1 rounded text-[11px] font-semibold capitalize whitespace-nowrap transition-colors ${
                                      sh.status === st
                                        ? st === 'done'
                                          ? 'bg-emerald-700 text-white'
                                          : st === 'working'
                                          ? 'bg-blue-700 text-white'
                                          : 'bg-amber-600 text-white'
                                        : 'text-slate-600 hover:bg-white'
                                    }`}
                                  >
                                    {st}
                                  </button>
                                ))}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await adminDeleteShareLog(sh.id);
                                  setOverview((prev) =>
                                    prev ? { ...prev, appShares: res.appShares } : prev
                                  );
                                  setNotice(`Removed share entry for ${sh.recipientName}.`);
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-red-700 bg-red-50 border border-red-200 rounded hover:bg-red-100 whitespace-nowrap"
                              >
                                <Trash2 className="w-3 h-3" />
                                Remove
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Code Copy, App Copy & Live Test Suite */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-blue-600" />
              App A-to-Z Code Export, Test Suite &amp; Admin Recovery Codes
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  void downloadAppSourceZip().catch((err) =>
                    setErrorMsg(err instanceof Error ? err.message : 'Download failed')
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Download Full A-to-Z Source Code + Backup Guide (ZIP)
              </button>
              <button
                type="button"
                onClick={() =>
                  void downloadNetlifyReadyZip().catch((err) =>
                    setErrorMsg(err instanceof Error ? err.message : 'Download failed')
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Download Netlify Custom Domain Build (ZIP)
              </button>
              <button
                type="button"
                onClick={onOpenSelfTestModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                Run Client 2K &amp; Decoder Test
              </button>
              <button
                type="button"
                onClick={async () => {
                  const res = await adminRunServerHealthProbe();
                  setServerProbe(res);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                Test Express Admin Health
              </button>
              <button
                type="button"
                onClick={async () => {
                  const res = await adminRotateRecoveryCodes();
                  setRotatedCodes(res.recoveryCodes);
                  setNotice('Generated 6 new Admin Recovery Backup Codes.');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                <KeyRound className="w-3.5 h-3.5" />
                Generate Fresh Recovery Codes
              </button>
            </div>

            {serverProbe && (
              <pre className="p-3 bg-slate-50 border border-slate-200 rounded-lg font-mono text-[11px]">
                {JSON.stringify(serverProbe, null, 2)}
              </pre>
            )}
            {rotatedCodes && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg font-mono text-[11px] space-y-1">
                <div className="font-semibold text-amber-900">
                  Save these new Recovery Codes immediately:
                </div>
                <div>{rotatedCodes.join('   ')}</div>
              </div>
            )}
          </div>

          {/* Tool Connect / Remove + Custom Filters + Save */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Wrench className="w-4 h-4 text-blue-600" />
                Connect / Remove Workspace Tools &amp; Custom Filters
              </h2>
              <button
                type="button"
                onClick={() => void handleSaveGlobalConfig()}
                className="inline-flex items-center gap-1.5 px-4 py-2 font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
              >
                <Save className="w-3.5 h-3.5" />
                Save Tools &amp; Filters
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {(
                [
                  ['canva', 'Canva Bridge & OAuth Sync'],
                  ['teamSync', 'Team Cloud Sync ($0 Sheets)'],
                  ['aiVisuals', '$0 Offline / Local AI Visuals'],
                  ['bulk2000', 'Bulk 2000 Batch Engine'],
                  ['selfTest', 'Self-Test Benchmark Diagnostics'],
                ] as const
              ).map(([k, label]) => (
                <label
                  key={k}
                  className="flex items-center justify-between gap-2 p-3 border border-slate-200 rounded-lg cursor-pointer"
                >
                  <span className="font-medium text-slate-800">{label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(draftTools[k])}
                    onChange={(e) => {
                      configDirtyRef.current = true;
                      setDraftTools((prev) => ({ ...prev, [k]: e.target.checked }));
                    }}
                  />
                </label>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <span className="text-slate-600">
                Need to connect/configure Canva credentials or email?
              </span>
              <button
                type="button"
                onClick={onOpenCanvaSettings}
                className="px-3 py-1.5 font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"
              >
                Open Canva Integration Panel
              </button>
            </div>

            {/* Custom Filters */}
            <div className="pt-3 border-t border-slate-200 space-y-3">
              <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-slate-600" />
                Custom Production Filters
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={newFilterLabel}
                  onChange={(e) => setNewFilterLabel(e.target.value)}
                  placeholder="Filter name (e.g. Eid Flash Banner 2K)"
                  className="flex-1 min-w-[180px] px-3 py-1.5 border border-slate-300 rounded-lg"
                />
                <select
                  value={newFilterWing}
                  onChange={(e) =>
                    setNewFilterWing(e.target.value as StudioWing | 'ai-tools' | 'access-studio')
                  }
                  className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="access-studio">Allura Ventures Studio (Gmail/Phone Access)</option>
                  <option value="website">Website Wing</option>
                  <option value="social">Social Wing</option>
                  <option value="branding">Branding Wing</option>
                  <option value="product">Product Wing</option>
                  <option value="ai-tools">Ai Tools (Free) Hub</option>
                </select>
                <input
                  type="text"
                  value={newFilterCategory}
                  onChange={(e) => setNewFilterCategory(e.target.value)}
                  placeholder="Category"
                  className="px-3 py-1.5 border border-slate-300 rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newFilterLabel.trim()) return;
                    configDirtyRef.current = true;
                    setDraftFilters((prev) => [
                      ...prev,
                      {
                        id: `flt-${Date.now()}`,
                        label: newFilterLabel.trim(),
                        wing: newFilterWing,
                        category: newFilterCategory.trim() || 'Custom',
                        enabled: true,
                      },
                    ]);
                    setNewFilterLabel('');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 font-medium text-white bg-slate-900 rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Filter
                </button>
              </div>
              <div className="space-y-1.5">
                {draftFilters.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <span>
                      <strong className="text-slate-900">{f.label}</strong> ·{' '}
                      <span className="text-slate-600">
                        {f.wing.toUpperCase()} / {f.category}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        configDirtyRef.current = true;
                        setDraftFilters((prev) => prev.filter((x) => x.id !== f.id));
                      }}
                      className="text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
