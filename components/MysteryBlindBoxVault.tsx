'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { sounds } from '@/lib/audio';
import { useCart } from '@/context/CartContext';
import { Quick3DModal, Quick3DProduct } from '@/components/Quick3DModal';
import {
  Sparkles,
  Lock,
  Unlock,
  ShoppingBag,
  Eye,
  Check,
  RotateCcw,
  Zap,
  Star,
  ChevronLeft,
  ChevronRight,
  Shield,
  Award,
} from 'lucide-react';

const fireConfetti = async () => {
  if (typeof window === 'undefined') return;
  try {
    const confettiModule = await import('canvas-confetti');
    const confettiFn = (confettiModule as any).default || confettiModule;
    confettiFn({
      particleCount: 75,
      spread: 80,
      origin: { y: 0.55 },
      colors: ['#f59e0b', '#d4af37', '#38bdf8', '#ec4899', '#ffffff'],
    });
  } catch {}
};

export interface MysteryVaultToy {
  id: string;
  vaultNo: string;
  title: string;
  finish: string;
  edition: string;
  rarity: string;
  dropRate: string;
  specs: string;
  description: string;
  price: number;
  originalPrice: number;
  image: string;
  fallbackImage: string;
  themeColor: string;
  accentGlow: string;
}

export const VAULT_TOYS: MysteryVaultToy[] = [
  {
    id: 'toy-vault-1',
    vaultNo: 'VAULT 01',
    title: 'Mecha Bear Liquid Chrome Figurine',
    finish: 'Mirror Chrome Lacquer on Sculpted Resin',
    edition: 'Collector Edition • 1 of 250',
    rarity: 'RARE',
    dropRate: '35% Drop Rate',
    specs: '28cm Tall • Articulated Joints • Weighted Core Base',
    description:
      'High-refractive liquid mirror chrome lacquer that catches ambient gallery lighting. Features micro-beveled contours and solid metal internal weights.',
    price: 3999,
    originalPrice: 4999,
    image: '/assets/products/art-toy-collector.jpg',
    fallbackImage: '/assets/products/art-toy-collector.jpg',
    themeColor: '#38bdf8',
    accentGlow: 'rgba(56, 189, 248, 0.45)',
  },
  {
    id: 'toy-vault-2',
    vaultNo: 'VAULT 02',
    title: 'Astronaut Starlight Odyssey Figurine',
    finish: 'Matte Ivory Ceramic & 24K Gold Visor',
    edition: 'Galactic Horizon Series',
    rarity: 'EPIC',
    dropRate: '20% Drop Rate',
    specs: '25cm Tall • Warm Ambient LED Visor • Velvet Base',
    description:
      'Sculpted with aerospace contours and a genuine hand-burnished 24K gold mirror visor. Casts an ethereal warm golden halo when illuminated.',
    price: 4499,
    originalPrice: 5499,
    image: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=800&auto=format&fit=crop&q=80',
    fallbackImage: '/assets/products/art-toy-collector.jpg',
    themeColor: '#f59e0b',
    accentGlow: 'rgba(245, 158, 11, 0.45)',
  },
  {
    id: 'toy-vault-3',
    vaultNo: 'VAULT 03',
    title: 'Cyberpunk Prismatic Neon Bunny',
    finish: 'Optical Prismatic Lucite Acrylic',
    edition: 'Neo-Tokyo Limited Drop',
    rarity: 'MYTHIC',
    dropRate: '15% Drop Rate',
    specs: '22cm Tall • Iridescent Light Split • Movable Ears',
    description:
      'Diamond-beveled solid prismatic lucite crystal. Splits natural sunlight into vivid neon rainbow spectral flares across your interior sanctuary.',
    price: 3299,
    originalPrice: 4199,
    image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=800&auto=format&fit=crop&q=80',
    fallbackImage: '/assets/products/art-toy-collector.jpg',
    themeColor: '#ec4899',
    accentGlow: 'rgba(236, 72, 153, 0.45)',
  },
  {
    id: 'toy-vault-4',
    vaultNo: 'VAULT 04',
    title: 'Imperial 24K Gold Sovereign Bear',
    finish: '24K Satin Gold Foil Electroplate',
    edition: 'Royal Sovereign Dynasty Masterpiece',
    rarity: 'LEGENDARY',
    dropRate: '8% Drop Rate',
    specs: '28cm Tall • Heavy 1.8kg Cast Core • Silk Keepsake Case',
    description:
      'The pinnacle of the Lumina Art Toy Atelier. Cast with high-density brass and burnished with 24K gold leaf foil, arriving in an archival silk-lined trunk.',
    price: 5999,
    originalPrice: 7499,
    image: '/assets/products/art-toy-collector.jpg',
    fallbackImage: '/assets/products/art-toy-collector.jpg',
    themeColor: '#d4af37',
    accentGlow: 'rgba(212, 175, 55, 0.55)',
  },
  {
    id: 'toy-vault-5',
    vaultNo: 'VAULT 05',
    title: 'Porcelain White Bearbrick Minimalist',
    finish: 'Triple High-Gloss Japanese Porcelain Glaze',
    edition: 'Zen Minimalist Architecture Series',
    rarity: 'SECRET CHASE',
    dropRate: '2% Secret Drop',
    specs: '28cm Tall • Vitrified Porcelain • Presentation Trunk',
    description:
      'Understated Zen luxury in pure ivory vitrified ceramic porcelain. Mirror-smooth glaze inspired by contemporary Tokyo architectural museums.',
    price: 3699,
    originalPrice: 4599,
    image: 'https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?w=800&auto=format&fit=crop&q=80',
    fallbackImage: '/assets/products/art-toy-collector.jpg',
    themeColor: '#10b981',
    accentGlow: 'rgba(16, 185, 129, 0.45)',
  },
];

