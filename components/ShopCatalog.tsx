'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { useCatalog } from '@/context/CatalogContext';
import { ProductCustomPreview } from '@/components/ProductCustomPreview';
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
  const { addToCart, toggleWishlist, isWishlisted, customPhoto, customPhotos, photoZoom, photoPan, resolveProductSlotPhotos, productSlotOverrides } = useCart();
  const { products, getTemplateForProduct } = useCatalog();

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
                <ProductCustomPreview
                  product={{ id: p.id, title: p.title, category: p.category, image: p.image }}
                  customPhoto={customPhoto}
                  customPhotos={customPhotos}
                  photoZoom={photoZoom}
                  photoPan={photoPan}
                  imgClassName="product-real-img"
                />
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
                    const tpl = getTemplateForProduct(p);
                    const slotCount = Math.max(1, tpl?.slots?.length || 1);
                    const resolvedPhotos = resolveProductSlotPhotos(p.id, slotCount).filter(Boolean);
                    const overrides = productSlotOverrides[p.id] || {};
                    addToCart({
                      id: p.id,
                      productId: p.id,
                      productMockupImage: p.image,
                      title: p.title,
                      category: p.category,
                      variant: 'Standard Atelier Edition',
                      price: p.price,
                      image: resolvedPhotos[0] || p.image,
                      originalPhotos: resolvedPhotos.length > 0 ? resolvedPhotos : undefined,
                      slotTransforms:
                        resolvedPhotos.length > 0
                          ? resolvedPhotos.map((_, idx) =>
                              overrides[idx]
                                ? { zoom: overrides[idx].zoom || 1, pan: overrides[idx].pan || { x: 0, y: 0 } }
                                : { zoom: photoZoom, pan: photoPan }
                            )
                          : undefined,
                      templateId: tpl?.id,
                      templateVersion: tpl?.version,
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
