import {
  AlignmentMode,
  BrandProfile,
  CropRegion,
  DesignLayer,
  DesignTemplate,
  FitMode,
  ImageFilters,
  WatermarkSettings,
} from '../types/studio';

export interface RenderBox {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

export function getAlignmentFactor(alignment: AlignmentMode): { ax: number; ay: number } {
  switch (alignment) {
    case 'top-left':
      return { ax: 0, ay: 0 };
    case 'top':
      return { ax: 0.5, ay: 0 };
    case 'top-right':
      return { ax: 1, ay: 0 };
    case 'left':
      return { ax: 0, ay: 0.5 };
    case 'center':
      return { ax: 0.5, ay: 0.5 };
    case 'right':
      return { ax: 1, ay: 0.5 };
    case 'bottom-left':
      return { ax: 0, ay: 1 };
    case 'bottom':
      return { ax: 0.5, ay: 1 };
    case 'bottom-right':
      return { ax: 1, ay: 1 };
  }
}

export function computeRenderBox(
  srcW: number,
  srcH: number,
  destX: number,
  destY: number,
  destW: number,
  destH: number,
  fitMode: FitMode,
  alignment: AlignmentMode,
  padding: number,
  cropOverride?: CropRegion | null
): RenderBox {
  const pad = Math.max(0, Math.min(padding, Math.min(destW, destH) * 0.4));
  const innerX = destX + pad;
  const innerY = destY + pad;
  const innerW = Math.max(1, destW - pad * 2);
  const innerH = Math.max(1, destH - pad * 2);

  // Source region (from cropOverride if provided)
  const cropX = cropOverride ? Math.max(0, Math.min(1, cropOverride.x)) * srcW : 0;
  const cropY = cropOverride ? Math.max(0, Math.min(1, cropOverride.y)) * srcH : 0;
  const cropW = cropOverride
    ? Math.max(1, Math.min(srcW - cropX, cropOverride.width * srcW))
    : srcW;
  const cropH = cropOverride
    ? Math.max(1, Math.min(srcH - cropY, cropOverride.height * srcH))
    : srcH;

  const { ax, ay } = getAlignmentFactor(alignment);

  if (fitMode === 'stretch') {
    return {
      sx: cropX,
      sy: cropY,
      sw: cropW,
      sh: cropH,
      dx: innerX,
      dy: innerY,
      dw: innerW,
      dh: innerH,
    };
  }

  const srcRatio = cropW / cropH;
  const dstRatio = innerW / innerH;

  if (fitMode === 'crop-fill' || fitMode === 'center-crop') {
    const effectiveAx = fitMode === 'center-crop' ? 0.5 : ax;
    const effectiveAy = fitMode === 'center-crop' ? 0.5 : ay;

    let sw = cropW;
    let sh = cropH;
    let sx = cropX;
    let sy = cropY;

    if (srcRatio > dstRatio) {
      // Source wider -> crop width
      sw = cropH * dstRatio;
      sx = cropX + (cropW - sw) * effectiveAx;
    } else {
      // Source taller -> crop height
      sh = cropW / dstRatio;
      sy = cropY + (cropH - sh) * effectiveAy;
    }

    return {
      sx,
      sy,
      sw,
      sh,
      dx: innerX,
      dy: innerY,
      dw: innerW,
      dh: innerH,
    };
  }

  // 'fit-inside' or 'background-fill'
  let dw = innerW;
  let dh = innerH;
  if (srcRatio > dstRatio) {
    dh = innerW / srcRatio;
  } else {
    dw = innerH * srcRatio;
  }
  const dx = innerX + (innerW - dw) * ax;
  const dy = innerY + (innerH - dh) * ay;

  return {
    sx: cropX,
    sy: cropY,
    sw: cropW,
    sh: cropH,
    dx,
    dy,
    dw,
    dh,
  };
}

export function buildCssFilterString(filters?: ImageFilters | null): string {
  if (!filters) return 'none';
  const b = filters.brightness ?? 100;
  const c = filters.contrast ?? 100;
  const s = filters.saturation ?? 100;
  if (b === 100 && c === 100 && s === 100) return 'none';
  return `brightness(${b}%) contrast(${c}%) saturate(${s}%)`;
}

export function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.max(0, Math.min(r, Math.min(w, h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function drawVectorIcon(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  iconName: DesignLayer['iconName'],
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, Math.min(w, h) * 0.08);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const cx = x + w / 2;
  const cy = y + h / 2;
  const r = Math.min(w, h) * 0.42;

  if (iconName === 'check') {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.45, cy);
    ctx.lineTo(cx - r * 0.1, cy + r * 0.35);
    ctx.lineTo(cx + r * 0.48, cy - r * 0.32);
    ctx.stroke();
  } else if (iconName === 'shield') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r * 0.85, cy - r * 0.6);
    ctx.lineTo(cx + r * 0.85, cy + r * 0.1);
    ctx.quadraticCurveTo(cx + r * 0.7, cy + r * 0.75, cx, cy + r);
    ctx.quadraticCurveTo(cx - r * 0.7, cy + r * 0.75, cx - r * 0.85, cy + r * 0.1);
    ctx.lineTo(cx - r * 0.85, cy - r * 0.6);
    ctx.closePath();
    ctx.stroke();
  } else if (iconName === 'star' || iconName === 'award' || iconName === 'sparkles') {
    ctx.beginPath();
    const spikes = 5;
    const outer = r;
    const inner = r * 0.45;
    for (let i = 0; i < spikes * 2; i++) {
      const rad = i % 2 === 0 ? outer : inner;
      const angle = (Math.PI / spikes) * i - Math.PI / 2;
      const px = cx + Math.cos(angle) * rad;
      const py = cy + Math.sin(angle) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else if (iconName === 'leaf') {
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 0.85, r * 0.48, -Math.PI / 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.55, cy + r * 0.55);
    ctx.lineTo(cx + r * 0.5, cy - r * 0.5);
    ctx.stroke();
  } else {
    // tag / truck fallback clean badge
    ctx.beginPath();
    ctx.roundRect(cx - r * 0.8, cy - r * 0.55, r * 1.6, r * 1.1, r * 0.25);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawWatermarkLogo(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  logoBitmap: ImageBitmap | HTMLImageElement,
  canvasW: number,
  canvasH: number,
  watermark: WatermarkSettings
) {
  const logoRatio = logoBitmap.width / Math.max(1, logoBitmap.height);
  const targetW = canvasW * (watermark.scalePercent / 100);
  const targetH = targetW / logoRatio;
  const marginX = canvasW * (watermark.marginPercent / 100);
  const marginY = canvasH * (watermark.marginPercent / 100);

  let dx = marginX;
  let dy = marginY;
  switch (watermark.position) {
    case 'top-left':
      dx = marginX;
      dy = marginY;
      break;
    case 'top-right':
      dx = canvasW - targetW - marginX;
      dy = marginY;
      break;
    case 'bottom-left':
      dx = marginX;
      dy = canvasH - targetH - marginY;
      break;
    case 'bottom-right':
      dx = canvasW - targetW - marginX;
      dy = canvasH - targetH - marginY;
      break;
    case 'center':
      dx = (canvasW - targetW) / 2;
      dy = (canvasH - targetH) / 2;
      break;
  }

  ctx.save();
  ctx.globalAlpha = Math.max(0.05, Math.min(1, watermark.opacity));
  ctx.drawImage(logoBitmap, dx, dy, targetW, targetH);
  ctx.restore();
}

export interface ComposeSceneParams {
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  canvasW: number;
  canvasH: number;
  productBitmap: ImageBitmap | HTMLImageElement;
  logoBitmap: ImageBitmap | HTMLImageElement | null;
  bgImageBitmaps: Record<string, ImageBitmap | HTMLImageElement>;
  template: DesignTemplate | null;
  brand: BrandProfile;
  fitMode: FitMode;
  alignment: AlignmentMode;
  padding: number;
  backgroundFillColor: string;
  transparentBackground: boolean;
  cropOverride?: CropRegion | null;
  filters?: ImageFilters | null;
  textOverrides?: Record<string, string> | null;
  applyWatermark: boolean;
  protectProductCenterZone?: boolean;
}

export function composeStudioScene(params: ComposeSceneParams) {
  const {
    ctx,
    canvasW,
    canvasH,
    productBitmap,
    logoBitmap,
    bgImageBitmaps,
    template,
    brand,
    fitMode,
    alignment,
    padding,
    backgroundFillColor,
    transparentBackground,
    cropOverride,
    filters,
    textOverrides,
    applyWatermark,
    protectProductCenterZone,
  } = params;

  ctx.clearRect(0, 0, canvasW, canvasH);

  // Base background if no template or transparent disabled
  if (!transparentBackground) {
    ctx.fillStyle = backgroundFillColor || '#FFFFFF';
    ctx.fillRect(0, 0, canvasW, canvasH);
  }

  if (!template) {
    // Pure resize / crop / fit mode
    const box = computeRenderBox(
      productBitmap.width,
      productBitmap.height,
      0,
      0,
      canvasW,
      canvasH,
      fitMode,
      alignment,
      padding,
      cropOverride
    );
    ctx.save();
    ctx.filter = buildCssFilterString(filters);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      productBitmap,
      box.sx,
      box.sy,
      box.sw,
      box.sh,
      box.dx,
      box.dy,
      box.dw,
      box.dh
    );
    ctx.restore();

    if (applyWatermark && logoBitmap) {
      drawWatermarkLogo(ctx, logoBitmap, canvasW, canvasH, brand.watermark);
    }
    return;
  }

  // Render template layers in order
  const scaleRef = Math.min(canvasW, canvasH) / 1000;

  for (const layer of template.layers) {
    if (!layer.visible) continue;

    const lx = (layer.x / 100) * canvasW;
    const ly = (layer.y / 100) * canvasH;
    const lw = (layer.width / 100) * canvasW;
    const lh = (layer.height / 100) * canvasH;

    // Product center safe zone guard: skip non-product overlays overlapping the core central 38% product zone if enabled
    if (
      protectProductCenterZone &&
      layer.type !== 'background' &&
      layer.type !== 'product' &&
      layer.shapeKind !== 'frame'
    ) {
      const cx = layer.x + layer.width / 2;
      const cy = layer.y + layer.height / 2;
      if (cx > 30 && cx < 70 && cy > 30 && cy < 70 && layer.width < 65 && layer.height < 65) {
        continue;
      }
    }

    ctx.save();
    ctx.globalAlpha = layer.opacity ?? 1;

    if (layer.rotation) {
      const centerX = lx + lw / 2;
      const centerY = ly + lh / 2;
      ctx.translate(centerX, centerY);
      ctx.rotate((layer.rotation * Math.PI) / 180);
      ctx.translate(-centerX, -centerY);
    }

    if (layer.type === 'background') {
      if (transparentBackground && layer.fillColor === '#FFFFFF' && (!layer.patternKind || layer.patternKind === 'none')) {
        // Respect PNG transparency flag if user explicitly enabled transparent output
      } else if (layer.fillType === 'image' && layer.backgroundImageDataUrl && bgImageBitmaps[layer.id]) {
        const bgImg = bgImageBitmaps[layer.id];
        const bgBox = computeRenderBox(bgImg.width, bgImg.height, lx, ly, lw, lh, 'crop-fill', 'center', 0);
        ctx.drawImage(bgImg, bgBox.sx, bgBox.sy, bgBox.sw, bgBox.sh, bgBox.dx, bgBox.dy, bgBox.dw, bgBox.dh);
      } else if (layer.fillType === 'gradient') {
        const angle = ((layer.gradientAngle ?? 180) * Math.PI) / 180;
        const x1 = lx + lw / 2 - (Math.cos(angle) * lw) / 2;
        const y1 = ly + lh / 2 - (Math.sin(angle) * lh) / 2;
        const x2 = lx + lw / 2 + (Math.cos(angle) * lw) / 2;
        const y2 = ly + lh / 2 + (Math.sin(angle) * lh) / 2;
        const grad = ctx.createLinearGradient(x1, y1, x2, y2);
        grad.addColorStop(0, layer.gradientStart || '#FFFFFF');
        grad.addColorStop(1, layer.gradientEnd || '#E2E8F0');
        ctx.fillStyle = grad;
        ctx.fillRect(lx, ly, lw, lh);
      } else {
        ctx.fillStyle = layer.fillColor || '#FFFFFF';
        ctx.fillRect(lx, ly, lw, lh);
      }

      // Procedural studio pattern overlay (100% browser-native, zero external asset dependency)
      if (layer.patternKind && layer.patternKind !== 'none') {
        ctx.save();
        ctx.beginPath();
        ctx.rect(lx, ly, lw, lh);
        ctx.clip();
        ctx.globalAlpha = Math.max(0.03, Math.min(0.85, layer.patternOpacity ?? 0.14));
        const pColor = layer.patternColor || '#0F172A';
        ctx.fillStyle = pColor;
        ctx.strokeStyle = pColor;

        if (layer.patternKind === 'dots') {
          const step = Math.max(18, Math.round(Math.min(lw, lh) * 0.045));
          const rad = Math.max(1.5, step * 0.12);
          for (let py = ly + step / 2; py < ly + lh; py += step) {
            for (let px = lx + step / 2; px < lx + lw; px += step) {
              ctx.beginPath();
              ctx.arc(px, py, rad, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        } else if (layer.patternKind === 'grid') {
          const step = Math.max(24, Math.round(Math.min(lw, lh) * 0.07));
          ctx.lineWidth = Math.max(1, scaleRef * 1.5);
          ctx.beginPath();
          for (let px = lx; px <= lx + lw; px += step) {
            ctx.moveTo(px, ly);
            ctx.lineTo(px, ly + lh);
          }
          for (let py = ly; py <= ly + lh; py += step) {
            ctx.moveTo(lx, py);
            ctx.lineTo(lx + lw, py);
          }
          ctx.stroke();
        } else if (layer.patternKind === 'diagonal') {
          const step = Math.max(22, Math.round(Math.min(lw, lh) * 0.06));
          ctx.lineWidth = Math.max(2, step * 0.25);
          ctx.beginPath();
          for (let d = -lh; d < lw + lh; d += step) {
            ctx.moveTo(lx + d, ly);
            ctx.lineTo(lx + d - lh * 0.6, ly + lh);
          }
          ctx.stroke();
        } else if (layer.patternKind === 'waves') {
          const rows = 5;
          ctx.lineWidth = Math.max(2, scaleRef * 3);
          for (let r = 0; r < rows; r++) {
            const baseY = ly + (lh * (r + 1)) / (rows + 1);
            ctx.beginPath();
            ctx.moveTo(lx, baseY);
            ctx.bezierCurveTo(
              lx + lw * 0.3,
              baseY - lh * 0.12,
              lx + lw * 0.7,
              baseY + lh * 0.12,
              lx + lw,
              baseY
            );
            ctx.stroke();
          }
        } else if (layer.patternKind === 'radial-glow' || layer.patternKind === 'spotlight') {
          const cx = layer.patternKind === 'spotlight' ? lx + lw * 0.72 : lx + lw * 0.5;
          const cy = layer.patternKind === 'spotlight' ? ly + lh * 0.45 : ly + lh * 0.5;
          const rad = Math.max(lw, lh) * 0.58;
          const rGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
          rGrad.addColorStop(0, pColor);
          rGrad.addColorStop(1, 'transparent');
          ctx.fillStyle = rGrad;
          ctx.fillRect(lx, ly, lw, lh);
        } else if (layer.patternKind === 'arch') {
          ctx.beginPath();
          ctx.arc(lx + lw * 0.78, ly + lh * 0.52, Math.min(lw, lh) * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (layer.overlayColor && (layer.overlayOpacity ?? 0) > 0) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(0.9, layer.overlayOpacity ?? 0.2));
        ctx.fillStyle = layer.overlayColor;
        ctx.fillRect(lx, ly, lw, lh);
        ctx.restore();
      }
    } else if (layer.type === 'product') {
      const box = computeRenderBox(
        productBitmap.width,
        productBitmap.height,
        lx,
        ly,
        lw,
        lh,
        fitMode,
        alignment,
        padding + (layer.productPadding ?? 0),
        cropOverride
      );

      if (layer.productShadow) {
        ctx.shadowColor = 'rgba(15, 23, 42, 0.24)';
        ctx.shadowBlur = Math.max(8, 26 * scaleRef);
        ctx.shadowOffsetY = Math.max(4, 12 * scaleRef);
      }
      if (layer.flipX || layer.flipY) {
        const cx = box.dx + box.dw / 2;
        const cy = box.dy + box.dh / 2;
        ctx.translate(cx, cy);
        ctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);
        ctx.translate(-cx, -cy);
      }

      if (layer.productBorderRadius && layer.productBorderRadius > 0) {
        drawRoundedRectPath(ctx, box.dx, box.dy, box.dw, box.dh, layer.productBorderRadius * scaleRef);
        ctx.clip();
      }
      ctx.filter = buildCssFilterString(filters);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality =
        Math.max(box.dw, box.dh) >= 1500 || (filters?.sharpness ?? 0) > 0 ? 'high' : 'medium';
      ctx.drawImage(
        productBitmap,
        box.sx,
        box.sy,
        box.sw,
        box.sh,
        box.dx,
        box.dy,
        box.dw,
        box.dh
      );

      // Client-side white/light backdrop removal helper (no external paid API)
      if ((layer.removeWhiteBgThreshold ?? 0) > 0 && typeof OffscreenCanvas !== 'undefined') {
        try {
          const tmpW = Math.max(1, Math.round(box.dw));
          const tmpH = Math.max(1, Math.round(box.dh));
          if (tmpW * tmpH <= 2200 * 2200) {
            const imgData = ctx.getImageData(box.dx, box.dy, tmpW, tmpH);
            const data = imgData.data;
            const minVal = 255 - Math.min(90, Math.max(8, layer.removeWhiteBgThreshold ?? 28));
            for (let p = 0; p < data.length; p += 4) {
              if (data[p] >= minVal && data[p + 1] >= minVal && data[p + 2] >= minVal) {
                data[p + 3] = 0;
              }
            }
            ctx.putImageData(imgData, box.dx, box.dy);
          }
        } catch {
          // Ignore tainted/security edge cases safely
        }
      }
    } else if (layer.type === 'shape') {
      const r = (layer.borderRadius ?? 0) * scaleRef;
      if (layer.shadowBlur && layer.shadowBlur > 0) {
        ctx.shadowBlur = layer.shadowBlur * scaleRef;
        ctx.shadowColor = layer.shadowColor || 'rgba(15,23,42,0.18)';
        ctx.shadowOffsetY = (layer.shadowOffsetY ?? 6) * scaleRef;
      }
      if (layer.shapeKind === 'circle') {
        ctx.beginPath();
        ctx.ellipse(lx + lw / 2, ly + lh / 2, lw / 2, lh / 2, 0, 0, Math.PI * 2);
      } else {
        drawRoundedRectPath(ctx, lx, ly, lw, lh, r);
      }

      if (layer.shapeKind !== 'frame' && layer.fillColor) {
        ctx.fillStyle = layer.fillColor;
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      if (layer.strokeColor && (layer.strokeWidth ?? 0) > 0) {
        ctx.strokeStyle = layer.strokeColor;
        ctx.lineWidth = (layer.strokeWidth ?? 2) * scaleRef;
        ctx.stroke();
      }
    } else if (layer.type === 'text') {
      const rawText = (textOverrides && textOverrides[layer.id]) || layer.text || '';
      const baseFontSize = Math.max(10, (layer.fontSize ?? 28) * scaleRef);
      const fontWeight = layer.fontWeight || '600';
      const fontFamily = layer.fontFamily || brand.fontFamily || 'Plus Jakarta Sans, sans-serif';
      ctx.fillStyle = layer.textColor || '#0F172A';
      ctx.textBaseline = 'top';
      const align = layer.textAlign || 'left';
      ctx.textAlign = align;
      if (layer.shadowBlur && layer.shadowBlur > 0) {
        ctx.shadowBlur = layer.shadowBlur * scaleRef;
        ctx.shadowColor = layer.shadowColor || 'rgba(15,23,42,0.35)';
      }

      const anchorX = align === 'center' ? lx + lw / 2 : align === 'right' ? lx + lw : lx;
      const lineRatio = layer.lineHeight ?? 1.25;
      const minFontSize = Math.max(10, baseFontSize * 0.65);

      const computeLines = (fs: number): string[] => {
        ctx.font = `${fontWeight} ${fs}px "${fontFamily}", "Noto Sans Bengali", sans-serif`;
        const out: string[] = [];
        const paragraphs = rawText.split(/\r?\n/);
        for (const para of paragraphs) {
          const words = para.split(/\s+/).filter(Boolean);
          if (words.length === 0) {
            out.push('');
            continue;
          }
          let current = '';
          for (const word of words) {
            const test = current ? `${current} ${word}` : word;
            if (ctx.measureText(test).width > lw && current) {
              out.push(current);
              current = word;
            } else {
              current = test;
            }
          }
          if (current) out.push(current);
        }
        return out;
      };

      let fontSize = baseFontSize;
      let lines = computeLines(fontSize);
      while (fontSize > minFontSize && lh > 0 && lines.length * fontSize * lineRatio > lh * 1.05) {
        fontSize = Math.max(minFontSize, fontSize * 0.9);
        lines = computeLines(fontSize);
      }

      const lineHeight = fontSize * lineRatio;
      ctx.font = `${fontWeight} ${fontSize}px "${fontFamily}", "Noto Sans Bengali", sans-serif`;
      lines.forEach((line, idx) => {
        ctx.fillText(line, anchorX, ly + idx * lineHeight, lw);
      });
    } else if (layer.type === 'icon') {
      drawVectorIcon(
        ctx,
        layer.iconName || 'check',
        lx,
        ly,
        lw,
        lh,
        layer.iconColor || brand.accentColor || '#1D4ED8'
      );
    } else if (layer.type === 'logo') {
      if (logoBitmap) {
        const box = computeRenderBox(
          logoBitmap.width,
          logoBitmap.height,
          lx,
          ly,
          lw,
          lh,
          'fit-inside',
          'center',
          0
        );
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(logoBitmap, box.dx, box.dy, box.dw, box.dh);
      }
    }

    ctx.restore();
  }

  if (applyWatermark && logoBitmap) {
    drawWatermarkLogo(ctx, logoBitmap, canvasW, canvasH, brand.watermark);
  }
}
