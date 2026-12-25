'use client';

import React, { useState, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { useCart } from '@/context/CartContext';
import { useCatalog } from '@/context/CatalogContext';
import { sounds } from '@/lib/audio';
import { ProductCategory, Product } from '@/lib/products-data';
import { isPhotoCustomizableProduct, isClockItem } from '@/lib/photo-utils';
import { ClockPhotoDialPreview } from '@/components/ClockPhotoDialPreview';
import { ProductCustomPreview } from '@/components/ProductCustomPreview';
import {
  ShoppingBag,
  Star,
  Eye,
  Heart,
  ChevronRight,
  Sparkles,
  ShieldCheck,
  Truck,
  RotateCcw,
  Check,
  Headphones,
  Gift,
  X,
  Flame,
  ArrowRight,
  Layers,
  Smile,
  Cake,
  Zap,
  Upload,
  ZoomIn,
  ZoomOut,
  Search,
} from 'lucide-react';

interface ShopClientProps {
  initialCategory: string;
  categories: ProductCategory[];
  products: Product[];
}

export function ShopClient({ initialCategory, categories, products }: ShopClientProps) {
  const {
    addToCart,
    toggleWishlist,
    isWishlisted,
    openCart,
    customPhoto,
    customPhotos,
    photoZoom,
    photoPan,
    uploadGlobalPhotoFile,
    uploadGlobalPhotoFiles,
    setGlobalCustomPhoto,
    setPhotoZoom,
    resetPhotoTransform,
    resolveProductSlotPhotos,
    productSlotOverrides,
  } = useCart();
  const {
    products: firestoreProducts,
    categories: firestoreCategories,
    isCatalogLoaded,
    getTemplateForProduct,
  } = useCatalog();
  const activeProducts = firestoreProducts.length > 0 ? firestoreProducts : products;
  const activeCategories = firestoreCategories.length > 0 ? firestoreCategories : categories;

  const searchParams = useSearchParams();
  const router = useRouter();

  const urlCategory = searchParams?.get('category');
  const urlQuery = searchParams?.get('q') || '';
  const [selectedCat, setSelectedCat] = useState<string>(urlCategory || initialCategory || 'all');
  const [searchQuery, setSearchQuery] = useState<string>(urlQuery);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  React.useEffect(() => {
    if (urlCategory) {
      setSelectedCat(urlCategory);
    }
  }, [urlCategory]);

  React.useEffect(() => {
    setSearchQuery(urlQuery);
  }, [urlQuery]);

  const productCarouselRef = useRef<HTMLDivElement>(null);

  const categoryEmojiMap: Record<string, string> = {
    'acrylic-photos': '🖼️',
    'aluminium-framed-acrylic': '✨',
    'photobooks': '📖',
    'nameplates': '🚪',
    'fridge-magnets': '🧲',
    'photo-stands': '📐',
    'keychains': '🔑',
    'luggage-tags': '🏷️',
    'backlit-frames': '💡',
    'canvas-prints': '🎨',
    'car-dashboard': '🚗',
    'mugs-coasters': '☕',
    'wall-clocks': '🕰️',
  };

  // Vertical Sidebar Bubble Category Cards
  const horizontalCategories = useMemo(() => {
    return (activeCategories || []).map((cat) => ({
      id: cat.id,
      label: cat.name,
      emoji: categoryEmojiMap[cat.id] || '🎁',
      img: cat.image,
    }));
  }, [activeCategories]);

  // Trending Filter Tabs
  const trendingTabs = useMemo(() => {
    const tabs = [{ id: 'all', label: 'All Products' }];
    (activeCategories || []).forEach((cat) => {
      tabs.push({ id: cat.id, label: cat.name });
    });
    return tabs;
  }, [activeCategories]);

  // Filter products based on selected category and search query
  const filteredProducts = useMemo(() => {
    const byCat =
      selectedCat === 'all'
        ? activeProducts
        : activeProducts.filter((p) => p.category === selectedCat);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return byCat;
    return byCat.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.specs.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }, [activeProducts, selectedCat, searchQuery]);

  const handleCategorySelect = (catId: string) => {
    sounds.playPop(480);
    setSelectedCat(catId);
  };

  const scrollProductCarousel = (direction: 'left' | 'right') => {
    sounds.playPop(460);
    if (productCarouselRef.current) {
      const scrollAmount = direction === 'left' ? -310 : 310;
      productCarouselRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const handleAddToCart = async (p: Product, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    sounds.playPop(520);
    setAddedId(p.id);

    const tpl = getTemplateForProduct(p);
    const canCustom = tpl?.capabilities.supportsPhotos ?? isPhotoCustomizableProduct(p.category, p.title);
    const slotCount = Math.max(1, tpl?.slots?.length || 1);
    const resolvedPhotos = canCustom ? resolveProductSlotPhotos(p.id, slotCount).filter(Boolean) : [];
    const overrides = productSlotOverrides[p.id] || {};
    const slotTransforms = resolvedPhotos.map((_, idx) =>
      overrides[idx]
        ? { zoom: overrides[idx].zoom || 1, pan: overrides[idx].pan || { x: 0, y: 0 } }
        : { zoom: photoZoom, pan: photoPan }
    );

    addToCart({
      id: p.id,
      productId: p.id,
      productMockupImage: p.image,
      title: p.title,
      category: p.categoryName,
      variant: p.specs.split('•')[0]?.trim() || 'Atelier Edition',
      price: p.price,
      image: resolvedPhotos[0] || p.image,
      originalPhotos: resolvedPhotos.length > 0 ? resolvedPhotos : undefined,
      slotTransforms: resolvedPhotos.length > 0 ? slotTransforms : undefined,
      templateId: tpl?.id,
      templateVersion: tpl?.version,
    });

    try {
      const confetti = (await import('canvas-confetti')).default;
      confetti({
        particleCount: 32,
        spread: 50,
        origin: { y: 0.75 },
        colors: ['#a855f7', '#ec4899', '#f59e0b', '#ffffff'],
      });
    } catch {
      // fallback
    }

    setTimeout(() => {
      setAddedId((curr) => (curr === p.id ? null : curr));
    }, 1800);
  };

  const renderProductMedia = (p: Product, imgClassName: string) => (
    <ProductCustomPreview
      product={p}
      customPhoto={customPhoto}
      customPhotos={customPhotos}
      photoZoom={photoZoom}
      photoPan={photoPan}
      imgClassName={imgClassName}
    />
  );

  // Shared compact 2-button action row: Add to Cart + Shop Now
  const renderCardActions = (p: Product, addClass: string, isAdded: boolean) => (
    <div className="shop-card-btn-row">
      <button
        type="button"
        className={`${addClass} shop-btn-compact ${isAdded ? 'added' : ''}`}
        onClick={(e) => handleAddToCart(p, e)}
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
        type="button"
        className="shop-btn-now"
        onClick={(e) => {
          e.stopPropagation();
          sounds.playPop(520);
          router.push(`/product/${p.id}`);
        }}
      >
        <span>Shop Now</span>
        <ArrowRight className="w-3 h-3" />
      </button>
    </div>
  );

  // Get card badges matching screenshot
  const getBadgeStyle = (idx: number, productBadge: string) => {
    const modulo = idx % 4;
    if (modulo === 0) return { text: '👑 Bestseller', cls: 'badge-purple' };
    if (modulo === 1) return { text: '⚡ Hot Deal', cls: 'badge-red' };
    if (modulo === 2) return { text: '🌿 New Arrival', cls: 'badge-green' };
    return { text: '↗️ Trending', cls: 'badge-orange' };
  };

  return (
    <div className="magical-shop-root">
      <div className="magical-shop-layout">

        {/* ========================================================================= */}
        {/* 1. LEFT VERTICAL CATEGORY BUBBLES SIDEBAR                                 */}
        {/* ========================================================================= */}
        <aside className="magical-sidebar-dock">
          <div className="category-bubbles-scroll">
            <button
              className={`cat-bubble-card ${selectedCat === 'all' ? 'active-bubble' : ''}`}
              onClick={() => handleCategorySelect('all')}
            >
              <div className="bubble-visual-wrap">
                <span style={{ fontSize: 24 }}>✨</span>
              </div>
              <span className="bubble-title">All Products</span>
            </button>

            {horizontalCategories.map((cat) => {
              const isSelected = selectedCat === cat.id;
              return (
                <button
                  key={cat.id}
                  className={`cat-bubble-card ${isSelected ? 'active-bubble' : ''}`}
                  onClick={() => handleCategorySelect(cat.id)}
                >
                  <div className="bubble-visual-wrap">
                    <img src={cat.img} alt={cat.label} className="bubble-real-thumb" />
                    <span className="bubble-floating-emoji">{cat.emoji}</span>
                  </div>
                  <span className="bubble-title">{cat.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* ========================================================================= */}
        {/* 2. MAIN CONTENT STAGE (Right of Sidebar)                                  */}
        {/* ========================================================================= */}
        <main className="magical-main-content">

          {/* ========================================================================= */}
          {/* 3. TRENDING PRODUCTS SECTION                                              */}
          {/* ========================================================================= */}
          <section className="magical-trending-section">
            <div className="trending-header-row">
              {/* Title with Flame and Wavy Stroke */}
              <div className="trending-title-wrap">
                <span className="flame-ico">🔥</span>
                <h2 className="trending-heading">HSCraft&apos;s Products</h2>
                <span className="wavy-decor">~</span>
                {selectedCat !== 'all' && (
                  <span className="trending-active-cat-badge">
                    in {horizontalCategories.find(c => c.id === selectedCat)?.label || selectedCat}
                  </span>
                )}
              </div>
            </div>

            {/* Sticky Single Row: Product Search + Upload Photo Controls */}
            <div
              className="shop-sticky-search-row"
              style={{
                position: 'sticky',
                top: 92,
                zIndex: 35,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 12,
                marginBottom: 14,
                padding: '10px 12px',
                borderRadius: 20,
                background: 'rgba(250, 245, 255, 0.92)',
                backdropFilter: 'blur(14px)',
                WebkitBackdropFilter: 'blur(14px)',
                boxShadow: '0 8px 24px rgba(56, 42, 28, 0.06)',
              }}
            >
              {/* Search Input */}
              <div
                style={{
                  flex: '1 1 280px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '9px 16px',
                  borderRadius: 9999,
                  background: '#ffffff',
                  border: '1.5px solid rgba(180, 140, 54, 0.3)',
                  boxShadow: '0 4px 16px rgba(120, 80, 30, 0.06)',
                }}
              >
                <Search className="w-4 h-4 text-amber-700" style={{ flexShrink: 0 }} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products by name, category, or style..."
                  aria-label="Search products"
                  style={{
                    flex: 1,
                    minWidth: 0,
                    border: 'none',
                    outline: 'none',
                    background: 'transparent',
                    fontSize: 13.5,
                    fontWeight: 500,
                    color: '#1c1917',
                  }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    style={{
                      border: 'none',
                      background: '#fef3c7',
                      color: '#92400e',
                      borderRadius: 9999,
                      padding: '4px 10px',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <X className="w-3 h-3" />
                    <span>Clear</span>
                  </button>
                )}
                <span
                  style={{
                    fontSize: 11.5,
                    fontWeight: 700,
                    color: '#78716c',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {filteredProducts.length} {filteredProducts.length === 1 ? 'Product' : 'Products'}
                </span>
              </div>

              {/* Upload Photo + Zoom Controls */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '9px 16px',
                    borderRadius: 9999,
                    background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
                    border: '1.5px dashed #d97706',
                    color: '#92400e',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {customPhoto
                      ? '✓ Photo Applied • Change'
                      : 'Upload Photo Once → Apply to All'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    style={{ display: 'none' }}
                    onChange={async (e) => {
                      const files = Array.from(e.target.files || []);
                      if (files.length > 1) {
                        await uploadGlobalPhotoFiles(files);
                        sounds.playPop(560);
                        e.target.value = '';
                      } else if (files[0]) {
                        await uploadGlobalPhotoFile(files[0]);
                        sounds.playPop(560);
                        e.target.value = '';
                      }
                    }}
                  />
                </label>

                {customPhoto && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => setPhotoZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))}
                      title="Zoom Out"
                      style={{ width: 28, height: 28, borderRadius: 7, border: '1px solid #d6d3d1', background: '#faf8f5', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      <ZoomOut className="w-3.5 h-3.5 text-stone-700" />
                    </button>
                    <span style={{ fontSize: 11.5, fontWeight: 800, fontFamily: 'monospace', color: '#b45309', minWidth: 38, textAlign: 'center' }}>
                      {Math.round(photoZoom * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setPhotoZoom((z) => Math.min(2.5, Number((z + 0.1).toFixed(2))))}
                      title="Zoom In"
                      style={{ width: 28, height: 28, borderRadius: 7, border: '1px solid #d6d3d1', background: '#faf8f5', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      <ZoomIn className="w-3.5 h-3.5 text-stone-700" />
                    </button>
                    <button
                      type="button"
                      onClick={resetPhotoTransform}
                      title="Reset Zoom & Position"
                      style={{ width: 28, height: 28, borderRadius: 7, border: '1px solid #e7e5e4', background: '#ffffff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-stone-600" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setGlobalCustomPhoto(null)}
                      style={{ padding: '5px 10px', borderRadius: 8, border: '1px solid #fecaca', background: '#fff1f2', color: '#be123c', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Products Grid */}
            <div className="trending-carousel-wrapper">
              {/* Product Cards Grid */}
              <div className="trending-products-track" ref={productCarouselRef}>
                {!isCatalogLoaded && filteredProducts.length === 0 ? (
                  <div style={{ padding: '48px 24px', textAlign: 'center', width: '100%', color: '#78716c', fontWeight: 600 }}>
                    Loading HSCraft products...
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <div style={{ padding: '48px 24px', textAlign: 'center', width: '100%', color: '#78716c', fontWeight: 600 }}>
                    No products found in this category yet. Upload or add products in HSCraft Admin to display them here.
                  </div>
                ) : (
                  filteredProducts.map((p, idx) => {
                  const wishlisted = isWishlisted(p.id);
                  const isAdded = addedId === p.id;
                  const discountPercent =
                    p.originalPrice > p.price && p.originalPrice > 0
                      ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)
                      : 0;
                  const badgeInfo = getBadgeStyle(idx, p.badge);
                  const animVariant = idx % 6;
                  const floatDelay = idx % 5;
                  const cardType = idx % 8;

                  return (
                    <motion.div
                      key={`${selectedCat}-${p.id}`}
                      initial={{ opacity: 0, y: 26, scale: 0.94 }}
                      whileInView={{ opacity: 1, y: 0, scale: 1 }}
                      viewport={{ once: true, amount: 0.04 }}
                      transition={{
                        type: 'spring',
                        stiffness: 165,
                        damping: 20,
                        delay: Math.min((idx % 5) * 0.045, 0.2),
                      }}
                      whileHover={{ y: -6, transition: { duration: 0.2 } }}
                      className={`trending-card-wrapper anim-var-${animVariant} float-delay-${floatDelay} card-type-${cardType} ${p.category === 'wall-clocks' ? 'is-clock-card' : ''}`}
                    >
                      {/* ============================================================= */}
                      {/* 1. FOLDER CARD (macOS Style Top Folder Tab)                   */}
                      {/* ============================================================= */}
                      {cardType === 0 && (
                        <div
                          className="custom-card-folder"
                          onClick={() => {
                            sounds.playPop(480);
                            router.push(`/product/${p.id}`);
                          }}
                        >
                          <div className="folder-top-tab">
                            <span className="folder-tab-ico">📁</span>
                            <span className="folder-tab-text">{p.categoryName || 'Toys'}</span>
                          </div>

                          <button
                            className={`card-wishlist-circle ${wishlisted ? 'active' : ''}`}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              sounds.playPop(480);
                              toggleWishlist(p.id);
                            }}
                            title={wishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
                          >
                            <Heart className={`w-4 h-4 ${wishlisted ? 'fill-rose-500 text-rose-500' : 'text-stone-400'}`} />
                          </button>

                          <div className="folder-image-box">
                            {renderProductMedia(p, 'folder-product-img')}
                          </div>

                          <div className="folder-info-box">
                            <h3 className="folder-title" title={p.title}>{p.title}</h3>
                            <div className="card-pricing-row">
                              <span className="price-curr">₹{p.price.toLocaleString('en-IN')}</span>
                              <span className="price-orig">₹{p.originalPrice.toLocaleString('en-IN')}</span>
                              {discountPercent > 0 && <span className="price-discount-pill">{discountPercent}% OFF</span>}
                            </div>
                            {renderCardActions(p, 'btn-purple-pill-add', isAdded)}
                          </div>
                        </div>
                      )}

                      {/* ============================================================= */}
                      {/* 2. ARCH CARD (Dome Niche with Illuminated Pedestal Stage)     */}
                      {/* ============================================================= */}
                      {cardType === 1 && (
                        <div
                          className="custom-card-arch"
                          onClick={() => {
                            sounds.playPop(480);
                            router.push(`/product/${p.id}`);
                          }}
                        >
                          <button
                            className={`card-wishlist-circle ${wishlisted ? 'active' : ''}`}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              sounds.playPop(480);
                              toggleWishlist(p.id);
                            }}
                            title="Wishlist"
                          >
                            <Heart className={`w-4 h-4 ${wishlisted ? 'fill-rose-500 text-rose-500' : 'text-stone-400'}`} />
                          </button>

                          <div className="arch-alcove-stage">
                            {renderProductMedia(p, 'arch-product-img')}
                            <div className="arch-pedestal-light" />
                          </div>

                          <div className="arch-info-box">
                            <h3 className="arch-title" title={p.title}>{p.title}</h3>
                            <div className="card-pricing-row justify-center">
                              <span className="price-curr">₹{p.price.toLocaleString('en-IN')}</span>
                              <span className="price-orig">₹{p.originalPrice.toLocaleString('en-IN')}</span>
                              {discountPercent > 0 && <span className="price-discount-pill">{discountPercent}% OFF</span>}
                            </div>
                            {renderCardActions(p, 'btn-arch-add-cart', isAdded)}
                          </div>
                        </div>
                      )}

                      {/* ============================================================= */}
                      {/* 3. RIBBON CARD (Folded 3D Corner Badge & Slanted Banner)      */}
                      {/* ============================================================= */}
                      {cardType === 2 && (
                        <div
                          className="custom-card-ribbon"
                          onClick={() => {
                            sounds.playPop(480);
                            router.push(`/product/${p.id}`);
                          }}
                        >
                          <div className="ribbon-folded-badge">
                            <span>★ Best Seller</span>
                            <div className="ribbon-fold-corner" />
                          </div>

                          <button
                            className={`card-wishlist-circle ${wishlisted ? 'active' : ''}`}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              sounds.playPop(480);
                              toggleWishlist(p.id);
                            }}
                            title="Wishlist"
                          >
                            <Heart className={`w-4 h-4 ${wishlisted ? 'fill-rose-500 text-rose-500' : 'text-stone-400'}`} />
                          </button>

                          <div className="ribbon-image-box">
                            {renderProductMedia(p, 'ribbon-product-img')}
                          </div>

                          <div className="ribbon-info-box">
                            <h3 className="ribbon-title" title={p.title}>{p.title}</h3>
                            <div className="card-pricing-row">
                              <span className="price-curr">₹{p.price.toLocaleString('en-IN')}</span>
                              <span className="price-orig">₹{p.originalPrice.toLocaleString('en-IN')}</span>
                              {discountPercent > 0 && <span className="price-discount-pill">{discountPercent}% OFF</span>}
                            </div>
                            {renderCardActions(p, 'btn-ribbon-banner', isAdded)}
                          </div>
                        </div>
                      )}

                      {/* ============================================================= */}
                      {/* 4. TICKET CARD (Perforated Coupon & Big Top Image)           */}
                      {/* ============================================================= */}
                      {cardType === 3 && (
                        <div
                          className="custom-card-ticket"
                          onClick={() => {
                            sounds.playPop(480);
                            router.push(`/product/${p.id}`);
                          }}
                        >
                          <button
                            className={`card-wishlist-circle ${wishlisted ? 'active' : ''}`}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              sounds.playPop(480);
                              toggleWishlist(p.id);
                            }}
                            title="Wishlist"
                          >
                            <Heart className={`w-4 h-4 ${wishlisted ? 'fill-rose-500 text-rose-500' : 'text-stone-400'}`} />
                          </button>

                          <div className="ticket-image-box">
                            {renderProductMedia(p, 'ticket-product-img')}
                          </div>

                          {/* Ticket Perforation Notch Line */}
                          <div className="ticket-notch-divider">
                            <div className="ticket-notch notch-left" />
                            <div className="ticket-perforated-dash" />
                            <span className="ticket-coupon-tag">🎟️ GIFT PASS</span>
                            <div className="ticket-perforated-dash" />
                            <div className="ticket-notch notch-right" />
                          </div>

                          <div className="ticket-info-box">
                            <h3 className="ticket-title" title={p.title}>{p.title}</h3>
                            <div className="card-pricing-row">
                              <span className="price-curr">₹{p.price.toLocaleString('en-IN')}</span>
                              <span className="price-orig">₹{p.originalPrice.toLocaleString('en-IN')}</span>
                              {discountPercent > 0 && <span className="price-discount-pill">{discountPercent}% OFF</span>}
                            </div>
                            {renderCardActions(p, 'btn-ticket-add', isAdded)}
                          </div>
                        </div>
                      )}

                      {/* ============================================================= */}
                      {/* 5. HEXAGON CARD (Geometric Beveled Polygon Frame)             */}
                      {/* ============================================================= */}
                      {cardType === 4 && (
                        <div
                          className="custom-card-hexagon"
                          onClick={() => {
                            sounds.playPop(480);
                            router.push(`/product/${p.id}`);
                          }}
                        >
                          <button
                            className={`card-wishlist-circle ${wishlisted ? 'active' : ''}`}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              sounds.playPop(480);
                              toggleWishlist(p.id);
                            }}
                            title="Wishlist"
                          >
                            <Heart className={`w-4 h-4 ${wishlisted ? 'fill-rose-500 text-rose-500' : 'text-stone-400'}`} />
                          </button>

                          <div className="hex-image-box">
                            {renderProductMedia(p, 'hex-product-img')}
                          </div>

                          <div className="hex-info-box">
                            <h3 className="hex-title" title={p.title}>{p.title}</h3>
                            <div className="card-pricing-row justify-center">
                              <span className="price-curr">₹{p.price.toLocaleString('en-IN')}</span>
                              <span className="price-orig">₹{p.originalPrice.toLocaleString('en-IN')}</span>
                              {discountPercent > 0 && <span className="price-discount-pill">{discountPercent}% OFF</span>}
                            </div>
                            {renderCardActions(p, 'btn-hex-add', isAdded)}
                          </div>
                        </div>
                      )}

                      {/* ============================================================= */}
                      {/* 6. ORBIT CARD (Spherical Orbit Stage)                         */}
                      {/* ============================================================= */}
                      {cardType === 5 && (
                        <div
                          className="custom-card-orbit"
                          onClick={() => {
                            sounds.playPop(480);
                            router.push(`/product/${p.id}`);
                          }}
                        >
                          <button
                            className={`card-wishlist-circle ${wishlisted ? 'active' : ''}`}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              sounds.playPop(480);
                              toggleWishlist(p.id);
                            }}
                            title="Wishlist"
                          >
                            <Heart className={`w-4 h-4 ${wishlisted ? 'fill-rose-500 text-rose-500' : 'text-stone-400'}`} />
                          </button>

                          <div className="orbit-ring-wrap">
                            <div className="orbit-ellipse-ring" />
                            <div className="orbit-planet-stage">
                              {renderProductMedia(p, 'orbit-product-img')}
                            </div>
                          </div>

                          <div className="orbit-info-box">
                            <h3 className="orbit-title" title={p.title}>{p.title}</h3>
                            <div className="card-pricing-row justify-center">
                              <span className="price-curr">₹{p.price.toLocaleString('en-IN')}</span>
                              <span className="price-orig">₹{p.originalPrice.toLocaleString('en-IN')}</span>
                              {discountPercent > 0 && <span className="price-discount-pill">{discountPercent}% OFF</span>}
                            </div>
                            {renderCardActions(p, 'btn-orbit-add', isAdded)}
                          </div>
                        </div>
                      )}

                      {/* ============================================================= */}
                      {/* 7. STACKED LAYERS CARD (3D Offset Multi-Cards)               */}
                      {/* ============================================================= */}
                      {cardType === 6 && (
                        <div
                          className="custom-card-stacked-wrap"
                          onClick={() => {
                            sounds.playPop(480);
                            router.push(`/product/${p.id}`);
                          }}
                        >
                          <div className="stacked-bg-layer layer-pink" />
                          <div className="stacked-bg-layer layer-purple" />

                          <div className="stacked-front-card">
                            <button
                              className={`card-wishlist-circle ${wishlisted ? 'active' : ''}`}
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                sounds.playPop(480);
                                toggleWishlist(p.id);
                              }}
                              title="Wishlist"
                            >
                              <Heart className={`w-4 h-4 ${wishlisted ? 'fill-rose-500 text-rose-500' : 'text-stone-400'}`} />
                            </button>

                            <div className="stacked-image-box">
                              {renderProductMedia(p, 'stacked-product-img')}
                            </div>

                            <div className="stacked-info-box">
                              <h3 className="stacked-title" title={p.title}>{p.title}</h3>
                              <div className="card-pricing-row">
                                <span className="price-curr">₹{p.price.toLocaleString('en-IN')}</span>
                                <span className="price-orig">₹{p.originalPrice.toLocaleString('en-IN')}</span>
                                {discountPercent > 0 && <span className="price-discount-pill">{discountPercent}% OFF</span>}
                              </div>
                              {renderCardActions(p, 'btn-purple-pill-add', isAdded)}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* ============================================================= */}
                      {/* 8. NEUMORPHIC INSET DOME CARD (Concave Stage)                */}
                      {/* ============================================================= */}
                      {cardType === 7 && (
                        <div
                          className="custom-card-neumorphic"
                          onClick={() => {
                            sounds.playPop(480);
                            router.push(`/product/${p.id}`);
                          }}
                        >
                          <button
                            className={`card-wishlist-circle ${wishlisted ? 'active' : ''}`}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              sounds.playPop(480);
                              toggleWishlist(p.id);
                            }}
                            title="Wishlist"
                          >
                            <Heart className={`w-4 h-4 ${wishlisted ? 'fill-rose-500 text-rose-500' : 'text-stone-400'}`} />
                          </button>

                          <div className="neu-inset-stage">
                            {renderProductMedia(p, 'neu-product-img')}
                          </div>

                          <div className="neu-info-box">
                            <h3 className="neu-title" title={p.title}>{p.title}</h3>
                            <div className="card-pricing-row">
                              <span className="price-curr">₹{p.price.toLocaleString('en-IN')}</span>
                              <span className="price-orig">₹{p.originalPrice.toLocaleString('en-IN')}</span>
                              {discountPercent > 0 && <span className="price-discount-pill">{discountPercent}% OFF</span>}
                            </div>
                            {renderCardActions(p, 'btn-neu-add-cart', isAdded)}
                          </div>
                        </div>
                      )}

                      {/* Floating Ground Shadow with Breathing Physics */}
                      <div className="card-ground-shadow" />
                    </motion.div>
                  );
                }))}
              </div>

              {/* Right Carousel Arrow */}
              <button
                className="product-nav-arrow p-arrow-right"
                onClick={() => scrollProductCarousel('right')}
                title="Scroll Right"
              >
                <ChevronRight className="w-5 h-5 text-purple-700" />
              </button>
            </div>
          </section>

          {/* ========================================================================= */}
          {/* 5. BOTTOM TRUST & PERKS CAPSULE BAR (Matching Screenshot)                 */}
          {/* ========================================================================= */}
          <section className="magical-trust-capsule-bar">
            <div className="trust-item">
              <Truck className="w-5 h-5 text-purple-600" />
              <div>
                <h5>Free Shipping</h5>
                <p>on Orders Above ₹999</p>
              </div>
            </div>

            <div className="trust-item">
              <ShieldCheck className="w-5 h-5 text-purple-600" />
              <div>
                <h5>Secure Payment</h5>
                <p>100% Safe & Encrypted</p>
              </div>
            </div>

            <div className="trust-item">
              <Gift className="w-5 h-5 text-purple-600" />
              <div>
                <h5>Gift Wrapping</h5>
                <p>Make It Extra Special</p>
              </div>
            </div>

            <div className="trust-item">
              <RotateCcw className="w-5 h-5 text-purple-600" />
              <div>
                <h5>Easy Returns</h5>
                <p>Hassle-Free & Quick</p>
              </div>
            </div>

            <div className="trust-item">
              <Headphones className="w-5 h-5 text-purple-600" />
              <div>
                <h5>Customer Support</h5>
                <p>Always Here to Help</p>
              </div>
            </div>

            {/* Decorative Golden Ribbon Gift Box (Bottom-Right) */}
            <div className="capsule-corner-gift-decor">
              <span className="corner-gift-emoji">🎁</span>
            </div>
          </section>

        </main>
      </div>

      {/* ========================================================================= */}
      {/* 6. QUICK VIEW LIGHTBOX MODAL                                              */}
      {/* ========================================================================= */}
      {quickViewProduct && (
        <div
          className="quickview-modal-backdrop"
          onClick={() => setQuickViewProduct(null)}
        >
          <div
            className="quickview-modal-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close-btn"
              onClick={() => setQuickViewProduct(null)}
            >
              <X className="w-5 h-5 text-stone-700" />
            </button>

            <div className="quickview-content-grid">
              <div className="quickview-media-box">
                {renderProductMedia(
                  quickViewProduct,
                  `quickview-img ${quickViewProduct.category === 'wall-clocks' ? 'is-clock-img' : ''}`
                )}
              </div>

              <div className="quickview-details-box">
                <span className="quickview-cat">{quickViewProduct.categoryName}</span>
                <h3 className="quickview-title">{quickViewProduct.title}</h3>
                <p className="quickview-specs">{quickViewProduct.specs}</p>

                <div className="quickview-price-row">
                  <span className="price-big">
                    ₹{quickViewProduct.price.toLocaleString('en-IN')}
                  </span>
                  <span className="price-orig">
                    ₹{quickViewProduct.originalPrice.toLocaleString('en-IN')}
                  </span>
                </div>

                <p className="quickview-desc">{quickViewProduct.description}</p>

                <div className="quickview-actions">
                  <button
                    className="btn-modal-add"
                    onClick={() => {
                      handleAddToCart(quickViewProduct);
                      setQuickViewProduct(null);
                    }}
                  >
                    <ShoppingBag className="w-4 h-4 mr-1.5" />
                    <span>Add to Cart</span>
                  </button>

                  <Link
                    href={`/product/${quickViewProduct.id}`}
                    className="btn-modal-pdp"
                    onClick={() => {
                      sounds.playPop(520);
                      setQuickViewProduct(null);
                    }}
                  >
                    <span>Inspect in Wall Frame (PDP)</span>
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
