'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { sounds } from '@/lib/audio';
import { getProductById, ALL_PRODUCTS } from '@/lib/products-data';
import {
  isPhotoCustomizableProduct,
  isClockItem,
  compressImageToDataUrl,
} from '@/lib/photo-utils';
import { ClockPhotoDialPreview } from '@/components/ClockPhotoDialPreview';
import {
  FrameCustomStudioPanel,
  CustomTextLayer,
  FrameCollagePhoto,
  CollageLayoutMode,
} from '@/components/FrameCustomStudioPanel';
import {
  Star,
  Heart,
  ShoppingBag,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Upload,
  Maximize2,
  X,
  Sliders,
  Type,
  Move,
  Home,
  Check,
  Shield,
  Sparkles,
  Layers,
  Palette,
  Maximize,
  Gift,
  Crown,
  ArrowRight,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const {
    addToCart,
    toggleWishlist,
    isWishlisted,
    openCart,
    coins,
    customPhoto,
    photoZoom,
    photoPan,
    uploadGlobalPhotoFile,
    setGlobalCustomPhoto,
    setPhotoZoom,
    setPhotoPan,
    resetPhotoTransform,
  } = useCart();

  const productId = Array.isArray(params?.id) ? params.id[0] : (params?.id as string);
  const product = getProductById(productId) || ALL_PRODUCTS[0];

  const FRAME_CATEGORIES = new Set([
    'acrylic-photos',
    'aluminium-framed-acrylic',
    'backlit-frames',
    'canvas-prints',
    'frames',
  ]);
  const isClockProduct = isClockItem(product.category, product.title);
  const isFrameProduct = FRAME_CATEGORIES.has(product.category) && !isClockProduct;
  const canUploadPhoto = isPhotoCustomizableProduct(product.category, product.title);

  // Types
  type FrameFinish = 'gold' | 'oak' | 'obsidian' | 'rosegold';
  type MatStyle = 'classic' | 'slim' | 'none';
  type FrameSize = 'petite' | 'classic' | 'imperial';

  interface UnitCustomConfig {
    frameFinish: FrameFinish;
    matStyle: MatStyle;
    frameSize: FrameSize;
    customText: string;
    textPos: { x: number; y: number };
    textSize: number;
    unitPhoto: string | null;
    unitPhotoZoom: number;
    unitPhotoPan: { x: number; y: number };
    collagePhotos: FrameCollagePhoto[];
    collageLayout: CollageLayoutMode;
    collageGap: number;
    textLayers: CustomTextLayer[];
  }

  const createDefaultUnitConfig = (): UnitCustomConfig => ({
    frameFinish: 'gold',
    matStyle: 'none',
    frameSize: 'classic',
    customText: isFrameProduct ? 'Deepak & Priya • Lumina 2026' : '',
    textPos: { x: 50, y: 82 },
    textSize: 14,
    unitPhoto: null,
    unitPhotoZoom: 1,
    unitPhotoPan: { x: 0, y: 0 },
    collagePhotos: [],
    collageLayout: 'grid',
    collageGap: 4,
    textLayers: [],
  });

  // State
  const [isAdded, setIsAdded] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [activeUnitIndex, setActiveUnitIndex] = useState(0);
  const [unitConfigs, setUnitConfigs] = useState<UnitCustomConfig[]>(() => [
    createDefaultUnitConfig(),
  ]);
  const [isPanningPhoto, setIsPanningPhoto] = useState(false);

  // Active unit helper & updaters so every control edits the selected Frame/Item #i
  const safeUnitIdx = Math.min(activeUnitIndex, Math.max(0, quantity - 1));
  const activeUnit = unitConfigs[safeUnitIdx] || createDefaultUnitConfig();

  const updateActiveUnit = (
    updater:
      | Partial<UnitCustomConfig>
      | ((prev: UnitCustomConfig) => UnitCustomConfig)
  ) => {
    setUnitConfigs((prev) => {
      const next = [...prev];
      while (next.length <= safeUnitIdx) {
        next.push(createDefaultUnitConfig());
      }
      const cur = next[safeUnitIdx];
      next[safeUnitIdx] =
        typeof updater === 'function' ? updater(cur) : { ...cur, ...updater };
      return next;
    });
  };

  const handleQuantityChange = (nextQty: number) => {
    const clamped = Math.max(1, nextQty);
    setQuantity(clamped);
    setUnitConfigs((prev) => {
      const next = [...prev];
      while (next.length < clamped) {
        next.push(createDefaultUnitConfig());
      }
      return next;
    });
    if (activeUnitIndex >= clamped) {
      setActiveUnitIndex(clamped - 1);
    }
  };

  const copyFirstToAllUnits = () => {
    sounds.playPop(540);
    setUnitConfigs((prev) => {
      const first = prev[0] || createDefaultUnitConfig();
      return prev.map((_, i) =>
        i === 0
          ? first
          : {
              ...first,
              collagePhotos: first.collagePhotos.map((p) => ({ ...p })),
              textLayers: first.textLayers.map((l) => ({ ...l })),
              textPos: { ...first.textPos },
              unitPhotoPan: { ...first.unitPhotoPan },
            }
      );
    });
  };

  const frameFinish = activeUnit.frameFinish;
  const setFrameFinish = (v: FrameFinish) => updateActiveUnit({ frameFinish: v });

  const matStyle = activeUnit.matStyle;
  const setMatStyle = (v: MatStyle) => updateActiveUnit({ matStyle: v });

  const frameSize = activeUnit.frameSize;
  const setFrameSize = (v: FrameSize) => updateActiveUnit({ frameSize: v });

  // Photo Frame Full Customize Studio State (Scoped to Active Unit)
  const [framePanelTab, setFramePanelTab] = useState<'fit' | 'studio'>('fit');
  const collagePhotos = activeUnit.collagePhotos;
  const setCollagePhotos: React.Dispatch<React.SetStateAction<FrameCollagePhoto[]>> = (
    action
  ) =>
    updateActiveUnit((cur) => ({
      ...cur,
      collagePhotos:
        typeof action === 'function' ? action(cur.collagePhotos) : action,
    }));

  const collageLayout = activeUnit.collageLayout;
  const setCollageLayout = (v: CollageLayoutMode) =>
    updateActiveUnit({ collageLayout: v });

  const collageGap = activeUnit.collageGap;
  const setCollageGap = (v: number) => updateActiveUnit({ collageGap: v });

  const textLayers = activeUnit.textLayers;
  const setTextLayers: React.Dispatch<React.SetStateAction<CustomTextLayer[]>> = (
    action
  ) =>
    updateActiveUnit((cur) => ({
      ...cur,
      textLayers: typeof action === 'function' ? action(cur.textLayers) : action,
    }));

  const [draggingLayerId, setDraggingLayerId] = useState<string | null>(null);
  const layerDragRef = useRef({ id: '', startX: 0, startY: 0, origX: 50, origY: 50 });

  // Active unit photo resolution:
  // Uses unit's own photo if uploaded for this specific unit; otherwise falls back to global customPhoto!
  const effectiveCustomPhoto = activeUnit.unitPhoto ?? customPhoto;
  const effectiveZoom = activeUnit.unitPhoto ? activeUnit.unitPhotoZoom : photoZoom;
  const effectivePan = activeUnit.unitPhoto ? activeUnit.unitPhotoPan : photoPan;

  // URL scroll helper for inspection & deep links
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const s = new URLSearchParams(window.location.search).get('scroll');
      if (s) {
        setTimeout(() => window.scrollTo(0, parseInt(s, 10)), 100);
      }
    }
  }, []);

  // Draggable Text on Frame (scoped to active unit)
  const customText = activeUnit.customText;
  const setCustomText = (v: string) => updateActiveUnit({ customText: v });

  const textPos = activeUnit.textPos;
  const setTextPos = (v: { x: number; y: number }) =>
    updateActiveUnit({ textPos: v });

  const textSize = activeUnit.textSize;
  const setTextSize = (action: number | ((s: number) => number)) =>
    updateActiveUnit((cur) => ({
      ...cur,
      textSize: typeof action === 'function' ? action(cur.textSize) : action,
    }));

  const [isDragging, setIsDragging] = useState(false);
  const [showTextTools, setShowTextTools] = useState(false);

  const wishlisted = isWishlisted(product.id);

  // Size Options & Prices (ONLY used for Photo Frame products)
  const sizeOptions: Record<FrameSize, { label: string; dimensions: string; extraPrice: number }> = {
    petite: { label: 'Petite Desk', dimensions: '8" × 10" (20 × 25 cm)', extraPrice: 0 },
    classic: { label: 'Studio Classic', dimensions: '12" × 16" (30 × 40 cm)', extraPrice: 600 },
    imperial: { label: 'Imperial Estate', dimensions: '18" × 24" (45 × 60 cm)', extraPrice: 1400 },
  };

  const extraSizePrice = isFrameProduct ? sizeOptions[frameSize].extraPrice : 0;
  const currentPrice = product.price + extraSizePrice;
  const currentOriginalPrice = product.originalPrice + extraSizePrice;
  const discountPercent = Math.round(
    ((currentOriginalPrice - currentPrice) / currentOriginalPrice) * 100
  );

  // Total across all quantity units (each unit can have its own Frame Size)
  const totalMultiUnitPrice = unitConfigs
    .slice(0, quantity)
    .reduce(
      (sum, cfg) =>
        sum + product.price + (isFrameProduct ? sizeOptions[cfg.frameSize].extraPrice : 0),
      0
    );

  // Frame styles
  const frameStyles: Record<
    FrameFinish,
    { name: string; border: string; corner: string; label: string; thumbColor: string }
  > = {
    gold: {
      name: '24K Royal Gold',
      border:
        'linear-gradient(135deg, #c59b27 0%, #fae29c 25%, #d4af37 50%, #996515 75%, #e6ca65 100%)',
      corner: '#e0be67',
      label: '24K Electroplated Gold Leaf with 45° Miters',
      thumbColor: '#d4af37',
    },
    oak: {
      name: 'Scandinavian Oak',
      border:
        'linear-gradient(135deg, #b08d57 0%, #ecd3a5 30%, #a27c44 65%, #c8a674 100%)',
      corner: '#d2b48c',
      label: 'FSC Solid Nordic White Oak Timber',
      thumbColor: '#b08d57',
    },
    obsidian: {
      name: 'Obsidian Noir',
      border:
        'linear-gradient(135deg, #1f1f23 0%, #3a3a42 40%, #151518 70%, #2e2e36 100%)',
      corner: '#b48c36',
      label: 'Piano Gloss Obsidian Black with 24K Gold Fillet',
      thumbColor: '#222226',
    },
    rosegold: {
      name: '18K Rose Gold',
      border:
        'linear-gradient(135deg, #b76e79 0%, #fbd5d5 35%, #b76e79 70%, #914e58 100%)',
      corner: '#e8b4b8',
      label: 'Warm Blush Champagne Rose Gold Finish',
      thumbColor: '#b76e79',
    },
  };

  const matPaddings: Record<MatStyle, string> = {
    classic: '38px',
    slim: '18px',
    none: '0px',
  };

  // Dragging handlers for text on frame
  const dragStartRef = useRef({ startX: 0, startY: 0, origPosX: 50, origPosY: 82 });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
    dragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origPosX: textPos.x,
      origPosY: textPos.y,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch { }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const parent = e.currentTarget.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const deltaX = e.clientX - dragStartRef.current.startX;
    const deltaY = e.clientY - dragStartRef.current.startY;

    const percentX = (deltaX / rect.width) * 100;
    const percentY = (deltaY / rect.height) * 100;

    let nextX = Math.round(dragStartRef.current.origPosX + percentX);
    let nextY = Math.round(dragStartRef.current.origPosY + percentY);

    nextX = Math.max(12, Math.min(88, nextX));
    nextY = Math.max(8, Math.min(92, nextY));

    setTextPos({ x: nextX, y: nextY });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging) {
      setIsDragging(false);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch { }
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (quantity > 1) {
        const compressed = await compressImageToDataUrl(file);
        updateActiveUnit({
          unitPhoto: compressed,
          unitPhotoZoom: 1,
          unitPhotoPan: { x: 0, y: 0 },
        });
        setGlobalCustomPhoto(compressed);
      } else {
        await uploadGlobalPhotoFile(file);
        updateActiveUnit({ unitPhoto: null });
      }
      sounds.playPop(560);
      e.target.value = '';
    }
  };

  const adjustEffectiveZoom = (deltaOrVal: number, isAbsolute = false) => {
    if (activeUnit.unitPhoto) {
      updateActiveUnit((cur) => {
        const next = isAbsolute ? deltaOrVal : cur.unitPhotoZoom + deltaOrVal;
        return {
          ...cur,
          unitPhotoZoom: Math.max(0.5, Math.min(2.5, Number(next.toFixed(2)))),
        };
      });
    } else {
      setPhotoZoom((z) => {
        const next = isAbsolute ? deltaOrVal : z + deltaOrVal;
        return Math.max(0.5, Math.min(2.5, Number(next.toFixed(2))));
      });
    }
  };

  const setEffectivePan = (pan: { x: number; y: number }) => {
    if (activeUnit.unitPhoto) {
      updateActiveUnit({ unitPhotoPan: pan });
    } else {
      setPhotoPan(pan);
    }
  };

  const resetEffectiveTransform = () => {
    if (activeUnit.unitPhoto) {
      updateActiveUnit({ unitPhotoZoom: 1, unitPhotoPan: { x: 0, y: 0 } });
    } else {
      resetPhotoTransform();
    }
  };

  // Drag-to-reposition (pan) uploaded photo inside frame or clock dial
  const photoDragRef = useRef({ startX: 0, startY: 0, origPanX: 0, origPanY: 0 });

  const handlePhotoPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!effectiveCustomPhoto) return;
    e.preventDefault();
    e.stopPropagation();
    setIsPanningPhoto(true);
    photoDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origPanX: effectivePan.x,
      origPanY: effectivePan.y,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  };

  const handlePhotoPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanningPhoto) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dx = ((e.clientX - photoDragRef.current.startX) / rect.width) * 100;
    const dy = ((e.clientY - photoDragRef.current.startY) / rect.height) * 100;
    const nextX = Math.max(-45, Math.min(45, Math.round(photoDragRef.current.origPanX + dx)));
    const nextY = Math.max(-45, Math.min(45, Math.round(photoDragRef.current.origPanY + dy)));
    setEffectivePan({ x: nextX, y: nextY });
  };

  const handlePhotoPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPanningPhoto) {
      setIsPanningPhoto(false);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}
    }
  };

  // Recommended Products for Bottom Section (Same Collection + Framed Wall Art)
  const relatedFrames = ALL_PRODUCTS.filter(
    (p) => p.category === product.category && p.id !== product.id
  ).slice(0, 4);

  const relatedHampers = ALL_PRODUCTS.filter(
    (p) => p.category === 'aluminium-framed-acrylic' && p.id !== product.id
  ).slice(0, 4);

  const handleQuickAdd = (recProduct: (typeof ALL_PRODUCTS)[0], e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    sounds.playPop(520);
    addToCart({
      id: recProduct.id,
      title: recProduct.title,
      category: recProduct.categoryName,
      variant: 'Standard Atelier Edition',
      price: recProduct.price,
      image: recProduct.image,
    });
  };

  const handleAddToCart = async (openDrawer = false) => {
    sounds.playPop(520);
    setIsAdded(true);

    const unitsToAdd = unitConfigs.slice(0, quantity);
    const batchStamp = Date.now();

    unitsToAdd.forEach((cfg, idx) => {
      const unitPhoto = cfg.unitPhoto ?? customPhoto;
      const unitPrice =
        product.price + (isFrameProduct ? sizeOptions[cfg.frameSize].extraPrice : 0);
      const extraLayerSummary = cfg.textLayers.length
        ? ` • ${cfg.textLayers.map((l) => l.text).join(' | ')}`
        : '';
      const collageSummary =
        cfg.collagePhotos.length > 0
          ? ` • ${cfg.collagePhotos.length} Custom Photos Collage`
          : '';
      const unitTag = quantity > 1 ? `[Item #${idx + 1}/${quantity}] ` : '';

      const variantLabel = isFrameProduct
        ? `${unitTag}${sizeOptions[cfg.frameSize].label} (${sizeOptions[cfg.frameSize].dimensions}) • ${
            frameStyles[cfg.frameFinish].name
          }${collageSummary || (unitPhoto ? ' • Custom Photo Fitted' : '')}${
            cfg.customText.trim() ? ` • Inscription: "${cfg.customText}"` : ''
          }${extraLayerSummary}`
        : `${unitTag}Standard Atelier Edition${unitPhoto ? ' • Custom Photo Uploaded' : ''}${
            cfg.customText.trim() ? ` • Name: "${cfg.customText}"` : ''
          }`;

      addToCart({
        id:
          quantity > 1
            ? `${product.id}-u${idx + 1}-${cfg.frameSize}-${cfg.frameFinish}-${batchStamp}`
            : isFrameProduct
            ? `${product.id}-${cfg.frameSize}-${cfg.frameFinish}${
                cfg.collagePhotos.length ? `-c${cfg.collagePhotos.length}` : ''
              }`
            : product.id,
        title: quantity > 1 ? `${product.title} (#${idx + 1})` : product.title,
        category: product.categoryName,
        variant: variantLabel,
        price: unitPrice,
        image: cfg.collagePhotos[0]?.src || unitPhoto || product.image,
        quantity: 1,
      });
    });

    try {
      const confetti = (await import('canvas-confetti')).default;
      confetti({
        particleCount: 35,
        spread: 55,
        origin: { y: 0.7 },
        colors: ['#b48c36', '#e0be67', '#ffffff'],
      });
    } catch { }

    if (openDrawer) {
      setTimeout(() => openCart(), 300);
    } else {
      setTimeout(() => setIsAdded(false), 2000);
    }
  };

  return (
    <div className="pdp-simple-container">
      {/* 1. Clean Breadcrumb matching mockup */}
      <div className="pdp-simple-breadcrumb">
        <Link href="/" className="crumb-link">
          <Home className="w-3.5 h-3.5" />
          <span>Home</span>
        </Link>
        <ChevronRight className="w-3 h-3 text-stone-400" />
        <Link href={`/shop?category=${product.category}`} className="crumb-link">
          {product.categoryName || 'Photo Frames'}
        </Link>
        <ChevronRight className="w-3 h-3 text-stone-400" />
        <span className="crumb-curr">{product.title}</span>
      </div>

      {/* 2. Top Header Row: Title & Specs on Left (Above Photo), Price & Rating on Right (Above Card) */}
      <div className="pdp-simple-header-row">
        <div className="pdp-header-left">
          <h1 className="pdp-simple-title">{product.title}</h1>
          <p className="pdp-simple-subtitle">
            {product.specs || '24K Brushed Gold Moulding • Dual Optical Glass • 12" × 16"'}
          </p>
        </div>

        <div className="pdp-header-right">
          <div className="pdp-price-rating-wrapper">
            <div className="pdp-simple-price-row">
              <span className="price-current">₹{currentPrice.toLocaleString('en-IN')}</span>
              <span className="price-original">₹{currentOriginalPrice.toLocaleString('en-IN')}</span>
              {discountPercent > 0 && (
                <span className="price-discount">Save {discountPercent}%</span>
              )}
            </div>

            <div className="pdp-simple-rating">
              <div className="stars">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <span style={{ fontWeight: 800 }}>5.0</span>
              <span style={{ color: '#78716c' }}>(184 reviews)</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Main 2-Column Showcase (Photo & Card Perfectly Level / Barabar) */}
      <div className="pdp-simple-hero-grid">

        {/* ========================================================================= */}
        {/* LEFT COLUMN: STAGE CARD + THUMBNAILS                                      */}
        {/* ========================================================================= */}
        <div className="pdp-simple-stage-col">

          {/* Clean Cardless Showcase (Only Frame for Photo Frames, Only Product Image for All Others) */}
          <div className="pdp-simple-stage-card">
            {/* Floating Bestseller Badge */}
            <div className="pdp-simple-bestseller-badge">
              <Crown className="w-3.5 h-3.5 text-amber-700" />
              <span>Bestseller</span>
            </div>

            {/* Floating Heart / Wishlist Button */}
            <button
              className="pdp-simple-heart-btn"
              onClick={() => {
                sounds.playPop(480);
                toggleWishlist(product.id);
              }}
              title="Add to Wishlist"
            >
              <Heart
                className={`w-4 h-4 ${wishlisted ? 'fill-rose-500 text-rose-500' : 'text-stone-700'
                  }`}
              />
            </button>

            {/* Stage Canvas: Only Frame OR Only Product Image (No Outer Room Card!) */}
            {isFrameProduct ? (
              <div className="pdp-v2-room-canvas">
                {/* Physical 3D Frame (ONLY for Photo Frame products) */}
                <div className={`pdp-v2-physical-frame frame-size-${frameSize}`}>
                  <div
                    className="frame-moulding-outer"
                    style={{
                      position: 'relative',
                      background: frameStyles[frameFinish].border,
                      boxShadow:
                        '0 32px 64px -12px rgba(0, 0, 0, 0.65), 0 14px 28px rgba(0, 0, 0, 0.4), inset 0 2px 4px rgba(255, 255, 255, 0.45), inset 0 -3px 6px rgba(0, 0, 0, 0.55)',
                    }}
                  >
                    <div className="frame-inner-fillet">
                      <div
                        className="frame-passepartout-mat"
                        style={{
                          padding: matPaddings[matStyle],
                          background:
                            'radial-gradient(circle at 50% 30%, #fdfbf7 0%, #f4eee2 100%)',
                        }}
                      >
                        <div
                          className="frame-bevel-cut-window"
                          onPointerDown={collagePhotos.length <= 1 ? handlePhotoPointerDown : undefined}
                          onPointerMove={collagePhotos.length <= 1 ? handlePhotoPointerMove : undefined}
                          onPointerUp={collagePhotos.length <= 1 ? handlePhotoPointerUp : undefined}
                          onPointerCancel={collagePhotos.length <= 1 ? handlePhotoPointerUp : undefined}
                          style={{
                            cursor:
                              collagePhotos.length <= 1 && (effectiveCustomPhoto || collagePhotos.length === 1)
                                ? isPanningPhoto
                                  ? 'grabbing'
                                  : 'grab'
                                : 'default',
                            touchAction:
                              collagePhotos.length <= 1 && effectiveCustomPhoto ? 'none' : 'auto',
                            background: collageLayout === 'polaroid' ? '#faf8f5' : undefined,
                          }}
                          title={
                            effectiveCustomPhoto && collagePhotos.length <= 1
                              ? 'Drag photo to adjust position'
                              : undefined
                          }
                        >
                          {collagePhotos.length >= 2 ? (
                            <div
                              style={{
                                width: '100%',
                                height: '100%',
                                display: 'grid',
                                gridTemplateColumns:
                                  collagePhotos.length <= 4
                                    ? 'repeat(2, 1fr)'
                                    : collagePhotos.length <= 9
                                    ? 'repeat(3, 1fr)'
                                    : 'repeat(4, 1fr)',
                                gap: `${collageGap}px`,
                                padding: `${collageGap}px`,
                                boxSizing: 'border-box',
                                background: collageLayout === 'polaroid' ? '#fdfbf7' : '#ffffff',
                              }}
                            >
                              {collagePhotos.map((cPhoto, cIdx) => {
                                const isMosaicSpan =
                                  collageLayout === 'mosaic' &&
                                  cIdx === 0 &&
                                  collagePhotos.length % 2 === 1;
                                return (
                                  <div
                                    key={cPhoto.id}
                                    style={{
                                      position: 'relative',
                                      overflow: 'hidden',
                                      gridColumn: isMosaicSpan ? 'span 2' : undefined,
                                      borderRadius: collageLayout === 'polaroid' ? 6 : 2,
                                      padding: collageLayout === 'polaroid' ? '4px 4px 10px' : 0,
                                      background: '#ffffff',
                                      boxShadow:
                                        collageLayout === 'polaroid'
                                          ? '0 3px 10px rgba(0,0,0,0.16)'
                                          : undefined,
                                      transform:
                                        collageLayout === 'polaroid'
                                          ? `rotate(${cIdx % 2 === 0 ? -1.5 : 1.5}deg)`
                                          : undefined,
                                    }}
                                  >
                                    <img
                                      src={cPhoto.src}
                                      alt={`Collage Photo ${cIdx + 1}`}
                                      draggable={false}
                                      style={{
                                        width: '100%',
                                        height: '100%',
                                        objectFit: 'cover',
                                        display: 'block',
                                        transform: `scale(${cPhoto.zoom})`,
                                        transition: 'transform 0.15s ease-out',
                                      }}
                                    />
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <img
                              src={collagePhotos[0]?.src || effectiveCustomPhoto || product.image}
                              alt="Your Framed Artwork"
                              className="frame-photo-print"
                              draggable={false}
                              style={
                                collagePhotos[0]
                                  ? {
                                      transform: `translate(${effectivePan.x}%, ${effectivePan.y}%) scale(${collagePhotos[0].zoom * effectiveZoom})`,
                                      transition: isPanningPhoto ? 'none' : 'transform 0.14s ease-out',
                                    }
                                  : effectiveCustomPhoto
                                  ? {
                                      transform: `translate(${effectivePan.x}%, ${effectivePan.y}%) scale(${effectiveZoom})`,
                                      transition: isPanningPhoto ? 'none' : 'transform 0.14s ease-out',
                                    }
                                  : undefined
                              }
                            />
                          )}
                          <div className="frame-glass-glare" />
                        </div>
                      </div>
                    </div>

                    {/* Draggable Structured Custom Text Layers (Name, DOB, Note & Unlimited Extras) */}
                    {textLayers.map((layer) => (
                      <div
                        key={layer.id}
                        className={`pdp-draggable-text-box ${draggingLayerId === layer.id ? 'is-dragging' : ''}`}
                        onPointerDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setDraggingLayerId(layer.id);
                          layerDragRef.current = {
                            id: layer.id,
                            startX: e.clientX,
                            startY: e.clientY,
                            origX: layer.x,
                            origY: layer.y,
                          };
                          try {
                            e.currentTarget.setPointerCapture(e.pointerId);
                          } catch {}
                        }}
                        onPointerMove={(e) => {
                          if (draggingLayerId !== layer.id) return;
                          const parent = e.currentTarget.parentElement;
                          if (!parent) return;
                          const rect = parent.getBoundingClientRect();
                          if (!rect.width || !rect.height) return;
                          const dx = ((e.clientX - layerDragRef.current.startX) / rect.width) * 100;
                          const dy = ((e.clientY - layerDragRef.current.startY) / rect.height) * 100;
                          const nx = Math.max(12, Math.min(88, Math.round(layerDragRef.current.origX + dx)));
                          const ny = Math.max(8, Math.min(92, Math.round(layerDragRef.current.origY + dy)));
                          setTextLayers((prev) =>
                            prev.map((it) => (it.id === layer.id ? { ...it, x: nx, y: ny } : it))
                          );
                        }}
                        onPointerUp={(e) => {
                          if (draggingLayerId === layer.id) {
                            setDraggingLayerId(null);
                            try {
                              e.currentTarget.releasePointerCapture(e.pointerId);
                            } catch {}
                          }
                        }}
                        onPointerCancel={() => setDraggingLayerId(null)}
                        style={{ left: `${layer.x}%`, top: `${layer.y}%` }}
                        title="Drag anywhere inside the frame"
                      >
                        <div
                          className={`pdp-text-inner style-${layer.styleType} font-serif`}
                          style={{
                            fontSize: `${layer.fontSize}px`,
                            padding: `${Math.max(4, Math.round(layer.fontSize * 0.35))}px ${Math.max(8, Math.round(layer.fontSize * 0.85))}px`,
                          }}
                        >
                          <span className="pdp-text-grip">⋮⋮</span>
                          <span className="pdp-text-label">{layer.text}</span>
                        </div>
                      </div>
                    ))}

                    {/* Live Draggable & Resizable Text on Frame */}
                    {customText.trim() && (
                      <div
                        className={`pdp-draggable-text-box ${isDragging ? 'is-dragging' : ''}`}
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerCancel={handlePointerUp}
                        style={{
                          left: `${textPos.x}%`,
                          top: `${textPos.y}%`,
                        }}
                        title="Drag text anywhere inside the frame"
                      >
                        <div
                          className="pdp-text-inner style-plate font-serif color-gold"
                          style={{
                            fontSize: `${textSize}px`,
                            padding: `${Math.max(4, Math.round(textSize * 0.35))}px ${Math.max(8, Math.round(textSize * 0.85))}px`,
                          }}
                        >
                          <span className="pdp-text-grip">⋮⋮</span>
                          <span className="pdp-text-label">{customText}</span>
                        </div>

                        <div className="pdp-drag-hint">
                          <span>{isDragging ? 'Dragging...' : '✦ Drag anywhere on frame'}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              /* Clean Product Image Stage (No Outer Card, Only Product Image) */
              <div className="pdp-v2-room-canvas pdp-clean-product-stage">

                {isClockProduct && effectiveCustomPhoto ? (
                  <div style={{ position: 'relative', zIndex: 2, width: '100%', height: '100%' }}>
                    <ClockPhotoDialPreview
                      titleOrId={`${product.id} ${product.title}`}
                      photoSrc={effectiveCustomPhoto}
                      zoom={effectiveZoom}
                      pan={effectivePan}
                      onPointerDown={handlePhotoPointerDown}
                      onPointerMove={handlePhotoPointerMove}
                      onPointerUp={handlePhotoPointerUp}
                      isDragging={isPanningPhoto}
                    />
                  </div>
                ) : (
                  <div
                    onPointerDown={handlePhotoPointerDown}
                    onPointerMove={handlePhotoPointerMove}
                    onPointerUp={handlePhotoPointerUp}
                    onPointerCancel={handlePhotoPointerUp}
                    style={{
                      position: 'relative',
                      zIndex: 2,
                      width: '100%',
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      cursor: effectiveCustomPhoto ? (isPanningPhoto ? 'grabbing' : 'grab') : 'default',
                      touchAction: effectiveCustomPhoto ? 'none' : 'auto',
                    }}
                  >
                    <img
                      src={effectiveCustomPhoto && canUploadPhoto ? effectiveCustomPhoto : product.image}
                      alt={product.title}
                      className="pdp-clean-product-img"
                      draggable={false}
                      style={
                        effectiveCustomPhoto && canUploadPhoto
                          ? {
                              transform: `translate(${effectivePan.x}%, ${effectivePan.y}%) scale(${effectiveZoom})`,
                              transition: isPanningPhoto ? 'none' : 'transform 0.14s ease-out',
                            }
                          : undefined
                      }
                    />
                  </div>
                )}

                {customText.trim() && (
                  <div
                    className={`pdp-draggable-text-box ${isDragging ? 'is-dragging' : ''}`}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    style={{
                      left: `${textPos.x}%`,
                      top: `${textPos.y}%`,
                    }}
                    title="Drag text anywhere"
                  >
                    <div
                      className="pdp-text-inner style-plate font-serif color-gold"
                      style={{
                        fontSize: `${textSize}px`,
                        padding: `${Math.max(4, Math.round(textSize * 0.35))}px ${Math.max(8, Math.round(textSize * 0.85))}px`,
                      }}
                    >
                      <span className="pdp-text-grip">⋮⋮</span>
                      <span className="pdp-text-label">{customText}</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

        </div>

        {/* ========================================================================= */}
        {/* RIGHT COLUMN: "CUSTOMIZE YOUR FRAME" CARD (LEVEL WITH PHOTO STAGE)       */}
        {/* ========================================================================= */}
        <div className="pdp-simple-details">

          {/* Customization Card */}
          <div className="pdp-simple-card">
            <div
              className="pdp-simple-card-head"
              style={{ justifyContent: 'space-between', width: '100%' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles className="w-4 h-4 text-amber-600" />
                <span>{isFrameProduct ? 'Customize Your Frame' : 'Personalize Your Product'}</span>
              </div>
              {quantity > 1 && (
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    padding: '3px 9px',
                    borderRadius: 999,
                    background: '#fef3c7',
                    border: '1px solid #f59e0b',
                    color: '#92400e',
                  }}
                >
                  Editing {isFrameProduct ? 'Frame' : 'Item'} #{safeUnitIdx + 1} of {quantity}
                </span>
              )}
            </div>

            {/* Frame Mode Switcher Tabs: Frame & Fit vs Full Customize (Multi-Photo + DOB + Name) */}
            {isFrameProduct && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 6,
                  padding: 4,
                  borderRadius: 10,
                  background: '#f5f0e6',
                  border: '1px solid rgba(180, 140, 54, 0.22)',
                  marginBottom: 14,
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    sounds.playPop(480);
                    setFramePanelTab('fit');
                  }}
                  style={{
                    padding: '7px 10px',
                    borderRadius: 8,
                    border: 'none',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                    background: framePanelTab === 'fit' ? '#ffffff' : 'transparent',
                    color: framePanelTab === 'fit' ? '#92400e' : '#78716c',
                    boxShadow: framePanelTab === 'fit' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
                  }}
                >
                  Frame & Fit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sounds.playPop(520);
                    setFramePanelTab('studio');
                    if (customText === 'Deepak & Priya • Lumina 2026') {
                      setCustomText('');
                    }
                  }}
                  style={{
                    padding: '7px 10px',
                    borderRadius: 8,
                    border: 'none',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                    background:
                      framePanelTab === 'studio'
                        ? 'linear-gradient(135deg, #d97706 0%, #b45309 100%)'
                        : 'transparent',
                    color: framePanelTab === 'studio' ? '#ffffff' : '#92400e',
                    boxShadow:
                      framePanelTab === 'studio' ? '0 3px 10px rgba(180, 83, 9, 0.28)' : 'none',
                  }}
                >
                  ✨ Collage, DOB & Name
                </button>
              </div>
            )}

            {/* Full Frame Customize Panel (Multi-Photo + DOB + Name + Anything) */}
            {isFrameProduct && framePanelTab === 'studio' ? (
              <FrameCustomStudioPanel
                key={`studio-unit-${safeUnitIdx}`}
                collagePhotos={collagePhotos}
                setCollagePhotos={setCollagePhotos}
                collageLayout={collageLayout}
                setCollageLayout={setCollageLayout}
                collageGap={collageGap}
                setCollageGap={setCollageGap}
                textLayers={textLayers}
                setTextLayers={setTextLayers}
                onSyncPrimaryPhoto={(url) => {
                  if (quantity > 1) {
                    updateActiveUnit({ unitPhoto: url });
                  } else {
                    setGlobalCustomPhoto(url);
                  }
                }}
              />
            ) : (
              <>

            {/* 1. Frame Finish Selector (ONLY for Photo Frame products) */}
            {isFrameProduct && (
              <div className="pdp-selector-row">
                <div className="pdp-selector-label">
                  <Palette className="w-4 h-4 text-amber-600" />
                  <span>Frame Finish</span>
                </div>
                <select
                  value={frameFinish}
                  onChange={(e) => {
                    sounds.playPop(480);
                    setFrameFinish(e.target.value as FrameFinish);
                  }}
                  className="pdp-selector-select"
                >
                  <option value="gold">🟡 24K Royal Gold</option>
                  <option value="oak">🟤 Scandinavian Oak</option>
                  <option value="obsidian">⚫ Obsidian Noir</option>
                  <option value="rosegold">🌸 18K Rose Gold</option>
                </select>
              </div>
            )}

            {/* 2. Matting Selector (ONLY for Photo Frame products) */}
            {isFrameProduct && (
              <div className="pdp-selector-row">
                <div className="pdp-selector-label">
                  <Sliders className="w-4 h-4 text-amber-600" />
                  <span>Matting</span>
                </div>
                <select
                  value={matStyle}
                  onChange={(e) => {
                    sounds.playPop(480);
                    setMatStyle(e.target.value as MatStyle);
                  }}
                  className="pdp-selector-select"
                >
                  <option value="classic">⬜ Classic Ivory Mat</option>
                  <option value="slim">▫️ Modern Slim Mat</option>
                  <option value="none">⏹ Full Bleed (Frameless)</option>
                </select>
              </div>
            )}

            {/* 3. Size Selector (ONLY for Photo Frame products) */}
            {isFrameProduct && (
              <div className="pdp-selector-row">
                <div className="pdp-selector-label">
                  <Maximize className="w-4 h-4 text-amber-600" />
                  <span>Size</span>
                </div>
                <select
                  value={frameSize}
                  onChange={(e) => {
                    sounds.playPop(480);
                    setFrameSize(e.target.value as FrameSize);
                  }}
                  className="pdp-selector-select"
                >
                  <option value="petite">
                    {sizeOptions.petite.label} • {sizeOptions.petite.dimensions}
                  </option>
                  <option value="classic">
                    {sizeOptions.classic.label} • {sizeOptions.classic.dimensions} (+₹{sizeOptions.classic.extraPrice})
                  </option>
                  <option value="imperial">
                    {sizeOptions.imperial.label} • {sizeOptions.imperial.dimensions} (+₹{sizeOptions.imperial.extraPrice.toLocaleString('en-IN')})
                  </option>
                </select>
              </div>
            )}

            {/* 4. Custom Text on Frame (Interactive & Simple) */}
            <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid rgba(0,0,0,0.06)' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 8,
                }}
              >
                <label
                  style={{
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: '#44403c',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Type className="w-3.5 h-3.5 text-amber-600" />
                  <span>{isFrameProduct ? 'Custom Inscription (Draggable on Frame):' : 'Custom Name / Text (Optional):'}</span>
                </label>
                <span style={{ fontSize: 11, color: '#059669', fontWeight: 700 }}>
                  {isFrameProduct ? '✓ Live on Frame' : '✓ Live Preview'}
                </span>
              </div>

              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input
                  type="text"
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  placeholder="e.g. Deepak & Priya • Lumina 2026"
                  maxLength={48}
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    borderRadius: 8,
                    border: '1.5px solid #e7e5e4',
                    fontSize: 13,
                    fontWeight: 600,
                    outline: 'none',
                  }}
                />
                {customText && (
                  <button
                    type="button"
                    onClick={() => setCustomText('')}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 8,
                      border: '1px solid #e7e5e4',
                      background: '#ffffff',
                      fontSize: 12,
                      cursor: 'pointer',
                    }}
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Text Size Stepper & Slider */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: 8,
                  fontSize: 11.5,
                  color: '#78716c',
                }}
              >
                <span style={{ fontWeight: 700 }}>Text Size:</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    type="button"
                    onClick={() => setTextSize((s) => Math.max(10, s - 2))}
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 4,
                      border: '1px solid #d6d3d1',
                      background: '#ffffff',
                      cursor: 'pointer',
                      fontWeight: 800,
                    }}
                  >
                    -
                  </button>
                  <span style={{ fontFamily: 'monospace', fontWeight: 800, color: '#b45309' }}>
                    {textSize}px
                  </span>
                  <button
                    type="button"
                    onClick={() => setTextSize((s) => Math.min(28, s + 2))}
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 4,
                      border: '1px solid #d6d3d1',
                      background: '#ffffff',
                      cursor: 'pointer',
                      fontWeight: 800,
                    }}
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Global Photo Upload + Zoom In/Out & Drag Adjust Controls */}
              {canUploadPhoto && (
                <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px dashed #e7e5e4' }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <label
                      style={{
                        flex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        padding: '9px 12px',
                        borderRadius: 9,
                        background: effectiveCustomPhoto ? '#fffbeb' : '#fefce8',
                        border: '1.5px dashed #ca8a04',
                        color: '#854d0e',
                        fontSize: 12.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {effectiveCustomPhoto
                          ? quantity > 1
                            ? `✓ Photo Added for #${safeUnitIdx + 1} (Click to Change)`
                            : '✓ Photo Synced to All Products (Click to Change)'
                          : 'Upload Your Photo (Auto-applies to all products)'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        style={{ display: 'none' }}
                      />
                    </label>

                    {effectiveCustomPhoto && (
                      <button
                        type="button"
                        onClick={() => {
                          sounds.playPop(420);
                          if (activeUnit.unitPhoto) {
                            updateActiveUnit({ unitPhoto: null });
                          } else {
                            setGlobalCustomPhoto(null);
                          }
                        }}
                        title="Remove uploaded photo"
                        style={{
                          padding: '9px 11px',
                          borderRadius: 9,
                          border: '1px solid #fecaca',
                          background: '#fff1f2',
                          color: '#be123c',
                          fontSize: 11.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  {/* Photo Zoom In / Out & Position Adjust */}
                  {effectiveCustomPhoto && (
                    <div
                      style={{
                        marginTop: 10,
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: '#faf8f5',
                        border: '1px solid rgba(180, 140, 54, 0.22)',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: 8,
                          fontSize: 11.5,
                          fontWeight: 700,
                          color: '#57534e',
                        }}
                      >
                        <span>Adjust Photo (Zoom & Drag on Preview)</span>
                        <span style={{ color: '#b45309', fontFamily: 'monospace', fontWeight: 800 }}>
                          {Math.round(effectiveZoom * 100)}%
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <button
                          type="button"
                          onClick={() => {
                            sounds.playPop(440);
                            adjustEffectiveZoom(-0.1);
                          }}
                          title="Zoom Out"
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: 7,
                            border: '1px solid #d6d3d1',
                            background: '#ffffff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            color: '#44403c',
                          }}
                        >
                          <ZoomOut className="w-3.5 h-3.5" />
                        </button>

                        <input
                          type="range"
                          min={0.5}
                          max={2.5}
                          step={0.05}
                          value={effectiveZoom}
                          onChange={(e) => adjustEffectiveZoom(parseFloat(e.target.value), true)}
                          style={{ flex: 1, accentColor: '#b45309', cursor: 'pointer' }}
                        />

                        <button
                          type="button"
                          onClick={() => {
                            sounds.playPop(500);
                            adjustEffectiveZoom(0.1);
                          }}
                          title="Zoom In"
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: 7,
                            border: '1px solid #d6d3d1',
                            background: '#ffffff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            color: '#44403c',
                          }}
                        >
                          <ZoomIn className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            sounds.playPop(460);
                            resetEffectiveTransform();
                          }}
                          title="Reset Zoom & Position"
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: 7,
                            border: '1px solid #e7e5e4',
                            background: '#ffffff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            color: '#78716c',
                          }}
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
              </>
            )}

          </div>

          {/* Quantity Selector (Matching Mockup) */}
          <div className="pdp-simple-qty-row">
            <span className="qty-label">Quantity</span>
            <div className="pdp-simple-qty-box">
              <button
                type="button"
                onClick={() => {
                  sounds.playPop(440);
                  handleQuantityChange(quantity - 1);
                }}
              >
                -
              </button>
              <span>{quantity}</span>
              <button
                type="button"
                onClick={() => {
                  sounds.playPop(480);
                  handleQuantityChange(quantity + 1);
                }}
              >
                +
              </button>
            </div>
          </div>

          {/* Multi-Quantity Per-Item Selector (Customize Frame #1, #2, #3... independently!) */}
          {quantity > 1 && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 14,
                background: '#ffffff',
                border: '1.5px solid rgba(180, 140, 54, 0.3)',
                boxShadow: '0 6px 18px rgba(120, 80, 30, 0.08)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 10,
                  gap: 8,
                }}
              >
                <span style={{ fontSize: 12, fontWeight: 800, color: '#78350f' }}>
                  Select {isFrameProduct ? 'Frame' : 'Item'} to Customize ({quantity} items):
                </span>
                <button
                  type="button"
                  onClick={copyFirstToAllUnits}
                  style={{
                    padding: '4px 9px',
                    borderRadius: 7,
                    border: '1px solid rgba(180, 140, 54, 0.35)',
                    background: '#fffbeb',
                    color: '#92400e',
                    fontSize: 10.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Copy #1 to All
                </button>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {Array.from({ length: quantity }).map((_, idx) => {
                  const cfg = unitConfigs[idx] || createDefaultUnitConfig();
                  const isActive = safeUnitIdx === idx;
                  const unitImg =
                    cfg.collagePhotos[0]?.src || cfg.unitPhoto || customPhoto || product.image;
                  const unitPrice =
                    product.price + (isFrameProduct ? sizeOptions[cfg.frameSize].extraPrice : 0);
                  const customCount = cfg.collagePhotos.length;
                  const hasCustomText =
                    cfg.textLayers.length > 0 ||
                    (cfg.customText.trim() && cfg.customText !== 'Deepak & Priya • Lumina 2026');

                  return (
                    <button
                      key={`unit-tab-${idx}`}
                      type="button"
                      onClick={() => {
                        sounds.playPop(500);
                        setActiveUnitIndex(idx);
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 10px',
                        borderRadius: 10,
                        border: isActive
                          ? '2px solid #d97706'
                          : '1px solid #e7e5e4',
                        background: isActive ? '#fffbeb' : '#faf8f5',
                        cursor: 'pointer',
                        boxShadow: isActive ? '0 4px 12px rgba(217, 119, 6, 0.2)' : 'none',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <img
                        src={unitImg}
                        alt={`Item ${idx + 1}`}
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 6,
                          objectFit: 'cover',
                          border: '1px solid rgba(0,0,0,0.08)',
                        }}
                      />
                      <div style={{ textAlign: 'left', lineHeight: 1.2 }}>
                        <div
                          style={{
                            fontSize: 11.5,
                            fontWeight: 800,
                            color: isActive ? '#92400e' : '#1c1917',
                          }}
                        >
                          {isFrameProduct ? `Frame #${idx + 1}` : `Item #${idx + 1}`}
                        </div>
                        <div style={{ fontSize: 10, fontWeight: 700, color: '#78716c' }}>
                          ₹{unitPrice.toLocaleString('en-IN')}
                          {customCount > 0 ? ` • ${customCount}📷` : ''}
                          {hasCustomText ? ' • ✎' : ''}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* CTA Buttons (Matching Mockup: Add to Bag & Buy Now) */}
          <div className="pdp-simple-cta-row">
            <button
              className="btn-simple-bag"
              onClick={() => handleAddToCart(false)}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>
                {isAdded
                  ? 'Added to Bag ✓'
                  : quantity > 1
                  ? `Add All ${quantity} to Bag (₹${totalMultiUnitPrice.toLocaleString('en-IN')})`
                  : 'Add to Bag'}
              </span>
            </button>

            <button
              className="btn-simple-buy"
              onClick={() => handleAddToCart(true)}
            >
              <span>Buy Now</span>
            </button>
          </div>

        </div>

      </div>

      {/* ========================================================================= */}
      {/* CURATED RECOMMENDATIONS (2 CATEGORIES: FRAMES & HAMPERS)                   */}
      {/* ========================================================================= */}
      <div className="pdp-recommendations-wrapper">

        {/* Category 1: More in Current Collection */}
        <div className="pdp-rec-category-block">
          <div className="pdp-rec-block-header">
            <div className="pdp-rec-header-info">
              <div className="pdp-rec-pill-tag">
                <Crown className="w-3.5 h-3.5 text-amber-700" />
                <span>Atelier Masterpieces</span>
              </div>
              <h2 className="pdp-rec-title">More in {product.categoryName}</h2>
              <p className="pdp-rec-desc">
                Handcrafted luxury keepsakes and custom gifts designed to elevate your space.
              </p>
            </div>
            <Link href={`/shop?category=${product.category}`} className="pdp-rec-view-all">
              <span>View All {product.categoryName}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="pdp-rec-grid">
            {relatedFrames.map((item) => {
              const itemDiscount = Math.round(
                ((item.originalPrice - item.price) / item.originalPrice) * 100
              );
              return (
                <div key={item.id} className="pdp-rec-card">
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
                        src={customPhoto && isPhotoCustomizableProduct(item.category, item.title) ? customPhoto : item.image}
                        alt={item.title}
                        style={
                          item.category === 'wall-clocks'
                            ? { objectFit: 'contain', background: '#ffffff', padding: 8 }
                            : customPhoto && isPhotoCustomizableProduct(item.category, item.title)
                            ? { transform: `translate(${photoPan.x}%, ${photoPan.y}%) scale(${photoZoom})` }
                            : undefined
                        }
                      />
                    )}
                    <span className="pdp-rec-badge">{item.badge}</span>
                    <button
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
                        className={`w-3.5 h-3.5 ${isWishlisted(item.id)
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
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Add to Bag</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Category 2: Bespoke Metallic & Framed Collection */}
        <div className="pdp-rec-category-block">
          <div className="pdp-rec-block-header">
            <div className="pdp-rec-header-info">
              <div className="pdp-rec-pill-tag">
                <Gift className="w-3.5 h-3.5 text-amber-700" />
                <span>Signature Gallery Art</span>
              </div>
              <h2 className="pdp-rec-title">Metallic Framed Acrylics</h2>
              <p className="pdp-rec-desc">
                Brushed metallic frames, optical glass clarity, and museum-grade custom framing.
              </p>
            </div>
            <Link href="/shop?category=aluminium-framed-acrylic" className="pdp-rec-view-all">
              <span>View All Framed Art</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="pdp-rec-grid">
            {relatedHampers.map((item) => {
              const itemDiscount = Math.round(
                ((item.originalPrice - item.price) / item.originalPrice) * 100
              );
              return (
                <div key={item.id} className="pdp-rec-card">
                  <div className="pdp-rec-card-media">
                    <img
                      src={customPhoto && isPhotoCustomizableProduct(item.category, item.title) ? customPhoto : item.image}
                      alt={item.title}
                      style={
                        customPhoto && isPhotoCustomizableProduct(item.category, item.title)
                          ? { transform: `translate(${photoPan.x}%, ${photoPan.y}%) scale(${photoZoom})` }
                          : undefined
                      }
                    />
                    <span className="pdp-rec-badge">{item.badge}</span>
                    <button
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
                        className={`w-3.5 h-3.5 ${isWishlisted(item.id)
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
                    >
                      {item.title}
                    </Link>

                    <div className="pdp-rec-rating-row">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span style={{ fontWeight: 800, color: '#1c1917' }}>{item.rating || 5.0}</span>
                      <span>({item.reviews || 88})</span>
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
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Add to Bag</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
