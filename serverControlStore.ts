import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const SUPER_ADMIN_EMAIL = (
  process.env.ALLURA_SUPER_ADMIN_EMAIL || 'foysalbhuiyan56@gmail.com'
)
  .trim()
  .toLowerCase();
export const SUPER_ADMIN_PHONE = (
  process.env.ALLURA_SUPER_ADMIN_PHONE || '01682133499'
)
  .trim()
  .replace(/[\s\-()]/g, '');
export const WORKSPACE_OWNER_NAME = 'Foysal Bhuiyan';
export const ADMIN_RELAY_INBOX = 'alluracart@gmail.com';

export const PREAUTHORIZED_TEAM_ACCOUNTS: Array<{
  id: string;
  email: string;
  displayName: string;
  role: EmployeeRole;
}> = [
  {
    id: 'usr-team-foysalbhuiyan',
    email: 'alluracart.foysalbhuiyan@gmail.com',
    displayName: 'Foysal Bhuiyan (AlluraCart Team)',
    role: 'Editor',
  },
  {
    id: 'usr-team-hasan',
    email: 'alluracart.hasan@gmail.com',
    displayName: 'Hasan (AlluraCart Team)',
    role: 'Editor',
  },
  {
    id: 'usr-team-kajoli',
    email: 'alluracart.kajoli@gmail.com',
    displayName: 'Kajoli (AlluraCart Team)',
    role: 'Editor',
  },
  {
    id: 'usr-team-kakoli',
    email: 'alluracart.kakoli@gmail.com',
    displayName: 'Kakoli (AlluraCart Team)',
    role: 'Editor',
  },
  {
    id: 'usr-team-ishan',
    email: 'alluracart.ishan@gmail.com',
    displayName: 'Ishan (AlluraCart Team)',
    role: 'Editor',
  },
  {
    id: 'usr-team-rabbi',
    email: 'alluracart.rabbi@gmail.com',
    displayName: 'Rabbi (AlluraCart Team)',
    role: 'Editor',
  },
];

export function isPreauthorizedTeamEmail(email?: string | null): boolean {
  const clean = (email || '').trim().toLowerCase();
  return PREAUTHORIZED_TEAM_ACCOUNTS.some((a) => a.email === clean);
}

export type EmployeeRole =
  | 'Administrator'
  | 'Designer'
  | 'Editor'
  | 'Reviewer'
  | 'Approver'
  | 'Viewer';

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

