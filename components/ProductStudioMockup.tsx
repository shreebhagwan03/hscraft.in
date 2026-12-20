'use client';

import React from 'react';
import {
  CUTOUT_SVG_PATHS,
  CutoutShapeType,
  StudioMockupKind,
  detectCutoutShape,
  detectFridgeMagnetCount,
  detectPhotoGridCount,
  getProductCollageLayout,
} from '@/lib/photo-utils';

export interface ProductStudioMockupProps {
  kind: StudioMockupKind;
  productId: string;
  title: string;
  category: string;
  photos: string[];
  zoom?: number;
  pan?: { x: number; y: number };
  compact?: boolean;
  onPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerMove?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerUp?: (e: React.PointerEvent<HTMLDivElement>) => void;
  isDragging?: boolean;
  /** Optional per-slot overrides when PDP interacts with individual magnets/slots */
  slotTransforms?: Array<{ zoom: number; pan: { x: number; y: number } }>;
  selectedSlotIdx?: number | null;
  panningSlotIdx?: number | null;
  onSlotPointerDown?: (idx: number, e: React.PointerEvent<HTMLDivElement>) => void;
  onSlotPointerMove?: (idx: number, e: React.PointerEvent<HTMLDivElement>) => void;
  onSlotPointerUp?: (idx: number, e: React.PointerEvent<HTMLDivElement>) => void;
  onSlotClick?: (idx: number, e: React.MouseEvent<HTMLDivElement>) => void;
  onSlotChangeClick?: (idx: number, e: React.MouseEvent<HTMLButtonElement>) => void;
}

interface CutoutPieceProps {
  clipId: string;
  shape: CutoutShapeType;
  photoSrc: string;
  zoom: number;
  pan: { x: number; y: number };
  compact?: boolean;
  selected?: boolean;
  strokeColor?: string;
}

const SvgCutoutPiece: React.FC<CutoutPieceProps> = ({
  clipId,
  shape,
  photoSrc,
  zoom,
  pan,
  compact = false,
  selected = false,
  strokeColor,
}) => {
  const d = CUTOUT_SVG_PATHS[shape] || CUTOUT_SVG_PATHS.rounded;
  const shineClipId = `${clipId}-shine`;

  return (
    <svg viewBox="0 0 100 100" style={{ width: '100%', height: '100%', display: 'block', overflow: 'visible' }}>
      <defs>
        <clipPath id={clipId}>
          <path d={d} />
        </clipPath>
        <clipPath id={shineClipId}>
          <path d={d} />
        </clipPath>
      </defs>

      {/* Acrylic thickness outer bevel halo */}
      <path
        d={d}
        fill="#f8fafc"
        stroke={selected ? '#b45309' : strokeColor || 'rgba(255,255,255,0.96)'}
        strokeWidth={selected ? 5.5 : compact ? 4.5 : 3.8}
      />

      <g clipPath={`url(#${clipId})`}>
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
        {/* Subtle high-gloss acrylic reflection streak */}
        <path
          d="M-10 0 L48 0 L18 100 L-10 100 Z"
          fill="rgba(255,255,255,0.13)"
          clipPath={`url(#${shineClipId})`}
        />
      </g>

      <path
        d={d}
        fill="none"
        stroke={selected ? '#b45309' : 'rgba(255,255,255,0.85)'}
        strokeWidth={selected ? 3 : 2}
      />
    </svg>
  );
};

