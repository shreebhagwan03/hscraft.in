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

export interface MockupSlotStageProps {
  product: {
    id: string;
    title: string;
    category: string;
    image: string;
  };
  mockupImage?: string;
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
  onSlotClick,
  onSlotPointerDown,
  onSlotPointerMove,
  onSlotPointerUp,
  onSlotChangeClick,
}) => {
  const safeId = (product.id || 'item').replace(/[^a-zA-Z0-9_-]/g, '');
  const baseImage = mockupImage || product.image;
  const canvasAspect = Math.max(0.1, canvasWidth) / Math.max(0.1, canvasHeight);
  const frontSlots = slots.filter((s) => s.side !== 'back');
  const activeSlots = frontSlots.length > 0 ? frontSlots : slots;

  return (
    <div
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
          width: `min(100cqw, calc(100cqh * ${canvasAspect}))`,
          aspectRatio: `${canvasWidth} / ${canvasHeight}`,
          height: 'auto',
          maxHeight: '100%',
          flexShrink: 0,
        }}
      >
        <img
          src={baseImage}
          alt={product.title}
          className={imgClassName}
          loading={loading}
          draggable={false}
          referrerPolicy="no-referrer"
          style={{
            ...imgStyle,
            width: '100%',
            height: '100%',
            objectFit: 'fill',
            display: 'block',
          }}
        />

        {photos.length > 0 &&
          activeSlots.map((slot, idx) => {
            const src = photos[idx % photos.length] || photos[0];
            if (!src) return null;

            const tf = slotTransforms?.[idx] || { zoom, pan };
            const isSel = selectedSlotIdx === idx;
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
            const clipId = `hsc-slot-${safeId}-${idx}-${compact ? 'c' : 'f'}`;
            const rot = slot.rotation || 0;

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
                  top: `${slot.y * 100}%`,
                  left: `${slot.x * 100}%`,
                  width: `${slot.width * 100}%`,
                  height: `${slot.height * 100}%`,
                  transform: rot ? `rotate(${rot}deg)` : undefined,
                  transformOrigin: 'center center',
                  // Hard boundary: neither the photo nor its SVG mask may paint outside this slot.
                  overflow: 'hidden',
                  isolation: 'isolate',
                  contain: 'paint',
                  zIndex: slot.zIndex || idx + 2,
                  pointerEvents: isMultiInteractive || hasSingleDrag ? 'auto' : 'none',
                  cursor: isPanning
                    ? 'grabbing'
                    : isMultiInteractive || hasSingleDrag
                    ? 'grab'
                    : undefined,
                  touchAction: isMultiInteractive || hasSingleDrag ? 'none' : 'auto',
                }}
              >
                {useSvgClip ? (
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    style={{ width: '100%', height: '100%', display: 'block', overflow: 'hidden' }}
                  >
                    <defs>
                      <clipPath id={clipId}>
                        <path d={svgPath} />
                      </clipPath>
                    </defs>
                    <g clipPath={`url(#${clipId})`}>
                      <image
                        href={src}
                        x={tf.pan.x * 0.5}
                        y={tf.pan.y * 0.5}
                        width="100"
                        height="100"
                        preserveAspectRatio="xMidYMid slice"
                        style={{
                          transformOrigin: '50px 50px',
                          transform: `scale(${tf.zoom})`,
                        }}
                      />
                    </g>
                    <path
                      d={svgPath}
                      fill="none"
                      stroke={isSel && !compact ? '#b45309' : 'rgba(255,255,255,0.42)'}
                      strokeWidth={isSel && !compact ? 2.5 : 1.2}
                    />
                  </svg>
                ) : (
                  <div
                    style={{
                      position: 'relative',
                      width: '100%',
                      height: '100%',
                      overflow: 'hidden',
                      borderRadius: isCircle
                        ? '50%'
                        : isRect
                        ? '2px'
                        : `${slot.borderRadiusPct ?? 7}%`,
                      border: isSel && !compact ? '2px solid #b45309' : undefined,
                      boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.28)',
                    }}
                  >
                    <img
                      src={src}
                      alt={`${product.title} ${slot.label || `preview ${idx + 1}`}`}
                      loading={loading}
                      draggable={false}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block',
                        transform: `translate(${tf.pan.x}%, ${tf.pan.y}%) scale(${tf.zoom})`,
                        transition: isPanning ? 'none' : 'transform 0.14s ease-out',
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        pointerEvents: 'none',
                        background:
                          'linear-gradient(135deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0) 45%)',
                      }}
                    />
                  </div>
                )}

                {!compact && isSel && onSlotChangeClick && (
                  <button
                    type="button"
                    onClick={(e) => onSlotChangeClick(idx, e)}
                    style={{
                      position: 'absolute',
                      bottom: 4,
                      right: 4,
                      border: 'none',
                      borderRadius: 999,
                      background: 'rgba(255,255,255,0.94)',
                      color: '#78350f',
                      fontSize: 9,
                      fontWeight: 800,
                      padding: '2px 7px',
                      cursor: 'pointer',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.22)',
                    }}
                  >
                    Change
                  </button>
                )}
              </div>
            );
          })}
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
  imgClassName,
  imgStyle,
  loading = 'lazy',
}) => {
  const { getTemplateForProduct } = useCatalog();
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

  const effectivePhotos =
    customPhotos && customPhotos.length > 0
      ? customPhotos.filter(Boolean)
      : customPhoto
      ? [customPhoto]
      : [];

  const isClock = isClockItem(product.category, product.title);
  const canCustom =
    resolvedTemplate?.capabilities.supportsPhotos ??
    isPhotoCustomizableProduct(product.category, product.title);

  if (!canCustom || effectivePhotos.length === 0) {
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
        canvasWidth={resolvedTemplate.canvasWidth}
        canvasHeight={resolvedTemplate.canvasHeight}
        slots={resolvedTemplate.slots}
        photos={effectivePhotos}
        zoom={photoZoom}
        pan={photoPan}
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
    const cutoutClipId = `hsc-card-cut-${safeId}`;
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
            className={imgClassName}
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
