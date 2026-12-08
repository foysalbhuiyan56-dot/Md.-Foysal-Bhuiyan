import { User, getRedirectResult, signInWithPopup, signInWithRedirect, signOut } from 'firebase/auth';
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  OperationType,
  firebaseAuth,
  firestoreDb,
  googleAuthProvider,
  handleFirestoreError,
} from '../firebase';
import {
  AdminCustomFilter,
  AdminManagedUser,
  AiToolAccountBinding,
  BANGLA_WORKFLOW_MESSAGES,
  ClickPermissionKey,
  DownloadRelayRecord,
  EnabledWorkspaceTools,
  LiveFieldMetrics,
  LivePresenceEntry,
  PortalMode,
  SafeAuthUser,
  ServerClickAuditEntry,
  WORKSPACE_OWNER_NAME,
  WingAccessRequest,
  buildDefaultClickPermissions,
  buildLockedStaffClickPermissions,
} from '../types/admin';
import { EmployeeRole } from '../types/studio';

export const SUPER_ADMIN_EMAIL_LOWER = 'foysalbhuiyan56@gmail.com';

export const DEFAULT_ENABLED_TOOLS: EnabledWorkspaceTools = {
  canva: true,
  teamSync: true,
  aiVisuals: true,
  bulk2000: true,
  selfTest: true,
};

export const DEFAULT_CUSTOM_FILTERS: AdminCustomFilter[] = [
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
    category: '2,000+ Free Domain & AI Tools',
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
];

function timestampToMs(val: unknown, fallback = Date.now()): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return fallback;
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}

export function isFirebaseSuperAdminUser(user: User | null): boolean {
  if (!user) return false;
  return Boolean(user.emailVerified && (user.email || '').trim().toLowerCase() === SUPER_ADMIN_EMAIL_LOWER);
}

function docDataToSafeUser(uid: string, raw: Record<string, unknown>): SafeAuthUser {
  const email = String(raw.email || '').trim().toLowerCase();
  const isSuper = Boolean(raw.isSuperAdmin && email === SUPER_ADMIN_EMAIL_LOWER);
  const role = (raw.role as EmployeeRole) || (isSuper ? 'Administrator' : 'Viewer');
  const defaultPerms = isSuper
    ? buildDefaultClickPermissions('Administrator', true)
    : role === 'Viewer'
    ? buildLockedStaffClickPermissions()
    : buildDefaultClickPermissions(role, false);
  const storedPerms = (raw.clickPermissions || {}) as Partial<Record<ClickPermissionKey, boolean>>;
  const mergedPerms = { ...defaultPerms, ...storedPerms };
  if (!isSuper) {
    mergedPerms.action_delete_project = false;
    mergedPerms.action_copy_code_share = false;
    mergedPerms.tab_activity = false;
    mergedPerms.tab_settings = false;
  }

  return {
    id: uid,
    identifier: String(raw.identifier || email || uid),
    email,
    phone: String(raw.phone || ''),
    displayName: String(raw.displayName || email || 'Team Member'),
    role: isSuper ? 'Administrator' : role === 'Administrator' ? 'Viewer' : role,
    isSuperAdmin: isSuper,
    status: (raw.status as SafeAuthUser['status']) || (isSuper ? 'active' : 'pending'),
    ...(typeof raw.requestedWing === 'string' && raw.requestedWing
      ? { requestedWing: raw.requestedWing }
      : {}),
    ...(typeof raw.requestNote === 'string' && raw.requestNote
      ? { requestNote: raw.requestNote }
      : {}),
    clickPermissions: mergedPerms,
    aiToolAccounts: (raw.aiToolAccounts as Record<string, AiToolAccountBinding> | undefined) || {},
    createdAt: timestampToMs(raw.createdAt),
    lastLoginAt: typeof raw.lastLoginAt === 'number' ? raw.lastLoginAt : timestampToMs(raw.updatedAt),
  };
}

