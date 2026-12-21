'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { useCatalog } from '@/context/CatalogContext';
import { sounds } from '@/lib/audio';
import { Product } from '@/lib/products-data';
import {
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
  const product = getLiveProductById(productId) || activeCatalog[0];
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

  interface UnitCustomConfig {
    matStyle: MatStyle;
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
      { id: 'petite', label: 'Petite Desk', dimensions: '8" × 10" (20 × 25 cm)', extraPrice: 0 },
      { id: 'classic', label: 'Studio Classic', dimensions: '12" × 16" (30 × 40 cm)', extraPrice: 600 },
      { id: 'imperial', label: 'Imperial Estate', dimensions: '18" × 24" (45 × 60 cm)', extraPrice: 1400 },
    ];
  }, [product?.sizes, storeSettings?.frameSizes]);

  const showSizeSelector = isFrameProduct || Boolean(product?.sizes && product.sizes.length > 0);
  const defaultSizeId = (availableSizes.find((s) => s.id === 'classic') || availableSizes[0])?.id || 'classic';

  const createDefaultUnitConfig = (): UnitCustomConfig => ({
    matStyle: 'none',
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
      if (quantity > 1) {
        updateActiveUnit({
          unitPhoto: compressed,
          unitPhotoZoom: faceFit.recommendedScale,
          unitPhotoPan: {
            x: Math.round(faceFit.recommendedOffsetX * 100),
            y: Math.round(faceFit.recommendedOffsetY * 100),
          },
        });
        setGlobalCustomPhoto(compressed);
      } else {
        setGlobalCustomPhoto(compressed);
        setPhotoZoom(faceFit.recommendedScale);
        setPhotoPan({
          x: Math.round(faceFit.recommendedOffsetX * 100),
          y: Math.round(faceFit.recommendedOffsetY * 100),
        });
        updateActiveUnit({ unitPhoto: null });
      }
      sounds.playPop(560);
      e.target.value = '';
    }
  };

  const openGridSlotPicker = (slotIdx: number | null) => {
    setPendingUploadSlotIdx(slotIdx);
    slotUploadInputRef.current?.click();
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
    const next = [...collagePhotos];
    if (startIdx !== null && startIdx >= 0 && customPhotos.length > 0 && maxAllowed >= 2) {
      for (let i = 0; i < maxAllowed; i++) {
        if (!next[i]?.src) {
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
          focusIdx = startIdx;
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
    const uniquePool: string[] = [];
    trimmedNext.forEach((item) => {
      if (item?.src && !uniquePool.includes(item.src)) {
        uniquePool.push(item.src);
      }
    });
    if (uniquePool.length > 0) {
      setGlobalCustomPhotos(uniquePool);
    }
    e.target.value = '';
  };

  const materializeCollageSlots = (prev: FrameCollagePhoto[]): FrameCollagePhoto[] => {
    const syncedPool = activeUnit.unitPhoto ? [activeUnit.unitPhoto] : customPhotos;
    const targetLen = Math.max(requiredGridCount, prev.length);
    const out: FrameCollagePhoto[] = [];
    for (let i = 0; i < targetLen; i++) {
      const existing = prev[i];
      if (existing?.src) {
        out.push(existing);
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
          zoom: Math.max(0.5, Math.min(2.5, Number(next.toFixed(2)))),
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
              const fallbackSrc = syncedPool.length > 0 ? syncedPool[sIdx % syncedPool.length] : '';
              return {
                src: cp?.src || fallbackSrc,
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

      const variantLabel = showSizeSelector
        ? `${unitTag}${sizeText}${collageSummary || (unitPhoto ? ' • Custom Photo Fitted' : '')}${
            cfg.customText.trim() ? ` • Inscription: "${cfg.customText}"` : ''
          }${extraLayerSummary}`
        : `${unitTag}Standard Edition${unitPhoto ? ' • Custom Photo Fitted' : ''}${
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
        title: quantity > 1 ? `${product.title} (#${idx + 1})` : product.title,
        category: product.categoryName,
        variant: variantLabel,
        price: unitPrice,
        image: framedProof || originalPhotos[0] || product.image,
        framedImage: framedProof || undefined,
        originalPhotos: originalPhotos.length > 0 ? originalPhotos : undefined,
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
        multiple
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
                <div className={`pdp-v2-physical-frame frame-size-${visualFrameSizeClass} ${collageOrientationClass}`}>
                  <div
                    className="frame-moulding-outer"
                    style={{
                      position: 'relative',
                      background: defaultFrameBorder,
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
                                    const repeatedFallbackSrc =
                                      !cPhoto?.src && isMultiGridProduct && syncedPhotos.length > 0
                                        ? syncedPhotos[cIdx % syncedPhotos.length]
                                        : '';
                                    const slotSrc = cPhoto?.src || repeatedFallbackSrc;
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
                onClick={() => {
                  if (!canUploadPhoto) return;
                  if (isMultiGridProduct) {
                    const synced = activeUnit.unitPhoto ? [activeUnit.unitPhoto] : customPhotos;
                    const hasMulti = collagePhotos.some((c) => Boolean(c?.src)) || synced.length > 0;
                    if (!hasMulti) openGridSlotPicker(null);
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
                  const collageSources = collagePhotos.map((c) => c?.src).filter(Boolean) as string[];
                  const studioPhotos = isMultiGridProduct
                    ? collageSources.length > 0
                      ? collageSources
                      : syncedPhotos
                    : syncedPhotos.length > 0
                    ? syncedPhotos
                    : effectiveCustomPhoto
                    ? [effectiveCustomPhoto]
                    : [];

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
                          const hasOwn = Boolean(collagePhotos[cIdx]?.src);
                          if (!hasOwn && selectedGridSlotIdx === cIdx) {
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
                          if (panningSlotIdx !== cIdx) return;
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

                  if (isClockProduct && studioPhotos.length > 0) {
                    const resolvedClockPhotos = isMultiGridProduct
                      ? Array.from({ length: requiredGridCount }, (_, i) =>
                          collagePhotos[i]?.src || studioPhotos[i % studioPhotos.length]
                        )
                      : studioPhotos;
                    return (
                      <div style={{ position: 'relative', zIndex: 2, width: '100%', height: '100%' }}>
                        <ClockPhotoDialPreview
                          titleOrId={`${product.id} ${product.title}`}
                          photoSrc={resolvedClockPhotos[0]}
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
                    studioPhotos.length > 0
                  ) {
                    const slotCount = activeTemplate.slots.length;
                    const resolvedStagePhotos =
                      slotCount > 1
                        ? Array.from(
                            { length: slotCount },
                            (_, i) => collagePhotos[i]?.src || studioPhotos[i % studioPhotos.length]
                          )
                        : studioPhotos;
                    return (
                      <div style={{ position: 'relative', zIndex: 2, width: '100%', height: '100%' }}>
                        <MockupSlotStage
                          product={product}
                          mockupImage={activeTemplate.mockupAssetUrl || product.image}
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
                          {...(slotCount > 1 ? multiSlotHandlers : {})}
                        />
                      </div>
                    );
                  }

                  if (studioKind && studioPhotos.length > 0) {
                    const resolvedStudioPhotos = isMultiGridProduct
                      ? Array.from({ length: requiredGridCount }, (_, i) =>
                          collagePhotos[i]?.src || studioPhotos[i % studioPhotos.length]
                        )
                      : studioPhotos;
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
                                openGridSlotPicker(null);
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
                                  const repeatedFallbackSrc =
                                    !cPhoto?.src && syncedPhotos.length > 0
                                      ? syncedPhotos[cIdx % syncedPhotos.length]
                                      : '';
                                  const slotSrc = cPhoto?.src || repeatedFallbackSrc;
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

            {/* Universal AI Personalizer Studio Launcher (All Eligible Categories: Nameplates, Front/Back Keychains, Magnets, Shapes) */}
            {activeTemplate?.capabilities.customizable && (
              <button
                type="button"
                onClick={() => {
                  sounds.playPop(540);
                  setShowUniversalModal(true);
                }}
                style={{
                  marginBottom: 12,
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  padding: '9px 12px',
                  borderRadius: 10,
                  background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
                  border: '1px solid #f59e0b',
                  color: '#92400e',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>
                  Open Universal AI Customizer (
                  {activeTemplate.capabilities.supportsFrontBack
                    ? 'Front & Back + Rotate'
                    : activeTemplate.productType === 'door-nameplate'
                    ? 'House No, Family Name & Fonts'
                    : 'AI Face-Fit, Rotate & Undo/Redo'}
                  )
                </span>
              </button>
            )}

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

            {/* 2. Dynamic Size Selector (Admin Configurable Globally & Per-Product) */}
            {showSizeSelector && availableSizes.length > 0 && (
              <div className="pdp-selector-row">
                <div className="pdp-selector-label">
                  <Maximize className="w-4 h-4 text-amber-600" />
                  <span>Size</span>
                </div>
                <select
                  value={resolvedFrameSizeId}
                  onChange={(e) => {
                    sounds.playPop(480);
                    setFrameSize(e.target.value);
                  }}
                  className="pdp-selector-select"
                >
                  {availableSizes.map((sz) => (
                    <option key={sz.id} value={sz.id}>
                      {sz.label}
                      {sz.dimensions ? ` • ${sz.dimensions}` : ''}
                      {sz.extraPrice > 0 ? ` (+₹${sz.extraPrice.toLocaleString('en-IN')})` : ''}
                    </option>
                  ))}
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
                      Boolean(collagePhotos[sIdx]?.src || syncedPool.length > 0)
                    ).length;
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
                        {(collagePhotos.length > 0 || syncedPool.length > 0) && (
                          <button
                            type="button"
                            onClick={() => {
                              sounds.playPop(420);
                              setCollagePhotos([]);
                              setGlobalCustomPhotos([]);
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
                            Clear Grid
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => openGridSlotPicker(null)}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                          padding: '10px 12px',
                          borderRadius: 10,
                          background: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)',
                          border: '1.5px dashed #a78bfa',
                          color: '#5b21b6',
                          fontSize: 12.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          Upload Grid Photos (Select up to {requiredGridCount} photos)
                        </span>
                      </button>

                      {/* Grid Slot Chips */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 8 }}>
                        {Array.from({ length: requiredGridCount }).map((_, sIdx) => {
                          const hasPic = Boolean(collagePhotos[sIdx]?.src || syncedPool.length > 0);
                          const isCur = selectedGridSlotIdx === sIdx;
                          return (
                            <button
                              key={sIdx}
                              type="button"
                              onClick={() => {
                                if (!hasPic) {
                                  openGridSlotPicker(sIdx);
                                } else {
                                  sounds.playPop(500);
                                  setSelectedGridSlotIdx(sIdx);
                                }
                              }}
                              style={{
                                padding: '4px 9px',
                                borderRadius: 999,
                                border: isCur
                                  ? '1.5px solid #7c3aed'
                                  : hasPic
                                  ? '1px solid #ddd6fe'
                                  : '1px dashed #cbd5e1',
                                background: isCur ? '#ede9fe' : hasPic ? '#faf5ff' : '#ffffff',
                                color: hasPic ? '#5b21b6' : '#64748b',
                                fontSize: 10.5,
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              {hasPic ? `#${sIdx + 1} ✓` : `+ #${sIdx + 1}`}
                            </button>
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
                  )}

                  {/* Adjust Controls: Up / Down / Left / Right + Zoom In / Out (Single OR Active Grid Slot) */}
                  {(() => {
                    const syncedPool = activeUnit.unitPhoto ? [activeUnit.unitPhoto] : customPhotos;
                    const activeMultiSrc = isMultiGridProduct
                      ? collagePhotos[selectedGridSlotIdx]?.src ||
                        (syncedPool.length > 0 ? syncedPool[selectedGridSlotIdx % syncedPool.length] : '')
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

                        {/* Directional Position Buttons: Left / Up / Down / Right */}
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 6,
                            marginBottom: 8,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                            <button
                              type="button"
                              onClick={() => nudgeEffectivePan(-6, 0)}
                              title="Move Left"
                              aria-label="Move Photo Left"
                              style={{
                                width: 30,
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
                              <ArrowLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => nudgeEffectivePan(0, -6)}
                              title="Move Up"
                              aria-label="Move Photo Up"
                              style={{
                                width: 30,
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
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => nudgeEffectivePan(0, 6)}
                              title="Move Down"
                              aria-label="Move Photo Down"
                              style={{
                                width: 30,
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
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => nudgeEffectivePan(6, 0)}
                              title="Move Right"
                              aria-label="Move Photo Right"
                              style={{
                                width: 30,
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
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {isMultiGridProduct && (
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
                            min={0.5}
                            max={2.5}
                            step={0.05}
                            value={activeZoomVal}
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
              onCompleteDesign={async ({ designRecord, openCartDrawer }) => {
                const textSum = designRecord.textStates.map((t) => t.text).filter(Boolean).join(' • ');
                addToCart({
                  id: `${product.id}-${designRecord.designId}`,
                  title: product.title,
                  category: product.categoryName,
                  variant: `Universal Template v${designRecord.templateVersion}${textSum ? ` • ${textSum}` : ''}`,
                  price: product.price,
                  image: designRecord.previewUrl || product.image,
                  framedImage: designRecord.previewUrl,
                  originalPhotos: designRecord.slots.map((s) => s.photoUrl),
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
