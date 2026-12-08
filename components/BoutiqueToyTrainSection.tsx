'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'framer-motion';
import { useCart } from '@/context/CartContext';
import { sounds } from '@/lib/audio';
import {
  Bot,
  Sparkles,
  ShoppingBag,
  Star,
  ArrowRight,
  Flag,
  Compass,
  Eye,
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
      particleCount: 65,
      spread: 75,
      origin: { y: 0.6 },
      colors: ['#38bdf8', '#d4af37', '#f43f5e', '#a855f7', '#ffffff'],
    });
  } catch {}
};

export interface TrainToyProduct {
  id: string;
  carriageNo: string;
  title: string;
  finish: string;
  edition: string;
  specs: string;
  description: string;
  price: number;
  originalPrice: number;
  image: string;
  fallbackImage: string;
  badge: string;
  themeColor: string;
}

export const TRAIN_TOYS: TrainToyProduct[] = [
  {
    id: 'toy-train-1',
    carriageNo: 'CARRIAGE 01',
    title: 'Mecha Bear Liquid Chrome Figurine',
    finish: 'Liquid Mirror Chrome Porcelain',
    edition: 'Numbered Edition (1 of 250)',
    specs: '28cm Tall • Articulated Joints • Weighted Base',
    description:
      'Sculpted with high-refractive mirror lacquer that reflects every light beam in your room. An eye-catching luxury centerpiece for art collectors.',
    price: 3999,
    originalPrice: 4999,
    image: '/assets/products/art-toy-collector.jpg',
    fallbackImage: '/assets/products/art-toy-collector.jpg',
    badge: 'Collector Edition',
    themeColor: '#38bdf8',
  },
  {
    id: 'toy-train-2',
    carriageNo: 'CARRIAGE 02',
    title: 'Astronaut Starlight Odyssey Figurine',
    finish: 'Matte White Ceramic & Electroplated Gold Visor',
    edition: 'Galactic Horizon Series',
    specs: '25cm Tall • Warm Ambient Internal LED • Solid Base',
    description:
      'A whimsical explorer sculpted with a 24K gold mirror visor. Captures the romance of space travel and cosmic nostalgia.',
    price: 4499,
    originalPrice: 5499,
    image: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=800&auto=format&fit=crop&q=80',
    fallbackImage: '/assets/products/art-toy-collector.jpg',
    badge: 'Cosmic Series',
    themeColor: '#f59e0b',
  },
  {
    id: 'toy-train-3',
    carriageNo: 'CARRIAGE 03',
    title: 'Cyberpunk Prismatic Neon Bunny',
    finish: 'Optical Prismatic Lucite Polycarbonate',
    edition: 'Neo-Tokyo Limited Drop',
    specs: '22cm Tall • Iridescent Light Split • Movable Ears',
    description:
      'Crafted from diamond-beveled prismatic crystal acrylic that casts radiant neon rainbow flares when hit by sunlight.',
    price: 3299,
    originalPrice: 4199,
    image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=800&auto=format&fit=crop&q=80',
    fallbackImage: '/assets/products/art-toy-collector.jpg',
    badge: 'Prismatic Drop',
    themeColor: '#ec4899',
  },
  {
    id: 'toy-train-4',
    carriageNo: 'CARRIAGE 04',
    title: 'Imperial 24K Gold Sovereign Bear',
    finish: '24K Satin Gold Foil Electroplate',
    edition: 'Royal Sovereign Dynasty',
    specs: '28cm Tall • Heavy Cast Weight 1.8kg • Velvet Trunk',
    description:
      'The crown jewel of our toy universe. Heavy solid metal core with genuine 24K gold foil burnishing and silk presentation packaging.',
    price: 5999,
    originalPrice: 7499,
    image: '/assets/products/art-toy-collector.jpg',
    fallbackImage: '/assets/products/art-toy-collector.jpg',
    badge: 'VIP Masterpiece',
    themeColor: '#d4af37',
  },
  {
    id: 'toy-train-5',
    carriageNo: 'CARRIAGE 05',
    title: 'Porcelain White Bearbrick Minimalist',
    finish: 'High-Gloss Japanese Porcelain Lacquer',
    edition: 'Zen Minimalist Series',
    specs: '28cm Tall • Triple High-Gloss Glaze • Gift Box',
    description:
      'Pure, understated elegance in ivory gloss porcelain. Inspired by contemporary architectural sculptures and luxury gallery aesthetics.',
    price: 3699,
    originalPrice: 4599,
    image: 'https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?w=800&auto=format&fit=crop&q=80',
    fallbackImage: '/assets/products/art-toy-collector.jpg',
    badge: 'Zen Series',
    themeColor: '#10b981',
  },
];

/* ========================================================
   PHOTOREALISTIC RAILWAY TRACK (PERMANENT WAY)
   Granite Ballast + Weathered Oak Sleepers + Cast-Iron Tie Plates
   + Twin Heavy Steel Running Rails with Specular Vignoles Profile
   ======================================================== */