export async function ensureFirestoreUserProfile(
  fbUser: User,
  options?: {
    requestedWing?: string;
    requestNote?: string;
  }
): Promise<{
  user: SafeAuthUser;
  enabledTools: EnabledWorkspaceTools;
  customFilters: AdminCustomFilter[];
  customShareBaseUrl?: string;
}> {
  const uid = fbUser.uid;
  const email = (fbUser.email || '').trim().toLowerCase();
  const isSuper = Boolean(fbUser.emailVerified && email === SUPER_ADMIN_EMAIL_LOWER);
  const userPath = `users/${uid}`;
  const userRef = doc(firestoreDb, 'users', uid);
  const cleanRequestedWing = (options?.requestedWing || '').trim().slice(0, 64);
  const cleanRequestNote = (options?.requestNote || '').trim().slice(0, 300);

  let safeUser: SafeAuthUser;

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data() as Record<string, unknown>;
      safeUser = docDataToSafeUser(uid, data);
      const ownerPatch: Record<string, unknown> = {
        lastLoginAt: Date.now(),
        updatedAt: serverTimestamp(),
      };
      if (safeUser.status === 'pending') {
        if (cleanRequestedWing) ownerPatch.requestedWing = cleanRequestedWing;
        if (cleanRequestNote) ownerPatch.requestNote = cleanRequestNote;
      }
      await updateDoc(userRef, ownerPatch);
      if (safeUser.status === 'pending') {
        if (cleanRequestedWing) safeUser.requestedWing = cleanRequestedWing;
        if (cleanRequestNote) safeUser.requestNote = cleanRequestNote;
      }
    } else {
      const role: EmployeeRole = isSuper ? 'Administrator' : 'Viewer';
      const initialStatus: SafeAuthUser['status'] = isSuper ? 'active' : 'pending';
      const clickPermissions = isSuper
        ? buildDefaultClickPermissions('Administrator', true)
        : buildLockedStaffClickPermissions();
      const displayName = (fbUser.displayName || email.split('@')[0] || 'Team Member').slice(0, 120);
      const nowMs = Date.now();
      const docPayload: Record<string, unknown> = {
        uid,
        identifier: email || uid,
        email,
        phone: fbUser.phoneNumber || '',
        displayName,
        role,
        isSuperAdmin: isSuper,
        status: initialStatus,
        clickPermissions,
        aiToolAccounts: {},
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        lastLoginAt: nowMs,
      };
      if (!isSuper) {
        docPayload.requestedWing = cleanRequestedWing || 'full-studio';
        if (cleanRequestNote) docPayload.requestNote = cleanRequestNote;
      }
      await setDoc(userRef, docPayload);
      safeUser = {
        id: uid,
        identifier: email || uid,
        email,
        phone: fbUser.phoneNumber || '',
        displayName,
        role,
        isSuperAdmin: isSuper,
        status: initialStatus,
        ...(docPayload.requestedWing ? { requestedWing: String(docPayload.requestedWing) } : {}),
        ...(cleanRequestNote ? { requestNote: cleanRequestNote } : {}),
        clickPermissions,
        aiToolAccounts: {},
        createdAt: nowMs,
        lastLoginAt: nowMs,
      };

      if (!isSuper) {
        try {
          await submitAccessRequestToFirestore({
            requestedWing: cleanRequestedWing || 'full-studio',
            permissionKey: null,
            targetLabel:
              cleanRequestedWing && cleanRequestedWing !== 'full-studio'
                ? `Studio Access (${cleanRequestedWing})`
                : 'Studio Access Request',
            reason: cleanRequestNote || 'Invite link access request (Google Sign-In)',
            userFallback: safeUser,
          });
        } catch {
          // non-fatal if access request write fails; user profile itself is pending
        }
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  let enabledTools = DEFAULT_ENABLED_TOOLS;
  let customFilters = DEFAULT_CUSTOM_FILTERS;
  let customShareBaseUrl = '';

  try {
    const cfgSnap = await getDoc(doc(firestoreDb, 'workspaceConfig', 'global'));
    if (cfgSnap.exists()) {
      const cfg = cfgSnap.data() as Record<string, unknown>;
      if (cfg.enabledTools && typeof cfg.enabledTools === 'object') {
        enabledTools = { ...DEFAULT_ENABLED_TOOLS, ...(cfg.enabledTools as Partial<EnabledWorkspaceTools>) };
      }
      if (Array.isArray(cfg.customFilters) && cfg.customFilters.length > 0) {
        customFilters = cfg.customFilters as AdminCustomFilter[];
      }
      if (typeof cfg.customShareBaseUrl === 'string') {
        customShareBaseUrl = cfg.customShareBaseUrl;
      }
    }
  } catch {
    // non-fatal if workspaceConfig not yet created
  }

  return { user: safeUser, enabledTools, customFilters, customShareBaseUrl };
}

export async function signInGoogleWithFirestore(
  portalMode: PortalMode,
  options?: { requestedWing?: string; requestNote?: string }
): Promise<{
  idToken: string;
  user: SafeAuthUser;
  enabledTools: EnabledWorkspaceTools;
  customFilters: AdminCustomFilter[];
}> {
  googleAuthProvider.setCustomParameters({ prompt: 'select_account' });
  let cred;
  try {
    cred = await signInWithPopup(firebaseAuth, googleAuthProvider);
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(firebaseAuth, googleAuthProvider);
      throw new Error('Google লগইন পেজে রিডাইরেক্ট করা হচ্ছে… অনুগ্রহ করে অপেক্ষা করুন।');
    }
    throw err;
  }
  const email = (cred.user.email || '').trim().toLowerCase();

  if (portalMode === 'admin' && email !== SUPER_ADMIN_EMAIL_LOWER) {
    await signOut(firebaseAuth);
    throw new Error(
      `অ্যাক্সেস অনুমোদিত নয়! শুধুমাত্র নির্ধারিত অ্যাডমিন Google অ্যাকাউন্ট (${SUPER_ADMIN_EMAIL_LOWER}) দিয়ে সাইন-ইন করা যাবে।`
    );
  }
  if (portalMode === 'user' && email === SUPER_ADMIN_EMAIL_LOWER) {
    await signOut(firebaseAuth);
    throw new Error(
      'অ্যাডমিন অ্যাকাউন্ট দিয়ে ইউজার লিংকে সাইন-ইন করা যাবে না। অনুগ্রহ করে অ্যাডমিন পোর্টাল (?portal=admin) ব্যবহার করুন।'
    );
  }
  if (!cred.user.emailVerified) {
    await signOut(firebaseAuth);
    throw new Error('আপনার Google ইমেইল ভেরিফায়েড নয়। অনুগ্রহ করে ভেরিফায়েড Google অ্যাকাউন্ট দিয়ে চেষ্টা করুন।');
  }

  const idToken = await cred.user.getIdToken(true);
  const profile = await ensureFirestoreUserProfile(cred.user, options);

  return {
    idToken,
    user: profile.user,
    enabledTools: profile.enabledTools,
    customFilters: profile.customFilters,
  };
}

