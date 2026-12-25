'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, AnimatePresence } from 'framer-motion';
import { useCart } from '@/context/CartContext';
import { useCatalog } from '@/context/CatalogContext';
import { ProductCustomPreview } from '@/components/ProductCustomPreview';
import { sounds } from '@/lib/audio';
import {
  Gift,
  Sparkles,
  ShoppingCart,
  Heart,
  Star,
  ChevronRight,
  ChevronLeft,
  Zap,
  Eye,
  ArrowRight,
  Lock,
  Unlock,
  Check,
} from 'lucide-react';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

// Multi-directional energetic celebration confetti blast
const fireExplosionConfetti = async () => {
  if (typeof window === 'undefined') return;
  try {
    const confettiModule = await import('canvas-confetti');
    const confettiFn = (confettiModule as any).default || confettiModule;

    // Left cannon burst
    confettiFn({
      particleCount: 55,
      angle: 60,
      spread: 75,
      origin: { x: 0.35, y: 0.52 },
      colors: ['#d4af37', '#e11d48', '#fde047', '#fed7aa', '#ffffff'],
    });

    // Right cannon burst
    confettiFn({
      particleCount: 55,
      angle: 120,
      spread: 75,
      origin: { x: 0.65, y: 0.52 },
      colors: ['#d4af37', '#e11d48', '#fde047', '#fed7aa', '#ffffff'],
    });

    // Central upward shower
    confettiFn({
      particleCount: 45,
      spread: 110,
      origin: { x: 0.5, y: 0.48 },
      colors: ['#f59e0b', '#be123c', '#ffffff'],
    });
  } catch {}
};

export interface BagProduct {
  id: string;
  title: string;
  category: string;
  categorySlug?: string;
  price: number;
  originalPrice: number;
  image: string;
  badge: string;
  rating: number;
  reviews: number;
  specs: string;
  description: string;
  accentColor: string;
}

const BAG_ACCENT_COLORS = ['#e11d48', '#0284c7', '#ec4899', '#d4af37', '#64748b', '#f59e0b', '#b88652', '#a855f7'];
export const BAG_SURPRISE_PRODUCTS: BagProduct[] = [];

// 12 Explosive Flying Shards ("Parkhache") with specific radial vectors
const EXPLOSIVE_SHARDS = [
  { id: 0, angle: -80, dist: 390, rot: -280, width: 36, height: 26, bg: 'linear-gradient(135deg, #e11d48, #881337)', borderRadius: '6px 2px 8px 3px' },
  { id: 1, angle: -50, dist: 470, rot: 340, width: 22, height: 50, bg: 'linear-gradient(135deg, #fef08a, #d4af37, #996515)', borderRadius: '4px' },
  { id: 2, angle: -20, dist: 430, rot: -210, width: 42, height: 28, bg: 'linear-gradient(135deg, #be123c, #9f1239)', borderRadius: '8px 4px 12px 2px' },
  { id: 3, angle: 15, dist: 460, rot: 290, width: 24, height: 52, bg: 'linear-gradient(180deg, #fef08a, #d4af37)', borderRadius: '2px 8px 4px 6px' },
  { id: 4, angle: 55, dist: 420, rot: -320, width: 40, height: 32, bg: 'linear-gradient(135deg, #e11d48, #be123c)', borderRadius: '10px 2px 6px 4px' },
  { id: 5, angle: 95, dist: 480, rot: 260, width: 22, height: 44, bg: 'linear-gradient(135deg, #d4af37, #78350f)', borderRadius: '4px' },
  { id: 6, angle: 135, dist: 400, rot: -350, width: 34, height: 26, bg: 'linear-gradient(135deg, #9f1239, #881337)', borderRadius: '4px 10px 2px 8px' },
  { id: 7, angle: 170, dist: 370, rot: 220, width: 46, height: 18, bg: 'linear-gradient(90deg, #fef08a, #d4af37)', borderRadius: '2px' },
  { id: 8, angle: -130, dist: 440, rot: -300, width: 30, height: 36, bg: 'linear-gradient(135deg, #e11d48, #4c0519)', borderRadius: '8px 2px 10px 4px' },
  { id: 9, angle: -160, dist: 390, rot: 270, width: 24, height: 46, bg: 'linear-gradient(180deg, #d4af37, #b45309)', borderRadius: '4px' },
  { id: 10, angle: -105, dist: 490, rot: -360, width: 38, height: 22, bg: 'linear-gradient(135deg, #fda4af, #e11d48)', borderRadius: '6px' },
  { id: 11, angle: 75, dist: 440, rot: 310, width: 32, height: 28, bg: 'linear-gradient(135deg, #fef08a, #aa771c)', borderRadius: '8px 4px 6px 2px' },
];

