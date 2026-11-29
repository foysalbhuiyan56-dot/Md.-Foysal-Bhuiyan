import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Cpu,
  Crop,
  Edit2,
  FolderUp,
  Grid,
  List,
  Lock,
  Paintbrush,
  Pause,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import { BATCH_SIZE_OPTIONS, MAX_BATCH_IMAGES } from '../data/presets';
import {
  BatchSizeLimit,
  BatchTelemetryState,
  CropRegion,
  StudioImageItem,
  UILanguage,
} from '../types/studio';
import { formatBytes } from '../utils/imageHelpers';
import { getEffectiveQCStatus } from '../utils/exporter';
import { CropEditorModal } from './CropEditorModal';

interface UploadWorkspaceProps {
  language: UILanguage;
  items: StudioImageItem[];
  targetRatioStr: string;
  executionSummary: string;
  isUploading: boolean;
  uploadProgress: { done: number; total: number } | null;
  isProcessing: boolean;
  isPaused: boolean;
  processProgress: { completed: number; total: number; succeeded: number; failed: number } | null;
  batchTelemetry: BatchTelemetryState | null;
  concurrency: number;
  batchSizeLimit: BatchSizeLimit;
  skipAlreadyProcessed: boolean;
  canUpload?: boolean;
  canDelete?: boolean;
  isReadOnlyPreview?: boolean;
  wingBarNode?: React.ReactNode;
  taskAiStripNode?: React.ReactNode;
  onBlockedAction?: (msg: string) => void;
  onChangeConcurrency: (n: number) => void;
  onChangeBatchSizeLimit: (limit: BatchSizeLimit) => void;
  onToggleSkipAlreadyProcessed: (skip: boolean) => void;
  onFilesAdded: (files: File[]) => Promise<void>;
  onGenerateTestBatch: (count: number) => Promise<void>;
  onToggleSelect: (id: string) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onRemoveItem: (id: string) => void;
  onRenameItem: (id: string, newName: string) => void;
  onReplaceItemFile: (id: string, file: File) => Promise<void>;
  onRemoveDuplicates: () => void;
  onApproveDuplicate: (id: string, decision: 'approved' | 'rejected') => void;
  onClearAll: () => void;
  onSaveCrop: (id: string, crop: CropRegion | null) => void;
  onRunBatch: (onlyIds?: string[]) => void;
  onPauseBatch: () => void;
  onResumeBatch: () => void;
  onCancelBatch: () => void;
  onRetryFailed: () => void;
  onOpenInStudio: (id: string) => void;
}

const PAGE_SIZE = 50;

