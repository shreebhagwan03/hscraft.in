'use client';

import React from 'react';
import Link from 'next/link';
import { sounds } from '@/lib/audio';
import {
  Sparkles,
  ShieldCheck,
  Award,
  Layers,
  Heart,
  ArrowRight,
  Eye,
  CheckCircle2,
} from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="about-page-wrapper">
      {/* Hero Header */}
      <section className="about-hero-header">
        <div className="section-header-centered">
          <div className="hero-tag-pill" style={{ margin: '0 auto 12px' }}>
            <Award className="w-3.5 h-3.5 text-amber-500" />
            <span>The Atelier Story</span>
          </div>
          <h1 className="section-title-luxury">Where Living Memories Meet Spatial 3D</h1>
          <p className="section-subtitle-luxury">
            Founded with a singular mission: to liberate cherished photographs and precious gifts from flat surfaces into luminous, floating works of art.
          </p>
        </div>
      </section>

      {/* Main Narrative Section */}
      <section className="about-story-section">
        <div className="about-grid-content">
          <div className="about-text-col">
            <span className="story-sub-title">The Philosophy</span>
            <h2>Crafting Emotions in Three Dimensions</h2>
            <p>
              Traditional picture frames have remained unchanged for over a century — flat, static, and enclosed behind fragile green-tinted window glass. At <strong>HSCraft 3D</strong>, we asked: what if a photo frame felt alive? What if you could inspect every beveled angle in true 3D space before it is ever crafted?
            </p>
            <p>
              By combining high-performance WebGL graphics with master artisan joinery, we created India's first spatial memory atelier. Our frames utilize precision-engineered optical acrylic and floating standoffs that cast gentle drop shadows, making every memory float weightlessly.
            </p>

            <div className="story-features-list">
              <div className="story-feat-item">
                <CheckCircle2 className="w-5 h-5 text-amber-600 mr-3 flex-shrink-0" />
                <div>
                  <strong>Museum-Grade Optical Clarity:</strong> 99.8% light transmission with dual-sided anti-reflective coating.
                </div>
              </div>

              <div className="story-feat-item">
                <CheckCircle2 className="w-5 h-5 text-amber-600 mr-3 flex-shrink-0" />
                <div>
                  <strong>Genuine 24K Gold & Natural Oak:</strong> Hand-finished by generational artisans with satin lacquer protection.
                </div>
              </div>

              <div className="story-feat-item">
                <CheckCircle2 className="w-5 h-5 text-amber-600 mr-3 flex-shrink-0" />
                <div>
                  <strong>Zero-Reload 3D WebGL Technology:</strong> Exact what-you-see-is-what-you-get real-time proofing on any device.
                </div>
              </div>
            </div>
          </div>

          <div className="about-image-col">
            <div className="about-card-mosaic">
              <img
                src="/assets/products/royal-gold-frame.jpg"
                alt="24K Gold Frame"
                className="mosaic-img-main"
              />
              <div className="mosaic-accent-badge">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Handcrafted in India • Export Quality</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Four Pillars of Quality */}
      <section className="about-pillars-section">
        <div className="section-header-centered">
          <h2 className="section-title-luxury">Our Four Pillars of Perfection</h2>
          <p className="section-subtitle-luxury">
            Every step in our workflow is designed to ensure lifetime durability and breathtaking aesthetics.
          </p>
        </div>

        <div className="pillars-grid">
          <div className="pillar-card">
            <div className="pillar-icon">
              <Eye className="w-6 h-6 text-amber-600" />
            </div>
            <h3>1. Interactive 3D Proofing</h3>
            <p>
              No guesswork. Customers inspect the real photo in 360° with ambient light simulation before our artisans begin production.
            </p>
          </div>

          <div className="pillar-card">
            <div className="pillar-icon">
              <Layers className="w-6 h-6 text-amber-600" />
            </div>
            <h3>2. Five-Layer Depth Core</h3>
            <p>
              Beveled passe-partout matboards, optical core plates, and satin metallic surrounds create genuine physical dimension.
            </p>
          </div>

          <div className="pillar-card">
            <div className="pillar-icon">
              <ShieldCheck className="w-6 h-6 text-amber-600" />
            </div>
            <h3>3. Shockproof Courier Delivery</h3>
            <p>
              Each piece is nestled in custom laser-cut EVA foam, vacuum sealed, and shipped with pan-India insurance coverage.
            </p>
          </div>

          <div className="pillar-card">
            <div className="pillar-icon">
              <Heart className="w-6 h-6 text-amber-600" />
            </div>
            <h3>4. Lifetime Quality Promise</h3>
            <p>
              Our inks are UV-archival rated for 100+ years of color stability without fading, yellowing, or paper moisture curl.
            </p>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="about-cta-section">
        <div className="about-cta-box">
          <Sparkles className="w-10 h-10 text-amber-400 mx-auto mb-3" />
          <h2>Ready to Create Your Living 3D Memory?</h2>
          <p>Launch our interactive customizer and see your favorite photo float in real-time WebGL space.</p>
          <Link
            href="/customizer"
            className="btn-luxury-primary"
            style={{ margin: '24px auto 0' }}
            onClick={() => sounds.playPop(520)}
          >
            <span>Enter 3D Customizer Atelier</span>
            <ArrowRight className="w-4 h-4 ml-2" />
          </Link>
        </div>
      </section>
    </div>
  );
}
