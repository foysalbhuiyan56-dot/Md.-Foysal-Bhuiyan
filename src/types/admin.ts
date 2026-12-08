import { EmployeeRole, StudioWing } from './studio';

export const WORKSPACE_OWNER_NAME = 'Foysal Bhuiyan';
export const ADMIN_RELAY_INBOX_EMAIL = 'alluracart@gmail.com';

export type ClickPermissionKey =
  | 'tab_overview'
  | 'tab_upload'
  | 'tab_studio'
  | 'tab_wing_website'
  | 'tab_wing_social'
  | 'tab_wing_branding'
  | 'tab_wing_product'
  | 'tab_templates'
  | 'tab_backgrounds'
  | 'tab_brands'
  | 'tab_processing'
  | 'tab_bulk'
  | 'tab_qc'
  | 'tab_approval'
  | 'tab_export'
  | 'tab_projects'
  | 'tab_history'
  | 'tab_activity'
  | 'tab_settings'
  | 'action_upload'
  | 'action_edit_design'
  | 'action_duplicate_project_tpl'
  | 'action_delete_project'
  | 'action_download'
  | 'action_connect_tools'
  | 'action_copy_code_share';

export type PortalMode = 'admin' | 'user';

export const BANGLA_WORKFLOW_MESSAGES = {
  previewBanner:
    'স্বাগতম! আপনি এখন সব সেকশন প্রিভিউ করতে পারছেন — আপনার কাজ অনুযায়ী আপনি এক্সেস রিকোয়েস্ট পাঠান।',
  noAccess: 'এক্সেস নেই আপনার — আপনার কাজ অনুযায়ী এক্সেস রিকোয়েস্ট পাঠান।',
  downloadRunning: 'ডাউনলোড চলছে... অনুগ্রহ করে অপেক্ষা করুন।',
  downloadDone: 'ডাউনলোড সম্পন্ন হয়েছে।',
  workRunning: 'কাজ চলছে... অনুগ্রহ করে অপেক্ষা করুন।',
  requestSent: 'রিকোয়েস্ট পাঠিয়েছি — অ্যাডমিন অনুমোদনের জন্য পাঠানো হয়েছে।',
  requestReceived: 'নতুন এক্সেস রিকোয়েস্ট এসেছে — প্লিজ চেক করুন!',
  savedOk: 'পরিবর্তন সেভ করা হয়েছে।',
  notSavedWarn: 'অসংরক্ষিত পরিবর্তন রয়েছে (Not-Save) — অনুগ্রহ করে সেভ করুন।',
  copyLocked: 'নিরাপত্তার কারণে লিংক, কোড বা কনটেন্ট কপি এবং শেয়ার অ্যাডমিন দ্বারা লক করা আছে।',
  deleteLocked: 'নিরাপত্তার কারণে প্রজেক্ট, ছবি, ব্র্যান্ড ও কনটেন্ট ডিলিট অ্যাডমিন দ্বারা লক করা আছে।',
  adminRoleLocked: 'সাধারণ ইউজারদের জন্য অ্যাডমিন রোল বা অ্যাডমিন রিকোয়েস্ট অনুমোদিত নয়।',
  adminGoogleOnly: 'অ্যাডমিন পোর্টালে শুধুমাত্র অনুমোদিত Google অ্যাকাউন্ট দিয়ে সাইন-ইন অনুমোদিত।',
} as const;

