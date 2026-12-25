'use client';

import React from 'react';
import {
  CUTOUT_SVG_PATHS,
  detectPhotoGridCount,
  getProductCollageLayout,
  getProductPhotoOverlaySpec,
  isClockItem,
  isFlatFrameCategory,
  isPhotoCustomizableProduct,
  ProductPhotoOverlaySpec,
} from '@/lib/photo-utils';
import {
  NormalizedSlot,
  UniversalTemplate,
  getShapeSvgPath,
} from '@/lib/personalization-schema';
import { useCatalog } from '@/context/CatalogContext';
import { useCartSafe } from '@/context/CartContext';
import { ClockPhotoDialPreview } from './ClockPhotoDialPreview';

export const PRODUCT_HEART_SVG_PATH =
  'M50 92 C47 90 6 63 6 33 C6 16 19 6 33 6 C42 6 48 11 50 17 C52 11 58 6 67 6 C81 6 94 16 94 33 C94 63 53 90 50 92 Z';

export function getOverlaySurfaceOverlayStyle(
  surfaceStyle: ProductPhotoOverlaySpec['surfaceStyle']
): React.CSSProperties {
  if (surfaceStyle === 'mug') {
    return {
      background:
        'linear-gradient(90deg, rgba(0,0,0,0.22) 0%, rgba(255,255,255,0.28) 26%, rgba(255,255,255,0) 50%, rgba(0,0,0,0.2) 100%)',
      boxShadow: 'inset 0 2px 6px rgba(255,255,255,0.35), inset 0 -4px 10px rgba(0,0,0,0.22)',
    };
  }
  if (surfaceStyle === 'phone') {
    return {
      background:
        'linear-gradient(135deg, rgba(255,255,255,0.24) 0%, rgba(255,255,255,0.03) 38%, rgba(255,255,255,0) 65%)',
      boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.45)',
    };
  }
  if (surfaceStyle === 'album') {
    return {
      background:
        'linear-gradient(90deg, rgba(0,0,0,0.2) 0%, rgba(255,255,255,0.12) 7%, rgba(0,0,0,0.03) 14%, rgba(255,255,255,0.08) 45%, rgba(255,255,255,0) 80%)',
      boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.3)',
    };
  }
  return {
    background:
      'linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 36%, rgba(255,255,255,0) 68%)',
    boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.45)',
  };
}

export interface FittedSlotImgProps {
  src: string;
  alt: string;
  zoom: number;
  pan: { x: number; y: number };
  slotRatio: number;
  fitMode?: 'cover' | 'contain';
  loading?: 'lazy' | 'eager';
  isPanning?: boolean;
}

/**
 * Sizes customer photo using natural aspect ratio against slot box
 * and clamps pan strictly inside cover bleed so dragging/zooming never creates flat gap strips.
 */
export const FittedSlotImg: React.FC<FittedSlotImgProps> = ({
  src,
  alt,
  zoom,
  pan,
  slotRatio,
  fitMode = 'cover',
  loading = 'lazy',
  isPanning = false,
}) => {
  const [natRatio, setNatRatio] = React.useState<number | null>(null);
  const imgRef = React.useRef<HTMLImageElement | null>(null);

  React.useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0 && el.naturalHeight > 0) {
      setNatRatio(el.naturalWidth / el.naturalHeight);
    } else {
      setNatRatio(null);
    }
  }, [src]);

  const safeBoxRatio = Math.max(0.15, Math.min(6, slotRatio || 1));
  const effNatRatio = natRatio && natRatio > 0 ? natRatio : safeBoxRatio;
  const isContain = fitMode === 'contain';
  const clampedScale = isContain ? Math.max(0.65, Math.min(3, zoom || 1)) : Math.max(1, Math.min(3, zoom || 1));

  let baseWPct = 100;
  let baseHPct = 100;
  if (isContain) {
    if (effNatRatio >= safeBoxRatio) {
      baseWPct = 100;
      baseHPct = (safeBoxRatio / effNatRatio) * 100;
    } else {
      baseHPct = 100;
      baseWPct = (effNatRatio / safeBoxRatio) * 100;
    }
  } else if (effNatRatio >= safeBoxRatio) {
    baseHPct = 100;
    baseWPct = (effNatRatio / safeBoxRatio) * 100;
  } else {
    baseWPct = 100;
    baseHPct = (safeBoxRatio / effNatRatio) * 100;
  }

  const maxShiftImgPctX = isContain ? 25 : Math.max(0, 50 * (clampedScale - 100 / Math.max(100, baseWPct)));
  const maxShiftImgPctY = isContain ? 25 : Math.max(0, 50 * (clampedScale - 100 / Math.max(100, baseHPct)));

  const rawShiftX = ((pan?.x || 0) / 45) * (isContain ? 25 : maxShiftImgPctX);
  const rawShiftY = ((pan?.y || 0) / 45) * (isContain ? 25 : maxShiftImgPctY);
  const shiftX = Math.max(-maxShiftImgPctX, Math.min(maxShiftImgPctX, rawShiftX));
  const shiftY = Math.max(-maxShiftImgPctY, Math.min(maxShiftImgPctY, rawShiftY));

  return (
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      className="hsc-slot-photo-img"
      loading={loading}
      draggable={false}
      onLoad={(e) => {
        const el = e.currentTarget;
        if (el.naturalWidth > 0 && el.naturalHeight > 0) {
          setNatRatio(el.naturalWidth / el.naturalHeight);
        }
      }}
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        width: `${baseWPct.toFixed(3)}%`,
        height: `${baseHPct.toFixed(3)}%`,
        maxWidth: 'none',
        maxHeight: 'none',
        display: 'block',
        transformOrigin: 'center center',
        transform: `translate(calc(-50% + ${shiftX.toFixed(3)}%), calc(-50% + ${shiftY.toFixed(3)}%)) scale(${clampedScale})`,
        transition: isPanning ? 'none' : 'transform 0.14s ease-out',
        userSelect: 'none',
      }}
    />
  );
};

