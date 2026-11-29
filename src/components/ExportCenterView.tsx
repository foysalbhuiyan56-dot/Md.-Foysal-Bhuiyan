import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  FileArchive,
  FileSpreadsheet,
  FolderOutput,
  FolderTree,
  Square,
} from 'lucide-react';
import {
  BrandProfile,
  DeviceTargetType,
  ExportFolderStructure,
  OutputFormat,
  PlatformCategory,
  StudioImageItem,
  UILanguage,
} from '../types/studio';
import {
  BulkZipVolumeResult,
  collectExportEntries,
  DirectExportError,
  downloadSingleProcessedImage,
  downloadSingleVariantBlob,
  exportBulkZipAutoSafe,
  ExportNamingMode,
  ExportScope,
  generateProcessingCSV,
  getEffectiveQCStatus,
  isDirectDirectoryPickerSupported,
  triggerBlobDownload,
} from '../utils/exporter';
import { formatBytes } from '../utils/imageHelpers';

interface ExportCenterViewProps {
  language: UILanguage;
  items: StudioImageItem[];
  brands: BrandProfile[];
  activeBrandId: string;
  folderStructure: ExportFolderStructure;
  canExport?: boolean;
  wingBarNode?: React.ReactNode;
  taskAiStripNode?: React.ReactNode;
  onDownloadingChange?: (downloading: boolean) => void;
  onBlockedAction?: (msg: string) => void;
  onChangeFolderStructure: (mode: ExportFolderStructure) => void;
  onRecordDownload?: (count: number, summary: string) => void;
}

