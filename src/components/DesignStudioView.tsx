import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  FlipHorizontal,
  FlipVertical,
  Image as ImageIcon,
  Layers,
  Lock,
  Play,
  Redo2,
  Save,
  Search,
  Send,
  Shield,
  Square,
  Star,
  Trash2,
  Type,
  Undo2,
  Unlock,
} from 'lucide-react';
import { AVAILABLE_FONTS } from '../data/presets';
import {
  BrandProfile,
  DesignLayer,
  DesignTemplate,
  ImageFilters,
  PatternKind,
  ProcessingConfig,
  StudioImageItem,
  TemplateCategory,
  UILanguage,
} from '../types/studio';
import { composeStudioScene } from '../utils/layerRenderer';
import { getOriginalBlob } from '../utils/storage';
import {
  RESPONSIVE_DEVICE_TARGETS,
  recomposeLayersForTarget,
} from '../utils/variationEngine';

interface DesignStudioViewProps {
  language: UILanguage;
  items: StudioImageItem[];
  previewImageId: string | null;
  onSelectPreviewImage: (id: string) => void;
  activeBrand: BrandProfile;
  templates: DesignTemplate[];
  activeTemplate: DesignTemplate;
  config: ProcessingConfig;
  isProcessing: boolean;
  canEditDesign?: boolean;
  canCopy?: boolean;
  canDelete?: boolean;
  wingBarNode?: React.ReactNode;
  taskAiStripNode?: React.ReactNode;
  onBlockedAction?: (msg: string) => void;
  onUpdateConfig: (patch: Partial<ProcessingConfig>) => void;
  onSelectTemplate: (templateId: string) => void;
  onUpdateTemplate: (updated: DesignTemplate) => void;
  onDuplicateTemplate: (template: DesignTemplate) => DesignTemplate;
  onSaveAsNewTemplate: (name: string, category: TemplateCategory, layers: DesignLayer[]) => void;
  onSubmitForApproval: (template: DesignTemplate) => void;
  onSaveItemFilterOverride: (id: string, filters: ImageFilters | null) => void;
  onSaveItemTextOverride: (id: string, textMap: Record<string, string> | null) => void;
  onReplaceItemFile?: (id: string, file: File) => Promise<void>;
  onApplyBulkDesign: (onlySelected: boolean) => void;
}

type DragAction = {
  layerId: string;
  mode: 'move' | 'resize-se';
  startX: number;
  startY: number;
  origX: number;
  origY: number;
  origW: number;
  origH: number;
};

const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  'Central Hero Banner',
  'Homepage Slider',
  'Offer and Promotional Banner',
  'Category Banner',
  'Brand Banner',
  'Popup Banner',
  'Logo and Brand Identity',
  'Product Promotional Banner',
  'Desktop Website Banner',
  'Mobile Website Banner',
  'Campaign and Seasonal Banner',
  'Trust and Service Banner',
  'Facebook Post',
  'Instagram Post',
  'Instagram Story',
  'Product Promotion',
];

