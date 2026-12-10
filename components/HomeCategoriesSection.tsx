'use client';

import React from 'react';
import Link from 'next/link';
import { useCatalog } from '@/context/CatalogContext';
import { sounds } from '@/lib/audio';
import { Sparkles } from 'lucide-react';

export const HomeCategoriesSection: React.FC = () => {
  const { categories: liveCategories } = useCatalog();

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

        {/* Category Boxes */}
        {liveCategories.length > 0 ? (
          <div className="home-cat-boxes-grid">
            {liveCategories.map((cat, idx) => (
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
        ) : (
          <div
            style={{
              textAlign: 'center',
              padding: '28px 18px',
              borderRadius: 18,
              border: '1px dashed rgba(180, 140, 54, 0.35)',
              background: 'rgba(255, 255, 255, 0.75)',
              color: '#78716c',
              fontSize: 13.5,
              fontWeight: 600,
            }}
          >
            Categories added to the store will appear here automatically.
          </div>
        )}
      </div>
    </section>
  );
};
