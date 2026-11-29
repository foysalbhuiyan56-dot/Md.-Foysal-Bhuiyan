import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileArchive,
  Filter,
  Globe,
  History,
  KeyRound,
  Layers,
  Lock,
  Mail,
  Package,
  Palette,
  Phone,
  RefreshCw,
  Save,
  Search,
  Settings,
  Share2,
  Shield,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Wand2,
  XCircle,
} from 'lucide-react';
import { AI_TOOLS_CATALOG } from '../data/aiToolsCatalog';
import {
  ALL_ACCESS_STAFF_PERMISSION_KEYS,
  ADMIN_RELAY_INBOX_EMAIL,
  AccessFilterIdentityScope,
  AccessFilterRecord,
  AccessFilterScope,
  AccessFilterStatus,
  ClickPermissionKey,
  STUDIO_WING_PERMISSION_CATALOG,
  SafeAuthUser,
  WORKSPACE_OWNER_NAME,
  WingAccessRequest,
} from '../types/admin';
import { EmployeeRole, NavigationTab, UILanguage } from '../types/studio';
import {
  AdminOverviewResponse,
  adminCreateUser,
  adminPatchAccessFilter,
  adminPatchUser,
  adminRemoveAccessFilter,
  adminResolveCredentialChange,
  adminResolveWingAccessRequest,
  adminSaveAccessFilter,
  adminSetUserWingAccess,
  bindAllAiToolsToMyAccount,
  fetchAdminOverview,
  fetchMyAccessRequests,
} from '../utils/adminAuthClient';
import { downloadAppSourceZip, downloadNetlifyReadyZip } from '../utils/exporter';
import { getTabWingTheme } from '../utils/wingThemes';

interface GmailPhoneAccessFilterViewProps {
  language: UILanguage;
  currentUser: SafeAuthUser;
  isSuperAdmin: boolean;
  accessFilters: AccessFilterRecord[];
  onAccessFiltersChange: (filters: AccessFilterRecord[]) => void;
  isTabAllowed: (tab: NavigationTab) => boolean;
  onUserUpdated: (updated: SafeAuthUser) => void;
  onNavigate: (tab: NavigationTab, source?: string) => void;
  onOpenAccountModal: (prefill?: {
    wing: string;
    permissionKey?: ClickPermissionKey | null;
    targetLabel: string;
  }) => void;
}

type WorkIdentityFilter = 'all' | 'gmail' | 'phone';
type ModuleCategoryFilter = 'all' | 'wings' | 'production' | 'ai-tools' | 'admin';

const ROLES: EmployeeRole[] = ['Designer', 'Editor', 'Reviewer', 'Approver', 'Viewer'];