export const ExportCenterView: React.FC<ExportCenterViewProps> = ({
  language,
  items,
  brands,
  activeBrandId,
  folderStructure,
  canExport = true,
  wingBarNode,
  taskAiStripNode,
  onDownloadingChange,
  onBlockedAction,
  onChangeFolderStructure,
  onRecordDownload,
}) => {
  const [scope, setScope] = useState<ExportScope>('all');
  const [filterPlatform, setFilterPlatform] = useState<PlatformCategory>('WEBSITE');
  const [filterBrandId, setFilterBrandId] = useState<string>(activeBrandId);
  const [filterFormat, setFilterFormat] = useState<OutputFormat>('jpg');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [filterDeviceType, setFilterDeviceType] = useState<'ALL' | DeviceTargetType>('ALL');
  const [namingMode, setNamingMode] = useState<ExportNamingMode>('default');
  const [customPrefix, setCustomPrefix] = useState('AlluraCart');

  const [includeQcFolderCopies, setIncludeQcFolderCopies] = useState<boolean>(false);
  const [savedFolderName, setSavedFolderName] = useState<string | null>(null);
  const folderAbortRef = useRef<AbortController | null>(null);
  const [zipStatus, setZipStatus] = useState<{
    running: boolean;
    mode: 'zip' | 'folder' | null;
    percent: number;
    stage: string;
    message: string | null;
    error: string | null;
    readyVolumes: BulkZipVolumeResult[];
  }>({
    running: false,
    mode: null,
    percent: 0,
    stage: '',
    message: null,
    error: null,
    readyVolumes: [],
  });

  useEffect(() => {
    let active = true;
    import('../utils/directoryExport')
      .then((m) => m.loadSavedDirectoryHandle())
      .then((h) => {
        if (active && h?.name) setSavedFolderName(h.name);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      zipStatus.readyVolumes.forEach((v) => {
        if (v.downloadUrl && v.downloadUrl.startsWith('blob:')) {
          URL.revokeObjectURL(v.downloadUrl);
        }
      });
    };
  }, [zipStatus.readyVolumes]);

  const processedItems = useMemo(
    () =>
      items.filter(
        (i) => i.processed !== null || (i.processedVariants && i.processedVariants.length > 0)
      ),
    [items]
  );

  const allUnfilteredEntries = useMemo(
    () => collectExportEntries(items, { scope: 'all', brands }),
    [items, brands]
  );

  const availableCategories = useMemo(
    () =>
      Array.from(
        new Set(allUnfilteredEntries.map((e) => e.categoryName || e.presetName).filter(Boolean))
      ),
    [allUnfilteredEntries]
  );

  const matchedEntries = useMemo(
    () =>
      collectExportEntries(items, {
        scope,
        filterPlatform,
        filterBrandId,
        filterFormat,
        filterCategory,
        filterDeviceType,
        namingMode,
        customPrefix,
        brands,
      }),
    [
      items,
      scope,
      filterPlatform,
      filterBrandId,
      filterFormat,
      filterCategory,
      filterDeviceType,
      namingMode,
      customPrefix,
      brands,
    ]
  );

  const counts = useMemo(() => {
    const pass = allUnfilteredEntries.filter((e) => e.qcStatus === 'PASS').length;
    const warn = allUnfilteredEntries.filter((e) => e.qcStatus === 'WARNING').length;
    const fail = allUnfilteredEntries.filter((e) => e.qcStatus === 'FAIL').length;
    const selected = collectExportEntries(items, { scope: 'selected', brands }).length;
    return { totalOutputs: allUnfilteredEntries.length, pass, warn, fail, selected };
  }, [allUnfilteredEntries, items, brands]);

  const supportsDirectFolder = isDirectDirectoryPickerSupported();

  const clearOldVolumes = () => {
    zipStatus.readyVolumes.forEach((v) => {
      if (v.downloadUrl && v.downloadUrl.startsWith('blob:')) {
        URL.revokeObjectURL(v.downloadUrl);
      }
    });
  };

  const handleSaveToPcFolder = async (preferSavedHandle = true) => {
    if (!canExport) {
      onBlockedAction?.('এক্সেস নেই আপনার — ডাউনলোডের জন্য এক্সেস রিকোয়েস্ট পাঠান।');
      return;
    }
    clearOldVolumes();
    const controller = new AbortController();
    folderAbortRef.current = controller;
    onDownloadingChange?.(true);
    setZipStatus({
      running: true,
      mode: 'folder',
      percent: 0,
      stage:
        language === 'bn'
          ? savedFolderName && preferSavedHandle
            ? `ডাউনলোড চলছে ("${savedFolderName}" ফোল্ডারে)…`
            : 'ডাউনলোড চলছে — পিসি ফোল্ডার বাছাই করুন…'
          : savedFolderName && preferSavedHandle
          ? `Streaming into saved folder "${savedFolderName}"…`
          : 'Choose destination folder on your PC…',
      message: null,
      error: null,
      readyVolumes: [],
    });

    try {
      const { exportWithSavedDirectoryOrZipFallback, loadSavedDirectoryHandle } = await import(
        '../utils/directoryExport'
      );
      const res = await exportWithSavedDirectoryOrZipFallback(
        items,
        {
          scope,
          filterPlatform,
          filterBrandId,
          filterFormat,
          filterCategory,
          filterDeviceType,
          namingMode,
          customPrefix,
          brands,
          folderStructure,
          includeQcFolderCopies,
        },
        {
          preferSavedHandle,
          onProgress: (percent, stage) => {
            setZipStatus((prev) => ({ ...prev, percent, stage }));
          },
          abortSignal: controller.signal,
        }
      );

      folderAbortRef.current = null;
      if (res.mode === 'direct-folder') {
        const refreshed = await loadSavedDirectoryHandle();
        if (refreshed?.name) setSavedFolderName(refreshed.name);
        if (res.writtenCount > 0) {
          onRecordDownload?.(res.writtenCount, `Direct PC folder save (${res.folderName})`);
        }
        setZipStatus({
          running: false,
          mode: null,
          percent: 100,
          stage: res.canceled ? 'Cancelled' : 'Complete',
          message: res.canceled
            ? `Stopped early after saving ${res.writtenCount} files to ${res.folderName}.`
            : `Saved ${res.writtenCount} files directly into "${res.folderName}" with CSV report.`,
          error: null,
          readyVolumes: [],
        });
      } else {
        const totalFiles = res.volumes.reduce((s, v) => s + v.fileCount, 0);
        onRecordDownload?.(totalFiles, `Auto Chunked ZIP Fallback (${res.volumes[0].zipFileName})`);
        setZipStatus({
          running: false,
          mode: null,
          percent: 100,
          stage: 'Complete (Safe ZIP Fallback)',
          message: `${res.reason} Packaged ${totalFiles} files cleanly.`,
          error: null,
          readyVolumes: res.volumes,
        });
      }
    } catch (err) {
      folderAbortRef.current = null;
      if (err instanceof DirectExportError && err.code === 'USER_CANCELLED') {
        setZipStatus({
          running: false,
          mode: null,
          percent: 0,
          stage: '',
          message: null,
          error: null,
          readyVolumes: [],
        });
        return;
      }
      setZipStatus({
        running: false,
        mode: null,
        percent: 0,
        stage: '',
        message: null,
        error: err instanceof Error ? err.message : 'Direct folder save failed',
        readyVolumes: [],
      });
    } finally {
      onDownloadingChange?.(false);
    }
  };

  const handleCancelFolderSave = () => {
    folderAbortRef.current?.abort();
  };

  const handleExportZip = async () => {
    if (!canExport) {
      onBlockedAction?.('এক্সেস নেই আপনার — ডাউনলোডের জন্য এক্সেস রিকোয়েস্ট পাঠান।');
      return;
    }
    clearOldVolumes();
    onDownloadingChange?.(true);
    setZipStatus({
      running: true,
      mode: 'zip',
      percent: 0,
      stage: language === 'bn' ? 'ডাউনলোড চলছে — ZIP ফাইল প্রস্তুত হচ্ছে…' : 'Preparing export archive…',
      message: null,
      error: null,
      readyVolumes: [],
    });
    try {
      const { volumes, isMultiVolume } = await exportBulkZipAutoSafe(
        items,
        {
          scope,
          filterPlatform,
          filterBrandId,
          filterFormat,
          filterCategory,
          filterDeviceType,
          namingMode,
          customPrefix,
          brands,
          folderStructure,
          includeQcFolderCopies,
        },
        (percent, stage) => {
          setZipStatus((prev) => ({ ...prev, percent, stage }));
        }
      );
      const totalFiles = volumes.reduce((s, v) => s + v.fileCount, 0);
      const totalBytes = volumes.reduce((s, v) => s + v.zipSizeBytes, 0);
      onRecordDownload?.(totalFiles, `Bulk ZIP download (${volumes[0].zipFileName})`);

      setZipStatus({
        running: false,
        mode: null,
        percent: 100,
        stage: 'Complete',
        message: isMultiVolume
          ? `Packaged safely into ${volumes.length} ZIP parts (${totalFiles} files, ${formatBytes(totalBytes)}).`
          : `Archive ready: ${totalFiles} files (${formatBytes(totalBytes)}) — ${volumes[0].zipFileName}.`,
        error: null,
        readyVolumes: volumes,
      });
    } catch (err) {
      setZipStatus({
        running: false,
        mode: null,
        percent: 0,
        stage: '',
        message: null,
        error: err instanceof Error ? err.message : 'ZIP export failed',
        readyVolumes: [],
      });
    } finally {
      onDownloadingChange?.(false);
    }
  };

  const handleDownloadCsv = async () => {
    if (!canExport) {
      onBlockedAction?.('এক্সেস নেই আপনার — ডাউনলোডের জন্য এক্সেস রিকোয়েস্ট পাঠান।');
      return;
    }
    onDownloadingChange?.(true);
    try {
      const csv = generateProcessingCSV(items);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const stamp = new Date().toISOString().slice(0, 10);
      await triggerBlobDownload(blob, `alluracart_processing_report_${stamp}.csv`);
      onRecordDownload?.(1, 'CSV audit report downloaded');
    } catch (err) {
      setZipStatus((prev) => ({
        ...prev,
        error: err instanceof Error ? err.message : 'CSV download failed',
      }));
    } finally {
      onDownloadingChange?.(false);
    }
  };

  const handleSingleDownload = async (item: StudioImageItem) => {
    if (!canExport) {
      onBlockedAction?.('এক্সেস নেই আপনার — ডাউনলোডের জন্য এক্সেস রিকোয়েস্ট পাঠান।');
      return;
    }
    onDownloadingChange?.(true);
    try {
      setZipStatus((prev) => ({ ...prev, error: null }));
      await downloadSingleProcessedImage(item);
      onRecordDownload?.(1, `Single export (${item.fileName})`);
    } catch (err) {
      setZipStatus((prev) => ({
        ...prev,
        error: err instanceof Error ? err.message : 'Single file download failed',
      }));
    } finally {
      onDownloadingChange?.(false);
    }
  };

  return (
    <div className="space-y-6">
      {wingBarNode}
      {taskAiStripNode}
      {!canExport && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-4 py-3 text-xs font-medium">
          {language === 'bn'
            ? 'এক্সেস নেই আপনার — ফাইল ডাউনলোড করতে উপরে "এক্সেস রিকোয়েস্ট পাঠান" বাটনে ক্লিক করে Admin অনুমোদনের জন্য অনুরোধ পাঠান।'
            : 'Access Locked — Submit an Access Request above to unlock downloads.'}
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {language === 'bn'
                  ? 'ডাউনলোড ও বাল্ক এক্সপোর্ট সেন্টার (পিসি ফোল্ডার + ZIP)'
                  : 'Universal Download Center: Direct PC Folder & Bulk ZIP'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Filter by QC status, category, device, or brand—and download individually, as Safe ZIP, or straight to your PC folder.
              </p>
            </div>
            <button
              onClick={handleDownloadCsv}
              disabled={items.length === 0 || !canExport}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              CSV Report Only
            </button>
          </div>

          {/* Folder Organization & Custom Naming Convention */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs">
            <div className="space-y-1.5">
              <span className="font-medium text-slate-800 block">Folder Structure</span>
              <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg">
                <button
                  type="button"
                  onClick={() => onChangeFolderStructure('by-platform')}
                  className={`flex-1 px-2 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                    folderStructure === 'by-platform'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600'
                  }`}
                >
                  By Platform
                </button>
                <button
                  type="button"
                  onClick={() => onChangeFolderStructure('by-file')}
                  className={`flex-1 px-2 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                    folderStructure === 'by-file'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600'
                  }`}
                >
                  By Source File
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="font-medium text-slate-800 block">Filename Convention</span>
              <div className="flex gap-1.5">
                <select
                  value={namingMode}
                  onChange={(e) => setNamingMode(e.target.value as ExportNamingMode)}
                  className="flex-1 px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-xs"
                >
                  <option value="default">Preset Default Filename</option>
                  <option value="brand-category-serial">Brand_Category_001.ext</option>
                  <option value="custom-prefix">CustomPrefix_Category_001.ext</option>
                  <option value="original">Original_001.ext</option>
                </select>
                {namingMode === 'custom-prefix' && (
                  <input
                    type="text"
                    value={customPrefix}
                    onChange={(e) => setCustomPrefix(e.target.value)}
                    placeholder="Prefix"
                    className="w-24 px-2 py-1 border border-slate-300 rounded-lg text-xs"
                  />
                )}
              </div>
            </div>
          </div>

          {/* Scope Selector */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                { id: 'all', label: `All Outputs (${counts.totalOutputs})` },
                { id: 'selected', label: `Selected (${counts.selected})` },
                { id: 'pass', label: `PASS Only (${counts.pass})` },
                { id: 'warning', label: `WARNING Only (${counts.warn})` },
                { id: 'fail', label: `FAIL Only (${counts.fail})` },
                { id: 'by-platform', label: 'By Platform' },
                { id: 'by-brand', label: 'By Brand' },
                { id: 'by-format', label: 'By Format' },
              ] as Array<{ id: ExportScope; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setScope(opt.id)}
                className={`p-2.5 text-left text-xs font-medium rounded-lg border transition-colors ${
                  scope === opt.id
                    ? 'border-blue-600 bg-blue-50/50 text-slate-900'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Category & Device Additional Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="flex items-center gap-2">
              <span className="text-slate-600 w-20 shrink-0">Category:</span>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
              >
                <option value="ALL">All Categories</option>
                {availableCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2">
              <span className="text-slate-600 w-20 shrink-0">Device:</span>
              <select
                value={filterDeviceType}
                onChange={(e) => setFilterDeviceType(e.target.value as 'ALL' | DeviceTargetType)}
                className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
              >
                <option value="ALL">All Devices</option>
                <option value="Desktop">Desktop</option>
                <option value="Laptop">Laptop</option>
                <option value="Tablet">Tablet</option>
                <option value="Mobile Portrait">Mobile Portrait</option>
                <option value="Square">Square</option>
              </select>
            </label>
          </div>

          {scope === 'by-platform' && (
            <div className="flex items-center gap-3">
              <label className="text-xs font-medium text-slate-700">Platform:</label>
              <select
                value={filterPlatform}
                onChange={(e) => setFilterPlatform(e.target.value as PlatformCategory)}
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {(
                  [
                    'WEBSITE',
                    'FACEBOOK',
                    'INSTAGRAM',
                    'LINKEDIN',
                    'YOUTUBE',
                    'TIKTOK',
                    'X',
                    'CUSTOM',
                  ] as PlatformCategory[]
                ).map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          )}

          {scope === 'by-brand' && (
            <div className="flex items-center gap-3">
              <label className="text-xs font-medium text-slate-700">Brand:</label>
              <select
                value={filterBrandId}
                onChange={(e) => setFilterBrandId(e.target.value)}
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {scope === 'by-format' && (
            <div className="flex items-center gap-3">
              <label className="text-xs font-medium text-slate-700">Format:</label>
              <select
                value={filterFormat}
                onChange={(e) => setFilterFormat(e.target.value as OutputFormat)}
                className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-mono uppercase"
              >
                {(['jpg', 'jpeg', 'png', 'webp', 'avif'] as OutputFormat[]).map((f) => (
                  <option key={f} value={f}>
                    {f.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
          )}

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={includeQcFolderCopies}
              onChange={(e) => setIncludeQcFolderCopies(e.target.checked)}
              className="rounded border-slate-300"
            />
            Also include copies inside PASS / WARNING / FAIL folders
          </label>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
            <span className="text-xs text-slate-600 tabular-nums">
              Ready to export: <strong>{matchedEntries.length}</strong> files (from{' '}
              {processedItems.length} source records)
            </span>

            <div className="flex flex-wrap items-center gap-2">
              {zipStatus.running && zipStatus.mode === 'folder' ? (
                <button
                  onClick={handleCancelFolderSave}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 whitespace-nowrap"
                >
                  <Square className="w-3.5 h-3.5" />
                  Cancel Folder Save
                </button>
              ) : (
                <>
                  <button
                    onClick={() => handleSaveToPcFolder(true)}
                    disabled={!canExport || zipStatus.running || matchedEntries.length === 0}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white rounded-lg disabled:opacity-40 whitespace-nowrap"
                    style={{ backgroundColor: 'var(--brand-accent)' }}
                    title={
                      supportsDirectFolder
                        ? 'Save directly to PC folder (falls back to Chunked ZIP automatically if iframe restricts)'
                        : 'Automatic Chunked ZIP fallback'
                    }
                  >
                    <FolderOutput className="w-4 h-4" />
                    {savedFolderName
                      ? `Save to "${savedFolderName}" (${matchedEntries.length})`
                      : `Save All to PC Folder (${matchedEntries.length})`}
                  </button>
                  {savedFolderName && (
                    <button
                      type="button"
                      onClick={() =>
                        import('../utils/directoryExport')
                          .then((m) => m.clearSavedDirectoryHandle())
                          .then(() => setSavedFolderName(null))
                      }
                      className="px-2.5 py-2 text-[11px] font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
                      title="Clear saved directory permission handle"
                    >
                      Change Folder
                    </button>
                  )}
                </>
              )}

              <button
                onClick={handleExportZip}
                disabled={!canExport || zipStatus.running || matchedEntries.length === 0}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap"
              >
                <FileArchive className="w-4 h-4" />
                {zipStatus.running && zipStatus.mode === 'zip'
                  ? 'Generating ZIP…'
                  : `Download ZIP (${matchedEntries.length} files)`}
              </button>
            </div>
          </div>

          {zipStatus.running && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-700 tabular-nums">
                <span>{zipStatus.stage}</span>
                <span>{zipStatus.percent}%</span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${zipStatus.percent}%`,
                    backgroundColor: 'var(--brand-accent)',
                  }}
                />
              </div>
            </div>
          )}

          {zipStatus.message && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg space-y-2.5 text-xs text-emerald-900">
              <div>{zipStatus.message}</div>
              {zipStatus.readyVolumes.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {zipStatus.readyVolumes.map((vol, idx) => (
                    <a
                      key={vol.zipFileName}
                      href={vol.downloadUrl}
                      download={vol.zipFileName}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {zipStatus.readyVolumes.length > 1
                        ? `Save Ready ZIP Part ${idx + 1} (${formatBytes(vol.zipSizeBytes)})`
                        : `Save Ready ZIP File (${formatBytes(vol.zipSizeBytes)})`}
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
          {zipStatus.error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-900">
              {zipStatus.error}
            </div>
          )}
        </div>

        {/* Folder Blueprint */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <FolderTree className="w-4 h-4 text-slate-700" />
            Export Structure
          </div>
          <pre className="bg-slate-900 text-slate-100 rounded-lg p-4 text-xs font-mono leading-relaxed overflow-x-auto">
            {folderStructure === 'by-file'
              ? `ALLURACART_EXPORT/
  item_001/
    ...hero_1920x600.jpg
    ...mobile_750x1000.jpg
  alluracart_processing_report.csv`
              : `ALLURACART_EXPORT/
  WEBSITE/
  FACEBOOK/
  INSTAGRAM/
  LINKEDIN/
  YOUTUBE/
  alluracart_processing_report.csv`}
          </pre>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Direct PC folder streaming saves 2,000+ generated files directly to disk without hitting browser ZIP RAM caps.
          </p>
        </div>
      </div>

      {/* Output Manifest Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">
            Generated Output Manifest ({matchedEntries.length} ready files)
          </h3>
        </div>

        {items.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            Upload files or generate designs in Bulk Design Generator to export outputs.
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[420px]">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2.5 px-3">Output Filename</th>
                  <th className="py-2.5 px-3">Category / Placement</th>
                  <th className="py-2.5 px-3">Dimensions</th>
                  <th className="py-2.5 px-3">Format</th>
                  <th className="py-2.5 px-3 text-right">Size</th>
                  <th className="py-2.5 px-3">QC</th>
                  <th className="py-2.5 px-3 text-right">File</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {matchedEntries.slice(0, 400).map((entry) => (
                  <tr key={entry.storageKey} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-medium text-slate-900 max-w-[210px] truncate">
                      {entry.outputFileName}
                    </td>
                    <td className="py-2 px-3 text-slate-700 max-w-[190px] truncate">
                      {entry.categoryName || entry.presetName}
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-slate-600">
                      {entry.width}×{entry.height}
                    </td>
                    <td className="py-2 px-3 font-mono uppercase text-slate-700">
                      {entry.format}
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-700">
                      {formatBytes(entry.fileSize)}
                    </td>
                    <td className="py-2 px-3 font-mono font-semibold">
                      <span
                        className={
                          entry.qcStatus === 'PASS'
                            ? 'text-emerald-700'
                            : entry.qcStatus === 'WARNING'
                            ? 'text-amber-700'
                            : 'text-red-700'
                        }
                      >
                        {entry.qcStatus}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-right">
                      <button
                        disabled={!canExport}
                        onClick={() =>
                          downloadSingleVariantBlob(
                            entry.storageKey,
                            entry.outputFileName,
                            entry.format
                          )
                            .then(() =>
                              onRecordDownload?.(1, `Single export (${entry.outputFileName})`)
                            )
                            .catch((err) =>
                              setZipStatus((prev) => ({
                                ...prev,
                                error: err instanceof Error ? err.message : 'Download failed',
                              }))
                            )
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-40"
                      >
                        <Download className="w-3 h-3" />
                        Save
                      </button>
                    </td>
                  </tr>
                ))}
                {matchedEntries.length === 0 &&
                  items.slice(0, 50).map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="py-2 px-3 text-slate-900">{item.fileName}</td>
                      <td className="py-2 px-3 text-slate-500">Pending Processing</td>
                      <td className="py-2 px-3 font-mono">{item.width}×{item.height}</td>
                      <td className="py-2 px-3 font-mono uppercase">{item.originalFormat}</td>
                      <td className="py-2 px-3 text-right">{formatBytes(item.fileSize)}</td>
                      <td className="py-2 px-3">—</td>
                      <td className="py-2 px-3 text-right">
                        {item.processed && (
                          <button
                            onClick={() => handleSingleDownload(item)}
                            className="px-2 py-1 text-[11px] border rounded"
                          >
                            Save
                          </button>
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
  );
};
