'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, AnimatePresence } from 'framer-motion';
import { useCart } from '@/context/CartContext';
import { useCatalog } from '@/context/CatalogContext';
import { HomeCategoriesSection } from '@/components/HomeCategoriesSection';
import { ProductCustomPreview } from '@/components/ProductCustomPreview';
import { sounds } from '@/lib/audio';
import {
  Sparkles,
  ShoppingBag,
  Eye,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  Maximize2,
  X,
  Camera,
  ChevronDown,
  Layers,
  ShieldCheck,
  Truck,
  RotateCcw,
  Gift,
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
  category?: string;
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

const FRAME_STYLE_PRESETS: Array<
  Pick<FrameProduct, 'accentColor' | 'borderStyle' | 'matColor' | 'finishType'>
> = [
  {
    accentColor: '#b88652',
    borderStyle: 'linear-gradient(135deg, #c49a6c 0%, #a47148 40%, #85532d 75%, #b28358 100%)',
    matColor: '#faf7f2',
    finishType: 'oak',
  },
  {
    accentColor: '#d4af37',
    borderStyle: 'linear-gradient(135deg, #f5d061 0%, #d4af37 35%, #aa771c 70%, #d4af37 100%)',
    matColor: '#fcfbf7',
    finishType: 'gold',
  },
  {
    accentColor: '#262626',
    borderStyle: 'linear-gradient(135deg, #44403c 0%, #1c1917 50%, #292524 100%)',
    matColor: '#f5f5f4',
    finishType: 'obsidian',
  },
  {
    accentColor: '#0284c7',
    borderStyle: 'linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(224,242,254,0.7) 50%, rgba(255,255,255,0.9) 100%)',
    matColor: 'transparent',
    finishType: 'acrylic',
  },
  {
    accentColor: '#c59b27',
    borderStyle: 'linear-gradient(135deg, #e6ca65 0%, #aa820a 35%, #664d00 70%, #d4af37 100%)',
    matColor: '#fefce8',
    finishType: 'filigree',
  },
  {
    accentColor: '#e0a899',
    borderStyle: 'linear-gradient(135deg, #fbcfe8 0%, #e0a899 40%, #be185d 75%, #f472b6 100%)',
    matColor: '#fff1f2',
    finishType: 'rosegold',
  },
  {
    accentColor: '#f59e0b',
    borderStyle: 'linear-gradient(135deg, #fde68a 0%, #f59e0b 50%, #78350f 100%)',
    matColor: '#fffbeb',
    finishType: 'celestial',
  },
];

export const REAL_FRAMES: FrameProduct[] = [];

const SideSuspendedColumn: React.FC<{
  side: 'left' | 'right';
  items: FrameProduct[];
  columnRef?: React.RefObject<HTMLDivElement>;
}> = ({ side, items, columnRef }) => {
  const { customPhoto, customPhotos, photoZoom, photoPan } = useCart();
  if (items.length === 0) return null;
  const topItem = items[0];
  const bottomItem = items[1];
  const isLeft = side === 'left';

  return (
    <div
      ref={columnRef}
      className="side-items-rail"
      style={{
        position: 'absolute',
        ...(isLeft
          ? { left: 'max(14px, calc((100vw - min(1100px, 92vw)) / 2 - 128px))' }
          : { right: 'max(14px, calc((100vw - min(1100px, 92vw)) / 2 - 128px))' }),
        top: 2,
        zIndex: 15,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 18,
      }}
    >
      {topItem && (
        <div
          className={isLeft ? 'side-hanging-gift' : 'side-hanging-gift-alt'}
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
        >
          <div style={{ width: 14, height: 6, background: 'linear-gradient(180deg, #d4af37, #78350f)', borderRadius: '0 0 3px 3px' }} />
          <div
            style={{
              width: 2,
              height: isLeft ? 42 : 50,
              background: 'linear-gradient(180deg, #d4af37 0%, #aa771c 50%, #fef08a 100%)',
              boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
            }}
          />
          <Link
            href={`/product/${topItem.id}`}
            className="side-item-glow-card"
            style={{
              width: 102,
              padding: '7px 7px 9px',
              borderRadius: 14,
              background: 'rgba(255, 255, 255, 0.96)',
              backdropFilter: 'blur(10px)',
              border: `1.5px solid ${isLeft ? 'rgba(212, 175, 55, 0.45)' : 'rgba(236, 72, 153, 0.45)'}`,
              boxShadow: isLeft
                ? '0 12px 28px rgba(180, 140, 54, 0.22), 0 3px 6px rgba(0,0,0,0.06)'
                : '0 12px 28px rgba(236, 72, 153, 0.22), 0 3px 6px rgba(0,0,0,0.06)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              textDecoration: 'none',
            }}
          >
            <div style={{ width: 86, height: 86, borderRadius: 10, overflow: 'hidden', marginBottom: 5, position: 'relative', background: '#ffffff', padding: 4, boxSizing: 'border-box' }}>
              <ProductCustomPreview
                product={{
                  id: topItem.id,
                  title: topItem.title,
                  category: topItem.category || 'photo-frame',
                  image: topItem.photoUrl,
                }}
                customPhoto={customPhoto}
                customPhotos={customPhotos}
                photoZoom={photoZoom}
                photoPan={photoPan}
                imgStyle={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
              <span
                style={{
                  position: 'absolute',
                  top: 3,
                  left: 3,
                  background: isLeft ? '#e11d48' : '#db2777',
                  color: '#fff',
                  fontSize: 8.5,
                  fontWeight: 800,
                  padding: '2px 5px',
                  borderRadius: 4,
                }}
              >
                {topItem.tag.slice(0, 8)}
              </span>
            </div>
            <span style={{ fontSize: 10.5, fontWeight: 700, color: '#1c1917', lineHeight: 1.2, maxWidth: 88, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {topItem.title}
            </span>
            <span style={{ fontSize: 10, fontWeight: 800, color: isLeft ? '#b45309' : '#be185d' }}>
              ₹{topItem.price.toLocaleString('en-IN')}
            </span>
          </Link>
        </div>
      )}

      {bottomItem && (
        <div
          className={isLeft ? 'side-float-toy' : 'side-float-crystal'}
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
        >
          <Link
            href={`/product/${bottomItem.id}`}
            className="side-item-glow-card"
            style={{
              width: 102,
              padding: '7px 7px 9px',
              borderRadius: 14,
              background: 'rgba(255, 255, 255, 0.96)',
              backdropFilter: 'blur(10px)',
              border: `1.5px solid ${isLeft ? 'rgba(56, 189, 248, 0.45)' : 'rgba(234, 179, 8, 0.45)'}`,
              boxShadow: isLeft
                ? '0 12px 28px rgba(56, 189, 248, 0.22), 0 3px 6px rgba(0,0,0,0.06)'
                : '0 12px 28px rgba(234, 179, 8, 0.22), 0 3px 6px rgba(0,0,0,0.06)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              textDecoration: 'none',
            }}
          >
            <div style={{ width: 86, height: 86, borderRadius: 10, overflow: 'hidden', marginBottom: 5, position: 'relative', background: '#ffffff', padding: 4, boxSizing: 'border-box' }}>
              <ProductCustomPreview
                product={{
                  id: bottomItem.id,
                  title: bottomItem.title,
                  category: bottomItem.category || 'photo-frame',
                  image: bottomItem.photoUrl,
                }}
                customPhoto={customPhoto}
                customPhotos={customPhotos}
                photoZoom={photoZoom}
                photoPan={photoPan}
                imgStyle={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
              <span
                style={{
                  position: 'absolute',
                  top: 3,
                  left: 3,
                  background: isLeft ? '#0284c7' : '#ca8a04',
                  color: '#fff',
                  fontSize: 8.5,
                  fontWeight: 800,
                  padding: '2px 5px',
                  borderRadius: 4,
                }}
              >
                {bottomItem.tag.slice(0, 8)}
              </span>
            </div>
            <span style={{ fontSize: 10.5, fontWeight: 700, color: '#1c1917', lineHeight: 1.2, maxWidth: 88, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {bottomItem.title}
            </span>
            <span style={{ fontSize: 10, fontWeight: 800, color: isLeft ? '#0284c7' : '#a16207' }}>
              ₹{bottomItem.price.toLocaleString('en-IN')}
            </span>
          </Link>
        </div>
      )}
    </div>
  );
};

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
  frames: FrameProduct[];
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
  frames,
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
  const router = useRouter();
  const [isCompactStage, setIsCompactStage] = useState(false);
  const runwayTouchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const checkViewport = () => setIsCompactStage(window.innerWidth <= 768);
    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  const safeIdx = frames.length > 0 ? Math.min(activeFrameIndex, frames.length - 1) : 0;
  const activeProduct = frames[safeIdx];
  const { customPhotos, photoZoom, photoPan, setPhotoZoom, setGlobalCustomPhoto } = useCart();

  if (frames.length === 0 || !activeProduct) {
    return (
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          padding: '30px 32px 26px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 20,
          boxSizing: 'border-box',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            padding: '28px 36px',
            borderRadius: 22,
            background: 'rgba(255, 255, 255, 0.94)',
            border: '1px solid rgba(139, 90, 43, 0.3)',
            boxShadow: '0 14px 36px rgba(82, 45, 20, 0.14)',
            maxWidth: 460,
          }}
        >
          <Sparkles style={{ width: 28, height: 28, color: '#8b5a2b', margin: '0 auto 10px' }} />
          <h3 style={{ margin: '0 0 6px', fontSize: '1.2rem', fontWeight: 800, color: '#1c1917' }}>
            Gallery Ready For Your Catalog
          </h3>
          <p style={{ margin: '0 0 16px', fontSize: 13.5, color: '#78716c', lineHeight: 1.5 }}>
            Add products in Firestore from your admin panel and they will showcase inside this 3D gallery automatically.
          </p>
          <Link href="/shop" className="btn-luxury-primary" style={{ textDecoration: 'none', display: 'inline-flex' }}>
            <span>Open Storefront</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      className="gallery-stage-full-wrap"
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
        className="gallery-stage-top-bar"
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
            Featured Frames
          </span>
          <span className="gallery-subtitle-full" style={{ fontSize: 13, color: '#1c1917', fontWeight: 700 }}>
            {frames.length} Handcrafted Frame Designs
          </span>
        </div>

        {/* Frame Index Pills */}
        <div className="gallery-pills-row" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {frames.map((f, idx) => (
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
                borderColor: idx === safeIdx ? '#8b5a2b' : 'rgba(139, 90, 43, 0.25)',
                background: idx === safeIdx ? 'linear-gradient(135deg, #a36b3b 0%, #683b1d 100%)' : '#ffffff',
                color: idx === safeIdx ? '#ffffff' : '#683b1d',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: idx === safeIdx ? '0 4px 10px rgba(104, 59, 29, 0.3)' : 'none',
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
              const nextIdx = safeIdx > 0 ? safeIdx - 1 : frames.length - 1;
              activeFrameIndexRef.current = nextIdx;
              setActiveFrameIndex(nextIdx);
            }}
            className="hud-nav-arrow-btn"
            title="Previous Frame"
          >
            <ChevronLeft style={{ width: 16, height: 16, color: '#683b1d' }} />
          </button>
          <span style={{ fontFamily: 'var(--font-mono, monospace)', fontSize: 12, color: '#683b1d', fontWeight: 800 }}>
            0{safeIdx + 1} / 0{frames.length}
          </span>
          <button
            onClick={() => {
              sounds.playPop(520);
              const nextIdx = safeIdx < frames.length - 1 ? safeIdx + 1 : 0;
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
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (t) runwayTouchStartRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(e) => {
          const start = runwayTouchStartRef.current;
          const t = e.changedTouches[0];
          runwayTouchStartRef.current = null;
          if (!start || !t || frames.length <= 1) return;
          const dx = t.clientX - start.x;
          const dy = t.clientY - start.y;
          // Slide ONLY on intentional horizontal swipe; vertical swipes scroll the page naturally
          if (Math.abs(dx) <= Math.abs(dy) || Math.abs(dx) < 32) return;
          if (dx < 0) {
            sounds.playPop(520);
            const nextIdx = safeIdx < frames.length - 1 ? safeIdx + 1 : 0;
            activeFrameIndexRef.current = nextIdx;
            setActiveFrameIndex(nextIdx);
          } else {
            sounds.playPop(460);
            const prevIdx = safeIdx > 0 ? safeIdx - 1 : frames.length - 1;
            activeFrameIndexRef.current = prevIdx;
            setActiveFrameIndex(prevIdx);
          }
        }}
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
          touchAction: 'pan-y',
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
          {frames.map((frame, idx) => {
            let diff = idx - safeIdx;
            if (diff > Math.floor(frames.length / 2)) {
              diff -= frames.length;
            } else if (diff < -Math.floor(frames.length / 2)) {
              diff += frames.length;
            }
            const isSelected = diff === 0;

            const translateX = diff * (isCompactStage ? 156 : 280);
            const translateZ = isSelected ? 80 : -Math.abs(diff) * 150;
            const rotateY = diff * (isCompactStage ? -8 : -14);
            const scale = isSelected ? (isCompactStage ? 1.0 : 1.04) : Math.max(0.72, 1 - Math.abs(diff) * 0.16);
            const opacity = isCompactStage && Math.abs(diff) > 1 ? 0 : Math.abs(diff) > 2 ? 0 : isSelected ? 1 : Math.max(0.55, 1 - Math.abs(diff) * 0.24);

            return (
              <motion.div
                key={frame.id}
                className="gallery-card-runway-item"
                onClick={() => {
                  sounds.playPop(540);
                  if (isSelected) {
                    router.push(`/product/${frame.id}`);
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
                      <ProductCustomPreview
                        product={{
                          id: frame.id,
                          title: frame.title,
                          category: frame.category || 'photo-frame',
                          image: frame.photoUrl,
                        }}
                        customPhoto={customUserPhoto}
                        customPhotos={customPhotos}
                        photoZoom={photoZoom}
                        photoPan={photoPan}
                        loading="eager"
                        imgStyle={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'contain',
                          background: '#ffffff',
                          padding: 6,
                          boxSizing: 'border-box',
                          display: 'block',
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
                    <span>Click to View Detail</span>
                  </motion.div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Bottom Interactive HUD Bar */}
      <div
        className="gallery-bottom-hud-card"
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
        <div className="hud-cta-group" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 9.5, color: '#78716c', textTransform: 'uppercase', letterSpacing: 0.5 }}>Price</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
              <span style={{ fontSize: 18, fontWeight: 800, color: '#8b5a2b' }}>₹{activeProduct.price}</span>
              <span style={{ fontSize: 11, color: '#a8a29e', textDecoration: 'line-through' }}>₹{activeProduct.originalPrice}</span>
            </div>
          </div>

          {/* Hidden File Input for Custom Photo (Supports single or multi-photo collage upload) */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleCustomPhotoUpload}
            accept="image/*"
            multiple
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

          {/* Add to Cart CTA */}
          <button
            onClick={() => handleAddActiveToCart(activeProduct)}
            className="btn-luxury-primary"
            style={{ padding: '9px 18px', fontSize: 12.5 }}
          >
            <ShoppingBag style={{ width: 14, height: 14 }} />
            <span>{isAddedToCart ? 'Added to Cart ✓' : 'Add to Cart'}</span>
          </button>

          {/* View Details Button */}
          <Link
            href={`/product/${activeProduct.id}`}
            className="hud-action-btn"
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
            <span>View Details</span>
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

  // Mobile 4-Slide Editorial Hero Carousel State
  const [mobileBannerIdx, setMobileBannerIdx] = useState(0);
  const mobileBannerTouchRef = useRef<{ x: number; y: number } | null>(null);

  const MOBILE_HERO_SLIDES = React.useMemo(
    () => [
      {
        id: 'frames',
        image: '/assets/hero-mobile/slide-1.jpg?v=3',
        titleLine1: 'Designer Frames &',
        titleLine2: 'Wall Galleries.',
        subtitle: 'Custom photo frames, collages & timeless wall accents crafted to shine.',
        primaryLabel: 'Shop Photo Frames',
        primaryHref: '/shop?category=photo-frame',
        secondaryLabel: 'All Frames',
        secondaryHref: '/shop?category=acrylic-photos',
      },
      {
        id: 'hampers',
        image: '/assets/hero-mobile/slide-2.jpg?v=3',
        titleLine1: 'Handcrafted Gifts',
        titleLine2: 'For Every Moment.',
        subtitle: 'Curated hampers, keepsakes, keychains & custom gifts wrapped with care.',
        primaryLabel: 'Explore Gifts',
        primaryHref: '/shop?category=gift-item',
        secondaryLabel: 'All Products',
        secondaryHref: '/shop',
      },
      {
        id: 'keepsakes',
        image: '/assets/hero-mobile/slide-3.jpg?v=3',
        titleLine1: 'Signature Keepsake',
        titleLine2: 'Boxes & Gifts.',
        subtitle: 'Thoughtful anniversary, wedding & celebration gifts personalized by you.',
        primaryLabel: 'Shop Keepsakes',
        primaryHref: '/shop?category=gift-item',
        secondaryLabel: 'Magnets & Keys',
        secondaryHref: '/shop?category=fridge-magnets',
      },
      {
        id: 'clocks',
        image: '/assets/hero-mobile/slide-4.jpg?v=3',
        titleLine1: 'Bespoke Clocks',
        titleLine2: '& Festive Decor.',
        subtitle: 'Personalized wall clocks, carved wooden plaques & signature gift hampers.',
        primaryLabel: 'Shop Wall Clocks',
        primaryHref: '/shop?category=wall-clocks',
        secondaryLabel: 'Door Nameplates',
        secondaryHref: '/shop?category=nameplates',
      },
    ],
    []
  );

  // References for Unified Showcase
  const unifiedContainerRef = useRef<HTMLDivElement>(null);
  const masterFrameRef = useRef<HTMLDivElement>(null);
  const chainsWrapperRef = useRef<HTMLDivElement>(null);
  const heroContentRef = useRef<HTMLDivElement>(null);
  const galleryStageRef = useRef<HTMLDivElement>(null);
  const sideItemsLeftRef = useRef<HTMLDivElement>(null);
  const sideItemsRightRef = useRef<HTMLDivElement>(null);
  const mobileShowcaseRef = useRef<HTMLDivElement>(null);

  // References for Dual Section Mode
  const dualHeroSectionRef = useRef<HTMLDivElement>(null);
  const dualGallerySectionRef = useRef<HTMLDivElement>(null);

  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [isShortMobileViewport, setIsShortMobileViewport] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setMobileBannerIdx((prev) => (prev + 1) % MOBILE_HERO_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [MOBILE_HERO_SLIDES.length]);

  useEffect(() => {
    const syncViewport = () => {
      setIsMobileViewport(window.innerWidth < 768);
      setIsShortMobileViewport(window.innerHeight <= 700);
    };
    syncViewport();
    window.addEventListener('resize', syncViewport);
    return () => window.removeEventListener('resize', syncViewport);
  }, []);

  const [activeFrameIndex, setActiveFrameIndex] = useState(0);
  const activeFrameIndexRef = useRef(0);
  const [inspectFrame, setInspectFrame] = useState<FrameProduct | null>(null);
  const [selectedSize, setSelectedSize] = useState<string>('16 × 20 in');
  const [isAddedToCart, setIsAddedToCart] = useState(false);

  const {
    addToCart,
    customPhoto: customUserPhoto,
    customPhotos,
    photoZoom,
    photoPan,
    uploadGlobalPhotoFiles,
    resolveProductSlotPhotos,
  } = useCart();
  const { products: firestoreProducts, categories: liveCategories } = useCatalog();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Curated cross-category highlights shown in mobile hero strip
  const mobileGiftHighlights = React.useMemo(() => {
    const visible = firestoreProducts.filter((p) => p.visibleOnSite !== false);
    const byCategory = new Map<string, typeof visible>();
    visible.forEach((p) => {
      const catKey = (p.category || 'general').toLowerCase();
      if (!byCategory.has(catKey)) byCategory.set(catKey, []);
      byCategory.get(catKey)!.push(p);
    });
    byCategory.forEach((arr) => {
      arr.sort((a, b) => (b.price > 0 ? 1 : 0) - (a.price > 0 ? 1 : 0));
    });

    const preferredOrder = ['gift-item', 'photo-frame', 'wall-clocks', 'fridge-magnets', 'keychains', 'nameplates'];
    const orderedKeys = [
      ...preferredOrder.filter((k) => byCategory.has(k)),
      ...Array.from(byCategory.keys()).filter((k) => !preferredOrder.includes(k)),
    ];

    const picks: typeof visible = [];
    let round = 0;
    while (picks.length < 8 && orderedKeys.length > 0 && round < 4) {
      for (const k of orderedKeys) {
        const item = byCategory.get(k)?.[round];
        if (item && picks.length < 8) {
          picks.push(item);
        }
      }
      round++;
    }
    return picks;
  }, [firestoreProducts]);

  const liveFrames: FrameProduct[] = React.useMemo(() => {
    const frameOnly = firestoreProducts
      .filter((p) => {
        const cat = p.category.toLowerCase();
        const catName = (p.categoryName || '').toLowerCase();
        return cat === 'photo-frame' || cat.includes('frame') || catName.includes('frame');
      })
      .sort((a, b) => (b.price > 0 ? 1 : 0) - (a.price > 0 ? 1 : 0));

    return frameOnly.slice(0, 7).map((p, idx) => {
      const preset = FRAME_STYLE_PRESETS[idx % FRAME_STYLE_PRESETS.length];
      return {
        id: p.id,
        title: p.title,
        category: p.category,
        finish: p.categoryName || p.category,
        photoUrl: p.image,
        fallbackPhoto: p.image || '/assets/products/royal-gold-frame.jpg',
        price: p.price,
        originalPrice: p.originalPrice,
        tag: p.badge || p.categoryName || 'Bespoke',
        specs: p.specs,
        dimensions: 'Custom Atelier Fit',
        description: p.description,
        ...preset,
      };
    });
  }, [firestoreProducts]);

  const framesCountRef = useRef(liveFrames.length);
  framesCountRef.current = liveFrames.length;

  const handleCustomPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      await uploadGlobalPhotoFiles(files);
      sounds.playPop(580);
      fireConfetti();
      e.target.value = '';
    }
  };

  const handleAddActiveToCart = (product: FrameProduct) => {
    sounds.playBoing();
    fireConfetti();
    const resolvedPhotos = resolveProductSlotPhotos(product.id, 1).filter(Boolean);
    addToCart({
      id: product.id,
      productId: product.id,
      productMockupImage: product.photoUrl,
      title: product.title,
      category: 'Bespoke Frames',
      variant: `${product.finish} • ${selectedSize}`,
      price: product.price,
      image: resolvedPhotos[0] || customUserPhoto || product.photoUrl,
      originalPhotos: resolvedPhotos.length > 0 ? resolvedPhotos : customUserPhoto ? [customUserPhoto] : undefined,
    });
    setIsAddedToCart(true);
    setTimeout(() => setIsAddedToCart(false), 2400);
  };

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => cancelAnimationFrame(raf);
  }, [liveFrames.length]);

  // ========================================================
  // GSAP SCROLLTRIGGER ORCHESTRATION (Desktop & Laptop ONLY; mobile scrolls down naturally + swipes horizontally)
  // ========================================================
  useEffect(() => {
    if (isMobileViewport || (typeof window !== 'undefined' && window.innerWidth < 768)) {
      return;
    }

    const ctx = gsap.context(() => {
      if (!isDualMode) {
        // ========================================================
        // MODE 1: UNIFIED SHOWCASE
        // Hanging frame zooms to full viewport, chains retract, products scrub smoothly both ways
        // ========================================================
        const container = unifiedContainerRef.current;
        if (!container) return;

        ScrollTrigger.create({
          trigger: container,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          invalidateOnRefresh: true,
          onLeaveBack: () => {
            if (masterFrameRef.current) {
              masterFrameRef.current.classList.remove('is-expanded');
            }
            if (activeFrameIndexRef.current !== 0) {
              activeFrameIndexRef.current = 0;
              setActiveFrameIndex(0);
            }
          },
          onUpdate: (self) => {
            const p = self.progress;
            if (masterFrameRef.current) {
              masterFrameRef.current.classList.toggle('is-expanded', p >= 0.04);
            }

            // Phase 1: Hanging Frame Expands to Full Stage (p: 0 to 0.28)
            if (p < 0.28) {
              const t = Math.max(0, p / 0.28);
              const smoothT = Math.pow(t, 1.25);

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
              if (mobileShowcaseRef.current) {
                const mobileOpacity = Math.max(0, 1 - smoothT * 3.8);
                gsap.set(mobileShowcaseRef.current, {
                  opacity: mobileOpacity,
                  y: smoothT * 24,
                  pointerEvents: mobileOpacity > 0.1 ? 'auto' : 'none',
                });
              }
              // Master frame expands to full container width & visible viewport height
              if (masterFrameRef.current) {
                const winW = typeof window !== 'undefined' ? window.innerWidth : 1200;
                const winH = typeof window !== 'undefined' ? window.innerHeight : 800;
                const parentW = masterFrameRef.current.parentElement?.clientWidth || winW;
                const parentH = masterFrameRef.current.parentElement?.clientHeight || winH;
                const targetH = winW < 768 ? parentH : winW <= 1024 ? Math.max(460, winH - 64) : winH;
                const startW = winW < 768 ? Math.min(365, winW * 0.94) : Math.min(1100, winW * 0.92);
                const startH =
                  winW < 768
                    ? winH <= 700
                      ? Math.min(226, winH * 0.33)
                      : Math.min(252, winH * 0.35)
                    : Math.min(480, winH * 0.66);
                const curW = startW + (parentW - startW) * smoothT;
                const curH = startH + (targetH - startH) * smoothT;
                const curRadius = 20 * (1 - smoothT);
                const curMarginTop = (winW < 768 ? 10 : 48) * (1 - smoothT);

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
              if (activeFrameIndexRef.current !== 0) {
                activeFrameIndexRef.current = 0;
                setActiveFrameIndex(0);
              }
            } else {
              // p >= 0.28: Frame is fully expanded
              hasZoomedRef.current = true;
              if (chainsWrapperRef.current) gsap.set(chainsWrapperRef.current, { opacity: 0 });
              if (heroContentRef.current) gsap.set(heroContentRef.current, { opacity: 0 });
              if (mobileShowcaseRef.current) gsap.set(mobileShowcaseRef.current, { opacity: 0, pointerEvents: 'none' });
              if (sideItemsLeftRef.current) gsap.set(sideItemsLeftRef.current, { opacity: 0 });
              if (sideItemsRightRef.current) gsap.set(sideItemsRightRef.current, { opacity: 0 });
              if (masterFrameRef.current) {
                const winW = typeof window !== 'undefined' ? window.innerWidth : 1200;
                gsap.set(masterFrameRef.current, {
                  width: '100%',
                  height: winW < 768 ? '100%' : winW <= 1024 ? 'calc(100vh - 64px)' : '100vh',
                  marginTop: '0px',
                  borderRadius: '0px',
                  opacity: 1,
                });
              }
              if (galleryStageRef.current) {
                gsap.set(galleryStageRef.current, { opacity: 1, pointerEvents: 'auto' });
              }

              // Dedicated dwell windows for first (0.28..0.36) and last (0.86..1.0) products
              const count = framesCountRef.current;
              if (count > 0) {
                let idx = 0;
                if (count === 1 || p <= 0.36) {
                  idx = 0;
                } else if (p >= 0.86) {
                  idx = count - 1;
                } else {
                  const midProgress = (p - 0.36) / 0.50;
                  idx = Math.min(Math.max(1, Math.floor(1 + midProgress * Math.max(1, count - 2))), count - 1);
                }
                if (idx !== activeFrameIndexRef.current && idx >= 0) {
                  activeFrameIndexRef.current = idx;
                  setActiveFrameIndex(idx);
                }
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
              const count = framesCountRef.current;
              if (count > 0) {
                const idx = Math.min(Math.floor(p * count), count - 1);
                if (idx !== activeFrameIndexRef.current && idx >= 0) {
                  activeFrameIndexRef.current = idx;
                  setActiveFrameIndex(idx);
                }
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
  }, [isDualMode, isMobileViewport]);

  const heroFrameWidth = isMobileViewport ? 'min(365px, 94vw)' : 'min(1100px, 92vw)';
  const heroFrameHeight = isMobileViewport
    ? isShortMobileViewport
      ? 'min(226px, 33vh)'
      : 'min(252px, 35vh)'
    : 'min(468px, 65vh)';
  const heroFrameMarginTop = isMobileViewport ? '10px' : '48px';

  const SLIDE_SHORT_LABELS = ['Wall Frames', 'Festive Hampers', 'Gift Boxes', 'Clocks & Decor'];

  const renderMobileGiftShowcase = () => (
    <>
      {liveCategories.length > 0 && (
        <div className="mobile-hero-cats-scroller">
          {liveCategories.slice(0, 7).map((cat) => (
            <Link
              key={cat.id}
              href={`/shop?category=${cat.id}`}
              className="mobile-hero-cat-chip"
              onClick={() => sounds.playPop(500)}
            >
              <span className="mobile-hero-cat-thumb">
                <img src={cat.image} alt={cat.name} loading="eager" />
              </span>
              <span className="mobile-hero-cat-label">{cat.name}</span>
            </Link>
          ))}
        </div>
      )}

      {mobileGiftHighlights.length > 0 && (
        <>
          <div className="mobile-hero-cards-header">
            <span className="mobile-hero-cards-heading">
              <Sparkles style={{ width: 13, height: 13, color: '#d97706' }} />
              <span>Popular Gifts &amp; Custom Finds</span>
            </span>
            <Link
              href="/shop"
              className="mobile-hero-view-all"
              onClick={() => sounds.playPop(520)}
            >
              <span>View All</span>
              <ChevronRight style={{ width: 13, height: 13 }} />
            </Link>
          </div>

          <div className="mobile-hero-cards-rail">
            {mobileGiftHighlights.map((item) => (
              <Link
                key={item.id}
                href={`/product/${item.id}`}
                className="mobile-hero-gift-card"
                onClick={() => sounds.playPop(540)}
              >
                <div className="mobile-hero-gift-img">
                  <ProductCustomPreview
                    product={{
                      id: item.id,
                      title: item.title,
                      category: item.category,
                      image: item.image,
                    }}
                    customPhoto={customUserPhoto}
                    customPhotos={customPhotos}
                    photoZoom={photoZoom}
                    photoPan={photoPan}
                    loading="eager"
                  />
                  <span className="mobile-hero-gift-tag">
                    {(item.categoryName || item.category).split(' ')[0]}
                  </span>
                </div>
                <div className="mobile-hero-gift-title">{item.title}</div>
                <div className="mobile-hero-gift-meta">
                  <span className="mobile-hero-gift-price">
                    {item.price > 0 ? `₹${item.price}` : 'Custom'}
                  </span>
                  <span className="mobile-hero-gift-action">Customize</span>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </>
  );

  const renderHeroBannerCarousel = (isCompactMobile: boolean) => (
    <div
      onTouchStart={(e) => {
        const t = e.touches[0];
        if (t) mobileBannerTouchRef.current = { x: t.clientX, y: t.clientY };
      }}
      onTouchEnd={(e) => {
        const start = mobileBannerTouchRef.current;
        const t = e.changedTouches[0];
        mobileBannerTouchRef.current = null;
        if (!start || !t) return;
        const dx = t.clientX - start.x;
        const dy = t.clientY - start.y;
        if (Math.abs(dx) <= Math.abs(dy) || Math.abs(dx) < 28) return;
        if (dx < 0) {
          sounds.playPop(520);
          setMobileBannerIdx((prev) => (prev + 1) % MOBILE_HERO_SLIDES.length);
        } else {
          sounds.playPop(460);
          setMobileBannerIdx((prev) => (prev - 1 + MOBILE_HERO_SLIDES.length) % MOBILE_HERO_SLIDES.length);
        }
      }}
      style={{
        position: 'relative',
        width: '100%',
        height: isCompactMobile ? 'clamp(255px, 64vw, 315px)' : '100%',
        borderRadius: isCompactMobile ? 0 : 7,
        overflow: 'hidden',
        backgroundColor: '#f7ece0',
        boxShadow: isCompactMobile ? undefined : 'inset 0 0 0 1px rgba(139, 90, 43, 0.22)',
        touchAction: 'pan-y',
      }}
    >
      {MOBILE_HERO_SLIDES.map((slide, idx) => {
        const isActive = idx === mobileBannerIdx;
        return (
          <div
            key={slide.id}
            aria-hidden={!isActive}
            style={{
              position: 'absolute',
              inset: 0,
              opacity: isActive ? 1 : 0,
              pointerEvents: isActive ? 'auto' : 'none',
              transition: 'opacity 0.6s ease',
              backgroundColor: '#f7ece0',
            }}
          >
            {/* Full-bleed studio gift banner artwork (zero human faces, gentle Ken Burns on desktop) */}
            <img
              src={slide.image}
              alt={`${slide.titleLine1} ${slide.titleLine2}`}
              loading={idx === 0 ? 'eager' : 'lazy'}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: isCompactMobile ? '64% center' : 'right center',
                transform: !isCompactMobile && isActive ? 'scale(1.03)' : 'scale(1)',
                transition: 'transform 5.2s cubic-bezier(0.22, 1, 0.36, 1)',
                display: 'block',
              }}
            />

            {/* Soft warm cream left overlay keeping headline legible over full-bleed gift photo */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: isCompactMobile
                  ? 'linear-gradient(90deg, rgba(247, 236, 224, 0.96) 0%, rgba(247, 236, 224, 0.88) 44%, rgba(247, 236, 224, 0.14) 68%, transparent 100%)'
                  : 'linear-gradient(90deg, rgba(247, 236, 224, 0.96) 0%, rgba(247, 236, 224, 0.86) 36%, rgba(247, 236, 224, 0.16) 58%, transparent 78%)',
                pointerEvents: 'none',
                zIndex: 1,
              }}
            />

            {/* Subtle Museum Acrylic Glass Shimmer Sweep (Desktop Frame Only) */}
            {!isCompactMobile && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    'linear-gradient(120deg, rgba(255, 255, 255, 0.24) 0%, rgba(255, 255, 255, 0) 26%, rgba(255, 255, 255, 0.12) 44%, rgba(255, 255, 255, 0) 64%)',
                  pointerEvents: 'none',
                  zIndex: 2,
                }}
              />
            )}

            {/* LEFT COLUMN: CRISP EDITORIAL TYPOGRAPHY & CTAs */}
            <div
              style={{
                position: 'relative',
                zIndex: 4,
                height: '100%',
                width: isCompactMobile ? '58%' : '48%',
                padding: isCompactMobile ? '14px 6px 30px 14px' : '22px 16px 64px 36px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'flex-start',
                textAlign: 'left',
                boxSizing: 'border-box',
              }}
            >
              {!isCompactMobile && (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '4px 12px',
                    borderRadius: 9999,
                    background: 'rgba(255, 255, 255, 0.94)',
                    border: '1px solid rgba(180, 140, 54, 0.38)',
                    color: '#683b1d',
                    fontSize: 10,
                    fontWeight: 800,
                    letterSpacing: 1.5,
                    textTransform: 'uppercase',
                    marginBottom: 10,
                    boxShadow: '0 3px 10px rgba(82, 45, 20, 0.08)',
                  }}
                >
                  <Sparkles style={{ width: 12, height: 12, color: '#b45309' }} />
                  <span>HSCraft Store • Handcrafted Personalized Gifts</span>
                </div>
              )}

              <h1
                style={{
                  fontFamily: 'var(--font-heading, "Playfair Display", Georgia, serif)',
                  fontSize: isCompactMobile ? 'clamp(1.18rem, 4.9vw, 1.5rem)' : 'clamp(1.9rem, 2.9vw, 2.55rem)',
                  fontWeight: 800,
                  lineHeight: 1.08,
                  color: '#29160a',
                  margin: isCompactMobile ? '0 0 6px' : '0 0 10px',
                  letterSpacing: '-0.02em',
                }}
              >
                {slide.titleLine1}
                <br />
                {slide.titleLine2}
              </h1>

              <p
                style={{
                  fontSize: isCompactMobile ? 'clamp(10.5px, 2.8vw, 12px)' : '0.94rem',
                  lineHeight: 1.42,
                  color: '#574336',
                  margin: isCompactMobile ? '0 0 10px' : '0 0 16px',
                  fontWeight: 500,
                  maxWidth: isCompactMobile ? 195 : 400,
                }}
              >
                {slide.subtitle}
              </p>

              <div
                style={{
                  display: 'flex',
                  flexDirection: isCompactMobile ? 'column' : 'row',
                  flexWrap: 'wrap',
                  alignItems: isCompactMobile ? 'flex-start' : 'center',
                  gap: isCompactMobile ? 6 : 10,
                }}
              >
                <Link
                  href={slide.primaryHref}
                  onClick={() => sounds.playPop(540)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: isCompactMobile ? '7px 13px' : '10px 18px',
                    borderRadius: 9999,
                    background: 'linear-gradient(135deg, #991b1b 0%, #7f1d1d 100%)',
                    color: '#ffffff',
                    fontSize: isCompactMobile ? 11 : 12.5,
                    fontWeight: 700,
                    textDecoration: 'none',
                    boxShadow: '0 6px 16px rgba(153, 27, 27, 0.28)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <span>{slide.primaryLabel}</span>
                  <ArrowRight style={{ width: 13, height: 13 }} />
                </Link>

                {isCompactMobile ? (
                  <Link
                    href={slide.secondaryHref}
                    onClick={() => sounds.playPop(500)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '6px 12px',
                      borderRadius: 9999,
                      background: 'rgba(255, 255, 255, 0.94)',
                      border: '1px solid rgba(153, 27, 27, 0.35)',
                      color: '#29160a',
                      fontSize: 11,
                      fontWeight: 700,
                      textDecoration: 'none',
                      boxShadow: '0 3px 10px rgba(0, 0, 0, 0.05)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <Camera style={{ width: 12, height: 12, color: '#991b1b' }} />
                    <span>{slide.secondaryLabel}</span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playPop(520);
                      fileInputRef.current?.click();
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '9px 16px',
                      borderRadius: 9999,
                      background: 'rgba(255, 255, 255, 0.94)',
                      border: '1.5px solid rgba(180, 140, 54, 0.55)',
                      color: '#683b1d',
                      fontSize: 12.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                      boxShadow: '0 4px 12px rgba(82, 45, 20, 0.08)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <Camera style={{ width: 14, height: 14, color: '#b45309' }} />
                    <span>{customUserPhoto ? 'Change Your Photo' : 'Try Your Photo Live'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {/* Bottom Interactive Control: Sleek 4-Story Pill Dock on Desktop, Crisp Dots on Mobile */}
      {!isCompactMobile ? (
        <div
          style={{
            position: 'absolute',
            bottom: 12,
            left: 28,
            right: 28,
            zIndex: 8,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            pointerEvents: 'auto',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {MOBILE_HERO_SLIDES.map((s, idx) => {
              const active = idx === mobileBannerIdx;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    sounds.playPop(500);
                    setMobileBannerIdx(idx);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '4px 10px 4px 4px',
                    borderRadius: 9999,
                    border: active ? '1.5px solid #991b1b' : '1px solid rgba(139, 90, 43, 0.25)',
                    background: active ? 'rgba(255, 255, 255, 0.96)' : 'rgba(255, 251, 246, 0.82)',
                    backdropFilter: 'blur(8px)',
                    boxShadow: active ? '0 4px 14px rgba(153, 27, 27, 0.18)' : '0 2px 6px rgba(0,0,0,0.05)',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <img
                    src={s.image}
                    alt={SLIDE_SHORT_LABELS[idx]}
                    style={{
                      width: 28,
                      height: 20,
                      borderRadius: 6,
                      objectFit: 'cover',
                      objectPosition: 'right center',
                      display: 'block',
                    }}
                  />
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: active ? 800 : 600,
                      color: active ? '#7f1d1d' : '#574336',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {SLIDE_SHORT_LABELS[idx]}
                  </span>
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 12px',
              borderRadius: 9999,
              background: 'rgba(255, 255, 255, 0.88)',
              border: '1px solid rgba(180, 140, 54, 0.3)',
              backdropFilter: 'blur(8px)',
              color: '#683b1d',
              fontSize: 11,
              fontWeight: 700,
              whiteSpace: 'nowrap',
            }}
          >
            <span className="pulse-dot-gold" />
            <span>Scroll down for 3D Gallery</span>
            <ChevronDown style={{ width: 13, height: 13 }} />
          </div>
        </div>
      ) : (
        <div
          style={{
            position: 'absolute',
            bottom: 10,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 8,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '4px 10px',
            borderRadius: 9999,
            background: 'rgba(255, 255, 255, 0.65)',
            backdropFilter: 'blur(4px)',
          }}
        >
          {MOBILE_HERO_SLIDES.map((s, idx) => {
            const active = idx === mobileBannerIdx;
            return (
              <button
                key={s.id}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                onClick={() => {
                  sounds.playPop(500);
                  setMobileBannerIdx(idx);
                }}
                style={{
                  width: active ? 18 : 7,
                  height: 7,
                  borderRadius: 9999,
                  border: 'none',
                  padding: 0,
                  background: active ? '#991b1b' : 'rgba(153, 27, 27, 0.3)',
                  transition: 'all 0.25s ease',
                  cursor: 'pointer',
                }}
              />
            );
          })}
        </div>
      )}
    </div>
  );

  const renderFullScreenWoodenGallerySection = (
    sectionId = 'section-fullscreen-gallery',
    compactMobileLayout = isMobileViewport
  ) => (
    <section
      id={sectionId}
      ref={compactMobileLayout ? undefined : dualGallerySectionRef}
      style={{
        position: 'relative',
        height: compactMobileLayout ? 'auto' : '220vh',
        background: '#faf8f5',
        borderBottom: '1px solid rgba(180, 140, 54, 0.15)',
      }}
    >
      <div
        style={{
          position: compactMobileLayout ? 'relative' : 'sticky',
          top: 0,
          width: '100%',
          height: compactMobileLayout ? 'min(570px, 84vh)' : '100vh',
          minHeight: compactMobileLayout ? 490 : undefined,
          padding: compactMobileLayout ? '14px 14px 14px' : undefined,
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
          className="portal-badge-banner"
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
          HSCRAFT FEATURED FRAMES GALLERY
        </div>

        {/* 4 Golden Corner Brackets */}
        <div className="portal-corner-bracket top-left" style={{ zIndex: 40 }} />
        <div className="portal-corner-bracket top-right" style={{ zIndex: 40 }} />
        <div className="portal-corner-bracket bottom-left" style={{ zIndex: 40 }} />
        <div className="portal-corner-bracket bottom-right" style={{ zIndex: 40 }} />

        {/* Shared Full-Screen Gallery Stage Content */}
        <FullScreenGalleryStageContent
          frames={liveFrames}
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
  );

  return (
    <div className="imperial-dual-showcase-container" style={{ position: 'relative', width: '100%' }}>
      {/* MOBILE EDITORIAL HERO CAROUSEL — CSS-first visibility eliminates old hero flash on mobile refresh */}
      <div className="hero-ssr-mobile-branch">
        <section
          id="section-mobile-editorial-hero"
          style={{
            position: 'relative',
            width: '100%',
            background: 'linear-gradient(180deg, #faf3eb 0%, #faf8f5 100%)',
            paddingBottom: 8,
          }}
        >
          {renderHeroBannerCarousel(true)}

          <div className="mobile-only-hero-showcase" style={{ marginTop: 10, paddingBottom: 14 }}>
            {renderMobileGiftShowcase()}
          </div>
        </section>

        <HomeCategoriesSection />

        {/* Mobile: Full-Screen Framed Photo-Frame Showcase Directly Below Categories (non-sticky, swipeable) */}
        {renderFullScreenWoodenGallerySection('section-mobile-fullscreen-gallery', true)}
      </div>

      {/* DESKTOP IMPERIAL HANGING FRAME SHOWCASE — hidden immediately via CSS on < 768px */}
      <div className="hero-ssr-desktop-branch">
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
              top: isMobileViewport ? 62 : 0,
              width: '100%',
              height: isMobileViewport ? 'calc(100dvh - 130px)' : '100vh',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'flex-start',
              paddingTop: isMobileViewport ? '8px' : '16px',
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

            {/* LEFT & RIGHT SUSPENDED LIVE ITEMS */}
            <SideSuspendedColumn side="left" items={liveFrames.slice(0, 2)} columnRef={sideItemsLeftRef} />
            <SideSuspendedColumn side="right" items={liveFrames.slice(2, 4)} columnRef={sideItemsRightRef} />

            {/* GOLDEN CHAINS LAYER */}
            <div
              ref={chainsWrapperRef}
              className="hanging-chains-layer"
              style={{
                position: 'absolute',
                top: -2,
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
                width: heroFrameWidth,
                height: heroFrameHeight,
                marginTop: heroFrameMarginTop,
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
                className="master-frame-matboard"
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                  backgroundColor: '#faf5ec',
                  background: 'linear-gradient(145deg, #fcf8f2 0%, #efe5d5 100%)',
                  borderRadius: 10,
                  padding: 10,
                  boxShadow:
                    'inset 0 2px 10px rgba(82, 45, 20, 0.16), inset 0 0 0 1px rgba(180, 140, 54, 0.45), 0 1px 3px rgba(0,0,0,0.06)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                <div
                  ref={heroContentRef}
                  style={{
                    position: 'relative',
                    zIndex: 5,
                    width: '100%',
                    height: '100%',
                  }}
                >
                  {renderHeroBannerCarousel(false)}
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
                    className="portal-badge-banner"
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
                    HSCRAFT FEATURED FRAMES GALLERY
                  </div>

                  {/* 4 Ornate Golden Brass Corner Brackets */}
                  <div className="portal-corner-bracket top-left" style={{ zIndex: 40 }} />
                  <div className="portal-corner-bracket top-right" style={{ zIndex: 40 }} />
                  <div className="portal-corner-bracket bottom-left" style={{ zIndex: 40 }} />
                  <div className="portal-corner-bracket bottom-right" style={{ zIndex: 40 }} />

                  {/* Shared Gallery Stage Content */}
                  <FullScreenGalleryStageContent
                    frames={liveFrames}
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

            {/* Mobile-Only Gift Categories & Featured Product Strip (above the fold) */}
            <div ref={mobileShowcaseRef} className="mobile-only-hero-showcase">
              {renderMobileGiftShowcase()}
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
              height: isMobileViewport ? 'auto' : '100vh',
              minHeight: isMobileViewport ? 'calc(100vh - 70px)' : undefined,
              background: 'linear-gradient(180deg, #faf8f5 0%, #fdfbf7 50%, #faf8f5 100%)',
              borderTop: '1px solid rgba(180, 140, 54, 0.15)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'flex-start',
              paddingTop: isMobileViewport ? '8px' : '16px',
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

            {/* LEFT & RIGHT SUSPENDED LIVE ITEMS */}
            <SideSuspendedColumn side="left" items={liveFrames.slice(0, 2)} />
            <SideSuspendedColumn side="right" items={liveFrames.slice(2, 4)} />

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
                width: heroFrameWidth,
                height: heroFrameHeight,
                marginTop: heroFrameMarginTop,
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
                className="master-frame-matboard"
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                  backgroundColor: '#faf5ec',
                  background: 'linear-gradient(145deg, #fcf8f2 0%, #efe5d5 100%)',
                  borderRadius: 10,
                  padding: 10,
                  boxShadow:
                    'inset 0 2px 10px rgba(82, 45, 20, 0.16), inset 0 0 0 1px rgba(180, 140, 54, 0.45), 0 1px 3px rgba(0,0,0,0.06)',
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
                    height: '100%',
                  }}
                >
                  {renderHeroBannerCarousel(false)}
                </div>
              </div>
            </div>

            <div className="mobile-only-hero-showcase">
              {renderMobileGiftShowcase()}
            </div>
          </section>

          {/* DUBARA AANE PE: CATEGORIES IN BETWEEN LATAKTI HUI FRAME AND FULL BODY FRAME */}
          <HomeCategoriesSection />

          {/* SECTION 2: THE FULL-SCREEN WOODEN GALLERY PORTAL */}
          {renderFullScreenWoodenGallerySection('section-fullscreen-gallery', false)}
        </>
        )}
      </div>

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
                        <ProductCustomPreview
                          product={{
                            id: inspectFrame.id,
                            title: inspectFrame.title,
                            category: inspectFrame.category || 'photo-frame',
                            image: inspectFrame.photoUrl,
                          }}
                          customPhoto={customUserPhoto}
                          customPhotos={customPhotos}
                          photoZoom={photoZoom}
                          photoPan={photoPan}
                          loading="eager"
                          imgStyle={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'contain',
                            background: '#ffffff',
                            padding: 8,
                            boxSizing: 'border-box',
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
                      <span>{isAddedToCart ? 'Added to Cart ✓' : 'Add to Cart'}</span>
                    </button>
                  </div>

                  {/* Trust Guarantees */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                    <div style={{ textAlign: 'center', padding: '10px 8px', borderRadius: 8, background: '#faf8f5' }}>
                      <span style={{ fontSize: 11, color: '#683b1d', fontWeight: 700, display: 'block' }}>Free Shipping</span>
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
