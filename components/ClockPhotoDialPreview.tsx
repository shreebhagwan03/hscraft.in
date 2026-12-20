'use client';

import React from 'react';
import {
  ClockShapeType,
  detectClockShape,
  detectPhotoGridCount,
  getProductCollageLayout,
} from '@/lib/photo-utils';

interface ClockPhotoDialPreviewProps {
  titleOrId: string;
  photoSrc: string;
  photos?: string[];
  zoom?: number;
  pan?: { x: number; y: number };
  compact?: boolean;
  onPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerMove?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerUp?: (e: React.PointerEvent<HTMLDivElement>) => void;
  isDragging?: boolean;
  slotTransforms?: Array<{ zoom: number; pan: { x: number; y: number } }>;
  selectedSlotIdx?: number | null;
  panningSlotIdx?: number | null;
  onSlotClick?: (idx: number, e: React.MouseEvent<HTMLDivElement>) => void;
  onSlotPointerDown?: (idx: number, e: React.PointerEvent<HTMLDivElement>) => void;
  onSlotPointerMove?: (idx: number, e: React.PointerEvent<HTMLDivElement>) => void;
  onSlotPointerUp?: (idx: number, e: React.PointerEvent<HTMLDivElement>) => void;
  onSlotChangeClick?: (idx: number, e: React.MouseEvent<HTMLButtonElement>) => void;
}

const SHAPE_CLIP_MAP: Record<
  ClockShapeType,
  { borderRadius?: string; clipPath?: string }
> = {
  circle: { borderRadius: '50%' },
  'square-round': { borderRadius: '19%' },
  square: { borderRadius: '6%' },
  leaf: { borderRadius: '36% 4% 36% 4%' },
  curved: { borderRadius: '42% 8% 4% 16%' },
  symmetrical: {
    clipPath: 'polygon(14% 4%, 86% 4%, 96% 14%, 96% 86%, 86% 96%, 14% 96%, 4% 86%, 4% 14%)',
  },
  floral: {
    clipPath: 'url(#clock-floral-bb)',
  },
  heart: {
    clipPath: 'url(#clock-heart-bb)',
  },
};