export const GmailPhoneAccessFilterView: React.FC<GmailPhoneAccessFilterViewProps> = ({
  language,
  currentUser,
  isSuperAdmin,
  accessFilters,
  onAccessFiltersChange,
  isTabAllowed,
  onUserUpdated,
  onNavigate,
  onOpenAccountModal,
}) => {
  const [identityMode, setIdentityMode] = useState<WorkIdentityFilter>('all');
  const [moduleCategory, setModuleCategory] = useState<ModuleCategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState<'ALL' | 'active' | 'pending' | 'revoked'>('ALL');

  const [selectedWorkHandle, setSelectedWorkHandle] = useState<string>(
    currentUser.email || currentUser.phone || currentUser.identifier
  );
  const [syncingAiTools, setSyncingAiTools] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Non-admin own request state
  const [myRequests, setMyRequests] = useState<WingAccessRequest[]>([]);

  // Admin-only live directory & filter builder state
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loadingAdmin, setLoadingAdmin] = useState(isSuperAdmin);
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);

  // Quick Create Staff User
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPass, setNewPass] = useState('');
  const [newRole, setNewRole] = useState<EmployeeRole>('Editor');

  // Access Filter Builder (Admin-Only Editable)
  const [editingFilterId, setEditingFilterId] = useState<string | null>(null);
  const [filterName, setFilterName] = useState('');
  const [filterIdentityScope, setFilterIdentityScope] = useState<AccessFilterIdentityScope>('all');
  const [filterAccessScope, setFilterAccessScope] = useState<AccessFilterScope>('wing-wise');
  const [filterSelectedPerms, setFilterSelectedPerms] = useState<ClickPermissionKey[]>([
    'tab_wing_website',
    'tab_wing_social',
    'tab_wing_branding',
    'tab_wing_product',
  ]);
  const [filterTargetUserIds, setFilterTargetUserIds] = useState<string[]>([]);
  const [filterStatus, setFilterStatus] = useState<AccessFilterStatus>('access_given');
  const [savingFilter, setSavingFilter] = useState(false);

  const loadAdminData = useCallback(async () => {
    if (!isSuperAdmin) return;
    try {
      const data = await fetchAdminOverview(false);
      setOverview(data);
      if (Array.isArray(data.accessFilters)) {
        onAccessFiltersChange(data.accessFilters);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load access directory.');
    } finally {
      setLoadingAdmin(false);
    }
  }, [isSuperAdmin, onAccessFiltersChange]);

  useEffect(() => {
    if (isSuperAdmin) {
      void loadAdminData();
    } else {
      void fetchMyAccessRequests()
        .then((res) => setMyRequests(res.requests || []))
        .catch(() => {});
    }
  }, [isSuperAdmin, loadAdminData]);

  const workspaceModules = useMemo(() => {
    const base: Array<{
      tab: NavigationTab;
      cat: 'wings' | 'production' | 'ai-tools' | 'admin';
      icon: typeof Globe;
      titleEn: string;
      titleBn: string;
      descEn: string;
      descBn: string;
      permKey?: ClickPermissionKey;
    }> = [
      {
        tab: 'website-studio',
        cat: 'wings',
        icon: Globe,
        titleEn: 'Website Design Studio Wing',
        titleBn: 'ওয়েবসাইট ডিজাইন স্টুডিও উইং',
        descEn: '600 banners & ecommerce hero layouts ready via Gmail/Phone session.',
        descBn: '৬০০+ ওয়েবসাইট ব্যানার ও হিরো ডিজাইন — Gmail/ফোন সেশনে কাজ করুন।',
        permKey: 'tab_wing_website',
      },
      {
        tab: 'social-studio',
        cat: 'wings',
        icon: Share2,
        titleEn: 'Social Media Studio Wing',
        titleBn: 'সোশ্যাল মিডিয়া স্টুডিও উইং',
        descEn: 'Facebook, Instagram, Reels, LinkedIn & YouTube sizes.',
        descBn: 'ফেসবুক, ইনস্টাগ্রাম, রিলস ও ইউটিউব কভার ডিজাইন।',
        permKey: 'tab_wing_social',
      },
      {
        tab: 'branding-studio',
        cat: 'wings',
        icon: Briefcase,
        titleEn: 'Branding & Corporate Wing',
        titleBn: 'ব্র্যান্ডিং ও কর্পোরেট উইং',
        descEn: 'Logos, Packaging, Labels & Brand Guidelines.',
        descBn: 'লোগো, প্যাকেজিং, লেবেল ও ব্র্যান্ড গাইডলাইন।',
        permKey: 'tab_wing_branding',
      },
      {
        tab: 'product-studio',
        cat: 'wings',
        icon: Package,
        titleEn: 'Product Image Studio Wing',
        titleBn: 'প্রোডাক্ট ইমেজ স্টুডিও উইং',
        descEn: 'Marketplace cutouts, feature graphics & comparison cards.',
        descBn: 'প্রোডাক্ট ফিচার, ব্যাকগ্রাউন্ড ও ক্যাটালগ ইমেজ।',
        permKey: 'tab_wing_product',
      },
      {
        tab: 'ai-tools',
        cat: 'ai-tools',
        icon: Wand2,
        titleEn: `Ai Tools (Free) Hub · ${AI_TOOLS_CATALOG.length} Tools`,
        titleBn: `ফ্রি AI টুলস হাব (${AI_TOOLS_CATALOG.length}টি টুল)`,
        descEn: `Run ${AI_TOOLS_CATALOG.length} free AI design, video & watermark utilities via your Gmail/Phone (optional).`,
        descBn: `আপনার মেইল থেকে ব্যবহারযোগ্য ${AI_TOOLS_CATALOG.length}টি ঐচ্ছিক ফ্রি AI ও ওয়াটারমার্ক টুল।`,
      },
      {
        tab: 'bulk-generator',
        cat: 'production',
        icon: Sparkles,
        titleEn: 'Bulk Design Generator (2000)',
        titleBn: 'বাল্ক ডিজাইন জেনারেটর (২০০০)',
        descEn: 'Multi-category batch variant generation across all wings.',
        descBn: 'মাল্টি-ক্যাটাগরি ও রেসপন্সিভ ডিজাইন জেনারেশন।',
        permKey: 'tab_bulk',
      },
      {
        tab: 'studio',
        cat: 'production',
        icon: Layers,
        titleEn: 'Custom Design Editor',
        titleBn: 'কাস্টম ডিজাইন এডিটর',
        descEn: 'Layer canvas editor, safe zones, custom copy & layout adjustments.',
        descBn: 'লেয়ার ক্যানভাস এডিটর ও কাস্টম ডিজাইন তৈরি।',
        permKey: 'tab_studio',
      },
      {
        tab: 'upload',
        cat: 'production',
        icon: Upload,
        titleEn: 'File Upload & Batch Engine',
        titleBn: 'ফাইল আপলোড ও ব্যাচ ইঞ্জিন',
        descEn: 'Drop product batches or ZIP files up to 2,000 items.',
        descBn: 'একসাথে ২,০০০ প্রোডাক্ট ছবি ও ফাইল ইনপুট দিন।',
        permKey: 'tab_upload',
      },
      {
        tab: 'presets',
        cat: 'production',
        icon: Sliders,
        titleEn: 'Custom Dimensions & Processing',
        titleBn: 'কাস্টম মাপ ও প্রসেসিং ইঞ্জিন',
        descEn: 'Width × Height presets, 1K/2K/4K sizing & 17+ PDF suites.',
        descBn: 'কাস্টম মাপ, DPI এবং মাল্টি-প্ল্যাটফর্ম আউটপুট সেটিংস।',
        permKey: 'tab_processing',
      },
      {
        tab: 'templates',
        cat: 'wings',
        icon: Layers,
        titleEn: 'Template Library',
        titleBn: 'টেমপ্লেট লাইব্রেরি',
        descEn: '900+ categorized studio templates ready for quick batch output.',
        descBn: '৯০০+ ক্যাটাগরি ভিত্তিক ডিজাইন টেমপ্লেট।',
        permKey: 'tab_templates',
      },
      {
        tab: 'backgrounds',
        cat: 'wings',
        icon: Palette,
        titleEn: 'Background Library',
        titleBn: 'ব্যাকগ্রাউন্ড লাইব্রেরি',
        descEn: 'Curated gradient, pattern & backdrop presets for product scenes.',
        descBn: 'কাস্টম ব্যাকগ্রাউন্ড ও গ্রেডিয়েন্ট প্রিসেট।',
        permKey: 'tab_backgrounds',
      },
      {
        tab: 'brands',
        cat: 'wings',
        icon: Briefcase,
        titleEn: 'Brand Assets',
        titleBn: 'ব্র্যান্ড অ্যাসেট',
        descEn: 'Logos, brand colors & typography profiles.',
        descBn: 'ব্র্যান্ড লোগো, কালার ও প্রোফাইল ম্যানেজার।',
        permKey: 'tab_brands',
      },
      {
        tab: 'qc',
        cat: 'production',
        icon: ShieldCheck,
        titleEn: 'Quality Checker (QC)',
        titleBn: 'কোয়ালিটি চেকার (QC)',
        descEn: 'Automated resolution, sharp focus & safe-margin validation.',
        descBn: 'অটোমেটেড ইমেজ কোয়ালিটি ও সেফ-জোন চেকিং।',
        permKey: 'tab_qc',
      },
      {
        tab: 'approvals',
        cat: 'production',
        icon: UserCheck,
        titleEn: 'Design Approvals',
        titleBn: 'ডিজাইন অ্যাপ্রুভাল',
        descEn: '7-stage lifecycle tracking & version sign-off workflow.',
        descBn: 'ডিজাইন রিভিউ, ভার্সন ও অনুমোদন প্রবাহ।',
        permKey: 'tab_approval',
      },
      {
        tab: 'export',
        cat: 'production',
        icon: FileArchive,
        titleEn: 'Download Center & PC Export',
        titleBn: 'ডাউনলোড সেন্টার ও এক্সপোর্ট',
        descEn: 'Export processed deliverables & ZIP packs (permission-controlled).',
        descBn: 'প্রসেসড ফাইল ও ZIP ডাউনলোড করুন (অনুমতি সাপেক্ষ)।',
        permKey: 'tab_export',
      },
      {
        tab: 'projects',
        cat: 'production',
        icon: Briefcase,
        titleEn: 'Projects Management',
        titleBn: 'প্রজেক্ট ম্যানেজমেন্ট',
        descEn: 'Organize multi-wing project campaigns & saved snapshots.',
        descBn: 'মাল্টি-উইং প্রজেক্ট ও ব্যাকআপ সংরক্ষণ।',
        permKey: 'tab_projects',
      },
      {
        tab: 'history',
        cat: 'production',
        icon: History,
        titleEn: 'Processing History',
        titleBn: 'প্রসেসিং হিস্ট্রি',
        descEn: 'Review completed batch job outputs & metrics.',
        descBn: 'সম্পন্ন ব্যাচ জব ও ফলাফলের বিবরণ।',
        permKey: 'tab_history',
      },
    ];

    if (isSuperAdmin) {
      base.push(
        {
          tab: 'admin-control',
          cat: 'admin',
          icon: Shield,
          titleEn: 'Admin Control Tower (Super-Admin)',
          titleBn: 'অ্যাডমিন কন্ট্রোল টাওয়ার (সুপার-অ্যাডমিন)',
          descEn: 'Manage all Gmail/Phone users, passwords, click permissions, ZIPs & relay.',
          descBn: 'সকল Gmail/ফোন ইউজার, পাসওয়ার্ড, পারমিশন ও ZIP নিয়ন্ত্রণ।',
        },
        {
          tab: 'settings',
          cat: 'admin',
          icon: Settings,
          titleEn: 'Settings & Permissions (Admin Lock)',
          titleBn: 'সেটিংস ও পারমিশন (অ্যাডমিন লক)',
          descEn: 'Approve wing requests, role rights, Canva bridge & team sync.',
          descBn: 'উইং রিকোয়েস্ট এপ্রুভ, রোল পারমিশন ও Canva সংযোগ।',
        },
        {
          tab: 'activity',
          cat: 'admin',
          icon: Activity,
          titleEn: 'Employee Activity & Live Field Telemetry',
          titleBn: 'কর্মী অ্যাক্টিভিটি ও লাইভ ফিল্ড ডেটা',
          descEn: 'Live date & all-wing activity breakdown across the organization.',
          descBn: 'সকল উইং-এর লাইভ তারিখ ও ফিল্ড ডেটা দেখুন।',
        }
      );
    }

    const q = searchQuery.trim().toLowerCase();
    return base.filter((m) => {
      if (moduleCategory !== 'all' && m.cat !== moduleCategory) return false;
      if (!q) return true;
      const hay = `${m.titleEn} ${m.titleBn} ${m.descEn} ${m.descBn}`.toLowerCase();
      return hay.includes(q);
    });
  }, [isSuperAdmin, moduleCategory, searchQuery]);

  const filteredUsers = useMemo(() => {
    const list = overview?.users || [];
    const q = searchQuery.trim().toLowerCase();
    return list.filter((u) => {
      if (identityMode === 'gmail' && !u.email) return false;
      if (identityMode === 'phone' && !u.phone) return false;
      if (userStatusFilter !== 'ALL' && u.status !== userStatusFilter) return false;
      if (!q) return true;
      const hay = `${u.displayName} ${u.email} ${u.phone} ${u.identifier} ${u.role}`.toLowerCase();
      return hay.includes(q);
    });
  }, [overview?.users, identityMode, userStatusFilter, searchQuery]);

  const staffUsers = useMemo(
    () => (overview?.users || []).filter((u) => !u.isSuperAdmin),
    [overview?.users]
  );

  const pendingWingRequests = useMemo(
    () => (overview?.accessRequests || []).filter((r) => r.status === 'pending'),
    [overview?.accessRequests]
  );

  const approvedWingRequests = useMemo(
    () => (overview?.accessRequests || []).filter((r) => r.status === 'approved').slice(0, 20),
    [overview?.accessRequests]
  );

  const pendingCredChanges = useMemo(
    () => (overview?.users || []).filter((u) => Boolean(u.pendingCredentialChange)),
    [overview?.users]
  );

  const ownUnlockedWingsCount = useMemo(
    () =>
      STUDIO_WING_PERMISSION_CATALOG.filter((item) => currentUser.clickPermissions[item.key] !== false)
        .length,
    [currentUser.clickPermissions]
  );

  const handleSyncAiToolsWithIdentity = async () => {
    setErrorMsg(null);
    setNotice(null);
    setSyncingAiTools(true);
    const chosen = (
      selectedWorkHandle ||
      currentUser.email ||
      currentUser.phone ||
      currentUser.identifier
    ).trim();
    try {
      const res = await bindAllAiToolsToMyAccount({
        toolIds: AI_TOOLS_CATALOG.map((t) => t.id),
        accountHandle: chosen,
      });
      onUserUpdated(res.user);
      setNotice(
        language === 'bn'
          ? `সফলভাবে ${res.boundCount}টি ফ্রি AI টুল আপনার (${chosen}) পরিচয়ে কাজের জন্য যুক্ত হয়েছে।`
          : `Synced all ${res.boundCount} free AI tools to work under "${chosen}".`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to sync Gmail/Phone handle.');
    } finally {
      setSyncingAiTools(false);
    }
  };

  const handleQuickCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) return;
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await adminCreateUser({
        displayName: newName.trim(),
        email: newEmail.trim(),
        phone: newPhone.trim(),
        password: newPass.trim(),
        role: newRole,
      });
      setNewName('');
      setNewEmail('');
      setNewPhone('');
      setNewPass('');
      setNotice(
        language === 'bn'
          ? `নতুন Gmail/ফোন ব্যবহারকারী "${res.user.displayName}" (${res.user.identifier}) সক্রিয় করা হয়েছে।`
          : `Created active Gmail/Phone studio access for "${res.user.displayName}" (${res.user.identifier}).`
      );
      await loadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create user.');
    }
  };

  const handleSaveFilterPreset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) return;
    setErrorMsg(null);
    setNotice(null);
    setSavingFilter(true);
    try {
      const effectivePerms =
        filterAccessScope === 'all-access'
          ? [...ALL_ACCESS_STAFF_PERMISSION_KEYS]
          : filterSelectedPerms;
      const res = await adminSaveAccessFilter({
        id: editingFilterId || undefined,
        filterName: filterName.trim(),
        identityScope: filterIdentityScope,
        accessScope: filterAccessScope,
        selectedPermissions: effectivePerms,
        targetUserIds: filterTargetUserIds,
        status: filterStatus,
        applyNow: true,
      });
      onAccessFiltersChange(res.accessFilters);
      setEditingFilterId(null);
      setFilterName('');
      setFilterTargetUserIds([]);
      setNotice(
        language === 'bn'
          ? `ফিল্টার "${res.filter.filterName}" সেভ হয়েছে (${res.filter.status === 'access_done' ? 'Access Done' : 'Access Given'}) · ${res.updatedUsersCount} জন ব্যবহারকারীর এক্সেস আপডেট হয়েছে।`
          : `Saved filter "${res.filter.filterName}" (${res.filter.status === 'access_done' ? 'Access Done' : 'Access Given'}) and applied to ${res.updatedUsersCount} user(s).`
      );
      await loadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save access filter.');
    } finally {
      setSavingFilter(false);
    }
  };

  const handleToggleFilterStatus = async (flt: AccessFilterRecord) => {
    if (!isSuperAdmin) return;
    const nextStatus: AccessFilterStatus =
      flt.status === 'access_given' ? 'access_done' : 'access_given';
    setBusyActionId(flt.id);
    setErrorMsg(null);
    try {
      const res = await adminPatchAccessFilter(flt.id, { status: nextStatus });
      onAccessFiltersChange(res.accessFilters);
      setNotice(
        language === 'bn'
          ? `"${flt.filterName}" স্ট্যাটাস আপডেট: ${nextStatus === 'access_done' ? 'Access Done' : 'Access Given'}`
          : `Updated "${flt.filterName}" status to ${nextStatus === 'access_done' ? 'Access Done' : 'Access Given'}.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update filter status.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleRemoveFilter = async (flt: AccessFilterRecord, revokeAccess: boolean) => {
    if (!isSuperAdmin) return;
    setBusyActionId(flt.id);
    setErrorMsg(null);
    try {
      const res = await adminRemoveAccessFilter(flt.id, revokeAccess);
      onAccessFiltersChange(res.accessFilters);
      if (editingFilterId === flt.id) {
        setEditingFilterId(null);
        setFilterName('');
      }
      setNotice(
        revokeAccess
          ? language === 'bn'
            ? `ফিল্টার "${flt.filterName}" ডিলিট করা হয়েছে এবং ${res.revokedUsersCount} জন ব্যবহারকারীর এক্সেস Remove হয়েছে।`
            : `Removed filter "${flt.filterName}" and revoked granted wings from ${res.revokedUsersCount} user(s).`
          : language === 'bn'
          ? `ফিল্টার "${flt.filterName}" তালিকা থেকে Remove করা হয়েছে।`
          : `Removed filter "${flt.filterName}".`
      );
      await loadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to remove filter.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleUserWingAction = async (
    userId: string,
    payload: {
      mode: 'all-access' | 'revoke-all' | 'wing-wise';
      permissionKey?: ClickPermissionKey;
      granted?: boolean;
    },
    label: string
  ) => {
    if (!isSuperAdmin) return;
    setBusyActionId(userId);
    setErrorMsg(null);
    try {
      await adminSetUserWingAccess(userId, payload);
      setNotice(label);
      await loadAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update user wing access.');
    } finally {
      setBusyActionId(null);
    }
  };

  const boundToolsCount = Object.keys(currentUser.aiToolAccounts || {}).length;

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="border border-indigo-200 bg-indigo-50/70 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5 max-w-3xl">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">
                AlluraVentures Global · Allura Ventures Studio
              </div>
              <h1 className="text-xl font-bold text-slate-900">
                {language === 'bn'
                  ? 'Gmail ও ফোন নম্বর অ্যাপ ওয়ার্ক এবং উইং এক্সেস ফিল্টার'
                  : 'Gmail & Phone Studio Work and Wing Access Filter'}
              </h1>
              <p className="text-xs text-slate-700 leading-relaxed">
                {isSuperAdmin
                  ? language === 'bn'
                    ? `সুপার-অ্যাডমিন কন্ট্রোল (${currentUser.email || WORKSPACE_OWNER_NAME}${currentUser.phone ? ` / ${currentUser.phone}` : ''}): কার কার কী কী এক্সেস ইতোমধ্যে দেওয়া আছে তা দেখুন, All Access বা Wing-Wise ফিল্টার তৈরি করে Access Given / Access Done সেভ করুন এবং যেকোনো সময় Remove করুন।`
                    : `Super-Admin Controls (${currentUser.email || WORKSPACE_OWNER_NAME}${currentUser.phone ? ` / ${currentUser.phone}` : ''}): Inspect existing staff access, grant All Access or Wing-Wise access, save Access Given / Access Done filters, and approve or remove any access.`
                  : language === 'bn'
                  ? `এখান থেকে সব ক্রিয়েটিভ উইং দেখুন ও আপনার Gmail বা ফোন নম্বরের অনুমোদিত উইংয়ে কাজ শুরু করুন। যেকোনো লকড উইংয়ের জন্য সরাসরি ${WORKSPACE_OWNER_NAME}-কে এক্সেস রিকোয়েস্ট পাঠাতে পারবেন; ফিল্টার এডিট কন্ট্রোলগুলো সুরক্ষিতভাবে লকড রয়েছে।`
                  : `Browse all creative wings and work directly in your unlocked modules via Gmail or Phone. For any locked wing you need, request approval from ${WORKSPACE_OWNER_NAME}. Access Filter editing controls remain locked.`}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5 text-xs space-y-1.5 min-w-[260px]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-900">{currentUser.displayName}</span>
              <span
                className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                  isSuperAdmin ? 'bg-blue-700 text-white' : 'bg-slate-200 text-slate-800'
                }`}
              >
                {isSuperAdmin ? 'Super-Admin' : currentUser.role}
              </span>
            </div>
            <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-700">
              <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>{currentUser.email || '—'}</span>
            </div>
            <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-700">
              <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>{currentUser.phone || '—'}</span>
            </div>
          </div>
        </div>

        {/* Role-Strict Status Strip (Zero Admin/Monitoring Leak for Non-Admins) */}
        {isSuperAdmin ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-[11px]">
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-2 text-slate-700">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>
                {language === 'bn'
                  ? 'অ্যাডমিন প্রসেস: ৩টি অ্যাডমিন উইং ও সোর্স ZIP শুধুমাত্র অ্যাডমিনের জন্য দৃশ্যমান।'
                  : 'Exclusive: Admin Control Tower, Settings & Permissions, Employee Activity & Live Field are hidden from all staff.'}
              </span>
            </div>
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-2 text-slate-700">
              <Lock className="w-4 h-4 text-blue-700 shrink-0" />
              <span>
                {language === 'bn'
                  ? `অপেক্ষমাণ রিকোয়েস্ট: ${pendingWingRequests.length}টি উইং · ${pendingCredChanges.length}টি তথ্য পরিবর্তন`
                  : `Pending Approvals: ${pendingWingRequests.length} wing · ${pendingCredChanges.length} credential`}
              </span>
            </div>
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-2 text-slate-700">
              <Mail className="w-4 h-4 text-slate-700 shrink-0" />
              <span>
                {language === 'bn'
                  ? `রিলে ইনবক্স: ${ADMIN_RELAY_INBOX_EMAIL} · লাইভ ফিল্ড মনিটর সক্রিয়`
                  : `Relay Inbox: ${ADMIN_RELAY_INBOX_EMAIL} · Live Field Telemetry Active`}
              </span>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-[11px]">
            <div className="p-2.5 bg-white border border-slate-200 rounded-lg flex items-center justify-between gap-2 text-slate-700">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                {language === 'bn'
                  ? `আপনার সক্রিয় উইং এক্সেস: ${ownUnlockedWingsCount} / ${STUDIO_WING_PERMISSION_CATALOG.length}`
                  : `Your Unlocked Wing Permissions: ${ownUnlockedWingsCount} / ${STUDIO_WING_PERMISSION_CATALOG.length}`}
              </span>
              <span className="font-mono text-slate-500 tabular-nums">
                {myRequests.filter((r) => r.status === 'pending').length} Pending
              </span>
            </div>
            <div className="p-2.5 bg-white border border-slate-200 rounded-lg flex items-center justify-between gap-2 text-slate-700">
              <span className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                {language === 'bn'
                  ? 'ফিল্টার এডিট কন্ট্রোল লকড · প্রয়োজনীয় উইংয়ের জন্য রিকোয়েস্ট পাঠান'
                  : 'Access Filter Controls Locked · Request any locked wing you need'}
              </span>
              <button
                type="button"
                onClick={() =>
                  onOpenAccountModal({
                    wing: 'website-studio',
                    targetLabel: 'Studio Wing Access',
                  })
                }
                className="px-2.5 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 whitespace-nowrap shrink-0"
              >
                {language === 'bn' ? 'রিকোয়েস্ট পাঠান' : 'Request Wing'}
              </button>
            </div>
          </div>
        )}
      </div>

      {notice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 flex items-center justify-between gap-2">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="text-emerald-700 hover:underline text-[11px]">
            Dismiss
          </button>
        </div>
      )}
      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-900 flex items-center justify-between gap-2">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} className="text-red-700 hover:underline text-[11px]">
            Dismiss
          </button>
        </div>
      )}

      {/* Active Filter Controls Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-slate-700 flex items-center gap-1 mr-1">
              <Filter className="w-3.5 h-3.5" />
              {language === 'bn' ? 'আইডেন্টিটি ফিল্টার:' : 'Identity Mode:'}
            </span>
            {(
              [
                ['all', language === 'bn' ? 'সব (Gmail + ফোন)' : 'All (Gmail + Phone)'],
                ['gmail', language === 'bn' ? 'শুধু Gmail মোড' : 'Gmail Mode'],
                ['phone', language === 'bn' ? 'শুধু ফোন নম্বর মোড' : 'Phone Mode'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setIdentityMode(k)}
                className={`px-3 py-1.5 rounded-lg font-medium border transition-colors whitespace-nowrap ${
                  identityMode === k
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', 'All Sectors'],
                ['wings', 'Creative Wings'],
                ['production', 'Bulk & Production'],
                ['ai-tools', `Ai Tools (${AI_TOOLS_CATALOG.length}+)`],
                ...(isSuperAdmin ? ([['admin', 'Admin Towers']] as const) : []),
              ] as const
            ).map(([catKey, catLbl]) => (
              <button
                key={catKey}
                type="button"
                onClick={() => setModuleCategory(catKey)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium border whitespace-nowrap ${
                  moduleCategory === catKey
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {catLbl}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center pt-1">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                language === 'bn'
                  ? 'Gmail, ফোন নম্বর, উইং বা কাজের মডিউল খুঁজুন…'
                  : 'Filter by Gmail, phone number, wing, or workflow module…'
              }
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>

          <div className="md:col-span-6 flex flex-wrap items-center gap-2 justify-end">
            <select
              value={selectedWorkHandle}
              onChange={(e) => setSelectedWorkHandle(e.target.value)}
              aria-label="Select Gmail or Phone identity to sync with studio AI tools"
              className="px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono text-[11px]"
            >
              {currentUser.email && (
                <option value={currentUser.email}>Gmail: {currentUser.email}</option>
              )}
              {currentUser.phone && (
                <option value={currentUser.phone}>Phone: {currentUser.phone}</option>
              )}
              {!currentUser.email && !currentUser.phone && (
                <option value={currentUser.identifier}>{currentUser.identifier}</option>
              )}
            </select>
            <button
              type="button"
              onClick={() => void handleSyncAiToolsWithIdentity()}
              disabled={syncingAiTools}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap"
            >
              <Wand2 className="w-3.5 h-3.5" />
              {syncingAiTools
                ? 'Syncing…'
                : language === 'bn'
                ? `AI টুলস লিংক (${boundToolsCount}/${AI_TOOLS_CATALOG.length})`
                : `Link All ${AI_TOOLS_CATALOG.length} AI Tools (${boundToolsCount}/${AI_TOOLS_CATALOG.length})`}
            </button>
          </div>
        </div>
      </div>

      {/* All Creative Wings Grid (Visible to All Users; Locked Wings Have Request Access Button) */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-700" />
            {language === 'bn'
              ? `সকল ক্রিয়েটিভ ও প্রোডাকশন উইং (${workspaceModules.length})`
              : `All Creative & Production Wings (${workspaceModules.length})`}
          </h2>
          <span className="text-[11px] font-mono text-slate-500 tabular-nums">
            Session: {selectedWorkHandle}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {workspaceModules.map((mod) => {
            const Icon = mod.icon;
            const allowed = isTabAllowed(mod.tab);
            const modTheme = getTabWingTheme(mod.tab);
            const existingReq = !isSuperAdmin
              ? myRequests.find(
                  (r) =>
                    r.requestedWing === mod.tab ||
                    (mod.permKey && r.permissionKey === mod.permKey)
                )
              : undefined;
            return (
              <div
                key={mod.tab}
                className={`p-4 border rounded-xl flex flex-col justify-between gap-3 ${
                  allowed
                    ? `${modTheme.borderTint} bg-white hover:border-slate-400`
                    : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 font-semibold text-xs text-slate-900">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${modTheme.iconBadge}`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <span>{language === 'bn' ? mod.titleBn : mod.titleEn}</span>
                    </div>
                    {!allowed ? (
                      <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {language === 'bn' ? mod.descBn : mod.descEn}
                  </p>
                  {!allowed && existingReq && (
                    <div className="text-[10px] font-medium text-slate-500">
                      Request status:{' '}
                      <span
                        className={
                          existingReq.status === 'pending'
                            ? 'text-amber-700 font-semibold'
                            : existingReq.status === 'approved'
                            ? 'text-emerald-700 font-semibold'
                            : 'text-red-700 font-semibold'
                        }
                      >
                        {existingReq.status.toUpperCase()}
                      </span>
                    </div>
                  )}
                </div>

                {allowed ? (
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(mod.tab, `Allura Ventures Access Filter (${selectedWorkHandle})`)
                    }
                    className={`w-full inline-flex items-center justify-between px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap ${modTheme.buttonClass}`}
                  >
                    <span>
                      {language === 'bn' ? 'এই উইংয়ে কাজ শুরু করুন' : 'Open & Work Here'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAccountModal({
                        wing: mod.tab,
                        permissionKey: mod.permKey || null,
                        targetLabel: language === 'bn' ? mod.titleBn : mod.titleEn,
                      })
                    }
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 whitespace-nowrap"
                  >
                    <Lock className="w-3 h-3" />
                    {language === 'bn' ? 'এই উইংয়ের এক্সেস চান' : 'Request Wing Access'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ======================================================================== */}
      {/* SUPER-ADMIN EXCLUSIVE ACCESS FILTER CONSOLE VS NON-ADMIN LOCKED PREVIEW  */}
      {/* ======================================================================== */}
      {isSuperAdmin ? (
        <div className="space-y-6">
          {/* 1. Custom Access Filter Builder (All Access / Wing-Wise / Access Given / Access Done / Save) */}
          <div className="bg-white border border-blue-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-blue-700" />
                  {language === 'bn'
                    ? 'Gmail ও ফোন Access Filter তৈরি করুন (All Access / Wing-Wise · Access Given / Access Done)'
                    : 'Create & Save Gmail / Phone Access Filter (All Access / Wing-Wise)'}
                </h2>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  {language === 'bn'
                    ? 'ফিল্টারের ধরন (All Access বা Wing-Wise), স্ট্যাটাস (Access Given বা Access Done) নির্বাচন করে Save দিন অথবা সংরক্ষিত তালিকা থেকে Remove করুন।'
                    : 'Configure All Access or Wing-Wise permissions, select Access Given or Access Done, click Save to apply & persist, or Remove anytime.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => void loadAdminData()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingAdmin ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void downloadAppSourceZip().catch((err) =>
                      setErrorMsg(err instanceof Error ? err.message : 'Download failed')
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  A-to-Z Code ZIP
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void downloadNetlifyReadyZip().catch((err) =>
                      setErrorMsg(err instanceof Error ? err.message : 'Download failed')
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 whitespace-nowrap"
                >
                  <Globe className="w-3.5 h-3.5" />
                  Netlify ZIP
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveFilterPreset} className="space-y-4 pt-3 border-t border-slate-100 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                <label className="md:col-span-4 space-y-1 block">
                  <span className="font-semibold text-slate-700">
                    {language === 'bn' ? 'ফিল্টারের নাম' : 'Filter Name'}
                  </span>
                  <input
                    type="text"
                    required
                    value={filterName}
                    onChange={(e) => setFilterName(e.target.value)}
                    placeholder={
                      language === 'bn'
                        ? 'যেমন: প্রোডাক্ট + সোশ্যাল টিম এক্সেস'
                        : 'e.g. All Creative Wings · Gmail Staff'
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </label>

                <div className="md:col-span-3 space-y-1">
                  <span className="font-semibold text-slate-700 block">
                    {language === 'bn' ? 'অ্যাক্সেস ধরন (Scope)' : 'Access Scope'}
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setFilterAccessScope('all-access')}
                      className={`py-1.5 px-2 rounded-md font-semibold text-[11px] whitespace-nowrap transition-colors ${
                        filterAccessScope === 'all-access'
                          ? 'bg-blue-700 text-white'
                          : 'text-slate-700 hover:bg-white'
                      }`}
                    >
                      All Access
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterAccessScope('wing-wise')}
                      className={`py-1.5 px-2 rounded-md font-semibold text-[11px] whitespace-nowrap transition-colors ${
                        filterAccessScope === 'wing-wise'
                          ? 'bg-blue-700 text-white'
                          : 'text-slate-700 hover:bg-white'
                      }`}
                    >
                      Wing-Wise
                    </button>
                  </div>
                </div>

                <div className="md:col-span-3 space-y-1">
                  <span className="font-semibold text-slate-700 block">
                    {language === 'bn' ? 'স্ট্যাটাস' : 'Filter Status'}
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setFilterStatus('access_given')}
                      className={`py-1.5 px-2 rounded-md font-semibold text-[11px] whitespace-nowrap transition-colors ${
                        filterStatus === 'access_given'
                          ? 'bg-indigo-700 text-white'
                          : 'text-slate-700 hover:bg-white'
                      }`}
                    >
                      Access Given
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterStatus('access_done')}
                      className={`py-1.5 px-2 rounded-md font-semibold text-[11px] whitespace-nowrap transition-colors ${
                        filterStatus === 'access_done'
                          ? 'bg-emerald-700 text-white'
                          : 'text-slate-700 hover:bg-white'
                      }`}
                    >
                      Access Done
                    </button>
                  </div>
                </div>

                <label className="md:col-span-2 space-y-1 block">
                  <span className="font-semibold text-slate-700">Identity Group</span>
                  <select
                    value={filterIdentityScope}
                    onChange={(e) => setFilterIdentityScope(e.target.value as AccessFilterIdentityScope)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="all">Gmail + Phone</option>
                    <option value="gmail">Gmail Only</option>
                    <option value="phone">Phone Only</option>
                  </select>
                </label>
              </div>

              {/* Wing-Wise Selection Matrix */}
              {filterAccessScope === 'wing-wise' ? (
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-800">
                      {language === 'bn'
                        ? `নির্বাচিত উইং ও অ্যাকশন (${filterSelectedPerms.length}টি)`
                        : `Select Wing-Wise Permissions (${filterSelectedPerms.length} selected)`}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setFilterSelectedPerms(
                            STUDIO_WING_PERMISSION_CATALOG.map((c) => c.key)
                          )
                        }
                        className="text-[11px] font-medium text-blue-700 hover:underline"
                      >
                        Select All Wings
                      </button>
                      <span className="text-slate-300">·</span>
                      <button
                        type="button"
                        onClick={() => setFilterSelectedPerms([])}
                        className="text-[11px] font-medium text-slate-600 hover:underline"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                    {STUDIO_WING_PERMISSION_CATALOG.map((item) => {
                      const checked = filterSelectedPerms.includes(item.key);
                      return (
                        <label
                          key={item.key}
                          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-md border cursor-pointer text-[11px] ${
                            checked
                              ? 'bg-blue-50 border-blue-300 text-blue-950 font-medium'
                              : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setFilterSelectedPerms((prev) =>
                                prev.includes(item.key)
                                  ? prev.filter((k) => k !== item.key)
                                  : [...prev, item.key]
                              )
                            }
                            className="rounded border-slate-300 text-blue-700"
                          />
                          <span className="truncate">
                            {language === 'bn' ? item.labelBn : item.labelEn}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-[11px] text-emerald-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>
                    {language === 'bn'
                      ? `All Access নির্বাচিত — সেভ করার সাথে সাথে লক্ষ্যকৃত ব্যবহারকারীদের সব ${ALL_ACCESS_STAFF_PERMISSION_KEYS.length}টি ক্রিয়েটিভ ও প্রোডাকশন উইং আনলক হয়ে যাবে (অ্যাডমিন টাওয়ার লকড থাকবে)।`
                      : `All Access selected — Saving unlocks all ${ALL_ACCESS_STAFF_PERMISSION_KEYS.length} creative & production wing permissions for targeted users (Admin Towers stay locked).`}
                  </span>
                </div>
              )}

              {/* Target Specific Users (Optional) */}
              {staffUsers.length > 0 && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-800">
                      {language === 'bn'
                        ? 'কোন ইউজারদের ওপর প্রযোজ্য হবে (খালি রাখলে উপরের Identity Group-এর সবাই)'
                        : 'Target Staff Accounts (leave empty to apply to all matching Identity Group)'}
                    </span>
                    {filterTargetUserIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setFilterTargetUserIds([])}
                        className="text-[11px] text-slate-600 hover:underline"
                      >
                        Reset to All Matching
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {staffUsers.map((su) => {
                      const picked = filterTargetUserIds.includes(su.id);
                      return (
                        <button
                          key={su.id}
                          type="button"
                          onClick={() =>
                            setFilterTargetUserIds((prev) =>
                              prev.includes(su.id)
                                ? prev.filter((id) => id !== su.id)
                                : [...prev, su.id]
                            )
                          }
                          className={`px-2.5 py-1 rounded-md border text-[11px] font-medium whitespace-nowrap ${
                            picked
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          {su.displayName} · <span className="font-mono">{su.email || su.phone}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2">
                {editingFilterId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingFilterId(null);
                      setFilterName('');
                      setFilterTargetUserIds([]);
                    }}
                    className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 whitespace-nowrap"
                  >
                    Cancel Edit
                  </button>
                )}
                <button
                  type="submit"
                  disabled={savingFilter}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingFilter
                    ? 'Saving…'
                    : editingFilterId
                    ? language === 'bn'
                      ? 'আপডেট সেভ করুন (Save)'
                      : 'Update & Save Filter'
                    : language === 'bn'
                    ? 'ফিল্টার সেভ ও চালু করুন (Save)'
                    : 'Save & Apply Filter'}
                </button>
              </div>
            </form>

            {/* Saved Access Filters List */}
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-slate-900">
                  {language === 'bn'
                    ? `সংরক্ষিত Access Filter তালিকা (${accessFilters.length})`
                    : `Saved Access Filters (${accessFilters.length})`}
                </h3>
                <span className="text-[11px] text-slate-500">
                  Access Given / Access Done · Save · Remove
                </span>
              </div>

              {accessFilters.length === 0 ? (
                <div className="p-4 border border-dashed border-slate-200 rounded-lg text-center text-xs text-slate-500">
                  {language === 'bn'
                    ? 'এখনো কোনো Access Filter সেভ করা হয়নি। উপরের ফর্ম থেকে নতুন ফিল্টার তৈরি করে Save চাপুন।'
                    : 'No saved access filters yet. Create one above and click Save.'}
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                  {accessFilters.map((flt) => {
                    const isDone = flt.status === 'access_done';
                    return (
                      <div
                        key={flt.id}
                        className="p-3.5 bg-white hover:bg-slate-50 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-slate-900">{flt.filterName}</span>
                            <span className="text-slate-400">·</span>
                            <span className="font-mono text-[11px] text-slate-700">
                              {flt.accessScope === 'all-access'
                                ? 'All Access'
                                : `Wing-Wise (${flt.selectedPermissions.length})`}
                            </span>
                            <span className="text-slate-400">·</span>
                            <span className="text-[11px] text-slate-600 uppercase font-mono">
                              {flt.identityScope}
                            </span>
                            <span className="text-slate-400">·</span>
                            <span
                              className={`font-semibold text-[11px] inline-flex items-center gap-1 ${
                                isDone ? 'text-emerald-700' : 'text-indigo-700'
                              }`}
                            >
                              {isDone ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : (
                                <Check className="w-3.5 h-3.5" />
                              )}
                              {isDone ? 'Access Done' : 'Access Given'}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono tabular-nums truncate">
                            {flt.targetUserIds.length > 0
                              ? `${flt.targetUserIds.length} targeted user(s)`
                              : `All ${flt.identityScope} staff`}{' '}
                            · Updated {new Date(flt.updatedAt).toLocaleString()}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={busyActionId === flt.id}
                            onClick={() => void handleToggleFilterStatus(flt)}
                            className={`px-2.5 py-1 text-[11px] font-semibold rounded border whitespace-nowrap ${
                              isDone
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                                : 'bg-indigo-50 text-indigo-800 border-indigo-200 hover:bg-indigo-100'
                            }`}
                          >
                            {isDone ? 'Mark Access Given' : 'Mark Access Done'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingFilterId(flt.id);
                              setFilterName(flt.filterName);
                              setFilterIdentityScope(flt.identityScope);
                              setFilterAccessScope(flt.accessScope);
                              setFilterSelectedPerms(flt.selectedPermissions);
                              setFilterTargetUserIds(flt.targetUserIds);
                              setFilterStatus(flt.status);
                            }}
                            className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-100 whitespace-nowrap"
                          >
                            Edit / Save
                          </button>
                          <button
                            type="button"
                            disabled={busyActionId === flt.id}
                            onClick={() => void handleRemoveFilter(flt, false)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-red-700 bg-red-50 border border-red-200 rounded hover:bg-red-100 whitespace-nowrap"
                          >
                            <Trash2 className="w-3 h-3" />
                            Remove
                          </button>
                          <button
                            type="button"
                            disabled={busyActionId === flt.id}
                            onClick={() => void handleRemoveFilter(flt, true)}
                            className="px-2.5 py-1 text-[11px] font-semibold text-white bg-red-600 rounded hover:bg-red-700 whitespace-nowrap"
                          >
                            Remove + Revoke
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 2. Quick Add User & Pending Approval Requests */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-blue-700" />
              {language === 'bn'
                ? 'নতুন Gmail / ফোন ব্যবহারকারী যুক্ত করুন'
                : 'Add New Gmail / Phone User'}
            </h3>
            <form onSubmit={handleQuickCreateUser} className="grid grid-cols-1 md:grid-cols-6 gap-2 text-xs">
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
                placeholder="Gmail (optional if phone)"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="tel"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="Phone (01...)"
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                required
                minLength={4}
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="Passcode"
                className="px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as EmployeeRole)}
                className="px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Add User
              </button>
            </form>
          </div>

          {/* Pending Requests & Granted Requests History (Approve AND Remove) */}
          {(pendingCredChanges.length > 0 ||
            pendingWingRequests.length > 0 ||
            approvedWingRequests.length > 0) && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 space-y-3 text-xs">
              <div className="font-bold text-amber-950 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-amber-700" />
                {pendingCredChanges.length + pendingWingRequests.length > 0 && language === 'bn'
                  ? `নতুন এক্সেস রিকোয়েস্ট এসেছে — প্লিজ চেক করুন! (${pendingCredChanges.length + pendingWingRequests.length}টি পেন্ডিং · ${approvedWingRequests.length}টি প্রদত্ত)`
                  : language === 'bn'
                  ? `অপেক্ষমাণ এক্সেস রিকোয়েস্ট (${pendingCredChanges.length + pendingWingRequests.length}) ও প্রদত্ত এক্সেস (${approvedWingRequests.length})`
                  : `Wing & Credential Requests (${pendingCredChanges.length + pendingWingRequests.length} Pending · ${approvedWingRequests.length} Approved)`}
              </div>
              <div className="space-y-2">
                {pendingCredChanges.map((u) => (
                  <div
                    key={u.id}
                    className="p-3 bg-white border border-amber-200 rounded-lg flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-semibold text-slate-900">{u.displayName}</span>{' '}
                      <span className="font-mono text-slate-600">({u.identifier})</span> — Credential Change:{' '}
                      <span className="font-mono text-slate-800">
                        {u.pendingCredentialChange?.requestedEmail || ''}{' '}
                        {u.pendingCredentialChange?.requestedPhone || ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await adminResolveCredentialChange(u.id, 'approve');
                          setNotice(`Approved credential update for ${u.displayName}.`);
                          await loadAdminData();
                        }}
                        className="px-2.5 py-1 text-[11px] font-semibold text-white bg-emerald-700 rounded whitespace-nowrap"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminResolveCredentialChange(u.id, 'reject');
                          setNotice(`Rejected credential change for ${u.displayName}.`);
                          await loadAdminData();
                        }}
                        className="px-2.5 py-1 text-[11px] font-medium text-red-700 bg-red-50 border border-red-200 rounded whitespace-nowrap"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}

                {pendingWingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-3 bg-white border border-amber-200 rounded-lg flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-semibold text-slate-900">{req.displayName}</span>{' '}
                      <span className="font-mono text-slate-600">({req.identifier})</span> · Requested Wing:{' '}
                      <span className="font-semibold text-blue-700">{req.targetLabel}</span>
                      <div className="text-[11px] text-slate-500 mt-0.5">{req.reason}</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await adminResolveWingAccessRequest(req.id, 'approve');
                          setNotice(`Access Given: "${req.targetLabel}" unlocked for ${req.displayName}.`);
                          await loadAdminData();
                        }}
                        className="px-2.5 py-1 text-[11px] font-semibold text-white bg-emerald-700 rounded whitespace-nowrap"
                      >
                        Approve (Give Access)
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminResolveWingAccessRequest(req.id, 'reject');
                          setNotice(`Rejected "${req.targetLabel}" for ${req.displayName}.`);
                          await loadAdminData();
                        }}
                        className="px-2.5 py-1 text-[11px] font-medium text-red-700 bg-red-50 border border-red-200 rounded whitespace-nowrap"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}

                {approvedWingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-3 bg-white border border-emerald-200 rounded-lg flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-semibold text-slate-900">{req.displayName}</span>{' '}
                      <span className="font-mono text-slate-600">({req.identifier})</span> · Granted:{' '}
                      <span className="font-semibold text-emerald-700">{req.targetLabel}</span>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminResolveWingAccessRequest(req.id, 'revoke');
                        setNotice(`Removed "${req.targetLabel}" access from ${req.displayName}.`);
                        await loadAdminData();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-red-700 bg-red-50 border border-red-200 rounded hover:bg-red-100 whitespace-nowrap"
                    >
                      <XCircle className="w-3 h-3" />
                      Remove Access
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. Who Already Has What Access — Existing User Wing Access Matrix */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {language === 'bn'
                    ? `কার কার কী কী এক্সেস ইতোমধ্যে দেওয়া আছে (${filteredUsers.length})`
                    : `Existing User Access & Wing-Wise Matrix (${filteredUsers.length})`}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {language === 'bn'
                    ? 'প্রতিটি Gmail/ফোন ব্যবহারকারীর বর্তমান আনলকড উইং দেখুন এবং All Access বা Wing-Wise এক্সেস দিন অথবা Remove করুন।'
                    : 'Inspect already-granted wings per Gmail/Phone user and grant All Access, toggle Wing-Wise permissions, or Remove access.'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                {(['ALL', 'active', 'pending', 'revoked'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setUserStatusFilter(st)}
                    className={`px-2.5 py-1 rounded border font-medium capitalize whitespace-nowrap ${
                      userStatusFilter === st
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4">User &amp; Identity</th>
                    <th className="py-2.5 px-4">Role · Status</th>
                    <th className="py-2.5 px-4">Already Granted Wings</th>
                    <th className="py-2.5 px-4 text-right">Access Controls (All / Wing / Remove)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {filteredUsers.map((u) => {
                    const grantedItems = STUDIO_WING_PERMISSION_CATALOG.filter(
                      (item) => u.clickPermissions[item.key] !== false
                    );
                    const isExpanded = expandedUserId === u.id;
                    return (
                      <React.Fragment key={u.id}>
                        <tr className="hover:bg-slate-50">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-900">
                              {u.displayName}
                              {u.isSuperAdmin && (
                                <span className="ml-1.5 text-[10px] font-bold text-blue-700">
                                  · Super-Admin
                                </span>
                              )}
                            </div>
                            <div className="font-mono text-[11px] text-slate-600">
                              {u.email || '—'} · {u.phone || '—'}
                            </div>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="font-medium text-slate-800">{u.role}</span> ·{' '}
                            <span
                              className={`uppercase text-[10px] font-bold ${
                                u.status === 'active'
                                  ? 'text-emerald-700'
                                  : u.status === 'pending'
                                  ? 'text-amber-700'
                                  : 'text-red-700'
                              }`}
                            >
                              {u.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 max-w-md">
                            {u.isSuperAdmin ? (
                              <span className="text-[11px] font-medium text-blue-700">
                                Full Studio + All 3 Exclusive Admin Towers
                              </span>
                            ) : (
                              <div className="space-y-0.5">
                                <div className="font-mono text-[11px] font-semibold text-slate-800">
                                  {grantedItems.length} / {STUDIO_WING_PERMISSION_CATALOG.length} Granted
                                </div>
                                <div className="text-[11px] text-slate-600 truncate">
                                  {grantedItems.length === 0
                                    ? 'Locked (Overview only)'
                                    : grantedItems.map((g) => g.shortLabel).join(' · ')}
                                </div>
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            {u.isSuperAdmin ? (
                              <span className="text-[11px] font-medium text-blue-700 inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Unrestricted
                              </span>
                            ) : (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={busyActionId === u.id}
                                  onClick={() =>
                                    void handleUserWingAction(
                                      u.id,
                                      { mode: 'all-access' },
                                      `All Access granted to ${u.displayName}.`
                                    )
                                  }
                                  className="px-2.5 py-1 text-[11px] font-semibold text-white bg-blue-700 rounded hover:bg-blue-800 whitespace-nowrap"
                                >
                                  All Access
                                </button>
                                <button
                                  type="button"
                                  disabled={busyActionId === u.id}
                                  onClick={() =>
                                    void handleUserWingAction(
                                      u.id,
                                      { mode: 'revoke-all' },
                                      `Removed all wing permissions for ${u.displayName}.`
                                    )
                                  }
                                  className="px-2.5 py-1 text-[11px] font-medium text-red-700 bg-red-50 border border-red-200 rounded hover:bg-red-100 whitespace-nowrap"
                                >
                                  Remove All
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedUserId((prev) => (prev === u.id ? null : u.id))
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-100 whitespace-nowrap"
                                >
                                  Wing-Wise
                                  {isExpanded ? (
                                    <ChevronUp className="w-3 h-3" />
                                  ) : (
                                    <ChevronDown className="w-3 h-3" />
                                  )}
                                </button>
                                {u.status !== 'active' ? (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await adminPatchUser(u.id, { status: 'active' });
                                      setNotice(`Activated login for ${u.identifier}.`);
                                      await loadAdminData();
                                    }}
                                    className="px-2.5 py-1 text-[11px] font-semibold text-white bg-emerald-700 rounded hover:bg-emerald-800 whitespace-nowrap"
                                  >
                                    Approve
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await adminPatchUser(u.id, { status: 'revoked' });
                                      setNotice(`Suspended login for ${u.identifier}.`);
                                      await loadAdminData();
                                    }}
                                    className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded hover:bg-slate-200 whitespace-nowrap"
                                  >
                                    Suspend
                                  </button>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                        {!u.isSuperAdmin && isExpanded && (
                          <tr className="bg-slate-50/80">
                            <td colSpan={4} className="px-4 py-3">
                              <div className="space-y-2">
                                <div className="text-[11px] font-semibold text-slate-800">
                                  Wing-Wise Access for {u.displayName} ({u.identifier}) — click any wing to Grant or Remove:
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
                                  {STUDIO_WING_PERMISSION_CATALOG.map((item) => {
                                    const activePerm = u.clickPermissions[item.key] !== false;
                                    return (
                                      <button
                                        key={item.key}
                                        type="button"
                                        disabled={busyActionId === u.id}
                                        onClick={() =>
                                          void handleUserWingAction(
                                            u.id,
                                            {
                                              mode: 'wing-wise',
                                              permissionKey: item.key,
                                              granted: !activePerm,
                                            },
                                            `${!activePerm ? 'Access Given:' : 'Removed:'} ${item.labelEn} for ${u.displayName}`
                                          )
                                        }
                                        className={`px-2.5 py-1.5 rounded-md border text-[11px] font-medium flex items-center justify-between gap-1.5 transition-colors ${
                                          activePerm
                                            ? 'bg-emerald-50 border-emerald-300 text-emerald-900 hover:bg-emerald-100'
                                            : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-100'
                                        }`}
                                      >
                                        <span className="truncate">{item.shortLabel}</span>
                                        {activePerm ? (
                                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                        ) : (
                                          <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* Non-Admin Read-Only Locked Filter Preview + Own Access Summary */
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-amber-600" />
                  {language === 'bn'
                    ? 'Gmail ও ফোন Access Filter (শুধুমাত্র দেখার জন্য · লকড)'
                    : 'Gmail & Phone Access Filter (View Only · Locked)'}
                </h2>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  {language === 'bn'
                    ? 'এই ফিল্টার কনসোল ও All Access / Wing-Wise Save/Remove কন্ট্রোলগুলো শুধুমাত্র অনুমোদিত কর্তৃপক্ষ দ্বারা নিয়ন্ত্রিত। আপনার দরকারি কোনো উইং লক থাকলে রিকোয়েস্ট পাঠাতে পারেন।'
                    : 'Filter configuration, All Access / Wing-Wise controls, Save, and Remove actions are locked. You can view your current wing status and request any locked wing below.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onOpenAccountModal({
                    wing: 'website-studio',
                    targetLabel: 'Studio Wing Access',
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
              >
                <KeyRound className="w-3.5 h-3.5" />
                {language === 'bn' ? 'উইং এক্সেস রিকোয়েস্ট পাঠান' : 'Request Wing Access'}
              </button>
            </div>

            {/* Locked Filter Controls Preview (Disabled) */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3 opacity-75">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-slate-500" />
                  {language === 'bn' ? 'লকড ফিল্টার কন্ট্রোল' : 'Locked Filter Controls'}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled
                    className="px-2.5 py-1 text-[11px] font-medium bg-white border border-slate-300 rounded text-slate-400 cursor-not-allowed whitespace-nowrap"
                  >
                    All Access
                  </button>
                  <button
                    type="button"
                    disabled
                    className="px-2.5 py-1 text-[11px] font-medium bg-white border border-slate-300 rounded text-slate-400 cursor-not-allowed whitespace-nowrap"
                  >
                    Wing-Wise
                  </button>
                  <button
                    type="button"
                    disabled
                    className="px-2.5 py-1 text-[11px] font-medium bg-white border border-slate-300 rounded text-slate-400 cursor-not-allowed whitespace-nowrap"
                  >
                    Access Given
                  </button>
                  <button
                    type="button"
                    disabled
                    className="px-2.5 py-1 text-[11px] font-medium bg-white border border-slate-300 rounded text-slate-400 cursor-not-allowed whitespace-nowrap"
                  >
                    Access Done
                  </button>
                  <button
                    type="button"
                    disabled
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-slate-200 text-slate-500 rounded cursor-not-allowed whitespace-nowrap"
                  >
                    <Save className="w-3 h-3" /> Save
                  </button>
                  <button
                    type="button"
                    disabled
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-slate-200 text-slate-500 rounded cursor-not-allowed whitespace-nowrap"
                  >
                    <Trash2 className="w-3 h-3" /> Remove
                  </button>
                </div>
              </div>

              {accessFilters.length > 0 && (
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-md bg-white overflow-hidden">
                  {accessFilters.map((flt) => (
                    <div
                      key={flt.id}
                      className="px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-medium text-slate-800">{flt.filterName}</span>
                        <span className="text-slate-400">·</span>
                        <span className="font-mono text-[11px] text-slate-600">
                          {flt.accessScope === 'all-access'
                            ? 'All Access'
                            : `Wing-Wise (${flt.selectedPermissions.length})`}
                        </span>
                      </div>
                      <span
                        className={`text-[11px] font-semibold ${
                          flt.status === 'access_done' ? 'text-emerald-700' : 'text-indigo-700'
                        }`}
                      >
                        {flt.status === 'access_done' ? 'Access Done' : 'Access Given'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Own Current Wing Permissions Matrix (Read-only + Click to Request if Locked) */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-800">
                {language === 'bn'
                  ? 'আপনার বর্তমান উইং এক্সেস অবস্থা (লকড উইংয়ে ক্লিক করে রিকোয়েস্ট পাঠান)'
                  : 'Your Current Wing Access Status (click any locked item to request access)'}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                {STUDIO_WING_PERMISSION_CATALOG.map((item) => {
                  const unlocked = currentUser.clickPermissions[item.key] !== false;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        if (unlocked && item.tabId) {
                          onNavigate(item.tabId as NavigationTab, 'Own Access Filter');
                        } else if (!unlocked) {
                          onOpenAccountModal({
                            wing: item.tabId || 'access-studio',
                            permissionKey: item.key,
                            targetLabel: language === 'bn' ? item.labelBn : item.labelEn,
                          });
                        }
                      }}
                      className={`px-2.5 py-2 rounded-lg border text-[11px] font-medium flex items-center justify-between gap-1.5 text-left ${
                        unlocked
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900 hover:bg-emerald-100'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-800'
                      }`}
                    >
                      <span className="truncate">
                        {language === 'bn' ? item.labelBn : item.labelEn}
                      </span>
                      {unlocked ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      ) : (
                        <Lock className="w-3 h-3 text-amber-600 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
