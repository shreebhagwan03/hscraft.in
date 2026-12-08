'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ImperialFrameShowcase } from '@/components/ImperialFrameShowcase';
import { TumblingGiftBagSection } from '@/components/TumblingGiftBagSection';
import { HomeWalkthrough3D } from '@/components/HomeWalkthrough3D';
import { MagicToyChestSection } from '@/components/MagicToyChestSection';
import { AirborneCatalog } from '@/components/AirborneCatalog';
import { Quick3DModal, Quick3DProduct } from '@/components/Quick3DModal';
import { sounds } from '@/lib/audio';
import {
  Sparkles,
  Frame,
  Gift,
  Bot,
  ArrowRight,
  ShieldCheck,
  Truck,
  RotateCcw,
  Star,
  ChevronDown,
  Eye,
} from 'lucide-react';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

export default function HomePage() {
  const router = useRouter();
  const pageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      if ('scrollRestoration' in history) {
        history.scrollRestoration = 'manual';
      }
      window.scrollTo(0, 0);
    }

    const lenis = new Lenis({
      duration: 0.85,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1.15,
      touchMultiplier: 1.8,
    });
    (window as any).__lenis = lenis;

    // Immediately enforce top position on fresh load / refresh
    lenis.scrollTo(0, { immediate: true });
    requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      lenis.scrollTo(0, { immediate: true });
    });

    const handleBeforeUnload = () => {
      window.scrollTo(0, 0);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    lenis.on('scroll', ScrollTrigger.update);

    const tickerFn = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerFn);
    gsap.ticker.lagSmoothing(500, 33);

    const ctx = gsap.context(() => {
      // 1. Story fade in for standard items (plays once, never reverses on scroll up)
      gsap.utils.toArray<HTMLElement>('.story-fade-in').forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 30 },
          {
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 85%',
              toggleActions: 'play none none none', // Never reverses on scroll up
            },
          }
        );
      });

      // 2. Section 3 (Discover The Magic 3 Ateliers) Entrance (plays once, no reverse scrub)
      const discSection = document.getElementById('section-discover-magic');
      if (discSection) {
        gsap.fromTo(
          discSection,
          { opacity: 0, y: 40 },
          {
            opacity: 1,
            y: 0,
            duration: 0.85,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: discSection,
              start: 'top 85%',
              once: true, // Only plays once going down, never reverses on scroll up
            },
          }
        );
      }

      // 3. Section 6 (Airborne 3D Catalog) Entrance (plays once, no reverse scrub)
      const catSection = document.getElementById('section-featured-collections');
      if (catSection) {
        gsap.fromTo(
          catSection,
          { opacity: 0, y: 40 },
          {
            opacity: 1,
            y: 0,
            duration: 0.85,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: catSection,
              start: 'top 85%',
              once: true, // Only plays once going down, never reverses on scroll up
            },
          }
        );
      }
    }, pageRef);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      ctx.revert();
      gsap.ticker.remove(tickerFn);
      lenis.destroy();
      delete (window as any).__lenis;
      ScrollTrigger.getAll().forEach((t) => t.kill());
    };
  }, []);

  const scrollToSection = (id: string) => {
    sounds.playPop(500);
    const target = document.getElementById(id);
    if (target) {
      const lenis = (window as any).__lenis;
      if (lenis) {
        lenis.scrollTo(target, { duration: 1.1, force: true, offset: -20 });
      } else {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const g = new URLSearchParams(window.location.search).get('goto');
      if (g) {
        setTimeout(() => {
          const el = document.getElementById(g);
          if (el) el.scrollIntoView({ behavior: 'auto' });
        }, 200);
      }
    }
  }, []);

  return (
    <div ref={pageRef} className="lumina-cinema-root">
      {/* ========================================================
          SECTIONS 1, 2 & 3: THE IMPERIAL FRAME SHOWCASE & CATEGORIES
          • First Scroll / Reload (Mode 1): Latakti hui frame zooms to 100vw x 100vh full page,
            products scroll, and right below it Categories ("chhote chhote boxes") appear!
          • Re-scroll / Dubara Scroll (Mode 2): Pehle latakti hui frame, baad me categories,
            and uske baad full-body wooden frame with 3D products runway!
          ======================================================== */}
      <section id="section-beginning" style={{ position: 'relative' }}>
        <ImperialFrameShowcase />
      </section>

      {/* ========================================================
          SECTION 4: THE ART OF GIFTING — TUMBLING & ROLLING GIFT BAG
          (User: "scroll karte time ek gift bag aaye ludakta gudakta usme se products nikale with details")
          ======================================================== */}
      <section id="section-art-of-gifting" style={{ position: 'relative' }}>
        <TumblingGiftBagSection />
      </section>

      {/* ========================================================
          3D Z-AXIS GALLERY WALKTHROUGH CORRIDOR
          (Gift aur Sandook ke beech ka 3D corridor section)
          ======================================================== */}
      <section id="section-3d-walkthrough" style={{ position: 'relative' }}>
        <HomeWalkthrough3D />
      </section>

      {/* ========================================================
          SECTION 5: THE MAGIC TOY CHEST ATELIER
          (Handcrafted Wooden Toy Chest with Wind-Up Key & Bouncy Spring Toys)
          ======================================================== */}
      <section id="section-toy-universe" style={{ position: 'relative' }}>
        <MagicToyChestSection />
      </section>

      {/* ========================================================
          SECTION 6: THE AIRBORNE 3D COLLECTION GRID
          (Interactive 3D tilt cards & full boutique catalog)
          ======================================================== */}
      <section id="section-featured-collections">
        <AirborneCatalog
          onOpenInspect={(product) => router.push(`/product/${product.id}`)}
          onCustomizeFrame={() => scrollToSection('section-beginning')}
        />
      </section>

      {/* ========================================================
          SECTION 8: CUSTOMER STORIES & VERIFIED LIVING TESTIMONIALS
          ======================================================== */}
      <section id="section-customer-stories" className="atelier-section-luxury" style={{ background: '#fefcf9', borderTop: '1px solid rgba(180, 140, 54, 0.1)', borderBottom: '1px solid rgba(180, 140, 54, 0.1)' }}>
        <div className="section-header-centered story-fade-in">
          <div className="section-number-pill">
            <span>Section 08 / 08 • Verified Reviews</span>
          </div>
          <h2 className="section-title-luxury">Loved by 4,200+ Homes Across India</h2>
          <p className="section-subtitle-luxury">
            Real stories from customers who celebrated weddings, anniversaries, and milestones with LUMINA 3D keepsakes.
          </p>
        </div>

        <div className="reviews-grid-luxury story-fade-in">
          <div className="review-card-luxury">
            <div className="review-stars">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 text-amber-400 fill-amber-400" />
              ))}
            </div>
            <p className="review-text">
              "The 3D preview was completely identical to the delivered frame! When my wife opened the Champagne Gold frame with our anniversary photo, she was in tears. Outstanding packaging and finish."
            </p>
            <div className="reviewer-info">
              <span className="reviewer-name">Vikram & Sneha R.</span>
              <span className="reviewer-loc">Bengaluru • Verified Anniversary Buyer</span>
            </div>
          </div>

          <div className="review-card-luxury">
            <div className="review-stars">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 text-amber-400 fill-amber-400" />
              ))}
            </div>
            <p className="review-text">
              "Ordered the Celestial Mystery Gift Chest for my sister's 25th birthday. The floating crystal keepsake inside feels like real jewelry. Delivery was super fast via Air Express!"
            </p>
            <div className="reviewer-info">
              <span className="reviewer-name">Ananya Sharma</span>
              <span className="reviewer-loc">Mumbai • Verified Birthday Buyer</span>
            </div>
          </div>

          <div className="review-card-luxury">
            <div className="review-stars">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 text-amber-400 fill-amber-400" />
              ))}
            </div>
            <p className="review-text">
              "The Mecha Bear in Liquid Chrome is a masterpiece for any desk. High quality porcelain and mirror reflections, exactly as simulated on the 3D website. Top tier craftsmanship."
            </p>
            <div className="reviewer-info">
              <span className="reviewer-name">Rohan Mehta</span>
              <span className="reviewer-loc">New Delhi • Verified Art Collector</span>
            </div>
          </div>
        </div>

        {/* Trust Guarantee Cards */}
        <div className="trust-cards-grid story-fade-in">
          <div className="trust-card-box">
            <Truck style={{ width: 32, height: 32, color: '#b45309', flexShrink: 0 }} />
            <div>
              <h4 className="trust-card-title">Insured Pan-India Air Delivery</h4>
              <p className="trust-card-sub">Direct to your doorstep with 5-layer shockproof packing.</p>
            </div>
          </div>

          <div className="trust-card-box">
            <ShieldCheck style={{ width: 32, height: 32, color: '#b45309', flexShrink: 0 }} />
            <div>
              <h4 className="trust-card-title">100% Break-Proof Guarantee</h4>
              <p className="trust-card-sub">Immediate zero-cost replacement if any transit defect occurs.</p>
            </div>
          </div>

          <div className="trust-card-box">
            <RotateCcw style={{ width: 32, height: 32, color: '#b45309', flexShrink: 0 }} />
            <div>
              <h4 className="trust-card-title">Bespoke Real-Time 3D Proof</h4>
              <p className="trust-card-sub">Experience precise interactive preview before master crafting.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          CLOSING FINALE — CINEMATIC LUXURY
          ======================================================== */}
      <section id="section-final-experience" className="cinematic-finale-stage">
        <div className="story-fade-in">
          <div className="section-number-pill" style={{ background: 'rgba(212, 175, 55, 0.2)', color: '#fef08a' }}>
            <span>The Lumina Atelier Finale</span>
          </div>

          <h2 className="section-title-luxury">
            Every Moment Deserves <br />
            <span className="gold-italic">To Be Immortalized.</span>
          </h2>

          <p className="section-subtitle-luxury">
            Begin your journey with LUMINA 3D Atelier today. Whether it is a couple portrait, a surprise celebration unboxing, or an art toy collector edition, every piece is sculpted to perfection.
          </p>

          <div className="finale-cta-row">
            <button
              onClick={() => scrollToSection('section-personalized-memories')}
              className="btn-luxury-primary"
            >
              <Sparkles style={{ width: 16, height: 16 }} />
              <span>Craft Your Bespoke 3D Keepsake</span>
            </button>

            <Link
              href="/shop"
              className="btn-luxury-secondary"
              style={{ background: 'transparent', color: '#ffffff', borderColor: 'rgba(212, 175, 55, 0.5)' }}
            >
              <Eye style={{ width: 16, height: 16 }} />
              <span>Explore All 100+ Boutique Gifts</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
