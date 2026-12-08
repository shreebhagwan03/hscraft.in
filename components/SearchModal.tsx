'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Search, X, Sparkles, ArrowRight } from 'lucide-react';
import { sounds } from '@/lib/audio';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const searchableProducts = [
  {
    id: 'prod-royal-frame',
    title: 'Royal Champagne 3D Floating Frame',
    category: 'Bespoke Memories',
    price: 4499,
    image: '/assets/products/royal-gold-frame.jpg',
    href: '/product/frame-1',
  },
  {
    id: 'prod-crystal-cube',
    title: 'Starlight Crystal Laser Memory Cube',
    category: 'Optical Keepsakes',
    price: 3499,
    image: '/assets/products/crystal-memory-cube.jpg',
    href: '/product/crystal-2',
  },
  {
    id: 'prod-gift-hamper',
    title: 'Imperial Velvet Surprise Chest',
    category: 'Luxury Unboxing',
    price: 2999,
    image: '/assets/products/velvet-gift-hamper.jpg',
    href: '/product/hamper-1',
  },
  {
    id: 'prod-mecha-toy',
    title: 'Mecha Bear Collector Art Figurine',
    category: 'Designer Toys',
    price: 3999,
    image: '/assets/products/art-toy-collector.jpg',
    href: '/product/toy-1',
  },
  {
    id: 'prod-oak-frame',
    title: 'Nordic Warm Oak Floating Frame',
    category: 'Organic Minimalist',
    price: 3999,
    image: '/assets/products/scandi-oak-frame.jpg',
    href: '/product/wood-1',
  },
  {
    id: 'prod-rosette-chest',
    title: 'Celestial Rosette Surprise Box',
    category: 'Unboxing Delight',
    price: 2799,
    image: '/assets/products/rosette-gift-chest.jpg',
    href: '/product/mystery-1',
  },
];

export const SearchModal: React.FC<SearchModalProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');

  if (!isOpen) return null;

  const filtered = searchableProducts.filter(
    (p) =>
      p.title.toLowerCase().includes(query.toLowerCase()) ||
      p.category.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="search-modal-backdrop" onClick={onClose}>
      <div className="search-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="search-input-header">
          <Search className="w-5 h-5 text-amber-600 mr-3" />
          <input
            type="text"
            placeholder="Search floating frames, gift boxes, crystals, or collector toys..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            className="search-main-input"
          />
          <button className="search-close-btn" onClick={onClose}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="search-results-list">
          {filtered.length === 0 ? (
            <div className="search-no-results">
              <Sparkles className="w-8 h-8 text-amber-400 mx-auto mb-2" />
              <p>No matches found for "{query}"</p>
              <span>Try "frame", "velvet", "crystal", or "toy"</span>
            </div>
          ) : (
            filtered.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="search-item-row"
                onClick={() => {
                  sounds.playPop(480);
                  onClose();
                }}
              >
                <img src={item.image} alt={item.title} className="search-item-thumb" />
                <div className="search-item-details">
                  <span className="search-item-cat">{item.category}</span>
                  <h4 className="search-item-title">{item.title}</h4>
                  <span className="search-item-price">₹{item.price.toLocaleString('en-IN')}</span>
                </div>
                <ArrowRight className="w-4 h-4 text-stone-400 ml-auto" />
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
