import React, { useEffect, useRef, useState } from 'react';
import { X, RotateCcw, Check } from 'lucide-react';
import { CropRegion, StudioImageItem } from '../types/studio';
import { getOriginalBlob } from '../utils/storage';
import { parseRatioString } from '../utils/imageHelpers';

interface CropEditorModalProps {
  item: StudioImageItem;
  targetRatioStr: string;
  onClose: () => void;
  onSaveCrop: (id: string, crop: CropRegion | null) => void;
}

type DragMode = 'move' | 'nw' | 'ne' | 'sw' | 'se' | null;

export const CropEditorModal: React.FC<CropEditorModalProps> = ({
  item,
  targetRatioStr,
  onClose,
  onSaveCrop,
}) => {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [crop, setCrop] = useState<CropRegion>(
    item.cropOverride || { x: 0.05, y: 0.05, width: 0.9, height: 0.9 }
  );
  const [lockRatio, setLockRatio] = useState<boolean>(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    mode: DragMode;
    startX: number;
    startY: number;
    startCrop: CropRegion;
  } | null>(null);

  useEffect(() => {
    let url: string | null = null;
    getOriginalBlob(item.id).then((blob) => {
      if (blob) {
        url = URL.createObjectURL(blob);
        setImageUrl(url);
      } else {
        setImageUrl(item.thumbUrl);
      }
    });
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [item.id, item.thumbUrl]);

  const targetRatio = parseRatioString(targetRatioStr);

  const startDrag = (e: React.PointerEvent, mode: DragMode) => {
    e.stopPropagation();
    e.preventDefault();
    dragRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      startCrop: { ...crop },
    };
  };

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const dx = (e.clientX - dragRef.current.startX) / rect.width;
      const dy = (e.clientY - dragRef.current.startY) / rect.height;
      const sc = dragRef.current.startCrop;
      const minSize = 0.08;

      if (dragRef.current.mode === 'move') {
        const nx = Math.max(0, Math.min(1 - sc.width, sc.x + dx));
        const ny = Math.max(0, Math.min(1 - sc.height, sc.y + dy));
        setCrop({ ...sc, x: nx, y: ny });
        return;
      }

      let nx = sc.x;
      let ny = sc.y;
      let nw = sc.width;
      let nh = sc.height;

      if (dragRef.current.mode === 'se') {
        nw = Math.max(minSize, Math.min(1 - sc.x, sc.width + dx));
        nh = Math.max(minSize, Math.min(1 - sc.y, sc.height + dy));
      } else if (dragRef.current.mode === 'nw') {
        const maxDx = sc.width - minSize;
        const maxDy = sc.height - minSize;
        const cdx = Math.max(-sc.x, Math.min(maxDx, dx));
        const cdy = Math.max(-sc.y, Math.min(maxDy, dy));
        nx = sc.x + cdx;
        ny = sc.y + cdy;
        nw = sc.width - cdx;
        nh = sc.height - cdy;
      } else if (dragRef.current.mode === 'ne') {
        const maxDy = sc.height - minSize;
        const cdy = Math.max(-sc.y, Math.min(maxDy, dy));
        ny = sc.y + cdy;
        nh = sc.height - cdy;
        nw = Math.max(minSize, Math.min(1 - sc.x, sc.width + dx));
      } else if (dragRef.current.mode === 'sw') {
        const maxDx = sc.width - minSize;
        const cdx = Math.max(-sc.x, Math.min(maxDx, dx));
        nx = sc.x + cdx;
        nw = sc.width - cdx;
        nh = Math.max(minSize, Math.min(1 - sc.y, sc.height + dy));
      }

      if (lockRatio && targetRatio && item.width > 0 && item.height > 0) {
        const imgAspect = item.width / item.height;
        const desiredNormalizedRatio = targetRatio / imgAspect;
        nh = nw / desiredNormalizedRatio;
        if (ny + nh > 1) {
          nh = 1 - ny;
          nw = nh * desiredNormalizedRatio;
        }
        if (nx + nw > 1) {
          nw = 1 - nx;
          nh = nw / desiredNormalizedRatio;
        }
      }

      setCrop({
        x: Math.max(0, Math.min(1 - minSize, nx)),
        y: Math.max(0, Math.min(1 - minSize, ny)),
        width: Math.max(minSize, Math.min(1, nw)),
        height: Math.max(minSize, Math.min(1, nh)),
      });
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
  }, [lockRatio, targetRatio, item.width, item.height]);

  const pixelW = Math.round(crop.width * item.width);
  const pixelH = Math.round(crop.height * item.height);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
      <div className="w-full max-w-4xl bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Visual Crop Editor — {item.fileName}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Source: {item.width} × {item.height} px · Selected Crop: {pixelW} × {pixelH} px
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            aria-label="Close crop editor"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-auto bg-slate-100 p-6 flex items-center justify-center">
          <div
            ref={containerRef}
            className="relative inline-block select-none bg-checkerboard border border-slate-300"
            style={{
              aspectRatio: `${item.width} / ${item.height}`,
              maxHeight: '58vh',
              maxWidth: '100%',
            }}
          >
            {imageUrl && (
              <img
                src={imageUrl}
                alt={item.fileName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain pointer-events-none block"
                draggable={false}
              />
            )}

            {/* Darkened outer mask using 4 panels */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: 'rgba(15, 23, 42, 0.55)',
                clipPath: `polygon(0% 0%, 0% 100%, ${crop.x * 100}% 100%, ${
                  crop.x * 100
                }% ${crop.y * 100}%, ${(crop.x + crop.width) * 100}% ${
                  crop.y * 100
                }%, ${(crop.x + crop.width) * 100}% ${(crop.y + crop.height) * 100}%, ${
                  crop.x * 100
                }% ${(crop.y + crop.height) * 100}%, ${crop.x * 100}% 100%, 100% 100%, 100% 0%)`,
              }}
            />

            {/* Draggable Crop Box */}
            <div
              onPointerDown={(e) => startDrag(e, 'move')}
              className="absolute border-2 border-white cursor-move shadow-sm"
              style={{
                left: `${crop.x * 100}%`,
                top: `${crop.y * 100}%`,
                width: `${crop.width * 100}%`,
                height: `${crop.height * 100}%`,
              }}
            >
              {/* Rule-of-thirds grid */}
              <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none">
                {Array.from({ length: 9 }).map((_, idx) => (
                  <div key={idx} className="border border-white/25" />
                ))}
              </div>

              {/* 4 Corner Handles */}
              <div
                onPointerDown={(e) => startDrag(e, 'nw')}
                className="absolute -top-2 -left-2 w-4 h-4 bg-white border-2 border-slate-900 rounded-sm cursor-nwse-resize"
              />
              <div
                onPointerDown={(e) => startDrag(e, 'ne')}
                className="absolute -top-2 -right-2 w-4 h-4 bg-white border-2 border-slate-900 rounded-sm cursor-nesw-resize"
              />
              <div
                onPointerDown={(e) => startDrag(e, 'sw')}
                className="absolute -bottom-2 -left-2 w-4 h-4 bg-white border-2 border-slate-900 rounded-sm cursor-nesw-resize"
              />
              <div
                onPointerDown={(e) => startDrag(e, 'se')}
                className="absolute -bottom-2 -right-2 w-4 h-4 bg-white border-2 border-slate-900 rounded-sm cursor-nwse-resize"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-t border-slate-200 bg-white">
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={lockRatio}
                onChange={(e) => setLockRatio(e.target.checked)}
                className="rounded border-slate-300"
              />
              Lock to Target Ratio ({targetRatioStr})
            </label>
            <button
              onClick={() => setCrop({ x: 0, y: 0, width: 1, height: 1 })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Full Frame
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onSaveCrop(item.id, null);
                onClose();
              }}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg"
            >
              Clear Override
            </button>
            <button
              onClick={() => {
                onSaveCrop(item.id, crop);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white rounded-lg"
              style={{ backgroundColor: 'var(--brand-accent)' }}
            >
              <Check className="w-3.5 h-3.5" />
              Save Crop Boundary
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
