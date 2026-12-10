'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { sounds } from '@/lib/audio';
import { useCart } from '@/context/CartContext';
import { useCatalog } from '@/context/CatalogContext';
import { Product, mixProductsAcrossCategories } from '@/lib/products-data';
import { isPhotoCustomizableProduct, isClockItem } from '@/lib/photo-utils';
import { ClockPhotoDialPreview } from './ClockPhotoDialPreview';
import { Quick3DProduct } from './Quick3DModal';
import {
  Sparkles,
  ShoppingBag,
  Eye,
  Star,
  Heart,
  Rotate3d,
  ArrowRight,
  Check,
  Upload,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';

interface AirborneCatalogProps {
  onOpenInspect: (product: Quick3DProduct) => void;
  onCustomizeFrame: () => void;
}

// Interactive 3D Tilt Floating Card with Framer Motion Row-Unfold Entrance
const FloatingTiltCard: React.FC<{
  product: Product;
  posInRow: number;
  colsInRow: number;
  onOpenInspect?: (p: Quick3DProduct) => void;
}> = ({ product, posInRow, colsInRow, onOpenInspect }) => {
  const router = useRouter();
  const { addToCart, toggleWishlist, isWishlisted, customPhoto, photoZoom, photoPan } = useCart();
  const cardRef = useRef<HTMLDivElement>(null);
  const canCustomPhoto = isPhotoCustomizableProduct(product.category, product.title);
  const isClock = isClockItem(product.category, product.title);
  const [transformStyle, setTransformStyle] = useState<string>('');
  const [added, setAdded] = useState(false);
  const wishlisted = isWishlisted(product.id);

  // Compute row entrance direction:
  // In a 5-card row (pos 0, 1, 2, 3, 4):
  // - pos 2 (center): zooms in from center (scale: 0.4 -> 1, x: 0)
  // - pos 0, 1 (left side): slide outward from right/center (+x -> 0)
  // - pos 3, 4 (right side): slide outward from left/center (-x -> 0)
  const centerIdx = (colsInRow - 1) / 2;
  const distFromCenter = posInRow - centerIdx;
  const isCenter = Math.abs(distFromCenter) < 0.01;
  const stepPx = colsInRow >= 5 ? 165 : colsInRow >= 3 ? 140 : 100;
  const initialX = isCenter ? 0 : -distFromCenter * stepPx;
  const initialScale = isCenter ? 0.38 : 0.78;
  const entryDelay = isCenter ? 0 : Math.abs(distFromCenter) * 0.07;

  const discount =
    product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  const firstSpec = product.specs ? product.specs.split('•')[0].trim() : 'Bespoke Atelier';

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotX = ((y - centerY) / centerY) * -8;
    const rotY = ((x - centerX) / centerX) * 8;

    setTransformStyle(
      `perspective(1000px) rotateX(${rotX}deg) rotateY(${rotY}deg) scale3d(1.02, 1.02, 1.02)`
    );
  };

  const handleMouseLeave = () => {
    setTransformStyle('perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)');
  };

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    sounds.playBoing();
    addToCart({
      id: product.id,
      title: product.title,
      category: product.categoryName,
      variant: 'BESPOKE 3D',
      price: product.price,
      image: customPhoto && canCustomPhoto ? customPhoto : product.image,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <motion.div
      variants={{
        hidden: {
          opacity: 0,
          x: initialX,
          scale: initialScale,
          y: isCenter ? 10 : 0,
        },
        visible: {
          opacity: 1,
          x: 0,
          scale: 1,
          y: 0,
          transition: {
            type: 'spring',
            stiffness: 135,
            damping: 18,
            mass: 0.85,
            delay: entryDelay,
          },
        },
      }}
      style={{
        position: 'relative',
        zIndex: isCenter ? 10 : Math.max(1, 8 - Math.round(Math.abs(distFromCenter) * 2)),
      }}
    >
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={() => {
          sounds.playPop(480);
          router.push(`/product/${product.id}`);
        }}
        style={{
          transform: transformStyle,
          transition: 'transform 0.15s ease-out',
          transformStyle: 'preserve-3d',
          cursor: 'pointer',
          height: '100%',
        }}
        className="airborne-card relative overflow-hidden group"
      >
        {/* Holographic Angle Sheen */}
        <div className="holographic-sheen" />

      {/* Floating Top Media View */}
      <div className={`airborne-media-wrap ${isClock ? 'is-clock-wrap' : ''}`}>
        {customPhoto && isClock ? (
          <ClockPhotoDialPreview
            titleOrId={`${product.id} ${product.title}`}
            photoSrc={customPhoto}
            zoom={photoZoom}
            pan={photoPan}
            compact
          />
        ) : (
          <img
            src={customPhoto && canCustomPhoto ? customPhoto : product.image}
            alt={product.title}
            className={`airborne-media-img ${isClock ? 'is-clock-img' : ''}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            style={
              customPhoto && canCustomPhoto
                ? {
                    transform: `translate(${photoPan.x}%, ${photoPan.y}%) scale(${photoZoom})`,
                    transition: 'transform 0.15s ease-out',
                  }
                : undefined
            }
          />
        )}

          {/* Floating Badge (e.g. Bestseller / Flagship) */}
          {product.badge && (
            <span className="airborne-card-badge-top">
              {product.badge}
            </span>
          )}

          {/* Discount Badge */}
          {discount > 0 && (
            <span className="airborne-card-discount-tag">
              {discount}% OFF
            </span>
          )}

          {/* Floating Wishlist Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              sounds.playPop(520);
              toggleWishlist(product.id);
            }}
            className={`airborne-card-wish-btn ${wishlisted ? 'active' : ''}`}
            aria-label="Wishlist"
            title={wishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
          >
            <Heart
              style={{
                width: 13,
                height: 13,
                fill: wishlisted ? '#f43f5e' : 'none',
                color: wishlisted ? '#f43f5e' : '#78716c',
              }}
            />
          </button>

          {/* 3D Inspect & View Tag Overlay on Hover */}
          <div className="airborne-media-overlay">
            <span className="airborne-inspect-tag">
              <Eye style={{ width: 13, height: 13 }} />
              <span>View 3D & Customizer</span>
            </span>
          </div>
        </div>

        {/* Product Meta */}
        <div className="airborne-card-meta">
          {/* Rating & Category Line */}
          <div className="airborne-card-rating">
            <div className="airborne-stars-wrap">
              <Star style={{ width: 11, height: 11, fill: '#f59e0b', color: '#f59e0b' }} />
              <span className="airborne-rating-num">{product.rating}</span>
              <span className="airborne-reviews-num">({product.reviews})</span>
            </div>
            <span className="airborne-cat-tag">{product.categoryName}</span>
          </div>

          {/* Title */}
          <h4 className="airborne-card-title-text" title={product.title}>
            {product.title}
          </h4>

          {/* Clean 1-Line Spec Chip */}
          <div className="airborne-spec-chip" title={product.specs}>
            <span className="spec-dot" />
            <span className="spec-text">{firstSpec}</span>
          </div>
        </div>

        {/* Pricing & Add Row */}
        <div className="airborne-card-bottom-row">
          <div className="airborne-card-pricing">
            <div className="airborne-price-line">
              <span className="airborne-card-cur-price">
                ₹{product.price.toLocaleString('en-IN')}
              </span>
              {product.originalPrice > product.price && (
                <span className="airborne-card-orig-price">
                  ₹{product.originalPrice.toLocaleString('en-IN')}
                </span>
              )}
            </div>
          </div>

          <div className="airborne-card-btn-group">
            <button
              onClick={handleAdd}
              className={`airborne-mini-add-btn ${added ? 'added' : ''}`}
              title="Add to Cart"
            >
              {added ? (
                <>
                  <Check style={{ width: 13, height: 13 }} />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingBag style={{ width: 13, height: 13 }} />
                  <span>Add</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                sounds.playPop(560);
                router.push(`/product/${product.id}`);
              }}
              className="airborne-mini-buy-btn"
              title="Buy Now"
            >
              <span>Buy</span>
              <ArrowRight style={{ width: 12, height: 12 }} />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export const AirborneCatalog: React.FC<AirborneCatalogProps> = ({
  onOpenInspect,
  onCustomizeFrame,
}) => {
  const { customPhoto, photoZoom, uploadGlobalPhotoFile, setGlobalCustomPhoto, setPhotoZoom, resetPhotoTransform } = useCart();
  const { products: activeProducts, categories: firestoreCategories } = useCatalog();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [colsPerRow, setColsPerRow] = useState<number>(5);

  useEffect(() => {
    const updateCols = () => {
      const w = window.innerWidth;
      if (w >= 1400) setColsPerRow(5);
      else if (w > 1100) setColsPerRow(4);
      else if (w > 768) setColsPerRow(3);
      else setColsPerRow(2);
    };
    updateCols();
    window.addEventListener('resize', updateCols);
    return () => window.removeEventListener('resize', updateCols);
  }, []);

  const categories = [
    { id: 'all', name: 'All Products' },
    ...firestoreCategories.slice(0, 8).map((c) => ({ id: c.id, name: c.name })),
  ];

  const filteredProducts =
    selectedCategory === 'all'
      ? mixProductsAcrossCategories(activeProducts, 15)
      : activeProducts
          .filter(
            (p) => p.category === selectedCategory || p.categoryName === selectedCategory
          )
          .slice(0, 15);

  // Split products into rows so EVERY row animates independently on scroll
  const productRows: Product[][] = [];
  for (let i = 0; i < filteredProducts.length; i += colsPerRow) {
    productRows.push(filteredProducts.slice(i, i + colsPerRow));
  }

  return (
    <section className="airborne-catalog-section">
      <div className="airborne-catalog-container">
        {/* Header */}
        <div className="airborne-catalog-header">
          <div className="hero-tag-pill" style={{ margin: '0 auto 12px' }}>
            <Sparkles style={{ width: 14, height: 14, color: '#b45309' }} />
            <span>HSCraft Store Collection</span>
          </div>
          <h2>Custom Gifts, Frames &amp; Home Decor</h2>
          <p>
            Browse personalized acrylic photo frames, photo collages, custom door nameplates, fridge magnets, keychains, and gifts crafted at HSCraft.
          </p>
        </div>

        {/* Category Pills with Framer Motion Layout */}
        <div className="airborne-cat-pills-row">
          {categories.map((cat) => (
            <motion.button
              key={cat.id}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                sounds.playPop(480);
                setSelectedCategory(cat.id);
              }}
              className={`airborne-cat-pill ${selectedCategory === cat.id ? 'active' : ''}`}
            >
              {cat.name}
            </motion.button>
          ))}
        </div>

        {/* Global Live Photo Upload & Zoom Sync Strip */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 26,
            padding: '10px 18px',
            borderRadius: 14,
            background: '#ffffff',
            border: '1px solid rgba(180, 140, 54, 0.25)',
            boxShadow: '0 4px 16px rgba(120, 80, 30, 0.06)',
            maxWidth: 760,
            marginLeft: 'auto',
            marginRight: 'auto',
          }}
        >
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 14px',
              borderRadius: 999,
              background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
              border: '1px dashed #d97706',
              color: '#92400e',
              fontSize: 12,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            <Upload style={{ width: 13, height: 13 }} />
            <span>
              {customPhoto
                ? '✓ Photo Synced on All Products • Change Photo'
                : 'Upload Photo Once → Preview on All Frames & Clocks'}
            </span>
            <input
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) {
                  await uploadGlobalPhotoFile(file);
                  sounds.playPop(560);
                  e.target.value = '';
                }
              }}
            />
          </label>

          {customPhoto && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                onClick={() => setPhotoZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))}
                title="Zoom Out"
                style={{ width: 28, height: 28, borderRadius: 7, border: '1px solid #d6d3d1', background: '#faf8f5', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <ZoomOut style={{ width: 13, height: 13, color: '#44403c' }} />
              </button>
              <span style={{ fontSize: 11.5, fontWeight: 800, fontFamily: 'monospace', color: '#b45309', minWidth: 38, textAlign: 'center' }}>
                {Math.round(photoZoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setPhotoZoom((z) => Math.min(2.5, Number((z + 0.1).toFixed(2))))}
                title="Zoom In"
                style={{ width: 28, height: 28, borderRadius: 7, border: '1px solid #d6d3d1', background: '#faf8f5', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <ZoomIn style={{ width: 13, height: 13, color: '#44403c' }} />
              </button>
              <button
                type="button"
                onClick={resetPhotoTransform}
                title="Reset Zoom & Position"
                style={{ width: 28, height: 28, borderRadius: 7, border: '1px solid #e7e5e4', background: '#ffffff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <RotateCcw style={{ width: 13, height: 13, color: '#78716c' }} />
              </button>
              <button
                type="button"
                onClick={() => setGlobalCustomPhoto(null)}
                title="Remove Uploaded Photo"
                style={{ padding: '5px 10px', borderRadius: 8, border: '1px solid #fecaca', background: '#fff1f2', color: '#be123c', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {/* 3D Floating Rows — Each Row Animates Independently When Scrolled Into View */}
        {productRows.length > 0 ? (
          <div key={selectedCategory} className="airborne-rows-stack">
            {productRows.map((rowItems, rowIdx) => (
              <motion.div
                key={`${selectedCategory}-row-${rowIdx}-${colsPerRow}`}
                className="airborne-grid"
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.22 }}
              >
                {rowItems.map((prod, posInRow) => (
                  <FloatingTiltCard
                    key={prod.id}
                    product={prod}
                    posInRow={posInRow}
                    colsInRow={rowItems.length}
                    onOpenInspect={onOpenInspect}
                  />
                ))}
              </motion.div>
            ))}
          </div>
        ) : (
          <div
            style={{
              textAlign: 'center',
              padding: '38px 20px',
              borderRadius: 20,
              border: '1px dashed rgba(180, 140, 54, 0.35)',
              background: 'rgba(255, 255, 255, 0.78)',
              color: '#78716c',
              fontSize: 14,
              fontWeight: 600,
              marginTop: 18,
            }}
          >
            No products available yet. Add products from your store admin to display them here.
          </div>
        )}

        {/* View All Products in Shop Button */}
        <div className="airborne-view-all-row">
          <Link
            href="/shop"
            onClick={() => sounds.playPop(520)}
            className="airborne-explore-more-btn"
          >
            <Sparkles style={{ width: 15, height: 15 }} />
            <span>View All Products</span>
            <ArrowRight style={{ width: 15, height: 15 }} />
          </Link>
        </div>

        {/* Bottom Banner */}
        <div
          style={{
            marginTop: 64,
            padding: '36px 40px',
            borderRadius: 24,
            background: 'linear-gradient(135deg, #78350f 0%, #451a03 50%, #1c1917 100%)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 24,
            flexWrap: 'wrap',
            boxShadow: '0 20px 50px rgba(69, 26, 3, 0.25)',
            border: '1.5px solid rgba(212, 175, 55, 0.4)',
          }}
        >
          <div style={{ maxWidth: 620 }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: 2,
                textTransform: 'uppercase',
                color: '#fde047',
                display: 'block',
                marginBottom: 8,
              }}
            >
              Custom Photo Personalization
            </span>
            <h3
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '1.85rem',
                fontWeight: 700,
                margin: '0 0 10px 0',
                lineHeight: 1.25,
              }}
            >
              Want a custom frame with your personal photo?
            </h3>
            <p style={{ fontSize: 13.5, color: '#fef3c7', margin: 0, lineHeight: 1.6 }}>
              Upload your favorite photo to customize acrylic photo frames, wall collages, clocks, and keepsake gifts right on HSCraft.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <button
              onClick={() => {
                sounds.playPop(520);
                onCustomizeFrame();
              }}
              style={{
                padding: '14px 24px',
                borderRadius: 16,
                background: '#ffffff',
                color: '#78350f',
                fontWeight: 700,
                fontSize: 13.5,
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                boxShadow: '0 6px 20px rgba(0, 0, 0, 0.15)',
              }}
            >
              <Sparkles style={{ width: 16, height: 16, color: '#b45309' }} />
              <span>Customize Your Frame</span>
            </button>

            <Link
              href="/shop"
              style={{
                padding: '14px 24px',
                borderRadius: 16,
                background: 'rgba(255, 255, 255, 0.12)',
                color: '#ffffff',
                border: '1px solid rgba(212, 175, 55, 0.4)',
                fontWeight: 700,
                fontSize: 13.5,
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <span>Browse All Products</span>
              <ArrowRight style={{ width: 16, height: 16 }} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};
