import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  Eye,
  FileArchive,
  Image as ImageIcon,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { BrandProfile, StudioImageItem, UILanguage } from '../types/studio';
import {
  createDemoProductCanvas,
  DEFAULT_FB_BRIEF_BN,
  downloadAllFourFbZip,
  downloadSingleFbStandardImage,
  FB_STANDARD_FORMATS,
  FB_THEME_PRESETS,
  FbExportFormat,
  FbPostStandardBrief,
  FbPostThemeId,
  FbStandardFormatId,
  FbStandardFormatSpec,
  renderFbFormatToBlob,
  renderFbStandardPost,
  SAMPLE_FB_BRIEFS,
} from '../utils/fbPostComposer';
import { getOriginalBlob } from '../utils/storage';
import { formatBytes } from '../utils/imageHelpers';

import { fetchProxiedImageBlob } from '../utils/bulkAiOrchestratorClient';

interface FbPostStandardBuilderProps {
  language: UILanguage;
  brand: BrandProfile;
  items: StudioImageItem[];
  canExport?: boolean;
  isReadOnlyPreview?: boolean;
  pendingImageHandoff?: { imageUrl: string; title: string; nonce: number } | null;
  onConsumeImageHandoff?: () => void;
  onBlockedAction?: (msg: string) => void;
  onAddGeneratedFilesToBatch?: (files: File[]) => void;
  onNotify?: (msg: string) => void;
}

type ProductBitmapSource = CanvasImageSource & { width: number; height: number };

function loadImageElementFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode image'));
    img.src = url;
  });
}

