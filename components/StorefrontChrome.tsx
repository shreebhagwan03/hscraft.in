'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { CartDrawer } from '@/components/CartDrawer';
import { Footer } from '@/components/Footer';
import { BalloonBackToTop } from '@/components/BalloonBackToTop';
import { MobileAppBottomNav } from '@/components/MobileAppBottomNav';

export const StorefrontChrome: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith('/admin');

  if (isAdminRoute) {
    return <main className="min-h-screen">{children}</main>;
  }

  return (
    <>
      <div className="lusion-liquid-cloud cloud-1" />
      <div className="lusion-liquid-cloud cloud-2" />
      <div className="lusion-liquid-cloud cloud-3" />
      <Navbar />
      <main className="min-h-screen app-main-content">{children}</main>
      <CartDrawer />
      <Footer />
      <BalloonBackToTop />
      <MobileAppBottomNav />
    </>
  );
};