export const PhotorealisticRailwayTrack: React.FC = () => {
  return (
    <div
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        width: '100%',
        height: 68,
        zIndex: 4,
        pointerEvents: 'none',
        overflow: 'visible',
      }}
    >
      <svg
        width="100%"
        height="68"
        style={{
          display: 'block',
          width: '100%',
          height: '68px',
          overflow: 'visible',
        }}
        preserveAspectRatio="none"
      >
        <defs>
          {/* 1. Ballast Embankment Gradient */}
          <linearGradient id="ballast-bed-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#64748b" stopOpacity="0.75" />
            <stop offset="25%" stopColor="#475569" stopOpacity="0.88" />
            <stop offset="60%" stopColor="#334155" stopOpacity="0.95" />
            <stop offset="85%" stopColor="#1e293b" stopOpacity="1" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="1" />
          </linearGradient>

          {/* 2. Crushed Granite Stone Ballast Texture Pattern (Tile width 96px) */}
          <pattern id="ballast-stones-pattern" width="96" height="52" patternUnits="userSpaceOnUse">
            <rect x="0" y="0" width="96" height="52" fill="none" />
            {/* Large stone fragments */}
            <polygon points="12,18 17,14 22,17 19,23 13,22" fill="#475569" opacity="0.8" />
            <polygon points="42,28 48,25 53,29 49,34 43,32" fill="#64748b" opacity="0.75" />
            <polygon points="76,16 83,13 87,18 82,23 75,20" fill="#334155" opacity="0.85" />
            <polygon points="28,38 34,35 39,39 36,45 29,43" fill="#1e293b" opacity="0.9" />
            <polygon points="62,40 68,36 74,41 70,47 63,44" fill="#475569" opacity="0.8" />
            <polygon points="86,34 91,30 95,35 92,41 87,38" fill="#334155" opacity="0.85" />
            {/* Medium gravel chips */}
            <circle cx="8" cy="28" r="2.2" fill="#94a3b8" opacity="0.65" />
            <circle cx="24" cy="12" r="1.8" fill="#cbd5e1" opacity="0.55" />
            <circle cx="36" cy="22" r="2.5" fill="#334155" opacity="0.8" />
            <circle cx="56" cy="15" r="2" fill="#64748b" opacity="0.7" />
            <circle cx="70" cy="26" r="2.4" fill="#94a3b8" opacity="0.6" />
            <circle cx="16" cy="46" r="2" fill="#1e293b" opacity="0.8" />
            <circle cx="52" cy="48" r="2.2" fill="#0f172a" opacity="0.85" />
            <circle cx="80" cy="46" r="2.4" fill="#334155" opacity="0.75" />
            {/* Fine granite stippling & golden dust flecks */}
            <circle cx="4" cy="14" r="1.2" fill="#cbd5e1" opacity="0.5" />
            <circle cx="15" cy="34" r="1.2" fill="#d4af37" opacity="0.25" />
            <circle cx="32" cy="16" r="1.1" fill="#cbd5e1" opacity="0.6" />
            <circle cx="48" cy="18" r="1" fill="#e2e8f0" opacity="0.5" />
            <circle cx="64" cy="32" r="1.3" fill="#d4af37" opacity="0.2" />
            <circle cx="90" cy="22" r="1.2" fill="#cbd5e1" opacity="0.5" />
            <circle cx="44" cy="44" r="1.2" fill="#94a3b8" opacity="0.4" />
          </pattern>

          {/* 3. Dark Seasoned Oak Wood Grain Gradients */}
          <linearGradient id="sleeper-top-wood-grad" x1="0" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor="#1a0f0a" />
            <stop offset="35%" stopColor="#321b10" />
            <stop offset="70%" stopColor="#25140b" />
            <stop offset="100%" stopColor="#160c07" />
          </linearGradient>

          <linearGradient id="sleeper-end-wood-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#442516" />
            <stop offset="20%" stopColor="#2e190e" />
            <stop offset="70%" stopColor="#1c0f08" />
            <stop offset="100%" stopColor="#0d0704" />
          </linearGradient>

          {/* 4. Polished Mirror Steel Vignoles Railhead Gradient */}
          <linearGradient id="near-railhead-specular" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="15%" stopColor="#f8fafc" />
            <stop offset="35%" stopColor="#e2e8f0" />
            <stop offset="65%" stopColor="#94a3b8" />
            <stop offset="90%" stopColor="#475569" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>

          {/* 5. Rail Web (Vertical Girder) Gradient */}
          <linearGradient id="rail-web-girder" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="50%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>

          {/* 6. Rail Base Flange (Foot) Gradient */}
          <linearGradient id="rail-base-flange" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="40%" stopColor="#334155" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>

          {/* 7. Far Railhead Specular Gradient */}
          <linearGradient id="far-railhead-specular" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="30%" stopColor="#94a3b8" />
            <stop offset="80%" stopColor="#475569" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>

          {/* 8. REPEATING WOODEN SLEEPERS PATTERN (Width 64px) */}
          <pattern id="sleeper-unit-pattern" width="64" height="68" patternUnits="userSpaceOnUse">
            {/* Sleeper Drop Shadow on Ballast */}
            <polygon
              points="14,63 50,63 48,59 16,59"
              fill="rgba(0,0,0,0.6)"
            />
            {/* Sleeper Front Cut End (Facing Viewer, Y: 46 to 60) */}
            <rect
              x="16"
              y="46"
              width="32"
              height="14"
              rx="2"
              fill="url(#sleeper-end-wood-grad)"
              stroke="#120804"
              strokeWidth="0.8"
            />
            {/* Annual growth rings on cut end */}
            <ellipse cx="26" cy="53" rx="7" ry="4" fill="none" stroke="#1f1008" strokeWidth="0.8" opacity="0.7" />
            <ellipse cx="26" cy="53" rx="12" ry="6.5" fill="none" stroke="#180c06" strokeWidth="0.8" opacity="0.6" />
            <line x1="28" y1="46" x2="27" y2="52" stroke="#100603" strokeWidth="0.8" opacity="0.8" />
            {/* End face top bevel highlight */}
            <line x1="17" y1="46.5" x2="47" y2="46.5" stroke="#5c341e" strokeWidth="1" opacity="0.8" />

            {/* Sleeper Top Face in 3D Perspective (Slanted back from Y:46 to Y:19) */}
            <polygon
              points="16,46 22,19 42,19 48,46"
              fill="url(#sleeper-top-wood-grad)"
              stroke="#140a05"
              strokeWidth="0.8"
            />
            {/* Wood grain streaks on top face */}
            <line x1="25" y1="20" x2="20" y2="45" stroke="#3d2113" strokeWidth="0.75" opacity="0.6" />
            <line x1="32" y1="20" x2="30" y2="45" stroke="#1a0d07" strokeWidth="0.75" opacity="0.7" />
            <line x1="39" y1="20" x2="41" y2="45" stroke="#3d2113" strokeWidth="0.75" opacity="0.6" />

            {/* Far Cast Iron Baseplate (at Y: 18 to 21) */}
            <rect x="26" y="18" width="12" height="3" rx="0.5" fill="#1e293b" stroke="#0f172a" strokeWidth="0.5" />
            <circle cx="28" cy="19.5" r="0.7" fill="#e2e8f0" />
            <circle cx="36" cy="19.5" r="0.7" fill="#e2e8f0" />

            {/* Near Cast Iron Baseplate (at Y: 46 to 50 under near rail) */}
            <rect x="21" y="46" width="22" height="4.5" rx="1" fill="#1e293b" stroke="#0f172a" strokeWidth="0.8" />
            <line x1="21.5" y1="46.5" x2="42.5" y2="46.5" stroke="#475569" strokeWidth="0.8" />
            {/* Left Steel Spike Fastener with Specular Highlight */}
            <rect x="23.5" y="47" width="3.5" height="2.5" rx="0.5" fill="#334155" stroke="#0f172a" strokeWidth="0.5" />
            <circle cx="25.2" cy="48.2" r="0.9" fill="#f8fafc" />
            {/* Right Steel Spike Fastener with Specular Highlight */}
            <rect x="37" y="47" width="3.5" height="2.5" rx="0.5" fill="#334155" stroke="#0f172a" strokeWidth="0.5" />
            <circle cx="38.7" cy="48.2" r="0.9" fill="#f8fafc" />
          </pattern>

          {/* 9. REPEATING FISHPLATES (Rail Splice Expansion Joints, Width 384px) */}
          <pattern id="fishplate-joint-pattern" width="384" height="68" patternUnits="userSpaceOnUse">
            {/* Joint Gap */}
            <line x1="192" y1="34" x2="192" y2="50" stroke="#020617" strokeWidth="1.2" />
            {/* Splice Bar */}
            <rect x="174" y="39.5" width="36" height="7.5" rx="1" fill="linear-gradient(180deg, #64748b 0%, #334155 100%)" stroke="#1e293b" strokeWidth="0.8" />
            {/* 4 Hexagonal Steel Joint Bolts */}
            <circle cx="179" cy="43.2" r="1.4" fill="#cbd5e1" stroke="#0f172a" strokeWidth="0.6" />
            <circle cx="187.5" cy="43.2" r="1.4" fill="#cbd5e1" stroke="#0f172a" strokeWidth="0.6" />
            <circle cx="196.5" cy="43.2" r="1.4" fill="#cbd5e1" stroke="#0f172a" strokeWidth="0.6" />
            <circle cx="205" cy="43.2" r="1.4" fill="#cbd5e1" stroke="#0f172a" strokeWidth="0.6" />
          </pattern>
        </defs>

        {/* ========================================================
            LAYER 1: BALLAST GRAVEL EMBANKMENT
            ======================================================== */}
        <rect x="0" y="16" width="100%" height="52" fill="url(#ballast-bed-grad)" />
        <rect x="0" y="16" width="100%" height="52" fill="url(#ballast-stones-pattern)" opacity="0.85" />
        <line x1="0" y1="16" x2="100%" y2="16" stroke="rgba(203, 213, 225, 0.3)" strokeWidth="1" />
        <line x1="0" y1="67.5" x2="100%" y2="67.5" stroke="#020617" strokeWidth="1" opacity="0.9" />

        {/* ========================================================
            LAYER 2: FAR RUNNING STEEL RAIL (REAR TRACK)
            ======================================================== */}
        <rect x="0" y="22" width="100%" height="2" fill="#1e293b" />
        <rect x="0" y="20" width="100%" height="2.5" fill="#334155" />
        <rect x="0" y="17.5" width="100%" height="3" rx="0.5" fill="url(#far-railhead-specular)" stroke="#1e293b" strokeWidth="0.4" />
        <line x1="0" y1="17.8" x2="100%" y2="17.8" stroke="#ffffff" strokeWidth="0.6" opacity="0.85" />

        {/* ========================================================
            LAYER 3: 3D WOODEN SLEEPERS & CAST IRON TIE PLATES
            ======================================================== */}
        <rect x="0" y="0" width="100%" height="68" fill="url(#sleeper-unit-pattern)" />

        {/* ========================================================
            LAYER 4: NEAR RUNNING STEEL RAIL (VIGNOLES PROFILE)
            ======================================================== */}
        {/* Rail Base Flange (Foot, Y: 46 to 50) */}
        <rect x="0" y="46" width="100%" height="4" fill="url(#rail-base-flange)" stroke="#0f172a" strokeWidth="0.5" />
        {/* Rail Web (Vertical Stem, Y: 39 to 46.5) */}
        <rect x="0" y="39" width="100%" height="7.5" fill="url(#rail-web-girder)" />
        <line x1="0" y1="39.5" x2="100%" y2="39.5" stroke="#0f172a" strokeWidth="0.8" opacity="0.9" />

        {/* Fishplate Rail Splice Expansion Joints */}
        <rect x="0" y="0" width="100%" height="68" fill="url(#fishplate-joint-pattern)" />

        {/* Near Railhead (Running Crown, Y: 34 to 39.5) */}
        <rect
          x="0"
          y="34"
          width="100%"
          height="5.5"
          rx="0.75"
          fill="url(#near-railhead-specular)"
          stroke="#1e293b"
          strokeWidth="0.5"
        />

        {/* Brilliant White Specular Mirror Reflection Line at Crown Apex (Y: 34.5) */}
        <line x1="0" y1="34.5" x2="100%" y2="34.5" stroke="#ffffff" strokeWidth="1" />
        {/* Warm Studio Spotlight Reflection */}
        <line x1="0" y1="35.5" x2="100%" y2="35.5" stroke="rgba(254, 240, 138, 0.55)" strokeWidth="0.8" />
        {/* Railhead Underside Lip Shadow (Y: 39.5) */}
        <line x1="0" y1="39.5" x2="100%" y2="39.5" stroke="#090d16" strokeWidth="1" opacity="0.95" />

        {/* Soft Golden Ambient Glint Along the Railhead */}
        <line
          x1="0"
          y1="34"
          x2="100%"
          y2="34"
          stroke="rgba(254, 240, 138, 0.35)"
          strokeWidth="3.5"
          filter="blur(1.5px)"
        />
      </svg>
    </div>
  );
};

