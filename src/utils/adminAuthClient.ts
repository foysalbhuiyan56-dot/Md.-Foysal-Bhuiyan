import {
  AccessFilterIdentityScope,
  AccessFilterRecord,
  AccessFilterScope,
  AccessFilterStatus,
  AdminCustomFilter,
  AdminManagedUser,
  AppShareRecord,
  AppShareStatus,
  ClickPermissionKey,
  DownloadRelayRecord,
  EnabledWorkspaceTools,
  LiveFieldMetrics,
  LivePresenceEntry,
  PortalMode,
  SafeAuthUser,
  ServerClickAuditEntry,
  WingAccessRequest,
  WingLiveSummaryEntry,
} from '../types/admin';
import { EmployeeRole } from '../types/studio';
import { firebaseAuth } from '../firebase';
import {
  DEFAULT_CUSTOM_FILTERS,
  DEFAULT_ENABLED_TOOLS,
  SUPER_ADMIN_EMAIL_LOWER,
  adminPatchUserInFirestore,
  adminResolveRequestInFirestore,
  adminSaveWorkspaceConfigInFirestore,
  appendAuditLogToFirestore,
  appendDownloadVaultToFirestore,
  ensureFirestoreUserProfile,
  fetchAdminFirestoreSnapshot,
  fetchMyAccessRequestsFromFirestore,
  isFirebaseSuperAdminUser,
  restoreFirebaseSession,
  saveAiToolBindingToFirestore,
  signInGoogleWithFirestore,
  signOutFirebaseAuth,
  submitAccessRequestToFirestore,
  writeLivePresenceToFirestore,
} from './firebaseCloudStore';

const TOKEN_STORAGE_KEY = 'alluracart_auth_token_v1';
const OFFLINE_USER_CACHE_KEY = 'alluracart_offline_user_cache_v1';
const OFFLINE_AUDIT_QUEUE_KEY = 'alluracart_offline_audit_queue_v1';

export interface AuthBootstrapResponse {
  adminConfigured: boolean;
  superAdminEmail: string;
  adminInboxEmail: string;
  authenticatedUser: SafeAuthUser | null;
  enabledTools: EnabledWorkspaceTools;
  customFilters: AdminCustomFilter[];
  accessFilters?: AccessFilterRecord[];
}

export interface AdminOverviewResponse {
  serverNow: number;
  serverDateStr: string;
  users: AdminManagedUser[];
  livePresence: LivePresenceEntry[];
  wingLiveSummary: WingLiveSummaryEntry[];
  accessRequests: WingAccessRequest[];
  auditLogs: ServerClickAuditEntry[];
  downloads: DownloadRelayRecord[];
  config: {
    adminPasswordConfigured: boolean;
    appsScriptWebhookUrl: string;
    adminInboxEmail: string;
    customShareBaseUrl?: string;
    enabledTools: EnabledWorkspaceTools;
    customFilters: AdminCustomFilter[];
  };
  accessFilters: AccessFilterRecord[];
  appShares?: AppShareRecord[];
  recoveryCodesRemaining: number;
}

export function getStoredAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredAuthToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function cacheOfflineUserSession(
  user: SafeAuthUser | null,
  enabledTools?: EnabledWorkspaceTools,
  customFilters?: AdminCustomFilter[]
) {
  try {
    if (!user) {
      localStorage.removeItem(OFFLINE_USER_CACHE_KEY);
      return;
    }
    localStorage.setItem(
      OFFLINE_USER_CACHE_KEY,
      JSON.stringify({ user, enabledTools, customFilters, cachedAt: Date.now() })
    );
  } catch {
    // ignore
  }
}

export function loadOfflineUserCache(): {
  user: SafeAuthUser | null;
  enabledTools?: EnabledWorkspaceTools;
  customFilters?: AdminCustomFilter[];
} {
  try {
    const raw = localStorage.getItem(OFFLINE_USER_CACHE_KEY);
    if (!raw) return { user: null };
    return JSON.parse(raw) as {
      user: SafeAuthUser | null;
      enabledTools?: EnabledWorkspaceTools;
      customFilters?: AdminCustomFilter[];
    };
  } catch {
    return { user: null };
  }
}

function buildHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...extra,
  };
  const tok = getStoredAuthToken();
  if (tok) headers['x-allura-auth-token'] = tok;
  return headers;
}

