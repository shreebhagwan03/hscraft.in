'use client';

import React from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { sounds } from '@/lib/audio';
import { CATEGORIES, ALL_PRODUCTS } from '@/lib/products-data';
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

const bundles: BundleItem[] = [
  {
    id: 'bundle-eternal-couples',
    title: "The Eternal Couple's Suite",
    subtitle: 'Our signature bespoke 24K gold floating frame paired with a laser-engraved starlight crystal cube.',
    price: 6999,
    originalPrice: 8798,
    savings: 1799,
    image: '/assets/products/couple-portrait.jpg',
    itemsIncluded: [
      'Bespoke 3D Floating Frame (Portrait 12"x16")',
      'Starlight Laser Crystal Memory Cube',
      'Complimentary 24K Gold Foil Engraving',
      'Insured Air Packaging with Luxury Ribbon',
    ],
    badge: 'Most Popular Suite',
    rating: 5.0,
    reviews: 84,
  },
  {
    id: 'bundle-royal-heritage',
    title: 'Royal Heritage Grand Hamper',
    subtitle: 'A handcrafted velvet surprise chest paired with our Scandinavian warm oak floating frame.',
    price: 7499,
    originalPrice: 9397,
    savings: 1898,
    image: '/assets/products/velvet-gift-hamper.jpg',
    itemsIncluded: [
      'Imperial Velvet Mystery Surprise Box',
      'Nordic Warm Oak Floating Frame (10"x10")',
      'Faceted Optical Diamond Keepsake',
      'Handcrafted Silk Bow & Personalized Wax Seal',
    ],
    badge: 'Artisan Choice',
    rating: 4.9,
    reviews: 67,
  },
  {
    id: 'bundle-collectors-vault',
    title: "Collector's Vault Titanium Edition",
    subtitle: 'The ultimate luxury display: Liquid Mirror Chrome Mecha Bear figurine beside a satin champagne frame.',
    price: 7999,
    originalPrice: 10998,
    savings: 2999,
    image: '/assets/products/art-toy-collector.jpg',
    badge: 'Limited to 250 Units',
    itemsIncluded: [
      'Mecha Bear Art Toy in Liquid Chrome Finish',
      'Royal Champagne 3D Floating Frame',
      'Numbered Atelier Certificate of Authenticity',
      'Custom Acrylic Showcase Display Stand',
    ],
    rating: 5.0,
    reviews: 52,
  },
  {
    id: 'bundle-celebration-trunk',
    title: 'Celebration Joy Milestone Trunk',
    subtitle: 'The full celebratory experience featuring our twin ribbon rosette box and memory crystal.',
    price: 8299,
    originalPrice: 10497,
    savings: 2198,
    image: '/assets/products/balloons-celebration.jpg',
    badge: 'Milestone Special',
    itemsIncluded: [
      'Celestial Rosette Mystery Surprise Box',
      'Starlight Optical Laser Memory Prism',
      'Classic 3D Photo Frame of Your Choice',
      'Twin-Cannon Confetti Surprise on Unboxing',
    ],
    rating: 4.9,
    reviews: 43,
  },
];

export default function CollectionsPage() {
  const { addToCart } = useCart();

  return (
    <div className="collections-page-wrapper">
      {/* 1. Hero Banner */}
      <section className="collections-hero-header">
        <div className="section-header-centered">
          <div className="hero-tag-pill" style={{ margin: '0 auto 12px' }}>
            <Layers className="w-3.5 h-3.5 text-amber-600" />
            <span>Curated Artisan Collections</span>
          </div>
          <h1 className="section-title-luxury">{CATEGORIES.length} Master Atelier Categories</h1>
          <p className="section-subtitle-luxury">
            Explore 120+ personalized acrylic photos, metallic aluminium framed art, layflat photobooks, custom door nameplates, and keepsake gifts. Click any category to view its entire collection.
          </p>
        </div>
      </section>

      {/* 2. The 10 Categories Grid */}
      <section className="categories-grid-section">
        <div className="categories-container-luxury">
          <div className="categories-catalog-grid">
            {CATEGORIES.map((cat, idx) => {
              // Get 3 preview items for thumbnail strip
              const sampleProducts = ALL_PRODUCTS.filter((p) => p.category === cat.id).slice(0, 3);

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
        </div>
      </section>

      {/* 3. Signature Gift Suites & Bundles */}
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

      {/* 4. Luxury Trust Bar */}
      <section className="shop-trust-banner">
        <div className="trust-grid-container">
          <div className="trust-item">
            <Truck className="w-6 h-6 text-amber-600" />
            <div>
              <h4>Fast Air Express Delivery</h4>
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
