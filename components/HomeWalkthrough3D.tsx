'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Product, mixProductsAcrossCategories } from '@/lib/products-data';
import { useCart } from '@/context/CartContext';
import { useCatalog } from '@/context/CatalogContext';
import { isPhotoCustomizableProduct, isClockItem } from '@/lib/photo-utils';
import { ClockPhotoDialPreview } from './ClockPhotoDialPreview';
import { sounds } from '@/lib/audio';
import {
  Sparkles,
  ShoppingBag,
  Heart,
  Star,
  ArrowRight,
  Eye,
  Compass,
  Layers,
  ChevronDown,
  SlidersHorizontal,
  Crown,
  Gift,
  Check,
} from 'lucide-react';

interface ExhibitSlot {
  x: number;
  y: number;
  baseZ: number;
  rotY: number;
  label: string;
  roomName: string;
  accentColor: string;
}

const EXHIBIT_SLOTS: ExhibitSlot[] = [
  { x: -330, y: -20, baseZ: -200, rotY: 18, label: 'Product 1 of 8', roomName: 'HSCraft Featured Collection', accentColor: '#d4af37' },
  { x: 330, y: 15, baseZ: -750, rotY: -18, label: 'Product 2 of 8', roomName: 'HSCraft Featured Collection', accentColor: '#b45309' },
  { x: -330, y: 25, baseZ: -1300, rotY: 16, label: 'Product 3 of 8', roomName: 'HSCraft Featured Collection', accentColor: '#e11d48' },
  { x: 0, y: -10, baseZ: -1900, rotY: 0, label: 'Product 4 of 8', roomName: 'HSCraft Featured Collection', accentColor: '#0284c7' },
  { x: 330, y: -15, baseZ: -2500, rotY: -18, label: 'Product 5 of 8', roomName: 'HSCraft Featured Collection', accentColor: '#2563eb' },
  { x: -330, y: 20, baseZ: -3100, rotY: 16, label: 'Product 6 of 8', roomName: 'HSCraft Featured Collection', accentColor: '#d97706' },
  { x: 330, y: -10, baseZ: -3700, rotY: -18, label: 'Product 7 of 8', roomName: 'HSCraft Featured Collection', accentColor: '#059669' },
  { x: 0, y: 5, baseZ: -4300, rotY: 0, label: 'Product 8 of 8', roomName: 'HSCraft Featured Collection', accentColor: '#f59e0b' },
];