export const UploadWorkspace: React.FC<UploadWorkspaceProps> = ({
  language,
  items,
  targetRatioStr,
  executionSummary,
  isUploading,
  uploadProgress,
  isProcessing,
  isPaused,
  processProgress,
  batchTelemetry,
  concurrency,
  batchSizeLimit,
  skipAlreadyProcessed,
  canUpload = true,
  canDelete = false,
  isReadOnlyPreview = false,
  wingBarNode,
  taskAiStripNode,
  onBlockedAction,
  onChangeConcurrency,
  onChangeBatchSizeLimit,
  onToggleSkipAlreadyProcessed,
  onFilesAdded,
  onGenerateTestBatch,
  onToggleSelect,
  onSelectAll,
  onDeselectAll,
  onRemoveItem,
  onRenameItem,
  onReplaceItemFile,
  onRemoveDuplicates,
  onApproveDuplicate,
  onClearAll,
  onSaveCrop,
  onRunBatch,
  onPauseBatch,
  onResumeBatch,
  onCancelBatch,
  onRetryFailed,
  onOpenInStudio,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);
  const [renameTargetId, setRenameTargetId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const [dragActive, setDragActive] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'selected' | 'pending-dups' | 'duplicates' | 'failed'
  >('all');
  const [page, setPage] = useState(1);
  const [cropTarget, setCropTarget] = useState<StudioImageItem | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const selectedCount = items.filter((i) => i.selected).length;
  const doneCount = items.filter((i) => i.status === 'done' && i.processed).length;
  const duplicateCount = items.filter((i) => i.isDuplicate).length;
  const pendingDupCount = items.filter(
    (i) => i.isDuplicate && i.duplicateApproval === 'pending'
  ).length;
  const failedCount = items.filter((i) => i.status === 'error').length;

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!item.fileName.toLowerCase().includes(q)) return false;
      }
      if (statusFilter === 'selected') return item.selected;
      if (statusFilter === 'pending-dups')
        return item.isDuplicate && item.duplicateApproval === 'pending';
      if (statusFilter === 'duplicates') return item.isDuplicate;
      if (statusFilter === 'failed') return item.status === 'error';
      return true;
    });
  }, [items, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedItems = filteredItems.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (!canUpload) return;
    const dropped = Array.from(e.dataTransfer.files);
    if (dropped.length > 0) {
      await onFilesAdded(dropped);
    }
  };

  const handleInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length > 0) {
      await onFilesAdded(selected);
    }
    e.target.value = '';
  };

  const compatibilityLabel = (item: StudioImageItem) => {
    const tier = item.inspection?.compatibilityTier;
    if (!tier) return null;
    if (tier === 'directly-supported') {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
          <ShieldCheck className="w-2.5 h-2.5" />
          {item.inspection?.detectedSignature}
        </span>
      );
    }
    if (tier === 'supported-conversion') {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded">
          {item.inspection?.detectedSignature} (Inspect)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
        <ShieldAlert className="w-2.5 h-2.5" />
        External App
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {wingBarNode}
      {taskAiStripNode}
      {/* Hidden input for replacing an individual file */}
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f && replaceTargetId) {
            await onReplaceItemFile(replaceTargetId, f);
          }
          setReplaceTargetId(null);
          e.target.value = '';
        }}
      />

      {/* Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`bg-white border-2 border-dashed rounded-xl p-6 transition-colors ${
          dragActive ? 'border-blue-600 bg-blue-50/40' : 'border-slate-300'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.webp,.gif,.bmp,.svg,.ico,.avif,.zip,.pdf,.psd,.ai,.cdr,.docx,.pptx,.xlsx,.mp4,.webm,.mp3,.wav"
          onChange={handleInputChange}
          className="hidden"
        />
        <input
          ref={folderInputRef}
          type="file"
          multiple
          // @ts-expect-error webkitdirectory is standard in Chromium/Firefox/Safari folder selection
          webkitdirectory="true"
          onChange={handleInputChange}
          className="hidden"
        />

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
              <Upload className="w-5 h-5 text-slate-700" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {language === 'bn'
                  ? `বাল্ক ফাইল আপলোড ম্যানেজার (${items.length} / ${MAX_BATCH_IMAGES})`
                  : `Universal File Upload Manager (${items.length} / ${MAX_BATCH_IMAGES})`}
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                {language === 'bn'
                  ? `একসাথে ২,০০০ পর্যন্ত ছবি, ZIP, .PSD, .PDF বা .AI ফাইল আপলোড করুন। ম্যাজিক-বাইট সিকিউরিটি চেক, লোকাল ডিকোডিং (.PSD/.PDF/.AI -> PNG) এবং .CDR সেফ ওয়ার্নিং সক্রিয় আছে। বর্তমান রুল: `
                  : `Drag & drop up to ${MAX_BATCH_IMAGES} images, folders, safe ZIP archives, or .PSD/.PDF/.AI files (auto-decoded locally to PNG with safe warnings for legacy .CDR). Active rule: `}
                <strong>{executionSummary}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={!canUpload || isUploading || items.length >= MAX_BATCH_IMAGES}
              className="px-4 py-2 text-xs font-medium text-white rounded-lg disabled:opacity-50 whitespace-nowrap"
              style={{ backgroundColor: 'var(--brand-accent)' }}
            >
              {language === 'bn' ? 'ফাইল / ZIP সিলেক্ট' : 'Select Files / ZIP'}
            </button>
            <button
              onClick={() => folderInputRef.current?.click()}
              disabled={!canUpload || isUploading || items.length >= MAX_BATCH_IMAGES}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
            >
              <FolderUp className="w-3.5 h-3.5" />
              {language === 'bn' ? 'ফোল্ডার আপলোড' : 'Upload Folder'}
            </button>
            <button
              onClick={() => onGenerateTestBatch(10)}
              disabled={!canUpload || isUploading || isProcessing}
              className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              +10 Samples
            </button>
            <button
              onClick={() => onGenerateTestBatch(MAX_BATCH_IMAGES)}
              disabled={!canUpload || isUploading || isProcessing}
              className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 whitespace-nowrap"
              title="Generate a 2,000-image synthetic batch locally to benchmark bulk throughput"
            >
              Load {MAX_BATCH_IMAGES}-Image Stress Test
            </button>
          </div>
        </div>

        {isUploading && uploadProgress && (
          <div className="mt-4 pt-4 border-t border-slate-200 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-700 tabular-nums">
              <span>Inspecting file signatures &amp; saving into local IndexedDB…</span>
              <span>
                {uploadProgress.done} / {uploadProgress.total}
              </span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full transition-all duration-150"
                style={{
                  width: `${Math.round((uploadProgress.done / Math.max(1, uploadProgress.total)) * 100)}%`,
                  backgroundColor: 'var(--brand-accent)',
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Batch Action & Concurrency Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onSelectAll}
              disabled={items.length === 0}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
            >
              Select All ({items.length})
            </button>
            <button
              onClick={onDeselectAll}
              disabled={selectedCount === 0}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
            >
              Deselect All
            </button>
            {duplicateCount > 0 && (
              <button
                onClick={() => {
                  if (!canDelete) {
                    onBlockedAction?.('ডুপ্লিকেট/ফাইল ডিলিট করা লক আছে — শুধুমাত্র Admin ডিলিট করতে পারবেন।');
                    return;
                  }
                  onRemoveDuplicates();
                }}
                disabled={!canDelete}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {canDelete ? <AlertTriangle className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                Remove {duplicateCount} Duplicates
              </button>
            )}
            {failedCount > 0 && (
              <button
                onClick={onRetryFailed}
                disabled={isProcessing || isReadOnlyPreview}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-45"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry {failedCount} Failed
              </button>
            )}
            {items.length > 0 && (
              <button
                onClick={() => {
                  if (!canDelete) {
                    onBlockedAction?.('সব ফাইল ডিলিট/ক্লিয়ার করা লক আছে — শুধুমাত্র Admin ডিলিট করতে পারবেন।');
                    return;
                  }
                  onClearAll();
                }}
                disabled={isProcessing || !canDelete}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:text-red-700 hover:border-red-200 disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {canDelete ? <Trash2 className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                Clear Batch
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-1.5 text-xs text-slate-600">
              <span>Batch Size:</span>
              <select
                aria-label="Batch Size Limit"
                value={batchSizeLimit}
                onChange={(e) => onChangeBatchSizeLimit(Number(e.target.value) as BatchSizeLimit)}
                disabled={isProcessing}
                className="border border-slate-200 rounded-md px-2 py-1 text-xs font-mono bg-white text-slate-900"
              >
                {BATCH_SIZE_OPTIONS.map((sz) => (
                  <option key={sz} value={sz}>
                    {sz.toLocaleString()}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-1.5 text-xs text-slate-600">
              <span>Workers:</span>
              <select
                aria-label="Worker Concurrency"
                value={concurrency}
                onChange={(e) => onChangeConcurrency(Number(e.target.value))}
                disabled={isProcessing}
                className="border border-slate-200 rounded-md px-2 py-1 text-xs font-mono bg-white text-slate-900"
              >
                {[1, 2, 3, 4, 6, 8].map((n) => (
                  <option key={n} value={n}>
                    {n} max
                  </option>
                ))}
              </select>
            </label>

            <label
              className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer select-none"
              title="Skip files already completed under the active configuration to avoid duplicate work"
            >
              <input
                type="checkbox"
                checked={skipAlreadyProcessed}
                onChange={(e) => onToggleSkipAlreadyProcessed(e.target.checked)}
                disabled={isProcessing}
                className="rounded border-slate-300"
              />
              <span>Skip Done ({doneCount})</span>
            </label>

            {isProcessing ? (
              <div className="flex items-center gap-2">
                {isPaused ? (
                  <button
                    onClick={onResumeBatch}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Resume
                  </button>
                ) : (
                  <button
                    onClick={onPauseBatch}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-amber-900 bg-amber-100 border border-amber-300 rounded-lg hover:bg-amber-200"
                  >
                    <Pause className="w-3.5 h-3.5" />
                    Pause
                  </button>
                )}
                <button
                  onClick={onCancelBatch}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-red-600 rounded-lg hover:bg-red-700"
                >
                  <Square className="w-3.5 h-3.5" />
                  Cancel
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {selectedCount > 0 && selectedCount < items.length && (
                  <button
                    onClick={() =>
                      onRunBatch(items.filter((i) => i.selected).map((i) => i.id))
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50"
                  >
                    Process Selected ({selectedCount})
                  </button>
                )}
                <button
                  onClick={() => onRunBatch()}
                  disabled={items.length === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white rounded-lg disabled:opacity-40"
                  style={{ backgroundColor: 'var(--brand-accent)' }}
                >
                  <Play className="w-3.5 h-3.5" />
                  Process ({Math.min(items.length, batchSizeLimit)})
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Batch Processing Progress & Adaptive Memory Telemetry Bar */}
        {(isProcessing || processProgress) && processProgress && (
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
              <span className="font-medium text-slate-700 flex items-center gap-2">
                <Cpu className="w-3.5 h-3.5 text-slate-500" />
                {isProcessing
                  ? isPaused
                    ? 'Batch Paused (Progress Saved)'
                    : 'Adaptive Web Worker Engine Running…'
                  : 'Last Batch Run Complete'}
              </span>
              <span className="text-slate-600">
                {processProgress.completed} / {processProgress.total} ·{' '}
                <span className="text-emerald-700 font-medium">
                  {processProgress.succeeded} ok
                </span>
                {processProgress.failed > 0 && (
                  <span className="text-red-700 font-medium">
                    {' '}
                    · {processProgress.failed} failed
                  </span>
                )}
                {batchTelemetry && batchTelemetry.skipped > 0 && (
                  <span className="text-slate-500 font-medium">
                    {' '}
                    · {batchTelemetry.skipped} skipped
                  </span>
                )}
              </span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full transition-all duration-150"
                style={{
                  width: `${Math.round(
                    (processProgress.completed / Math.max(1, processProgress.total)) * 100
                  )}%`,
                  backgroundColor: isPaused ? '#D97706' : 'var(--brand-accent)',
                }}
              />
            </div>

            {batchTelemetry && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
                <div className="flex flex-wrap items-center gap-3">
                  <span>
                    Chunk: {batchTelemetry.currentChunk}/{batchTelemetry.totalChunks} (size{' '}
                    {batchTelemetry.adaptiveChunkSize})
                  </span>
                  <span>Workers: {batchTelemetry.adaptiveConcurrency}</span>
                  <span>
                    Heap:{' '}
                    {batchTelemetry.heapUsedMB !== null
                      ? `${batchTelemetry.heapUsedMB} MB`
                      : 'N/A'}{' '}
                    (Peak {batchTelemetry.peakHeapMB} MB)
                  </span>
                  {batchTelemetry.quotaUsedMB !== undefined &&
                    batchTelemetry.quotaUsedMB !== null &&
                    batchTelemetry.quotaTotalMB && (
                      <span>
                        Quota: {batchTelemetry.quotaUsedMB}/{batchTelemetry.quotaTotalMB} MB
                      </span>
                    )}
                  <span
                    className={`font-semibold uppercase ${
                      batchTelemetry.memoryPressure === 'high'
                        ? 'text-red-700'
                        : batchTelemetry.memoryPressure === 'moderate'
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    Pressure: {batchTelemetry.memoryPressure}
                  </span>
                </div>
                <span>Elapsed: {(batchTelemetry.elapsedMs / 1000).toFixed(1)}s</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Filter & View Toolbar */}
      {items.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Filter by filename…"
                className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg w-56 focus:outline-none focus:border-slate-400"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'all', label: `All (${items.length})` },
                  { id: 'selected', label: `Selected (${selectedCount})` },
                  { id: 'pending-dups', label: `Pending Approval (${pendingDupCount})` },
                  { id: 'duplicates', label: `Duplicates (${duplicateCount})` },
                  { id: 'failed', label: `Failed / Info (${failedCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setStatusFilter(tab.id);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    statusFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 tabular-nums">
              Showing {(safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, filteredItems.length)} of {filteredItems.length}
            </span>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-md ${
                  viewMode === 'grid' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
                aria-label="Grid view"
              >
                <Grid className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-md ${
                  viewMode === 'table' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
                aria-label="Table view"
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <p className="text-sm font-medium text-slate-900">
            {language === 'bn' ? 'বর্তমান ব্যাচে কোনো ফাইল নেই' : 'No files in current batch'}
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Drag and drop product photos, folders, or safe ZIP archives above—or load a 10 or 2,000-image synthetic test batch to verify throughput.
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {pagedItems.map((item) => {
            const effQc = item.processed ? getEffectiveQCStatus(item) : null;
            const variantCount = item.processedVariants?.length || 0;
            const isExpanded = expandedId === item.id;
            return (
              <div
                key={item.id}
                className={`bg-white border rounded-xl overflow-hidden flex flex-col transition-colors ${
                  item.selected ? 'border-blue-600' : 'border-slate-200'
                }`}
              >
                <div className="relative h-44 bg-checkerboard border-b border-slate-200 flex items-center justify-center p-2">
                  {item.processed?.previewThumbUrl || item.thumbUrl ? (
                    <img
                      src={item.processed?.previewThumbUrl || item.thumbUrl}
                      alt={item.fileName}
                      referrerPolicy="no-referrer"
                      className="max-w-full max-h-full object-contain"
                    />
                  ) : (
                    <div className="text-center px-3 space-y-1">
                      <div className="text-[11px] font-mono text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded inline-block">
                        {item.inspection?.detectedSignature || item.originalFormat.toUpperCase()}
                      </div>
                      {item.inspection && (
                        <div className="text-[10px] text-slate-600 leading-snug">
                          {language === 'bn'
                            ? item.inspection.securityNoteBn
                            : item.inspection.securityNoteEn}
                        </div>
                      )}
                    </div>
                  )}

                  <input
                    type="checkbox"
                    checked={item.selected}
                    onChange={() => onToggleSelect(item.id)}
                    aria-label={`Select ${item.fileName}`}
                    className="absolute top-2.5 left-2.5 w-4 h-4 rounded border-slate-300 cursor-pointer"
                  />

                  {item.processed && effQc && (
                    <span
                      className={`absolute top-2.5 right-2.5 px-2 py-0.5 text-[11px] font-mono font-semibold rounded border ${
                        effQc === 'PASS'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : effQc === 'WARNING'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-red-50 text-red-800 border-red-200'
                      }`}
                    >
                      {effQc}
                    </span>
                  )}
                </div>

                <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                  <div>
                    {renameTargetId === item.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (renameValue.trim()) onRenameItem(item.id, renameValue.trim());
                          setRenameTargetId(null);
                        }}
                        className="flex items-center gap-1"
                      >
                        <input
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          className="flex-1 px-2 py-0.5 text-xs border border-blue-400 rounded"
                          autoFocus
                        />
                        <button
                          type="submit"
                          className="px-2 py-0.5 text-[11px] bg-slate-900 text-white rounded"
                        >
                          OK
                        </button>
                      </form>
                    ) : (
                      <div className="text-xs font-semibold text-slate-900 truncate" title={item.fileName}>
                        {item.fileName}
                      </div>
                    )}
                    <div className="text-[11px] text-slate-500 mt-1 tabular-nums flex flex-wrap items-center gap-1.5">
                      <span>
                        {item.width}×{item.height}
                      </span>
                      <span>·</span>
                      <span>{item.originalFormat.toUpperCase()}</span>
                      <span>·</span>
                      <span>{formatBytes(item.fileSize)}</span>
                      {compatibilityLabel(item)}
                      {item.isDuplicate && (
                        <>
                          <span>·</span>
                          <span
                            className={`font-medium ${
                              item.duplicateApproval === 'approved'
                                ? 'text-emerald-700'
                                : item.duplicateApproval === 'rejected'
                                ? 'text-slate-500'
                                : 'text-amber-700'
                            }`}
                          >
                            {item.duplicateApproval === 'approved'
                              ? 'Dup Approved'
                              : item.duplicateApproval === 'rejected'
                              ? 'Dup Skipped'
                              : 'Dup Pending'}
                          </span>
                        </>
                      )}
                    </div>

                    {item.isDuplicate && item.duplicateApproval === 'pending' && (
                      <div className="mt-2 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onApproveDuplicate(item.id, 'approved')}
                          className="px-2 py-1 text-[11px] font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded hover:bg-emerald-100"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => onApproveDuplicate(item.id, 'rejected')}
                          className="px-2 py-1 text-[11px] font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded hover:bg-slate-100"
                        >
                          Skip
                        </button>
                      </div>
                    )}

                    {item.processed && (
                      <div className="text-[11px] text-slate-600 mt-1 tabular-nums flex items-center justify-between gap-2">
                        <span>
                          {variantCount > 1
                            ? `${variantCount} sizes generated`
                            : `Out: ${item.processed.width}×${item.processed.height} ${item.processed.format.toUpperCase()}`}
                        </span>
                        {variantCount > 1 && (
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : item.id)}
                            className="text-blue-700 underline shrink-0"
                          >
                            {isExpanded ? 'Hide' : 'Sizes'}
                          </button>
                        )}
                      </div>
                    )}

                    {isExpanded && item.processedVariants && (
                      <div className="mt-2 pt-2 border-t border-slate-100 max-h-36 overflow-y-auto space-y-1 text-[11px] font-mono tabular-nums">
                        {item.processedVariants.map((v) => (
                          <div
                            key={v.presetId}
                            className="flex items-center justify-between gap-2 text-slate-600"
                          >
                            <span className="truncate">{v.presetName}</span>
                            <span className="shrink-0">
                              {v.width}×{v.height}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {item.errorMessage && (
                      <div className="text-[11px] text-red-700 mt-1">{item.errorMessage}</div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 gap-1">
                    <div className="flex items-center gap-0.5 flex-wrap">
                      <button
                        onClick={() => setCropTarget(item)}
                        disabled={!item.thumbUrl}
                        className="inline-flex items-center gap-1 px-1.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 rounded disabled:opacity-40"
                        title="Visual Crop Editor"
                      >
                        <Crop className="w-3 h-3" />
                        Crop
                      </button>
                      <button
                        onClick={() => onOpenInStudio(item.id)}
                        disabled={!item.thumbUrl}
                        className="inline-flex items-center gap-1 px-1.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 rounded disabled:opacity-40"
                        title="Edit in Design Studio"
                      >
                        <Paintbrush className="w-3 h-3" />
                        Design
                      </button>
                      <button
                        onClick={() => {
                          if (isReadOnlyPreview) {
                            onBlockedAction?.('এক্সেস নেই আপনার — এডিট করতে আগে এক্সেস রিকোয়েস্ট পাঠান।');
                            return;
                          }
                          setRenameTargetId(item.id);
                          setRenameValue(item.fileName);
                        }}
                        disabled={isReadOnlyPreview}
                        className="p-1 text-slate-500 hover:text-slate-900 rounded disabled:opacity-40"
                        title="Rename file"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => {
                          if (isReadOnlyPreview) {
                            onBlockedAction?.('এক্সেস নেই আপনার — রিপ্লেস করতে আগে এক্সেস রিকোয়েস্ট পাঠান।');
                            return;
                          }
                          setReplaceTargetId(item.id);
                          replaceInputRef.current?.click();
                        }}
                        disabled={isReadOnlyPreview}
                        className="p-1 text-slate-500 hover:text-slate-900 rounded disabled:opacity-40"
                        title="Replace file"
                      >
                        <RefreshCw className="w-3 h-3" />
                      </button>
                    </div>
                    {canDelete ? (
                      <button
                        onClick={() => onRemoveItem(item.id)}
                        className="p-1 text-slate-400 hover:text-red-600 rounded"
                        aria-label={`Remove ${item.fileName}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        onClick={() =>
                          onBlockedAction?.('ফাইল ডিলিট করা লক আছে — শুধুমাত্র Admin ডিলিট করতে পারবেন।')
                        }
                        className="p-1 text-slate-300 cursor-not-allowed rounded"
                        title="ডিলিট লক"
                      >
                        <Lock className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2.5 px-3 w-8">Sel</th>
                <th className="py-2.5 px-3">Filename</th>
                <th className="py-2.5 px-3">Source Dim</th>
                <th className="py-2.5 px-3">Signature / Format</th>
                <th className="py-2.5 px-3 text-right">Source Size</th>
                <th className="py-2.5 px-3">Output / Status</th>
                <th className="py-2.5 px-3">QC</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pagedItems.map((item) => {
                const effQc = item.processed ? getEffectiveQCStatus(item) : null;
                const variantCount = item.processedVariants?.length || 0;
                return (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="py-2 px-3">
                      <input
                        type="checkbox"
                        checked={item.selected}
                        onChange={() => onToggleSelect(item.id)}
                      />
                    </td>
                    <td className="py-2 px-3 font-medium text-slate-900 max-w-xs truncate">
                      <div className="flex items-center gap-2">
                        {item.thumbUrl ? (
                          <img
                            src={item.thumbUrl}
                            alt=""
                            className="w-7 h-7 object-cover rounded border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-7 h-7 rounded border border-amber-200 bg-amber-50 shrink-0" />
                        )}
                        <span className="truncate">{item.fileName}</span>
                      </div>
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-slate-600">
                      {item.width}×{item.height}
                    </td>
                    <td className="py-2 px-3 font-mono uppercase text-slate-600">
                      {item.inspection?.detectedSignature || item.originalFormat}
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-600">
                      {formatBytes(item.fileSize)}
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-slate-700">
                      {variantCount > 1
                        ? `${variantCount} sizes ready`
                        : item.processed
                        ? `${item.processed.width}×${item.processed.height} ${item.processed.format.toUpperCase()}`
                        : item.errorMessage || 'Pending'}
                    </td>
                    <td className="py-2 px-3 font-mono font-semibold">
                      {effQc || '—'}
                    </td>
                    <td className="py-2 px-3 text-right space-x-1 whitespace-nowrap">
                      <button
                        onClick={() => setCropTarget(item)}
                        disabled={!item.thumbUrl}
                        className="px-2 py-1 text-[11px] border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-40"
                      >
                        Crop
                      </button>
                      <button
                        onClick={() => onOpenInStudio(item.id)}
                        disabled={!item.thumbUrl}
                        className="px-2 py-1 text-[11px] border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-40"
                      >
                        Design
                      </button>
                      <button
                        onClick={() => {
                          if (!canDelete) {
                            onBlockedAction?.('ফাইল ডিলিট করা লক আছে — শুধুমাত্র Admin ডিলিট করতে পারবেন।');
                            return;
                          }
                          onRemoveItem(item.id);
                        }}
                        disabled={!canDelete}
                        className="px-2 py-1 text-[11px] text-red-600 border border-slate-200 rounded hover:bg-red-50 disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        {canDelete ? 'Remove' : 'Locked'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={safePage === 1}
            className="px-3 py-1.5 text-xs font-medium border border-slate-200 bg-white rounded-lg disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs text-slate-600 tabular-nums">
            Page {safePage} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={safePage === totalPages}
            className="px-3 py-1.5 text-xs font-medium border border-slate-200 bg-white rounded-lg disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}

      {cropTarget && (
        <CropEditorModal
          item={cropTarget}
          targetRatioStr={targetRatioStr}
          onClose={() => setCropTarget(null)}
          onSaveCrop={onSaveCrop}
        />
      )}
    </div>
  );
};
