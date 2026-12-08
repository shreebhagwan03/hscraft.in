'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { sounds } from '@/lib/audio';
import {
  ShoppingBag,
  Heart,
  Menu,
  X,
  Coins,
  User,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const { totalCount, wishlistCount, openCart, coins } = useCart();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // E-commerce standard navigation tabs requested by user
  const navLinks = [
    { label: 'All Products', href: '/shop' },
    { label: 'Categories', href: '/collections' },
    { label: 'Contact', href: '/contact' },
  ];

  return (
    <>
      {/* 1. Top Clean Announcement Bar (No Dummy Emojis) */}
      <div className="top-notice-bar">
        <span className="notice-pill">2026 Collection</span>
        <span>Complimentary Handcrafted Gift Packaging & Fast Pan-India Air Delivery</span>
      </div>

      {/* 2. Main Luxury Header */}
      <header className="site-header">
        <div className="header-container">
          {/* Mobile Menu Toggle */}
          <button
            className="mobile-menu-btn md:hidden"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Clean Typography Brand Logo - No Emoji */}
          <Link
            href="/"
            className="brand-wrapper"
            onClick={() => sounds.playPop(480)}
          >
            <div>
              <span className="brand-name">LUMINA</span>
              <span className="brand-edition">3D ATELIER</span>
            </div>
          </Link>

          {/* Clean Navigation Links: All Products, Categories, Contact */}
          <nav className="ecom-nav-links">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`ecom-nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => sounds.playPop(520)}
                >
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Actions: Luxury Profile Icon, Wishlist and Cart */}
          <div className="header-actions">
            {/* Single Luxury Profile Icon Button */}
            <Link
              href="/profile"
              className="luxury-profile-btn"
              title={`My Profile & Atelier Wallet (${coins.toLocaleString()} Coins)`}
              onClick={() => sounds.playPop(500)}
            >
              <div className="profile-icon-avatar">
                <User className="w-[18px] h-[18px] text-amber-900" />
                <span className="profile-active-gem" />
              </div>
            </Link>

            {/* Wishlist Button */}
            <Link
              href="/shop"
              className="action-icon-pill wishlist-pill-header"
              onClick={() => sounds.playPop(460)}
              title="Wishlist"
            >
              <Heart className="w-4 h-4 text-stone-700" />
              <span className="action-pill-label">Wishlist</span>
              {wishlistCount > 0 && (
                <span className="cart-counter">{wishlistCount}</span>
              )}
            </Link>

            {/* Cart / Add to Cart Button */}
            <button
              className="btn-cart-luxury"
              onClick={openCart}
              title="Open Cart"
            >
              <ShoppingBag className="w-4 h-4 text-white" />
              <span className="cart-text-label">Cart</span>
              <span className="cart-badge-count">{totalCount}</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className="mobile-nav-drawer">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="mobile-nav-link"
                onClick={() => {
                  sounds.playPop(500);
                  setIsMobileMenuOpen(false);
                }}
              >
                <span>{link.label}</span>
              </Link>
            ))}
          </div>
        )}
      </header>
    </>
  );
};