export const ClockPhotoDialPreview: React.FC<ClockPhotoDialPreviewProps> = ({
  titleOrId,
  photoSrc,
  photos,
  zoom = 1,
  pan = { x: 0, y: 0 },
  compact = false,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  isDragging = false,
  slotTransforms,
  selectedSlotIdx = null,
  panningSlotIdx = null,
  onSlotClick,
  onSlotPointerDown,
  onSlotPointerMove,
  onSlotPointerUp,
  onSlotChangeClick,
}) => {
  const shape = detectClockShape(titleOrId);
  const slotCount = detectPhotoGridCount(titleOrId, 'wall-clocks');
  const activePhotos =
    photos && photos.length > 0 ? photos.filter(Boolean) : photoSrc ? [photoSrc] : [];
  const maskStyle = SHAPE_CLIP_MAP[shape] || SHAPE_CLIP_MAP.circle;
  const isSvgHeart = shape === 'heart' && slotCount <= 1;
  const collageLayout =
    slotCount >= 2 && slotCount < 12
      ? getProductCollageLayout(titleOrId, slotCount)
      : null;

  const numbers = [
    { label: '12', x: 50, y: 14 },
    { label: '1', x: 69, y: 19 },
    { label: '2', x: 82, y: 32 },
    { label: '3', x: 86, y: 50 },
    { label: '4', x: 81, y: 68 },
    { label: '5', x: 68, y: 81 },
    { label: '6', x: 50, y: 86 },
    { label: '7', x: 32, y: 81 },
    { label: '8', x: 19, y: 68 },
    { label: '9', x: 14, y: 50 },
    { label: '10', x: 18, y: 32 },
    { label: '11', x: 31, y: 19 },
  ];

  return (
    <div
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        containerType: 'size',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        userSelect: 'none',
        touchAction: onPointerDown ? 'none' : 'auto',
        cursor: onPointerDown ? (isDragging ? 'grabbing' : 'grab') : 'inherit',
      }}
    >
      {/* Responsive objectBoundingBox heart & smooth scalloped floral clipPaths */}
      <svg width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none' }} aria-hidden="true">
        <defs>
          <clipPath id="clock-heart-bb" clipPathUnits="objectBoundingBox">
            <path d="M0.5 0.92 C0.47 0.90 0.06 0.63 0.06 0.33 C0.06 0.16 0.19 0.06 0.33 0.06 C0.42 0.06 0.48 0.11 0.50 0.17 C0.52 0.11 0.58 0.06 0.67 0.06 C0.81 0.06 0.94 0.16 0.94 0.33 C0.94 0.63 0.53 0.90 0.50 0.92 Z" />
          </clipPath>
          <clipPath id="clock-floral-bb" clipPathUnits="objectBoundingBox">
            <path d="M0.50 0.02 Q0.59 0.02 0.64 0.09 Q0.74 0.05 0.81 0.12 Q0.90 0.13 0.91 0.23 Q0.98 0.30 0.94 0.40 Q1.00 0.49 0.94 0.58 Q0.98 0.68 0.90 0.75 Q0.89 0.85 0.80 0.87 Q0.73 0.95 0.63 0.91 Q0.56 0.98 0.48 0.93 Q0.40 0.98 0.33 0.91 Q0.23 0.95 0.16 0.87 Q0.07 0.85 0.08 0.75 Q0.00 0.68 0.04 0.58 Q-0.01 0.49 0.04 0.40 Q0.00 0.30 0.08 0.23 Q0.09 0.13 0.18 0.12 Q0.25 0.05 0.35 0.09 Q0.40 0.02 0.50 0.02 Z" />
          </clipPath>
        </defs>
      </svg>

      {/* Crisp White Showcase Card Preserving Original Background Framing (14% inset matches 500x500 catalog clocks) */}
      <div
        style={{
          position: 'relative',
          width: 'min(100cqw, 100cqh)',
          height: 'min(100cqw, 100cqh)',
          flexShrink: 0,
          background: '#ffffff',
          borderRadius: compact ? 10 : 16,
          padding: compact ? '6%' : '14%',
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: compact ? undefined : '0 18px 34px rgba(28, 25, 23, 0.14)',
        }}
      >
      {/* Clock Acrylic Body Silhouette */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          aspectRatio: '1 / 1',
          filter: 'drop-shadow(0 12px 24px rgba(28, 25, 23, 0.22))',
        }}
      >
        {isSvgHeart ? (
          <svg viewBox="0 0 100 100" style={{ width: '100%', height: '100%', display: 'block' }}>
            <defs>
              <clipPath id={`heart-clip-${compact ? 'sm' : 'lg'}`}>
                <path d="M50 92 C47 90 6 63 6 33 C6 16 19 6 33 6 C42 6 48 11 50 17 C52 11 58 6 67 6 C81 6 94 16 94 33 C94 63 53 90 50 92 Z" />
              </clipPath>
            </defs>
            <g clipPath={`url(#heart-clip-${compact ? 'sm' : 'lg'})`}>
              <image
                href={photoSrc}
                x={pan.x * 0.5}
                y={pan.y * 0.5}
                width="100"
                height="100"
                preserveAspectRatio="xMidYMid slice"
                style={{
                  transformOrigin: '50px 50px',
                  transform: `scale(${zoom})`,
                }}
              />
              {/* Gloss overlay */}
              <rect x="0" y="0" width="100" height="100" fill="rgba(0,0,0,0.08)" />
            </g>
            <path
              d="M50 92 C47 90 6 63 6 33 C6 16 19 6 33 6 C42 6 48 11 50 17 C52 11 58 6 67 6 C81 6 94 16 94 33 C94 63 53 90 50 92 Z"
              fill="none"
              stroke="rgba(255,255,255,0.85)"
              strokeWidth="1.8"
            />
          </svg>
        ) : (
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              overflow: 'hidden',
              background: '#ffffff',
              border: '3px solid rgba(255, 255, 255, 0.92)',
              boxShadow: 'inset 0 0 0 1px rgba(212, 175, 55, 0.35)',
              ...maskStyle,
            }}
          >
            {slotCount >= 12 && activePhotos.length > 0 ? (
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                  background: 'radial-gradient(circle at 50% 50%, #ffffff 0%, #f1f5f9 75%, #e2e8f0 100%)',
                }}
              >
                {Array.from({ length: 12 }).map((_, idx) => {
                  const angle = (idx / 12) * Math.PI * 2 - Math.PI / 2;
                  const radiusPct = 36;
                  const diamPct = 17.5;
                  const cx = 50 + Math.cos(angle) * radiusPct - diamPct / 2;
                  const cy = 50 + Math.sin(angle) * radiusPct - diamPct / 2;
                  const src = activePhotos[idx % activePhotos.length];
                  const tf = slotTransforms?.[idx] || { zoom, pan };
                  const isSel = selectedSlotIdx === idx;
                  return (
                    <div
                      key={`clk-ring-${idx}`}
                      onClick={(e) => onSlotClick?.(idx, e)}
                      onPointerDown={(e) => onSlotPointerDown?.(idx, e)}
                      onPointerMove={(e) => onSlotPointerMove?.(idx, e)}
                      onPointerUp={(e) => onSlotPointerUp?.(idx, e)}
                      onPointerCancel={(e) => onSlotPointerUp?.(idx, e)}
                      style={{
                        position: 'absolute',
                        left: `${cx}%`,
                        top: `${cy}%`,
                        width: `${diamPct}%`,
                        height: `${diamPct}%`,
                        borderRadius: '50%',
                        overflow: 'hidden',
                        border: isSel ? '2px solid #b45309' : '1.5px solid #cbd5e1',
                        boxShadow: '0 2px 6px rgba(15,23,42,0.18)',
                        cursor: onSlotPointerDown ? (panningSlotIdx === idx ? 'grabbing' : 'grab') : 'inherit',
                        touchAction: onSlotPointerDown ? 'none' : 'auto',
                      }}
                    >
                      <img
                        src={src}
                        alt={`${titleOrId} slot ${idx + 1}`}
                        draggable={false}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                          transform: `translate(${tf.pan.x}%, ${tf.pan.y}%) scale(${tf.zoom})`,
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            ) : collageLayout && activePhotos.length > 0 ? (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'grid',
                  gridTemplateColumns: `repeat(${collageLayout.cols}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${collageLayout.rows}, minmax(0, 1fr))`,
                  gap: compact ? 2 : 4,
                  background: '#ffffff',
                }}
              >
                {collageLayout.cells.map((cell, idx) => {
                  const src = activePhotos[idx % activePhotos.length];
                  const tf = slotTransforms?.[idx] || { zoom, pan };
                  const isSel = selectedSlotIdx === idx;
                  const isCurDrag = panningSlotIdx === idx;
                  return (
                    <div
                      key={`clk-cell-${idx}`}
                      onClick={(e) => onSlotClick?.(idx, e)}
                      onPointerDown={(e) => onSlotPointerDown?.(idx, e)}
                      onPointerMove={(e) => onSlotPointerMove?.(idx, e)}
                      onPointerUp={(e) => onSlotPointerUp?.(idx, e)}
                      onPointerCancel={(e) => onSlotPointerUp?.(idx, e)}
                      style={{
                        position: 'relative',
                        gridColumn: `${cell.colStart} / span ${cell.colSpan}`,
                        gridRow: `${cell.rowStart} / span ${cell.rowSpan}`,
                        overflow: 'hidden',
                        background: '#f5f5f4',
                        outline: isSel ? '2.5px solid #b45309' : undefined,
                        outlineOffset: isSel ? '-2.5px' : undefined,
                        cursor: onSlotPointerDown ? (isCurDrag ? 'grabbing' : 'grab') : 'inherit',
                        touchAction: onSlotPointerDown ? 'none' : 'auto',
                      }}
                    >
                      <img
                        src={src}
                        alt={`${titleOrId} slot ${idx + 1}`}
                        draggable={false}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                          transform: `translate(${tf.pan.x}%, ${tf.pan.y}%) scale(${tf.zoom})`,
                          transition: isCurDrag ? 'none' : 'transform 0.12s ease-out',
                        }}
                      />
                      {!compact && isSel && onSlotChangeClick && (
                        <button
                          type="button"
                          onClick={(e) => onSlotChangeClick(idx, e)}
                          style={{
                            position: 'absolute',
                            bottom: 6,
                            right: 6,
                            zIndex: 8,
                            border: 'none',
                            borderRadius: 999,
                            background: 'rgba(255,255,255,0.94)',
                            color: '#78350f',
                            fontSize: 10,
                            fontWeight: 800,
                            padding: '3px 9px',
                            cursor: 'pointer',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
                          }}
                        >
                          Change
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <img
                src={photoSrc}
                alt={titleOrId}
                draggable={false}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                  transform: `translate(${pan.x}%, ${pan.y}%) scale(${zoom})`,
                  transformOrigin: 'center center',
                  transition: isDragging ? 'none' : 'transform 0.12s ease-out',
                }}
              />
            )}

            {/* Subtle acrylic glass sheen */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background:
                  'linear-gradient(135deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.02) 45%, rgba(0,0,0,0.12) 100%)',
                pointerEvents: 'none',
              }}
            />
          </div>
        )}

        {/* Crisp Clock Numerals & Hands Overlay */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
          }}
        >
          {numbers.map((num) => (
            <span
              key={num.label}
              style={{
                position: 'absolute',
                left: `${num.x}%`,
                top: `${num.y}%`,
                transform: 'translate(-50%, -50%)',
                fontSize: compact ? 8 : 13,
                fontWeight: 900,
                color: '#ffffff',
                textShadow: '0 1px 4px rgba(0,0,0,0.85), 0 0 8px rgba(0,0,0,0.55)',
                letterSpacing: '-0.02em',
              }}
            >
              {num.label}
            </span>
          ))}

          {/* Hour Hand */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              bottom: '50%',
              width: compact ? 2.5 : 4,
              height: '24%',
              background: '#ffffff',
              borderRadius: 99,
              transformOrigin: '50% 100%',
              transform: 'translateX(-50%) rotate(-48deg)',
              boxShadow: '0 1px 4px rgba(0,0,0,0.6)',
            }}
          />

          {/* Minute Hand */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              bottom: '50%',
              width: compact ? 2 : 3,
              height: '33%',
              background: '#fef08a',
              borderRadius: 99,
              transformOrigin: '50% 100%',
              transform: 'translateX(-50%) rotate(58deg)',
              boxShadow: '0 1px 4px rgba(0,0,0,0.6)',
            }}
          />

          {/* Second Hand */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              bottom: '50%',
              width: compact ? 1 : 1.5,
              height: '36%',
              background: '#fbbf24',
              borderRadius: 99,
              transformOrigin: '50% 100%',
              transform: 'translateX(-50%) rotate(148deg)',
              boxShadow: '0 1px 3px rgba(0,0,0,0.5)',
            }}
          />

          {/* Center Pin */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: compact ? 6 : 10,
              height: compact ? 6 : 10,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #fef08a, #b45309)',
              border: '1.5px solid #ffffff',
              transform: 'translate(-50%, -50%)',
              boxShadow: '0 1px 4px rgba(0,0,0,0.6)',
            }}
          />
        </div>
      </div>
      </div>
    </div>
  );
};
