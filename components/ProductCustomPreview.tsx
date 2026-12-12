'use client';

import React from 'react';
import {
  detectPhotoGridCount,
  getProductCollageLayout,
  isClockItem,
  isPhotoCustomizableProduct,
} from '@/lib/photo-utils';
import { ClockPhotoDialPreview } from './ClockPhotoDialPreview';

interface ProductCustomPreviewProps {
  product: {
    id: string;
    title: string;
    category: string;
    image: string;
  };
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
  customPhoto,
  customPhotos,
  photoZoom = 1,
  photoPan = { x: 0, y: 0 },
  imgClassName,
  imgStyle,
  loading = 'lazy',
}) => {
  const effectivePhotos =
    customPhotos && customPhotos.length > 0
      ? customPhotos.filter(Boolean)
      : customPhoto
      ? [customPhoto]
      : [];

  const canCustom = isPhotoCustomizableProduct(product.category, product.title);
  const isClock = isClockItem(product.category, product.title);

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

  if (isClock) {
    return (
      <ClockPhotoDialPreview
        titleOrId={`${product.id} ${product.title}`}
        photoSrc={effectivePhotos[0]}
        zoom={photoZoom}
        pan={photoPan}
        compact
      />
    );
  }

  const slotCount = detectPhotoGridCount(product.title, product.category);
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