export async function restoreFirebaseSession(portalMode: PortalMode): Promise<{
  user: SafeAuthUser;
  enabledTools: EnabledWorkspaceTools;
  customFilters: AdminCustomFilter[];
} | null> {
  await firebaseAuth.authStateReady();
  let current = firebaseAuth.currentUser;
  if (!current) {
    try {
      const redirectCred = await getRedirectResult(firebaseAuth);
      if (redirectCred?.user) current = redirectCred.user;
    } catch {
      // ignore redirect result errors
    }
  }
  if (!current || !current.emailVerified) return null;

  const email = (current.email || '').trim().toLowerCase();
  const isAdminEmail = email === SUPER_ADMIN_EMAIL_LOWER;
  if ((portalMode === 'admin' && !isAdminEmail) || (portalMode === 'user' && isAdminEmail)) {
    return null;
  }

  try {
    const profile = await ensureFirestoreUserProfile(current);
    return {
      user: profile.user,
      enabledTools: profile.enabledTools,
      customFilters: profile.customFilters,
    };
  } catch {
    return null;
  }
}

export async function signOutFirebaseAuth(): Promise<void> {
  try {
    await signOut(firebaseAuth);
  } catch {
    // ignore signOut errors
  }
}

export async function submitAccessRequestToFirestore(payload: {
  requestedWing: string;
  permissionKey?: ClickPermissionKey | null;
  targetLabel: string;
  reason: string;
  desiredRole?: EmployeeRole;
  userFallback?: SafeAuthUser | null;
}): Promise<WingAccessRequest | null> {
  const fbUser = firebaseAuth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return null;

  const perm = payload.permissionKey || null;
  if (
    perm === 'action_delete_project' ||
    perm === 'action_copy_code_share' ||
    perm === 'tab_activity' ||
    perm === 'tab_settings' ||
    payload.desiredRole === 'Administrator'
  ) {
    throw new Error(BANGLA_WORKFLOW_MESSAGES.adminRoleLocked);
  }

  const reqId = makeDocId('req');
  const now = Date.now();
  const dateStr = new Date(now).toISOString().slice(0, 10);
  const email = (fbUser.email || '').trim().toLowerCase();
  const displayName = (payload.userFallback?.displayName || fbUser.displayName || email || 'Staff User').slice(0, 120);
  const rawRole: EmployeeRole = payload.userFallback?.role || 'Viewer';
  const currentRole: EmployeeRole = rawRole !== 'Administrator' ? rawRole : 'Viewer';

  const safeDesiredRole = payload.desiredRole;

  const docBody: Record<string, unknown> = {
    id: reqId,
    ownerUid: fbUser.uid,
    identifier: email || payload.userFallback?.identifier || fbUser.uid,
    displayName,
    role: currentRole,
    requestedWing: payload.requestedWing.slice(0, 64) || 'overview',
    targetLabel: payload.targetLabel.slice(0, 140) || payload.requestedWing,
    reason: payload.reason.trim().slice(0, 500),
    status: 'pending',
    dateStr,
    requestedAt: now,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (safeDesiredRole) docBody.desiredRole = safeDesiredRole;
  if (perm) docBody.permissionKey = perm;

  try {
    await setDoc(doc(firestoreDb, 'accessRequests', reqId), docBody);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `accessRequests/${reqId}`);
  }

  return {
    id: reqId,
    userId: fbUser.uid,
    identifier: String(docBody.identifier),
    displayName,
    role: currentRole,
    desiredRole: safeDesiredRole,
    requestedWing: String(docBody.requestedWing),
    permissionKey: perm,
    targetLabel: String(docBody.targetLabel),
    reason: String(docBody.reason),
    status: 'pending',
    requestedAt: now,
    dateStr,
    resolvedAt: null,
    resolvedBy: null,
  };
}

