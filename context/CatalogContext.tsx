'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { collection, doc, onSnapshot, Unsubscribe } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  CATEGORIES,
  DEFAULT_FRAME_SIZES,
  Product,
  ProductCategory,
  ProductSizeOption,
} from '@/lib/products-data';
import {
  UniversalTemplate,
  inferCapabilitiesAndTemplate,
} from '@/lib/personalization-schema';
import { subscribeUniversalTemplates } from '@/lib/personalization-db';

export type { ProductSizeOption };
export { DEFAULT_FRAME_SIZES };

export interface StorefrontProduct extends Product {
  inStock?: boolean;
  stockQty?: number;
  featured?: boolean;
  visibleOnSite?: boolean;
  subcategory?: string;
  productUrl?: string;
  sourcePage?: string;
  notes?: string;
  sizes?: ProductSizeOption[];
}

export interface StoreSettings {
  storeName: string;
  announcementText: string;
  expressDispatchHours: number;
  freeShippingAbove: number;
  cashbackPercent: number;
  frameSizes: ProductSizeOption[];
}

const CATALOG_CACHE_KEY = 'hscraft_store_catalog_cache_v2';
const SETTINGS_CACHE_KEY = 'hscraft_store_settings_cache_v2';
const TEMPLATES_CACHE_KEY = 'hscraft_store_templates_cache_v5';

function sanitizeBrandText(value: unknown, replacement = 'HSCraft'): string {
  return String(value ?? '')
    .replace(/\bOMGS\b/gi, replacement)
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function sanitizeProductId(value: unknown): string {
  return String(value ?? '')
    .replace(/^OMGS-/i, 'HSC-')
    .replace(/OMGS/gi, 'HSC')
    .trim();
}

function sanitizeOptionalUrl(value: unknown): string {
  const s = String(value ?? '').trim();
  return /omgs/i.test(s) ? '' : s;
}

function normalizeSizesList(raw: unknown): ProductSizeOption[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item, idx) => {
      if (!item || typeof item !== 'object') return null;
      const obj = item as Record<string, unknown>;
      const label = sanitizeBrandText(obj.label || obj.name || '', '');
      if (!label) return null;
      const dimensions = sanitizeBrandText(obj.dimensions || '', '');
      const id = String(obj.id || `size-${idx}-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`).trim();
      const extraPrice = Math.max(0, Number(obj.extraPrice) || 0);
      return { id, label, dimensions, extraPrice };
    })
    .filter((x): x is ProductSizeOption => Boolean(x));
}

const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'HSCRAFT',
  announcementText: 'Complimentary Handcrafted Gift Packaging & Fast Pan-India Delivery',
  expressDispatchHours: 24,
  freeShippingAbove: 999,
  cashbackPercent: 10,
  frameSizes: DEFAULT_FRAME_SIZES,
};

interface CatalogContextValue {
  products: StorefrontProduct[];
  categories: ProductCategory[];
  settings: StoreSettings;
  templates: UniversalTemplate[];
  isCatalogLoaded: boolean;
  getProductById: (id: string) => StorefrontProduct | undefined;
  getTemplateForProduct: (product: StorefrontProduct) => UniversalTemplate;
}

const CatalogContext = createContext<CatalogContextValue>({
  products: [],
  categories: CATEGORIES,
  settings: DEFAULT_SETTINGS,
  templates: [],
  isCatalogLoaded: false,
  getProductById: () => undefined,
  getTemplateForProduct: (p) => inferCapabilitiesAndTemplate(p),
});

