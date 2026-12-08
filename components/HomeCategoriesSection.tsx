'use client';

import React from 'react';
import Link from 'next/link';
import { CATEGORIES } from '@/lib/products-data';
import { sounds } from '@/lib/audio';
import { Sparkles, ArrowRight } from 'lucide-react';

export const HomeCategoriesSection: React.FC = () => {
  return (
    <section id="section-categories-top" className="home-cat-top-stage">
      <div className="home-cat-top-container">
        {/* Compact Header */}
        <div className="home-cat-top-header">
          <div className="home-cat-pill-tag">
            <Sparkles style={{ width: 13, height: 13, color: '#b45309' }} />
            <span>Master Collections</span>
          </div>
          <h2 className="home-cat-top-title">
            Explore By <em>Category</em>
          </h2>
          <p className="home-cat-top-sub">
            Tap any category to customize with your photos • Handcrafted with museum-grade precision
          </p>
        </div>

        {/* 12 Compact Category Boxes ("chhote chhote boxes") */}
        <div className="home-cat-boxes-grid">
          {CATEGORIES.map((cat, idx) => (
            <Link
              key={cat.id}
              href={`/shop?category=${cat.id}`}
              onClick={() => sounds.playPop(480 + (idx % 6) * 30)}
              className="home-cat-box-card group"
              title={cat.description}
            >
              {/* Image Thumbnail */}
              <div className="home-cat-box-img-wrap">
                <img
                  src={cat.image}
                  alt={cat.name}
                  className={`home-cat-box-img ${cat.id === 'wall-clocks' ? 'is-clock-img' : ''}`}
                  loading="lazy"
                />
              </div>

              {/* Title & Badge */}
              <span className="home-cat-box-title">{cat.name}</span>
              <span className="home-cat-box-badge">{cat.badge}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};