export const HomeWalkthrough3D: React.FC = () => {
  const router = useRouter();
  const { addToCart, isWishlisted, toggleWishlist, customPhoto, photoZoom, photoPan } = useCart();
  const { products: firestoreProducts } = useCatalog();
  const trackRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeMode, setActiveMode] = useState<'3d' | 'grid'>('3d');
  const [isMobile, setIsMobile] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [addedId, setAddedId] = useState<string | null>(null);
  const lastChimeRef = useRef(-1);

  // Curated 8 mixed products across all categories for the 3D walking tour
  const tourProducts = mixProductsAcrossCategories(firestoreProducts, 8);

  // Responsive mobile check
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Scroll listener for sticky 3D walkthrough
  useEffect(() => {
    if (activeMode !== '3d') return;

    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          if (!trackRef.current) {
            ticking = false;
            return;
          }

          const rect = trackRef.current.getBoundingClientRect();
          const stickyTop = 75;
          const trackHeight = rect.height - window.innerHeight;

          if (trackHeight <= 0) {
            ticking = false;
            return;
          }

          const scrolledPast = stickyTop - rect.top;
          const rawProgress = scrolledPast / trackHeight;
          const clamped = Math.max(0, Math.min(1, rawProgress));
          setScrollProgress(clamped);

          // Find exhibit closest to the viewer (Z=0)
          const camZ = clamped * 4500;
          let closestIdx = 0;
          let minDiff = 999999;

          EXHIBIT_SLOTS.forEach((slot, idx) => {
            const z = slot.baseZ + camZ;
            const diff = Math.abs(z);
            if (diff < minDiff) {
              minDiff = diff;
              closestIdx = idx;
            }
          });
          setFocusedIndex(closestIdx);

          if (closestIdx !== lastChimeRef.current && minDiff < 200) {
            lastChimeRef.current = closestIdx;
            sounds.playPop(480 + closestIdx * 20);
          }

          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [activeMode]);

  const handleQuickAdd = async (product: Product, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    sounds.playPop(540);
    setAddedId(product.id);
    setTimeout(() => {
      setAddedId((prev) => (prev === product.id ? null : prev));
    }, 1800);
    addToCart({
      id: product.id,
      title: product.title,
      category: product.categoryName,
      variant: 'Standard Atelier Edition',
      price: product.price,
      image: product.image,
    });

    try {
      const confettiModule = (await import('canvas-confetti')) as any;
      const confetti = confettiModule.default || confettiModule;
      confetti({
        particleCount: 45,
        spread: 65,
        origin: { y: 0.65 },
        colors: ['#d4af37', '#e0be67', '#ffffff'],
      });
    } catch {}
  };

  const currentSlot = EXHIBIT_SLOTS[focusedIndex] || EXHIBIT_SLOTS[0];

  return (
    <div className="home-3d-walkthrough-wrapper">
      {/* SECTION TOP HEADER */}
      <div className="home-3d-top-header">
        <div className="section-header-centered story-fade-in" style={{ marginBottom: 16 }}>
          <div className="section-number-pill" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, margin: '0 auto 12px' }}>
            <Compass className="w-3.5 h-3.5 text-amber-600 animate-spin-slow" />
            <span>HSCraft Featured Products</span>
          </div>
          <h2 className="section-title-luxury">
            Explore Our Top Custom Gifts &amp; Frames
          </h2>
          <p className="section-subtitle-luxury">
            Scroll through popular acrylic photo frames, personalized gifts, nameplates, fridge magnets, and keepsakes from HSCraft.
          </p>
        </div>

        {/* View Switcher */}
        <div className="home-3d-mode-container">
          <button
            type="button"
            className={`home-mode-btn ${activeMode === '3d' ? 'active' : ''}`}
            onClick={() => {
              setActiveMode('3d');
              sounds.playPop(520);
            }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>3D Showcase</span>
          </button>
          <button
            type="button"
            className={`home-mode-btn ${activeMode === 'grid' ? 'active' : ''}`}
            onClick={() => {
              setActiveMode('grid');
              sounds.playPop(480);
            }}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Grid View</span>
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 3D WALKTHROUGH TRACK (STICKY PINNED STAGE)                            */}
      {/* ===================================================================== */}
      {activeMode === '3d' && (
        <div ref={trackRef} className="pdp-3d-scroll-track" style={{ height: '390vh' }}>
          <div className="pdp-3d-sticky-viewport">

            {/* LIVE HUD BAR */}
            <div className="pdp-3d-hud-bar">
              <div className="pdp-3d-hud-left">
                <span
                  className="pdp-3d-hud-indicator-dot"
                  style={{
                    backgroundColor: currentSlot.accentColor,
                    boxShadow: `0 0 10px ${currentSlot.accentColor}`,
                  }}
                />
                <span className="pdp-3d-hud-room">{currentSlot.roomName}</span>
                <span className="pdp-3d-hud-divider">•</span>
                <span className="pdp-3d-hud-exhibit">{currentSlot.label}</span>
              </div>

              {/* Progress 1-8 Pips */}
              <div className="pdp-3d-hud-steps">
                {EXHIBIT_SLOTS.map((slot, i) => (
                  <div
                    key={i}
                    className={`pdp-3d-hud-step-pip ${
                      i === focusedIndex
                        ? 'current'
                        : i < focusedIndex
                        ? 'passed'
                        : 'upcoming'
                    }`}
                    style={
                      i === focusedIndex
                        ? { background: slot.accentColor, boxShadow: `0 0 10px ${slot.accentColor}` }
                        : {}
                    }
                    title={`Exhibit ${i + 1}`}
                  />
                ))}
                <span className="pdp-3d-hud-step-text">
                  {focusedIndex + 1} / {EXHIBIT_SLOTS.length}
                </span>
              </div>

              <div className="pdp-3d-hud-right">
                <span className="pdp-3d-hud-meter">
                  Scroll: {Math.round(scrollProgress * 100)}%
                </span>
              </div>
            </div>

            {/* 3D CORRIDOR STAGE */}
            <div className="pdp-3d-stage">

              {/* Perspective Walls, Floor & Spotlight */}
              <div className="pdp-3d-corridor-walls">
                <div className="pdp-3d-wall left" />
                <div className="pdp-3d-wall right" />
                <div
                  className="pdp-3d-floor"
                  style={{
                    backgroundPosition: `center ${scrollProgress * 1000}px`,
                  }}
                />
                <div className="pdp-3d-ceiling-glow" />
                <div className="pdp-3d-vanishing-portal" />
              </div>

              {/* 3D EXHIBIT CARDS */}
              <div className="pdp-3d-items-tunnel">
                {tourProducts.map((item, index) => {
                  const slot = EXHIBIT_SLOTS[index] || EXHIBIT_SLOTS[0];
                  // Camera advances forward by 4500px as user scrolls
                  const currentZ = slot.baseZ + scrollProgress * 4500;

                  const xOffset = isMobile ? 0 : slot.x;
                  const yOffset = isMobile ? slot.y * 0.45 : slot.y;
                  const rotY = isMobile ? 0 : slot.rotY;

                  let opacity = 0;
                  let scale = 1;
                  let blur = 0;
                  let pointerEvents: 'auto' | 'none' = 'none';
                  const isCurrentFocal = index === focusedIndex && Math.abs(currentZ) < 220;

                  if (currentZ < -1900) {
                    opacity = 0;
                    pointerEvents = 'none';
                  } else if (currentZ < -350) {
                    const progressIn = (currentZ + 1900) / 1550;
                    opacity = Math.max(0, Math.min(0.95, progressIn));
                    blur = Math.max(0, (-currentZ - 350) / 320);
                    scale = 0.52 + progressIn * 0.48;
                    pointerEvents = opacity > 0.12 ? 'auto' : 'none';
                  } else if (currentZ <= 150) {
                    opacity = 1;
                    blur = 0;
                    scale = isCurrentFocal ? 1.05 : 1.0;
                    pointerEvents = 'auto';
                  } else if (currentZ <= 650) {
                    const progressOut = (currentZ - 150) / 500;
                    opacity = Math.max(0, 1 - progressOut);
                    scale = 1.05 + progressOut * 0.65;
                    blur = progressOut * 3;
                    pointerEvents = currentZ <= 240 ? 'auto' : 'none';
                  } else {
                    opacity = 0;
                    pointerEvents = 'none';
                  }

                  const discount = Math.round(
                    ((item.originalPrice - item.price) / item.originalPrice) * 100
                  );
                  const isAdded = addedId === item.id;
                  const wishlisted = isWishlisted(item.id);

                  return (
                    <div
                      key={item.id}
                      className={`pdp-3d-corridor-item ${isCurrentFocal ? 'in-focus' : ''}`}
                      style={{
                        transform: `translate3d(${xOffset}px, ${yOffset}px, ${currentZ}px) rotateY(${rotY}deg) scale(${scale})`,
                        opacity,
                        filter: blur > 0.1 ? `blur(${blur}px)` : 'none',
                        pointerEvents,
                        zIndex: Math.round(2000 + currentZ),
                      }}
                    >
                      <div
                        className="pdp-3d-card-inner"
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          sounds.playPop(540);
                          router.push(`/product/${item.id}`);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            router.push(`/product/${item.id}`);
                          }
                        }}
                      >
                        {isCurrentFocal && (
                          <div
                            className="pdp-3d-card-focus-tag"
                            style={{
                              borderColor: slot.accentColor,
                              boxShadow: `0 4px 12px rgba(180, 83, 9, 0.16), 0 0 10px ${slot.accentColor}33`,
                            }}
                          >
                            <Sparkles className="w-3 h-3 text-amber-600" />
                            <span>Featured Item</span>
                          </div>
                        )}

                        <div className="pdp-3d-card-media">
                          {customPhoto && isClockItem(item.category, item.title) ? (
                            <ClockPhotoDialPreview
                              titleOrId={`${item.id} ${item.title}`}
                              photoSrc={customPhoto}
                              zoom={photoZoom}
                              pan={photoPan}
                              compact
                            />
                          ) : (
                            <img
                              src={
                                customPhoto && isPhotoCustomizableProduct(item.category, item.title)
                                  ? customPhoto
                                  : item.image
                              }
                              alt={item.title}
                              style={
                                customPhoto && isPhotoCustomizableProduct(item.category, item.title)
                                  ? { transform: `translate(${photoPan.x}%, ${photoPan.y}%) scale(${photoZoom})` }
                                  : undefined
                              }
                            />
                          )}
                          <span className="pdp-3d-card-badge">{item.badge}</span>
                          <button
                            type="button"
                            className="pdp-3d-card-wish"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              sounds.playPop(480);
                              toggleWishlist(item.id);
                            }}
                            title={wishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
                            aria-label={wishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
                          >
                            <Heart
                              className={`w-3.5 h-3.5 ${
                                wishlisted
                                  ? 'fill-rose-500 text-rose-500'
                                  : 'text-stone-700'
                              }`}
                            />
                          </button>
                        </div>

                        <div className="pdp-3d-card-body">
                          <div
                            className="pdp-3d-card-cat"
                            style={{ color: slot.accentColor }}
                          >
                            {item.categoryName}
                          </div>
                          <Link
                            href={`/product/${item.id}`}
                            className="pdp-3d-card-title"
                            title={item.title}
                            onClick={(e) => e.stopPropagation()}
                          >
                            {item.title}
                          </Link>

                          <div className="pdp-3d-card-rating">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            <span style={{ fontWeight: 800, color: '#1c1917' }}>
                              {item.rating || 5.0}
                            </span>
                            <span>({item.reviews || 95} reviews)</span>
                          </div>

                          <div className="pdp-3d-card-price">
                            <span className="curr">₹{item.price.toLocaleString('en-IN')}</span>
                            <span className="orig">₹{item.originalPrice.toLocaleString('en-IN')}</span>
                            {discount > 0 && <span className="save">Save {discount}%</span>}
                          </div>

                          <div className="pdp-3d-card-actions">
                            <button
                              type="button"
                              className={`pdp-3d-btn-add ${isAdded ? 'added' : ''}`}
                              onClick={(e) => handleQuickAdd(item, e)}
                            >
                              {isAdded ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <ShoppingBag className="w-3.5 h-3.5" />
                              )}
                              <span>{isAdded ? 'Added' : 'Add to Cart'}</span>
                            </button>
                            <Link
                              href={`/product/${item.id}`}
                              className="pdp-3d-btn-buy"
                              onClick={(e) => {
                                e.stopPropagation();
                                sounds.playPop(560);
                              }}
                              title="Buy Now"
                            >
                              <span>Buy Now</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* WALKING DIRECTION GUIDE */}
              <div className="pdp-3d-walk-guide">
                {scrollProgress < 0.92 ? (
                  <div className="pdp-3d-scroll-hint">
                    <span className="pdp-3d-footprint-icon">✨</span>
                    <span>Scroll down to browse more HSCraft products</span>
                    <ChevronDown className="w-4 h-4 animate-bounce text-amber-600" />
                  </div>
                ) : (
                  <div className="pdp-3d-end-banner">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>Explore all custom frames, gifts, and keepsakes in our store</span>
                    <Link href="/shop" className="pdp-3d-end-link">
                      <span>View All Products</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* STANDARD SHOWCASE GRID MODE                                           */}
      {/* ===================================================================== */}
      {activeMode === 'grid' && (
        <div className="pdp-3d-standard-grid" style={{ maxWidth: 1280, margin: '20px auto 0', padding: '0 20px' }}>
          <div className="pdp-rec-grid">
            {tourProducts.map((item) => {
              const itemDiscount = Math.round(
                ((item.originalPrice - item.price) / item.originalPrice) * 100
              );
              const isAdded = addedId === item.id;
              return (
                <div
                  key={item.id}
                  className="pdp-rec-card"
                  style={{ cursor: 'pointer' }}
                  onClick={() => {
                    sounds.playPop(540);
                    router.push(`/product/${item.id}`);
                  }}
                >
                  <div className="pdp-rec-card-media">
                    {customPhoto && isClockItem(item.category, item.title) ? (
                      <ClockPhotoDialPreview
                        titleOrId={`${item.id} ${item.title}`}
                        photoSrc={customPhoto}
                        zoom={photoZoom}
                        pan={photoPan}
                        compact
                      />
                    ) : (
                      <img
                        src={
                          customPhoto && isPhotoCustomizableProduct(item.category, item.title)
                            ? customPhoto
                            : item.image
                        }
                        alt={item.title}
                        style={
                          customPhoto && isPhotoCustomizableProduct(item.category, item.title)
                            ? { transform: `translate(${photoPan.x}%, ${photoPan.y}%) scale(${photoZoom})` }
                            : undefined
                        }
                      />
                    )}
                    <span className="pdp-rec-badge">{item.badge}</span>
                    <button
                      type="button"
                      className="pdp-rec-wish-btn"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        sounds.playPop(480);
                        toggleWishlist(item.id);
                      }}
                      title="Wishlist"
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${
                          isWishlisted(item.id)
                            ? 'fill-rose-500 text-rose-500'
                            : 'text-stone-700'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="pdp-rec-body">
                    <Link
                      href={`/product/${item.id}`}
                      className="pdp-rec-item-title"
                      title={item.title}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {item.title}
                    </Link>

                    <div className="pdp-rec-rating-row">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span style={{ fontWeight: 800, color: '#1c1917' }}>{item.rating || 5.0}</span>
                      <span>({item.reviews || 120})</span>
                    </div>

                    <div className="pdp-rec-price-row">
                      <span className="curr-price">₹{item.price.toLocaleString('en-IN')}</span>
                      <span className="orig-price">₹{item.originalPrice.toLocaleString('en-IN')}</span>
                      {itemDiscount > 0 && <span className="save-tag">Save {itemDiscount}%</span>}
                    </div>

                    <div className="pdp-rec-actions">
                      <button
                        type="button"
                        className={`pdp-rec-btn-add ${isAdded ? 'added' : ''}`}
                        onClick={(e) => handleQuickAdd(item, e)}
                      >
                        {isAdded ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <ShoppingBag className="w-3.5 h-3.5" />
                        )}
                        <span>{isAdded ? 'Added' : 'Add to Cart'}</span>
                      </button>
                      <Link
                        href={`/product/${item.id}`}
                        className="pdp-rec-btn-buy"
                        onClick={(e) => {
                          e.stopPropagation();
                          sounds.playPop(560);
                        }}
                      >
                        <span>Buy Now</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
