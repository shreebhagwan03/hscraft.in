'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, AnimatePresence } from 'framer-motion';
import { useCart } from '@/context/CartContext';
import { HomeCategoriesSection } from '@/components/HomeCategoriesSection';
import { sounds } from '@/lib/audio';
import {
  Sparkles,
  ShoppingBag,
  Eye,
  ChevronRight,
  ChevronLeft,
  Maximize2,
  X,
  Camera,
  ChevronDown,
  Layers,
  ShieldCheck,
  Truck,
  RotateCcw,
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
      particleCount: 60,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#b88652', '#d4af37', '#fde047', '#fed7aa', '#ffffff'],
    });
  } catch {}
};

export interface FrameProduct {
  id: string;
  title: string;
  finish: string;
  photoUrl: string;
  fallbackPhoto: string;
  price: number;
  originalPrice: number;
  tag: string;
  specs: string;
  dimensions: string;
  description: string;
  accentColor: string;
  borderStyle: string;
  matColor: string;
  finishType: 'gold' | 'oak' | 'obsidian' | 'acrylic' | 'filigree' | 'rosegold' | 'celestial';
}

export const REAL_FRAMES: FrameProduct[] = [
  {
    id: 'frame-nordic-oak',
    title: 'Nordic Scandi Natural Grain Warm Oak Frame',
    finish: 'Sustainably Harvested Nordic White Oak',
    photoUrl: '/assets/products/scandi-oak-frame.jpg',
    fallbackPhoto: '/assets/products/couple-portrait.jpg',
    price: 3499,
    originalPrice: 4299,
    tag: 'Organic Minimalist',
    specs: 'Natural Wax Seal • Tactile Wood Grain • Shadowbox Depth',
    dimensions: '12 × 16 in (30 × 40 cm)',
    description:
      'Precision milled from seasoned Scandinavian white oak. Features a recessed shadowbox profile that lends natural warmth and subtle organic texture to any living space.',
    accentColor: '#b88652',
    borderStyle: 'linear-gradient(135deg, #c49a6c 0%, #a47148 40%, #85532d 75%, #b28358 100%)',
    matColor: '#faf7f2',
    finishType: 'oak',
  },
  {
    id: 'frame-royal-gold',
    title: 'The Royal Champagne 24K Gold Floating Frame',
    finish: '24K Hand-Beveled Gold Leaf on Solid Brass',
    photoUrl: '/assets/products/royal-gold-frame.jpg',
    fallbackPhoto: '/assets/products/couple-portrait.jpg',
    price: 4499,
    originalPrice: 5999,
    tag: 'Signature Heirloom',
    specs: 'Dual Optical Glass • Anti-Reflective Tru-Vue • Archival Grade',
    dimensions: '16 × 20 in (40 × 50 cm)',
    description:
      'Individually burnished with genuine 24K gold foil by master gilders. Your cherished portrait floats suspended between two sheets of crystal-clear museum glass with zero shadow distortion.',
    accentColor: '#d4af37',
    borderStyle: 'linear-gradient(135deg, #f5d061 0%, #d4af37 35%, #aa771c 70%, #d4af37 100%)',
    matColor: '#fcfbf7',
    finishType: 'gold',
  },
  {
    id: 'frame-obsidian-noir',
    title: 'Imperial Obsidian Noir Anodized Aluminum Frame',
    finish: 'Matte Charcoal Obsidian Brushed Metal',
    photoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop&q=80',
    fallbackPhoto: '/assets/products/couple-portrait.jpg',
    price: 3999,
    originalPrice: 4999,
    tag: 'Contemporary Modern',
    specs: 'Chamfered Hairline Edge • Anti-Glare Glazing • 100-Yr Archival',
    dimensions: '16 × 20 in (40 × 50 cm)',
    description:
      'Engineered from aerospace-grade aluminum with a deep charcoal matte anodized finish. Features a micro-beveled rim that creates intense visual contrast for fine-art portraits.',
    accentColor: '#262626',
    borderStyle: 'linear-gradient(135deg, #44403c 0%, #1c1917 50%, #292524 100%)',
    matColor: '#f5f5f4',
    finishType: 'obsidian',
  },
  {
    id: 'frame-optical-acrylic',
    title: 'Floating Prismatic Acrylic Standoff Frame',
    finish: 'Diamond-Polished Lucite Acrylic & Brass Standoffs',
    photoUrl: '/assets/products/unboxing-moment.jpg',
    fallbackPhoto: '/assets/products/couple-portrait.jpg',
    price: 3299,
    originalPrice: 3999,
    tag: 'Zero-Gravity Float',
    specs: 'Diamond-Beveled Edge • Knurled Brass Pins • 99.8% Clarity',
    dimensions: '11 × 14 in (28 × 35 cm)',
    description:
      'Two heavy 8mm slabs of cast optical acrylic clamped with four solid brass knurled standoff pins. Your photo hovers 2 inches off the wall in pristine clarity.',
    accentColor: '#0284c7',
    borderStyle: 'linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(224,242,254,0.7) 50%, rgba(255,255,255,0.9) 100%)',
    matColor: 'transparent',
    finishType: 'acrylic',
  },
  {
    id: 'frame-antique-filigree',
    title: 'Florentine Antique Heritage Filigree Frame',
    finish: 'Cast Vintage Brass with Hand-Rubbed Amber Patina',
    photoUrl: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=800&auto=format&fit=crop&q=80',
    fallbackPhoto: '/assets/products/royal-gold-frame.jpg',
    price: 4999,
    originalPrice: 6499,
    tag: 'Vintage Baroque',
    specs: 'Embossed Floral Relief • Heavy Cast Weight • Archival Velvet Back',
    dimensions: '14 × 18 in (35 × 45 cm)',
    description:
      'Cast with classical Renaissance filigree motifs and finished with warm amber antiquing paste. A timeless heirloom designed to showcase life’s grandest milestones.',
    accentColor: '#c59b27',
    borderStyle: 'linear-gradient(135deg, #e6ca65 0%, #aa820a 35%, #664d00 70%, #d4af37 100%)',
    matColor: '#fefce8',
    finishType: 'filigree',
  },
  {
    id: 'frame-rose-gold',
    title: 'Atelier Rose Gold Satin Keepsake Frame',
    finish: '18K Rose Gold Satin Electroplate',
    photoUrl: '/assets/products/couple-portrait.jpg',
    fallbackPhoto: '/assets/products/royal-gold-frame.jpg',
    price: 4199,
    originalPrice: 5199,
    tag: 'Anniversary Special',
    specs: 'Subtle Pink Specular Sheen • Beveled Cotton Mat • Dual Glass',
    dimensions: '12 × 16 in (30 × 40 cm)',
    description:
      'A romantic, warm blush gold finish achieved through genuine 18K rose gold electroplating and hand-brushed satin graining. Perfect for commemorating weddings and milestone anniversaries.',
    accentColor: '#e0a899',
    borderStyle: 'linear-gradient(135deg, #fbcfe8 0%, #e0a899 40%, #be185d 75%, #f472b6 100%)',
    matColor: '#fff1f2',
    finishType: 'rosegold',
  },
  {
    id: 'frame-celestial-backlit',
    title: 'Celestial Starlight Ambient Halo Backlit Frame',
    finish: 'Deep Archival Shadowbox with 2700K Warm LED Halo',
    photoUrl: '/assets/products/crystal-memory-cube.jpg',
    fallbackPhoto: '/assets/products/couple-portrait.jpg',
    price: 5499,
    originalPrice: 6999,
    tag: 'Illuminated Art Piece',
    specs: 'Warm Museum Glow • Concealed USB-C Battery • Touch Dimmer',
    dimensions: '16 × 24 in (40 × 60 cm)',
    description:
      'Features a hidden perimeter halo of 2700K high-CRI LEDs that casts a warm, ethereal museum glow against your wall, turning your living room into a private art gallery at night.',
    accentColor: '#f59e0b',
    borderStyle: 'linear-gradient(135deg, #fde68a 0%, #f59e0b 50%, #78350f 100%)',
    matColor: '#fffbeb',
    finishType: 'celestial',
  },
];

// Reusable Realistic Interlocking 3D Hanging Chain Column
const HangingChainColumn: React.FC<{ linkCount?: number }> = ({ linkCount = 5 }) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.25))',
      }}
    >
      {/* Ceiling Brass Anchor Plate */}
      <div
        style={{
          width: 22,
          height: 8,
          background: 'linear-gradient(180deg, #d4af37 0%, #78350f 100%)',
          borderRadius: '0 0 4px 4px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.3)',
          border: '1px solid rgba(254, 240, 138, 0.6)',
        }}
      />

      {/* Interlocking Oval Chain Links */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: -2 }}>
        {Array.from({ length: linkCount }).map((_, i) => {
          const isFront = i % 2 === 0;
          return (
            <div
              key={i}
              style={{
                width: isFront ? 15 : 8,
                height: 18,
                borderRadius: 9999,
                border: `${isFront ? '3px' : '2.5px'} solid`,
                borderColor: isFront ? '#b88652' : '#8b5a2b',
                background: isFront
                  ? 'linear-gradient(135deg, #fef08a 0%, #d4af37 40%, #78350f 100%)'
                  : 'linear-gradient(180deg, #fef08a 0%, #aa771c 50%, #522d14 100%)',
                marginTop: -6,
                transform: isFront ? 'none' : 'scaleX(0.75)',
                boxShadow: isFront ? '0 2px 4px rgba(0,0,0,0.25)' : 'none',
                zIndex: i,
              }}
            />
          );
        })}
      </div>
    </div>
  );
};

