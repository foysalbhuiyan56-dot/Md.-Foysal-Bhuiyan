export type PlatformCategory =
  | 'WEBSITE'
  | 'GOOGLE'
  | 'META'
  | 'FACEBOOK'
  | 'INSTAGRAM'
  | 'LINKEDIN'
  | 'YOUTUBE'
  | 'TIKTOK'
  | 'WHATSAPP'
  | 'MESSENGER'
  | 'IMO'
  | 'X'
  | 'CUSTOM';

export type MultiPlatformId =
  | 'google'
  | 'meta'
  | 'facebook'
  | 'youtube'
  | 'linkedin'
  | 'instagram'
  | 'tiktok'
  | 'whatsapp'
  | 'messenger'
  | 'imo'
  | 'website';

export type WingWorkStatus =
  | 'saved'
  | 'edit'
  | 'not-saved'
  | 'access-given'
  | 'access-denied'
  | 'requested';

export interface WingNotificationItem {
  id: string;
  wing: string;
  kind: 'download' | 'running' | 'no-access' | 'request-sent' | 'request-received' | 'saved' | 'not-saved' | 'blocked';
  messageBn: string;
  messageEn: string;
  timestamp: number;
}

export interface MultiPlatformPublishConfig {
  selectedPlatforms: MultiPlatformId[];
  customizeMode: boolean;
  customWidth: number;
  customHeight: number;
  customRatioLabel: string;
  customDpi: number;
  customBrightness: number; // 100 = normal (range 50..150)
  customContrast: number;   // 100 = normal
  customSaturation: number; // 100 = normal
  customSharpness: number;  // 0..100
  customFormat: OutputFormat;
  customMaxFileSizeKB: number | null;
}

export type StudioWing = 'website' | 'social' | 'branding' | 'product';

export type DeviceTargetType =
  | 'Desktop'
  | 'Laptop'
  | 'Tablet'
  | 'Mobile Portrait'
  | 'Mobile Landscape'
  | 'Square';

export type PdfSpecGroup =
  | 'ecommerce'
  | 'profile'
  | 'cover'
  | 'feed'
  | 'reels-stories'
  | 'video-youtube'
  | 'legacy';

export type OutputFormat = 'jpg' | 'jpeg' | 'png' | 'webp' | 'avif';

export type FitMode = 'crop-fill' | 'fit-inside' | 'stretch' | 'center-crop' | 'background-fill';

export type AlignmentMode =
  | 'center'
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right';

export type QCStatus = 'PASS' | 'WARNING' | 'FAIL';

export type DuplicateApprovalState = 'not-duplicate' | 'pending' | 'approved' | 'rejected';

export type DesignApprovalStatus =
  | 'Draft'
  | 'Submitted'
  | 'Under Review'
  | 'Changes Requested'
  | 'Approved'
  | 'Rejected'
  | 'Archived';

export type EmployeeRole =
  | 'Administrator'
  | 'Designer'
  | 'Editor'
  | 'Reviewer'
  | 'Approver'
  | 'Viewer';

export type UILanguage = 'bn' | 'en';

export type ExecutionMode = 'pdf-suite' | 'single-preset';

export type ExportFolderStructure = 'by-file' | 'by-platform';

export type NavigationTab =
  | 'overview'
  | 'website-studio'
  | 'social-studio'
  | 'branding-studio'
  | 'product-studio'
  | 'master-automation'
  | 'whitelist-admin'
  | 'order-tracker'
  | 'upload'
  | 'presets'
  | 'templates'
  | 'backgrounds'
  | 'brands'
  | 'bulk-generator'
  | 'studio'
  | 'qc'
  | 'approvals'
  | 'export'
  | 'projects'
  | 'history'
  | 'activity'
  | 'settings'
  | 'admin-control'
  | 'ai-tools'
  | 'google-images'
  | 'access-studio'
  | 'gmail-controller';

export type FileCompatibilityTier =
  | 'directly-supported'
  | 'supported-conversion'
  | 'unsupported-external';

