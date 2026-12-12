'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { useCatalog } from '@/context/CatalogContext';
import { SearchModal } from '@/components/SearchModal';
import { sounds } from '@/lib/audio';
import {
  CustomerProfile,
  loadCustomerProfile,
  PROFILE_EVENT_NAME,
} from '@/lib/customer-profile';
import {
  ShoppingCart,
  Heart,
  Coins,
  User,
  Search,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const { totalCount, wishlistCount, openCart, coins } = useCart();
  const { settings } = useCatalog();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);

  useEffect(() => {
    setProfile(loadCustomerProfile());
    const onProfileChange = () => setProfile(loadCustomerProfile());
    window.addEventListener(PROFILE_EVENT_NAME, onProfileChange);
    return () => window.removeEventListener(PROFILE_EVENT_NAME, onProfileChange);
  }, []);

  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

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
        <span>
          {(settings.announcementText || 'Complimentary Handcrafted Gift Packaging & Fast Pan-India Delivery')
            .replace(/\bAir\s+(Delivery|Shipping)\b/gi, '$1')}
        </span>
      </div>

      {/* 2. Main Luxury Header */}
      <header className="site-header">
        <div className="header-container">
          {/* Brand Logo Only */}
          <Link
            href="/"
            className="brand-wrapper"
            aria-label="HSCraft Home"
            onClick={() => sounds.playPop(480)}
          >
            <img
              src="/logo.png?v=2"
              alt="HSCraft"
              style={{
                height: 64,
                width: 96,
                display: 'block',
                objectFit: 'fill',
                background: 'transparent',
                filter: 'drop-shadow(0 2px 6px rgba(138, 92, 24, 0.16))',
                flexShrink: 0,
              }}
            />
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

          {/* Right Actions: Search, Luxury Profile Icon, Wishlist and Cart */}
          <div className="header-actions">
            {/* Product Search Button / Bar */}
            <button
              type="button"
              className="navbar-search-trigger"
              onClick={() => {
                sounds.playPop(500);
                setIsSearchOpen(true);
              }}
              title="Search products (Ctrl+K)"
              aria-label="Search products"
            >
              <Search className="w-4 h-4 text-amber-700" />
              <span className="navbar-search-placeholder">Search products...</span>
            </button>

            {/* Single Luxury Profile Icon Button */}
            <Link
              href="/profile"
              className="luxury-profile-btn"
              title={
                profile
                  ? `${profile.name} (${coins.toLocaleString()} Coins)`
                  : `My Profile & Wallet (${coins.toLocaleString()} Coins)`
              }
              onClick={() => sounds.playPop(500)}
            >
              <div className="profile-icon-avatar">
                <User className="w-[18px] h-[18px] text-amber-900" />
                <span className="profile-active-gem" />
              </div>
            </Link>

            {/* Wishlist Icon Button with Top-Right Corner Badge */}
            <Link
              href="/shop"
              className="nav-icon-square-btn"
              onClick={() => sounds.playPop(460)}
              title="Wishlist"
              aria-label="Wishlist"
            >
              <Heart className="w-[18px] h-[18px] fill-red-600 text-red-600" />
              {wishlistCount > 0 && (
                <span className="nav-icon-top-badge">{wishlistCount}</span>
              )}
            </Link>

            {/* Cart Icon Button with Top-Right Corner Badge */}
            <button
              type="button"
              className="nav-icon-square-btn"
              onClick={openCart}
              title="Open Cart"
              aria-label="Open Cart"
            >
              <ShoppingCart className="w-[18px] h-[18px] text-slate-700" />
              <span className={`nav-icon-top-badge ${totalCount === 0 ? 'is-zero' : ''}`}>
                {totalCount}
              </span>
            </button>
          </div>
        </div>
      </header>
      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  );
};
