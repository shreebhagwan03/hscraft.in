'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Product } from '@/lib/products-data';
import { useCart } from '@/context/CartContext';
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
  RotateCcw,
  SlidersHorizontal,
  Check,
} from 'lucide-react';

interface PDPWalkthrough3DProps {
  products: Product[];
  currentProductId: string;
}

// 3D Spatial coordinates for 8 gallery corridor exhibits
interface CorridorSlot {
  x: number;
  y: number;
  baseZ: number;
  rotY: number;
  label: string;
  roomName: string;
}

const CORRIDOR_SLOTS: CorridorSlot[] = [
  { x: -310, y: -20, baseZ: -250, rotY: 18, label: 'Atelier Bay 1 • Left Wall', roomName: 'Bespoke Frames Gallery' },
  { x: 310, y: 15, baseZ: -750, rotY: -18, label: 'Atelier Bay 2 • Right Wall', roomName: 'Bespoke Frames Gallery' },
  { x: -310, y: 25, baseZ: -1300, rotY: 16, label: 'Atelier Bay 3 • Left Wall', roomName: 'Bespoke Frames Gallery' },
  { x: 0, y: -10, baseZ: -1900, rotY: 0, label: 'Center Stage • Grand Pedestal', roomName: 'Masterpiece Rotunda' },
  { x: 310, y: -15, baseZ: -2500, rotY: -18, label: 'Atelier Bay 4 • Right Wall', roomName: 'Imperial Hampers Salon' },
  { x: -310, y: 20, baseZ: -3100, rotY: 16, label: 'Atelier Bay 5 • Left Wall', roomName: 'Imperial Hampers Salon' },
  { x: 310, y: -10, baseZ: -3700, rotY: -18, label: 'Atelier Bay 6 • Right Wall', roomName: 'Imperial Hampers Salon' },
  { x: 0, y: 5, baseZ: -4300, rotY: 0, label: 'Grand Finale • Imperial Treasure', roomName: 'Private Vault Chamber' },
];