export const ALL_CLICK_PERMISSION_KEYS: Array<{
  key: ClickPermissionKey;
  label: string;
  group: 'navigation' | 'actions';
}> = [
  { key: 'tab_overview', label: 'Dashboard Overview', group: 'navigation' },
  { key: 'tab_wing_website', label: 'Website Wing', group: 'navigation' },
  { key: 'tab_wing_social', label: 'Social Wing', group: 'navigation' },
  { key: 'tab_wing_branding', label: 'Branding Wing', group: 'navigation' },
  { key: 'tab_wing_product', label: 'Product Wing', group: 'navigation' },
  { key: 'tab_templates', label: 'Template Library', group: 'navigation' },
  { key: 'tab_backgrounds', label: 'Background Library', group: 'navigation' },
  { key: 'tab_brands', label: 'Brand Assets', group: 'navigation' },
  { key: 'tab_processing', label: 'Image Processing', group: 'navigation' },
  { key: 'tab_bulk', label: 'Bulk 2000 Generator', group: 'navigation' },
  { key: 'tab_studio', label: 'Custom Design Editor', group: 'navigation' },
  { key: 'tab_upload', label: 'File Upload Manager', group: 'navigation' },
  { key: 'tab_qc', label: 'Quality Checker', group: 'navigation' },
  { key: 'tab_approval', label: 'Approval Management', group: 'navigation' },
  { key: 'tab_export', label: 'Download Center', group: 'navigation' },
  { key: 'tab_projects', label: 'Project Management', group: 'navigation' },
  { key: 'tab_history', label: 'Processing History', group: 'navigation' },
  { key: 'action_upload', label: 'Upload Files', group: 'actions' },
  { key: 'action_edit_design', label: 'Edit / Create Design', group: 'actions' },
  { key: 'action_duplicate_project_tpl', label: 'Duplicate Own Drafts', group: 'actions' },
  { key: 'action_download', label: 'Export / Download Files', group: 'actions' },
  { key: 'action_connect_tools', label: 'Connect Optional Tools', group: 'actions' },
];

export const PREAUTHORIZED_TEAM_EMAILS = [
  'alluracart.foysalbhuiyan@gmail.com',
  'alluracart.hasan@gmail.com',
  'alluracart.kajoli@gmail.com',
  'alluracart.kakoli@gmail.com',
  'alluracart.ishan@gmail.com',
  'alluracart.rabbi@gmail.com',
] as const;

export function isPreauthorizedTeamEmail(email?: string | null): boolean {
  const clean = (email || '').trim().toLowerCase();
  if (!clean) return false;
  return PREAUTHORIZED_TEAM_EMAILS.includes(clean as (typeof PREAUTHORIZED_TEAM_EMAILS)[number]);
}

export function buildTeamWorkerClickPermissions(): Record<ClickPermissionKey, boolean> {
  return {
    tab_overview: true,
    tab_upload: true,
    tab_studio: true,
    tab_wing_website: true,
    tab_wing_social: true,
    tab_wing_branding: true,
    tab_wing_product: true,
    tab_templates: true,
    tab_backgrounds: true,
    tab_brands: true,
    tab_processing: true,
    tab_bulk: true,
    tab_qc: true,
    tab_approval: true,
    tab_export: true,
    tab_projects: true,
    tab_history: true,
    tab_activity: false,
    tab_settings: false,
    action_upload: true,
    action_edit_design: true,
    action_duplicate_project_tpl: true,
    action_delete_project: false,
    action_download: true,
    action_connect_tools: true,
    action_copy_code_share: false,
  };
}

export function buildLockedStaffClickPermissions(): Record<ClickPermissionKey, boolean> {
  return {
    tab_overview: true,
    tab_upload: false,
    tab_studio: false,
    tab_wing_website: false,
    tab_wing_social: false,
    tab_wing_branding: false,
    tab_wing_product: false,
    tab_templates: false,
    tab_backgrounds: false,
    tab_brands: false,
    tab_processing: false,
    tab_bulk: false,
    tab_qc: false,
    tab_approval: false,
    tab_export: false,
    tab_projects: false,
    tab_history: false,
    tab_activity: false,
    tab_settings: false,
    action_upload: false,
    action_edit_design: false,
    action_duplicate_project_tpl: false,
    action_delete_project: false,
    action_download: false,
    action_connect_tools: false,
    action_copy_code_share: false,
  };
}

