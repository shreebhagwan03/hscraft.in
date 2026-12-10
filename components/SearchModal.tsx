'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, X, Sparkles, ArrowRight } from 'lucide-react';
import { useCatalog } from '@/context/CatalogContext';
import { sounds } from '@/lib/audio';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const { products } = useCatalog();
  const router = useRouter();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const q = query.trim().toLowerCase();
  const matches = q
    ? products.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.specs.toLowerCase().includes(q)
      )
    : products;
  const visibleItems = matches.slice(0, q ? 24 : 8);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!q) return;
    sounds.playPop(500);
    onClose();
    router.push(`/shop?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <div className="search-modal-backdrop" onClick={onClose}>
      <div className="search-modal-content" onClick={(e) => e.stopPropagation()}>
        <form onSubmit={handleSubmit} className="search-input-header">
          <Search className="w-5 h-5 text-amber-600 mr-3" />
          <input
            type="text"
            placeholder="Search frames, acrylic photos, clocks, gifts, toys..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            className="search-main-input"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: '#78716c',
                marginRight: 8,
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              Clear
            </button>
          )}
          <button type="button" className="search-close-btn" onClick={onClose} aria-label="Close search">
            <X className="w-5 h-5" />
          </button>
        </form>

        <div className="search-results-list">
          {q && matches.length > 0 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '4px 12px 8px',
                fontSize: 12,
                color: '#78716c',
                fontWeight: 600,
              }}
            >
              <span>
                {matches.length} matching {matches.length === 1 ? 'product' : 'products'}
              </span>
              <Link
                href={`/shop?q=${encodeURIComponent(query.trim())}`}
                onClick={() => {
                  sounds.playPop(500);
                  onClose();
                }}
                style={{
                  color: '#b45309',
                  fontWeight: 700,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <span>View all in Shop</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          {visibleItems.length === 0 ? (
            <div className="search-no-results">
              <Sparkles className="w-8 h-8 text-amber-400 mx-auto mb-2" />
              <p>{query ? `No matches found for "${query}"` : 'No products in catalog yet'}</p>
              <span>
                {query
                  ? 'Try another keyword like "frame", "clock", "nameplate", or "gift"'
                  : 'Products added in Firestore will appear here.'}
              </span>
            </div>
          ) : (
            visibleItems.map((item) => (
              <Link
                key={item.id}
                href={`/product/${item.id}`}
                className="search-item-row"
                onClick={() => {
                  sounds.playPop(480);
                  onClose();
                }}
              >
                <img src={item.image} alt={item.title} className="search-item-thumb" />
                <div className="search-item-details">
                  <span className="search-item-cat">{item.categoryName || item.category}</span>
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
