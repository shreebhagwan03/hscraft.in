import React, { Suspense } from 'react';
import { ShopClient } from './ShopClient';
import { CATEGORIES, ALL_PRODUCTS } from '@/lib/products-data';

interface PageProps {
  searchParams?: { [key: string]: string | string[] | undefined };
}

export default function ShopPage({ searchParams }: PageProps) {
  const categoryParam = typeof searchParams?.category === 'string' ? searchParams.category : 'all';

  return (
    <Suspense
      fallback={
        <div className="shop-loading-skeleton">
          <div className="shop-skeleton-spinner" />
          <p>Loading Handcrafted Atelier Catalog...</p>
        </div>
      }
    >
      <ShopClient
        initialCategory={categoryParam}
        categories={CATEGORIES}
        products={ALL_PRODUCTS}
      />
    </Suspense>
  );
}
