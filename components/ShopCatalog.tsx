'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { sounds } from '@/lib/audio';
import {
  Sparkles,
  ShoppingBag,
  Star,
  Eye,
  Heart,
  ShieldCheck,
  Truck,
} from 'lucide-react';

interface ProductItem {
  id: string;
  title: string;
  category: string;
  price: number;
  originalPrice: number;
  image: string;
  badge: string;
  rating: number;
  reviews: number;
}

export const ShopCatalog: React.FC<{ onCustomizeFrame: () => void }> = ({ onCustomizeFrame }) => {
  const router = useRouter();
  const { addToCart, toggleWishlist, isWishlisted } = useCart();

  const products: ProductItem[] = [
    {
      id: 'prod-royal-frame',
      title: 'Royal Champagne 3D Floating Frame',
      category: 'Bespoke Memories',
      price: 4499,
      originalPrice: 5999,
      image: '/assets/products/royal-gold-frame.jpg',
      badge: 'Bestseller Atelier',
      rating: 5.0,
      reviews: 142,
    },
    {
      id: 'prod-crystal-cube',
      title: 'Starlight Crystal Laser Memory Cube',
      category: 'Optical Keepsakes',
      price: 3499,
      originalPrice: 4299,
      image: '/assets/products/crystal-memory-cube.jpg',
      badge: 'Prismatic Glow',
      rating: 4.9,
      reviews: 98,
    },
    {
      id: 'prod-gift-hamper',
      title: 'Imperial Velvet Surprise Chest',
      category: 'Luxury Unboxing',
      price: 2999,
      originalPrice: 3899,
      image: '/assets/products/velvet-gift-hamper.jpg',
      badge: 'Twin Ribbon Bow',
      rating: 4.9,
      reviews: 115,
    },
    {
      id: 'prod-mecha-toy',
      title: 'Mecha Bear Collector Art Figurine',
      category: 'Designer Toys',
      price: 3999,
      originalPrice: 4999,
      image: '/assets/products/art-toy-collector.jpg',
      badge: 'Limited Edition',
      rating: 5.0,
      reviews: 84,
    },
    {
      id: 'prod-oak-frame',
      title: 'Nordic Warm Oak Floating Frame',
      category: 'Organic Minimalist',
      price: 3999,
      originalPrice: 4899,
      image: '/assets/products/scandi-oak-frame.jpg',
      badge: 'Natural Woodgrain',
      rating: 4.8,
      reviews: 73,
    },
    {
      id: 'prod-rosette-chest',
      title: 'Celestial Rosette Surprise Box',
      category: 'Unboxing Delight',
      price: 2799,
      originalPrice: 3499,
      image: '/assets/products/rosette-gift-chest.jpg',
      badge: 'Handcrafted Silk',
      rating: 4.9,
      reviews: 62,
    },
  ];

  return (
    <section className="atelier-section-luxury">
      <div className="section-header-centered">
        <div className="hero-tag-pill" style={{ margin: '0 auto 12px' }}>
          <ShoppingBag className="w-3.5 h-3.5 text-amber-500" />
          <span>Curated Boutique</span>
        </div>
        <h2 className="section-title-luxury">The 2026 Atelier Collection</h2>
        <p className="section-subtitle-luxury">
          Each piece is individually handcrafted, inspected, and paired with our interactive WebGL preview experience.
        </p>
      </div>

      <div className="product-grid-luxury">
        {products.map((p) => {
          const wishlisted = isWishlisted(p.id);
          return (
            <div
              key={p.id}
              className="product-card-luxury"
              onClick={() => {
                sounds.playPop(480);
                router.push(`/product/${p.id}`);
              }}
            >
              <div className="product-card-badge">{p.badge}</div>

              {/* Wishlist Heart Button on Card Top Right */}
              <button
                className={`wishlist-heart-btn ${wishlisted ? 'active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  sounds.playPop(480);
                  toggleWishlist(p.id);
                }}
                title={wishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
              >
                <Heart
                  className={`w-4 h-4 ${wishlisted ? 'fill-rose-500 text-rose-500' : 'text-stone-600'}`}
                />
              </button>

              {/* Product Real Image - Direct Link to PDP */}
              <Link
                href={`/product/${p.id}`}
                className="product-image-container"
                onClick={() => sounds.playPop(480)}
              >
                <img src={p.image} alt={p.title} className="product-real-img" />
              </Link>

              {/* Card Content */}
              <div className="product-card-body">
                <span className="product-cat-tag">{p.category}</span>
                <Link
                  href={`/product/${p.id}`}
                  className="product-title-link"
                  onClick={() => sounds.playPop(480)}
                >
                  <h3 className="product-title-text">{p.title}</h3>
                </Link>

              <div className="product-rating-row">
                <div className="star-icons">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <span className="rating-score">{p.rating}</span>
                <span className="review-count">({p.reviews} verified reviews)</span>
              </div>

              <div className="product-price-row">
                <div>
                  <span className="curr-price">₹{p.price.toLocaleString('en-IN')}</span>
                  <span className="orig-price">₹{p.originalPrice.toLocaleString('en-IN')}</span>
                </div>

                <button
                  className="btn-add-cart-mini"
                  onClick={(e) => {
                    e.stopPropagation();
                    addToCart({
                      id: p.id,
                      title: p.title,
                      category: p.category,
                      variant: 'Standard Atelier Edition',
                      price: p.price,
                      image: p.image,
                    });
                  }}
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add</span>
                </button>
              </div>
            </div>
          </div>
        );
      })}
      </div>

      {/* Explore Full Boutique CTA */}
      <div style={{ textAlign: 'center', marginTop: '48px' }}>
        <Link
          href="/shop"
          className="btn-luxury-primary"
          style={{ display: 'inline-flex', padding: '14px 32px' }}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Explore All 100+ Boutique Products</span>
        </Link>
      </div>
    </section>
  );
};