async function apiJson<T>(
  url: string,
  init?: RequestInit & { timeoutMs?: number }
): Promise<T> {
  const { timeoutMs = 10000, ...fetchInit } = init || {};
  const normalizedUrl = url.startsWith('./api/') ? url.slice(1) : url;
  const maxAttempts = 2;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer =
      typeof window !== 'undefined' && timeoutMs > 0
        ? window.setTimeout(() => controller.abort(), timeoutMs)
        : null;

    try {
      const res = await fetch(normalizedUrl, {
        credentials: 'include',
        ...fetchInit,
        signal: fetchInit.signal ?? controller.signal,
        headers: buildHeaders(
          fetchInit?.body
            ? {
                'Content-Type': 'application/json',
                ...(fetchInit?.headers as Record<string, string>),
              }
            : (fetchInit?.headers as Record<string, string>)
        ),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        if (attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 700));
          continue;
        }
        const redirectedToGoogle =
          (res.url || '').includes('accounts.google.com') || res.type === 'opaqueredirect';
        if (redirectedToGoogle || res.status === 403 || res.status === 401) {
          throw new Error(
            `অ্যাক্সেস ব্লকড (HTTP ${res.status}): এটি AI Studio-র প্রাইভেট Dev লিংক (ais-dev), যা অন্য ব্রাউজার/ইনকগনিটো বা ভিন্ন Google অ্যাকাউন্ট থেকে API ব্লক করে। সমাধান: AI Studio-র ওপরের Share বাটনে ক্লিক করে অ্যাপটি পাবলিশ করে ais-pre লিংক ব্যবহার করুন, অথবা টেস্ট করতে আপনার মূল Google অ্যাকাউন্টের ব্রাউজার থেকে ওপেন করুন।`
          );
        }
        throw new Error(
          `সার্ভার API এই মুহূর্তে রেসপন্স করছে না (HTTP ${res.status})। অনুগ্রহ করে পেজটি রিফ্রেশ করুন; আর Netlify-এর মতো স্ট্যাটিক হোস্টে থাকলে Express সার্ভার ছাড়া লগইন চলবে না।`
        );
      }
      const data = (await res.json()) as T & { error?: string };
      if (!res.ok) {
        if (res.status >= 502 && attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 700));
          continue;
        }
        const err = new Error(data.error || `Request failed (${res.status})`) as Error & {
          status?: number;
          payload?: unknown;
        };
        err.status = res.status;
        err.payload = data;
        throw err;
      }
      return data;
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      if (!isAbort && attempt < maxAttempts && !(err instanceof Error && 'status' in err)) {
        await new Promise((r) => setTimeout(r, 700));
        continue;
      }
      if (isAbort) {
        throw new Error('সার্ভার রেসপন্স সময় শেষ হয়েছে — অনুগ্রহ করে পেজ রিফ্রেশ করে আবার চেষ্টা করুন।');
      }
      throw err;
    } finally {
      if (timer !== null) window.clearTimeout(timer);
    }
  }

  throw new Error('সার্ভার API পাওয়া যায়নি।');
}

async function exchangeUserGoogleSession(
  idToken: string,
  options?: { requestedWing?: string; requestNote?: string }
): Promise<{
  user: SafeAuthUser;
  token: string;
  enabledTools: EnabledWorkspaceTools;
  customFilters: AdminCustomFilter[];
  accessFilters?: AccessFilterRecord[];
} | null> {
  if (!idToken) return null;
  try {
    const res = await apiJson<{
      user: SafeAuthUser;
      token: string;
      enabledTools: EnabledWorkspaceTools;
      customFilters: AdminCustomFilter[];
      accessFilters?: AccessFilterRecord[];
    }>('/api/auth/user/google', {
      method: 'POST',
      body: JSON.stringify({
        idToken,
        ...(options?.requestedWing ? { requestedWing: options.requestedWing } : {}),
        ...(options?.requestNote ? { requestNote: options.requestNote } : {}),
      }),
      timeoutMs: 4000,
    });
    if (res.token) setStoredAuthToken(res.token);
    return res;
  } catch {
    return null;
  }
}

export async function bootstrapAuthState(options?: {
  skipOfflineFallback?: boolean;
  timeoutMs?: number;
  portalMode?: PortalMode;
}): Promise<AuthBootstrapResponse> {
  const portalMode: PortalMode = options?.portalMode || 'user';
  let serverBoot: AuthBootstrapResponse | null = null;
  try {
    serverBoot = await apiJson<AuthBootstrapResponse>('/api/auth/bootstrap', {
      timeoutMs: options?.timeoutMs ?? 2500,
    });
    if (serverBoot.authenticatedUser) {
      cacheOfflineUserSession(
        serverBoot.authenticatedUser,
        serverBoot.enabledTools,
        serverBoot.customFilters
      );
      return serverBoot;
    }
  } catch {
    serverBoot = null;
  }

  const fbSession = await restoreFirebaseSession(portalMode);
  if (fbSession) {
    if (portalMode === 'user' && firebaseAuth.currentUser) {
      const idTok = await firebaseAuth.currentUser.getIdToken().catch(() => '');
      const bridged = await exchangeUserGoogleSession(idTok);
      if (bridged) {
        cacheOfflineUserSession(bridged.user, bridged.enabledTools, bridged.customFilters);
        return {
          adminConfigured: true,
          superAdminEmail: '',
          adminInboxEmail: '',
          authenticatedUser: bridged.user,
          enabledTools: bridged.enabledTools,
          customFilters: bridged.customFilters,
          accessFilters: bridged.accessFilters || [],
        };
      }
    }
    cacheOfflineUserSession(fbSession.user, fbSession.enabledTools, fbSession.customFilters);
    return {
      adminConfigured: true,
      superAdminEmail: fbSession.user.isSuperAdmin ? SUPER_ADMIN_EMAIL_LOWER : '',
      adminInboxEmail: '',
      authenticatedUser: fbSession.user,
      enabledTools: fbSession.enabledTools,
      customFilters: fbSession.customFilters,
      accessFilters: serverBoot?.accessFilters || [],
    };
  }

  if (serverBoot) return serverBoot;

  const cached = options?.skipOfflineFallback ? { user: null } : loadOfflineUserCache();
  return {
    adminConfigured: true,
    superAdminEmail: '',
    adminInboxEmail: '',
    authenticatedUser: cached.user,
    enabledTools: cached.enabledTools || DEFAULT_ENABLED_TOOLS,
    customFilters:
      cached.customFilters && cached.customFilters.length > 0
        ? cached.customFilters
        : DEFAULT_CUSTOM_FILTERS,
    accessFilters: [],
  };
}