export const ProductStudioMockup: React.FC<ProductStudioMockupProps> = ({
  kind,
  productId,
  title,
  category,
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
  onSlotPointerDown,
  onSlotPointerMove,
  onSlotPointerUp,
  onSlotClick,
  onSlotChangeClick,
}) => {
  const safeId = (productId || 'item').replace(/[^a-zA-Z0-9_-]/g, '');
  const shape = detectCutoutShape(title, category);
  const slotCount = detectPhotoGridCount(title, category);
  const primaryPhoto = photos[0] || '';

  if (!primaryPhoto) return null;

  // 1. FRIDGE MAGNETS: realistic brushed stainless-steel refrigerator stage with 1, 2, or 3 exact shaped magnets
  if (kind === 'fridge-magnet') {
    const magnetCount = detectFridgeMagnetCount(title, category);
    const placements =
      magnetCount === 3
        ? [
            { top: 10, left: 48, size: 32, rot: 7 },
            { top: 42, left: 22, size: 33, rot: -10 },
            { top: 43, left: 56, size: 32, rot: 6 },
          ]
        : magnetCount === 2
        ? [
            { top: 20, left: 22, size: 39, rot: -5 },
            { top: 40, left: 48, size: 39, rot: 6 },
          ]
        : [{ top: 24, left: 28, size: 46, rot: shape === 'pentagon' || shape === 'diamond' ? -5 : 0 }];

    return (
      <div
        onPointerDown={!onSlotPointerDown ? onPointerDown : undefined}
        onPointerMove={!onSlotPointerMove ? onPointerMove : undefined}
        onPointerUp={!onSlotPointerUp ? onPointerUp : undefined}
        onPointerCancel={!onSlotPointerUp ? onPointerUp : undefined}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          containerType: 'size',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          userSelect: 'none',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: 'min(100cqw, 100cqh)',
            height: 'min(100cqw, 100cqh)',
            borderRadius: compact ? 10 : 16,
            overflow: 'hidden',
            background:
              'linear-gradient(112deg, #cfd6dd 0%, #eef2f6 28%, #b9c2cb 56%, #e4e9ee 82%, #aeb7c0 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.65), 0 8px 22px rgba(28, 25, 23, 0.1)',
          }}
        >
          {/* Left vertical brushed chrome fridge door handle */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: '5.5%',
              width: '4.6%',
              height: '81%',
              borderRadius: '0 0 6px 6px',
              background:
                'linear-gradient(90deg, #94a3b8 0%, #f8fafc 36%, #cbd5e1 72%, #64748b 100%)',
              boxShadow: '4px 4px 10px rgba(15, 23, 42, 0.25)',
            }}
          />

          {/* Horizontal freezer door divider seam */}
          <div
            style={{
              position: 'absolute',
              top: '82.5%',
              left: 0,
              right: 0,
              height: '2.2%',
              background: 'linear-gradient(180deg, #475569 0%, #94a3b8 65%, #e2e8f0 100%)',
              opacity: 0.72,
            }}
          />

          {/* Subtle stainless vertical brushed reflection */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(90deg, transparent 15%, rgba(255,255,255,0.22) 34%, transparent 52%)',
              pointerEvents: 'none',
            }}
          />

          {placements.map((pos, idx) => {
            const src = photos[idx % photos.length] || primaryPhoto;
            const tf = slotTransforms?.[idx] || { zoom, pan };
            const isSelected = selectedSlotIdx === idx;
            const isCurDrag = panningSlotIdx === idx || (!onSlotPointerDown && isDragging);

            return (
              <div
                key={`${safeId}-mag-${idx}`}
                onClick={(e) => onSlotClick?.(idx, e)}
                onPointerDown={(e) => onSlotPointerDown?.(idx, e)}
                onPointerMove={(e) => onSlotPointerMove?.(idx, e)}
                onPointerUp={(e) => onSlotPointerUp?.(idx, e)}
                onPointerCancel={(e) => onSlotPointerUp?.(idx, e)}
                style={{
                  position: 'absolute',
                  top: `${pos.top}%`,
                  left: `${pos.left}%`,
                  width: `${pos.size}%`,
                  height: `${pos.size}%`,
                  transform: `rotate(${pos.rot}deg)`,
                  filter: 'drop-shadow(0 6px 11px rgba(15, 23, 42, 0.36))',
                  cursor: onSlotPointerDown || onPointerDown ? (isCurDrag ? 'grabbing' : 'grab') : 'inherit',
                  touchAction: onSlotPointerDown || onPointerDown ? 'none' : 'auto',
                }}
              >
                <SvgCutoutPiece
                  clipId={`mag-${safeId}-${compact ? 'c' : 'f'}-${idx}`}
                  shape={shape}
                  photoSrc={src}
                  zoom={tf.zoom}
                  pan={tf.pan}
                  compact={compact}
                  selected={isSelected}
                />
                {!compact && isSelected && onSlotChangeClick && (
                  <button
                    type="button"
                    onClick={(e) => onSlotChangeClick(idx, e)}
                    style={{
                      position: 'absolute',
                      bottom: -6,
                      right: -4,
                      border: 'none',
                      borderRadius: 999,
                      background: '#ffffff',
                      color: '#78350f',
                      fontSize: 9,
                      fontWeight: 800,
                      padding: '2px 7px',
                      cursor: 'pointer',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.28)',
                      transform: `rotate(${-pos.rot}deg)`,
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
  }

  // 2. KEYCHAINS: studio backdrop + silver metallic keyring & clasp + 1 or 2 sculpted acrylic pendants
  if (kind === 'keychain') {
    const isDualKeychain =
      /2\s*keychain/i.test(title) ||
      slotCount >= 2 ||
      (slotTransforms && slotTransforms.length >= 2) ||
      photos.length >= 2;

    const keychainSpots = isDualKeychain
      ? [
          { left: 6, top: 34, size: 42, rot: -4, ringLeft: 13 },
          { left: 52, top: 34, size: 42, rot: 4, ringLeft: 59 },
        ]
      : [{ left: 25, top: 34, size: shape === 'heart' ? 52 : 50, rot: 0, ringLeft: 34 }];

    return (
      <div
        onPointerDown={!onSlotPointerDown ? onPointerDown : undefined}
        onPointerMove={!onSlotPointerMove ? onPointerMove : undefined}
        onPointerUp={!onSlotPointerUp ? onPointerUp : undefined}
        onPointerCancel={!onSlotPointerUp ? onPointerUp : undefined}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          containerType: 'size',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          userSelect: 'none',
          touchAction: !onSlotPointerDown && onPointerDown ? 'none' : 'auto',
          cursor: !onSlotPointerDown && onPointerDown ? (isDragging ? 'grabbing' : 'grab') : 'inherit',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: 'min(100cqw, 100cqh)',
            height: 'min(100cqw, 100cqh)',
            borderRadius: compact ? 10 : 16,
            background: 'radial-gradient(circle at 50% 42%, #ffffff 0%, #f1f5f9 65%, #e2e8f0 100%)',
            boxShadow: compact ? undefined : '0 18px 34px rgba(28, 25, 23, 0.14)',
            overflow: 'hidden',
          }}
        >
          {keychainSpots.map((spot, idx) => {
            const src = photos[idx % photos.length] || primaryPhoto;
            const tf = slotTransforms?.[idx] || { zoom, pan };
            const isSelected = selectedSlotIdx === idx;
            const isCurDrag = panningSlotIdx === idx || (!onSlotPointerDown && isDragging);

            return (
              <React.Fragment key={`${safeId}-kc-${idx}`}>
                {/* Metallic silver keyring & link hardware at top */}
                <svg
                  viewBox="0 0 100 40"
                  style={{
                    position: 'absolute',
                    top: '8%',
                    left: `${spot.ringLeft}%`,
                    width: isDualKeychain ? '28%' : '32%',
                    height: isDualKeychain ? '28%' : '32%',
                    zIndex: 3,
                    filter: 'drop-shadow(0 3px 5px rgba(15,23,42,0.22))',
                    pointerEvents: 'none',
                  }}
                >
                  <defs>
                    <linearGradient id={`kr-metal-${safeId}-${idx}`} x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#f8fafc" />
                      <stop offset="45%" stopColor="#94a3b8" />
                      <stop offset="80%" stopColor="#e2e8f0" />
                      <stop offset="100%" stopColor="#64748b" />
                    </linearGradient>
                  </defs>
                  <circle cx="50" cy="14" r="11" fill="none" stroke={`url(#kr-metal-${safeId}-${idx})`} strokeWidth="3.2" />
                  <circle cx="50" cy="14" r="9.4" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="0.9" />
                  <rect x="47.5" y="23.5" width="5" height="9" rx="2.4" fill={`url(#kr-metal-${safeId}-${idx})`} />
                  <circle cx="50" cy="35" r="3" fill="none" stroke={`url(#kr-metal-${safeId}-${idx})`} strokeWidth="2" />
                </svg>

                {/* Sculpted Acrylic Pendant */}
                <div
                  onClick={(e) => onSlotClick?.(idx, e)}
                  onPointerDown={(e) => onSlotPointerDown?.(idx, e)}
                  onPointerMove={(e) => onSlotPointerMove?.(idx, e)}
                  onPointerUp={(e) => onSlotPointerUp?.(idx, e)}
                  onPointerCancel={(e) => onSlotPointerUp?.(idx, e)}
                  style={{
                    position: 'absolute',
                    top: `${spot.top}%`,
                    left: `${spot.left}%`,
                    width: `${spot.size}%`,
                    height: `${spot.size}%`,
                    transform: `rotate(${spot.rot}deg)`,
                    zIndex: 2,
                    filter: 'drop-shadow(0 10px 18px rgba(15, 23, 42, 0.24))',
                    cursor: onSlotPointerDown || onPointerDown ? (isCurDrag ? 'grabbing' : 'grab') : 'inherit',
                    touchAction: onSlotPointerDown || onPointerDown ? 'none' : 'auto',
                  }}
                >
                  <SvgCutoutPiece
                    clipId={`kc-${safeId}-${compact ? 'c' : 'f'}-${idx}`}
                    shape={shape === 'square' ? 'rounded' : shape}
                    photoSrc={src}
                    zoom={tf.zoom}
                    pan={tf.pan}
                    compact={compact}
                    selected={isSelected}
                  />
                  {!compact && isSelected && onSlotChangeClick && (
                    <button
                      type="button"
                      onClick={(e) => onSlotChangeClick(idx, e)}
                      style={{
                        position: 'absolute',
                        bottom: -4,
                        right: -2,
                        border: 'none',
                        borderRadius: 999,
                        background: '#ffffff',
                        color: '#78350f',
                        fontSize: 9,
                        fontWeight: 800,
                        padding: '2px 7px',
                        cursor: 'pointer',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.28)',
                        transform: `rotate(${-spot.rot}deg)`,
                      }}
                    >
                      Change
                    </button>
                  )}
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    );
  }

  // 3. LUGGAGE TAGS: dark loop strap + riveted leather grommet + beveled tag (1 or 2 photos)
  if (kind === 'luggage-tag') {
    const layout = slotCount >= 2 ? getProductCollageLayout(title, slotCount) : null;
    return (
      <div
        onPointerDown={!onSlotPointerDown ? onPointerDown : undefined}
        onPointerMove={!onSlotPointerMove ? onPointerMove : undefined}
        onPointerUp={!onSlotPointerUp ? onPointerUp : undefined}
        onPointerCancel={!onSlotPointerUp ? onPointerUp : undefined}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          containerType: 'size',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          userSelect: 'none',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: 'min(100cqw, 100cqh)',
            height: 'min(100cqw, 100cqh)',
            borderRadius: compact ? 10 : 16,
            background: 'radial-gradient(circle at 50% 44%, #f8fafc 0%, #e2e8f0 78%, #cbd5e1 100%)',
            boxShadow: compact ? undefined : '0 18px 34px rgba(28, 25, 23, 0.14)',
            overflow: 'hidden',
          }}
        >
          {/* Dark textured luggage strap loop */}
          <div
            style={{
              position: 'absolute',
              top: '4%',
              left: '43%',
              width: '14%',
              height: '22%',
              borderRadius: '999px 999px 4px 4px',
              background: 'linear-gradient(90deg, #1e293b 0%, #334155 48%, #0f172a 100%)',
              boxShadow: '0 4px 10px rgba(15,23,42,0.35)',
              zIndex: 1,
            }}
          />

          {/* Beveled Acrylic Tag Body */}
          <div
            style={{
              position: 'absolute',
              top: '20%',
              left: '28%',
              width: '44%',
              height: '72%',
              zIndex: 2,
              borderRadius: '14% 14% 12% 12%',
              clipPath: 'polygon(14% 0%, 86% 0%, 100% 10%, 100% 94%, 92% 100%, 8% 100%, 0% 94%, 0% 10%)',
              background: '#0f172a',
              padding: compact ? 3 : 5,
              boxSizing: 'border-box',
              boxShadow: '0 14px 28px rgba(15, 23, 42, 0.34)',
              display: 'flex',
              flexDirection: 'column',
              gap: compact ? 3 : 5,
            }}
          >
            {/* Stainless eyelet rivet */}
            <div
              style={{
                width: compact ? 7 : 10,
                height: compact ? 7 : 10,
                margin: '0 auto',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #f8fafc, #64748b)',
                border: '1.5px solid #cbd5e1',
                flexShrink: 0,
              }}
            />

            {/* Photo Window (Single or Multi-Photo Split) */}
            <div
              style={{
                position: 'relative',
                flex: 1,
                width: '100%',
                borderRadius: 6,
                overflow: 'hidden',
                background: '#ffffff',
                display: layout ? 'grid' : 'block',
                gridTemplateColumns: layout ? `repeat(${layout.cols}, minmax(0, 1fr))` : undefined,
                gridTemplateRows: layout ? `repeat(${layout.rows}, minmax(0, 1fr))` : undefined,
                gap: layout ? 3 : undefined,
                padding: layout ? 3 : 0,
                boxSizing: 'border-box',
              }}
            >
              {layout ? (
                layout.cells.map((cell, idx) => {
                  const src = photos[idx % photos.length] || primaryPhoto;
                  const tf = slotTransforms?.[idx] || { zoom, pan };
                  const isSel = selectedSlotIdx === idx;
                  return (
                    <div
                      key={`${safeId}-tag-${idx}`}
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
                        borderRadius: 4,
                        border: isSel ? '2px solid #b45309' : '1px solid rgba(255,255,255,0.2)',
                        cursor: onSlotPointerDown ? 'grab' : 'inherit',
                        touchAction: onSlotPointerDown ? 'none' : 'auto',
                      }}
                    >
                      <img
                        src={src}
                        alt={`${title} ${idx + 1}`}
                        draggable={false}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                          transform: `translate(${tf.pan.x}%, ${tf.pan.y}%) scale(${tf.zoom})`,
                        }}
                      />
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
                          }}
                        >
                          Change
                        </button>
                      )}
                    </div>
                  );
                })
              ) : (
                <img
                  src={primaryPhoto}
                  alt={title}
                  draggable={false}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    display: 'block',
                    transform: `translate(${pan.x}%, ${pan.y}%) scale(${zoom})`,
                  }}
                />
              )}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  pointerEvents: 'none',
                  background:
                    'linear-gradient(135deg, rgba(255,255,255,0.22) 0%, transparent 45%)',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 4. PHOTO STANDS / CAR DASHBOARD: thick clear beveled acrylic tabletop block on warm walnut base
  const layout = slotCount >= 2 ? getProductCollageLayout(title, slotCount) : null;
  const standIsCutout = !layout && shape !== 'rounded' && shape !== 'square';

  return (
    <div
      onPointerDown={!onSlotPointerDown ? onPointerDown : undefined}
      onPointerMove={!onSlotPointerMove ? onPointerMove : undefined}
      onPointerUp={!onSlotPointerUp ? onPointerUp : undefined}
      onPointerCancel={!onSlotPointerUp ? onPointerUp : undefined}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        containerType: 'size',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        userSelect: 'none',
      }}
    >
      <div
        style={{
          position: 'relative',
          width: 'min(100cqw, 100cqh)',
          height: 'min(100cqw, 100cqh)',
          borderRadius: compact ? 10 : 16,
          background:
            'radial-gradient(circle at 50% 35%, #fffbeb 0%, #f5f5f4 64%, #e7e5e4 100%)',
          boxShadow: compact ? undefined : '0 18px 34px rgba(28, 25, 23, 0.14)',
          overflow: 'hidden',
        }}
      >
        {/* Freestanding Acrylic Photo Display */}
        <div
          style={{
            position: 'absolute',
            top: '10%',
            left: '17%',
            width: '66%',
            height: '68%',
            zIndex: 2,
            filter: 'drop-shadow(0 10px 20px rgba(28, 25, 23, 0.22))',
          }}
        >
          {standIsCutout ? (
            <SvgCutoutPiece
              clipId={`stand-${safeId}-${compact ? 'c' : 'f'}`}
              shape={shape}
              photoSrc={primaryPhoto}
              zoom={zoom}
              pan={pan}
              compact={compact}
            />
          ) : (
            <div
              style={{
                position: 'relative',
                width: '100%',
                height: '100%',
                borderRadius: 10,
                padding: compact ? 3 : 4,
                background: 'linear-gradient(135deg, rgba(255,255,255,0.95), rgba(226,232,240,0.85))',
                boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,0.95)',
                boxSizing: 'border-box',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                  borderRadius: 7,
                  overflow: 'hidden',
                  background: '#ffffff',
                  display: layout ? 'grid' : 'block',
                  gridTemplateColumns: layout ? `repeat(${layout.cols}, minmax(0, 1fr))` : undefined,
                  gridTemplateRows: layout ? `repeat(${layout.rows}, minmax(0, 1fr))` : undefined,
                  gap: layout ? 3 : undefined,
                  padding: layout ? 2 : 0,
                  boxSizing: 'border-box',
                }}
              >
                {layout ? (
                  layout.cells.map((cell, idx) => {
                    const src = photos[idx % photos.length] || primaryPhoto;
                    const tf = slotTransforms?.[idx] || { zoom, pan };
                    const isSel = selectedSlotIdx === idx;
                    return (
                      <div
                        key={`${safeId}-st-${idx}`}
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
                          borderRadius: 4,
                          border: isSel ? '2px solid #b45309' : undefined,
                          cursor: onSlotPointerDown ? 'grab' : 'inherit',
                          touchAction: onSlotPointerDown ? 'none' : 'auto',
                        }}
                      >
                        <img
                          src={src}
                          alt={`${title} ${idx + 1}`}
                          draggable={false}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            display: 'block',
                            transform: `translate(${tf.pan.x}%, ${tf.pan.y}%) scale(${tf.zoom})`,
                          }}
                        />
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
                            }}
                          >
                            Change
                          </button>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <img
                    src={primaryPhoto}
                    alt={title}
                    draggable={false}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                      transform: `translate(${pan.x}%, ${pan.y}%) scale(${zoom})`,
                    }}
                  />
                )}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    pointerEvents: 'none',
                    background:
                      'linear-gradient(128deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.03) 40%, transparent 70%)',
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Warm Walnut Wood Stand Pedestal Base */}
        <div
          style={{
            position: 'absolute',
            bottom: '11%',
            left: '21%',
            width: '58%',
            height: '11%',
            borderRadius: 6,
            background: 'linear-gradient(180deg, #92400e 0%, #78350f 55%, #451a03 100%)',
            boxShadow: '0 8px 14px rgba(28, 25, 23, 0.28), inset 0 1px 0 rgba(254, 243, 199, 0.35)',
            zIndex: 3,
          }}
        />
      </div>
    </div>
  );
};
