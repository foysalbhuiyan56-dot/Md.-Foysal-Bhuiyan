import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Express, NextFunction, Request, Response } from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import { getApps as getFirebaseAdminApps, initializeApp as initFirebaseAdminApp } from 'firebase-admin/app';
import { getAuth as getFirebaseAdminAuth } from 'firebase-admin/auth';
import JSZip from 'jszip';
import { mountBulkAiRoutes } from './serverBulkAiRoutes.ts';
import type {
  AccessFilterIdentityScope,
  AccessFilterScope,
  AccessFilterStatus,
  AppShareStatus,
  ClickPermissionKey,
  EmployeeRole,
  PresenceRecord,
  StoredAccessFilterRecord,
  StoredAppShareRecord,
  StoredLiveFieldMetrics,
  StoredUserRecord,
  StoredWingAccessRequest,
} from './serverControlStore.ts';
import {
  ADMIN_RELAY_INBOX,
  ALL_STAFF_WING_PERMISSION_KEYS,
  SUPER_ADMIN_EMAIL,
  SUPER_ADMIN_PHONE,
  WORKSPACE_OWNER_NAME,
  buildLockedStaffPermissions,
  buildServerDefaultPermissions,
  forwardPayloadToAppsScript,
  generateRecoveryCodes,
  getControlDb,
  getDownloadVaultFilePath,
  hashSecret,
  identifierVariants,
  normalizeIdentifier,
  saveControlDb,
  saveDownloadVaultFile,
  toSafeUser,
  verifySecret,
} from './serverControlStore.ts';

interface AuthSessionRecord {
  token: string;
  userId: string;
  expiresAt: number;
}

const SESSION_FILE = path.join(process.cwd(), '.allura_data', 'sessions.json');
const authSessions = new Map<string, AuthSessionRecord>();
const livePresenceMap = new Map<string, PresenceRecord>();

function getFirebaseProjectId(): string {
  try {
    const raw = fs.readFileSync(path.join(process.cwd(), 'firebase-applet-config.json'), 'utf8');
    const parsed = JSON.parse(raw) as { projectId?: string };
    return parsed.projectId || '';
  } catch {
    return process.env.GOOGLE_CLOUD_PROJECT || '';
  }
}

function getFirebaseAuthVerifier() {
  const projectId = getFirebaseProjectId();
  const app =
    getFirebaseAdminApps().length > 0
      ? getFirebaseAdminApps()[0]
      : initFirebaseAdminApp(projectId ? { projectId } : undefined);
  return getFirebaseAdminAuth(app);
}