export async function loginUserWithGoogle(options?: {
  requestedWing?: string;
  requestNote?: string;
}): Promise<{
  user: SafeAuthUser;
  enabledTools: EnabledWorkspaceTools;
  customFilters: AdminCustomFilter[];
  accessFilters?: AccessFilterRecord[];
}> {
  const fbRes = await signInGoogleWithFirestore('user', options);
  const bridged = await exchangeUserGoogleSession(fbRes.idToken, options);
  if (bridged) {
    // Prefer Firestore status/permissions when Express and Firestore both exist, unless Express is already updated
    const mergedUser: SafeAuthUser =
      fbRes.user.status === 'active' || bridged.user.status !== 'active'
        ? fbRes.user
        : bridged.user;
    cacheOfflineUserSession(mergedUser, bridged.enabledTools, bridged.customFilters);
    return {
      user: mergedUser,
      enabledTools: bridged.enabledTools,
      customFilters: bridged.customFilters,
      accessFilters: bridged.accessFilters || [],
    };
  }
  cacheOfflineUserSession(fbRes.user, fbRes.enabledTools, fbRes.customFilters);
  return {
    user: fbRes.user,
    enabledTools: fbRes.enabledTools,
    customFilters: fbRes.customFilters,
    accessFilters: [],
  };
}