/**
 * Solves an 8x8 linear system to map an element-local rectangle (0,0)-(srcW,srcH)
 * onto an arbitrary 4-corner quad [tlX, tlY, trX, trY, brX, brY, blX, blY] in stage pixels.
 */
function solvePerspectiveMatrix3d(
  srcW: number,
  srcH: number,
  dst: [number, number, number, number, number, number, number, number]
): string | undefined {
  if (srcW < 4 || srcH < 4) return undefined;
  const src: Array<[number, number]> = [
    [0, 0],
    [srcW, 0],
    [srcW, srcH],
    [0, srcH],
  ];
  const d: Array<[number, number]> = [
    [dst[0], dst[1]],
    [dst[2], dst[3]],
    [dst[4], dst[5]],
    [dst[6], dst[7]],
  ];

  const A: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i];
    const [X, Y] = d[i];
    A.push([x, y, 1, 0, 0, 0, -x * X, -y * X, X]);
    A.push([0, 0, 0, x, y, 1, -x * Y, -y * Y, Y]);
  }

  for (let col = 0; col < 8; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(A[col][col]);
    for (let r = col + 1; r < 8; r++) {
      const v = Math.abs(A[r][col]);
      if (v > maxAbs) {
        maxAbs = v;
        pivotRow = r;
      }
    }
    if (maxAbs < 1e-9) return undefined;
    if (pivotRow !== col) {
      const tmp = A[col];
      A[col] = A[pivotRow];
      A[pivotRow] = tmp;
    }
    const diag = A[col][col];
    for (let j = col; j <= 8; j++) A[col][j] /= diag;
    for (let r = 0; r < 8; r++) {
      if (r === col) continue;
      const f = A[r][col];
      if (Math.abs(f) < 1e-12) continue;
      for (let j = col; j <= 8; j++) {
        A[r][j] -= f * A[col][j];
      }
    }
  }

  const h = A.map((row) => row[8]);
  if (h.some((v) => !Number.isFinite(v))) return undefined;
  return `matrix3d(${h[0].toFixed(6)}, ${h[3].toFixed(6)}, 0, ${h[6].toFixed(8)}, ${h[1].toFixed(6)}, ${h[4].toFixed(6)}, 0, ${h[7].toFixed(8)}, 0, 0, 1, 0, ${h[2].toFixed(3)}, ${h[5].toFixed(3)}, 0, 1)`;
}

export type FrameBorderPreset = 'none' | 'dual' | 'black' | 'white' | 'gold' | 'wood' | 'silver';

export interface MockupSlotStageProps {
  product: {
    id: string;
    title: string;
    category: string;
    image: string;
  };
  mockupImage?: string;
  decorationAssetUrl?: string;
  renderClockOverlay?: boolean;
  frameBorderStyle?: FrameBorderPreset;
  canvasWidth?: number;
  canvasHeight?: number;
  slots: NormalizedSlot[];
  photos: string[];
  zoom?: number;
  pan?: { x: number; y: number };
  imgClassName?: string;
  imgStyle?: React.CSSProperties;
  loading?: 'lazy' | 'eager';
  compact?: boolean;
  /** Optional interactive handlers for PDP per-slot pan/click */
  slotTransforms?: Array<{ zoom: number; pan: { x: number; y: number } }>;
  selectedSlotIdx?: number | null;
  panningSlotIdx?: number | null;
  onPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerMove?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerUp?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onWheel?: (e: React.WheelEvent<HTMLDivElement>) => void;
  onTouchStart?: (e: React.TouchEvent<HTMLDivElement>) => void;
  onTouchMove?: (e: React.TouchEvent<HTMLDivElement>) => void;
  onTouchEnd?: (e: React.TouchEvent<HTMLDivElement>) => void;
  onSlotClick?: (idx: number, e: React.MouseEvent<HTMLDivElement>) => void;
  onSlotPointerDown?: (idx: number, e: React.PointerEvent<HTMLDivElement>) => void;
  onSlotPointerMove?: (idx: number, e: React.PointerEvent<HTMLDivElement>) => void;
  onSlotPointerUp?: (idx: number, e: React.PointerEvent<HTMLDivElement>) => void;
  onSlotChangeClick?: (idx: number, e: React.MouseEvent<HTMLButtonElement>) => void;
}

/**
 * Renders customer photo(s) strictly inside the detected UniversalTemplate slot coordinates
 * directly over product.image, preserving 100% of the product shape, border art, ring, ribbon, and background.
 */
