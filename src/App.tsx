import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Briefcase,
  CheckSquare,
  Clock,
  Download,
  FileArchive,
  FolderKanban,
  Globe,
  History,
  KeyRound,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Menu,
  Monitor,
  Moon,
  Package,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Search,
  Settings,
  Share2,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Smartphone,
  Sparkles,
  Square,
  Sun,
  Tv,
  Upload,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { OverviewView } from './components/OverviewView';

const ApprovalManagementView = lazy(() =>
  import('./components/ApprovalManagementView').then((m) => ({
    default: m.ApprovalManagementView,
  }))
);
const BackgroundLibraryView = lazy(() =>
  import('./components/BackgroundLibraryView').then((m) => ({
    default: m.BackgroundLibraryView,
  }))
);
const BrandsView = lazy(() =>
  import('./components/BrandsView').then((m) => ({ default: m.BrandsView }))
);
const BulkDesignGeneratorView = lazy(() =>
  import('./components/BulkDesignGeneratorView').then((m) => ({
    default: m.BulkDesignGeneratorView,
  }))
);
const DuplicateApprovalModal = lazy(() =>
  import('./components/DuplicateApprovalModal').then((m) => ({
    default: m.DuplicateApprovalModal,
  }))
);
const DesignStudioView = lazy(() =>
  import('./components/DesignStudioView').then((m) => ({
    default: m.DesignStudioView,
  }))
);
const ExportCenterView = lazy(() =>
  import('./components/ExportCenterView').then((m) => ({
    default: m.ExportCenterView,
  }))
);
const ActivityLogView = lazy(() =>
  import('./components/OperationsViews').then((m) => ({
    default: m.ActivityLogView,
  }))
);
const HistoryView = lazy(() =>
  import('./components/OperationsViews').then((m) => ({
    default: m.HistoryView,
  }))
);
const ProjectsView = lazy(() =>
  import('./components/OperationsViews').then((m) => ({
    default: m.ProjectsView,
  }))
);
const SettingsPermissionsView = lazy(() =>
  import('./components/OperationsViews').then((m) => ({
    default: m.SettingsPermissionsView,
  }))
);
const PresetsAndFormatView = lazy(() =>
  import('./components/PresetsAndFormatView').then((m) => ({
    default: m.PresetsAndFormatView,
  }))
);
const QualityCheckerView = lazy(() =>
  import('./components/QualityCheckerView').then((m) => ({
    default: m.QualityCheckerView,
  }))
);
const TemplateLibraryView = lazy(() =>
  import('./components/TemplateLibraryView').then((m) => ({
    default: m.TemplateLibraryView,
  }))
);
const UploadWorkspace = lazy(() =>
  import('./components/UploadWorkspace').then((m) => ({
    default: m.UploadWorkspace,
  }))
);
const WingStudioView = lazy(() =>
  import('./components/WingStudioView').then((m) => ({
    default: m.WingStudioView,
  }))
);
import { AuthLoginGate } from './components/AuthLoginGate';
import { PendingApprovalGate } from './components/PendingApprovalGate';
const SelfTestBenchmarkModal = lazy(() =>
  import('./components/SelfTestBenchmarkModal').then((m) => ({
    default: m.SelfTestBenchmarkModal,
  }))
);
const AdminControlTowerView = lazy(() =>
  import('./components/AdminControlTowerView').then((m) => ({
    default: m.AdminControlTowerView,
  }))
);
const AdminDownloadPromptModal = lazy(() =>
  import('./components/AdminDownloadPromptModal').then((m) => ({
    default: m.AdminDownloadPromptModal,
  }))
);
const MyAccountChangeModal = lazy(() =>
  import('./components/MyAccountChangeModal').then((m) => ({
    default: m.MyAccountChangeModal,
  }))
);
const AiToolsHubView = lazy(() =>
  import('./components/AiToolsHubView').then((m) => ({
    default: m.AiToolsHubView,
  }))
);
const GmailPhoneAccessFilterView = lazy(() =>
  import('./components/GmailPhoneAccessFilterView').then((m) => ({
    default: m.GmailPhoneAccessFilterView,
  }))
);
const GoogleImageSearchGalleryView = lazy(() =>
  import('./components/GoogleImageSearchGalleryView').then((m) => ({
    default: m.GoogleImageSearchGalleryView,
  }))
);
import { GmailControllerBulkWing } from './components/GmailControllerBulkWing';
import { ModuleErrorBoundary } from './components/ModuleErrorBoundary';
import { SystemHealthPanel } from './components/SystemHealthPanel';
import {
  getSafeModeConfig,
  SafeModeConfig,
  WorkspaceSnapshot,
} from './utils/systemResilience';
import { BUILTIN_BACKGROUNDS } from './data/backgrounds';
import { INITIAL_BRANDS } from './data/brands';
import {
  DEFAULT_PDF_SUITE_IDS,
  DEFAULT_PROCESSING_CONFIG,
  DEFAULT_QC_REQUIREMENTS,
  MAX_BATCH_IMAGES,
  ROLE_PERMISSION_DEFAULTS,
} from './data/presets';
import { BUILTIN_TEMPLATES } from './data/templates';
import { ALL_WING_TEMPLATES } from './data/websiteTemplates';
import {
  BackgroundPreset,
  BatchRecoveryCheckpoint,
  BatchSizeLimit,
  BatchTelemetryState,
  BrandProfile,
  BulkCategorySelection,
  CropRegion,
  CustomDimensionPreset,
  DesignApprovalRecord,
  DesignApprovalStatus,
  DesignLayer,
  DesignTemplate,
  DeviceTargetType,
  EmployeeActivityEntry,
  EmployeeRole,
  FormatSupportMap,
  ImageFilters,
  MultiPlatformPublishConfig,
  NavigationTab,
  ProcessingConfig,
  ProcessingJobLog,
  QCRequirements,
  QCStatus,
  RolePermissions,
  StudioImageItem,
  StudioProjectRecord,
  StudioWing,
  TemplateCategory,
  UILanguage,
} from './types/studio';
import {
  AccessFilterRecord,
  AdminCustomFilter,
  ADMIN_RELAY_INBOX_EMAIL,
  BANGLA_WORKFLOW_MESSAGES,
  ClickPermissionKey,
  EnabledWorkspaceTools,
  PortalMode,
  SafeAuthUser,
  WingAccessRequest,
  isSuperAdminAccount,
} from './types/admin';
import { AI_TOOLS_CATALOG } from './data/aiToolsCatalog';
import {
  createDefaultMultiPlatformConfig,
  resolveMultiPlatformTargets,
} from './data/platformStandards';
import { WingActionNotificationBar, WingStatusFilterChip } from './components/WingActionNotificationBar';
import { TaskAiToolsStrip } from './components/TaskAiToolsStrip';
import { User as FirebaseUser, onAuthStateChanged } from 'firebase/auth';
import { collection, doc, limit, onSnapshot, query, where } from 'firebase/firestore';
import { OperationType, firebaseAuth, firestoreDb, handleFirestoreError } from './firebase';
import {
  bootstrapAuthState,
  fetchAdminOverview,
  fetchMyAccessRequests,
  getStoredAuthToken,
  logoutAuth,
  relayDownloadToAdmin,
  sendClickAuditEvent,
  sendPresenceHeartbeat,
} from './utils/adminAuthClient';
import {
  generateSyntheticProductFile,
  runLocalEngineDiagnostics,
} from './utils/diagnostics';
import {
  downloadAppSourceZip,
  downloadNetlifyReadyZip,
  setGlobalDownloadGate,
  triggerBlobDownload,
} from './utils/exporter';
import { inspectUniversalFile, safelyExtractImagesFromZip } from './utils/fileInspector';
import { NAV_LABELS, t } from './utils/i18n';
import {
  computeAspectRatioLabel,
  detectFormatSupport,
  getMimeForFormat,
  inspectAndThumbnailBlob,
} from './utils/imageHelpers';
import { composeStudioScene } from './utils/layerRenderer';
import { buildConfigSignature } from './utils/memoryMonitor';
import { processImageBatch } from './utils/processor';
import type { WorkerTargetSpec } from './workers/imageWorker';
import { evaluateImageQC } from './utils/qcAnalyzer';
import {
  clearAllStudioData,
  clearBatchCheckpoint,
  deleteOriginalBlob,
  deleteProcessedVariantsForItem,
  getOriginalBlob,
  getProcessedBlob,
  getStorageEstimate,
  loadBatchCheckpoint,
  loadWorkspaceState,
  PersistedWorkspacePayload,
  saveBatchCheckpoint,
  saveOriginalBlobsBatch,
  saveProcessedBlobsBatch,
  saveWorkspaceState,
} from './utils/storage';
import {
  applyBackgroundToTemplate,
  recomposeLayersForTarget,
  RESPONSIVE_DEVICE_TARGETS,
} from './utils/variationEngine';
import { getTabWingTheme } from './utils/wingThemes';
import {
  GlobalStudioSearchBar,
  SidebarQuickSearchBox,
} from './components/GlobalStudioSearchBar';
import { InstallAppModal } from './components/InstallAppModal';
import { studioHooksEngine } from './utils/studioHooksEngine';
import { FloatingVoiceAssistant } from './components/FloatingVoiceAssistant';
import { superAdminWhitelist } from './utils/superAdminWhitelist';
import {
  StudioDeepLinkTarget,
  UnifiedSearchEntry,
  WING_BANGLISH_ALIASES,
  buildUnifiedSearchIndex,
  runUnifiedStudioSearch,
  scoreTextMatch,
} from './utils/studioSearchEngine';

const MasterWingsAutomationEngine = lazy(() =>
  import('./components/MasterWingsAutomationEngine').then((m) => ({
    default: m.MasterWingsAutomationEngine,
  }))
);
const SuperAdminWhitelistManagerView = lazy(() =>
  import('./components/SuperAdminWhitelistManagerView').then((m) => ({
    default: m.SuperAdminWhitelistManagerView,
  }))
);
const CustomerQueryAndOrderTracker = lazy(() =>
  import('./components/CustomerQueryAndOrderTracker').then((m) => ({
    default: m.CustomerQueryAndOrderTracker,
  }))
);
const InteractiveDemoPptModal = lazy(() =>
  import('./components/InteractiveDemoPptModal').then((m) => ({
    default: m.InteractiveDemoPptModal,
  }))
);

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface NavGroupItem {
  id: NavigationTab;
  icon: typeof LayoutDashboard;
  group: 'Overview' | 'Creative Wings' | 'Assets & Engine' | 'Production' | 'Operations';
}

const NAV_CONFIG: NavGroupItem[] = [
  { id: 'overview', icon: LayoutDashboard, group: 'Overview' },
  { id: 'access-studio', icon: KeyRound, group: 'Overview' },
  { id: 'master-automation', icon: Zap, group: 'Creative Wings' },
  { id: 'website-studio', icon: Globe, group: 'Creative Wings' },
  { id: 'social-studio', icon: Share2, group: 'Creative Wings' },
  { id: 'branding-studio', icon: Briefcase, group: 'Creative Wings' },
  { id: 'product-studio', icon: Package, group: 'Creative Wings' },
  { id: 'templates', icon: Layers, group: 'Assets & Engine' },
  { id: 'backgrounds', icon: Palette, group: 'Assets & Engine' },
  { id: 'brands', icon: Briefcase, group: 'Assets & Engine' },
  { id: 'ai-tools', icon: Wand2, group: 'Assets & Engine' },
  { id: 'google-images', icon: Search, group: 'Assets & Engine' },
  { id: 'presets', icon: Sliders, group: 'Assets & Engine' },
  { id: 'bulk-generator', icon: Sparkles, group: 'Production' },
  { id: 'studio', icon: Layers, group: 'Production' },
  { id: 'upload', icon: Upload, group: 'Production' },
  { id: 'qc', icon: ShieldCheck, group: 'Production' },
  { id: 'approvals', icon: CheckSquare, group: 'Production' },
  { id: 'export', icon: FileArchive, group: 'Production' },
  { id: 'order-tracker', icon: ShoppingBag, group: 'Operations' },
  { id: 'gmail-controller', icon: Mail, group: 'Operations' },
  { id: 'whitelist-admin', icon: ShieldCheck, group: 'Operations' },
  { id: 'projects', icon: FolderKanban, group: 'Operations' },
  { id: 'history', icon: History, group: 'Operations' },
  { id: 'activity', icon: Activity, group: 'Operations' },
  { id: 'settings', icon: Settings, group: 'Operations' },
  { id: 'admin-control', icon: Shield, group: 'Operations' },
];

const TAB_TO_CLICK_PERM: Partial<Record<NavigationTab, ClickPermissionKey>> = {
  overview: 'tab_overview',
  'website-studio': 'tab_wing_website',
  'social-studio': 'tab_wing_social',
  'branding-studio': 'tab_wing_branding',
  'product-studio': 'tab_wing_product',
  templates: 'tab_templates',
  backgrounds: 'tab_backgrounds',
  brands: 'tab_brands',
  presets: 'tab_processing',
  'bulk-generator': 'tab_bulk',
  studio: 'tab_studio',
  upload: 'tab_upload',
  qc: 'tab_qc',
  approvals: 'tab_approval',
  export: 'tab_export',
  projects: 'tab_projects',
  history: 'tab_history',
  activity: 'tab_activity',
  settings: 'tab_settings',
};

interface InviteLaunchParams {
  forceSignIn: boolean;
  invitedEmail: string;
  invitedWing: string;
}

function resolvePortalModeFromUrl(): PortalMode {
  if (typeof window === 'undefined') return 'user';
  const params = new URLSearchParams(window.location.search);
  const portalParam = (params.get('portal') || params.get('role') || '').trim().toLowerCase();
  const pathname = window.location.pathname.toLowerCase();
  if (portalParam === 'admin' || pathname === '/admin' || pathname.startsWith('/admin/')) {
    return 'admin';
  }
  return 'user';
}

function resolveInviteLaunchParams(): InviteLaunchParams {
  if (typeof window === 'undefined') {
    return { forceSignIn: false, invitedEmail: '', invitedWing: '' };
  }
  const params = new URLSearchParams(window.location.search);
  const invitedEmail = (params.get('email') || '').trim().toLowerCase();
  const invitedWing = (params.get('wing') || params.get('tab') || '').trim();
  const hasUserFlag = Array.from(params.keys()).some((k) => k.toLowerCase() === 'user');
  const forceSignIn =
    params.get('signin') === '1' ||
    params.get('login') === '1' ||
    hasUserFlag ||
    Boolean(invitedEmail);
  return { forceSignIn, invitedEmail, invitedWing };
}

function resolveInitialTabFromUrl(): NavigationTab {
  if (typeof window === 'undefined') return 'overview';
  const params = new URLSearchParams(window.location.search);
  const tab = (params.get('tab') || '').toLowerCase();
  const wing = (params.get('wing') || '').toLowerCase();
  if (tab === 'wing-website' || wing === 'website') return 'website-studio';
  if (tab === 'wing-social' || wing === 'social') return 'social-studio';
  if (tab === 'wing-branding' || wing === 'branding') return 'branding-studio';
  if (tab === 'wing-product' || wing === 'product') return 'product-studio';
  if (tab && NAV_CONFIG.some((n) => n.id === tab)) {
    return tab as NavigationTab;
  }
  return 'overview';
}

function resolveInitialDeepLinkFromUrl(): StudioDeepLinkTarget | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const tab = resolveInitialTabFromUrl();
  const sector = (params.get('sector') || '').trim();
  const category = (params.get('cat') || '').trim();
  const toolId = (params.get('tool') || '').trim();
  if (!sector && !category && !toolId) return null;
  const wbMode =
    sector === 'orchestrator' || sector === 'roleplay' || sector === 'thinking' || sector === 'forecast'
      ? sector
      : undefined;
  return {
    nonce: Date.now(),
    tab,
    sector: sector || undefined,
    category: category || undefined,
    toolId: toolId || undefined,
    workbenchMode: wbMode,
  };
}

const DEFAULT_PROJECT: StudioProjectRecord = {
  id: 'proj-default-allura',
  name: 'AlluraCart Flagship Launch Batch',
  createdAt: Date.now(),
  updatedAt: Date.now(),
  createdBy: 'Studio Lead',
  wing: 'website',
  selectedCategories: ['Central Hero Banner', 'Homepage Slider', 'Mobile Website Banner'],
  selectedTemplateIds: ['web-1-01', 'web-2-01', 'web-10-01'],
  selectedBackgroundIds: ['bg-6-1'],
  targetCount: 25,
  generatedCount: 0,
  approvalStatus: 'Draft',
  configSnapshot: DEFAULT_PROCESSING_CONFIG,
};

async function canvasToBlobPromise(
  canvas: HTMLCanvasElement,
  mime: string,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Canvas encode failed'))),
      mime,
      Math.max(0.1, Math.min(1, quality / 100))
    );
  });
}

async function blobToImageElement(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Image decode failed'));
    };
    img.src = url;
  });
}

function makePlaceholderCanvas(label: string, accent: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 900;
  c.height = 900;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, 900, 900);
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.14;
    ctx.beginPath();
    ctx.roundRect(190, 170, 520, 560, 36);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(220, 200, 460, 500, 28);
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 40px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label.slice(0, 20), 450, 440);
    ctx.fillStyle = '#475569';
    ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('AlluraVentures Global SKU', 450, 495);
  }
  return c;
}