export async function setupSuperAdmin(params: {
  email: string;
  password: string;
  phone?: string;
  displayName?: string;
}): Promise<{
  user: SafeAuthUser;
  token: string;
  recoveryCodes: string[];
  enabledTools: EnabledWorkspaceTools;
  customFilters: AdminCustomFilter[];
  accessFilters?: AccessFilterRecord[];
}> {
  const res = await apiJson<{
    user: SafeAuthUser;
    token: string;
    recoveryCodes: string[];
    enabledTools: EnabledWorkspaceTools;
    customFilters: AdminCustomFilter[];
    accessFilters?: AccessFilterRecord[];
  }>('/api/auth/admin/setup', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  setStoredAuthToken(res.token);
  cacheOfflineUserSession(res.user, res.enabledTools, res.customFilters);
  return res;
}

export async function loginAdminWithGoogle(idToken: string): Promise<{
  user: SafeAuthUser;
  token: string;
  enabledTools: EnabledWorkspaceTools;
  customFilters: AdminCustomFilter[];
  accessFilters?: AccessFilterRecord[];
}> {
  try {
    const res = await apiJson<{
      user: SafeAuthUser;
      token: string;
      enabledTools: EnabledWorkspaceTools;
      customFilters: AdminCustomFilter[];
      accessFilters?: AccessFilterRecord[];
    }>('/api/auth/admin/google', {
      method: 'POST',
      body: JSON.stringify({ idToken }),
      timeoutMs: 4500,
    });
    setStoredAuthToken(res.token);
    cacheOfflineUserSession(res.user, res.enabledTools, res.customFilters);
    if (firebaseAuth.currentUser) {
      void ensureFirestoreUserProfile(firebaseAuth.currentUser).catch(() => undefined);
    }
    return res;
  } catch (err) {
    // Cloud Firestore fallback when Express /api/* is unavailable or blocked by proxy 403
    if (firebaseAuth.currentUser && isFirebaseSuperAdminUser(firebaseAuth.currentUser)) {
      const fbProfile = await ensureFirestoreUserProfile(firebaseAuth.currentUser);
      cacheOfflineUserSession(fbProfile.user, fbProfile.enabledTools, fbProfile.customFilters);
      return {
        user: fbProfile.user,
        token: '',
        enabledTools: fbProfile.enabledTools,
        customFilters: fbProfile.customFilters,
        accessFilters: [],
      };
    }
    throw err;
  }
}

export async function loginWithIdentifier(params: {
  identifier: string;
  password: string;
  portalMode?: PortalMode;
}): Promise<{
  user: SafeAuthUser;
  token: string;
  enabledTools: EnabledWorkspaceTools;
  customFilters: AdminCustomFilter[];
  accessFilters?: AccessFilterRecord[];
}> {
  const res = await apiJson<{
    user: SafeAuthUser;
    token: string;
    enabledTools: EnabledWorkspaceTools;
    customFilters: AdminCustomFilter[];
    accessFilters?: AccessFilterRecord[];
  }>('./api/auth/login', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  setStoredAuthToken(res.token);
  cacheOfflineUserSession(res.user, res.enabledTools, res.customFilters);
  return res;
}

export async function registerAccessRequest(params: {
  displayName: string;
  email: string;
  phone: string;
  password: string;
  requestedWing?: string;
  requestNote?: string;
}): Promise<{
  instantSignIn?: boolean;
  pending: boolean;
  message: string;
  user?: SafeAuthUser;
  token?: string;
  enabledTools?: EnabledWorkspaceTools;
  customFilters?: AdminCustomFilter[];
  accessFilters?: AccessFilterRecord[];
}> {
  const res = await apiJson<{
    instantSignIn?: boolean;
    pending: boolean;
    message: string;
    user?: SafeAuthUser;
    token?: string;
    enabledTools?: EnabledWorkspaceTools;
    customFilters?: AdminCustomFilter[];
    accessFilters?: AccessFilterRecord[];
  }>('./api/auth/register', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  if (res.token && res.user) {
    setStoredAuthToken(res.token);
    cacheOfflineUserSession(res.user, res.enabledTools, res.customFilters);
  }
  return res;
}

export async function resetPasswordApi(params: {
  mode: 'admin-recovery' | 'admin-email-otp' | 'admin-email-otp-verify' | 'staff-request';
  identifier: string;
  recoveryCode?: string;
  otp?: string;
  newPassword?: string;
}): Promise<{
  resetOk?: boolean;
  otpSent?: boolean;
  requested?: boolean;
  message?: string;
  user?: SafeAuthUser;
  token?: string;
  remainingCodes?: number;
}> {
  const res = await apiJson<{
    resetOk?: boolean;
    otpSent?: boolean;
    requested?: boolean;
    message?: string;
    user?: SafeAuthUser;
    token?: string;
    remainingCodes?: number;
  }>('./api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  if (res.token && res.user) {
    setStoredAuthToken(res.token);
    cacheOfflineUserSession(res.user);
  }
  return res;
}

export async function logoutAuth(): Promise<void> {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(),
    });
  } catch {
    // ignore offline logout network error
  }
  await signOutFirebaseAuth();
  setStoredAuthToken(null);
  cacheOfflineUserSession(null);
}

export async function sendPresenceHeartbeat(
  activeTab: string,
  activeAction: string,
  extras?: {
    activeWing?: string;
    dateStr?: string;
    fieldMetrics?: LiveFieldMetrics;
  }
): Promise<void> {
  if (!navigator.onLine) return;
  const cached = loadOfflineUserCache();
  const dateStr = extras?.dateStr || new Date().toISOString().slice(0, 10);
  if (cached.user && firebaseAuth.currentUser) {
    void writeLivePresenceToFirestore({
      user: cached.user,
      activeTab,
      activeWing: extras?.activeWing || activeTab,
      activeAction,
      dateStr,
      fieldMetrics: extras?.fieldMetrics,
    });
  }
  try {
    await fetch('/api/presence/heartbeat', {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        activeTab,
        activeWing: extras?.activeWing || activeTab,
        activeAction,
        dateStr,
        fieldMetrics: extras?.fieldMetrics,
      }),
    });
  } catch {
    // quiet
  }
}

export async function sendClickAuditEvent(params: {
  pageTab: string;
  actionType: string;
  targetLabel: string;
  details: string;
}): Promise<void> {
  const cached = loadOfflineUserCache();
  if (cached.user && firebaseAuth.currentUser) {
    void appendAuditLogToFirestore({
      user: cached.user,
      ...params,
    });
  }
  if (!navigator.onLine) {
    try {
      const existing = JSON.parse(localStorage.getItem(OFFLINE_AUDIT_QUEUE_KEY) || '[]') as unknown[];
      existing.push({ ...params, queuedAt: Date.now() });
      localStorage.setItem(OFFLINE_AUDIT_QUEUE_KEY, JSON.stringify(existing.slice(-200)));
    } catch {
      // ignore
    }
    return;
  }

  try {
    const queuedRaw = localStorage.getItem(OFFLINE_AUDIT_QUEUE_KEY);
    if (queuedRaw) {
      localStorage.removeItem(OFFLINE_AUDIT_QUEUE_KEY);
      const queued = JSON.parse(queuedRaw) as Array<typeof params>;
      for (const item of queued) {
        await fetch('/api/audit/event', {
          method: 'POST',
          credentials: 'include',
          headers: buildHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify(item),
        });
      }
    }
    await fetch('/api/audit/event', {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(params),
    });
  } catch {
    // quiet
  }
}

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      const idx = res.indexOf(',');
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = () => reject(new Error('Base64 convert error'));
    reader.readAsDataURL(blob);
  });
}

