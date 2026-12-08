import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Download,
  ExternalLink,
  FileArchive,
  Globe,
  Image as ImageIcon,
  Layers,
  Lock,
  Search,
  Sparkles,
} from 'lucide-react';
import { UILanguage } from '../types/studio';
import {
  downloadVerifiedGalleryZip,
  fetchProxiedImageBlob,
  fetchSkuImageChunk,
  VerifiedWebImageItem,
} from '../utils/bulkAiOrchestratorClient';
import { triggerBlobDownload } from '../utils/exporter';
import { formatBytes } from '../utils/imageHelpers';
import type { StudioDeepLinkTarget } from '../utils/studioSearchEngine';

interface GoogleImageSearchGalleryViewProps {
  language: UILanguage;
  canExport: boolean;
  isReadOnlyPreview?: boolean;
  deepLink?: StudioDeepLinkTarget | null;
  externalSearchQuery?: string;
  wingBarNode?: React.ReactNode;
  taskAiStripNode?: React.ReactNode;
  onBlockedAction?: (msg: string) => void;
  onSendToFbStudio: (payload: { imageUrl: string; title: string }) => void;
  onAddFilesToBatch?: (files: File[]) => void;
  onNotify?: (msg: string) => void;
}

type GalleryFilter = 'ALL' | 'HIGH_RES' | 'SQUARE' | 'PORTRAIT' | 'LANDSCAPE';

const SAMPLE_TITLES = [
  'CeraVe Foaming Facial Cleanser 236ml',
  'Anker Soundcore R50i True Wireless Earbuds',
  'COSRX Advanced Snail 96 Mucin Power Essence',
  'Philips Hair Straightener HP8302',
  'Sundarban Natural Raw Honeycomb Honey 500g',
];

