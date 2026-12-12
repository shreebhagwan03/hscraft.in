export interface ProductCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  itemCount: number;
  badge: string;
}

export interface ProductSizeOption {
  id: string;
  label: string;
  dimensions: string;
  extraPrice: number;
}

export const DEFAULT_FRAME_SIZES: ProductSizeOption[] = [
  { id: 'petite', label: 'Petite Desk', dimensions: '8" × 10" (20 × 25 cm)', extraPrice: 0 },
  { id: 'classic', label: 'Studio Classic', dimensions: '12" × 16" (30 × 40 cm)', extraPrice: 600 },
  { id: 'imperial', label: 'Imperial Estate', dimensions: '18" × 24" (45 × 60 cm)', extraPrice: 1400 },
];

export interface Product {
  id: string;
  title: string;
  category: string;
  categoryName: string;
  price: number;
  originalPrice: number;
  image: string;
  badge: string;
  rating: number;
  reviews: number;
  specs: string;
  description: string;
  sizes?: ProductSizeOption[];
}

export const CATEGORIES: ProductCategory[] = [];

export const ALL_PRODUCTS: Product[] = [];

export function getProductById(id: string): Product | undefined {
  if (!id) return undefined;
  const decodedId = decodeURIComponent(id).toLowerCase().trim();
  return ALL_PRODUCTS.find((p) => p.id.toLowerCase() === decodedId);
}

/**
 * Interleave products round-robin across distinct categories so sections show
 * balanced variety instead of clustering items from only one category.
 */
export function mixProductsAcrossCategories(
  products: Product[],
  limit?: number
): Product[] {
  if (!products.length) return [];

  const buckets = new Map<string, Product[]>();
  for (const product of products) {
    const key = (product.category || product.categoryName || 'other').toLowerCase().trim();
    const list = buckets.get(key);
    if (list) {
      list.push(product);
    } else {
      buckets.set(key, [product]);
    }
  }

  const queues = Array.from(buckets.values());
  const mixed: Product[] = [];
  const maxItems = typeof limit === 'number' ? limit : products.length;

  let index = 0;
  while (mixed.length < maxItems) {
    let pushedInPass = false;
    for (const queue of queues) {
      if (index < queue.length) {
        mixed.push(queue[index]);
        pushedInPass = true;
        if (mixed.length >= maxItems) break;
      }
    }
    if (!pushedInPass) break;
    index += 1;
  }

  return mixed;
}