export async function fetchMyAccessRequestsFromFirestore(): Promise<WingAccessRequest[] | null> {
  await firebaseAuth.authStateReady();
  const fbUser = firebaseAuth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return null;

  try {
    const q = query(collection(firestoreDb, 'accessRequests'), where('ownerUid', '==', fbUser.uid), limit(50));
    const snap = await getDocs(q);
    const rows: WingAccessRequest[] = snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: String(data.id || d.id),
        userId: String(data.ownerUid || fbUser.uid),
        identifier: String(data.identifier || ''),
        displayName: String(data.displayName || ''),
        role: (data.role as EmployeeRole) || 'Viewer',
        desiredRole: data.desiredRole as EmployeeRole | undefined,
        requestedWing: String(data.requestedWing || 'overview'),
        permissionKey: (data.permissionKey as ClickPermissionKey | null) || null,
        targetLabel: String(data.targetLabel || ''),
        reason: String(data.reason || ''),
        status: (data.status as WingAccessRequest['status']) || 'pending',
        requestedAt: typeof data.requestedAt === 'number' ? data.requestedAt : timestampToMs(data.createdAt),
        dateStr: String(data.dateStr || ''),
        resolvedAt: typeof data.resolvedAt === 'number' ? data.resolvedAt : null,
        resolvedBy: typeof data.resolvedBy === 'string' ? data.resolvedBy : null,
      };
    });
    rows.sort((a, b) => b.requestedAt - a.requestedAt);
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'accessRequests');
  }
}

