'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { sounds } from '@/lib/audio';
import { useCart } from '@/context/CartContext';
import { Quick3DModal, Quick3DProduct } from '@/components/Quick3DModal';
import {
  Sparkles,
  ShoppingBag,
  Eye,
  Check,
  RotateCcw,
  Lock,
  Unlock,
  Heart,
  ShieldCheck,
  Award,
} from 'lucide-react';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

const fireConfetti = async () => {
  if (typeof window === 'undefined') return;
  try {
    const confettiModule = await import('canvas-confetti');
    const confettiFn = (confettiModule as any).default || confettiModule;
    confettiFn({
      particleCount: 85,
      spread: 90,
      origin: { y: 0.52 },
      colors: ['#f59e0b', '#38bdf8', '#ec4899', '#10b981', '#d4af37', '#ffffff'],
    });
  } catch {}
};

export interface ToyProduct {
  id: string;
  tagNo: string;
  title: string;
  category: string;
  toyType: string;
  specs: string;
  description: string;
  price: number;
  originalPrice: number;
  discount: number;
  rating: number;
  reviews: number;
  image: string;
  accentColor: string;
  badge: string;
}

export const EIGHT_TOYS: ToyProduct[] = [
  {
    id: 'toy-p1',
    tagNo: 'TOY 01',
    title: 'Soft Plush Teddy Bear (12 Inch)',
    category: 'Plush & Soft Toys',
    toyType: 'Ultra-Soft Organic Cotton Plush',
    specs: '30cm Tall • Hypoallergenic • Washable',
    description: 'Cloud-soft cuddly companion tailored with hand-stitched silk ribbon and ultra-pure hypoallergenic cotton filling.',
    price: 699,
    originalPrice: 899,
    discount: 22,
    rating: 4.9,
    reviews: 512,
    image: 'https://images.unsplash.com/photo-1559454403-b8fb88521f11?w=800&auto=format&fit=crop&q=80',
    accentColor: '#f59e0b',
    badge: 'Bestseller',
  },
  {
    id: 'toy-p2',
    tagNo: 'TOY 02',
    title: 'Smart Interactive AI Toy Robot',
    category: 'STEM & Robotics',
    toyType: 'Bionic AI Sensing Robot',
    specs: 'Dual Motor Tracks • Touch Sensor Head • LED Eyes',
    description: 'Voice-interactive smart companion with expressive LED matrix eyes, gesture following, and 12 delightful dance moves.',
    price: 1299,
    originalPrice: 1799,
    discount: 28,
    rating: 4.6,
    reviews: 289,
    image: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=800&auto=format&fit=crop&q=80',
    accentColor: '#0ea5e9',
    badge: 'Popular Robot',
  },
  {
    id: 'toy-p3',
    tagNo: 'TOY 03',
    title: 'Off-Road 4x4 Trailblazer Adventure Car',
    category: 'Die-Cast & RC Vehicles',
    toyType: 'All-Terrain Die-Cast Metal Alloy',
    specs: '1:16 Scale • Spring Shock Absorbers • High Grip Tires',
    description: 'Rugged high-traction adventure rover with independent coil springs, working roof lamps, and real steering articulation.',
    price: 1299,
    originalPrice: 1799,
    discount: 28,
    rating: 4.8,
    reviews: 286,
    image: 'https://images.unsplash.com/photo-1594787318286-3d835c1d207f?w=800&auto=format&fit=crop&q=80',
    accentColor: '#ef4444',
    badge: 'Top Adventure',
  },
  {
    id: 'toy-p4',
    tagNo: 'TOY 04',
    title: 'Astronaut Starlight Galaxy Explorer',
    category: 'Art Toy Collectibles',
    toyType: 'Sculpted Ceramic & 24K Gold Visor',
    specs: '25cm Tall • Warm Ambient Internal LED • Solid Base',
    description: 'A whimsical cosmic astronaut sculpted with electroplated 24K gold visor and internal warm starry night ambient glow.',
    price: 4499,
    originalPrice: 5499,
    discount: 18,
    rating: 5.0,
    reviews: 198,
    image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80',
    accentColor: '#ec4899',
    badge: 'Collector Edition',
  },
  {
    id: 'toy-p5',
    tagNo: 'TOY 05',
    title: 'Castle Citadel Building Blocks Set',
    category: 'Creative Building Blocks',
    toyType: 'Non-Toxic Vibrant Beechwood & ABS',
    specs: '128 Pieces • Geometric Arches & Towers • Storage Bag',
    description: 'Vibrant educational building blocks crafted with velvety rounded edges to spark unlimited architectural imagination.',
    price: 699,
    originalPrice: 1199,
    discount: 41,
    rating: 4.7,
    reviews: 241,
    image: 'https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=800&auto=format&fit=crop&q=80',
    accentColor: '#10b981',
    badge: 'Creative Award',
  },
  {
    id: 'toy-p6',
    tagNo: 'TOY 06',
    title: 'Mecha Bear Liquid Chrome Figurine',
    category: 'Art Toy Collectibles',
    toyType: 'Mirror Chrome Lacquer Resin',
    specs: '28cm Tall • High Refractive Lacquer • Weighted Core',
    description: 'Liquid mirror chrome art toy reflecting every light beam in the room. A stunning luxury modern centerpiece.',
    price: 3999,
    originalPrice: 4999,
    discount: 20,
    rating: 4.9,
    reviews: 165,
    image: '/assets/products/art-toy-collector.jpg',
    accentColor: '#6366f1',
    badge: 'Mirror Drop',
  },
  {
    id: 'toy-p7',
    tagNo: 'TOY 07',
    title: 'Cyberpunk Prismatic Neon Bunny',
    category: 'Art Toy Collectibles',
    toyType: 'Optical Prismatic Lucite Acrylic',
    specs: '22cm Tall • Iridescent Light Split • Movable Ears',
    description: 'Diamond-beveled solid prismatic lucite crystal splitting daylight into vibrant rainbow flares.',
    price: 3299,
    originalPrice: 4199,
    discount: 21,
    rating: 4.8,
    reviews: 142,
    image: 'https://images.unsplash.com/photo-1563089145-599997674d42?w=800&auto=format&fit=crop&q=80',
    accentColor: '#d946ef',
    badge: 'Prismatic Drop',
  },
  {
    id: 'toy-p8',
    tagNo: 'TOY 08',
    title: 'Imperial 24K Gold Sovereign Bear',
    category: 'VIP Collectibles',
    toyType: '24K Gold Foil Electroplate',
    specs: '28cm Tall • Heavy 1.8kg Cast Brass • Silk Keepsake Case',
    description: 'Cast in heavy solid metal with genuine 24K gold foil burnishing, presented in an archival silk-lined trunk.',
    price: 5999,
    originalPrice: 7499,
    discount: 20,
    rating: 5.0,
    reviews: 89,
    image: 'https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?w=800&auto=format&fit=crop&q=80',
    accentColor: '#d4af37',
    badge: 'VIP Masterpiece',
  },
];