export async function relayDownloadToAdmin(params: {
  blob: Blob;
  fileName: string;
  sourceTab: string;
  activeWing?: string;
  sendToAdminEmail: boolean;
}): Promise<{ ok: boolean; emailDeliveryStatus?: string; relayNote?: string }> {
  const cached = loadOfflineUserCache();
  if (cached.user && firebaseAuth.currentUser) {
    void appendDownloadVaultToFirestore({
      user: cached.user,
      fileName: params.fileName,
      mimeType: params.blob.type || 'application/octet-stream',
      fileSizeBytes: params.blob.size,
      sourceTab: params.sourceTab,
      activeWing: params.activeWing,
    });
  }
  try {
    let base64Data = '';
    if (params.blob.size <= 11 * 1024 * 1024) {
      base64Data = await blobToBase64(params.blob);
    }
    const res = await fetch('./api/downloads/relay', {
      method: 'POST',
      keepalive: true,
      credentials: 'include',
      headers: buildHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        fileName: params.fileName,
        mimeType: params.blob.type || 'application/octet-stream',
        fileSizeBytes: params.blob.size,
        sourceTab: params.activeWing ? `${params.sourceTab} (${params.activeWing})` : params.sourceTab,
        sendToAdminEmail: params.sendToAdminEmail,
        base64Data,
      }),
    });
    if (!res.ok) return { ok: false };
    return (await res.json()) as {
      ok: boolean;
      emailDeliveryStatus?: string;
      relayNote?: string;
    };
  } catch {
    return { ok: false };
  }
}

/* --------------------- Super-Admin API Wrappers --------------------- */
export async function fetchAdminOverview(includeAdminLogs = false): Promise<AdminOverviewResponse> {
  let serverOverview: AdminOverviewResponse | null = null;
  let serverErr: unknown = null;
  try {
    serverOverview = await apiJson<AdminOverviewResponse>(
      `/api/admin/overview?includeAdminLogs=${includeAdminLogs ? 'true' : 'false'}`,
      { timeoutMs: 4500 }
    );
  } catch (err) {
    serverErr = err;
  }

  let fbSnap: Awaited<ReturnType<typeof fetchAdminFirestoreSnapshot>> = null;
  try {
    fbSnap = await fetchAdminFirestoreSnapshot();
  } catch {
    fbSnap = null;
  }

  if (!serverOverview && !fbSnap) {
    throw serverErr instanceof Error ? serverErr : new Error('Unable to load Admin overview.');
  }

  if (serverOverview && !fbSnap) return serverOverview;

  const base: AdminOverviewResponse = serverOverview || {
    serverNow: Date.now(),
    serverDateStr: new Date().toISOString().slice(0, 10),
    users: [],
    livePresence: [],
    wingLiveSummary: [],
    accessRequests: [],
    auditLogs: [],
    downloads: [],
    config: {
      adminPasswordConfigured: true,
      appsScriptWebhookUrl: '',
      adminInboxEmail: '',
      customShareBaseUrl: fbSnap?.customShareBaseUrl || '',
      enabledTools: fbSnap?.enabledTools || DEFAULT_ENABLED_TOOLS,
      customFilters: fbSnap?.customFilters || DEFAULT_CUSTOM_FILTERS,
    },
    accessFilters: [],
    appShares: [],
    recoveryCodesRemaining: 0,
  };

  if (fbSnap) {
    const userMap = new Map<string, AdminManagedUser>();
    const emailToId = new Map<string, string>();
    for (const u of base.users) {
      userMap.set(u.id, u);
      if (u.email) emailToId.set(u.email.toLowerCase(), u.id);
    }
    for (const fu of fbSnap.users) {
      const matchedId = fu.email ? emailToId.get(fu.email.toLowerCase()) : undefined;
      if (matchedId && matchedId !== fu.id) {
        userMap.delete(matchedId);
      }
      userMap.set(fu.id, fu);
      if (fu.email) emailToId.set(fu.email.toLowerCase(), fu.id);
    }

    const reqMap = new Map<string, WingAccessRequest>();
    for (const r of base.accessRequests) reqMap.set(r.id, r);
    for (const fr of fbSnap.accessRequests) reqMap.set(fr.id, fr);

    const logMap = new Map<string, ServerClickAuditEntry>();
    for (const l of base.auditLogs) logMap.set(l.id, l);
    for (const fl of fbSnap.auditLogs) logMap.set(fl.id, fl);

    const presenceMap = new Map<string, LivePresenceEntry>();
    for (const p of base.livePresence) presenceMap.set(p.identifier.toLowerCase(), p);
    for (const fp of fbSnap.livePresence) {
      const key = fp.identifier.toLowerCase();
      const prev = presenceMap.get(key);
      if (!prev || fp.lastSeenAt > prev.lastSeenAt) {
        presenceMap.set(key, fp);
      }
    }

    const downloadMap = new Map<string, DownloadRelayRecord>();
    for (const d of base.downloads) downloadMap.set(d.id, d);
    for (const fd of fbSnap.downloads) {
      const hasCloseServerMatch = base.downloads.some(
        (sd) =>
          sd.fileName === fd.fileName &&
          sd.identifier.toLowerCase() === fd.identifier.toLowerCase() &&
          Math.abs(sd.timestamp - fd.timestamp) < 15_000
      );
      if (!hasCloseServerMatch && !downloadMap.has(fd.id)) {
        downloadMap.set(fd.id, fd);
      }
    }

    base.users = Array.from(userMap.values());
    base.accessRequests = Array.from(reqMap.values()).sort((a, b) => b.requestedAt - a.requestedAt);
    base.auditLogs = Array.from(logMap.values()).sort((a, b) => b.timestamp - a.timestamp);
    base.livePresence = Array.from(presenceMap.values()).sort((a, b) => b.lastSeenAt - a.lastSeenAt);
    base.downloads = Array.from(downloadMap.values()).sort((a, b) => b.timestamp - a.timestamp);
  }

  return base;
}