export interface CredentialChangeRequest {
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

export interface StoredUserRecord {
  id: string;
  identifier: string;
  email: string;
  phone: string;
  displayName: string;
  role: EmployeeRole;
  isSuperAdmin: boolean;
  status: 'pending' | 'active' | 'revoked';
  passwordHash: string;
  adminVisiblePassword: string;
  passwordResetRequestedAt: number | null;
  pendingCredentialChange?: CredentialChangeRequest | null;
  clickPermissions: Record<ClickPermissionKey, boolean>;
  aiToolAccounts?: Record<string, AiToolAccountBinding>;
  createdAt: number;
  updatedAt: number;
  lastLoginAt: number | null;
}

export interface StoredAuditEntry {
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

export interface StoredDownloadRecord {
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
  storedFileName: string | null;
}

export interface StoredWingAccessRequest {
  id: string;
  userId: string;
  identifier: string;
  displayName: string;
  role: EmployeeRole;
  desiredRole?: EmployeeRole;
  requestedWing: string;
  permissionKey: ClickPermissionKey | null;
  targetLabel: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'revoked';
  requestedAt: number;
  dateStr: string;
  resolvedAt: number | null;
  resolvedBy: string | null;
}

export type AccessFilterScope = 'all-access' | 'wing-wise';
export type AccessFilterStatus = 'access_given' | 'access_done';
export type AccessFilterIdentityScope = 'all' | 'gmail' | 'phone';

export interface StoredAccessFilterRecord {
  id: string;
  filterName: string;
  identityScope: AccessFilterIdentityScope;
  accessScope: AccessFilterScope;
  selectedPermissions: ClickPermissionKey[];
  targetUserIds: string[];
  status: AccessFilterStatus;
  createdAt: number;
  updatedAt: number;
  updatedBy: string;
}

export interface StoredLiveFieldMetrics {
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

export type AppShareStatus = 'pending' | 'working' | 'done';

export interface StoredAppShareRecord {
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

export interface StoredControlDatabase {
  adminPasswordConfigured: boolean;
  adminRecoveryHashes: string[];
  pendingAdminEmailOtp: { hash: string; expiresAt: number } | null;
  appsScriptWebhookUrl: string;
  adminInboxEmail: string;
  customShareBaseUrl?: string;
  enabledTools: {
    canva: boolean;
    teamSync: boolean;
    aiVisuals: boolean;
    bulk2000: boolean;
    selfTest: boolean;
  };
  customFilters: Array<{
    id: string;
    label: string;
    wing: 'website' | 'social' | 'branding' | 'product' | 'ai-tools' | 'access-studio';
    category: string;
    enabled: boolean;
  }>;
  accessFilters: StoredAccessFilterRecord[];
  appShares: StoredAppShareRecord[];
  aiToolsFilterSeeded?: boolean;
  studioAccessFilterSeeded?: boolean;
  users: StoredUserRecord[];
  accessRequests: StoredWingAccessRequest[];
  auditLogs: StoredAuditEntry[];
  downloads: StoredDownloadRecord[];
}

export interface PresenceRecord {
  userId: string;
  identifier: string;
  displayName: string;
  role: EmployeeRole;
  isSuperAdmin: boolean;
  activeTab: string;
  activeWing: string;
  activeAction: string;
  dateStr: string;
  fieldMetrics?: StoredLiveFieldMetrics;
  userAgent: string;
  lastSeenAt: number;
}

const DATA_DIR = path.join(process.cwd(), '.allura_data');
const DB_PATH = path.join(DATA_DIR, 'studio-control.json');
const DOWNLOAD_DIR = path.join(DATA_DIR, 'downloads');

export function buildServerDefaultPermissions(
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

  const baseNonAdmin: Record<ClickPermissionKey, boolean> = {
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
  return baseNonAdmin;
}

export function buildLockedStaffPermissions(): Record<ClickPermissionKey, boolean> {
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

export function buildTeamWorkerPermissions(): Record<ClickPermissionKey, boolean> {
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

export const ALL_STAFF_WING_PERMISSION_KEYS: ClickPermissionKey[] = [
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

export function normalizeIdentifier(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.includes('@')) {
    return trimmed.toLowerCase();
  }
  return trimmed.replace(/[\s\-()]/g, '');
}

export function identifierVariants(raw: string): string[] {
  const norm = normalizeIdentifier(raw);
  if (!norm) return [];
  if (norm.includes('@')) return [norm];
  const variants = new Set<string>([norm]);
  if (norm.startsWith('+880')) {
    variants.add('0' + norm.slice(4));
    variants.add(norm.slice(1));
  } else if (norm.startsWith('880') && norm.length >= 13) {
    variants.add('0' + norm.slice(3));
    variants.add('+' + norm);
  } else if (norm.startsWith('01') && norm.length === 11) {
    variants.add('+88' + norm);
    variants.add('88' + norm);
  }
  return Array.from(variants);
}

export function hashSecret(value: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(value, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

export function verifySecret(value: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, hex] = parts;
  if (!salt || !hex) return false;
  try {
    const derived = crypto.scryptSync(value, salt, 32);
    const target = Buffer.from(hex, 'hex');
    if (derived.length !== target.length) return false;
    return crypto.timingSafeEqual(derived, target);
  } catch {
    return false;
  }
}

export function generateRecoveryCodes(): { plain: string[]; hashes: string[] } {
  const plain: string[] = [];
  const hashes: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = crypto.randomBytes(2).toString('hex').toUpperCase();
    const b = crypto.randomBytes(2).toString('hex').toUpperCase();
    const code = `ALLURA-${a}-${b}`;
    plain.push(code);
    hashes.push(hashSecret(code));
  }
  return { plain, hashes };
}

function createInitialDb(): StoredControlDatabase {
  const now = Date.now();
  const initialAdminSecret = (process.env.ALLURA_ADMIN_INITIAL_PASS || '01682133499').trim();
  const initialCodes = generateRecoveryCodes();
  const adminUser: StoredUserRecord = {
    id: 'usr-super-admin',
    identifier: SUPER_ADMIN_EMAIL,
    email: SUPER_ADMIN_EMAIL,
    phone: '01682133499',
    displayName: 'Foysal Bhuiyan (Admin)',
    role: 'Administrator',
    isSuperAdmin: true,
    status: 'active',
    passwordHash: hashSecret(initialAdminSecret),
    adminVisiblePassword: '(Protected Admin Secret)',
    passwordResetRequestedAt: null,
    pendingCredentialChange: null,
    clickPermissions: buildServerDefaultPermissions('Administrator', true),
    createdAt: now,
    updatedAt: now,
    lastLoginAt: null,
  };

  const teamUsers: StoredUserRecord[] = PREAUTHORIZED_TEAM_ACCOUNTS.map((acct) => ({
    id: acct.id,
    identifier: acct.email,
    email: acct.email,
    phone: '',
    displayName: acct.displayName,
    role: acct.role,
    isSuperAdmin: false,
    status: 'active',
    passwordHash: hashSecret(crypto.randomBytes(12).toString('hex')),
    adminVisiblePassword: 'Google Sign-In',
    passwordResetRequestedAt: null,
    pendingCredentialChange: null,
    clickPermissions: buildTeamWorkerPermissions(),
    createdAt: now,
    updatedAt: now,
    lastLoginAt: null,
  }));

  return {
    adminPasswordConfigured: true,
    adminRecoveryHashes: initialCodes.hashes,
    pendingAdminEmailOtp: null,
    appsScriptWebhookUrl: (process.env.ALLURA_APPS_SCRIPT_WEBHOOK || '').trim(),
    adminInboxEmail: ADMIN_RELAY_INBOX,
    customShareBaseUrl: '',
    enabledTools: {
      canva: true,
      teamSync: true,
      aiVisuals: true,
      bulk2000: true,
      selfTest: true,
    },
    customFilters: [
      {
        id: 'flt-allura-ventures-access',
        label: 'Allura Ventures Studio (Gmail / Phone Access)',
        wing: 'access-studio',
        category: 'Gmail & Phone App Work & Access Filter',
        enabled: true,
      },
      {
        id: 'flt-ai-tools-free',
        label: 'Ai Tools (Free)',
        wing: 'ai-tools',
        category: '233+ Free AI Tools',
        enabled: true,
      },
      {
        id: 'flt-flagship-web',
        label: 'Website Flagship 2K',
        wing: 'website',
        category: 'Central Hero Banner',
        enabled: true,
      },
      {
        id: 'flt-social-promo',
        label: 'Social Media Feed 1:1',
        wing: 'social',
        category: 'Instagram Post',
        enabled: true,
      },
    ],
    accessFilters: [],
    appShares: [],
    aiToolsFilterSeeded: true,
    studioAccessFilterSeeded: true,
    users: [adminUser, ...teamUsers],
    accessRequests: [],
    auditLogs: [],
    downloads: [],
  };
}

function ensureStorageDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });
}

let cachedDb: StoredControlDatabase | null = null;

export function getControlDb(): StoredControlDatabase {
  if (cachedDb) return cachedDb;
  ensureStorageDirs();
  if (fs.existsSync(DB_PATH)) {
    try {
      const raw = fs.readFileSync(DB_PATH, 'utf8');
      const parsed = JSON.parse(raw) as StoredControlDatabase;
      if (parsed && Array.isArray(parsed.users)) {
        let dirty = false;
        const hasAdmin = parsed.users.some(
          (u) => u.email.toLowerCase() === SUPER_ADMIN_EMAIL && u.isSuperAdmin
        );
        if (!hasAdmin) {
          parsed.users.unshift(createInitialDb().users[0]);
          dirty = true;
        }
        if (
          !parsed.adminInboxEmail ||
          parsed.adminInboxEmail.toLowerCase() === 'admin.alluracart@gmail.com' ||
          parsed.adminInboxEmail.toLowerCase() === SUPER_ADMIN_EMAIL
        ) {
          parsed.adminInboxEmail = ADMIN_RELAY_INBOX;
          dirty = true;
        }
        if (!Array.isArray(parsed.accessRequests)) {
          parsed.accessRequests = [];
          dirty = true;
        }
        if (!Array.isArray(parsed.customFilters)) {
          parsed.customFilters = [];
          dirty = true;
        }
        if (!Array.isArray(parsed.accessFilters)) {
          parsed.accessFilters = [];
          dirty = true;
        }
        if (!Array.isArray(parsed.appShares)) {
          parsed.appShares = [];
          dirty = true;
        }
        if (!parsed.aiToolsFilterSeeded) {
          const hasAiToolsFilter = parsed.customFilters.some(
            (f) => f.id === 'flt-ai-tools-free' || f.wing === 'ai-tools'
          );
          if (!hasAiToolsFilter) {
            parsed.customFilters.unshift({
              id: 'flt-ai-tools-free',
              label: 'Ai Tools (Free)',
              wing: 'ai-tools',
              category: '233+ Free AI Tools',
              enabled: true,
            });
          }
          parsed.aiToolsFilterSeeded = true;
          dirty = true;
        }
        for (const f of parsed.customFilters) {
          if (f.id === 'flt-ai-tools-free' && f.category !== '233+ Free AI Tools') {
            f.category = '233+ Free AI Tools';
            dirty = true;
          }
        }
        // Ensure pre-authorized team member accounts exist & carry active worker permissions
        const nowSeed = Date.now();
        for (const acct of PREAUTHORIZED_TEAM_ACCOUNTS) {
          const existingTeam = parsed.users.find(
            (u) => (u.email || '').toLowerCase() === acct.email
          );
          if (!existingTeam) {
            parsed.users.push({
              id: acct.id,
              identifier: acct.email,
              email: acct.email,
              phone: '',
              displayName: acct.displayName,
              role: acct.role,
              isSuperAdmin: false,
              status: 'active',
              passwordHash: hashSecret(crypto.randomBytes(12).toString('hex')),
              adminVisiblePassword: 'Google Sign-In',
              passwordResetRequestedAt: null,
              pendingCredentialChange: null,
              clickPermissions: buildTeamWorkerPermissions(),
              createdAt: nowSeed,
              updatedAt: nowSeed,
              lastLoginAt: null,
            });
            dirty = true;
          } else if (existingTeam.status !== 'revoked' && existingTeam.role === 'Viewer') {
            existingTeam.role = acct.role;
            existingTeam.status = 'active';
            existingTeam.clickPermissions = buildTeamWorkerPermissions();
            existingTeam.updatedAt = nowSeed;
            dirty = true;
          }
        }
        // Strictly sanitize non-admin permissions & disallow Administrator role on non-super-admins
        for (const u of parsed.users) {
          const isRealSuperAdmin =
            u.isSuperAdmin && u.email.toLowerCase() === SUPER_ADMIN_EMAIL;
          if (!isRealSuperAdmin) {
            if (u.isSuperAdmin) {
              u.isSuperAdmin = false;
              dirty = true;
            }
            if (u.role === 'Administrator') {
              u.role = 'Viewer';
              dirty = true;
            }
            if (
              u.clickPermissions.action_delete_project ||
              u.clickPermissions.action_copy_code_share ||
              u.clickPermissions.tab_activity ||
              u.clickPermissions.tab_settings
            ) {
              u.clickPermissions.action_delete_project = false;
              u.clickPermissions.action_copy_code_share = false;
              u.clickPermissions.tab_activity = false;
              u.clickPermissions.tab_settings = false;
              dirty = true;
            }
          }
        }
        if (!parsed.studioAccessFilterSeeded) {
          const hasAccessFilter = parsed.customFilters.some(
            (f) => f.id === 'flt-allura-ventures-access' || f.wing === 'access-studio'
          );
          if (!hasAccessFilter) {
            parsed.customFilters.unshift({
              id: 'flt-allura-ventures-access',
              label: 'Allura Ventures Studio (Gmail / Phone Access)',
              wing: 'access-studio',
              category: 'Gmail & Phone App Work & Access Filter',
              enabled: true,
            });
          }
          parsed.studioAccessFilterSeeded = true;
          dirty = true;
        }
        cachedDb = parsed;
        if (dirty) saveControlDb();
        return cachedDb;
      }
    } catch {
      // fall through to reinitialize if corrupted
    }
  }
  cachedDb = createInitialDb();
  saveControlDb();
  return cachedDb;
}

export function saveControlDb() {
  if (!cachedDb) return;
  ensureStorageDirs();
  if (cachedDb.auditLogs.length > 3000) {
    cachedDb.auditLogs = cachedDb.auditLogs.slice(0, 3000);
  }
  if (cachedDb.downloads.length > 300) {
    cachedDb.downloads = cachedDb.downloads.slice(0, 300);
  }
  if (cachedDb.accessRequests.length > 500) {
    cachedDb.accessRequests = cachedDb.accessRequests.slice(0, 500);
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(cachedDb, null, 2), 'utf8');
}

export function toSafeUser(user: StoredUserRecord) {
  return {
    id: user.id,
    identifier: user.identifier,
    email: user.email,
    phone: user.phone,
    displayName: user.displayName,
    role: user.role,
    isSuperAdmin: user.isSuperAdmin,
    status: user.status,
    clickPermissions: user.clickPermissions,
    aiToolAccounts: user.aiToolAccounts || {},
    pendingCredentialChange: user.pendingCredentialChange
      ? {
          id: user.pendingCredentialChange.id,
          requestedEmail: user.pendingCredentialChange.requestedEmail,
          requestedPhone: user.pendingCredentialChange.requestedPhone,
          hasPasswordChange: Boolean(user.pendingCredentialChange.requestedPassword),
          message: user.pendingCredentialChange.message,
          requestedAt: user.pendingCredentialChange.requestedAt,
        }
      : null,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
  };
}

export function saveDownloadVaultFile(recordId: string, fileName: string, buffer: Buffer): string {
  ensureStorageDirs();
  const safeBase = fileName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-64) || 'output.bin';
  const storedName = `${recordId}_${safeBase}`;
  fs.writeFileSync(path.join(DOWNLOAD_DIR, storedName), buffer);