export const MockupSlotStage: React.FC<MockupSlotStageProps> = ({
  product,
  mockupImage,
  decorationAssetUrl,
  renderClockOverlay = false,
  frameBorderStyle = 'none',
  canvasWidth = 1000,
  canvasHeight = 1000,
  slots,
  photos,
  zoom = 1,
  pan = { x: 0, y: 0 },
  imgClassName,
  imgStyle,
  loading = 'lazy',
  compact = true,
  slotTransforms,
  selectedSlotIdx = null,
  panningSlotIdx = null,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onWheel,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
  onSlotClick,
  onSlotPointerDown,
  onSlotPointerMove,
  onSlotPointerUp,
  onSlotChangeClick,
}) => {
  const reactUid = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const safeId = (product.id || 'item').replace(/[^a-zA-Z0-9_-]/g, '');
  const baseImage = mockupImage || product.image;
  const fallbackAspect = Math.max(0.1, canvasWidth) / Math.max(0.1, canvasHeight);
  const [natAspect, setNatAspect] = React.useState<number | null>(null);
  const baseImgRef = React.useRef<HTMLImageElement | null>(null);

  React.useEffect(() => {
    const el = baseImgRef.current;
    if (el && el.complete && el.naturalWidth > 0 && el.naturalHeight > 0) {
      setNatAspect(el.naturalWidth / el.naturalHeight);
    } else {
      setNatAspect(null);
    }
  }, [baseImage]);

  const canvasAspect = natAspect && natAspect > 0 ? natAspect : fallbackAspect;
  const frontSlots = slots.filter((s) => s.side !== 'back');
  const activeSlots = frontSlots.length > 0 ? frontSlots : slots;
  const hasQuad = activeSlots.some((s) => Array.isArray(s.perspectiveQuad) && s.perspectiveQuad.length === 8);
  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = React.useState<{ w: number; h: number }>({ w: 0, h: 0 });

  React.useEffect(() => {
    if (!hasQuad) return;
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      // Always use unscaled layout box (clientWidth/clientHeight), never getBoundingClientRect(),
      // so 3D corridor scale(0.52) / hover scale(1.06) never corrupts solvePerspectiveMatrix3d!
      const cw = el.clientWidth || el.offsetWidth;
      const ch = el.clientHeight || el.offsetHeight;
      if (cw > 4 && ch > 4) {
        setStageSize((prev) =>
          Math.abs(prev.w - cw) > 0.5 || Math.abs(prev.h - ch) > 0.5
            ? { w: cw, h: ch }
            : prev
        );
      }
    };
    update();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [hasQuad, canvasAspect]);

  return (
    <div
      className={`hsc-composite-wrap ${imgClassName || ''}`.trim()}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        containerType: 'size',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      <div
        ref={stageRef}
        onWheel={onWheel}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        style={{
          position: 'relative',
          width: `min(100cqw, calc(100cqh * ${canvasAspect}))`,
          aspectRatio: String(canvasAspect),
          height: 'auto',
          maxHeight: '100%',
          flexShrink: 0,
        }}
      >
        <img
          ref={baseImgRef}
          src={baseImage}
          alt={product.title}
          className="hsc-stage-base-img"
          loading={loading}
          draggable={false}
          referrerPolicy="no-referrer"
          onLoad={(e) => {
            const el = e.currentTarget;
            if (el.naturalWidth > 0 && el.naturalHeight > 0) {
              setNatAspect(el.naturalWidth / el.naturalHeight);
            }
          }}
          style={{
            ...imgStyle,
            width: '100%',
            height: '100%',
            objectFit: 'fill',
            display: 'block',
          }}
        />

        {(photos.length > 0 || (!compact && Boolean(onSlotClick) && activeSlots.length > 1)) &&
          activeSlots.map((slot, idx) => {
            const applyPerSlotBorder =
              activeSlots.length === 1 && Boolean(frameBorderStyle && frameBorderStyle !== 'none');
            const src =
              photos.length >= activeSlots.length
                ? photos[idx]
                : photos.length > 0
                ? photos[idx % photos.length]
                : '';
            const isSel = selectedSlotIdx === idx;
            if (!src && (compact || !onSlotClick)) return null;
            if (!src && !compact && onSlotClick) {
              const rot = slot.rotation || 0;
              return (
                <div
                  key={`empty-${slot.id || `${safeId}-s-${idx}`}`}
                  onClick={(e) => onSlotClick(idx, e)}
                  title={`Click to add photo #${idx + 1}`}
                  style={{
                    position: 'absolute',
                    top: `${slot.y * 100}%`,
                    left: `${slot.x * 100}%`,
                    width: `${slot.width * 100}%`,
                    height: `${slot.height * 100}%`,
                    transform: rot ? `rotate(${rot}deg)` : undefined,
                    transformOrigin: 'center center',
                    zIndex: slot.zIndex || idx + 2,
                    cursor: 'pointer',
                    border: isSel ? '2px dashed #b45309' : '1.5px dashed rgba(180,140,54,0.5)',
                    background: isSel ? 'rgba(254, 243, 199, 0.25)' : 'rgba(255,255,255,0.06)',
                    borderRadius: slot.shape === 'circle' || slot.shape === 'ellipse' ? '50%' : 6,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <span
                    style={{
                      padding: '2px 7px',
                      borderRadius: 999,
                      background: 'rgba(255,255,255,0.9)',
                      color: '#92400e',
                      fontSize: 9.5,
                      fontWeight: 800,
                      boxShadow: '0 2px 6px rgba(0,0,0,0.16)',
                    }}
                  >
                    + #{idx + 1}
                  </span>
                </div>
              );
            }

            const tf = slotTransforms?.[idx] || { zoom, pan };
            const isPanning = panningSlotIdx === idx;
            const isMultiInteractive = Boolean(onSlotPointerDown);
            const hasSingleDrag = !isMultiInteractive && Boolean(onPointerDown);

            const isCircle = slot.shape === 'circle' || slot.shape === 'ellipse';
            const isRect = slot.shape === 'rect';
            const isRounded = slot.shape === 'rounded' || slot.shape === 'square';
            const useSvgClip = !isCircle && !isRect && !isRounded;
            const svgPath = useSvgClip
              ? getShapeSvgPath(slot.shape, slot.svgMaskPath)
              : '';
            const clipId = `hsc-slot-${reactUid}-${safeId}-${idx}-${compact ? 'c' : 'f'}`;
            const rot = slot.rotation || 0;
            const quad =
              Array.isArray(slot.perspectiveQuad) && slot.perspectiveQuad.length === 8
                ? slot.perspectiveQuad
                : null;
            const refW = quad
              ? Math.max(
                  0.05,
                  (Math.hypot((quad[2] - quad[0]) * canvasAspect, quad[3] - quad[1]) +
                    Math.hypot((quad[4] - quad[6]) * canvasAspect, quad[5] - quad[7])) /
                    (2 * canvasAspect)
                )
              : slot.width || 0.3;
            const refH = quad
              ? Math.max(
                  0.05,
                  (Math.hypot((quad[6] - quad[0]) * canvasAspect, quad[7] - quad[1]) +
                    Math.hypot((quad[4] - quad[2]) * canvasAspect, quad[5] - quad[3])) /
                    2
                )
              : slot.height || 0.3;
            const matrix3d =
              quad && stageSize.w > 4 && stageSize.h > 4
                ? solvePerspectiveMatrix3d(refW * stageSize.w, refH * stageSize.h, [
                    quad[0] * stageSize.w,
                    quad[1] * stageSize.h,
                    quad[2] * stageSize.w,
                    quad[3] * stageSize.h,
                    quad[4] * stageSize.w,
                    quad[5] * stageSize.h,
                    quad[6] * stageSize.w,
                    quad[7] * stageSize.h,
                  ])
                : undefined;
            const slotAspect = Math.max(0.15, (refW * canvasAspect) / Math.max(0.05, refH));

            return (
              <div
                key={slot.id || `${safeId}-s-${idx}`}
                onClick={(e) => onSlotClick?.(idx, e)}
                onPointerDown={
                  isMultiInteractive
                    ? (e) => onSlotPointerDown?.(idx, e)
                    : hasSingleDrag
                    ? onPointerDown
                    : undefined
                }
                onPointerMove={
                  isMultiInteractive
                    ? (e) => onSlotPointerMove?.(idx, e)
                    : hasSingleDrag
                    ? onPointerMove
                    : undefined
                }
                onPointerUp={
                  isMultiInteractive
                    ? (e) => onSlotPointerUp?.(idx, e)
                    : hasSingleDrag
                    ? onPointerUp
                    : undefined
                }
                onPointerCancel={
                  isMultiInteractive
                    ? (e) => onSlotPointerUp?.(idx, e)
                    : hasSingleDrag
                    ? onPointerUp
                    : undefined
                }
                style={{
                  position: 'absolute',
                  top: matrix3d ? 0 : `${slot.y * 100}%`,
                  left: matrix3d ? 0 : `${slot.x * 100}%`,
                  width: matrix3d ? `${refW * 100}%` : `${slot.width * 100}%`,
                  height: matrix3d ? `${refH * 100}%` : `${slot.height * 100}%`,
                  transform: matrix3d ? matrix3d : rot ? `rotate(${rot}deg)` : undefined,
                  transformOrigin: matrix3d ? '0 0' : 'center center',
                  backfaceVisibility: matrix3d ? 'visible' : 'hidden',
                  outline: '1px solid transparent',
                  willChange: matrix3d || rot ? 'transform' : undefined,
                  // Hard boundary inside photo box; outer wrapper stays visible only when drawing 1-slot silhouette border.
                  overflow: applyPerSlotBorder ? 'visible' : 'hidden',
                  isolation: 'isolate',
                  contain: matrix3d || applyPerSlotBorder ? 'layout' : 'paint',
                  zIndex: slot.zIndex || idx + 2,
                  pointerEvents: isMultiInteractive || hasSingleDrag ? 'auto' : 'none',
                  cursor: isPanning
                    ? 'grabbing'
                    : isMultiInteractive || hasSingleDrag
                    ? 'grab'
                    : undefined,
                  touchAction: isMultiInteractive || hasSingleDrag ? 'none' : 'auto',
                  filter: !isRect ? 'drop-shadow(0 1.5px 4px rgba(0,0,0,0.18))' : undefined,
                }}
              >
                {useSvgClip && (
                  <svg
                    width="0"
                    height="0"
                    aria-hidden="true"
                    style={{ position: 'absolute', width: 0, height: 0, pointerEvents: 'none' }}
                  >
                    <defs>
                      <clipPath id={clipId} clipPathUnits="objectBoundingBox">
                        <path d={svgPath} transform="scale(0.01 0.01)" />
                      </clipPath>
                    </defs>
                  </svg>
                )}

                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    height: '100%',
                    overflow: 'hidden',
                    background: '#f5f5f4',
                  borderRadius: useSvgClip
                      ? undefined
                      : isCircle
                      ? '50%'
                      : isRect
                      ? '2px'
                      : `${slot.borderRadiusPct ?? 7}%`,
                    clipPath: useSvgClip ? `url(#${clipId})` : undefined,
                    border:
                      !useSvgClip && isSel && !compact
                        ? '2px solid #b45309'
                        : !useSvgClip && applyPerSlotBorder && frameBorderStyle === 'dual'
                        ? '3px solid #ffffff'
                        : !useSvgClip && applyPerSlotBorder && frameBorderStyle === 'black'
                        ? '4px solid #18181b'
                        : !useSvgClip && applyPerSlotBorder && frameBorderStyle === 'white'
                        ? '4px solid #ffffff'
                        : !useSvgClip && applyPerSlotBorder && frameBorderStyle === 'gold'
                        ? '4px solid #d4af37'
                        : !useSvgClip && applyPerSlotBorder && frameBorderStyle === 'wood'
                        ? '4px solid #6b4423'
                        : !useSvgClip && applyPerSlotBorder && frameBorderStyle === 'silver'
                        ? '4px solid #94a3b8'
                        : undefined,
                    outline:
                      !useSvgClip && applyPerSlotBorder && frameBorderStyle === 'dual'
                        ? '4px solid #111827'
                        : undefined,
                    boxShadow: !useSvgClip ? 'inset 0 0 0 1px rgba(255,255,255,0.28)' : undefined,
                  }}
                >
                  <FittedSlotImg
                    src={src}
                    alt={`${product.title} ${slot.label || `preview ${idx + 1}`}`}
                    zoom={tf.zoom}
                    pan={tf.pan}
                    slotRatio={slotAspect}
                    fitMode={slot.fitMode || 'cover'}
                    loading={loading}
                    isPanning={isPanning}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      pointerEvents: 'none',
                      background:
                        'linear-gradient(135deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0) 45%)',
                    }}
                  />
                  {useSvgClip && !applyPerSlotBorder && (
                    <svg
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                        pointerEvents: 'none',
                      }}
                    >
                      <path
                        d={svgPath}
                        fill="none"
                        stroke={isSel && !compact ? '#b45309' : 'rgba(255,255,255,0.52)'}
                        strokeWidth={isSel && !compact ? 2.8 : 1.6}
                        vectorEffect="non-scaling-stroke"
                      />
                    </svg>
                  )}
                </div>

                {useSvgClip && applyPerSlotBorder && (
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      overflow: 'visible',
                      pointerEvents: 'none',
                      zIndex: 5,
                    }}
                  >
                    {frameBorderStyle === 'dual' ? (
                      <>
                        <path
                          d={svgPath}
                          fill="none"
                          stroke="#111827"
                          strokeWidth={11}
                          strokeLinejoin="round"
                          vectorEffect="non-scaling-stroke"
                        />
                        <path
                          d={svgPath}
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth={4.5}
                          strokeLinejoin="round"
                          vectorEffect="non-scaling-stroke"
                        />
                      </>
                    ) : (
                      <path
                        d={svgPath}
                        fill="none"
                        stroke={
                          frameBorderStyle === 'black'
                            ? '#18181b'
                            : frameBorderStyle === 'white'
                            ? '#ffffff'
                            : frameBorderStyle === 'gold'
                            ? '#d4af37'
                            : frameBorderStyle === 'wood'
                            ? '#6b4423'
                            : '#94a3b8'
                        }
                        strokeWidth={7.5}
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    )}
                    {isSel && !compact && (
                      <path
                        d={svgPath}
                        fill="none"
                        stroke="#f59e0b"
                        strokeWidth={2}
                        strokeDasharray="4 3"
                        vectorEffect="non-scaling-stroke"
                      />
                    )}
                  </svg>
                )}

                {!compact && isSel && onSlotChangeClick && (
                  <button
                    type="button"
                    className="pdp-slot-replace-pill"
                    onClick={(e) => onSlotChangeClick(idx, e)}
                    style={{
                      position: 'absolute',
                      bottom: 4,
                      right: 4,
                      border: 'none',
                      borderRadius: 999,
                      background: 'rgba(255,255,255,0.92)',
                      color: '#78350f',
                      fontSize: 8.5,
                      fontWeight: 800,
                      padding: '2px 6px',
                      cursor: 'pointer',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                    }}
                  >
                    ↻ Replace #{idx + 1}
                  </button>
                )}
              </div>
            );
          })}

        {/* Whole-Frame Outer Border for Multi-Grid Collages (wraps full frame perimeter, never inner cell gaps!) */}
        {activeSlots.length >= 2 && frameBorderStyle && frameBorderStyle !== 'none' && !decorationAssetUrl && (() => {
          const minX = Math.max(0, Math.min(...activeSlots.map((s) => s.x)));
          const minY = Math.max(0, Math.min(...activeSlots.map((s) => s.y)));
          const maxX = Math.min(1, Math.max(...activeSlots.map((s) => s.x + (s.width || 0.2))));
          const maxY = Math.min(1, Math.max(...activeSlots.map((s) => s.y + (s.height || 0.2))));
          if (maxX <= minX || maxY <= minY) return null;
          const borderHex =
            frameBorderStyle === 'black' || frameBorderStyle === 'dual'
              ? '#18181b'
              : frameBorderStyle === 'white'
              ? '#ffffff'
              : frameBorderStyle === 'gold'
              ? '#d4af37'
              : frameBorderStyle === 'wood'
              ? '#6b4423'
              : '#94a3b8';
          return (
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: `${minX * 100}%`,
                top: `${minY * 100}%`,
                width: `${(maxX - minX) * 100}%`,
                height: `${(maxY - minY) * 100}%`,
                pointerEvents: 'none',
                zIndex: 35,
                boxSizing: 'border-box',
                borderRadius: 4,
                border: frameBorderStyle === 'dual' ? '4px solid #ffffff' : `5px solid ${borderHex}`,
                outline: frameBorderStyle === 'dual' ? '6px solid #18181b' : undefined,
                boxShadow:
                  frameBorderStyle === 'dual'
                    ? '0 10px 28px rgba(0,0,0,0.28)'
                    : '0 8px 24px rgba(0,0,0,0.22)',
              }}
            />
          );
        })()}

        {renderClockOverlay && photos.length > 0 && (
          <svg
            viewBox="0 0 100 100"
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
              zIndex: 42,
            }}
          >
            {Array.from({ length: 12 }, (_, hIdx) => {
              const num = hIdx === 0 ? 12 : hIdx;
              const rad = ((hIdx * 30) * Math.PI) / 180;
              const nx = 50 + 30.5 * Math.sin(rad);
              const ny = 50 - 30.5 * Math.cos(rad);
              return (
                <text
                  key={num}
                  x={nx}
                  y={ny}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#0f172a"
                  stroke="rgba(255,255,255,0.92)"
                  strokeWidth="1.2"
                  style={{ paintOrder: 'stroke', fontFamily: 'Inter, system-ui, sans-serif' }}
                  fontSize="5.4"
                  fontWeight="800"
                >
                  {num}
                </text>
              );
            })}

        {/* Whole-Frame Outer Border for Multi-Grid Collages (wraps full frame perimeter, never inner cell gaps!) */}
        {activeSlots.length >= 2 && frameBorderStyle && frameBorderStyle !== 'none' && !decorationAssetUrl && (() => {
          const minX = Math.max(0, Math.min(...activeSlots.map((s) => s.x)));
          const minY = Math.max(0, Math.min(...activeSlots.map((s) => s.y)));
          const maxX = Math.min(1, Math.max(...activeSlots.map((s) => s.x + (s.width || 0.2))));
          const maxY = Math.min(1, Math.max(...activeSlots.map((s) => s.y + (s.height || 0.2))));
          if (maxX <= minX || maxY <= minY) return null;
          const borderHex =
            frameBorderStyle === 'black' || frameBorderStyle === 'dual'
              ? '#18181b'
              : frameBorderStyle === 'white'
              ? '#ffffff'
              : frameBorderStyle === 'gold'
              ? '#d4af37'
              : frameBorderStyle === 'wood'
              ? '#6b4423'
              : '#94a3b8';
          return (
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: `${minX * 100}%`,
                top: `${minY * 100}%`,
                width: `${(maxX - minX) * 100}%`,
                height: `${(maxY - minY) * 100}%`,
                pointerEvents: 'none',
                zIndex: 35,
                boxSizing: 'border-box',
                borderRadius: 4,
                border: frameBorderStyle === 'dual' ? '4px solid #ffffff' : `5px solid ${borderHex}`,
                outline: frameBorderStyle === 'dual' ? '6px solid #18181b' : undefined,
                boxShadow:
                  frameBorderStyle === 'dual'
                    ? '0 10px 28px rgba(0,0,0,0.28)'
                    : '0 8px 24px rgba(0,0,0,0.22)',
              }}
            />
          );
        })()}
            <line x1="50" y1="50" x2="36" y2="41" stroke="rgba(255,255,255,0.88)" strokeWidth="2.8" strokeLinecap="round" />
            <line x1="50" y1="50" x2="36" y2="41" stroke="#111827" strokeWidth="1.7" strokeLinecap="round" />
            <line x1="50" y1="50" x2="67" y2="38" stroke="rgba(255,255,255,0.88)" strokeWidth="2.3" strokeLinecap="round" />
            <line x1="50" y1="50" x2="67" y2="38" stroke="#111827" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="50" y1="54" x2="50" y2="25" stroke="#b45309" strokeWidth="0.65" strokeLinecap="round" />
            <circle cx="50" cy="50" r="2.2" fill="#111827" stroke="#f59e0b" strokeWidth="0.7" />
          </svg>
        )}

        {decorationAssetUrl && (
          <img
            src={decorationAssetUrl}
            alt=""
            draggable={false}
            referrerPolicy="no-referrer"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'fill',
              pointerEvents: 'none',
              zIndex: 40,
            }}
          />
        )}
      </div>
    </div>
  );
};