export const BoutiqueToyTrainSection: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const trainTrackRef = useRef<HTMLDivElement>(null);
  const trainCaravanRef = useRef<HTMLDivElement>(null);

  const [activeToyIdx, setActiveToyIdx] = useState(0);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  const { addToCart } = useCart();

  // ScrollTrigger: Horizontally glides the authentic locomotive train along the tracks
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: container,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.8,
        onUpdate: (self) => {
          const p = self.progress;
          setScrollProgress(p);

          // Horizontal translation of the train (Engine + 5 Carriages + Station Master Caboose):
          if (trainCaravanRef.current) {
            const totalShift = -p * 2350; // Shift train smoothly leftwards
            gsap.set(trainCaravanRef.current, {
              x: totalShift,
            });

            // Rotate wheels in physical sync with scroll speed!
            const wheelRot = p * 1560;
            gsap.utils.toArray<HTMLElement>('.train-wheel').forEach((wheel) => {
              gsap.set(wheel, { rotate: wheelRot });
            });

            // Drive rod linkage motion (piston stroke effect)
            const pistonX = Math.cos((wheelRot * Math.PI) / 180) * 12;
            const pistonY = Math.sin((wheelRot * Math.PI) / 180) * 8;
            const driveRodEl = document.querySelector('.locomotive-drive-rod');
            if (driveRodEl) {
              gsap.set(driveRodEl, { x: pistonX, y: pistonY });
            }

            // Map scroll progress to active carriage (0 to 5)
            const currentCarriage = Math.min(
              Math.floor(p * (TRAIN_TOYS.length + 1)),
              TRAIN_TOYS.length
            );
            setActiveToyIdx(currentCarriage);
          }
        },
      });
    }, container);

    return () => {
      ctx.revert();
    };
  }, []);

  const handleAddToCart = (toy: TrainToyProduct) => {
    sounds.playBoing();
    fireConfetti();
    addToCart({
      id: toy.id,
      title: toy.title,
      category: 'Designer Art Toys',
      variant: `${toy.finish} • ${toy.carriageNo}`,
      price: toy.price,
      image: toy.image,
    });
    setAddedId(toy.id);
    setTimeout(() => setAddedId(null), 2400);
  };

  const handleExploreMore = () => {
    sounds.playPop(560);
    fireConfetti();
    const target = document.getElementById('section-featured-collections');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div
      ref={containerRef}
      className="boutique-train-section-container"
      style={{
        position: 'relative',
        height: '360vh', // Expansive scroll distance for full horizontal train voyage
        background: 'linear-gradient(180deg, #faf8f5 0%, #fefcf9 35%, #faf8f5 75%, #fdfbf7 100%)',
        borderTop: '1px solid rgba(180, 140, 54, 0.15)',
        borderBottom: '1px solid rgba(180, 140, 54, 0.15)',
      }}
    >
      {/* Sticky 100vh Viewport Stage */}
      <div
        ref={stickyRef}
        style={{
          position: 'sticky',
          top: 0,
          width: '100%',
          height: '100vh',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '0.8rem 2rem 1.2rem', // Reduced padding so header never crowds the train!
          boxSizing: 'border-box',
          background: 'radial-gradient(ellipse at 50% 50%, rgba(212, 175, 55, 0.12) 0%, rgba(250, 248, 245, 0.88) 65%, #faf8f5 100%)',
        }}
      >
        {/* Soft Golden Atmosphere */}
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

        {/* ========================================================
            COMPACT HEADER: STRICTLY CONFINED TO TOP TO PREVENT ANY OVERLAP
            ======================================================== */}
        <div
          style={{
            position: 'relative',
            zIndex: 10,
            textAlign: 'center',
            maxWidth: 780,
            marginTop: 2,
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '3px 12px',
              borderRadius: 9999,
              background: 'rgba(255, 255, 255, 0.95)',
              border: '1px solid rgba(180, 140, 54, 0.3)',
              color: '#78350f',
              fontSize: 10,
              fontWeight: 800,
              letterSpacing: 1.2,
              textTransform: 'uppercase',
              marginBottom: 2,
              boxShadow: '0 2px 8px rgba(180, 140, 54, 0.08)',
            }}
          >
            <Bot style={{ width: 12, height: 12, color: '#b45309' }} />
            <span>Section 05 • The Collector Toy Train Express</span>
          </div>

          <h2
            style={{
              fontFamily: 'var(--font-heading, "Playfair Display", serif)',
              fontSize: 'clamp(1.35rem, 2.2vw, 1.85rem)',
              fontWeight: 700,
              color: '#1c1917',
              margin: '1px 0 3px',
              letterSpacing: '-0.02em',
              lineHeight: 1.15,
            }}
          >
            The Toy Universe <span style={{ fontStyle: 'italic', color: '#b45309' }}>Royal Rail Express</span>
          </h2>

          <p style={{ fontSize: 12, color: '#78716c', margin: 0 }}>
            Scroll down to watch the handcrafted steam train glide along the tracks. Each luxury coach carries an art toy standing on its roof!
          </p>
        </div>

        {/* ========================================================
            CENTER STAGE: REALISTIC RAILWAY TRACKS & TRAIN
            ======================================================== */}
        <div
          ref={trainTrackRef}
          style={{
            position: 'relative',
            zIndex: 5,
            width: '100%',
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            overflow: 'visible',
            margin: '0',
          }}
        >
          {/* Continuous Photorealistic Railway Tracks (Ballast + Oak Sleepers + Twin Polished Steel Rails) */}
          <PhotorealisticRailwayTrack />

          {/* ========================================================
              THE TRAIN CARAVAN (STEAM ENGINE + 5 COACHES + CABOOSE)
              Positioned precisely on top of the rails with ample breathing room above!
              ======================================================== */}
          <div
            ref={trainCaravanRef}
            style={{
              position: 'absolute',
              left: '8vw',
              bottom: 34, // Sits precisely on the steel rails, leaving 280px+ clear space below header!
              display: 'flex',
              alignItems: 'flex-end',
              gap: 24,
              zIndex: 10,
              willChange: 'transform',
            }}
          >
            {/* ========================================================
                1. THE PHOTOREALISTIC ROYAL STEAM LOCOMOTIVE ENGINE
                ======================================================== */}
            <div
              style={{
                position: 'relative',
                width: 280,
                height: 220,
                flexShrink: 0,
                zIndex: 15,
                filter: 'drop-shadow(0 16px 28px rgba(0,0,0,0.32))',
              }}
            >
              {/* Flared Cast-Brass Smokestack & Volumetric Steam */}
              <div
                style={{
                  position: 'absolute',
                  top: 10,
                  left: 58,
                  width: 30,
                  height: 52,
                  background: 'linear-gradient(90deg, #78350f 0%, #d4af37 35%, #fef08a 60%, #78350f 100%)',
                  borderRadius: '6px 6px 2px 2px',
                  boxShadow: '0 4px 10px rgba(0,0,0,0.3)',
                  border: '1.5px solid #fef08a',
                  zIndex: 12,
                }}
              >
                {/* Flared Crown Lip */}
                <div
                  style={{
                    position: 'absolute',
                    top: -5,
                    left: -4,
                    right: -4,
                    height: 9,
                    background: 'linear-gradient(180deg, #fef08a, #d4af37, #78350f)',
                    borderRadius: 4,
                    border: '1px solid #fef08a',
                  }}
                />
                {/* Rising Volumetric Steam Puffs */}
                <div style={{ position: 'absolute', top: -34, left: -4, display: 'flex', gap: 5, pointerEvents: 'none' }}>
                  <span className="steam-puff-1" style={{ width: 22, height: 22, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.9) 0%, rgba(254, 240, 138, 0.4) 60%, transparent 100%)', filter: 'blur(3px)' }} />
                  <span className="steam-puff-2" style={{ width: 26, height: 26, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.8) 0%, rgba(254, 240, 138, 0.3) 60%, transparent 100%)', filter: 'blur(4px)' }} />
                  <span className="steam-puff-3" style={{ width: 32, height: 32, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.7) 0%, rgba(212, 175, 55, 0.2) 60%, transparent 100%)', filter: 'blur(5px)' }} />
                </div>
              </div>

              {/* Polished Brass Steam Dome & Safety Valve */}
              <div
                style={{
                  position: 'absolute',
                  top: 24,
                  left: 114,
                  width: 24,
                  height: 34,
                  background: 'radial-gradient(circle at 40% 40%, #fef08a 0%, #d4af37 60%, #78350f 100%)',
                  borderRadius: '12px 12px 0 0',
                  boxShadow: '0 3px 6px rgba(0,0,0,0.3)',
                  border: '1px solid #fef08a',
                  zIndex: 11,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  top: 30,
                  left: 150,
                  width: 12,
                  height: 24,
                  background: 'linear-gradient(90deg, #aa771c 0%, #fef08a 50%, #78350f 100%)',
                  borderRadius: '5px 5px 0 0',
                  zIndex: 11,
                }}
              />

              {/* Cylindrical Boiler in Midnight Obsidian with 24K Gold Bands */}
              <div
                style={{
                  position: 'absolute',
                  bottom: 30,
                  left: 18,
                  width: 175,
                  height: 98,
                  background: 'linear-gradient(180deg, #334155 0%, #1e293b 22%, #0f172a 65%, #020617 100%)',
                  borderRadius: '40px 10px 10px 10px',
                  border: '2px solid rgba(212, 175, 55, 0.7)',
                  boxShadow: 'inset 0 4px 10px rgba(255,255,255,0.3), 0 8px 18px rgba(0,0,0,0.4)',
                  overflow: 'hidden',
                  zIndex: 8,
                }}
              >
                {/* 3 Gold Retaining Bands */}
                <div style={{ position: 'absolute', top: 0, bottom: 0, left: 40, width: 6, background: 'linear-gradient(90deg, #fef08a, #d4af37, #78350f)', boxShadow: '0 0 5px rgba(212, 175, 55, 0.8)' }} />
                <div style={{ position: 'absolute', top: 0, bottom: 0, left: 85, width: 6, background: 'linear-gradient(90deg, #fef08a, #d4af37, #78350f)', boxShadow: '0 0 5px rgba(212, 175, 55, 0.8)' }} />
                <div style={{ position: 'absolute', top: 0, bottom: 0, left: 130, width: 6, background: 'linear-gradient(90deg, #fef08a, #d4af37, #78350f)', boxShadow: '0 0 5px rgba(212, 175, 55, 0.8)' }} />

                {/* Cast Brass Builder's Plaque */}
                <div
                  style={{
                    position: 'absolute',
                    bottom: 20,
                    left: 50,
                    padding: '2px 10px',
                    borderRadius: 4,
                    background: 'linear-gradient(135deg, #d4af37 0%, #78350f 100%)',
                    border: '1px solid #fef08a',
                    color: '#fff',
                    fontSize: 8,
                    fontWeight: 800,
                    letterSpacing: 1.5,
                    textTransform: 'uppercase',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.6)',
                  }}
                >
                  LUMINA 01 • ROYAL EXPRESS
                </div>
              </div>

              {/* High-Power Forward Brass Searchlight & Volumetric Light Beam */}
              <div
                style={{
                  position: 'absolute',
                  bottom: 66,
                  left: 4,
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  background: 'radial-gradient(circle at 45% 45%, #fef08a 0%, #d4af37 60%, #78350f 100%)',
                  boxShadow: '0 0 25px #fef08a, -15px 0 45px rgba(254, 240, 138, 0.7)',
                  border: '2px solid #d4af37',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 25,
                }}
              >
                <div style={{ width: 16, height: 16, borderRadius: '50%', background: '#fffbeb', boxShadow: '0 0 10px #fff' }} />
                <div className="headlight-light-beam" />
              </div>

              {/* Driver's Cabin */}
              <div
                style={{
                  position: 'absolute',
                  bottom: 30,
                  right: 4,
                  width: 100,
                  height: 138,
                  background: 'linear-gradient(180deg, #334155 0%, #1e293b 40%, #0f172a 100%)',
                  borderRadius: '14px 14px 0 0',
                  border: '2px solid rgba(212, 175, 55, 0.75)',
                  boxShadow: 'inset 0 4px 8px rgba(255,255,255,0.25), 0 8px 18px rgba(0,0,0,0.4)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  paddingTop: 16,
                  zIndex: 12,
                }}
              >
                {/* Curved Clerestory Roof Rail */}
                <div
                  style={{
                    position: 'absolute',
                    top: -7,
                    left: -5,
                    right: -5,
                    height: 10,
                    borderRadius: '10px 10px 0 0',
                    background: 'linear-gradient(90deg, #d4af37, #fef08a, #78350f)',
                    border: '1px solid #fef08a',
                  }}
                />

                {/* Arched Beveled Glass Cabin Window */}
                <div
                  className="coach-window-glow"
                  style={{
                    width: 50,
                    height: 44,
                    borderRadius: '24px 24px 4px 4px',
                    border: '2px solid #d4af37',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: 2, background: '#78350f' }} />
                  <div style={{ position: 'absolute', top: 0, bottom: 0, left: '50%', width: 2, background: '#78350f' }} />
                </div>
              </div>

              {/* Cowcatcher & Twin Brass Buffers */}
              <div
                style={{
                  position: 'absolute',
                  bottom: 16,
                  left: -12,
                  width: 32,
                  height: 28,
                  background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
                  clipPath: 'polygon(0% 100%, 100% 0%, 100% 100%)',
                  borderBottom: '3px solid #d4af37',
                  zIndex: 20,
                }}
              >
                <div style={{ width: '100%', height: '100%', backgroundImage: 'repeating-linear-gradient(45deg, #d4af37 0px, #d4af37 2px, transparent 2px, transparent 5px)' }} />
              </div>
              <div style={{ position: 'absolute', bottom: 25, left: -12, width: 12, height: 7, borderRadius: '3px 0 0 3px', background: 'linear-gradient(180deg, #fef08a, #d4af37, #78350f)', boxShadow: '0 2px 4px rgba(0,0,0,0.5)', zIndex: 21 }} />
              <div style={{ position: 'absolute', bottom: 38, left: -12, width: 12, height: 7, borderRadius: '3px 0 0 3px', background: 'linear-gradient(180deg, #fef08a, #d4af37, #78350f)', boxShadow: '0 2px 4px rgba(0,0,0,0.5)', zIndex: 21 }} />

              {/* 3 Real Flanged Steel Drive Wheels */}
              <div
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 20,
                  display: 'flex',
                  gap: 14,
                  zIndex: 10,
                }}
              >
                <div className="train-wheel large-wheel" style={{ width: 56, height: 56 }}>
                  <div className="wheel-counterweight" />
                  <div className="wheel-spokes" />
                  <div className="wheel-hubcap" />
                </div>
                <div className="train-wheel large-wheel" style={{ width: 56, height: 56 }}>
                  <div className="wheel-counterweight" />
                  <div className="wheel-spokes" />
                  <div className="wheel-hubcap" />
                </div>
                <div className="train-wheel large-wheel" style={{ width: 56, height: 56 }}>
                  <div className="wheel-counterweight" />
                  <div className="wheel-spokes" />
                  <div className="wheel-hubcap" />
                </div>
              </div>

              {/* Metallic Drive Rod Linkage Bar */}
              <div className="locomotive-drive-rod" style={{ width: 140, bottom: 22, left: 24 }} />
            </div>

            {/* ========================================================
                2. THE 5 LUXURY PULLMAN CARRIAGES ("DIBBE")
                Images are grand and wide matching the carriage ("dibboko ki trah")!
                ======================================================== */}
            {TRAIN_TOYS.map((toy, idx) => {
              const isSelected = idx === activeToyIdx;
              return (
                <div
                  key={toy.id}
                  style={{
                    position: 'relative',
                    width: 350,
                    flexShrink: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    zIndex: isSelected ? 20 : 10,
                  }}
                >
                  {/* TOP OF DIBBA: GRAND WIDE ART TOY DISPLAY ("IMG KO BADA RAKHO DIBBOKO KI TRAH") */}
                  <motion.div
                    whileHover={{ scale: 1.04, y: -4 }}
                    style={{
                      position: 'relative',
                      width: 320,
                      height: 205,
                      marginBottom: -8,
                      zIndex: 12,
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                    }}
                    onClick={() => {
                      sounds.playPop(520 + idx * 30);
                      setActiveToyIdx(idx);
                    }}
                  >
                    {/* Spotlight Cone */}
                    <div
                      style={{
                        position: 'absolute',
                        top: -10,
                        width: 280,
                        height: 180,
                        background: `radial-gradient(ellipse at 50% 10%, ${toy.themeColor}55 0%, transparent 70%)`,
                        filter: 'blur(10px)',
                        pointerEvents: 'none',
                        zIndex: 1,
                      }}
                    />

                    {/* Figurine Photo Card — Grand & Wide Matching Carriage */}
                    <div
                      style={{
                        position: 'relative',
                        width: 316,
                        height: 190,
                        borderRadius: 16,
                        overflow: 'hidden',
                        background: '#ffffff',
                        border: `2.5px solid ${toy.themeColor}`,
                        boxShadow: '0 16px 36px rgba(0,0,0,0.25), inset 0 2px 4px rgba(255,255,255,0.9)',
                        zIndex: 2,
                      }}
                    >
                      <img
                        src={toy.image}
                        alt={toy.title}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = toy.fallbackImage;
                        }}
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
                          padding: '3px 9px',
                          borderRadius: 9999,
                          background: 'rgba(255, 255, 255, 0.95)',
                          border: `1.5px solid ${toy.themeColor}`,
                          color: '#1c1917',
                          fontSize: 9,
                          fontWeight: 800,
                          textTransform: 'uppercase',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
                        }}
                      >
                        {toy.badge}
                      </span>
                    </div>

                    {/* Brass Display Turntable Base — Spanning the full width of the image */}
                    <div
                      style={{
                        width: 320,
                        height: 12,
                        borderRadius: '50%',
                        background: 'linear-gradient(180deg, #fef08a 0%, #d4af37 45%, #78350f 100%)',
                        boxShadow: '0 5px 12px rgba(0,0,0,0.3)',
                        border: '1px solid #fef08a',
                        zIndex: 3,
                        marginTop: -6,
                      }}
                    />
                  </motion.div>

                  {/* BODY OF DIBBA: PULLMAN CARRIAGE WITH COMPLETE DETAILS */}
                  <div
                    style={{
                      position: 'relative',
                      width: '100%',
                      borderRadius: '14px 14px 6px 6px',
                      padding: '12px 18px 16px',
                      background: isSelected
                        ? 'linear-gradient(180deg, #ffffff 0%, #fcfbf7 100%)'
                        : 'linear-gradient(180deg, #faf8f5 0%, #f5f5f4 100%)',
                      border: isSelected
                        ? `2.5px solid ${toy.themeColor}`
                        : '1.5px solid rgba(180, 140, 54, 0.35)',
                      boxShadow: isSelected
                        ? `0 18px 45px rgba(0,0,0,0.18), 0 0 22px ${toy.themeColor}33`
                        : '0 10px 24px rgba(0,0,0,0.08)',
                      transition: 'all 0.3s ease',
                      boxSizing: 'border-box',
                    }}
                  >
                    {/* Roof Trim */}
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        height: 6,
                        background: 'linear-gradient(90deg, #d4af37 0%, #fef08a 50%, #aa771c 100%)',
                        borderRadius: '12px 12px 0 0',
                      }}
                    />

                    {/* 3 Arched Passenger Windows */}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'center',
                        gap: 12,
                        marginBottom: 6,
                        marginTop: 2,
                      }}
                    >
                      {[1, 2, 3].map((w) => (
                        <div
                          key={w}
                          className="coach-window-glow"
                          style={{
                            width: 36,
                            height: 18,
                            borderRadius: '10px 10px 2px 2px',
                            border: '1px solid #d4af37',
                            position: 'relative',
                            overflow: 'hidden',
                          }}
                        >
                          <div style={{ position: 'absolute', top: 0, bottom: 0, left: '50%', width: 1, background: '#78350f' }} />
                        </div>
                      ))}
                    </div>

                    {/* Embossed Brass Carriage Plaque */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '3px 8px',
                        borderRadius: 5,
                        background: 'linear-gradient(135deg, #1c1917 0%, #292524 100%)',
                        border: '1px solid rgba(212, 175, 55, 0.6)',
                        marginBottom: 6,
                        boxShadow: '0 2px 5px rgba(0,0,0,0.2)',
                      }}
                    >
                      <span
                        style={{
                          fontSize: 9.5,
                          fontWeight: 800,
                          letterSpacing: 1.5,
                          color: '#fef08a',
                          textTransform: 'uppercase',
                        }}
                      >
                        {toy.carriageNo} • ROYAL PULLMAN
                      </span>
                      <span
                        style={{
                          fontSize: 9,
                          color: '#e7e5e4',
                          fontWeight: 700,
                        }}
                      >
                        {toy.edition}
                      </span>
                    </div>

                    {/* Product Title Link to PDP */}
                    <Link
                      href={`/product/${toy.id}`}
                      style={{ textDecoration: 'none', color: '#1c1917', display: 'block' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        sounds.playPop(480);
                      }}
                    >
                      <h3
                        style={{
                          fontSize: '0.98rem',
                          fontWeight: 700,
                          color: '#1c1917',
                          margin: '0 0 3px',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          fontFamily: 'var(--font-heading, serif)',
                        }}
                      >
                        {toy.title}
                      </h3>
                    </Link>

                    {/* Product Finish & Specs */}
                    <p
                      style={{
                        fontSize: 10.5,
                        color: '#b45309',
                        fontWeight: 700,
                        margin: '0 0 3px',
                      }}
                    >
                      Finish: {toy.finish}
                    </p>

                    <p
                      style={{
                        fontSize: 10.5,
                        color: '#57534e',
                        margin: '0 0 8px',
                        lineHeight: 1.4,
                        height: 26,
                        overflow: 'hidden',
                      }}
                    >
                      {toy.specs}
                    </p>

                    {/* Price & Add to Bag / View Details */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingTop: 6,
                        borderTop: '1px solid rgba(180, 140, 54, 0.2)',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 9, color: '#78716c', textTransform: 'uppercase', fontWeight: 600 }}>Collector Price</div>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
                          <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1c1917' }}>
                            ₹{toy.price}
                          </span>
                          <span style={{ fontSize: '0.8rem', color: '#a8a29e', textDecoration: 'line-through' }}>
                            ₹{toy.originalPrice}
                          </span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Link
                          href={`/product/${toy.id}`}
                          className="btn-luxury-secondary"
                          style={{
                            padding: '6px 10px',
                            fontSize: 11,
                            textDecoration: 'none',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            background: '#ffffff',
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            sounds.playPop(500);
                          }}
                          title="View Product Page"
                        >
                          <Eye style={{ width: 12, height: 12 }} />
                          <span>Details</span>
                        </Link>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAddToCart(toy);
                          }}
                          className="btn-luxury-primary"
                          style={{
                            padding: '6px 12px',
                            fontSize: 11,
                            background: `linear-gradient(135deg, ${toy.themeColor} 0%, #1c1917 100%)`,
                            boxShadow: `0 4px 12px ${toy.themeColor}44`,
                          }}
                        >
                          <ShoppingBag style={{ width: 12, height: 12 }} />
                          <span>{addedId === toy.id ? 'Added ✓' : 'Add'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Coupling Buffers */}
                    <div style={{ position: 'absolute', right: -14, bottom: 20, width: 14, height: 8, borderRadius: '0 3px 3px 0', background: 'linear-gradient(180deg, #fef08a, #d4af37, #78350f)', boxShadow: '0 2px 4px rgba(0,0,0,0.5)', zIndex: 5 }} />
                    <div style={{ position: 'absolute', left: -14, bottom: 20, width: 14, height: 8, borderRadius: '3px 0 0 3px', background: 'linear-gradient(180deg, #fef08a, #d4af37, #78350f)', boxShadow: '0 2px 4px rgba(0,0,0,0.5)', zIndex: 5 }} />
                  </div>

                  {/* 4 Wheels on Bogie Trucks */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      width: '84%',
                      marginTop: -4,
                      zIndex: 8,
                      position: 'relative',
                    }}
                  >
                    <div style={{ position: 'absolute', top: 16, left: 8, right: 8, height: 6, background: 'linear-gradient(180deg, #475569 0%, #1e293b 100%)', borderRadius: 3, zIndex: 1 }} />
                    <div style={{ display: 'flex', gap: 5, zIndex: 2 }}>
                      <div className="train-wheel carriage-wheel"><div className="wheel-spokes" /><div className="wheel-hubcap" /></div>
                      <div className="train-wheel carriage-wheel"><div className="wheel-spokes" /><div className="wheel-hubcap" /></div>
                    </div>
                    <div style={{ display: 'flex', gap: 5, zIndex: 2 }}>
                      <div className="train-wheel carriage-wheel"><div className="wheel-spokes" /><div className="wheel-hubcap" /></div>
                      <div className="train-wheel carriage-wheel"><div className="wheel-spokes" /><div className="wheel-hubcap" /></div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* ========================================================
                3. STATION MASTER OPEN CABOOSE / OBSERVATION BRAKE VAN
                ======================================================== */}
            <div
              style={{
                position: 'relative',
                width: 350,
                flexShrink: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                zIndex: 18,
              }}
            >
              {/* OPEN REAR OBSERVATION DECK & WAVING STATION MASTER */}
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  height: 205,
                  marginBottom: -8,
                  zIndex: 12,
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                }}
              >
                {/* Vintage Station Master Open Balcony Deck with Brass Railings */}
                <div
                  style={{
                    position: 'relative',
                    width: 280,
                    height: 185,
                    background: 'linear-gradient(180deg, rgba(82, 45, 20, 0.15) 0%, rgba(45, 24, 16, 0.45) 100%)',
                    borderRadius: '16px 16px 0 0',
                    border: '2px solid #d4af37',
                    borderBottom: 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    paddingBottom: 8,
                    boxShadow: '0 12px 28px rgba(0,0,0,0.25)',
                  }}
                >
                  {/* Glowing Red Rear Caboose Marker Lanterns on Both Corners */}
                  <div
                    className="red-caboose-lantern"
                    style={{
                      position: 'absolute',
                      top: 10,
                      left: -8,
                      width: 14,
                      height: 18,
                      borderRadius: 3,
                      background: 'radial-gradient(circle, #fca5a5 0%, #ef4444 60%, #991b1b 100%)',
                      border: '1.5px solid #d4af37',
                    }}
                  />
                  <div
                    className="red-caboose-lantern"
                    style={{
                      position: 'absolute',
                      top: 10,
                      right: -8,
                      width: 14,
                      height: 18,
                      borderRadius: 3,
                      background: 'radial-gradient(circle, #fca5a5 0%, #ef4444 60%, #991b1b 100%)',
                      border: '1.5px solid #d4af37',
                    }}
                  />

                  {/* Station Master Speech Pill */}
                  <div
                    style={{
                      position: 'absolute',
                      top: -16,
                      background: '#10b981',
                      color: '#ffffff',
                      padding: '3px 12px',
                      borderRadius: 9999,
                      fontSize: 9.5,
                      fontWeight: 800,
                      letterSpacing: 1,
                      textTransform: 'uppercase',
                      boxShadow: '0 3px 8px rgba(16, 185, 129, 0.4)',
                      border: '1px solid #6ee7b7',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    All Aboard • Explore All!
                  </div>

                  {/* THE STATION MASTER CHARACTER STANDING ON DECK */}
                  <div
                    style={{
                      position: 'relative',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                    }}
                  >
                    {/* Station Master Peaked Navy Cap with Gold Badge */}
                    <div
                      style={{
                        width: 36,
                        height: 14,
                        background: '#0f172a',
                        borderRadius: '6px 6px 0 0',
                        border: '1.5px solid #d4af37',
                        position: 'relative',
                        display: 'flex',
                        justifyContent: 'center',
                      }}
                    >
                      <div style={{ position: 'absolute', top: 2, width: 8, height: 3, background: '#fef08a', borderRadius: 1 }} />
                      <div style={{ position: 'absolute', bottom: -3, width: 40, height: 4, background: '#020617', borderRadius: '0 0 4px 4px' }} />
                    </div>

                    {/* Station Master Head & Friendly Moustache */}
                    <div
                      style={{
                        width: 26,
                        height: 24,
                        borderRadius: '50%',
                        background: '#fed7aa',
                        border: '1px solid #d4af37',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        position: 'relative',
                      }}
                    >
                      <div style={{ display: 'flex', gap: 6, marginTop: -2 }}>
                        <div style={{ width: 2.5, height: 2.5, borderRadius: '50%', background: '#1c1917' }} />
                        <div style={{ width: 2.5, height: 2.5, borderRadius: '50%', background: '#1c1917' }} />
                      </div>
                      <div style={{ width: 15, height: 3.5, background: '#78350f', borderRadius: 2, marginTop: 2 }} />
                    </div>

                    {/* Navy Conductor Coat with Gold Buttons */}
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)',
                        borderRadius: '6px 6px 0 0',
                        border: '1.5px solid #d4af37',
                        position: 'relative',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        paddingTop: 5,
                      }}
                    >
                      <div style={{ position: 'absolute', top: 0, left: -2, width: 7, height: 3, background: '#fef08a', borderRadius: 1 }} />
                      <div style={{ position: 'absolute', top: 0, right: -2, width: 7, height: 3, background: '#fef08a', borderRadius: 1 }} />

                      <div style={{ display: 'flex', gap: 7, marginBottom: 3 }}>
                        <div style={{ width: 3.5, height: 3.5, borderRadius: '50%', background: '#fef08a' }} />
                        <div style={{ width: 3.5, height: 3.5, borderRadius: '50%', background: '#fef08a' }} />
                      </div>
                      <div style={{ display: 'flex', gap: 7 }}>
                        <div style={{ width: 3.5, height: 3.5, borderRadius: '50%', background: '#fef08a' }} />
                        <div style={{ width: 3.5, height: 3.5, borderRadius: '50%', background: '#fef08a' }} />
                      </div>

                      {/* WAVING GREEN SIGNAL FLAG IN RIGHT HAND */}
                      <div
                        style={{
                          position: 'absolute',
                          top: 8,
                          right: -42,
                          display: 'flex',
                          alignItems: 'center',
                          zIndex: 10,
                        }}
                      >
                        <div
                          style={{
                            width: 3.5,
                            height: 52,
                            background: 'linear-gradient(180deg, #fef08a 0%, #d4af37 50%, #78350f 100%)',
                            borderRadius: 2,
                            boxShadow: '0 2px 4px rgba(0,0,0,0.3)',
                          }}
                        />

                        <div
                          className="waving-green-flag"
                          style={{
                            width: 44,
                            height: 30,
                            background: 'linear-gradient(135deg, #34d399 0%, #10b981 50%, #047857 100%)',
                            borderRadius: '0 5px 5px 0',
                            border: '1.5px solid #a7f3d0',
                            boxShadow: '0 4px 12px rgba(16, 185, 129, 0.45)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginLeft: -1,
                            marginTop: -22,
                          }}
                        >
                          <Sparkles style={{ width: 16, height: 16, color: '#ffffff' }} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Brass Baluster Observation Railing */}
                  <div
                    style={{
                      width: '100%',
                      height: 24,
                      borderTop: '3px solid #d4af37',
                      backgroundImage: 'repeating-linear-gradient(90deg, #d4af37 0px, #d4af37 3px, transparent 3px, transparent 18px)',
                      marginTop: 4,
                    }}
                  />
                </div>
              </div>

              {/* BODY OF CABOOSE: "EXPLORE MORE PRODUCTS" SHOWCASE */}
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  borderRadius: '14px 14px 6px 6px',
                  padding: '14px 18px 16px',
                  background: 'linear-gradient(180deg, #ffffff 0%, #fdfbf7 100%)',
                  border: '2.5px solid #10b981',
                  boxShadow: '0 18px 45px rgba(16, 185, 129, 0.22), 0 0 25px rgba(16, 185, 129, 0.2)',
                  transition: 'all 0.3s ease',
                  boxSizing: 'border-box',
                  textAlign: 'center',
                }}
              >
                {/* Brass Plaque */}
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '3px 10px',
                    borderRadius: 5,
                    background: 'linear-gradient(135deg, #064e3b 0%, #047857 100%)',
                    border: '1px solid #34d399',
                    marginBottom: 8,
                    boxShadow: '0 2px 5px rgba(0,0,0,0.2)',
                  }}
                >
                  <Flag style={{ width: 11, height: 11, color: '#a7f3d0' }} />
                  <span
                    style={{
                      fontSize: 9.5,
                      fontWeight: 800,
                      letterSpacing: 1.5,
                      color: '#fef08a',
                      textTransform: 'uppercase',
                    }}
                  >
                    CABOOSE • GUARD VAN NO. 06
                  </span>
                </div>

                <h3
                  style={{
                    fontSize: '1.05rem',
                    fontWeight: 800,
                    color: '#064e3b',
                    margin: '0 0 4px',
                    fontFamily: 'var(--font-heading, serif)',
                  }}
                >
                  Explore More Products
                </h3>

                <p
                  style={{
                    fontSize: 11,
                    color: '#57534e',
                    margin: '0 0 12px',
                    lineHeight: 1.4,
                  }}
                >
                  Over 40+ personalized floating frames, collector art toys, and luxury unboxing hampers await you!
                </p>

                {/* Big Explore More Products Button */}
                <button
                  onClick={handleExploreMore}
                  className="btn-luxury-primary"
                  style={{
                    width: '100%',
                    padding: '9px 16px',
                    fontSize: 12,
                    fontWeight: 800,
                    background: 'linear-gradient(135deg, #10b981 0%, #047857 100%)',
                    border: '1.5px solid #34d399',
                    boxShadow: '0 6px 18px rgba(16, 185, 129, 0.4)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    cursor: 'pointer',
                  }}
                >
                  <Compass style={{ width: 14, height: 14 }} />
                  <span>Explore Full Collection</span>
                  <ArrowRight style={{ width: 14, height: 14 }} />
                </button>

                {/* Left & Right Coupling Buffers */}
                <div style={{ position: 'absolute', left: -14, bottom: 20, width: 14, height: 8, borderRadius: '3px 0 0 3px', background: 'linear-gradient(180deg, #fef08a, #d4af37, #78350f)', boxShadow: '0 2px 4px rgba(0,0,0,0.5)', zIndex: 5 }} />
              </div>

              {/* 4 Wheels on Bogie Trucks under Caboose */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  width: '84%',
                  marginTop: -4,
                  zIndex: 8,
                  position: 'relative',
                }}
              >
                <div style={{ position: 'absolute', top: 16, left: 8, right: 8, height: 6, background: 'linear-gradient(180deg, #475569 0%, #1e293b 100%)', borderRadius: 3, zIndex: 1 }} />
                <div style={{ display: 'flex', gap: 5, zIndex: 2 }}>
                  <div className="train-wheel carriage-wheel"><div className="wheel-spokes" /><div className="wheel-hubcap" /></div>
                  <div className="train-wheel carriage-wheel"><div className="wheel-spokes" /><div className="wheel-hubcap" /></div>
                </div>
                <div style={{ display: 'flex', gap: 5, zIndex: 2 }}>
                  <div className="train-wheel carriage-wheel"><div className="wheel-spokes" /><div className="wheel-hubcap" /></div>
                  <div className="train-wheel carriage-wheel"><div className="wheel-spokes" /><div className="wheel-hubcap" /></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom HUD: Active Carriage Progress Indicator */}
        <div
          style={{
            position: 'relative',
            zIndex: 15,
            width: '100%',
            maxWidth: 920,
            padding: '8px 20px',
            borderRadius: 9999,
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(16px)',
            border: '1px solid rgba(180, 140, 54, 0.28)',
            boxShadow: '0 6px 20px rgba(180, 140, 54, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div className="live-dot" />
            <span style={{ fontSize: 10.5, color: '#b45309', fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1 }}>
              Royal Express Track
            </span>
            <span style={{ fontSize: 11.5, color: '#1c1917', fontWeight: 700 }}>
              {activeToyIdx < TRAIN_TOYS.length
                ? `Carriage 0${activeToyIdx + 1} of 05 in View`
                : 'Station Master Caboose in View'}
            </span>
          </div>

          {/* Quick Jump Buttons */}
          <div style={{ display: 'flex', gap: 5 }}>
            {TRAIN_TOYS.map((t, idx) => (
              <button
                key={t.id}
                onClick={() => {
                  sounds.playPop(460 + idx * 30);
                  setActiveToyIdx(idx);
                }}
                style={{
                  padding: '3px 9px',
                  borderRadius: 9999,
                  border: '1px solid',
                  borderColor: idx === activeToyIdx ? '#b45309' : 'rgba(180, 140, 54, 0.25)',
                  background: idx === activeToyIdx ? 'linear-gradient(135deg, #f59e0b 0%, #b45309 100%)' : '#ffffff',
                  color: idx === activeToyIdx ? '#ffffff' : '#57534e',
                  fontSize: 9.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                  boxShadow: idx === activeToyIdx ? '0 2px 6px rgba(180, 140, 54, 0.35)' : 'none',
                }}
              >
                0{idx + 1}
              </button>
            ))}

            {/* Jump Button for Caboose */}
            <button
              onClick={() => {
                sounds.playPop(620);
                setActiveToyIdx(5);
              }}
              style={{
                padding: '3px 10px',
                borderRadius: 9999,
                border: '1px solid',
                borderColor: activeToyIdx === 5 ? '#047857' : 'rgba(16, 185, 129, 0.4)',
                background: activeToyIdx === 5 ? 'linear-gradient(135deg, #10b981 0%, #047857 100%)' : '#ecfdf5',
                color: activeToyIdx === 5 ? '#ffffff' : '#047857',
                fontSize: 9.5,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              Explore ➔
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {activeToyIdx < TRAIN_TOYS.length && (
              <Link
                href={`/product/${TRAIN_TOYS[activeToyIdx]?.id || 'toy-train-1'}`}
                className="btn-luxury-secondary"
                style={{
                  padding: '4px 12px',
                  fontSize: 10.5,
                  fontWeight: 800,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  borderRadius: 9999,
                  background: '#ffffff',
                }}
                onClick={() => sounds.playPop(520)}
                title="View Carriage Product PDP"
              >
                <Eye style={{ width: 12, height: 12 }} />
                <span>View PDP</span>
                <ArrowRight style={{ width: 11, height: 11 }} />
              </Link>
            )}
            <span style={{ fontSize: 11, color: '#78716c' }}>
              Scroll horizontally along the tracks ↓
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