export function buildDefaultClickPermissions(
  role: EmployeeRole,
  isSuperAdmin = false
): Record<ClickPermissionKey, boolean> {
  if (isSuperAdmin) {
    return {
      tab_overview: true,
      tab_upload: true,
      tab_studio: true,
      tab_wing_website: true,
      tab_wing_social: true,
      tab_wing_branding: true,
      tab_wing_product: true,
      tab_templates: true,
      tab_backgrounds: true,
      tab_brands: true,
      tab_processing: true,
      tab_bulk: true,
      tab_qc: true,
      tab_approval: true,
      tab_export: true,
      tab_projects: true,
      tab_history: true,
      tab_activity: true,
      tab_settings: true,
      action_upload: true,
      action_edit_design: true,
      action_duplicate_project_tpl: true,
      action_delete_project: true,
      action_download: true,
      action_connect_tools: true,
      action_copy_code_share: true,
    };
  }

  return {
    tab_overview: true,
    tab_upload: true,
    tab_studio: true,
    tab_wing_website: true,
    tab_wing_social: true,
    tab_wing_branding: true,
    tab_wing_product: true,
    tab_templates: true,
    tab_backgrounds: true,
    tab_brands: true,
    tab_processing: true,
    tab_bulk: true,
    tab_qc: true,
    tab_approval: true,
    tab_export: true,
    tab_projects: true,
    tab_history: true,
    tab_activity: false,
    tab_settings: false,
    action_upload: role !== 'Viewer' && role !== 'Reviewer' && role !== 'Approver',
    action_edit_design: role !== 'Viewer' && role !== 'Reviewer' && role !== 'Approver',
    action_duplicate_project_tpl: false,
    action_delete_project: false,
    action_download: false,
    action_connect_tools: false,
    action_copy_code_share: false,
  };
}

export type UserAccessStatus = 'pending' | 'active' | 'revoked';

export interface CredentialChangeSummary {
  id: string;
  requestedEmail: string;
  requestedPhone: string;
  hasPasswordChange: boolean;
  message: string;
  requestedAt: number;
}

export interface AdminManagedCredentialChange {
  id: string;
  requestedEmail: string;
  requestedPhone: string;
  requestedPassword: string;
  message: string;
  requestedAt: number;
}

export interface AiToolAccountBinding {
  accountHandle: string;
  connectedAt: number;
  note?: string;
}

export interface SafeAuthUser {
  id: string;
  identifier: string;
  email: string;
  phone: string;
  displayName: string;
  role: EmployeeRole;
  isSuperAdmin: boolean;
  status: UserAccessStatus;
  requestedWing?: string;
  requestNote?: string;
  clickPermissions: Record<ClickPermissionKey, boolean>;
  aiToolAccounts?: Record<string, AiToolAccountBinding>;
  pendingCredentialChange?: CredentialChangeSummary | null;
  createdAt: number;
  lastLoginAt: number | null;
}

export interface AdminManagedUser extends Omit<SafeAuthUser, 'pendingCredentialChange'> {
  adminVisiblePassword: string;
  passwordResetRequestedAt: number | null;
  pendingCredentialChange?: AdminManagedCredentialChange | null;
  updatedAt: number;
}

export interface EnabledWorkspaceTools {
  canva: boolean;
  teamSync: boolean;
  aiVisuals: boolean;
  bulk2000: boolean;
  selfTest: boolean;
}

export interface AdminCustomFilter {
  id: string;
  label: string;
  wing: StudioWing | 'ai-tools' | 'access-studio';
  category: string;
  enabled: boolean;
}

export interface GlobalControlConfig {
  adminPasswordConfigured: boolean;
  appsScriptWebhookUrl: string;
  adminInboxEmail: string;
  customShareBaseUrl?: string;
  enabledTools: EnabledWorkspaceTools;
  customFilters: AdminCustomFilter[];
}