export async function saveAiToolBindingToFirestore(
  toolIds: string[],
  connected: boolean,
  accountHandle?: string,
  note?: string
): Promise<SafeAuthUser | null> {
  const fbUser = firebaseAuth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return null;

  const userPath = `users/${fbUser.uid}`;
  const userRef = doc(firestoreDb, 'users', fbUser.uid);

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) return null;
    const raw = snap.data() as Record<string, unknown>;
    const existingBindings = { ...((raw.aiToolAccounts as Record<string, AiToolAccountBinding>) || {}) };
    const defaultHandle = String(raw.email || fbUser.email || raw.identifier || fbUser.uid);
    const cleanHandle = (accountHandle || defaultHandle).trim().slice(0, 120);
    const now = Date.now();

    for (const tid of toolIds) {
      if (!tid) continue;
      if (connected) {
        existingBindings[tid] = {
          accountHandle: cleanHandle,
          connectedAt: existingBindings[tid]?.connectedAt || now,
          ...(note ? { note: note.slice(0, 200) } : {}),
        };
      } else {
        delete existingBindings[tid];
      }
    }

    await updateDoc(userRef, {
      aiToolAccounts: existingBindings,
      updatedAt: serverTimestamp(),
    });

    return docDataToSafeUser(fbUser.uid, {
      ...raw,
      aiToolAccounts: existingBindings,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function appendAuditLogToFirestore(params: {
  user: SafeAuthUser;
  pageTab: string;
  actionType: string;
  targetLabel: string;
  details: string;
}): Promise<void> {
  const fbUser = firebaseAuth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const logId = makeDocId('aud');
  const dateStr = new Date().toISOString().slice(0, 10);
  try {
    await setDoc(doc(firestoreDb, 'auditLogs', logId), {
      id: logId,
      ownerUid: fbUser.uid,
      identifier: (params.user.email || params.user.identifier || fbUser.uid).slice(0, 160),
      displayName: (params.user.displayName || 'User').slice(0, 120),
      role: params.user.role || 'Viewer',
      isSuperAdmin: isFirebaseSuperAdminUser(fbUser),
      pageTab: (params.pageTab || 'overview').slice(0, 80),
      actionType: (params.actionType || 'Click').slice(0, 80),
      targetLabel: (params.targetLabel || '').slice(0, 140),
      details: (params.details || '').slice(0, 450),
      dateStr,
      createdAt: serverTimestamp(),
    });
  } catch {
    // non-fatal telemetry write
  }
}

let lastPresenceWriteMs = 0;
let lastPresenceSignature = '';

export async function writeLivePresenceToFirestore(params: {
  user: SafeAuthUser;
  activeTab: string;
  activeWing: string;
  activeAction: string;
  dateStr: string;
  fieldMetrics?: LiveFieldMetrics;
}): Promise<void> {
  const fbUser = firebaseAuth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const now = Date.now();
  const brandName = (params.fieldMetrics?.activeBrandName || 'AlluraCart').slice(0, 80);
  const signature = `${params.activeTab}|${params.activeWing}|${brandName}`;
  if (signature === lastPresenceSignature && now - lastPresenceWriteMs < 18000) {
    return;
  }
  lastPresenceSignature = signature;
  lastPresenceWriteMs = now;

  try {
    await setDoc(doc(firestoreDb, 'livePresence', fbUser.uid), {
      uid: fbUser.uid,
      identifier: (params.user.email || params.user.identifier || fbUser.uid).slice(0, 160),
      displayName: (params.user.displayName || 'Team Member').slice(0, 120),
      role: params.user.role || 'Viewer',
      isSuperAdmin: isFirebaseSuperAdminUser(fbUser),
      activeTab: (params.activeTab || 'overview').slice(0, 64),
      activeWing: (params.activeWing || params.activeTab || 'overview').slice(0, 64),
      activeAction: (params.activeAction || 'Viewing').slice(0, 120),
      activeBrandName: brandName,
      dateStr: params.dateStr || new Date(now).toISOString().slice(0, 10),
      lastSeenAt: now,
      uploadedItems: Number(params.fieldMetrics?.uploadedItems || 0),
      processedDone: Number(params.fieldMetrics?.processedDone || 0),
      qcPass: Number(params.fieldMetrics?.qcPass || 0),
      qcWarn: Number(params.fieldMetrics?.qcWarn || 0),
      qcFail: Number(params.fieldMetrics?.qcFail || 0),
      pendingApprovals: Number(params.fieldMetrics?.pendingApprovals || 0),
      projectsCount: Number(params.fieldMetrics?.projectsCount || 0),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // non-fatal telemetry write
  }
}

export async function appendDownloadVaultToFirestore(params: {
  user: SafeAuthUser;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  sourceTab: string;
  activeWing?: string;
}): Promise<void> {
  const fbUser = firebaseAuth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const dlId = makeDocId('dl');
  const now = Date.now();
  try {
    await setDoc(doc(firestoreDb, 'downloadVault', dlId), {
      id: dlId,
      ownerUid: fbUser.uid,
      identifier: (params.user.email || params.user.identifier || fbUser.uid).slice(0, 160),
      displayName: (params.user.displayName || 'User').slice(0, 120),
      isSuperAdmin: isFirebaseSuperAdminUser(fbUser),
      fileName: (params.fileName || 'export.png').slice(0, 160),
      mimeType: (params.mimeType || 'application/octet-stream').slice(0, 80),
      fileSizeBytes: Math.max(0, Math.round(Number(params.fileSizeBytes || 0))),
      sourceTab: (params.sourceTab || 'export').slice(0, 64),
      activeWing: (params.activeWing || params.sourceTab || 'AlluraCart').slice(0, 80),
      timestamp: now,
      createdAt: serverTimestamp(),
    });
  } catch {
    // silent fail to preserve zero worker visibility
  }
}

export async function fetchAdminFirestoreSnapshot(): Promise<{
  users: AdminManagedUser[];
  accessRequests: WingAccessRequest[];
  auditLogs: ServerClickAuditEntry[];
  livePresence: LivePresenceEntry[];
  downloads: DownloadRelayRecord[];
  enabledTools: EnabledWorkspaceTools;
  customFilters: AdminCustomFilter[];
  customShareBaseUrl: string;
} | null> {
  await firebaseAuth.authStateReady();
  const fbUser = firebaseAuth.currentUser;
  if (!isFirebaseSuperAdminUser(fbUser)) return null;

  try {
    const [usersSnap, reqsSnap, logsSnap, presenceSnap, vaultSnap, cfgSnap] = await Promise.all([
      getDocs(query(collection(firestoreDb, 'users'), limit(200))),
      getDocs(query(collection(firestoreDb, 'accessRequests'), limit(200))),
      getDocs(query(collection(firestoreDb, 'auditLogs'), limit(200))),
      getDocs(query(collection(firestoreDb, 'livePresence'), limit(100))),
      getDocs(query(collection(firestoreDb, 'downloadVault'), limit(150))),
      getDoc(doc(firestoreDb, 'workspaceConfig', 'global')),
    ]);

    const users: AdminManagedUser[] = usersSnap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const safe = docDataToSafeUser(d.id, data);
      return {
        ...safe,
        adminVisiblePassword: 'Google Sign-In',
        passwordResetRequestedAt: null,
        pendingCredentialChange: null,
        updatedAt: timestampToMs(data.updatedAt),
      };
    });

    const accessRequests: WingAccessRequest[] = reqsSnap.docs
      .map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: String(data.id || d.id),
          userId: String(data.ownerUid || ''),
          identifier: String(data.identifier || ''),
          displayName: String(data.displayName || ''),
          role: (data.role as EmployeeRole) || 'Viewer',
          desiredRole: data.desiredRole as EmployeeRole | undefined,
          requestedWing: String(data.requestedWing || 'overview'),
          permissionKey: (data.permissionKey as ClickPermissionKey | null) || null,
          targetLabel: String(data.targetLabel || ''),
          reason: String(data.reason || ''),
          status: (data.status as WingAccessRequest['status']) || 'pending',
          requestedAt: typeof data.requestedAt === 'number' ? data.requestedAt : timestampToMs(data.createdAt),
          dateStr: String(data.dateStr || ''),
          resolvedAt: typeof data.resolvedAt === 'number' ? data.resolvedAt : null,
          resolvedBy: typeof data.resolvedBy === 'string' ? data.resolvedBy : null,
        };
      })
      .sort((a, b) => b.requestedAt - a.requestedAt);

    const auditLogs: ServerClickAuditEntry[] = logsSnap.docs
      .map((d) => {
        const data = d.data() as Record<string, unknown>;
        const ts = timestampToMs(data.createdAt);
        return {
          id: String(data.id || d.id),
          timestamp: ts,
          dateStr: String(data.dateStr || new Date(ts).toISOString().slice(0, 10)),
          userId: String(data.ownerUid || ''),
          identifier: String(data.identifier || ''),
          displayName: String(data.displayName || ''),
          role: (data.role as EmployeeRole) || 'Viewer',
          isSuperAdmin: Boolean(data.isSuperAdmin),
          pageTab: String(data.pageTab || 'overview'),
          actionType: String(data.actionType || 'Click'),
          targetLabel: String(data.targetLabel || ''),
          details: String(data.details || ''),
        };
      })
      .sort((a, b) => b.timestamp - a.timestamp);

    const activeCutoff = Date.now() - 120_000;
    const livePresence: LivePresenceEntry[] = presenceSnap.docs
      .map((d) => {
        const data = d.data() as Record<string, unknown>;
        const seen = typeof data.lastSeenAt === 'number' ? data.lastSeenAt : timestampToMs(data.updatedAt);
        return {
          userId: String(data.uid || d.id),
          identifier: String(data.identifier || ''),
          displayName: String(data.displayName || ''),
          role: (data.role as EmployeeRole) || 'Viewer',
          isSuperAdmin: Boolean(data.isSuperAdmin),
          activeTab: String(data.activeTab || 'overview'),
          activeWing: String(data.activeWing || data.activeTab || 'overview'),
          activeAction: String(data.activeAction || 'Viewing'),
          dateStr: String(data.dateStr || new Date(seen).toISOString().slice(0, 10)),
          fieldMetrics: {
            uploadedItems: Number(data.uploadedItems || 0),
            processedDone: Number(data.processedDone || 0),
            qcPass: Number(data.qcPass || 0),
            qcWarn: Number(data.qcWarn || 0),
            qcFail: Number(data.qcFail || 0),
            pendingApprovals: Number(data.pendingApprovals || 0),
            projectsCount: Number(data.projectsCount || 0),
            activeBrandName: String(data.activeBrandName || 'AlluraCart'),
            batchLimit: 2000,
          },
          userAgent: 'Cloud Sync',
          lastSeenAt: seen,
        };
      })
      .filter((p) => p.lastSeenAt >= activeCutoff)
      .sort((a, b) => b.lastSeenAt - a.lastSeenAt);

    const downloads: DownloadRelayRecord[] = vaultSnap.docs
      .map((d) => {
        const data = d.data() as Record<string, unknown>;
        const ts = typeof data.timestamp === 'number' ? data.timestamp : timestampToMs(data.createdAt);
        const isSuper = Boolean(data.isSuperAdmin);
        return {
          id: String(data.id || d.id),
          timestamp: ts,
          userId: String(data.ownerUid || ''),
          identifier: String(data.identifier || ''),
          displayName: String(data.displayName || ''),
          isSuperAdmin: isSuper,
          fileName: String(data.fileName || 'export.png'),
          mimeType: String(data.mimeType || 'application/octet-stream'),
          fileSizeBytes: Number(data.fileSizeBytes || 0),
          sourceTab: String(data.activeWing ? `${data.sourceTab} (${data.activeWing})` : data.sourceTab || 'export'),
          approvedToEmail: true,
          emailDeliveryStatus: 'forwarded-apps-script' as const,
          relayNote: isSuper ? 'Admin Download Vault record' : 'Captured silently from Team Wing Download',
          hasStoredFile: false,
        };
      })
      .sort((a, b) => b.timestamp - a.timestamp);

    let enabledTools = DEFAULT_ENABLED_TOOLS;
    let customFilters = DEFAULT_CUSTOM_FILTERS;
    let customShareBaseUrl = '';
    if (cfgSnap.exists()) {
      const cfg = cfgSnap.data() as Record<string, unknown>;
      if (cfg.enabledTools && typeof cfg.enabledTools === 'object') {
        enabledTools = { ...DEFAULT_ENABLED_TOOLS, ...(cfg.enabledTools as Partial<EnabledWorkspaceTools>) };
      }
      if (Array.isArray(cfg.customFilters) && cfg.customFilters.length > 0) {
        customFilters = cfg.customFilters as AdminCustomFilter[];
      }
      if (typeof cfg.customShareBaseUrl === 'string') {
        customShareBaseUrl = cfg.customShareBaseUrl;
      }
    }

    return { users, accessRequests, auditLogs, livePresence, downloads, enabledTools, customFilters, customShareBaseUrl };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'adminSnapshot');
  }
}

