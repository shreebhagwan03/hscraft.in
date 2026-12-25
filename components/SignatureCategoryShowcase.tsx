'use client';

import React, { useMemo, useRef } from 'react';
import Link from 'next/link';
import { useCatalog } from '@/context/CatalogContext';
import { CompactProductCard } from './CompactProductCard';
import { sounds } from '@/lib/audio';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';

const PREFERRED_SHOWCASE_ORDER = [
  'acrylic-photos',
  'photo-frame',
  'fridge-magnets',
  'wall-clocks',
  'gift-item',
  'nameplates',
  'keychains',
  'photo-stands',
];

const CATEGORY_COPY_FALLBACKS: Record<string, string> = {
  'acrylic-photos':
    'Crystal-clear UV printed acrylic wall frames & designer multi-photo collages built for vibrant color.',
  'photo-frame':
    'Handcrafted photo frames crafted to turn cherished portraits and family celebrations into timeless wall art.',
  'fridge-magnets':
    'Heart, leaf, round, cloud & custom shaped acrylic photo magnets crafted for everyday gifting.',
  'wall-clocks':
    'Custom photo wall clocks blending silent sweep movement with crystal-clear bespoke print quality.',
  'gift-item':
    'Thoughtfully curated keepsake hampers and personalized gifts tailored for anniversaries and milestones.',
  nameplates:
    'Architectural home nameplates crafted in engraved walnut wood and sleek illuminated acrylic.',
  keychains:
    'Durable front-and-back photo keychains milled with smooth edges for personal keepsakes.',
};

interface CategoryRowSectionProps {
  id: string;
  name: string;
  description: string;
  items: ReturnType<typeof useCatalog>['products'];
  reversed: boolean;
}

const CategoryRowSection: React.FC<CategoryRowSectionProps> = ({
  id,
  name,
  description,
  items,
  reversed,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollTrack = (dir: 'left' | 'right') => {
    if (!trackRef.current) return;
    sounds.playPop(500);
    const delta = Math.max(280, trackRef.current.clientWidth * 0.72);
    trackRef.current.scrollBy({
      left: dir === 'right' ? delta : -delta,
      behavior: 'smooth',
    });
  };

  return (
    <div className="hsc-split-band">
      <div className={`hsc-split-row ${reversed ? 'hsc-split-row--reversed' : ''}`}>
        <div className="hsc-split-info">
          <span className="hsc-split-accent-bar" />
          <h2 className="hsc-split-title">{name}</h2>
          <p className="hsc-split-desc">{description}</p>
          <Link
            href={`/shop?category=${encodeURIComponent(id)}`}
            className="hsc-split-view-btn"
            onClick={() => sounds.playPop(520)}
          >
            <span>View All Products</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="hsc-split-track-wrap">
          {items.length > 3 && (
            <button
              type="button"
              className="hsc-track-arrow hsc-track-arrow--left"
              onClick={() => scrollTrack('left')}
              aria-label={`Previous ${name} products`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}

          <div ref={trackRef} className="hsc-split-track">
            {items.map((item) => (
              <div key={item.id} className="hsc-split-slide">
                <CompactProductCard product={item} />
              </div>
            ))}
          </div>

          {items.length > 3 && (
            <button
              type="button"
              className="hsc-track-arrow hsc-track-arrow--right"
              onClick={() => scrollTrack('right')}
              aria-label={`More ${name} products`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const SignatureCategoryShowcase: React.FC = () => {
  const { products, categories } = useCatalog();

  const showcaseRows = useMemo(() => {
    const visibleProducts = products.filter((p) => p.visibleOnSite !== false);
    const byCategory = new Map<string, typeof visibleProducts>();

    visibleProducts.forEach((p) => {
      const catKey = (p.category || 'general').toLowerCase();
      if (!byCategory.has(catKey)) byCategory.set(catKey, []);
      byCategory.get(catKey)!.push(p);
    });

    const catMetaMap = new Map(categories.map((c) => [c.id.toLowerCase(), c]));
    const availableKeys = Array.from(byCategory.keys()).filter(
      (k) => (byCategory.get(k)?.length || 0) >= 2
    );

    const orderedKeys = [
      ...PREFERRED_SHOWCASE_ORDER.filter((k) => availableKeys.includes(k)),
      ...availableKeys.filter((k) => !PREFERRED_SHOWCASE_ORDER.includes(k)),
    ].slice(0, 4);

    return orderedKeys.map((key) => {
      const items = [...(byCategory.get(key) || [])]
        .sort((a, b) => (b.price > 0 ? 1 : 0) - (a.price > 0 ? 1 : 0))
        .slice(0, 8);
      const meta = catMetaMap.get(key);
      const fallbackName =
        items[0]?.categoryName ||
        key.replace(/-/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
      const desc =
        (meta?.description && meta.description.trim()) ||
        CATEGORY_COPY_FALLBACKS[key] ||
        `Explore customizable ${(meta?.name || fallbackName).toLowerCase()} crafted with rich finish and photo preview.`;

      return {
        id: meta?.id || key,
        name: meta?.name || fallbackName,
        description: desc,
        items,
      };
    });
  }, [products, categories]);

  if (showcaseRows.length === 0) return null;

  return (
    <section
      id="section-category-collections"
      className="hsc-split-showcase-section"
      aria-label="Featured Category Collections"
    >
      <div className="hsc-split-container">
        {showcaseRows.map((row, idx) => (
          <CategoryRowSection
            key={row.id}
            id={row.id}
            name={row.name}
            description={row.description}
            items={row.items}
            reversed={idx % 2 === 1}
          />
        ))}
      </div>
    </section>
  );
};