export const MagicToyChestSection: React.FC = () => {
  const { addToCart, toggleWishlist, isWishlisted } = useCart();
  const sectionRef = useRef<HTMLDivElement>(null);
  const sandookStageRef = useRef<HTMLDivElement>(null);

  // States:
  // 'sealed' -> 'opening' (chest unlocks) -> 'wrapped' (1 wrapped bundle emerges) -> 'blasting' (bundle explodes!) -> 'grid' (all 8 products settle in their spots)
  const [stage, setStage] = useState<'sealed' | 'opening' | 'wrapped' | 'blasting' | 'grid'>('sealed');
  const [addedMap, setAddedMap] = useState<Record<string, boolean>>({});
  const [inspectProduct, setInspectProduct] = useState<Quick3DProduct | null>(null);

  // Scroll lock while unboxing is in progress
  const isScrollLockedRef = useRef(false);
  const [isScrollLocked, setIsScrollLocked] = useState(false);
  const lockTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lockedScrollYRef = useRef<number>(0);

  // Helper to get true document-relative Y coordinate of the Sandook section
  const getSandookDocumentTop = (): number => {
    if (typeof window === 'undefined') return 0;
    const el = document.getElementById('section-toy-universe') || sectionRef.current;
    if (!el) return window.scrollY;
    const rect = el.getBoundingClientRect();
    const currentScrollY = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
    return Math.max(0, Math.round(rect.top + currentScrollY - 24));
  };

  // Has sequence fired
  const hasTriggeredRef = useRef(false);

  const lockScroll = () => {
    if (typeof window === 'undefined' || isScrollLockedRef.current) return;
    isScrollLockedRef.current = true;
    setIsScrollLocked(true);

    const docTop = getSandookDocumentTop();
    if (docTop > 0) {
      lockedScrollYRef.current = docTop;
    } else {
      lockedScrollYRef.current = window.scrollY;
    }

    // Stop Lenis smooth scroll if active
    if ((window as any).__lenis) {
      try {
        (window as any).__lenis.stop();
      } catch {}
    }

    // Intercept and prevent wheel / trackpad scrolling
    const preventScroll = (e: Event) => {
      if (isScrollLockedRef.current) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const targetY = lockedScrollYRef.current;
        if (targetY > 0 && Math.abs(window.scrollY - targetY) > 30) {
          window.scrollTo(0, targetY);
        }
      }
    };

    // Intercept keyboard scrolling keys
    const preventKeyScroll = (e: KeyboardEvent) => {
      if (!isScrollLockedRef.current) return;
      const blockedKeys = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '];
      if (blockedKeys.includes(e.key)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };

    window.addEventListener('wheel', preventScroll, { passive: false, capture: true });
    window.addEventListener('touchmove', preventScroll, { passive: false, capture: true });
    window.addEventListener('keydown', preventKeyScroll, { capture: true });

    (window as any).__sandookLockHandlers = { preventScroll, preventKeyScroll };

    // Failsafe timer (auto unlock after 14s to ensure user is never trapped)
    if (lockTimeoutRef.current) clearTimeout(lockTimeoutRef.current);
    lockTimeoutRef.current = setTimeout(() => {
      unlockScroll();
    }, 14000);
  };

  const unlockScroll = () => {
    if (typeof window === 'undefined') return;
    isScrollLockedRef.current = false;
    setIsScrollLocked(false);

    if (lockTimeoutRef.current) {
      clearTimeout(lockTimeoutRef.current);
      lockTimeoutRef.current = null;
    }

    // Resume Lenis smooth scroll
    if ((window as any).__lenis) {
      try {
        (window as any).__lenis.start();
      } catch {}
    }

    const handlers = (window as any).__sandookLockHandlers;
    if (handlers) {
      window.removeEventListener('wheel', handlers.preventScroll, { capture: true } as any);
      window.removeEventListener('touchmove', handlers.preventScroll, { capture: true } as any);
      window.removeEventListener('keydown', handlers.preventKeyScroll, { capture: true } as any);
      delete (window as any).__sandookLockHandlers;
    }
  };

  // Cleanup scroll lock & timers on unmount
  useEffect(() => {
    (window as any).__unlockSandookScroll = unlockScroll;
    return () => {
      clearSequenceTimers();
      unlockScroll();
      delete (window as any).__unlockSandookScroll;
    };
  }, []);

  // Auto-trigger when sandook reaches the center of the screen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const ctx = gsap.context(() => {
      // Sandook entrance: plays once going down, NEVER reverses on scroll up
      gsap.fromTo(
        el,
        { opacity: 0, y: 35 },
        {
          opacity: 1,
          y: 0,
          duration: 0.85,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 85%',
            once: true, // Animates in once, never reverses on scroll up
          },
        }
      );

      // Trigger ONLY when the Sandook itself is fully centered in the viewport!
      // (User: "chahe ktni bhi slow yaa fast scrolling ho sandook se aage naa badhe jab tak sare products bahar naa nikale")
      const triggerEl = sandookStageRef.current || el;
      ScrollTrigger.create({
        trigger: triggerEl,
        start: 'top 45%', // Catches fast scrolls as soon as sandook approaches center
        once: true, // Only fires once per page load/refresh; does NOT re-trigger on reverse scroll!
        onEnter: () => {
          if (!hasTriggeredRef.current) {
            hasTriggeredRef.current = true;

            const targetY = getSandookDocumentTop();
            if (targetY > 0) {
              lockedScrollYRef.current = targetY;
            }

            // 1. Immediately lock scroll to capture any fast scroll momentum!
            lockScroll();

            // 2. If user had fast scroll momentum that overshot by more than 80px,
            // gently dock view directly to the Sandook chest so it stays in sight!
            if (targetY > 0 && Math.abs(window.scrollY - targetY) > 80) {
              if ((window as any).__lenis) {
                try {
                  (window as any).__lenis.scrollTo(targetY, { immediate: true });
                } catch {}
              }
              window.scrollTo(0, targetY);
            }

            // 3. Let user clearly see the sealed wooden chest and rotating brass key for 850ms before opening!
            setTimeout(() => {
              triggerAutoUnboxSequence();
            }, 850);
          }
        },
      });
    }, el);

    return () => ctx.revert();
  }, []);

  const sequenceTimersRef = useRef<NodeJS.Timeout[]>([]);

  const clearSequenceTimers = () => {
    sequenceTimersRef.current.forEach((t) => clearTimeout(t));
    sequenceTimersRef.current = [];
  };

  const triggerBlastAndSettle = () => {
    clearSequenceTimers();
    setStage('blasting');
    sounds.playBoing();
    sounds.playChime();
    fireConfetti();
    // Second festive burst slightly offset
    const t0 = setTimeout(() => fireConfetti(), 160);

    // After burst flyers launch outward (~650ms), transition cleanly into final 4x2 grid seats
    const t1 = setTimeout(() => {
      setStage('grid');
      sounds.playPop(640);
      fireConfetti();
      unlockScroll();
    }, 650);

    sequenceTimersRef.current.push(t0, t1);
  };

  const triggerAutoUnboxSequence = () => {
    clearSequenceTimers();
    // 1. Lock scroll while unboxing is swiftly taking place
    lockScroll();

    // 2. Initial Sealed State
    setStage('sealed');

    // 3. Sandook unlocks & arched lid opens backwards
    const t1 = setTimeout(() => {
      setStage('opening');
      sounds.playBoing();

      // 4. ONE single wrapped mystery parcel rises out of the Sandook
      const t2 = setTimeout(() => {
        setStage('wrapped');
        sounds.playPop(500);

        // 5. After pulsing/shaking with excitement, the wrapped bundle BLASTS open!
        const t3 = setTimeout(() => {
          triggerBlastAndSettle();
        }, 1250);
        sequenceTimersRef.current.push(t3);
      }, 480);
      sequenceTimersRef.current.push(t2);
    }, 300);
    sequenceTimersRef.current.push(t1);
  };

  const handleReplay = () => {
    if (isScrollLocked) return;
    sounds.playPop(520);
    hasTriggeredRef.current = true;
    triggerAutoUnboxSequence();
  };

  const handleAddToCart = (toy: ToyProduct, e: React.MouseEvent) => {
    e.stopPropagation();
    sounds.playPop(560);
    fireConfetti();
    addToCart({
      id: toy.id,
      title: toy.title,
      category: 'Toys',
      variant: `${toy.toyType} • ${toy.specs.split('•')[0]}`,
      price: toy.price,
      image: toy.image,
    });
    setAddedMap((prev) => ({ ...prev, [toy.id]: true }));
    setTimeout(() => {
      setAddedMap((prev) => ({ ...prev, [toy.id]: false }));
    }, 2200);
  };

  return (
    <div ref={sectionRef} className="magic-toy-chest-section-root">
      {/* Lite Luxury Background Ambience: Soft Pearl Cream & Warm Stardust */}
      <div className="toy-chest-backdrop-lite">
        <div className="toy-lite-sunbeam-spotlight" />
        <div className="toy-lite-stardust-sparkles" />
      </div>

      <div className="toy-chest-container">
        {/* ========================================================
            LITE THEME HEADER
            ======================================================== */}
        <div className="toy-chest-header-lite">
          <div className="toy-atelier-badge-lite">
            <span className="toy-badge-ico">🧸</span>
            <span>Section 05 / 08 • Toy Atelier</span>
          </div>

          <h2 className="toy-chest-heading-lite">
            The Magic <span className="toy-gold-italic">Toy Chest</span> Surprise
          </h2>

          <p className="toy-chest-subtitle-lite">
            Crafted from solid Scandinavian cedar with brass straps and rotating wind-up key. Watch the treasure chest open and release a glowing wrapped mystery parcel that blasts open to reveal all 8 handcrafted toys into their seats!
          </p>

          {/* Controls Bar: Replay Button & Category Badges */}
          <div className="toy-controls-bar-lite">
            <div className={`toy-status-crumb ${isScrollLocked ? 'scroll-locked-pulse' : ''}`}>
              <span className="status-sparkle">{isScrollLocked ? '🔒' : '✨'}</span>
              <span className="status-text">
                {isScrollLocked
                  ? stage === 'wrapped'
                    ? 'Wrapped Mystery Bundle Emerged • Ready to Blast!'
                    : stage === 'blasting'
                    ? 'BOOM! Bundle Blasting • All 8 Toys Flying to Their Spots...'
                    : 'Sandook Opening • Scroll Locked until bundle blasts...'
                  : stage === 'grid'
                  ? 'Bundle Blasted! All 8 Toys Settled in Their Spots (4x2) • Scroll Unlocked ↓'
                  : 'Magic Sandook Ready in Center • Scroll or Click to Open'}
              </span>
            </div>

            <button
              onClick={handleReplay}
              disabled={isScrollLocked}
              className={`btn-toy-replay-magic ${isScrollLocked ? 'opacity-60 cursor-not-allowed' : ''}`}
              title="Watch Sandook Open & Wrapped Bundle Blast Again"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isScrollLocked ? 'animate-spin' : ''}`} />
              <span>{isScrollLocked ? 'Unwrapping Magic...' : 'Replay Chest Blast'}</span>
            </button>
          </div>

          {/* Scroll Lock Notice Badge */}
          {isScrollLocked && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                marginTop: 10,
                padding: '6px 16px',
                borderRadius: 999,
                background: 'rgba(254, 243, 199, 0.95)',
                border: '1.5px solid #f59e0b',
                boxShadow: '0 4px 14px rgba(245, 158, 11, 0.25)',
                color: '#92400e',
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              <Lock style={{ width: 14, height: 14, color: '#d97706' }} />
              <span>
                {stage === 'blasting'
                  ? 'Scroll Locked: Bundle Blasted — All 8 Toys Setting Into Place...'
                  : stage === 'wrapped'
                  ? 'Scroll Locked: Wrapped Gift Bundle Emerging From Sandook...'
                  : 'Scroll Locked: Sandook Unlocking...'}
              </span>
            </div>
          )}
        </div>

        {/* ========================================================
            ANIMATION SCENE:
            1. SANDOOK OPENS WHEN IN CENTER
            2. ONE WRAPPED PARCEL EMERGES FROM INSIDE
            3. WRAPPED PARCEL BLASTS OPEN WITH SPARKLES & RIBBONS
            4. ALL 8 PRODUCTS FLY OUT & SETTLE INTO THEIR 2-ROW SPOTS (4x2)
            ======================================================== */}
        <div ref={sandookStageRef} className="toy-experience-stage">
          {/* THE 3D GRAND TREASURE CHEST (SANDOOK) */}
          <AnimatePresence mode="wait">
            {stage !== 'grid' && (
              <motion.div
                key="sandook-stage-wrapper"
                className="sandook-stage-wrapper"
                initial={{ opacity: 1, scale: 1, height: 380 }}
                animate={{ opacity: 1, scale: 1, height: 380 }}
                exit={{
                  opacity: 0,
                  scale: 0.78,
                  y: -30,
                  height: 0,
                  marginTop: 0,
                  marginBottom: 0,
                  overflow: 'hidden',
                  transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] },
                }}
              >
                {/* Soft floor shadow */}
                <div className="sandook-ambient-shadow" />

                {/* 3D Trunk Root */}
                <div
                  className={`sandook-3d-trunk ${
                    stage === 'opening' || stage === 'wrapped' || stage === 'blasting'
                      ? 'is-opened'
                      : 'is-sealed'
                  }`}
                  onClick={() => {
                    if (stage === 'sealed') {
                      triggerAutoUnboxSequence();
                    }
                  }}
                  style={{ cursor: stage === 'sealed' ? 'pointer' : 'default' }}
                  title={stage === 'sealed' ? 'Click to open sandook!' : undefined}
                >
                  {/* Rotating Brass Windup Key on Left */}
                  <div className="sandook-windup-key-assembly" title="Vintage Windup Key">
                    <div className="sandook-key-spindle" />
                    <div className="sandook-key-winged-handle">
                      <div className="key-wing-loop" />
                      <div className="key-center-hub" />
                      <div className="key-wing-loop" />
                    </div>
                  </div>

                  {/* Side Iron Handles */}
                  <div className="sandook-iron-handle handle-left" />
                  <div className="sandook-iron-handle handle-right" />

                  {/* ARCHED BARREL DOME LID (Dhakkan: Hinged at the back, swings UP & BACKWARDS) */}
                  <div className="sandook-arched-dome-lid">
                    {/* Brass Bands on Lid */}
                    <div className="sandook-lid-band band-left">
                      <span className="brass-rivet-stud" />
                      <span className="brass-rivet-stud" />
                    </div>
                    <div className="sandook-lid-band band-center">
                      <span className="brass-rivet-stud" />
                      <span className="brass-rivet-stud" />
                    </div>
                    <div className="sandook-lid-band band-right">
                      <span className="brass-rivet-stud" />
                      <span className="brass-rivet-stud" />
                    </div>

                    {/* Front Hinged Buckle / Hasp (Flips UP when opening) */}
                    <div className="sandook-hinged-hasp">
                      <div className="hasp-hole" />
                    </div>
                  </div>

                  {/* GLOWING CRIMSON VELVET CAVITY (Visible inside when lid opens) */}
                  <div className="sandook-velvet-interior">
                    <div className="sandook-divine-stardust-beam" />
                  </div>

                  {/* LOWER WOODEN CHEST BODY */}
                  <div className="sandook-lower-box">
                    {/* Corner Brass Brackets */}
                    <div className="sandook-bracket bracket-bottom-left" />
                    <div className="sandook-bracket bracket-bottom-right" />

                    {/* Three Vertical Brass Straps */}
                    <div className="sandook-brass-band band-left">
                      <span className="brass-rivet-stud" />
                      <span className="brass-rivet-stud" />
                      <span className="brass-rivet-stud" />
                    </div>
                    <div className="sandook-brass-band band-center">
                      <span className="brass-rivet-stud" />
                      <span className="brass-rivet-stud" />
                      <span className="brass-rivet-stud" />
                    </div>
                    <div className="sandook-brass-band band-right">
                      <span className="brass-rivet-stud" />
                      <span className="brass-rivet-stud" />
                      <span className="brass-rivet-stud" />
                    </div>

                    {/* Center Lock Assembly */}
                    <div className="sandook-lock-assembly">
                      {stage === 'sealed' ? (
                        <Lock className="w-5 h-5 text-amber-950 animate-pulse" />
                      ) : (
                        <Unlock className="w-5 h-5 text-emerald-800" />
                      )}
                      <div className="sandook-keyhole-slot" />
                      <span className="sandook-lock-status-pill">
                        {stage === 'sealed' ? 'CLICK OR SCROLL TO OPEN' : 'SANDOOK OPENED!'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* ========================================================
                    WRAPPED MYSTERY BUNDLE -> BLAST -> ALL 8 PRODUCTS FLY OUT
                    ======================================================== */}
                <div className="sandook-jumping-arena">
                  <AnimatePresence>
                    {stage === 'wrapped' && (
                      <motion.div
                        key="wrapped-mystery-bundle"
                        className="sandook-wrapped-bundle-actor"
                        onClick={() => triggerBlastAndSettle()}
                        initial={{ y: 70, scale: 0.2, opacity: 0, rotate: -12 }}
                        animate={{
                          y: [30, -145, -130, -135],
                          scale: [0.35, 1.05, 1.0, 1.14],
                          rotate: [-8, 5, -4, 4, -3, 2, 0],
                          opacity: 1,
                        }}
                        exit={{
                          scale: 2.1,
                          opacity: 0,
                          transition: { duration: 0.22, ease: 'easeOut' },
                        }}
                        transition={{
                          duration: 1.15,
                          times: [0, 0.45, 0.75, 1],
                          ease: [0.16, 1, 0.3, 1],
                        }}
                      >
                        <div className="wrapped-bundle-glow" />
                        <div className="wrapped-gift-parcel">
                          {/* Satin Gift Paper Shine */}
                          <div className="wrapped-paper-sheen" />
                          {/* 24K Gold Crossed Ribbons */}
                          <div className="wrapped-ribbon-v" />
                          <div className="wrapped-ribbon-h" />
                          {/* Sculpted Top Bow */}
                          <div className="wrapped-bow">
                            <span className="bow-loop left" />
                            <span className="bow-knot" />
                            <span className="bow-loop right" />
                          </div>
                          {/* Center Emblem */}
                          <div className="wrapped-seal-emblem">
                            <Sparkles className="w-5 h-5 text-amber-800 animate-pulse" />
                            <span>8 TOYS</span>
                          </div>
                        </div>

                        <div className="wrapped-bundle-pill">
                          🎁 Wrapped Surprise Bundle • About to Blast!
                        </div>
                      </motion.div>
                    )}

                    {stage === 'blasting' && (
                      <motion.div
                        key="wrapped-blast-explosion"
                        className="sandook-blast-origin"
                        initial={{ opacity: 1 }}
                        animate={{ opacity: 1 }}
                      >
                        {/* Central Golden Flash */}
                        <motion.div
                          className="wrapped-blast-flash"
                          initial={{ scale: 0.25, opacity: 1 }}
                          animate={{ scale: 3.2, opacity: 0 }}
                          transition={{ duration: 0.55, ease: 'easeOut' }}
                        />

                        {/* Expanding Shockwave Ring */}
                        <motion.div
                          className="wrapped-blast-shockwave"
                          initial={{ scale: 0.2, opacity: 0.95 }}
                          animate={{ scale: 4.0, opacity: 0 }}
                          transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
                        />

                        {/* Flying Satin Ribbon & Sparkle Shards */}
                        {[...Array(10)].map((_, rIdx) => {
                          const angle = (rIdx / 10) * Math.PI * 2;
                          const dist = 160 + (rIdx % 2) * 55;
                          return (
                            <motion.div
                              key={`shard-${rIdx}`}
                              className="wrapped-blast-shard"
                              initial={{ x: 0, y: 0, scale: 1, opacity: 1, rotate: 0 }}
                              animate={{
                                x: Math.cos(angle) * dist,
                                y: Math.sin(angle) * dist,
                                scale: 0.4,
                                opacity: 0,
                                rotate: rIdx % 2 === 0 ? 220 : -220,
                              }}
                              transition={{ duration: 0.6, ease: 'easeOut' }}
                              style={{
                                background:
                                  rIdx % 2 === 0
                                    ? 'linear-gradient(135deg, #f59e0b, #fef08a)'
                                    : 'linear-gradient(135deg, #e11d48, #fb7185)',
                              }}
                            />
                          );
                        })}

                        {/* ALL 8 PRODUCTS LAUNCHING OUT FROM THE BLAST! */}
                        {EIGHT_TOYS.map((toy, idx) => {
                          const col = idx % 4;
                          const row = Math.floor(idx / 4);
                          const isNarrow = typeof window !== 'undefined' && window.innerWidth < 768;
                          const spreadX = (col - 1.5) * (isNarrow ? 82 : 190);
                          const spreadY = row === 0 ? (isNarrow ? -70 : -95) : (isNarrow ? 65 : 85);
                          return (
                            <motion.div
                              key={`blast-flyer-${toy.id}`}
                              className="toy-blast-flyer"
                              initial={{ x: 0, y: 0, scale: 0.2, opacity: 0.2, rotate: (idx - 3.5) * 14 }}
                              animate={{
                                x: spreadX,
                                y: spreadY,
                                scale: 1,
                                opacity: 1,
                                rotate: 0,
                              }}
                              transition={{
                                duration: 0.6,
                                delay: idx * 0.02,
                                ease: [0.16, 1, 0.3, 1],
                              }}
                              style={{ borderColor: toy.accentColor }}
                            >
                              <img src={toy.image} alt={toy.title} />
                              <span className="toy-blast-flyer-tag" style={{ background: toy.accentColor }}>
                                {toy.tagNo}
                              </span>
                            </motion.div>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ========================================================
              STAGE 3: THE 8 HANDCRAFTED TOY CARDS IN 2 ROWS (4x2 GRID)
              All 8 products fly from the center blast directly into
              their final 2-row grid positions!
              ======================================================== */}
          {stage === 'grid' && (
            <motion.div
              className="toy-cards-grid-8"
              initial={{ opacity: 0.4 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              {EIGHT_TOYS.map((toy, idx) => {
                const isAdded = addedMap[toy.id];
                const wishlisted = isWishlisted(toy.id);
                const colOffset = (idx % 4) - 1.5;
                const rowIndex = Math.floor(idx / 4);

                return (
                  <motion.div
                    key={toy.id}
                    className="toy-card-item-lite"
                    initial={{
                      opacity: 0,
                      scale: 0.42,
                      x: -colOffset * 135,
                      y: rowIndex === 0 ? -105 : -240,
                      rotate: -colOffset * 10,
                    }}
                    animate={{ opacity: 1, scale: 1, x: 0, y: 0, rotate: 0 }}
                    transition={{
                      type: 'spring',
                      stiffness: 190,
                      damping: 20,
                      delay: idx * 0.035,
                    }}
                    whileHover={{ y: -6, transition: { duration: 0.25 } }}
                  >
                    {/* Top Wishlist Heart Button */}
                    <button
                      className={`card-wishlist-circle ${wishlisted ? 'active' : ''}`}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        sounds.playPop(480);
                        toggleWishlist(toy.id);
                      }}
                      title={wishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          wishlisted ? 'fill-rose-500 text-rose-500' : 'text-stone-400'
                        }`}
                      />
                    </button>

                    {/* Top Badge */}
                    <span
                      className="toy-badge-pill"
                      style={{
                        background: `linear-gradient(135deg, ${toy.accentColor} 0%, #b45309 100%)`,
                      }}
                    >
                      {toy.badge}
                    </span>

                    {/* Large 200px Flush Product Image */}
                    <div className="toy-card-img-stage">
                      <img
                        src={toy.image}
                        alt={toy.title}
                        className="toy-card-img"
                        loading="lazy"
                      />
                    </div>

                    {/* Card Details */}
                    <div className="toy-card-details">
                      <span className="toy-cat-label">{toy.category}</span>
                      <h3 className="toy-title-clamp" title={toy.title}>
                        {toy.title}
                      </h3>

                      {/* Specs Pill */}
                      <div className="toy-specs-row">{toy.specs}</div>

                      {/* Price & Discount (No Ratings) */}
                      <div className="toy-price-row-lite">
                        <span className="price-now">₹{toy.price.toLocaleString('en-IN')}</span>
                        <span className="price-was">₹{toy.originalPrice.toLocaleString('en-IN')}</span>
                        <span className="discount-pill">{toy.discount}% OFF</span>
                      </div>

                      {/* Actions: Add to Cart & 360 Inspect */}
                      <div className="toy-card-actions">
                        <button
                          className={`btn-toy-add-lite ${isAdded ? 'added' : ''}`}
                          onClick={(e) => handleAddToCart(toy, e)}
                        >
                          {isAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Added!</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-3.5 h-3.5" />
                              <span>Add to Cart</span>
                            </>
                          )}
                        </button>

                        <button
                          className="btn-toy-inspect-lite"
                          onClick={(e) => {
                            e.stopPropagation();
                            sounds.playPop(520);
                            setInspectProduct({
                              id: toy.id,
                              title: toy.title,
                              category: toy.category,
                              price: toy.price,
                              originalPrice: toy.originalPrice,
                              image: toy.image,
                              badge: toy.badge,
                              specs: toy.specs,
                              description: toy.description,
                              type: 'toy',
                            });
                          }}
                          title="360° Inspect 3D"
                        >
                          <Eye className="w-4 h-4 text-amber-800" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </div>

        {/* ========================================================
            LITE TRUST CAPSULE BAR
            ======================================================== */}
        <div className="toy-trust-bar-lite">
          <div className="trust-item-lite">
            <ShieldCheck className="w-4 h-4 text-amber-600" />
            <span>100% Non-Toxic Child Safe</span>
          </div>
          <span className="trust-divider-lite">•</span>
          <div className="trust-item-lite">
            <Award className="w-4 h-4 text-amber-600" />
            <span>Artisan Handcrafted Quality</span>
          </div>
          <span className="trust-divider-lite">•</span>
          <div className="trust-item-lite">
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>Complimentary Festive Gift Box</span>
          </div>
        </div>
      </div>

      {/* 3D Inspect Modal */}
      {inspectProduct && (
        <Quick3DModal product={inspectProduct} onClose={() => setInspectProduct(null)} />
      )}
    </div>
  );
};