export const DesignStudioView: React.FC<DesignStudioViewProps> = ({
  language,
  items,
  previewImageId,
  onSelectPreviewImage,
  activeBrand,
  templates,
  activeTemplate,
  config,
  isProcessing,
  canEditDesign = true,
  canCopy = true,
  canDelete = false,
  wingBarNode,
  taskAiStripNode,
  onBlockedAction,
  onUpdateConfig,
  onSelectTemplate,
  onUpdateTemplate,
  onDuplicateTemplate,
  onSaveAsNewTemplate,
  onSubmitForApproval,
  onSaveItemFilterOverride,
  onSaveItemTextOverride,
  onReplaceItemFile,
  onApplyBulkDesign,
}) => {
  const [studioMode, setStudioMode] = useState<'templates' | 'manual'>('templates');
  const [tplSearch, setTplSearch] = useState('');
  const [selectedLayerId, setSelectedLayerId] = useState<string>(
    activeTemplate.layers[0]?.id || ''
  );
  const [history, setHistory] = useState<DesignLayer[][]>([]);
  const [redoStack, setRedoStack] = useState<DesignLayer[][]>([]);
  const [newTemplateName, setNewTemplateName] = useState('');
  const [newTemplateCategory, setNewTemplateCategory] =
    useState<TemplateCategory>('Central Hero Banner');
  const [showSafeZone, setShowSafeZone] = useState(true);
  const [perImageEditMode, setPerImageEditMode] = useState(false);

  const [aiPromptDraft, setAiPromptDraft] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [aiPromptCopied, setAiPromptCopied] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragAction | null>(null);
  const bgUploadRef = useRef<HTMLInputElement>(null);

  const [productImg, setProductImg] = useState<HTMLImageElement | null>(null);
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
  const [bgImgs, setBgImgs] = useState<Record<string, HTMLImageElement>>({});

  const filteredTemplates = useMemo(() => {
    const q = tplSearch.trim().toLowerCase();
    const list = q
      ? templates.filter(
          (t) =>
            t.name.toLowerCase().includes(q) ||
            t.category.toLowerCase().includes(q) ||
            t.id.toLowerCase().includes(q)
        )
      : templates;
    return list.slice(0, 60);
  }, [templates, tplSearch]);

  const previewItem = useMemo(
    () => items.find((i) => i.id === previewImageId) || items[0] || null,
    [items, previewImageId]
  );

  useEffect(() => {
    let active = true;
    let objUrl: string | null = null;

    const load = async () => {
      if (previewItem) {
        const blob = await getOriginalBlob(previewItem.id);
        if (blob && active) {
          objUrl = URL.createObjectURL(blob);
          const img = new Image();
          img.onload = () => active && setProductImg(img);
          img.src = objUrl;
          return;
        }
      }
      const c = document.createElement('canvas');
      c.width = 800;
      c.height = 800;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#F1F5F9';
        ctx.fillRect(0, 0, 800, 800);
        ctx.fillStyle = '#CBD5E1';
        ctx.beginPath();
        ctx.roundRect(220, 160, 360, 480, 28);
        ctx.fill();
        ctx.fillStyle = '#475569';
        ctx.font = '600 28px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PRODUCT PREVIEW', 400, 390);
        ctx.font = '400 20px sans-serif';
        ctx.fillText('Upload files to preview real SKU', 400, 430);
      }
      const img = new Image();
      img.onload = () => active && setProductImg(img);
      img.src = c.toDataURL('image/png');
    };

    load();
    return () => {
      active = false;
      if (objUrl) URL.revokeObjectURL(objUrl);
    };
  }, [previewItem]);

  useEffect(() => {
    if (!activeBrand.logoDataUrl) {
      setLogoImg(null);
      return;
    }
    const img = new Image();
    img.onload = () => setLogoImg(img);
    img.src = activeBrand.logoDataUrl;
  }, [activeBrand.logoDataUrl]);

  useEffect(() => {
    const imageLayers = activeTemplate.layers.filter(
      (l) => l.type === 'background' && l.fillType === 'image' && l.backgroundImageDataUrl
    );
    if (imageLayers.length === 0) return;
    let cancelled = false;
    imageLayers.forEach((l) => {
      if (!l.backgroundImageDataUrl) return;
      const img = new Image();
      img.onload = () => {
        if (!cancelled) {
          setBgImgs((prev) => ({ ...prev, [l.id]: img }));
        }
      };
      img.src = l.backgroundImageDataUrl;
    });
    return () => {
      cancelled = true;
    };
  }, [activeTemplate.layers]);

  useEffect(() => {
    if (!activeTemplate.layers.some((l) => l.id === selectedLayerId)) {
      setSelectedLayerId(activeTemplate.layers[0]?.id || '');
    }
  }, [activeTemplate, selectedLayerId]);

  const commitLayers = (nextLayers: DesignLayer[], recordHistory = true) => {
    if (!canEditDesign) return;
    if (recordHistory) {
      setHistory((prev) => [...prev.slice(-24), activeTemplate.layers]);
      setRedoStack([]);
    }
    // Non-destructive protection: auto-duplicate built-in templates when edited directly
    if (!activeTemplate.isCustom) {
      const cloned = onDuplicateTemplate(activeTemplate);
      onUpdateTemplate({ ...cloned, layers: nextLayers });
    } else {
      onUpdateTemplate({ ...activeTemplate, layers: nextLayers });
    }
  };

  const handleUndo = () => {
    if (history.length === 0 || !canEditDesign) return;
    const prev = history[history.length - 1];
    setRedoStack((r) => [...r, activeTemplate.layers]);
    setHistory((h) => h.slice(0, -1));
    onUpdateTemplate({ ...activeTemplate, layers: prev });
  };

  const handleRedo = () => {
    if (redoStack.length === 0 || !canEditDesign) return;
    const next = redoStack[redoStack.length - 1];
    setHistory((h) => [...h, activeTemplate.layers]);
    setRedoStack((r) => r.slice(0, -1));
    onUpdateTemplate({ ...activeTemplate, layers: next });
  };

  const selectedLayer =
    activeTemplate.layers.find((l) => l.id === selectedLayerId) || null;

  const updateSelectedLayer = (patch: Partial<DesignLayer>, record = true) => {
    if (!selectedLayer) return;
    const next = activeTemplate.layers.map((l) =>
      l.id === selectedLayer.id ? { ...l, ...patch } : l
    );
    commitLayers(next, record);
  };

  const activeFilters: ImageFilters =
    (perImageEditMode && previewItem?.filtersOverride) || config.filters;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !productImg) return;
    const maxPreview = 720;
    const ratio = config.width / Math.max(1, config.height);
    const cw = ratio >= 1 ? maxPreview : Math.round(maxPreview * ratio);
    const ch = ratio >= 1 ? Math.round(maxPreview / ratio) : maxPreview;
    canvas.width = cw;
    canvas.height = ch;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    composeStudioScene({
      ctx,
      canvasW: cw,
      canvasH: ch,
      productBitmap: productImg,
      logoBitmap: logoImg,
      bgImageBitmaps: bgImgs,
      template: activeTemplate,
      brand: activeBrand,
      fitMode: config.fitMode,
      alignment: config.alignment,
      padding: Math.round(config.padding * (cw / Math.max(1, config.width))),
      backgroundFillColor: config.backgroundFillColor,
      transparentBackground:
        config.transparentBackground && config.format !== 'jpg' && config.format !== 'jpeg',
      cropOverride: previewItem?.cropOverride,
      filters: activeFilters,
      textOverrides: previewItem?.textOverride,
      applyWatermark: activeBrand.watermark.enabled && config.applyBrandLogoInBulk,
      protectProductCenterZone: config.protectProductCenterZone,
    });
  }, [
    productImg,
    logoImg,
    bgImgs,
    activeTemplate,
    activeBrand,
    config,
    previewItem,
    activeFilters,
  ]);

  const handleLayerPointerDown = (
    e: React.PointerEvent,
    layer: DesignLayer,
    mode: 'move' | 'resize-se'
  ) => {
    if (layer.locked || layer.type === 'background' || !canEditDesign) return;
    e.stopPropagation();
    e.preventDefault();
    setSelectedLayerId(layer.id);
    setHistory((prev) => [...prev.slice(-24), activeTemplate.layers]);
    setRedoStack([]);
    dragRef.current = {
      layerId: layer.id,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      origX: layer.x,
      origY: layer.y,
      origW: layer.width,
      origH: layer.height,
    };
  };

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragRef.current || !overlayRef.current) return;
      const rect = overlayRef.current.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const dxPct = ((e.clientX - dragRef.current.startX) / rect.width) * 100;
      const dyPct = ((e.clientY - dragRef.current.startY) / rect.height) * 100;
      const d = dragRef.current;

      const next = activeTemplate.layers.map((l) => {
        if (l.id !== d.layerId) return l;
        if (d.mode === 'move') {
          return {
            ...l,
            x: Math.round(Math.max(-10, Math.min(95, d.origX + dxPct)) * 10) / 10,
            y: Math.round(Math.max(-10, Math.min(95, d.origY + dyPct)) * 10) / 10,
          };
        }
        return {
          ...l,
          width: Math.round(Math.max(4, Math.min(100, d.origW + dxPct)) * 10) / 10,
          height: Math.round(Math.max(3, Math.min(100, d.origH + dyPct)) * 10) / 10,
        };
      });
      if (activeTemplate.isCustom) {
        onUpdateTemplate({ ...activeTemplate, layers: next });
      }
    };

    const onUp = () => {
      dragRef.current = null;
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [activeTemplate, onUpdateTemplate]);

  const addNewLayer = (type: DesignLayer['type']) => {
    const id = `layer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    let newLayer: DesignLayer;
    if (type === 'text') {
      newLayer = {
        id,
        type: 'text',
        name: 'Custom Text',
        visible: true,
        locked: false,
        x: 12,
        y: 8,
        width: 76,
        height: 8,
        opacity: 1,
        rotation: 0,
        text: 'নতুন বাংলা / English হেডলাইন',
        fontFamily: activeBrand.fontFamily,
        fontSize: 34,
        fontWeight: '700',
        textColor: activeBrand.primaryColor,
        textAlign: 'center',
      };
    } else if (type === 'shape') {
      newLayer = {
        id,
        type: 'shape',
        name: 'Rectangle / Frame',
        visible: true,
        locked: false,
        x: 10,
        y: 82,
        width: 80,
        height: 10,
        opacity: 1,
        rotation: 0,
        shapeKind: 'rounded-rect',
        fillColor: activeBrand.accentColor,
        borderRadius: 10,
      };
    } else if (type === 'icon') {
      newLayer = {
        id,
        type: 'icon',
        name: 'Badge Icon',
        visible: true,
        locked: false,
        x: 8,
        y: 8,
        width: 7,
        height: 7,
        opacity: 1,
        rotation: 0,
        iconName: 'check',
        iconColor: activeBrand.accentColor,
      };
    } else {
      newLayer = {
        id,
        type: 'logo',
        name: 'Brand Logo',
        visible: true,
        locked: false,
        x: 76,
        y: 5,
        width: 16,
        height: 8,
        opacity: 1,
        rotation: 0,
      };
    }
    commitLayers([...activeTemplate.layers, newLayer]);
    setSelectedLayerId(id);
  };

  const moveLayerOrder = (id: string, dir: -1 | 1) => {
    const idx = activeTemplate.layers.findIndex((l) => l.id === id);
    if (idx < 0) return;
    const target = idx + dir;
    if (target < 0 || target >= activeTemplate.layers.length) return;
    const copy = [...activeTemplate.layers];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    commitLayers(copy);
  };

  const deleteLayer = (id: string) => {
    if (!canDelete) {
      onBlockedAction?.('লেয়ার ডিলিট করা লক আছে — শুধুমাত্র Admin ডিলিট করতে পারবেন।');
      return;
    }
    const layer = activeTemplate.layers.find((l) => l.id === id);
    if (!layer || layer.type === 'product' || layer.type === 'background') return;
    commitLayers(activeTemplate.layers.filter((l) => l.id !== id));
  };

  const handleBgImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const bgLayer = activeTemplate.layers.find((l) => l.type === 'background');
      if (!bgLayer) return;
      const next = activeTemplate.layers.map((l) =>
        l.id === bgLayer.id
          ? { ...l, fillType: 'image' as const, backgroundImageDataUrl: String(reader.result) }
          : l
      );
      commitLayers(next);
      setSelectedLayerId(bgLayer.id);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleResponsiveSwitch = (w: number, h: number) => {
    onUpdateConfig({
      executionMode: 'single-preset',
      activePresetId: 'custom',
      width: w,
      height: h,
    });
    const recomposed = recomposeLayersForTarget(activeTemplate.layers, w, h);
    commitLayers(recomposed, true);
  };

  const selectedCount = items.filter((i) => i.selected).length;

  return (
    <div className="space-y-4">
      {wingBarNode}
      {taskAiStripNode}
      {/* Studio Top Control Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              onClick={() => setStudioMode('templates')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                studioMode === 'templates'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              Templates ({templates.length})
            </button>
            <button
              onClick={() => setStudioMode('manual')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                studioMode === 'manual'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              Manual Layers
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={handleUndo}
              disabled={history.length === 0}
              className="p-2 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 disabled:opacity-35"
              title="Undo"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              className="p-2 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 disabled:opacity-35"
              title="Redo"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                if (!canCopy) {
                  onBlockedAction?.('ডুপ্লিকেট ও কপি করা লক আছে — শুধুমাত্র Admin করতে পারবেন।');
                  return;
                }
                onDuplicateTemplate(activeTemplate);
              }}
              disabled={!canCopy}
              className="inline-flex items-center gap-1 px-2.5 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed"
              title={canCopy ? 'Create editable duplicate copy' : 'ডুপ্লিকেট লক (শুধুমাত্র Admin)'}
            >
              {canCopy ? <Copy className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              Duplicate
            </button>
          </div>

          <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={config.protectProductCenterZone}
              onChange={(e) =>
                onUpdateConfig({ protectProductCenterZone: e.target.checked })
              }
              className="rounded border-slate-300"
            />
            Product Safe-Zone
          </label>

          <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={showSafeZone}
              onChange={(e) => setShowSafeZone(e.target.checked)}
              className="rounded border-slate-300"
            />
            Guides
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onSubmitForApproval(activeTemplate)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"
          >
            <Send className="w-3.5 h-3.5" />
            {language === 'bn' ? 'এপ্রুভালে পাঠান' : 'Submit for Approval'}
          </button>

          {selectedCount > 0 && selectedCount < items.length && (
            <button
              onClick={() => onApplyBulkDesign(true)}
              disabled={isProcessing}
              className="px-3 py-2 text-xs font-medium text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40"
            >
              Apply to Selected ({selectedCount})
            </button>
          )}
          <button
            onClick={() => onApplyBulkDesign(false)}
            disabled={isProcessing || items.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white rounded-lg disabled:opacity-40"
            style={{ backgroundColor: 'var(--brand-accent)' }}
          >
            <Play className="w-3.5 h-3.5" />
            Apply Batch ({items.length})
          </button>
        </div>
      </div>

      {/* Main 3-Column Studio Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left Column: Templates or Layers */}
        <div className="xl:col-span-3 bg-white border border-slate-200 rounded-xl p-4 space-y-4 max-h-[780px] overflow-y-auto">
          {studioMode === 'templates' ? (
            <div className="space-y-3">
              <div className="text-xs font-semibold text-slate-900">
                Templates ({templates.length} available)
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={tplSearch}
                  onChange={(e) => setTplSearch(e.target.value)}
                  placeholder="Search 900+ templates…"
                  className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
                />
              </div>
              <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
                {filteredTemplates.map((tpl) => {
                  const active = tpl.id === activeTemplate.id;
                  return (
                    <button
                      key={tpl.id}
                      onClick={() => onSelectTemplate(tpl.id)}
                      className={`w-full text-left p-2.5 rounded-lg border transition-colors ${
                        active
                          ? 'border-blue-600 bg-blue-50/50'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {tpl.name}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 flex items-center justify-between gap-2">
                        <span className="truncate">{tpl.category}</span>
                        <span className="font-mono shrink-0">
                          {tpl.isCustom ? 'Custom' : `${tpl.baseWidth}×${tpl.baseHeight}`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  Layer Stack
                </span>
                {!activeTemplate.isCustom && (
                  <span className="text-[10px] font-medium text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                    Auto-clones on edit
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => addNewLayer('text')}
                  className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  <Type className="w-3 h-3" />+ Text
                </button>
                <button
                  onClick={() => addNewLayer('shape')}
                  className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  <Square className="w-3 h-3" />+ Shape
                </button>
                <button
                  onClick={() => addNewLayer('icon')}
                  className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  <Star className="w-3 h-3" />+ Icon
                </button>
                <button
                  onClick={() => addNewLayer('logo')}
                  className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  <Shield className="w-3 h-3" />+ Logo
                </button>
              </div>

              <div className="space-y-1.5 pt-1">
                {[...activeTemplate.layers].reverse().map((layer) => {
                  const selected = layer.id === selectedLayerId;
                  return (
                    <div
                      key={layer.id}
                      onClick={() => setSelectedLayerId(layer.id)}
                      className={`p-2 rounded-lg border cursor-pointer flex items-center justify-between gap-2 ${
                        selected
                          ? 'border-blue-600 bg-blue-50/40'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-slate-900 truncate">
                          {layer.name}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 uppercase">
                          {layer.type}
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-0.5 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => moveLayerOrder(layer.id, 1)}
                          className="p-1 text-slate-500 hover:text-slate-900"
                          title="Bring Forward"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => moveLayerOrder(layer.id, -1)}
                          className="p-1 text-slate-500 hover:text-slate-900"
                          title="Send Backward"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() =>
                            commitLayers(
                              activeTemplate.layers.map((l) =>
                                l.id === layer.id ? { ...l, visible: !l.visible } : l
                              )
                            )
                          }
                          className="p-1 text-slate-500 hover:text-slate-900"
                          title="Toggle Visibility"
                        >
                          {layer.visible ? (
                            <Eye className="w-3 h-3" />
                          ) : (
                            <EyeOff className="w-3 h-3" />
                          )}
                        </button>
                        <button
                          onClick={() =>
                            commitLayers(
                              activeTemplate.layers.map((l) =>
                                l.id === layer.id ? { ...l, locked: !l.locked } : l
                              )
                            )
                          }
                          className="p-1 text-slate-500 hover:text-slate-900"
                          title="Toggle Lock"
                        >
                          {layer.locked ? (
                            <Lock className="w-3 h-3" />
                          ) : (
                            <Unlock className="w-3 h-3" />
                          )}
                        </button>
                        {layer.type !== 'product' && layer.type !== 'background' && (
                          <button
                            disabled={!canDelete}
                            onClick={() => deleteLayer(layer.id)}
                            className="p-1 text-slate-400 hover:text-red-600 disabled:opacity-40 disabled:cursor-not-allowed"
                            title={canDelete ? 'Delete Layer' : 'ডিলিট লক (শুধুমাত্র অ্যাডমিন)'}
                          >
                            {canDelete ? <Trash2 className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Save Custom Template */}
          <div className="pt-4 border-t border-slate-200 space-y-2">
            <div className="text-xs font-semibold text-slate-900">Save Custom Template</div>
            <input
              type="text"
              value={newTemplateName}
              onChange={(e) => setNewTemplateName(e.target.value)}
              placeholder="Template name…"
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
            />
            <select
              value={newTemplateCategory}
              onChange={(e) => setNewTemplateCategory(e.target.value as TemplateCategory)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            >
              {TEMPLATE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button
              onClick={() => {
                if (!newTemplateName.trim()) return;
                onSaveAsNewTemplate(
                  newTemplateName.trim(),
                  newTemplateCategory,
                  activeTemplate.layers
                );
                setNewTemplateName('');
              }}
              disabled={!newTemplateName.trim()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40"
            >
              <Save className="w-3.5 h-3.5" />
              Save Design as Template
            </button>
          </div>
        </div>

        {/* Center Column: Interactive Live Canvas Stage + Responsive Switcher */}
        <div className="xl:col-span-6 bg-white border border-slate-200 rounded-xl p-4 flex flex-col items-center justify-center space-y-3">
          {/* Top Stage Bar */}
          <div className="w-full flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-600">Preview:</span>
              <select
                value={previewItem?.id || ''}
                onChange={(e) => onSelectPreviewImage(e.target.value)}
                disabled={items.length === 0}
                className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white max-w-[200px]"
              >
                {items.length === 0 ? (
                  <option value="">Sample Placeholder</option>
                ) : (
                  items.slice(0, 100).map((it) => (
                    <option key={it.id} value={it.id}>
                      {it.fileName}
                    </option>
                  ))
                )}
              </select>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-mono tabular-nums">
              <input
                type="number"
                min={100}
                max={8000}
                value={config.width}
                onChange={(e) =>
                  onUpdateConfig({ executionMode: 'single-preset', width: Number(e.target.value) || 800 })
                }
                className="w-16 px-1.5 py-0.5 border border-slate-300 rounded text-center"
              />
              <span>×</span>
              <input
                type="number"
                min={100}
                max={8000}
                value={config.height}
                onChange={(e) =>
                  onUpdateConfig({ executionMode: 'single-preset', height: Number(e.target.value) || 600 })
                }
                className="w-16 px-1.5 py-0.5 border border-slate-300 rounded text-center"
              />
              <span className="text-slate-500">px</span>
            </div>
          </div>

          {/* Responsive Layout Recomposer Switcher */}
          <div className="w-full flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-500 mr-1">
              Responsive Switcher:
            </span>
            {RESPONSIVE_DEVICE_TARGETS.map((dev) => (
              <button
                key={dev.device}
                type="button"
                onClick={() => handleResponsiveSwitch(dev.width, dev.height)}
                className={`px-2 py-1 text-[11px] rounded border transition-colors ${
                  config.width === dev.width && config.height === dev.height
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {dev.device}
              </button>
            ))}
          </div>

          <div className="w-full flex items-center justify-center bg-slate-100 rounded-lg p-4 min-h-[440px]">
            <div
              ref={overlayRef}
              className="relative bg-checkerboard border border-slate-300 shadow-sm overflow-hidden select-none"
              style={{
                aspectRatio: `${config.width} / ${config.height}`,
                maxHeight: '540px',
                maxWidth: '100%',
                width: config.width >= config.height ? '100%' : 'auto',
                height: config.height > config.width ? '520px' : 'auto',
              }}
            >
              <canvas
                ref={canvasRef}
                className="w-full h-full block pointer-events-none"
              />

              {showSafeZone && config.protectProductCenterZone && (
                <div
                  className="absolute border border-dashed border-emerald-600/60 pointer-events-none"
                  style={{ left: '25%', top: '25%', width: '50%', height: '50%' }}
                >
                  <span className="absolute -top-4 left-1 text-[9px] font-mono text-emerald-700 bg-white/80 px-1 rounded">
                    Safe Zone
                  </span>
                </div>
              )}

              {activeTemplate.layers
                .filter((l) => l.visible && l.type !== 'background')
                .map((layer) => {
                  const isSel = layer.id === selectedLayerId;
                  return (
                    <div
                      key={layer.id}
                      onPointerDown={(e) => handleLayerPointerDown(e, layer, 'move')}
                      className={`absolute ${
                        layer.locked ? 'cursor-default' : 'cursor-move'
                      } ${
                        isSel
                          ? 'border-2 border-blue-600'
                          : 'border border-transparent hover:border-blue-400/60'
                      }`}
                      style={{
                        left: `${layer.x}%`,
                        top: `${layer.y}%`,
                        width: `${layer.width}%`,
                        height: `${layer.height}%`,
                      }}
                    >
                      {isSel && !layer.locked && (
                        <div
                          onPointerDown={(e) => handleLayerPointerDown(e, layer, 'resize-se')}
                          className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-white border-2 border-blue-600 rounded-sm cursor-nwse-resize"
                        />
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        </div>

        {/* Right Column: Layer Properties, Pattern/Cutout Controls & Filters */}
        <div className="xl:col-span-3 bg-white border border-slate-200 rounded-xl p-4 space-y-5 max-h-[780px] overflow-y-auto">
          {previewItem && (
            <div className="pb-3 border-b border-slate-200 space-y-2">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={perImageEditMode}
                  onChange={(e) => setPerImageEditMode(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Individual Image Overrides Only
              </label>
            </div>
          )}

          {selectedLayer ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900">
                  Layer: {selectedLayer.name}
                </span>
                <span className="text-[10px] font-mono uppercase text-slate-500">
                  {selectedLayer.type}
                </span>
              </div>

              {selectedLayer.type === 'background' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Fill Type</label>
                    <select
                      value={selectedLayer.fillType || 'solid'}
                      onChange={(e) =>
                        updateSelectedLayer({
                          fillType: e.target.value as 'solid' | 'gradient' | 'image',
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="solid">Solid Color</option>
                      <option value="gradient">Linear Gradient</option>
                      <option value="image">Custom Background Image</option>
                    </select>
                  </div>

                  {selectedLayer.fillType === 'gradient' ? (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] text-slate-600 mb-1">Start</label>
                          <input
                            type="color"
                            value={selectedLayer.gradientStart || '#FFFFFF'}
                            onChange={(e) =>
                              updateSelectedLayer({ gradientStart: e.target.value })
                            }
                            className="w-full h-8 border border-slate-200 rounded"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-600 mb-1">End</label>
                          <input
                            type="color"
                            value={selectedLayer.gradientEnd || '#E2E8F0'}
                            onChange={(e) =>
                              updateSelectedLayer({ gradientEnd: e.target.value })
                            }
                            className="w-full h-8 border border-slate-200 rounded"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 mb-1">
                          Angle ({selectedLayer.gradientAngle ?? 180}°)
                        </label>
                        <input
                          type="range"
                          min={0}
                          max={360}
                          value={selectedLayer.gradientAngle ?? 180}
                          onChange={(e) =>
                            updateSelectedLayer({ gradientAngle: Number(e.target.value) })
                          }
                          className="w-full"
                        />
                      </div>
                    </div>
                  ) : selectedLayer.fillType === 'image' ? (
                    <div className="space-y-2">
                      <input
                        ref={bgUploadRef}
                        type="file"
                        accept="image/*"
                        onChange={handleBgImageUpload}
                        className="hidden"
                      />
                      <button
                        onClick={() => bgUploadRef.current?.click()}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg hover:bg-slate-50"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        Upload Background Image
                      </button>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-1">Color</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={selectedLayer.fillColor || '#FFFFFF'}
                          onChange={(e) =>
                            updateSelectedLayer({ fillColor: e.target.value })
                          }
                          className="w-9 h-8 border border-slate-200 rounded"
                        />
                        <input
                          type="text"
                          value={selectedLayer.fillColor || '#FFFFFF'}
                          onChange={(e) =>
                            updateSelectedLayer({ fillColor: e.target.value })
                          }
                          className="flex-1 px-2.5 py-1 text-xs font-mono border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>
                  )}

                  {/* Decorative Pattern Overlay */}
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <label className="block text-[11px] text-slate-600">Pattern Overlay</label>
                    <select
                      value={selectedLayer.patternKind || 'none'}
                      onChange={(e) =>
                        updateSelectedLayer({ patternKind: e.target.value as PatternKind })
                      }
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="none">None</option>
                      <option value="spotlight">Studio Spotlight</option>
                      <option value="radial-glow">Radial Glow</option>
                      <option value="dots">Soft Dots</option>
                      <option value="grid">Tech Grid</option>
                      <option value="diagonal">Diagonal Lines</option>
                      <option value="waves">Abstract Waves</option>
                      <option value="arch">Minimal Arch</option>
                    </select>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="color"
                        value={selectedLayer.patternColor || '#2563EB'}
                        onChange={(e) => updateSelectedLayer({ patternColor: e.target.value })}
                        className="w-full h-8 border border-slate-200 rounded"
                      />
                      <input
                        type="range"
                        min={0}
                        max={0.6}
                        step={0.02}
                        value={selectedLayer.patternOpacity ?? 0.14}
                        onChange={(e) =>
                          updateSelectedLayer({ patternOpacity: Number(e.target.value) })
                        }
                        className="w-full"
                      />
                    </div>
                  </div>
                </div>
              )}

              {selectedLayer.type === 'text' && (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">Text Content</label>
                    <textarea
                      rows={2}
                      value={
                        perImageEditMode && previewItem
                          ? previewItem.textOverride?.[selectedLayer.id] ??
                            selectedLayer.text ??
                            ''
                          : selectedLayer.text || ''
                      }
                      onChange={(e) => {
                        if (perImageEditMode && previewItem) {
                          onSaveItemTextOverride(previewItem.id, {
                            ...(previewItem.textOverride || {}),
                            [selectedLayer.id]: e.target.value,
                          });
                        } else {
                          updateSelectedLayer({ text: e.target.value });
                        }
                      }}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">Font Family</label>
                    <select
                      value={selectedLayer.fontFamily || activeBrand.fontFamily}
                      onChange={(e) => updateSelectedLayer({ fontFamily: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      {AVAILABLE_FONTS.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-1">Size</label>
                      <input
                        type="number"
                        min={12}
                        max={140}
                        value={selectedLayer.fontSize ?? 28}
                        onChange={(e) =>
                          updateSelectedLayer({ fontSize: Number(e.target.value) })
                        }
                        className="w-full px-2.5 py-1 text-xs font-mono border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-1">Align</label>
                      <select
                        value={selectedLayer.textAlign || 'left'}
                        onChange={(e) =>
                          updateSelectedLayer({
                            textAlign: e.target.value as 'left' | 'center' | 'right',
                          })
                        }
                        className="w-full px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="left">Left</option>
                        <option value="center">Center</option>
                        <option value="right">Right</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">
                      Line Height ({selectedLayer.lineHeight ?? 1.25})
                    </label>
                    <input
                      type="range"
                      min={0.9}
                      max={2.0}
                      step={0.05}
                      value={selectedLayer.lineHeight ?? 1.25}
                      onChange={(e) =>
                        updateSelectedLayer({ lineHeight: Number(e.target.value) })
                      }
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">Text Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={selectedLayer.textColor || '#0F172A'}
                        onChange={(e) => updateSelectedLayer({ textColor: e.target.value })}
                        className="w-9 h-8 border border-slate-200 rounded"
                      />
                      <div className="flex items-center gap-1">
                        {[
                          activeBrand.primaryColor,
                          activeBrand.secondaryColor,
                          activeBrand.accentColor,
                          '#FFFFFF',
                          '#0F172A',
                        ].map((c, idx) => (
                          <button
                            key={idx}
                            onClick={() => updateSelectedLayer({ textColor: c })}
                            className="w-5 h-5 rounded border border-slate-300"
                            style={{ backgroundColor: c }}
                            title={`Apply ${c}`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {selectedLayer.type === 'shape' && (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">Shape Kind</label>
                    <select
                      value={selectedLayer.shapeKind || 'rounded-rect'}
                      onChange={(e) =>
                        updateSelectedLayer({
                          shapeKind: e.target.value as
                            | 'rect'
                            | 'rounded-rect'
                            | 'circle'
                            | 'line'
                            | 'frame',
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="rounded-rect">Rounded Panel</option>
                      <option value="rect">Rectangle</option>
                      <option value="circle">Circle / Badge</option>
                      <option value="frame">Border Frame</option>
                      <option value="line">Divider Line</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-1">Fill Color</label>
                      <input
                        type="color"
                        value={selectedLayer.fillColor || '#0F172A'}
                        onChange={(e) => updateSelectedLayer({ fillColor: e.target.value })}
                        className="w-full h-8 border border-slate-200 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-1">Border Color</label>
                      <input
                        type="color"
                        value={selectedLayer.strokeColor || '#CBD5E1'}
                        onChange={(e) => updateSelectedLayer({ strokeColor: e.target.value })}
                        className="w-full h-8 border border-slate-200 rounded"
                      />
                    </div>
                  </div>
                </div>
              )}

              {selectedLayer.type === 'product' && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateSelectedLayer({ flipX: !selectedLayer.flipX })}
                      className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 text-xs border rounded-lg ${
                        selectedLayer.flipX
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      <FlipHorizontal className="w-3.5 h-3.5" /> Flip X
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSelectedLayer({ flipY: !selectedLayer.flipY })}
                      className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 text-xs border rounded-lg ${
                        selectedLayer.flipY
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      <FlipVertical className="w-3.5 h-3.5" /> Flip Y
                    </button>
                  </div>

                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(selectedLayer.productShadow)}
                      onChange={(e) => updateSelectedLayer({ productShadow: e.target.checked })}
                      className="rounded border-slate-300"
                    />
                    Product Drop Shadow
                  </label>

                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">
                      Remove White Background ({selectedLayer.removeWhiteBgThreshold ?? 0})
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={60}
                      value={selectedLayer.removeWhiteBgThreshold ?? 0}
                      onChange={(e) =>
                        updateSelectedLayer({
                          removeWhiteBgThreshold: Number(e.target.value),
                        })
                      }
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">
                      Corner Radius ({selectedLayer.productBorderRadius ?? 0}px)
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={80}
                      value={selectedLayer.productBorderRadius ?? 0}
                      onChange={(e) =>
                        updateSelectedLayer({
                          productBorderRadius: Number(e.target.value),
                        })
                      }
                      className="w-full"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[11px] text-slate-600 mb-1">
                  Layer Opacity ({Math.round((selectedLayer.opacity ?? 1) * 100)}%)
                </label>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={Math.round((selectedLayer.opacity ?? 1) * 100)}
                  onChange={(e) =>
                    updateSelectedLayer({ opacity: Number(e.target.value) / 100 })
                  }
                  className="w-full"
                />
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-500">Select a layer to edit properties.</div>
          )}

          {/* Image Filters */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900">
                Image Adjustments {perImageEditMode ? '(Single)' : '(Global)'}
              </span>
              <button
                onClick={() => {
                  const reset: ImageFilters = {
                    brightness: 100,
                    contrast: 100,
                    saturation: 100,
                    sharpness: 0,
                  };
                  if (perImageEditMode && previewItem) {
                    onSaveItemFilterOverride(previewItem.id, null);
                  } else {
                    onUpdateConfig({ filters: reset });
                  }
                }}
                className="text-[11px] text-slate-500 hover:text-slate-900"
              >
                Reset
              </button>
            </div>

            {(
              [
                { key: 'brightness', label: 'Brightness', min: 50, max: 150 },
                { key: 'contrast', label: 'Contrast', min: 50, max: 150 },
                { key: 'saturation', label: 'Saturation', min: 0, max: 200 },
              ] as const
            ).map((f) => (
              <div key={f.key}>
                <div className="flex items-center justify-between text-[11px] text-slate-600">
                  <span>{f.label}</span>
                  <span className="font-mono tabular-nums">{activeFilters[f.key]}%</span>
                </div>
                <input
                  type="range"
                  min={f.min}
                  max={f.max}
                  value={activeFilters[f.key]}
                  onChange={(e) => {
                    const nextFilters = {
                      ...activeFilters,
                      [f.key]: Number(e.target.value),
                    };
                    if (perImageEditMode && previewItem) {
                      onSaveItemFilterOverride(previewItem.id, nextFilters);
                    } else {
                      onUpdateConfig({ filters: nextFilters });
                    }
                  }}
                  className="w-full"
                />
              </div>
            ))}
          </div>

          {/* $0 AI Visuals: Local WebGPU/WASM BG Removal & Pollinations/Offline Backdrop */}
          <div className="pt-4 border-t border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900">
                {language === 'bn' ? '৳০ AI ভিজ্যুয়াল টুলস' : '$0 AI Visuals (Local + Keyless)'}
              </span>
              <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                FREE
              </span>
            </div>

            <button
              type="button"
              disabled={!previewItem || aiBusy || !canEditDesign}
              onClick={async () => {
                if (!previewItem) return;
                setAiBusy(true);
                setAiNotice('Starting local WebGPU/WASM background removal…');
                try {
                  const blob = await getOriginalBlob(previewItem.id);
                  if (!blob) throw new Error('Source image blob not found in storage.');
                  const { removeBackgroundLocal } = await import('../utils/aiVisuals');
                  const res = await removeBackgroundLocal(blob, (stage) => setAiNotice(stage));
                  const cleanFile = new File(
                    [res.blob],
                    previewItem.fileName.replace(/\.[^.]+$/, '') + '_cutout.png',
                    { type: 'image/png' }
                  );
                  if (onReplaceItemFile) {
                    await onReplaceItemFile(previewItem.id, cleanFile);
                  }
                  setAiNotice(`${res.note} (${res.durationMs} ms)`);
                } catch (err) {
                  setAiNotice(err instanceof Error ? err.message : 'BG removal failed');
                } finally {
                  setAiBusy(false);
                }
              }}
              className="w-full px-3 py-2 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-45"
            >
              Remove Product BG (WebGPU / WASM)
            </button>

            <div className="space-y-1.5">
              <textarea
                rows={2}
                value={aiPromptDraft}
                onChange={(e) => setAiPromptDraft(e.target.value)}
                placeholder="Studio backdrop prompt (auto-built if blank)…"
                className="w-full px-2.5 py-1.5 text-[11px] border border-slate-300 rounded-lg"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={aiBusy || !canEditDesign}
                  onClick={async () => {
                    setAiBusy(true);
                    setAiNotice('Generating free AI backdrop (with offline fallback)…');
                    try {
                      const { buildAiVisualPrompt, generateFreeAiBackdrop } = await import(
                        '../utils/aiVisuals'
                      );
                      const promptToUse =
                        aiPromptDraft.trim() ||
                        buildAiVisualPrompt({
                          productName: previewItem?.fileName,
                          wing: activeTemplate.wing,
                          language,
                          brand: activeBrand,
                        });
                      setAiPromptDraft(promptToUse);
                      const res = await generateFreeAiBackdrop({
                        prompt: promptToUse,
                        width: config.width,
                        height: config.height,
                        brand: activeBrand,
                        language,
                      });
                      const bgLayer = activeTemplate.layers.find((l) => l.type === 'background');
                      if (bgLayer) {
                        const next = activeTemplate.layers.map((l) =>
                          l.id === bgLayer.id
                            ? { ...l, fillType: 'image' as const, backgroundImageDataUrl: res.dataUrl }
                            : l
                        );
                        commitLayers(next);
                      }
                      setAiNotice(res.note);
                    } catch (err) {
                      setAiNotice(err instanceof Error ? err.message : 'Backdrop generation failed');
                    } finally {
                      setAiBusy(false);
                    }
                  }}
                  className="px-2.5 py-1.5 text-[11px] font-medium text-white rounded-lg disabled:opacity-45"
                  style={{ backgroundColor: 'var(--brand-accent)' }}
                >
                  Generate Backdrop
                </button>
                <button
                  type="button"
                  disabled={!canCopy}
                  onClick={async () => {
                    if (!canCopy) {
                      setAiNotice('Locked — Only Admin has copy rights.');
                      return;
                    }
                    const { buildAiVisualPrompt } = await import('../utils/aiVisuals');
                    const text =
                      aiPromptDraft.trim() ||
                      buildAiVisualPrompt({
                        productName: previewItem?.fileName,
                        wing: activeTemplate.wing,
                        language,
                        brand: activeBrand,
                      });
                    setAiPromptDraft(text);
                    try {
                      await navigator.clipboard.writeText(text);
                      setAiPromptCopied(true);
                      setTimeout(() => setAiPromptCopied(false), 2000);
                    } catch {
                      setAiNotice('Prompt ready in box above — copy manually.');
                    }
                  }}
                  title={canCopy ? 'Copy AI Prompt' : 'Locked — Only Admin has copy rights'}
                  className="px-2.5 py-1.5 text-[11px] font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {aiPromptCopied ? 'Copied Prompt' : 'Copy Prompt'}
                </button>
              </div>
            </div>

            {aiNotice && (
              <div className="p-2 bg-slate-50 border border-slate-200 rounded text-[11px] text-slate-700 leading-snug">
                {aiNotice}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