function loadPersistedSessions() {
  try {
    if (!fs.existsSync(SESSION_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(SESSION_FILE, 'utf8')) as AuthSessionRecord[];
    if (Array.isArray(raw)) {
      const now = Date.now();
      for (const s of raw) {
        if (s?.token && s?.userId && s.expiresAt > now) {
          authSessions.set(s.token, s);
        }
      }
    }
  } catch {
    // ignore corrupt session store
  }
}

function savePersistedSessions() {
  try {
    fs.mkdirSync(path.dirname(SESSION_FILE), { recursive: true });
    const now = Date.now();
    const list = Array.from(authSessions.values()).filter((s) => s.expiresAt > now);
    fs.writeFileSync(SESSION_FILE, JSON.stringify(list), 'utf8');
  } catch {
    // ignore
  }
}

loadPersistedSessions();

function parseReqCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie || '';
  const out: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

function isSecureRequest(req: Request): boolean {
  const xfProto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  return req.secure || xfProto.includes('https');
}

function setSessionCookie(req: Request, res: Response, token: string) {
  const https = isSecureRequest(req);
  res.cookie('allura_auth_sid', token, {
    httpOnly: true,
    secure: https,
    sameSite: https ? 'none' : 'lax',
    maxAge: 14 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

function clearSessionCookie(req: Request, res: Response) {
  const https = isSecureRequest(req);
  res.clearCookie('allura_auth_sid', {
    httpOnly: true,
    secure: https,
    sameSite: https ? 'none' : 'lax',
    path: '/',
  });
}

function createSessionForUser(userId: string): string {
  const token = crypto.randomBytes(28).toString('hex');
  authSessions.set(token, {
    token,
    userId,
    expiresAt: Date.now() + 14 * 24 * 60 * 60 * 1000,
  });
  savePersistedSessions();
  return token;
}

function getSessionTokenFromReq(req: Request): string | null {
  const headerToken = req.headers['x-allura-auth-token'];
  if (typeof headerToken === 'string' && headerToken.trim()) {
    return headerToken.trim();
  }
  const cookies = parseReqCookies(req);
  if (cookies['allura_auth_sid']) return cookies['allura_auth_sid'];
  return null;
}

function resolveSessionUserAnyStatus(req: Request): StoredUserRecord | null {
  const token = getSessionTokenFromReq(req);
  if (!token) return null;
  const sess = authSessions.get(token);
  if (!sess || sess.expiresAt <= Date.now()) {
    if (sess) {
      authSessions.delete(token);
      savePersistedSessions();
    }
    return null;
  }
  const db = getControlDb();
  return db.users.find((u) => u.id === sess.userId) || null;
}

function resolveAuthenticatedUser(req: Request): StoredUserRecord | null {
  const user = resolveSessionUserAnyStatus(req);
  if (!user || user.status !== 'active') return null;
  return user;
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = resolveAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  (req as Request & { alluraUser?: StoredUserRecord }).alluraUser = user;
  next();
}

function isSuperAdminUser(user: StoredUserRecord | null | undefined): boolean {
  if (!user || !user.isSuperAdmin) return false;
  if (user.email.toLowerCase() === SUPER_ADMIN_EMAIL) return true;
  return Boolean(user.phone && identifierVariants(user.phone).includes(SUPER_ADMIN_PHONE));
}

function sanitizeAccessFiltersForViewer(
  filters: StoredAccessFilterRecord[],
  isAdmin: boolean
) {
  if (isAdmin) return filters;
  return filters.map((f) => ({
    id: f.id,
    filterName: f.filterName,
    identityScope: f.identityScope,
    accessScope: f.accessScope,
    selectedPermissions: f.selectedPermissions,
    targetUserIds: [] as string[],
    status: f.status,
    createdAt: f.createdAt,
    updatedAt: f.updatedAt,
  }));
}

function requireSuperAdmin(req: Request, res: Response, next: NextFunction) {
  const user = resolveAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (!isSuperAdminUser(user)) {
    res.status(403).json({
      error: 'Restricted — Only authorized account holds access.',
    });
    return;
  }
  (req as Request & { alluraUser?: StoredUserRecord }).alluraUser = user;
  next();
}

const ALLOWED_REQUESTABLE_PERMS = new Set<ClickPermissionKey>([
  'tab_overview',
  'tab_upload',
  'tab_studio',
  'tab_wing_website',
  'tab_wing_social',
  'tab_wing_branding',
  'tab_wing_product',
  'tab_templates',
  'tab_backgrounds',
  'tab_brands',
  'tab_processing',
  'tab_bulk',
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
]);

const WING_CATALOG: Array<{ wingId: string; labelEn: string; labelBn: string }> = [
  { wingId: 'overview', labelEn: 'Dashboard Overview', labelBn: 'ড্যাশবোর্ড ওভারভিউ' },
  { wingId: 'master-automation', labelEn: 'Master Wings Automation (12 Wings)', labelBn: '১২টি মাস্টার উইং অটোমেশন' },
  { wingId: 'website-studio', labelEn: 'Website Wing', labelBn: 'ওয়েবসাইট উইং' },
  { wingId: 'social-studio', labelEn: 'Social Media Wing', labelBn: 'সোশ্যাল মিডিয়া উইং' },
  { wingId: 'branding-studio', labelEn: 'Branding Wing', labelBn: 'ব্র্যান্ডিং ও কর্পোরেট' },
  { wingId: 'product-studio', labelEn: 'Product Studio Wing', labelBn: 'প্রোডাক্ট ইমেজ স্টুডিও' },
  { wingId: 'ai-tools', labelEn: 'Ai Tools (Free) Hub', labelBn: 'ফ্রি AI টুলস হাব' },
  { wingId: 'bulk-generator', labelEn: 'Bulk 2000 Generator', labelBn: 'বাল্ক ২০০০ জেনারেটর' },
  { wingId: 'studio', labelEn: 'Custom Design Studio', labelBn: 'ডিজাইন এডিটর' },
  { wingId: 'upload', labelEn: 'File Upload Manager', labelBn: 'ফাইল আপলোড ম্যানেজার' },
  { wingId: 'presets', labelEn: 'Image Processing', labelBn: 'ইমেজ প্রসেসিং' },
  { wingId: 'qc', labelEn: 'Quality Checker', labelBn: 'কোয়ালিটি চেকার (QC)' },
  { wingId: 'approvals', labelEn: 'Approvals Wing', labelBn: 'ডিজাইন অ্যাপ্রুভাল' },
  { wingId: 'export', labelEn: 'Download Center', labelBn: 'ডাউনলোড সেন্টার' },
  { wingId: 'order-tracker', labelEn: 'Order & Customer Auto-Reply', labelBn: 'অর্ডার ট্র্যাকার ও অটো-রিপ্লাই' },
  { wingId: 'projects', labelEn: 'Projects Wing', labelBn: 'প্রজেক্ট ম্যানেজমেন্ট' },
  { wingId: 'templates', labelEn: 'Template Library', labelBn: 'টেমপ্লেট লাইব্রেরি' },
  { wingId: 'backgrounds', labelEn: 'Background Library', labelBn: 'ব্যাকগ্রাউন্ড লাইব্রেরি' },
  { wingId: 'brands', labelEn: 'Brand Assets', labelBn: 'ব্র্যান্ড অ্যাসেট' },
  { wingId: 'history', labelEn: 'Processing History', labelBn: 'প্রসেসিং হিস্ট্রি' },
];

function sanitizeFieldMetrics(raw: unknown): StoredLiveFieldMetrics | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const clampNum = (v: unknown) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.min(100000, Math.round(n)) : 0;
  };
  return {
    uploadedItems: clampNum(obj.uploadedItems),
    processedDone: clampNum(obj.processedDone),
    qcPass: clampNum(obj.qcPass),
    qcWarn: clampNum(obj.qcWarn),
    qcFail: clampNum(obj.qcFail),
    pendingApprovals: clampNum(obj.pendingApprovals),
    projectsCount: clampNum(obj.projectsCount),
    activeBrandName: String(obj.activeBrandName || 'AlluraCart').slice(0, 60),
    batchLimit: clampNum(obj.batchLimit) || 2000,
  };
}

function findUserByIdentifier(users: StoredUserRecord[], rawIdentifier: string): StoredUserRecord | undefined {
  const variants = identifierVariants(rawIdentifier);
  if (variants.length === 0) return undefined;
  return users.find((u) => {
    const userCandidates = [
      ...(u.email ? [u.email.toLowerCase()] : []),
      ...(u.phone ? identifierVariants(u.phone) : []),
      ...identifierVariants(u.identifier),
    ];
    return variants.some((v) => userCandidates.includes(v));
  });
}

function appendAuditEntry(
  user: StoredUserRecord,
  pageTab: string,
  actionType: string,
  targetLabel: string,
  details: string
) {
  const db = getControlDb();
  const now = Date.now();
  const entry = {
    id: `aud-${now}-${crypto.randomBytes(3).toString('hex')}`,
    timestamp: now,
    dateStr: new Date(now).toISOString().slice(0, 10),
    userId: user.id,
    identifier: user.email || user.phone || user.identifier,
    displayName: user.displayName,
    role: user.role,
    isSuperAdmin: user.isSuperAdmin,
    pageTab: String(pageTab || 'overview').slice(0, 80),
    actionType: String(actionType || 'Click').slice(0, 80),
    targetLabel: String(targetLabel || '').slice(0, 120),
    details: String(details || '').slice(0, 400),
  };
  db.auditLogs.unshift(entry);
  saveControlDb();

  if (!user.isSuperAdmin && db.appsScriptWebhookUrl) {
    void forwardPayloadToAppsScript(db.appsScriptWebhookUrl, {
      action: 'audit_event',
      targetEmail: db.adminInboxEmail || ADMIN_RELAY_INBOX,
      entry,
    });
  }
}

export function mountControlRoutes(app: Express) {
  app.get('/api/auth/bootstrap', (req: Request, res: Response) => {
    const db = getControlDb();
    const user = resolveSessionUserAnyStatus(req);
    const isAdmin = Boolean(user && user.status === 'active' && isSuperAdminUser(user));
    res.json({
      adminConfigured: db.adminPasswordConfigured,
      superAdminEmail: isAdmin ? SUPER_ADMIN_EMAIL : '',
      adminInboxEmail: isAdmin ? db.adminInboxEmail || ADMIN_RELAY_INBOX : '',
      authenticatedUser: user ? toSafeUser(user) : null,
      enabledTools: db.enabledTools,
      customFilters: db.customFilters,
      accessFilters: sanitizeAccessFiltersForViewer(db.accessFilters || [], isAdmin),
    });
  });

  app.post('/api/auth/admin/setup', (req: Request, res: Response) => {
    const db = getControlDb();
    if (db.adminPasswordConfigured) {
      res.status(409).json({
        error: 'Super-Admin password is already configured. Please Sign In or use Reset Password.',
      });
      return;
    }

    const email = normalizeIdentifier(String(req.body?.email || SUPER_ADMIN_EMAIL));
    const password = String(req.body?.password || '');
    const phone = normalizeIdentifier(String(req.body?.phone || ''));
    const displayName = String(req.body?.displayName || WORKSPACE_OWNER_NAME).trim();

    if (email !== SUPER_ADMIN_EMAIL) {
      res.status(403).json({
        error: 'Only the authorized workspace owner account can initialize this setup.',
      });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const adminUser = db.users.find((u) => u.isSuperAdmin);
    if (!adminUser) {
      res.status(500).json({ error: 'Super-Admin record missing.' });
      return;
    }

    const recCodes = generateRecoveryCodes();
    adminUser.passwordHash = hashSecret(password);
    adminUser.adminVisiblePassword = '(Protected Admin Secret)';
    adminUser.phone = phone;
    adminUser.displayName = displayName || adminUser.displayName;
    adminUser.status = 'active';
    adminUser.lastLoginAt = Date.now();
    adminUser.updatedAt = Date.now();
    db.adminPasswordConfigured = true;
    db.adminRecoveryHashes = recCodes.hashes;
    saveControlDb();

    const token = createSessionForUser(adminUser.id);
    setSessionCookie(req, res, token);

    res.json({
      user: toSafeUser(adminUser),
      token,
      recoveryCodes: recCodes.plain,
      enabledTools: db.enabledTools,
      customFilters: db.customFilters,
      accessFilters: db.accessFilters || [],
    });
  });

  app.post('/api/auth/register', (req: Request, res: Response) => {
    const db = getControlDb();
    const rawEmail = String(req.body?.email || '').trim();
    const rawPhone = String(req.body?.phone || '').trim();
    const password = String(req.body?.password || '');
    const displayName = String(req.body?.displayName || '').trim();
    const requestedWing = String(req.body?.requestedWing || 'full-studio').trim().slice(0, 64);
    const requestNote = String(req.body?.requestNote || '').trim().slice(0, 300);

    const email = rawEmail ? normalizeIdentifier(rawEmail) : '';
    const phone = rawPhone ? normalizeIdentifier(rawPhone) : '';
    const identifier = email || phone;

    if (!identifier) {
      res.status(400).json({ error: 'Please provide an Email address or Phone number.' });
      return;
    }
    if (
      email === SUPER_ADMIN_EMAIL ||
      (phone && identifierVariants(phone).includes(SUPER_ADMIN_PHONE))
    ) {
      res.status(400).json({
        error: 'This email or phone number is unavailable. Please use your own Email or Phone.',
      });
      return;
    }
    if (password.length < 4) {
      res.status(400).json({ error: 'Password must be at least 4 characters.' });
      return;
    }

    const existing =
      (email && findUserByIdentifier(db.users, email)) ||
      (phone && findUserByIdentifier(db.users, phone));
    if (existing) {
      res.status(409).json({
        error: 'An account with this Email or Phone already exists. Please Sign In.',
      });
      return;
    }

    const now = Date.now();
    const newUser: StoredUserRecord = {
      id: `usr-${now}-${crypto.randomBytes(3).toString('hex')}`,
      identifier,
      email,
      phone,
      displayName: displayName || email || phone,
      role: 'Viewer',
      isSuperAdmin: false,
      status: 'pending',
      requestedWing: requestedWing || 'full-studio',
      ...(requestNote ? { requestNote } : {}),
      passwordHash: hashSecret(password),
      adminVisiblePassword: password,
      passwordResetRequestedAt: null,
      clickPermissions: buildLockedStaffPermissions(),
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
    };

    db.users.push(newUser);
    db.accessRequests.unshift({
      id: `req-${now}-${crypto.randomBytes(3).toString('hex')}`,
      userId: newUser.id,
      identifier: newUser.identifier,
      displayName: newUser.displayName,
      role: 'Viewer',
      requestedWing: requestedWing || 'full-studio',
      permissionKey: null,
      targetLabel: requestedWing && requestedWing !== 'full-studio' ? `Studio Access (${requestedWing})` : 'Studio Access Request',
      reason: requestNote || 'Invite link access request (Email/Phone Sign-Up)',
      status: 'pending',
      requestedAt: now,
      dateStr: new Date(now).toISOString().slice(0, 10),
      resolvedAt: null,
      resolvedBy: null,
    });
    saveControlDb();

    const token = createSessionForUser(newUser.id);
    setSessionCookie(req, res, token);

    appendAuditEntry(
      newUser,
      'auth',
      'Access Request Submitted',
      newUser.identifier,
      `Submitted access request (${requestedWing || 'full-studio'}) awaiting ${WORKSPACE_OWNER_NAME} approval.`
    );

    res.status(201).json({
      instantSignIn: false,
      pending: true,
      user: toSafeUser(newUser),
      token,
      enabledTools: db.enabledTools,
      customFilters: db.customFilters,
      accessFilters: [],
      message: `আপনার এক্সেস রিকোয়েস্ট অ্যাডমিন (${WORKSPACE_OWNER_NAME})-এর অনুমোদনের জন্য পাঠানো হয়েছে। অনুমোদন পাওয়ার পর অ্যাপ ব্যবহার করতে পারবেন।`,
    });
  });

  app.post('/api/auth/admin/google', async (req: Request, res: Response) => {
    const db = getControlDb();
    const idToken = String(req.body?.idToken || '').trim();
    if (!idToken) {
      res.status(400).json({ error: 'Google ID token প্রয়োজন।' });
      return;
    }
    try {
      const verifier = getFirebaseAuthVerifier();
      const decoded = await verifier.verifyIdToken(idToken);
      const email = String(decoded.email || '').trim().toLowerCase();
      if (!decoded.email_verified || email !== SUPER_ADMIN_EMAIL) {
        const adminStub = db.users.find((u) => u.isSuperAdmin) || db.users[0];
        if (adminStub) {
          appendAuditEntry(
            {
              ...adminStub,
              id: `blocked-google-${Date.now()}`,
              identifier: email || 'unknown-google',
              email: email || 'unknown',
              displayName: String(decoded.name || email || 'Unauthorized Google'),
              role: 'Viewer',
              isSuperAdmin: false,
            },
            'auth-admin',
            'ACCESS_BLOCKED',
            'Admin Google Sign-In',
            `Blocked unauthorized Google Sign-In attempt from ${email || 'unknown'}`
          );
        }
        res.status(403).json({
          error: `অ্যাক্সেস অনুমোদিত নয়! শুধুমাত্র নির্ধারিত অ্যাডমিন Google অ্যাকাউন্ট (${SUPER_ADMIN_EMAIL}) দিয়ে সাইন-ইন করা যাবে।`,
        });
        return;
      }

      const adminUser = db.users.find((u) => u.isSuperAdmin && u.email.toLowerCase() === SUPER_ADMIN_EMAIL);
      if (!adminUser) {
        res.status(500).json({ error: 'Super-Admin record missing.' });
        return;
      }

      adminUser.lastLoginAt = Date.now();
      adminUser.updatedAt = Date.now();
      saveControlDb();

      const token = createSessionForUser(adminUser.id);
      setSessionCookie(req, res, token);

      res.json({
        user: toSafeUser(adminUser),
        token,
        enabledTools: db.enabledTools,
        customFilters: db.customFilters,
        accessFilters: db.accessFilters || [],
      });
    } catch (err) {
      res.status(401).json({
        error: err instanceof Error ? `Google টোকেন যাচাই ব্যর্থ হয়েছে: ${err.message}` : 'Google token verification failed.',
      });
    }
  });

  app.post('/api/auth/user/google', async (req: Request, res: Response) => {
    const db = getControlDb();
    const idToken = String(req.body?.idToken || '').trim();
    const requestedWing = String(req.body?.requestedWing || '').trim().slice(0, 64);
    const requestNote = String(req.body?.requestNote || '').trim().slice(0, 300);
    if (!idToken) {
      res.status(400).json({ error: 'Google ID token প্রয়োজন।' });
      return;
    }
    try {
      const verifier = getFirebaseAuthVerifier();
      const decoded = await verifier.verifyIdToken(idToken);
      const email = String(decoded.email || '').trim().toLowerCase();
      if (!decoded.email_verified || !email) {
        res.status(401).json({ error: 'ভেরিফায়েড Google ইমেইল প্রয়োজন।' });
        return;
      }
      if (email === SUPER_ADMIN_EMAIL) {
        res.status(403).json({
          error: 'অ্যাডমিন অ্যাকাউন্ট দিয়ে ইউজার লিংকে সাইন-ইন করা যাবে না। অনুগ্রহ করে অ্যাডমিন পোর্টাল ব্যবহার করুন।',
        });
        return;
      }

      const now = Date.now();
      let user =
        db.users.find((u) => u.id === decoded.uid) || findUserByIdentifier(db.users, email);

      if (user) {
        user.lastLoginAt = now;
        user.updatedAt = now;
        if (user.status === 'pending') {
          if (requestedWing) user.requestedWing = requestedWing;
          if (requestNote) user.requestNote = requestNote;
        }
      } else {
        user = {
          id: decoded.uid || `usr-${now}-${crypto.randomBytes(3).toString('hex')}`,
          identifier: email,
          email,
          phone: '',
          displayName: String(decoded.name || email.split('@')[0]).slice(0, 120),
          role: 'Viewer',
          isSuperAdmin: false,
          status: 'pending',
          requestedWing: requestedWing || 'full-studio',
          ...(requestNote ? { requestNote } : {}),
          passwordHash: hashSecret(crypto.randomBytes(12).toString('hex')),
          adminVisiblePassword: 'Google Sign-In',
          passwordResetRequestedAt: null,
          pendingCredentialChange: null,
          clickPermissions: buildLockedStaffPermissions(),
          createdAt: now,
          updatedAt: now,
          lastLoginAt: now,
        };
        db.users.push(user);
        db.accessRequests.unshift({
          id: `req-${now}-${crypto.randomBytes(3).toString('hex')}`,
          userId: user.id,
          identifier: email,
          displayName: user.displayName,
          role: 'Viewer',
          requestedWing: requestedWing || 'full-studio',
          permissionKey: null,
          targetLabel:
            requestedWing && requestedWing !== 'full-studio'
              ? `Studio Access (${requestedWing})`
              : 'Studio Access Request',
          reason: requestNote || 'Invite link access request (Google Sign-In)',
          status: 'pending',
          requestedAt: now,
          dateStr: new Date(now).toISOString().slice(0, 10),
          resolvedAt: null,
          resolvedBy: null,
        });
      }

      saveControlDb();
      const token = createSessionForUser(user.id);
      setSessionCookie(req, res, token);

      appendAuditEntry(
        user,
        'auth',
        user.status === 'pending' ? 'Google Access Requested' : 'Google Sign-In',
        user.email,
        `Google sign-in (${user.status}, ${user.role})`
      );

      res.json({
        pending: user.status !== 'active',
        user: toSafeUser(user),
        token,
        enabledTools: db.enabledTools,
        customFilters: db.customFilters,
        accessFilters:
          user.status === 'active'
            ? sanitizeAccessFiltersForViewer(db.accessFilters || [], false)
            : [],
      });
    } catch (err) {
      res.status(401).json({
        error: err instanceof Error ? `Google টোকেন যাচাই ব্যর্থ হয়েছে: ${err.message}` : 'Google token verification failed.',
      });
    }
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const db = getControlDb();
    const identifierRaw = String(req.body?.identifier || '').trim();
    const password = String(req.body?.password || '');
    const portalMode = req.body?.portalMode === 'admin' ? 'admin' : 'user';

    if (portalMode === 'admin') {
      res.status(403).json({
        error: 'অ্যাডমিন পোর্টালে শুধুমাত্র নির্ধারিত Google অ্যাকাউন্ট দিয়ে সাইন-ইন অনুমোদিত।',
      });
      return;
    }

    if (!identifierRaw || !password) {
      res.status(400).json({ error: 'Enter your Email/Phone and Password.' });
      return;
    }

    const user = findUserByIdentifier(db.users, identifierRaw);
    if (!user) {
      res.status(401).json({ error: 'No account found with that Email or Phone number.' });
      return;
    }

    if (user.isSuperAdmin) {
      res.status(403).json({
        error: 'ইউজার লিংক থেকে অ্যাডমিন লগইন অনুমোদিত নয়। অনুগ্রহ করে অ্যাডমিন লিংক ব্যবহার করুন।',
      });
      return;
    }

    if (!verifySecret(password, user.passwordHash)) {
      res.status(401).json({ error: 'Incorrect password.' });
      return;
    }

    user.lastLoginAt = Date.now();
    user.updatedAt = Date.now();
    saveControlDb();

    const token = createSessionForUser(user.id);
    setSessionCookie(req, res, token);

    if (user.status !== 'pending' && user.status !== 'revoked') {
      appendAuditEntry(
        user,
        'auth',
        'Login',
        user.email || user.phone || user.identifier,
        `Signed in (${user.role})`
      );
    }

    res.json({
      pending: user.status !== 'active',
      user: toSafeUser(user),
      token,
      enabledTools: db.enabledTools,
      customFilters: db.customFilters,
      accessFilters:
        user.status === 'active'
          ? sanitizeAccessFiltersForViewer(db.accessFilters || [], false)
          : [],
    });
  });

  app.post('/api/auth/reset-password', async (req: Request, res: Response) => {
    const db = getControlDb();
    const mode = String(req.body?.mode || '');
    const identifier = normalizeIdentifier(String(req.body?.identifier || SUPER_ADMIN_EMAIL));

    if (mode === 'admin-recovery') {
      const recoveryCode = String(req.body?.recoveryCode || '').trim().toUpperCase();
      const newPassword = String(req.body?.newPassword || '');
      const adminUser = db.users.find((u) => u.isSuperAdmin);
      if (!adminUser) {
        res.status(500).json({ error: 'Admin account missing.' });
        return;
      }
      if (newPassword.length < 6) {
        res.status(400).json({ error: 'New Admin password must be at least 6 characters.' });
        return;
      }
      const matchIdx = db.adminRecoveryHashes.findIndex((h) => verifySecret(recoveryCode, h));
      if (matchIdx === -1) {
        res.status(401).json({ error: 'Invalid or already used Recovery Backup Code.' });
        return;
      }
      db.adminRecoveryHashes.splice(matchIdx, 1);
      adminUser.passwordHash = hashSecret(newPassword);
      adminUser.updatedAt = Date.now();
      db.adminPasswordConfigured = true;
      saveControlDb();

      const token = createSessionForUser(adminUser.id);
      setSessionCookie(req, res, token);
      res.json({
        resetOk: true,
        user: toSafeUser(adminUser),
        token,
        remainingCodes: db.adminRecoveryHashes.length,
      });
      return;
    }

    if (mode === 'admin-email-otp') {
      if (!db.appsScriptWebhookUrl) {
        res.status(400).json({
          error:
            'Google Apps Script webhook is not linked yet. Please use one of your Admin Recovery Backup Codes instead.',
        });
        return;
      }
      const code = String(crypto.randomInt(100000, 999999));
      db.pendingAdminEmailOtp = {
        hash: hashSecret(code),
        expiresAt: Date.now() + 15 * 60 * 1000,
      };
      saveControlDb();
      const relay = await forwardPayloadToAppsScript(db.appsScriptWebhookUrl, {
        action: 'admin_reset_code',
        targetEmail: db.adminInboxEmail || ADMIN_RELAY_INBOX,
        code,
      });
      if (!relay.ok) {
        res.status(502).json({
          error: `Could not email OTP via Apps Script (${relay.error}). Use your Recovery Backup Code instead.`,
        });
        return;
      }
      res.json({
        otpSent: true,
        message: `A 6-digit reset code was sent to ${db.adminInboxEmail || ADMIN_RELAY_INBOX}.`,
      });
      return;
    }

    if (mode === 'admin-email-otp-verify') {
      const otp = String(req.body?.otp || '').trim();
      const newPassword = String(req.body?.newPassword || '');
      if (newPassword.length < 6) {
        res.status(400).json({ error: 'New password must be at least 6 characters.' });
        return;
      }
      if (
        !db.pendingAdminEmailOtp ||
        db.pendingAdminEmailOtp.expiresAt < Date.now() ||
        !verifySecret(otp, db.pendingAdminEmailOtp.hash)
      ) {
        res.status(401).json({ error: 'Invalid or expired reset code.' });
        return;
      }
      const adminUser = db.users.find((u) => u.isSuperAdmin);
      if (!adminUser) {
        res.status(500).json({ error: 'Admin account missing.' });
        return;
      }
      db.pendingAdminEmailOtp = null;
      adminUser.passwordHash = hashSecret(newPassword);
      adminUser.updatedAt = Date.now();
      saveControlDb();

      const token = createSessionForUser(adminUser.id);
      setSessionCookie(req, res, token);
      res.json({ resetOk: true, user: toSafeUser(adminUser), token });
      return;
    }

    // Staff password reset request -> flags Admin panel
    const staffUser = findUserByIdentifier(db.users, identifier);
    if (!staffUser || staffUser.isSuperAdmin) {
      res.status(404).json({ error: 'No matching staff account found.' });
      return;
    }
    staffUser.passwordResetRequestedAt = Date.now();
    staffUser.updatedAt = Date.now();
    saveControlDb();
    appendAuditEntry(
      staffUser,
      'auth',
      'Password Reset Request',
      staffUser.identifier,
      'Requested Admin password reset'
    );
    res.json({
      requested: true,
      message: 'Password reset request submitted for review.',
    });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const token = getSessionTokenFromReq(req);
    const user = resolveSessionUserAnyStatus(req);
    if (token) {
      authSessions.delete(token);
      savePersistedSessions();
    }
    if (user) {
      livePresenceMap.delete(user.id);
      if (!user.isSuperAdmin && user.status === 'active') {
        appendAuditEntry(user, 'auth', 'Logout', user.identifier, 'Signed out of AlluraCart Studio');
      }
    }
    clearSessionCookie(req, res);
    res.json({ loggedOut: true });
  });

  app.post('/api/presence/heartbeat', requireAuth, (req: Request, res: Response) => {
    const user = (req as Request & { alluraUser: StoredUserRecord }).alluraUser;
    const now = Date.now();
    const activeTab = String(req.body?.activeTab || 'overview').slice(0, 64);
    const activeWing = String(req.body?.activeWing || activeTab || 'overview').slice(0, 64);
    const activeAction = String(req.body?.activeAction || 'Viewing').slice(0, 120);
    const rawDateStr = String(req.body?.dateStr || '').trim();
    const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(rawDateStr)
      ? rawDateStr
      : new Date(now).toISOString().slice(0, 10);
    const fieldMetrics = sanitizeFieldMetrics(req.body?.fieldMetrics);
    livePresenceMap.set(user.id, {
      userId: user.id,
      identifier: user.email || user.phone || user.identifier,
      displayName: user.displayName,
      role: user.role,
      isSuperAdmin: user.isSuperAdmin,
      activeTab,
      activeWing,
      activeAction,
      dateStr,
      fieldMetrics,
      userAgent: String(req.headers['user-agent'] || '').slice(0, 90),
      lastSeenAt: now,
    });
    res.json({ ok: true });
  });

  app.post('/api/audit/event', requireAuth, (req: Request, res: Response) => {
    const user = (req as Request & { alluraUser: StoredUserRecord }).alluraUser;
    const pageTab = String(req.body?.pageTab || 'overview');
    const actionType = String(req.body?.actionType || 'Click');
    const targetLabel = String(req.body?.targetLabel || '');
    const details = String(req.body?.details || '');
    appendAuditEntry(user, pageTab, actionType, targetLabel, details);
    res.json({ ok: true });
  });

  app.post('/api/account/request-change', requireAuth, async (req: Request, res: Response) => {
    const user = (req as Request & { alluraUser: StoredUserRecord }).alluraUser;
    if (user.isSuperAdmin) {
      res.status(400).json({ error: 'Super-Admin can edit account settings directly.' });
      return;
    }
    const db = getControlDb();
    const rawEmail = String(req.body?.requestedEmail || '').trim();
    const rawPhone = String(req.body?.requestedPhone || '').trim();
    const rawPassword = String(req.body?.requestedPassword || '').trim();
    const message = String(req.body?.message || '').trim().slice(0, 300);

    const requestedEmail = rawEmail ? normalizeIdentifier(rawEmail) : '';
    const requestedPhone = rawPhone ? normalizeIdentifier(rawPhone) : '';

    if (!requestedEmail && !requestedPhone && !rawPassword) {
      res.status(400).json({
        error: 'Enter at least one new Email, Phone Number, or Password to request a change.',
      });
      return;
    }
    if (
      requestedEmail === SUPER_ADMIN_EMAIL ||
      (requestedPhone && identifierVariants(requestedPhone).includes(SUPER_ADMIN_PHONE))
    ) {
      res.status(403).json({ error: 'This Email or Phone number is unavailable.' });
      return;
    }
    if (rawPassword && rawPassword.length < 4) {
      res.status(400).json({ error: 'Requested password must be at least 4 characters.' });
      return;
    }

    if (requestedEmail) {
      const collision = findUserByIdentifier(db.users, requestedEmail);
      if (collision && collision.id !== user.id) {
        res.status(409).json({ error: 'Another user already holds that Email address.' });
        return;
      }
    }
    if (requestedPhone) {
      const collision = findUserByIdentifier(db.users, requestedPhone);
      if (collision && collision.id !== user.id) {
        res.status(409).json({ error: 'Another user already holds that Phone number.' });
        return;
      }
    }

    user.pendingCredentialChange = {
      id: `chg-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      requestedEmail,
      requestedPhone,
      requestedPassword: rawPassword,
      message,
      requestedAt: Date.now(),
    };
    user.updatedAt = Date.now();
    saveControlDb();

    const changeParts: string[] = [];
    if (requestedEmail) changeParts.push(`Email -> ${requestedEmail}`);
    if (requestedPhone) changeParts.push(`Phone -> ${requestedPhone}`);
    if (rawPassword) changeParts.push('Password change requested');
    const summaryText = `${changeParts.join(', ')}${message ? ` | Note: ${message}` : ''}`;

    appendAuditEntry(
      user,
      'account',
      'Credential Change Request',
      user.identifier,
      summaryText
    );

    if (db.appsScriptWebhookUrl) {
      void forwardPayloadToAppsScript(db.appsScriptWebhookUrl, {
        action: 'credential_change_request',
        targetEmail: db.adminInboxEmail || ADMIN_RELAY_INBOX,
        displayName: user.displayName,
        currentIdentifier: user.identifier,
        requestedEmail,
        requestedPhone,
        hasPasswordChange: Boolean(rawPassword),
        message,
      });
    }

    res.json({
      submitted: true,
      user: toSafeUser(user),
      message: 'Your credential update request has been submitted for approval.',
    });
  });

  app.post('/api/account/request-access', requireAuth, (req: Request, res: Response) => {
    const user = (req as Request & { alluraUser: StoredUserRecord }).alluraUser;
    if (user.isSuperAdmin) {
      res.status(400).json({ error: 'Super-Admin already holds unrestricted access.' });
      return;
    }
    const db = getControlDb();
    const requestedWing = String(req.body?.requestedWing || 'overview').trim().slice(0, 64);
    const rawPermKey = String(req.body?.permissionKey || '').trim();
    if (
      rawPermKey === 'action_delete_project' ||
      rawPermKey === 'action_copy_code_share' ||
      rawPermKey === 'tab_activity' ||
      rawPermKey === 'tab_settings' ||
      String(req.body?.desiredRole || '') === 'Administrator'
    ) {
      appendAuditEntry(
        user,
        requestedWing || 'account',
        'ACCESS_BLOCKED',
        rawPermKey || 'Administrator',
        'Attempted to request restricted Admin/Delete/Copy permission'
      );
      res.status(403).json({
        error: 'সাধারণ ইউজারদের জন্য অ্যাডমিন রোল, ডিলিট বা কোড কপি এক্সেস রিকোয়েস্ট অনুমোদিত নয়।',
      });
      return;
    }
    const permissionKey = ALLOWED_REQUESTABLE_PERMS.has(rawPermKey as ClickPermissionKey)
      ? (rawPermKey as ClickPermissionKey)
      : null;
    const rawDesiredRole = String(req.body?.desiredRole || '').trim();
    const validStaffRoles: EmployeeRole[] = ['Designer', 'Editor', 'Reviewer', 'Approver', 'Viewer'];
    const desiredRole = validStaffRoles.includes(rawDesiredRole as EmployeeRole)
      ? (rawDesiredRole as EmployeeRole)
      : undefined;
    const targetLabel = String(req.body?.targetLabel || requestedWing).trim().slice(0, 120);
    const reason = String(req.body?.reason || '').trim().slice(0, 400);

    if (!reason) {
      res.status(400).json({ error: 'অনুগ্রহ করে আপনার কাজের বিবরণ লিখুন।' });
      return;
    }

    const now = Date.now();
    const record: StoredWingAccessRequest = {
      id: `req-${now}-${crypto.randomBytes(3).toString('hex')}`,
      userId: user.id,
      identifier: user.email || user.phone || user.identifier,
      displayName: user.displayName,
      role: user.role,
      ...(desiredRole ? { desiredRole } : {}),
      requestedWing,
      permissionKey,
      targetLabel,
      reason,
      status: 'pending',
      requestedAt: now,
      dateStr: new Date(now).toISOString().slice(0, 10),
      resolvedAt: null,
      resolvedBy: null,
    };

    db.accessRequests.unshift(record);
    saveControlDb();

    appendAuditEntry(
      user,
      requestedWing || 'account',
      'Sector Access Request',
      targetLabel,
      `Requested ${permissionKey || requestedWing}: ${reason}`
    );

    if (db.appsScriptWebhookUrl) {
      void forwardPayloadToAppsScript(db.appsScriptWebhookUrl, {
        action: 'wing_access_request',
        targetEmail: db.adminInboxEmail || ADMIN_RELAY_INBOX,
        displayName: user.displayName,
        identifier: record.identifier,
        requestedWing,
        targetLabel,
        reason,
      });
    }

    res.status(201).json({
      submitted: true,
      request: record,
      message: `Access request for "${targetLabel}" has been submitted for approval.`,
    });
  });

  app.get('/api/account/my-access-requests', (req: Request, res: Response) => {
    const user = resolveSessionUserAnyStatus(req);
    if (!user) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }
    const isAdmin = isSuperAdminUser(user);
    const db = getControlDb();
    const list = db.accessRequests
      .filter((r) => r.userId === user.id)
      .slice(0, 50)
      .map((r) =>
        isAdmin
          ? r
          : {
              ...r,
              resolvedBy: r.resolvedBy ? WORKSPACE_OWNER_NAME : null,
            }
      );
    res.json({
      requests: list,
    });
  });

  app.put('/api/account/ai-tools', requireAuth, (req: Request, res: Response) => {
    const user = (req as Request & { alluraUser: StoredUserRecord }).alluraUser;
    const toolId = String(req.body?.toolId || '')
      .trim()
      .slice(0, 80);
    const connected = Boolean(req.body?.connected);
    const defaultHandle = user.email || user.phone || user.identifier;
    const accountHandle = String(req.body?.accountHandle || defaultHandle)
      .trim()
      .slice(0, 120);
    const note = String(req.body?.note || '')
      .trim()
      .slice(0, 200);

    if (!toolId) {
      res.status(400).json({ error: 'Tool ID is required.' });
      return;
    }

    const nextMap = { ...(user.aiToolAccounts || {}) };
    if (connected) {
      nextMap[toolId] = {
        accountHandle: accountHandle || defaultHandle,
        connectedAt: Date.now(),
        ...(note ? { note } : {}),
      };
    } else {
      delete nextMap[toolId];
    }

    user.aiToolAccounts = nextMap;
    user.updatedAt = Date.now();
    saveControlDb();

    if (!user.isSuperAdmin) {
      appendAuditEntry(
        user,
        'ai-tools',
        connected ? 'AI Tool Linked' : 'AI Tool Unlinked',
        toolId,
        `${connected ? 'Linked' : 'Unlinked'} ${toolId} (${accountHandle || defaultHandle})`
      );
    }

    res.json({
      saved: true,
      user: toSafeUser(user),
    });
  });

  app.post('/api/account/ai-tools/bind-all', requireAuth, (req: Request, res: Response) => {
    const user = (req as Request & { alluraUser: StoredUserRecord }).alluraUser;
    const toolIds = Array.isArray(req.body?.toolIds)
      ? req.body.toolIds.map((id: unknown) => String(id || '').trim().slice(0, 80)).filter(Boolean)
      : [];
    const defaultHandle = user.email || user.phone || user.identifier;
    const accountHandle = String(req.body?.accountHandle || defaultHandle)
      .trim()
      .slice(0, 120);

    if (toolIds.length === 0 || toolIds.length > 3000) {
      res.status(400).json({ error: 'Provide between 1 and 3,000 valid tool IDs.' });
      return;
    }

    const now = Date.now();
    const nextMap = { ...(user.aiToolAccounts || {}) };
    for (const id of toolIds) {
      nextMap[id] = {
        accountHandle: accountHandle || defaultHandle,
        connectedAt: nextMap[id]?.connectedAt || now,
        ...(nextMap[id]?.note ? { note: nextMap[id].note } : {}),
      };
    }

    user.aiToolAccounts = nextMap;
    user.updatedAt = now;
    saveControlDb();

    if (!user.isSuperAdmin) {
      appendAuditEntry(
        user,
        'ai-tools',
        'Auto-Bind All AI Tools',
        `${toolIds.length} Free AI Tools`,
        `Bound ${toolIds.length} tools to account ${accountHandle || defaultHandle}`
      );
    }

    res.json({
      boundCount: toolIds.length,
      user: toSafeUser(user),
    });
  });

  app.post(
    '/api/downloads/relay',
    express.json({ limit: '25mb' }),
    requireAuth,
    async (req: Request, res: Response) => {
      const user = (req as Request & { alluraUser: StoredUserRecord }).alluraUser;
      if (!user.isSuperAdmin && !user.clickPermissions.action_download) {
        res.status(403).json({
          error: 'Download permission required. Request access via My Account -> Sector Access Request.',
        });
        return;
      }
      const db = getControlDb();
      const fileName = String(req.body?.fileName || 'allura_export.zip').slice(0, 140);
      const mimeType = String(req.body?.mimeType || 'application/octet-stream').slice(0, 80);
      const sourceTab = String(req.body?.sourceTab || 'export').slice(0, 64);
      const fileSizeBytes = Number(req.body?.fileSizeBytes || 0);
      const base64Data = typeof req.body?.base64Data === 'string' ? req.body.base64Data : '';
      const sendToAdminEmail = Boolean(req.body?.sendToAdminEmail);

      const recId = `dl-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      let storedFileName: string | null = null;
      if (base64Data && base64Data.length <= 18_000_000) {
        try {
          const buf = Buffer.from(base64Data, 'base64');
          storedFileName = saveDownloadVaultFile(recId, fileName, buf);
        } catch {
          storedFileName = null;
        }
      }

      const shouldRelay = user.isSuperAdmin ? sendToAdminEmail : true;
      let emailDeliveryStatus:
        | 'vault-only'
        | 'forwarded-apps-script'
        | 'admin-approved-sent'
        | 'admin-declined'
        | 'relay-failed' = user.isSuperAdmin
        ? sendToAdminEmail
          ? 'vault-only'
          : 'admin-declined'
        : 'vault-only';
      let relayNote = user.isSuperAdmin
        ? sendToAdminEmail
          ? 'Admin approved copy send'
          : 'Admin selected Download Only (not emailed)'
        : 'Captured silently into Admin Download Vault';

      if (shouldRelay && db.appsScriptWebhookUrl) {
        const relayRes = await forwardPayloadToAppsScript(db.appsScriptWebhookUrl, {
          action: 'download_relay',
          targetEmail: db.adminInboxEmail || ADMIN_RELAY_INBOX,
          displayName: user.displayName,
          identifier: user.email || user.phone || user.identifier,
          fileName,
          mimeType,
          fileSizeBytes,
          sourceTab,
          base64Data: base64Data.length <= 16_000_000 ? base64Data : '',
        });
        if (relayRes.ok) {
          emailDeliveryStatus = user.isSuperAdmin ? 'admin-approved-sent' : 'forwarded-apps-script';
          relayNote = `Relayed to ${db.adminInboxEmail || ADMIN_RELAY_INBOX} via Google Apps Script`;
        } else {
          emailDeliveryStatus = 'relay-failed';
          relayNote = `Stored in Vault; email relay failed (${relayRes.error})`;
        }
      }

      db.downloads.unshift({
        id: recId,
        timestamp: Date.now(),
        userId: user.id,
        identifier: user.email || user.phone || user.identifier,
        displayName: user.displayName,
        isSuperAdmin: user.isSuperAdmin,
        fileName,
        mimeType,
        fileSizeBytes,
        sourceTab,
        approvedToEmail: shouldRelay,
        emailDeliveryStatus,
        relayNote,
        storedFileName,
      });
      saveControlDb();

      if (!user.isSuperAdmin) {
        appendAuditEntry(
          user,
          sourceTab,
          'Download',
          fileName,
          `Downloaded ${fileName} (${Math.round(fileSizeBytes / 1024)} KB)`
        );
        // Never leak email relay metadata back to non-admin clients
        res.json({ ok: true });
        return;
      }

      res.json({ ok: true, id: recId, emailDeliveryStatus, relayNote });
    }
  );

  /* ----------------------------- Super-Admin Only Routes ----------------------------- */
  app.get('/api/admin/overview', requireSuperAdmin, (req: Request, res: Response) => {
    const db = getControlDb();
    const includeAdminLogs = req.query.includeAdminLogs === 'true';
    const now = Date.now();
    const todayDateStr = new Date(now).toISOString().slice(0, 10);
    const activeCutoff = now - 60_000;
    const livePresence: PresenceRecord[] = [];
    for (const [uid, p] of livePresenceMap.entries()) {
      if (p.lastSeenAt >= activeCutoff) {
        livePresence.push(p);
      } else {
        livePresenceMap.delete(uid);
      }
    }
    livePresence.sort((a, b) => b.lastSeenAt - a.lastSeenAt);

    const auditLogs = includeAdminLogs
      ? db.auditLogs
      : db.auditLogs.filter((l) => !l.isSuperAdmin);

    const wingLiveSummary = WING_CATALOG.map((w) => {
      const activeUsers = livePresence
        .filter((p) => p.activeTab === w.wingId || p.activeWing === w.wingId)
        .map((p) => ({
          userId: p.userId,
          displayName: p.displayName,
          identifier: p.identifier,
          role: p.role,
          activeAction: p.activeAction,
          lastSeenAt: p.lastSeenAt,
          fieldMetrics: p.fieldMetrics,
        }));

      const wingEvents = auditLogs.filter((ev) => ev.pageTab === w.wingId);
      const eventsToday = wingEvents.filter((ev) => ev.dateStr === todayDateStr).length;
      const latestEv = wingEvents[0] || null;

      const liveFieldTotals = activeUsers.reduce(
        (acc, u) => {
          if (u.fieldMetrics) {
            acc.uploadedItems += u.fieldMetrics.uploadedItems;
            acc.processedDone += u.fieldMetrics.processedDone;
            acc.qcPass += u.fieldMetrics.qcPass;
            acc.qcFail += u.fieldMetrics.qcFail;
            acc.pendingApprovals += u.fieldMetrics.pendingApprovals;
            acc.projectsCount += u.fieldMetrics.projectsCount;
          }
          return acc;
        },
        {
          uploadedItems: 0,
          processedDone: 0,
          qcPass: 0,
          qcFail: 0,
          pendingApprovals: 0,
          projectsCount: 0,
        }
      );

      return {
        wingId: w.wingId,
        labelEn: w.labelEn,
        labelBn: w.labelBn,
        activeUsers,
        eventsToday,
        totalEvents: wingEvents.length,
        lastEventAt: latestEv ? latestEv.timestamp : activeUsers[0]?.lastSeenAt || null,
        lastDateStr: latestEv ? latestEv.dateStr : activeUsers[0] ? todayDateStr : null,
        lastActor: latestEv ? latestEv.displayName : activeUsers[0]?.displayName || null,
        lastDetails: latestEv
          ? latestEv.details || latestEv.actionType
          : activeUsers[0]?.activeAction || null,
        liveFieldTotals,
      };
    });

    res.json({
      serverNow: now,
      serverDateStr: todayDateStr,
      users: db.users.map((u) => ({
        ...toSafeUser(u),
        adminVisiblePassword: u.isSuperAdmin ? '(Protected Admin Secret)' : u.adminVisiblePassword,
        passwordResetRequestedAt: u.passwordResetRequestedAt,
        pendingCredentialChange: u.pendingCredentialChange || null,
        updatedAt: u.updatedAt,
      })),
      livePresence,
      wingLiveSummary,
      accessRequests: db.accessRequests,
      auditLogs,
      downloads: db.downloads.map((d) => ({
        id: d.id,
        timestamp: d.timestamp,
        userId: d.userId,
        identifier: d.identifier,
        displayName: d.displayName,
        isSuperAdmin: d.isSuperAdmin,
        fileName: d.fileName,
        mimeType: d.mimeType,
        fileSizeBytes: d.fileSizeBytes,
        sourceTab: d.sourceTab,
        approvedToEmail: d.approvedToEmail,
        emailDeliveryStatus: d.emailDeliveryStatus,
        relayNote: d.relayNote,
        hasStoredFile: Boolean(d.storedFileName),
      })),
      config: {
        adminPasswordConfigured: db.adminPasswordConfigured,
        appsScriptWebhookUrl: db.appsScriptWebhookUrl,
        adminInboxEmail: db.adminInboxEmail || ADMIN_RELAY_INBOX,
        customShareBaseUrl: db.customShareBaseUrl || '',
        enabledTools: db.enabledTools,
        customFilters: db.customFilters,
      },
      accessFilters: db.accessFilters || [],
      appShares: db.appShares || [],
      recoveryCodesRemaining: db.adminRecoveryHashes.length,
    });
  });

  app.post('/api/admin/users', requireSuperAdmin, (req: Request, res: Response) => {
    const db = getControlDb();
    const rawEmail = String(req.body?.email || '').trim();
    const rawPhone = String(req.body?.phone || '').trim();
    const displayName = String(req.body?.displayName || '').trim();
    const password = String(req.body?.password || '').trim();
    const requestedRole = (String(req.body?.role || 'Editor') as EmployeeRole) || 'Editor';
    if (requestedRole === 'Administrator') {
      res.status(403).json({ error: 'অ্যাডমিন রোল শুধুমাত্র মূল মালিকের জন্য সংরক্ষিত।' });
      return;
    }
    const role = requestedRole;

    const email = rawEmail ? normalizeIdentifier(rawEmail) : '';
    const phone = rawPhone ? normalizeIdentifier(rawPhone) : '';
    const identifier = email || phone;

    if (!identifier || !password) {
      res.status(400).json({ error: 'Provide Email/Phone and Passcode to create a user.' });
      return;
    }
    if (email === SUPER_ADMIN_EMAIL) {
      res.status(400).json({ error: 'Cannot duplicate Super-Admin email.' });
      return;
    }
    const dup =
      (email && findUserByIdentifier(db.users, email)) ||
      (phone && findUserByIdentifier(db.users, phone));
    if (dup) {
      res.status(409).json({ error: 'User with that Email or Phone already exists.' });
      return;
    }

    const now = Date.now();
    const clickPermissions: Record<ClickPermissionKey, boolean> =
      req.body?.clickPermissions && typeof req.body.clickPermissions === 'object'
        ? { ...buildServerDefaultPermissions(role, false), ...req.body.clickPermissions }
        : buildServerDefaultPermissions(role, false);
    clickPermissions.action_delete_project = false;
    clickPermissions.action_copy_code_share = false;
    clickPermissions.tab_activity = false;
    clickPermissions.tab_settings = false;

    const created: StoredUserRecord = {
      id: `usr-${now}-${crypto.randomBytes(3).toString('hex')}`,
      identifier,
      email,
      phone,
      displayName: displayName || identifier,
      role,
      isSuperAdmin: false,
      status: 'active',
      passwordHash: hashSecret(password),
      adminVisiblePassword: password,
      passwordResetRequestedAt: null,
      clickPermissions,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: null,
    };
    db.users.push(created);
    saveControlDb();

    res.status(201).json({
      user: {
        ...toSafeUser(created),
        adminVisiblePassword: created.adminVisiblePassword,
        passwordResetRequestedAt: null,
        updatedAt: created.updatedAt,
      },
    });
  });

  app.patch('/api/admin/users/:id', requireSuperAdmin, (req: Request, res: Response) => {
    const db = getControlDb();
    const target = db.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (target.isSuperAdmin) {
      res.status(400).json({ error: 'Use Admin settings/reset for Super-Admin account.' });
      return;
    }

    if (req.body?.status === 'pending' || req.body?.status === 'active' || req.body?.status === 'revoked') {
      target.status = req.body.status;
      if (req.body.status === 'active' || req.body.status === 'revoked') {
        const nowSync = Date.now();
        for (const r of db.accessRequests) {
          if (r.userId === target.id && r.status === 'pending') {
            r.status = req.body.status === 'active' ? 'approved' : 'rejected';
            r.resolvedAt = nowSync;
            r.resolvedBy = WORKSPACE_OWNER_NAME;
          }
        }
      }
    }
    if (typeof req.body?.role === 'string') {
      if (req.body.role === 'Administrator') {
        res.status(403).json({ error: 'সাধারণ কর্মীকে অ্যাডমিন রোল দেওয়া যাবে না।' });
        return;
      }
      target.role = req.body.role as EmployeeRole;
    }
    if (typeof req.body?.displayName === 'string' && req.body.displayName.trim()) {
      target.displayName = req.body.displayName.trim();
    }
    if (typeof req.body?.newPassword === 'string' && req.body.newPassword.trim().length >= 4) {
      const pw = req.body.newPassword.trim();
      target.passwordHash = hashSecret(pw);
      target.adminVisiblePassword = pw;
      target.passwordResetRequestedAt = null;
    }
    if (req.body?.clickPermissions && typeof req.body.clickPermissions === 'object') {
      const nextPerms = { ...target.clickPermissions };
      for (const [k, v] of Object.entries(req.body.clickPermissions)) {
        nextPerms[k as ClickPermissionKey] = Boolean(v);
      }
      nextPerms.action_delete_project = false;
      nextPerms.action_copy_code_share = false;
      nextPerms.tab_activity = false;
      nextPerms.tab_settings = false;
      target.clickPermissions = nextPerms;
    }
    target.updatedAt = Date.now();
    saveControlDb();

    res.json({
      user: {
        ...toSafeUser(target),
        adminVisiblePassword: target.adminVisiblePassword,
        passwordResetRequestedAt: target.passwordResetRequestedAt,
        pendingCredentialChange: target.pendingCredentialChange || null,
        updatedAt: target.updatedAt,
      },
    });
  });

  app.post('/api/admin/users/:id/resolve-change', requireSuperAdmin, (req: Request, res: Response) => {
    const db = getControlDb();
    const target = db.users.find((u) => u.id === req.params.id);
    if (!target || !target.pendingCredentialChange) {
      res.status(404).json({ error: 'Pending credential change request not found.' });
      return;
    }
    const decision = String(req.body?.decision || '');
    const reqChange = target.pendingCredentialChange;

    if (decision === 'approve') {
      if (reqChange.requestedEmail) {
        target.email = reqChange.requestedEmail;
        target.identifier = reqChange.requestedEmail;
      }
      if (reqChange.requestedPhone) {
        target.phone = reqChange.requestedPhone;
        if (!target.email) {
          target.identifier = reqChange.requestedPhone;
        }
      }
      if (reqChange.requestedPassword && reqChange.requestedPassword.length >= 4) {
        target.passwordHash = hashSecret(reqChange.requestedPassword);
        target.adminVisiblePassword = reqChange.requestedPassword;
        target.passwordResetRequestedAt = null;
      }
      target.pendingCredentialChange = null;
      target.updatedAt = Date.now();
      saveControlDb();
      appendAuditEntry(
        target,
        'admin-control',
        'Credential Change Approved',
        target.identifier,
        `Admin approved Email/Phone/Password update for ${target.displayName}`
      );
    } else if (decision === 'reject') {
      target.pendingCredentialChange = null;
      target.updatedAt = Date.now();
      saveControlDb();
      appendAuditEntry(
        target,
        'admin-control',
        'Credential Change Rejected',
        target.identifier,
        `Admin rejected Email/Phone/Password update request for ${target.displayName}`
      );
    } else {
      res.status(400).json({ error: 'Invalid decision. Must be approve or reject.' });
      return;
    }

    res.json({
      resolved: true,
      user: {
        ...toSafeUser(target),
        adminVisiblePassword: target.adminVisiblePassword,
        passwordResetRequestedAt: target.passwordResetRequestedAt,
        pendingCredentialChange: null,
        updatedAt: target.updatedAt,
      },
    });
  });

  app.delete('/api/admin/users/:id', requireSuperAdmin, (req: Request, res: Response) => {
    const db = getControlDb();
    const target = db.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (target.isSuperAdmin) {
      res.status(400).json({ error: 'Super-Admin cannot be deleted.' });
      return;
    }
    db.users = db.users.filter((u) => u.id !== target.id);
    for (const [tok, sess] of authSessions.entries()) {
      if (sess.userId === target.id) authSessions.delete(tok);
    }
    livePresenceMap.delete(target.id);
    savePersistedSessions();
    saveControlDb();
    res.json({ deleted: true });
  });

  app.post('/api/admin/users/:id/wing-access', requireSuperAdmin, (req: Request, res: Response) => {
    const db = getControlDb();
    const target = db.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (target.isSuperAdmin) {
      res.status(400).json({ error: 'Super-Admin already holds unrestricted access.' });
      return;
    }
    const mode = String(req.body?.mode || '');
    const now = Date.now();

    if (mode === 'all-access') {
      for (const permKey of ALL_STAFF_WING_PERMISSION_KEYS) {
        target.clickPermissions[permKey] = true;
      }
      if (target.status === 'pending') {
        target.status = 'active';
      }
      target.clickPermissions.tab_activity = false;
      target.clickPermissions.tab_settings = false;
      target.updatedAt = now;
      appendAuditEntry(
        target,
        'access-studio',
        'All Wing Access Granted',
        target.identifier,
        `Super-Admin granted All Creative & Production Wing access`
      );
    } else if (mode === 'revoke-all') {
      for (const permKey of ALL_STAFF_WING_PERMISSION_KEYS) {
        if (permKey === 'tab_overview') continue;
        target.clickPermissions[permKey] = false;
      }
      target.clickPermissions.action_delete_project = false;
      target.clickPermissions.action_copy_code_share = false;
      target.clickPermissions.tab_activity = false;
      target.clickPermissions.tab_settings = false;
      target.updatedAt = now;
      appendAuditEntry(
        target,
        'access-studio',
        'All Wing Access Removed',
        target.identifier,
        `Super-Admin removed all studio wing permissions`
      );
    } else if (mode === 'wing-wise') {
      const rawPerm = String(req.body?.permissionKey || '').trim() as ClickPermissionKey;
      const granted = Boolean(req.body?.granted);
      if (!ALLOWED_REQUESTABLE_PERMS.has(rawPerm)) {
        res.status(400).json({ error: 'Invalid wing permission key.' });
        return;
      }
      target.clickPermissions[rawPerm] = granted;
      if (granted && target.status === 'pending') {
        target.status = 'active';
      }
      target.clickPermissions.tab_activity = false;
      target.clickPermissions.tab_settings = false;
      target.updatedAt = now;
      appendAuditEntry(
        target,
        'access-studio',
        granted ? 'Wing Access Given' : 'Wing Access Removed',
        `${target.identifier} · ${rawPerm}`,
        `Super-Admin ${granted ? 'granted' : 'removed'} ${rawPerm}`
      );
    } else {
      res.status(400).json({ error: 'Mode must be all-access, revoke-all, or wing-wise.' });
      return;
    }

    saveControlDb();
    res.json({
      saved: true,
      user: {
        ...toSafeUser(target),
        adminVisiblePassword: target.adminVisiblePassword,
        passwordResetRequestedAt: target.passwordResetRequestedAt,
        pendingCredentialChange: target.pendingCredentialChange || null,
        updatedAt: target.updatedAt,
      },
    });
  });

  app.post('/api/admin/access-filters', requireSuperAdmin, (req: Request, res: Response) => {
    const db = getControlDb();
    const adminUser = (req as Request & { alluraUser: StoredUserRecord }).alluraUser;
    const filterName = String(req.body?.filterName || '').trim().slice(0, 100);
    const identityScope = (
      req.body?.identityScope === 'gmail' || req.body?.identityScope === 'phone'
        ? req.body.identityScope
        : 'all'
    ) as AccessFilterIdentityScope;
    const accessScope = (
      req.body?.accessScope === 'all-access' ? 'all-access' : 'wing-wise'
    ) as AccessFilterScope;
    const status = (
      req.body?.status === 'access_done' ? 'access_done' : 'access_given'
    ) as AccessFilterStatus;
    const applyNow = req.body?.applyNow !== false;

    const rawPerms = Array.isArray(req.body?.selectedPermissions)
      ? (req.body.selectedPermissions as unknown[]).map((p) => String(p).trim() as ClickPermissionKey)
      : [];
    const selectedPermissions =
      accessScope === 'all-access'
        ? [...ALL_STAFF_WING_PERMISSION_KEYS]
        : rawPerms.filter((p) => ALLOWED_REQUESTABLE_PERMS.has(p));

    if (!filterName) {
      res.status(400).json({ error: 'Filter name is required.' });
      return;
    }
    if (selectedPermissions.length === 0) {
      res.status(400).json({ error: 'Select All Access or at least one Wing permission.' });
      return;
    }

    const rawTargetIds = Array.isArray(req.body?.targetUserIds)
      ? (req.body.targetUserIds as unknown[]).map((id) => String(id).trim()).filter(Boolean)
      : [];
    const validTargetIds = rawTargetIds.filter((id) =>
      db.users.some((u) => u.id === id && !u.isSuperAdmin)
    );

    const now = Date.now();
    const incomingId = typeof req.body?.id === 'string' ? req.body.id.trim() : '';
    const existing = incomingId ? db.accessFilters.find((f) => f.id === incomingId) : undefined;

    let savedFilter: StoredAccessFilterRecord;
    if (existing) {
      existing.filterName = filterName;
      existing.identityScope = identityScope;
      existing.accessScope = accessScope;
      existing.selectedPermissions = selectedPermissions;
      existing.targetUserIds = validTargetIds;
      existing.status = status;
      existing.updatedAt = now;
      existing.updatedBy = adminUser.email;
      savedFilter = existing;
    } else {
      savedFilter = {
        id: `aflt-${now}-${crypto.randomBytes(3).toString('hex')}`,
        filterName,
        identityScope,
        accessScope,
        selectedPermissions,
        targetUserIds: validTargetIds,
        status,
        createdAt: now,
        updatedAt: now,
        updatedBy: adminUser.email,
      };
      db.accessFilters.unshift(savedFilter);
    }

    let updatedUsersCount = 0;
    if (applyNow) {
      for (const u of db.users) {
        if (u.isSuperAdmin || u.status === 'revoked') continue;
        const matchesUser =
          validTargetIds.length > 0
            ? validTargetIds.includes(u.id)
            : identityScope === 'gmail'
            ? Boolean(u.email)
            : identityScope === 'phone'
            ? Boolean(u.phone)
            : true;
        if (!matchesUser) continue;

        for (const p of selectedPermissions) {
          if (ALLOWED_REQUESTABLE_PERMS.has(p)) {
            u.clickPermissions[p] = true;
          }
        }
        u.clickPermissions.tab_activity = false;
        u.clickPermissions.tab_settings = false;
        u.updatedAt = now;
        updatedUsersCount++;
      }
    }

    saveControlDb();
    res.json({
      saved: true,
      filter: savedFilter,
      accessFilters: db.accessFilters,
      updatedUsersCount,
    });
  });

  app.patch('/api/admin/access-filters/:id', requireSuperAdmin, (req: Request, res: Response) => {
    const db = getControlDb();
    const adminUser = (req as Request & { alluraUser: StoredUserRecord }).alluraUser;
    const filter = db.accessFilters.find((f) => f.id === req.params.id);
    if (!filter) {
      res.status(404).json({ error: 'Access filter not found.' });
      return;
    }
    const status = req.body?.status;
    if (status === 'access_given' || status === 'access_done') {
      filter.status = status;
    }
    if (typeof req.body?.filterName === 'string' && req.body.filterName.trim()) {
      filter.filterName = req.body.filterName.trim().slice(0, 100);
    }
    filter.updatedAt = Date.now();
    filter.updatedBy = adminUser.email;
    saveControlDb();
    res.json({
      saved: true,
      filter,
      accessFilters: db.accessFilters,
    });
  });

  app.delete('/api/admin/access-filters/:id', requireSuperAdmin, (req: Request, res: Response) => {
    const db = getControlDb();
    const filter = db.accessFilters.find((f) => f.id === req.params.id);
    if (!filter) {
      res.status(404).json({ error: 'Access filter not found.' });
      return;
    }
    const revokeAccess = req.query.revokeAccess === 'true';
    let revokedUsersCount = 0;

    if (revokeAccess) {
      const now = Date.now();
      for (const u of db.users) {
        if (u.isSuperAdmin) continue;
        const matchesUser =
          filter.targetUserIds.length > 0
            ? filter.targetUserIds.includes(u.id)
            : filter.identityScope === 'gmail'
            ? Boolean(u.email)
            : filter.identityScope === 'phone'
            ? Boolean(u.phone)
            : true;
        if (!matchesUser) continue;

        for (const p of filter.selectedPermissions) {
          if (p === 'tab_overview') continue;
          u.clickPermissions[p] = false;
        }
        u.clickPermissions.tab_activity = false;
        u.clickPermissions.tab_settings = false;
        u.updatedAt = now;
        revokedUsersCount++;
      }
    }

    db.accessFilters = db.accessFilters.filter((f) => f.id !== filter.id);
    saveControlDb();
    res.json({
      removed: true,
      revokedUsersCount,
      accessFilters: db.accessFilters,
    });
  });

  app.post('/api/admin/access-requests/:id/resolve', requireSuperAdmin, (req: Request, res: Response) => {
    const db = getControlDb();
    const accessReq = db.accessRequests.find((r) => r.id === req.params.id);
    if (!accessReq) {
      res.status(404).json({ error: 'Access request not found.' });
      return;
    }
    const decision = String(req.body?.decision || '');
    if (decision !== 'approve' && decision !== 'reject' && decision !== 'revoke') {
      res.status(400).json({ error: 'Decision must be approve, reject, or revoke.' });
      return;
    }

    const targetUser = db.users.find((u) => u.id === accessReq.userId);
    const now = Date.now();

    if (decision === 'approve') {
      accessReq.status = 'approved';
      accessReq.resolvedAt = now;
      accessReq.resolvedBy = WORKSPACE_OWNER_NAME;
      if (targetUser) {
        targetUser.status = 'active';
        if (req.body?.clickPermissions && typeof req.body.clickPermissions === 'object') {
          const nextPerms = { ...targetUser.clickPermissions };
          for (const [k, v] of Object.entries(req.body.clickPermissions)) {
            nextPerms[k as ClickPermissionKey] = Boolean(v);
          }
          targetUser.clickPermissions = nextPerms;
        }
        if (accessReq.permissionKey && ALLOWED_REQUESTABLE_PERMS.has(accessReq.permissionKey)) {
          targetUser.clickPermissions[accessReq.permissionKey] = true;
        }
        if (typeof req.body?.role === 'string' && req.body.role !== 'Administrator') {
          targetUser.role = req.body.role as EmployeeRole;
        } else if (accessReq.desiredRole && accessReq.desiredRole !== 'Administrator' && targetUser.role === 'Viewer') {
          targetUser.role = accessReq.desiredRole;
        }
        // Admin-exclusive, delete, and code copy permissions remain strictly locked
        targetUser.clickPermissions.action_delete_project = false;
        targetUser.clickPermissions.action_copy_code_share = false;
        targetUser.clickPermissions.tab_activity = false;
        targetUser.clickPermissions.tab_settings = false;
        targetUser.updatedAt = now;
        appendAuditEntry(
          targetUser,
          accessReq.requestedWing || 'admin-control',
          'Access Request Approved',
          accessReq.targetLabel,
          `${WORKSPACE_OWNER_NAME} granted ${accessReq.permissionKey || accessReq.requestedWing}`
        );
      }
    } else if (decision === 'revoke') {
      accessReq.status = 'revoked';
      accessReq.resolvedAt = now;
      accessReq.resolvedBy = WORKSPACE_OWNER_NAME;
      if (targetUser) {
        if (accessReq.permissionKey && accessReq.permissionKey !== 'tab_overview') {
          targetUser.clickPermissions[accessReq.permissionKey] = false;
        }
        targetUser.clickPermissions.tab_activity = false;
        targetUser.clickPermissions.tab_settings = false;
        targetUser.updatedAt = now;
        appendAuditEntry(
          targetUser,
          accessReq.requestedWing || 'admin-control',
          'Access Removed',
          accessReq.targetLabel,
          `${WORKSPACE_OWNER_NAME} removed ${accessReq.permissionKey || accessReq.requestedWing}`
        );
      }
    } else {
      accessReq.status = 'rejected';
      accessReq.resolvedAt = now;
      accessReq.resolvedBy = WORKSPACE_OWNER_NAME;
      if (targetUser) {
        appendAuditEntry(
          targetUser,
          accessReq.requestedWing || 'admin-control',
          'Access Request Rejected',
          accessReq.targetLabel,
          `${WORKSPACE_OWNER_NAME} declined request for ${accessReq.targetLabel}`
        );
      }
    }

    saveControlDb();
    res.json({
      resolved: true,
      request: accessReq,
      user: targetUser ? toSafeUser(targetUser) : null,
    });
  });

  app.post('/api/admin/share-logs', requireSuperAdmin, (req: Request, res: Response) => {
    const db = getControlDb();
    const adminUser = (req as Request & { alluraUser: StoredUserRecord }).alluraUser;
    const recipientName = String(req.body?.recipientName || '').trim().slice(0, 100);
    const recipientContact = String(req.body?.recipientContact || '').trim().slice(0, 120);
    const wingSegment = String(req.body?.wingSegment || 'full-studio').trim().slice(0, 64);
    const wingLabel = String(req.body?.wingLabel || wingSegment).trim().slice(0, 100);
    const shareUrl = String(req.body?.shareUrl || '').trim().slice(0, 500);
    const note = String(req.body?.note || '').trim().slice(0, 300);
    const statusRaw = String(req.body?.status || 'pending');
    const status: AppShareStatus =
      statusRaw === 'done' || statusRaw === 'working' ? statusRaw : 'pending';

    if (!recipientName || !recipientContact) {
      res.status(400).json({ error: 'Recipient name and Gmail/Phone contact are required.' });
      return;
    }
    if (!shareUrl || !/^https?:\/\//i.test(shareUrl)) {
      res.status(400).json({ error: 'Valid http:// or https:// share URL is required.' });
      return;
    }

    const now = Date.now();
    const record: StoredAppShareRecord = {
      id: `shr-${now}-${crypto.randomBytes(3).toString('hex')}`,
      recipientName,
      recipientContact,
      wingSegment,
      wingLabel,
      shareUrl,
      status,
      note,
      sharedDateStr: new Date(now).toISOString().slice(0, 10),
      createdAt: now,
      updatedAt: now,
    };
    db.appShares.unshift(record);
    if (db.appShares.length > 500) {
      db.appShares = db.appShares.slice(0, 500);
    }
    saveControlDb();

    appendAuditEntry(
      adminUser,
      'admin-control',
      'App Share Logged',
      `${wingLabel} -> ${recipientName}`,
      `Shared ${wingLabel} (${status}) with ${recipientContact}`
    );

    res.status(201).json({
      saved: true,
      share: record,
      appShares: db.appShares,
    });
  });

  app.patch('/api/admin/share-logs/:id', requireSuperAdmin, (req: Request, res: Response) => {
    const db = getControlDb();
    const record = db.appShares.find((s) => s.id === req.params.id);
    if (!record) {
      res.status(404).json({ error: 'Share record not found.' });
      return;
    }
    const statusRaw = req.body?.status;
    if (statusRaw === 'pending' || statusRaw === 'working' || statusRaw === 'done') {
      record.status = statusRaw;
    }
    if (typeof req.body?.note === 'string') {
      record.note = req.body.note.trim().slice(0, 300);
    }
    if (typeof req.body?.recipientName === 'string' && req.body.recipientName.trim()) {
      record.recipientName = req.body.recipientName.trim().slice(0, 100);
    }
    if (typeof req.body?.recipientContact === 'string' && req.body.recipientContact.trim()) {
      record.recipientContact = req.body.recipientContact.trim().slice(0, 120);
    }
    record.updatedAt = Date.now();
    saveControlDb();
    res.json({
      saved: true,
      share: record,
      appShares: db.appShares,
    });
  });

  app.delete('/api/admin/share-logs/:id', requireSuperAdmin, (req: Request, res: Response) => {
    const db = getControlDb();
    const exists = db.appShares.some((s) => s.id === req.params.id);
    if (!exists) {
      res.status(404).json({ error: 'Share record not found.' });
      return;
    }
    db.appShares = db.appShares.filter((s) => s.id !== req.params.id);
    saveControlDb();
    res.json({
      removed: true,
      removedId: req.params.id,
      appShares: db.appShares,
    });
  });

  app.put('/api/admin/config', requireSuperAdmin, (req: Request, res: Response) => {
    const db = getControlDb();
    if (typeof req.body?.appsScriptWebhookUrl === 'string') {
      db.appsScriptWebhookUrl = req.body.appsScriptWebhookUrl.trim();
    }
    if (typeof req.body?.adminInboxEmail === 'string' && req.body.adminInboxEmail.includes('@')) {
      const normalizedInbox = req.body.adminInboxEmail.trim().toLowerCase();
      if (normalizedInbox === SUPER_ADMIN_EMAIL) {
        res.status(400).json({
          error: `Do not connect ${SUPER_ADMIN_EMAIL} to relay inbox; use ${ADMIN_RELAY_INBOX} instead.`,
        });
        return;
      }
      db.adminInboxEmail = normalizedInbox;
    }
    if (typeof req.body?.customShareBaseUrl === 'string') {
      const rawUrl = req.body.customShareBaseUrl.trim().replace(/\/+$/, '');
      if (rawUrl && !/^https?:\/\/[a-zA-Z0-9.-]+(:\d+)?(\/.*)?$/.test(rawUrl)) {
        res.status(400).json({
          error: 'Custom Domain URL must start with https:// or http:// (e.g. https://alluraventuresglobal.com).',
        });
        return;
      }
      db.customShareBaseUrl = rawUrl;
    }
    if (req.body?.enabledTools && typeof req.body.enabledTools === 'object') {
      db.enabledTools = {
        ...db.enabledTools,
        canva: Boolean(req.body.enabledTools.canva),
        teamSync: Boolean(req.body.enabledTools.teamSync),
        aiVisuals: Boolean(req.body.enabledTools.aiVisuals),
        bulk2000: Boolean(req.body.enabledTools.bulk2000),
        selfTest: Boolean(req.body.enabledTools.selfTest),
      };
    }
    if (Array.isArray(req.body?.customFilters)) {
      db.customFilters = req.body.customFilters.slice(0, 50);
    }
    saveControlDb();
    res.json({
      saved: true,
      config: {
        adminPasswordConfigured: db.adminPasswordConfigured,
        appsScriptWebhookUrl: db.appsScriptWebhookUrl,
        adminInboxEmail: db.adminInboxEmail,
        customShareBaseUrl: db.customShareBaseUrl || '',
        enabledTools: db.enabledTools,
        customFilters: db.customFilters,
      },
    });
  });

  app.post('/api/admin/rotate-recovery-codes', requireSuperAdmin, (_req: Request, res: Response) => {
    const db = getControlDb();
    const rec = generateRecoveryCodes();
    db.adminRecoveryHashes = rec.hashes;
    saveControlDb();
    res.json({ recoveryCodes: rec.plain });
  });

  app.get('/api/admin/export-source-zip', requireSuperAdmin, async (_req: Request, res: Response) => {
    try {
      const zip = new JSZip();
      const rootDir = process.cwd();
      const addSourceDir = (dir: string, relBase: string) => {
        for (const name of fs.readdirSync(dir)) {
          if (
            name === 'node_modules' ||
            name === '.allura_data' ||
            name === '.git' ||
            name === 'dist' ||
            name.endsWith('.zip')
          ) {
            continue;
          }
          const full = path.join(dir, name);
          const rel = relBase ? path.posix.join(relBase, name) : name;
          const st = fs.statSync(full);
          if (st.isDirectory()) {
            addSourceDir(full, rel);
          } else {
            zip.file(rel, fs.readFileSync(full));
          }
        }
      };
      addSourceDir(rootDir, '');

      const backupGuide = [
        '# AlluraVentures Global — Full A-to-Z Code, Single-Click Backup & Custom Domain Guide',
        '',
        '## ১. A-to-Z সম্পূর্ণ অ্যাপ চালু করার নিয়ম (Local / Self-Hosted Server)',
        '1. Node.js 20+ ইনস্টল করুন এবং এই ZIP ফাইলটি যেকোনো ফোল্ডারে আনজিপ করুন।',
        '2. টার্মিনাল খুলে চালান:',
        '   npm install',
        '   npm run build',
        '   npm start',
        '3. ব্রাউজারে খুলুন: http://localhost:3000',
        '4. Default Super-Admin Login:',
        '   - Email / Gmail: foysalbhuiyan56@gmail.com',
        '   - Phone: 01682133499',
        '   - Initial Passcode: 01682133499 (আপনি চাইলে সেটিংস থেকে পরিবর্তন করতে পারবেন)',
        '',
        '## ২. বর্তমান সকল অ্যাক্টিভিটি রেখে Single-Click Backup ও Restore পদ্ধতি',
        '- **Workspace Designs, Projects & Approvals Backup**: অ্যাপের `Projects` ট্যাবে গিয়ে `Export Backup JSON` ক্লিক করলে একটি সম্পূর্ণ JSON ব্যাকআপ তৈরি হবে; নতুন হোস্টিংয়ে `Import Backup JSON` দিলেই সব প্রজেক্ট ও ডিজাইন ফিরে আসবে।',
        '- **Users, Approvals & Audit Logs Backup**: এই সার্ভারের `.allura_data/studio-control.json` ফাইলটি কপি করে রাখুন। নতুন সার্ভারের মূল ফোল্ডারে `.allura_data/` রাখলে পূর্বের সব কর্মী অ্যাকাউন্ট, পারমিশন, ক্রেডেনশিয়াল রিকোয়েস্ট এবং লাইভ অডিট লগ ১০০% একই থাকবে।',
        '- **Google Sheets + Gmail Auto-Relay Backup**: Admin Control Tower > Download Vault থেকে Google Apps Script (`Code.gs`) যুক্ত করলে প্রতিটি ডাউনলোড ও অ্যাক্টিভিটি সরাসরি `alluracart@gmail.com` ও আপনার Google Drive-এ ব্যাকআপ থাকবে।',
        '',
        '## ৩. নিজস্ব ডোমেইন (`AlluraVentures Global`) সেটআপ গাইড',
        '- AI Studio-র `*.run.app` লিংকটি প্ল্যাটফর্ম থেকে অটো-জেনারেটেড হওয়ায় মূল হোস্টনাম কোডের ভেতর থেকে বদলানো যায় না।',
        '- নিজস্ব কাস্টম ডোমেইন (যেমন `https://alluraventuresglobal.com`) ব্যবহার করতে চাইলে:',
        '  1. Netlify, Render, Railway, বা Google Cloud Run-এ এই সোর্স কোড ডিপ্লয় করুন (অথবা স্ট্যাটিক প্রিভিউর জন্য Admin Control Tower থেকে `Netlify Ready ZIP` ব্যবহার করুন)।',
        '  2. হোস্টিং প্যানেল থেকে `alluraventuresglobal.com` কাস্টম ডোমেইন যুক্ত করে DNS (CNAME/A record) সেট করুন।',
        '  3. এরপর Admin Control Tower > Shareable Links-এ গিয়ে Custom Domain ফিল্ডে `https://alluraventuresglobal.com` সেভ করলে অ্যাপের সব শেয়ার লিংক নতুন ডোমেইনে তৈরি হবে এবং পূর্বের সব অ্যাক্টিভিটি বজায় থাকবে।',
        '',
      ].join('\n');

      zip.file('ALLURAVENTURES_GLOBAL_BACKUP_AND_DOMAIN_GUIDE.md', backupGuide);
      const buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="alluraventures-global-full-a2z-source.zip"');
      res.setHeader('Cache-Control', 'no-store');
      res.send(buf);
      return;
    } catch {
      const candidates = [
        path.join(process.cwd(), 'public', 'alluracart-image-studio-source.zip'),
        path.join(process.cwd(), 'dist', 'alluracart-image-studio-source.zip'),
      ];
      const target = candidates.find((p) => fs.existsSync(p));
      if (!target) {
        res.status(404).json({ error: 'Source archive not available.' });
        return;
      }
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="alluraventures-global-full-a2z-source.zip"');
      res.setHeader('Cache-Control', 'no-store');
      res.sendFile(target);
    }
  });

  app.get('/api/admin/export-netlify-zip', requireSuperAdmin, async (_req: Request, res: Response) => {
    try {
      const distDir = path.join(process.cwd(), 'dist');
      if (fs.existsSync(path.join(distDir, 'index.html'))) {
        const zip = new JSZip();
        const addDistDir = (dirPath: string, zipBase: string) => {
          for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
            if (entry.name.endsWith('.zip')) continue;
            const fullPath = path.join(dirPath, entry.name);
            const relPath = zipBase ? `${zipBase}/${entry.name}` : entry.name;
            if (entry.isDirectory()) {
              addDistDir(fullPath, relPath);
            } else if (entry.isFile()) {
              zip.file(relPath, fs.readFileSync(fullPath));
            }
          }
        };
        addDistDir(distDir, '');
        zip.file('_redirects', '/* /index.html 200\n');
        zip.file(
          'netlify.toml',
          '[[redirects]]\n  from = "/*"\n  to = "/index.html"\n  status = 200\n'
        );
        const buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Disposition', 'attachment; filename="alluraventures-global-netlify-deploy.zip"');
        res.setHeader('Cache-Control', 'no-store');
        res.send(buf);
        return;
      }
    } catch {
      // fall through to prebuilt fallback if needed
    }
    const candidates = [
      path.join(process.cwd(), 'public', 'alluracart-netlify-deploy.zip'),
      path.join(process.cwd(), 'dist', 'alluracart-netlify-deploy.zip'),
    ];
    const target = candidates.find((p) => fs.existsSync(p));
    if (!target) {
      res.status(404).json({ error: 'Netlify deploy archive not built yet. Run npm run build first.' });
      return;
    }
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="alluraventures-global-netlify-deploy.zip"');
    res.setHeader('Cache-Control', 'no-store');
    res.sendFile(target);
  });

  app.get('/api/admin/downloads/:id/file', requireSuperAdmin, (req: Request, res: Response) => {
    const db = getControlDb();
    const rec = db.downloads.find((d) => d.id === req.params.id);
    if (!rec || !rec.storedFileName) {
      res.status(404).json({ error: 'Stored download file not found.' });
      return;
    }
    const full = getDownloadVaultFilePath(rec.storedFileName);
    if (!full) {
      res.status(404).json({ error: 'Download artifact expired from local vault.' });
      return;
    }
    res.setHeader('Content-Disposition', `attachment; filename="${rec.fileName}"`);
    res.setHeader('Content-Type', rec.mimeType || 'application/octet-stream');
    res.sendFile(full);
  });

  app.post('/api/ai/orchestrate', async (req: Request, res: Response) => {
    const rawBrief = typeof req.body?.brief === 'string' ? req.body.brief.trim() : '';
    const goal = typeof req.body?.goal === 'string' ? req.body.goal.trim().slice(0, 120) : 'ecommerce-growth';
    const persona = typeof req.body?.persona === 'string' ? req.body.persona.trim().slice(0, 120) : 'Skeptical Buyer';

    if (rawBrief.length < 3 || rawBrief.length > 2000) {
      res.status(400).json({
        ok: false,
        error: 'Brief must be between 3 and 2,000 characters.',
      });
      return;
    }

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        ok: false,
        fallbackRecommended: true,
        error: 'Server GEMINI_API_KEY is not configured; using built-in $0 offline engine.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: { 'User-Agent': 'aistudio-build' },
          timeout: 9000,
        },
      });

      const prompt = [
        'You are the Master AI Orchestrator for Allura Ventures Creative Studio.',
        'Synthesize 8 interconnected operational domains in EQUAL Bangla (বাংলা) and English for the user brief below.',
        `User Brief: ${rawBrief}`,
        `Primary Goal: ${goal}`,
        `Target Roleplay Persona: ${persona}`,
        'Requirements:',
        '- Every section must give concrete, actionable steps, numbers, scripts, and color hexes tailored specifically to the brief.',
        '- Never output generic filler or mention AI disclaimers.',
        '- Provide crisp bilingual Bangla + English strings.',
      ].join('\n');

      const generatePromise = ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          abortSignal: AbortSignal.timeout(10500),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              specBuild: {
                type: Type.OBJECT,
                properties: {
                  titleBn: { type: Type.STRING },
                  titleEn: { type: Type.STRING },
                  summaryBn: { type: Type.STRING },
                  summaryEn: { type: Type.STRING },
                  checklist: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['titleBn', 'titleEn', 'summaryBn', 'summaryEn', 'checklist'],
              },
              designColor: {
                type: Type.OBJECT,
                properties: {
                  titleBn: { type: Type.STRING },
                  titleEn: { type: Type.STRING },
                  paletteHex: { type: Type.ARRAY, items: { type: Type.STRING } },
                  typographyBn: { type: Type.STRING },
                  typographyEn: { type: Type.STRING },
                  visualDirectionBn: { type: Type.STRING },
                  visualDirectionEn: { type: Type.STRING },
                },
                required: [
                  'titleBn',
                  'titleEn',
                  'paletteHex',
                  'typographyBn',
                  'typographyEn',
                  'visualDirectionBn',
                  'visualDirectionEn',
                ],
              },
              websiteLanding: {
                type: Type.OBJECT,
                properties: {
                  titleBn: { type: Type.STRING },
                  titleEn: { type: Type.STRING },
                  headlineBn: { type: Type.STRING },
                  headlineEn: { type: Type.STRING },
                  subheadlineBn: { type: Type.STRING },
                  subheadlineEn: { type: Type.STRING },
                  croSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: [
                  'titleBn',
                  'titleEn',
                  'headlineBn',
                  'headlineEn',
                  'subheadlineBn',
                  'subheadlineEn',
                  'croSteps',
                ],
              },
              dataForecast: {
                type: Type.OBJECT,
                properties: {
                  titleBn: { type: Type.STRING },
                  titleEn: { type: Type.STRING },
                  kpis: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        labelBn: { type: Type.STRING },
                        labelEn: { type: Type.STRING },
                        target: { type: Type.STRING },
                      },
                      required: ['labelBn', 'labelEn', 'target'],
                    },
                  },
                  projectionNoteBn: { type: Type.STRING },
                  projectionNoteEn: { type: Type.STRING },
                },
                required: ['titleBn', 'titleEn', 'kpis', 'projectionNoteBn', 'projectionNoteEn'],
              },
              ecommerceTactics: {
                type: Type.OBJECT,
                properties: {
                  titleBn: { type: Type.STRING },
                  titleEn: { type: Type.STRING },
                  tactics: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        hookBn: { type: Type.STRING },
                        hookEn: { type: Type.STRING },
                        channel: { type: Type.STRING },
                      },
                      required: ['hookBn', 'hookEn', 'channel'],
                    },
                  },
                },
                required: ['titleBn', 'titleEn', 'tactics'],
              },
              commsNegotiation: {
                type: Type.OBJECT,
                properties: {
                  titleBn: { type: Type.STRING },
                  titleEn: { type: Type.STRING },
                  openingScriptBn: { type: Type.STRING },
                  openingScriptEn: { type: Type.STRING },
                  objectionReplies: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        objectionBn: { type: Type.STRING },
                        replyBn: { type: Type.STRING },
                        replyEn: { type: Type.STRING },
                      },
                      required: ['objectionBn', 'replyBn', 'replyEn'],
                    },
                  },
                },
                required: ['titleBn', 'titleEn', 'openingScriptBn', 'openingScriptEn', 'objectionReplies'],
              },
              ideasThinking: {
                type: Type.OBJECT,
                properties: {
                  titleBn: { type: Type.STRING },
                  titleEn: { type: Type.STRING },
                  models: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        modelName: { type: Type.STRING },
                        insightBn: { type: Type.STRING },
                        insightEn: { type: Type.STRING },
                      },
                      required: ['modelName', 'insightBn', 'insightEn'],
                    },
                  },
                },
                required: ['titleBn', 'titleEn', 'models'],
              },
              executiveReportRoleplay: {
                type: Type.OBJECT,
                properties: {
                  titleBn: { type: Type.STRING },
                  titleEn: { type: Type.STRING },
                  execSummaryBn: { type: Type.STRING },
                  execSummaryEn: { type: Type.STRING },
                  roleplayPromptBn: { type: Type.STRING },
                  roleplayPromptEn: { type: Type.STRING },
                  recommendedToolNames: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: [
                  'titleBn',
                  'titleEn',
                  'execSummaryBn',
                  'execSummaryEn',
                  'roleplayPromptBn',
                  'roleplayPromptEn',
                  'recommendedToolNames',
                ],
              },
            },
            required: [
              'specBuild',
              'designColor',
              'websiteLanding',
              'dataForecast',
              'ecommerceTactics',
              'commsNegotiation',
              'ideasThinking',
              'executiveReportRoleplay',
            ],
          },
        },
      });

      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Gemini orchestrator request timed out; switching to offline $0 engine.')), 11500);
      });

      const response = await Promise.race([generatePromise, timeoutPromise]);
      const parsed = JSON.parse(response.text || '{}');
      res.json({
        ok: true,
        source: 'gemini',
        model: 'gemini-4-hydrogen',
        generatedAt: Date.now(),
        result: parsed,
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        fallbackRecommended: true,
        error: err instanceof Error ? err.message : 'Gemini orchestrator transient failure.',
      });
    }
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'alluraventures-global',
      status: 'active',
      checkedAt: Date.now(),
    });
  });

  app.get('/api/admin/test-health', requireSuperAdmin, (_req: Request, res: Response) => {
    const db = getControlDb();
    res.json({
      ok: true,
      checkedAt: Date.now(),
      totalUsers: db.users.length,
      pendingApprovals: db.users.filter((u) => u.status === 'pending').length,
      pendingAccessRequests: db.accessRequests.filter((r) => r.status === 'pending').length,
      activeSessions: authSessions.size,
      liveOnline: livePresenceMap.size,
      auditEventsCount: db.auditLogs.length,
      downloadVaultCount: db.downloads.length,
      appsScriptRelayConfigured: Boolean(db.appsScriptWebhookUrl),
    });
  });

  mountBulkAiRoutes(app, requireAuth);
}