export const MysteryBlindBoxVault: React.FC = () => {
  const { addToCart } = useCart();
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [unboxedSet, setUnboxedSet] = useState<Set<number>>(new Set([0])); // Start with 1st unboxed
  const [inspectProduct, setInspectProduct] = useState<Quick3DProduct | null>(null);
  const [addedMap, setAddedMap] = useState<Record<string, boolean>>({});

  const toggleUnbox = (idx: number) => {
    sounds.playPop(520 + idx * 40);
    setUnboxedSet((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) {
        next.delete(idx);
      } else {
        next.add(idx);
        fireConfetti();
      }
      return next;
    });
    setActiveIdx(idx);
  };

  const handleUnboxAll = () => {
    sounds.playBoing();
    fireConfetti();
    if (unboxedSet.size === VAULT_TOYS.length) {
      setUnboxedSet(new Set());
    } else {
      setUnboxedSet(new Set(VAULT_TOYS.map((_, i) => i)));
    }
  };

  const handleAddToCart = (toy: MysteryVaultToy) => {
    sounds.playPop(580);
    fireConfetti();
    addToCart({
      id: toy.id,
      title: toy.title,
      category: 'Art Toy Collectibles',
      variant: `${toy.finish} • ${toy.edition}`,
      price: toy.price,
      image: toy.image,
    });
    setAddedMap((prev) => ({ ...prev, [toy.id]: true }));
    setTimeout(() => {
      setAddedMap((prev) => ({ ...prev, [toy.id]: false }));
    }, 2200);
  };

  const currentToy = VAULT_TOYS[activeIdx];
  const allUnboxed = unboxedSet.size === VAULT_TOYS.length;

  return (
    <div className="mystery-vault-section-root">
      {/* Background Ambience: Velvet Dark Champagne & Golden Stardust */}
      <div className="mystery-vault-backdrop">
        <div className="vault-overhead-spotlight" />
        <div className="vault-stardust-particles" />
        <div className="vault-hologram-grid-floor" />
      </div>

      <div className="mystery-vault-container">
        {/* ========================================================
            HEADER & STORYLINE
            ======================================================== */}
        <div className="vault-header-block">
          <div className="vault-edition-pill">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            <span>Section 05 / 08 • Mystery Collector Vault</span>
          </div>

          <h2 className="vault-main-heading">
            The 3D Mystery <span className="vault-heading-gold">Blind-Box Vault</span>
          </h2>

          <p className="vault-subtitle">
            Suspended inside zero-gravity 24K electroplated floating capsules. Tap any golden capsule to breach the seal with
            radiant light beams and unbox guaranteed numbered Art Toy collector keepsakes.
          </p>

          {/* Master Control Bar */}
          <div className="vault-controls-bar">
            {/* Index Selector Tabs */}
            <div className="vault-tabs-row">
              {VAULT_TOYS.map((toy, idx) => {
                const isSelected = activeIdx === idx;
                const isOpened = unboxedSet.has(idx);
                return (
                  <button
                    key={toy.id}
                    onClick={() => {
                      sounds.playPop(480 + idx * 30);
                      setActiveIdx(idx);
                    }}
                    className={`vault-tab-btn ${isSelected ? 'active' : ''} ${isOpened ? 'unboxed' : ''}`}
                  >
                    <span className="tab-vault-num">0{idx + 1}</span>
                    <span className="tab-status-icon">
                      {isOpened ? <Unlock className="w-3 h-3 text-emerald-400" /> : <Lock className="w-3 h-3 text-amber-300" />}
                    </span>
                    <span className="tab-rarity-text">{toy.rarity}</span>
                  </button>
                );
              })}
            </div>

            {/* Unbox All Master Trigger */}
            <button onClick={handleUnboxAll} className="btn-vault-master-unbox">
              {allUnboxed ? (
                <>
                  <RotateCcw className="w-4 h-4 text-amber-300" />
                  <span>Lock All Vaults</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 text-amber-300 animate-bounce" />
                  <span>Unbox All 5 Vaults</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* ========================================================
            STAGE: 5 GOLDEN 3D CAPSULES GLIDING IN HORIZONTAL RUNWAY
            ======================================================== */}
        <div className="vault-capsules-stage">
          <div className="vault-capsules-grid">
            {VAULT_TOYS.map((toy, idx) => {
              const isOpen = unboxedSet.has(idx);
              const isActive = activeIdx === idx;
              const isAdded = addedMap[toy.id];

              return (
                <div
                  key={toy.id}
                  className={`vault-pod-card ${isOpen ? 'state-unboxed' : 'state-sealed'} ${isActive ? 'state-active' : ''}`}
                  onClick={() => {
                    if (!isActive) setActiveIdx(idx);
                  }}
                >
                  {/* Floating Capsule Stage Header */}
                  <div className="pod-header-row">
                    <span className="pod-vault-tag" style={{ borderColor: toy.themeColor, color: toy.themeColor }}>
                      {toy.vaultNo}
                    </span>
                    <span className={`pod-rarity-pill rarity-${toy.rarity.toLowerCase().replace(/\s+/g, '-')}`}>
                      ★ {toy.rarity}
                    </span>
                  </div>

                  {/* 3D FLOATING CAPSULE & REVEAL CONTAINER */}
                  <div className="capsule-3d-scene" onClick={() => toggleUnbox(idx)}>
                    {/* Glowing Magnetic Ring Emitter at Base */}
                    <div className="capsule-magnetic-ring" style={{ boxShadow: `0 0 25px ${toy.accentGlow}` }}>
                      <div className="magnetic-pulse-wave" />
                    </div>

                    {/* Volumetric Radiant Light Burst (Active on Open) */}
                    <AnimatePresence>
                      {isOpen && (
                        <motion.div
                          className="capsule-light-beam-burst"
                          initial={{ opacity: 0, scale: 0.3 }}
                          animate={{ opacity: 1, scale: 1.2 }}
                          exit={{ opacity: 0, scale: 0.5 }}
                          transition={{ duration: 0.6 }}
                          style={{
                            background: `radial-gradient(circle, ${toy.themeColor} 0%, rgba(212, 175, 55, 0.4) 40%, transparent 70%)`,
                          }}
                        />
                      )}
                    </AnimatePresence>

                    {/* TOP DOME SHELL (Opens Upward) */}
                    <motion.div
                      className="capsule-shell shell-top"
                      animate={
                        isOpen
                          ? { y: -65, rotateX: 30, scale: 0.92, opacity: 0.88 }
                          : { y: 0, rotateX: 0, scale: 1, opacity: 1 }
                      }
                      transition={{ type: 'spring', stiffness: 180, damping: 20 }}
                    >
                      <div className="shell-metallic-finish" />
                      <div className="shell-engraved-filigree" />
                      <div className="shell-gem-pinnacle" style={{ background: toy.themeColor }} />
                    </motion.div>

                    {/* ART TOY FIGURINE REVEALED IN CORE */}
                    <motion.div
                      className="capsule-toy-core"
                      animate={
                        isOpen
                          ? { opacity: 1, scale: 1, y: -10, rotateY: 0 }
                          : { opacity: 0.15, scale: 0.75, y: 10, rotateY: -15 }
                      }
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                    >
                      <div className="toy-image-wrapper">
                        <img
                          src={toy.image}
                          alt={toy.title}
                          className="toy-img-display"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = toy.fallbackImage;
                          }}
                        />
                        {/* Shimmer overlay */}
                        <div className="toy-specular-sweep" />
                      </div>
                    </motion.div>

                    {/* BOTTOM DOME SHELL (Settles Downward) */}
                    <motion.div
                      className="capsule-shell shell-bottom"
                      animate={
                        isOpen
                          ? { y: 28, rotateX: -20, scale: 0.92, opacity: 0.88 }
                          : { y: 0, rotateX: 0, scale: 1, opacity: 1 }
                      }
                      transition={{ type: 'spring', stiffness: 180, damping: 20 }}
                    >
                      <div className="shell-metallic-finish bottom-finish" />
                      <div className="shell-engraved-filigree" />

                      {/* Center Medallion Lock Button */}
                      <button
                        className="shell-lock-medallion"
                        style={{ borderColor: toy.themeColor }}
                        title={isOpen ? 'Click to Seal Vault' : 'Click to Unbox Vault'}
                      >
                        {isOpen ? (
                          <Unlock className="w-4 h-4 text-emerald-300" />
                        ) : (
                          <Lock className="w-4 h-4 text-amber-300 animate-pulse" />
                        )}
                      </button>
                    </motion.div>

                    {/* Sealed State Callout Prompt */}
                    {!isOpen && (
                      <div className="capsule-tap-prompt">
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                        <span>TAP TO UNBOX</span>
                      </div>
                    )}
                  </div>

                  {/* ========================================================
                      COLLECTOR PLINTH & REVEALED SPECS CARD
                      ======================================================== */}
                  <div className="pod-details-plinth">
                    <div className="toy-edition-line">
                      <Award className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                      <span className="edition-text">{toy.edition}</span>
                    </div>

                    <h3 className="toy-title-text" title={toy.title}>
                      {toy.title}
                    </h3>

                    <p className="toy-finish-sub">{toy.finish}</p>

                    {/* Specs Pills */}
                    <div className="toy-specs-pill">
                      <span>{toy.specs}</span>
                    </div>

                    {/* Pricing & Guarantee */}
                    <div className="toy-pricing-row">
                      <div className="pricing-left">
                        <span className="vault-price-curr">₹{toy.price.toLocaleString('en-IN')}</span>
                        <span className="vault-price-orig">₹{toy.originalPrice.toLocaleString('en-IN')}</span>
                      </div>
                      <span className="vault-drop-rate">{toy.dropRate}</span>
                    </div>

                    {/* Action Buttons */}
                    <div className="pod-actions-row">
                      <button
                        className={`btn-vault-add-bag ${isAdded ? 'added' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAddToCart(toy);
                        }}
                      >
                        {isAdded ? (
                          <>
                            <Check className="w-4 h-4 text-emerald-300" />
                            <span>Vault Added!</span>
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="w-4 h-4" />
                            <span>Add to Bag</span>
                          </>
                        )}
                      </button>

                      <button
                        className="btn-vault-inspect-3d"
                        onClick={(e) => {
                          e.stopPropagation();
                          sounds.playPop(550);
                          setInspectProduct({
                            id: toy.id,
                            title: toy.title,
                            category: 'Art Toy Collectibles',
                            price: toy.price,
                            originalPrice: toy.originalPrice,
                            image: toy.image,
                            badge: toy.rarity,
                            specs: toy.specs,
                            description: toy.description,
                            type: 'toy',
                          });
                        }}
                        title="360° 3D Inspector"
                      >
                        <Eye className="w-4 h-4 text-amber-200" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ========================================================
            VAULT BOTTOM TRUST & AUTHENTICITY BADGES
            ======================================================== */}
        <div className="vault-trust-footer">
          <div className="vault-trust-item">
            <Shield className="w-4 h-4 text-amber-400" />
            <span>Guaranteed Authentic Lumina Seal</span>
          </div>
          <div className="vault-trust-sep">•</div>
          <div className="vault-trust-item">
            <Award className="w-4 h-4 text-amber-400" />
            <span>Numbered Physical Certificate of Rarity</span>
          </div>
          <div className="vault-trust-sep">•</div>
          <div className="vault-trust-item">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>Museum Archival Gift Trunk Packaging</span>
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