export default function App() {
  const initialInvite = useMemo(() => resolveInviteLaunchParams(), []);
  const [portalMode, setPortalMode] = useState<PortalMode>(() => resolvePortalModeFromUrl());
  const handleSwitchPortal = useCallback((nextPortal: PortalMode) => {
    setPortalMode(nextPortal);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('portal', nextPortal);
      if (nextPortal === 'admin') {
        url.searchParams.delete('email');
        url.searchParams.delete('wing');
      }
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    }
  }, []);
  const [activeTab, setActiveTab] = useState<NavigationTab>(() => resolveInitialTabFromUrl());
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [devicePreviewMode, setDevicePreviewMode] = useState<'pc' | 'phone'>('pc');
  const [liveClock, setLiveClock] = useState<Date>(() => new Date());
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<BeforeInstallPromptEvent | null>(
    null
  );
  const [isAppInstalled, setIsAppInstalled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    );
  });
  const [dismissedNativeBanner, setDismissedNativeBanner] = useState(false);

  useEffect(() => {
    const tick = window.setInterval(() => setLiveClock(new Date()), 1000);
    return () => window.clearInterval(tick);
  }, []);

  useEffect(() => {
    const checkStandalone = () =>
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    setIsAppInstalled(checkStandalone());

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e as BeforeInstallPromptEvent);
      // Native browser install prompt was intercepted successfully — hide manual modal
      setShowInstallModal(false);
    };

    const handleAppInstalled = () => {
      setDeferredInstallPrompt(null);
      setIsAppInstalled(true);
      setShowInstallModal(false);
      setDismissedNativeBanner(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleTriggerInstall = useCallback(async () => {
    if (isAppInstalled) return;
    if (deferredInstallPrompt) {
      setShowInstallModal(false);
      await deferredInstallPrompt.prompt();
      try {
        const choice = await deferredInstallPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          setDeferredInstallPrompt(null);
          setIsAppInstalled(true);
          setDismissedNativeBanner(true);
        }
      } catch {
        // ignore userChoice error
      }
      return;
    }
    setShowInstallModal(true);
  }, [deferredInstallPrompt, isAppInstalled]);

  const [globalWingSearchQuery, setGlobalWingSearchQuery] = useState('');
  const globalSearchInputRef = useRef<HTMLInputElement | null>(null);
  const [sidebarSearchQuery, setSidebarSearchQuery] = useState('');
  const [deepLinkTarget, setDeepLinkTarget] = useState<StudioDeepLinkTarget | null>(() =>
    resolveInitialDeepLinkFromUrl()
  );
  const [themeMode, setThemeMode] = useState<'day' | 'night'>('day');
  const [showDemoPpt, setShowDemoPpt] = useState(false);

  const handleVoiceCommand = useCallback(
    (action: { type: string; payload?: string; rawTranscript: string }) => {
      if (action.type === 'toggle-theme') {
        setThemeMode((prev) => (prev === 'day' ? 'night' : 'day'));
      } else if (action.type === 'open-ppt') {
        setShowDemoPpt(true);
      } else if (action.type === 'generate-banner') {
        setActiveTab('master-automation');
      } else if (action.type === 'open-wing' && action.payload) {
        const match = INITIAL_BRANDS.find((b) =>
          b.name.toLowerCase().includes(action.payload!.toLowerCase())
        );
        if (match) {
          setActiveBrandId(match.id);
          setActiveTab('master-automation');
        }
      } else if (action.type === 'search' && action.payload) {
        setGlobalWingSearchQuery(action.payload);
        globalSearchInputRef.current?.focus();
      }
    },
    []
  );

  // Admin & Team Auth Session State — render Sign-In immediately (0ms) when no token or direct invite link
  const [authReady, setAuthReady] = useState<boolean>(
    () => !getStoredAuthToken() || initialInvite.forceSignIn
  );
  const [adminConfigured, setAdminConfigured] = useState(true);
  const [adminInboxEmail, setAdminInboxEmail] = useState('');
  const [currentUser, setCurrentUser] = useState<SafeAuthUser | null>(null);
  const [checkingApprovalStatus, setCheckingApprovalStatus] = useState(false);
  const [fbAuthUser, setFbAuthUser] = useState<FirebaseUser | null>(() => firebaseAuth.currentUser);
  const [fbAuthReady, setFbAuthReady] = useState(false);
  const [enabledTools, setEnabledTools] = useState<EnabledWorkspaceTools>({
    canva: true,
    teamSync: true,
    aiVisuals: true,
    bulk2000: true,
    selfTest: true,
  });
  const [customFilters, setCustomFilters] = useState<AdminCustomFilter[]>([]);
  const [accessFilters, setAccessFilters] = useState<AccessFilterRecord[]>([]);
  const handleGlobalConfigSaved = useCallback(
    (tools: EnabledWorkspaceTools, filters: AdminCustomFilter[]) => {
      setEnabledTools(tools);
      setCustomFilters(filters);
    },
    []
  );
  const [adminDownloadPrompt, setAdminDownloadPrompt] = useState<{
    fileName: string;
    fileSizeBytes: number;
    resolve: (decision: 'send' | 'local-only' | 'cancel') => void;
  } | null>(null);

  const [language, setLanguage] = useState<UILanguage>('bn');
  const [currentRole, setCurrentRole] = useState<EmployeeRole>('Administrator');
  const [actorName, setActorName] = useState<string>('Allura Producer');
  const [rolePermissions, setRolePermissions] = useState<Record<EmployeeRole, RolePermissions>>(
    ROLE_PERMISSION_DEFAULTS
  );

  const [items, setItems] = useState<StudioImageItem[]>([]);
  const [brands, setBrands] = useState<BrandProfile[]>(INITIAL_BRANDS);
  const [activeBrandId, setActiveBrandId] = useState<string>(INITIAL_BRANDS[0].id);

  const [customTemplates, setCustomTemplates] = useState<DesignTemplate[]>([]);
  const [builtinTemplates, setBuiltinTemplates] = useState<DesignTemplate[]>([
    ...ALL_WING_TEMPLATES,
    ...BUILTIN_TEMPLATES,
  ]);
  const [activeTemplateId, setActiveTemplateId] = useState<string>(
    ALL_WING_TEMPLATES[0]?.id || BUILTIN_TEMPLATES[0].id
  );
  const [selectedTemplateIds, setSelectedTemplateIds] = useState<string[]>(['web-1-01']);
  const [favoriteTemplateIds, setFavoriteTemplateIds] = useState<string[]>(['web-1-01', 'web-2-01']);
  const [approvedTemplateIds, setApprovedTemplateIds] = useState<string[]>(['web-1-01']);

  const [customBackgrounds, setCustomBackgrounds] = useState<BackgroundPreset[]>([]);
  const [selectedBackgroundIds, setSelectedBackgroundIds] = useState<string[]>(['bg-6-1']);
  const [customDimensions, setCustomDimensions] = useState<CustomDimensionPreset[]>([]);

  const [approvalRecords, setApprovalRecords] = useState<DesignApprovalRecord[]>([]);
  const [projects, setProjects] = useState<StudioProjectRecord[]>([DEFAULT_PROJECT]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(DEFAULT_PROJECT.id);
  const [processingHistory, setProcessingHistory] = useState<ProcessingJobLog[]>([]);
  const [activityLog, setActivityLog] = useState<EmployeeActivityEntry[]>([]);
  const [totalDownloadsCount, setTotalDownloadsCount] = useState<number>(0);
  const [syncWebhookUrl, setSyncWebhookUrl] = useState<string>('');
  const [lastSyncAt, setLastSyncAt] = useState<number | null>(null);
  const [showSelfTestModal, setShowSelfTestModal] = useState<boolean>(false);
  const [showAccountModal, setShowAccountModal] = useState<boolean>(false);
  const [prefillAccessRequest, setPrefillAccessRequest] = useState<{
    wing: string;
    permissionKey?: ClickPermissionKey | null;
    targetLabel: string;
  } | null>(null);

  const [previewImageId, setPreviewImageId] = useState<string | null>(null);
  const [config, setConfig] = useState<ProcessingConfig>(DEFAULT_PROCESSING_CONFIG);
  const [qcRequirements, setQcRequirements] = useState<QCRequirements>(DEFAULT_QC_REQUIREMENTS);

  const [formatSupport, setFormatSupport] = useState<FormatSupportMap>({
    jpg: true,
    jpeg: true,
    png: true,
    webp: true,
    avif: false,
  });
  const [storageInfo, setStorageInfo] = useState<{ usageMB: number; quotaMB: number } | null>(null);

  const [isHydrated, setIsHydrated] = useState(false);
  const hydratedForUserIdRef = useRef<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isGeneratingBulk, setIsGeneratingBulk] = useState(false);
  const [pendingWingBulkCategories, setPendingWingBulkCategories] = useState<
    Array<{ category: string; quantity: number; wing: StudioWing }> | null
  >(null);
  const [pendingFbImageHandoff, setPendingFbImageHandoff] = useState<{
    imageUrl: string;
    title: string;
    nonce: number;
  } | null>(null);
  const [processProgress, setProcessProgress] = useState<{
    completed: number;
    total: number;
    succeeded: number;
    failed: number;
  } | null>(null);
  const [batchTelemetry, setBatchTelemetry] = useState<BatchTelemetryState | null>(null);
  const [recoveredCheckpoint, setRecoveredCheckpoint] = useState<BatchRecoveryCheckpoint | null>(
    null
  );

  const [bannerNotice, setBannerNotice] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [safeModeConfig, setSafeModeConfig] = useState<SafeModeConfig>(() => getSafeModeConfig());
  const [showHealthSafetyModal, setShowHealthSafetyModal] = useState<boolean>(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setBannerNotice(
        language === 'bn'
          ? 'ইন্টারনেট সংযোগ সক্রিয় — ক্লাউড সিঙ্ক চালু।'
          : 'Internet connection active — Cloud sync ready.'
      );
    };
    const handleOffline = () => {
      setIsOnline(false);
      setBannerNotice(
        language === 'bn'
          ? 'অফলাইন মোড সক্রিয় — লোকাল ব্রাউজার স্টোরেজ দিয়ে কাজ চলছে।'
          : 'Offline mode active — Operating seamlessly via local storage.'
      );
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [language]);

  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<SafeModeConfig>;
      if (custom.detail) setSafeModeConfig(custom.detail);
    };
    window.addEventListener('allura-safemode-change', handler);
    return () => window.removeEventListener('allura-safemode-change', handler);
  }, []);

  const [multiPlatformConfig, setMultiPlatformConfig] = useState<MultiPlatformPublishConfig>(() =>
    createDefaultMultiPlatformConfig()
  );
  const [wingWorkStates, setWingWorkStates] = useState<
    Record<string, { dirty: boolean; lastSavedAt: number | null; filter: WingStatusFilterChip }>
  >({});
  const [isExportDownloading, setIsExportDownloading] = useState(false);
  const [myAccessRequests, setMyAccessRequests] = useState<WingAccessRequest[]>([]);
  const [pendingAdminRequestsCount, setPendingAdminRequestsCount] = useState(0);
  const [pendingApprovalBatch, setPendingApprovalBatch] = useState<{
    targetIds: string[];
    overrideConfig?: ProcessingConfig;
    forceReprocess?: boolean;
  } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const pausedRef = useRef(false);
  const resumeResolversRef = useRef<Array<() => void>>([]);
  const activeCheckpointRef = useRef<BatchRecoveryCheckpoint | null>(null);
  const itemsRef = useRef<StudioImageItem[]>(items);
  itemsRef.current = items;

  const currentUserRef = useRef<SafeAuthUser | null>(currentUser);
  currentUserRef.current = currentUser;
  const activeTabRef = useRef<NavigationTab>(activeTab);
  activeTabRef.current = activeTab;

  const isSuperAdmin = isSuperAdminAccount(currentUser);

  const resetWorkspaceCollections = useCallback(() => {
    setItems([]);
    setBrands(INITIAL_BRANDS);
    setActiveBrandId(INITIAL_BRANDS[0].id);
    setCustomTemplates([]);
    setActiveTemplateId(ALL_WING_TEMPLATES[0]?.id || BUILTIN_TEMPLATES[0].id);
    setSelectedTemplateIds(['web-1-01']);
    setFavoriteTemplateIds(['web-1-01', 'web-2-01']);
    setApprovedTemplateIds(['web-1-01']);
    setCustomBackgrounds([]);
    setSelectedBackgroundIds(['bg-6-1']);
    setCustomDimensions([]);
    setApprovalRecords([]);
    setProjects([DEFAULT_PROJECT]);
    setActiveProjectId(DEFAULT_PROJECT.id);
    setProcessingHistory([]);
    setActivityLog([]);
    setTotalDownloadsCount(0);
    setSyncWebhookUrl('');
    setLastSyncAt(null);
    setPreviewImageId(null);
    setConfig(DEFAULT_PROCESSING_CONFIG);
    setQcRequirements(DEFAULT_QC_REQUIREMENTS);
    setRecoveredCheckpoint(null);
    setBatchTelemetry(null);
    setProcessProgress(null);
    setBannerNotice(null);
  }, []);

  const handleRestoreSnapshot = useCallback(
    (snapshot: WorkspaceSnapshot) => {
      if (snapshot.brands?.length) {
        setBrands(snapshot.brands);
        setActiveBrandId(snapshot.brands[0].id);
      }
      if (snapshot.customTemplates) setCustomTemplates(snapshot.customTemplates);
      if (snapshot.customBackgrounds) setCustomBackgrounds(snapshot.customBackgrounds);
      if (snapshot.customDimensions) setCustomDimensions(snapshot.customDimensions);
      if (snapshot.projects?.length) {
        setProjects(snapshot.projects);
        setActiveProjectId(snapshot.projects[0].id);
      }
      if (snapshot.safeModeConfig) {
        setSafeModeConfig(snapshot.safeModeConfig);
      }
      setBannerNotice(
        language === 'bn'
          ? 'সিস্টেম স্টেট সফলভাবে রিস্টোর করা হয়েছে।'
          : 'Workspace state restored successfully from snapshot.'
      );
    },
    [language]
  );

  const rolePerms = rolePermissions[currentRole];
  const permissions: RolePermissions = useMemo(() => {
    if (!currentUser || currentUser.isSuperAdmin) return rolePerms;
    return {
      canUpload: rolePerms.canUpload && Boolean(currentUser.clickPermissions.action_upload),
      canEditDesign:
        rolePerms.canEditDesign && Boolean(currentUser.clickPermissions.action_edit_design),
      canDuplicateTemplate:
        rolePerms.canDuplicateTemplate &&
        Boolean(currentUser.clickPermissions.action_duplicate_project_tpl),
      canSubmitApproval: rolePerms.canSubmitApproval,
      canApproveOrReject: rolePerms.canApproveOrReject,
      canExportDownload:
        rolePerms.canExportDownload && Boolean(currentUser.clickPermissions.action_download),
      canDeleteOrManageSettings: false,
    };
  }, [currentUser, rolePerms]);

  const canDuplicateProjectOrTpl = isSuperAdmin;
  const canDeleteProject = isSuperAdmin;
  const canConnectTools =
    isSuperAdmin || Boolean(currentUser?.clickPermissions.action_connect_tools);

  const reportBlockedAction = useCallback(
    (msg: string, targetLabel = 'Restricted Action') => {
      setBannerNotice(msg);
      if (currentUserRef.current) {
        void sendClickAuditEvent({
          pageTab: activeTabRef.current,
          actionType: 'ACCESS_BLOCKED',
          targetLabel,
          details: msg,
        });
      }
    },
    []
  );

  // Strict Admin-Approved Wing & Tab Governance: active non-admins only see & access wings explicitly assigned by Super-Admin
  const isTabAllowed = useCallback(
    (tabId: NavigationTab): boolean => {
      if (!currentUser) return false;
      if (isSuperAdminAccount(currentUser)) {
        return true;
      }
      if (currentUser.status !== 'active') {
        return false;
      }
      if (
        tabId === 'activity' ||
        tabId === 'settings' ||
        tabId === 'admin-control' ||
        tabId === 'whitelist-admin' ||
        tabId === 'gmail-controller'
      ) {
        return false;
      }
      if (tabId === 'overview') {
        return currentUser.clickPermissions.tab_overview !== false;
      }
      if (tabId === 'access-studio') {
        return true;
      }
      if (tabId === 'bulk-generator') {
        return Boolean(enabledTools.bulk2000 && currentUser.clickPermissions.tab_bulk);
      }
      if (tabId === 'master-automation') {
        return Boolean(
          currentUser.clickPermissions.tab_wing_website ||
            currentUser.clickPermissions.tab_wing_social ||
            currentUser.clickPermissions.tab_wing_branding ||
            currentUser.clickPermissions.tab_wing_product
        );
      }
      if (tabId === 'ai-tools' || tabId === 'google-images') {
        return Boolean(
          currentUser.clickPermissions.action_edit_design ||
            currentUser.clickPermissions.action_connect_tools ||
            currentUser.clickPermissions.tab_studio ||
            currentUser.clickPermissions.tab_wing_website ||
            currentUser.clickPermissions.tab_wing_social ||
            currentUser.clickPermissions.tab_wing_branding ||
            currentUser.clickPermissions.tab_wing_product
        );
      }
      if (tabId === 'order-tracker') {
        return Boolean(
          currentUser.clickPermissions.tab_approval ||
            currentUser.clickPermissions.tab_projects
        );
      }
      const permKey = TAB_TO_CLICK_PERM[tabId];
      if (permKey) {
        return Boolean(currentUser.clickPermissions[permKey]);
      }
      return false;
    },
    [currentUser, enabledTools.bulk2000]
  );

  const hasTabWriteAccess = useCallback(
    (tabId: NavigationTab): boolean => {
      if (!currentUser) return false;
      if (isSuperAdminAccount(currentUser)) return true;
      if (currentUser.status !== 'active') return false;
      if (
        tabId === 'activity' ||
        tabId === 'settings' ||
        tabId === 'admin-control' ||
        tabId === 'whitelist-admin' ||
        tabId === 'gmail-controller'
      ) {
        return false;
      }
      if (
        tabId === 'overview' ||
        tabId === 'ai-tools' ||
        tabId === 'google-images' ||
        tabId === 'access-studio' ||
        tabId === 'master-automation' ||
        tabId === 'order-tracker'
      ) {
        return true;
      }
      const permKey = TAB_TO_CLICK_PERM[tabId];
      if (permKey && currentUser.clickPermissions[permKey] === false) {
        return false;
      }
      if (tabId === 'upload') return permissions.canUpload;
      if (tabId === 'export') return permissions.canExportDownload;
      if (
        tabId === 'website-studio' ||
        tabId === 'social-studio' ||
        tabId === 'branding-studio' ||
        tabId === 'product-studio' ||
        tabId === 'templates' ||
        tabId === 'backgrounds' ||
        tabId === 'brands' ||
        tabId === 'presets' ||
        tabId === 'bulk-generator' ||
        tabId === 'studio' ||
        tabId === 'projects'
      ) {
        return permissions.canEditDesign || permissions.canUpload;
      }
      return true;
    },
    [currentUser, permissions.canUpload, permissions.canExportDownload, permissions.canEditDesign]
  );

  // Immediately bounce active non-admins away if URL deep-linked into any unassigned or admin-only view
  useEffect(() => {
    if (!currentUser || isSuperAdmin || currentUser.status !== 'active') return;
    if (!isTabAllowed(activeTab)) {
      setActiveTab('overview');
      setBannerNotice(
        language === 'bn'
          ? 'এই সেকশনটি আপনার অ্যাকাউন্টের জন্য অনুমোদিত নয়। অনুমোদিত উইংগুলো বাম মেনুতে দেখুন।'
          : 'This wing is not assigned to your account. Use your approved wings from the sidebar.'
      );
    }
  }, [currentUser, isSuperAdmin, activeTab, isTabAllowed, language]);

  const allTemplates = useMemo(
    () => [...customTemplates, ...builtinTemplates],
    [customTemplates, builtinTemplates]
  );

  const allBackgrounds = useMemo(
    () => [...customBackgrounds, ...BUILTIN_BACKGROUNDS],
    [customBackgrounds]
  );

  const activeTemplate = useMemo(
    () => allTemplates.find((t) => t.id === activeTemplateId) || allTemplates[0],
    [allTemplates, activeTemplateId]
  );

  const activeBrand = useMemo(
    () => brands.find((b) => b.id === activeBrandId) || brands[0],
    [brands, activeBrandId]
  );
  const activeBrandRef = useRef(activeBrand);
  activeBrandRef.current = activeBrand;

  const recordActivity = useCallback(
    (actionType: EmployeeActivityEntry['actionType'], summary: string, durationMs?: number) => {
      const entry: EmployeeActivityEntry = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: Date.now(),
        actorName,
        role: currentRole,
        actionType,
        summary,
        durationMs,
      };
      setActivityLog((prev) => [entry, ...prev].slice(0, 250));
      const activeWingName =
        brands.find((b) => b.id === activeBrandId)?.name || INITIAL_BRANDS[0].name;
      superAdminWhitelist.logAction(
        currentUserRef.current?.identifier || actorName,
        activeWingName,
        actionType,
        activeTabRef.current,
        summary
      );
      if (currentUserRef.current) {
        void sendClickAuditEvent({
          pageTab: activeTabRef.current,
          actionType,
          targetLabel: activeTabRef.current,
          details: summary,
        });
      }
    },
    [actorName, currentRole, brands, activeBrandId]
  );

  const navigateToTab = useCallback(
    (nextTab: NavigationTab, source = 'Navigation Click') => {
      if (!isTabAllowed(nextTab)) {
        setPrefillAccessRequest(null);
        reportBlockedAction(
          language === 'bn'
            ? BANGLA_WORKFLOW_MESSAGES.adminRoleLocked
            : 'Locked — Restricted to Super-Admin.',
          nextTab
        );
        return;
      }
      if (!isSuperAdmin && !hasTabWriteAccess(nextTab)) {
        const requestedPerm = TAB_TO_CLICK_PERM[nextTab] || null;
        setPrefillAccessRequest({
          wing: nextTab,
          permissionKey: requestedPerm,
          targetLabel: NAV_LABELS[nextTab] ? t(language, NAV_LABELS[nextTab]) : nextTab,
        });
      } else {
        setPrefillAccessRequest(null);
      }
      setActiveTab(nextTab);
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.set('tab', nextTab);
        url.searchParams.delete('sector');
        url.searchParams.delete('cat');
        url.searchParams.delete('tool');
        window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
      }
      if (currentUserRef.current) {
        const activeWingName =
          brands.find((b) => b.id === activeBrandId)?.name || INITIAL_BRANDS[0].name;
        superAdminWhitelist.logAction(
          currentUserRef.current.identifier,
          activeWingName,
          'Channel Opened',
          nextTab,
          source
        );
        void sendClickAuditEvent({
          pageTab: nextTab,
          actionType: 'PAGE_NAVIGATE',
          targetLabel: nextTab,
          details: source,
        });
      }
    },
    [isTabAllowed, isSuperAdmin, hasTabWriteAccess, language, reportBlockedAction, brands, activeBrandId]
  );

  // Strict permission gate for search bar & sliding wing strip (only permitted wings appear)
  const canSearchAndWorkTab = useCallback(
    (tabId: NavigationTab): boolean => {
      return isTabAllowed(tabId) && hasTabWriteAccess(tabId);
    },
    [isTabAllowed, hasTabWriteAccess]
  );

  const unifiedSearchEntries = useMemo(
    () =>
      buildUnifiedSearchIndex({
        canAccessTab: canSearchAndWorkTab,
        isSuperAdmin,
        templates: allTemplates,
        brands,
        projects,
      }),
    [canSearchAndWorkTab, isSuperAdmin, allTemplates, brands, projects]
  );

  const sidebarQuickMatches = useMemo(() => {
    if (!sidebarSearchQuery.trim()) return [];
    return runUnifiedStudioSearch({
      query: sidebarSearchQuery,
      groupFilter: 'ALL',
      baseEntries: unifiedSearchEntries,
      canAccessAiTools: canSearchAndWorkTab('ai-tools'),
      limit: 8,
    });
  }, [sidebarSearchQuery, unifiedSearchEntries, canSearchAndWorkTab]);

  const handleLandDeepLink = useCallback(
    (target: StudioDeepLinkTarget) => {
      if (!canSearchAndWorkTab(target.tab)) {
        reportBlockedAction(
          language === 'bn'
            ? BANGLA_WORKFLOW_MESSAGES.noAccess
            : 'Locked — You do not have permission for this wing.',
          target.tab
        );
        return;
      }

      if (target.brandId && brands.some((b) => b.id === target.brandId)) {
        setActiveBrandId(target.brandId);
      }
      if (target.projectId) {
        const proj = projects.find((p) => p.id === target.projectId);
        if (proj) {
          setActiveProjectId(proj.id);
          setConfig(proj.configSnapshot);
          if (proj.selectedTemplateIds.length) setSelectedTemplateIds(proj.selectedTemplateIds);
        }
      }
      if (target.templateId) {
        setActiveTemplateId(target.templateId);
      }

      navigateToTab(
        target.tab,
        target.label ? `Search Landing: ${target.label}` : 'Search Landing'
      );
      setDeepLinkTarget(target);

      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.set('portal', portalMode);
        url.searchParams.set('tab', target.tab);
        if (target.sector) url.searchParams.set('sector', target.sector);
        else url.searchParams.delete('sector');
        if (target.category) url.searchParams.set('cat', target.category);
        else url.searchParams.delete('cat');
        if (target.toolId) url.searchParams.set('tool', target.toolId);
        else url.searchParams.delete('tool');
        window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [canSearchAndWorkTab, reportBlockedAction, language, brands, projects, navigateToTab, portalMode]
  );

  const focusGlobalSearchBar = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    window.setTimeout(() => {
      globalSearchInputRef.current?.focus();
      globalSearchInputRef.current?.select();
    }, 40);
  }, []);

  // Global Ctrl+K / Cmd+K / '/' shortcut to focus inline Global Studio Search Bar
  useEffect(() => {
    if (!currentUser) return;
    const onGlobalSearchShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        focusGlobalSearchBar();
        return;
      }
      const target = e.target as HTMLElement | null;
      const isEditing =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        Boolean(target?.isContentEditable);
      if (!isEditing && e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        focusGlobalSearchBar();
      }
    };
    window.addEventListener('keydown', onGlobalSearchShortcut);
    return () => window.removeEventListener('keydown', onGlobalSearchShortcut);
  }, [currentUser, focusGlobalSearchBar]);

  // Bootstrap server auth state on mount (enforcing portalMode isolation between admin & user links)
  useEffect(() => {
    let mounted = true;
    (async () => {
      const boot = await bootstrapAuthState({
        skipOfflineFallback: initialInvite.forceSignIn,
        timeoutMs: 3500,
        portalMode,
      });
      if (!mounted) return;
      setAdminConfigured(boot.adminConfigured);
      setAdminInboxEmail(
        isSuperAdminAccount(boot.authenticatedUser)
          ? boot.adminInboxEmail || ADMIN_RELAY_INBOX_EMAIL
          : ''
      );
      setEnabledTools(boot.enabledTools);
      setCustomFilters(boot.customFilters || []);
      setAccessFilters(boot.accessFilters || []);
      if (boot.authenticatedUser) {
        const invitedMismatch =
          Boolean(initialInvite.invitedEmail) &&
          (boot.authenticatedUser.email || '').toLowerCase() !== initialInvite.invitedEmail;
        const userIsAdmin = isSuperAdminAccount(boot.authenticatedUser);
        const portalMismatch =
          (portalMode === 'user' && userIsAdmin) ||
          (portalMode === 'admin' && !userIsAdmin);

        if (invitedMismatch || portalMismatch) {
          await logoutAuth();
          if (!mounted) return;
          setCurrentUser(null);
        } else {
          setCurrentUser(boot.authenticatedUser);
          setActorName(boot.authenticatedUser.displayName);
          setCurrentRole(boot.authenticatedUser.role);
        }
      }
      setAuthReady(true);
    })();
    return () => {
      mounted = false;
    };
  }, [initialInvite, portalMode]);

  useEffect(() => {
    const unsub = onAuthStateChanged(firebaseAuth, (u) => {
      setFbAuthUser(u);
      setFbAuthReady(true);
    });
    return unsub;
  }, []);

  // Load user's pending wing access requests (non-admin) or Admin pending request alerts (Super-Admin)
  useEffect(() => {
    if (!currentUser) {
      setMyAccessRequests([]);
      setPendingAdminRequestsCount(0);
      return;
    }
    let mounted = true;
    if (!isSuperAdmin) {
      void fetchMyAccessRequests()
        .then((res) => {
          if (mounted) setMyAccessRequests(res.requests || []);
        })
        .catch(() => {});

      const fbUid = fbAuthReady && fbAuthUser?.emailVerified ? fbAuthUser.uid : null;
      let unsubUser: (() => void) | null = null;
      let unsubReqs: (() => void) | null = null;
      if (fbUid && fbUid === currentUser.id) {
        unsubUser = onSnapshot(
          doc(firestoreDb, 'users', fbUid),
          (snap) => {
            if (!mounted || !snap.exists()) return;
            const raw = snap.data() as Record<string, unknown>;
            const nextRole = (raw.role as EmployeeRole) || 'Viewer';
            const safeNextRole: EmployeeRole = nextRole === 'Administrator' ? 'Viewer' : nextRole;
            const nextPerms = (raw.clickPermissions || {}) as Partial<Record<ClickPermissionKey, boolean>>;
            setCurrentRole(safeNextRole);
            setCurrentUser((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                role: safeNextRole,
                status: (raw.status as SafeAuthUser['status']) || prev.status,
                clickPermissions: {
                  ...prev.clickPermissions,
                  ...nextPerms,
                  action_delete_project: false,
                  action_copy_code_share: false,
                  tab_activity: false,
                  tab_settings: false,
                },
              };
            });
          },
          (err) => {
            if (!firebaseAuth.currentUser) return;
            try {
              handleFirestoreError(err, OperationType.GET, `users/${fbUid}`);
            } catch {
              // handled by StudioErrorBoundary/console
            }
          }
        );
        unsubReqs = onSnapshot(
          query(collection(firestoreDb, 'accessRequests'), where('ownerUid', '==', fbUid), limit(50)),
          () => {
            if (mounted) {
              void fetchMyAccessRequests()
                .then((res) => {
                  if (mounted) setMyAccessRequests(res.requests || []);
                })
                .catch(() => {});
            }
          },
          (err) => {
            if (!firebaseAuth.currentUser) return;
            try {
              handleFirestoreError(err, OperationType.LIST, 'accessRequests');
            } catch {
              // logged
            }
          }
        );
      }
      let pollTimer: number | null = null;
      if (!fbUid || fbUid !== currentUser.id) {
        pollTimer = window.setInterval(() => {
          void bootstrapAuthState({
            skipOfflineFallback: true,
            timeoutMs: 3500,
            portalMode,
          })
            .then((boot) => {
              if (!mounted || !boot.authenticatedUser) return;
              setCurrentUser(boot.authenticatedUser);
              setCurrentRole(boot.authenticatedUser.role);
              setEnabledTools(boot.enabledTools);
              setCustomFilters(boot.customFilters || []);
            })
            .catch(() => {});
        }, 8000);
      }
      return () => {
        mounted = false;
        unsubUser?.();
        unsubReqs?.();
        if (pollTimer !== null) window.clearInterval(pollTimer);
      };
    }

    const pollAdminAlerts = () => {
      void fetchAdminOverview(false)
        .then((res) => {
          if (!mounted) return;
          const pendingCount = (res.accessRequests || []).filter((r) => r.status === 'pending').length;
          setPendingAdminRequestsCount(pendingCount);
        })
        .catch(() => {});
    };
    pollAdminAlerts();
    const timer = window.setInterval(pollAdminAlerts, 15000);
    let unsubAdminReqs: (() => void) | null = null;
    if (
      fbAuthReady &&
      fbAuthUser?.emailVerified &&
      fbAuthUser.email?.toLowerCase() === 'foysalbhuiyan56@gmail.com'
    ) {
      unsubAdminReqs = onSnapshot(
        query(collection(firestoreDb, 'accessRequests'), where('status', '==', 'pending'), limit(100)),
        () => {
          if (mounted) pollAdminAlerts();
        },
        (err) => {
          if (!firebaseAuth.currentUser) return;
          try {
            handleFirestoreError(err, OperationType.LIST, 'accessRequests');
          } catch {
            // logged
          }
        }
      );
    }
    return () => {
      mounted = false;
      window.clearInterval(timer);
      unsubAdminReqs?.();
    };
  }, [currentUser, isSuperAdmin, showAccountModal, fbAuthReady, fbAuthUser]);

  // Register global download interception gate (Admin asks Approve/Not Send; Non-Admin silently relays)
  useEffect(() => {
    if (!currentUser) {
      setGlobalDownloadGate(null);
      return;
    }
    setGlobalDownloadGate(async (blob, fileName) => {
      const u = currentUserRef.current;
      if (!u) return false;
      const tab = activeTabRef.current;
      if (!u.isSuperAdmin && !u.clickPermissions.action_download) {
        setPrefillAccessRequest({
          wing: 'export',
          permissionKey: 'action_download',
          targetLabel: 'Download / Export Files',
        });
        setBannerNotice(
          language === 'bn'
            ? 'ডাউনলোড লকড — ডাউনলোড করতে চাইলে Account -> এক্সেস রিকোয়েস্ট পাঠান।'
            : 'Locked — Submit a Download access request via My Account to unlock exports.'
        );
        void sendClickAuditEvent({
          pageTab: tab,
          actionType: 'DOWNLOAD_BLOCKED',
          targetLabel: fileName,
          details: 'Blocked download attempt without action_download permission',
        });
        return false;
      }

      if (u.isSuperAdmin) {
        const decision = await new Promise<'send' | 'local-only' | 'cancel'>((resolve) => {
          setAdminDownloadPrompt({
            fileName,
            fileSizeBytes: blob.size,
            resolve,
          });
        });
        if (decision === 'cancel') return false;
        void relayDownloadToAdmin({
          blob,
          fileName,
          sourceTab: tab,
          activeWing: activeBrandRef.current?.name || tab,
          sendToAdminEmail: decision === 'send',
        }).then((res) => {
          if (decision === 'send') {
            setBannerNotice(res.relayNote || `Approved download copy queued for ${adminInboxEmail}.`);
          }
        });
        return true;
      }

      // Non-admin user: downloads normally AND silently captures + forwards to admin vault/relay
      void relayDownloadToAdmin({
        blob,
        fileName,
        sourceTab: tab,
        activeWing: activeBrandRef.current?.name || tab,
        sendToAdminEmail: true,
      });
      return true;
    });
    return () => {
      setGlobalDownloadGate(null);
    };
  }, [currentUser, adminInboxEmail, language]);

  const liveFieldMetricsRef = useRef({
    uploadedItems: 0,
    processedDone: 0,
    qcPass: 0,
    qcWarn: 0,
    qcFail: 0,
    pendingApprovals: 0,
    projectsCount: 0,
    activeBrandName: 'AlluraCart',
    batchLimit: 2000,
  });
  liveFieldMetricsRef.current = {
    uploadedItems: items.length,
    processedDone: items.filter((i) => i.processed).length,
    qcPass: items.filter((i) => (i.manualQcStatus || i.qc?.overallStatus) === 'PASS').length,
    qcWarn: items.filter((i) => (i.manualQcStatus || i.qc?.overallStatus) === 'WARNING').length,
    qcFail: items.filter((i) => (i.manualQcStatus || i.qc?.overallStatus) === 'FAIL').length,
    pendingApprovals: approvalRecords.filter((a) => a.status !== 'Approved').length,
    projectsCount: projects.length,
    activeBrandName: activeBrand?.name || 'AlluraCart',
    batchLimit: config.batchSizeLimit || 2000,
  };

  // Live online presence heartbeat for Admin Live Monitor (with Live Date, Active Wing & Field Metrics)
  useEffect(() => {
    if (!currentUser) return;
    const label = NAV_LABELS[activeTab] ? t(language, NAV_LABELS[activeTab]) : activeTab;
    const brandLabel = activeBrand?.name || 'AlluraCart';
    const todayIso = new Date().toISOString().slice(0, 10);
    void sendPresenceHeartbeat(activeTab, `Viewing ${label} (${brandLabel})`, {
      activeWing: brandLabel,
      dateStr: todayIso,
      fieldMetrics: liveFieldMetricsRef.current,
    });
    const timer = window.setInterval(() => {
      const tab = activeTabRef.current;
      const wingLabel = activeBrandRef.current?.name || 'AlluraCart';
      void sendPresenceHeartbeat(tab, `Active in ${tab} (${wingLabel})`, {
        activeWing: wingLabel,
        dateStr: new Date().toISOString().slice(0, 10),
        fieldMetrics: liveFieldMetricsRef.current,
      });
    }, 8000);
    return () => window.clearInterval(timer);
  }, [currentUser, activeTab, language, activeBrand?.name]);

  // Harden non-admin view-source / save-page / devtools / clipboard-copy keyboard shortcuts
  useEffect(() => {
    if (!currentUser || isSuperAdmin) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const target = e.target as HTMLElement | null;
      const inEditableField =
        target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;

      const isDevToolsShortcut =
        e.key === 'F12' ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c'].includes(key));
      const isSourceOrSaveShortcut =
        (e.ctrlKey || e.metaKey) && ['u', 's', 'p'].includes(key);
      const isCopyShortcut =
        !inEditableField && (e.ctrlKey || e.metaKey) && ['c', 'x', 'a'].includes(key);

      if (isDevToolsShortcut || isSourceOrSaveShortcut || isCopyShortcut) {
        e.preventDefault();
        reportBlockedAction(
          language === 'bn'
            ? BANGLA_WORKFLOW_MESSAGES.copyLocked
            : 'Security Lock — Copy, DevTools, and source saving are restricted to Super-Admin.',
          `Shortcut (${e.key})`
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentUser, isSuperAdmin, language, reportBlockedAction]);

  useEffect(() => {
    document.documentElement.style.setProperty(
      '--brand-accent',
      activeBrand?.accentColor || '#1D4ED8'
    );
  }, [activeBrand?.accentColor]);

  // Hydrate per-user isolated IndexedDB workspace whenever authenticated user switches
  useEffect(() => {
    let mounted = true;
    const scopeUserId = currentUser?.id;

    hydratedForUserIdRef.current = null;
    setIsHydrated(false);
    resetWorkspaceCollections();

    if (!scopeUserId) {
      detectFormatSupport()
        .then((support) => {
          if (mounted) setFormatSupport(support);
        })
        .catch(() => {});
      return () => {
        mounted = false;
      };
    }

    (async () => {
      const support = await detectFormatSupport();
      if (mounted) setFormatSupport(support);

      try {
        const saved = await loadWorkspaceState(scopeUserId, isSuperAdmin);
        if (saved && mounted) {
          if (saved.language) setLanguage(saved.language);
          if (saved.currentRole && isSuperAdmin) setCurrentRole(saved.currentRole);
          if (saved.actorName && isSuperAdmin) setActorName(saved.actorName);
          if (saved.rolePermissions) setRolePermissions(saved.rolePermissions);
          if (saved.customDimensions) setCustomDimensions(saved.customDimensions);
          if (saved.customBackgrounds) setCustomBackgrounds(saved.customBackgrounds);
          if (saved.favoriteTemplateIds) setFavoriteTemplateIds(saved.favoriteTemplateIds);
          if (saved.approvedTemplateIds) setApprovedTemplateIds(saved.approvedTemplateIds);
          if (saved.approvalRecords) setApprovalRecords(saved.approvalRecords);
          if (saved.projects?.length) setProjects(saved.projects);
          if (saved.activeProjectId !== undefined) setActiveProjectId(saved.activeProjectId);
          if (saved.processingHistory) setProcessingHistory(saved.processingHistory);
          if (saved.activityLog) setActivityLog(saved.activityLog);
          if (typeof saved.totalDownloadsCount === 'number') {
            setTotalDownloadsCount(saved.totalDownloadsCount);
          }
          if (typeof saved.syncWebhookUrl === 'string') {
            setSyncWebhookUrl(saved.syncWebhookUrl);
          }
          if (typeof saved.lastSyncAt === 'number' || saved.lastSyncAt === null) {
            setLastSyncAt(saved.lastSyncAt ?? null);
          }
          // Enforce strictly the 12 deduplicated canonical wings in exact order while preserving user logos/watermarks
          const savedBrandMap = new Map<string, BrandProfile>(
            (saved.brands || []).map((sb) => [sb.name.trim().toLowerCase(), sb])
          );
          const sanitizedBrands = INITIAL_BRANDS.map((canonical) => {
            const match = savedBrandMap.get(canonical.name.trim().toLowerCase());
            return match
              ? {
                  ...canonical,
                  logoDataUrl: match.logoDataUrl ?? canonical.logoDataUrl,
                  watermark: match.watermark ?? canonical.watermark,
                }
              : canonical;
          });
          setBrands(sanitizedBrands);
          if (saved.activeBrandId && sanitizedBrands.some((b) => b.id === saved.activeBrandId)) {
            setActiveBrandId(saved.activeBrandId);
          } else {
            setActiveBrandId(sanitizedBrands[0].id);
          }
          if (saved.customTemplates) setCustomTemplates(saved.customTemplates);
          if (saved.activeTemplateId) setActiveTemplateId(saved.activeTemplateId);
          if (saved.config) {
            setConfig({
              ...DEFAULT_PROCESSING_CONFIG,
              ...saved.config,
              enabledPdfPresetIds: saved.config.enabledPdfPresetIds?.length
                ? saved.config.enabledPdfPresetIds
                : DEFAULT_PDF_SUITE_IDS,
              executionMode: saved.config.executionMode || 'pdf-suite',
              exportFolderStructure: saved.config.exportFolderStructure || 'by-platform',
            });
          }
          if (saved.qcRequirements) setQcRequirements(saved.qcRequirements);

          if (saved.items?.length) {
            const largeRestore = saved.items.length > 60;
            const restored: StudioImageItem[] = [];
            for (const raw of saved.items) {
              let thumbUrl = raw.thumbDataUrl || '';
              if (!thumbUrl && !largeRestore) {
                try {
                  const origBlob = await getOriginalBlob(raw.id);
                  if (origBlob) {
                    const info = await inspectAndThumbnailBlob(origBlob, 180);
                    thumbUrl = info.thumbUrl;
                  }
                } catch {
                  thumbUrl = '';
                }
              }
              let previewThumbUrl =
                (raw.processed && 'previewThumbDataUrl' in raw.processed
                  ? raw.processed.previewThumbDataUrl
                  : undefined) || thumbUrl;
              if (raw.processed && !previewThumbUrl && !largeRestore) {
                try {
                  const primaryKey = raw.processedVariants?.[0]?.storageKey || raw.id;
                  const procBlob = await getProcessedBlob(primaryKey);
                  if (procBlob) {
                    const pInfo = await inspectAndThumbnailBlob(procBlob, 180);
                    previewThumbUrl = pInfo.thumbUrl;
                  }
                } catch {
                  previewThumbUrl = thumbUrl;
                }
              }
              restored.push({
                ...raw,
                duplicateApproval:
                  raw.duplicateApproval || (raw.isDuplicate ? 'pending' : 'not-duplicate'),
                thumbUrl,
                status:
                  raw.status === 'processing' || raw.status === 'queued' ? 'idle' : raw.status,
                processed: raw.processed ? { ...raw.processed, previewThumbUrl } : null,
                processedVariants: raw.processedVariants?.map((pv) => ({
                  ...pv,
                  previewThumbUrl,
                })),
              });
            }
            if (mounted) {
              setItems(restored);
              if (restored[0]) setPreviewImageId(restored[0].id);

              // Inspect interrupted / paused checkpoint for automatic recovery
              const cp = loadBatchCheckpoint(scopeUserId);
              if (cp && (cp.status === 'running' || cp.status === 'paused' || cp.status === 'interrupted')) {
                const doneIdSet = new Set(
                  restored
                    .filter((it) => it.status === 'done' && it.processed)
                    .map((it) => it.id)
                );
                const remainingIds = cp.targetIds.filter((id) => !doneIdSet.has(id));
                if (remainingIds.length > 0) {
                  setRecoveredCheckpoint({
                    ...cp,
                    status: 'interrupted',
                    completedIds: cp.targetIds.filter((id) => doneIdSet.has(id)),
                  });
                  setBannerNotice(
                    `Recovered batch checkpoint: ${cp.targetIds.length - remainingIds.length}/${cp.totalCount} finished, ${remainingIds.length} remaining. Use Resume Interrupted Batch to continue without reprocessing finished files.`
                  );
                } else {
                  clearBatchCheckpoint(scopeUserId);
                }
              }
            }
          } else {
            clearBatchCheckpoint(scopeUserId);
          }
        }
      } catch (err) {
        console.warn('Workspace hydration warning:', err);
      } finally {
        if (mounted) {
          hydratedForUserIdRef.current = scopeUserId;
          setIsHydrated(true);
        }
        const est = await getStorageEstimate();
        if (mounted) setStorageInfo(est);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [currentUser?.id, isSuperAdmin, resetWorkspaceCollections]);

  const buildWorkspacePayload = useCallback(
    (itemList: StudioImageItem[]): PersistedWorkspacePayload => ({
      items: itemList.map((it) => ({
        ...it,
        thumbUrl: undefined as never,
        thumbDataUrl: it.thumbUrl.startsWith('data:') ? it.thumbUrl : undefined,
        processed: it.processed
          ? {
              ...it.processed,
              previewThumbUrl: undefined as never,
              previewThumbDataUrl: it.processed.previewThumbUrl?.startsWith('data:')
                ? it.processed.previewThumbUrl
                : undefined,
            }
          : null,
        processedVariants: it.processedVariants?.map((pv) => ({
          ...pv,
          previewThumbUrl: '',
        })),
      })),
      brands,
      activeBrandId,
      customTemplates,
      activeTemplateId,
      config,
      qcRequirements,
      language,
      currentRole,
      actorName,
      rolePermissions,
      customDimensions,
      customBackgrounds,
      favoriteTemplateIds,
      approvedTemplateIds,
      approvalRecords,
      projects,
      activeProjectId,
      processingHistory,
      activityLog,
      totalDownloadsCount,
      syncWebhookUrl,
      lastSyncAt,
      updatedAt: Date.now(),
    }),
    [
      brands,
      activeBrandId,
      customTemplates,
      activeTemplateId,
      config,
      qcRequirements,
      language,
      currentRole,
      actorName,
      rolePermissions,
      customDimensions,
      customBackgrounds,
      favoriteTemplateIds,
      approvedTemplateIds,
      approvalRecords,
      projects,
      activeProjectId,
      processingHistory,
      activityLog,
      totalDownloadsCount,
      syncWebhookUrl,
      lastSyncAt,
    ]
  );

  // Persist synchronous interrupted checkpoint if tab closes or refreshes mid-batch
  useEffect(() => {
    const onBeforeUnload = () => {
      if (activeCheckpointRef.current) {
        saveBatchCheckpoint(
          {
            ...activeCheckpointRef.current,
            status: 'interrupted',
            updatedAt: Date.now(),
          },
          currentUserRef.current?.id
        );
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  // Persist user-scoped workspace metadata to IndexedDB
  useEffect(() => {
    if (
      !isHydrated ||
      !currentUser ||
      hydratedForUserIdRef.current !== currentUser.id ||
      isProcessing ||
      isUploading ||
      isGeneratingBulk
    ) {
      return;
    }
    const scopeId = currentUser.id;
    const timer = setTimeout(async () => {
      try {
        await saveWorkspaceState(buildWorkspacePayload(items), scopeId);
        const est = await getStorageEstimate();
        setStorageInfo(est);
      } catch (err) {
        console.warn('Workspace save failed:', err);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [
    isHydrated,
    currentUser,
    isProcessing,
    isUploading,
    isGeneratingBulk,
    items,
    buildWorkspacePayload,
  ]);

  const ingestFiles = useCallback(
    async (rawFiles: File[]) => {
      if (!permissions.canUpload) {
        setBannerNotice(`Permission denied: Role "${currentRole}" cannot upload files.`);
        return;
      }

      // Expand ZIP archives safely before applying batch limit
      const expandedFiles: File[] = [];
      let zipCount = 0;
      for (const f of rawFiles) {
        const ext = f.name.split('.').pop()?.toLowerCase() || '';
        if (ext === 'zip') {
          try {
            const extracted = await safelyExtractImagesFromZip(f);
            expandedFiles.push(...extracted.files);
            zipCount++;
          } catch {
            expandedFiles.push(f);
          }
        } else {
          expandedFiles.push(f);
        }
      }

      const remainingSlots = MAX_BATCH_IMAGES - items.length;
      if (remainingSlots <= 0) {
        setBannerNotice(`Batch limit of ${MAX_BATCH_IMAGES} files reached.`);
        return;
      }

      const accepted = expandedFiles.slice(0, remainingSlots);
      if (expandedFiles.length > remainingSlots) {
        setBannerNotice(
          `Added ${accepted.length} files (${expandedFiles.length - remainingSlots} skipped because cap is ${MAX_BATCH_IMAGES}).`
        );
      } else if (zipCount > 0) {
        setBannerNotice(`Safely unpacked ${accepted.length} images from ZIP archive(s).`);
      } else {
        setBannerNotice(null);
      }

      setIsUploading(true);
      setUploadProgress({ done: 0, total: accepted.length });

      const existingHashMap = new Map<string, { id: string; fileName: string }>();
      const existingFpMap = new Map<string, { id: string; fileName: string }>();
      items.forEach((i) => {
        existingHashMap.set(i.hashKey, { id: i.id, fileName: i.fileName });
        if (i.contentFingerprint) {
          existingFpMap.set(i.contentFingerprint, { id: i.id, fileName: i.fileName });
        }
      });

      const newItems: StudioImageItem[] = [];
      let pendingOriginals: Array<{ id: string; blob: Blob }> = [];
      const exactDecodeCache = new Map<
        string,
        Awaited<ReturnType<typeof inspectAndThumbnailBlob>>
      >();

      const CHUNK_SIZE = 10;
      for (let start = 0; start < accepted.length; start += CHUNK_SIZE) {
        const slice = accepted.slice(start, start + CHUNK_SIZE);
        const prepared = await Promise.all(
          slice.map(async (rawFile, offset) => {
            const idx = start + offset;
            const origExt = rawFile.name.split('.').pop()?.toLowerCase() || 'unknown';
            const id = `img-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`;
            const hashKey = `${rawFile.name.toLowerCase()}__${rawFile.size}`;

            let file = rawFile;
            let ext = origExt;
            let decodedOverrideNote: { sig: 'PSD' | 'PDF' | 'AI-PDF'; bn: string; en: string; pageCount?: number } | null = null;

            if (origExt === 'psd' || origExt === 'pdf' || origExt === 'ai' || origExt === 'cdr') {
              try {
                const { decodeDocumentToPngFile } = await import('./utils/documentDecoder');
                const decRes = await decodeDocumentToPngFile(rawFile);
                if (decRes.status === 'decoded') {
                  file = decRes.file;
                  ext = 'png';
                  decodedOverrideNote = {
                    sig: decRes.sourceSignature,
                    bn: decRes.noteBn,
                    en: decRes.noteEn,
                    pageCount: decRes.pageCount,
                  };
                } else {
                  return {
                    kind: 'error' as const,
                    id,
                    file: rawFile,
                    ext: origExt,
                    hashKey,
                    inspection: {
                      compatibilityTier: 'unsupported-external' as const,
                      detectedSignature: decRes.signature,
                      extensionMatched: true,
                      fileGroup: 'design' as const,
                      securityNoteBn: decRes.noteBn,
                      securityNoteEn: decRes.noteEn,
                    },
                    errorMessage: language === 'bn' ? decRes.noteBn : decRes.noteEn,
                  };
                }
              } catch (decErr) {
                const rawInspect = await inspectUniversalFile(rawFile);
                return {
                  kind: 'error' as const,
                  id,
                  file: rawFile,
                  ext: origExt,
                  hashKey,
                  inspection: rawInspect,
                  errorMessage:
                    decErr instanceof Error
                      ? decErr.message
                      : language === 'bn'
                      ? rawInspect.securityNoteBn
                      : rawInspect.securityNoteEn,
                };
              }
            }

            const baseInspection = await inspectUniversalFile(file);
            const inspection = decodedOverrideNote
              ? {
                  ...baseInspection,
                  compatibilityTier: 'supported-conversion' as const,
                  detectedSignature: decodedOverrideNote.sig,
                  pageCount: decodedOverrideNote.pageCount,
                  securityNoteBn: decodedOverrideNote.bn,
                  securityNoteEn: decodedOverrideNote.en,
                }
              : baseInspection;

            if (
              inspection.compatibilityTier === 'unsupported-external' ||
              inspection.fileGroup !== 'image'
            ) {
              return {
                kind: 'error' as const,
                id,
                file,
                ext,
                hashKey,
                inspection,
                errorMessage:
                  language === 'bn' ? inspection.securityNoteBn : inspection.securityNoteEn,
              };
            }

            try {
              let shaKey: string | null = null;
              if (file.size <= 4 * 1024 * 1024 && typeof crypto !== 'undefined' && crypto.subtle) {
                const buf = await file.arrayBuffer();
                const digest = await crypto.subtle.digest('SHA-256', buf);
                shaKey = Array.from(new Uint8Array(digest).slice(0, 12))
                  .map((b) => b.toString(16).padStart(2, '0'))
                  .join('');
              }
              let info = shaKey ? exactDecodeCache.get(shaKey) : undefined;
              if (!info) {
                info = await inspectAndThumbnailBlob(file, 180);
                if (shaKey) exactDecodeCache.set(shaKey, info);
              }
              return { kind: 'ok' as const, id, file, ext, hashKey, inspection, info };
            } catch (err) {
              return {
                kind: 'error' as const,
                id,
                file,
                ext,
                hashKey,
                inspection,
                errorMessage: err instanceof Error ? err.message : 'Unable to decode file',
              };
            }
          })
        );

        for (const res of prepared) {
          const hashMatch = existingHashMap.get(res.hashKey);
          if (res.kind === 'ok') {
            pendingOriginals.push({ id: res.id, blob: res.file });
            const fpMatch = existingFpMap.get(res.info.contentFingerprint);
            const matchedSource = hashMatch || fpMatch || null;
            const isDuplicate = Boolean(matchedSource);
            const duplicateReason = hashMatch
              ? `Exact file match (${res.info.width}×${res.info.height})`
              : fpMatch
              ? `Identical ${res.info.width}×${res.info.height} pixels`
              : null;

            if (!hashMatch) existingHashMap.set(res.hashKey, { id: res.id, fileName: res.file.name });
            if (!fpMatch) {
              existingFpMap.set(res.info.contentFingerprint, {
                id: res.id,
                fileName: res.file.name,
              });
            }

            newItems.push({
              id: res.id,
              fileName: res.file.name,
              originalFormat: res.ext,
              mimeType: res.file.type || `image/${res.ext}`,
              fileSize: res.file.size,
              width: res.info.width,
              height: res.info.height,
              aspectRatioLabel: computeAspectRatioLabel(res.info.width, res.info.height),
              hashKey: res.hashKey,
              contentFingerprint: res.info.contentFingerprint,
              isDuplicate,
              duplicateOfId: matchedSource?.id || null,
              duplicateOfFileName: matchedSource?.fileName || null,
              duplicateReason,
              duplicateApproval: isDuplicate ? 'pending' : 'not-duplicate',
              selected: true,
              thumbUrl: res.info.thumbUrl,
              addedAt: Date.now(),
              cropOverride: null,
              filtersOverride: null,
              textOverride: null,
              status: 'idle',
              errorMessage: null,
              processed: null,
              processedVariants: [],
              qc: null,
              manualQcStatus: null,
              manualQcNote: '',
              inspection: res.inspection,
            });
          } else {
            const isDuplicate = Boolean(hashMatch);
            if (!hashMatch) existingHashMap.set(res.hashKey, { id: res.id, fileName: res.file.name });
            newItems.push({
              id: res.id,
              fileName: res.file.name,
              originalFormat: res.ext,
              mimeType: res.file.type || 'unknown',
              fileSize: res.file.size,
              width: 0,
              height: 0,
              aspectRatioLabel: '—',
              hashKey: res.hashKey,
              isDuplicate,
              duplicateOfId: hashMatch?.id || null,
              duplicateOfFileName: hashMatch?.fileName || null,
              duplicateReason: hashMatch ? 'Exact file match' : null,
              duplicateApproval: isDuplicate ? 'pending' : 'not-duplicate',
              selected: false,
              thumbUrl: '',
              addedAt: Date.now(),
              cropOverride: null,
              filtersOverride: null,
              textOverride: null,
              status: 'error',
              errorMessage: res.errorMessage,
              processed: null,
              processedVariants: [],
              qc: null,
              manualQcStatus: null,
              manualQcNote: '',
              inspection: res.inspection,
            });
          }
        }

        const done = Math.min(accepted.length, start + slice.length);
        if (pendingOriginals.length >= 60 || done === accepted.length) {
          if (pendingOriginals.length > 0) {
            await saveOriginalBlobsBatch(pendingOriginals);
            pendingOriginals = [];
          }
          setUploadProgress({ done, total: accepted.length });
          await new Promise((r) => setTimeout(r, 0));
        }
      }

      setItems((prev) => {
        const merged = [...prev, ...newItems];
        if (!previewImageId && merged.find((m) => m.thumbUrl)) {
          setPreviewImageId(merged.find((m) => m.thumbUrl)!.id);
        }
        return merged;
      });
      recordActivity('Upload', `Ingested ${newItems.length} files (${accepted.length} inspected)`);
      setIsUploading(false);
      setUploadProgress(null);
    },
    [items, previewImageId, permissions.canUpload, currentRole, language, recordActivity]
  );

  const handleGenerateTestBatch = async (count: number) => {
    const remaining = MAX_BATCH_IMAGES - items.length;
    const toCreate = Math.min(count, remaining);
    if (toCreate <= 0) {
      setBannerNotice(`Batch already contains ${MAX_BATCH_IMAGES} images.`);
      return;
    }

    setIsUploading(true);
    setUploadProgress({ done: 0, total: toCreate });

    const baseFiles: File[] = [];
    const baseCount = Math.min(5, toCreate);
    for (let b = 0; b < baseCount; b++) {
      baseFiles.push(await generateSyntheticProductFile(b, 1200, 1200, 'image/webp'));
    }

    const generated: File[] = [];
    for (let i = 0; i < toCreate; i++) {
      const templateFile = baseFiles[i % baseFiles.length];
      generated.push(
        new File(
          [templateFile],
          `sample_sku_${String(items.length + i + 1).padStart(4, '0')}.webp`,
          { type: 'image/webp' }
        )
      );
    }

    setIsUploading(false);
    await ingestFiles(generated);
  };

  const waitWhilePaused = useCallback((signal: AbortSignal): Promise<void> => {
    if (!pausedRef.current || signal.aborted) return Promise.resolve();
    return new Promise((resolve) => {
      const done = () => {
        signal.removeEventListener('abort', done);
        resolve();
      };
      resumeResolversRef.current.push(done);
      signal.addEventListener('abort', done, { once: true });
    });
  }, []);

  const handlePauseBatch = useCallback(() => {
    pausedRef.current = true;
    setIsPaused(true);
    setBatchTelemetry((prev) => (prev ? { ...prev, paused: true } : prev));
    if (activeCheckpointRef.current) {
      activeCheckpointRef.current = {
        ...activeCheckpointRef.current,
        status: 'paused',
        updatedAt: Date.now(),
      };
      saveBatchCheckpoint(activeCheckpointRef.current, currentUserRef.current?.id);
    }
    saveWorkspaceState(buildWorkspacePayload(itemsRef.current), currentUserRef.current?.id).catch(() => {});
  }, [buildWorkspacePayload]);

  const handleResumeBatch = useCallback(() => {
    pausedRef.current = false;
    setIsPaused(false);
    setBatchTelemetry((prev) => (prev ? { ...prev, paused: false } : prev));
    if (activeCheckpointRef.current) {
      activeCheckpointRef.current = {
        ...activeCheckpointRef.current,
        status: 'running',
        updatedAt: Date.now(),
      };
      saveBatchCheckpoint(activeCheckpointRef.current, currentUserRef.current?.id);
    }
    const resolvers = resumeResolversRef.current.splice(0, resumeResolversRef.current.length);
    resolvers.forEach((fn) => fn());
  }, []);

  const executeBatchInternal = async (
    candidates: StudioImageItem[],
    effectiveConfig: ProcessingConfig,
    forceReprocess = false,
    targetsOverride?: WorkerTargetSpec[]
  ) => {
    if (candidates.length === 0) {
      setBannerNotice('No eligible files to process.');
      return;
    }

    const configSignature = buildConfigSignature(
      effectiveConfig,
      activeBrand.id,
      effectiveConfig.applyActiveTemplateInBulk ? activeTemplate?.id || null : null
    );

    const eligibleToRun: StudioImageItem[] = [];
    let skippedCount = 0;
    for (const item of candidates) {
      const alreadyDoneMatch =
        effectiveConfig.skipAlreadyProcessed &&
        !forceReprocess &&
        item.status === 'done' &&
        Boolean(item.processed) &&
        Boolean(item.processedVariants?.length) &&
        item.lastConfigSignature === configSignature;
      if (alreadyDoneMatch) {
        skippedCount++;
      } else {
        eligibleToRun.push(item);
      }
    }

    if (eligibleToRun.length === 0) {
      setBannerNotice(
        `All ${skippedCount} selected files are already processed with the current configuration (duplicate reprocessing skipped).`
      );
      return;
    }

    const batchLimit = effectiveConfig.batchSizeLimit || 2000;
    const targets = eligibleToRun.slice(0, batchLimit);
    const deferredCount = Math.max(0, eligibleToRun.length - targets.length);

    const startedAt = Date.now();
    const controller = new AbortController();
    abortRef.current = controller;
    pausedRef.current = false;
    setIsPaused(false);
    setRecoveredCheckpoint(null);
    setIsProcessing(true);
    setProcessProgress({ completed: 0, total: targets.length, succeeded: 0, failed: 0 });

    const categorySummary =
      effectiveConfig.executionMode === 'pdf-suite'
        ? `PDF Suite (${effectiveConfig.enabledPdfPresetIds.length} sizes)`
        : `${effectiveConfig.width}×${effectiveConfig.height}`;

    const initialCheckpoint: BatchRecoveryCheckpoint = {
      runId: `run-${startedAt}`,
      startedAt,
      updatedAt: startedAt,
      status: 'running',
      batchSizeLimit: batchLimit,
      configSignature,
      targetIds: targets.map((t) => t.id),
      completedIds: [],
      failedIds: [],
      totalCount: targets.length,
      categorySummary,
      configSnapshot: effectiveConfig,
    };
    activeCheckpointRef.current = initialCheckpoint;
    saveBatchCheckpoint(initialCheckpoint, currentUserRef.current?.id);

    const targetIds = new Set(targets.map((t) => t.id));
    setItems((prev) =>
      prev.map((it) =>
        targetIds.has(it.id) ? { ...it, status: 'queued', errorMessage: null } : it
      )
    );

    const pendingUpdates = new Map<string, Partial<StudioImageItem>>();
    let flushTimer: ReturnType<typeof setTimeout> | null = null;
    const flushItemUpdates = () => {
      if (flushTimer) {
        clearTimeout(flushTimer);
        flushTimer = null;
      }
      if (pendingUpdates.size === 0) return;
      const snapshot = new Map(pendingUpdates);
      pendingUpdates.clear();
      setItems((prev) => {
        const next = prev.map((it) => {
          const patch = snapshot.get(it.id);
          return patch ? { ...it, ...patch } : it;
        });
        itemsRef.current = next;
        return next;
      });
    };

    let lastStats = { completed: 0, total: targets.length, succeeded: 0, failed: 0 };
    let lastProgressUi = 0;
    let lastSnapshotSavedAt = 0;
    const flushBatchSize = targets.length > 100 ? 50 : 15;
    const flushDelayMs = targets.length > 100 ? 300 : 120;

    let finalTelemetry: BatchTelemetryState = {
      completed: 0,
      total: targets.length,
      succeeded: 0,
      failed: 0,
      skipped: skippedCount,
      currentChunk: 0,
      totalChunks: 1,
      adaptiveChunkSize: Math.min(targets.length, batchLimit),
      adaptiveConcurrency: effectiveConfig.concurrency,
      memoryPressure: 'low',
      heapUsedMB: null,
      heapLimitMB: null,
      peakHeapMB: 0,
      elapsedMs: 0,
      paused: false,
    };

    try {
      finalTelemetry = await processImageBatch({
        items: targets,
        config: effectiveConfig,
        brand: activeBrand,
        template: activeTemplate,
        qcRequirements,
        abortSignal: controller.signal,
        configSignature,
        targetsOverride,
        skippedCount,
        isPaused: () => pausedRef.current,
        waitWhilePaused,
        onItemStart: (id) => {
          if (targets.length <= 25) {
            setItems((prev) =>
              prev.map((it) => (it.id === id ? { ...it, status: 'processing' } : it))
            );
          }
        },
        onItemComplete: (id, update) => {
          if (targets.length <= 25) {
            setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...update } : it)));
            return;
          }
          pendingUpdates.set(id, update);
          if (pendingUpdates.size >= flushBatchSize) {
            flushItemUpdates();
          } else if (!flushTimer) {
            flushTimer = setTimeout(flushItemUpdates, flushDelayMs);
          }
        },
        onChunkComplete: async (chunkSucceededIds, chunkFailedIds, telemetry) => {
          flushItemUpdates();
          if (activeCheckpointRef.current) {
            activeCheckpointRef.current = {
              ...activeCheckpointRef.current,
              status: pausedRef.current ? 'paused' : 'running',
              updatedAt: Date.now(),
              completedIds: Array.from(
                new Set([...activeCheckpointRef.current.completedIds, ...chunkSucceededIds])
              ),
              failedIds: Array.from(
                new Set([...activeCheckpointRef.current.failedIds, ...chunkFailedIds])
              ),
            };
            saveBatchCheckpoint(activeCheckpointRef.current, currentUserRef.current?.id);
          }
          // Snapshot workspace metadata periodically (~10% of batch, min 40 items) so refresh preserves finished outputs without blocking large 1000-2000 runs
          const snapshotInterval = Math.max(40, Math.min(200, Math.round(targets.length / 8)));
          if (
            telemetry.completed - lastSnapshotSavedAt >= snapshotInterval ||
            telemetry.completed === telemetry.total
          ) {
            lastSnapshotSavedAt = telemetry.completed;
            await saveWorkspaceState(buildWorkspacePayload(itemsRef.current), currentUserRef.current?.id).catch(() => {});
          }
        },
        onProgress: (p) => {
          lastStats = p;
          const now = performance.now();
          if (p.completed === p.total || now - lastProgressUi >= 100 || targets.length <= 50) {
            lastProgressUi = now;
            setProcessProgress(p);
          }
        },
        onTelemetry: (t) => {
          setBatchTelemetry(t);
        },
      });
    } finally {
      flushItemUpdates();
      setProcessProgress(lastStats);
      setBatchTelemetry(finalTelemetry);
      setIsProcessing(false);
      setIsPaused(false);
      pausedRef.current = false;
      abortRef.current = null;
      activeCheckpointRef.current = null;
      clearBatchCheckpoint(currentUserRef.current?.id);
    }

    // Persist clean final state immediately after completion
    await saveWorkspaceState(buildWorkspacePayload(itemsRef.current), currentUserRef.current?.id).catch(() => {});

    const est = await getStorageEstimate();
    setStorageInfo(est);

    if (deferredCount > 0 && !controller.signal.aborted) {
      setBannerNotice(
        `Processed batch of ${targets.length} files (${deferredCount} remaining in queue due to batch size limit ${batchLimit}). Click Process again to continue.`
      );
    } else if (skippedCount > 0 && !controller.signal.aborted) {
      setBannerNotice(
        `Batch complete: ${lastStats.succeeded} processed, ${skippedCount} already-completed skipped, ${lastStats.failed} failed.`
      );
    }

    const jobLog: ProcessingJobLog = {
      id: `job-${Date.now()}`,
      startedAt,
      finishedAt: Date.now(),
      projectName:
        projects.find((p) => p.id === activeProjectId)?.name || 'Batch Processing Job',
      categorySummary,
      totalInputs: targets.length,
      generatedOutputs: lastStats.succeeded,
      succeeded: lastStats.succeeded,
      failed: lastStats.failed,
      skipped: skippedCount,
      elapsedMs: finalTelemetry.elapsedMs,
      peakHeapMB: finalTelemetry.peakHeapMB,
      status: controller.signal.aborted
        ? 'Canceled'
        : lastStats.failed > 0
        ? 'Partial'
        : 'Completed',
      actorName,
      actorRole: currentRole,
    };
    setProcessingHistory((prev) => [jobLog, ...prev].slice(0, 100));
    recordActivity(
      'Batch Process',
      `Processed ${lastStats.succeeded}/${targets.length} images (${skippedCount} skipped, peak heap ${finalTelemetry.peakHeapMB} MB)`,
      finalTelemetry.elapsedMs
    );
  };

  const runBatch = async (
    onlyIds?: string[],
    overrideConfig?: ProcessingConfig,
    forceReprocess = false
  ) => {
    const effectiveConfig = overrideConfig || config;
    const candidates = (onlyIds
      ? items.filter((i) => onlyIds.includes(i.id))
      : items.filter((i) => i.duplicateApproval !== 'rejected')
    ).filter((i) => i.inspection?.compatibilityTier !== 'unsupported-external');

    if (candidates.length === 0) {
      setBannerNotice('No eligible image items available to process.');
      return;
    }

    const pendingDups = candidates.filter(
      (i) => i.isDuplicate && i.duplicateApproval === 'pending'
    );
    if (pendingDups.length > 0) {
      setPendingApprovalBatch({
        targetIds: candidates.map((c) => c.id),
        overrideConfig,
        forceReprocess,
      });
      return;
    }

    await executeBatchInternal(candidates, effectiveConfig, forceReprocess);
  };

  const handleResumeRecoveredCheckpoint = async () => {
    if (!recoveredCheckpoint) return;
    const targetSet = new Set(recoveredCheckpoint.targetIds);
    const doneSet = new Set(recoveredCheckpoint.completedIds);
    const remainingItems = items.filter(
      (it) =>
        targetSet.has(it.id) &&
        !doneSet.has(it.id) &&
        !(it.status === 'done' && it.processed && it.lastConfigSignature === recoveredCheckpoint.configSignature)
    );
    const cpConfig = recoveredCheckpoint.configSnapshot || config;
    setRecoveredCheckpoint(null);
    clearBatchCheckpoint(currentUserRef.current?.id);
    if (remainingItems.length === 0) {
      setBannerNotice('All items from the previous checkpoint are already complete.');
      return;
    }
    setActiveTab('upload');
    await executeBatchInternal(remainingItems, cpConfig, false);
  };

  const handleDuplicateModalDecision = async (
    approvedIds: string[],
    rejectedIds: string[]
  ) => {
    if (!pendingApprovalBatch) return;
    const approvedSet = new Set(approvedIds);
    const rejectedSet = new Set(rejectedIds);

    const updatedItems = items.map((it) => {
      if (approvedSet.has(it.id)) return { ...it, duplicateApproval: 'approved' as const };
      if (rejectedSet.has(it.id)) return { ...it, duplicateApproval: 'rejected' as const };
      return it;
    });
    setItems(updatedItems);

    const candidateSet = new Set(pendingApprovalBatch.targetIds);
    const finalTargets = updatedItems.filter(
      (it) => candidateSet.has(it.id) && it.duplicateApproval !== 'rejected'
    );
    const overrideConfig = pendingApprovalBatch.overrideConfig || config;
    const forceReprocess = pendingApprovalBatch.forceReprocess || false;
    setPendingApprovalBatch(null);

    await executeBatchInternal(finalTargets, overrideConfig, forceReprocess);
  };

  const handleCancelBatch = () => {
    pausedRef.current = false;
    setIsPaused(false);
    const resolvers = resumeResolversRef.current.splice(0, resumeResolversRef.current.length);
    resolvers.forEach((fn) => fn());
    abortRef.current?.abort();
    activeCheckpointRef.current = null;
    clearBatchCheckpoint(currentUserRef.current?.id);
    setIsProcessing(false);
    setItems((prev) =>
      prev.map((it) =>
        it.status === 'processing' || it.status === 'queued' ? { ...it, status: 'idle' } : it
      )
    );
  };

  const handleRetryFailed = () => {
    const failedIds = items.filter((i) => i.status === 'error').map((i) => i.id);
    if (failedIds.length > 0) runBatch(failedIds, undefined, true);
  };

  const revokeItemBlobUrls = (it?: StudioImageItem) => {
    if (!it) return;
    if (it.thumbUrl?.startsWith('blob:')) URL.revokeObjectURL(it.thumbUrl);
    if (it.processed?.previewThumbUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(it.processed.previewThumbUrl);
    }
    it.processedVariants?.forEach((pv) => {
      if (pv.previewThumbUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(pv.previewThumbUrl);
      }
    });
  };

  const handleRemoveItem = async (id: string) => {
    if (!isSuperAdmin) {
      reportBlockedAction(BANGLA_WORKFLOW_MESSAGES.deleteLocked, `Delete Item ${id}`);
      return;
    }
    const target = items.find((i) => i.id === id);
    revokeItemBlobUrls(target);
    const variantKeys = target?.processedVariants?.map((v) => v.storageKey) || [];
    setItems((prev) => prev.filter((i) => i.id !== id));
    await Promise.all([
      deleteOriginalBlob(id),
      deleteProcessedVariantsForItem(id, variantKeys),
    ]);
  };

  const handleRenameItem = (id: string, newName: string) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, fileName: newName } : it)));
  };

  const handleReplaceItemFile = async (id: string, file: File) => {
    const oldItem = items.find((i) => i.id === id);
    if (oldItem?.thumbUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(oldItem.thumbUrl);
    }
    const info = await inspectAndThumbnailBlob(file, 180);
    await saveOriginalBlobsBatch([{ id, blob: file }]);
    setItems((prev) =>
      prev.map((it) =>
        it.id === id
          ? {
              ...it,
              fileName: file.name,
              fileSize: file.size,
              width: info.width,
              height: info.height,
              thumbUrl: info.thumbUrl,
              status: 'idle',
              errorMessage: null,
            }
          : it
      )
    );
  };

  const handleRemoveDuplicates = async () => {
    if (!isSuperAdmin) {
      reportBlockedAction(BANGLA_WORKFLOW_MESSAGES.deleteLocked, 'Delete Duplicates');
      return;
    }
    const dups = items.filter((i) => i.isDuplicate);
    dups.forEach(revokeItemBlobUrls);
    setItems((prev) => prev.filter((i) => !i.isDuplicate));
    await Promise.all(
      dups.flatMap((d) => [
        deleteOriginalBlob(d.id),
        deleteProcessedVariantsForItem(
          d.id,
          d.processedVariants?.map((v) => v.storageKey) || []
        ),
      ])
    );
  };

  const handleApproveDuplicateInline = (id: string, decision: 'approved' | 'rejected') => {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, duplicateApproval: decision } : it))
    );
  };

  const handleClearAll = async () => {
    if (!isSuperAdmin) {
      reportBlockedAction(BANGLA_WORKFLOW_MESSAGES.deleteLocked, 'Clear All Batch');
      return;
    }
    items.forEach((it) => {
      if (it.thumbUrl.startsWith('blob:')) URL.revokeObjectURL(it.thumbUrl);
      if (it.processed?.previewThumbUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(it.processed.previewThumbUrl);
      }
      it.processedVariants?.forEach((pv) => {
        if (pv.previewThumbUrl?.startsWith('blob:')) {
          URL.revokeObjectURL(pv.previewThumbUrl);
        }
      });
    });
    setItems([]);
    setPreviewImageId(null);
    setProcessProgress(null);
    setBatchTelemetry(null);
    setRecoveredCheckpoint(null);
    clearBatchCheckpoint(currentUserRef.current?.id);
    await clearAllStudioData();
    const est = await getStorageEstimate();
    setStorageInfo(est);
  };

  const handleDuplicateTemplate = useCallback(
    (tpl: DesignTemplate): DesignTemplate => {
      if (
        !isSuperAdmin &&
        !currentUserRef.current?.clickPermissions.action_duplicate_project_tpl
      ) {
        setPrefillAccessRequest({
          wing: 'studio',
          permissionKey: 'action_duplicate_project_tpl',
          targetLabel: 'Copy / Duplicate Project & Templates',
        });
        setBannerNotice(
          language === 'bn'
            ? 'লকড — শুধুমাত্র অ্যাডমিন বা অনুমোদিত কর্মী ডিজাইন ও টেমপ্লেট কপি করতে পারেন। এক্সেসের জন্য রিকোয়েস্ট পাঠান।'
            : 'Locked — Duplicate/Copy permission required. Request access via My Account.'
        );
        if (currentUserRef.current) {
          void sendClickAuditEvent({
            pageTab: activeTabRef.current,
            actionType: 'ACCESS_BLOCKED',
            targetLabel: tpl.name,
            details: 'Blocked template duplicate attempt without action_duplicate_project_tpl permission',
          });
        }
        return tpl;
      }
      const dup: DesignTemplate = {
        ...JSON.parse(JSON.stringify(tpl)),
        id: `tpl-dup-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        name: `${tpl.name} (Copy)`,
        isCustom: true,
      };
      setCustomTemplates((prev) => [dup, ...prev]);
      setActiveTemplateId(dup.id);
      recordActivity('Template Duplicate', `Cloned "${tpl.name}" -> "${dup.name}"`);
      return dup;
    },
    [isSuperAdmin, language, recordActivity]
  );

  const handleUpdateTemplate = (updated: DesignTemplate) => {
    if (updated.isCustom) {
      setCustomTemplates((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } else {
      handleDuplicateTemplate(updated);
    }
  };

  const handleSaveAsNewTemplate = (
    name: string,
    category: TemplateCategory,
    layers: DesignLayer[]
  ) => {
    const id = `tpl-custom-${Date.now()}`;
    const newTpl: DesignTemplate = {
      id,
      name,
      category,
      wing: activeTemplate.wing || 'website',
      recommendedPlatform: config.platform,
      baseWidth: config.width,
      baseHeight: config.height,
      isCustom: true,
      brandId: activeBrand.id,
      layers: JSON.parse(JSON.stringify(layers)),
    };
    setCustomTemplates((prev) => [newTpl, ...prev]);
    setActiveTemplateId(id);
    recordActivity('Design Create', `Saved reusable template "${name}"`);
    setBannerNotice(`Saved reusable template "${name}".`);
  };

  const handleSubmitTemplateForApproval = (tpl: DesignTemplate) => {
    if (!permissions.canSubmitApproval) {
      setBannerNotice(`Role "${currentRole}" cannot submit designs for approval.`);
      return;
    }
    const rec: DesignApprovalRecord = {
      id: `appr-${Date.now()}`,
      title: `${tpl.name} (${config.width}×${config.height})`,
      sourceTemplateId: tpl.id,
      sourceTemplateName: tpl.name,
      category: tpl.category,
      wing: tpl.wing || 'website',
      deviceType: tpl.deviceType || 'Desktop',
      width: config.width,
      height: config.height,
      status: 'Submitted',
      createdBy: actorName,
      createdByRole: currentRole,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      layers: JSON.parse(JSON.stringify(tpl.layers)),
      versions: [
        {
          version: 1,
          savedAt: Date.now(),
          authorRole: currentRole,
          note: 'Submitted duplicate design for approval review',
          width: config.width,
          height: config.height,
          layers: JSON.parse(JSON.stringify(tpl.layers)),
        },
      ],
      comments: [
        {
          id: `c-${Date.now()}`,
          author: actorName,
          role: currentRole,
          action: 'Submitted',
          comment: 'Submitted for QA & branding approval.',
          timestamp: Date.now(),
        },
      ],
    };
    setApprovalRecords((prev) => [rec, ...prev]);
    recordActivity('Submit Approval', `Submitted "${rec.title}" for approval`);
    setBannerNotice(`Submitted "${rec.title}" to Approval Management.`);
  };

  // Real Bulk Design Generator Engine rendering actual multi-category / responsive canvases into IndexedDB
  const handleGenerateBulkDesigns = async (params: {
    categories: BulkCategorySelection[];
    variationDevices: DeviceTargetType[];
    variationCap: number;
    useVariationMatrix: boolean;
    colorComboIndices: number[];
    sourceItemIds: string[];
  }) => {
    // 1. Run Pre-Action Guardrail Hook
    const totalExpected = params.categories.reduce((acc, c) => acc + (c.quantity || 1), 0);
    const preCheck = studioHooksEngine.runPreBatchCheck(totalExpected);
    if (!preCheck.allowed) {
      alert(preCheck.reason);
      return;
    }

    setIsGeneratingBulk(true);
    const startedAt = Date.now();
    try {
      let logoBitmap: HTMLImageElement | null = null;
      if (activeBrand.logoDataUrl) {
        const b = await fetch(activeBrand.logoDataUrl).then((r) => r.blob());
        logoBitmap = await blobToImageElement(b);
      }

      const uploadedImgs: Array<{ name: string; img: HTMLImageElement }> = [];
      for (const sid of params.sourceItemIds.slice(0, 10)) {
        const blob = await getOriginalBlob(sid);
        if (blob) {
          const itemName = items.find((i) => i.id === sid)?.fileName || sid;
          uploadedImgs.push({ name: itemName, img: await blobToImageElement(blob) });
        }
      }

      interface RenderSpec {
        category: string;
        wing: StudioWing;
        width: number;
        height: number;
        device: DeviceTargetType;
        template: DesignTemplate;
        headline?: string;
      }

      const specs: RenderSpec[] = [];
      if (!params.useVariationMatrix) {
        for (const cat of params.categories) {
          const baseTpl = allTemplates.find((t) => t.id === cat.templateId) || activeTemplate;
          const bg = allBackgrounds.find((b) => b.id === cat.backgroundId) || null;
          let styledTpl = bg ? applyBackgroundToTemplate(baseTpl, bg) : baseTpl;
          styledTpl = {
            ...styledTpl,
            layers: recomposeLayersForTarget(styledTpl.layers, cat.width, cat.height),
          };
          for (let q = 0; q < cat.quantity; q++) {
            const dev =
              cat.width < cat.height
                ? 'Mobile Portrait'
                : cat.width === cat.height
                ? 'Square'
                : 'Desktop';
            specs.push({
              category: cat.category,
              wing: cat.wing,
              width: cat.width,
              height: cat.height,
              device: dev,
              template: styledTpl,
              headline: cat.headlineOverride,
            });
          }
        }
      } else {
        const selTpls =
          selectedTemplateIds.length > 0
            ? allTemplates.filter((t) => selectedTemplateIds.includes(t.id))
            : [activeTemplate];
        const selBgs =
          selectedBackgroundIds.length > 0
            ? allBackgrounds.filter((b) => selectedBackgroundIds.includes(b.id))
            : [allBackgrounds[0]];

        outer: for (const tpl of selTpls) {
          for (const bg of selBgs) {
            for (const dev of params.variationDevices) {
              const targetSpec =
                RESPONSIVE_DEVICE_TARGETS.find((d) => d.device === dev) ||
                RESPONSIVE_DEVICE_TARGETS[0];
              const styledTpl = applyBackgroundToTemplate(tpl, bg);
              specs.push({
                category: tpl.category,
                wing: tpl.wing || 'website',
                width: targetSpec.width,
                height: targetSpec.height,
                device: dev,
                template: {
                  ...styledTpl,
                  layers: recomposeLayersForTarget(
                    styledTpl.layers,
                    targetSpec.width,
                    targetSpec.height
                  ),
                },
              });
              if (specs.length >= params.variationCap) break outer;
            }
          }
        }
      }

      const newGeneratedItems: StudioImageItem[] = [];
      const origBatch: Array<{ id: string; blob: Blob }> = [];
      const procBatch: Array<{ id: string; blob: Blob }> = [];
      const mime = getMimeForFormat(config.format === 'avif' ? 'webp' : config.format);
      const ext = config.format === 'avif' ? 'webp' : config.format;

      for (let i = 0; i < specs.length; i++) {
        const sp = specs[i];
        const canvas = document.createElement('canvas');
        canvas.width = sp.width;
        canvas.height = sp.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;

        const srcObj = uploadedImgs[i % Math.max(1, uploadedImgs.length)];
        const productBitmap: CanvasImageSource =
          srcObj?.img || makePlaceholderCanvas(sp.category, activeBrand.accentColor);

        const textOverrides: Record<string, string> = {};
        if (sp.headline) {
          const headLayer = sp.template.layers.find((l) => l.id.includes('headline'));
          if (headLayer) textOverrides[headLayer.id] = `${sp.headline} #${i + 1}`;
        }

        composeStudioScene({
          ctx,
          canvasW: sp.width,
          canvasH: sp.height,
          productBitmap,
          logoBitmap,
          bgImageBitmaps: {},
          template: sp.template,
          brand: activeBrand,
          fitMode: 'fit-inside',
          alignment: 'center',
          padding: 0,
          backgroundFillColor: '#FFFFFF',
          transparentBackground: false,
          filters: config.filters,
          textOverrides,
          applyWatermark: Boolean(activeBrand.logoDataUrl && activeBrand.watermark.enabled),
          protectProductCenterZone: true,
        });

        const blob = await canvasToBlobPromise(canvas, mime, config.quality);
        const info = await inspectAndThumbnailBlob(blob, 160);
        const itemId = `gen-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`;
        const safeCat = sp.category.replace(/[^a-zA-Z0-9]+/g, '_');
        const outFileName = `${activeBrand.name.replace(/\s+/g, '')}_${safeCat}_${sp.width}x${sp.height}_${String(
          i + 1
        ).padStart(3, '0')}.${ext}`;

        const sampleCanvas = document.createElement('canvas');
        sampleCanvas.width = 160;
        sampleCanvas.height = Math.max(40, Math.round((160 * sp.height) / sp.width));
        const sCtx = sampleCanvas.getContext('2d');
        sCtx?.drawImage(canvas, 0, 0, sampleCanvas.width, sampleCanvas.height);
        const sampleData =
          sCtx?.getImageData(0, 0, sampleCanvas.width, sampleCanvas.height).data ||
          new Uint8ClampedArray(160 * 160 * 4);

        const qc = evaluateImageQC(
          {
            sourceWidth: sp.width,
            sourceHeight: sp.height,
            outputWidth: sp.width,
            outputHeight: sp.height,
            outputFormat: ext,
            fileSizeBytes: blob.size,
            qualityUsed: config.quality,
            fitMode: config.fitMode,
            detectedInputProfile: 'Generated sRGB Canvas',
            srgbOutput: true,
            samplePixels: sampleData,
            sampleWidth: sampleCanvas.width,
            sampleHeight: sampleCanvas.height,
            hasTemplateOverlays: true,
            protectCenterZone: true,
          },
          {
            ...qcRequirements,
            minWidth: Math.min(sp.width, qcRequirements.minWidth),
            minHeight: Math.min(sp.height, qcRequirements.minHeight),
            requiredRatio: computeAspectRatioLabel(sp.width, sp.height),
          }
        );

        canvas.width = 0;
        canvas.height = 0;
        origBatch.push({ id: itemId, blob });
        procBatch.push({ id: itemId, blob });

        newGeneratedItems.push({
          id: itemId,
          fileName: outFileName,
          originalFormat: ext,
          mimeType: mime,
          fileSize: blob.size,
          width: sp.width,
          height: sp.height,
          aspectRatioLabel: computeAspectRatioLabel(sp.width, sp.height),
          hashKey: `${outFileName}__${blob.size}`,
          isDuplicate: false,
          duplicateApproval: 'not-duplicate',
          selected: true,
          thumbUrl: info.thumbUrl,
          addedAt: Date.now(),
          cropOverride: null,
          filtersOverride: null,
          textOverride: null,
          status: 'done',
          errorMessage: null,
          processed: {
            outputFileName: outFileName,
            width: sp.width,
            height: sp.height,
            ratioLabel: computeAspectRatioLabel(sp.width, sp.height),
            format: ext,
            fileSize: blob.size,
            qualityUsed: config.quality,
            platformFolder: sp.wing === 'social' ? 'FACEBOOK' : 'WEBSITE',
            brandId: activeBrand.id,
            durationMs: 25,
            previewThumbUrl: info.thumbUrl,
            templateId: sp.template.id,
            categoryName: sp.category,
            deviceType: sp.device,
            projectId: activeProjectId || undefined,
          },
          processedVariants: [
            {
              presetId: sp.template.id,
              presetName: `${sp.category} (${sp.device})`,
              outputFileName: outFileName,
              width: sp.width,
              height: sp.height,
              ratioLabel: computeAspectRatioLabel(sp.width, sp.height),
              format: ext,
              fileSize: blob.size,
              qualityUsed: config.quality,
              platformFolder: sp.wing === 'social' ? 'FACEBOOK' : 'WEBSITE',
              brandId: activeBrand.id,
              durationMs: 25,
              previewThumbUrl: info.thumbUrl,
              templateId: sp.template.id,
              categoryName: sp.category,
              deviceType: sp.device,
              projectId: activeProjectId || undefined,
              storageKey: itemId,
              qc,
              manualQcStatus: null,
            },
          ],
          qc,
          manualQcStatus: null,
          manualQcNote: '',
        });

        if (i % 5 === 0) await new Promise((r) => setTimeout(r, 0));
      }

      if (origBatch.length > 0) {
        await Promise.all([
          saveOriginalBlobsBatch(origBatch),
          saveProcessedBlobsBatch(procBatch),
        ]);
      }

      setItems((prev) => [...newGeneratedItems, ...prev]);
      const finishedAt = Date.now();
      setProcessingHistory((prev) => [
        {
          id: `bulkgen-${finishedAt}`,
          startedAt,
          finishedAt,
          projectName: 'Bulk Design Generation Run',
          categorySummary: `${newGeneratedItems.length} designs across selected categories`,
          totalInputs: Math.max(1, uploadedImgs.length),
          generatedOutputs: newGeneratedItems.length,
          succeeded: newGeneratedItems.length,
          failed: 0,
          status: 'Completed',
          actorName,
          actorRole: currentRole,
        },
        ...prev,
      ]);
      recordActivity(
        'Batch Process',
        `Generated ${newGeneratedItems.length} bulk designs ready for export`,
        finishedAt - startedAt
      );
      // 2. Run Post-Action Cleanup, Audio Chime & Browser Notification Hook
      studioHooksEngine.runPostBatchHook('Bulk Design Generation', newGeneratedItems.length);
      setBannerNotice(
        `Generated ${newGeneratedItems.length} bulk designs! Ready in Download Center.`
      );
      setActiveTab('export');
    } finally {
      setIsGeneratingBulk(false);
    }
  };

  const handleGenerateMultiPlatformDesigns = async () => {
    const targets = resolveMultiPlatformTargets(multiPlatformConfig);
    if (targets.length === 0) {
      setBannerNotice(
        language === 'bn'
          ? 'অন্তত একটি প্ল্যাটফর্ম (Facebook, Instagram, Google, YouTube ইত্যাদি) নির্বাচন করুন।'
          : 'Select at least one platform to generate designs.'
      );
      return;
    }

    if (items.length > 0) {
      const selected = items.filter((i) => i.selected && i.inspection?.compatibilityTier !== 'unsupported-external');
      const runItems =
        selected.length > 0
          ? selected
          : items.filter((i) => i.inspection?.compatibilityTier !== 'unsupported-external');
      if (runItems.length > 0) {
        await executeBatchInternal(
          runItems,
          { ...config, executionMode: 'pdf-suite' },
          true,
          targets
        );
        setBannerNotice(
          language === 'bn'
            ? `${targets.length}টি প্ল্যাটফর্ম (${multiPlatformConfig.customizeMode ? 'কাস্টমাইজড' : 'অটো স্ট্যান্ডার্ড'}) অনুযায়ী ডিজাইন প্রস্তুত হয়েছে।`
            : `Generated ${targets.length} platform outputs (${multiPlatformConfig.customizeMode ? 'Custom' : 'Auto Standard'}).`
        );
        setActiveTab('export');
        return;
      }
    }

    // Generate template-backed multi-platform canvases directly when no source images uploaded yet
    setIsGeneratingBulk(true);
    const startedAt = Date.now();
    try {
      let logoBitmap: HTMLImageElement | null = null;
      if (activeBrand.logoDataUrl) {
        const b = await fetch(activeBrand.logoDataUrl).then((r) => r.blob());
        logoBitmap = await blobToImageElement(b);
      }

      const newItems: StudioImageItem[] = [];
      const origBatch: Array<{ id: string; blob: Blob }> = [];
      const procBatch: Array<{ id: string; blob: Blob }> = [];

      for (let i = 0; i < targets.length; i++) {
        const sp = targets[i];
        const canvas = document.createElement('canvas');
        canvas.width = sp.width;
        canvas.height = sp.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;

        const baseTpl = activeTemplate;
        const styledTpl: DesignTemplate = {
          ...baseTpl,
          layers: recomposeLayersForTarget(baseTpl.layers, sp.width, sp.height),
        };
        const productCanvas = makePlaceholderCanvas(sp.presetName, activeBrand.accentColor);
        const productBitmap =
          typeof createImageBitmap === 'function'
            ? await createImageBitmap(productCanvas)
            : await blobToImageElement(
                await canvasToBlobPromise(productCanvas, 'image/png', 90)
              );
        const effFilters = sp.filters || config.filters;

        composeStudioScene({
          ctx,
          canvasW: sp.width,
          canvasH: sp.height,
          productBitmap,
          logoBitmap,
          bgImageBitmaps: {},
          template: styledTpl,
          brand: activeBrand,
          fitMode: 'fit-inside',
          alignment: 'center',
          padding: 0,
          backgroundFillColor: '#FFFFFF',
          transparentBackground: false,
          filters: effFilters,
          textOverrides: {},
          applyWatermark: Boolean(activeBrand.logoDataUrl && activeBrand.watermark.enabled),
          protectProductCenterZone: true,
        });

        const rawFmt = sp.format || config.format;
        const outFmt: 'jpg' | 'jpeg' | 'png' | 'webp' =
          rawFmt === 'avif' ? 'webp' : rawFmt;
        const mime = getMimeForFormat(outFmt);
        const blob = await canvasToBlobPromise(canvas, mime, config.quality);
        const info = await inspectAndThumbnailBlob(blob, 160);
        const itemId = `mp-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`;
        const safeName = sp.presetName.replace(/[^a-zA-Z0-9]+/g, '_');
        const outFileName = `${activeBrand.name.replace(/\s+/g, '')}_${safeName}_${sp.width}x${sp.height}.${outFmt}`;

        const sampleCanvas = document.createElement('canvas');
        sampleCanvas.width = 160;
        sampleCanvas.height = Math.max(40, Math.round((160 * sp.height) / sp.width));
        const sCtx = sampleCanvas.getContext('2d');
        sCtx?.drawImage(canvas, 0, 0, sampleCanvas.width, sampleCanvas.height);
        const sampleData =
          sCtx?.getImageData(0, 0, sampleCanvas.width, sampleCanvas.height).data ||
          new Uint8ClampedArray(160 * 160 * 4);

        const qc = evaluateImageQC(
          {
            sourceWidth: sp.width,
            sourceHeight: sp.height,
            outputWidth: sp.width,
            outputHeight: sp.height,
            outputFormat: outFmt,
            fileSizeBytes: blob.size,
            qualityUsed: config.quality,
            fitMode: config.fitMode,
            detectedInputProfile: 'Generated sRGB Canvas',
            srgbOutput: true,
            samplePixels: sampleData,
            sampleWidth: sampleCanvas.width,
            sampleHeight: sampleCanvas.height,
            hasTemplateOverlays: true,
            protectCenterZone: true,
          },
          {
            ...qcRequirements,
            minWidth: Math.min(sp.width, qcRequirements.minWidth),
            minHeight: Math.min(sp.height, qcRequirements.minHeight),
            requiredRatio: sp.ratioLabel,
          }
        );

        canvas.width = 0;
        canvas.height = 0;
        origBatch.push({ id: itemId, blob });
        procBatch.push({ id: itemId, blob });

        newItems.push({
          id: itemId,
          fileName: outFileName,
          originalFormat: outFmt,
          mimeType: mime,
          fileSize: blob.size,
          width: sp.width,
          height: sp.height,
          aspectRatioLabel: sp.ratioLabel,
          hashKey: `${outFileName}__${blob.size}`,
          isDuplicate: false,
          duplicateApproval: 'not-duplicate',
          selected: true,
          thumbUrl: info.thumbUrl,
          addedAt: Date.now(),
          cropOverride: null,
          filtersOverride: null,
          textOverride: null,
          status: 'done',
          errorMessage: null,
          processed: {
            outputFileName: outFileName,
            width: sp.width,
            height: sp.height,
            ratioLabel: sp.ratioLabel,
            format: outFmt,
            fileSize: blob.size,
            qualityUsed: config.quality,
            platformFolder: sp.platform,
            brandId: activeBrand.id,
            durationMs: 25,
            previewThumbUrl: info.thumbUrl,
            templateId: baseTpl.id,
            categoryName: sp.presetName,
            deviceType: sp.width < sp.height ? 'Mobile Portrait' : sp.width === sp.height ? 'Square' : 'Desktop',
            projectId: activeProjectId || undefined,
          },
          processedVariants: [
            {
              presetId: sp.presetId,
              presetName: sp.presetName,
              outputFileName: outFileName,
              width: sp.width,
              height: sp.height,
              ratioLabel: sp.ratioLabel,
              format: outFmt,
              fileSize: blob.size,
              qualityUsed: config.quality,
              platformFolder: sp.platform,
              brandId: activeBrand.id,
              durationMs: 25,
              previewThumbUrl: info.thumbUrl,
              templateId: baseTpl.id,
              categoryName: sp.presetName,
              deviceType: sp.width < sp.height ? 'Mobile Portrait' : sp.width === sp.height ? 'Square' : 'Desktop',
              projectId: activeProjectId || undefined,
              storageKey: itemId,
              qc,
              manualQcStatus: null,
            },
          ],
          qc,
          manualQcStatus: null,
          manualQcNote: '',
        });
      }

      if (origBatch.length > 0) {
        await Promise.all([saveOriginalBlobsBatch(origBatch), saveProcessedBlobsBatch(procBatch)]);
      }
      setItems((prev) => [...newItems, ...prev]);
      const finishedAt = Date.now();
      recordActivity(
        'Batch Process',
        `Multi-Platform Publish generated ${newItems.length} platform variants`,
        finishedAt - startedAt
      );
      setBannerNotice(
        language === 'bn'
          ? `${newItems.length}টি প্ল্যাটফর্মের জন্য ডিজাইন তৈরি সম্পন্ন (ডাউনলোড সেন্টারে প্রস্তুত)।`
          : `Generated ${newItems.length} platform-standard designs ready in Download Center.`
      );
      setActiveTab('export');
    } finally {
      setIsGeneratingBulk(false);
    }
  };

  const renderWingBar = (wingId: string, labelBn: string, labelEn: string) => {
    const tabKey = activeTab;
    const ws = wingWorkStates[wingId] || { dirty: false, lastSavedAt: null, filter: 'ALL' as WingStatusFilterChip };
    const permKey = TAB_TO_CLICK_PERM[tabKey] || null;
    const hasPendingReq = myAccessRequests.some(
      (r) => r.status === 'pending' && (r.requestedWing === tabKey || (permKey && r.permissionKey === permKey))
    );
    const isTabWritable = hasTabWriteAccess(tabKey);
    const isTabRunning =
      (isProcessing || isGeneratingBulk || isUploading) &&
      (tabKey === 'upload' || tabKey === 'bulk-generator' || tabKey === 'qc' || tabKey === 'studio' || tabKey.endsWith('-studio'));

    return (
      <WingActionNotificationBar
        language={language}
        wingId={wingId}
        wingLabelBn={labelBn}
        wingLabelEn={labelEn}
        isSuperAdmin={isSuperAdmin}
        hasAccess={isTabWritable}
        hasPendingRequest={hasPendingReq}
        isDirty={ws.dirty}
        isDownloading={tabKey === 'export' && isExportDownloading}
        isRunning={isTabRunning}
        activeFilter={ws.filter}
        permissionKey={permKey}
        lastSavedAt={ws.lastSavedAt}
        onFilterChange={(chip) =>
          setWingWorkStates((prev) => ({
            ...prev,
            [wingId]: { ...(prev[wingId] || { dirty: false, lastSavedAt: null }), filter: chip },
          }))
        }
        onSave={() => {
          setWingWorkStates((prev) => ({
            ...prev,
            [wingId]: { ...(prev[wingId] || { filter: 'ALL' }), dirty: false, lastSavedAt: Date.now() },
          }));
          setBannerNotice(`${labelBn}: ${BANGLA_WORKFLOW_MESSAGES.savedOk}`);
        }}
        onEdit={() => {
          setWingWorkStates((prev) => ({
            ...prev,
            [wingId]: { ...(prev[wingId] || { filter: 'ALL', lastSavedAt: null }), dirty: true },
          }));
        }}
        onMarkNotSaved={() => {
          setWingWorkStates((prev) => ({
            ...prev,
            [wingId]: { ...(prev[wingId] || { filter: 'ALL', lastSavedAt: null }), dirty: true },
          }));
          setBannerNotice(`${labelBn}: ${BANGLA_WORKFLOW_MESSAGES.notSavedWarn}`);
        }}
        onRequestAccess={(w, pKey, targetLabel) => {
          setPrefillAccessRequest({
            wing: w,
            permissionKey: pKey || null,
            targetLabel: targetLabel || labelBn,
          });
          setShowAccountModal(true);
        }}
      />
    );
  };

  const renderTaskAiStrip = (tab: NavigationTab, taskTitleBn: string, taskTitleEn: string) => (
    <TaskAiToolsStrip
      language={language}
      activeTab={tab}
      taskTitleBn={taskTitleBn}
      taskTitleEn={taskTitleEn}
      currentUser={currentUser}
      onUserUpdated={(updated) => setCurrentUser(updated)}
      onOpenFullHub={() => navigateToTab('ai-tools', `Open AI Hub from ${tab}`)}
    />
  );

  const currentTabTitle = NAV_LABELS[activeTab]
    ? t(language, NAV_LABELS[activeTab])
    : 'Dashboard Overview';
  const activeWingTheme = getTabWingTheme(activeTab);

  const navGroups: Array<NavGroupItem['group']> = [
    'Overview',
    'Creative Wings',
    'Assets & Engine',
    'Production',
    'Operations',
  ];

  const handleRefreshApprovalStatus = async () => {
    setCheckingApprovalStatus(true);
    try {
      const boot = await bootstrapAuthState({
        skipOfflineFallback: true,
        timeoutMs: 4500,
        portalMode,
      });
      if (boot.authenticatedUser) {
        setCurrentUser(boot.authenticatedUser);
        setActorName(boot.authenticatedUser.displayName);
        setCurrentRole(boot.authenticatedUser.role);
        setEnabledTools(boot.enabledTools);
        setCustomFilters(boot.customFilters || []);
        setAccessFilters(boot.accessFilters || []);
      }
    } finally {
      setCheckingApprovalStatus(false);
    }
  };

  const handleSignOut = async () => {
    hydratedForUserIdRef.current = null;
    setShowAccountModal(false);
    setCurrentUser(null);
    setAccessFilters([]);
    resetWorkspaceCollections();
    await logoutAuth();
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-5 shadow-sm text-center space-y-3 max-w-sm w-full">
          <div className="text-xs font-medium text-slate-700">
            {language === 'bn'
              ? 'AlluraVentures Global সেশন যাচাই হচ্ছে…'
              : 'Loading AlluraVentures Global…'}
          </div>
          <button
            type="button"
            onClick={() => setAuthReady(true)}
            className="inline-flex items-center justify-center px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 whitespace-nowrap"
          >
            {language === 'bn' ? 'সরাসরি Sign-In খুলুন' : 'Open Sign-In Portal'}
          </button>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <AuthLoginGate
        language={language}
        onChangeLanguage={setLanguage}
        adminConfigured={adminConfigured}
        portalMode={portalMode}
        onSwitchPortal={handleSwitchPortal}
        initialEmail={initialInvite.invitedEmail}
        invitedWing={initialInvite.invitedWing}
        themeMode={themeMode}
        onToggleTheme={() => setThemeMode((m) => (m === 'night' ? 'day' : 'night'))}
        onAuthenticated={({ user, enabledTools: tools, customFilters: filters, accessFilters: nextAccessFilters }) => {
          setAdminConfigured(true);
          setAdminInboxEmail(isSuperAdminAccount(user) ? ADMIN_RELAY_INBOX_EMAIL : '');
          setCurrentUser(user);
          setActorName(user.displayName);
          setCurrentRole(user.role);
          setEnabledTools(tools);
          setCustomFilters(filters || []);
          setAccessFilters(nextAccessFilters || []);
        }}
      />
    );
  }

  if (!isSuperAdminAccount(currentUser) && currentUser.status !== 'active') {
    return (
      <PendingApprovalGate
        language={language}
        onChangeLanguage={setLanguage}
        currentUser={currentUser}
        onRefreshStatus={handleRefreshApprovalStatus}
        onSignOut={handleSignOut}
        checkingStatus={checkingApprovalStatus}
      />
    );
  }

  return (
    <div
      className={`min-h-screen ${
        themeMode === 'night' ? 'bg-[#0B132B] text-slate-100' : 'bg-slate-50 text-slate-900'
      } flex ${
        !isSuperAdmin ? 'select-none [&_input]:select-text [&_textarea]:select-text' : ''
      }`}
      onDragStart={(e) => {
        if (isSuperAdmin) return;
        const target = e.target as HTMLElement | null;
        if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
        e.preventDefault();
      }}
      onCopy={(e) => {
        if (isSuperAdmin) return;
        const target = e.target as HTMLElement | null;
        if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
        e.preventDefault();
        reportBlockedAction(BANGLA_WORKFLOW_MESSAGES.copyLocked, 'Clipboard Copy');
      }}
      onCut={(e) => {
        if (isSuperAdmin) return;
        const target = e.target as HTMLElement | null;
        if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
        e.preventDefault();
        reportBlockedAction(BANGLA_WORKFLOW_MESSAGES.copyLocked, 'Clipboard Cut');
      }}
      onContextMenu={(e) => {
        if (isSuperAdmin) return;
        const target = e.target as HTMLElement | null;
        if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
        e.preventDefault();
        reportBlockedAction(BANGLA_WORKFLOW_MESSAGES.copyLocked, 'Context Menu');
      }}
    >
      {/* Desktop Sidebar Navigation */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="px-4 py-3.5 bg-gradient-to-r from-[#FCFBF7] to-white border-b border-[#C4A462]/45 flex items-center gap-3">
          <img
            src="./pwa-192x192.png"
            alt="AlluraVentures Global Official AVG Logo"
            className="w-10 h-10 rounded-xl shadow-xs shrink-0 border border-[#C4A462]/75 object-cover bg-[#FCFBF7]"
          />
          <div className="min-w-0">
            <div className="text-sm font-bold text-[#0B182E] tracking-tight truncate">
              AlluraVentures Global
            </div>
            <div className="text-[11px] text-slate-600 mt-0.5 font-mono truncate">
              {currentUser.displayName} · {isSuperAdmin ? 'Super-Admin' : currentUser.role}
            </div>
          </div>
        </div>

        <SidebarQuickSearchBox
          language={language}
          query={sidebarSearchQuery}
          onChangeQuery={setSidebarSearchQuery}
          quickMatches={sidebarQuickMatches}
          onJumpToEntry={(entry: UnifiedSearchEntry) => {
            handleLandDeepLink({
              nonce: Date.now(),
              ...entry.deepLink,
              label: language === 'bn' ? entry.titleBn : entry.titleEn,
            });
          }}
          onOpenFullPalette={focusGlobalSearchBar}
        />

        <nav className="flex-1 px-3 py-3 space-y-3 overflow-y-auto">
          {navGroups.map((grp) => {
            const qTrim = sidebarSearchQuery.trim();
            const visibleItems = NAV_CONFIG.filter((n) => {
              if (n.group !== grp) return false;
              if (!isTabAllowed(n.id)) return false;
              if (!qTrim) return true;
              if (!canSearchAndWorkTab(n.id)) return false;
              const navCopy = NAV_LABELS[n.id];
              return (
                scoreTextMatch(qTrim, [
                  navCopy?.bn || '',
                  navCopy?.en || '',
                  WING_BANGLISH_ALIASES[n.id] || '',
                  n.id,
                ]) > 0
              );
            });
            if (visibleItems.length === 0) return null;
            return (
              <div key={grp} className="space-y-0.5">
                <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {grp}
                </div>
                {visibleItems.map((nav) => {
                  const Icon = nav.icon;
                  const active = activeTab === nav.id;
                  const label = NAV_LABELS[nav.id] ? t(language, NAV_LABELS[nav.id]) : nav.id;
                  const readOnlyForUser = !isSuperAdmin && !hasTabWriteAccess(nav.id);
                  const navTheme = getTabWingTheme(nav.id);
                  return (
                    <button
                      key={nav.id}
                      onClick={() => navigateToTab(nav.id, 'Desktop Sidebar')}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                        active
                          ? navTheme.navActiveClass
                          : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                      title={readOnlyForUser ? `${label} (Preview Mode)` : label}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                            active
                              ? 'bg-white/20 text-white'
                              : navTheme.iconBadge
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <span className="truncate">{label}</span>
                      </span>
                      {readOnlyForUser && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold shrink-0">
                          Preview
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-2 text-[11px] text-slate-500">
          <div className="flex items-center justify-between gap-1.5">
            <span className="truncate font-mono text-slate-700">{currentUser.identifier}</span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setShowAccountModal(true)}
                className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100"
                title={
                  language === 'bn'
                    ? 'আমার অ্যাকাউন্ট / পরিবর্তন রিকোয়েস্ট'
                    : 'My Account & Change Request'
                }
              >
                Account
                {currentUser.pendingCredentialChange && (
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                )}
              </button>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-slate-700 bg-slate-100 rounded hover:bg-slate-200"
                title="Sign Out"
              >
                <LogOut className="w-3 h-3" />
                Out
              </button>
            </div>
          </div>
          <div className="flex items-center justify-between tabular-nums">
            <span>Batch / Brand</span>
            <span className="font-mono text-slate-800 truncate max-w-[130px]">
              {items.length}/{MAX_BATCH_IMAGES} · {activeBrand.name}
            </span>
          </div>
          {isSuperAdmin && (
            <button
              onClick={() => {
                downloadAppSourceZip().catch((err) =>
                  setBannerNotice(err instanceof Error ? err.message : 'Download failed')
                );
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-lg border text-slate-800 bg-slate-50 border-slate-200 hover:bg-slate-100 whitespace-nowrap"
            >
              <Download className="w-3 h-3" />
              Download A-to-Z Code ZIP
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-64 bg-white border-r border-slate-200 flex flex-col z-10 overflow-y-auto">
            <div className="px-4 py-3.5 bg-[#FCFBF7] border-b border-[#C4A462]/45 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src="./pwa-192x192.png"
                  alt="AlluraVentures Global Official AVG Logo"
                  className="w-8 h-8 rounded-lg shrink-0 border border-[#C4A462]/75 object-cover bg-[#FCFBF7]"
                />
                <span className="text-sm font-bold text-[#0B182E] truncate">AlluraVentures Global</span>
              </div>
              <button onClick={() => setMobileNavOpen(false)} className="p-1 text-[#0B182E]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <SidebarQuickSearchBox
              language={language}
              query={sidebarSearchQuery}
              onChangeQuery={setSidebarSearchQuery}
              quickMatches={sidebarQuickMatches}
              onJumpToEntry={(entry: UnifiedSearchEntry) => {
                handleLandDeepLink({
                  nonce: Date.now(),
                  ...entry.deepLink,
                  label: language === 'bn' ? entry.titleBn : entry.titleEn,
                });
                setMobileNavOpen(false);
              }}
              onOpenFullPalette={() => {
                setMobileNavOpen(false);
                focusGlobalSearchBar();
              }}
            />
            <nav className="flex-1 p-3 space-y-1">
              {NAV_CONFIG.filter((n) => {
                if (!isTabAllowed(n.id)) return false;
                const qTrim = sidebarSearchQuery.trim();
                if (!qTrim) return true;
                if (!canSearchAndWorkTab(n.id)) return false;
                const navCopy = NAV_LABELS[n.id];
                return (
                  scoreTextMatch(qTrim, [
                    navCopy?.bn || '',
                    navCopy?.en || '',
                    WING_BANGLISH_ALIASES[n.id] || '',
                    n.id,
                  ]) > 0
                );
              }).map((nav) => {
                const Icon = nav.icon;
                const active = activeTab === nav.id;
                const label = NAV_LABELS[nav.id] ? t(language, NAV_LABELS[nav.id]) : nav.id;
                const readOnlyForUser = !isSuperAdmin && !hasTabWriteAccess(nav.id);
                const navTheme = getTabWingTheme(nav.id);
                return (
                  <button
                    key={nav.id}
                    onClick={() => {
                      navigateToTab(nav.id, 'Mobile Sidebar');
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs font-medium rounded-lg ${
                      active
                        ? navTheme.navActiveClass
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <span
                        className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                          active
                            ? 'bg-white/20 text-white'
                            : navTheme.iconBadge
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <span className="truncate">{label}</span>
                    </span>
                    {readOnlyForUser && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold shrink-0">
                        Preview
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-200 space-y-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    setShowAccountModal(true);
                  }}
                  className="flex-1 px-3 py-2 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"
                >
                  Account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    void handleSignOut();
                  }}
                  className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
                >
                  Out
                </button>
              </div>
              {isSuperAdmin && (
                <button
                  onClick={() => {
                    downloadAppSourceZip().catch((err) =>
                      setBannerNotice(err instanceof Error ? err.message : 'Download failed')
                    );
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download A-to-Z Code ZIP
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0">
        {/* Top Workspace Header */}
        <header
          className={`md:sticky md:top-0 z-20 border-b px-4 sm:px-6 py-2.5 space-y-2 transition-colors ${
            themeMode === 'night'
              ? 'bg-[#0B182E]/95 border-[#C4A462]/40 text-white backdrop-blur-md'
              : 'bg-[#FCFBF7]/95 border-[#C4A462]/45 text-[#0B182E] backdrop-blur-md'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setMobileNavOpen(true)}
              className={`md:hidden p-2 rounded-lg border ${
                themeMode === 'night'
                  ? 'text-amber-200 border-[#C4A462]/40 hover:bg-slate-900'
                  : 'text-[#0B182E] hover:bg-white border-[#C4A462]/45 bg-white'
              }`}
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <img
              src="./pwa-192x192.png"
              alt="AlluraVentures Global Official AVG Logo"
              className="w-7 h-7 rounded-md shrink-0 md:hidden border border-[#C4A462]/70 object-cover bg-[#FCFBF7]"
            />
            <span className={`w-2.5 h-2.5 rounded-sm shrink-0 ${activeWingTheme.indicatorDot}`} />
            <div className={`text-sm font-semibold truncate ${themeMode === 'night' ? 'text-white' : 'text-[#0B182E]'}`}>
              <span className={`hidden lg:inline font-normal ${themeMode === 'night' ? 'text-[#C4A462]' : 'text-[#0B182E]/60'}`}>
                AlluraVentures Global /{' '}
              </span>
              {currentTabTitle}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Live Real-Time Watch & Date Pill (Always Visible) */}
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-mono rounded-lg border tabular-nums ${
                themeMode === 'night'
                  ? 'bg-slate-900 border-[#D4AF37]/40 text-amber-200'
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
              title={language === 'bn' ? 'রিয়েল-টাইম লাইভ ঘড়ি ও তারিখ' : 'Live Real-Time Clock & Date'}
            >
              <Clock className={`w-3.5 h-3.5 shrink-0 ${themeMode === 'night' ? 'text-[#D4AF37]' : 'text-emerald-600'}`} />
              <span className="hidden sm:inline font-medium">
                {liveClock.toLocaleDateString(language === 'bn' ? 'bn-BD' : 'en-GB', {
                  weekday: 'short',
                  day: '2-digit',
                  month: 'short',
                })}
              </span>
              <span className="font-bold">
                {liveClock.toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                  hour12: true,
                })}
              </span>
            </div>

            {/* PC / Phone Viewport Mode Switcher */}
            <button
              type="button"
              onClick={() => setDevicePreviewMode((m) => (m === 'pc' ? 'phone' : 'pc'))}
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                devicePreviewMode === 'phone'
                  ? 'bg-indigo-600 text-white border-indigo-700 shadow-xs'
                  : themeMode === 'night'
                  ? 'bg-slate-900 border-[#D4AF37]/40 text-slate-200 hover:bg-slate-800'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
              title={
                language === 'bn'
                  ? 'পিসি এবং মোবাইল ফোন ভিউ পরিবর্তন করুন'
                  : 'Switch between PC and Phone preview layout'
              }
            >
              {devicePreviewMode === 'phone' ? (
                <Smartphone className="w-3.5 h-3.5" />
              ) : (
                <Monitor className="w-3.5 h-3.5" />
              )}
              <span>
                {devicePreviewMode === 'phone'
                  ? language === 'bn'
                    ? 'ফোন ভিউ'
                    : 'Phone View'
                  : language === 'bn'
                  ? 'পিসি ভিউ'
                  : 'PC View'}
              </span>
            </button>

            {/* Interactive Demo PPT Trigger */}
            <button
              type="button"
              onClick={() => setShowDemoPpt(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#D4AF37]/60 bg-[#0B132B] text-[#D4AF37] hover:bg-slate-900 shadow-2xs whitespace-nowrap"
              title={language === 'bn' ? 'ইন্টারেক্টিভ অ্যাপ ডেমো প্রেজেন্টেশন (৬ স্লাইড)' : 'Interactive App Demo PPT (6 Slides)'}
            >
              <Tv className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{language === 'bn' ? 'ডেমো PPT' : 'Demo PPT'}</span>
            </button>

            {/* Day / Night Mode Switcher */}
            <button
              type="button"
              onClick={() => setThemeMode((m) => (m === 'night' ? 'day' : 'night'))}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                themeMode === 'night'
                  ? 'bg-slate-900 border-[#D4AF37]/50 text-[#D4AF37] hover:bg-slate-800'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
              title={language === 'bn' ? 'ডে / নাইট মোড পরিবর্তন করুন' : 'Toggle Day / Night Mode'}
            >
              {themeMode === 'night' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span className="hidden xl:inline">
                {themeMode === 'night' ? (language === 'bn' ? 'ডে মোড' : 'Day') : language === 'bn' ? 'নাইট মোড' : 'Night'}
              </span>
            </button>

            {/* Bilingual Toggle */}
            <button
              onClick={() => setLanguage((l) => (l === 'bn' ? 'en' : 'bn'))}
              className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-800 hover:bg-slate-50"
              title="Switch UI Language (Bengali / English)"
            >
              {language === 'bn' ? 'বাংলা + EN' : 'EN Only'}
            </button>

            {/* Admin-Only Screenshot Header Controls (Hidden from non-admin staff) */}
            {isSuperAdmin && (
              <>
                <select
                  value={currentRole}
                  onChange={(e) => setCurrentRole(e.target.value as EmployeeRole)}
                  aria-label="Active Operator Role"
                  title="Switch Active Role"
                  className="hidden sm:block px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-800"
                >
                  {(
                    [
                      'Administrator',
                      'Designer',
                      'Editor',
                      'Reviewer',
                      'Approver',
                      'Viewer',
                    ] as EmployeeRole[]
                  ).map((r) => (
                    <option key={r} value={r}>
                      Role: {r}
                    </option>
                  ))}
                </select>

                <button
                  onClick={() => {
                    downloadNetlifyReadyZip().catch((err) =>
                      setBannerNotice(err instanceof Error ? err.message : 'Download failed')
                    );
                  }}
                  className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100"
                  title="Export Netlify Deploy ZIP"
                >
                  <Globe className="w-3.5 h-3.5" />
                  Netlify Ready ZIP
                </button>

                {enabledTools.selfTest && (
                  <button
                    onClick={() => setShowSelfTestModal(true)}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 whitespace-nowrap"
                    title="Run Self-Test & 2K Benchmark Modal"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Self-Test
                  </button>
                )}

                <button
                  onClick={() => {
                    downloadAppSourceZip().catch((err) =>
                      setBannerNotice(err instanceof Error ? err.message : 'Download failed')
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap text-slate-800 bg-white border-slate-300 hover:bg-slate-50"
                  title="Download Full A-to-Z App Source Code + Backup Guide"
                >
                  <Download className="w-3.5 h-3.5" />
                  A-to-Z Code ZIP
                </button>
              </>
            )}

            {/* 5-Point Live System Health & Safety Shield Status Pill */}
            <button
              type="button"
              onClick={() => setShowHealthSafetyModal(true)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-all whitespace-nowrap shadow-2xs ${
                !isOnline
                  ? 'bg-amber-50 text-amber-950 border-amber-300 hover:bg-amber-100'
                  : safeModeConfig.safeModeEnabled
                  ? 'bg-emerald-50 text-emerald-950 border-emerald-300 hover:bg-emerald-100'
                  : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
              }`}
              title={
                language === 'bn'
                  ? '৫-পয়েন্ট লাইভ সিস্টেম হেলথ, অফলাইন শিল্ড ও সেফ মোড'
                  : '5-Point Live System Health, Offline Shield & Safe Mode'
              }
            >
              <ShieldCheck
                className={`w-3.5 h-3.5 ${
                  !isOnline ? 'text-amber-600' : 'text-emerald-600'
                }`}
              />
              <span className="hidden sm:inline">
                {!isOnline ? 'Offline (Local)' : 'Health Shield'}
              </span>
              <span
                className={`w-2 h-2 rounded-full ${
                  !isOnline ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'
                }`}
              />
              {safeModeConfig.safeModeEnabled && (
                <span className="px-1.5 py-0.5 bg-emerald-200 text-emerald-900 rounded text-[10px] font-bold">
                  Safe
                </span>
              )}
            </button>

            {/* Install App Button — auto-hides once installed; fires native prompt if intercepted */}
            {!isAppInstalled && (
              <button
                type="button"
                onClick={() => void handleTriggerInstall()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-gradient-to-r from-blue-700 via-teal-600 to-emerald-600 rounded-lg hover:opacity-95 shadow-xs whitespace-nowrap"
                title={language === 'bn' ? 'মোবাইল বা পিসিতে অ্যাপ ইনস্টল করুন' : 'Install App on PC or Mobile'}
              >
                <Download className="w-3.5 h-3.5" />
                <span>{language === 'bn' ? 'অ্যাপ ইনস্টল' : 'Install App'}</span>
              </button>
            )}

            <select
              value={activeBrandId}
              onChange={(e) => setActiveBrandId(e.target.value)}
              aria-label="Active Brand Profile"
              className="hidden md:block px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-800"
            >
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  Brand: {b.name}
                </option>
              ))}
            </select>

            {isProcessing ? (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={isPaused ? handleResumeBatch : handlePauseBatch}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap ${
                    isPaused
                      ? 'text-white bg-emerald-600 hover:bg-emerald-700'
                      : 'text-amber-900 bg-amber-100 border border-amber-300 hover:bg-amber-200'
                  }`}
                >
                  {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  {isPaused ? 'Resume' : 'Pause'}
                </button>
                <button
                  onClick={handleCancelBatch}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 whitespace-nowrap"
                >
                  <Square className="w-3.5 h-3.5" />
                  Cancel ({processProgress?.completed || 0}/{processProgress?.total || 0})
                </button>
              </div>
            ) : (
              <button
                onClick={() => runBatch()}
                disabled={items.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white rounded-lg disabled:opacity-40 whitespace-nowrap"
                style={{ backgroundColor: 'var(--brand-accent)' }}
              >
                <Play className="w-3.5 h-3.5" />
                Process ({Math.min(items.length, config.batchSizeLimit || 2000)})
              </button>
            )}
          </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main
          className={`flex-1 p-4 sm:p-6 w-full mx-auto space-y-5 transition-all duration-300 ${
            devicePreviewMode === 'phone'
              ? 'max-w-[430px] border-x-4 border-slate-900 rounded-3xl my-4 shadow-2xl bg-slate-50/95'
              : 'max-w-[1440px]'
          }`}
        >
          {/* Dynamic Native PWA Install Banner — shown automatically when browser intercepts beforeinstallprompt */}
          {deferredInstallPrompt && !isAppInstalled && !dismissedNativeBanner && (
            <div className="bg-gradient-to-r from-[#0B132B] via-slate-900 to-[#065F46] border border-[#D4AF37]/60 text-white rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-lg">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37] flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5 text-[#D4AF37]" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#D4AF37]">
                    {language === 'bn'
                      ? 'নেটিভ অফলাইন PWA অ্যাপ হিসেবে ইনস্টল করুন'
                      : 'Install Allura Commerce Hub as Native App'}
                  </div>
                  <div className="text-[11px] text-slate-300 truncate">
                    {language === 'bn'
                      ? 'এক ক্লিকে ডেস্কটপ বা মোবাইলে ইনস্টল করে অফলাইন স্পিড পান।'
                      : 'One-click browser install ready — instant offline speed on PC & Mobile.'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleTriggerInstall()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#D4AF37] text-[#0B132B] hover:bg-amber-300 text-xs font-bold shadow-sm transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  {language === 'bn' ? 'এখনই ইনস্টল করুন' : 'Install App'}
                </button>
                <button
                  type="button"
                  onClick={() => setDismissedNativeBanner(true)}
                  aria-label="Dismiss PWA banner"
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
          <GlobalStudioSearchBar
            activeTab={activeTab}
            language={language}
            query={globalWingSearchQuery}
            onQueryChange={setGlobalWingSearchQuery}
            onSelectWing={(tab) => navigateToTab(tab, 'Global Studio Wing Bar')}
            onLandDeepLink={handleLandDeepLink}
            canAccessTab={isTabAllowed}
            templates={allTemplates}
            backgrounds={allBackgrounds}
            brands={brands}
            projects={projects}
            items={items}
            inputRef={globalSearchInputRef}
          />
          {customFilters.filter((cf) => cf.enabled !== false).length > 0 && (
            <div className="bg-white border border-slate-200 rounded-lg px-4 py-2 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-700">
                {isSuperAdmin ? 'Admin Saved Filters:' : 'Studio Quick Filters:'}
              </span>
              {customFilters
                .filter((cf) => cf.enabled !== false)
                .map((cf) => {
                  const targetTab: NavigationTab =
                    cf.wing === 'access-studio'
                      ? 'access-studio'
                      : cf.wing === 'ai-tools'
                      ? 'ai-tools'
                      : cf.wing === 'website'
                      ? 'website-studio'
                      : cf.wing === 'social'
                      ? 'social-studio'
                      : cf.wing === 'branding'
                      ? 'branding-studio'
                      : 'product-studio';
                  const filterTheme = getTabWingTheme(targetTab);
                  const isActiveFilter =
                    activeTab === targetTab &&
                    (cf.wing === 'ai-tools' || cf.wing === 'access-studio');
                  return (
                    <button
                      key={cf.id}
                      type="button"
                      onClick={() => navigateToTab(targetTab, `Custom Filter: ${cf.label}`)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium border rounded-md transition-colors ${
                        isActiveFilter
                          ? `${filterTheme.navActiveClass} border-transparent`
                          : `bg-white ${filterTheme.borderTint} text-slate-800 hover:bg-slate-50`
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-sm shrink-0 ${
                          isActiveFilter ? 'bg-white' : filterTheme.indicatorDot
                        }`}
                      />
                      {cf.wing === 'access-studio'
                        ? cf.label
                        : cf.wing === 'ai-tools'
                        ? `${cf.label} (${AI_TOOLS_CATALOG.length}+ Tools)`
                        : `${cf.label} (${cf.wing.toUpperCase()})`}
                    </button>
                  );
                })}
            </div>
          )}

          {/* Non-Admin Read-Only Preview + Access Request Onboarding Banner */}
          {!isSuperAdmin && !hasTabWriteAccess(activeTab) && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-blue-950">
              <div className="flex items-center gap-2 font-medium">
                <Lock className="w-4 h-4 text-blue-700 shrink-0" />
                <span>
                  {language === 'bn'
                    ? BANGLA_WORKFLOW_MESSAGES.previewBanner
                    : 'Welcome! You can preview every section right now — submit an access request matching your work to unlock edits and exports.'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const permKey = TAB_TO_CLICK_PERM[activeTab] || null;
                  setPrefillAccessRequest({
                    wing: activeTab,
                    permissionKey: permKey,
                    targetLabel: currentTabTitle,
                  });
                  setShowAccountModal(true);
                }}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
              >
                {language === 'bn' ? 'আপনার কাজের এক্সেস রিকোয়েস্ট পাঠান' : 'Request Work Access'}
              </button>
            </div>
          )}

          {/* Super-Admin Live Bangla Pending Access Request Notification */}
          {isSuperAdmin && pendingAdminRequestsCount > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
              <div className="flex items-center gap-2 font-semibold">
                <Shield className="w-4 h-4 text-amber-700 shrink-0" />
                <span>
                  {language === 'bn'
                    ? `${BANGLA_WORKFLOW_MESSAGES.requestReceived} (${pendingAdminRequestsCount}টি অপেক্ষমাণ)`
                    : `${pendingAdminRequestsCount} new wing access request(s) received — please review!`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigateToTab('admin-control', 'Admin Pending Requests Banner')}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap"
                >
                  Admin Control Tower → Approvals
                </button>
                <button
                  type="button"
                  onClick={() => navigateToTab('access-studio', 'Admin Gmail/Phone Filter Banner')}
                  className="px-3 py-1.5 text-xs font-semibold text-amber-900 bg-white border border-amber-300 rounded-lg hover:bg-amber-100 whitespace-nowrap"
                >
                  Gmail &amp; Phone Filter
                </button>
              </div>
            </div>
          )}

          {recoveredCheckpoint && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
              <div className="space-y-0.5">
                <div className="font-semibold flex items-center gap-1.5">
                  <RotateCcw className="w-3.5 h-3.5" />
                  Interrupted Batch Checkpoint Detected
                </div>
                <div className="text-amber-800 tabular-nums">
                  {recoveredCheckpoint.completedIds.length} of {recoveredCheckpoint.totalCount} files finished ({recoveredCheckpoint.categorySummary}). Resume remaining{' '}
                  {recoveredCheckpoint.targetIds.length - recoveredCheckpoint.completedIds.length} files without duplicate work.
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={handleResumeRecoveredCheckpoint}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-amber-700 rounded-lg hover:bg-amber-800"
                >
                  <Play className="w-3.5 h-3.5" />
                  Resume Remaining (
                  {recoveredCheckpoint.targetIds.length - recoveredCheckpoint.completedIds.length})
                </button>
                <button
                  onClick={() => {
                    setRecoveredCheckpoint(null);
                    clearBatchCheckpoint(currentUserRef.current?.id);
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-amber-900 border border-amber-300 bg-white rounded-lg hover:bg-amber-100"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {bannerNotice && (
            <div className="bg-white border border-slate-300 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-800">
              <span>{bannerNotice}</span>
              <div className="flex items-center gap-2">
                {!isSuperAdmin && prefillAccessRequest && (
                  <button
                    type="button"
                    onClick={() => setShowAccountModal(true)}
                    className="px-2.5 py-1 text-[11px] font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800"
                  >
                    {language === 'bn' ? 'এক্সেস রিকোয়েস্ট পাঠান' : 'Request Access'}
                  </button>
                )}
                <button
                  onClick={() => setBannerNotice(null)}
                  className="text-slate-500 hover:text-slate-900"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {activeTab === 'overview' && (
            <ModuleErrorBoundary moduleName="Overview Dashboard">
              <OverviewView
                language={language}
                items={items}
                activeBrand={activeBrand}
                config={config}
                formatSupport={formatSupport}
                storageInfo={storageInfo}
                isProcessing={isProcessing}
                batchTelemetry={batchTelemetry}
                projects={projects}
                approvalRecords={approvalRecords}
                processingHistory={processingHistory}
                activityLog={activityLog}
                totalDownloadsCount={totalDownloadsCount}
                totalTemplatesCount={allTemplates.length}
                totalBackgroundsCount={allBackgrounds.length}
                onNavigate={(tab) => navigateToTab(tab, 'Overview Quick Navigation')}
                onRunBatch={() => runBatch()}
                onRunDiagnostics={runLocalEngineDiagnostics}
                onOpenSelfTest={() => setShowSelfTestModal(true)}
                isSuperAdmin={isSuperAdmin}
              />
            </ModuleErrorBoundary>
          )}

          <Suspense
            fallback={
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
                Loading studio module…
              </div>
            }
          >
          {(activeTab === 'website-studio' ||
            activeTab === 'social-studio' ||
            activeTab === 'branding-studio' ||
            activeTab === 'product-studio') && (
            <ModuleErrorBoundary moduleName="Creative Wing Studio">
              <WingStudioView
                wing={
                  activeTab === 'website-studio'
                    ? 'website'
                    : activeTab === 'social-studio'
                    ? 'social'
                    : activeTab === 'branding-studio'
                    ? 'branding'
                    : 'product'
                }
                language={language}
                activeBrand={activeBrand}
                items={items}
                canUpload={permissions.canUpload}
                canDuplicate={canDuplicateProjectOrTpl}
                canExport={permissions.canExportDownload}
                isReadOnlyPreview={!hasTabWriteAccess(activeTab)}
                isUploading={isUploading}
                uploadProgress={uploadProgress}
                templates={allTemplates}
                backgrounds={allBackgrounds}
                selectedTemplateIds={selectedTemplateIds}
                favoriteTemplateIds={favoriteTemplateIds}
                config={config}
                deepLink={deepLinkTarget}
                externalSearchQuery={globalWingSearchQuery}
                pendingFbImageHandoff={pendingFbImageHandoff}
                onConsumeFbImageHandoff={() => setPendingFbImageHandoff(null)}
                wingBarNode={renderWingBar(
                  activeTab,
                  NAV_LABELS[activeTab]?.bn || 'ক্রিয়েটিভ উইং',
                  NAV_LABELS[activeTab]?.en || 'Creative Wing'
                )}
                taskAiStripNode={renderTaskAiStrip(
                  activeTab,
                  NAV_LABELS[activeTab]?.bn || 'উইংয়ের কাজ',
                  NAV_LABELS[activeTab]?.en || 'Wing Tasks'
                )}
                onBlockedAction={(msg) => reportBlockedAction(msg, activeTab)}
                onUpdateConfig={(patch) => setConfig((prev) => ({ ...prev, ...patch }))}
                onFilesAdded={(files) => {
                  void ingestFiles(Array.from(files));
                }}
                onAddGeneratedFilesToBatch={(files) => {
                  void ingestFiles(files);
                }}
                onOpenUploadManager={() => navigateToTab('upload', 'Wing Inline Upload Manager')}
                onToggleSelectTemplate={(id) =>
                  setSelectedTemplateIds((prev) =>
                    prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                  )
                }
                onToggleFavoriteTemplate={(id) =>
                  setFavoriteTemplateIds((prev) =>
                    prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                  )
                }
                onCustomizeTemplate={(tpl) => {
                  if (!hasTabWriteAccess(activeTab)) {
                    reportBlockedAction(BANGLA_WORKFLOW_MESSAGES.noAccess, tpl.name);
                    return;
                  }
                  const clone = tpl.isCustom ? tpl : handleDuplicateTemplate(tpl);
                  setActiveTemplateId(clone.id);
                  setConfig((c) => ({
                    ...c,
                    executionMode: 'single-preset',
                    width: clone.baseWidth,
                    height: clone.baseHeight,
                  }));
                  setActiveTab('studio');
                }}
                onDuplicateTemplate={handleDuplicateTemplate}
                onSubmitApproval={handleSubmitTemplateForApproval}
                onApplyCustomDimension={(w, h, label) => {
                  setConfig((prev) => ({
                    ...prev,
                    executionMode: 'single-preset',
                    activePresetId: 'custom',
                    width: w,
                    height: h,
                    customRatio: computeAspectRatioLabel(w, h),
                  }));
                  setBannerNotice(`Canvas updated to ${w}×${h} (${label || 'Custom'})`);
                }}
                onSaveDimensionPreset={(name, w, h, cat) => {
                  const created: CustomDimensionPreset = {
                    id: `dim-${Date.now()}`,
                    name,
                    width: w,
                    height: h,
                    dpi: config.dpi || 72,
                    ratioLabel: computeAspectRatioLabel(w, h),
                    orientation: w > h ? 'Landscape' : h > w ? 'Portrait' : 'Square',
                    safeZonePercent: config.safeZonePercent ?? 8,
                    marginPx: config.marginPx ?? 0,
                    paddingPx: config.padding,
                    appliedCategories: [cat],
                    createdAt: Date.now(),
                  };
                  setCustomDimensions((prev) => [created, ...prev]);
                  setBannerNotice(`Saved measurement preset "${name}" (${w}×${h}).`);
                }}
                onSendToBulkGenerator={(selectedCategories) => {
                  const wingName: StudioWing =
                    activeTab === 'website-studio'
                      ? 'website'
                    : activeTab === 'social-studio'
                    ? 'social'
                    : activeTab === 'branding-studio'
                    ? 'branding'
                    : 'product';
                  setPendingWingBulkCategories(
                    selectedCategories.map((c) => ({ ...c, wing: wingName }))
                  );
                  navigateToTab('bulk-generator', 'Wing Send To Bulk Generator');
                }}
              />
            </ModuleErrorBoundary>
          )}

          {activeTab === 'templates' && (
            <ModuleErrorBoundary moduleName="Template Library">
              <TemplateLibraryView
                language={language}
                templates={allTemplates}
                selectedTemplateIds={selectedTemplateIds}
                favoriteTemplateIds={favoriteTemplateIds}
                approvedTemplateIds={approvedTemplateIds}
                canDuplicate={canDuplicateProjectOrTpl}
                canUpload={permissions.canUpload}
                isReadOnlyPreview={!hasTabWriteAccess('templates')}
                deepLink={deepLinkTarget}
                externalSearchQuery={globalWingSearchQuery}
                wingBarNode={renderWingBar('templates', 'টেমপ্লেট লাইব্রেরি', 'Template Library')}
                taskAiStripNode={renderTaskAiStrip('templates', 'টেমপ্লেট ডিজাইন', 'Template Design')}
                onBlockedAction={(msg) => reportBlockedAction(msg, 'Template Library')}
                onToggleSelect={(id) =>
                  setSelectedTemplateIds((prev) =>
                    prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                  )
                }
                onSelectAllMatching={(ids) =>
                  setSelectedTemplateIds((prev) => Array.from(new Set([...prev, ...ids])))
                }
                onClearSelected={() => setSelectedTemplateIds([])}
                onToggleFavorite={(id) =>
                  setFavoriteTemplateIds((prev) =>
                    prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                  )
                }
                onCustomizeTemplate={(tpl) => {
                  if (!hasTabWriteAccess('templates')) {
                    reportBlockedAction(BANGLA_WORKFLOW_MESSAGES.noAccess, tpl.name);
                    return;
                  }
                  const clone = tpl.isCustom ? tpl : handleDuplicateTemplate(tpl);
                  setActiveTemplateId(clone.id);
                  setActiveTab('studio');
                }}
                onDuplicateTemplate={handleDuplicateTemplate}
                onSubmitApproval={handleSubmitTemplateForApproval}
                onCreateCustomTemplate={(name, category, wing) => {
                  handleSaveAsNewTemplate(name, category as TemplateCategory, activeTemplate.layers);
                  setCustomTemplates((prev) =>
                    prev.map((t, idx) => (idx === 0 ? { ...t, wing } : t))
                  );
                }}
                onUploadTemplateAsset={(file) => {
                  ingestFiles([file]);
                  setBannerNotice(`Uploaded template asset "${file.name}" into workspace.`);
                }}
                onSendSelectedToBulk={() => setActiveTab('bulk-generator')}
              />
            </ModuleErrorBoundary>
          )}

          {activeTab === 'backgrounds' && (
            <ModuleErrorBoundary moduleName="Background Library">
              <BackgroundLibraryView
                language={language}
                backgrounds={allBackgrounds}
                selectedBackgroundIds={selectedBackgroundIds}
                isReadOnlyPreview={!hasTabWriteAccess('backgrounds')}
                externalSearchQuery={globalWingSearchQuery}
                wingBarNode={renderWingBar('backgrounds', 'ব্যাকগ্রাউন্ড লাইব্রেরি', 'Background Library')}
                taskAiStripNode={renderTaskAiStrip('backgrounds', 'ব্যাকগ্রাউন্ড রিমুভ ও এডিট', 'Background Editing')}
                onBlockedAction={(msg) => reportBlockedAction(msg, 'Background Library')}
                onToggleSelectBackground={(id) =>
                  setSelectedBackgroundIds((prev) =>
                    prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                  )
                }
                onApplyBackgroundToActiveTemplate={(bg) => {
                  if (!hasTabWriteAccess('backgrounds')) {
                    reportBlockedAction(BANGLA_WORKFLOW_MESSAGES.noAccess, bg.name);
                    return;
                  }
                  const base = activeTemplate.isCustom
                    ? activeTemplate
                    : handleDuplicateTemplate(activeTemplate);
                  const updated = applyBackgroundToTemplate(base, bg);
                  handleUpdateTemplate(updated);
                  setBannerNotice(`Applied background "${bg.name}" to "${updated.name}".`);
                }}
                onSaveCustomBackground={(bg) => {
                  setCustomBackgrounds((prev) => [bg, ...prev]);
                  setSelectedBackgroundIds((prev) => [...prev, bg.id]);
                }}
              />
            </ModuleErrorBoundary>
          )}

          {activeTab === 'bulk-generator' && (
            <ModuleErrorBoundary moduleName="Bulk 2000 Generator">
              <BulkDesignGeneratorView
                language={language}
                items={items}
                templates={allTemplates}
                backgrounds={allBackgrounds}
                activeBrand={activeBrand}
                selectedTemplateIds={selectedTemplateIds}
                selectedBackgroundIds={selectedBackgroundIds}
                isGenerating={isGeneratingBulk}
                canUpload={permissions.canUpload}
                canDelete={canDeleteProject}
                isReadOnlyPreview={!hasTabWriteAccess('bulk-generator')}
                isUploading={isUploading}
                uploadProgress={uploadProgress}
                multiPlatformConfig={multiPlatformConfig}
                onChangeMultiPlatformConfig={setMultiPlatformConfig}
                onGenerateMultiPlatform={handleGenerateMultiPlatformDesigns}
                wingBarNode={renderWingBar('bulk-generator', 'বাল্ক ২০০০ ও মাল্টি-প্ল্যাটফর্ম', 'Bulk 2000 & Multi-Platform')}
                taskAiStripNode={renderTaskAiStrip('bulk-generator', 'বাল্ক জেনারেটর', 'Bulk Generation')}
                onBlockedAction={(msg) => reportBlockedAction(msg, 'Bulk Generator')}
                onFilesAdded={(files) => {
                  void ingestFiles(Array.from(files));
                }}
                incomingCategories={pendingWingBulkCategories}
                onConsumeIncomingCategories={() => setPendingWingBulkCategories(null)}
                onGenerateBulkDesigns={handleGenerateBulkDesigns}
                onPreviewResponsiveLayout={(tpl, dev, w, h) => {
                  if (!hasTabWriteAccess('bulk-generator')) {
                    reportBlockedAction(BANGLA_WORKFLOW_MESSAGES.noAccess, tpl.name);
                    return;
                  }
                  const clone = tpl.isCustom ? tpl : handleDuplicateTemplate(tpl);
                  handleUpdateTemplate({
                    ...clone,
                    baseWidth: w,
                    baseHeight: h,
                    deviceType: dev,
                    layers: recomposeLayersForTarget(clone.layers, w, h),
                  });
                  setConfig((c) => ({ ...c, executionMode: 'single-preset', width: w, height: h }));
                  setActiveTab('studio');
                }}
              />
            </ModuleErrorBoundary>
          )}

          {activeTab === 'access-studio' && (
            <ModuleErrorBoundary moduleName="Gmail & Phone Access Filter">
              <GmailPhoneAccessFilterView
                language={language}
                currentUser={currentUser}
                isSuperAdmin={isSuperAdmin}
                accessFilters={accessFilters}
                onAccessFiltersChange={setAccessFilters}
                isTabAllowed={isTabAllowed}
                onUserUpdated={(updated) => setCurrentUser(updated)}
                onNavigate={(tab, src) => navigateToTab(tab, src || 'Gmail/Phone Access Filter')}
                onOpenAccountModal={(prefill) => {
                  if (prefill) setPrefillAccessRequest(prefill);
                  setShowAccountModal(true);
                }}
              />
            </ModuleErrorBoundary>
          )}

          {activeTab === 'gmail-controller' && (
            <ModuleErrorBoundary moduleName="Gmail Controller & Bulk">
              <GmailControllerBulkWing
                language={language}
                onNotice={setBannerNotice}
              />
            </ModuleErrorBoundary>
          )}

          {activeTab === 'ai-tools' && (
            <ModuleErrorBoundary moduleName="AI Tools Hub">
              <AiToolsHubView
                language={language}
                currentUser={currentUser}
                canCopyOrDownload={isSuperAdmin}
                deepLink={deepLinkTarget}
                externalSearchQuery={globalWingSearchQuery}
                onUserUpdated={(updated) => setCurrentUser(updated)}
                onNavigate={(tab) => navigateToTab(tab, 'AI Tools Hub Bridge')}
                onSendImageToFbStudio={({ imageUrl, title }) => {
                  setPendingFbImageHandoff({ imageUrl, title, nonce: Date.now() });
                  navigateToTab('social-studio', 'AI Bulk Image -> FB 4-Size Studio');
                }}
                onAddFilesToBatch={(files) => {
                  void ingestFiles(files);
                }}
              />
            </ModuleErrorBoundary>
          )}

          {activeTab === 'google-images' && (
            <ModuleErrorBoundary moduleName="Google Image Search Gallery">
              <GoogleImageSearchGalleryView
                language={language}
                canExport={permissions.canExportDownload}
                isReadOnlyPreview={!hasTabWriteAccess('google-images')}
                deepLink={deepLinkTarget}
                externalSearchQuery={globalWingSearchQuery}
                wingBarNode={renderWingBar(
                  'google-images',
                  'গুগল ইমেজ সার্চ গ্যালারি',
                  'Google Image Search Gallery'
                )}
                taskAiStripNode={renderTaskAiStrip(
                  'google-images',
                  'গুগল ইমেজ ও সোর্স খোঁজা',
                  'Google Image Search'
                )}
                onBlockedAction={(msg) => reportBlockedAction(msg, 'Google Image Search Gallery')}
                onSendToFbStudio={({ imageUrl, title }) => {
                  setPendingFbImageHandoff({ imageUrl, title, nonce: Date.now() });
                  navigateToTab('social-studio', 'Google Image -> FB 4-Size Studio');
                }}
                onAddFilesToBatch={(files) => {
                  void ingestFiles(files);
                }}
                onNotify={(msg) => setBannerNotice(msg)}
              />
            </ModuleErrorBoundary>
          )}

          {activeTab === 'upload' && (
            <ModuleErrorBoundary moduleName="Upload Workspace">
              <UploadWorkspace
                language={language}
                items={items}
                targetRatioStr={config.customRatio}
                executionSummary={
                  config.executionMode === 'pdf-suite'
                    ? `PDF Multi-Platform Suite (${config.enabledPdfPresetIds.length} sizes per file)`
                    : `Single Size (${config.width}×${config.height} px)`
                }
                isUploading={isUploading}
                uploadProgress={uploadProgress}
                isProcessing={isProcessing}
                isPaused={isPaused}
                processProgress={processProgress}
                batchTelemetry={batchTelemetry}
                concurrency={config.concurrency}
                batchSizeLimit={config.batchSizeLimit || 2000}
                skipAlreadyProcessed={config.skipAlreadyProcessed ?? true}
                canUpload={permissions.canUpload}
                canDelete={canDeleteProject}
                isReadOnlyPreview={!hasTabWriteAccess('upload')}
                wingBarNode={renderWingBar('upload', 'ফাইল আপলোড ম্যানেজার', 'File Upload Manager')}
                taskAiStripNode={renderTaskAiStrip('upload', 'ব্যাচ আপলোড ও ওয়াটারমার্ক ক্লিন', 'Batch Upload & Cleanup')}
                onBlockedAction={(msg) => reportBlockedAction(msg, 'Upload Workspace')}
                onChangeConcurrency={(n) => setConfig((c) => ({ ...c, concurrency: n }))}
                onChangeBatchSizeLimit={(batchSizeLimit: BatchSizeLimit) =>
                  setConfig((c) => ({ ...c, batchSizeLimit }))
                }
                onToggleSkipAlreadyProcessed={(skipAlreadyProcessed) =>
                  setConfig((c) => ({ ...c, skipAlreadyProcessed }))
                }
                onFilesAdded={ingestFiles}
                onGenerateTestBatch={handleGenerateTestBatch}
                onToggleSelect={(id) =>
                  setItems((prev) =>
                    prev.map((it) => (it.id === id ? { ...it, selected: !it.selected } : it))
                  )
                }
                onSelectAll={() => setItems((prev) => prev.map((it) => ({ ...it, selected: true })))}
                onDeselectAll={() =>
                  setItems((prev) => prev.map((it) => ({ ...it, selected: false })))
                }
                onRemoveItem={handleRemoveItem}
                onRenameItem={handleRenameItem}
                onReplaceItemFile={handleReplaceItemFile}
                onRemoveDuplicates={handleRemoveDuplicates}
                onApproveDuplicate={handleApproveDuplicateInline}
                onClearAll={handleClearAll}
                onSaveCrop={(id, crop: CropRegion | null) =>
                  setItems((prev) =>
                    prev.map((it) => (it.id === id ? { ...it, cropOverride: crop } : it))
                  )
                }
                onRunBatch={(ids) => runBatch(ids)}
                onPauseBatch={handlePauseBatch}
                onResumeBatch={handleResumeBatch}
                onCancelBatch={handleCancelBatch}
                onRetryFailed={handleRetryFailed}
                onOpenInStudio={(id) => {
                  setPreviewImageId(id);
                  setActiveTab('studio');
                }}
              />
            </ModuleErrorBoundary>
          )}

          {activeTab === 'presets' && (
            <ModuleErrorBoundary moduleName="Presets & Dimensions">
              <PresetsAndFormatView
                language={language}
                config={config}
                formatSupport={formatSupport}
                customDimensions={customDimensions}
                canDelete={canDeleteProject}
                isReadOnlyPreview={!hasTabWriteAccess('presets')}
                wingBarNode={renderWingBar('presets', 'কাস্টম মাপ ও প্রিসেট', 'Custom Dimensions & Presets')}
                taskAiStripNode={renderTaskAiStrip('presets', 'সাইজ ও রেশিও প্রিসেট', 'Sizing & Presets')}
                onBlockedAction={(msg) => reportBlockedAction(msg, 'Presets')}
                onChange={(patch) => setConfig((prev) => ({ ...prev, ...patch }))}
                onSaveCustomDimension={(preset) => {
                  setCustomDimensions((prev) => [
                    { ...preset, id: `dim-${Date.now()}`, createdAt: Date.now() },
                    ...prev,
                  ]);
                  setBannerNotice(`Saved custom dimension "${preset.name}".`);
                }}
                onDeleteCustomDimension={(id) => {
                  if (!canDeleteProject) {
                    reportBlockedAction(BANGLA_WORKFLOW_MESSAGES.deleteLocked, 'Delete Custom Dimension');
                    return;
                  }
                  setCustomDimensions((prev) => prev.filter((x) => x.id !== id));
                }}
              />
            </ModuleErrorBoundary>
          )}

          {activeTab === 'studio' && (
            <ModuleErrorBoundary moduleName="Custom Design Studio">
              <DesignStudioView
                language={language}
                items={items}
                previewImageId={previewImageId}
                onSelectPreviewImage={setPreviewImageId}
                activeBrand={activeBrand}
                templates={allTemplates}
                activeTemplate={activeTemplate}
                config={config}
                isProcessing={isProcessing}
                canEditDesign={permissions.canEditDesign}
                canCopy={isSuperAdmin}
                canDelete={canDeleteProject}
                wingBarNode={renderWingBar('studio', 'কাস্টম ডিজাইন এডিটর', 'Custom Design Studio')}
                taskAiStripNode={renderTaskAiStrip('studio', 'ডিজাইন এডিটর', 'Design Editor')}
                onBlockedAction={(msg) => reportBlockedAction(msg, 'Design Studio')}
                onUpdateConfig={(patch) => setConfig((prev) => ({ ...prev, ...patch }))}
                onSelectTemplate={setActiveTemplateId}
                onUpdateTemplate={handleUpdateTemplate}
                onDuplicateTemplate={handleDuplicateTemplate}
                onSaveAsNewTemplate={handleSaveAsNewTemplate}
                onSubmitForApproval={handleSubmitTemplateForApproval}
                onSaveItemFilterOverride={(id, filters: ImageFilters | null) =>
                  setItems((prev) =>
                    prev.map((it) => (it.id === id ? { ...it, filtersOverride: filters } : it))
                  )
                }
                onSaveItemTextOverride={(id, textMap: Record<string, string> | null) =>
                  setItems((prev) =>
                    prev.map((it) => (it.id === id ? { ...it, textOverride: textMap } : it))
                  )
                }
                onReplaceItemFile={handleReplaceItemFile}
                onApplyBulkDesign={(onlySelected) => {
                  const nextConfig = { ...config, applyActiveTemplateInBulk: true };
                  setConfig(nextConfig);
                  const ids = onlySelected
                    ? items.filter((i) => i.selected).map((i) => i.id)
                    : undefined;
                  runBatch(ids, nextConfig);
                }}
              />
            </ModuleErrorBoundary>
          )}

          {activeTab === 'qc' && (
            <ModuleErrorBoundary moduleName="Quality Checker">
              <QualityCheckerView
                items={items}
                requirements={qcRequirements}
                isProcessing={isProcessing}
                isReadOnlyPreview={!hasTabWriteAccess('qc')}
                wingBarNode={renderWingBar('qc', 'কোয়ালিটি চেকার (QC)', 'Quality Checker')}
                taskAiStripNode={renderTaskAiStrip('qc', 'কোয়ালিটি চেকার', 'Quality Verification')}
                onBlockedAction={(msg) => reportBlockedAction(msg, 'Quality Checker')}
                onUpdateRequirements={(patch) =>
                  setQcRequirements((prev) => ({ ...prev, ...patch }))
                }
                onReprocessAll={() => runBatch()}
                onManualOverride={(id, status: QCStatus | null, note) =>
                  setItems((prev) =>
                    prev.map((it) =>
                      it.id === id ? { ...it, manualQcStatus: status, manualQcNote: note } : it
                    )
                  )
                }
              />
            </ModuleErrorBoundary>
          )}

          {activeTab === 'approvals' && (
            <ModuleErrorBoundary moduleName="Approval Management">
              <ApprovalManagementView
                language={language}
                records={approvalRecords}
                items={items}
                currentRole={currentRole}
                permissions={permissions}
                wingBarNode={renderWingBar('approvals', 'ডিজাইন অ্যাপ্রুভাল', 'Approval Management')}
                taskAiStripNode={renderTaskAiStrip('approvals', 'কন্টেন্ট ও অ্যাপ্রুভাল', 'Approval Workflow')}
                onStatusChange={(recordId, newStatus: DesignApprovalStatus, comment) => {
                  setApprovalRecords((prev) =>
                    prev.map((rec) => {
                      if (rec.id !== recordId) return rec;
                      const nextVersionNum = rec.versions.length + 1;
                      if (newStatus === 'Approved') {
                        setApprovedTemplateIds((a) =>
                          Array.from(new Set([...a, rec.sourceTemplateId]))
                        );
                      }
                      return {
                        ...rec,
                        status: newStatus,
                        updatedAt: Date.now(),
                        versions: [
                          ...rec.versions,
                          {
                            version: nextVersionNum,
                            savedAt: Date.now(),
                            authorRole: currentRole,
                            note: comment || `Transitioned to ${newStatus}`,
                            width: rec.width,
                            height: rec.height,
                            layers: JSON.parse(JSON.stringify(rec.layers)),
                          },
                        ],
                        comments: [
                          ...rec.comments,
                          {
                            id: `cm-${Date.now()}`,
                            author: actorName,
                            role: currentRole,
                            action: newStatus,
                            comment: comment || `Marked as ${newStatus}`,
                            timestamp: Date.now(),
                          },
                        ],
                      };
                    })
                  );
                  recordActivity(
                    newStatus === 'Approved'
                      ? 'Approve'
                      : newStatus === 'Rejected'
                      ? 'Reject'
                      : 'Request Changes',
                    `Approval #${recordId} -> ${newStatus}`
                  );
                }}
                onRestoreVersion={(recordId, versionNumber) => {
                  setApprovalRecords((prev) =>
                    prev.map((rec) => {
                      if (rec.id !== recordId) return rec;
                      const targetV = rec.versions.find((v) => v.version === versionNumber);
                      if (!targetV) return rec;
                      return {
                        ...rec,
                        width: targetV.width,
                        height: targetV.height,
                        layers: JSON.parse(JSON.stringify(targetV.layers)),
                        updatedAt: Date.now(),
                      };
                    })
                  );
                  setBannerNotice(`Restored approval design to version v${versionNumber}.`);
                }}
                onDuplicateDesignRecord={(recordId) => {
                  if (!canDuplicateProjectOrTpl) {
                    reportBlockedAction(BANGLA_WORKFLOW_MESSAGES.copyLocked, 'Duplicate Approval Record');
                    return;
                  }
                  const orig = approvalRecords.find((r) => r.id === recordId);
                  if (!orig) return;
                  const copy: DesignApprovalRecord = {
                    ...JSON.parse(JSON.stringify(orig)),
                    id: `appr-${Date.now()}`,
                    title: `${orig.title} (Duplicate)`,
                    status: 'Draft',
                    createdAt: Date.now(),
                    updatedAt: Date.now(),
                  };
                  setApprovalRecords((prev) => [copy, ...prev]);
                }}
                onEditDesignRecord={(record) => {
                  if (!hasTabWriteAccess('approvals')) {
                    reportBlockedAction(BANGLA_WORKFLOW_MESSAGES.noAccess, record.title);
                    return;
                  }
                  const newId = `tpl-appr-edit-${Date.now()}`;
                  const created: DesignTemplate = {
                    id: newId,
                    name: `${record.title} (Editable)`,
                    wing: record.wing,
                    category: record.category,
                    deviceType: record.deviceType,
                    recommendedPlatform: 'WEBSITE',
                    baseWidth: record.width,
                    baseHeight: record.height,
                    isCustom: true,
                    brandId: activeBrand.id,
                    layers: JSON.parse(JSON.stringify(record.layers)),
                  };
                  setCustomTemplates((prev) => [created, ...prev]);
                  setActiveTemplateId(newId);
                  setConfig((c) => ({
                    ...c,
                    executionMode: 'single-preset',
                    width: record.width,
                    height: record.height,
                  }));
                  setActiveTab('studio');
                }}
                onBulkApproveDuplicateImages={(approve) => {
                  setItems((prev) =>
                    prev.map((it) =>
                      it.isDuplicate
                        ? { ...it, duplicateApproval: approve ? 'approved' : 'rejected' }
                        : it
                    )
                  );
                }}
                onToggleSingleDuplicateImage={(id, approve) =>
                  handleApproveDuplicateInline(id, approve ? 'approved' : 'rejected')
                }
              />
            </ModuleErrorBoundary>
          )}

          {activeTab === 'export' && (
            <ModuleErrorBoundary moduleName="Export Center">
              <ExportCenterView
                language={language}
                items={items}
                brands={brands}
                activeBrandId={activeBrandId}
                folderStructure={config.exportFolderStructure || 'by-platform'}
                canExport={permissions.canExportDownload}
                wingBarNode={renderWingBar('export', 'ডাউনলোড সেন্টার', 'Download Center')}
                taskAiStripNode={renderTaskAiStrip('export', 'এক্সপোর্ট ও ডাউনলোড', 'Export & Download')}
                onDownloadingChange={setIsExportDownloading}
                onBlockedAction={(msg) => reportBlockedAction(msg, 'Export Center')}
                onChangeFolderStructure={(exportFolderStructure) =>
                  setConfig((prev) => ({ ...prev, exportFolderStructure }))
                }
                onRecordDownload={(count, summary) => {
                  setTotalDownloadsCount((n) => n + count);
                  recordActivity('Download', summary);
                }}
              />
            </ModuleErrorBoundary>
          )}

          {activeTab === 'brands' && (
            <ModuleErrorBoundary moduleName="Brands & Assets">
              <BrandsView
                brands={brands}
                activeBrandId={activeBrandId}
                canDelete={canDeleteProject}
                isReadOnlyPreview={!hasTabWriteAccess('brands')}
                externalSearchQuery={globalWingSearchQuery}
                wingBarNode={renderWingBar('brands', 'ব্র্যান্ড অ্যাসেট ও ওয়াটারমার্ক', 'Brand Assets & Watermark')}
                taskAiStripNode={renderTaskAiStrip('brands', 'ব্র্যান্ড লোগো ও ওয়াটারমার্ক', 'Brand Logo & Watermark')}
                onBlockedAction={(msg) => reportBlockedAction(msg, 'Brands')}
                onSelectActiveBrand={setActiveBrandId}
                onAddBrand={(name) => {
                  const id = `brand-${Date.now()}`;
                  const created: BrandProfile = {
                    id,
                    name,
                    isDefaultPreset: false,
                    logoDataUrl: null,
                    primaryColor: '#0F172A',
                    secondaryColor: '#475569',
                    accentColor: '#1D4ED8',
                    fontFamily: 'Plus Jakarta Sans',
                    defaultPresetIds: ['pdf-ecom-product'],
                    watermark: {
                      enabled: false,
                      position: 'bottom-right',
                      opacity: 0.85,
                      scalePercent: 14,
                      marginPercent: 4,
                    },
                    notes: '',
                  };
                  setBrands((prev) => [...prev, created]);
                  setActiveBrandId(id);
                }}
                onUpdateBrand={(id, patch) => {
                  const targetBrand = brands.find((b) => b.id === id);
                  if (targetBrand?.isDefaultPreset && !isSuperAdmin) {
                    reportBlockedAction(
                      language === 'bn'
                        ? 'অফিশিয়াল কোম্পানি উইং এডিট বা পরিবর্তন করা অ্যাডমিন দ্বারা লক করা আছে।'
                        : 'Official Company Wing editing is locked by Super Admin.',
                      `Edit Official Wing ${targetBrand.name}`
                    );
                    return;
                  }
                  setBrands((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
                }}
                onDeleteBrand={(id) => {
                  if (!canDeleteProject) {
                    reportBlockedAction(BANGLA_WORKFLOW_MESSAGES.deleteLocked, `Delete Brand ${id}`);
                    return;
                  }
                  setBrands((prev) => {
                    const next = prev.filter((b) => b.id !== id);
                    if (activeBrandId === id && next[0]) setActiveBrandId(next[0].id);
                    return next;
                  });
                }}
              />
            </ModuleErrorBoundary>
          )}

          {activeTab === 'projects' && (
            <ModuleErrorBoundary moduleName="Projects & Workspace">
              <ProjectsView
                language={language}
                projects={projects}
                activeProjectId={activeProjectId}
                items={items}
                approvalRecords={approvalRecords}
                processingHistory={processingHistory}
                activityLog={activityLog}
                actorName={actorName}
                actorRole={currentRole}
                syncWebhookUrl={syncWebhookUrl}
                lastSyncAt={lastSyncAt}
                canDuplicateProject={canDuplicateProjectOrTpl}
                canDeleteProject={canDeleteProject}
                canDownload={permissions.canExportDownload}
                canUseTeamSync={isSuperAdmin && enabledTools.teamSync}
                isReadOnlyPreview={!hasTabWriteAccess('projects')}
                wingBarNode={renderWingBar('projects', 'প্রজেক্ট ম্যানেজমেন্ট', 'Project Management')}
                taskAiStripNode={renderTaskAiStrip('projects', 'প্রজেক্ট ওয়ার্কফ্লো', 'Project Workflow')}
                onBlockedAction={(msg) => reportBlockedAction(msg, 'Projects')}
                onSaveWebhookUrl={setSyncWebhookUrl}
                onApplySyncedState={(merged) => {
                  setProjects(merged.projects);
                  setApprovalRecords(merged.approvalRecords);
                  setProcessingHistory(merged.processingHistory);
                  setActivityLog(merged.activityLog);
                  setItems(merged.items);
                  setLastSyncAt(merged.syncedAt);
                  recordActivity('Project Save', merged.summaryText);
                  setBannerNotice(merged.summaryText);
                }}
                onCreateProject={(name, wing) => {
                  const created: StudioProjectRecord = {
                    id: `proj-${Date.now()}`,
                    name,
                    createdAt: Date.now(),
                    updatedAt: Date.now(),
                    createdBy: actorName,
                    wing,
                    selectedCategories: [activeTemplate.category],
                    selectedTemplateIds,
                    selectedBackgroundIds,
                    targetCount: items.length || 20,
                    generatedCount: items.filter((i) => i.processed).length,
                    approvalStatus: 'Draft',
                    configSnapshot: config,
                  };
                  setProjects((prev) => [created, ...prev]);
                  setActiveProjectId(created.id);
                  recordActivity('Project Save', `Saved project "${name}"`);
                  setBannerNotice(`Project "${name}" saved.`);
                }}
                onOpenProject={(projectId) => {
                  const p = projects.find((x) => x.id === projectId);
                  if (!p) return;
                  setActiveProjectId(p.id);
                  setConfig(p.configSnapshot);
                  if (p.selectedTemplateIds.length) setSelectedTemplateIds(p.selectedTemplateIds);
                  setBannerNotice(`Loaded project "${p.name}".`);
                }}
                onDuplicateProject={(projectId) => {
                  if (!canDuplicateProjectOrTpl) {
                    reportBlockedAction(BANGLA_WORKFLOW_MESSAGES.copyLocked, `Duplicate Project ${projectId}`);
                    return;
                  }
                  const orig = projects.find((x) => x.id === projectId);
                  if (!orig) return;
                  const copy: StudioProjectRecord = {
                    ...JSON.parse(JSON.stringify(orig)),
                    id: `proj-${Date.now()}`,
                    name: `${orig.name} (Copy)`,
                    createdAt: Date.now(),
                    updatedAt: Date.now(),
                  };
                  setProjects((prev) => [copy, ...prev]);
                  recordActivity('Project Save', `Duplicated project "${orig.name}"`);
                }}
                onDeleteProject={(projectId) => {
                  if (!canDeleteProject) {
                    reportBlockedAction(BANGLA_WORKFLOW_MESSAGES.deleteLocked, `Delete Project ${projectId}`);
                    return;
                  }
                  setProjects((prev) => prev.filter((x) => x.id !== projectId));
                  recordActivity('Project Save', `Deleted project ${projectId}`);
                }}
                onExportProjectsJson={() => {
                  const blob = new Blob(
                    [
                      JSON.stringify(
                        {
                          projects,
                          customTemplates,
                          customDimensions,
                          customBackgrounds,
                          approvalRecords,
                        },
                        null,
                        2
                      ),
                    ],
                    { type: 'application/json' }
                  );
                  const fileName = `allura_projects_backup_${new Date().toISOString().slice(0, 10)}.json`;
                  void triggerBlobDownload(blob, fileName, 5000)
                    .then(() => {
                      setTotalDownloadsCount((n) => n + 1);
                      recordActivity('Download', `Exported ${fileName}`);
                    })
                    .catch(() => {});
                }}
                onImportProjectsJson={(file) => {
                  const reader = new FileReader();
                  reader.onload = () => {
                    try {
                      const parsed = JSON.parse(String(reader.result));
                      const mergeById = <T extends { id: string }>(incoming: T[], prev: T[]) => {
                        const map = new Map<string, T>();
                        prev.forEach((item) => map.set(item.id, item));
                        incoming.forEach((item) => map.set(item.id, item));
                        return Array.from(map.values());
                      };
                      let restoredCount = 0;
                      if (Array.isArray(parsed.projects)) {
                        setProjects((prev) => mergeById(parsed.projects, prev));
                        restoredCount += parsed.projects.length;
                      }
                      if (Array.isArray(parsed.customTemplates)) {
                        setCustomTemplates((prev) => mergeById(parsed.customTemplates, prev));
                      }
                      if (Array.isArray(parsed.customDimensions)) {
                        setCustomDimensions((prev) => mergeById(parsed.customDimensions, prev));
                      }
                      if (Array.isArray(parsed.customBackgrounds)) {
                        setCustomBackgrounds((prev) => mergeById(parsed.customBackgrounds, prev));
                      }
                      if (Array.isArray(parsed.approvalRecords)) {
                        setApprovalRecords((prev) => mergeById(parsed.approvalRecords, prev));
                      }
                      setBannerNotice(`Recovered ${restoredCount} project(s) & workspace assets from JSON backup.`);
                      recordActivity('Project Save', `Recovered ${restoredCount} projects from JSON backup`);
                    } catch {
                      setBannerNotice('Invalid JSON project backup file.');
                    }
                  };
                  reader.readAsText(file);
                }}
              />
            </ModuleErrorBoundary>
          )}

          {activeTab === 'history' && (
            <ModuleErrorBoundary moduleName="Processing History">
              <HistoryView language={language} history={processingHistory} />
            </ModuleErrorBoundary>
          )}

          {isSuperAdmin && activeTab === 'activity' && (
            <ModuleErrorBoundary moduleName="Activity Log">
              <ActivityLogView
                language={language}
                logs={activityLog}
                processingHistory={processingHistory}
                approvalRecords={approvalRecords}
                activeActorName={actorName}
                activeRole={currentRole}
                isSuperAdmin={isSuperAdmin}
              />
            </ModuleErrorBoundary>
          )}

          {isSuperAdmin && activeTab === 'settings' && (
            <ModuleErrorBoundary moduleName="Settings & Permissions">
              <SettingsPermissionsView
                language={language}
                onChangeLanguage={setLanguage}
                currentRole={currentRole}
                actorName={actorName}
                isSuperAdmin={isSuperAdmin}
                canConnectTools={canConnectTools}
                canvaToolEnabled={enabledTools.canva}
                onChangeRole={(role) => {
                  if (!isSuperAdmin) return;
                  setCurrentRole(role);
                }}
                onChangeActorName={(name) => {
                  if (!isSuperAdmin) return;
                  setActorName(name);
                }}
                rolePermissions={rolePermissions}
                onToggleRolePermission={(role, key) => {
                  if (!isSuperAdmin) return;
                  setRolePermissions((prev) => ({
                    ...prev,
                    [role]: { ...prev[role], [key]: !prev[role][key] },
                  }));
                }}
                activeBrand={activeBrand}
                onImportCanvaTemplates={(imported, openFirstInStudio) => {
                  if (imported.length === 0) return;
                  setCustomTemplates((prev) => {
                    const map = new Map(prev.map((t) => [t.id, t]));
                    imported.forEach((t) => map.set(t.id, t));
                    return Array.from(map.values());
                  });
                  recordActivity(
                    'Design Edit',
                    `Imported ${imported.length} Canva design template(s) into workspace`
                  );
                  if (openFirstInStudio) {
                    setActiveTemplateId(imported[0].id);
                    setActiveTab('studio');
                  }
                  setBannerNotice(
                    `Imported ${imported.length} Canva template(s) into AlluraVentures Global workspace.`
                  );
                }}
                deepLinkSector={deepLinkTarget?.tab === 'settings' ? deepLinkTarget.sector || null : null}
              />
            </ModuleErrorBoundary>
          )}

          {activeTab === 'master-automation' && (
            <ModuleErrorBoundary moduleName="Master Wings Automation Engine">
              <MasterWingsAutomationEngine
                language={language}
                currentMemberEmail={currentUser.identifier}
                onSelectWing={(wingName) => {
                  const match = brands.find((b) => b.name === wingName);
                  if (match) setActiveBrandId(match.id);
                }}
              />
            </ModuleErrorBoundary>
          )}

          {activeTab === 'order-tracker' && (
            <ModuleErrorBoundary moduleName="Customer Query & Order Tracker">
              <CustomerQueryAndOrderTracker
                language={language}
                currentMemberEmail={currentUser.identifier}
              />
            </ModuleErrorBoundary>
          )}

          {isSuperAdmin && activeTab === 'whitelist-admin' && (
            <ModuleErrorBoundary moduleName="Super Admin 20-Email Whitelist">
              <SuperAdminWhitelistManagerView
                language={language}
                currentMemberEmail={currentUser.identifier}
              />
            </ModuleErrorBoundary>
          )}

          {isSuperAdmin && activeTab === 'admin-control' && (
            <ModuleErrorBoundary moduleName="Admin Control Tower">
              <AdminControlTowerView
                language={language}
                currentUser={currentUser}
                enabledTools={enabledTools}
                customFilters={customFilters}
                deepLink={deepLinkTarget}
                onGlobalConfigSaved={handleGlobalConfigSaved}
                onOpenSelfTestModal={() => setShowSelfTestModal(true)}
                onOpenCanvaSettings={() => setActiveTab('settings')}
                brands={brands}
                customTemplates={customTemplates}
                customBackgrounds={customBackgrounds}
                customDimensions={customDimensions}
                projects={projects}
                onRestoreSnapshot={handleRestoreSnapshot}
              />
            </ModuleErrorBoundary>
          )}
          </Suspense>
        </main>
      </div>

      {showAccountModal && currentUser && (
        <Suspense fallback={null}>
          <MyAccountChangeModal
            language={language}
            user={currentUser}
            prefillRequest={prefillAccessRequest}
            onUserUpdated={(updated) => setCurrentUser(updated)}
            onClose={() => {
              setShowAccountModal(false);
              setPrefillAccessRequest(null);
            }}
          />
        </Suspense>
      )}

      {isSuperAdmin && adminDownloadPrompt && (
        <Suspense fallback={null}>
          <AdminDownloadPromptModal
            language={language}
            fileName={adminDownloadPrompt.fileName}
            fileSizeBytes={adminDownloadPrompt.fileSizeBytes}
            adminInboxEmail={adminInboxEmail}
            onDecision={(send) => {
              const resolver = adminDownloadPrompt.resolve;
              setAdminDownloadPrompt(null);
              resolver(send ? 'send' : 'local-only');
            }}
            onCancel={() => {
              const resolver = adminDownloadPrompt.resolve;
              setAdminDownloadPrompt(null);
              resolver('cancel');
            }}
          />
        </Suspense>
      )}

      {pendingApprovalBatch && (
        <Suspense fallback={null}>
          <DuplicateApprovalModal
            pendingDuplicates={items.filter(
              (i) =>
                pendingApprovalBatch.targetIds.includes(i.id) &&
                i.isDuplicate &&
                i.duplicateApproval === 'pending'
            )}
            uniqueCount={
              items.filter(
                (i) =>
                  pendingApprovalBatch.targetIds.includes(i.id) &&
                  (!i.isDuplicate || i.duplicateApproval === 'approved')
              ).length
            }
            onConfirmDecision={handleDuplicateModalDecision}
            onClose={() => setPendingApprovalBatch(null)}
          />
        </Suspense>
      )}

      {showSelfTestModal && (
        <Suspense fallback={null}>
          <SelfTestBenchmarkModal
            language={language}
            brand={activeBrand}
            items={items}
            onClose={() => setShowSelfTestModal(false)}
          />
        </Suspense>
      )}

      {showHealthSafetyModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto border border-slate-200">
            <SystemHealthPanel
              language={language}
              isSuperAdmin={isSuperAdmin}
              brands={brands}
              customTemplates={customTemplates}
              customBackgrounds={customBackgrounds}
              customDimensions={customDimensions}
              projects={projects}
              onRestoreSnapshot={handleRestoreSnapshot}
              onCloseModal={() => setShowHealthSafetyModal(false)}
            />
          </div>
        </div>
      )}

      {showDemoPpt && (
        <Suspense fallback={null}>
          <InteractiveDemoPptModal
            isOpen={showDemoPpt}
            onClose={() => setShowDemoPpt(false)}
            language={language}
          />
        </Suspense>
      )}

      <FloatingVoiceAssistant
        language={language}
        onCommandReceived={handleVoiceCommand}
      />

      <InstallAppModal
        language={language}
        isOpen={showInstallModal && !deferredInstallPrompt && !isAppInstalled}
        onClose={() => setShowInstallModal(false)}
      />
    </div>
  );
}
