'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { sounds } from '@/lib/audio';
import {
  Home,
  LayoutGrid,
  Sparkles,
  Heart,
  ShoppingBag,
  User,
} from 'lucide-react';

export const MobileAppBottomNav: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { totalCount, wishlistCount, openCart, isOpen: isCartOpen } = useCart();

  const isHome = pathname === '/';
  const isShop = pathname === '/shop' || pathname.startsWith('/product');

  const handleHomeClick = (e: React.MouseEvent) => {
    sounds.playPop(480);
    if (isHome) {
      e.preventDefault();
      const lenis = (window as any).__lenis;
      if (lenis) {
        lenis.scrollTo(0, { duration: 0.9, force: true });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const handleStudioClick = (e: React.MouseEvent) => {
    e.preventDefault();
    sounds.playChime();
    if (isHome) {
      const target = document.getElementById('section-beginning');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      router.push('/?goto=section-beginning');
    }
  };

  const handleShopClick = () => {
    sounds.playPop(520);
  };

  const handleWishlistClick = (e: React.MouseEvent) => {
    sounds.playPop(500);
    if (pathname !== '/shop') {
      router.push('/shop');
    }
  };

  const handleCartClick = () => {
    sounds.playPop(560);
    openCart();
  };

  return (
    <nav
      className="mobile-app-bottom-bar"
      aria-label="Mobile App Navigation"
      role="navigation"
    >
      <div className="mobile-app-nav-inner">
        {/* TAB 1: HOME */}
        <Link
          href="/"
          onClick={handleHomeClick}
          className={`mobile-app-tab-btn ${isHome && !isCartOpen ? 'active' : ''}`}
        >
          <div className="tab-icon-wrap">
            <Home className="tab-icon" />
            {isHome && !isCartOpen && <span className="tab-active-dot" />}
          </div>
          <span className="tab-label">Home</span>
        </Link>

        {/* TAB 2: SHOP / CATALOG */}
        <Link
          href="/shop"
          onClick={handleShopClick}
          className={`mobile-app-tab-btn ${isShop && !isCartOpen ? 'active' : ''}`}
        >
          <div className="tab-icon-wrap">
            <LayoutGrid className="tab-icon" />
            {isShop && !isCartOpen && <span className="tab-active-dot" />}
          </div>
          <span className="tab-label">Shop</span>
        </Link>

        {/* TAB 3: CENTER FLOATING 3D ATELIER JEWEL BUTTON */}
        <button
          onClick={handleStudioClick}
          className="mobile-app-center-jewel"
          title="3D Frame Atelier Studio"
          aria-label="3D Frame Atelier Studio"
        >
          <div className="jewel-outer-halo">
            <div className="jewel-inner-disc">
              <Sparkles className="jewel-icon" />
            </div>
          </div>
          <span className="jewel-label">3D Studio</span>
        </button>

        {/* TAB 4: WISHLIST */}
        <button
          onClick={handleWishlistClick}
          className="mobile-app-tab-btn"
          title="Saved Items"
        >
          <div className="tab-icon-wrap">
            <Heart className="tab-icon" />
            {wishlistCount > 0 && (
              <span className="tab-badge-counter badge-ruby">
                {wishlistCount > 99 ? '99+' : wishlistCount}
              </span>
            )}
          </div>
          <span className="tab-label">Saved</span>
        </button>

        {/* TAB 5: BAG / CART */}
        <button
          onClick={handleCartClick}
          className={`mobile-app-tab-btn ${isCartOpen ? 'active' : ''}`}
          title="Shopping Bag"
        >
          <div className="tab-icon-wrap">
            <ShoppingBag className="tab-icon" />
            {totalCount > 0 && (
              <span className="tab-badge-counter badge-gold">
                {totalCount > 99 ? '99+' : totalCount}
              </span>
            )}
            {isCartOpen && <span className="tab-active-dot" />}
          </div>
          <span className="tab-label">Bag</span>
        </button>
      </div>
    </nav>
  );
};
