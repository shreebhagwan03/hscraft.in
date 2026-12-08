'use client';

import React, { useState, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { sounds } from '@/lib/audio';
import { ProductCategory, Product } from '@/lib/products-data';
import { isPhotoCustomizableProduct, isClockItem } from '@/lib/photo-utils';
import { ClockPhotoDialPreview } from '@/components/ClockPhotoDialPreview';
import { MagicalHeroScene } from '@/components/MagicalHeroScene';
import {
  ShoppingBag,
  Star,
  Eye,
  Heart,
  ChevronLeft,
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
  Edit3,
  ArrowRight,
  Layers,
  Smile,
  Cake,
  Zap,
  Upload,
  ZoomIn,
  ZoomOut,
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
    photoZoom,
    photoPan,
    uploadGlobalPhotoFile,
    setGlobalCustomPhoto,
    setPhotoZoom,
    resetPhotoTransform,
  } = useCart();
  const searchParams = useSearchParams();
  const router = useRouter();

  const urlCategory = searchParams?.get('category');
  const [selectedCat, setSelectedCat] = useState<string>(urlCategory || initialCategory || 'all');
  const [addedId, setAddedId] = useState<string | null>(null);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const productCarouselRef = useRef<HTMLDivElement>(null);
  const categoryCarouselRef = useRef<HTMLDivElement>(null);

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

  // Horizontal 3D Bubble Category Cards
  const horizontalCategories = useMemo(() => {
    return (categories || []).map((cat) => ({
      id: cat.id,
      label: cat.name,
      emoji: categoryEmojiMap[cat.id] || '🎁',
      img: cat.image,
    }));
  }, [categories]);

  // Left Sidebar Floating Dock Items
  const sidebarDockItems = useMemo(() => {
    return (categories || []).slice(0, 8).map((cat) => ({
      id: cat.id,
      label: cat.name.split(' ')[0] || cat.name,
      emoji: categoryEmojiMap[cat.id] || '🎁',
    }));
  }, [categories]);

  // Trending Filter Tabs
  const trendingTabs = useMemo(() => {
    const tabs = [{ id: 'all', label: 'All Products' }];
    (categories || []).forEach((cat) => {
      tabs.push({ id: cat.id, label: cat.name });
    });
    return tabs;
  }, [categories]);

  // Filter products based on selected category
  const filteredProducts = useMemo(() => {
    if (selectedCat === 'all') return products;
    return products.filter((p) => p.category === selectedCat);
  }, [products, selectedCat]);

  const handleCategorySelect = (catId: string) => {
    sounds.playPop(480);
    setSelectedCat(catId);
  };

  const scrollCategoryCarousel = (direction: 'left' | 'right') => {
    sounds.playPop(460);
    if (categoryCarouselRef.current) {
      const scrollAmount = direction === 'left' ? -260 : 260;
      categoryCarouselRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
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

    addToCart({
      id: p.id,
      title: p.title,
      category: p.categoryName,
      variant: p.specs.split('•')[0]?.trim() || 'Atelier Edition',
      price: p.price,
      image: customPhoto && isPhotoCustomizableProduct(p.category, p.title) ? customPhoto : p.image,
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

  const renderProductMedia = (p: Product, imgClassName: string) => {
    const canCustom = isPhotoCustomizableProduct(p.category, p.title);
    const isClk = isClockItem(p.category, p.title);
    if (customPhoto && isClk) {
      return (
        <ClockPhotoDialPreview
          titleOrId={`${p.id} ${p.title}`}
          photoSrc={customPhoto}
          zoom={photoZoom}
          pan={photoPan}
          compact
        />
      );
    }
    return (
      <img
        src={customPhoto && canCustom ? customPhoto : p.image}
        alt={p.title}
        className={imgClassName}
        loading="lazy"
        style={
          customPhoto && canCustom
            ? { transform: `translate(${photoPan.x}%, ${photoPan.y}%) scale(${photoZoom})` }
            : undefined
        }
      />
    );
  };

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
        {/* 1. LEFT FLOATING VERTICAL CATEGORY DOCK (Matching Screenshot)             */}
        {/* ========================================================================= */}
        <aside className="magical-sidebar-dock">
          <div className="dock-inner-pill">
            {sidebarDockItems.map((item) => {
              const isActive = selectedCat === item.id;
              return (
                <button
                  key={item.id}
                  className={`dock-item-btn ${isActive ? 'active' : ''}`}
                  onClick={() => handleCategorySelect(item.id)}
                  title={item.label}
                >
                  <span className="dock-emoji">{item.emoji}</span>
                  <span className="dock-label">{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Decorative Corner Gift Box (Bottom-Left) */}
          <div className="dock-corner-gift-decor">
            <span className="corner-gift-emoji">🎁</span>
          </div>
        </aside>

        {/* ========================================================================= */}
        {/* 2. MAIN CONTENT STAGE (Right of Dock)                                     */}
        {/* ========================================================================= */}
        <main className="magical-main-content">

          {/* TOP HERO BANNER (Matching Screenshot) */}
          <section className="magical-hero-banner">
            <div className="hero-banner-content">
              {/* Top Tag Pill */}
              <div className="hero-occasion-pill">
                <span className="pill-heart">🎁</span>
                <span>Gifts for Every Occasion</span>
              </div>

              {/* Headline with Purple-Pink Gradient & Hand-Drawn Heart */}
              <h1 className="hero-main-title">
                Discover Our{' '}
                <span className="gradient-unique-text">Unique Collection</span>
                <span className="heart-sketch-decor">♡</span>
              </h1>

              {/* Subtitle */}
              <p className="hero-subtitle">
                Custom Acrylic Photos, Designer Nameplates & Personalized Keepsakes Handcrafted with Love.
              </p>

              {/* CTA Buttons */}
              <div className="hero-buttons-row">
                <button
                  className="btn-shop-now-purple"
                  onClick={() => {
                    sounds.playPop(520);
                    productCarouselRef.current?.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  <span>Shop Now</span>
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </button>

                <Link
                  href="/customizer"
                  className="btn-personalize-outline"
                  onClick={() => sounds.playPop(500)}
                >
                  <Edit3 className="w-4 h-4 mr-1.5 text-purple-600" />
                  <span>Personalize a Gift</span>
                </Link>
              </div>
            </div>

            {/* 3D Visual Montage on Right (Open Gift Box with Bear, Train, Wooden Frame & Greeting Card) */}
            <div className="hero-banner-3d-scene">
              <MagicalHeroScene />
            </div>
          </section>

          {/* ========================================================================= */}
          {/* 3. HORIZONTAL CATEGORY CAROUSEL BUBBLES (Matching Screenshot)             */}
          {/* ========================================================================= */}
          <section className="magical-category-carousel-section">
            {/* Left Scroll Arrow */}
            <button
              className="carousel-nav-arrow arrow-left"
              onClick={() => scrollCategoryCarousel('left')}
              title="Previous Categories"
            >
              <ChevronLeft className="w-4 h-4 text-purple-700" />
            </button>

            {/* Scrolling Bubble Cards */}
            <div className="category-bubbles-scroll" ref={categoryCarouselRef}>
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

            {/* Right Scroll Arrow */}
            <button
              className="carousel-nav-arrow arrow-right"
              onClick={() => scrollCategoryCarousel('right')}
              title="Next Categories"
            >
              <ChevronRight className="w-4 h-4 text-purple-700" />
            </button>
          </section>

          {/* ========================================================================= */}
          {/* 4. TRENDING PRODUCTS SECTION                                              */}
          {/* ========================================================================= */}
          <section className="magical-trending-section">
            <div className="trending-header-row">
              {/* Title with Flame and Wavy Stroke */}
              <div className="trending-title-wrap">
                <span className="flame-ico">🔥</span>
                <h2 className="trending-heading">Trending Products</h2>
                <span className="wavy-decor">~</span>
                {selectedCat !== 'all' && (
                  <span className="trending-active-cat-badge">
                    in {horizontalCategories.find(c => c.id === selectedCat)?.label || selectedCat}
                  </span>
                )}
              </div>

              {/* View All Link */}
              <button
                className="btn-view-all-link"
                onClick={() => handleCategorySelect('all')}
              >
                <span>View All Products</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </button>
            </div>

            {/* Global Photo Upload + Zoom Bar for Shop Grid */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 10,
                marginBottom: 18,
                padding: '10px 16px',
                borderRadius: 14,
                background: 'rgba(255, 255, 255, 0.94)',
                border: '1px solid rgba(180, 140, 54, 0.25)',
                boxShadow: '0 4px 14px rgba(120, 80, 30, 0.06)',
              }}
            >
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 14px',
                  borderRadius: 999,
                  background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
                  border: '1.5px dashed #d97706',
                  color: '#92400e',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {customPhoto
                    ? '✓ Photo Applied to All Products • Upload New Photo'
                    : 'Upload Photo Once → Auto-Apply to All Frames & Clocks'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      await uploadGlobalPhotoFile(file);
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

            {/* Products Grid */}
            <div className="trending-carousel-wrapper">
              {/* Product Cards Grid */}
              <div className="trending-products-track" ref={productCarouselRef}>
                {filteredProducts.map((p, idx) => {
                  const wishlisted = isWishlisted(p.id);
                  const isAdded = addedId === p.id;
                  const discountPercent = Math.round(
                    ((p.originalPrice - p.price) / p.originalPrice) * 100
                  );
                  const badgeInfo = getBadgeStyle(idx, p.badge);
                  const animVariant = idx % 6;
                  const floatDelay = idx % 5;
                  const cardType = idx % 8;

                  return (
                    <div
                      key={p.id}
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
                            <button
                              className={`btn-purple-pill-add ${isAdded ? 'added' : ''}`}
                              onClick={(e) => handleAddToCart(p, e)}
                            >
                              {isAdded ? (<><Check className="w-4 h-4 text-emerald-200" /><span>Added!</span></>) : (<><ShoppingBag className="w-4 h-4" /><span>Add to Cart</span></>)}
                            </button>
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
                            <button
                              className={`btn-arch-add-cart ${isAdded ? 'added' : ''}`}
                              onClick={(e) => handleAddToCart(p, e)}
                            >
                              {isAdded ? (<><Check className="w-4 h-4 text-emerald-600" /><span>Added!</span></>) : (<><ShoppingBag className="w-4 h-4" /><span>Add to Cart</span></>)}
                            </button>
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
                            <button
                              className={`btn-ribbon-banner ${isAdded ? 'added' : ''}`}
                              onClick={(e) => handleAddToCart(p, e)}
                            >
                              {isAdded ? (<><Check className="w-4 h-4" /><span>Added!</span></>) : (<><ShoppingBag className="w-4 h-4" /><span>Add to Cart</span></>)}
                            </button>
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
                            <button
                              className={`btn-ticket-add ${isAdded ? 'added' : ''}`}
                              onClick={(e) => handleAddToCart(p, e)}
                            >
                              {isAdded ? '✓ Added' : '🎟️ Add to Cart'}
                            </button>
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
                            <button
                              className={`btn-hex-add ${isAdded ? 'added' : ''}`}
                              onClick={(e) => handleAddToCart(p, e)}
                            >
                              {isAdded ? 'Added!' : 'Add to Cart'}
                            </button>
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
                            <button
                              className={`btn-orbit-add ${isAdded ? 'added' : ''}`}
                              onClick={(e) => handleAddToCart(p, e)}
                            >
                              {isAdded ? (<><Check className="w-3.5 h-3.5" /><span>Added!</span></>) : (<><ShoppingBag className="w-3.5 h-3.5" /><span>Add to Cart</span></>)}
                            </button>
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
                              <button
                                className={`btn-purple-pill-add ${isAdded ? 'added' : ''}`}
                                onClick={(e) => handleAddToCart(p, e)}
                              >
                                {isAdded ? (<><Check className="w-4 h-4 text-emerald-200" /><span>Added!</span></>) : (<><ShoppingBag className="w-4 h-4" /><span>Add to Cart</span></>)}
                              </button>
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
                            <button
                              className={`btn-neu-add-cart ${isAdded ? 'added' : ''}`}
                              onClick={(e) => handleAddToCart(p, e)}
                            >
                              {isAdded ? (<><Check className="w-3.5 h-3.5 text-emerald-600" /><span>Added!</span></>) : (<><ShoppingBag className="w-3.5 h-3.5" /><span>Add to Cart</span></>)}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Floating Ground Shadow with Breathing Physics */}
                      <div className="card-ground-shadow" />
                    </div>
                  );
                })}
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