export async function adminCreateUser(payload: {
  displayName: string;
  email: string;
  phone: string;
  password: string;
  role: EmployeeRole;
  clickPermissions?: Record<ClickPermissionKey, boolean>;
}): Promise<{ user: AdminManagedUser }> {
  return apiJson('/api/admin/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function adminPatchUser(
  userId: string,
  payload: {
    status?: 'pending' | 'active' | 'revoked';
    role?: EmployeeRole;
    displayName?: string;
    newPassword?: string;
    clickPermissions?: Record<ClickPermissionKey, boolean>;
  }
): Promise<{ user: AdminManagedUser }> {
  const fbUpdated = await adminPatchUserInFirestore(userId, payload).catch(() => null);
  try {
    return await apiJson(`/api/admin/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  } catch (err) {
    if (fbUpdated) return { user: fbUpdated };
    throw err;
  }
}

export async function adminDeleteUser(userId: string): Promise<void> {
  await apiJson(`/api/admin/users/${encodeURIComponent(userId)}`, {
    method: 'DELETE',
  });
}

export async function adminSaveGlobalConfig(payload: {
  appsScriptWebhookUrl?: string;
  adminInboxEmail?: string;
  customShareBaseUrl?: string;
  enabledTools?: EnabledWorkspaceTools;
  customFilters?: AdminCustomFilter[];
}): Promise<{ saved: boolean; config: AdminOverviewResponse['config'] }> {
  if (payload.enabledTools && payload.customFilters) {
    void adminSaveWorkspaceConfigInFirestore({
      enabledTools: payload.enabledTools,
      customFilters: payload.customFilters,
      customShareBaseUrl: payload.customShareBaseUrl,
    }).catch(() => undefined);
  }
  try {
    return await apiJson('/api/admin/config', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  } catch (err) {
    if (firebaseAuth.currentUser && isFirebaseSuperAdminUser(firebaseAuth.currentUser)) {
      return {
        saved: true,
        config: {
          adminPasswordConfigured: true,
          appsScriptWebhookUrl: payload.appsScriptWebhookUrl || '',
          adminInboxEmail: payload.adminInboxEmail || '',
          customShareBaseUrl: payload.customShareBaseUrl || '',
          enabledTools: payload.enabledTools || DEFAULT_ENABLED_TOOLS,
          customFilters: payload.customFilters || DEFAULT_CUSTOM_FILTERS,
        },
      };
    }
    throw err;
  }
}

export async function adminRotateRecoveryCodes(): Promise<{ recoveryCodes: string[] }> {
  return apiJson('/api/admin/rotate-recovery-codes', {
    method: 'POST',
  });
}

export async function requestCredentialChange(payload: {
  requestedEmail: string;
  requestedPhone: string;
  requestedPassword: string;
  message: string;
}): Promise<{ submitted: boolean; user: SafeAuthUser; message: string }> {
  const res = await apiJson<{ submitted: boolean; user: SafeAuthUser; message: string }>(
    '/api/account/request-change',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  cacheOfflineUserSession(res.user);
  return res;
}

export async function adminResolveCredentialChange(
  userId: string,
  decision: 'approve' | 'reject'
): Promise<{ resolved: boolean; user: AdminManagedUser }> {
  return apiJson(`/api/admin/users/${encodeURIComponent(userId)}/resolve-change`, {
    method: 'POST',
    body: JSON.stringify({ decision }),
  });
}

export async function saveMyAiToolBinding(payload: {
  toolId: string;
  connected: boolean;
  accountHandle?: string;
  note?: string;
}): Promise<{ saved: boolean; user: SafeAuthUser }> {
  const fbUser = await saveAiToolBindingToFirestore(
    [payload.toolId],
    payload.connected,
    payload.accountHandle,
    payload.note
  ).catch(() => null);
  try {
    const res = await apiJson<{ saved: boolean; user: SafeAuthUser }>('/api/account/ai-tools', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    cacheOfflineUserSession(res.user);
    return res;
  } catch (err) {
    if (fbUser) {
      cacheOfflineUserSession(fbUser);
      return { saved: true, user: fbUser };
    }
    throw err;
  }
}

export async function bindAllAiToolsToMyAccount(payload: {
  toolIds: string[];
  accountHandle?: string;
}): Promise<{ boundCount: number; user: SafeAuthUser }> {
  const fbUser = await saveAiToolBindingToFirestore(
    payload.toolIds,
    true,
    payload.accountHandle
  ).catch(() => null);
  try {
    const res = await apiJson<{ boundCount: number; user: SafeAuthUser }>(
      '/api/account/ai-tools/bind-all',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    cacheOfflineUserSession(res.user);
    return res;
  } catch (err) {
    if (fbUser) {
      cacheOfflineUserSession(fbUser);
      return { boundCount: payload.toolIds.length, user: fbUser };
    }
    throw err;
  }
}

export async function submitWingAccessRequest(payload: {
  requestedWing: string;
  permissionKey?: ClickPermissionKey | null;
  targetLabel: string;
  reason: string;
  desiredRole?: EmployeeRole;
}): Promise<{ submitted: boolean; request: WingAccessRequest; message: string }> {
  const cached = loadOfflineUserCache();
  let fbRequest: WingAccessRequest | null = null;
  if (firebaseAuth.currentUser) {
    fbRequest = await submitAccessRequestToFirestore({
      ...payload,
      userFallback: cached.user,
    });
  }

  try {
    return await apiJson('/api/account/request-access', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch (err) {
    if (fbRequest) {
      return {
        submitted: true,
        request: fbRequest,
        message: `"${payload.targetLabel}" এর এক্সেস রিকোয়েস্ট ক্লাউড ডেটাবেসে সফলভাবে পাঠানো হয়েছে।`,
      };
    }
    throw err;
  }
}

export async function fetchMyAccessRequests(): Promise<{ requests: WingAccessRequest[] }> {
  const fbReqs = await fetchMyAccessRequestsFromFirestore().catch(() => null);
  let serverReqs: WingAccessRequest[] = [];
  let serverErr: unknown = null;
  try {
    const res = await apiJson<{ requests: WingAccessRequest[] }>('/api/account/my-access-requests', {
      timeoutMs: 4000,
    });
    serverReqs = res.requests || [];
  } catch (err) {
    serverErr = err;
  }

  if (fbReqs === null && serverErr) {
    throw serverErr instanceof Error ? serverErr : new Error('Unable to load requests.');
  }

  const map = new Map<string, WingAccessRequest>();
  for (const r of serverReqs) map.set(r.id, r);
  for (const fr of fbReqs || []) map.set(fr.id, fr);
  const merged = Array.from(map.values()).sort((a, b) => b.requestedAt - a.requestedAt);
  return { requests: merged };
}

export async function adminResolveWingAccessRequest(
  requestId: string,
  decision: 'approve' | 'reject' | 'revoke',
  overrides?: {
    role?: EmployeeRole;
    clickPermissions?: Record<ClickPermissionKey, boolean>;
  }
): Promise<{ resolved: boolean; request: WingAccessRequest; user: SafeAuthUser | null }> {
  const fbResolved = await adminResolveRequestInFirestore(requestId, decision, overrides).catch(
    () => false
  );
  try {
    return await apiJson(`/api/admin/access-requests/${encodeURIComponent(requestId)}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ decision, ...(overrides || {}) }),
    });
  } catch (err) {
    if (fbResolved) {
      return {
        resolved: true,
        request: {
          id: requestId,
          userId: '',
          identifier: '',
          displayName: '',
          role: 'Viewer',
          requestedWing: 'overview',
          permissionKey: null,
          targetLabel: '',
          reason: '',
          status: decision === 'approve' ? 'approved' : decision === 'revoke' ? 'revoked' : 'rejected',
          requestedAt: Date.now(),
          dateStr: new Date().toISOString().slice(0, 10),
          resolvedAt: Date.now(),
          resolvedBy: 'Foysal Bhuiyan',
        },
        user: null,
      };
    }
    throw err;
  }
}

