'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { useCatalog } from '@/context/CatalogContext';
import { sounds } from '@/lib/audio';
import { Product } from '@/lib/products-data';
import {
  FLAT_FRAME_CATEGORIES,
  isPhotoCustomizableProduct,
  isFlatFrameCategory,
  isClockItem,
  CUTOUT_SVG_PATHS,
  compressImageToDataUrl,
  detectPhotoGridCount,
  detectClockShape,
  getProductCollageLayout,
  getProductPhotoOverlaySpec,
  getStudioMockupKind,
  renderFramedPhotoProof,
  PhotoProofSlot,
} from '@/lib/photo-utils';
import { saveCustomerDesignToFirestore } from '@/lib/personalization-db';
import { CustomerDesignRecord, UniversalTemplate } from '@/lib/personalization-schema';
import { detectSmartFacePlacement } from '@/lib/ai-face-detect';
import { UniversalCustomerEditor } from '@/components/UniversalCustomerEditor';
import { ClockPhotoDialPreview } from '@/components/ClockPhotoDialPreview';
import {
  FrameBorderPreset,
  MockupSlotStage,
  ProductCustomPreview,
  PRODUCT_HEART_SVG_PATH,
  getOverlaySurfaceOverlayStyle,
} from '@/components/ProductCustomPreview';
import { ProductStudioMockup } from '@/components/ProductStudioMockup';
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
  ArrowUp,
  ArrowDown,
  ArrowLeft,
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
    customPhotos,
    photoZoom,
    photoPan,
    uploadGlobalPhotoFile,
    setGlobalCustomPhoto,
    setGlobalCustomPhotos,
    setPhotoZoom,
    setPhotoPan,
    resetPhotoTransform,
    productSlotOverrides,
    setProductSlotOverride,
    setProductAllSlotOverrides,
    clearProductSlotOverrides,
  } = useCart();

  const {
    products: firestoreProducts,
    settings: storeSettings,
    isCatalogLoaded,
    getProductById: getLiveProductById,
    getTemplateForProduct,
  } = useCatalog();
  const activeCatalog = firestoreProducts;

  const productId = Array.isArray(params?.id) ? params.id[0] : (params?.id as string);
  const routeProduct = getLiveProductById(productId) || activeCatalog[0];
  const [selectedDesignProduct, setSelectedDesignProduct] = useState<Product | null>(null);
  useEffect(() => {
    setSelectedDesignProduct(null);
  }, [productId]);
  const product = selectedDesignProduct || routeProduct;
  const baseTemplate = React.useMemo(
    () => (product ? getTemplateForProduct(product) : null),
    [product, getTemplateForProduct]
  );
  const [liveCvTemplate, setLiveCvTemplate] = useState<UniversalTemplate | null>(null);
  const activeTemplate =
    liveCvTemplate && liveCvTemplate.productId === product?.id ? liveCvTemplate : baseTemplate;

  useEffect(() => {
    setLiveCvTemplate(null);
    if (
      !product ||
      !baseTemplate ||
      baseTemplate.manualLocked ||
      !baseTemplate.isAutoSuggested ||
      baseTemplate.backdropMode !== 'mockup' ||
      !baseTemplate.capabilities.supportsPhotos ||
      !/^https?:\/\//i.test(product.image || '')
    ) {
      return;
    }
    let cancelled = false;
    fetch('/api/analyze-mockup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: product.id,
        title: product.title,
        category: product.category,
        imageUrl: product.image,
      }),
    })
      .then((r) => r.json())
      .then((res) => {
        if (!cancelled && res?.ok && res.template?.slots?.length > 0) {
          setLiveCvTemplate(res.template as UniversalTemplate);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [product?.id, product?.image, product?.category, product?.title, baseTemplate]);

  const [showUniversalModal, setShowUniversalModal] = useState(false);

  const isClockProduct = product
    ? isClockItem(product.category, product.title) && activeTemplate?.backdropMode !== 'mockup'
    : false;
  const isFrameProduct = product
    ? isFlatFrameCategory(product.category, product.title) &&
      activeTemplate?.backdropMode !== 'mockup'
    : false;
  const isPhotoFrameCatalog = product
    ? (FLAT_FRAME_CATEGORIES.has((product.category || '').toLowerCase().trim()) ||
        isFrameProduct ||
        /\b(photo frame|wall photo|collage|dual border)\b/i.test(product.title || '')) &&
      !isClockItem(product.category, product.title)
    : false;
  const canUploadPhoto = product
    ? activeTemplate
      ? Boolean(activeTemplate.capabilities.supportsPhotos)
      : isPhotoCustomizableProduct(product.category, product.title)
    : false;
  const templatePhotoSlotCount = activeTemplate?.capabilities.supportsPhotos
    ? activeTemplate.slots.length
    : 1;
  const requiredGridCount = product
    ? Math.max(detectPhotoGridCount(product.title, product.category), templatePhotoSlotCount)
    : 1;
  const isMultiGridProduct = canUploadPhoto && requiredGridCount >= 2;
  const collageOrientationClass =
    isMultiGridProduct && product
      ? `is-collage-${getProductCollageLayout(product.title, requiredGridCount).orientation}`
      : '';

  // Types
  type MatStyle = 'classic' | 'slim' | 'none';

  const FRAME_BORDER_OPTIONS: Array<{
    id: FrameBorderPreset;
    label: string;
    shortLabel: string;
    bg: string;
    swatchStyle: React.CSSProperties;
  }> = [
    {
      id: 'dual',
      label: 'Dual Border (Black + White)',
      shortLabel: 'Dual',
      bg: '#18181b',
      swatchStyle: {
        background: '#ffffff',
        border: '4px solid #18181b',
        boxShadow: 'inset 0 0 0 2px #e5e7eb',
      },
    },
    {
      id: 'black',
      label: 'Matte Black Frame',
      shortLabel: 'Black',
      bg: '#18181b',
      swatchStyle: { background: '#18181b', border: '1px solid #09090b' },
    },
    {
      id: 'white',
      label: 'Gallery White Frame',
      shortLabel: 'White',
      bg: '#f8fafc',
      swatchStyle: { background: '#ffffff', border: '1px solid #cbd5e1' },
    },
    {
      id: 'gold',
      label: 'Royal Gold Frame',
      shortLabel: 'Gold',
      bg: 'linear-gradient(135deg, #c59b27 0%, #fae29c 25%, #d4af37 50%, #996515 75%, #e6ca65 100%)',
      swatchStyle: {
        background: 'linear-gradient(135deg, #c59b27 0%, #fae29c 50%, #996515 100%)',
        border: '1px solid #b45309',
      },
    },
    {
      id: 'wood',
      label: 'Warm Walnut Wood',
      shortLabel: 'Wood',
      bg: 'linear-gradient(135deg, #5c3a21 0%, #8b5a34 50%, #4a2e19 100%)',
      swatchStyle: {
        background: 'linear-gradient(135deg, #5c3a21 0%, #8b5a34 100%)',
        border: '1px solid #4a2e19',
      },
    },
    {
      id: 'silver',
      label: 'Brushed Silver',
      shortLabel: 'Silver',
      bg: 'linear-gradient(135deg, #cbd5e1 0%, #f8fafc 50%, #94a3b8 100%)',
      swatchStyle: {
        background: 'linear-gradient(135deg, #cbd5e1 0%, #94a3b8 100%)',
        border: '1px solid #64748b',
      },
    },
    {
      id: 'none',
      label: 'Borderless (No Frame)',
      shortLabel: 'None',
      bg: 'transparent',
      swatchStyle: {
        background: '#faf8f5',
        border: '1.5px dashed #9ca3af',
      },
    },
  ];

  const resolveDefaultBorderForProduct = (): FrameBorderPreset => {
    const t = (product?.title || '').toLowerCase();
    if (/dual|black\s*\/\s*white|white inner/i.test(t)) return 'dual';
    if (/\bblack\b/i.test(t)) return 'black';
    if (/\bwhite\b/i.test(t)) return 'white';
    if (/\bgold|golden\b/i.test(t)) return 'gold';
    if (/red rose|red hearts|candles|magic green|summer forest|happy birthday/i.test(t)) return 'none';
    return isPhotoFrameCatalog ? (isFrameProduct ? 'gold' : 'dual') : 'none';
  };

  interface UnitCustomConfig {
    matStyle: MatStyle;
    borderStyle: FrameBorderPreset;
    frameSize: string;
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

  const availableSizes = React.useMemo(() => {
    if (product?.sizes && product.sizes.length > 0) return product.sizes;
    if (storeSettings?.frameSizes && storeSettings.frameSizes.length > 0) {
      return storeSettings.frameSizes;
    }
    return [
      { id: 'petite', label: 'Compact', dimensions: '12" × 9"', extraPrice: 0 },
      { id: 'classic', label: 'Classic', dimensions: '16" × 12"', extraPrice: 300 },
      { id: 'large', label: 'Large', dimensions: '20" × 16"', extraPrice: 700 },
      { id: 'imperial', label: 'Jumbo Wall', dimensions: '24" × 18"', extraPrice: 1200 },
    ];
  }, [product?.sizes, storeSettings?.frameSizes]);

  const showSizeSelector =
    isFrameProduct || isPhotoFrameCatalog || Boolean(product?.sizes && product.sizes.length > 0);
  const defaultSizeId = (availableSizes.find((s) => s.id === 'classic') || availableSizes[0])?.id || 'classic';

  const createDefaultUnitConfig = (): UnitCustomConfig => ({
    matStyle: 'none',
    borderStyle: resolveDefaultBorderForProduct(),
    frameSize: defaultSizeId,
    customText: isFrameProduct ? 'Deepak & Priya • HSCraft 2026' : '',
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

  const matStyle = activeUnit.matStyle;
  const setMatStyle = (v: MatStyle) => updateActiveUnit({ matStyle: v });

  const borderStyle: FrameBorderPreset = activeUnit.borderStyle || resolveDefaultBorderForProduct();
  const setBorderStyle = (v: FrameBorderPreset) => updateActiveUnit({ borderStyle: v });
  const activeBorderMeta = FRAME_BORDER_OPTIONS.find((b) => b.id === borderStyle) || FRAME_BORDER_OPTIONS[0];

  const [designFilter, setDesignFilter] = useState<
    'all' | 'collage' | 'square' | 'couple' | 'wedding' | 'portrait' | 'landscape' | 'dual-border'
  >('all');
  const designFramePool = React.useMemo(() => {
    if (!isPhotoFrameCatalog) return [];
    const base = activeCatalog.filter((p) => {
      const c = (p.category || '').toLowerCase().trim();
      return (
        FLAT_FRAME_CATEGORIES.has(c) ||
        /\b(photo frame|wall photo|collage|dual border)\b/i.test(p.title || '')
      );
    });
    const textOf = (p: Product) => `${p.title} ${p.specs || ''} ${p.categoryName || ''}`.toLowerCase();
    const filtered =
      designFilter === 'all'
        ? base
        : base.filter((p) => {
            const s = textOf(p);
            if (designFilter === 'collage') return /collage|grid|\d+\s*(?:photo|photos|pic|pics)|masonry|hero|panorama/i.test(s);
            if (designFilter === 'square') return /\bsquare\b/i.test(s);
            if (designFilter === 'couple') return /\b(couple|love|valentine|heart)\b/i.test(s);
            if (designFilter === 'wedding') return /\b(wedding|married|anniversary|bride|groom|haldi|karva)\b/i.test(s);
            if (designFilter === 'portrait') return /\bportrait\b/i.test(s);
            if (designFilter === 'landscape') return /\blandscape\b/i.test(s);
            if (designFilter === 'dual-border') return /dual|black\s*\/\s*white|inner|balloon|circle|dome|acrylic/i.test(s);
            return true;
          });
    // Keep fixed catalog order so selecting any design never jumps it to 1st position
    const list = filtered.length > 0 ? filtered : base;
    const capped = list.slice(0, 60);
    if (routeProduct && list.some((p) => p.id === routeProduct.id) && !capped.some((p) => p.id === routeProduct.id)) {
      return [...capped.slice(0, 59), routeProduct];
    }
    return capped;
  }, [isPhotoFrameCatalog, activeCatalog, designFilter, routeProduct]);

  const frameSize = activeUnit.frameSize;
  const setFrameSize = (v: string) => updateActiveUnit({ frameSize: v });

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
  // Uses unit's own photo -> per-product slot override -> global Master Photo!
  const singleSlotOverride = product?.id ? productSlotOverrides[product.id]?.[0] : undefined;
  const effectiveCustomPhoto = activeUnit.unitPhoto ?? singleSlotOverride?.src ?? customPhoto;
  const effectiveZoom = activeUnit.unitPhoto
    ? activeUnit.unitPhotoZoom
    : singleSlotOverride
    ? singleSlotOverride.zoom
    : photoZoom;
  const effectivePan = activeUnit.unitPhoto
    ? activeUnit.unitPhotoPan
    : singleSlotOverride
    ? singleSlotOverride.pan
    : photoPan;

  // Resolve a PDP grid slot src strictly preserving per-slot isolation (`empty: true` keeps blank instead of mirroring Master)
  const resolvePdpSlotSrc = (
    slotIdx: number,
    localArr = collagePhotos,
    syncedPool = activeUnit.unitPhoto ? [activeUnit.unitPhoto] : customPhotos
  ): string => {
    const local = localArr[slotIdx];
    if (local?.src) return local.src;
    if (local?.empty) return '';
    const ov = product?.id ? productSlotOverrides[product.id]?.[slotIdx] : undefined;
    if (ov?.src) return ov.src;
    if (ov?.empty) return '';
    return syncedPool.length > 0 ? syncedPool[slotIdx % syncedPool.length] : '';
  };

  // Hydrate multi-slot per-product overrides when navigating between products
  useEffect(() => {
    if (!product?.id) return;
    const ov = productSlotOverrides[product.id];
    if (!ov) return;
    const entries = Object.entries(ov);
    if (entries.length === 0) return;
    setUnitConfigs((prev) => {
      const cur = prev[0] || createDefaultUnitConfig();
      const nextCollage = [...cur.collagePhotos];
      let changed = false;
      for (const [kStr, val] of entries) {
        const k = Number(kStr);
        if (!Number.isFinite(k) || (!val?.src && !val?.empty)) continue;
        const existing = nextCollage[k];
        if (!existing || existing.src !== (val.src || '') || Boolean(existing.empty) !== Boolean(val.empty)) {
          nextCollage[k] = {
            id: existing?.id || `ov-${product.id}-${k}`,
            src: val.src || '',
            zoom: val.zoom ?? 1,
            pan: val.pan ?? { x: 0, y: 0 },
            ...(val.empty ? { empty: true } : {}),
          };
          changed = true;
        }
      }
      if (!changed) return prev;
      const next = [...prev];
      next[0] = { ...cur, collagePhotos: nextCollage };
      return next;
    });
  }, [product?.id, productSlotOverrides]);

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
  const [selectedGridSlotIdx, setSelectedGridSlotIdx] = useState<number>(0);
  const [pendingUploadSlotIdx, setPendingUploadSlotIdx] = useState<number | null>(null);
  const [panningSlotIdx, setPanningSlotIdx] = useState<number | null>(null);
  const slotDragRef = useRef({ idx: 0, startX: 0, startY: 0, origX: 0, origY: 0, moved: false });
  const slotUploadInputRef = useRef<HTMLInputElement>(null);
  const singleUploadInputRef = useRef<HTMLInputElement>(null);

  const wishlisted = product ? isWishlisted(product.id) : false;

  // Dynamic Size Resolution (per-product or Admin Store Settings)
  const resolveSizeOption = (sizeId?: string) =>
    availableSizes.find((s) => s.id === sizeId) ||
    availableSizes.find((s) => s.id === 'classic') ||
    availableSizes[0];

  const activeSizeObj = resolveSizeOption(frameSize);
  const resolvedFrameSizeId = activeSizeObj?.id || frameSize;

  const resolveVisualFrameSizeClass = (sizeId: string) => {
    if (sizeId === 'petite' || sizeId === 'classic' || sizeId === 'imperial') return sizeId;
    const idx = availableSizes.findIndex((s) => s.id === sizeId);
    if (idx <= 0) return 'petite';
    if (idx === 1) return 'classic';
    return 'imperial';
  };
  const visualFrameSizeClass = resolveVisualFrameSizeClass(resolvedFrameSizeId);

  const extraSizePrice = showSizeSelector ? activeSizeObj?.extraPrice || 0 : 0;
  const currentPrice = (product?.price || 0) + extraSizePrice;
  const currentOriginalPrice = (product?.originalPrice || 0) + extraSizePrice;
  const discountPercent =
    currentOriginalPrice > 0
      ? Math.round(((currentOriginalPrice - currentPrice) / currentOriginalPrice) * 100)
      : 0;

  // Total across all quantity units (each unit can have its own Dynamic Size)
  const totalMultiUnitPrice = unitConfigs
    .slice(0, quantity)
    .reduce(
      (sum, cfg) =>
        sum + (product?.price || 0) + (showSizeSelector ? resolveSizeOption(cfg.frameSize)?.extraPrice || 0 : 0),
      0
    );

  // Clean royal gold frame border styling
  const defaultFrameBorder =
    'linear-gradient(135deg, #c59b27 0%, #fae29c 25%, #d4af37 50%, #996515 75%, #e6ca65 100%)';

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
      const compressed = await compressImageToDataUrl(file);
      const faceFit = await detectSmartFacePlacement(compressed);
      const fitPan = {
        x: Math.round(faceFit.recommendedOffsetX * 100),
        y: Math.round(faceFit.recommendedOffsetY * 100),
      };
      if (quantity > 1) {
        updateActiveUnit({
          unitPhoto: compressed,
          unitPhotoZoom: faceFit.recommendedScale,
          unitPhotoPan: fitPan,
        });
        if (!customPhoto) setGlobalCustomPhoto(compressed);
      } else if (customPhoto && product?.id) {
        // Master photo already set: replace ONLY this product's slot without overwriting master photo
        setProductSlotOverride(product.id, 0, {
          src: compressed,
          zoom: faceFit.recommendedScale,
          pan: fitPan,
        });
        updateActiveUnit({ unitPhoto: null });
      } else {
        setGlobalCustomPhoto(compressed);
        setPhotoZoom(faceFit.recommendedScale);
        setPhotoPan(fitPan);
        updateActiveUnit({ unitPhoto: null });
      }
      sounds.playPop(560);
      e.target.value = '';
    }
  };

  const openGridSlotPicker = (slotIdx: number | null) => {
    setPendingUploadSlotIdx(slotIdx);
    if (slotUploadInputRef.current) {
      slotUploadInputRef.current.multiple = slotIdx === null;
      slotUploadInputRef.current.click();
    }
  };

  const handleGridFilesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    sounds.playPop(560);

    const maxAllowed = requiredGridCount > 1 ? requiredGridCount : Math.max(files.length, 1);
    const startIdx = pendingUploadSlotIdx;
    const filesToProcess = files.slice(0, maxAllowed);

    const compressedList: FrameCollagePhoto[] = [];
    for (let i = 0; i < filesToProcess.length; i++) {
      const src = await compressImageToDataUrl(filesToProcess[i], 640, 0.78);
      const faceFit = await detectSmartFacePlacement(src);
      compressedList.push({
        id: `cphoto-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        src,
        zoom: faceFit.recommendedScale,
        pan: {
          x: Math.round(faceFit.recommendedOffsetX * 100),
          y: Math.round(faceFit.recommendedOffsetY * 100),
        },
      });
    }

    let focusIdx = 0;
    const hadGlobalMasterBefore = Boolean(customPhoto || customPhotos.length > 0);
    const next = [...collagePhotos];
    if (startIdx !== null && startIdx >= 0 && customPhotos.length > 0 && maxAllowed >= 2) {
      for (let i = 0; i < maxAllowed; i++) {
        if (!next[i]?.src && !next[i]?.empty) {
          next[i] = {
            id: `cphoto-seed-${i}-${Date.now()}`,
            src: customPhotos[i % customPhotos.length],
            zoom: 1,
            pan: { x: 0, y: 0 },
          };
        }
      }
    }
    if (startIdx !== null && startIdx >= 0) {
      for (let i = 0; i < compressedList.length; i++) {
        const targetIdx = startIdx + i;
        if (targetIdx < maxAllowed) {
          next[targetIdx] = compressedList[i];
          focusIdx = targetIdx;
        }
      }
      // If customer started on this PDP with NO global photo yet, keep remaining grids on THIS frame blank (`empty: true`),
      // while saving the uploaded photo globally so other products in the store still display it!
      if (!hadGlobalMasterBefore && maxAllowed >= 2) {
        for (let k = 0; k < maxAllowed; k++) {
          if (!next[k]?.src) {
            next[k] = {
              id: `cphoto-empty-${k}-${Date.now()}`,
              src: '',
              zoom: 1,
              pan: { x: 0, y: 0 },
              empty: true,
            };
          }
        }
      }
    } else {
      for (const item of compressedList) {
        const emptyIdx = next.findIndex((p) => !p || !p.src);
        if (emptyIdx >= 0 && emptyIdx < maxAllowed) {
          next[emptyIdx] = item;
          focusIdx = emptyIdx;
        } else if (next.length < maxAllowed) {
          next.push(item);
          focusIdx = next.length - 1;
        }
      }
    }
    const trimmedNext = next.slice(0, maxAllowed);
    setCollagePhotos(trimmedNext);

    setSelectedGridSlotIdx(focusIdx);
    setPendingUploadSlotIdx(null);

    if (product?.id) {
      if (startIdx !== null && startIdx >= 0) {
        if (!hadGlobalMasterBefore) {
          const overrideMap: Record<
            number,
            { src: string; zoom: number; pan: { x: number; y: number }; empty?: boolean }
          > = {};
          trimmedNext.forEach((item, idx) => {
            if (item?.src) {
              overrideMap[idx] = { src: item.src, zoom: item.zoom || 1, pan: item.pan || { x: 0, y: 0 } };
            } else if (item?.empty) {
              overrideMap[idx] = { src: '', zoom: 1, pan: { x: 0, y: 0 }, empty: true };
            }
          });
          setProductAllSlotOverrides(product.id, overrideMap);
          if (compressedList[0]?.src) {
            setGlobalCustomPhoto(compressedList[0].src);
          }
        } else {
          // Master photo already set: replace ONLY the clicked slot(s) without overwriting Master or other grids
          for (let i = 0; i < compressedList.length; i++) {
            const targetIdx = startIdx + i;
            if (targetIdx < maxAllowed) {
              const item = compressedList[i];
              setProductSlotOverride(product.id, targetIdx, {
                src: item.src,
                zoom: item.zoom || 1,
                pan: item.pan || { x: 0, y: 0 },
              });
            }
          }
        }
      } else {
        const overrideMap: Record<number, { src: string; zoom: number; pan: { x: number; y: number } }> = {};
        trimmedNext.forEach((item, idx) => {
          if (item?.src) {
            overrideMap[idx] = {
              src: item.src,
              zoom: item.zoom || 1,
              pan: item.pan || { x: 0, y: 0 },
            };
          }
        });
        setProductAllSlotOverrides(product.id, overrideMap);
        if (!customPhoto && customPhotos.length === 0) {
          const uniquePool: string[] = [];
          trimmedNext.forEach((item) => {
            if (item?.src && !uniquePool.includes(item.src)) {
              uniquePool.push(item.src);
            }
          });
          if (uniquePool.length > 0) {
            setGlobalCustomPhotos(uniquePool);
          }
        }
      }
    }
    e.target.value = '';
  };

  const materializeCollageSlots = (prev: FrameCollagePhoto[]): FrameCollagePhoto[] => {
    const syncedPool = activeUnit.unitPhoto ? [activeUnit.unitPhoto] : customPhotos;
    const targetLen = Math.max(requiredGridCount, prev.length);
    const out: FrameCollagePhoto[] = [];
    for (let i = 0; i < targetLen; i++) {
      const existing = prev[i];
      if (existing?.src || existing?.empty) {
        out.push(existing);
      } else if (product?.id && productSlotOverrides[product.id]?.[i]?.empty) {
        out.push({ id: `cphoto-empty-${i}`, src: '', zoom: 1, pan: { x: 0, y: 0 }, empty: true });
      } else if (syncedPool.length > 0) {
        out.push({
          id: `cphoto-seed-${i}-${Date.now()}`,
          src: syncedPool[i % syncedPool.length],
          zoom: 1,
          pan: { x: 0, y: 0 },
        });
      }
    }
    return out;
  };

  const nudgeEffectivePan = (dx: number, dy: number) => {
    sounds.playPop(460);
    if (isMultiGridProduct || collagePhotos.length >= 2) {
      setCollagePhotos((prev) => {
        const seeded = materializeCollageSlots(prev);
        const targetIdx = Math.min(selectedGridSlotIdx, Math.max(0, seeded.length - 1));
        return seeded.map((item, i) => {
          if (i !== targetIdx || !item) return item;
          const curPan = item.pan || { x: 0, y: 0 };
          return {
            ...item,
            pan: {
              x: Math.max(-45, Math.min(45, curPan.x + dx)),
              y: Math.max(-45, Math.min(45, curPan.y + dy)),
            },
          };
        });
      });
      return;
    }

    setEffectivePan({
      x: Math.max(-45, Math.min(45, effectivePan.x + dx)),
      y: Math.max(-45, Math.min(45, effectivePan.y + dy)),
    });
  };

  const adjustGridSlotZoom = (slotIdx: number, deltaOrVal: number, isAbsolute = false) => {
    setCollagePhotos((prev) => {
      const seeded = materializeCollageSlots(prev);
      return seeded.map((item, i) => {
        if (i !== slotIdx || !item) return item;
        const next = isAbsolute ? deltaOrVal : item.zoom + deltaOrVal;
        return {
          ...item,
          zoom: Math.max(1, Math.min(2.5, Number(next.toFixed(2)))),
        };
      });
    });
  };

  const resetGridSlotTransform = (slotIdx: number) => {
    setCollagePhotos((prev) => {
      const seeded = materializeCollageSlots(prev);
      return seeded.map((item, i) =>
        i === slotIdx && item ? { ...item, zoom: 1, pan: { x: 0, y: 0 } } : item
      );
    });
  };

  const adjustEffectiveZoom = (deltaOrVal: number, isAbsolute = false) => {
    if (activeUnit.unitPhoto) {
      updateActiveUnit((cur) => {
        const next = isAbsolute ? deltaOrVal : cur.unitPhotoZoom + deltaOrVal;
        return {
          ...cur,
          unitPhotoZoom: Math.max(1, Math.min(2.5, Number(next.toFixed(2)))),
        };
      });
    } else if (singleSlotOverride && product?.id) {
      const next = isAbsolute ? deltaOrVal : singleSlotOverride.zoom + deltaOrVal;
      setProductSlotOverride(product.id, 0, {
        ...singleSlotOverride,
        zoom: Math.max(1, Math.min(2.5, Number(next.toFixed(2)))),
      });
    } else {
      setPhotoZoom((z) => {
        const next = isAbsolute ? deltaOrVal : z + deltaOrVal;
        return Math.max(1, Math.min(2.5, Number(next.toFixed(2))));
      });
    }
  };

  const setEffectivePan = (pan: { x: number; y: number }) => {
    if (activeUnit.unitPhoto) {
      updateActiveUnit({ unitPhotoPan: pan });
    } else if (singleSlotOverride && product?.id) {
      setProductSlotOverride(product.id, 0, { ...singleSlotOverride, pan });
    } else {
      setPhotoPan(pan);
    }
  };

  const resetEffectiveTransform = () => {
    if (activeUnit.unitPhoto) {
      updateActiveUnit({ unitPhotoZoom: 1, unitPhotoPan: { x: 0, y: 0 } });
    } else if (singleSlotOverride && product?.id) {
      setProductSlotOverride(product.id, 0, { ...singleSlotOverride, zoom: 1, pan: { x: 0, y: 0 } });
    } else {
      resetPhotoTransform();
    }
  };

  // Drag-to-reposition (pan) + 2-finger pinch & wheel zoom right on the photo stage
  const photoDragRef = useRef({ startX: 0, startY: 0, origPanX: 0, origPanY: 0, autoZoomed: false });
  const pinchRef = useRef<{ active: boolean; startDist: number; origZoom: number }>({
    active: false,
    startDist: 0,
    origZoom: 1,
  });

  const handlePhotoPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!effectiveCustomPhoto) return;
    if (pinchRef.current.active) return;
    e.preventDefault();
    e.stopPropagation();
    setIsPanningPhoto(true);
    photoDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origPanX: effectivePan.x,
      origPanY: effectivePan.y,
      autoZoomed: false,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  };

  const handlePhotoPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanningPhoto || pinchRef.current.active) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const rawPxX = e.clientX - photoDragRef.current.startX;
    const rawPxY = e.clientY - photoDragRef.current.startY;
    // Auto-provide mild 1.15x bleed when dragging an unzoomed cover photo so horizontal & vertical hand-drag moves immediately
    if (!photoDragRef.current.autoZoomed && Math.hypot(rawPxX, rawPxY) > 5 && effectiveZoom < 1.12) {
      photoDragRef.current.autoZoomed = true;
      adjustEffectiveZoom(1.15, true);
    }
    const dx = (rawPxX / rect.width) * 100;
    const dy = (rawPxY / rect.height) * 100;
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

  const handleStageWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!canUploadPhoto) return;
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    if (isMultiGridProduct || collagePhotos.length >= 2) {
      if (!collagePhotos[selectedGridSlotIdx]?.src && syncedPoolCountForWheel === 0) return;
      e.preventDefault();
      adjustGridSlotZoom(selectedGridSlotIdx, delta);
    } else if (effectiveCustomPhoto) {
      e.preventDefault();
      adjustEffectiveZoom(delta);
    }
  };

  const syncedPoolCountForWheel = (activeUnit.unitPhoto ? 1 : customPhotos.length);

  const handleStageTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      e.stopPropagation();
      const [t1, t2] = [e.touches[0], e.touches[1]];
      const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
      const curZ = isMultiGridProduct
        ? collagePhotos[selectedGridSlotIdx]?.zoom || 1
        : effectiveZoom;
      setIsPanningPhoto(false);
      setPanningSlotIdx(null);
      pinchRef.current = { active: true, startDist: Math.max(10, dist), origZoom: curZ };
    }
  };

  const handleStageTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchRef.current.active) {
      e.stopPropagation();
      const [t1, t2] = [e.touches[0], e.touches[1]];
      const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
      const nextZoom = Math.max(
        1,
        Math.min(2.5, Number((pinchRef.current.origZoom * (dist / pinchRef.current.startDist)).toFixed(2)))
      );
      if (isMultiGridProduct || collagePhotos.length >= 2) {
        adjustGridSlotZoom(selectedGridSlotIdx, nextZoom, true);
      } else if (effectiveCustomPhoto) {
        adjustEffectiveZoom(nextZoom, true);
      }
    }
  };

  const handleStageTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length < 2 && pinchRef.current.active) {
      pinchRef.current.active = false;
    }
  };

  if (!product) {
    return (
      <div
        style={{
          minHeight: '70vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '3rem 1.5rem',
          textAlign: 'center',
        }}
      >
        <Sparkles className="w-10 h-10 text-amber-500 mb-3" />
        <h2
          style={{
            fontFamily: 'var(--font-heading, "Playfair Display", serif)',
            fontSize: '1.75rem',
            fontWeight: 700,
            color: '#1c1917',
            marginBottom: 8,
          }}
        >
          {isCatalogLoaded ? 'Product Not Found' : 'Loading Product Details...'}
        </h2>
        <p style={{ color: '#78716c', maxWidth: 440, marginBottom: 20 }}>
          {isCatalogLoaded
            ? 'This product is not currently available in the store catalog.'
            : 'Fetching live product details from the HSCraft store...'}
        </p>
        <Link href="/shop" className="btn-luxury-primary" style={{ textDecoration: 'none' }}>
          <span>Browse All Products</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  // Recommended Products for Bottom Section (Same Collection + Framed Wall Art)
  const relatedFrames = activeCatalog.filter(
    (p) => p.category === product.category && p.id !== product.id
  ).slice(0, 4);

  const relatedHampers = activeCatalog.filter(
    (p) => p.category === 'aluminium-framed-acrylic' && p.id !== product.id
  ).slice(0, 4);

  const handleQuickAdd = (recProduct: Product, e: React.MouseEvent) => {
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
    const clockShape = detectClockShape(`${product.id} ${product.title}`);

    for (let idx = 0; idx < unitsToAdd.length; idx++) {
      const cfg = unitsToAdd[idx];
      const unitPhoto = cfg.unitPhoto ?? customPhoto;
      const unitZoom = cfg.unitPhoto ? cfg.unitPhotoZoom : photoZoom;
      const unitPan = cfg.unitPhoto ? cfg.unitPhotoPan : photoPan;
      const filledCollage = cfg.collagePhotos.filter((cp) => Boolean(cp?.src));
      const syncedPool = cfg.unitPhoto ? [cfg.unitPhoto] : customPhotos;

      const proofSlots: PhotoProofSlot[] =
        isMultiGridProduct && (filledCollage.length > 0 || syncedPool.length > 0)
          ? Array.from({ length: requiredGridCount }, (_, sIdx) => {
              const cp = cfg.collagePhotos[sIdx];
              const resolvedSrc = resolvePdpSlotSrc(sIdx, cfg.collagePhotos, syncedPool);
              return {
                src: resolvedSrc,
                zoom: cp?.zoom || 1,
                pan: cp?.pan || { x: 0, y: 0 },
              };
            }).filter((s) => Boolean(s.src))
          : filledCollage.length > 0
          ? filledCollage.map((cp) => ({
              src: cp.src,
              zoom: cp.zoom || 1,
              pan: cp.pan || { x: 0, y: 0 },
            }))
          : unitPhoto
          ? [{ src: unitPhoto, zoom: unitZoom || 1, pan: unitPan || { x: 0, y: 0 } }]
          : [];

      const originalPhotos = proofSlots.map((s) => s.src);
      let framedProof = '';
      if (proofSlots.length > 0) {
        framedProof = await renderFramedPhotoProof({
          slots: proofSlots,
          productTitle: product.title,
          productCategory: product.category,
          totalSlots: requiredGridCount > 1 ? requiredGridCount : proofSlots.length,
          isClock: isClockProduct,
          clockShape,
          collageLayout: cfg.collageLayout,
          collageGap: cfg.collageGap,
        });
      }

      const chosenSize = resolveSizeOption(cfg.frameSize);
      const unitPrice =
        product.price + (showSizeSelector ? chosenSize?.extraPrice || 0 : 0);
      const extraLayerSummary = cfg.textLayers.length
        ? ` • ${cfg.textLayers.map((l) => l.text).join(' | ')}`
        : '';
      const collageSummary =
        filledCollage.length > 0
          ? ` • ${filledCollage.length}/${requiredGridCount > 1 ? requiredGridCount : filledCollage.length} Grid Photos Fitted`
          : '';
      const unitTag = quantity > 1 ? `[Item #${idx + 1}/${quantity}] ` : '';
      const sizeText = chosenSize
        ? `${chosenSize.label}${chosenSize.dimensions ? ` (${chosenSize.dimensions})` : ''}`
        : 'Standard Size';

      const chosenBorder = isPhotoFrameCatalog ? FRAME_BORDER_OPTIONS.find((b) => b.id === (cfg.borderStyle || borderStyle)) : null;
      const borderText = chosenBorder && chosenBorder.id !== 'none' ? ` • ${chosenBorder.label}` : '';
      const variantLabel = showSizeSelector
        ? `${unitTag}${sizeText}${borderText}${collageSummary || (unitPhoto ? ' • Custom Photo Fitted' : '')}${
            cfg.customText.trim() ? ` • Inscription: "${cfg.customText}"` : ''
          }${extraLayerSummary}`
        : `${unitTag}Standard Edition${borderText}${unitPhoto ? ' • Custom Photo Fitted' : ''}${
            cfg.customText.trim() ? ` • Name: "${cfg.customText}"` : ''
          }`;

      let designId: string | undefined;
      let frontArtworkUrl: string | undefined;
      const exportStatus: 'ready' | 'pending' | 'failed' = proofSlots.length > 0 ? 'ready' : 'pending';

      if (activeTemplate && (proofSlots.length > 0 || cfg.customText.trim() || cfg.textLayers.length > 0)) {
        designId = `HSC-DES-${Date.now().toString(36).toUpperCase()}-${idx + 1}`;
        const slotRecords = proofSlots.map((s, sIdx) => ({
          slotId: activeTemplate.slots[sIdx]?.id || `slot-${sIdx + 1}`,
          photoUrl: s.src,
          scale: s.zoom || 1,
          offsetX: (s.pan?.x || 0) / 100,
          offsetY: (s.pan?.y || 0) / 100,
          rotation: 0,
        }));
        const textRecords = [
          ...(cfg.customText.trim()
            ? [
                {
                  layerId: activeTemplate.textLayers[0]?.id || 'text-1',
                  text: cfg.customText.trim(),
                },
              ]
            : []),
          ...cfg.textLayers.map((tl, tlIdx) => ({
            layerId: activeTemplate.textLayers[tlIdx + 1]?.id || `extra-${tlIdx}`,
            text: tl.text,
          })),
        ];

        if (proofSlots.length > 0) {
          try {
            const exportRes = await fetch('/api/export-artwork', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                template: activeTemplate,
                slots: slotRecords,
                textStates: textRecords,
                outputFormat: activeTemplate.transparentBackground ? 'png' : 'jpeg',
                side: 'front',
              }),
            });
            const exportData = await exportRes.json();
            if (exportData?.ok && exportData.artworkDataUrl) {
              frontArtworkUrl = exportData.artworkDataUrl;
            }
          } catch {}
        }

        const designDoc: CustomerDesignRecord = {
          designId,
          productId: product.id,
          productTitle: product.title,
          categoryId: product.category,
          templateId: activeTemplate.id,
          templateVersion: activeTemplate.version,
          variantLabel,
          slots: slotRecords,
          textStates: textRecords,
          previewUrl: framedProof || originalPhotos[0] || product.image,
          frontArtworkUrl,
          exportStatus,
          approvalStatus: 'pending',
          productionStatus: 'queued',
          instructions: cfg.customText.trim() || extraLayerSummary || undefined,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        saveCustomerDesignToFirestore(designDoc).catch(() => {});
      }

      addToCart({
        id:
          quantity > 1
            ? `${product.id}-u${idx + 1}-${chosenSize?.id || cfg.frameSize}-${batchStamp}`
            : showSizeSelector
            ? `${product.id}-${chosenSize?.id || cfg.frameSize}${
                filledCollage.length ? `-c${filledCollage.length}` : ''
              }`
            : product.id,
        productId: product.id,
        productMockupImage: product.image,
        title: quantity > 1 ? `${product.title} (#${idx + 1})` : product.title,
        category: product.categoryName,
        variant: variantLabel,
        price: unitPrice,
        image: framedProof || originalPhotos[0] || product.image,
        framedImage: framedProof || undefined,
        originalPhotos: originalPhotos.length > 0 ? originalPhotos : undefined,
        slotTransforms:
          proofSlots.length > 0
            ? proofSlots.map((s) => ({ zoom: s.zoom || 1, pan: s.pan || { x: 0, y: 0 } }))
            : undefined,
        designId,
        templateId: activeTemplate?.id,
        templateVersion: activeTemplate?.version,
        previewUrl: framedProof || originalPhotos[0] || product.image,
        frontArtworkUrl,
        customTextSummary: cfg.customText.trim() || extraLayerSummary || undefined,
        exportStatus,
        quantity: 1,
      });
    }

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
      {/* Hidden photo upload inputs triggered by clicking frame/clock preview or grid slots */}
      <input
        ref={singleUploadInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoUpload}
        style={{ display: 'none' }}
      />
      <input
        ref={slotUploadInputRef}
        type="file"
        accept="image/*"
        multiple={pendingUploadSlotIdx === null}
        onChange={handleGridFilesUpload}
        style={{ display: 'none' }}
      />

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
            {product.specs || product.categoryName || 'Custom HSCraft Keepsake'}
          </p>
        </div>

        <div className="pdp-header-right">
          <div className="pdp-price-rating-wrapper">
            <div className="pdp-simple-price-row">
              <span className="price-current">₹{currentPrice.toLocaleString('en-IN')}</span>
              {discountPercent > 0 && currentOriginalPrice > currentPrice && (
                <>
                  <span className="price-original">₹{currentOriginalPrice.toLocaleString('en-IN')}</span>
                  <span className="price-discount">Save {discountPercent}%</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Main 2-Column Showcase (Photo & Card Perfectly Level / Barabar) */}
      <div className="pdp-simple-hero-grid">

        {/* ========================================================================= */}
        {/* LEFT COLUMN: STAGE CARD + DESIGN & BORDER BAR BELOW PRODUCT              */}
        {/* ========================================================================= */}
        <div className={`pdp-simple-stage-col${isPhotoFrameCatalog ? ' has-design-bar' : ''}`}>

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
                <div className={`pdp-v2-physical-frame frame-size-${visualFrameSizeClass} ${collageOrientationClass}`}>
                  <div
                    className="frame-moulding-outer"
                    style={{
                      position: 'relative',
                      padding: borderStyle === 'none' ? 0 : undefined,
                      background:
                        borderStyle === 'none'
                          ? 'transparent'
                          : activeBorderMeta.bg || defaultFrameBorder,
                      boxShadow:
                        borderStyle === 'none'
                          ? '0 22px 46px -12px rgba(0, 0, 0, 0.35)'
                          : borderStyle === 'white'
                          ? '0 24px 52px -12px rgba(0, 0, 0, 0.28), inset 0 0 0 1px #cbd5e1'
                          : '0 32px 64px -12px rgba(0, 0, 0, 0.65), 0 14px 28px rgba(0, 0, 0, 0.4), inset 0 2px 4px rgba(255, 255, 255, 0.45), inset 0 -3px 6px rgba(0, 0, 0, 0.55)',
                    }}
                  >
                    <div
                      className="frame-inner-fillet"
                      style={{
                        padding: borderStyle === 'dual' ? 6 : borderStyle === 'none' ? 0 : undefined,
                        background: borderStyle === 'dual' ? '#ffffff' : undefined,
                        boxShadow: borderStyle === 'dual' ? 'inset 0 0 0 1px #e2e8f0' : undefined,
                      }}
                    >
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
                          onClick={() => {
                            if (!isMultiGridProduct && collagePhotos.length === 0 && canUploadPhoto && !effectiveCustomPhoto) {
                              singleUploadInputRef.current?.click();
                            }
                          }}
                          onPointerDown={
                            !isMultiGridProduct && collagePhotos.length <= 1 && effectiveCustomPhoto
                              ? handlePhotoPointerDown
                              : undefined
                          }
                          onPointerMove={
                            !isMultiGridProduct && collagePhotos.length <= 1 && effectiveCustomPhoto
                              ? handlePhotoPointerMove
                              : undefined
                          }
                          onPointerUp={
                            !isMultiGridProduct && collagePhotos.length <= 1 && effectiveCustomPhoto
                              ? handlePhotoPointerUp
                              : undefined
                          }
                          onPointerCancel={
                            !isMultiGridProduct && collagePhotos.length <= 1 && effectiveCustomPhoto
                              ? handlePhotoPointerUp
                              : undefined
                          }
                          style={{
                            position: 'relative',
                            cursor: isMultiGridProduct || collagePhotos.length >= 2
                              ? 'default'
                              : effectiveCustomPhoto || collagePhotos.length === 1
                              ? isPanningPhoto
                                ? 'grabbing'
                                : 'grab'
                              : canUploadPhoto
                              ? 'pointer'
                              : 'default',
                            touchAction:
                              !isMultiGridProduct && collagePhotos.length <= 1 && effectiveCustomPhoto
                                ? 'none'
                                : 'auto',
                            background: collageLayout === 'polaroid' ? '#faf8f5' : undefined,
                          }}
                          title={
                            isMultiGridProduct
                              ? 'Click any grid slot to upload & adjust photo'
                              : effectiveCustomPhoto
                              ? 'Drag photo to adjust position'
                              : canUploadPhoto
                              ? 'Click to upload your photo'
                              : undefined
                          }
                        >
                          {isMultiGridProduct || collagePhotos.length >= 2 ? (
                            (() => {
                              const totalSlots = Math.max(requiredGridCount, collagePhotos.length);
                              const layoutSpec = getProductCollageLayout(product.title, totalSlots);
                              const syncedPhotos = activeUnit.unitPhoto ? [activeUnit.unitPhoto] : customPhotos;
                              const hasAnyPhoto =
                                collagePhotos.some((cp) => Boolean(cp?.src)) ||
                                (isMultiGridProduct && syncedPhotos.length > 0);

                              if (!hasAnyPhoto) {
                                return (
                                  <div
                                    style={{
                                      position: 'relative',
                                      width: '100%',
                                      height: '100%',
                                      background: '#ffffff',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                    }}
                                  >
                                    <img
                                      src={product.image}
                                      alt={product.title}
                                      className="frame-photo-print"
                                      draggable={false}
                                      referrerPolicy="no-referrer"
                                      style={{
                                        width: '100%',
                                        height: '100%',
                                        objectFit: 'cover',
                                        display: 'block',
                                        background: '#ffffff',
                                        transform:
                                          layoutSpec.orientation === 'landscape'
                                            ? 'scale(1.34)'
                                            : 'scale(1.36)',
                                        transformOrigin: 'center center',
                                      }}
                                    />
                                    {/* Clickable hotspot grid matching exact collage layout (no upload icons) */}
                                    <div
                                      style={{
                                        position: 'absolute',
                                        inset: '4%',
                                        display: 'grid',
                                        gridTemplateColumns: `repeat(${layoutSpec.cols}, minmax(0, 1fr))`,
                                        gridTemplateRows: `repeat(${layoutSpec.rows}, minmax(0, 1fr))`,
                                        gap: 4,
                                        zIndex: 4,
                                      }}
                                    >
                                      {layoutSpec.cells.map((cell, cIdx) => (
                                        <button
                                          key={`hotspot-slot-${cIdx}`}
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            openGridSlotPicker(cIdx);
                                          }}
                                          title={`Click to upload photo #${cIdx + 1}`}
                                          aria-label={`Upload photo ${cIdx + 1}`}
                                          style={{
                                            gridColumn: `${cell.colStart} / span ${cell.colSpan}`,
                                            gridRow: `${cell.rowStart} / span ${cell.rowSpan}`,
                                            background: 'transparent',
                                            border: '1px solid transparent',
                                            borderRadius: 4,
                                            cursor: 'pointer',
                                            padding: 0,
                                            transition: 'background 0.18s ease, border-color 0.18s ease',
                                          }}
                                          onMouseEnter={(e) => {
                                            e.currentTarget.style.background = 'rgba(254, 243, 199, 0.22)';
                                            e.currentTarget.style.borderColor = 'rgba(212, 175, 55, 0.75)';
                                          }}
                                          onMouseLeave={(e) => {
                                            e.currentTarget.style.background = 'transparent';
                                            e.currentTarget.style.borderColor = 'transparent';
                                          }}
                                        />
                                      ))}
                                    </div>
                                  </div>
                                );
                              }

                              return (
                                <div
                                  style={{
                                    width: '100%',
                                    height: '100%',
                                    display: 'grid',
                                    gridTemplateColumns: `repeat(${layoutSpec.cols}, minmax(0, 1fr))`,
                                    gridTemplateRows: `repeat(${layoutSpec.rows}, minmax(0, 1fr))`,
                                    gap: `${collageGap}px`,
                                    padding: `${collageGap}px`,
                                    boxSizing: 'border-box',
                                    background: collageLayout === 'polaroid' ? '#fdfbf7' : '#ffffff',
                                  }}
                                >
                                  {layoutSpec.cells.map((cell, cIdx) => {
                                    const cPhoto = collagePhotos[cIdx];
                                    const slotSrc = isMultiGridProduct
                                      ? resolvePdpSlotSrc(cIdx, collagePhotos, syncedPhotos)
                                      : cPhoto?.src || '';
                                    const isSlotSelected = selectedGridSlotIdx === cIdx;
                                    const slotPan = cPhoto?.pan || { x: 0, y: 0 };
                                    const slotZoom = cPhoto?.zoom || 1;

                                    return (
                                      <div
                                        key={cPhoto?.id || `slot-${cIdx}-${slotSrc ? 'filled' : 'empty'}`}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          if (slotDragRef.current.moved) {
                                            slotDragRef.current.moved = false;
                                            return;
                                          }
                                          if (!slotSrc) {
                                            openGridSlotPicker(cIdx);
                                          } else if (!cPhoto?.src && isSlotSelected) {
                                            openGridSlotPicker(cIdx);
                                          } else {
                                            sounds.playPop(500);
                                            setSelectedGridSlotIdx(cIdx);
                                          }
                                        }}
                                        onPointerDown={(e) => {
                                          if (!slotSrc) return;
                                          e.stopPropagation();
                                          setSelectedGridSlotIdx(cIdx);
                                          setPanningSlotIdx(cIdx);
                                          slotDragRef.current = {
                                            idx: cIdx,
                                            startX: e.clientX,
                                            startY: e.clientY,
                                            origX: slotPan.x,
                                            origY: slotPan.y,
                                            moved: false,
                                          };
                                          try {
                                            e.currentTarget.setPointerCapture(e.pointerId);
                                          } catch {}
                                        }}
                                        onPointerMove={(e) => {
                                          if (panningSlotIdx !== cIdx || !slotSrc) return;
                                          const rect = e.currentTarget.getBoundingClientRect();
                                          if (!rect.width || !rect.height) return;
                                          const dx = ((e.clientX - slotDragRef.current.startX) / rect.width) * 100;
                                          const dy = ((e.clientY - slotDragRef.current.startY) / rect.height) * 100;
                                          if (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5) {
                                            slotDragRef.current.moved = true;
                                          }
                                          const nx = Math.max(-45, Math.min(45, Math.round(slotDragRef.current.origX + dx)));
                                          const ny = Math.max(-45, Math.min(45, Math.round(slotDragRef.current.origY + dy)));
                                          setCollagePhotos((prev) => {
                                            const seeded = materializeCollageSlots(prev);
                                            return seeded.map((it, i) =>
                                              i === cIdx ? { ...it, pan: { x: nx, y: ny } } : it
                                            );
                                          });
                                        }}
                                        onPointerUp={(e) => {
                                          if (panningSlotIdx === cIdx) {
                                            setPanningSlotIdx(null);
                                            try {
                                              e.currentTarget.releasePointerCapture(e.pointerId);
                                            } catch {}
                                          }
                                        }}
                                        onPointerCancel={() => setPanningSlotIdx(null)}
                                        style={{
                                          position: 'relative',
                                          overflow: 'hidden',
                                          gridColumn: `${cell.colStart} / span ${cell.colSpan}`,
                                          gridRow: `${cell.rowStart} / span ${cell.rowSpan}`,
                                          borderRadius: collageLayout === 'polaroid' ? 6 : 4,
                                          padding: collageLayout === 'polaroid' ? '4px 4px 10px' : 0,
                                          background: slotSrc ? '#ffffff' : '#faf8f5',
                                          border: slotSrc
                                            ? isSlotSelected
                                              ? '2px solid #b45309'
                                              : '1px solid rgba(180,140,54,0.25)'
                                            : '1px dashed rgba(180, 140, 54, 0.45)',
                                          cursor: slotSrc ? (panningSlotIdx === cIdx ? 'grabbing' : 'grab') : 'pointer',
                                          touchAction: slotSrc ? 'none' : 'auto',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          boxShadow:
                                            collageLayout === 'polaroid'
                                              ? '0 3px 10px rgba(0,0,0,0.16)'
                                              : undefined,
                                        }}
                                      >
                                        {slotSrc ? (
                                          <>
                                            <img
                                              src={slotSrc}
                                              alt={`Grid Photo ${cIdx + 1}`}
                                              draggable={false}
                                              style={{
                                                width: '100%',
                                                height: '100%',
                                                objectFit: 'cover',
                                                display: 'block',
                                                transform: `translate(${slotPan.x}%, ${slotPan.y}%) scale(${slotZoom})`,
                                                transition: panningSlotIdx === cIdx ? 'none' : 'transform 0.14s ease-out',
                                              }}
                                            />
                                            {isSlotSelected && (
                                              <button
                                                type="button"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  openGridSlotPicker(cIdx);
                                                }}
                                                title="Change photo in this slot"
                                                style={{
                                                  position: 'absolute',
                                                  bottom: 4,
                                                  right: 4,
                                                  border: 'none',
                                                  borderRadius: 999,
                                                  background: 'rgba(255,255,255,0.92)',
                                                  color: '#78350f',
                                                  fontSize: 9,
                                                  fontWeight: 800,
                                                  padding: '2px 7px',
                                                  cursor: 'pointer',
                                                  boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                                                }}
                                              >
                                                Change
                                              </button>
                                            )}
                                          </>
                                        ) : (
                                          <span
                                            style={{
                                              color: '#92400e',
                                              fontSize: cell.isLarge ? 12 : 10,
                                              fontWeight: 700,
                                              textAlign: 'center',
                                              padding: 4,
                                              lineHeight: 1.2,
                                            }}
                                          >
                                            {cell.isLarge ? 'Upload Your Photo' : `Photo ${cIdx + 1}`}
                                          </span>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              );
                            })()
                          ) : (
                            <>
                              <img
                                src={collagePhotos[0]?.src || effectiveCustomPhoto || product.image}
                                alt={product.title}
                                className="frame-photo-print"
                                draggable={false}
                                referrerPolicy="no-referrer"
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
                                    : {
                                        objectFit: 'cover',
                                        background: '#ffffff',
                                        transform: 'scale(1.18)',
                                        transformOrigin: 'center center',
                                      }
                                }
                              />
                            </>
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
              /* Clean Product Image Stage (Auto-fits uploaded photos onto Keychains, Stands, Magnets, Tags, Phone Covers, Mugs, Albums & Clocks) */
              <div
                className="pdp-v2-room-canvas pdp-clean-product-stage"
                onWheel={handleStageWheel}
                onTouchStart={handleStageTouchStart}
                onTouchMove={handleStageTouchMove}
                onTouchEnd={handleStageTouchEnd}
                onClick={() => {
                  if (!canUploadPhoto) return;
                  if (isMultiGridProduct) {
                    const hasAnyPerSlot = Array.from({ length: requiredGridCount }, (_, i) =>
                      Boolean(resolvePdpSlotSrc(i))
                    ).some(Boolean);
                    if (!hasAnyPerSlot) openGridSlotPicker(0);
                  } else if (!effectiveCustomPhoto) {
                    singleUploadInputRef.current?.click();
                  }
                }}
                style={{
                  cursor:
                    canUploadPhoto && (!isMultiGridProduct ? !effectiveCustomPhoto : false)
                      ? 'pointer'
                      : undefined,
                }}
                title={canUploadPhoto && !effectiveCustomPhoto ? 'Click to upload your photo' : undefined}
              >
                {(() => {
                  const studioKind = canUploadPhoto
                    ? getStudioMockupKind(product.category, product.title)
                    : null;
                  const syncedPhotos = activeUnit.unitPhoto ? [activeUnit.unitPhoto] : customPhotos;
                  const resolvedPerGrid = isMultiGridProduct
                    ? Array.from({ length: requiredGridCount }, (_, i) =>
                        resolvePdpSlotSrc(i, collagePhotos, syncedPhotos)
                      )
                    : syncedPhotos.length > 0
                    ? syncedPhotos
                    : effectiveCustomPhoto
                    ? [effectiveCustomPhoto]
                    : [];
                  const studioPhotos = resolvedPerGrid;
                  const hasAnyMultiSrc = isMultiGridProduct && resolvedPerGrid.some(Boolean);

                  const multiSlotHandlers = isMultiGridProduct
                    ? {
                        slotTransforms: Array.from({ length: requiredGridCount }, (_, i) => ({
                          zoom: collagePhotos[i]?.zoom || 1,
                          pan: collagePhotos[i]?.pan || { x: 0, y: 0 },
                        })),
                        selectedSlotIdx: selectedGridSlotIdx,
                        panningSlotIdx,
                        onSlotClick: (cIdx: number, e: React.MouseEvent<HTMLDivElement>) => {
                          e.stopPropagation();
                          if (slotDragRef.current.moved) {
                            slotDragRef.current.moved = false;
                            return;
                          }
                          const slotHasSrc = Boolean(resolvePdpSlotSrc(cIdx, collagePhotos, syncedPhotos));
                          if (!slotHasSrc || selectedGridSlotIdx === cIdx) {
                            openGridSlotPicker(cIdx);
                          } else {
                            sounds.playPop(500);
                            setSelectedGridSlotIdx(cIdx);
                          }
                        },
                        onSlotPointerDown: (cIdx: number, e: React.PointerEvent<HTMLDivElement>) => {
                          e.stopPropagation();
                          const slotPan = collagePhotos[cIdx]?.pan || { x: 0, y: 0 };
                          setSelectedGridSlotIdx(cIdx);
                          setPanningSlotIdx(cIdx);
                          slotDragRef.current = {
                            idx: cIdx,
                            startX: e.clientX,
                            startY: e.clientY,
                            origX: slotPan.x,
                            origY: slotPan.y,
                            moved: false,
                          };
                          try {
                            e.currentTarget.setPointerCapture(e.pointerId);
                          } catch {}
                        },
                        onSlotPointerMove: (cIdx: number, e: React.PointerEvent<HTMLDivElement>) => {
                          if (panningSlotIdx !== cIdx || pinchRef.current.active) return;
                          const rect = e.currentTarget.getBoundingClientRect();
                          if (!rect.width || !rect.height) return;
                          const rawPxX = e.clientX - slotDragRef.current.startX;
                          const rawPxY = e.clientY - slotDragRef.current.startY;
                          const dx = (rawPxX / rect.width) * 100;
                          const dy = (rawPxY / rect.height) * 100;
                          if (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5) {
                            slotDragRef.current.moved = true;
                          }
                          const nx = Math.max(-45, Math.min(45, Math.round(slotDragRef.current.origX + dx)));
                          const ny = Math.max(-45, Math.min(45, Math.round(slotDragRef.current.origY + dy)));
                          setCollagePhotos((prev) => {
                            const seeded = materializeCollageSlots(prev);
                            return seeded.map((it, i) => {
                              if (i !== cIdx) return it;
                              const nextZoom = Math.hypot(rawPxX, rawPxY) > 5 && (it.zoom || 1) < 1.12 ? 1.15 : (it.zoom || 1);
                              return { ...it, zoom: nextZoom, pan: { x: nx, y: ny } };
                            });
                          });
                        },
                        onSlotPointerUp: (cIdx: number, e: React.PointerEvent<HTMLDivElement>) => {
                          if (panningSlotIdx === cIdx) {
                            setPanningSlotIdx(null);
                            try {
                              e.currentTarget.releasePointerCapture(e.pointerId);
                            } catch {}
                          }
                        },
                        onSlotChangeClick: (cIdx: number, e: React.MouseEvent<HTMLButtonElement>) => {
                          e.stopPropagation();
                          openGridSlotPicker(cIdx);
                        },
                      }
                    : {};

                  if (isClockProduct && (hasAnyMultiSrc || (!isMultiGridProduct && studioPhotos.length > 0))) {
                    const resolvedClockPhotos = isMultiGridProduct ? resolvedPerGrid : studioPhotos;
                    return (
                      <div style={{ position: 'relative', zIndex: 2, width: '100%', height: '100%' }}>
                        <ClockPhotoDialPreview
                          titleOrId={`${product.id} ${product.title}`}
                          photoSrc={resolvedClockPhotos[0] || ''}
                          photos={resolvedClockPhotos}
                          zoom={effectiveZoom}
                          pan={effectivePan}
                          onPointerDown={!isMultiGridProduct ? handlePhotoPointerDown : undefined}
                          onPointerMove={!isMultiGridProduct ? handlePhotoPointerMove : undefined}
                          onPointerUp={!isMultiGridProduct ? handlePhotoPointerUp : undefined}
                          isDragging={isPanningPhoto}
                          {...multiSlotHandlers}
                        />
                      </div>
                    );
                  }

                  if (
                    canUploadPhoto &&
                    activeTemplate &&
                    activeTemplate.slots.length > 0 &&
                    (hasAnyMultiSrc || (!isMultiGridProduct && studioPhotos.some(Boolean)) || (isMultiGridProduct && activeTemplate.slots.length > 1))
                  ) {
                    const slotCount = activeTemplate.slots.length;
                    const resolvedStagePhotos =
                      slotCount > 1
                        ? Array.from({ length: slotCount }, (_, i) =>
                            resolvePdpSlotSrc(i, collagePhotos, syncedPhotos)
                          )
                        : studioPhotos;
                    return (
                      <div style={{ position: 'relative', zIndex: 2, width: '100%', height: '100%' }}>
                        <MockupSlotStage
                          key={product.id}
                          product={product}
                          mockupImage={activeTemplate.mockupAssetUrl || product.image}
                          decorationAssetUrl={activeTemplate.decorationAssetUrl}
                          renderClockOverlay={activeTemplate.renderClockOverlay}
                          frameBorderStyle={isPhotoFrameCatalog ? borderStyle : 'none'}
                          canvasWidth={activeTemplate.canvasWidth}
                          canvasHeight={activeTemplate.canvasHeight}
                          slots={activeTemplate.slots}
                          photos={resolvedStagePhotos}
                          zoom={effectiveZoom}
                          pan={effectivePan}
                          compact={false}
                          onPointerDown={slotCount <= 1 ? handlePhotoPointerDown : undefined}
                          onPointerMove={slotCount <= 1 ? handlePhotoPointerMove : undefined}
                          onPointerUp={slotCount <= 1 ? handlePhotoPointerUp : undefined}
                          onWheel={handleStageWheel}
                          onTouchStart={handleStageTouchStart}
                          onTouchMove={handleStageTouchMove}
                          onTouchEnd={handleStageTouchEnd}
                          {...(slotCount > 1 ? multiSlotHandlers : {})}
                        />
                      </div>
                    );
                  }

                  if (studioKind && (hasAnyMultiSrc || (!isMultiGridProduct && studioPhotos.some(Boolean)))) {
                    const resolvedStudioPhotos = isMultiGridProduct ? resolvedPerGrid : studioPhotos;
                    return (
                      <div style={{ position: 'relative', zIndex: 2, width: '100%', height: '100%' }}>
                        <ProductStudioMockup
                          kind={studioKind}
                          productId={product.id}
                          title={product.title}
                          category={product.category}
                          photos={resolvedStudioPhotos}
                          zoom={effectiveZoom}
                          pan={effectivePan}
                          onPointerDown={!isMultiGridProduct ? handlePhotoPointerDown : undefined}
                          onPointerMove={!isMultiGridProduct ? handlePhotoPointerMove : undefined}
                          onPointerUp={!isMultiGridProduct ? handlePhotoPointerUp : undefined}
                          isDragging={isPanningPhoto}
                          {...multiSlotHandlers}
                        />
                      </div>
                    );
                  }

                  const overlaySpec = canUploadPhoto
                    ? getProductPhotoOverlaySpec(product.category, product.title)
                    : null;
                  const hasAnyMultiPhoto =
                    isMultiGridProduct &&
                    (collagePhotos.some((c) => Boolean(c?.src)) || syncedPhotos.length > 0);
                  const showSingleOverlay =
                    Boolean(overlaySpec?.useOverlay) && !isMultiGridProduct && Boolean(effectiveCustomPhoto);
                  const showMultiOverlay = Boolean(overlaySpec?.useOverlay) && isMultiGridProduct;
                  const useSvgCutout =
                    showSingleOverlay &&
                    overlaySpec &&
                    (overlaySpec.svgHeart ||
                      [
                        '4-leaf',
                        'drop',
                        'balloon',
                        'bean',
                        'cloud',
                        'starburst',
                        'octagon',
                        'pentagon',
                        'hexagon',
                        'diamond',
                        'triangle',
                        'arch',
                      ].includes(overlaySpec.cutoutShape));
                  const svgCutPath =
                    (overlaySpec && CUTOUT_SVG_PATHS[overlaySpec.cutoutShape]) || PRODUCT_HEART_SVG_PATH;

                  if (!overlaySpec || (!overlaySpec.useOverlay && !isMultiGridProduct)) {
                    return (
                      <div
                        onPointerDown={effectiveCustomPhoto ? handlePhotoPointerDown : undefined}
                        onPointerMove={effectiveCustomPhoto ? handlePhotoPointerMove : undefined}
                        onPointerUp={effectiveCustomPhoto ? handlePhotoPointerUp : undefined}
                        onPointerCancel={effectiveCustomPhoto ? handlePhotoPointerUp : undefined}
                        style={{
                          position: 'relative',
                          zIndex: 2,
                          width: '100%',
                          height: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          overflow: 'hidden',
                          cursor: effectiveCustomPhoto
                            ? isPanningPhoto
                              ? 'grabbing'
                              : 'grab'
                            : canUploadPhoto
                            ? 'pointer'
                            : 'default',
                          touchAction: effectiveCustomPhoto ? 'none' : 'auto',
                        }}
                      >
                        <img
                          src={effectiveCustomPhoto && canUploadPhoto ? effectiveCustomPhoto : product.image}
                          alt={product.title}
                          className="pdp-clean-product-img"
                          draggable={false}
                          referrerPolicy="no-referrer"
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
                    );
                  }

                  const layoutSpec = isMultiGridProduct
                    ? getProductCollageLayout(product.title, requiredGridCount)
                    : null;

                  return (
                    <div
                      style={{
                        position: 'relative',
                        zIndex: 2,
                        width: '100%',
                        height: '100%',
                        containerType: 'size',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          position: 'relative',
                          width: 'min(100cqw, 100cqh)',
                          height: 'min(100cqw, 100cqh)',
                          flexShrink: 0,
                        }}
                      >
                        <img
                          src={product.image}
                          alt={product.title}
                          className="pdp-clean-product-img"
                          draggable={false}
                          referrerPolicy="no-referrer"
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'contain',
                            cursor: canUploadPhoto && !effectiveCustomPhoto && !isMultiGridProduct ? 'pointer' : undefined,
                          }}
                        />

                        {(showSingleOverlay || showMultiOverlay) && overlaySpec && (
                          <div
                            onClick={(e) => {
                              if (isMultiGridProduct && !hasAnyMultiPhoto) {
                                e.stopPropagation();
                                openGridSlotPicker(0);
                              }
                            }}
                            style={{
                              position: 'absolute',
                              top: `${overlaySpec.box.top}%`,
                              left: `${overlaySpec.box.left}%`,
                              width: `${overlaySpec.box.width}%`,
                              height: `${overlaySpec.box.height}%`,
                              zIndex: 3,
                              filter:
                                showSingleOverlay || hasAnyMultiPhoto
                                  ? 'drop-shadow(0 10px 22px rgba(28, 25, 23, 0.28))'
                                  : undefined,
                            }}
                          >
                            {useSvgCutout && effectiveCustomPhoto ? (
                              <div
                                onPointerDown={handlePhotoPointerDown}
                                onPointerMove={handlePhotoPointerMove}
                                onPointerUp={handlePhotoPointerUp}
                                onPointerCancel={handlePhotoPointerUp}
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  cursor: isPanningPhoto ? 'grabbing' : 'grab',
                                  touchAction: 'none',
                                }}
                                title="Drag photo to adjust position"
                              >
                                <svg viewBox="0 0 100 100" style={{ width: '100%', height: '100%', display: 'block' }}>
                                  <defs>
                                    <clipPath id="pdp-clean-cutout-clip">
                                      <path d={svgCutPath} />
                                    </clipPath>
                                  </defs>
                                  <g clipPath="url(#pdp-clean-cutout-clip)">
                                    <image
                                      href={effectiveCustomPhoto}
                                      x={effectivePan.x * 0.5}
                                      y={effectivePan.y * 0.5}
                                      width="100"
                                      height="100"
                                      preserveAspectRatio="xMidYMid slice"
                                      style={{
                                        transformOrigin: '50px 50px',
                                        transform: `scale(${effectiveZoom})`,
                                      }}
                                    />
                                    <rect x="0" y="0" width="100" height="100" fill="rgba(255,255,255,0.06)" />
                                  </g>
                                  <path
                                    d={svgCutPath}
                                    fill="none"
                                    stroke="rgba(255,255,255,0.9)"
                                    strokeWidth="2.5"
                                  />
                                </svg>
                              </div>
                            ) : showSingleOverlay && effectiveCustomPhoto ? (
                              <div
                                onPointerDown={handlePhotoPointerDown}
                                onPointerMove={handlePhotoPointerMove}
                                onPointerUp={handlePhotoPointerUp}
                                onPointerCancel={handlePhotoPointerUp}
                                style={{
                                  position: 'relative',
                                  width: '100%',
                                  height: '100%',
                                  overflow: 'hidden',
                                  borderRadius: overlaySpec.borderRadius,
                                  clipPath: overlaySpec.clipPath,
                                  background: '#ffffff',
                                  cursor: isPanningPhoto ? 'grabbing' : 'grab',
                                  touchAction: 'none',
                                }}
                                title="Drag photo to adjust position"
                              >
                                <img
                                  src={effectiveCustomPhoto}
                                  alt={product.title}
                                  draggable={false}
                                  style={{
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover',
                                    display: 'block',
                                    transform: `translate(${effectivePan.x}%, ${effectivePan.y}%) scale(${effectiveZoom})`,
                                    transition: isPanningPhoto ? 'none' : 'transform 0.14s ease-out',
                                  }}
                                />
                                <div
                                  style={{
                                    position: 'absolute',
                                    inset: 0,
                                    pointerEvents: 'none',
                                    borderRadius: overlaySpec.borderRadius,
                                    clipPath: overlaySpec.clipPath,
                                    ...getOverlaySurfaceOverlayStyle(overlaySpec.surfaceStyle),
                                  }}
                                />
                              </div>
                            ) : isMultiGridProduct && layoutSpec ? (
                              <div
                                style={{
                                  position: 'relative',
                                  width: '100%',
                                  height: '100%',
                                  overflow: 'hidden',
                                  borderRadius: overlaySpec.borderRadius,
                                  clipPath: overlaySpec.clipPath,
                                  background: hasAnyMultiPhoto ? '#ffffff' : 'transparent',
                                  display: 'grid',
                                  gridTemplateColumns: `repeat(${layoutSpec.cols}, minmax(0, 1fr))`,
                                  gridTemplateRows: `repeat(${layoutSpec.rows}, minmax(0, 1fr))`,
                                  gap: hasAnyMultiPhoto ? `${collageGap}px` : '4px',
                                  padding: hasAnyMultiPhoto ? `${collageGap}px` : '2px',
                                  boxSizing: 'border-box',
                                }}
                              >
                                {layoutSpec.cells.map((cell, cIdx) => {
                                  const cPhoto = collagePhotos[cIdx];
                                  const slotSrc = resolvePdpSlotSrc(cIdx, collagePhotos, syncedPhotos);
                                  const isSlotSelected = selectedGridSlotIdx === cIdx;
                                  const slotPan = cPhoto?.pan || { x: 0, y: 0 };
                                  const slotZoom = cPhoto?.zoom || 1;

                                  return (
                                    <div
                                      key={cPhoto?.id || `clean-slot-${cIdx}-${slotSrc ? 'on' : 'off'}`}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (slotDragRef.current.moved) {
                                          slotDragRef.current.moved = false;
                                          return;
                                        }
                                        if (!slotSrc) {
                                          openGridSlotPicker(cIdx);
                                        } else if (!cPhoto?.src && isSlotSelected) {
                                          openGridSlotPicker(cIdx);
                                        } else {
                                          sounds.playPop(500);
                                          setSelectedGridSlotIdx(cIdx);
                                        }
                                      }}
                                      onPointerDown={(e) => {
                                        if (!slotSrc) return;
                                        e.stopPropagation();
                                        setSelectedGridSlotIdx(cIdx);
                                        setPanningSlotIdx(cIdx);
                                        slotDragRef.current = {
                                          idx: cIdx,
                                          startX: e.clientX,
                                          startY: e.clientY,
                                          origX: slotPan.x,
                                          origY: slotPan.y,
                                          moved: false,
                                        };
                                        try {
                                          e.currentTarget.setPointerCapture(e.pointerId);
                                        } catch {}
                                      }}
                                      onPointerMove={(e) => {
                                        if (panningSlotIdx !== cIdx || !slotSrc) return;
                                        const rect = e.currentTarget.getBoundingClientRect();
                                        if (!rect.width || !rect.height) return;
                                        const dx = ((e.clientX - slotDragRef.current.startX) / rect.width) * 100;
                                        const dy = ((e.clientY - slotDragRef.current.startY) / rect.height) * 100;
                                        if (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5) {
                                          slotDragRef.current.moved = true;
                                        }
                                        const nx = Math.max(-45, Math.min(45, Math.round(slotDragRef.current.origX + dx)));
                                        const ny = Math.max(-45, Math.min(45, Math.round(slotDragRef.current.origY + dy)));
                                        setCollagePhotos((prev) => {
                                          const seeded = materializeCollageSlots(prev);
                                          return seeded.map((it, i) =>
                                            i === cIdx ? { ...it, pan: { x: nx, y: ny } } : it
                                          );
                                        });
                                      }}
                                      onPointerUp={(e) => {
                                        if (panningSlotIdx === cIdx) {
                                          setPanningSlotIdx(null);
                                          try {
                                            e.currentTarget.releasePointerCapture(e.pointerId);
                                          } catch {}
                                        }
                                      }}
                                      onPointerCancel={() => setPanningSlotIdx(null)}
                                      style={{
                                        position: 'relative',
                                        overflow: 'hidden',
                                        gridColumn: `${cell.colStart} / span ${cell.colSpan}`,
                                        gridRow: `${cell.rowStart} / span ${cell.rowSpan}`,
                                        borderRadius: overlaySpec.cellBorderRadius || '4px',
                                        background: slotSrc ? '#ffffff' : 'rgba(255, 255, 255, 0.08)',
                                        border: slotSrc
                                          ? isSlotSelected
                                            ? '2px solid #b45309'
                                            : '1px solid rgba(180,140,54,0.28)'
                                          : '1px dashed rgba(180, 140, 54, 0.45)',
                                        cursor: slotSrc ? (panningSlotIdx === cIdx ? 'grabbing' : 'grab') : 'pointer',
                                        touchAction: slotSrc ? 'none' : 'auto',
                                      }}
                                      title={slotSrc ? 'Drag to adjust or tap Change' : `Click to upload photo #${cIdx + 1}`}
                                    >
                                      {slotSrc && (
                                        <>
                                          <img
                                            src={slotSrc}
                                            alt={`Grid Photo ${cIdx + 1}`}
                                            draggable={false}
                                            style={{
                                              width: '100%',
                                              height: '100%',
                                              objectFit: 'cover',
                                              display: 'block',
                                              transform: `translate(${slotPan.x}%, ${slotPan.y}%) scale(${slotZoom})`,
                                              transition: panningSlotIdx === cIdx ? 'none' : 'transform 0.14s ease-out',
                                            }}
                                          />
                                          {isSlotSelected && (
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                openGridSlotPicker(cIdx);
                                              }}
                                              title="Change photo in this slot"
                                              style={{
                                                position: 'absolute',
                                                bottom: 4,
                                                right: 4,
                                                border: 'none',
                                                borderRadius: 999,
                                                background: 'rgba(255,255,255,0.94)',
                                                color: '#78350f',
                                                fontSize: 9,
                                                fontWeight: 800,
                                                padding: '2px 7px',
                                                cursor: 'pointer',
                                                boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                                              }}
                                            >
                                              Change
                                            </button>
                                          )}
                                        </>
                                      )}
                                    </div>
                                  );
                                })}
                                {hasAnyMultiPhoto && (
                                  <div
                                    style={{
                                      position: 'absolute',
                                      inset: 0,
                                      pointerEvents: 'none',
                                      borderRadius: overlaySpec.borderRadius,
                                      clipPath: overlaySpec.clipPath,
                                      ...getOverlaySurfaceOverlayStyle(overlaySpec.surfaceStyle),
                                    }}
                                  />
                                )}
                              </div>
                            ) : null}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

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

          {/* CHOOSE A DESIGN + Frame Border Switcher (Directly below product preview so everything fits in one viewport!) */}
          {isPhotoFrameCatalog && (
            <div
              style={{
                marginTop: 10,
                padding: '10px 12px',
                borderRadius: 14,
                background: '#ffffff',
                border: '1px solid #e7e5e4',
                boxShadow: '0 4px 16px rgba(0, 0, 0, 0.04)',
                minWidth: 0,
                maxWidth: '100%',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 6,
                }}
              >
                <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.07em', color: '#44403c', textTransform: 'uppercase' }}>
                  Choose a Design
                </span>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#b45309' }}>
                  {designFramePool.length} Styles
                </span>
              </div>

              {/* Filter Tabs: All | Collage | Square | Couple | Wedding | Portrait | Landscape | Dual Border */}
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', paddingBottom: 4 }}>
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'collage', label: 'Collage' },
                    { id: 'square', label: 'Square' },
                    { id: 'couple', label: 'Couple' },
                    { id: 'wedding', label: 'Wedding' },
                    { id: 'portrait', label: 'Portrait' },
                    { id: 'landscape', label: 'Landscape' },
                    { id: 'dual-border', label: 'Dual Border' },
                  ] as const
                ).map((tab) => {
                  const active = designFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        sounds.playPop(500);
                        setDesignFilter(tab.id);
                      }}
                      style={{
                        flexShrink: 0,
                        padding: '4px 10px',
                        borderRadius: 999,
                        border: active ? '1px solid #b91c1c' : '1px solid #e7e5e4',
                        background: active ? '#dc2626' : '#faf8f5',
                        color: active ? '#ffffff' : '#44403c',
                        fontSize: 10.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Horizontal Thumbnail Switcher (Contained strictly within column; swaps product in place!) */}
              <div style={{ width: '100%', overflowX: 'auto', padding: '4px 0 3px' }}>
                <div style={{ display: 'flex', gap: 7, width: 'max-content' }}>
                  {designFramePool.map((item) => {
                    const isCur = item.id === product?.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (isCur) return;
                          sounds.playPop(540);
                          const curTotalSlots = isMultiGridProduct ? requiredGridCount : 1;
                          const curPool = activeUnit.unitPhoto ? [activeUnit.unitPhoto] : customPhotos;
                          const curResolved = Array.from({ length: curTotalSlots }, (_, i) => {
                            const src = isMultiGridProduct
                              ? resolvePdpSlotSrc(i, collagePhotos, curPool)
                              : effectiveCustomPhoto || '';
                            const existing = collagePhotos[i];
                            return {
                              src: src || '',
                              zoom: existing?.zoom || (curTotalSlots === 1 ? effectiveZoom : 1),
                              pan: existing?.pan || (curTotalSlots === 1 ? effectivePan : { x: 0, y: 0 }),
                            };
                          });
                          const filledPhotos = curResolved.filter((p) => Boolean(p.src));
                          const nextTpl = getTemplateForProduct(item);
                          const nextTplSlots = nextTpl?.capabilities.supportsPhotos ? nextTpl.slots.length : 1;
                          const nextCount = Math.max(detectPhotoGridCount(item.title, item.category), nextTplSlots, 1);

                          if (filledPhotos.length > 0 && filledPhotos.length >= curTotalSlots) {
                            const lastEntry = filledPhotos[filledPhotos.length - 1];
                            const mappedNext: FrameCollagePhoto[] = Array.from({ length: nextCount }, (_, k) => {
                              const sourceEntry = k < filledPhotos.length ? filledPhotos[k] : lastEntry;
                              return {
                                id: `cphoto-sw-${item.id}-${k}-${Date.now()}`,
                                src: sourceEntry.src,
                                zoom: sourceEntry.zoom || 1,
                                pan: { ...(sourceEntry.pan || { x: 0, y: 0 }) },
                              };
                            });
                            const overrideMap: Record<number, { src: string; zoom: number; pan: { x: number; y: number } }> = {};
                            mappedNext.forEach((m, k) => {
                              overrideMap[k] = { src: m.src, zoom: m.zoom, pan: m.pan || { x: 0, y: 0 } };
                            });
                            setProductAllSlotOverrides(item.id, overrideMap);
                            if (nextCount === 1) {
                              updateActiveUnit({
                                collagePhotos: [],
                                unitPhoto: mappedNext[0].src,
                                unitPhotoZoom: mappedNext[0].zoom || 1,
                                unitPhotoPan: mappedNext[0].pan || { x: 0, y: 0 },
                              });
                            } else {
                              updateActiveUnit({
                                collagePhotos: mappedNext,
                                unitPhoto: null,
                              });
                            }
                          }
                          setSelectedDesignProduct(item);
                          setSelectedGridSlotIdx(0);
                          if (typeof window !== 'undefined') {
                            window.history.replaceState(null, '', `/product/${item.id}`);
                          }
                        }}
                        title={item.title}
                        style={{
                          flexShrink: 0,
                          width: 48,
                          height: 48,
                          borderRadius: 8,
                          padding: 2,
                          background: '#ffffff',
                          border: isCur ? '2.5px solid #18181b' : '1px solid #e5e7eb',
                          boxShadow: isCur ? '0 3px 10px rgba(0,0,0,0.16)' : undefined,
                          cursor: isCur ? 'default' : 'pointer',
                          overflow: 'hidden',
                          position: 'relative',
                        }}
                      >
                        <img
                          src={item.image}
                          alt={item.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', borderRadius: 4 }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Universal Frame Border Color & Style (All Photo Frames & Acrylic Frames) */}
              <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px dashed #e7e5e4' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span style={{ fontSize: 11, fontWeight: 800, color: '#44403c' }}>
                    Frame Border:
                  </span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#92400e' }}>
                    {activeBorderMeta.label}
                  </span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {FRAME_BORDER_OPTIONS.map((opt) => {
                    const active = borderStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          sounds.playPop(500);
                          setBorderStyle(opt.id);
                        }}
                        title={opt.label}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '3px 8px',
                          borderRadius: 999,
                          border: active ? '1.5px solid #b45309' : '1px solid #e5e7eb',
                          background: active ? '#fffbeb' : '#ffffff',
                          color: active ? '#92400e' : '#57534e',
                          fontSize: 10.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <span
                          style={{
                            width: 13,
                            height: 13,
                            borderRadius: 999,
                            display: 'inline-block',
                            flexShrink: 0,
                            ...opt.swatchStyle,
                          }}
                        />
                        <span>{opt.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

        </div>

        {/* ========================================================================= */}
        {/* RIGHT COLUMN: "CUSTOMIZE YOUR FRAME" & OPTIONS CARD                       */}
        {/* ========================================================================= */}
        <div className="pdp-simple-details" style={{ minWidth: 0, maxWidth: '100%' }}>

          {/* Customization Card */}
          <div className="pdp-simple-card" style={{ minWidth: 0, maxWidth: '100%' }}>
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
                    if (customText === 'Deepak & Priya • HSCraft 2026') {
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
                maxGridPhotos={requiredGridCount > 1 ? requiredGridCount : undefined}
                selectedSlotIndex={selectedGridSlotIdx}
                onSelectSlotIndex={(idx) => {
                  if (idx !== null) setSelectedGridSlotIdx(idx);
                }}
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

            {/* 1. Matting Selector (ONLY for Photo Frame products) */}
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

            {/* 2. Dynamic Size Selector (Admin Configurable Globally & Per-Product — Interactive Size Pills) */}
            {showSizeSelector && availableSizes.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 7,
                  }}
                >
                  <div className="pdp-selector-label" style={{ marginBottom: 0 }}>
                    <Maximize className="w-4 h-4 text-amber-600" />
                    <span>Frame Size</span>
                  </div>
                  {activeSizeObj?.dimensions && (
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: '#b45309' }}>
                      {activeSizeObj.dimensions}
                    </span>
                  )}
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: `repeat(${Math.min(Math.max(availableSizes.length, 2), 4)}, minmax(0, 1fr))`,
                    gap: 6,
                  }}
                >
                  {availableSizes.map((sz) => {
                    const isActive = sz.id === resolvedFrameSizeId;
                    return (
                      <button
                        key={sz.id}
                        type="button"
                        onClick={() => {
                          sounds.playPop(500);
                          setFrameSize(sz.id);
                        }}
                        style={{
                          padding: '7px 6px',
                          borderRadius: 10,
                          border: isActive ? '1.5px solid #b45309' : '1px solid #e7e5e4',
                          background: isActive ? '#fffbeb' : '#fafaf9',
                          color: isActive ? '#92400e' : '#44403c',
                          cursor: 'pointer',
                          textAlign: 'center',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 2,
                          transition: 'all 0.15s ease',
                          boxShadow: isActive ? '0 2px 8px rgba(180, 83, 9, 0.14)' : 'none',
                        }}
                      >
                        <span style={{ fontSize: 11.5, fontWeight: 800, lineHeight: 1.2 }}>
                          {sz.dimensions || sz.label}
                        </span>
                        <span style={{ fontSize: 10, fontWeight: 600, color: isActive ? '#b45309' : '#78716c' }}>
                          {sz.extraPrice > 0 ? `+₹${sz.extraPrice.toLocaleString('en-IN')}` : sz.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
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
                  placeholder="e.g. Deepak & Priya • HSCraft 2026"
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

              {/* Photo Upload (Single or Multi-Grid) + Directional Adjust & Zoom Controls */}
              {canUploadPhoto && (
                <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px dashed #e7e5e4' }}>
                  {isMultiGridProduct ? (() => {
                    const syncedPool = activeUnit.unitPhoto ? [activeUnit.unitPhoto] : customPhotos;
                    const activeFilledCount = Array.from({ length: requiredGridCount }).filter((_, sIdx) =>
                      Boolean(resolvePdpSlotSrc(sIdx, collagePhotos, syncedPool))
                    ).length;
                    const firstEmptyIdx = Array.from({ length: requiredGridCount }).findIndex(
                      (_, sIdx) => !resolvePdpSlotSrc(sIdx, collagePhotos, syncedPool)
                    );
                    const nextOneByOneIdx =
                      firstEmptyIdx >= 0
                        ? firstEmptyIdx
                        : (selectedGridSlotIdx + 1) % Math.max(1, requiredGridCount);
                    return (
                    <>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: 8,
                          gap: 8,
                        }}
                      >
                        <span style={{ fontSize: 12, fontWeight: 800, color: '#5b21b6' }}>
                          {requiredGridCount}-Photo Grid ({activeFilledCount} / {requiredGridCount} Added)
                        </span>
                        {(collagePhotos.length > 0 || (product?.id && Object.keys(productSlotOverrides[product.id] || {}).length > 0)) && (
                          <button
                            type="button"
                            onClick={() => {
                              sounds.playPop(420);
                              setCollagePhotos([]);
                              if (product?.id) clearProductSlotOverrides(product.id);
                              setSelectedGridSlotIdx(0);
                            }}
                            style={{
                              border: 'none',
                              background: 'transparent',
                              color: '#be123c',
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {syncedPool.length > 0 ? 'Apply Master to All Grids' : 'Clear Grid'}
                          </button>
                        )}
                      </div>

                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => openGridSlotPicker(selectedGridSlotIdx)}
                          style={{
                            flex: '1 1 160px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6,
                            padding: '9px 10px',
                            borderRadius: 10,
                            background: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)',
                            border: '1.5px solid #8b5cf6',
                            color: '#4c1d95',
                            fontSize: 12,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {resolvePdpSlotSrc(selectedGridSlotIdx, collagePhotos, syncedPool)
                              ? `Replace Only Grid #${selectedGridSlotIdx + 1}`
                              : `Upload Only Grid #${selectedGridSlotIdx + 1}`}
                          </span>
                        </button>

                        {requiredGridCount > 1 && (
                          <button
                            type="button"
                            onClick={() => openGridSlotPicker(nextOneByOneIdx)}
                            title="Replace grids one by one in sequence"
                            style={{
                              padding: '9px 11px',
                              borderRadius: 10,
                              background: '#fffbeb',
                              border: '1.5px dashed #d97706',
                              color: '#92400e',
                              fontSize: 11.5,
                              fontWeight: 800,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {firstEmptyIdx >= 0
                              ? `+ Next Empty (#${nextOneByOneIdx + 1})`
                              : `Next 1-by-1 → #${nextOneByOneIdx + 1}`}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => openGridSlotPicker(null)}
                          title="Select multiple photos at once for all grids"
                          style={{
                            padding: '9px 10px',
                            borderRadius: 10,
                            background: '#ffffff',
                            border: '1px solid #d6d3d1',
                            color: '#57534e',
                            fontSize: 11.5,
                            fontWeight: 700,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          Multi-Select
                        </button>
                      </div>

                      {/* Visual 1-by-1 Grid Slot Strip: Tap thumbnail to adjust, tap Replace badge (or empty/selected tile) to swap just that grid */}
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fill, minmax(58px, 1fr))',
                          gap: 6,
                          marginTop: 9,
                        }}
                      >
                        {Array.from({ length: requiredGridCount }).map((_, sIdx) => {
                          const slotImg = resolvePdpSlotSrc(sIdx, collagePhotos, syncedPool);
                          const hasPic = Boolean(slotImg);
                          const isCur = selectedGridSlotIdx === sIdx;
                          return (
                            <div
                              key={sIdx}
                              onClick={() => {
                                if (!hasPic || isCur) {
                                  openGridSlotPicker(sIdx);
                                } else {
                                  sounds.playPop(500);
                                  setSelectedGridSlotIdx(sIdx);
                                }
                              }}
                              title={hasPic ? `Grid #${sIdx + 1}: Click to select or replace` : `Grid #${sIdx + 1}: Click to add photo`}
                              style={{
                                position: 'relative',
                                aspectRatio: '1 / 1',
                                borderRadius: 8,
                                overflow: 'hidden',
                                cursor: 'pointer',
                                border: isCur
                                  ? '2px solid #7c3aed'
                                  : hasPic
                                  ? '1px solid #ddd6fe'
                                  : '1.5px dashed #cbd5e1',
                                background: isCur ? '#ede9fe' : hasPic ? '#faf5ff' : '#ffffff',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              {hasPic ? (
                                <>
                                  <img
                                    src={slotImg}
                                    alt={`Grid ${sIdx + 1}`}
                                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                  />
                                  <span
                                    style={{
                                      position: 'absolute',
                                      top: 3,
                                      left: 3,
                                      padding: '1px 5px',
                                      borderRadius: 999,
                                      background: isCur ? '#7c3aed' : 'rgba(15,23,42,0.72)',
                                      color: '#ffffff',
                                      fontSize: 9,
                                      fontWeight: 800,
                                    }}
                                  >
                                    #{sIdx + 1}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      sounds.playPop(420);
                                      setCollagePhotos((prev) => {
                                        const seeded = materializeCollageSlots(prev);
                                        while (seeded.length <= sIdx) {
                                          seeded.push({
                                            id: `cphoto-empty-${seeded.length}-${Date.now()}`,
                                            src: '',
                                            zoom: 1,
                                            pan: { x: 0, y: 0 },
                                            empty: true,
                                          });
                                        }
                                        return seeded.map((item, i) =>
                                          i === sIdx
                                            ? {
                                                ...item,
                                                id: item?.id || `cphoto-empty-${i}-${Date.now()}`,
                                                src: '',
                                                zoom: 1,
                                                pan: { x: 0, y: 0 },
                                                empty: true,
                                              }
                                            : item
                                        );
                                      });
                                      if (product?.id) {
                                        setProductSlotOverride(product.id, sIdx, {
                                          src: '',
                                          zoom: 1,
                                          pan: { x: 0, y: 0 },
                                          empty: true,
                                        });
                                      }
                                    }}
                                    title={`Remove photo from Grid #${sIdx + 1}`}
                                    aria-label={`Remove photo from Grid ${sIdx + 1}`}
                                    style={{
                                      position: 'absolute',
                                      top: 3,
                                      right: 3,
                                      width: 17,
                                      height: 17,
                                      border: 'none',
                                      borderRadius: 999,
                                      background: 'rgba(225, 29, 72, 0.92)',
                                      color: '#ffffff',
                                      fontSize: 10,
                                      fontWeight: 900,
                                      lineHeight: 1,
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      padding: 0,
                                      cursor: 'pointer',
                                      boxShadow: '0 1px 4px rgba(0,0,0,0.28)',
                                    }}
                                  >
                                    ✕
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openGridSlotPicker(sIdx);
                                    }}
                                    title={`Replace Photo #${sIdx + 1}`}
                                    style={{
                                      position: 'absolute',
                                      bottom: 3,
                                      right: 3,
                                      border: 'none',
                                      borderRadius: 999,
                                      background: 'rgba(255,255,255,0.94)',
                                      color: '#5b21b6',
                                      fontSize: 9,
                                      fontWeight: 800,
                                      padding: '2px 5px',
                                      cursor: 'pointer',
                                      boxShadow: '0 1px 4px rgba(0,0,0,0.25)',
                                    }}
                                  >
                                    ↻
                                  </button>
                                </>
                              ) : (
                                <span
                                  style={{
                                    color: '#64748b',
                                    fontSize: 10.5,
                                    fontWeight: 800,
                                    textAlign: 'center',
                                  }}
                                >
                                  + #{sIdx + 1}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </>
                    );
                  })() : (
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={() => singleUploadInputRef.current?.click()}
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
                              : '✓ Photo Added (Click to Change)'
                            : 'Upload Your Photo (or Click Preview)'}
                        </span>
                      </button>

                      {effectiveCustomPhoto && (
                        <>
                          {singleSlotOverride && customPhoto && product?.id && (
                            <button
                              type="button"
                              onClick={() => {
                                sounds.playPop(460);
                                setProductSlotOverride(product.id, 0, null);
                              }}
                              title="Restore Master Photo for this product"
                              style={{
                                padding: '9px 10px',
                                borderRadius: 9,
                                border: '1px solid #d97706',
                                background: '#fffbeb',
                                color: '#b45309',
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: 'pointer',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              Restore Master
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              sounds.playPop(420);
                              if (activeUnit.unitPhoto) {
                                updateActiveUnit({ unitPhoto: null });
                              } else if (singleSlotOverride && product?.id) {
                                setProductSlotOverride(product.id, 0, null);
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
                        </>
                      )}
                    </div>
                  )}

                  {/* Adjust Controls: Up / Down / Left / Right + Zoom In / Out (Single OR Active Grid Slot) */}
                  {(() => {
                    const syncedPool = activeUnit.unitPhoto ? [activeUnit.unitPhoto] : customPhotos;
                    const activeMultiSrc = isMultiGridProduct
                      ? resolvePdpSlotSrc(selectedGridSlotIdx, collagePhotos, syncedPool)
                      : '';
                    const canShowAdjust =
                      (isMultiGridProduct && Boolean(activeMultiSrc)) ||
                      (!isMultiGridProduct && Boolean(effectiveCustomPhoto));
                    if (!canShowAdjust) return null;

                    const activeSlot = isMultiGridProduct ? collagePhotos[selectedGridSlotIdx] : null;
                    const activeZoomVal = isMultiGridProduct ? (activeSlot?.zoom ?? 1) : effectiveZoom;
                    return (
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
                          <span>
                            {isMultiGridProduct
                              ? `Adjust Photo #${selectedGridSlotIdx + 1} (Move & Zoom)`
                              : 'Adjust Photo (Move & Zoom)'}
                          </span>
                          <span style={{ color: '#b45309', fontFamily: 'monospace', fontWeight: 800 }}>
                            {Math.round(activeZoomVal * 100)}%
                          </span>
                        </div>

                        {/* Interactive Hand-Drag Hint + Slot Quick Switch (no bulky arrow buttons) */}
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 6,
                            marginBottom: 8,
                            flexWrap: 'wrap',
                          }}
                        >
                          <span style={{ fontSize: 11, fontWeight: 600, color: '#78716c' }}>
                            ✋ Drag directly on photo to move • Pinch / Scroll / Slider to Zoom
                          </span>

                          {isMultiGridProduct && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                              {Boolean(product?.id && productSlotOverrides[product.id]?.[selectedGridSlotIdx] && customPhotos.length > 0) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!product?.id) return;
                                    sounds.playPop(460);
                                    setProductSlotOverride(product.id, selectedGridSlotIdx, null);
                                    setCollagePhotos((prev) =>
                                      prev.map((it, i) =>
                                        i === selectedGridSlotIdx
                                          ? {
                                              ...it,
                                              src: customPhotos[i % customPhotos.length],
                                              zoom: 1,
                                              pan: { x: 0, y: 0 },
                                            }
                                          : it
                                      )
                                    );
                                  }}
                                  style={{
                                    padding: '5px 8px',
                                    borderRadius: 7,
                                    border: '1px solid #fde68a',
                                    background: '#fffbeb',
                                    color: '#b45309',
                                    fontSize: 10.5,
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                  }}
                                >
                                  Use Master
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => openGridSlotPicker(selectedGridSlotIdx)}
                                style={{
                                  padding: '5px 9px',
                                  borderRadius: 7,
                                  border: '1px solid #ddd6fe',
                                  background: '#f5f3ff',
                                  color: '#5b21b6',
                                  fontSize: 10.5,
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                }}
                              >
                                Change #{selectedGridSlotIdx + 1}
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Zoom Out / Slider / Zoom In / Reset */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <button
                            type="button"
                            onClick={() => {
                              sounds.playPop(440);
                              if (isMultiGridProduct) adjustGridSlotZoom(selectedGridSlotIdx, -0.1);
                              else adjustEffectiveZoom(-0.1);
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
                            min={1}
                            max={2.5}
                            step={0.05}
                            value={Math.max(1, activeZoomVal)}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value);
                              if (isMultiGridProduct) adjustGridSlotZoom(selectedGridSlotIdx, val, true);
                              else adjustEffectiveZoom(val, true);
                            }}
                            style={{ flex: 1, accentColor: '#b45309', cursor: 'pointer' }}
                          />

                          <button
                            type="button"
                            onClick={() => {
                              sounds.playPop(500);
                              if (isMultiGridProduct) adjustGridSlotZoom(selectedGridSlotIdx, 0.1);
                              else adjustEffectiveZoom(0.1);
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
                              if (isMultiGridProduct) resetGridSlotTransform(selectedGridSlotIdx);
                              else resetEffectiveTransform();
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
                    );
                  })()}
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
                    product.price + (showSizeSelector ? resolveSizeOption(cfg.frameSize)?.extraPrice || 0 : 0);
                  const customCount = cfg.collagePhotos.length;
                  const hasCustomText =
                    cfg.textLayers.length > 0 ||
                    (cfg.customText.trim() && cfg.customText !== 'Deepak & Priya • HSCraft 2026');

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
                <div
                  key={item.id}
                  className="pdp-rec-card"
                  role="link"
                  tabIndex={0}
                  onClick={() => {
                    sounds.playPop(480);
                    router.push(`/product/${item.id}`);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      sounds.playPop(480);
                      router.push(`/product/${item.id}`);
                    }
                  }}
                >
                  <div className="pdp-rec-card-media">
                    <ProductCustomPreview
                      product={item}
                      customPhoto={customPhoto}
                      customPhotos={customPhotos}
                      photoZoom={photoZoom}
                      photoPan={photoPan}
                      imgStyle={
                        item.category === 'wall-clocks'
                          ? { objectFit: 'contain', background: '#ffffff', padding: 8 }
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
                      onClick={(e) => {
                        e.stopPropagation();
                        sounds.playPop(480);
                      }}
                    >
                      {item.title}
                    </Link>

                    <div className="pdp-rec-price-row">
                      <span className="curr-price">₹{item.price.toLocaleString('en-IN')}</span>
                      {itemDiscount > 0 && item.originalPrice > item.price && (
                        <>
                          <span className="orig-price">₹{item.originalPrice.toLocaleString('en-IN')}</span>
                          <span className="save-tag">Save {itemDiscount}%</span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      className="pdp-rec-btn-add"
                      onClick={(e) => handleQuickAdd(item, e)}
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Add to Cart</span>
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
                <div
                  key={item.id}
                  className="pdp-rec-card"
                  role="link"
                  tabIndex={0}
                  onClick={() => {
                    sounds.playPop(480);
                    router.push(`/product/${item.id}`);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      sounds.playPop(480);
                      router.push(`/product/${item.id}`);
                    }
                  }}
                >
                  <div className="pdp-rec-card-media">
                    <ProductCustomPreview
                      product={item}
                      customPhoto={customPhoto}
                      customPhotos={customPhotos}
                      photoZoom={photoZoom}
                      photoPan={photoPan}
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
                      onClick={(e) => {
                        e.stopPropagation();
                        sounds.playPop(480);
                      }}
                    >
                      {item.title}
                    </Link>

                    <div className="pdp-rec-price-row">
                      <span className="curr-price">₹{item.price.toLocaleString('en-IN')}</span>
                      {itemDiscount > 0 && item.originalPrice > item.price && (
                        <>
                          <span className="orig-price">₹{item.originalPrice.toLocaleString('en-IN')}</span>
                          <span className="save-tag">Save {itemDiscount}%</span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      className="pdp-rec-btn-add"
                      onClick={(e) => handleQuickAdd(item, e)}
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Add to Cart</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Universal Customer AI Studio Modal */}
      {showUniversalModal && product && activeTemplate && (
        <div
          onClick={() => setShowUniversalModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(15, 23, 42, 0.72)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            overflowY: 'auto',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 1040,
              maxHeight: '92vh',
              overflowY: 'auto',
              borderRadius: 20,
              background: '#faf8f5',
              padding: 20,
              boxShadow: '0 24px 60px rgba(0,0,0,0.35)',
              position: 'relative',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <strong style={{ fontSize: 15, color: '#1c1917' }}>
                HSCraft Universal AI Studio • {product.title}
              </strong>
              <button
                type="button"
                onClick={() => setShowUniversalModal(false)}
                style={{
                  border: '1px solid #d6d3d1',
                  background: '#ffffff',
                  borderRadius: 999,
                  width: 32,
                  height: 32,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <UniversalCustomerEditor
              template={activeTemplate}
              productTitle={product.title}
              productPrice={product.price}
              productImage={product.image}
              productSizes={product.sizes}
              masterPhoto={effectiveCustomPhoto || customPhoto}
              onCompleteDesign={async ({ designRecord, openCartDrawer }) => {
                const textSum = designRecord.textStates.map((t) => t.text).filter(Boolean).join(' • ');
                addToCart({
                  id: `${product.id}-${designRecord.designId}`,
                  productId: product.id,
                  productMockupImage: product.image,
                  title: product.title,
                  category: product.categoryName,
                  variant:
                    designRecord.variantLabel ||
                    `Universal Template v${designRecord.templateVersion}${textSum ? ` • ${textSum}` : ''}`,
                  size: designRecord.selectedOptions?.sizeLabel,
                  price: product.price + (designRecord.selectedOptions?.priceExtra || 0),
                  image: designRecord.previewUrl || product.image,
                  framedImage: designRecord.previewUrl,
                  originalPhotos: designRecord.slots.map((s) => s.photoUrl),
                  slotTransforms: designRecord.slots.map((s) => ({
                    zoom: s.scale || 1,
                    pan: {
                      x: Math.round((s.offsetX || 0) * 100),
                      y: Math.round((s.offsetY || 0) * 100),
                    },
                  })),
                  designId: designRecord.designId,
                  templateId: designRecord.templateId,
                  templateVersion: designRecord.templateVersion,
                  previewUrl: designRecord.previewUrl,
                  frontArtworkUrl: designRecord.frontArtworkUrl,
                  backArtworkUrl: designRecord.backArtworkUrl,
                  customTextSummary: textSum || designRecord.instructions,
                  exportStatus: designRecord.exportStatus,
                });
                setShowUniversalModal(false);
                sounds.playChime();
                if (openCartDrawer) openCart();
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
