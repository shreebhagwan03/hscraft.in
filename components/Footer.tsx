'use client';

import React from 'react';
import Link from 'next/link';
import { Sparkles, ShieldCheck, Truck, RotateCcw, Heart, ArrowRight } from 'lucide-react';
import { sounds } from '@/lib/audio';

export const Footer: React.FC = () => {
  return (
    <footer className="site-footer-luxury">
      {/* Upper Feature Highlights */}
      <div className="footer-feature-ribbon">
        <div className="footer-feature-item">
          <Truck className="w-5 h-5 text-amber-500" />
          <div>
            <h5>Insured Pan-India Delivery</h5>
            <p>Direct to your doorstep with 5-layer shockproof packing.</p>
          </div>
        </div>

        <div className="footer-feature-item">
          <ShieldCheck className="w-5 h-5 text-amber-500" />
          <div>
            <h5>100% Break-Proof Guarantee</h5>
            <p>Immediate zero-cost replacement if any transit defect occurs.</p>
          </div>
        </div>

        <div className="footer-feature-item">
          <RotateCcw className="w-5 h-5 text-amber-500" />
          <div>
            <h5>Bespoke Real-Time 3D Proof</h5>
            <p>Experience precise interactive preview before master crafting.</p>
          </div>
        </div>
      </div>

      {/* Main Footer Content Columns */}
      <div className="footer-inner">
        <div className="footer-brand-col">
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <img
              src="/logo.png?v=2"
              alt="HSCraft"
              style={{
                height: 82,
                width: 'auto',
                display: 'block',
                objectFit: 'contain',
                background: 'transparent',
                filter: 'drop-shadow(0 2px 8px rgba(138, 92, 24, 0.15))',
                flexShrink: 0,
              }}
            />
          </div>
          <p className="footer-blurb">
            Elevating living memories, surprise unboxing moments, and designer collectible art with photorealistic real-time 3D WebGL technology.
          </p>
          <div className="footer-newsletter-wrap">
            <input
              type="email"
              placeholder="Enter email for private VIP releases..."
              className="footer-email-input"
            />
            <button
              className="footer-subscribe-btn"
              onClick={() => sounds.playChime()}
            >
              <span>Join</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </button>
          </div>
        </div>

        <div className="footer-col">
          <h4>Boutique Collections</h4>
          <Link href="/shop" onClick={() => sounds.playPop(480)}>Floating Photo Frames</Link>
          <Link href="/shop" onClick={() => sounds.playPop(480)}>Mystery Gift Hampers</Link>
          <Link href="/shop" onClick={() => sounds.playPop(480)}>Designer Art Toys</Link>
          <Link href="/shop" onClick={() => sounds.playPop(480)}>Optical Crystal Cubes</Link>
          <Link href="/collections" onClick={() => sounds.playPop(480)}>Curated Gift Suites</Link>
        </div>

        <div className="footer-col">
          <h4>3D Atelier Studios</h4>
          <Link href="/customizer" onClick={() => sounds.playPop(480)}>Photo Frame Customizer</Link>
          <Link href="/customizer" onClick={() => sounds.playPop(480)}>Mystery Box Unboxer</Link>
          <Link href="/customizer" onClick={() => sounds.playPop(480)}>Mecha Bear 360° Toybox</Link>
          <Link href="/customizer" onClick={() => sounds.playPop(480)}>Real Photo Upload Studio</Link>
          <Link href="/about" onClick={() => sounds.playPop(480)}>Museum-Grade Materials</Link>
        </div>

        <div className="footer-col">
          <h4>Customer Concierge</h4>
          <Link href="/contact" onClick={() => sounds.playPop(480)}>Track My Order</Link>
          <Link href="/contact" onClick={() => sounds.playPop(480)}>Shipping & Delivery FAQs</Link>
          <Link href="/about" onClick={() => sounds.playPop(480)}>Our Atelier Craftsmanship</Link>
          <Link href="/contact" onClick={() => sounds.playPop(480)}>Direct WhatsApp Support</Link>
          <Link href="/contact" onClick={() => sounds.playPop(480)}>Corporate & Bulk Inquiries</Link>
        </div>
      </div>

      <div className="footer-bottom-bar">
        <p className="footer-copyright">
          © 2026 HSCraft 3D Atelier. Converted to Next.js 14 App Router. Ultra-fast 120 FPS WebGL.
        </p>
        <div className="footer-badges-secure">
          <span>256-Bit SSL Encrypted Checkout</span>
          <span>•</span>
          <span>Pan-India Express Delivery</span>
        </div>
      </div>
    </footer>
  );
};