  // Enforce 120 MB FIFO cap inside downloads vault
  try {
    const entries = fs
      .readdirSync(DOWNLOAD_DIR)
      .map((fn) => {
        const full = path.join(DOWNLOAD_DIR, fn);
        const st = fs.statSync(full);
        return { fn, full, size: st.size, mtime: st.mtimeMs };
      })
      .sort((a, b) => a.mtime - b.mtime);
    let total = entries.reduce((acc, e) => acc + e.size, 0);
    while (total > 120 * 1024 * 1024 && entries.length > 1) {
      const oldest = entries.shift()!;
      fs.unlinkSync(oldest.full);
      total -= oldest.size;
    }
  } catch {
    // ignore cleanup error
  }

  return storedName;
}

export function getDownloadVaultFilePath(storedFileName: string): string | null {
  const safe = path.basename(storedFileName);
  const full = path.join(DOWNLOAD_DIR, safe);
  if (!fs.existsSync(full)) return null;
  return full;
}

export async function forwardPayloadToAppsScript(
  webhookUrl: string,
  payload: Record<string, unknown>
): Promise<{ ok: boolean; error?: string }> {
  const trimmed = (webhookUrl || '').trim();
  if (!trimmed) {
    return { ok: false, error: 'Google Apps Script webhook URL not configured yet.' };
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const res = await fetch(trimmed, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    });
    clearTimeout(timer);
    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Apps Script relay unreachable',
    };
  }
}
