'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Product } from '@/lib/products-data';
import { useCart } from '@/context/CartContext';
import { ProductCustomPreview } from './ProductCustomPreview';
import { sounds } from '@/lib/audio';
import { ArrowRight, Check, Heart, ShoppingCart } from 'lucide-react';

interface CompactProductCardProps {
  product: Product;
  className?: string;
}

export const CompactProductCard: React.FC<CompactProductCardProps> = ({
  product,
  className = '',
}) => {
  const router = useRouter();
  const {
    cart,
    addToCart,
    isWishlisted,
    toggleWishlist,
    customPhoto,
    customPhotos,
    photoZoom,
    photoPan,
  } = useCart();

  const [justAdded, setJustAdded] = useState(false);

  const wishlisted = isWishlisted(product.id);
  const cartQty = cart.reduce(
    (sum, item) => (item.id === product.id ? sum + item.quantity : sum),
    0
  );

  const hasValidPrice = typeof product.price === 'number' && product.price > 0;
  const hasDiscount =
    hasValidPrice &&
    typeof product.originalPrice === 'number' &&
    product.originalPrice > product.price;
  const discountPct = hasDiscount
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  const badgeText = (product.badge || '').trim();
  const categoryLabel = (product.categoryName || product.category || 'Gift Item').trim();

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    sounds.playPop(540);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
    addToCart({
      id: product.id,
      title: product.title,
      price: product.price,
      variant: product.specs || 'Standard Edition',
      image: customPhoto || product.image,
      category: product.categoryName || product.category,
    });
  };

  const handleBuyNow = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    sounds.playPop(560);
    router.push(`/product/${product.id}`);
  };

  return (
    <div
      className={`pdp-rec-card ${cartQty > 0 ? 'in-cart' : ''} ${className}`.trim()}
      role="link"
      tabIndex={0}
      onClick={() => {
        sounds.playPop(500);
        router.push(`/product/${product.id}`);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          sounds.playPop(500);
          router.push(`/product/${product.id}`);
        }
      }}
    >
      <div className="pdp-rec-card-media">
        <ProductCustomPreview
          product={{
            id: product.id,
            title: product.title,
            category: product.category,
            image: product.image,
          }}
          customPhoto={customPhoto}
          customPhotos={customPhotos}
          photoZoom={photoZoom}
          photoPan={photoPan}
          loading="lazy"
        />

        {cartQty > 0 ? (
          <span className="pdp-rec-incart-pill">
            <Check className="w-3 h-3" />
            <span>In Cart ({cartQty})</span>
          </span>
        ) : badgeText ? (
          <span className="pdp-rec-badge">{badgeText}</span>
        ) : null}

        <button
          type="button"
          className={`pdp-rec-wish-btn ${wishlisted ? 'active' : ''}`}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            sounds.playPop(480);
            toggleWishlist(product.id);
          }}
          aria-label={wishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
          title={wishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
        >
          <Heart
            className={`w-3.5 h-3.5 ${
              wishlisted ? 'fill-rose-500 text-rose-500' : 'text-stone-600'
            }`}
          />
        </button>
      </div>

      <div className="pdp-rec-body">
        <span className="pdp-rec-cat-eyebrow">{categoryLabel}</span>

        <Link
          href={`/product/${product.id}`}
          className="pdp-rec-item-title"
          title={product.title}
          onClick={(e) => {
            e.stopPropagation();
            sounds.playPop(480);
          }}
        >
          {product.title}
        </Link>

        <div className="pdp-rec-price-row">
          {hasValidPrice ? (
            <>
              <span className="curr-price">₹{product.price.toLocaleString('en-IN')}</span>
              {hasDiscount && (
                <>
                  <span className="orig-price">
                    ₹{product.originalPrice.toLocaleString('en-IN')}
                  </span>
                  {discountPct > 0 && <span className="save-tag">{discountPct}% OFF</span>}
                </>
              )}
            </>
          ) : (
            <span className="curr-price price-request-label">Custom Price</span>
          )}
        </div>

        <div className="pdp-rec-actions">
          <button
            type="button"
            className={`pdp-rec-btn-add icon-only ${justAdded || cartQty > 0 ? 'added' : ''}`}
            onClick={handleQuickAdd}
            aria-label="Add to Cart"
            title={cartQty > 0 ? `In Cart (${cartQty}) — Add 1 more` : 'Add to Cart'}
          >
            {justAdded ? (
              <Check className="w-4 h-4" />
            ) : (
              <ShoppingCart className="w-4 h-4" />
            )}
            {cartQty > 0 && <span className="pdp-rec-cart-count">{cartQty}</span>}
          </button>

          <button
            type="button"
            className="pdp-rec-btn-buy"
            onClick={handleBuyNow}
          >
            <span>Buy Now</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
