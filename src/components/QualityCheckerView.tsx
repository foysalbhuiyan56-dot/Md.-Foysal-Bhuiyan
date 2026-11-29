import React, { useMemo, useState } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Play, Info } from 'lucide-react';
import {
  OutputFormat,
  QCRequirements,
  QCStatus,
  StudioImageItem,
} from '../types/studio';
import { getEffectiveQCStatus } from '../utils/exporter';
import { formatBytes } from '../utils/imageHelpers';

interface QualityCheckerViewProps {
  items: StudioImageItem[];
  requirements: QCRequirements;
  isProcessing: boolean;
  isReadOnlyPreview?: boolean;
  wingBarNode?: React.ReactNode;
  taskAiStripNode?: React.ReactNode;
  onBlockedAction?: (msg: string) => void;
  onUpdateRequirements: (patch: Partial<QCRequirements>) => void;
  onReprocessAll: () => void;
  onManualOverride: (id: string, status: QCStatus | null, note: string) => void;
}

export const QualityCheckerView: React.FC<QualityCheckerViewProps> = ({
  items,
  requirements,
  isProcessing,
  isReadOnlyPreview = false,
  wingBarNode,
  taskAiStripNode,
  onBlockedAction,
  onUpdateRequirements,
  onReprocessAll,
  onManualOverride,
}) => {
  const [filterStatus, setFilterStatus] = useState<'ALL' | QCStatus>('ALL');
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [inspectedPresetId, setInspectedPresetId] = useState<string | null>(null);

  const processedItems = useMemo(
    () => items.filter((i) => i.processed !== null && i.qc !== null),
    [items]
  );

  const counts = useMemo(() => {
    let pass = 0;
    let warn = 0;
    let fail = 0;
    processedItems.forEach((it) => {
      const s = getEffectiveQCStatus(it);
      if (s === 'PASS') pass++;
      else if (s === 'WARNING') warn++;
      else fail++;
    });
    return { pass, warn, fail };
  }, [processedItems]);

  const filtered = useMemo(() => {
    if (filterStatus === 'ALL') return processedItems;
    return processedItems.filter((it) => getEffectiveQCStatus(it) === filterStatus);
  }, [processedItems, filterStatus]);

  const inspectedItem =
    processedItems.find((i) => i.id === inspectedId) || filtered[0] || null;

  const activeVariants = inspectedItem?.processedVariants || [];
  const activeVariant =
    activeVariants.find((v) => v.presetId === inspectedPresetId) || activeVariants[0] || null;
  const activeQcReport = activeVariant?.qc || inspectedItem?.qc || null;

  return (
    <div className="space-y-6">
      {wingBarNode}
      {taskAiStripNode}
      {/* Configurable Minimum Requirements */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Automated Quality Checker Policy
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure exact technical thresholds and pixel heuristics. Re-run batch processing to
              re-evaluate images against updated rules.
            </p>
          </div>
          <button
            onClick={() => {
              if (isReadOnlyPreview) {
                onBlockedAction?.('এক্সেস নেই আপনার — QC রান করতে আগে এক্সেস রিকোয়েস্ট পাঠান।');
                return;
              }
              onReprocessAll();
            }}
            disabled={isProcessing || items.length === 0 || isReadOnlyPreview}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white rounded-lg disabled:opacity-40"
            style={{ backgroundColor: 'var(--brand-accent)' }}
          >
            <Play className="w-3.5 h-3.5" />
            Run &amp; Validate Batch ({items.length})
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Min Width (px)
            </label>
            <input
              type="number"
              value={requirements.minWidth}
              onChange={(e) =>
                onUpdateRequirements({ minWidth: Math.max(16, Number(e.target.value)) })
              }
              className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Min Height (px)
            </label>
            <input
              type="number"
              value={requirements.minHeight}
              onChange={(e) =>
                onUpdateRequirements({ minHeight: Math.max(16, Number(e.target.value)) })
              }
              className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Required Format
            </label>
            <select
              value={requirements.requiredFormat}
              onChange={(e) =>
                onUpdateRequirements({
                  requiredFormat: e.target.value as OutputFormat | 'any',
                })
              }
              className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-lg bg-white"
            >
              <option value="any">Any</option>
              <option value="webp">WebP</option>
              <option value="jpg">JPG</option>
              <option value="jpeg">JPEG</option>
              <option value="png">PNG</option>
              <option value="avif">AVIF</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Required Ratio
            </label>
            <select
              value={requirements.requiredRatio}
              onChange={(e) => onUpdateRequirements({ requiredRatio: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-lg bg-white"
            >
              {['any', '1:1', '4:5', '9:16', '16:9', '1.91:1'].map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Min Quality Setting (%)
            </label>
            <input
              type="number"
              min={10}
              max={100}
              value={requirements.minQualitySetting}
              onChange={(e) =>
                onUpdateRequirements({ minQualitySetting: Number(e.target.value) })
              }
              className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Max File Size (KB)
            </label>
            <input
              type="number"
              placeholder="No limit"
              value={requirements.maxFileSizeKB ?? ''}
              onChange={(e) =>
                onUpdateRequirements({
                  maxFileSizeKB: e.target.value ? Number(e.target.value) : null,
                })
              }
              className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-2 border-t border-slate-100 text-xs text-slate-700">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={requirements.requireWhiteBackground}
              onChange={(e) =>
                onUpdateRequirements({ requireWhiteBackground: e.target.checked })
              }
              className="rounded border-slate-300"
            />
            Enforce White Background Compliance (perimeter &gt;= {requirements.whiteBgThresholdPercent}%)
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={requirements.disallowTransparency}
              onChange={(e) =>
                onUpdateRequirements({ disallowTransparency: e.target.checked })
              }
              className="rounded border-slate-300"
            />
            Flag Transparent Pixels
          </label>
          <div className="flex items-center gap-2">
            <span>Min Sharpness Variance:</span>
            <input
              type="number"
              value={requirements.minSharpnessVariance}
              onChange={(e) =>
                onUpdateRequirements({ minSharpnessVariance: Number(e.target.value) })
              }
              className="w-16 px-2 py-1 text-xs font-mono border border-slate-300 rounded"
            />
          </div>
        </div>

        <div className="flex items-start gap-2 p-3 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-600">
          <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
          <span>
            Each report explicitly separates <strong>Technical Checks</strong> (exact pixel
            dimensions, aspect ratio, format, file size, distortion, transparency, sRGB output)
            from <strong>Heuristic Visual Estimates</strong> (Laplacian blur variance, white border
            percentage, product center detail, 8×8 compression blockiness). Heuristic checks are
            advisory signals—use Manual QC Approval for final sign-off.
          </span>
        </div>
      </div>

      {/* Results Filter & Master-Detail Inspection */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'ALL', label: `All (${processedItems.length})` },
                  { id: 'PASS', label: `PASS (${counts.pass})` },
                  { id: 'WARNING', label: `WARNING (${counts.warn})` },
                  { id: 'FAIL', label: `FAIL (${counts.fail})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilterStatus(tab.id)}
                  className={`px-3 py-1 text-xs font-medium rounded-md ${
                    filterStatus === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              {processedItems.length === 0
                ? 'Process images in the batch to generate automated 12-point QC reports.'
                : 'No processed images match the selected QC filter.'}
            </div>
          ) : (
            <div className="max-h-[540px] overflow-y-auto divide-y divide-slate-100">
              {filtered.map((item) => {
                const eff = getEffectiveQCStatus(item);
                const selected = inspectedItem?.id === item.id;
                const variantCount = item.processedVariants?.length || 1;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setInspectedId(item.id);
                      setInspectedPresetId(item.processedVariants?.[0]?.presetId || null);
                    }}
                    className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 ${
                      selected ? 'bg-blue-50/50' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={item.processed?.previewThumbUrl || item.thumbUrl}
                        alt=""
                        className="w-10 h-10 object-cover rounded border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {item.fileName}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                          {variantCount > 1
                            ? `${variantCount} PDF sizes generated`
                            : `${item.processed?.width}×${item.processed?.height}`}{' '}
                          · {item.processed?.format.toUpperCase()} ·{' '}
                          {formatBytes(item.processed?.fileSize || 0)}
                          {item.manualQcStatus ? ' · Manual Override' : ''}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono font-semibold rounded border shrink-0 ${
                        eff === 'PASS'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : eff === 'WARNING'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-red-50 text-red-800 border-red-200'
                      }`}
                    >
                      {eff === 'PASS' && <CheckCircle2 className="w-3 h-3" />}
                      {eff === 'WARNING' && <AlertTriangle className="w-3 h-3" />}
                      {eff === 'FAIL' && <XCircle className="w-3 h-3" />}
                      {eff}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Detailed 12-Point QC Report Inspector */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          {inspectedItem && activeQcReport ? (
            <>
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900 truncate">
                    QC Report: {inspectedItem.fileName}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Auto Status: {activeQcReport.overallStatus}
                    {inspectedItem.manualQcStatus
                      ? ` · Manual Sign-off: ${inspectedItem.manualQcStatus}`
                      : ''}
                  </p>
                </div>
              </div>

              {activeVariants.length > 1 && (
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-slate-600">
                    Inspect PDF Platform Variant ({activeVariants.length} generated):
                  </label>
                  <select
                    value={activeVariant?.presetId || ''}
                    onChange={(e) => setInspectedPresetId(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                  >
                    {activeVariants.map((v) => (
                      <option key={v.presetId} value={v.presetId}>
                        {v.presetName} — {v.width}×{v.height} ({v.qc?.overallStatus || 'PASS'})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Manual QC Approval Controls */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                <div className="text-xs font-semibold text-slate-800">
                  Manual QC Approval &amp; Override
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['PASS', 'WARNING', 'FAIL'] as QCStatus[]).map((st) => (
                    <button
                      key={st}
                      onClick={() =>
                        onManualOverride(
                          inspectedItem.id,
                          st,
                          inspectedItem.manualQcNote
                        )
                      }
                      className={`px-2.5 py-1 text-[11px] font-mono font-semibold rounded border ${
                        inspectedItem.manualQcStatus === st
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      Approve {st}
                    </button>
                  ))}
                  {inspectedItem.manualQcStatus && (
                    <button
                      onClick={() => onManualOverride(inspectedItem.id, null, '')}
                      className="px-2 py-1 text-[11px] text-slate-600 hover:text-slate-900"
                    >
                      Reset to Auto
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={inspectedItem.manualQcNote}
                  onChange={(e) =>
                    onManualOverride(
                      inspectedItem.id,
                      inspectedItem.manualQcStatus || activeQcReport.overallStatus,
                      e.target.value
                    )
                  }
                  placeholder="Optional reviewer note…"
                  className="w-full px-2.5 py-1 text-xs bg-white border border-slate-300 rounded"
                />
              </div>

              {/* 12 Checks Breakdown */}
              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {activeQcReport.checks.map((chk) => (
                  <div
                    key={chk.id}
                    className="p-2.5 border border-slate-200 rounded-lg space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          {chk.label}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">
                          [{chk.kind === 'technical' ? 'Technical' : 'Heuristic Estimate'}]
                        </span>
                      </div>
                      <span
                        className={`text-[11px] font-mono font-semibold ${
                          chk.status === 'PASS'
                            ? 'text-emerald-700'
                            : chk.status === 'WARNING'
                            ? 'text-amber-700'
                            : 'text-red-700'
                        }`}
                      >
                        {chk.status}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-700 tabular-nums">
                      Measured: {chk.measuredValue} · Target: {chk.requirement}
                    </div>
                    <div className="text-[11px] text-slate-500">{chk.note}</div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="p-8 text-center text-xs text-slate-500">
              Select a processed image to inspect its 12-point QC report.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