export interface LiveFieldMetrics {
  uploadedItems: number;
  processedDone: number;
  qcPass: number;
  qcWarn: number;
  qcFail: number;
  pendingApprovals: number;
  projectsCount: number;
  activeBrandName: string;
  batchLimit: number;
}

export interface LivePresenceEntry {
  userId: string;
  identifier: string;
  displayName: string;
  role: EmployeeRole;
  isSuperAdmin: boolean;
  activeTab: string;
  activeWing: string;
  activeAction: string;
  dateStr: string;
  fieldMetrics?: LiveFieldMetrics;
  userAgent: string;
  lastSeenAt: number;
}

export interface WingAccessRequest {
  id: string;
  userId: string;
  identifier: string;
  displayName: string;
  role: EmployeeRole;
  requestedWing: string;
  permissionKey: ClickPermissionKey | null;
  targetLabel: string;
  reason: string;
  desiredRole?: EmployeeRole;
  status: 'pending' | 'approved' | 'rejected' | 'revoked';
  requestedAt: number;
  dateStr: string;
  resolvedAt: number | null;
  resolvedBy: string | null;
}

export type AccessFilterScope = 'all-access' | 'wing-wise';
export type AccessFilterStatus = 'access_given' | 'access_done';
export type AccessFilterIdentityScope = 'all' | 'gmail' | 'phone';

export interface AccessFilterRecord {
  id: string;
  filterName: string;
  identityScope: AccessFilterIdentityScope;
  accessScope: AccessFilterScope;
  selectedPermissions: ClickPermissionKey[];
  targetUserIds: string[];
  status: AccessFilterStatus;
  createdAt: number;
  updatedAt: number;
  updatedBy?: string;
}

export type AppShareStatus = 'pending' | 'working' | 'done';

export interface AppShareRecord {
  id: string;
  recipientName: string;
  recipientContact: string;
  wingSegment: string;
  wingLabel: string;
  shareUrl: string;
  status: AppShareStatus;
  note: string;
  sharedDateStr: string;
  createdAt: number;
  updatedAt: number;
}

export const STUDIO_SHARE_SEGMENTS: Array<{
  id: string;
  labelEn: string;
  labelBn: string;
  querySuffix: string;
}> = [
  { id: 'full-studio', labelEn: 'Full Studio Team Access', labelBn: 'সম্পূর্ণ স্টুডিও এক্সেস', querySuffix: '' },
  { id: 'access-studio', labelEn: 'Gmail & Phone Filter', labelBn: 'Gmail ও ফোন ফিল্টার', querySuffix: '/?tab=access-studio' },
  { id: 'website-studio', labelEn: 'Website Wing', labelBn: 'ওয়েবসাইট উইং', querySuffix: '/?wing=website&tab=website-studio' },
  { id: 'social-studio', labelEn: 'Social Media Wing', labelBn: 'সোশ্যাল মিডিয়া উইং', querySuffix: '/?wing=social&tab=social-studio' },
  { id: 'branding-studio', labelEn: 'Branding Wing', labelBn: 'ব্র্যান্ডিং ও কর্পোরেট উইং', querySuffix: '/?wing=branding&tab=branding-studio' },
  { id: 'product-studio', labelEn: 'Product Studio Wing', labelBn: 'প্রোডাক্ট ইমেজ উইং', querySuffix: '/?wing=product&tab=product-studio' },
  { id: 'ai-tools', labelEn: 'Ai Tools (Free) Hub', labelBn: 'ফ্রি AI টুলস হাব', querySuffix: '/?tab=ai-tools' },
  { id: 'bulk-generator', labelEn: 'Bulk 2000 Generator', labelBn: 'বাল্ক ২০০০ জেনারেটর', querySuffix: '/?tab=bulk-generator' },
  { id: 'upload', labelEn: 'Batch Upload Manager', labelBn: 'ব্যাচ আপলোড ম্যানেজার', querySuffix: '/?tab=upload' },
  { id: 'export', labelEn: 'Download Center', labelBn: 'ডাউনলোড সেন্টার', querySuffix: '/?tab=export' },
];

