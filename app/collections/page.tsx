'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { useCatalog } from '@/context/CatalogContext';
import { sounds } from '@/lib/audio';
import {
  ShoppingBag,
  Star,
  Check,
  ArrowRight,
  ShieldCheck,
  Gift,
  Heart,
  Truck,
  RotateCcw,
  Sparkles,
  Layers,
  Search,
  X,
} from 'lucide-react';

interface BundleItem {
  id: string;
  title: string;
  subtitle: string;
  price: number;
  originalPrice: number;
  savings: number;
  image: string;
  itemsIncluded: string[];
  badge: string;
  rating: number;
  reviews: number;
}

const bundles: BundleItem[] = [];

export default function CollectionsPage() {
  const { addToCart } = useCart();
  const { categories: displayCategories, products: displayProducts } = useCatalog();
  const [searchQuery, setSearchQuery] = useState('');

  const q = searchQuery.trim().toLowerCase();

  const matchingProducts = useMemo(() => {
    if (!q) return [];
    return displayProducts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.specs.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }, [displayProducts, q]);

  const filteredCategories = useMemo(() => {
    if (!q) return displayCategories;
    const matchedCatIds = new Set(matchingProducts.map((p) => p.category));
    return displayCategories.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) ||
        cat.description.toLowerCase().includes(q) ||
        cat.badge.toLowerCase().includes(q) ||
        matchedCatIds.has(cat.id)
    );
  }, [displayCategories, matchingProducts, q]);

  return (
    <div className="collections-page-wrapper">
      {/* 1. Hero Banner */}
      <section className="collections-hero-header">
        <div className="section-header-centered">
          <div className="hero-tag-pill" style={{ margin: '0 auto 12px' }}>
            <Layers className="w-3.5 h-3.5 text-amber-600" />
            <span>Curated Artisan Collections</span>
          </div>
          <h1 className="section-title-luxury">{displayCategories.length} Master Atelier Categories</h1>
          <p className="section-subtitle-luxury">
            Explore personalized acrylic photos, metallic aluminium framed art, layflat photobooks, custom door nameplates, and keepsake gifts. Click any category to view its entire collection.
          </p>
        </div>
      </section>

      {/* Sticky Search Bar for Categories & Products */}
      <div
        style={{
          position: 'sticky',
          top: 92,
          zIndex: 35,
          padding: '10px 20px',
          background: 'rgba(250, 248, 245, 0.9)',
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
        }}
      >
        <div
          style={{
            maxWidth: 560,
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '11px 18px',
            borderRadius: 9999,
            background: '#ffffff',
            border: '1.5px solid rgba(180, 140, 54, 0.35)',
            boxShadow: '0 8px 24px rgba(180, 140, 54, 0.1)',
          }}
        >
          <Search className="w-4 h-4 text-amber-700" style={{ flexShrink: 0 }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search categories or products..."
            aria-label="Search categories or products"
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: 14,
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
        </div>
      </div>

      {/* Matching Products Section (visible while searching) */}
      {q && (
        <section className="categories-grid-section" style={{ paddingTop: 0, paddingBottom: 16 }}>
          <div className="categories-container-luxury">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
              <h2 style={{ fontFamily: 'var(--font-heading, serif)', fontSize: '1.4rem', fontWeight: 700, color: '#1c1917', margin: 0 }}>
                Matching Products ({matchingProducts.length})
              </h2>
              {matchingProducts.length > 0 && (
                <Link
                  href={`/shop?q=${encodeURIComponent(searchQuery.trim())}`}
                  style={{ fontSize: 13, fontWeight: 700, color: '#b45309', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                >
                  <span>Open in All Products</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>

            {matchingProducts.length === 0 ? (
              <div
                style={{
                  padding: '28px 20px',
                  textAlign: 'center',
                  borderRadius: 16,
                  border: '1px dashed rgba(180, 140, 54, 0.35)',
                  background: 'rgba(255, 255, 255, 0.85)',
                  color: '#78716c',
                  fontWeight: 600,
                }}
              >
                No products matched &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              <div className="pdp-rec-grid">
                {matchingProducts.slice(0, 12).map((item) => (
                  <div key={item.id} className="pdp-rec-card">
                    <Link href={`/product/${item.id}`} className="pdp-rec-card-media" style={{ display: 'flex' }}>
                      <img src={item.image} alt={item.title} />
                      {item.badge && <span className="pdp-rec-badge">{item.badge}</span>}
                    </Link>
                    <div className="pdp-rec-body">
                      <Link href={`/product/${item.id}`} className="pdp-rec-item-title" title={item.title}>
                        {item.title}
                      </Link>
                      <div style={{ fontSize: 11.5, color: '#78716c', fontWeight: 600 }}>
                        {item.categoryName}
                      </div>
                      <div className="pdp-rec-price-row">
                        <span className="curr-price">₹{item.price.toLocaleString('en-IN')}</span>
                        {item.originalPrice > item.price && (
                          <span className="orig-price">₹{item.originalPrice.toLocaleString('en-IN')}</span>
                        )}
                      </div>
                      <button
                        type="button"
                        className="pdp-rec-btn-add"
                        onClick={() => {
                          sounds.playPop(520);
                          addToCart({
                            id: item.id,
                            title: item.title,
                            category: item.categoryName,
                            variant: 'Standard Atelier Edition',
                            price: item.price,
                            image: item.image,
                          });
                        }}
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Add to Bag</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 2. The Categories Grid */}
      <section className="categories-grid-section">
        <div className="categories-container-luxury">
          {filteredCategories.length === 0 ? (
            <div
              style={{
                padding: '36px 20px',
                textAlign: 'center',
                borderRadius: 18,
                border: '1px dashed rgba(180, 140, 54, 0.35)',
                background: 'rgba(255, 255, 255, 0.85)',
                color: '#78716c',
                fontWeight: 600,
              }}
            >
              {q ? `No categories matched "${searchQuery}".` : 'No categories available yet.'}
            </div>
          ) : (
          <div className="categories-catalog-grid">
            {filteredCategories.map((cat, idx) => {
              // Get 3 preview items for thumbnail strip
              const sampleProducts = displayProducts.filter((p) => p.category === cat.id).slice(0, 3);

              return (
                <Link
                  key={cat.id}
                  href={`/shop?category=${cat.id}`}
                  className="cat-catalog-card"
                  onClick={() => sounds.playPop(520)}
                >
                  {/* Category Main Image */}
                  <div className="cat-card-media">
                    <img src={cat.image} alt={cat.name} className="cat-card-img" />
                    <div className="cat-card-overlay" />
                    <span className="cat-card-badge">{cat.badge}</span>
                    <span className="cat-count-pill">{cat.itemCount} Products</span>
                  </div>

                  {/* Category Info */}
                  <div className="cat-card-body">
                    <div className="cat-num-index">0{idx + 1}</div>
                    <h3 className="cat-card-title">{cat.name}</h3>
                    <p className="cat-card-desc">{cat.description}</p>

                    {/* Thumbnail Strip of actual products in this category */}
                    <div className="cat-thumbnails-row">
                      <span className="cat-thumb-label">Previews:</span>
                      <div className="cat-thumb-strip">
                        {sampleProducts.map((sp) => (
                          <div key={sp.id} className="cat-thumb-item" title={sp.title}>
                            <img src={sp.image} alt={sp.title} />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Action Link */}
                    <div className="cat-card-action">
                      <span>View All {cat.itemCount} Products</span>
                      <ArrowRight className="w-4 h-4 text-amber-600 transition-transform group-hover:translate-x-1" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
          )}
        </div>
      </section>

      {/* 3. Signature Gift Suites & Bundles */}
      {bundles.length > 0 && (
      <section className="bundles-section-luxury">
        <div className="section-header-centered" style={{ marginBottom: '32px' }}>
          <div className="hero-tag-pill" style={{ margin: '0 auto 12px' }}>
            <Gift className="w-3.5 h-3.5 text-amber-600" />
            <span>Complete Gift Ensembles</span>
          </div>
          <h2 className="section-title-luxury">Signature Atelier Suites</h2>
          <p className="section-subtitle-luxury">
            Exclusively paired luxury gift suites combining our living 3D frames, surprise velvet hampers, and optical crystal keepsakes at privileged ensemble pricing.
          </p>
        </div>

        <div className="collections-container">
          <div className="bundles-grid-luxury">
            {bundles.map((b) => (
              <div key={b.id} className="bundle-card-luxury">
                <div className="bundle-media-wrap">
                  <img src={b.image} alt={b.title} className="bundle-img" />
                  <span className="bundle-badge">{b.badge}</span>
                  <span className="bundle-savings-pill">Save ₹{b.savings.toLocaleString('en-IN')}</span>
                </div>

                <div className="bundle-body">
                  <div className="bundle-rating-row">
                    <div className="star-icons">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <span className="rating-score">{b.rating}</span>
                    <span className="review-count">({b.reviews} verified reviews)</span>
                  </div>

                  <h3 className="bundle-title">{b.title}</h3>
                  <p className="bundle-subtitle">{b.subtitle}</p>

                  {/* Items Checklist */}
                  <div className="bundle-items-box">
                    <span className="bundle-items-title">Ensemble Includes:</span>
                    <ul className="bundle-checklist">
                      {b.itemsIncluded.map((item, idx) => (
                        <li key={idx}>
                          <Check className="w-3.5 h-3.5 text-emerald-600 mr-2 flex-shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Price & Action */}
                  <div className="bundle-price-footer">
                    <div>
                      <span className="curr-price">₹{b.price.toLocaleString('en-IN')}</span>
                      <span className="orig-price">₹{b.originalPrice.toLocaleString('en-IN')}</span>
                    </div>

                    <button
                      className="btn-luxury-primary"
                      onClick={() => {
                        sounds.playPop(520);
                        addToCart({
                          id: b.id,
                          title: b.title,
                          category: 'Luxury Suite Bundle',
                          variant: 'Curated Atelier Ensemble',
                          price: b.price,
                          image: b.image,
                        });
                      }}
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>Add Suite to Cart</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* 4. Luxury Trust Bar */}
      <section className="shop-trust-banner">
        <div className="trust-grid-container">
          <div className="trust-item">
            <Truck className="w-6 h-6 text-amber-600" />
            <div>
              <h4>Fast Express Delivery</h4>
              <p>Hand-packed with shockproof bubble foam across 28,000+ Indian pincodes.</p>
            </div>
          </div>
          <div className="trust-item">
            <ShieldCheck className="w-6 h-6 text-amber-600" />
            <div>
              <h4>Museum-Grade Guarantee</h4>
              <p>Archival anti-reflective acrylic and genuine 24K gold foil certification.</p>
            </div>
          </div>
          <div className="trust-item">
            <RotateCcw className="w-6 h-6 text-amber-600" />
            <div>
              <h4>Damage-Free Replacement</h4>
              <p>Zero-risk transit assurance with instant no-question replacement guarantee.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