export const TumblingGiftBagSection: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);

  // References for Upright Box and its Explosive Fragments
  const boxAssemblyRef = useRef<HTMLDivElement>(null);
  const boxShadowRef = useRef<HTMLDivElement>(null);
  const boxLidRef = useRef<HTMLDivElement>(null);
  const boxFlapLeftRef = useRef<HTMLDivElement>(null);
  const boxFlapRightRef = useRef<HTMLDivElement>(null);
  const boxFlapFrontRef = useRef<HTMLDivElement>(null);
  const boxFlapBackRef = useRef<HTMLDivElement>(null);
  const shockwaveRef = useRef<HTMLDivElement>(null);
  const shockwaveRubyRef = useRef<HTMLDivElement>(null);
  const coreFlashRef = useRef<HTMLDivElement>(null);
  const shardsContainerRef = useRef<HTMLDivElement>(null);
  const productsOrbitRef = useRef<HTMLDivElement>(null);

  const [activeIdx, setActiveIdx] = useState(0);
  const [isExploded, setIsExploded] = useState(false);
  const [addedProductId, setAddedProductId] = useState<string | null>(null);
  const [viewportWidth, setViewportWidth] = useState(1200);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const activeIdxRef = useRef(0);
  const blastTlRef = useRef<gsap.core.Timeline | null>(null);
  const maxIdxRef = useRef(0);

  const selectCardIndex = (nextIdx: number) => {
    activeIdxRef.current = nextIdx;
    maxIdxRef.current = nextIdx;
    setActiveIdx(nextIdx);
  };

  useEffect(() => {
    const updateViewport = () => setViewportWidth(window.innerWidth);
    updateViewport();
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  // 3D Mouse Tilt for Closed Chest
  const [mouseTilt, setMouseTilt] = useState({ x: 0, y: 0 });

  const { addToCart, isWishlisted, toggleWishlist, customPhoto, customPhotos, photoZoom, photoPan } = useCart();
  const { products: firestoreProducts } = useCatalog();
  const bagProducts: BagProduct[] = React.useMemo(() => {
    const giftOnly = firestoreProducts
      .filter((p) => {
        const cat = p.category.toLowerCase();
        const catName = (p.categoryName || '').toLowerCase();
        return cat === 'gift-item' || cat.includes('gift') || catName.includes('gift');
      })
      .sort((a, b) => (b.price > 0 ? 1 : 0) - (a.price > 0 ? 1 : 0));

    return giftOnly.slice(0, 10).map((p, idx) => ({
      id: p.id,
      title: p.title,
      category: p.categoryName || p.category,
      categorySlug: p.category,
      price: p.price,
      originalPrice: p.originalPrice,
      image: p.image,
      badge: p.badge || p.categoryName || 'Curated',
      rating: p.rating || 5.0,
      reviews: p.reviews || 0,
      specs: p.specs,
      description: p.description,
      accentColor: BAG_ACCENT_COLORS[idx % BAG_ACCENT_COLORS.length],
    }));
  }, [firestoreProducts]);
  const bagCountRef = useRef(bagProducts.length);
  bagCountRef.current = bagProducts.length;
  const safeActiveIdx = bagProducts.length > 0 ? Math.min(activeIdx, bagProducts.length - 1) : 0;
  const activeProduct = bagProducts[safeActiveIdx];

  // Ref to ensure audio/confetti only fires once per downward scroll crossing
  const hasBlastedRef = useRef(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => cancelAnimationFrame(raf);
  }, [bagProducts.length]);

  const handleChestMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isExploded) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setMouseTilt({ x: x * 16, y: -y * 16 });
  };

  const handleChestMouseLeave = () => {
    setMouseTilt({ x: 0, y: 0 });
  };

  // Reset gift chest back to pristine closed state (when scrolling back up above section)
  const resetBoxToClosedState = () => {
    if (blastTlRef.current) {
      blastTlRef.current.kill();
      blastTlRef.current = null;
    }
    hasBlastedRef.current = false;
    setIsExploded(false);
    selectCardIndex(0);

    if (boxLidRef.current) gsap.set(boxLidRef.current, { clearProps: 'all' });
    if (boxFlapLeftRef.current) gsap.set(boxFlapLeftRef.current, { clearProps: 'all' });
    if (boxFlapRightRef.current) gsap.set(boxFlapRightRef.current, { clearProps: 'all' });
    if (boxFlapFrontRef.current) gsap.set(boxFlapFrontRef.current, { clearProps: 'all' });
    if (boxFlapBackRef.current) gsap.set(boxFlapBackRef.current, { clearProps: 'all' });
    if (shockwaveRef.current) gsap.set(shockwaveRef.current, { clearProps: 'all' });
    if (shockwaveRubyRef.current) gsap.set(shockwaveRubyRef.current, { clearProps: 'all' });
    if (coreFlashRef.current) gsap.set(coreFlashRef.current, { clearProps: 'all' });
    if (shardsContainerRef.current) {
      gsap.set(shardsContainerRef.current, { opacity: 0, visibility: 'hidden' });
      const shardEls = shardsContainerRef.current.children;
      for (let i = 0; i < shardEls.length; i++) {
        if (shardEls[i]) gsap.set(shardEls[i], { clearProps: 'all' });
      }
    }
    if (productsOrbitRef.current) {
      gsap.set(productsOrbitRef.current, { opacity: 0, visibility: 'hidden', pointerEvents: 'none' });
    }
  };

  // Trigger blast ritual (via click on chest, button, or scroll)
  const triggerBlastAnimation = () => {
    if (hasBlastedRef.current) return;
    hasBlastedRef.current = true;
    setIsExploded(true);
    sounds.playPop(580);
    fireExplosionConfetti();

    // GSAP Blast Timeline for instant click or scroll trigger!
    if (blastTlRef.current) {
      blastTlRef.current.kill();
    }
    const tl = gsap.timeline();
    blastTlRef.current = tl;
    if (boxLidRef.current) {
      tl.to(boxLidRef.current, { y: -380, x: -85, rotateZ: -55, scale: 0.6, opacity: 0, duration: 0.8, ease: 'power2.out' }, 0);
    }
    if (boxFlapLeftRef.current) {
      tl.to(boxFlapLeftRef.current, { x: -420, y: -110, rotateZ: -85, scale: 0.55, opacity: 0, duration: 0.8, ease: 'power2.out' }, 0);
    }
    if (boxFlapRightRef.current) {
      tl.to(boxFlapRightRef.current, { x: 420, y: -110, rotateZ: 85, scale: 0.55, opacity: 0, duration: 0.8, ease: 'power2.out' }, 0);
    }
    if (boxFlapFrontRef.current) {
      tl.to(boxFlapFrontRef.current, { y: 260, x: 35, rotateX: 88, scale: 0.55, opacity: 0, duration: 0.8, ease: 'power2.out' }, 0);
    }
    if (boxFlapBackRef.current) {
      tl.to(boxFlapBackRef.current, { y: 120, scale: 0.45, opacity: 0, duration: 0.7, ease: 'power2.out' }, 0);
    }
    if (shockwaveRef.current) {
      tl.fromTo(shockwaveRef.current, { scale: 0.2, opacity: 1 }, { scale: 4, opacity: 0, duration: 0.9, ease: 'power2.out' }, 0);
    }
    if (shockwaveRubyRef.current) {
      tl.fromTo(shockwaveRubyRef.current, { scale: 0.15, opacity: 1 }, { scale: 3.2, opacity: 0, duration: 0.85, ease: 'power2.out' }, 0.05);
    }
    if (coreFlashRef.current) {
      tl.fromTo(coreFlashRef.current, { scale: 1, opacity: 1 }, { scale: 3.5, opacity: 0, duration: 0.6, ease: 'power2.out' }, 0);
    }
    if (shardsContainerRef.current) {
      gsap.set(shardsContainerRef.current, { opacity: 1, visibility: 'visible' });
      const shardEls = shardsContainerRef.current.children;
      for (let i = 0; i < shardEls.length; i++) {
        const s = EXPLOSIVE_SHARDS[i];
        if (s && shardEls[i]) {
          const rad = (s.angle * Math.PI) / 180;
          const sx = Math.cos(rad) * s.dist;
          const sy = Math.sin(rad) * s.dist;
          tl.to(shardEls[i], { x: sx, y: sy, rotate: s.rot, opacity: 0, duration: 0.85, ease: 'power2.out' }, 0);
        }
      }
    }
    if (productsOrbitRef.current) {
      gsap.set(productsOrbitRef.current, { visibility: 'visible' });
      tl.to(productsOrbitRef.current, { opacity: 1, duration: 0.6, ease: 'power2.out', pointerEvents: 'auto' }, 0.2);
    }
  };

  const handleTriggerBlast = () => {
    triggerBlastAnimation();
  };

  const isMobileView = viewportWidth < 768;
  const isTabletView = viewportWidth >= 768 && viewportWidth < 1100;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const ctx = gsap.context(() => {
      if (isMobileView) {
        // Mobile: blast gift box once into view; DO NOT scrub cards horizontally on vertical scroll
        ScrollTrigger.create({
          trigger: container,
          start: 'top 80%',
          once: true,
          onEnter: () => {
            selectCardIndex(0);
            if (!hasBlastedRef.current) {
              triggerBlastAnimation();
            }
          },
        });
        return;
      }

      ScrollTrigger.create({
        trigger: container,
        start: 'top top',
        end: 'bottom bottom',
        invalidateOnRefresh: true,
        onEnter: () => {
          selectCardIndex(0);
        },
        onLeaveBack: () => {
          // Scrolled back up above Section 4: reset chest back to sealed state!
          resetBoxToClosedState();
        },
        onUpdate: (self) => {
          const p = self.progress;

          // 1. Trigger unboxing blast cleanly when entering section (p >= 0.06)
          if (!hasBlastedRef.current && p >= 0.06) {
            triggerBlastAnimation();
          }

          // Clean hysteresis so rapid reverse scrolls near top don't flicker mid-blast
          if (p <= 0.015 && hasBlastedRef.current) {
            resetBoxToClosedState();
            return;
          }

          // 2. Smooth bidirectional scroll pacing across revealed gift cards (p = 0.08 to 0.88)
          const count = bagCountRef.current;
          if (count > 0 && p >= 0.08 && p <= 0.88) {
            const mappedProgress = (p - 0.08) / 0.80;
            const calculatedIdx = Math.min(
              Math.max(0, Math.floor(mappedProgress * count)),
              count - 1
            );

            if (calculatedIdx !== activeIdxRef.current) {
              selectCardIndex(calculatedIdx);
            }
          }

          // 3. Last product stays selected at the end when p > 0.88
          if (count > 0 && p > 0.88 && activeIdxRef.current !== count - 1) {
            selectCardIndex(count - 1);
          }
        },
      });
    }, container);

    return () => {
      ctx.revert();
    };
  }, [isMobileView]);

  const handleAddToCart = (product: BagProduct) => {
    sounds.playBoing();
    fireExplosionConfetti();
    addToCart({
      id: product.id,
      title: product.title,
      category: product.category,
      variant: 'HSCRAFT BESPOKE GIFT PACK',
      price: product.price,
      image: product.image,
    });
    setAddedProductId(product.id);
    setTimeout(() => setAddedProductId((curr) => (curr === product.id ? null : curr)), 2400);
  };

  const carouselCardWidth = isMobileView ? Math.min(248, Math.max(208, viewportWidth - 110)) : 256;
  const carouselStepX = carouselCardWidth + (isMobileView ? 28 : isTabletView ? 28 : 34);

  return (
    <div
      ref={containerRef}
      className="explosive-gift-section-container"
      style={{
        position: 'relative',
        height: isMobileView ? 'auto' : '420vh',
        background: 'linear-gradient(180deg, #fdfbf7 0%, #faf8f5 35%, #fefcf9 75%, #fdfbf7 100%)',
        borderTop: '1px solid rgba(180, 140, 54, 0.15)',
        borderBottom: '1px solid rgba(180, 140, 54, 0.15)',
        padding: isMobileView ? '0' : '1.5rem 0 3rem',
      }}
    >
      {/* Sticky Viewport Stage */}
      <div
        ref={stickyRef}
        style={{
          position: isMobileView ? 'relative' : 'sticky',
          top: 0,
          width: '100%',
          height: isMobileView ? 'auto' : '100vh',
          maxHeight: isMobileView ? 'none' : '100vh',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: isMobileView ? '24px 12px 24px' : '96px 24px 24px',
          boxSizing: 'border-box',
          background: 'radial-gradient(ellipse at 50% 50%, rgba(212, 175, 55, 0.14) 0%, rgba(250, 248, 245, 0.88) 65%, #fdfbf7 100%)',
        }}
      >
        {/* Soft Golden Champagne Atmosphere & Floating Stardust */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'radial-gradient(1.5px 1.5px at 30px 40px, rgba(180, 140, 54, 0.35), rgba(0,0,0,0)), radial-gradient(1.5px 1.5px at 120px 180px, rgba(212, 175, 55, 0.25), rgba(0,0,0,0))',
            backgroundSize: '220px 220px',
            opacity: 0.65,
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />

        {/* Section Header */}
        <div
          style={{
            position: 'relative',
            zIndex: 30,
            textAlign: 'center',
            maxWidth: 820,
            marginBottom: '14px',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '4px 12px',
              borderRadius: 9999,
              background: 'rgba(255, 255, 255, 0.95)',
              border: '1px solid rgba(180, 140, 54, 0.3)',
              color: '#78350f',
              fontSize: 10.5,
              fontWeight: 800,
              letterSpacing: 1.2,
              textTransform: 'uppercase',
              marginBottom: 4,
              boxShadow: '0 4px 12px rgba(180, 140, 54, 0.08)',
            }}
          >
            <Gift style={{ width: 13, height: 13, color: '#e11d48' }} />
            <span>Personalized Gift Collection</span>
          </div>

          <h2
            style={{
              fontFamily: 'var(--font-heading, "Playfair Display", serif)',
              fontSize: 'clamp(1.5rem, 2.5vw, 2.2rem)',
              fontWeight: 700,
              color: '#1c1917',
              margin: '2px 0 4px',
              letterSpacing: '-0.02em',
              lineHeight: 1.15,
            }}
          >
            Curated Gifts &amp; <span style={{ fontStyle: 'italic', color: '#b45309' }}>Custom Keepsakes</span>
          </h2>

          <p style={{ fontSize: 12, color: '#57534e', margin: '0 auto', maxWidth: 740, lineHeight: 1.35 }}>
            Explore personalized gift items and custom keepsakes crafted for birthdays, anniversaries, and special celebrations.
          </p>
        </div>

      {/* ========================================================
          CENTER STAGE: UPRIGHT ROYAL GIFT BOX & EXPLOSIVE DISINTEGRATION
          ======================================================== */}
      <div
        style={{
          position: 'relative',
          zIndex: 5,
          width: '100%',
          maxWidth: 1280,
          flex: 1,
          minHeight: isMobileView ? 380 : 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '10px 0 6px',
        }}
      >
        {/* THE UPRIGHT GIFT BOX & SHATTERING ASSEMBLY */}
        <div
          ref={boxAssemblyRef}
          className="gift-box-breathing"
          onMouseMove={handleChestMouseMove}
          onMouseLeave={handleChestMouseLeave}
          onClick={handleTriggerBlast}
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10,
            perspective: 1200,
            transform: !isExploded
              ? `perspective(1000px) rotateY(${mouseTilt.x}deg) rotateX(${mouseTilt.y}deg)`
              : undefined,
            transition: 'transform 0.15s ease-out',
            cursor: !isExploded ? 'pointer' : 'default',
          }}
          title={!isExploded ? 'Click to trigger ceremonial blast!' : undefined}
        >
          {/* Primary Golden Shockwave Ring */}
          <div ref={shockwaveRef} className="explosive-shockwave" style={{ opacity: 0 }} />

          {/* Secondary Crimson Shockwave Ring */}
          <div
            ref={shockwaveRubyRef}
            style={{
              position: 'absolute',
              width: 220,
              height: 220,
              borderRadius: '50%',
              border: '2px dashed rgba(225, 29, 72, 0.85)',
              boxShadow: '0 0 35px rgba(225, 29, 72, 0.6)',
              opacity: 0,
              pointerEvents: 'none',
              zIndex: 11,
            }}
          />

          {/* Core Golden Flash Burst */}
          <div
            ref={coreFlashRef}
            style={{
              position: 'absolute',
              width: 320,
              height: 320,
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(254, 240, 138, 0.95) 0%, rgba(212, 175, 55, 0.6) 35%, rgba(225, 29, 72, 0) 70%)',
              opacity: 0,
              filter: 'blur(14px)',
              pointerEvents: 'none',
              zIndex: 11,
            }}
          />

          {/* 12 Explosive Flying Shards ("Parkhache") */}
          <div
            ref={shardsContainerRef}
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              zIndex: 14,
              opacity: 0,
              visibility: 'hidden',
            }}
          >
            {EXPLOSIVE_SHARDS.map((shard) => (
              <div
                key={shard.id}
                className="shattered-shard"
                style={{
                  top: '50%',
                  left: '50%',
                  width: shard.width,
                  height: shard.height,
                  background: shard.bg,
                  borderRadius: shard.borderRadius,
                  border: '1px solid rgba(254, 240, 138, 0.7)',
                  boxShadow: '0 6px 16px rgba(0,0,0,0.3)',
                }}
              />
            ))}
          </div>

          {/* Realistic Cast Ground Shadow */}
          <div
            ref={boxShadowRef}
            style={{
              position: 'absolute',
              bottom: -22,
              width: 240,
              height: 38,
              borderRadius: '50%',
              background: 'radial-gradient(ellipse at 50% 50%, rgba(139, 90, 43, 0.5) 0%, rgba(139, 90, 43, 0) 75%)',
              filter: 'blur(10px)',
              zIndex: 1,
              pointerEvents: 'none',
            }}
          />

          {/* The Straight Upright Luxury Box (200px x 215px) */}
          <div
            style={{
              position: 'relative',
              width: 200,
              height: 215,
              zIndex: 2,
              filter: 'drop-shadow(0 20px 35px rgba(180, 140, 54, 0.35))',
            }}
          >
            {/* BACK WALL (Drops backwards on blast) */}
            <div
              ref={boxFlapBackRef}
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: 16,
                background: 'linear-gradient(135deg, #881337 0%, #4c0519 100%)',
                boxShadow: 'inset 0 0 20px rgba(0,0,0,0.6)',
                zIndex: 2,
              }}
            />

            {/* LEFT WALL FLAP (Blasts to left) */}
            <div
              ref={boxFlapLeftRef}
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: 0,
                width: '50%',
                borderRadius: '16px 0 0 16px',
                background: 'linear-gradient(135deg, #e11d48 0%, #be123c 60%, #9f1239 100%)',
                boxShadow: 'inset 4px 0 10px rgba(255,255,255,0.4), inset -4px 0 10px rgba(0,0,0,0.3)',
                borderLeft: '2px solid rgba(254, 240, 138, 0.5)',
                zIndex: 3,
                transformOrigin: '0% 50%',
              }}
            />

            {/* RIGHT WALL FLAP (Blasts to right) */}
            <div
              ref={boxFlapRightRef}
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                right: 0,
                width: '50%',
                borderRadius: '0 16px 16px 0',
                background: 'linear-gradient(135deg, #be123c 0%, #9f1239 50%, #881337 100%)',
                boxShadow: 'inset -4px 0 10px rgba(0,0,0,0.4), inset 4px 0 10px rgba(255,255,255,0.2)',
                borderRight: '2px solid rgba(254, 240, 138, 0.5)',
                zIndex: 3,
                transformOrigin: '100% 50%',
              }}
            />

            {/* FRONT WALL FLAP WITH 24K GOLD CREST (Blasts forward/down) */}
            <div
              ref={boxFlapFrontRef}
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: 16,
                background: 'linear-gradient(145deg, #e11d48 0%, #be123c 50%, #881337 100%)',
                boxShadow:
                  'inset 0 2px 4px rgba(255, 255, 255, 0.6), inset 0 -4px 12px rgba(0, 0, 0, 0.4), 0 8px 24px rgba(180, 140, 54, 0.3)',
                border: '2px solid rgba(254, 240, 138, 0.6)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 4,
                transformOrigin: '50% 100%',
              }}
            >
              {/* Vertical Satin Gold Ribbon */}
              <div
                className="ribbon-shimmer"
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  width: 24,
                  background: 'linear-gradient(90deg, #fef08a 0%, #d4af37 50%, #b45309 100%)',
                  boxShadow: '0 0 10px rgba(212, 175, 55, 0.7)',
                }}
              />

              {/* Horizontal Satin Gold Ribbon */}
              <div
                className="ribbon-shimmer"
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  height: 24,
                  background: 'linear-gradient(180deg, #fef08a 0%, #d4af37 50%, #b45309 100%)',
                  boxShadow: '0 0 10px rgba(212, 175, 55, 0.7)',
                }}
              />

              {/* Gold Foil Embossed HSCraft Crest Emblem */}
              <div
                style={{
                  position: 'relative',
                  zIndex: 5,
                  padding: '8px 18px',
                  borderRadius: 9999,
                  border: '1.5px solid #fef08a',
                  background: 'rgba(0, 0, 0, 0.4)',
                  color: '#fef08a',
                  fontSize: 10,
                  fontWeight: 800,
                  letterSpacing: 2,
                  textTransform: 'uppercase',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.4)',
                  backdropFilter: 'blur(4px)',
                }}
              >
                HSCRAFT GIFTS
              </div>

              {/* Floating Tap Hint when Closed */}
              {!isExploded && (
                <div
                  style={{
                    position: 'absolute',
                    bottom: -32,
                    zIndex: 6,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '3px 10px',
                    borderRadius: 9999,
                    background: '#fef3c7',
                    border: '1px solid #f59e0b',
                    color: '#92400e',
                    fontSize: 10,
                    fontWeight: 800,
                    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                    animation: 'bounce 1.5s infinite',
                  }}
                >
                  <Sparkles style={{ width: 11, height: 11 }} />
                  <span>Tap or Scroll to Open Gift Collection</span>
                </div>
              )}
            </div>

            {/* TOP LID WITH MAJESTIC SATIN GOLD BOW (Shoots high up on blast) */}
            <div
              ref={boxLidRef}
              style={{
                position: 'absolute',
                top: -24,
                left: -12,
                right: -12,
                height: 48,
                borderRadius: '16px 16px 8px 8px',
                background: 'linear-gradient(180deg, #fda4af 0%, #e11d48 50%, #9f1239 100%)',
                border: '2px solid rgba(254, 240, 138, 0.8)',
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35), inset 0 2px 4px rgba(255,255,255,0.7)',
                zIndex: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transformOrigin: '50% 50%',
              }}
            >
              {/* Horizontal Gold Ribbon on Lid */}
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  height: 14,
                  background: 'linear-gradient(180deg, #fef08a 0%, #d4af37 50%, #b45309 100%)',
                }}
              />

              {/* Majestic Satin Gold Ribbon Bow on Top of Lid */}
              <div
                className="ribbon-shimmer"
                style={{
                  position: 'absolute',
                  top: -22,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: 52,
                  height: 38,
                  borderRadius: '50% 50% 30% 30%',
                  background: 'radial-gradient(circle at 40% 40%, #fef08a 0%, #d4af37 55%, #78350f 100%)',
                  boxShadow: '0 6px 16px rgba(0,0,0,0.35)',
                  border: '1.5px solid #ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 9,
                }}
              >
                <Sparkles style={{ width: 18, height: 18, color: '#78350f' }} />
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================
            PRODUCTS EMERGING FROM THE BLAST ("USME SE PRODUCTS NIKLE")
            Zero-glitch initial state: opacity: 0, visibility: hidden
            ======================================================== */}
        <div
          ref={productsOrbitRef}
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: 0,
            visibility: 'hidden',
            pointerEvents: 'none',
            zIndex: 20,
          }}
        >
          {/* Navigation Arrows on Left and Right of Stage */}
          <button
            onClick={() => {
              if (safeActiveIdx <= 0) return;
              sounds.playPop(480);
              selectCardIndex(Math.max(0, safeActiveIdx - 1));
            }}
            disabled={safeActiveIdx === 0}
            style={{
              position: 'absolute',
              left: isMobileView ? 6 : 20,
              zIndex: 45,
              width: isMobileView ? 38 : 44,
              height: isMobileView ? 38 : 44,
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.96)',
              border: '1.5px solid rgba(180, 140, 54, 0.35)',
              boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: safeActiveIdx === 0 ? 'not-allowed' : 'pointer',
              opacity: safeActiveIdx === 0 ? 0.35 : 1,
              color: '#78350f',
              backdropFilter: 'blur(8px)',
              pointerEvents: 'auto',
              transition: 'transform 0.15s ease, background 0.15s ease, opacity 0.2s ease',
            }}
            title="Previous Keepsake"
          >
            <ChevronLeft style={{ width: isMobileView ? 18 : 22, height: isMobileView ? 18 : 22 }} />
          </button>

          <button
            onClick={() => {
              if (safeActiveIdx >= bagProducts.length - 1) return;
              sounds.playPop(480);
              selectCardIndex(Math.min(bagProducts.length - 1, safeActiveIdx + 1));
            }}
            disabled={safeActiveIdx >= bagProducts.length - 1}
            style={{
              position: 'absolute',
              right: isMobileView ? 6 : 20,
              zIndex: 45,
              width: isMobileView ? 38 : 44,
              height: isMobileView ? 38 : 44,
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.96)',
              border: '1.5px solid rgba(180, 140, 54, 0.35)',
              boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: safeActiveIdx >= bagProducts.length - 1 ? 'not-allowed' : 'pointer',
              opacity: safeActiveIdx >= bagProducts.length - 1 ? 0.35 : 1,
              color: '#78350f',
              backdropFilter: 'blur(8px)',
              pointerEvents: 'auto',
              transition: 'transform 0.15s ease, background 0.15s ease, opacity 0.2s ease',
            }}
            title="Next Keepsake"
          >
            <ChevronRight style={{ width: isMobileView ? 18 : 22, height: isMobileView ? 18 : 22 }} />
          </button>

          {/* Surrounding Product Cards Flying Out of the Shattered Box */}
          <div
            onTouchStart={(e) => {
              const t = e.touches[0];
              touchStartRef.current = t ? { x: t.clientX, y: t.clientY } : null;
            }}
            onTouchEnd={(e) => {
              const start = touchStartRef.current;
              const t = e.changedTouches[0];
              touchStartRef.current = null;
              if (!start || !t) return;
              const deltaX = t.clientX - start.x;
              const deltaY = t.clientY - start.y;
              if (Math.abs(deltaX) <= Math.abs(deltaY) || Math.abs(deltaX) < 32) return;
              if (deltaX < 0 && safeActiveIdx < bagProducts.length - 1) {
                sounds.playPop(500);
                selectCardIndex(Math.min(bagProducts.length - 1, safeActiveIdx + 1));
              } else if (deltaX > 0 && safeActiveIdx > 0) {
                sounds.playPop(460);
                selectCardIndex(Math.max(0, safeActiveIdx - 1));
              }
            }}
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              touchAction: 'pan-y',
            }}
          >
            {bagProducts.length === 0 ? (
              <div
                style={{
                  padding: '24px 32px',
                  borderRadius: 20,
                  background: 'rgba(255, 255, 255, 0.94)',
                  border: '1px dashed rgba(180, 140, 54, 0.4)',
                  color: '#78716c',
                  fontSize: 14,
                  fontWeight: 600,
                  textAlign: 'center',
                  pointerEvents: 'auto',
                }}
              >
                Add products in Firestore to reveal them in this 3D Unboxing Chest.
              </div>
            ) : bagProducts.map((prod, idx) => {
              const diff = idx - safeActiveIdx;
              const isSelected = idx === safeActiveIdx;
              const absDiff = Math.abs(diff);

              // Even spacing (stepX > cardWidth) guarantees cards never overlap on mobile or desktop
              const translateX = diff * carouselStepX;
              const translateY = isMobileView ? (isSelected ? 0 : 8) : (isSelected ? 4 : absDiff * 8 + 10);
              const scale = isSelected ? 1.03 : Math.max(0.84, 0.94 - absDiff * 0.05);
              const maxVisibleDiff = isMobileView ? 1 : 2;
              const opacity = absDiff > maxVisibleDiff ? 0 : isSelected ? 1 : Math.max(0.45, 0.88 - absDiff * 0.25);
              const cardIsAdded = addedProductId === prod.id;

              return (
                <motion.div
                  key={prod.id}
                  onClick={() => {
                    sounds.playPop(520 + idx * 40);
                    selectCardIndex(idx);
                  }}
                  initial={false}
                  animate={{
                    x: translateX,
                    y: translateY,
                    scale: scale,
                    opacity: opacity,
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: 150,
                    damping: 22,
                  }}
                  style={{
                    position: 'absolute',
                    width: carouselCardWidth,
                    borderRadius: 18,
                    background: '#ffffff',
                    border: isSelected
                      ? '2px solid #d4af37'
                      : '1px solid rgba(180, 140, 54, 0.25)',
                    boxShadow: isSelected
                      ? '0 22px 50px rgba(180, 140, 54, 0.28), 0 8px 20px rgba(0,0,0,0.08)'
                      : '0 10px 26px rgba(0,0,0,0.06)',
                    padding: isMobileView ? 10 : 12,
                    cursor: 'pointer',
                    zIndex: isSelected ? 30 : 20 - absDiff,
                    pointerEvents: absDiff > maxVisibleDiff ? 'none' : 'auto',
                  }}
                  whileHover={isMobileView ? undefined : {
                    scale: isSelected ? 1.05 : scale * 1.03,
                    y: translateY - 4,
                  }}
                >
                  {/* Product Image Link to PDP */}
                  <Link
                    href={`/product/${prod.id}`}
                    style={{
                      position: 'relative',
                      width: '100%',
                      height: 175,
                      background: '#ffffff',
                      marginBottom: 8,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      sounds.playPop(500);
                    }}
                    title="Click to view full PDP page"
                  >
                    <ProductCustomPreview
                      product={{
                        id: prod.id,
                        title: prod.title,
                        category: prod.categorySlug || prod.category,
                        image: prod.image,
                      }}
                      customPhoto={customPhoto}
                      customPhotos={customPhotos}
                      photoZoom={photoZoom}
                      photoPan={photoPan}
                      imgStyle={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        display: 'block',
                      }}
                    />

                    {/* Badge */}
                    {prod.badge && (
                      <span
                        style={{
                          position: 'absolute',
                          top: 8,
                          left: 8,
                          padding: '3px 8px',
                          borderRadius: 9999,
                          background: 'rgba(255, 255, 255, 0.94)',
                          border: '1px solid rgba(180, 140, 54, 0.3)',
                          color: '#78350f',
                          fontSize: 9,
                          fontWeight: 800,
                          textTransform: 'uppercase',
                        }}
                      >
                        {prod.badge}
                      </span>
                    )}

                    {/* Wishlist button */}
                    <button
                      type="button"
                      className={`pdp-rec-wish-btn ${isWishlisted(prod.id) ? 'active' : ''}`}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        sounds.playPop(480);
                        toggleWishlist(prod.id);
                      }}
                      title={isWishlisted(prod.id) ? 'Remove from Wishlist' : 'Add to Wishlist'}
                      aria-label="Wishlist"
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${isWishlisted(prod.id) ? 'fill-rose-500 text-rose-500' : 'text-stone-700'}`}
                      />
                    </button>
                  </Link>

                  {/* Product Details */}
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 4 }}>
                      <Star style={{ width: 13, height: 13, fill: '#f59e0b', color: '#f59e0b' }} />
                      <span style={{ fontSize: 11, fontWeight: 700, color: '#1c1917' }}>5.0</span>
                      <span style={{ fontSize: 11, color: '#a8a29e' }}>({prod.reviews} reviews)</span>
                    </div>

                    <Link
                      href={`/product/${prod.id}`}
                      style={{ textDecoration: 'none', color: '#1c1917', display: 'block' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        sounds.playPop(480);
                      }}
                    >
                      <h3
                        style={{
                          fontSize: '1.05rem',
                          fontWeight: 700,
                          color: '#1c1917',
                          margin: '0 0 4px',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          fontFamily: 'var(--font-heading, serif)',
                        }}
                      >
                        {prod.title}
                      </h3>
                    </Link>

                    <p
                      style={{
                        fontSize: 11,
                        color: '#57534e',
                        margin: '0 0 10px',
                        lineHeight: 1.4,
                        height: 28,
                        overflow: 'hidden',
                      }}
                    >
                      {prod.specs}
                    </p>

                    {/* Price & Icon-Only Cart + Buy Now */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                          {prod.price > 0 ? (
                            <>
                              <span style={{ fontSize: '1.15rem', fontWeight: 800, color: '#1c1917' }}>
                                ₹{prod.price}
                              </span>
                              {prod.originalPrice > prod.price && (
                                <span style={{ fontSize: '0.82rem', color: '#a8a29e', textDecoration: 'line-through' }}>
                                  ₹{prod.originalPrice}
                                </span>
                              )}
                            </>
                          ) : (
                            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#991b1b' }}>Custom Price</span>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAddToCart(prod);
                          }}
                          className={`pdp-rec-btn-add icon-only ${cardIsAdded ? 'added' : ''}`}
                          aria-label="Add to Cart"
                          title="Add to Cart"
                        >
                          {cardIsAdded ? <Check style={{ width: 15, height: 15 }} /> : <ShoppingCart style={{ width: 15, height: 15 }} />}
                        </button>
                        <Link
                          href={`/product/${prod.id}`}
                          className="pdp-rec-btn-buy"
                          style={{ height: 32, padding: '0 12px', fontSize: 11.5 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            sounds.playPop(540);
                          }}
                        >
                          <span>Buy Now</span>
                          <ArrowRight style={{ width: 12, height: 12 }} />
                        </Link>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ========================================================
          BOTTOM HUD: PRE-BLAST LOCKED PROMPT ONLY
          (Removed after blast since product cards already carry details & actions)
          ======================================================== */}
      {!isExploded && (
        <div
          className="tumbling-bottom-hud-card"
          style={{
            position: 'relative',
            zIndex: 15,
            width: '100%',
            maxWidth: 1060,
            padding: '12px 24px',
            borderRadius: 22,
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(180, 140, 54, 0.28)',
            boxShadow: '0 12px 35px rgba(180, 140, 54, 0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 20,
            transition: 'all 0.3s ease',
            flexShrink: 0,
          }}
        >
          {/* Locked State Preview Before Blast */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              gap: 16,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: '50%',
                  background: '#fef3c7',
                  border: '1.5px solid #d4af37',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#b45309',
                  flexShrink: 0,
                }}
              >
                <Lock style={{ width: 18, height: 18 }} />
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 800, color: '#1c1917' }}>
                  Imperial 3D Gift Chest Locked
                </div>
                <div style={{ fontSize: 11.5, color: '#78716c' }}>
                  Scroll down slowly or tap chest to shatter the velvet box and reveal surprise keepsakes.
                </div>
              </div>
            </div>

            <button
              onClick={handleTriggerBlast}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '10px 18px',
                borderRadius: 12,
                background: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
                color: '#ffffff',
                border: 'none',
                fontSize: 12.5,
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(180, 83, 9, 0.25)',
                flexShrink: 0,
              }}
            >
              <Sparkles style={{ width: 14, height: 14 }} />
              <span>Tap to Blast 💥</span>
            </button>
          </div>
        </div>
      )}
    </div>
  </div>
  );
};