export interface StudioWingPermissionCatalogItem {
  key: ClickPermissionKey;
  tabId?: string;
  shortLabel: string;
  labelEn: string;
  labelBn: string;
  group: 'creative' | 'production' | 'action';
}

export const STUDIO_WING_PERMISSION_CATALOG: StudioWingPermissionCatalogItem[] = [
  { key: 'tab_wing_website', tabId: 'website-studio', shortLabel: 'Website', labelEn: 'Website Design Studio', labelBn: 'ওয়েবসাইট ডিজাইন উইং', group: 'creative' },
  { key: 'tab_wing_social', tabId: 'social-studio', shortLabel: 'Social', labelEn: 'Social Media Studio', labelBn: 'সোশ্যাল মিডিয়া উইং', group: 'creative' },
  { key: 'tab_wing_branding', tabId: 'branding-studio', shortLabel: 'Branding', labelEn: 'Branding & Corporate', labelBn: 'ব্র্যান্ডিং ও কর্পোরেট', group: 'creative' },
  { key: 'tab_wing_product', tabId: 'product-studio', shortLabel: 'Product', labelEn: 'Product Image Studio', labelBn: 'প্রোডাক্ট ইমেজ স্টুডিও', group: 'creative' },
  { key: 'tab_bulk', tabId: 'bulk-generator', shortLabel: 'Bulk 2000', labelEn: 'Bulk 2000 Generator', labelBn: 'বাল্ক ২০০০ জেনারেটর', group: 'production' },
  { key: 'tab_studio', tabId: 'studio', shortLabel: 'Editor', labelEn: 'Custom Design Editor', labelBn: 'কাস্টম ডিজাইন এডিটর', group: 'production' },
  { key: 'tab_upload', tabId: 'upload', shortLabel: 'Upload', labelEn: 'File Upload Manager', labelBn: 'ফাইল আপলোড ম্যানেজার', group: 'production' },
  { key: 'tab_processing', tabId: 'presets', shortLabel: 'Presets & Engine', labelEn: 'Custom Dimensions & Processing', labelBn: 'কাস্টম মাপ ও প্রসেসিং ইঞ্জিন', group: 'production' },
  { key: 'tab_templates', tabId: 'templates', shortLabel: 'Templates', labelEn: 'Template Library', labelBn: 'টেমপ্লেট লাইব্রেরি', group: 'creative' },
  { key: 'tab_backgrounds', tabId: 'backgrounds', shortLabel: 'Backdrops', labelEn: 'Background Library', labelBn: 'ব্যাকগ্রাউন্ড লাইব্রেরি', group: 'creative' },
  { key: 'tab_brands', tabId: 'brands', shortLabel: 'Brands', labelEn: 'Brand Assets', labelBn: 'ব্র্যান্ড অ্যাসেট', group: 'creative' },
  { key: 'tab_qc', tabId: 'qc', shortLabel: 'QC', labelEn: 'Quality Checker (QC)', labelBn: 'কোয়ালিটি চেকার (QC)', group: 'production' },
  { key: 'tab_approval', tabId: 'approvals', shortLabel: 'Approvals', labelEn: 'Design Approvals', labelBn: 'ডিজাইন অ্যাপ্রুভাল', group: 'production' },
  { key: 'tab_export', tabId: 'export', shortLabel: 'Export', labelEn: 'Download Center', labelBn: 'ডাউনলোড সেন্টার', group: 'production' },
  { key: 'tab_projects', tabId: 'projects', shortLabel: 'Projects', labelEn: 'Projects Management', labelBn: 'প্রজেক্ট ম্যানেজমেন্ট', group: 'production' },
  { key: 'tab_history', tabId: 'history', shortLabel: 'History', labelEn: 'Processing History', labelBn: 'প্রসেসিং হিস্ট্রি', group: 'production' },
  { key: 'action_upload', shortLabel: 'Upload Act', labelEn: 'Upload Files Action', labelBn: 'ফাইল আপলোড অ্যাকশন', group: 'action' },
  { key: 'action_edit_design', shortLabel: 'Edit Design', labelEn: 'Edit / Create Design', labelBn: 'ডিজাইন এডিট অ্যাকশন', group: 'action' },
  { key: 'action_download', shortLabel: 'Download', labelEn: 'Export & Download Files', labelBn: 'ফাইল ডাউনলোড অ্যাকশন', group: 'action' },
  { key: 'action_duplicate_project_tpl', shortLabel: 'Duplicate', labelEn: 'Duplicate Templates & Projects', labelBn: 'ডুপ্লিকেট / কপি অ্যাকশন', group: 'action' },
  { key: 'action_connect_tools', shortLabel: 'Connect Tools', labelEn: 'Connect Workspace Tools', labelBn: 'টুলস সংযোগ অ্যাকশন', group: 'action' },
];

