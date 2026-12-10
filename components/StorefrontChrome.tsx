'use client';

import React from 'react';
import { Navbar } from '@/components/Navbar';
import { CartDrawer } from '@/components/CartDrawer';
import { Footer } from '@/components/Footer';
import { BalloonBackToTop } from '@/components/BalloonBackToTop';
import { GiftCoinsSideWidget } from '@/components/GiftCoinsSideWidget';
import { CustomerOnboardingModal } from '@/components/CustomerOnboardingModal';
import { MobileAppBottomNav } from '@/components/MobileAppBottomNav';

export const StorefrontChrome: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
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
      <GiftCoinsSideWidget />
      <CustomerOnboardingModal />
      <MobileAppBottomNav />
    </>
  );
};
