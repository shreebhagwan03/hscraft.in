'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, AnimatePresence } from 'framer-motion';
import { useCart } from '@/context/CartContext';
import { sounds } from '@/lib/audio';
import {
  Gift,
  Sparkles,
  ShoppingBag,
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

export const BAG_SURPRISE_PRODUCTS: BagProduct[] = [
  {
    id: 'gift-trunk-1',
    title: 'Imperial Ruby Velvet Gift Trunk',
    category: 'Luxury Unboxing',
    price: 2999,
    originalPrice: 3899,
    image: '/assets/products/velvet-gift-hamper.jpg',
    badge: 'Artisan Ribbon',
    rating: 5.0,
    reviews: 142,
    specs: 'Hand-Stitched Velvet • 24K Gold Clasp • Satin Silk Bow',
    description:
      'Ceremonial gift chest that unties with gentle silk ribbons, opening to reveal sparkling personalized crystal keepsakes inside.',
    accentColor: '#e11d48',
  },
  {
    id: 'crystal-cube-2',
    title: 'Starlight Laser Optical Crystal Cube',
    category: 'Optical Keepsakes',
    price: 3499,
    originalPrice: 4299,
    image: '/assets/products/crystal-memory-cube.jpg',
    badge: 'Prismatic Glow',
    rating: 5.0,
    reviews: 98,
    specs: 'Sub-Surface Micro Laser • K9 Optic Glass • LED Base Stand',
    description:
      'High-refractive optical crystal capturing thousands of light prisms. Laser-etched deep inside with microscopic 3D precision.',
    accentColor: '#0284c7',
  },
  {
    id: 'rosette-chest-3',
    title: 'Rosette Silk Blossom Keepsake Chest',
    category: 'Bespoke Celebration',
    price: 2499,
    originalPrice: 3299,
    image: '/assets/products/rosette-gift-chest.jpg',
    badge: 'Silk Keepsake',
    rating: 4.9,
    reviews: 116,
    specs: 'Silk Petal Arrangement • Satin Gold Ribbon • Scented Base',
    description:
      'Handcrafted silk blossoms surrounding an interior keepsake cavity for jewelry, luxury letters, or anniversary mementos.',
    accentColor: '#ec4899',
  },
  {
    id: 'mini-gold-frame-4',
    title: 'The Royal Champagne 24K Gold Floating Frame',
    category: 'Signature Keepsake',
    price: 4499,
    originalPrice: 5999,
    image: '/assets/products/royal-gold-frame.jpg',
    badge: '24K Beveled Gold',
    rating: 5.0,
    reviews: 184,
    specs: '24K Gold Leaf • Dual Museum Glass • Anti-UV 99%',
    description:
      'Solid brass molding with hand-burnished 24K gold foil. Your photo appears to float weightlessly in zero-gravity clarity.',
    accentColor: '#d4af37',
  },
  {
    id: 'art-toy-mecha-5',
    title: 'Mecha Bear Liquid Chrome Art Toy',
    category: 'Collector Edition',
    price: 3999,
    originalPrice: 4999,
    image: '/assets/products/art-toy-collector.jpg',
    badge: 'Limited (1 of 250)',
    rating: 5.0,
    reviews: 76,
    specs: 'Mirror Chrome Lacquer • Articulated Limbs • 28cm Tall',
    description:
      'Sculpted with liquid chrome porcelain lacquer that mirrors every beam of light in your room. An eye-catching luxury centerpiece.',
    accentColor: '#64748b',
  },
  {
    id: 'celestial-orb-6',
    title: 'Celestial Starlight Hand-Blown Glass Orb',
    category: 'Ambient Keepsakes',
    price: 2799,
    originalPrice: 3499,
    image: '/assets/products/crystal-memory-cube.jpg',
    badge: 'Ethereal Glow',
    rating: 4.9,
    reviews: 88,
    specs: 'Hand-Blown Borosilicate • Micro LED Stardust • Touch Switch',
    description:
      'Captures a miniature galaxy inside hand-blown optical glass, glowing with 2700K starry warmth at night.',
    accentColor: '#f59e0b',
  },
  {
    id: 'nordic-grain-frame-7',
    title: 'Nordic Scandi Natural Grain Warm Oak Frame',
    category: 'Bespoke Keepsake',
    price: 3499,
    originalPrice: 4299,
    image: '/assets/products/scandi-oak-frame.jpg',
    badge: 'Organic White Oak',
    rating: 4.8,
    reviews: 122,
    specs: 'Seasoned Scandinavian Oak • Recessed Shadowbox • Natural Wax',
    description:
      'Milled from sustainably harvested white oak with tactile organic grain and deep shadowbox border.',
    accentColor: '#b88652',
  },
  {
    id: 'grand-hamper-8',
    title: 'Grand Heritage Ceremonial Gold Hamper',
    category: 'Royal Unboxing',
    price: 4999,
    originalPrice: 6299,
    image: '/assets/products/unboxing-moment.jpg',
    badge: 'Grand Celebration',
    rating: 5.0,
    reviews: 64,
    specs: 'Embossed Gold Brocade • Brass Padlock • 5 Keepsakes Inside',
    description:
      'A ceremonial royal chest lined with satin silk, designed for landmark weddings and grand milestone celebrations.',
    accentColor: '#d4af37',
  },
  {
    id: 'antique-filigree-9',
    title: 'Florentine Antique Heritage Filigree Keepsake',
    category: 'Baroque Heirloom',
    price: 4999,
    originalPrice: 6499,
    image: '/assets/products/couple-portrait.jpg',
    badge: 'Vintage Baroque',
    rating: 5.0,
    reviews: 147,
    specs: 'Cast Brass Relief • Amber Patina • Archival Velvet Back',
    description:
      'Hand-cast classical Renaissance filigree motifs rubbed with warm antiquing amber paste.',
    accentColor: '#c59b27',
  },
  {
    id: 'aurora-prism-10',
    title: 'Aurora Borealis Dichroic Infinity Prism',
    category: 'Collector Masterpiece',
    price: 5999,
    originalPrice: 7499,
    image: '/assets/products/crystal-memory-cube.jpg',
    badge: 'Final Grand Keepsake (10/10)',
    rating: 5.0,
    reviews: 210,
    specs: 'Optical Dichroic Coating • 360 Spectrum Split • Solid K9 Crystal',
    description:
      'The crown jewel keepsake of our Gift Atelier. Casts shifting kaleidoscopic rainbows as ambient light strikes each facet.',
    accentColor: '#a855f7',
  },
];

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
  const [isAdded, setIsAdded] = useState(false);
  const maxIdxRef = useRef(0);

  // 3D Mouse Tilt for Closed Chest
  const [mouseTilt, setMouseTilt] = useState({ x: 0, y: 0 });

  const { addToCart } = useCart();
  const activeProduct = BAG_SURPRISE_PRODUCTS[activeIdx];

  // Ref to ensure audio/confetti only fires once per downward scroll crossing
  const hasBlastedRef = useRef(false);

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
    hasBlastedRef.current = false;
    setIsExploded(false);
    maxIdxRef.current = 0;
    setActiveIdx(0);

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
    const tl = gsap.timeline();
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

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: container,
        start: 'top top',
        end: 'bottom bottom',
        onEnter: () => {
          // Fresh entrance from top: start at product 0
          maxIdxRef.current = 0;
          setActiveIdx(0);
        },
        onLeaveBack: () => {
          // Scrolled back up above Section 4: reset chest back to sealed state!
          resetBoxToClosedState();
        },
        onUpdate: (self) => {
          const p = self.progress;

          // 1. Initial unboxing blast triggers when user enters section and scrolls gently (p >= 0.06)
          if (!hasBlastedRef.current && p >= 0.06) {
            triggerBlastAnimation();
          }

          // If scrolled back near the top of the section (p <= 0.03), reset to closed state
          if (p <= 0.03 && hasBlastedRef.current) {
            resetBoxToClosedState();
            return;
          }

          // 2. Downward scroll advances products at a slow, luxurious pace (p = 0.08 to 0.88)
          if (p >= 0.08 && p <= 0.88) {
            const mappedProgress = (p - 0.08) / 0.80;
            const calculatedIdx = Math.min(
              Math.floor(mappedProgress * BAG_SURPRISE_PRODUCTS.length),
              BAG_SURPRISE_PRODUCTS.length - 1
            );

            // FORWARD ONLY on scroll down:
            // When user scrolls up (reverse scroll), it DOES NOT rewind!
            if (self.direction === 1 && calculatedIdx > maxIdxRef.current) {
              maxIdxRef.current = calculatedIdx;
              setActiveIdx(calculatedIdx);
              sounds.playPop(480 + calculatedIdx * 18);
            }
          }

          // 3. Last product stays locked at the end (idx = 9) when p > 0.88
          if (p > 0.88) {
            if (maxIdxRef.current !== BAG_SURPRISE_PRODUCTS.length - 1) {
              maxIdxRef.current = BAG_SURPRISE_PRODUCTS.length - 1;
              setActiveIdx(BAG_SURPRISE_PRODUCTS.length - 1);
            }
          }
        },
      });
    }, container);

    return () => {
      ctx.revert();
    };
  }, []);

  const handleAddToCart = (product: BagProduct) => {
    sounds.playBoing();
    fireExplosionConfetti();
    addToCart({
      id: product.id,
      title: product.title,
      category: product.category,
      variant: 'LUMINA BESPOKE GIFT PACK',
      price: product.price,
      image: product.image,
    });
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 2400);
  };

  return (
    <div
      ref={containerRef}
      className="explosive-gift-section-container"
      style={{
        position: 'relative',
        height: '420vh',
        background: 'linear-gradient(180deg, #fdfbf7 0%, #faf8f5 35%, #fefcf9 75%, #fdfbf7 100%)',
        borderTop: '1px solid rgba(180, 140, 54, 0.15)',
        borderBottom: '1px solid rgba(180, 140, 54, 0.15)',
        padding: '1.5rem 0 3rem',
      }}
    >
      {/* Sticky Viewport Stage */}
      <div
        ref={stickyRef}
        style={{
          position: 'sticky',
          top: 0,
          width: '100%',
          height: '100vh',
          maxHeight: '100vh',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '96px 24px 16px',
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
            <span>Section 04 • The Royal Gift Box Explosion</span>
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
            The Imperial Gift Chest <span style={{ fontStyle: 'italic', color: '#b45309' }}>Blast Ritual</span>
          </h2>

          <p style={{ fontSize: 12, color: '#57534e', margin: '0 auto', maxWidth: 740, lineHeight: 1.35 }}>
            Scroll down slowly to witness the ceremonial blast — watch our handcrafted velvet gift box shatter outward with flying golden ribbons and stardust, revealing 10 handcrafted surprise keepsakes!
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
          minHeight: 0,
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

              {/* Gold Foil Embossed Lumina Crest Emblem */}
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
                LUMINA 3D CHEST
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
                  <span>Tap Chest or Scroll to Blast</span>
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
              if (activeIdx <= 0) return;
              sounds.playPop(480);
              setActiveIdx((prev) => Math.max(0, prev - 1));
            }}
            disabled={activeIdx === 0}
            style={{
              position: 'absolute',
              left: 20,
              zIndex: 35,
              width: 44,
              height: 44,
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.95)',
              border: '1.5px solid rgba(180, 140, 54, 0.3)',
              boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: activeIdx === 0 ? 'not-allowed' : 'pointer',
              opacity: activeIdx === 0 ? 0.35 : 1,
              color: '#78350f',
              backdropFilter: 'blur(8px)',
              pointerEvents: 'auto',
              transition: 'transform 0.15s ease, background 0.15s ease, opacity 0.2s ease',
            }}
            title="Previous Keepsake"
          >
            <ChevronLeft style={{ width: 22, height: 22 }} />
          </button>

          <button
            onClick={() => {
              if (activeIdx >= BAG_SURPRISE_PRODUCTS.length - 1) return;
              sounds.playPop(480);
              setActiveIdx((prev) => {
                const next = Math.min(BAG_SURPRISE_PRODUCTS.length - 1, prev + 1);
                maxIdxRef.current = Math.max(maxIdxRef.current, next);
                return next;
              });
            }}
            disabled={activeIdx === BAG_SURPRISE_PRODUCTS.length - 1}
            style={{
              position: 'absolute',
              right: 20,
              zIndex: 35,
              width: 44,
              height: 44,
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.95)',
              border: '1.5px solid rgba(180, 140, 54, 0.3)',
              boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: activeIdx === BAG_SURPRISE_PRODUCTS.length - 1 ? 'not-allowed' : 'pointer',
              opacity: activeIdx === BAG_SURPRISE_PRODUCTS.length - 1 ? 0.35 : 1,
              color: '#78350f',
              backdropFilter: 'blur(8px)',
              pointerEvents: 'auto',
              transition: 'transform 0.15s ease, background 0.15s ease, opacity 0.2s ease',
            }}
            title="Next Keepsake"
          >
            <ChevronRight style={{ width: 22, height: 22 }} />
          </button>

          {/* Surrounding Product Cards Flying Out of the Shattered Box */}
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {BAG_SURPRISE_PRODUCTS.map((prod, idx) => {
              // Clamp camera center so the final product remains at the right edge
              // and the right side is never left empty ("bhai ynha bhi product rahe")
              const viewCenter = Math.min(activeIdx, BAG_SURPRISE_PRODUCTS.length - 2);
              const diff = idx - viewCenter;
              const isSelected = idx === activeIdx;

              // Staggered flight trajectory from blast epicenter outwards
              const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
              const translateX = diff * (isMobile ? 210 : 280);
              const translateY = isSelected ? 18 : Math.abs(diff) * 12 + 24;
              const scale = isSelected ? 1.05 : Math.max(0.72, 1 - Math.abs(diff) * 0.12);
              const opacity = Math.abs(diff) > 2 ? 0 : Math.max(0.4, 1 - Math.abs(diff) * 0.3);

              return (
                <motion.div
                  key={prod.id}
                  onClick={() => {
                    sounds.playPop(520 + idx * 40);
                    setActiveIdx(idx);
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
                    stiffness: 140,
                    damping: 22,
                  }}
                  style={{
                    position: 'absolute',
                    width: isMobile ? 240 : 260,
                    borderRadius: 18,
                    background: '#ffffff',
                    border: isSelected
                      ? '2px solid #d4af37'
                      : '1px solid rgba(180, 140, 54, 0.25)',
                    boxShadow: isSelected
                      ? '0 25px 60px rgba(180, 140, 54, 0.35), 0 8px 20px rgba(0,0,0,0.08)'
                      : '0 12px 30px rgba(0,0,0,0.06)',
                    padding: 12,
                    cursor: 'pointer',
                    zIndex: isSelected ? 30 : 20 - Math.abs(diff),
                    pointerEvents: 'auto',
                  }}
                  whileHover={{
                    scale: isSelected ? 1.08 : scale * 1.05,
                    y: translateY - 4,
                  }}
                >
                  {/* Floating Selection Star on Active Card */}
                  {isSelected && (
                    <div
                      style={{
                        position: 'absolute',
                        top: -10,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        background: 'linear-gradient(135deg, #f59e0b 0%, #b45309 100%)',
                        color: '#ffffff',
                        fontSize: 10,
                        fontWeight: 800,
                        padding: '3px 12px',
                        borderRadius: 9999,
                        boxShadow: '0 4px 12px rgba(180, 83, 9, 0.3)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <Sparkles style={{ width: 11, height: 11 }} />
                      <span>Surprise #{idx + 1} of {BAG_SURPRISE_PRODUCTS.length}</span>
                    </div>
                  )}

                  {/* Product Image Link to PDP */}
                  <Link
                    href={`/product/${prod.id}`}
                    style={{
                      position: 'relative',
                      width: '100%',
                      height: 125,
                      borderRadius: 14,
                      overflow: 'hidden',
                      background: '#fcfbf7',
                      border: '1px solid rgba(180, 140, 54, 0.15)',
                      marginBottom: 8,
                      display: 'block',
                      cursor: 'pointer',
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      sounds.playPop(500);
                    }}
                    title="Click to view full PDP page"
                  >
                    <img
                      src={prod.image}
                      alt={prod.title}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block',
                      }}
                    />

                    {/* Badge */}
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

                    {/* Price & Add to Bag / View Details */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                          <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#b45309' }}>
                            ₹{prod.price}
                          </span>
                          <span style={{ fontSize: '0.85rem', color: '#a8a29e', textDecoration: 'line-through' }}>
                            ₹{prod.originalPrice}
                          </span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Link
                          href={`/product/${prod.id}`}
                          className="btn-luxury-secondary"
                          style={{
                            padding: '6px 10px',
                            fontSize: 11,
                            textDecoration: 'none',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            sounds.playPop(500);
                          }}
                          title="View PDP Details"
                        >
                          <Eye style={{ width: 12, height: 12 }} />
                          <span>Details</span>
                        </Link>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAddToCart(prod);
                          }}
                          className="btn-luxury-primary"
                          style={{
                            padding: '6px 12px',
                            fontSize: 11,
                          }}
                        >
                          <ShoppingBag style={{ width: 12, height: 12 }} />
                          <span>Add</span>
                        </button>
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
          BOTTOM HUD: INTERACTIVE REVEAL CONTROLLER
          ======================================================== */}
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
        {!isExploded ? (
          /* Locked State Preview Before Blast */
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
                }}
              >
                <Lock style={{ width: 18, height: 18 }} />
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 800, color: '#1c1917' }}>
                  Imperial 3D Gift Chest Locked
                </div>
                <div style={{ fontSize: 11.5, color: '#78716c' }}>
                  Scroll down slowly or tap chest to shatter the velvet box and reveal 10 surprise keepsakes.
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
              }}
            >
              <Sparkles style={{ width: 14, height: 14 }} />
              <span>Tap to Blast 💥</span>
            </button>
          </div>
        ) : (
          /* Unlocked Product HUD After Blast */
          <>
            {/* Left Details */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                <span style={{ fontSize: 11, color: '#b45309', fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1 }}>
                  {activeProduct.category}
                </span>
                <span style={{ fontSize: 11, color: '#a8a29e' }}>•</span>
                <span style={{ fontSize: 11, color: '#57534e', fontWeight: 600 }}>{activeProduct.badge}</span>
              </div>

              <h3
                style={{
                  fontSize: '1.15rem',
                  fontWeight: 700,
                  color: '#1c1917',
                  margin: 0,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  fontFamily: 'var(--font-heading, serif)',
                }}
              >
                {activeProduct.title}
              </h3>

              <p
                style={{
                  fontSize: 12,
                  color: '#78716c',
                  margin: '2px 0 0',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {activeProduct.description}
              </p>
            </div>

            {/* Quick Navigator & Actions */}
            <div className="hud-cta-group" style={{ display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0 }}>
              {/* Indicator Pills - Desktop */}
              <div className="gift-pills-desktop" style={{ gap: 4 }}>
                {BAG_SURPRISE_PRODUCTS.map((p, idx) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      sounds.playPop(480 + idx * 30);
                      setActiveIdx(idx);
                    }}
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: '50%',
                      border: '1px solid',
                      borderColor: idx === activeIdx ? '#b45309' : 'rgba(180, 140, 54, 0.25)',
                      background: idx === activeIdx ? 'linear-gradient(135deg, #f59e0b 0%, #b45309 100%)' : '#ffffff',
                      color: idx === activeIdx ? '#ffffff' : '#57534e',
                      fontSize: 10,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>

              {/* Mobile Arrow Switcher */}
              <div className="gift-arrows-mobile items-center gap-1.5">
                <button
                  onClick={() => {
                    sounds.playPop(460);
                    setActiveIdx((prev) => (prev > 0 ? prev - 1 : BAG_SURPRISE_PRODUCTS.length - 1));
                  }}
                  className="hud-nav-arrow-btn"
                  title="Previous Surprise"
                >
                  <ChevronLeft style={{ width: 14, height: 14, color: '#b45309' }} />
                </button>
                <span style={{ fontSize: 11, fontWeight: 800, color: '#b45309', minWidth: 38, textAlign: 'center' }}>
                  {activeIdx + 1} / {BAG_SURPRISE_PRODUCTS.length}
                </span>
                <button
                  onClick={() => {
                    sounds.playPop(520);
                    setActiveIdx((prev) => (prev < BAG_SURPRISE_PRODUCTS.length - 1 ? prev + 1 : 0));
                  }}
                  className="hud-nav-arrow-btn"
                  title="Next Surprise"
                >
                  <ChevronRight style={{ width: 14, height: 14, color: '#b45309' }} />
                </button>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 11, color: '#78716c' }}>Surprise Price</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                  <span style={{ fontSize: '1.4rem', fontWeight: 800, color: '#b45309' }}>
                    ₹{activeProduct.price}
                  </span>
                  <span style={{ fontSize: '0.85rem', color: '#a8a29e', textDecoration: 'line-through' }}>
                    ₹{activeProduct.originalPrice}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Link
                  href={`/product/${activeProduct.id}`}
                  className="btn-luxury-secondary"
                  style={{
                    padding: '9px 15px',
                    fontSize: 12,
                    fontWeight: 700,
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    background: '#ffffff',
                  }}
                  onClick={() => sounds.playPop(520)}
                  title="View Full PDP Page"
                >
                  <Eye style={{ width: 14, height: 14 }} />
                  <span>View PDP</span>
                  <ArrowRight style={{ width: 13, height: 13 }} />
                </Link>

                <button
                  onClick={() => handleAddToCart(activeProduct)}
                  className="btn-luxury-primary"
                  style={{
                    padding: '10px 20px',
                    fontSize: 13,
                    boxShadow: '0 6px 20px rgba(180, 140, 54, 0.3)',
                  }}
                >
                  <ShoppingBag style={{ width: 14, height: 14 }} />
                  <span>{isAdded ? 'Added ✓' : 'Add to Bag'}</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  </div>
  );
};