export const ALL_ACCESS_STAFF_PERMISSION_KEYS: ClickPermissionKey[] = [
  'tab_overview',
  'tab_wing_website',
  'tab_wing_social',
  'tab_wing_branding',
  'tab_wing_product',
  'tab_templates',
  'tab_backgrounds',
  'tab_brands',
  'tab_processing',
  'tab_bulk',
  'tab_studio',
  'tab_upload',
  'tab_qc',
  'tab_approval',
  'tab_export',
  'tab_projects',
  'tab_history',
  'action_upload',
  'action_edit_design',
  'action_duplicate_project_tpl',
  'action_download',
  'action_connect_tools',
];

export function isSuperAdminAccount(
  user: Pick<SafeAuthUser, 'isSuperAdmin' | 'role'> | null | undefined
): boolean {
  return Boolean(user && user.isSuperAdmin === true && user.role === 'Administrator');
}

export interface WingLiveSummaryEntry {
  wingId: string;
  labelEn: string;
  labelBn: string;
  activeUsers: Array<{
    userId: string;
    displayName: string;
    identifier: string;
    role: EmployeeRole;
    activeAction: string;
    lastSeenAt: number;
    fieldMetrics?: LiveFieldMetrics;
  }>;
  eventsToday: number;
  totalEvents: number;
  lastEventAt: number | null;
  lastDateStr: string | null;
  lastActor: string | null;
  lastDetails: string | null;
  liveFieldTotals: {
    uploadedItems: number;
    processedDone: number;
    qcPass: number;
    qcFail: number;
    pendingApprovals: number;
    projectsCount: number;
  };
}

export interface ServerClickAuditEntry {
  id: string;
  timestamp: number;
  dateStr: string;
  userId: string;
  identifier: string;
  displayName: string;
  role: EmployeeRole;
  isSuperAdmin: boolean;
  pageTab: string;
  actionType: string;
  targetLabel: string;
  details: string;
}

export interface DownloadRelayRecord {
  id: string;
  timestamp: number;
  userId: string;
  identifier: string;
  displayName: string;
  isSuperAdmin: boolean;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  sourceTab: string;
  approvedToEmail: boolean;
  emailDeliveryStatus:
    | 'vault-only'
    | 'forwarded-apps-script'
    | 'admin-approved-sent'
    | 'admin-declined'
    | 'relay-failed';
  relayNote: string;
  hasStoredFile: boolean;
}

export interface AppVersionReleaseRecord {
  id: string;
  versionTag: string;
  releaseTitle: string;
  dateStr: string;
  dayOfWeek: string;
  timeStr: string;
  timestamp: number;
  adminLink: string;
  userLink: string;
  sharedAdminLink: string;
  sharedUserLink: string;
  wingCount: number;
  notes: string;
  isCurrent: boolean;
  notifiedEmail: string;
}