export async function adminSetUserWingAccess(
  userId: string,
  payload: {
    mode: 'all-access' | 'revoke-all' | 'wing-wise';
    permissionKey?: ClickPermissionKey;
    granted?: boolean;
  }
): Promise<{ saved: boolean; user: AdminManagedUser }> {
  try {
    return await apiJson(`/api/admin/users/${encodeURIComponent(userId)}/wing-access`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch (err) {
    // Also support Firestore-managed users
    if (firebaseAuth.currentUser && isFirebaseSuperAdminUser(firebaseAuth.currentUser)) {
      const snap = await fetchAdminFirestoreSnapshot();
      const target = snap?.users.find((u) => u.id === userId);
      if (target) {
        const nextPerms = { ...target.clickPermissions };
        if (payload.mode === 'all-access') {
          (Object.keys(nextPerms) as ClickPermissionKey[]).forEach((k) => {
            if (
              k !== 'action_delete_project' &&
              k !== 'action_copy_code_share' &&
              k !== 'tab_activity' &&
              k !== 'tab_settings'
            ) {
              nextPerms[k] = true;
            }
          });
        } else if (payload.mode === 'revoke-all') {
          (Object.keys(nextPerms) as ClickPermissionKey[]).forEach((k) => {
            nextPerms[k] = k === 'tab_overview';
          });
        } else if (payload.permissionKey) {
          if (
            payload.permissionKey !== 'action_delete_project' &&
            payload.permissionKey !== 'action_copy_code_share' &&
            payload.permissionKey !== 'tab_activity' &&
            payload.permissionKey !== 'tab_settings'
          ) {
            nextPerms[payload.permissionKey] = Boolean(payload.granted);
          }
        }
        const fbUpdated = await adminPatchUserInFirestore(userId, { clickPermissions: nextPerms });
        if (fbUpdated) return { saved: true, user: fbUpdated };
      }
    }
    throw err;
  }
}

export async function adminSaveAccessFilter(payload: {
  id?: string;
  filterName: string;
  identityScope: AccessFilterIdentityScope;
  accessScope: AccessFilterScope;
  selectedPermissions: ClickPermissionKey[];
  targetUserIds: string[];
  status: AccessFilterStatus;
  applyNow?: boolean;
}): Promise<{
  saved: boolean;
  filter: AccessFilterRecord;
  accessFilters: AccessFilterRecord[];
  updatedUsersCount: number;
}> {
  return apiJson('./api/admin/access-filters', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function adminPatchAccessFilter(
  filterId: string,
  payload: { status?: AccessFilterStatus; filterName?: string }
): Promise<{
  saved: boolean;
  filter: AccessFilterRecord;
  accessFilters: AccessFilterRecord[];
}> {
  return apiJson(`./api/admin/access-filters/${encodeURIComponent(filterId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function adminRemoveAccessFilter(
  filterId: string,
  revokeAccess = false
): Promise<{
  removed: boolean;
  revokedUsersCount: number;
  accessFilters: AccessFilterRecord[];
}> {
  return apiJson(
    `./api/admin/access-filters/${encodeURIComponent(filterId)}?revokeAccess=${
      revokeAccess ? 'true' : 'false'
    }`,
    { method: 'DELETE' }
  );
}

export async function adminCreateShareLog(payload: {
  recipientName: string;
  recipientContact: string;
  wingSegment: string;
  wingLabel: string;
  shareUrl: string;
  status: AppShareStatus;
  note?: string;
}): Promise<{
  saved: boolean;
  share: AppShareRecord;
  appShares: AppShareRecord[];
}> {
  return apiJson('./api/admin/share-logs', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function adminUpdateShareLog(
  shareId: string,
  payload: {
    status?: AppShareStatus;
    note?: string;
    recipientName?: string;
    recipientContact?: string;
  }
): Promise<{
  saved: boolean;
  share: AppShareRecord;
  appShares: AppShareRecord[];
}> {
  return apiJson(`./api/admin/share-logs/${encodeURIComponent(shareId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function adminDeleteShareLog(shareId: string): Promise<{
  removed: boolean;
  removedId: string;
  appShares: AppShareRecord[];
}> {
  return apiJson(`./api/admin/share-logs/${encodeURIComponent(shareId)}`, {
    method: 'DELETE',
  });
}

export async function fetchProtectedAdminBlob(url: string): Promise<Blob> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: buildHeaders(),
  });
  if (!res.ok) {
    let errText = `Download blocked (${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) errText = data.error;
    } catch {
      // ignore non-json error
    }
    throw new Error(errText);
  }
  return res.blob();
}

export async function adminRunServerHealthProbe(): Promise<{
  ok: boolean;
  checkedAt: number;
  totalUsers: number;
  pendingApprovals: number;
  pendingAccessRequests?: number;
  activeSessions: number;
  liveOnline: number;
  auditEventsCount: number;
  downloadVaultCount: number;
  appsScriptRelayConfigured: boolean;
}> {
  return apiJson('./api/admin/test-health');
}
