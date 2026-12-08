'use client';

import React from 'react';
import { ClockShapeType, detectClockShape } from '@/lib/photo-utils';

interface ClockPhotoDialPreviewProps {
  titleOrId: string;
  photoSrc: string;
  zoom?: number;
  pan?: { x: number; y: number };
  compact?: boolean;
  onPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerMove?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerUp?: (e: React.PointerEvent<HTMLDivElement>) => void;
  isDragging?: boolean;
}

const SHAPE_CLIP_MAP: Record<
  ClockShapeType,
  { borderRadius?: string; clipPath?: string }
> = {
  circle: { borderRadius: '50%' },
  'square-round': { borderRadius: '26%' },
  square: { borderRadius: '14%' },
  leaf: { borderRadius: '8% 62% 8% 62%' },
  curved: { borderRadius: '38% 12% 38% 12%' },
  symmetrical: {
    clipPath: 'polygon(18% 4%, 82% 4%, 96% 18%, 96% 82%, 82% 96%, 18% 96%, 4% 82%, 4% 18%)',
  },
  floral: {
    clipPath:
      'polygon(50% 2%, 65% 10%, 82% 8%, 90% 22%, 98% 36%, 92% 52%, 98% 68%, 88% 82%, 78% 94%, 62% 92%, 50% 98%, 38% 92%, 22% 94%, 12% 82%, 2% 68%, 8% 52%, 2% 36%, 10% 22%, 18% 8%, 35% 10%)',
  },
  heart: {
    clipPath:
      'path("M 50 92 C 47 90 6 63 6 33 C 6 16 19 6 33 6 C 42 6 48 11 50 17 C 52 11 58 6 67 6 C 81 6 94 16 94 33 C 94 63 53 90 50 92 Z")',
  },
};

export const ClockPhotoDialPreview: React.FC<ClockPhotoDialPreviewProps> = ({
  titleOrId,
  photoSrc,
  zoom = 1,
  pan = { x: 0, y: 0 },
  compact = false,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  isDragging = false,
}) => {
  const shape = detectClockShape(titleOrId);
  const maskStyle = SHAPE_CLIP_MAP[shape] || SHAPE_CLIP_MAP.circle;
  const isSvgHeart = shape === 'heart';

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
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: compact ? 6 : 16,
        userSelect: 'none',
        touchAction: onPointerDown ? 'none' : 'auto',
        cursor: onPointerDown ? (isDragging ? 'grabbing' : 'grab') : 'inherit',
      }}
    >
      {/* Clock Acrylic Body Silhouette */}
      <div
        style={{
          position: 'relative',
          width: compact ? '100%' : 'min(420px, 92%)',
          aspectRatio: '1 / 1',
          maxHeight: '100%',
          filter: 'drop-shadow(0 14px 28px rgba(28, 25, 23, 0.22))',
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
  );
};