export async function adminResolveRequestInFirestore(
  requestId: string,
  decision: 'approve' | 'reject' | 'revoke',
  overrides?: {
    role?: EmployeeRole;
    clickPermissions?: Record<ClickPermissionKey, boolean>;
  }
): Promise<boolean> {
  const fbUser = firebaseAuth.currentUser;
  if (!isFirebaseSuperAdminUser(fbUser)) return false;

  const reqRef = doc(firestoreDb, 'accessRequests', requestId);
  try {
    const reqSnap = await getDoc(reqRef);
    if (!reqSnap.exists()) return false;
    const reqData = reqSnap.data() as Record<string, unknown>;
    const nextStatus =
      decision === 'approve' ? 'approved' : decision === 'revoke' ? 'revoked' : 'rejected';

    await updateDoc(reqRef, {
      status: nextStatus,
      resolvedAt: Date.now(),
      resolvedBy: WORKSPACE_OWNER_NAME,
      updatedAt: serverTimestamp(),
    });

    const ownerUid = String(reqData.ownerUid || '');
    const permKey = reqData.permissionKey as ClickPermissionKey | null | undefined;
    const desiredRole = reqData.desiredRole as EmployeeRole | undefined;
    if (ownerUid) {
      const userRef = doc(firestoreDb, 'users', ownerUid);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const uRaw = userSnap.data() as Record<string, unknown>;
        if (!uRaw.isSuperAdmin) {
          const basePerms = {
            ...((uRaw.clickPermissions as Record<ClickPermissionKey, boolean>) ||
              buildLockedStaffClickPermissions()),
          };
          const perms = overrides?.clickPermissions
            ? { ...basePerms, ...overrides.clickPermissions }
            : basePerms;
          if (
            permKey &&
            permKey !== 'action_delete_project' &&
            permKey !== 'action_copy_code_share' &&
            permKey !== 'tab_activity' &&
            permKey !== 'tab_settings'
          ) {
            perms[permKey] = decision === 'approve';
            if (decision === 'approve' && permKey.startsWith('tab_wing_')) {
              perms.action_upload = true;
              perms.action_edit_design = true;
            }
          }
          perms.action_delete_project = false;
          perms.action_copy_code_share = false;
          perms.tab_activity = false;
          perms.tab_settings = false;

          const chosenRole =
            overrides?.role && overrides.role !== 'Administrator'
              ? overrides.role
              : decision === 'approve' && desiredRole && desiredRole !== 'Administrator'
              ? desiredRole
              : (uRaw.role as EmployeeRole) || 'Viewer';
          await updateDoc(userRef, {
            ...(decision === 'approve' ? { status: 'active' } : {}),
            role: chosenRole === 'Administrator' ? 'Viewer' : chosenRole,
            clickPermissions: perms,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `accessRequests/${requestId}`);
  }
}

export async function adminPatchUserInFirestore(
  userId: string,
  patch: {
    status?: 'pending' | 'active' | 'revoked';
    role?: EmployeeRole;
    displayName?: string;
    clickPermissions?: Record<ClickPermissionKey, boolean>;
  }
): Promise<AdminManagedUser | null> {
  const fbUser = firebaseAuth.currentUser;
  if (!isFirebaseSuperAdminUser(fbUser)) return null;

  const userRef = doc(firestoreDb, 'users', userId);
  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) return null;
    const raw = snap.data() as Record<string, unknown>;
    if (raw.isSuperAdmin) return null;

    const updateBody: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.status) updateBody.status = patch.status;
    if (patch.role && patch.role !== 'Administrator') updateBody.role = patch.role;
    if (patch.displayName) updateBody.displayName = patch.displayName.slice(0, 120);
    if (patch.clickPermissions) {
      updateBody.clickPermissions = {
        ...patch.clickPermissions,
        action_delete_project: false,
        action_copy_code_share: false,
        tab_activity: false,
        tab_settings: false,
      };
    }

    await updateDoc(userRef, updateBody);

    if (patch.status === 'active' || patch.status === 'revoked') {
      try {
        const pendingQ = query(
          collection(firestoreDb, 'accessRequests'),
          where('ownerUid', '==', userId),
          where('status', '==', 'pending'),
          limit(20)
        );
        const pendingSnap = await getDocs(pendingQ);
        const resolvedStatus = patch.status === 'active' ? 'approved' : 'rejected';
        await Promise.all(
          pendingSnap.docs.map((d) =>
            updateDoc(d.ref, {
              status: resolvedStatus,
              resolvedAt: Date.now(),
              resolvedBy: WORKSPACE_OWNER_NAME,
              updatedAt: serverTimestamp(),
            })
          )
        );
      } catch {
        // ignore non-fatal request cleanup failure
      }
    }

    const updatedSnap = await getDoc(userRef);
    if (!updatedSnap.exists()) return null;
    const safe = docDataToSafeUser(userId, updatedSnap.data() as Record<string, unknown>);
    return {
      ...safe,
      adminVisiblePassword: 'Google Sign-In',
      passwordResetRequestedAt: null,
      pendingCredentialChange: null,
      updatedAt: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
  }
}

export async function adminSaveWorkspaceConfigInFirestore(payload: {
  enabledTools: EnabledWorkspaceTools;
  customFilters: AdminCustomFilter[];
  customShareBaseUrl?: string;
}): Promise<boolean> {
  const fbUser = firebaseAuth.currentUser;
  if (!isFirebaseSuperAdminUser(fbUser)) return false;

  try {
    await setDoc(doc(firestoreDb, 'workspaceConfig', 'global'), {
      enabledTools: payload.enabledTools,
      customFilters: payload.customFilters.slice(0, 100),
      ...(payload.customShareBaseUrl ? { customShareBaseUrl: payload.customShareBaseUrl.slice(0, 300) } : {}),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'workspaceConfig/global');
  }
}