async function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob);
  try {
    const img = await loadImageElementFromUrl(url);
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const FbPostStandardBuilder: React.FC<FbPostStandardBuilderProps> = ({
  language,
  brand,
  items,
  canExport = true,
  isReadOnlyPreview = false,
  pendingImageHandoff = null,
  onConsumeImageHandoff,
  onBlockedAction,
  onAddGeneratedFilesToBatch,
  onNotify,
}) => {
  const [brief, setBrief] = useState<FbPostStandardBrief>(DEFAULT_FB_BRIEF_BN);
  const [activeFormatId, setActiveFormatId] = useState<FbStandardFormatId>('fb-square');
  const [productLabel, setProductLabel] = useState<string>('Demo Studio Reserve');
  const [isUsingDemo, setIsUsingDemo] = useState<boolean>(true);
  const [productSource, setProductSource] = useState<ProductBitmapSource>(() =>
    createDemoProductCanvas()
  );
  const [logoBitmap, setLogoBitmap] = useState<HTMLImageElement | null>(null);
  const [isExportingZip, setIsExportingZip] = useState(false);
  const [exportingSingleId, setExportingSingleId] = useState<FbStandardFormatId | null>(null);
  const [isPushingBatch, setIsPushingBatch] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const spotlightCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const gridCanvasRefs = useRef<Record<FbStandardFormatId, HTMLCanvasElement | null>>({
    'fb-square': null,
    'fb-portrait': null,
    'fb-landscape': null,
    'fb-story': null,
  });

  // Load brand logo bitmap if configured
  useEffect(() => {
    let cancelled = false;
    if (!brand.logoDataUrl) {
      setLogoBitmap(null);
      return;
    }
    loadImageElementFromUrl(brand.logoDataUrl)
      .then((img) => {
        if (!cancelled) setLogoBitmap(img);
      })
      .catch(() => {
        if (!cancelled) setLogoBitmap(null);
      });
    return () => {
      cancelled = true;
    };
  }, [brand.logoDataUrl]);

  // Auto-load image handed off from Google Image Search Gallery or Unified Bulk AI Hub
  useEffect(() => {
    if (!pendingImageHandoff?.imageUrl) return;
    let cancelled = false;
    const { imageUrl, title } = pendingImageHandoff;

    fetchProxiedImageBlob(imageUrl)
      .then((blob) => loadImageFromBlob(blob))
      .then((img) => {
        if (cancelled) return;
        setProductSource(img);
        setProductLabel(title || 'Google Search Product');
        setIsUsingDemo(false);
        if (title.trim()) {
          setBrief((prev) => ({
            ...prev,
            headline: title.trim().slice(0, 72),
          }));
        }
        setStatusMsg(
          language === 'bn'
            ? `গুগল থেকে ছবিটি ৪টি FB সাইজে বসানো হয়েছে: ${title}`
            : `Placed image into all 4 FB Standard sizes: ${title}`
        );
        onConsumeImageHandoff?.();
      })
      .catch(() => {
        if (!cancelled) {
          setStatusMsg(
            language === 'bn'
              ? 'সোর্স ছবিটি সরাসরি লোড করা যায়নি — অনুগ্রহ করে ডাউনলোড করে আপলোড করুন।'
              : 'Could not auto-load external image — please download and upload manually.'
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [pendingImageHandoff?.nonce]);

  const activeFormatSpec = useMemo(
    () => FB_STANDARD_FORMATS.find((f) => f.id === activeFormatId) || FB_STANDARD_FORMATS[0],
    [activeFormatId]
  );

  // Debounced live render of all 4 standard canvases + spotlight canvas
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const renderAll = async () => {
        // Spotlight render
        if (spotlightCanvasRef.current && !cancelled) {
          await renderFbStandardPost({
            canvas: spotlightCanvasRef.current,
            format: activeFormatSpec,
            brief,
            productSource,
            brand,
            logoBitmap,
            includeSafeZoneOverlay: true,
            previewScale: 0.55,
          });
        }
        // All 4 standard cards render simultaneously
        for (const fmt of FB_STANDARD_FORMATS) {
          if (cancelled) break;
          const targetCanvas = gridCanvasRefs.current[fmt.id];
          if (!targetCanvas) continue;
          await renderFbStandardPost({
            canvas: targetCanvas,
            format: fmt,
            brief,
            productSource,
            brand,
            logoBitmap,
            includeSafeZoneOverlay: true,
            previewScale: 0.34,
          });
        }
      };
      void renderAll();
    }, 110);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [brief, productSource, brand, logoBitmap, activeFormatSpec]);

  const handleUploadProductFile = async (file: File) => {
    try {
      const img = await loadImageFromBlob(file);
      setProductSource(img);
      setProductLabel(file.name);
      setIsUsingDemo(false);
      setStatusMsg(
        language === 'bn'
          ? `আসল প্রোডাক্ট ছবি লোড হয়েছে: ${file.name}`
          : `Loaded product photo: ${file.name}`
      );
    } catch {
      setStatusMsg(
        language === 'bn'
          ? 'ছবি ডিকোড করা যায়নি — JPG, PNG বা WebP দিন।'
          : 'Could not decode image — please pick JPG, PNG, or WebP.'
      );
    }
  };

  const handleSelectWorkspaceItem = async (item: StudioImageItem) => {
    try {
      const origBlob = await getOriginalBlob(item.id);
      if (origBlob) {
        const img = await loadImageFromBlob(origBlob);
        setProductSource(img);
        setProductLabel(item.fileName);
        setIsUsingDemo(false);
        setStatusMsg(
          language === 'bn'
            ? `ওয়ার্কস্পেস থেকে লোড হয়েছে: ${item.fileName}`
            : `Loaded from workspace: ${item.fileName}`
        );
        return;
      }
      if (item.thumbUrl) {
        const img = await loadImageElementFromUrl(item.thumbUrl);
        setProductSource(img);
        setProductLabel(item.fileName);
        setIsUsingDemo(false);
      }
    } catch {
      setStatusMsg(
        language === 'bn' ? 'ওয়ার্কস্পেস ছবিটি লোড করা যায়নি।' : 'Unable to load workspace image.'
      );
    }
  };

  const handleResetDemoProduct = () => {
    setProductSource(createDemoProductCanvas());
    setProductLabel('Demo Studio Reserve');
    setIsUsingDemo(true);
  };

  const updateBrief = useCallback(
    <K extends keyof FbPostStandardBrief>(key: K, val: FbPostStandardBrief[K]) => {
      setBrief((prev) => ({ ...prev, [key]: val }));
    },
    []
  );

  const handleDownloadSingle = async (fmt: FbStandardFormatSpec) => {
    if (!canExport) {
      onBlockedAction?.(
        language === 'bn'
          ? 'এক্সেস নেই আপনার — ডাউনলোড করতে অ্যাডমিনের অনুমতি নিন।'
          : 'Export permission is locked for this role.'
      );
      return;
    }
    setExportingSingleId(fmt.id);
    try {
      const fileName = await downloadSingleFbStandardImage({
        format: fmt,
        brief,
        productSource,
        brand,
        logoBitmap,
      });
      const msg =
        language === 'bn'
          ? `ডাউনলোড সম্পন্ন: ${fileName} (${fmt.width}×${fmt.height})`
          : `Downloaded ${fileName} (${fmt.width}×${fmt.height})`;
      setStatusMsg(msg);
      onNotify?.(msg);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Download failed');
    } finally {
      setExportingSingleId(null);
    }
  };

  const handleDownloadAllZip = async () => {
    if (!canExport) {
      onBlockedAction?.(
        language === 'bn'
          ? 'এক্সেস নেই আপনার — ZIP ডাউনলোড করতে অ্যাডমিনের অনুমতি নিন।'
          : 'Export permission is locked for this role.'
      );
      return;
    }
    setIsExportingZip(true);
    try {
      const res = await downloadAllFourFbZip({
        brief,
        productSource,
        brand,
        logoBitmap,
      });
      const msg =
        language === 'bn'
          ? `৪টি স্ট্যান্ডার্ড FB ইমেজ একসাথে ডাউনলোড হয়েছে (${formatBytes(res.totalBytes)})`
          : `Downloaded all 4 FB Standard images ZIP (${formatBytes(res.totalBytes)})`;
      setStatusMsg(msg);
      onNotify?.(msg);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'ZIP export failed');
    } finally {
      setIsExportingZip(false);
    }
  };

  const handlePushFourToBatch = async () => {
    if (!onAddGeneratedFilesToBatch) return;
    if (isReadOnlyPreview) {
      onBlockedAction?.(
        language === 'bn'
          ? 'এক্সেস নেই আপনার — ওয়ার্কস্পেসে যোগ করতে অনুমতি নিন।'
          : 'Write access locked for this wing.'
      );
      return;
    }
    setIsPushingBatch(true);
    try {
      const generatedFiles: File[] = [];
      const brandSlug = (brand.name || 'Allura').replace(/[^a-zA-Z0-9_-]+/g, '_');
      for (const fmt of FB_STANDARD_FORMATS) {
        const blob = await renderFbFormatToBlob({
          format: fmt,
          brief,
          productSource,
          brand,
          logoBitmap,
        });
        const file = new File(
          [blob],
          `${brandSlug}_FB_${fmt.width}x${fmt.height}.${brief.exportFormat}`,
          { type: blob.type || 'image/png' }
        );
        generatedFiles.push(file);
      }
      onAddGeneratedFilesToBatch(generatedFiles);
      const msg =
        language === 'bn'
          ? '৪টি FB স্ট্যান্ডার্ড ইমেজ অ্যাক্টিভ ওয়ার্কস্পেস ব্যাচে পাঠানো হয়েছে।'
          : 'Sent all 4 FB Standard images into the active workspace batch.';
      setStatusMsg(msg);
      onNotify?.(msg);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to send to batch');
    } finally {
      setIsPushingBatch(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Header Bar */}
      <div className="px-6 py-5 border-b border-slate-200 bg-gradient-to-r from-amber-50/80 via-white to-emerald-50/70 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
            <h2 className="text-base font-bold text-slate-900">
              {language === 'bn'
                ? '১-ক্লিক FB পোস্ট স্ট্যান্ডার্ড ইমেজ বিল্ডার (বাংলা ও ইংরেজি নির্ভুল লেআউট)'
                : '1-Click FB Post Standard Image Studio (Bangla & English Precision)'}
            </h2>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
            {language === 'bn'
              ? 'সাধারণ AI ইমেজের মতো লেখা ভেঙে যাওয়া বা প্রোডাক্ট নষ্ট হওয়ার কোনো ঝুঁকি নেই। আপনার আসল প্রোডাক্ট ছবি ও বাংলা/ইংরেজি লেখা দিন—সাথে সাথে ফেসবুকের ৪টি অফিশিয়াল মাপ (1:1, 4:5, 1200×630, 9:16) নির্ভুলভাবে তৈরি হবে।'
              : 'Zero garbled AI text or distorted products. Upload your real product image and Bangla/English copy to generate all 4 official Facebook dimensions simultaneously with safe-zone protection.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onAddGeneratedFilesToBatch && (
            <button
              type="button"
              disabled={isPushingBatch || isReadOnlyPreview}
              onClick={() => void handlePushFourToBatch()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5" />
              {isPushingBatch
                ? language === 'bn'
                  ? 'ব্যাচে যাচ্ছে…'
                  : 'Sending…'
                : language === 'bn'
                ? '৪টি ছবি ওয়ার্কস্পেস ব্যাচে পাঠান'
                : 'Send 4 to Batch'}
            </button>
          )}
          <button
            type="button"
            disabled={isExportingZip || !canExport}
            onClick={() => void handleDownloadAllZip()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-amber-600 via-orange-600 to-emerald-600 rounded-lg hover:brightness-105 disabled:opacity-40 whitespace-nowrap"
          >
            {canExport ? <FileArchive className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            {isExportingZip
              ? language === 'bn'
                ? 'ZIP তৈরি হচ্ছে…'
                : 'Packing 4-Pack ZIP…'
              : language === 'bn'
              ? 'সব ৪টি সাইজ একসাথে ডাউনলোড (ZIP)'
              : 'Download All 4 Sizes (ZIP)'}
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="px-6 py-2.5 bg-emerald-50 border-b border-emerald-200 text-xs text-emerald-900 flex items-center justify-between gap-2">
          <span>{statusMsg}</span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="text-emerald-700 font-medium hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 divide-y xl:divide-y-0 xl:divide-x divide-slate-200">
        {/* LEFT COLUMN: Product Input, Copy & Style Controls */}
        <div className="xl:col-span-5 p-6 space-y-6 bg-slate-50/50">
          {/* Step 1: Real Product Photo Input */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                {language === 'bn' ? '১. আসল প্রোডাক্ট ছবি' : '1. Real Product Photo'}
              </h3>
              <span className="text-[11px] font-mono text-slate-500 truncate max-w-[190px]">
                {isUsingDemo
                  ? language === 'bn'
                    ? 'ডেমো প্রোডাক্ট চালু আছে'
                    : 'Demo product active'
                  : productLabel}
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  void handleUploadProductFile(file);
                  e.target.value = '';
                }
              }}
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                {language === 'bn' ? 'প্রোডাক্ট ছবি আপলোড করুন' : 'Upload Product Photo'}
              </button>
              <button
                type="button"
                onClick={handleResetDemoProduct}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 whitespace-nowrap"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                {language === 'bn' ? 'ডেমো প্রোডাক্ট দিয়ে দেখুন' : 'Try Demo Product'}
              </button>
            </div>

            {items.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <div className="text-[11px] font-medium text-slate-600">
                  {language === 'bn'
                    ? 'অথবা আপলোড করা ওয়ার্কস্পেস থেকে বাছাই করুন:'
                    : 'Or pick from your uploaded workspace:'}
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {items.slice(0, 8).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => void handleSelectWorkspaceItem(item)}
                      className={`w-12 h-12 rounded-lg border shrink-0 overflow-hidden transition-colors ${
                        productLabel === item.fileName && !isUsingDemo
                          ? 'border-amber-600 ring-2 ring-amber-400'
                          : 'border-slate-200 hover:border-slate-400'
                      }`}
                      title={item.fileName}
                    >
                      {item.thumbUrl ? (
                        <img
                          src={item.thumbUrl}
                          alt={item.fileName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-[9px] font-mono text-slate-600">
                          {item.originalFormat}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Studio Toggles */}
            <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
              <label className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={brief.removeWhiteBg}
                  onChange={(e) => updateBrief('removeWhiteBg', e.target.checked)}
                  className="rounded border-slate-300"
                />
                <span className="text-slate-800 truncate">
                  {language === 'bn' ? 'সাদা BG ক্লিন' : 'Clean White BG'}
                </span>
              </label>
              <label className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={brief.softShadow}
                  onChange={(e) => updateBrief('softShadow', e.target.checked)}
                  className="rounded border-slate-300"
                />
                <span className="text-slate-800 truncate">
                  {language === 'bn' ? 'সফট স্টুডিও শ্যাডো' : 'Soft Shadow'}
                </span>
              </label>
              <label className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={brief.applyBrandLogo}
                  onChange={(e) => updateBrief('applyBrandLogo', e.target.checked)}
                  className="rounded border-slate-300"
                />
                <span className="text-slate-800 truncate">
                  {language === 'bn' ? 'ব্র্যান্ড লোগো দেখান' : 'Brand Logo'}
                </span>
              </label>
              <label className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={brief.showSafeZone}
                  onChange={(e) => updateBrief('showSafeZone', e.target.checked)}
                  className="rounded border-slate-300"
                />
                <span className="text-slate-800 truncate">
                  {language === 'bn' ? 'সেফ-জোন গাইড' : 'Safe-Zone Guide'}
                </span>
              </label>
            </div>
          </div>

          {/* Step 2: Layout Theme Modes + Quick Copy Samples */}
          <div className="space-y-3 pt-4 border-t border-slate-200">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                {language === 'bn' ? '২. লেআউট থিম ও রেডি স্যাম্পল' : '2. Layout Mode & Quick Samples'}
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(FB_THEME_PRESETS) as FbPostThemeId[]).map((tid) => {
                const tMeta = FB_THEME_PRESETS[tid];
                const selected = brief.themeId === tid;
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => updateBrief('themeId', tid)}
                    className={`p-2.5 rounded-lg border text-left transition-colors ${
                      selected
                        ? 'border-amber-600 bg-amber-50/70'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-semibold text-slate-900 truncate">
                        {language === 'bn' ? tMeta.nameBn : tMeta.nameEn}
                      </span>
                      <span
                        className="w-3.5 h-3.5 rounded-sm border border-slate-300 shrink-0"
                        style={{ backgroundColor: tMeta.accentBg }}
                      />
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">
                      {tMeta.descBn}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] font-medium text-slate-500">
                {language === 'bn' ? 'রেডি টেমপ্লেট টেক্সট:' : 'Quick Copy:'}
              </span>
              {SAMPLE_FB_BRIEFS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => setBrief((prev) => ({ ...prev, ...sample.brief }))}
                  className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:border-amber-500 hover:text-amber-800"
                >
                  {language === 'bn' ? sample.labelBn : sample.labelEn}
                </button>
              ))}
            </div>
          </div>

          {/* Step 3: Bangla & English Copy Fields */}
          <div className="space-y-3 pt-4 border-t border-slate-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              {language === 'bn'
                ? '৩. বাংলা / ইংরেজি নির্ভুল লেখা'
                : '3. Bangla & English Post Copy'}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-medium text-slate-700">
                  {language === 'bn' ? 'কিকার / ব্র্যান্ড ট্যাগ' : 'Kicker / Product Tag'}
                </span>
                <input
                  type="text"
                  value={brief.productTag}
                  onChange={(e) => updateBrief('productTag', e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white text-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-slate-700">
                  {language === 'bn' ? 'ডিসকাউন্ট ব্যাজ' : 'Discount Badge'}
                </span>
                <input
                  type="text"
                  value={brief.discountBadge}
                  onChange={(e) => updateBrief('discountBadge', e.target.value)}
                  placeholder="৩০% ছাড় / FLASH SALE"
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white text-slate-900"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-slate-700">
                {language === 'bn'
                  ? 'মূল হেডলাইন (Enter চাপলে নতুন লাইন হবে)'
                  : 'Main Headline (supports Enter line breaks)'}
              </span>
              <textarea
                rows={2}
                value={brief.headline}
                onChange={(e) => updateBrief('headline', e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-slate-900 font-medium"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-slate-700">
                {language === 'bn' ? 'অফার / বিবরণ টেক্সট' : 'Subheadline / Offer Details'}
              </span>
              <textarea
                rows={2}
                value={brief.subheadline}
                onChange={(e) => updateBrief('subheadline', e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-slate-900"
              />
            </label>

            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <label className="space-y-1">
                <span className="font-medium text-slate-700">
                  {language === 'bn' ? 'অফার দাম' : 'Offer Price'}
                </span>
                <input
                  type="text"
                  value={brief.priceText}
                  onChange={(e) => updateBrief('priceText', e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white font-semibold tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-slate-700">
                  {language === 'bn' ? 'পূর্বের দাম' : 'Old Price'}
                </span>
                <input
                  type="text"
                  value={brief.oldPriceText}
                  onChange={(e) => updateBrief('oldPriceText', e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-slate-700">
                  {language === 'bn' ? 'অর্ডার বাটন' : 'CTA Button'}
                </span>
                <input
                  type="text"
                  value={brief.ctaLabel}
                  onChange={(e) => updateBrief('ctaLabel', e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white font-semibold"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-medium text-slate-700">
                  {language === 'bn' ? 'এক্সপোর্ট ফরম্যাট:' : 'Format:'}
                </span>
                {(['png', 'jpg', 'webp'] as FbExportFormat[]).map((ext) => (
                  <button
                    key={ext}
                    type="button"
                    onClick={() => updateBrief('exportFormat', ext)}
                    className={`px-2.5 py-1 font-mono uppercase rounded border ${
                      brief.exportFormat === ext
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {ext}
                  </button>
                ))}
              </div>

              <label className="flex items-center gap-1.5">
                <span className="font-medium text-slate-700">
                  {language === 'bn' ? 'অ্যাক্সেন্ট:' : 'Accent:'}
                </span>
                <input
                  type="color"
                  value={brief.customAccentColor || FB_THEME_PRESETS[brief.themeId].accentBg}
                  onChange={(e) => updateBrief('customAccentColor', e.target.value)}
                  className="w-7 h-7 rounded border border-slate-300 cursor-pointer bg-white"
                  title="Custom Accent Color"
                />
                {brief.customAccentColor && (
                  <button
                    type="button"
                    onClick={() => updateBrief('customAccentColor', '')}
                    className="text-[11px] text-blue-700 hover:underline"
                  >
                    Reset
                  </button>
                )}
              </label>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Live Spotlight + All 4 Standard Ratios Gallery */}
        <div className="xl:col-span-7 p-6 space-y-6 bg-white">
          {/* Spotlight Preview */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-amber-600" />
                <span className="text-xs font-bold text-slate-900">
                  {language === 'bn' ? activeFormatSpec.titleBn : activeFormatSpec.titleEn}
                </span>
                <span className="text-[11px] font-mono text-slate-600 tabular-nums bg-slate-100 px-2 py-0.5 rounded">
                  {activeFormatSpec.width}×{activeFormatSpec.height} px ·{' '}
                  {activeFormatSpec.ratioBadge}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {language === 'bn' ? 'নির্ভুল বাংলা ফন্ট লকড' : 'Unicode Font Locked'}
                </span>
                <button
                  type="button"
                  disabled={!canExport || exportingSingleId === activeFormatSpec.id}
                  onClick={() => void handleDownloadSingle(activeFormatSpec)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  {exportingSingleId === activeFormatSpec.id
                    ? language === 'bn'
                      ? 'সেভ হচ্ছে…'
                      : 'Saving…'
                    : `${brief.exportFormat.toUpperCase()} Download`}
                </button>
              </div>
            </div>

            <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 flex items-center justify-center min-h-[300px] max-h-[420px]">
              <canvas
                ref={spotlightCanvasRef}
                className="max-w-full max-h-[380px] w-auto h-auto rounded-lg shadow-sm border border-slate-200 bg-white"
              />
            </div>
          </div>

          {/* All 4 Simultaneous Standard Cards */}
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                {language === 'bn'
                  ? '৪টি অফিশিয়াল ফেসবুক স্ট্যান্ডার্ড সাইজ (একসাথে লাইভ)'
                  : 'All 4 Official Facebook Standard Sizes (Live Simultaneous)'}
              </h3>
              <span className="text-[11px] text-slate-500">
                {language === 'bn'
                  ? 'বড় করে দেখতে কার্ডে ক্লিক করুন'
                  : 'Click any card to inspect large'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {FB_STANDARD_FORMATS.map((fmt) => {
                const isSelected = fmt.id === activeFormatId;
                return (
                  <div
                    key={fmt.id}
                    className={`rounded-xl border p-2.5 flex flex-col justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'border-amber-600 bg-amber-50/40'
                        : 'border-slate-200 bg-slate-50/60 hover:border-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveFormatId(fmt.id)}
                      className="text-left space-y-2 w-full"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-bold text-slate-900 truncate">
                          {fmt.ratioBadge}
                        </span>
                        <span className="text-[10px] font-mono text-slate-600 tabular-nums">
                          {fmt.width}×{fmt.height}
                        </span>
                      </div>

                      <div className="h-32 bg-white border border-slate-200 rounded-lg flex items-center justify-center p-1.5 overflow-hidden">
                        <canvas
                          ref={(el) => {
                            gridCanvasRefs.current[fmt.id] = el;
                          }}
                          className="max-w-full max-h-full w-auto h-auto rounded"
                        />
                      </div>

                      <div className="space-y-0.5">
                        <div className="text-[11px] font-semibold text-slate-900 flex items-center justify-between gap-1">
                          <span className="truncate">
                            {language === 'bn' ? fmt.titleBn : fmt.titleEn}
                          </span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-amber-700 shrink-0" />}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate">
                          {language === 'bn' ? fmt.useCaseBn : fmt.useCaseEn}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={!canExport || exportingSingleId === fmt.id}
                      onClick={() => void handleDownloadSingle(fmt)}
                      className="w-full inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-40"
                    >
                      <Download className="w-3 h-3" />
                      {exportingSingleId === fmt.id
                        ? '…'
                        : `${fmt.width}×${fmt.height} ${brief.exportFormat.toUpperCase()}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
