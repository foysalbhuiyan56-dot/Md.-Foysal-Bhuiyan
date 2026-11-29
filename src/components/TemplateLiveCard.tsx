import React from 'react';
import { Copy, Heart, Play, ShieldCheck, Sliders } from 'lucide-react';
import { DesignTemplate } from '../types/studio';

interface TemplateLiveCardProps {
  template: DesignTemplate;
  selected?: boolean;
  favorite?: boolean;
  approved?: boolean;
  canDuplicate?: boolean;
  onToggleSelect?: () => void;
  onToggleFavorite?: () => void;
  onCustomize: () => void;
  onDuplicate: () => void;
  onSubmitApproval?: () => void;
}

export const TemplateLiveCard: React.FC<TemplateLiveCardProps> = ({
  template,
  selected = false,
  favorite = false,
  approved = false,
  canDuplicate = true,
  onToggleSelect,
  onToggleFavorite,
  onCustomize,
  onDuplicate,
  onSubmitApproval,
}) => {
  const bg = template.layers.find((l) => l.type === 'background');
  const product = template.layers.find((l) => l.type === 'product');
  const headline = template.layers.find((l) => l.type === 'text' && l.id.includes('headline'));
  const shapes = template.layers.filter((l) => l.type === 'shape' && l.visible);

  const bgStyle: React.CSSProperties =
    bg?.fillType === 'gradient'
      ? {
          background: `linear-gradient(${bg.gradientAngle ?? 135}deg, ${bg.gradientStart || '#f8fafc'}, ${bg.gradientEnd || '#e2e8f0'})`,
        }
      : { backgroundColor: bg?.fillColor || '#ffffff' };

  return (
    <div
      className={`bg-white rounded-xl border transition-colors flex flex-col overflow-hidden ${
        selected ? 'border-blue-600 ring-1 ring-blue-600' : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      {/* Visual Mini Preview */}
      <div
        onClick={onToggleSelect || onCustomize}
        className="relative h-36 w-full overflow-hidden cursor-pointer border-b border-slate-100 select-none"
        style={bgStyle}
      >
        {/* Subtle procedural pattern hint */}
        {bg?.patternKind === 'dots' && (
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage: `radial-gradient(${bg.patternColor || '#64748b'} 1.2px, transparent 1.2px)`,
              backgroundSize: '12px 12px',
            }}
          />
        )}
        {bg?.patternKind === 'grid' && (
          <div
            className="absolute inset-0 opacity-15"
            style={{
              backgroundImage: `linear-gradient(to right, ${bg.patternColor || '#64748b'} 1px, transparent 1px), linear-gradient(to bottom, ${bg.patternColor || '#64748b'} 1px, transparent 1px)`,
              backgroundSize: '16px 16px',
            }}
          />
        )}

        {/* Shape layers */}
        {shapes.slice(0, 3).map((s) => (
          <div
            key={s.id}
            className="absolute"
            style={{
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: `${s.width}%`,
              height: `${s.height}%`,
              backgroundColor: s.shapeKind === 'frame' ? 'transparent' : s.fillColor || '#1e293b',
              borderRadius: `${Math.min(10, (s.borderRadius || 4) / 2)}px`,
              opacity: s.opacity ?? 1,
            }}
          />
        ))}

        {/* Product box slot */}
        {product && product.visible && (
          <div
            className="absolute rounded-md border border-slate-900/10 bg-white/85 flex items-center justify-center text-[9px] font-medium text-slate-600 shadow-sm"
            style={{
              left: `${product.x}%`,
              top: `${product.y}%`,
              width: `${product.width}%`,
              height: `${product.height}%`,
            }}
          >
            Product
          </div>
        )}

        {/* Headline text preview */}
        {headline && headline.visible && (
          <div
            className="absolute font-bold leading-tight truncate"
            style={{
              left: `${headline.x}%`,
              top: `${headline.y}%`,
              width: `${headline.width}%`,
              color: headline.textColor || '#0f172a',
              fontSize: '10px',
              textAlign: headline.textAlign || 'left',
            }}
          >
            {headline.text}
          </div>
        )}

        {/* Top-left checkbox + Exclusive label */}
        <div className="absolute top-2 left-2 flex items-center gap-1.5">
          {onToggleSelect && (
            <input
              type="checkbox"
              checked={selected}
              onChange={(e) => {
                e.stopPropagation();
                onToggleSelect();
              }}
              onClick={(e) => e.stopPropagation()}
              aria-label={`Select ${template.name}`}
              className="w-4 h-4 rounded border-slate-300 bg-white/90"
            />
          )}
          {template.isExclusive && (
            <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[9px] font-bold uppercase tracking-wide shadow-sm">
              Exclusive
            </span>
          )}
        </div>

        {onToggleFavorite && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite();
            }}
            className="absolute top-2 right-2 p-1 rounded-md bg-white/90 border border-slate-200 text-slate-600 hover:text-rose-600"
            title="Save to Favorites"
          >
            <Heart className={`w-3.5 h-3.5 ${favorite ? 'fill-rose-500 text-rose-500' : ''}`} />
          </button>
        )}
      </div>

      {/* Metadata & Actions */}
      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
        <div>
          <div className="text-xs font-semibold text-slate-900 truncate" title={template.name}>
            {template.name}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums truncate">
            {template.category} · {template.baseWidth}×{template.baseHeight}
            {template.deviceType ? ` · ${template.deviceType}` : ''}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 truncate">
            {template.styleTag || 'Standard'}
            {template.inspirationRef ? ` · ${template.inspirationRef}` : ''}
            {approved ? ' · Approved' : ''}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onCustomize}
            className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-white rounded-md whitespace-nowrap"
            style={{ backgroundColor: 'var(--brand-accent)' }}
          >
            <Sliders className="w-3 h-3" />
            Edit
          </button>
          <button
            type="button"
            onClick={onDuplicate}
            disabled={!canDuplicate}
            className={`inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded-md whitespace-nowrap ${
              canDuplicate
                ? 'text-slate-700 bg-slate-100 hover:bg-slate-200'
                : 'text-slate-400 bg-slate-100 opacity-60 cursor-not-allowed'
            }`}
            title={
              canDuplicate
                ? 'Duplicate safely without changing original'
                : 'কপি / ডুপ্লিকেট অ্যাডমিন দ্বারা লক করা'
            }
          >
            <Copy className="w-3 h-3" />
            Dup
          </button>
          {onSubmitApproval && (
            <button
              type="button"
              onClick={onSubmitApproval}
              className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 whitespace-nowrap"
              title="Submit duplicate for design approval"
            >
              <ShieldCheck className="w-3 h-3" />
              Approve
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const RecommendationPreviewPlaceholder: React.FC<{ label: string }> = ({ label }) => (
  <div className="h-full w-full flex items-center justify-center text-xs text-slate-500 gap-1.5">
    <Play className="w-3.5 h-3.5" />
    {label}
  </div>
);