function safeExternalHref(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export const GoogleImageSearchGalleryView: React.FC<GoogleImageSearchGalleryViewProps> = ({
  language,
  canExport,
  isReadOnlyPreview = false,
  deepLink = null,
  externalSearchQuery,
  wingBarNode,
  taskAiStripNode,
  onBlockedAction,
  onSendToFbStudio,
  onAddFilesToBatch,
  onNotify,
}) => {
  const [queryTitle, setQueryTitle] = useState('CeraVe Foaming Facial Cleanser 236ml');
  const [targetDepth, setTargetDepth] = useState<6 | 12>(6);
  const [filterMode, setFilterMode] = useState<GalleryFilter>('ALL');
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<VerifiedWebImageItem[]>([]);
  const [activeSearchedTitle, setActiveSearchedTitle] = useState('');
  const [groundedSourcesCount, setGroundedSourcesCount] = useState(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isExportingZip, setIsExportingZip] = useState(false);
  const [isPushingBatch, setIsPushingBatch] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const runGoogleTitleSearch = async (overrideTitle?: string) => {
    const clean = (overrideTitle ?? queryTitle).trim();
    if (clean.length < 2) {
      setErrorMsg(
        language === 'bn'
          ? 'অন্তত ২ অক্ষরের প্রোডাক্ট বা বিষয়ের টাইটেল লিখুন।'
          : 'Please enter a product or topic title (at least 2 characters).'
      );
      return;
    }

    setErrorMsg(null);
    setStatusMsg(null);
    setIsSearching(true);
    setSelectedIds([]);

    try {
      const itemsToProbe =
        targetDepth === 12
          ? [
              { sku: 'SEARCH-MAIN', title: clean },
              { sku: 'SEARCH-PACK', title: `${clean} official product photo` },
            ]
          : [{ sku: 'SEARCH-MAIN', title: clean }];

      const chunks = await fetchSkuImageChunk({
        items: itemsToProbe,
        maxImagesPerSku: 6,
      });

      const dedup = new Map<string, VerifiedWebImageItem>();
      let sourcesTotal = 0;
      let chunkErr: string | undefined;

      for (const ch of chunks) {
        sourcesTotal += ch.groundedSourcesCount || 0;
        if (ch.error && !chunkErr) chunkErr = ch.error;
        for (const img of ch.images) {
          if (!dedup.has(img.originalImageUrl)) {
            dedup.set(img.originalImageUrl, img);
          }
        }
      }

      const merged = Array.from(dedup.values());
      setResults(merged);
      setActiveSearchedTitle(clean);
      setGroundedSourcesCount(sourcesTotal);

      if (merged.length === 0) {
        setErrorMsg(
          chunkErr ||
            (language === 'bn'
              ? 'এই টাইটেলের জন্য সরাসরি ডাউনলোডযোগ্য ছবি পাওয়া যায়নি—টাইটেল আরেকটু নির্দিষ্ট করে আবার চেষ্টা করুন।'
              : 'No directly fetchable product images found on grounded pages. Try adding brand/model details.')
        );
      } else {
        setStatusMsg(
          language === 'bn'
            ? `"${clean}" এর জন্য ${sourcesTotal}টি গুগল সোর্স থেকে ${merged.length}টি আসল ছবি যাচাই করে আনা হয়েছে।`
            : `Verified ${merged.length} authentic images across ${sourcesTotal} grounded Google sources for "${clean}".`
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google image search failed.');
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    if (deepLink?.tab === 'google-images' && deepLink.sector) {
      setQueryTitle(deepLink.sector);
      void runGoogleTitleSearch(deepLink.sector);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deepLink?.nonce]);

  useEffect(() => {
    if (externalSearchQuery && externalSearchQuery.trim().length > 0) {
      setQueryTitle(externalSearchQuery);
    }
  }, [externalSearchQuery]);

  const filteredResults = useMemo(() => {
    return results.filter((img) => {
      if (filterMode === 'HIGH_RES') return img.width >= 800 || img.height >= 800;
      if (filterMode === 'SQUARE') return Math.abs(img.width - img.height) / Math.max(img.width, img.height, 1) <= 0.14;
      if (filterMode === 'PORTRAIT') return img.height > img.width * 1.1;
      if (filterMode === 'LANDSCAPE') return img.width > img.height * 1.1;
      return true;
    });
  }, [results, filterMode]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleDownloadSingle = async (img: VerifiedWebImageItem) => {
    if (!canExport) {
      onBlockedAction?.(
        language === 'bn'
          ? 'এক্সেস নেই আপনার — ডাউনলোড করতে অ্যাডমিনের অনুমতি নিন।'
          : 'Download permission is restricted for your role.'
      );
      return;
    }
    setBusyId(img.id);
    setErrorMsg(null);
    try {
      const blob = await fetchProxiedImageBlob(img.proxiedUrl);
      const ext =
        img.mimeType.includes('png')
          ? 'png'
          : img.mimeType.includes('webp')
          ? 'webp'
          : 'jpg';
      const slug = (activeSearchedTitle || 'google_image')
        .replace(/[^a-zA-Z0-9_-]+/g, '_')
        .slice(0, 48);
      const fileName = `${slug}_${img.width}x${img.height}.${ext}`;
      await triggerBlobDownload(blob, fileName, 0);
      const msg =
        language === 'bn'
          ? `ডাউনলোড সম্পন্ন: ${fileName} (${img.width}×${img.height} px)`
          : `Downloaded ${fileName} (${img.width}×${img.height} px)`;
      setStatusMsg(msg);
      onNotify?.(msg);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Download failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDownloadSelectedZip = async () => {
    if (!canExport) {
      onBlockedAction?.(
        language === 'bn'
          ? 'এক্সেস নেই আপনার — ZIP ডাউনলোড করতে অ্যাডমিনের অনুমতি নিন।'
          : 'Download permission is restricted.'
      );
      return;
    }
    const chosen = filteredResults.filter((r) => selectedIds.includes(r.id));
    const list = chosen.length > 0 ? chosen : filteredResults;
    if (list.length === 0) return;

    setIsExportingZip(true);
    setErrorMsg(null);
    try {
      const packed = await downloadVerifiedGalleryZip(
        list.map((img) => ({ label: activeSearchedTitle || 'product', img })),
        'ALLURA_GOOGLE_IMAGES'
      );
      const msg =
        language === 'bn'
          ? `${packed}টি ভেরিফাইড গুগল ছবি ZIP আকারে ডাউনলোড হয়েছে।`
          : `Downloaded ${packed} verified Google images as ZIP.`;
      setStatusMsg(msg);
      onNotify?.(msg);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ZIP export failed.');
    } finally {
      setIsExportingZip(false);
    }
  };

  const handlePushToBatch = async (imgs: VerifiedWebImageItem[]) => {
    if (!onAddFilesToBatch || imgs.length === 0) return;
    if (isReadOnlyPreview) {
      onBlockedAction?.(
        language === 'bn'
          ? 'এক্সেস নেই আপনার — ওয়ার্কস্পেস ব্যাচে পাঠাতে অনুমতি নিন।'
          : 'Workspace write access is locked for this role.'
      );
      return;
    }
    setIsPushingBatch(true);
    setErrorMsg(null);
    try {
      const files: File[] = [];
      const slug = (activeSearchedTitle || 'product').replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 40);
      for (let i = 0; i < imgs.length; i++) {
        const img = imgs[i];
        const blob = await fetchProxiedImageBlob(img.proxiedUrl);
        const ext = img.mimeType.includes('png')
          ? 'png'
          : img.mimeType.includes('webp')
          ? 'webp'
          : 'jpg';
        files.push(
          new File([blob], `${slug}_${i + 1}_${img.width}x${img.height}.${ext}`, {
            type: blob.type || img.mimeType || 'image/jpeg',
          })
        );
      }
      onAddFilesToBatch(files);
      const msg =
        language === 'bn'
          ? `${files.length}টি আসল ছবি অ্যাক্টিভ ওয়ার্কস্পেস ব্যাচে যোগ হয়েছে।`
          : `Added ${files.length} verified image(s) to the active workspace batch.`;
      setStatusMsg(msg);
      onNotify?.(msg);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not push images to batch.');
    } finally {
      setIsPushingBatch(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="border border-sky-200 bg-gradient-to-r from-sky-50/80 via-white to-teal-50/70 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start gap-3.5 max-w-3xl">
          <div className="w-10 h-10 rounded-xl bg-sky-700 text-white flex items-center justify-center shrink-0">
            <Globe className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">
              {language === 'bn'
                ? 'গুগল ইমেজ সার্চ ও ভেরিফাইড ডাউনলোড গ্যালারি (টাইটেল অনুযায়ী আসল ছবি)'
                : 'Google Image Search & Verified Download Gallery (By Title)'}
            </h1>
            <p className="text-xs text-slate-700 leading-relaxed">
              {language === 'bn'
                ? 'যেকোনো প্রোডাক্ট বা বিষয়ের টাইটেল লিখুন—সিস্টেম লাইভ গুগল সার্চ করে অফিশিয়াল ওয়েবসাইট ও মার্কেটপ্লেস থেকে আসল ছবি খুঁজে আনবে। প্রতিটি ছবির মাপ (px), ফরম্যাট, ফাইল সাইজ ও ক্লিকেবল সোর্স লিংক দেখা যাবে এবং ১ ক্লিকেই FB ৪-সাইজ পোস্ট স্টুডিওতে বসানো যাবে।'
                : 'Enter any product or topic title to search Google for real images across official brand pages and stores. Inspect exact pixel resolution, MIME type, file size, clickable source URLs, download ZIPs, or place directly into FB 4-Size Studio.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={filteredResults.length === 0 || isExportingZip || !canExport}
            onClick={() => void handleDownloadSelectedZip()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg disabled:opacity-40 whitespace-nowrap"
          >
            {canExport ? <FileArchive className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            {isExportingZip
              ? language === 'bn'
                ? 'ZIP তৈরি হচ্ছে…'
                : 'Packing ZIP…'
              : selectedIds.length > 0
              ? language === 'bn'
                ? `সিলেক্টেড ${selectedIds.length}টি ZIP ডাউনলোড`
                : `Download ${selectedIds.length} ZIP`
              : language === 'bn'
              ? 'সব ছবি ZIP ডাউনলোড'
              : 'Download All ZIP'}
          </button>
        </div>
      </div>

      {wingBarNode}
      {taskAiStripNode}

      {/* Search Bar & Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runGoogleTitleSearch();
          }}
          className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5"
        >
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={queryTitle}
              onChange={(e) => setQueryTitle(e.target.value)}
              placeholder={
                language === 'bn'
                  ? 'প্রোডাক্ট বা বিষয়ের সঠিক টাইটেল লিখুন (যেমন: CeraVe Foaming Facial Cleanser 236ml)…'
                  : 'Enter exact product or topic title (e.g. CeraVe Foaming Facial Cleanser 236ml)…'
              }
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:border-sky-600 focus:outline-none text-slate-900"
            />
          </div>

          <select
            value={targetDepth}
            onChange={(e) => setTargetDepth(Number(e.target.value) === 12 ? 12 : 6)}
            className="px-3 py-2.5 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-800"
            aria-label="Target image count"
          >
            <option value={6}>
              {language === 'bn' ? 'সর্বোচ্চ ৬টি আসল ছবি' : 'Up to 6 verified images'}
            </option>
            <option value={12}>
              {language === 'bn' ? 'ডিপ সার্চ (১২টি পর্যন্ত)' : 'Deep search (up to 12)'}
            </option>
          </select>

          <button
            type="submit"
            disabled={isSearching}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg disabled:opacity-50 whitespace-nowrap"
          >
            <Search className="w-3.5 h-3.5" />
            {isSearching
              ? language === 'bn'
                ? 'গুগলে খোঁজা হচ্ছে…'
                : 'Searching Google…'
              : language === 'bn'
              ? 'গুগল থেকে ছবি খুঁজুন'
              : 'Search Google Images'}
          </button>
        </form>

        {/* Sample Product Title Chips & Resolution Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-500 mr-1">
              {language === 'bn' ? 'দ্রুত টেস্ট টাইটেল:' : 'Try Sample:'}
            </span>
            {SAMPLE_TITLES.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setQueryTitle(sample);
                  void runGoogleTitleSearch(sample);
                }}
                className="px-2.5 py-1 text-[11px] font-medium bg-slate-100 hover:bg-sky-50 hover:text-sky-800 text-slate-700 rounded-md border border-slate-200 transition-colors"
              >
                {sample}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'ALL', label: language === 'bn' ? 'সব মাপ' : 'All' },
                { id: 'HIGH_RES', label: 'HD ≥ 800px' },
                { id: 'SQUARE', label: 'Square 1:1' },
                { id: 'PORTRAIT', label: 'Portrait' },
                { id: 'LANDSCAPE', label: 'Landscape' },
              ] as Array<{ id: GalleryFilter; label: string }>
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-colors ${
                  filterMode === f.id
                    ? 'bg-sky-700 text-white border-sky-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Notices / Errors */}
      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-900 rounded-xl px-4 py-3 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">{errorMsg}</div>
        </div>
      )}

      {statusMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl px-4 py-2.5 text-xs flex items-center justify-between gap-2">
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

      {/* Bulk Selection Bar */}
      {filteredResults.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3 tabular-nums">
            <span className="font-semibold text-slate-900">
              {language === 'bn'
                ? `${filteredResults.length}টি যাচাইকৃত ছবি (${groundedSourcesCount}টি সোর্স)`
                : `${filteredResults.length} Verified Images (${groundedSourcesCount} Sources)`}
            </span>
            <button
              type="button"
              onClick={() =>
                setSelectedIds(
                  selectedIds.length === filteredResults.length
                    ? []
                    : filteredResults.map((r) => r.id)
                )
              }
              className="text-sky-700 font-medium hover:underline"
            >
              {selectedIds.length === filteredResults.length
                ? language === 'bn'
                  ? 'সিলেকশন বাতিল'
                  : 'Clear Selection'
                : language === 'bn'
                ? 'সবগুলো সিলেক্ট করুন'
                : 'Select All'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onAddFilesToBatch && (
              <button
                type="button"
                disabled={isPushingBatch || isReadOnlyPreview}
                onClick={() => {
                  const chosen = filteredResults.filter((r) => selectedIds.includes(r.id));
                  void handlePushToBatch(chosen.length > 0 ? chosen : filteredResults);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 disabled:opacity-40"
              >
                <Layers className="w-3.5 h-3.5" />
                {isPushingBatch
                  ? language === 'bn'
                    ? 'ব্যাচে যাচ্ছে…'
                    : 'Sending…'
                  : selectedIds.length > 0
                  ? language === 'bn'
                    ? `সিলেক্টেড ${selectedIds.length}টি ওয়ার্কস্পেস ব্যাচে পাঠান`
                    : `Send ${selectedIds.length} to Batch`
                  : language === 'bn'
                  ? 'সবগুলো ওয়ার্কস্পেস ব্যাচে পাঠান'
                  : 'Send All to Batch'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Results Grid */}
      {isSearching ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2">
          <div className="text-sm font-semibold text-slate-900">
            {language === 'bn'
              ? `"${queryTitle}" গুগলে খোঁজা হচ্ছে এবং আসল ছবির রেজোলিউশন যাচাই চলছে…`
              : `Searching Google & verifying live image dimensions for "${queryTitle}"…`}
          </div>
          <div className="text-xs text-slate-500">
            {language === 'bn'
              ? 'সোর্স পেজ স্ক্যান ও পিক্সেল মাপ প্রোব করতে কয়েক সেকেন্ড সময় লাগে।'
              : 'Scanning grounded product pages and probing exact Width × Height pixels.'}
          </div>
        </div>
      ) : filteredResults.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-xl p-12 text-center space-y-2">
          <ImageIcon className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="text-sm font-semibold text-slate-800">
            {results.length === 0
              ? language === 'bn'
                ? 'উপরের সার্চ বক্সে টাইটেল লিখে "গুগল থেকে ছবি খুঁজুন" চাপুন'
                : 'Enter a product title above and click Search Google Images'
              : language === 'bn'
              ? 'এই রেজোলিউশন ফিল্টারে কোনো ছবি নেই — "সব মাপ" নির্বাচন করুন।'
              : 'No images match this orientation/HD filter — switch to All.'}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredResults.map((img) => {
            const isSelected = selectedIds.includes(img.id);
            const href = safeExternalHref(img.sourcePageUrl);
            return (
              <div
                key={img.id}
                className={`bg-white border rounded-xl overflow-hidden flex flex-col justify-between transition-colors ${
                  isSelected ? 'border-sky-600 ring-2 ring-sky-200' : 'border-slate-200'
                }`}
              >
                {/* Image Stage */}
                <div className="relative h-56 bg-slate-100 flex items-center justify-center p-3 border-b border-slate-200">
                  <img
                    src={img.proxiedUrl}
                    alt={img.sourceTitle || activeSearchedTitle}
                    loading="lazy"
                    className="max-w-full max-h-full object-contain rounded"
                  />

                  <button
                    type="button"
                    onClick={() => toggleSelect(img.id)}
                    aria-label="Select image"
                    className={`absolute top-2.5 left-2.5 w-6 h-6 rounded-md border flex items-center justify-center transition-colors ${
                      isSelected
                        ? 'bg-sky-700 border-sky-700 text-white'
                        : 'bg-white/95 border-slate-300 text-transparent hover:border-sky-500'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>

                  <div className="absolute bottom-2.5 right-2.5 bg-slate-900/85 text-white text-[10px] font-mono px-2 py-0.5 rounded tabular-nums">
                    {img.width}×{img.height} px · {img.aspectRatioLabel}
                  </div>
                </div>

                {/* Metadata & Actions */}
                <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-slate-900 line-clamp-2">
                      {img.sourceTitle || activeSearchedTitle}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-600 tabular-nums">
                      <span className="bg-slate-100 px-1.5 py-0.5 rounded">
                        {img.mimeType.replace('image/', '').toUpperCase()}
                      </span>
                      <span>{formatBytes(img.fileSizeBytes)}</span>
                      <span className="text-slate-400">·</span>
                      <span className="truncate max-w-[140px]">{img.sourceDomain}</span>
                    </div>
                    {href && (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-sky-700 hover:underline truncate max-w-full"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="truncate">{img.sourcePageUrl}</span>
                      </a>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      disabled={!canExport || busyId === img.id}
                      onClick={() => void handleDownloadSingle(img)}
                      className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-[11px] font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg disabled:opacity-40"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {busyId === img.id
                        ? '…'
                        : language === 'bn'
                        ? 'ডাউনলোড'
                        : 'Download'}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onSendToFbStudio({
                          imageUrl: img.proxiedUrl,
                          title: activeSearchedTitle || queryTitle,
                        })
                      }
                      className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-[11px] font-semibold text-white bg-gradient-to-r from-amber-600 to-emerald-600 hover:brightness-105 rounded-lg"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {language === 'bn' ? 'FB ৪-সাইজে বসান' : 'Place in FB 4-Size'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