export type PatternKind =
  | 'none'
  | 'dots'
  | 'grid'
  | 'diagonal'
  | 'waves'
  | 'radial-glow'
  | 'spotlight'
  | 'arch';

export interface SizePreset {
  id: string;
  platform: PlatformCategory;
  name: string;
  width: number;
  height: number;
  ratioLabel: string;
  description: string;
  specSource?: 'pdf' | 'legacy' | 'website-wing' | 'social-wing' | 'worldwide';
  pdfGroup?: PdfSpecGroup;
  safeZoneNote?: string;
  formatNote?: string;
  deviceType?: DeviceTargetType;
  categoryName?: string;
}

export interface CustomDimensionPreset {
  id: string;
  name: string;
  width: number;
  height: number;
  dpi: number;
  ratioLabel: string;
  orientation: 'Landscape' | 'Portrait' | 'Square';
  safeZonePercent: number;
  marginPx: number;
  paddingPx: number;
  appliedCategories: string[];
  createdAt: number;
}

export interface CropRegion {
  /** Normalized 0..1 coordinates relative to original image */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ImageFilters {
  brightness: number; // 100 = normal
  contrast: number;   // 100 = normal
  saturation: number; // 100 = normal
  sharpness: number;  // 0..100
}

export type BatchSizeLimit = 50 | 100 | 250 | 500 | 2000;

export type MemoryPressureLevel = 'low' | 'moderate' | 'high';

export interface BatchTelemetryState {
  completed: number;
  total: number;
  succeeded: number;
  failed: number;
  skipped: number;
  currentChunk: number;
  totalChunks: number;
  adaptiveChunkSize: number;
  adaptiveConcurrency: number;
  memoryPressure: MemoryPressureLevel;
  heapUsedMB: number | null;
  heapLimitMB: number | null;
  peakHeapMB: number;
  quotaUsedMB?: number | null;
  quotaTotalMB?: number | null;
  elapsedMs: number;
  paused: boolean;
}

export interface BatchRecoveryCheckpoint {
  runId: string;
  startedAt: number;
  updatedAt: number;
  status: 'running' | 'paused' | 'interrupted';
  batchSizeLimit: BatchSizeLimit;
  configSignature: string;
  targetIds: string[];
  completedIds: string[];
  failedIds: string[];
  totalCount: number;
  categorySummary: string;
  configSnapshot: ProcessingConfig;
}

export interface ProcessingConfig {
  activePresetId: string;
  executionMode: ExecutionMode;
  enabledPdfPresetIds: string[];
  exportFolderStructure: ExportFolderStructure;
  platform: PlatformCategory;
  width: number;
  height: number;
  dpi: number;
  safeZonePercent: number;
  marginPx: number;
  customRatio: string;
  maintainAspectRatio: boolean;
  fitMode: FitMode;
  backgroundFillColor: string;
  transparentBackground: boolean;
  padding: number;
  alignment: AlignmentMode;
  format: OutputFormat;
  qualityPreset: 100 | 95 | 90 | 85 | 80 | 'custom';
  quality: number;
  maxFileSizeKB: number | null;
  srgbOutput: boolean;
  stripMetadata: boolean;
  preserveOriginals: boolean;
  concurrency: number;
  batchSizeLimit: BatchSizeLimit;
  skipAlreadyProcessed: boolean;
  applyActiveTemplateInBulk: boolean;
  applyBrandLogoInBulk: boolean;
  protectProductCenterZone: boolean;
  filters: ImageFilters;
}

export interface QCCheckDetail {
  id: string;
  label: string;
  kind: 'technical' | 'heuristic';
  status: QCStatus;
  measuredValue: string;
  requirement: string;
  note: string;
}

export interface QCReport {
  overallStatus: QCStatus;
  checkedAt: string;
  checks: QCCheckDetail[];
  metrics: {
    outputWidth: number;
    outputHeight: number;
    outputRatio: number;
    targetRatio: number;
    fileSizeBytes: number;
    laplacianVariance: number;
    upscaleFactor: number;
    borderWhitePercent: number;
    hasTransparency: boolean;
    blockinessScore: number;
    productCenterCoverage: number;
    detectedInputProfile: string;
  };
}

export interface QCRequirements {
  minWidth: number;
  minHeight: number;
  requiredRatio: string;
  ratioTolerance: number;
  requiredFormat: OutputFormat | 'any';
  minQualitySetting: number;
  maxFileSizeKB: number | null;
  requireWhiteBackground: boolean;
  whiteBgThresholdPercent: number;
  minSharpnessVariance: number;
  disallowUpscalingAbove: number;
  disallowTransparency: boolean;
  maxBlockinessScore: number;
}

export interface ProcessedOutputMeta {
  outputFileName: string;
  width: number;
  height: number;
  ratioLabel: string;
  format: OutputFormat;
  fileSize: number;
  qualityUsed: number;
  platformFolder: PlatformCategory;
  brandId: string;
  durationMs: number;
  previewThumbUrl: string;
  templateId: string | null;
  categoryName?: string;
  deviceType?: DeviceTargetType;
  projectId?: string;
}

export interface ProcessedVariantOutput extends ProcessedOutputMeta {
  presetId: string;
  presetName: string;
  storageKey: string;
  qc: QCReport | null;
  manualQcStatus: QCStatus | null;
}

export interface FileInspectionMeta {
  compatibilityTier: FileCompatibilityTier;
  detectedSignature: string;
  extensionMatched: boolean;
  securityNoteBn: string;
  securityNoteEn: string;
  durationSec?: number;
  pageCount?: number;
  archiveEntriesCount?: number;
  fileGroup: 'image' | 'document' | 'design' | 'video' | 'audio' | 'archive';
}

export interface StudioImageItem {
  id: string;
  fileName: string;
  originalFormat: string;
  mimeType: string;
  fileSize: number;
  width: number;
  height: number;
  aspectRatioLabel: string;
  hashKey: string;
  contentFingerprint?: string;
  isDuplicate: boolean;
  duplicateOfId?: string | null;
  duplicateOfFileName?: string | null;
  duplicateReason?: string | null;
  duplicateApproval: DuplicateApprovalState;
  selected: boolean;
  thumbUrl: string;
  addedAt: number;
  cropOverride: CropRegion | null;
  filtersOverride: ImageFilters | null;
  textOverride: Record<string, string> | null;
  status: 'idle' | 'queued' | 'processing' | 'done' | 'error';
  errorMessage: string | null;
  processed: ProcessedOutputMeta | null;
  processedVariants?: ProcessedVariantOutput[];
  qc: QCReport | null;
  manualQcStatus: QCStatus | null;
  manualQcNote: string;
  lastConfigSignature?: string;
  inspection?: FileInspectionMeta;
}

export type LayerType = 'background' | 'product' | 'shape' | 'text' | 'icon' | 'logo';

export interface DesignLayer {
  id: string;
  type: LayerType;
  name: string;
  visible: boolean;
  locked: boolean;
  /** Position and size as percentage (0..100) of canvas width/height */
  x: number;
  y: number;
  width: number;
  height: number;
  opacity: number; // 0..1
  rotation: number; // degrees
  flipX?: boolean;
  flipY?: boolean;
  // Background / Shape props
  fillType?: 'solid' | 'gradient' | 'image';
  fillColor?: string;
  gradientStart?: string;
  gradientEnd?: string;
  gradientAngle?: number;
  backgroundImageDataUrl?: string | null;
  patternKind?: PatternKind;
  patternColor?: string;
  patternOpacity?: number;
  overlayColor?: string;
  overlayOpacity?: number;
  shapeKind?: 'rect' | 'rounded-rect' | 'circle' | 'line' | 'frame';
  borderRadius?: number;
  strokeColor?: string;
  strokeWidth?: number;
  shadowBlur?: number;
  shadowColor?: string;
  shadowOffsetY?: number;
  // Text props
  text?: string;
  fontFamily?: string;
  fontSize?: number; // scaled relative to 1000px base canvas
  fontWeight?: '400' | '500' | '600' | '700';
  textColor?: string;
  textAlign?: 'left' | 'center' | 'right';
  letterSpacing?: number;
  lineHeight?: number;
  // Icon props
  iconName?: 'star' | 'check' | 'shield' | 'leaf' | 'truck' | 'tag' | 'award' | 'sparkles';
  iconColor?: string;
  // Product layer props
  productPadding?: number;
  productBorderRadius?: number;
  productShadow?: boolean;
  removeWhiteBgThreshold?: number; // 0 = off, 15..60 = near-white cutout tolerance
}

export type WebsiteTemplateCategory =
  | 'Central Hero Banner'
  | 'Homepage Slider'
  | 'Offer and Promotional Banner'
  | 'Category Banner'
  | 'Brand Banner'
  | 'Popup Banner'
  | 'Logo and Brand Identity'
  | 'Product Promotional Banner'
  | 'Desktop Website Banner'
  | 'Mobile Website Banner'
  | 'Campaign and Seasonal Banner'
  | 'Trust and Service Banner';

export type TemplateCategory =
  | WebsiteTemplateCategory
  | 'Product Promotion'
  | 'Product Features'
  | 'Product Benefits'
  | 'Product Information'
  | 'Product Launch'
  | 'Brand Awareness'
  | 'Facebook Post'
  | 'Facebook Cover'
  | 'Facebook Story'
  | 'Instagram Post'
  | 'Instagram Story'
  | 'Instagram Reel Cover'
  | 'Reels Cover'
  | 'LinkedIn Post'
  | 'LinkedIn Cover'
  | 'YouTube Thumbnail'
  | 'YouTube Channel Art'
  | 'Pinterest Pin'
  | 'Logo Design'
  | 'Brand Identity'
  | 'Business Card'
  | 'Letterhead'
  | 'Corporate Stationery'
  | 'Product Packaging'
  | 'Product Label'
  | 'Promotional Poster'
  | 'Corporate Presentation'
  | 'Brand Guideline'
  | 'Product Image'
  | 'Product Feature Graphic'
  | 'Product Specification Graphic'
  | 'Product Comparison Graphic'
  | 'Product Lifestyle Creative'
  | 'Product Background Replacement'
  | 'Product Catalogue Image'
  | 'Website Product Graphics'
  | 'Custom Social Media Design';

export interface DesignTemplate {
  id: string;
  name: string;
  nameBn?: string;
  wing?: StudioWing;
  category: TemplateCategory;
  styleTag?: string;
  inspirationRef?: string;
  deviceType?: DeviceTargetType;
  colorFamily?: string;
  recommendedPlatform: PlatformCategory;
  baseWidth: number;
  baseHeight: number;
  ratioLabel?: string;
  isCustom: boolean;
  isExclusive?: boolean;
  isFavorite?: boolean;
  isApproved?: boolean;
  brandId: string | null;
  layers: DesignLayer[];
}

export type BackgroundCollectionName =
  | 'Solid Colors'
  | 'Gradient Backgrounds'
  | 'Abstract Designs'
  | 'Minimalist Backgrounds'
  | 'Premium Corporate'
  | 'Modern E-commerce'
  | 'Nature and Organic'
  | 'Food and Grocery'
  | 'Beauty and Cosmetics'
  | 'Electronics'
  | 'Medical and Healthcare'
  | 'Seasonal and Festival'
  | 'Promotional'
  | 'Texture and Pattern'
  | 'Custom Uploaded Backgrounds';

export interface BackgroundPreset {
  id: string;
  name: string;
  nameBn: string;
  collection: BackgroundCollectionName;
  fillType: 'solid' | 'gradient' | 'image';
  fillColor: string;
  gradientStart: string;
  gradientEnd: string;
  gradientAngle: number;
  patternKind: PatternKind;
  patternColor: string;
  patternOpacity: number;
  overlayColor?: string;
  overlayOpacity?: number;
  imageDataUrl?: string | null;
  isCustom?: boolean;
}

export interface DesignVersionSnapshot {
  version: number;
  savedAt: number;
  authorRole: EmployeeRole;
  note: string;
  width: number;
  height: number;
  layers: DesignLayer[];
}

export interface ApprovalComment {
  id: string;
  author: string;
  role: EmployeeRole;
  action: DesignApprovalStatus | 'Comment';
  comment: string;
  timestamp: number;
}

export interface DesignApprovalRecord {
  id: string;
  title: string;
  sourceTemplateId: string;
  sourceTemplateName: string;
  category: TemplateCategory;
  wing: StudioWing;
  deviceType: DeviceTargetType;
  width: number;
  height: number;
  status: DesignApprovalStatus;
  createdBy: string;
  createdByRole: EmployeeRole;
  createdAt: number;
  updatedAt: number;
  layers: DesignLayer[];
  versions: DesignVersionSnapshot[];
  comments: ApprovalComment[];
}

export interface BulkCategorySelection {
  category: string;
  wing: StudioWing;
  enabled: boolean;
  quantity: number;
  templateId: string;
  backgroundId: string | null;
  width: number;
  height: number;
  primaryColor: string;
  accentColor: string;
  headlineOverride: string;
}

export interface WatermarkSettings {
  enabled: boolean;
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center';
  opacity: number;
  scalePercent: number;
  marginPercent: number;
}

export interface BrandProfile {
  id: string;
  name: string;
  isDefaultPreset: boolean;
  logoDataUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  fontFamily: string;
  defaultPresetIds: string[];
  watermark: WatermarkSettings;
  notes: string;
}

export interface StudioProjectRecord {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  createdBy: string;
  wing: StudioWing;
  selectedCategories: string[];
  selectedTemplateIds: string[];
  selectedBackgroundIds: string[];
  targetCount: number;
  generatedCount: number;
  approvalStatus: DesignApprovalStatus;
  configSnapshot: ProcessingConfig;
}

export interface ProcessingJobLog {
  id: string;
  startedAt: number;
  finishedAt: number;
  projectName: string;
  categorySummary: string;
  totalInputs: number;
  generatedOutputs: number;
  succeeded: number;
  failed: number;
  skipped?: number;
  elapsedMs?: number;
  peakHeapMB?: number;
  status: 'Completed' | 'Partial' | 'Canceled' | 'Paused';
  actorName: string;
  actorRole: EmployeeRole;
}

export interface EmployeeActivityEntry {
  id: string;
  timestamp: number;
  actorName: string;
  role: EmployeeRole;
  actionType:
    | 'Upload'
    | 'Design Create'
    | 'Design Edit'
    | 'Template Duplicate'
    | 'Submit Approval'
    | 'Approve'
    | 'Reject'
    | 'Request Changes'
    | 'Export'
    | 'Download'
    | 'Project Save'
    | 'Batch Process';
  summary: string;
  durationMs?: number;
}

export interface RolePermissions {
  canUpload: boolean;
  canEditDesign: boolean;
  canDuplicateTemplate: boolean;
  canSubmitApproval: boolean;
  canApproveOrReject: boolean;
  canExportDownload: boolean;
  canDeleteOrManageSettings: boolean;
}

export interface FormatSupportMap {
  jpg: boolean;
  jpeg: boolean;
  png: boolean;
  webp: boolean;
  avif: boolean;
}

export interface TeamSyncDeltaPayload {
  schemaVersion: 1;
  exportedAt: number;
  actorName: string;
  actorRole: EmployeeRole;
  projectSummary: {
    activeProjectId: string | null;
    totalItems: number;
    processedCount: number;
    qcPass: number;
    qcWarn: number;
    qcFail: number;
  };
  projects: StudioProjectRecord[];
  approvalRecords: DesignApprovalRecord[];
  processingHistory: ProcessingJobLog[];
  activityLog: EmployeeActivityEntry[];
  itemStatuses: Array<{
    id: string;
    fileName: string;
    status: string;
    manualQcStatus: QCStatus | null;
    manualQcNote: string;
    duplicateApproval: DuplicateApprovalState;
    qcStatus: QCStatus | null;
    updatedAt: number;
  }>;
}