interface ProductCustomPreviewProps {
  product: {
    id: string;
    title: string;
    category: string;
    categoryName?: string;
    image: string;
  };
  template?: UniversalTemplate | null;
  customPhoto?: string | null;
  customPhotos?: string[];
  photoZoom?: number;
  photoPan?: { x: number; y: number };
  slotTransforms?: Array<{ zoom: number; pan: { x: number; y: number } }>;
  ignoreGlobalOverrides?: boolean;
  imgClassName?: string;
  imgStyle?: React.CSSProperties;
  loading?: 'lazy' | 'eager';
}

export const ProductCustomPreview: React.FC<ProductCustomPreviewProps> = ({
  product,
  template: templateProp,
  customPhoto,
  customPhotos,
  photoZoom = 1,
  photoPan = { x: 0, y: 0 },
  slotTransforms,
  ignoreGlobalOverrides = false,
  imgClassName,
  imgStyle,
  loading = 'lazy',
}) => {
  const overlayUid = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const { getTemplateForProduct } = useCatalog();
  const cartCtx = useCartSafe();
  const resolvedTemplate = React.useMemo(
    () =>
      templateProp ||
      getTemplateForProduct({
        ...product,
        categoryName: product.categoryName || product.category,
        price: 0,
        originalPrice: 0,
        badge: '',
        rating: 5,
        reviews: 0,
        specs: '',
        description: '',
      }),
    [templateProp, getTemplateForProduct, product]
  );

  const productOverrides = !ignoreGlobalOverrides
    ? cartCtx?.productSlotOverrides?.[product.id]
    : undefined;

  const baseMasterPhotos =
    customPhotos && customPhotos.length > 0
      ? customPhotos.filter(Boolean)
      : customPhoto
      ? [customPhoto]
      : [];

  const templateSlotCount = Math.max(1, resolvedTemplate?.slots?.length || 1);
  const { effectivePhotos, effectiveSlotTransforms } = React.useMemo(() => {
    if (!productOverrides || Object.keys(productOverrides).length === 0) {
      return {
        effectivePhotos: baseMasterPhotos,
        effectiveSlotTransforms: slotTransforms,
      };
    }
    const maxOvIdx = Object.keys(productOverrides).reduce((m, k) => Math.max(m, Number(k) || 0), 0);
    const total = Math.max(templateSlotCount, baseMasterPhotos.length, maxOvIdx + 1);
    const photosOut: string[] = [];
    const tfOut: Array<{ zoom: number; pan: { x: number; y: number } }> = [];
    for (let i = 0; i < total; i++) {
      const ov = productOverrides[i];
      if (ov && ov.src) {
        photosOut.push(ov.src);
        tfOut.push({ zoom: ov.zoom || 1, pan: ov.pan || { x: 0, y: 0 } });
      } else if (ov && ov.empty) {
        photosOut.push('');
        tfOut.push({ zoom: 1, pan: { x: 0, y: 0 } });
      } else if (baseMasterPhotos.length > 0) {
        photosOut.push(baseMasterPhotos[i % baseMasterPhotos.length]);
        tfOut.push(slotTransforms?.[i] || { zoom: photoZoom, pan: photoPan });
      } else {
        photosOut.push('');
        tfOut.push({ zoom: 1, pan: { x: 0, y: 0 } });
      }
    }
    return { effectivePhotos: photosOut, effectiveSlotTransforms: tfOut };
  }, [productOverrides, baseMasterPhotos, templateSlotCount, slotTransforms, photoZoom, photoPan]);

  const hasAnyEffectivePhoto = effectivePhotos.some(Boolean);

  const isClock = isClockItem(product.category, product.title);
  const canCustom =
    resolvedTemplate?.capabilities.supportsPhotos ??
    isPhotoCustomizableProduct(product.category, product.title);

  if (!canCustom || !hasAnyEffectivePhoto) {
    return (
      <img
        src={product.image}
        alt={product.title}
        className={imgClassName}
        loading={loading}
        referrerPolicy="no-referrer"
        style={imgStyle}
      />
    );
  }

  // Dial wall clocks use ClockPhotoDialPreview unless flagged as a graphic card clock (`backdropMode === 'mockup'`)
  if (isClock && resolvedTemplate?.backdropMode !== 'mockup') {
    return (
      <ClockPhotoDialPreview
        titleOrId={`${product.id} ${product.title}`}
        photoSrc={effectivePhotos[0]}
        photos={effectivePhotos}
        zoom={photoZoom}
        pan={photoPan}
        compact
      />
    );
  }

  // Mockup-mode products (gift items, fridge magnets, keychains, luggage tags, photobooks, stands, shaped & grid wall acrylics):
  // Always keep product.image intact and fit uploaded photo(s) cleanly inside UniversalTemplate slot(s)!
  if (
    resolvedTemplate &&
    resolvedTemplate.slots.length > 0 &&
    (resolvedTemplate.backdropMode === 'mockup' || !isFlatFrameCategory(product.category, product.title))
  ) {
    return (
      <MockupSlotStage
        product={product}
        mockupImage={resolvedTemplate.mockupAssetUrl || product.image}
        decorationAssetUrl={resolvedTemplate.decorationAssetUrl}
        renderClockOverlay={resolvedTemplate.renderClockOverlay}
        canvasWidth={resolvedTemplate.canvasWidth}
        canvasHeight={resolvedTemplate.canvasHeight}
        slots={resolvedTemplate.slots}
        photos={effectivePhotos}
        zoom={photoZoom}
        pan={photoPan}
        slotTransforms={effectiveSlotTransforms}
        imgClassName={imgClassName}
        imgStyle={imgStyle}
        loading={loading}
        compact
      />
    );
  }

  // Flat wall frames / grid collages (`studio-frame`)
  const slotCount = detectPhotoGridCount(product.title, product.category);
  const spec = getProductPhotoOverlaySpec(product.category, product.title);

  if (spec.useOverlay) {
    const safeId = (product.id || 'item').replace(/[^a-zA-Z0-9_-]/g, '');
    const cutoutClipId = `hsc-card-cut-${overlayUid}-${safeId}`;
    const useSvgCutout =
      slotCount <= 1 &&
      (spec.svgHeart ||
        [
          '4-leaf',
          'drop',
          'balloon',
          'bean',
          'cloud',
          'starburst',
          'octagon',
          'pentagon',
          'hexagon',
          'diamond',
          'triangle',
          'arch',
        ].includes(spec.cutoutShape));
    const svgCutPath = CUTOUT_SVG_PATHS[spec.cutoutShape] || PRODUCT_HEART_SVG_PATH;
    const layout = slotCount >= 2 ? getProductCollageLayout(product.title, slotCount) : null;

    return (
      <div
        className={`hsc-composite-wrap ${imgClassName || ''}`.trim()}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          containerType: 'size',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: 'min(100cqw, 100cqh)',
            height: 'min(100cqw, 100cqh)',
            flexShrink: 0,
          }}
        >
          <img
            src={product.image}
            alt={product.title}
            className="hsc-stage-base-img"
            loading={loading}
            referrerPolicy="no-referrer"
            style={{
              ...imgStyle,
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              display: 'block',
            }}
          />

          <div
            style={{
              position: 'absolute',
              top: `${spec.box.top}%`,
              left: `${spec.box.left}%`,
              width: `${spec.box.width}%`,
              height: `${spec.box.height}%`,
              pointerEvents: 'none',
            }}
          >
            {useSvgCutout ? (
              <svg viewBox="0 0 100 100" style={{ width: '100%', height: '100%', display: 'block' }}>
                <defs>
                  <clipPath id={cutoutClipId}>
                    <path d={svgCutPath} />
                  </clipPath>
                </defs>
                <g clipPath={`url(#${cutoutClipId})`}>
                  <image
                    href={effectivePhotos[0]}
                    x={photoPan.x * 0.5}
                    y={photoPan.y * 0.5}
                    width="100"
                    height="100"
                    preserveAspectRatio="xMidYMid slice"
                    style={{
                      transformOrigin: '50px 50px',
                      transform: `scale(${photoZoom})`,
                    }}
                  />
                </g>
              </svg>
            ) : (
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                  overflow: 'hidden',
                  borderRadius: spec.borderRadius,
                  clipPath: spec.clipPath,
                }}
              >
                {layout ? (
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      display: 'grid',
                      gridTemplateColumns: `repeat(${layout.cols}, minmax(0, 1fr))`,
                      gridTemplateRows: `repeat(${layout.rows}, minmax(0, 1fr))`,
                      gap: 2,
                      padding: 2,
                      boxSizing: 'border-box',
                      background: '#ffffff',
                    }}
                  >
                    {layout.cells.map((cell, idx) => (
                      <div
                        key={`${product.id}-ov-cell-${idx}`}
                        style={{
                          gridColumn: `${cell.colStart} / span ${cell.colSpan}`,
                          gridRow: `${cell.rowStart} / span ${cell.rowSpan}`,
                          overflow: 'hidden',
                          borderRadius: spec.cellBorderRadius || '3px',
                          background: '#f5f5f4',
                        }}
                      >
                        <img
                          src={effectivePhotos[idx % effectivePhotos.length]}
                          alt={`${product.title} preview ${idx + 1}`}
                          loading={loading}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            display: 'block',
                            transform: `translate(${photoPan.x}%, ${photoPan.y}%) scale(${photoZoom})`,
                          }}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <img
                    src={effectivePhotos[0]}
                    alt={product.title}
                    loading={loading}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                      transform: `translate(${photoPan.x}%, ${photoPan.y}%) scale(${photoZoom})`,
                      transition: 'transform 0.15s ease-out',
                    }}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (slotCount <= 1) {
    return (
      <img
        src={effectivePhotos[0]}
        alt={product.title}
        className={imgClassName}
        loading={loading}
        referrerPolicy="no-referrer"
        style={{
          ...imgStyle,
          transform: `translate(${photoPan.x}%, ${photoPan.y}%) scale(${photoZoom})`,
          transition: 'transform 0.15s ease-out',
        }}
      />
    );
  }

  const layout = getProductCollageLayout(product.title, slotCount);
  const ratio =
    layout.orientation === 'landscape'
      ? '4 / 3'
      : layout.orientation === 'portrait'
      ? '3 / 4'
      : '1 / 1';

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 4,
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          width: layout.orientation === 'portrait' ? 'auto' : '100%',
          height: layout.orientation === 'portrait' ? '100%' : 'auto',
          maxWidth: '100%',
          maxHeight: '100%',
          aspectRatio: ratio,
          background: '#ffffff',
          borderRadius: 6,
          padding: 3,
          boxShadow: '0 4px 12px rgba(28, 25, 23, 0.12), inset 0 0 0 1px rgba(180, 140, 54, 0.25)',
          boxSizing: 'border-box',
          display: 'grid',
          gridTemplateColumns: `repeat(${layout.cols}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${layout.rows}, minmax(0, 1fr))`,
          gap: 2,
          overflow: 'hidden',
        }}
      >
        {layout.cells.map((cell, idx) => {
          const src = effectivePhotos[idx % effectivePhotos.length];
          return (
            <div
              key={`${product.id}-cell-${idx}`}
              style={{
                gridColumn: `${cell.colStart} / span ${cell.colSpan}`,
                gridRow: `${cell.rowStart} / span ${cell.rowSpan}`,
                overflow: 'hidden',
                borderRadius: 2,
                background: '#f5f5f4',
              }}
            >
              <img
                src={src}
                alt={`${product.title} preview ${idx + 1}`}
                loading={loading}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                  transform: `translate(${photoPan.x}%, ${photoPan.y}%) scale(${photoZoom})`,
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
