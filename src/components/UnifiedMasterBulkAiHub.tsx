import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Download,
  ExternalLink,
  FileArchive,
  FileSpreadsheet,
  Globe,
  Image as ImageIcon,
  Layers,
  Lock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import { NavigationTab, UILanguage } from '../types/studio';
import {
  BulkCopyOutputRow,
  BulkJobCheckpoint,
  BulkPriceMatrixRow,
  BulkProductRow,
  BulkSkuImageResult,
  clearBulkJobCheckpoint,
  downloadCopyBatchFile,
  downloadPriceMatrixFile,
  downloadSkuImagesBulkZip,
  fetchCopyBatchChunk,
  fetchPriceMatrixChunk,
  fetchProxiedImageBlob,
  fetchSkuImageChunk,
  loadBulkJobCheckpoint,
  parseAttachedBulkProductFile,
  parseBulkPastedLines,
  planUnifiedBulkPipeline,
  SAMPLE_BULK_PRODUCTS,
  saveBulkJobCheckpoint,
  UnifiedPipelinePlan,
} from '../utils/bulkAiOrchestratorClient';

interface UnifiedMasterBulkAiHubProps {
  language: UILanguage;
  canCopyOrDownload: boolean;
  activeBrief: string;
  onChangeBrief: (next: string) => void;
  deepSector?: string;
  onNavigate: (tab: NavigationTab) => void;
  onOpenMasterStrategy8in1: () => void;
  onSendImageToFbStudio?: (payload: { imageUrl: string; title: string }) => void;
  onAddFilesToBatch?: (files: File[]) => void;
}

type ResultViewTab = 'sku-images' | 'price-matrix' | 'bulk-copy';
type BatchSliceLimit = 'ALL' | 25 | 100 | 500;

const DEFAULT_PLATFORMS = ['Daraz', 'Chaldal', 'Shajgoj', 'Pickaboo', 'Aarong', 'Amazon'];

const CONNECTED_PLUGINS = [
  {
    id: 'sku-image-sourcing',
    titleBn: 'Google SKU ইমেজ ফাইন্ডার',
    titleEn: 'Google SKU Image Finder',
    subBn: 'গুগল সার্চ -> আসল ছবি ও ZIP',
    subEn: 'Google Search -> Verified SKU ZIP',
  },
  {
    id: 'bulk-price-intel',
    titleBn: 'MRP বনাম Sale Price র‍্যাডার',
    titleEn: 'MRP vs Sale Price Radar',
    subBn: 'মাল্টি-প্ল্যাটফর্ম দাম ও Excel',
    subEn: 'Multi-Platform Sheet & Excel',
  },
  {
    id: 'bulk-copy-hashtags',
    titleBn: 'বাল্ক বাংলা/EN কপি ও ট্যাগ',
    titleEn: 'Bulk Bangla/EN Copy & Tags',
    subBn: 'হেডলাইন, ক্যাপশন, CTA ও হ্যাশট্যাগ',
    subEn: 'Headlines, Captions & Hashtags',
  },
  {
    id: 'fb-4size-bulk-render',
    titleBn: 'FB ৪-সাইজ অটো স্টুডিও',
    titleEn: 'FB 4-Size Auto Studio',
    subBn: '1:1 · 4:5 · 1200×630 · 9:16',
    subEn: 'All 4 Official FB Ratios',
  },
  {
    id: 'master-strategy-8in1',
    titleBn: '৮-ইন-১ মাস্টার স্ট্র্যাটেজি',
    titleEn: '8-in-1 Master Strategy',
    subBn: 'ক্যাম্পেইন, CRO ও ফোরকাস্ট',
    subEn: 'CRO, Roleplay & Forecast',
  },
  {
    id: 'wing-template-dispatch',
    titleBn: 'ক্রিয়েটিভ উইং ও ব্যাচ ডিসপ্যাচ',
    titleEn: 'Wing & Batch Dispatcher',
    subBn: '২,০০০ ফাইল ব্যাচে সরাসরি পাঠান',
    subEn: 'Direct Dispatch to 2,000 Batch',
  },
];

function safeExternalUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export const UnifiedMasterBulkAiHub: React.FC<UnifiedMasterBulkAiHubProps> = ({
  language,
  canCopyOrDownload,
  activeBrief,
  onChangeBrief,
  deepSector,
  onNavigate,
  onOpenMasterStrategy8in1,
  onSendImageToFbStudio,
  onAddFilesToBatch,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pauseFlagRef = useRef(false);
  const cancelFlagRef = useRef(false);

  const [prompts, setPrompts] = useState<string[]>([
    'Attached ফাইল বা প্রোডাক্ট লিস্টের প্রতিটি SKU ও টাইটেল দিয়ে গুগল থেকে আসল প্রোডাক্ট ছবি খুঁজে SKU অনুযায়ী সাজিয়ে দাও।',
    'সবগুলো প্রোডাক্টের কোন কোন প্ল্যাটফর্মে (Daraz, Chaldal, Shajgoj, Pickaboo, Amazon) কত টাকা MRP ও Sale Price চলছে তা খুঁজে Excel/CSV ফাইল তৈরি করো।',
  ]);
  const [products, setProducts] = useState<BulkProductRow[]>(SAMPLE_BULK_PRODUCTS);
  const [attachedFileName, setAttachedFileName] = useState<string>('Sample 10 SKUs Ready');
  const [detectedColumns, setDetectedColumns] = useState<string[]>(['SKU', 'Title', 'Category', 'Brand']);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteDraft, setPasteDraft] = useState('');

  const [sliceLimit, setSliceLimit] = useState<BatchSliceLimit>('ALL');
  const [maxImagesPerSku, setMaxImagesPerSku] = useState<1 | 3 | 5>(3);
  const [targetPlatforms, setTargetPlatforms] = useState<string[]>([
    'Daraz',
    'Chaldal',
    'Shajgoj',
    'Pickaboo',
    'Aarong',
  ]);
  const [customPlatformDraft, setCustomPlatformDraft] = useState('');

  const [plan, setPlan] = useState<UnifiedPipelinePlan | null>(null);
  const [skuImages, setSkuImages] = useState<BulkSkuImageResult[]>([]);
  const [priceRows, setPriceRows] = useState<BulkPriceMatrixRow[]>([]);
  const [copyRows, setCopyRows] = useState<BulkCopyOutputRow[]>([]);

  const [resultTab, setResultTab] = useState<ResultViewTab>('sku-images');
  const [priceFilterText, setPriceFilterText] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [runStageLabel, setRunStageLabel] = useState('');
  const [progressStats, setProgressStats] = useState({ done: 0, total: 0, errors: 0 });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [zipProgressLabel, setZipProgressLabel] = useState<string | null>(null);

  const [savedCheckpoint, setSavedCheckpoint] = useState<BulkJobCheckpoint | null>(() =>
    loadBulkJobCheckpoint()
  );

  useEffect(() => {
    if (deepSector === 'sku-images') setResultTab('sku-images');
    else if (deepSector === 'price-matrix') setResultTab('price-matrix');
  }, [deepSector]);

  const effectiveProducts = useMemo(() => {
    if (sliceLimit === 'ALL') return products;
    return products.slice(0, sliceLimit);
  }, [products, sliceLimit]);

  const handleFileAttach = async (file: File) => {
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const parsed = await parseAttachedBulkProductFile(file);
      if (parsed.rows.length === 0) {
        setErrorMsg(
          language === 'bn'
            ? 'ফাইলটিতে কোনো প্রোডাক্ট রো পাওয়া যায়নি। কলামে SKU ও Product Title আছে কিনা দেখুন।'
            : 'No readable product rows detected inside the file. Ensure SKU/Title columns exist.'
        );
        return;
      }
      setProducts(parsed.rows);
      setAttachedFileName(file.name);
      setDetectedColumns(parsed.columns);
      setNoticeMsg(
        language === 'bn'
          ? `ফাইল লোড সম্পন্ন: "${file.name}" থেকে ${parsed.rows.length.toLocaleString()}টি প্রোডাক্ট/SKU পাওয়া গেছে${parsed.totalFound > parsed.rows.length ? ` (মোট ${parsed.totalFound}টির মধ্যে প্রথম ${parsed.rows.length}টি)` : ''}।`
          : `Loaded ${parsed.rows.length.toLocaleString()} SKUs/products from "${file.name}".`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to parse attached spreadsheet.');
    }
  };

  const handleApplyPastedLines = () => {
    const parsed = parseBulkPastedLines(pasteDraft);
    if (parsed.length === 0) {
      setErrorMsg(
        language === 'bn'
          ? 'অন্তত ১টি প্রোডাক্টের নাম বা SKU | Title লাইন দিন।'
          : 'Paste at least 1 product line (e.g., SKU-01 | Product Name).'
      );
      return;
    }
    setProducts(parsed);
    setAttachedFileName(`Pasted List (${parsed.length} items)`);
    setDetectedColumns(['SKU', 'Title']);
    setShowPasteBox(false);
    setErrorMsg(null);
    setNoticeMsg(
      language === 'bn'
        ? `পেইস্ট করা ${parsed.length}টি প্রোডাক্ট যুক্ত হয়েছে।`
        : `Loaded ${parsed.length} pasted product rows.`
    );
  };

  const updatePromptAt = (idx: number, val: string) => {
    setPrompts((prev) => prev.map((p, i) => (i === idx ? val : p)));
  };

  const addPromptSlot = () => {
    if (prompts.length >= 10) return;
    setPrompts((prev) => [...prev, '']);
  };

  const removePromptSlot = (idx: number) => {
    if (prompts.length <= 1) return;
    setPrompts((prev) => prev.filter((_, i) => i !== idx));
  };

  const applyPresetPrompts = (preset: 'images-500' | 'prices-1000' | 'all-in-1') => {
    if (preset === 'images-500') {
      setPrompts([
        'Attached ফাইলের প্রতিটি SKU ও টাইটেল দিয়ে গুগল থেকে আসল প্রোডাক্ট ছবি খুঁজে SKU ওয়াইজড ফোল্ডার ও ZIP ফাইল তৈরি করে দাও।',
      ]);
    } else if (preset === 'prices-1000') {
      setPrompts([
        'Attached ফাইলের সব প্রোডাক্টের কোন কোন প্ল্যাটফর্মে (Daraz, Chaldal, Shajgoj, Pickaboo, Aarong, Amazon) কত টাকা MRP ও Sale Price চলছে তা খুঁজে Excel/CSV ফাইল দাও।',
      ]);
    } else {
      setPrompts([
        '১. প্রতিটি SKU ও টাইটেল অনুযায়ী গুগল থেকে আসল প্রোডাক্ট ছবি খুঁজে আনো।',
        '২. সব প্রোডাক্টের বিভিন্ন ই-কমার্স প্ল্যাটফর্মের MRP ও Sale Price খুঁজে তুলনা শিট তৈরি করো।',
        '৩. প্রতিটি SKU-এর জন্য আকর্ষণীয় বাংলা ও ইংরেজি সেলস হেডলাইন, ক্যাপশন এবং হ্যাশট্যাগ লিখে দাও।',
        '৪. পাওয়া প্রোডাক্ট ছবিগুলো FB ৪-সাইজ পোস্ট ও ওয়ার্কস্পেস ব্যাচে পাঠানোর জন্য প্রস্তুত করো।',
      ]);
    }
  };

  const togglePlatform = (p: string) => {
    setTargetPlatforms((prev) =>
      prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
    );
  };

  const waitWhilePaused = async () => {
    while (pauseFlagRef.current && !cancelFlagRef.current) {
      await new Promise((r) => setTimeout(r, 250));
    }
  };

  const executePipelineFromCursor = async (opts: {
    targetList: BulkProductRow[];
    cleanPrompts: string[];
    activePlan: UnifiedPipelinePlan;
    platformsToUse: string[];
    startImgCursor: number;
    startPriceCursor: number;
    startCopyCursor: number;
    initialSkuImages: BulkSkuImageResult[];
    initialPriceRows: BulkPriceMatrixRow[];
    initialCopyRows: BulkCopyOutputRow[];
  }) => {
    const {
      targetList,
      cleanPrompts,
      activePlan,
      platformsToUse,
      startImgCursor,
      startPriceCursor,
      startCopyCursor,
    } = opts;

    const pluginIds = new Set(activePlan.steps.map((s) => s.pluginId));
    // Guarantee at least one bulk plugin matches prompt text if planner chose only strategy/dispatch
    const joinedPrompt = cleanPrompts.join(' ').toLowerCase();
    if (
      !pluginIds.has('sku-image-sourcing') &&
      !pluginIds.has('bulk-price-intel') &&
      !pluginIds.has('bulk-copy-hashtags')
    ) {
      if (joinedPrompt.includes('mrp') || joinedPrompt.includes('price') || joinedPrompt.includes('দাম')) {
        pluginIds.add('bulk-price-intel');
      } else if (joinedPrompt.includes('image') || joinedPrompt.includes('sku') || joinedPrompt.includes('ছবি')) {
        pluginIds.add('sku-image-sourcing');
      } else {
        pluginIds.add('bulk-copy-hashtags');
      }
    }

    const totalWorkUnits =
      (pluginIds.has('sku-image-sourcing') ? targetList.length - startImgCursor : 0) +
      (pluginIds.has('bulk-price-intel') ? targetList.length - startPriceCursor : 0) +
      (pluginIds.has('bulk-copy-hashtags') ? targetList.length - startCopyCursor : 0);

    let doneUnits = 0;
    let errorCount = 0;
    setProgressStats({ done: 0, total: Math.max(1, totalWorkUnits), errors: 0 });

    let accImages = [...opts.initialSkuImages];
    let accPrices = [...opts.initialPriceRows];
    let accCopies = [...opts.initialCopyRows];
    let imgCursor = startImgCursor;
    let priceCursor = startPriceCursor;
    let copyCursor = startCopyCursor;

    const persistCp = () => {
      const cp: BulkJobCheckpoint = {
        savedAt: Date.now(),
        prompts: cleanPrompts,
        products: targetList,
        plan: activePlan,
        nextImageCursor: imgCursor,
        nextPriceCursor: priceCursor,
        nextCopyCursor: copyCursor,
        skuImages: accImages,
        priceRows: accPrices,
        copyRows: accCopies,
        targetPlatforms: platformsToUse,
      };
      saveBulkJobCheckpoint(cp);
      setSavedCheckpoint(cp);
    };

    // STAGE 1: Google SKU Image Sourcing
    if (pluginIds.has('sku-image-sourcing') && imgCursor < targetList.length && !cancelFlagRef.current) {
      setResultTab('sku-images');
      const IMG_CHUNK = 5;
      while (imgCursor < targetList.length && !cancelFlagRef.current) {
        await waitWhilePaused();
        if (cancelFlagRef.current) break;

        const slice = targetList.slice(imgCursor, imgCursor + IMG_CHUNK);
        setRunStageLabel(
          language === 'bn'
            ? `গুগল SKU ইমেজ খোঁজা হচ্ছে: ${imgCursor + 1}–${imgCursor + slice.length} / ${targetList.length}`
            : `Searching Google SKU Images: ${imgCursor + 1}–${imgCursor + slice.length} / ${targetList.length}`
        );

        let chunkOut: BulkSkuImageResult[] = [];
        let lastErr: Error | null = null;
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            chunkOut = await fetchSkuImageChunk({
              items: slice.map((r) => ({ sku: r.sku, title: r.title })),
              maxImagesPerSku,
            });
            lastErr = null;
            break;
          } catch (err) {
            lastErr = err instanceof Error ? err : new Error('Chunk failed');
            if (lastErr.message.includes('GEMINI_API_KEY')) throw lastErr;
            await new Promise((r) => setTimeout(r, 800));
          }
        }

        if (lastErr) {
          errorCount += slice.length;
        } else {
          accImages = [...accImages, ...chunkOut];
          setSkuImages(accImages);
          errorCount += chunkOut.filter((c) => c.images.length === 0).length;
        }

        imgCursor += slice.length;
        doneUnits += slice.length;
        setProgressStats({ done: doneUnits, total: Math.max(1, totalWorkUnits), errors: errorCount });
        persistCp();
      }
    }

    // STAGE 2: Multi-Platform MRP vs Sale Price Matrix
    if (pluginIds.has('bulk-price-intel') && priceCursor < targetList.length && !cancelFlagRef.current) {
      if (!pluginIds.has('sku-image-sourcing')) setResultTab('price-matrix');
      const PRICE_CHUNK = 4;
      while (priceCursor < targetList.length && !cancelFlagRef.current) {
        await waitWhilePaused();
        if (cancelFlagRef.current) break;

        const slice = targetList.slice(priceCursor, priceCursor + PRICE_CHUNK);
        setRunStageLabel(
          language === 'bn'
            ? `মাল্টি-প্ল্যাটফর্ম MRP ও Sale Price খোঁজা হচ্ছে: ${priceCursor + 1}–${priceCursor + slice.length} / ${targetList.length}`
            : `Checking Multi-Platform MRP & Sale Price: ${priceCursor + 1}–${priceCursor + slice.length} / ${targetList.length}`
        );

        let chunkRows: BulkPriceMatrixRow[] = [];
        let lastErr: Error | null = null;
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            chunkRows = await fetchPriceMatrixChunk({
              items: slice.map((r) => ({ sku: r.sku, title: r.title, category: r.category })),
              targetPlatforms: platformsToUse,
            });
            lastErr = null;
            break;
          } catch (err) {
            lastErr = err instanceof Error ? err : new Error('Price lookup failed');
            if (lastErr.message.includes('GEMINI_API_KEY')) throw lastErr;
            await new Promise((r) => setTimeout(r, 800));
          }
        }

        if (lastErr) {
          errorCount += slice.length;
        } else if (chunkRows.length > 0) {
          accPrices = [...accPrices, ...chunkRows];
          setPriceRows(accPrices);
        }

        priceCursor += slice.length;
        doneUnits += slice.length;
        setProgressStats({ done: doneUnits, total: Math.max(1, totalWorkUnits), errors: errorCount });
        persistCp();
      }
    }

    // STAGE 3: Bulk Bangla/EN Copy & Hashtags
    if (pluginIds.has('bulk-copy-hashtags') && copyCursor < targetList.length && !cancelFlagRef.current) {
      if (!pluginIds.has('sku-image-sourcing') && !pluginIds.has('bulk-price-intel')) {
        setResultTab('bulk-copy');
      }
      const COPY_CHUNK = 12;
      while (copyCursor < targetList.length && !cancelFlagRef.current) {
        await waitWhilePaused();
        if (cancelFlagRef.current) break;

        const slice = targetList.slice(copyCursor, copyCursor + COPY_CHUNK);
        setRunStageLabel(
          language === 'bn'
            ? `বাংলা ও ইংরেজি কপি জেনারেট হচ্ছে: ${copyCursor + 1}–${copyCursor + slice.length} / ${targetList.length}`
            : `Generating Bulk Copy & Hashtags: ${copyCursor + 1}–${copyCursor + slice.length} / ${targetList.length}`
        );

        try {
          const rows = await fetchCopyBatchChunk({
            items: slice.map((r) => ({ sku: r.sku, title: r.title, category: r.category })),
            instruction: cleanPrompts.join(' | '),
          });
          accCopies = [...accCopies, ...rows];
          setCopyRows(accCopies);
        } catch (err) {
          const e = err instanceof Error ? err : new Error('Copy batch error');
          if (e.message.includes('GEMINI_API_KEY')) throw e;
          errorCount += slice.length;
        }

        copyCursor += slice.length;
        doneUnits += slice.length;
        setProgressStats({ done: doneUnits, total: Math.max(1, totalWorkUnits), errors: errorCount });
        persistCp();
      }
    }

    // STAGE 4: Bridge to 8-in-1 Master Brief / Batch Dispatcher if selected
    if (pluginIds.has('master-strategy-8in1')) {
      const sampleNames = targetList
        .slice(0, 5)
        .map((r) => r.title)
        .join(', ');
      onChangeBrief(`${cleanPrompts[0] || activeBrief} — SKUs: ${sampleNames}`);
    }

    if (pluginIds.has('wing-template-dispatch') && onAddFilesToBatch && accImages.length > 0 && !cancelFlagRef.current) {
      const dispatchFiles: File[] = [];
      for (const skuRes of accImages.slice(0, 16)) {
        const firstImg = skuRes.images[0];
        if (!firstImg) continue;
        try {
          const blob = await fetchProxiedImageBlob(firstImg.proxiedUrl);
          dispatchFiles.push(
            new File([blob], `${skuRes.sku}_1.jpg`, { type: blob.type || 'image/jpeg' })
          );
        } catch {
          // ignore
        }
      }
      if (dispatchFiles.length > 0) {
        onAddFilesToBatch(dispatchFiles);
      }
    }

    if (!cancelFlagRef.current) {
      clearBulkJobCheckpoint();
      setSavedCheckpoint(null);
      setNoticeMsg(
        language === 'bn'
          ? `মাস্টার বাল্ক AI রান সম্পন্ন! ছবি: ${accImages.reduce((s, r) => s + r.images.length, 0)}টি · দাম রো: ${accPrices.length}টি · কপি রো: ${accCopies.length}টি।`
          : `Unified Bulk AI Run Complete! Images: ${accImages.reduce((s, r) => s + r.images.length, 0)} · Price Rows: ${accPrices.length} · Copy Rows: ${accCopies.length}.`
      );
    } else {
      setNoticeMsg(
        language === 'bn'
          ? 'কাজটি থামানো হয়েছে — অর্ধেক সম্পন্ন রেজাল্টগুলো নিচে দেখুন ও ডাউনলোড করতে পারবেন।'
          : 'Pipeline stopped — all processed results so far are ready below for export.'
      );
    }
  };

  const handleStartUnifiedPipeline = async () => {
    const cleanPrompts = prompts.map((p) => p.trim()).filter(Boolean);
    if (cleanPrompts.length === 0) {
      setErrorMsg(
        language === 'bn'
          ? 'কমপক্ষে ১টি প্রমপ্ট লিখুন (১–১০টি পর্যন্ত দেওয়া যাবে)।'
          : 'Enter 1 to 10 prompts before running.'
      );
      return;
    }
    if (effectiveProducts.length === 0) {
      setErrorMsg(
        language === 'bn'
          ? 'একটি CSV/Excel ফাইল এটাচ করুন বা প্রোডাক্ট লিস্ট লোড করুন।'
          : 'Attach a CSV/Excel file or load products first.'
      );
      return;
    }

    setErrorMsg(null);
    setNoticeMsg(null);
    pauseFlagRef.current = false;
    cancelFlagRef.current = false;
    setIsPaused(false);
    setIsRunning(true);
    setSkuImages([]);
    setPriceRows([]);
    setCopyRows([]);
    setPlan(null);

    try {
      setRunStageLabel(
        language === 'bn'
          ? `${cleanPrompts.length}টি প্রমপ্ট বিশ্লেষণ করে AI প্লাগইন পাইপলাইন তৈরি হচ্ছে…`
          : `Routing ${cleanPrompts.length} prompt(s) across connected AI plugins…`
      );

      const planned = await planUnifiedBulkPipeline({
        prompts: cleanPrompts,
        rowCount: effectiveProducts.length,
        columns: detectedColumns,
      });

      setPlan(planned);

      // Merge any platforms discovered by the planner
      const discoveredPlatforms = planned.steps.flatMap((s) => s.targetPlatforms || []);
      const platformsToUse = Array.from(
        new Set([...targetPlatforms, ...discoveredPlatforms.map((p) => p.trim()).filter(Boolean)])
      );

      await executePipelineFromCursor({
        targetList: effectiveProducts,
        cleanPrompts,
        activePlan: planned,
        platformsToUse: platformsToUse.length > 0 ? platformsToUse : DEFAULT_PLATFORMS,
        startImgCursor: 0,
        startPriceCursor: 0,
        startCopyCursor: 0,
        initialSkuImages: [],
        initialPriceRows: [],
        initialCopyRows: [],
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unified Bulk AI execution failed.');
    } finally {
      setIsRunning(false);
      setIsPaused(false);
      setRunStageLabel('');
    }
  };

  const handleResumeSavedCheckpoint = async () => {
    if (!savedCheckpoint || !savedCheckpoint.plan) return;
    setErrorMsg(null);
    setNoticeMsg(null);
    pauseFlagRef.current = false;
    cancelFlagRef.current = false;
    setIsPaused(false);
    setIsRunning(true);
    setPrompts(savedCheckpoint.prompts);
    setProducts(savedCheckpoint.products);
    setPlan(savedCheckpoint.plan);
    setSkuImages(savedCheckpoint.skuImages);
    setPriceRows(savedCheckpoint.priceRows);
    setCopyRows(savedCheckpoint.copyRows);

    try {
      await executePipelineFromCursor({
        targetList: savedCheckpoint.products,
        cleanPrompts: savedCheckpoint.prompts,
        activePlan: savedCheckpoint.plan,
        platformsToUse: savedCheckpoint.targetPlatforms,
        startImgCursor: savedCheckpoint.nextImageCursor,
        startPriceCursor: savedCheckpoint.nextPriceCursor,
        startCopyCursor: savedCheckpoint.nextCopyCursor,
        initialSkuImages: savedCheckpoint.skuImages,
        initialPriceRows: savedCheckpoint.priceRows,
        initialCopyRows: savedCheckpoint.copyRows,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to resume saved job.');
    } finally {
      setIsRunning(false);
      setIsPaused(false);
      setRunStageLabel('');
    }
  };

  const filteredPriceRows = useMemo(() => {
    const q = priceFilterText.trim().toLowerCase();
    if (!q) return priceRows;
    return priceRows.filter(
      (r) =>
        r.sku.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.platform.toLowerCase().includes(q)
    );
  }, [priceRows, priceFilterText]);

  const handleExportSkuZip = async () => {
    if (!canCopyOrDownload || skuImages.length === 0) return;
    setIsExporting(true);
    setErrorMsg(null);
    try {
      const res = await downloadSkuImagesBulkZip(skuImages, (done, total) => {
        setZipProgressLabel(`${done}/${total}`);
      });
      setNoticeMsg(
        language === 'bn'
          ? `SKU অনুযায়ী ${res.packedFiles}টি ছবি ZIP (${res.zipFileName}) ডাউনলোড হয়েছে।`
          : `Downloaded ${res.packedFiles} SKU-organized images in ${res.zipFileName}.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ZIP export failed.');
    } finally {
      setIsExporting(false);
      setZipProgressLabel(null);
    }
  };

  const handleExportPriceMatrix = async (fmt: 'xlsx' | 'csv') => {
    if (!canCopyOrDownload || priceRows.length === 0) return;
    setIsExporting(true);
    setErrorMsg(null);
    try {
      const fileName = await downloadPriceMatrixFile(priceRows, fmt);
      setNoticeMsg(
        language === 'bn'
          ? `দামের তুলনা ফাইল ডাউনলোড হয়েছে: ${fileName}`
          : `Exported price matrix: ${fileName}`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportCopySheet = async (fmt: 'xlsx' | 'csv') => {
    if (!canCopyOrDownload || copyRows.length === 0) return;
    setIsExporting(true);
    setErrorMsg(null);
    try {
      const fileName = await downloadCopyBatchFile(copyRows, fmt);
      setNoticeMsg(
        language === 'bn'
          ? `বাল্ক কপি শিট ডাউনলোড হয়েছে: ${fileName}`
          : `Exported bulk copy file: ${fileName}`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden space-y-0">
      {/* Unified Master Command Center Header */}
      <div className="px-6 py-5 border-b border-slate-200 bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 text-white flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-amber-400 shrink-0" />
            <h2 className="text-base sm:text-lg font-bold tracking-tight">
              {language === 'bn'
                ? 'ইউনিফায়েড মাস্টার AI বাল্ক কমান্ড হাব (সব AI টুল একসাথে কানেক্টেড · ১–১০ প্রমপ্ট)'
                : 'Unified Master AI Bulk Command Hub (All AI Plugins Connected · 1–10 Prompts)'}
            </h2>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            {language === 'bn'
              ? '১ থেকে ১০টি প্রমপ্ট ও CSV/Excel প্রোডাক্ট ফাইল (৫০০–২,০০০ SKU) একসাথে দিন—একই ইঞ্জিন গুগল সার্চ থেকে SKU ওয়াইজড ছবি ZIP, সব প্ল্যাটফর্মের MRP–Sale Price Excel/CSV, বাংলা-ইংরেজি কপি ও FB ৪-সাইজ লেআউট একসাথে চালাবে।'
              : 'Connect all app AI plugins under one command center. Chain 1–10 prompts with an attached CSV/Excel/TXT catalog (500–2,000 SKUs) to run Google SKU image ZIP packs, multi-platform MRP vs Sale Price sheets, bulk copy, and FB 4-Size handoff.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('google-images')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-lg whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5 text-sky-300" />
            {language === 'bn' ? 'সিঙ্গেল গুগল ইমেজ গ্যালারি' : 'Single Google Image Gallery'}
          </button>
          <button
            type="button"
            onClick={onOpenMasterStrategy8in1}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {language === 'bn' ? '৮-ইন-১ মাস্টার স্ট্র্যাটেজি' : '8-in-1 Master Strategy'}
          </button>
        </div>
      </div>

      {/* Connected AI Plugins Strip */}
      <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5">
        {CONNECTED_PLUGINS.map((pl) => {
          const isActiveStep = Boolean(plan?.steps.some((s) => s.pluginId === pl.id));
          return (
            <div
              key={pl.id}
              className={`rounded-lg border px-3 py-2 text-xs transition-colors ${
                isActiveStep
                  ? 'border-teal-600 bg-teal-50/90 text-teal-950'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-1 font-semibold">
                <span className="truncate">{language === 'bn' ? pl.titleBn : pl.titleEn}</span>
                {isActiveStep && <CheckCircle2 className="w-3.5 h-3.5 text-teal-700 shrink-0" />}
              </div>
              <div className="text-[10px] text-slate-500 truncate mt-0.5">
                {language === 'bn' ? pl.subBn : pl.subEn}
              </div>
            </div>
          );
        })}
      </div>

      {/* Resume Checkpoint Banner */}
      {savedCheckpoint && !isRunning && (
        <div className="px-6 py-3 bg-amber-50 border-b border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
          <div>
            <span className="font-semibold">
              {language === 'bn'
                ? 'আগের অসম্পূর্ণ বাল্ক জব পাওয়া গেছে:'
                : 'Resumable Bulk Checkpoint Found:'}
            </span>{' '}
            {savedCheckpoint.skuImages.length} SKU images · {savedCheckpoint.priceRows.length} price rows ·{' '}
            {savedCheckpoint.products.length} total SKUs
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleResumeSavedCheckpoint()}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-amber-700 text-white rounded-md hover:bg-amber-800"
            >
              <Play className="w-3 h-3" />
              {language === 'bn' ? 'যেখান থেকে থেমেছিল সেখান থেকে চালান' : 'Resume Checkpoint'}
            </button>
            <button
              type="button"
              onClick={() => {
                clearBulkJobCheckpoint();
                setSavedCheckpoint(null);
              }}
              className="px-2.5 py-1.5 text-xs text-amber-800 hover:underline"
            >
              Discard
            </button>
          </div>
        </div>
      )}

      {/* Main Split Command Inputs */}
      <div className="grid grid-cols-1 xl:grid-cols-12 divide-y xl:divide-y-0 xl:divide-x divide-slate-200">
        {/* LEFT: File Attachment & Scope */}
        <div className="xl:col-span-5 p-6 space-y-4 bg-slate-50/40">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              {language === 'bn'
                ? '১. প্রোডাক্ট ফাইল অ্যাটাচ করুন (৫০০–২,০০০ SKU)'
                : '1. Attach Bulk Product Catalog (500–2,000 SKUs)'}
            </h3>
            <span className="text-[11px] font-mono bg-slate-200 text-slate-800 px-2 py-0.5 rounded tabular-nums">
              {products.length.toLocaleString()} SKUs
            </span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls,.txt"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                void handleFileAttach(f);
                e.target.value = '';
              }
            }}
          />

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) void handleFileAttach(f);
            }}
            className="border-2 border-dashed border-slate-300 hover:border-teal-600 rounded-xl p-4 bg-white text-center space-y-2.5 transition-colors"
          >
            <FileSpreadsheet className="w-7 h-7 text-teal-700 mx-auto" />
            <div className="text-xs font-semibold text-slate-900 truncate px-2">
              {attachedFileName}
            </div>
            <div className="text-[11px] text-slate-500">
              {language === 'bn'
                ? 'CSV, Excel (.xlsx/.xls) অথবা TXT ফাইল ড্র্যাগ করে দিন (SKU + Product Title কলামসহ)'
                : 'Drag & drop CSV, Excel (.xlsx/.xls), or TXT list with SKU & Title columns'}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800"
              >
                <Upload className="w-3.5 h-3.5" />
                {language === 'bn' ? 'ফাইল অ্যাটাচ করুন' : 'Attach CSV / Excel'}
              </button>
              <button
                type="button"
                onClick={() => setShowPasteBox((v) => !v)}
                className="px-3 py-1.5 text-xs font-medium bg-slate-100 text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-200"
              >
                {language === 'bn' ? 'লিস্ট পেইস্ট করুন' : 'Paste SKU List'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setProducts(SAMPLE_BULK_PRODUCTS);
                  setAttachedFileName('Sample 10 SKUs Ready');
                  setDetectedColumns(['SKU', 'Title', 'Category', 'Brand']);
                }}
                className="px-2.5 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100"
              >
                {language === 'bn' ? '১০ স্যাম্পল SKU' : '10 Sample SKUs'}
              </button>
            </div>
          </div>

          {showPasteBox && (
            <div className="bg-white border border-slate-300 rounded-xl p-3 space-y-2">
              <textarea
                rows={4}
                value={pasteDraft}
                onChange={(e) => setPasteDraft(e.target.value)}
                placeholder={'ALR-101 | CeraVe Foaming Facial Cleanser 236ml\nALR-102 | Anker Soundcore R50i Earbuds'}
                className="w-full px-2.5 py-2 text-xs font-mono border border-slate-200 rounded-lg"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPasteBox(false)}
                  className="px-2.5 py-1 text-xs text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApplyPastedLines}
                  className="px-3 py-1 text-xs font-semibold bg-teal-700 text-white rounded-md"
                >
                  Apply Lines
                </button>
              </div>
            </div>
          )}

          {/* Loaded SKU Preview Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-3 py-2 bg-slate-100 border-b border-slate-200 flex items-center justify-between text-[11px] font-semibold text-slate-700">
              <span>{language === 'bn' ? 'লোডকৃত ফাইল প্রিভিউ' : 'Loaded Catalog Preview'}</span>
              <span className="font-mono tabular-nums">
                {language === 'bn'
                  ? `চালানো হবে: ${effectiveProducts.length}টি`
                  : `Queue: ${effectiveProducts.length}`}
              </span>
            </div>
            <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 text-xs">
              {effectiveProducts.slice(0, 6).map((row) => (
                <div key={row.rowIndex} className="px-3 py-1.5 flex items-center gap-2">
                  <span className="font-mono text-[11px] text-teal-800 bg-teal-50 px-1.5 py-0.5 rounded shrink-0">
                    {row.sku}
                  </span>
                  <span className="text-slate-800 truncate">{row.title}</span>
                </div>
              ))}
              {effectiveProducts.length > 6 && (
                <div className="px-3 py-1.5 text-[11px] text-slate-500 text-center tabular-nums">
                  +{effectiveProducts.length - 6} more SKUs queued…
                </div>
              )}
            </div>
          </div>

          {/* Target Platforms & Slice Controls */}
          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <label className="space-y-1">
                <span className="font-medium text-slate-700">
                  {language === 'bn' ? 'ব্যাচ রেঞ্জ (কয়টি চলবে)' : 'Batch Slice'}
                </span>
                <select
                  value={sliceLimit}
                  onChange={(e) => {
                    const v = e.target.value;
                    setSliceLimit(v === 'ALL' ? 'ALL' : (Number(v) as BatchSliceLimit));
                  }}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="ALL">
                    {language === 'bn' ? `সবগুলো (${products.length})` : `All Loaded (${products.length})`}
                  </option>
                  <option value={25}>25 SKUs (Quick Test)</option>
                  <option value={100}>100 SKUs</option>
                  <option value={500}>500 SKUs</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-medium text-slate-700">
                  {language === 'bn' ? 'প্রতি SKU-তে কয়টি ছবি' : 'Images per SKU'}
                </span>
                <select
                  value={maxImagesPerSku}
                  onChange={(e) => setMaxImagesPerSku(Number(e.target.value) as 1 | 3 | 5)}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value={1}>1 Verified Image</option>
                  <option value={3}>Up to 3 Images</option>
                  <option value={5}>Up to 5 Images</option>
                </select>
              </label>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-slate-700">
                {language === 'bn'
                  ? 'দাম চেক করার টার্গেট প্ল্যাটফর্মসমূহ:'
                  : 'Target E-Commerce Platforms for MRP / Sale Price:'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Array.from(new Set([...DEFAULT_PLATFORMS, ...targetPlatforms])).map((plat) => {
                  const active = targetPlatforms.includes(plat);
                  return (
                    <button
                      key={plat}
                      type="button"
                      onClick={() => togglePlatform(plat)}
                      className={`px-2 py-1 text-[11px] font-medium rounded-md border ${
                        active
                          ? 'bg-teal-700 text-white border-teal-700'
                          : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {plat}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-1.5 pt-1">
                <input
                  type="text"
                  value={customPlatformDraft}
                  onChange={(e) => setCustomPlatformDraft(e.target.value)}
                  placeholder={language === 'bn' ? 'আরও প্ল্যাটফর্ম যোগ করুন (যেমন: Othoba)' : 'Add platform (e.g. Othoba)'}
                  className="flex-1 min-w-0 px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = customPlatformDraft.trim();
                    if (clean && !targetPlatforms.includes(clean)) {
                      setTargetPlatforms((p) => [...p, clean]);
                      setCustomPlatformDraft('');
                    }
                  }}
                  className="px-2.5 py-1 text-xs font-medium bg-slate-200 hover:bg-slate-300 rounded-md text-slate-800"
                >
                  Add
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: 1–10 Dynamic Prompts Builder & Run Controls */}
        <div className="xl:col-span-7 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                {language === 'bn'
                  ? `২. ১–১০টি চেইন প্রমপ্ট দিন (${prompts.length}/10 সক্রিয়)`
                  : `2. Chain 1–10 Master Prompts (${prompts.length}/10 Active)`}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {language === 'bn'
                  ? 'যে কাজগুলো করতে চান বাংলা বা ইংরেজিতে লিখে দিন—মাস্টার রাউটার স্বয়ংক্রিয়ভাবে সঠিক AI প্লাগইন যুক্ত করবে।'
                  : 'Write your instructions in Bangla or English—the Master Router dispatches each prompt to the right AI plugin automatically.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => applyPresetPrompts('images-500')}
                className="px-2.5 py-1 text-[11px] font-medium bg-sky-50 text-sky-900 border border-sky-200 rounded-md hover:bg-sky-100"
              >
                {language === 'bn' ? '৫০০ SKU ছবি প্রিসেট' : '500 SKU Images'}
              </button>
              <button
                type="button"
                onClick={() => applyPresetPrompts('prices-1000')}
                className="px-2.5 py-1 text-[11px] font-medium bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-md hover:bg-emerald-100"
              >
                {language === 'bn' ? '১০০০ MRP-Sale দাম' : '1000 MRP-Sale Matrix'}
              </button>
              <button
                type="button"
                onClick={() => applyPresetPrompts('all-in-1')}
                className="px-2.5 py-1 text-[11px] font-medium bg-amber-50 text-amber-900 border border-amber-200 rounded-md hover:bg-amber-100"
              >
                {language === 'bn' ? 'অল-ইন-১ মাস্টার (৪ ধাপ)' : 'All-in-1 (4 Chained)'}
              </button>
            </div>
          </div>

          <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
            {prompts.map((pText, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <span className="mt-2 px-2 py-0.5 text-[11px] font-mono font-bold bg-slate-900 text-white rounded shrink-0">
                  P{idx + 1}
                </span>
                <textarea
                  rows={2}
                  value={pText}
                  onChange={(e) => updatePromptAt(idx, e.target.value)}
                  placeholder={
                    language === 'bn'
                      ? `প্রমপ্ট #${idx + 1} লিখুন…`
                      : `Enter prompt #${idx + 1}…`
                  }
                  className="flex-1 min-w-0 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:border-teal-600 focus:outline-none text-slate-900"
                />
                {prompts.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removePromptSlot(idx)}
                    aria-label="Remove prompt"
                    className="mt-1.5 p-1.5 text-slate-400 hover:text-rose-600 rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              disabled={prompts.length >= 10 || isRunning}
              onClick={addPromptSlot}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" />
              {language === 'bn'
                ? `আরও প্রমপ্ট যোগ করুন (${prompts.length}/10)`
                : `Add Prompt (${prompts.length}/10)`}
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {isRunning ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !pauseFlagRef.current;
                      pauseFlagRef.current = next;
                      setIsPaused(next);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-amber-600 text-white rounded-lg hover:bg-amber-700"
                  >
                    {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    {isPaused
                      ? language === 'bn'
                        ? 'চালিয়ে যান'
                        : 'Resume'
                      : language === 'bn'
                      ? 'বিরতি (Pause)'
                      : 'Pause'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      cancelFlagRef.current = true;
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-rose-700 text-white rounded-lg hover:bg-rose-800"
                  >
                    <Square className="w-3.5 h-3.5" />
                    {language === 'bn' ? 'থামান' : 'Stop'}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleStartUnifiedPipeline()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-teal-700 via-emerald-700 to-teal-800 hover:brightness-105 rounded-lg shadow-sm"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  {language === 'bn'
                    ? `প্ল্যান ও সব AI প্লাগইন একসাথে চালান (${effectiveProducts.length} SKU)`
                    : `Plan & Run Unified AI Pipeline (${effectiveProducts.length} SKUs)`}
                </button>
              )}
            </div>
          </div>

          {/* Live Progress Bar & Planned Steps */}
          {(isRunning || plan) && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              {isRunning && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-800 tabular-nums">
                    <span>{runStageLabel}</span>
                    <span>
                      {progressStats.done} / {progressStats.total} ({progressStats.errors} miss)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-teal-600 transition-all duration-300"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round((progressStats.done / Math.max(1, progressStats.total)) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {plan && (
                <div className="space-y-2 text-xs">
                  <div className="font-semibold text-slate-900">
                    {language === 'bn' ? plan.summaryBn : plan.summaryEn}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {plan.steps.map((s) => (
                      <div
                        key={s.stepNumber}
                        className="px-2.5 py-1 bg-white border border-teal-200 rounded-md text-[11px] text-teal-950 font-medium"
                      >
                        #{s.stepNumber} {language === 'bn' ? s.actionTitleBn : s.actionTitleEn}{' '}
                        <span className="font-mono text-[10px] text-teal-700">({s.pluginId})</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="bg-rose-50 border border-rose-200 text-rose-900 rounded-xl px-4 py-3 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1">{errorMsg}</div>
            </div>
          )}

          {noticeMsg && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl px-4 py-2.5 text-xs flex items-center justify-between gap-2">
              <span>{noticeMsg}</span>
              <button
                type="button"
                onClick={() => setNoticeMsg(null)}
                className="text-emerald-700 font-medium hover:underline"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Results & Export Zone */}
      {(skuImages.length > 0 || priceRows.length > 0 || copyRows.length > 0) && (
        <div className="border-t border-slate-200 p-6 space-y-5 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setResultTab('sku-images')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border ${
                  resultTab === 'sku-images'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                {language === 'bn' ? 'SKU ছবি ও ZIP' : 'SKU Images & ZIP'} ({skuImages.length})
              </button>
              <button
                type="button"
                onClick={() => setResultTab('price-matrix')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border ${
                  resultTab === 'price-matrix'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                {language === 'bn' ? 'MRP vs Sale Price শিট' : 'MRP vs Sale Price'} ({priceRows.length})
              </button>
              <button
                type="button"
                onClick={() => setResultTab('bulk-copy')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border ${
                  resultTab === 'bulk-copy'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                {language === 'bn' ? 'বাল্ক বাংলা/EN কপি' : 'Bulk Copy'} ({copyRows.length})
              </button>
            </div>

            {/* Active Result Tab Exports */}
            <div className="flex flex-wrap items-center gap-2">
              {resultTab === 'sku-images' && skuImages.length > 0 && (
                <button
                  type="button"
                  disabled={!canCopyOrDownload || isExporting}
                  onClick={() => void handleExportSkuZip()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg disabled:opacity-40"
                >
                  {canCopyOrDownload ? <FileArchive className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  {zipProgressLabel
                    ? `ZIP Packing ${zipProgressLabel}…`
                    : language === 'bn'
                    ? 'SKU ফোল্ডার ZIP ডাউনলোড'
                    : 'Download SKU-Wise ZIP'}
                </button>
              )}

              {resultTab === 'price-matrix' && priceRows.length > 0 && (
                <>
                  <button
                    type="button"
                    disabled={!canCopyOrDownload || isExporting}
                    onClick={() => void handleExportPriceMatrix('xlsx')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg disabled:opacity-40"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Excel (.xlsx)
                  </button>
                  <button
                    type="button"
                    disabled={!canCopyOrDownload || isExporting}
                    onClick={() => void handleExportPriceMatrix('csv')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg disabled:opacity-40"
                  >
                    <Download className="w-3.5 h-3.5" />
                    CSV
                  </button>
                </>
              )}

              {resultTab === 'bulk-copy' && copyRows.length > 0 && (
                <>
                  <button
                    type="button"
                    disabled={!canCopyOrDownload || isExporting}
                    onClick={() => void handleExportCopySheet('xlsx')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg disabled:opacity-40"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Copy Excel (.xlsx)
                  </button>
                  <button
                    type="button"
                    disabled={!canCopyOrDownload || isExporting}
                    onClick={() => void handleExportCopySheet('csv')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg disabled:opacity-40"
                  >
                    <Download className="w-3.5 h-3.5" />
                    CSV
                  </button>
                </>
              )}
            </div>
          </div>

          {/* RESULT TAB 1: SKU IMAGES */}
          {resultTab === 'sku-images' && (
            <div className="space-y-4">
              {skuImages.length === 0 ? (
                <div className="text-xs text-slate-500 py-8 text-center">
                  No SKU images generated in this tab yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {skuImages.map((res) => (
                    <div
                      key={`${res.sku}-${res.title}`}
                      className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/40"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] font-bold bg-slate-900 text-white px-2 py-0.5 rounded">
                              {res.sku}
                            </span>
                            <span className="text-[11px] text-slate-500 tabular-nums">
                              {res.images.length} images · {res.groundedSourcesCount} sources
                            </span>
                          </div>
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {res.title}
                          </div>
                        </div>
                      </div>

                      {res.images.length === 0 ? (
                        <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                          {res.error || 'No verified product image found for this SKU.'}
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 gap-2">
                          {res.images.map((img) => {
                            const href = safeExternalUrl(img.sourcePageUrl);
                            return (
                              <div
                                key={img.id}
                                className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col justify-between"
                              >
                                <div className="h-24 bg-slate-100 flex items-center justify-center p-1">
                                  <img
                                    src={img.proxiedUrl}
                                    alt={res.title}
                                    loading="lazy"
                                    className="max-w-full max-h-full object-contain"
                                  />
                                </div>
                                <div className="p-1.5 space-y-1 text-[10px]">
                                  <div className="font-mono text-slate-700 tabular-nums truncate">
                                    {img.width}×{img.height}px
                                  </div>
                                  {href && (
                                    <a
                                      href={href}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-0.5 text-sky-700 hover:underline truncate max-w-full"
                                    >
                                      <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                                      <span className="truncate">{img.sourceDomain}</span>
                                    </a>
                                  )}
                                  {onSendImageToFbStudio && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onSendImageToFbStudio({
                                          imageUrl: img.proxiedUrl,
                                          title: res.title,
                                        })
                                      }
                                      className="w-full py-1 px-1.5 text-[10px] font-semibold bg-amber-600 text-white rounded hover:bg-amber-700"
                                    >
                                      FB 4-Size
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* RESULT TAB 2: MRP vs SALE PRICE MATRIX */}
          {resultTab === 'price-matrix' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="text"
                  value={priceFilterText}
                  onChange={(e) => setPriceFilterText(e.target.value)}
                  placeholder={
                    language === 'bn'
                      ? 'SKU, প্রোডাক্ট বা প্ল্যাটফর্ম দিয়ে ফিল্টার করুন…'
                      : 'Filter by SKU, product title, or platform…'
                  }
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-slate-50 w-full sm:w-80"
                />
                <span className="text-[11px] text-slate-500 tabular-nums">
                  Showing {Math.min(200, filteredPriceRows.length)} of {filteredPriceRows.length} rows
                </span>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2 font-semibold">SKU</th>
                      <th className="px-3 py-2 font-semibold">Product Title</th>
                      <th className="px-3 py-2 font-semibold">Platform</th>
                      <th className="px-3 py-2 font-semibold">MRP</th>
                      <th className="px-3 py-2 font-semibold">Sale Price</th>
                      <th className="px-3 py-2 font-semibold">Discount</th>
                      <th className="px-3 py-2 font-semibold">Status</th>
                      <th className="px-3 py-2 font-semibold">Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredPriceRows.slice(0, 200).map((row, idx) => {
                      const href = safeExternalUrl(row.sourceUrl);
                      return (
                        <tr key={`${row.sku}-${row.platform}-${idx}`} className="hover:bg-slate-50">
                          <td className="px-3 py-2 font-mono text-[11px] font-semibold text-teal-800 whitespace-nowrap">
                            {row.sku}
                          </td>
                          <td className="px-3 py-2 text-slate-900 max-w-[240px] truncate" title={row.title}>
                            {row.title}
                          </td>
                          <td className="px-3 py-2 font-medium text-slate-800 whitespace-nowrap">
                            {row.platform}
                          </td>
                          <td className="px-3 py-2 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                            {row.mrp}
                          </td>
                          <td className="px-3 py-2 font-mono font-bold tabular-nums text-emerald-700 whitespace-nowrap">
                            {row.salePrice} {row.currency}
                          </td>
                          <td className="px-3 py-2 font-mono tabular-nums text-amber-700 whitespace-nowrap">
                            {row.discountPct}
                          </td>
                          <td className="px-3 py-2 text-slate-600 max-w-[160px] truncate">
                            {row.stockNote}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            {href ? (
                              <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-sky-700 hover:underline"
                              >
                                <ExternalLink className="w-3 h-3" />
                                {row.sourceDomain}
                              </a>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* RESULT TAB 3: BULK COPY */}
          {resultTab === 'bulk-copy' && (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2 font-semibold">SKU</th>
                    <th className="px-3 py-2 font-semibold">Bangla Headline & Caption</th>
                    <th className="px-3 py-2 font-semibold">English Headline</th>
                    <th className="px-3 py-2 font-semibold">CTA & Hashtags</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {copyRows.slice(0, 200).map((row, idx) => (
                    <tr key={`${row.sku}-${idx}`} className="hover:bg-slate-50 align-top">
                      <td className="px-3 py-2 font-mono text-[11px] font-semibold text-teal-800 whitespace-nowrap">
                        {row.sku}
                      </td>
                      <td className="px-3 py-2 space-y-1 max-w-md">
                        <div className="font-semibold text-slate-900">{row.headlineBn}</div>
                        <div className="text-slate-600">{row.captionBn}</div>
                      </td>
                      <td className="px-3 py-2 text-slate-800 max-w-xs">{row.headlineEn}</td>
                      <td className="px-3 py-2 space-y-1 max-w-xs">
                        <div className="font-semibold text-emerald-700">{row.ctaBn}</div>
                        <div className="text-[11px] font-mono text-slate-500">{row.hashtags}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