// ========================================================
// SHARED FULL-SCREEN GALLERY STAGE (3D RUNWAY + HUD + PILLS)
// ========================================================
interface GalleryStageProps {
  activeFrameIndex: number;
  setActiveFrameIndex: (idx: number) => void;
  activeFrameIndexRef: React.MutableRefObject<number>;
  setInspectFrame: (f: FrameProduct | null) => void;
  customUserPhoto: string | null;
  fileInputRef: React.RefObject<HTMLInputElement>;
  handleCustomPhotoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleAddActiveToCart: (product: FrameProduct) => void;
  isAddedToCart: boolean;
}

const FullScreenGalleryStageContent: React.FC<GalleryStageProps> = ({
  activeFrameIndex,
  setActiveFrameIndex,
  activeFrameIndexRef,
  setInspectFrame,
  customUserPhoto,
  fileInputRef,
  handleCustomPhotoUpload,
  handleAddActiveToCart,
  isAddedToCart,
}) => {
  const activeProduct = REAL_FRAMES[activeFrameIndex];
  const { photoZoom, photoPan, setPhotoZoom, setGlobalCustomPhoto } = useCart();

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        padding: '30px 32px 26px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
        zIndex: 20,
        boxSizing: 'border-box',
      }}
    >
      {/* Top Gallery Header & Switcher */}
      <div
        style={{
          width: '100%',
          maxWidth: 1220,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '9px 24px',
          borderRadius: 9999,
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(16px)',
          border: '1px solid rgba(139, 90, 43, 0.3)',
          boxShadow: '0 6px 20px rgba(82, 45, 20, 0.1)',
          marginTop: 6,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="live-dot" />
          <span style={{ fontSize: 11, color: '#8b5a2b', fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1 }}>
            Living Exhibition
          </span>
          <span style={{ fontSize: 13, color: '#1c1917', fontWeight: 700 }}>
            7 Photorealistic Frames In Flight
          </span>
        </div>

        {/* Frame Index Pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {REAL_FRAMES.map((f, idx) => (
            <button
              key={f.id}
              onClick={() => {
                sounds.playPop(480 + idx * 40);
                activeFrameIndexRef.current = idx;
                setActiveFrameIndex(idx);
              }}
              style={{
                padding: '5px 12px',
                borderRadius: 9999,
                border: '1px solid',
                borderColor: idx === activeFrameIndex ? '#8b5a2b' : 'rgba(139, 90, 43, 0.25)',
                background: idx === activeFrameIndex ? 'linear-gradient(135deg, #a36b3b 0%, #683b1d 100%)' : '#ffffff',
                color: idx === activeFrameIndex ? '#ffffff' : '#683b1d',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: idx === activeFrameIndex ? '0 4px 10px rgba(104, 59, 29, 0.3)' : 'none',
              }}
            >
              0{idx + 1}
            </button>
          ))}
        </div>

        {/* HUD Navigation Arrows */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            onClick={() => {
              sounds.playPop(460);
              const nextIdx = activeFrameIndex > 0 ? activeFrameIndex - 1 : REAL_FRAMES.length - 1;
              activeFrameIndexRef.current = nextIdx;
              setActiveFrameIndex(nextIdx);
            }}
            className="hud-nav-arrow-btn"
            title="Previous Frame"
          >
            <ChevronLeft style={{ width: 16, height: 16, color: '#683b1d' }} />
          </button>
          <span style={{ fontFamily: 'var(--font-mono, monospace)', fontSize: 12, color: '#683b1d', fontWeight: 800 }}>
            0{activeFrameIndex + 1} / 0{REAL_FRAMES.length}
          </span>
          <button
            onClick={() => {
              sounds.playPop(520);
              const nextIdx = activeFrameIndex < REAL_FRAMES.length - 1 ? activeFrameIndex + 1 : 0;
              activeFrameIndexRef.current = nextIdx;
              setActiveFrameIndex(nextIdx);
            }}
            className="hud-nav-arrow-btn"
            title="Next Frame"
          >
            <ChevronRight style={{ width: 16, height: 16, color: '#683b1d' }} />
          </button>
        </div>
      </div>

      {/* 3D Runway: Frames Gliding in from the Sides */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 1300,
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          perspective: 1400,
          margin: '10px 0',
        }}
      >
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
          {REAL_FRAMES.map((frame, idx) => {
            let diff = idx - activeFrameIndex;
            if (diff > Math.floor(REAL_FRAMES.length / 2)) {
              diff -= REAL_FRAMES.length;
            } else if (diff < -Math.floor(REAL_FRAMES.length / 2)) {
              diff += REAL_FRAMES.length;
            }
            const isSelected = diff === 0;

            const translateX = diff * 280;
            const translateZ = isSelected ? 80 : -Math.abs(diff) * 150;
            const rotateY = diff * -14;
            const scale = isSelected ? 1.04 : Math.max(0.72, 1 - Math.abs(diff) * 0.14);
            const opacity = Math.abs(diff) > 2 ? 0 : Math.max(0.42, 1 - Math.abs(diff) * 0.28);

            return (
              <motion.div
                key={frame.id}
                onClick={() => {
                  sounds.playPop(540);
                  if (isSelected) {
                    setInspectFrame(frame);
                  } else {
                    activeFrameIndexRef.current = idx;
                    setActiveFrameIndex(idx);
                  }
                }}
                animate={{
                  x: translateX,
                  z: translateZ,
                  rotateY: rotateY,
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
                  width: 'min(265px, 22vw)',
                  maxHeight: 'min(350px, calc(100vh - 280px))',
                  aspectRatio: '3.4 / 4.4',
                  cursor: 'pointer',
                  transformStyle: 'preserve-3d',
                  zIndex: isSelected ? 20 : 10 - Math.abs(diff),
                }}
                whileHover={{
                  scale: isSelected ? 1.08 : scale * 1.03,
                  y: -8,
                }}
              >
                {/* Frame Shadow & Golden Glow */}
                <div
                  style={{
                    position: 'absolute',
                    inset: -15,
                    background: isSelected
                      ? 'radial-gradient(circle, rgba(184, 134, 82, 0.45) 0%, rgba(0,0,0,0) 70%)'
                      : 'radial-gradient(circle, rgba(139, 90, 43, 0.15) 0%, rgba(0,0,0,0) 70%)',
                    filter: 'blur(22px)',
                    zIndex: -1,
                    opacity: isSelected ? 1 : 0.4,
                    transition: 'opacity 0.3s ease',
                  }}
                />

                {/* Physical Beveled Frame Molding */}
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    height: '100%',
                    borderRadius: 14,
                    padding: 16,
                    background: frame.borderStyle,
                    boxShadow: isSelected
                      ? '0 30px 65px rgba(82, 45, 20, 0.3), 0 10px 25px rgba(0,0,0,0.1), inset 0 2px 4px rgba(255,255,255,0.8), inset 0 -2px 4px rgba(0,0,0,0.3)'
                      : '0 15px 35px rgba(0,0,0,0.08), inset 0 1px 2px rgba(255,255,255,0.6)',
                    border: '1px solid rgba(255, 255, 255, 0.6)',
                    transition: 'box-shadow 0.3s ease',
                  }}
                >
                  {/* Inner Matboard */}
                  <div
                    style={{
                      position: 'relative',
                      width: '100%',
                      height: '100%',
                      background: frame.matColor,
                      borderRadius: 8,
                      padding: '16px 14px',
                      boxShadow: 'inset 0 3px 8px rgba(0, 0, 0, 0.25), inset 0 0 0 1px rgba(139, 90, 43, 0.15)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                    }}
                  >
                    {/* Artwork Photo Window */}
                    <div
                      style={{
                        position: 'relative',
                        width: '100%',
                        height: '100%',
                        borderRadius: 4,
                        overflow: 'hidden',
                        boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.3)',
                      }}
                    >
                      <img
                        src={customUserPhoto || frame.photoUrl}
                        alt={frame.title}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = frame.fallbackPhoto;
                        }}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                          transform: customUserPhoto
                            ? `translate(${photoPan.x}%, ${photoPan.y}%) scale(${photoZoom})`
                            : undefined,
                          transition: 'transform 0.15s ease-out',
                        }}
                      />

                      {/* Anti-Reflective Glass Glare Sweep */}
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background:
                            'linear-gradient(130deg, rgba(255, 255, 255, 0.45) 0%, rgba(255, 255, 255, 0.08) 35%, rgba(255, 255, 255, 0.55) 55%, rgba(255, 255, 255, 0.2) 100%)',
                          pointerEvents: 'none',
                        }}
                      />

                      {/* Tag Overlay */}
                      <div
                        style={{
                          position: 'absolute',
                          top: 8,
                          left: 8,
                          padding: '3px 8px',
                          borderRadius: 9999,
                          background: 'rgba(255, 255, 255, 0.92)',
                          border: '1px solid rgba(139, 90, 43, 0.35)',
                          color: '#683b1d',
                          fontSize: 9,
                          fontWeight: 800,
                          textTransform: 'uppercase',
                          letterSpacing: 0.8,
                          backdropFilter: 'blur(4px)',
                        }}
                      >
                        {frame.tag}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Inspect Pill on Center Frame */}
                {isSelected && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{
                      position: 'absolute',
                      bottom: -32,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      whiteSpace: 'nowrap',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      background: 'linear-gradient(135deg, #a36b3b 0%, #683b1d 100%)',
                      color: '#ffffff',
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '5px 14px',
                      borderRadius: 9999,
                      boxShadow: '0 4px 14px rgba(82, 45, 20, 0.35)',
                      pointerEvents: 'auto',
                    }}
                  >
                    <Eye style={{ width: 13, height: 13 }} />
                    <span>Click to Inspect 3D Details</span>
                  </motion.div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Bottom Interactive HUD Bar */}
      <div
        style={{
          width: '100%',
          maxWidth: 1080,
          background: 'rgba(255, 255, 255, 0.96)',
          backdropFilter: 'blur(16px)',
          border: '1px solid rgba(139, 90, 43, 0.3)',
          borderRadius: 20,
          padding: '12px 24px',
          boxShadow: '0 12px 35px rgba(82, 45, 20, 0.15)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
          boxSizing: 'border-box',
          marginBottom: 4,
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
            <span style={{ fontSize: 10, fontWeight: 800, color: '#8b5a2b', textTransform: 'uppercase', letterSpacing: 1 }}>
              {activeProduct.tag}
            </span>
            <span style={{ fontSize: 10, color: '#a8a29e' }}>•</span>
            <span style={{ fontSize: 10, color: '#78716c' }}>{activeProduct.dimensions}</span>
          </div>
          <h3
            style={{
              fontSize: 15,
              fontWeight: 800,
              color: '#1c1917',
              margin: '0 0 2px',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {activeProduct.title}
          </h3>
          <p style={{ fontSize: 11, color: '#78716c', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            Finish: {activeProduct.finish}
          </p>
        </div>

        {/* Pricing & CTA Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 9.5, color: '#78716c', textTransform: 'uppercase', letterSpacing: 0.5 }}>Atelier Price</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
              <span style={{ fontSize: 18, fontWeight: 800, color: '#8b5a2b' }}>₹{activeProduct.price}</span>
              <span style={{ fontSize: 11, color: '#a8a29e', textDecoration: 'line-through' }}>₹{activeProduct.originalPrice}</span>
            </div>
          </div>

          {/* Hidden File Input for Custom Photo */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleCustomPhotoUpload}
            accept="image/*"
            style={{ display: 'none' }}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="hud-action-btn"
            style={{
              padding: '8px 14px',
              borderRadius: 10,
              background: '#faf8f5',
              border: '1px solid rgba(139, 90, 43, 0.25)',
              color: '#683b1d',
              fontSize: 11.5,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
          >
            <Camera style={{ width: 13, height: 13 }} />
            <span>{customUserPhoto ? 'Change Photo' : 'Upload Photo'}</span>
          </button>

          {customUserPhoto && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                padding: '4px 8px',
                borderRadius: 10,
                background: '#fffbeb',
                border: '1px solid rgba(180, 140, 54, 0.35)',
                fontSize: 11,
                fontWeight: 800,
                color: '#78350f',
              }}
            >
              <button
                type="button"
                onClick={() => setPhotoZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
                title="Zoom Out"
                style={{ padding: '2px 6px', borderRadius: 6, border: '1px solid rgba(180,140,54,0.3)', background: '#fff', cursor: 'pointer', fontWeight: 900 }}
              >
                -
              </button>
              <span style={{ minWidth: 34, textAlign: 'center', fontFamily: 'monospace' }}>
                {Math.round(photoZoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setPhotoZoom((z) => Math.min(2.5, Number((z + 0.15).toFixed(2))))}
                title="Zoom In"
                style={{ padding: '2px 6px', borderRadius: 6, border: '1px solid rgba(180,140,54,0.3)', background: '#fff', cursor: 'pointer', fontWeight: 900 }}
              >
                +
              </button>
              <button
                type="button"
                onClick={() => setGlobalCustomPhoto(null)}
                title="Clear Photo"
                style={{ padding: '2px 5px', borderRadius: 6, border: 'none', background: 'transparent', color: '#be123c', cursor: 'pointer', fontWeight: 800 }}
              >
                ✕
              </button>
            </div>
          )}

          {/* Add to Bag CTA */}
          <button
            onClick={() => handleAddActiveToCart(activeProduct)}
            className="btn-luxury-primary"
            style={{ padding: '9px 18px', fontSize: 12.5 }}
          >
            <ShoppingBag style={{ width: 14, height: 14 }} />
            <span>{isAddedToCart ? 'Added to Bag ✓' : 'Add to Bag'}</span>
          </button>

          {/* View PDP Button */}
          <Link
            href={`/product/${activeProduct.id}`}
            style={{
              padding: '8px 14px',
              borderRadius: 10,
              background: 'transparent',
              border: '1px solid rgba(139, 90, 43, 0.25)',
              color: '#683b1d',
              fontSize: 11.5,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              textDecoration: 'none',
              transition: 'all 0.2s ease',
            }}
          >
            <Eye style={{ width: 13, height: 13 }} />
            <span>View PDP</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export const ImperialFrameShowcase: React.FC = () => {
  // Mode state:
  // false = First Time / Reload: Unified Single Stage where hanging frame zooms to full screen ("pehle wala")
  // true  = Dubara / Reverse Scroll: Two distinct sections (Top = Hanging frame, Bottom = Full-body frame)
  const [isDualMode, setIsDualMode] = useState(false);
  const isDualModeRef = useRef(false);
  const hasZoomedRef = useRef(false);

  // References for Unified Showcase
  const unifiedContainerRef = useRef<HTMLDivElement>(null);
  const masterFrameRef = useRef<HTMLDivElement>(null);
  const chainsWrapperRef = useRef<HTMLDivElement>(null);
  const heroContentRef = useRef<HTMLDivElement>(null);
  const galleryStageRef = useRef<HTMLDivElement>(null);
  const sideItemsLeftRef = useRef<HTMLDivElement>(null);
  const sideItemsRightRef = useRef<HTMLDivElement>(null);

  // References for Dual Section Mode
  const dualHeroSectionRef = useRef<HTMLDivElement>(null);
  const dualGallerySectionRef = useRef<HTMLDivElement>(null);

  const [activeFrameIndex, setActiveFrameIndex] = useState(0);
  const activeFrameIndexRef = useRef(0);
  const [inspectFrame, setInspectFrame] = useState<FrameProduct | null>(null);
  const [selectedSize, setSelectedSize] = useState<string>('16 × 20 in');
  const [isAddedToCart, setIsAddedToCart] = useState(false);

  const { addToCart, customPhoto: customUserPhoto, uploadGlobalPhotoFile } = useCart();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCustomPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await uploadGlobalPhotoFile(file);
      sounds.playPop(580);
      fireConfetti();
      e.target.value = '';
    }
  };

  const handleAddActiveToCart = (product: FrameProduct) => {
    sounds.playBoing();
    fireConfetti();
    addToCart({
      id: product.id,
      title: product.title,
      category: 'Bespoke Frames',
      variant: `${product.finish} • ${selectedSize}`,
      price: product.price,
      image: customUserPhoto || product.photoUrl,
    });
    setIsAddedToCart(true);
    setTimeout(() => setIsAddedToCart(false), 2400);
  };

  // ========================================================
  // GSAP SCROLLTRIGGER ORCHESTRATION
  // ========================================================
  useEffect(() => {
    const ctx = gsap.context(() => {
      if (!isDualMode) {
        // ========================================================
        // MODE 1: UNIFIED SHOWCASE ("PEHLE WALA") ON FIRST SCROLL
        // Hanging frame zooms to full screen, chains pull up, products appear!
        // ========================================================
        const container = unifiedContainerRef.current;
        if (!container) return;

        ScrollTrigger.create({
          trigger: container,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.6,
          onUpdate: (self) => {
            const p = self.progress;

            // Phase 1: Hanging Frame Expands to Full Screen (p: 0 to 0.38)
            if (p < 0.38) {
              const t = p / 0.38;
              const smoothT = Math.pow(t, 1.3);

              // Chains retract and fade
              if (chainsWrapperRef.current) {
                gsap.set(chainsWrapperRef.current, {
                  y: -smoothT * 70,
                  opacity: Math.max(0, 1 - smoothT * 1.6),
                });
              }
              // Side items float away
              if (sideItemsLeftRef.current) {
                gsap.set(sideItemsLeftRef.current, { x: -smoothT * 280, opacity: Math.max(0, 1 - smoothT * 1.8) });
              }
              if (sideItemsRightRef.current) {
                gsap.set(sideItemsRightRef.current, { x: smoothT * 280, opacity: Math.max(0, 1 - smoothT * 1.8) });
              }
              // Hero content dissolves
              if (heroContentRef.current) {
                gsap.set(heroContentRef.current, { opacity: Math.max(0, 1 - smoothT * 3), y: -smoothT * 40 });
              }
              // Master frame expands to 100vw x 100vh
              if (masterFrameRef.current) {
                const winW = typeof window !== 'undefined' ? window.innerWidth : 1200;
                const winH = typeof window !== 'undefined' ? window.innerHeight : 800;
                const startW = Math.min(1100, winW * 0.92);
                const startH = Math.min(480, winH * 0.66);
                const curW = startW + (winW - startW) * smoothT;
                const curH = startH + (winH - startH) * smoothT;
                const curRadius = 20 * (1 - smoothT);
                const curMarginTop = 36 * (1 - smoothT);

                gsap.set(masterFrameRef.current, {
                  width: `${curW}px`,
                  height: `${curH}px`,
                  marginTop: `${curMarginTop}px`,
                  borderRadius: `${curRadius}px`,
                  opacity: 1,
                });
              }
              // Gallery stage fades in
              if (galleryStageRef.current) {
                const galleryOpacity = Math.max(0, (t - 0.30) / 0.70);
                gsap.set(galleryStageRef.current, {
                  opacity: galleryOpacity,
                  pointerEvents: galleryOpacity > 0.5 ? 'auto' : 'none',
                });
              }
            } else {
              // p >= 0.38: Frame is fully expanded at screen borders ("charo taraf ho gayi")!
              hasZoomedRef.current = true;
              if (chainsWrapperRef.current) gsap.set(chainsWrapperRef.current, { opacity: 0 });
              if (heroContentRef.current) gsap.set(heroContentRef.current, { opacity: 0 });
              if (sideItemsLeftRef.current) gsap.set(sideItemsLeftRef.current, { opacity: 0 });
              if (sideItemsRightRef.current) gsap.set(sideItemsRightRef.current, { opacity: 0 });
              if (masterFrameRef.current) {
                gsap.set(masterFrameRef.current, {
                  width: '100vw',
                  height: '100vh',
                  marginTop: '0px',
                  borderRadius: '0px',
                  opacity: 1,
                });
              }
              if (galleryStageRef.current) {
                gsap.set(galleryStageRef.current, { opacity: 1, pointerEvents: 'auto' });
              }

              // Map remaining scroll (0.38 to 1.0) to the 7 frames
              const galleryProgress = Math.max(0, Math.min(1, (p - 0.38) / 0.62));
              const idx = Math.min(
                Math.floor(galleryProgress * REAL_FRAMES.length),
                REAL_FRAMES.length - 1
              );
              if (idx !== activeFrameIndexRef.current && idx >= 0) {
                activeFrameIndexRef.current = idx;
                setActiveFrameIndex(idx);
              }
            }

            // Once user has zoomed into full-screen and then reverse scrolls back towards top:
            // Switch to Dual Section mode so reverse scroll reveals two distinct separate sections!
            if (hasZoomedRef.current && self.direction === -1 && p < 0.35) {
              if (!isDualModeRef.current) {
                isDualModeRef.current = true;
                setIsDualMode(true);
              }
            }
          },
        });
      } else {
        // ========================================================
        // MODE 2: DUAL SECTION MODE ("DUBARA AAYE TO ALAG ALAG")
        // Top = Hanging frame with chains, Bottom = Full-body frame!
        // ========================================================
        const gallerySection = dualGallerySectionRef.current;
        if (gallerySection) {
          ScrollTrigger.create({
            trigger: gallerySection,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.4,
            onUpdate: (self) => {
              const p = self.progress;
              const idx = Math.min(
                Math.floor(p * REAL_FRAMES.length),
                REAL_FRAMES.length - 1
              );
              if (idx !== activeFrameIndexRef.current && idx >= 0) {
                activeFrameIndexRef.current = idx;
                setActiveFrameIndex(idx);
              }
            },
            onLeaveBack: () => {
              activeFrameIndexRef.current = 0;
              setActiveFrameIndex(0);
            },
          });
        }
      }
    });

    return () => {
      ctx.revert();
    };
  }, [isDualMode]);

  return (
    <div className="imperial-dual-showcase-container" style={{ position: 'relative', width: '100%' }}>
      {!isDualMode ? (
        <>
          {/* ========================================================
              MODE 1: UNIFIED SINGLE STAGE ("PEHLE WALA")
              Hanging frame starts suspended by chains, user scrolls down,
              it zooms to 100vw x 100vh and the products appear right inside!
              ======================================================== */}
          <section
          ref={unifiedContainerRef}
          className="imperial-showcase-unified-section"
          style={{
            position: 'relative',
            height: '260vh',
            background: '#faf8f5',
            borderTop: '1px solid rgba(180, 140, 54, 0.15)',
            borderBottom: '1px solid rgba(180, 140, 54, 0.15)',
          }}
        >
          <div
            style={{
              position: 'sticky',
              top: 0,
              width: '100%',
              height: '100vh',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'flex-start',
              paddingTop: '16px',
              boxSizing: 'border-box',
            }}
          >
            {/* Salon Backdrop */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundImage: `linear-gradient(180deg, rgba(250, 248, 245, 0.84) 0%, rgba(253, 251, 247, 0.92) 100%), url('/assets/interior/luxury-salon.jpg')`,
                backgroundSize: 'cover',
                backgroundPosition: 'center top',
                opacity: 0.95,
                pointerEvents: 'none',
                zIndex: 0,
              }}
            />

            {/* Gallery Spotlight Beam */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: '50%',
                transform: 'translateX(-50%)',
                width: 'min(1380px, 98vw)',
                height: '75%',
                background:
                  'radial-gradient(ellipse at 50% 0%, rgba(254, 240, 138, 0.45) 0%, rgba(212, 175, 55, 0.16) 40%, transparent 75%)',
                pointerEvents: 'none',
                zIndex: 1,
              }}
            />

            {/* LEFT SUSPENDED GIFTS & TOYS */}
            <div
              ref={sideItemsLeftRef}
              style={{
                position: 'absolute',
                left: 'max(14px, calc((100vw - min(1100px, 92vw)) / 2 - 128px))',
                top: 2,
                zIndex: 15,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 18,
              }}
            >
              {/* Velvet Hamper */}
              <div className="side-hanging-gift" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ width: 14, height: 6, background: 'linear-gradient(180deg, #d4af37, #78350f)', borderRadius: '0 0 3px 3px' }} />
                <div style={{ width: 2, height: 42, background: 'linear-gradient(180deg, #d4af37 0%, #aa771c 50%, #fef08a 100%)', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }} />
                <div
                  className="side-item-glow-card"
                  style={{
                    width: 102,
                    padding: '7px 7px 9px',
                    borderRadius: 14,
                    background: 'rgba(255, 255, 255, 0.96)',
                    backdropFilter: 'blur(10px)',
                    border: '1.5px solid rgba(212, 175, 55, 0.45)',
                    boxShadow: '0 12px 28px rgba(180, 140, 54, 0.22), 0 3px 6px rgba(0,0,0,0.06)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ width: 86, height: 86, borderRadius: 10, overflow: 'hidden', marginBottom: 5, position: 'relative' }}>
                    <img src="/assets/products/velvet-gift-hamper.jpg" alt="Ruby Velvet Hamper" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <span style={{ position: 'absolute', top: 3, left: 3, background: '#e11d48', color: '#fff', fontSize: 8.5, fontWeight: 800, padding: '2px 5px', borderRadius: 4 }}>GIFT</span>
                  </div>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: '#1c1917', lineHeight: 1.2 }}>Velvet Hamper</span>
                  <span style={{ fontSize: 10, fontWeight: 800, color: '#b45309' }}>₹2,999</span>
                </div>
              </div>

              {/* Chrome Bear Toy */}
              <div className="side-float-toy" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div
                  className="side-item-glow-card"
                  style={{
                    width: 102,
                    padding: '7px 7px 9px',
                    borderRadius: 14,
                    background: 'rgba(255, 255, 255, 0.96)',
                    backdropFilter: 'blur(10px)',
                    border: '1.5px solid rgba(56, 189, 248, 0.45)',
                    boxShadow: '0 12px 28px rgba(56, 189, 248, 0.22), 0 3px 6px rgba(0,0,0,0.06)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ width: 86, height: 86, borderRadius: 10, overflow: 'hidden', marginBottom: 5, position: 'relative' }}>
                    <img src="/assets/products/art-toy-collector.jpg" alt="Liquid Chrome Bear" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <span style={{ position: 'absolute', top: 3, left: 3, background: '#0284c7', color: '#fff', fontSize: 8.5, fontWeight: 800, padding: '2px 5px', borderRadius: 4 }}>TOY</span>
                  </div>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: '#1c1917', lineHeight: 1.2 }}>Chrome Bear</span>
                  <span style={{ fontSize: 10, fontWeight: 800, color: '#0284c7' }}>₹3,999</span>
                </div>
              </div>
            </div>

            {/* RIGHT SUSPENDED GIFTS & TOYS */}
            <div
              ref={sideItemsRightRef}
              style={{
                position: 'absolute',
                right: 'max(14px, calc((100vw - min(1100px, 92vw)) / 2 - 128px))',
                top: 2,
                zIndex: 15,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 18,
              }}
            >
              {/* Rosette Blossom Chest */}
              <div className="side-hanging-gift-alt" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ width: 14, height: 6, background: 'linear-gradient(180deg, #d4af37, #78350f)', borderRadius: '0 0 3px 3px' }} />
                <div style={{ width: 2, height: 50, background: 'linear-gradient(180deg, #d4af37 0%, #aa771c 50%, #fef08a 100%)', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }} />
                <div
                  className="side-item-glow-card"
                  style={{
                    width: 102,
                    padding: '7px 7px 9px',
                    borderRadius: 14,
                    background: 'rgba(255, 255, 255, 0.96)',
                    backdropFilter: 'blur(10px)',
                    border: '1.5px solid rgba(236, 72, 153, 0.45)',
                    boxShadow: '0 12px 28px rgba(236, 72, 153, 0.22), 0 3px 6px rgba(0,0,0,0.06)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ width: 86, height: 86, borderRadius: 10, overflow: 'hidden', marginBottom: 5, position: 'relative' }}>
                    <img src="/assets/products/rosette-silk-keepsake.jpg" alt="Rosette Blossom Chest" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <span style={{ position: 'absolute', top: 3, left: 3, background: '#db2777', color: '#fff', fontSize: 8.5, fontWeight: 800, padding: '2px 5px', borderRadius: 4 }}>GIFT</span>
                  </div>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: '#1c1917', lineHeight: 1.2 }}>Rosette Chest</span>
                  <span style={{ fontSize: 10, fontWeight: 800, color: '#be185d' }}>₹2,499</span>
                </div>
              </div>

              {/* Crystal Memory Prism */}
              <div className="side-float-crystal" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div
                  className="side-item-glow-card"
                  style={{
                    width: 102,
                    padding: '7px 7px 9px',
                    borderRadius: 14,
                    background: 'rgba(255, 255, 255, 0.96)',
                    backdropFilter: 'blur(10px)',
                    border: '1.5px solid rgba(234, 179, 8, 0.45)',
                    boxShadow: '0 12px 28px rgba(234, 179, 8, 0.22), 0 3px 6px rgba(0,0,0,0.06)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ width: 86, height: 86, borderRadius: 10, overflow: 'hidden', marginBottom: 5, position: 'relative' }}>
                    <img src="/assets/products/starlight-crystal.jpg" alt="Laser Optical Crystal" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <span style={{ position: 'absolute', top: 3, left: 3, background: '#ca8a04', color: '#fff', fontSize: 8.5, fontWeight: 800, padding: '2px 5px', borderRadius: 4 }}>CRYSTAL</span>
                  </div>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: '#1c1917', lineHeight: 1.2 }}>Laser Crystal</span>
                  <span style={{ fontSize: 10, fontWeight: 800, color: '#a16207' }}>₹3,499</span>
                </div>
              </div>
            </div>

            {/* GOLDEN CHAINS LAYER */}
            <div
              ref={chainsWrapperRef}
              className="hanging-chains-layer"
              style={{
                position: 'absolute',
                top: -16,
                left: 0,
                width: '100%',
                display: 'flex',
                justifyContent: 'center',
                pointerEvents: 'none',
                zIndex: 5,
              }}
            >
              <div
                style={{
                  width: 'min(1100px, 92vw)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '0 52px',
                  boxSizing: 'border-box',
                }}
              >
                <HangingChainColumn linkCount={5} />
                <HangingChainColumn linkCount={5} />
              </div>
            </div>

            {/* MASTER HANGING WOODEN FRAME */}
            <div
              ref={masterFrameRef}
              className="natural-wood-master-frame"
              style={{
                position: 'relative',
                width: 'min(1100px, 92vw)',
                height: 'min(480px, 66vh)',
                marginTop: '36px',
                borderRadius: 20,
                padding: 18,
                background:
                  'repeating-linear-gradient(45deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 2px, transparent 2px, transparent 6px), linear-gradient(135deg, #7c4a27 0%, #a36b3b 22%, #683b1d 45%, #b87b47 70%, #522d14 100%)',
                boxShadow:
                  '0 35px 85px rgba(82, 45, 20, 0.32), 0 12px 30px rgba(0, 0, 0, 0.1), inset 0 2px 3px rgba(255, 255, 255, 0.4), inset 0 -3px 6px rgba(0, 0, 0, 0.5)',
                border: '2px solid #522d14',
                zIndex: 10,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {/* 4 Brass Corner Brackets */}
              <span className="wood-brass-corner wood-corner-tl" />
              <span className="wood-brass-corner wood-corner-tr" />
              <span className="wood-brass-corner wood-corner-bl" />
              <span className="wood-brass-corner wood-corner-br" />

              {/* Inner Museum Matboard */}
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                  backgroundColor: '#ffffff',
                  background: 'linear-gradient(180deg, #ffffff 0%, #faf8f5 100%)',
                  borderRadius: 10,
                  padding: '22px 36px',
                  boxShadow:
                    'inset 0 2px 10px rgba(0, 0, 0, 0.06), inset 0 0 0 1px rgba(180, 140, 54, 0.25), 0 1px 3px rgba(0,0,0,0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                {/* Hero Editorial Content */}
                <div
                  ref={heroContentRef}
                  style={{
                    position: 'relative',
                    zIndex: 5,
                    width: '100%',
                    maxWidth: 820,
                    textAlign: 'center',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                  }}
                >
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '5px 14px',
                      borderRadius: 9999,
                      background: 'rgba(255, 255, 255, 0.95)',
                      border: '1px solid rgba(139, 90, 43, 0.35)',
                      color: '#683b1d',
                      fontSize: 11,
                      fontWeight: 800,
                      letterSpacing: 1.5,
                      textTransform: 'uppercase',
                      marginBottom: 12,
                      boxShadow: '0 4px 12px rgba(139, 90, 43, 0.1)',
                    }}
                  >
                    <Sparkles style={{ width: 13, height: 13, color: '#b88652' }} />
                    <span>Lumina Atelier • Natural Solid Oak & Walnut</span>
                  </div>

                  <h1
                    style={{
                      fontFamily: 'var(--font-heading, "Playfair Display", serif)',
                      fontSize: 'clamp(1.9rem, 3.4vw, 3rem)',
                      fontWeight: 700,
                      lineHeight: 1.15,
                      color: '#1c1917',
                      margin: '0 0 12px',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    Living Memories Framed in{' '}
                    <span
                      style={{
                        fontStyle: 'italic',
                        color: '#8b5a2b',
                        background: 'linear-gradient(135deg, #8b5a2b 0%, #b88652 50%, #683b1d 100%)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                      }}
                    >
                      Natural Solid Wood
                    </span>
                  </h1>

                  <p
                    style={{
                      fontSize: '0.98rem',
                      lineHeight: 1.6,
                      color: '#57534e',
                      margin: '0 0 18px',
                      maxWidth: 620,
                    }}
                  >
                    Milled from seasoned Scandinavian white oak and dark American walnut. Dual optical museum glass suspends your moments with weightless zero-gravity depth.
                  </p>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 10,
                      flexWrap: 'wrap',
                      marginBottom: 18,
                    }}
                  >
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#683b1d', background: 'rgba(139, 90, 43, 0.1)', padding: '4px 12px', borderRadius: 9999, border: '1px solid rgba(139, 90, 43, 0.25)' }}>
                      Natural Solid White Oak
                    </span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#683b1d', background: 'rgba(139, 90, 43, 0.1)', padding: '4px 12px', borderRadius: 9999, border: '1px solid rgba(139, 90, 43, 0.25)' }}>
                      Dual Museum Glass (99% UV)
                    </span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#683b1d', background: 'rgba(139, 90, 43, 0.1)', padding: '4px 12px', borderRadius: 9999, border: '1px solid rgba(139, 90, 43, 0.25)' }}>
                      100+ Years Archival Grade
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      color: '#8b5a2b',
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    <span className="pulse-dot-gold" />
                    <span>Scroll down to zoom through frame & explore exhibition</span>
                    <ChevronDown style={{ width: 15, height: 15 }} />
                  </div>
                </div>

                {/* THE COMPLETE GALLERY STAGE (FADES IN AS FRAME EXPANDS) */}
                <div
                  ref={galleryStageRef}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    opacity: 0,
                    pointerEvents: 'none',
                    zIndex: 6,
                  }}
                >
                  {/* Top Engraved Crest */}
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      padding: '3px 28px',
                      background: '#ffffff',
                      border: '1px solid #8b5a2b',
                      borderRadius: '0 0 10px 10px',
                      color: '#683b1d',
                      fontSize: 10,
                      fontWeight: 800,
                      letterSpacing: 2,
                      textTransform: 'uppercase',
                      boxShadow: '0 4px 14px rgba(82, 45, 20, 0.2)',
                      zIndex: 40,
                    }}
                  >
                    LUMINA BESPOKE WOODEN GALLERY PORTAL
                  </div>

                  {/* 4 Ornate Golden Brass Corner Brackets */}
                  <div className="portal-corner-bracket top-left" style={{ zIndex: 40 }} />
                  <div className="portal-corner-bracket top-right" style={{ zIndex: 40 }} />
                  <div className="portal-corner-bracket bottom-left" style={{ zIndex: 40 }} />
                  <div className="portal-corner-bracket bottom-right" style={{ zIndex: 40 }} />

                  {/* Shared Gallery Stage Content */}
                  <FullScreenGalleryStageContent
                    activeFrameIndex={activeFrameIndex}
                    setActiveFrameIndex={setActiveFrameIndex}
                    activeFrameIndexRef={activeFrameIndexRef}
                    setInspectFrame={setInspectFrame}
                    customUserPhoto={customUserPhoto}
                    fileInputRef={fileInputRef}
                    handleCustomPhotoUpload={handleCustomPhotoUpload}
                    handleAddActiveToCart={handleAddActiveToCart}
                    isAddedToCart={isAddedToCart}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CATEGORIES SECTION RIGHT BELOW UNIFIED FRAME ON INITIAL DESCENT */}
        <HomeCategoriesSection />
      </>
    ) : (
        // ========================================================
        // MODE 2: DUAL SECTION LAYOUT ("DUBARA AAYE TO ALAG ALAG")
        // Section 1 = Top Latakti Hui Frame (Resting state with chains & headline)
        // Section 2 = Niche Full Body Frame (With products & 3D runway)
        // ========================================================
        <>
          {/* SECTION 1: THE HANGING FRAME HERO */}
          <section
            id="section-hero-hanging-frame"
            ref={dualHeroSectionRef}
            style={{
              position: 'relative',
              height: '100vh',
              background: 'linear-gradient(180deg, #faf8f5 0%, #fdfbf7 50%, #faf8f5 100%)',
              borderTop: '1px solid rgba(180, 140, 54, 0.15)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'flex-start',
              paddingTop: '16px',
              boxSizing: 'border-box',
              overflow: 'hidden',
            }}
          >
            {/* Salon Wall Backdrop */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundImage: `linear-gradient(180deg, rgba(250, 248, 245, 0.84) 0%, rgba(253, 251, 247, 0.92) 100%), url('/assets/interior/luxury-salon.jpg')`,
                backgroundSize: 'cover',
                backgroundPosition: 'center top',
                opacity: 0.95,
                pointerEvents: 'none',
                zIndex: 0,
              }}
            />

            {/* Gallery Spotlight Beam */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: '50%',
                transform: 'translateX(-50%)',
                width: 'min(1380px, 98vw)',
                height: '75%',
                background:
                  'radial-gradient(ellipse at 50% 0%, rgba(254, 240, 138, 0.45) 0%, rgba(212, 175, 55, 0.16) 40%, transparent 75%)',
                pointerEvents: 'none',
                zIndex: 1,
              }}
            />

            {/* LEFT SUSPENDED GIFTS & TOYS */}
            <div
              style={{
                position: 'absolute',
                left: 'max(14px, calc((100vw - min(1100px, 92vw)) / 2 - 128px))',
                top: 2,
                zIndex: 15,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 18,
              }}
            >
              <div className="side-hanging-gift" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ width: 14, height: 6, background: 'linear-gradient(180deg, #d4af37, #78350f)', borderRadius: '0 0 3px 3px' }} />
                <div style={{ width: 2, height: 42, background: 'linear-gradient(180deg, #d4af37 0%, #aa771c 50%, #fef08a 100%)', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }} />
                <div
                  className="side-item-glow-card"
                  style={{
                    width: 102,
                    padding: '7px 7px 9px',
                    borderRadius: 14,
                    background: 'rgba(255, 255, 255, 0.96)',
                    backdropFilter: 'blur(10px)',
                    border: '1.5px solid rgba(212, 175, 55, 0.45)',
                    boxShadow: '0 12px 28px rgba(180, 140, 54, 0.22), 0 3px 6px rgba(0,0,0,0.06)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ width: 86, height: 86, borderRadius: 10, overflow: 'hidden', marginBottom: 5, position: 'relative' }}>
                    <img src="/assets/products/velvet-gift-hamper.jpg" alt="Ruby Velvet Hamper" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <span style={{ position: 'absolute', top: 3, left: 3, background: '#e11d48', color: '#fff', fontSize: 8.5, fontWeight: 800, padding: '2px 5px', borderRadius: 4 }}>GIFT</span>
                  </div>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: '#1c1917', lineHeight: 1.2 }}>Velvet Hamper</span>
                  <span style={{ fontSize: 10, fontWeight: 800, color: '#b45309' }}>₹2,999</span>
                </div>
              </div>
              <div className="side-float-toy" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div
                  className="side-item-glow-card"
                  style={{
                    width: 102,
                    padding: '7px 7px 9px',
                    borderRadius: 14,
                    background: 'rgba(255, 255, 255, 0.96)',
                    backdropFilter: 'blur(10px)',
                    border: '1.5px solid rgba(56, 189, 248, 0.45)',
                    boxShadow: '0 12px 28px rgba(56, 189, 248, 0.22), 0 3px 6px rgba(0,0,0,0.06)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ width: 86, height: 86, borderRadius: 10, overflow: 'hidden', marginBottom: 5, position: 'relative' }}>
                    <img src="/assets/products/art-toy-collector.jpg" alt="Liquid Chrome Bear" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <span style={{ position: 'absolute', top: 3, left: 3, background: '#0284c7', color: '#fff', fontSize: 8.5, fontWeight: 800, padding: '2px 5px', borderRadius: 4 }}>TOY</span>
                  </div>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: '#1c1917', lineHeight: 1.2 }}>Chrome Bear</span>
                  <span style={{ fontSize: 10, fontWeight: 800, color: '#0284c7' }}>₹3,999</span>
                </div>
              </div>
            </div>

            {/* RIGHT SUSPENDED GIFTS & TOYS */}
            <div
              style={{
                position: 'absolute',
                right: 'max(14px, calc((100vw - min(1100px, 92vw)) / 2 - 128px))',
                top: 2,
                zIndex: 15,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 18,
              }}
            >
              <div className="side-hanging-gift-alt" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ width: 14, height: 6, background: 'linear-gradient(180deg, #d4af37, #78350f)', borderRadius: '0 0 3px 3px' }} />
                <div style={{ width: 2, height: 50, background: 'linear-gradient(180deg, #d4af37 0%, #aa771c 50%, #fef08a 100%)', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }} />
                <div
                  className="side-item-glow-card"
                  style={{
                    width: 102,
                    padding: '7px 7px 9px',
                    borderRadius: 14,
                    background: 'rgba(255, 255, 255, 0.96)',
                    backdropFilter: 'blur(10px)',
                    border: '1.5px solid rgba(236, 72, 153, 0.45)',
                    boxShadow: '0 12px 28px rgba(236, 72, 153, 0.22), 0 3px 6px rgba(0,0,0,0.06)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ width: 86, height: 86, borderRadius: 10, overflow: 'hidden', marginBottom: 5, position: 'relative' }}>
                    <img src="/assets/products/rosette-silk-keepsake.jpg" alt="Rosette Blossom Chest" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <span style={{ position: 'absolute', top: 3, left: 3, background: '#db2777', color: '#fff', fontSize: 8.5, fontWeight: 800, padding: '2px 5px', borderRadius: 4 }}>GIFT</span>
                  </div>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: '#1c1917', lineHeight: 1.2 }}>Rosette Chest</span>
                  <span style={{ fontSize: 10, fontWeight: 800, color: '#be185d' }}>₹2,499</span>
                </div>
              </div>
              <div className="side-float-crystal" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div
                  className="side-item-glow-card"
                  style={{
                    width: 102,
                    padding: '7px 7px 9px',
                    borderRadius: 14,
                    background: 'rgba(255, 255, 255, 0.96)',
                    backdropFilter: 'blur(10px)',
                    border: '1.5px solid rgba(234, 179, 8, 0.45)',
                    boxShadow: '0 12px 28px rgba(234, 179, 8, 0.22), 0 3px 6px rgba(0,0,0,0.06)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ width: 86, height: 86, borderRadius: 10, overflow: 'hidden', marginBottom: 5, position: 'relative' }}>
                    <img src="/assets/products/starlight-crystal.jpg" alt="Laser Optical Crystal" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <span style={{ position: 'absolute', top: 3, left: 3, background: '#ca8a04', color: '#fff', fontSize: 8.5, fontWeight: 800, padding: '2px 5px', borderRadius: 4 }}>CRYSTAL</span>
                  </div>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: '#1c1917', lineHeight: 1.2 }}>Laser Crystal</span>
                  <span style={{ fontSize: 10, fontWeight: 800, color: '#a16207' }}>₹3,499</span>
                </div>
              </div>
            </div>

            {/* GOLDEN CHAINS LAYER */}
            <div
              className="hanging-chains-layer"
              style={{
                position: 'absolute',
                top: -16,
                left: 0,
                width: '100%',
                display: 'flex',
                justifyContent: 'center',
                pointerEvents: 'none',
                zIndex: 5,
              }}
            >
              <div
                style={{
                  width: 'min(1100px, 92vw)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '0 52px',
                  boxSizing: 'border-box',
                }}
              >
                <HangingChainColumn linkCount={5} />
                <HangingChainColumn linkCount={5} />
              </div>
            </div>

            {/* MASTER HANGING WOODEN FRAME */}
            <div
              className="natural-wood-master-frame"
              style={{
                position: 'relative',
                width: 'min(1100px, 92vw)',
                height: 'min(480px, 66vh)',
                marginTop: '36px',
                borderRadius: 20,
                padding: 18,
                background:
                  'repeating-linear-gradient(45deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 2px, transparent 2px, transparent 6px), linear-gradient(135deg, #7c4a27 0%, #a36b3b 22%, #683b1d 45%, #b87b47 70%, #522d14 100%)',
                boxShadow:
                  '0 35px 85px rgba(82, 45, 20, 0.32), 0 12px 30px rgba(0, 0, 0, 0.1), inset 0 2px 3px rgba(255, 255, 255, 0.4), inset 0 -3px 6px rgba(0, 0, 0, 0.5)',
                border: '2px solid #522d14',
                zIndex: 10,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span className="wood-brass-corner wood-corner-tl" />
              <span className="wood-brass-corner wood-corner-tr" />
              <span className="wood-brass-corner wood-corner-bl" />
              <span className="wood-brass-corner wood-corner-br" />

              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                  backgroundColor: '#ffffff',
                  background: 'linear-gradient(180deg, #ffffff 0%, #faf8f5 100%)',
                  borderRadius: 10,
                  padding: '22px 36px',
                  boxShadow:
                    'inset 0 2px 10px rgba(0, 0, 0, 0.06), inset 0 0 0 1px rgba(180, 140, 54, 0.25), 0 1px 3px rgba(0,0,0,0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    zIndex: 5,
                    width: '100%',
                    maxWidth: 820,
                    textAlign: 'center',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                  }}
                >
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '5px 14px',
                      borderRadius: 9999,
                      background: 'rgba(255, 255, 255, 0.95)',
                      border: '1px solid rgba(139, 90, 43, 0.35)',
                      color: '#683b1d',
                      fontSize: 11,
                      fontWeight: 800,
                      letterSpacing: 1.5,
                      textTransform: 'uppercase',
                      marginBottom: 12,
                      boxShadow: '0 4px 12px rgba(139, 90, 43, 0.1)',
                    }}
                  >
                    <Sparkles style={{ width: 13, height: 13, color: '#b88652' }} />
                    <span>Lumina Atelier • Natural Solid Oak & Walnut</span>
                  </div>

                  <h1
                    style={{
                      fontFamily: 'var(--font-heading, "Playfair Display", serif)',
                      fontSize: 'clamp(1.9rem, 3.4vw, 3rem)',
                      fontWeight: 700,
                      lineHeight: 1.15,
                      color: '#1c1917',
                      margin: '0 0 12px',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    Living Memories Framed in{' '}
                    <span
                      style={{
                        fontStyle: 'italic',
                        color: '#8b5a2b',
                        background: 'linear-gradient(135deg, #8b5a2b 0%, #b88652 50%, #683b1d 100%)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                      }}
                    >
                      Natural Solid Wood
                    </span>
                  </h1>

                  <p
                    style={{
                      fontSize: '0.98rem',
                      lineHeight: 1.6,
                      color: '#57534e',
                      margin: '0 0 18px',
                      maxWidth: 620,
                    }}
                  >
                    Milled from seasoned Scandinavian white oak and dark American walnut. Dual optical museum glass suspends your moments with weightless zero-gravity depth.
                  </p>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 10,
                      flexWrap: 'wrap',
                      marginBottom: 18,
                    }}
                  >
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#683b1d', background: 'rgba(139, 90, 43, 0.1)', padding: '4px 12px', borderRadius: 9999, border: '1px solid rgba(139, 90, 43, 0.25)' }}>
                      Natural Solid White Oak
                    </span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#683b1d', background: 'rgba(139, 90, 43, 0.1)', padding: '4px 12px', borderRadius: 9999, border: '1px solid rgba(139, 90, 43, 0.25)' }}>
                      Dual Museum Glass (99% UV)
                    </span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#683b1d', background: 'rgba(139, 90, 43, 0.1)', padding: '4px 12px', borderRadius: 9999, border: '1px solid rgba(139, 90, 43, 0.25)' }}>
                      100+ Years Archival Grade
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      color: '#8b5a2b',
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    <span className="pulse-dot-gold" />
                    <span>Scroll down to enter full-screen exhibition portal</span>
                    <ChevronDown style={{ width: 15, height: 15 }} />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* DUBARA AANE PE: CATEGORIES IN BETWEEN LATAKTI HUI FRAME AND FULL BODY FRAME */}
          <HomeCategoriesSection />

          {/* SECTION 2: THE FULL-SCREEN WOODEN GALLERY PORTAL */}
          <section
            id="section-fullscreen-gallery"
            ref={dualGallerySectionRef}
            style={{
              position: 'relative',
              height: '220vh',
              background: '#faf8f5',
              borderBottom: '1px solid rgba(180, 140, 54, 0.15)',
            }}
          >
            <div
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
                boxSizing: 'border-box',
              }}
            >
              {/* Salon Backdrop */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundImage: `linear-gradient(180deg, rgba(250, 248, 245, 0.88) 0%, rgba(253, 251, 247, 0.94) 100%), url('/assets/interior/luxury-salon.jpg')`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center top',
                  opacity: 0.95,
                  pointerEvents: 'none',
                  zIndex: 0,
                }}
              />

              {/* Museum Spotlight Beam */}
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: 'min(1380px, 98vw)',
                  height: '80%',
                  background:
                    'radial-gradient(ellipse at 50% 0%, rgba(254, 240, 138, 0.4) 0%, rgba(212, 175, 55, 0.14) 40%, transparent 75%)',
                  pointerEvents: 'none',
                  zIndex: 1,
                }}
              />

              {/* Full-Screen Natural Wood Rails */}
              <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: 18, background: 'linear-gradient(180deg, #522d14 0%, #7c4a27 50%, #683b1d 100%)', boxShadow: '0 4px 10px rgba(0,0,0,0.25)', zIndex: 35 }} />
              <div style={{ position: 'absolute', bottom: 0, left: 0, width: '100%', height: 18, background: 'linear-gradient(0deg, #522d14 0%, #7c4a27 50%, #683b1d 100%)', boxShadow: '0 -4px 10px rgba(0,0,0,0.25)', zIndex: 35 }} />
              <div style={{ position: 'absolute', top: 0, left: 0, width: 18, height: '100%', background: 'linear-gradient(90deg, #522d14 0%, #7c4a27 50%, #683b1d 100%)', boxShadow: '4px 0 10px rgba(0,0,0,0.25)', zIndex: 35 }} />
              <div style={{ position: 'absolute', top: 0, right: 0, width: 18, height: '100%', background: 'linear-gradient(270deg, #522d14 0%, #7c4a27 50%, #683b1d 100%)', boxShadow: '-4px 0 10px rgba(0,0,0,0.25)', zIndex: 35 }} />

              {/* Top Engraved Crest */}
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  padding: '3px 28px',
                  background: '#ffffff',
                  border: '1px solid #8b5a2b',
                  borderRadius: '0 0 10px 10px',
                  color: '#683b1d',
                  fontSize: 10,
                  fontWeight: 800,
                  letterSpacing: 2,
                  textTransform: 'uppercase',
                  boxShadow: '0 4px 14px rgba(82, 45, 20, 0.2)',
                  zIndex: 40,
                }}
              >
                LUMINA BESPOKE WOODEN GALLERY PORTAL
              </div>

              {/* 4 Golden Corner Brackets */}
              <div className="portal-corner-bracket top-left" style={{ zIndex: 40 }} />
              <div className="portal-corner-bracket top-right" style={{ zIndex: 40 }} />
              <div className="portal-corner-bracket bottom-left" style={{ zIndex: 40 }} />
              <div className="portal-corner-bracket bottom-right" style={{ zIndex: 40 }} />

              {/* Shared Full-Screen Gallery Stage Content */}
              <FullScreenGalleryStageContent
                activeFrameIndex={activeFrameIndex}
                setActiveFrameIndex={setActiveFrameIndex}
                activeFrameIndexRef={activeFrameIndexRef}
                setInspectFrame={setInspectFrame}
                customUserPhoto={customUserPhoto}
                fileInputRef={fileInputRef}
                handleCustomPhotoUpload={handleCustomPhotoUpload}
                handleAddActiveToCart={handleAddActiveToCart}
                isAddedToCart={isAddedToCart}
              />
            </div>
          </section>
        </>
      )}

      {/* ========================================================
          FULL-SCREEN INSPECT MODAL
          ======================================================== */}
      <AnimatePresence>
        {inspectFrame && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem',
            }}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                sounds.playPop(420);
                setInspectFrame(null);
              }}
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: 'rgba(28, 25, 23, 0.8)',
                backdropFilter: 'blur(12px)',
              }}
            />

            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0, y: 20 }}
              transition={{ type: 'spring', damping: 24, stiffness: 200 }}
              style={{
                position: 'relative',
                width: '100%',
                maxWidth: 1040,
                maxHeight: '90vh',
                overflowY: 'auto',
                background: '#ffffff',
                border: '1px solid rgba(139, 90, 43, 0.35)',
                borderRadius: 24,
                boxShadow: '0 30px 90px rgba(0, 0, 0, 0.35), 0 0 50px rgba(184, 134, 82, 0.15)',
                padding: '2.5rem',
                color: '#1c1917',
              }}
            >
              {/* Close Button */}
              <button
                onClick={() => {
                  sounds.playPop(420);
                  setInspectFrame(null);
                }}
                style={{
                  position: 'absolute',
                  top: 20,
                  right: 20,
                  width: 38,
                  height: 38,
                  borderRadius: '50%',
                  background: '#f5f5f4',
                  border: '1px solid rgba(0, 0, 0, 0.08)',
                  color: '#44403c',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  zIndex: 10,
                  transition: 'background 0.2s ease',
                }}
              >
                <X style={{ width: 18, height: 18 }} />
              </button>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.05fr 1.15fr',
                  gap: '3rem',
                  alignItems: 'center',
                }}
              >
                {/* Left: Detailed High-Res Frame */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <div
                    style={{
                      position: 'relative',
                      width: '100%',
                      maxWidth: 380,
                      aspectRatio: '3.4 / 4.4',
                      borderRadius: 16,
                      padding: 20,
                      background: inspectFrame.borderStyle,
                      boxShadow: '0 30px 70px rgba(82, 45, 20, 0.28), 0 10px 25px rgba(0,0,0,0.1), inset 0 2px 4px rgba(255, 255, 255, 0.8)',
                      border: '1px solid rgba(255, 255, 255, 0.6)',
                    }}
                  >
                    <div
                      style={{
                        position: 'relative',
                        width: '100%',
                        height: '100%',
                        background: inspectFrame.matColor,
                        borderRadius: 8,
                        padding: '20px 16px',
                        boxShadow: 'inset 0 4px 10px rgba(0, 0, 0, 0.25)',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          position: 'relative',
                          width: '100%',
                          height: '100%',
                          borderRadius: 4,
                          overflow: 'hidden',
                          boxShadow: 'inset 0 2px 8px rgba(0, 0, 0, 0.3)',
                        }}
                      >
                        <img
                          src={customUserPhoto || inspectFrame.photoUrl}
                          alt={inspectFrame.title}
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = inspectFrame.fallbackPhoto;
                          }}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            display: 'block',
                          }}
                        />

                        {/* Glass Glare */}
                        <div
                          style={{
                            position: 'absolute',
                            inset: 0,
                            background:
                              'linear-gradient(135deg, rgba(255, 255, 255, 0.45) 0%, rgba(255, 255, 255, 0.08) 40%, rgba(255, 255, 255, 0) 60%)',
                            pointerEvents: 'none',
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <span style={{ fontSize: 12, color: '#78716c', marginTop: 14 }}>
                    Photorealistic museum-grade physical frame proof
                  </span>
                </div>

                {/* Right: Specifications & Options */}
                <div>
                  <div
                    style={{
                      display: 'inline-block',
                      padding: '4px 10px',
                      borderRadius: 9999,
                      background: 'rgba(139, 90, 43, 0.1)',
                      color: '#8b5a2b',
                      fontSize: 11,
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: 1,
                      marginBottom: 8,
                    }}
                  >
                    {inspectFrame.tag}
                  </div>

                  <h2
                    style={{
                      fontFamily: 'var(--font-heading, "Playfair Display", serif)',
                      fontSize: '1.75rem',
                      fontWeight: 700,
                      color: '#1c1917',
                      margin: '0 0 8px',
                      lineHeight: 1.25,
                    }}
                  >
                    {inspectFrame.title}
                  </h2>

                  <p style={{ fontSize: 13, color: '#8b5a2b', fontWeight: 600, margin: '0 0 16px' }}>
                    Finish: {inspectFrame.finish}
                  </p>

                  <p style={{ fontSize: 14, color: '#57534e', lineHeight: 1.6, marginBottom: 24 }}>
                    {inspectFrame.description}
                  </p>

                  {/* Size Selector */}
                  <div style={{ marginBottom: 20 }}>
                    <label style={{ fontSize: 12, color: '#78716c', display: 'block', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700 }}>
                      Choose Frame Size
                    </label>
                    <div style={{ display: 'flex', gap: 10 }}>
                      {['11 × 14 in', '12 × 16 in', '16 × 20 in', '20 × 28 in'].map((sz) => (
                        <button
                          key={sz}
                          onClick={() => {
                            sounds.playPop(520);
                            setSelectedSize(sz);
                          }}
                          style={{
                            padding: '8px 14px',
                            borderRadius: 8,
                            fontSize: 12,
                            fontWeight: selectedSize === sz ? 700 : 500,
                            border: '1px solid',
                            borderColor: selectedSize === sz ? '#8b5a2b' : '#e7e5e4',
                            background: selectedSize === sz ? 'rgba(139, 90, 43, 0.12)' : '#f5f5f4',
                            color: selectedSize === sz ? '#683b1d' : '#44403c',
                            cursor: 'pointer',
                          }}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Price & Action */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '18px 24px',
                      borderRadius: 16,
                      background: '#faf8f5',
                      border: '1px solid rgba(139, 90, 43, 0.2)',
                      marginBottom: 20,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 11, color: '#78716c' }}>Total Handcrafted Price</div>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                        <span style={{ fontSize: '1.8rem', fontWeight: 800, color: '#8b5a2b' }}>
                          ₹{inspectFrame.price}
                        </span>
                        <span style={{ fontSize: '1rem', color: '#a8a29e', textDecoration: 'line-through' }}>
                          ₹{inspectFrame.originalPrice}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleAddActiveToCart(inspectFrame)}
                      className="btn-luxury-primary"
                      style={{ padding: '12px 24px', fontSize: 14 }}
                    >
                      <ShoppingBag style={{ width: 16, height: 16 }} />
                      <span>{isAddedToCart ? 'Added to Bag ✓' : 'Add to Bag'}</span>
                    </button>
                  </div>

                  {/* Trust Guarantees */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                    <div style={{ textAlign: 'center', padding: '10px 8px', borderRadius: 8, background: '#faf8f5' }}>
                      <span style={{ fontSize: 11, color: '#683b1d', fontWeight: 700, display: 'block' }}>Free Air Shipping</span>
                      <span style={{ fontSize: 10, color: '#78716c' }}>Pan-India 2-3 Days</span>
                    </div>
                    <div style={{ textAlign: 'center', padding: '10px 8px', borderRadius: 8, background: '#faf8f5' }}>
                      <span style={{ fontSize: 11, color: '#683b1d', fontWeight: 700, display: 'block' }}>Zero Breakage</span>
                      <span style={{ fontSize: 10, color: '#78716c' }}>100% Transit Safe</span>
                    </div>
                    <div style={{ textAlign: 'center', padding: '10px 8px', borderRadius: 8, background: '#faf8f5' }}>
                      <span style={{ fontSize: 11, color: '#683b1d', fontWeight: 700, display: 'block' }}>Museum Quality</span>
                      <span style={{ fontSize: 10, color: '#78716c' }}>100+ Year Archival</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