export const CatalogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<StorefrontProduct[]>([]);
  const [isCatalogLoaded, setIsCatalogLoaded] = useState(false);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [templates, setTemplates] = useState<UniversalTemplate[]>([]);

  useEffect(() => {
    // Hydrate cached catalog immediately so page refreshes never flash empty or dummy items
    try {
      const cached = localStorage.getItem(CATALOG_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          setProducts(parsed);
        }
      }
      const cachedSettings = localStorage.getItem(SETTINGS_CACHE_KEY);
      if (cachedSettings) {
        setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(cachedSettings) });
      }
      const cachedTemplates = localStorage.getItem(TEMPLATES_CACHE_KEY);
      if (cachedTemplates) {
        const parsedTpls = JSON.parse(cachedTemplates);
        if (Array.isArray(parsedTpls)) {
          setTemplates(parsedTpls);
        }
      }
    } catch {}

    const categoryUnsubs = new Map<string, Unsubscribe>();
    const productsByCategory = new Map<string, StorefrontProduct[]>();
    const loadedCategories = new Set<string>();
    let expectedCategoryIds = new Set<string>();

    const emitIfReady = () => {
      const allLoaded = Array.from(expectedCategoryIds).every((id) =>
        loadedCategories.has(id)
      );
      if (!allLoaded) return;
      const combined: StorefrontProduct[] = [];
      productsByCategory.forEach((list) => {
        combined.push(...list);
      });
      setProducts(combined);
      setIsCatalogLoaded(true);
      try {
        localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(combined));
      } catch {}
    };

    const unsubCategories = onSnapshot(
      collection(db, 'website', 'hscraft.in', 'products'),
      (catSnapshot) => {
        const activeCategoryIds = new Set(catSnapshot.docs.map((d) => d.id));
        expectedCategoryIds = activeCategoryIds;

        categoryUnsubs.forEach((unsub, catId) => {
          if (!activeCategoryIds.has(catId)) {
            unsub();
            categoryUnsubs.delete(catId);
            productsByCategory.delete(catId);
            loadedCategories.delete(catId);
          }
        });

        if (catSnapshot.docs.length === 0) {
          setProducts([]);
          setIsCatalogLoaded(true);
          try {
            localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify([]));
          } catch {}
          return;
        }

        catSnapshot.docs.forEach((catDoc) => {
          const catId = catDoc.id;
          if (!categoryUnsubs.has(catId)) {
            const unsubItems = onSnapshot(
              collection(db, 'website', 'hscraft.in', 'products', catId, 'products'),
              (prodSnapshot) => {
                const items: StorefrontProduct[] = prodSnapshot.docs.map((d) => {
                  const data = d.data();
                  return {
                    id: sanitizeProductId(data.id || d.id),
                    title: sanitizeBrandText(data.title || d.id),
                    category: String(data.category || catId || 'general'),
                    categoryName: sanitizeBrandText(data.categoryName || data.category || catId || 'General'),
                    price: Number(data.price) || 0,
                    originalPrice: Number(data.originalPrice) || Number(data.price) || 0,
                    image: String(data.image || '/assets/products/royal-gold-frame.jpg'),
                    badge: sanitizeBrandText(data.badge || ''),
                    rating: Number(data.rating) || 5.0,
                    reviews: Number(data.reviews) || 0,
                    specs: sanitizeBrandText(data.specs || ''),
                    description: sanitizeBrandText(data.description || ''),
                    inStock: data.inStock !== false,
                    stockQty: Number(data.stockQty) || 0,
                    featured: Boolean(data.featured),
                    visibleOnSite: data.visibleOnSite !== false,
                    subcategory: data.subcategory ? sanitizeBrandText(data.subcategory) : '',
                    productUrl: sanitizeOptionalUrl(data.productUrl),
                    sourcePage: sanitizeOptionalUrl(data.sourcePage),
                    notes: data.notes ? sanitizeBrandText(data.notes) : '',
                    sizes: normalizeSizesList(data.sizes),
                  };
                });
                productsByCategory.set(catId, items);
                loadedCategories.add(catId);
                emitIfReady();
              },
              () => {
                loadedCategories.add(catId);
                emitIfReady();
              }
            );
            categoryUnsubs.set(catId, unsubItems);
          }
        });

        emitIfReady();
      },
      () => {
        setIsCatalogLoaded(true);
      }
    );

    const unsubSettings = onSnapshot(
      doc(db, 'website', 'hscraft.in', 'settings', 'store'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<StoreSettings>;
          const parsedSizes = normalizeSizesList(data.frameSizes);
          const nextSettings: StoreSettings = {
            storeName: data.storeName || DEFAULT_SETTINGS.storeName,
            announcementText: data.announcementText || DEFAULT_SETTINGS.announcementText,
            expressDispatchHours: Number(data.expressDispatchHours) || DEFAULT_SETTINGS.expressDispatchHours,
            freeShippingAbove: Number(data.freeShippingAbove) || DEFAULT_SETTINGS.freeShippingAbove,
            cashbackPercent: Number(data.cashbackPercent) || DEFAULT_SETTINGS.cashbackPercent,
            frameSizes: parsedSizes.length > 0 ? parsedSizes : DEFAULT_FRAME_SIZES,
          };
          setSettings(nextSettings);
          try {
            localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(nextSettings));
          } catch {}
        }
      },
      () => {}
    );

    const unsubTemplates = subscribeUniversalTemplates(
      (list) => {
        setTemplates(list);
        try {
          localStorage.setItem(TEMPLATES_CACHE_KEY, JSON.stringify(list));
        } catch {}
      },
      () => {}
    );

    return () => {
      unsubCategories();
      categoryUnsubs.forEach((unsub) => unsub());
      categoryUnsubs.clear();
      unsubSettings();
      unsubTemplates();
    };
  }, []);

  const visibleProducts = useMemo(
    () => products.filter((p) => p.visibleOnSite !== false),
    [products]
  );

  const categories = useMemo(() => {
    const countMap = new Map<string, number>();
    const firstProdByCat = new Map<string, StorefrontProduct>();

    visibleProducts.forEach((p) => {
      countMap.set(p.category, (countMap.get(p.category) || 0) + 1);
      if (!firstProdByCat.has(p.category)) {
        firstProdByCat.set(p.category, p);
      }
    });

    const knownIds = new Set(CATEGORIES.map((c) => c.id));
    const updatedKnown: ProductCategory[] = CATEGORIES.map((c) => ({
      ...c,
      itemCount: countMap.get(c.id) ?? 0,
    }));

    const customCategories: ProductCategory[] = [];
    firstProdByCat.forEach((prod, catId) => {
      if (!knownIds.has(catId)) {
        customCategories.push({
          id: catId,
          slug: catId,
          name: prod.categoryName || catId,
          description: `Explore custom ${prod.categoryName || catId} products from HSCraft.`,
          image: prod.image || '/assets/products/royal-gold-frame.jpg',
          itemCount: countMap.get(catId) ?? 0,
          badge: 'Store Collection',
        });
      }
    });

    return [...updatedKnown, ...customCategories];
  }, [visibleProducts]);

  const getProductById = (id: string) => {
    if (!id) return undefined;
    let decoded = id;
    try {
      decoded = decodeURIComponent(id);
    } catch {}
    const lower = decoded.toLowerCase();
    return (
      visibleProducts.find((p) => p.id === id || p.id === decoded) ||
      visibleProducts.find((p) => p.title === decoded || p.title.toLowerCase() === lower)
    );
  };

  const templateByProductId = useMemo(() => {
    const map = new Map<string, UniversalTemplate>();
    templates.forEach((t) => {
      if (t.status === 'published' || !map.has(t.productId.toLowerCase())) {
        map.set(t.productId.toLowerCase(), t);
      }
    });
    return map;
  }, [templates]);

  const getTemplateForProduct = (product: StorefrontProduct): UniversalTemplate => {
    const found = templateByProductId.get(product.id.toLowerCase());
    if (found && found.status === 'published') return found;
    return inferCapabilitiesAndTemplate(product);
  };

  return (
    <CatalogContext.Provider
      value={{
        products: visibleProducts,
        categories,
        settings,
        templates,
        isCatalogLoaded,
        getProductById,
        getTemplateForProduct,
      }}
    >
      {children}
    </CatalogContext.Provider>
  );
};

export function useCatalog() {
  return useContext(CatalogContext);
}
