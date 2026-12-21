'use client';

import React, { useMemo, useRef, useState } from 'react';
import { FrameStudio } from '@/components/FrameStudio';
import { GiftUnboxer } from '@/components/GiftUnboxer';
import { ToyPlayground } from '@/components/ToyPlayground';
import { UniversalCustomerEditor } from '@/components/UniversalCustomerEditor';
import { useCatalog } from '@/context/CatalogContext';
import { useCart } from '@/context/CartContext';
import { sounds } from '@/lib/audio';
import { Sparkles, Frame, Gift, Bot, Wand2, Upload, Image as ImageIcon } from 'lucide-react';

export default function CustomizerPage() {
  const [activeStudio, setActiveStudio] = useState<'universal' | 'frames' | 'gifts' | 'toys'>('universal');
  const { products, categories, getTemplateForProduct } = useCatalog();
  const { addToCart, openCart, customPhoto, uploadGlobalPhotoFile, setGlobalCustomPhoto } = useCart();
  const masterPhotoInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [selectedProductId, setSelectedProductId] = useState<string>('');

  const eligibleProducts = useMemo(() => {
    return products.filter((p) => {
      if (selectedCat !== 'all' && p.category !== selectedCat) return false;
      const tpl = getTemplateForProduct(p);
      return tpl.capabilities.customizable;
    });
  }, [products, selectedCat, getTemplateForProduct]);

  const activeProduct = useMemo(() => {
    return (
      eligibleProducts.find((p) => p.id === selectedProductId) ||
      eligibleProducts[0] ||
      products[0]
    );
  }, [eligibleProducts, selectedProductId, products]);

  const activeTemplate = useMemo(() => {
    return activeProduct ? getTemplateForProduct(activeProduct) : null;
  }, [activeProduct, getTemplateForProduct]);

  const studios = [
    {
      id: 'universal',
      label: 'Universal AI Personalizer',
      icon: Wand2,
      desc: 'Frames, Magnets, Keychains, Nameplates & Gifts',
    },
    {
      id: 'frames',
      label: '3D Frame Atelier',
      icon: Frame,
      desc: '360° Real Photo Upload & PBR Materials',
    },
    {
      id: 'gifts',
      label: 'Mystery Gift Unboxer',
      icon: Gift,
      desc: 'Interactive Ribbon & Crystal Surprise',
    },
    {
      id: 'toys',
      label: 'Mecha Bear Toybox 360°',
      icon: Bot,
      desc: 'Art Collectible & Physics Motions',
    },
  ];

  return (
    <div className="customizer-page-wrapper">
      {/* Studio Selector Header */}
      <div className="customizer-hero-nav">
        <div className="section-header-centered">
          <div className="hero-tag-pill" style={{ margin: '0 auto 12px' }}>
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Universal AI & 3D Studio</span>
          </div>
          <h1 className="section-title-luxury">HSCraft Custom Atelier</h1>
          <p className="section-subtitle-luxury">
            Personalize acrylic photo frames, custom-shape fridge magnets, front & back keychains, door nameplates, wall clocks, and curated gifts with live AI smart-fit.
          </p>

          {/* Studio Switcher Buttons */}
          <div className="studio-tabs-row">
            {studios.map((s) => {
              const Icon = s.icon;
              const isActive = activeStudio === s.id;
              return (
                <button
                  key={s.id}
                  className={`studio-tab-btn ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    sounds.playPop(520);
                    setActiveStudio(s.id as any);
                  }}
                >
                  <Icon className="w-4 h-4" />
                  <div className="text-left">
                    <span className="studio-tab-title">{s.label}</span>
                    <span className="studio-tab-desc">{s.desc}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Render Active Studio */}
      <div className="active-studio-container">
        {activeStudio === 'universal' && (
          <div style={{ maxWidth: 1180, margin: '0 auto', padding: '16px 16px 48px', display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 12,
                padding: 14,
                borderRadius: 14,
                background: '#fffaf3',
                border: '1px solid #f1dfc2',
              }}
            >
              <input
                ref={masterPhotoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                style={{ display: 'none' }}
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  try {
                    await uploadGlobalPhotoFile(file);
                    sounds.playChime();
                  } catch {
                    // Keep the current master photo if the new file cannot be processed.
                  } finally {
                    event.target.value = '';
                  }
                }}
              />
              {customPhoto ? (
                <img
                  src={customPhoto}
                  alt="Your shared customer photo"
                  style={{ width: 58, height: 58, objectFit: 'cover', borderRadius: 10, border: '1px solid #e7d4b7' }}
                />
              ) : (
                <div style={{ width: 58, height: 58, display: 'grid', placeItems: 'center', borderRadius: 10, background: '#f5ead9', color: '#92400e' }}>
                  <ImageIcon className="w-6 h-6" />
                </div>
              )}
              <div style={{ flex: 1, minWidth: 180 }}>
                <strong style={{ display: 'block', fontSize: 14, color: '#292524' }}>Upload your photo once</strong>
                <span style={{ display: 'block', fontSize: 12, color: '#78716c', marginTop: 3 }}>
                  {customPhoto ? 'This photo will be pre-filled in each product you customize.' : 'The same photo will be pre-filled across the products you customize.'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => masterPhotoInputRef.current?.click()}
                style={{ padding: '10px 14px', borderRadius: 9, border: '1px solid #b45309', background: '#b45309', color: '#fff', fontSize: 12, fontWeight: 800, cursor: 'pointer' }}
              >
                <Upload className="w-4 h-4" style={{ display: 'inline', marginRight: 6, verticalAlign: 'middle' }} />
                {customPhoto ? 'Change Photo' : 'Upload Photo'}
              </button>
              {customPhoto && (
                <button
                  type="button"
                  onClick={() => setGlobalCustomPhoto(null)}
                  style={{ padding: '10px 12px', borderRadius: 9, border: '1px solid #d6d3d1', background: '#fff', color: '#57534e', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                >
                  Remove
                </button>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 10,
                padding: 14,
                borderRadius: 14,
                background: '#ffffff',
                border: '1px solid #e7e5e4',
                alignItems: 'center',
              }}
            >
              <select
                value={selectedCat}
                onChange={(e) => {
                  setSelectedCat(e.target.value);
                  setSelectedProductId('');
                }}
                style={{ padding: '8px 12px', borderRadius: 10, border: '1px solid #d6d3d1', fontSize: 13, fontWeight: 700 }}
              >
                <option value="all">All Categories ({products.length})</option>
                {categories
                  .filter((c) => products.some((p) => p.category === c.id))
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({products.filter((p) => p.category === c.id).length})
                    </option>
                  ))}
              </select>

              <select
                value={activeProduct?.id || ''}
                onChange={(e) => setSelectedProductId(e.target.value)}
                style={{ flex: 1, minWidth: 220, padding: '8px 12px', borderRadius: 10, border: '1px solid #d6d3d1', fontSize: 13, fontWeight: 700 }}
              >
                {eligibleProducts.slice(0, 100).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.categoryName})
                  </option>
                ))}
              </select>
            </div>

            {activeProduct && activeTemplate ? (
              <UniversalCustomerEditor
                template={activeTemplate}
                productTitle={activeProduct.title}
                productPrice={activeProduct.price}
                productImage={activeProduct.image}
                masterPhoto={customPhoto}
                onCompleteDesign={async ({ designRecord, openCartDrawer }) => {
                  const textSum = designRecord.textStates.map((t) => t.text).filter(Boolean).join(' • ');
                  addToCart({
                    id: `${activeProduct.id}-${designRecord.designId}`,
                    title: activeProduct.title,
                    category: activeProduct.categoryName,
                    variant: `Custom Template v${designRecord.templateVersion}${textSum ? ` • ${textSum}` : ''}`,
                    price: activeProduct.price,
                    image: designRecord.previewUrl || activeProduct.image,
                    framedImage: designRecord.previewUrl,
                    originalPhotos: designRecord.slots.map((s) => s.photoUrl),
                    designId: designRecord.designId,
                    templateId: designRecord.templateId,
                    templateVersion: designRecord.templateVersion,
                    previewUrl: designRecord.previewUrl,
                    frontArtworkUrl: designRecord.frontArtworkUrl,
                    backArtworkUrl: designRecord.backArtworkUrl,
                    customTextSummary: textSum || designRecord.instructions,
                    exportStatus: designRecord.exportStatus,
                  });
                  sounds.playChime();
                  if (openCartDrawer) openCart();
                }}
              />
            ) : (
              <div style={{ padding: 40, textAlign: 'center', color: '#78716c' }}>
                Loading catalog products for customization...
              </div>
            )}
          </div>
        )}
        {activeStudio === 'frames' && <FrameStudio />}
        {activeStudio === 'gifts' && <GiftUnboxer />}
        {activeStudio === 'toys' && <ToyPlayground />}
      </div>
    </div>
  );
}