export const PDPWalkthrough3D: React.FC<PDPWalkthrough3DProps> = ({
  products,
  currentProductId,
}) => {
  const router = useRouter();
  const { addToCart, isWishlisted, toggleWishlist, customPhoto, photoZoom, photoPan } = useCart();
  const trackRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeMode, setActiveMode] = useState<'3d' | 'grid'>('3d');
  const [isMobile, setIsMobile] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [addedId, setAddedId] = useState<string | null>(null);
  const lastChimeIndexRef = useRef(-1);

  // Take top 8 products (excluding current)
  const corridorProducts = products
    .filter((p) => p.id !== currentProductId)
    .slice(0, 8);

  // Mobile detection
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Scroll listener for 3D track
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search).get('depth');
      if (p !== null) {
        const val = parseFloat(p);
        if (!isNaN(val)) {
          setScrollProgress(Math.max(0, Math.min(1, val)));
          const currentCamZ = val * 4500;
          let closestIdx = 0;
          let minDiff = 999999;
          CORRIDOR_SLOTS.forEach((slot, idx) => {
            const z = slot.baseZ + currentCamZ;
            const diff = Math.abs(z);
            if (diff < minDiff) {
              minDiff = diff;
              closestIdx = idx;
            }
          });
          setFocusedIndex(closestIdx);
        }
      }
    }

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
          const trackHeight = rect.height - window.innerHeight;
          if (trackHeight <= 0) {
            ticking = false;
            return;
          }

          // Calculate progress from 0 to 1
          const stickyTop = 80;
          const scrolledPast = stickyTop - rect.top;
          const rawProgress = scrolledPast / trackHeight;
          const clamped = Math.max(0, Math.min(1, rawProgress));
          setScrollProgress(clamped);

          // Determine which item is currently closest to Z=0
          const currentCamZ = clamped * 4500;
          let closestIdx = 0;
          let minDiff = 999999;
          CORRIDOR_SLOTS.forEach((slot, idx) => {
            const z = slot.baseZ + currentCamZ;
            const diff = Math.abs(z);
            if (diff < minDiff) {
              minDiff = diff;
              closestIdx = idx;
            }
          });
          setFocusedIndex(closestIdx);

          // Play subtle chime when switching to next focal item
          if (closestIdx !== lastChimeIndexRef.current && minDiff < 200) {
            lastChimeIndexRef.current = closestIdx;
            sounds.playPop(480 + closestIdx * 25);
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
        particleCount: 40,
        spread: 60,
        origin: { y: 0.65 },
        colors: ['#d4af37', '#e0be67', '#ffffff'],
      });
    } catch {}
  };

  const currentRoomName =
    CORRIDOR_SLOTS[focusedIndex]?.roomName || 'Bespoke Atelier Gallery';
  const currentSlotLabel =
    CORRIDOR_SLOTS[focusedIndex]?.label || 'Atelier Exhibit';

  return (
    <section className="pdp-3d-walkthrough-section">
      {/* SECTION HEADER & MODE TOGGLE */}
      <div className="pdp-3d-section-topbar">
        <div className="pdp-3d-header-left">
          <div className="pdp-3d-pill-tag">
            <Compass className="w-3.5 h-3.5 text-amber-700 animate-spin-slow" />
            <span>3D Z-Axis Tunnel Walkthrough</span>
          </div>
          <h2 className="pdp-3d-title">
            Walk Inside The HSCraft Gallery
          </h2>
          <p className="pdp-3d-subtitle">
            Scroll down to walk forward into the 3D gallery aisle. Artworks glide past your eyes in real depth.
          </p>
        </div>

        <div className="pdp-3d-mode-switch">
          <button
            type="button"
            className={`pdp-mode-btn ${activeMode === '3d' ? 'active' : ''}`}
            onClick={() => {
              setActiveMode('3d');
              sounds.playPop(520);
            }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>3D Walkthrough</span>
          </button>
          <button
            type="button"
            className={`pdp-mode-btn ${activeMode === 'grid' ? 'active' : ''}`}
            onClick={() => {
              setActiveMode('grid');
              sounds.playPop(480);
            }}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Standard Grid</span>
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 3D WALKTHROUGH MODE (STICKY TRACK WITH Z-AXIS PROJECTION)             */}
      {/* ===================================================================== */}
      {activeMode === '3d' && (
        <div ref={trackRef} className="pdp-3d-scroll-track">
          <div className="pdp-3d-sticky-viewport">

            {/* HEADS-UP DISPLAY (HUD) */}
            <div className="pdp-3d-hud-bar">
              <div className="pdp-3d-hud-left">
                <span className="pdp-3d-hud-indicator-dot" />
                <span className="pdp-3d-hud-room">{currentRoomName}</span>
                <span className="pdp-3d-hud-divider">•</span>
                <span className="pdp-3d-hud-exhibit">{currentSlotLabel}</span>
              </div>

              {/* Progress Steps 1-8 */}
              <div className="pdp-3d-hud-steps">
                {CORRIDOR_SLOTS.map((_, i) => (
                  <div
                    key={i}
                    className={`pdp-3d-hud-step-pip ${
                      i === focusedIndex
                        ? 'current'
                        : i < focusedIndex
                        ? 'passed'
                        : 'upcoming'
                    }`}
                    title={`Exhibit ${i + 1}`}
                  />
                ))}
                <span className="pdp-3d-hud-step-text">
                  {focusedIndex + 1} / {CORRIDOR_SLOTS.length}
                </span>
              </div>

              <div className="pdp-3d-hud-right">
                <span className="pdp-3d-hud-meter">
                  Depth: {(scrollProgress * 42).toFixed(1)}m
                </span>
              </div>
            </div>

            {/* 3D PERSPECTIVE CORRIDOR STAGE */}
            <div className="pdp-3d-stage">

              {/* 3D Atmospheric Depth Walls & Ambient Light */}
              <div className="pdp-3d-corridor-walls">
                <div className="pdp-3d-wall left" />
                <div className="pdp-3d-wall right" />
                <div
                  className="pdp-3d-floor"
                  style={{
                    backgroundPosition: `center ${scrollProgress * 900}px`,
                  }}
                />
                <div className="pdp-3d-ceiling-glow" />
                <div className="pdp-3d-vanishing-portal" />
              </div>

              {/* 3D ITEMS PLACED IN Z-DEPTH TUNNEL */}
              <div className="pdp-3d-items-tunnel">
                {corridorProducts.map((item, index) => {
                  const slot = CORRIDOR_SLOTS[index] || CORRIDOR_SLOTS[0];
                  // As scrollProgress goes from 0 to 1, camera advances by 4500px
                  const currentZ = slot.baseZ + scrollProgress * 4500;

                  // Mobile positioning adjustments
                  const xOffset = isMobile ? slot.x * 0.38 : slot.x;
                  const yOffset = slot.y;
                  const rotY = isMobile ? slot.rotY * 0.5 : slot.rotY;

                  // Dynamic visibility, scale, opacity and blur
                  let opacity = 0;
                  let scale = 1;
                  let blur = 0;
                  let pointerEvents: 'auto' | 'none' = 'none';
                  const isCurrentFocal = index === focusedIndex && Math.abs(currentZ) < 220;

                  if (currentZ < -1800) {
                    // Too far in the distance
                    opacity = 0;
                    pointerEvents = 'none';
                  } else if (currentZ < -350) {
                    // Approaching in distance
                    const progressIn = (currentZ + 1800) / 1450;
                    opacity = Math.max(0, Math.min(0.95, progressIn));
                    blur = Math.max(0, (-currentZ - 350) / 300);
                    scale = 0.55 + progressIn * 0.45;
                    pointerEvents = opacity > 0.12 ? 'auto' : 'none';
                  } else if (currentZ <= 150) {
                    // IN FOCUS SWEET SPOT! (Right in front of the viewer)
                    opacity = 1;
                    blur = 0;
                    scale = isCurrentFocal ? 1.05 : 1.0;
                    pointerEvents = 'auto';
                  } else if (currentZ <= 650) {
                    // Moving past the viewer / exiting behind camera
                    const progressOut = (currentZ - 150) / 500;
                    opacity = Math.max(0, 1 - progressOut);
                    scale = 1.05 + progressOut * 0.65;
                    blur = progressOut * 3;
                    pointerEvents = currentZ <= 240 ? 'auto' : 'none';
                  } else {
                    // Fully behind the camera
                    opacity = 0;
                    pointerEvents = 'none';
                  }

                  const discount = Math.round(
                    ((item.originalPrice - item.price) / item.originalPrice) * 100
                  );
                  const isAdded = addedId === item.id;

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
                      {/* CARD CONTENT */}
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
                        {/* Focus Ribbon */}
                        {isCurrentFocal && (
                          <div className="pdp-3d-card-focus-tag">
                            <Sparkles className="w-3 h-3 text-amber-600" />
                            <span>In Atelier Focus</span>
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

                        <div className="pdp-3d-card-body">
                          <div className="pdp-3d-card-cat">{item.categoryName}</div>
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
                              className="pdp-3d-btn-add"
                              onClick={(e) => handleQuickAdd(item, e)}
                            >
                              {isAdded ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <ShoppingBag className="w-3.5 h-3.5" />
                              )}
                              <span>{isAdded ? 'Added ✓' : 'Add to Bag'}</span>
                            </button>
                            <Link
                              href={`/product/${item.id}`}
                              className="pdp-3d-btn-view"
                              onClick={(e) => e.stopPropagation()}
                              title="View Product Details"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* WALKING DIRECTION HELPER / FOOTER STATUS */}
              <div className="pdp-3d-walk-guide">
                {scrollProgress < 0.92 ? (
                  <div className="pdp-3d-scroll-hint">
                    <span className="pdp-3d-footprint-icon">👣</span>
                    <span>Scroll down to continue walking into the gallery</span>
                    <ChevronDown className="w-4 h-4 animate-bounce text-amber-600" />
                  </div>
                ) : (
                  <div className="pdp-3d-end-banner">
                    <Sparkles className="w-4 h-4 text-amber-600" />
                    <span>You have walked through all 8 Atelier Masterpieces</span>
                    <Link href="/shop" className="pdp-3d-end-link">
                      <span>Explore Full Catalog</span>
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
      {/* STANDARD GRID MODE (FALLBACK / CLASSIC VIEW)                          */}
      {/* ===================================================================== */}
      {activeMode === 'grid' && (
        <div className="pdp-3d-standard-grid">
          <div className="pdp-rec-grid">
            {corridorProducts.map((item) => {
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

                    <button
                      type="button"
                      className="pdp-rec-btn-add"
                      onClick={(e) => handleQuickAdd(item, e)}
                    >
                      {isAdded ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <ShoppingBag className="w-3.5 h-3.5" />
                      )}
                      <span>{isAdded ? 'Added ✓' : 'Add to Bag'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
