'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { sounds } from '@/lib/audio';
import {
  CustomerProfile,
  loadCustomerProfile,
  openCustomerProfileModal,
  PROFILE_EVENT_NAME,
} from '@/lib/customer-profile';
import {
  Coins,
  Send,
  Gift,
  Sparkles,
  ShoppingBag,
  ArrowRight,
  ShieldCheck,
  Truck,
  Heart,
  User,
  Check,
  Copy,
  Clock,
  ArrowUpRight,
  ArrowDownLeft,
  X,
  MapPin,
  Award,
} from 'lucide-react';

export default function ProfilePage() {
  const { coins, coinTransactions, sendCoins, addCoins, cart, wishlistCount } = useCart();

  // Send Coins Modal State
  const [isSendModalOpen, setIsSendModalOpen] = useState(false);
  const [recipientName, setRecipientName] = useState('');
  const [recipientContact, setRecipientContact] = useState('');
  const [sendAmount, setSendAmount] = useState<number>(200);
  const [giftNote, setGiftNote] = useState('A special gift for you to choose your favorite 3D keepsake from HSCraft!');
  const [sendSuccess, setSendSuccess] = useState(false);
  const [dailyClaimed, setDailyClaimed] = useState(false);

  // Active Tab
  const [activeTab, setActiveTab] = useState<'wallet' | 'orders' | 'vault'>('wallet');
  const [profile, setProfile] = useState<CustomerProfile | null>(null);

  useEffect(() => {
    setProfile(loadCustomerProfile());
    const onUpdate = () => setProfile(loadCustomerProfile());
    window.addEventListener(PROFILE_EVENT_NAME, onUpdate);
    return () => window.removeEventListener(PROFILE_EVENT_NAME, onUpdate);
  }, []);

  const displayName = profile?.name || 'HSCraft Guest';
  const displayInitial = displayName.charAt(0).toUpperCase();
  const displayPhone = profile?.phone || 'Mobile not added yet';
  const displayId = profile?.id || 'GUEST-PROFILE';
  const displayCity = profile?.city || 'India';

  const handleSendCoinsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientContact || sendAmount <= 0 || sendAmount > coins) return;

    const ok = sendCoins(recipientContact, recipientName, sendAmount, giftNote);
    if (ok) {
      setSendSuccess(true);
      try {
        const confettiModule = await import('canvas-confetti');
        const confettiFn = (confettiModule as any).default || confettiModule;
        confettiFn({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#d4af37', '#fef08a', '#10b981', '#ffffff'],
        });
      } catch {}

      setTimeout(() => {
        setSendSuccess(false);
        setIsSendModalOpen(false);
        setRecipientName('');
        setRecipientContact('');
        setSendAmount(200);
      }, 2400);
    }
  };

  const handleClaimDailyCoins = async () => {
    if (dailyClaimed) return;
    sounds.playChime();
    addCoins(50, 'Daily Atelier Visit Reward');
    setDailyClaimed(true);

    try {
      const confettiModule = await import('canvas-confetti');
      const confettiFn = (confettiModule as any).default || confettiModule;
      confettiFn({
        particleCount: 45,
        spread: 60,
        origin: { y: 0.5 },
        colors: ['#f59e0b', '#d4af37', '#ffffff'],
      });
    } catch {}
  };

  return (
    <div
      className="profile-page-wrapper"
      style={{
        minHeight: '100vh',
        background: 'radial-gradient(circle at 50% 12%, #ffffff 0%, #faf8f5 55%, #f4efe6 100%)',
        padding: '2.5rem 1.5rem 5rem',
      }}
    >
      <div style={{ maxWidth: 1060, margin: '0 auto' }}>
        {/* ========================================================
            1. USER VIP PROFILE HEADER (LITE LUXURY)
            ======================================================== */}
        <div
          style={{
            background: 'linear-gradient(135deg, #ffffff 0%, #fdfbf7 100%)',
            border: '1.5px solid rgba(212, 175, 55, 0.35)',
            borderRadius: 24,
            padding: '2rem 2.2rem',
            boxShadow: '0 12px 35px rgba(180, 140, 54, 0.08)',
            marginBottom: '2rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 20,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #d4af37 0%, #b45309 100%)',
                border: '3px solid #fef08a',
                boxShadow: '0 6px 18px rgba(180, 140, 54, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                fontSize: 26,
                fontWeight: 800,
              }}
            >
              {displayInitial}
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <h1
                  style={{
                    fontSize: '1.65rem',
                    fontWeight: 800,
                    color: '#1c1917',
                    margin: 0,
                    fontFamily: 'var(--font-heading, "Playfair Display", serif)',
                    letterSpacing: '-0.02em',
                  }}
                >
                  {displayName}
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    sounds.playPop(520);
                    openCustomerProfileModal();
                  }}
                  style={{
                    background: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)',
                    border: '1px solid #ddd6fe',
                    color: '#5b21b6',
                    padding: '4px 12px',
                    borderRadius: 9999,
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <User style={{ width: 12, height: 12 }} />
                  <span>{profile ? 'Edit Profile' : 'Set Name & Mobile'}</span>
                </button>
              </div>

              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#78716c' }}>
                {displayPhone} • ID:{' '}
                <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#b45309' }}>
                  {displayId}
                </span>
              </p>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  marginTop: 6,
                  fontSize: 12,
                  color: '#57534e',
                }}
              >
                <MapPin style={{ width: 13, height: 13, color: '#b45309' }} />
                <span>City: {displayCity} (Express Delivery)</span>
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <div
              style={{
                background: '#fef8ee',
                border: '1.5px solid rgba(212, 175, 55, 0.35)',
                padding: '10px 18px',
                borderRadius: 16,
                textAlign: 'center',
                boxShadow: '0 2px 8px rgba(180, 140, 54, 0.08)',
              }}
            >
              <div style={{ fontSize: 10.5, color: '#78716c', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Coins Balance
              </div>
              <div
                style={{
                  fontSize: '1.45rem',
                  fontWeight: 800,
                  color: '#b45309',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 5,
                  marginTop: 2,
                }}
              >
                <Coins style={{ width: 18, height: 18, color: '#f59e0b' }} />
                <span>{coins.toLocaleString()}</span>
              </div>
            </div>

            <div
              style={{
                background: '#fafaf9',
                border: '1.5px solid rgba(120, 113, 108, 0.2)',
                padding: '10px 18px',
                borderRadius: 16,
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: 10.5, color: '#78716c', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Orders Placed
              </div>
              <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#1c1917', marginTop: 2 }}>
                4 Active
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================
            2. THE HSCRAFT GIFT COINS WALLET (LITE LUXURY CENTERPIECE)
            ======================================================== */}
        <div
          style={{
            position: 'relative',
            overflow: 'hidden',
            background: 'linear-gradient(135deg, #ffffff 0%, #fefcf9 45%, #fbf5eb 100%)',
            borderRadius: 26,
            padding: '2.5rem',
            color: '#1c1917',
            boxShadow: '0 16px 45px rgba(180, 140, 54, 0.12), 0 2px 8px rgba(0, 0, 0, 0.04)',
            marginBottom: '2.5rem',
            border: '2px solid rgba(212, 175, 55, 0.45)',
          }}
        >
          {/* Subtle Warm Golden Radial Aura */}
          <div
            style={{
              position: 'absolute',
              top: -80,
              right: -80,
              width: 340,
              height: 340,
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(254, 240, 138, 0.55) 0%, rgba(245, 158, 11, 0.15) 50%, transparent 75%)',
              pointerEvents: 'none',
            }}
          />

          <div
            style={{
              position: 'relative',
              zIndex: 2,
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 24,
            }}
          >
            <div>
              {/* Badge */}
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 14px',
                  borderRadius: 9999,
                  background: '#fffbeb',
                  border: '1.5px solid #fde68a',
                  color: '#92400e',
                  fontSize: 11,
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: 1,
                  boxShadow: '0 2px 6px rgba(180, 140, 54, 0.1)',
                }}
              >
                <Coins style={{ width: 14, height: 14, color: '#f59e0b' }} />
                <span>Customer Loyalty & Gift Wallet</span>
              </div>

              {/* Big Coin Count */}
              <h2
                style={{
                  fontSize: 'clamp(2.2rem, 3.8vw, 2.9rem)',
                  fontWeight: 800,
                  color: '#1c1917',
                  margin: '12px 0 4px',
                  letterSpacing: '-0.02em',
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 10,
                }}
              >
                <span>{coins.toLocaleString()}</span>
                <span
                  style={{
                    fontSize: '1.25rem',
                    color: '#b45309',
                    fontWeight: 700,
                    fontStyle: 'italic',
                  }}
                >
                  HSCraft Coins
                </span>
              </h2>

              <p
                style={{
                  fontSize: 14,
                  color: '#44403c',
                  margin: '0 0 18px',
                  maxWidth: 550,
                  lineHeight: 1.6,
                }}
              >
                1 HSCraft Coin = ₹1 Indian Rupee. Har purchase par aapko{' '}
                <strong style={{ color: '#b45309' }}>10% coins cashback</strong> milta hai. In coins
                ko bank mein withdraw nahi kar sakte, par{' '}
                <strong style={{ color: '#1c1917' }}>
                  utne rupaye tak ki poori shopping aap khud kar sakte hain ya kisi bhi dost ko gift
                  kar sakte hain!
                </strong>
              </p>

              {/* Action Buttons */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                <button
                  onClick={() => {
                    sounds.playPop(520);
                    setIsSendModalOpen(true);
                  }}
                  className="btn-luxury-primary"
                  style={{
                    padding: '12px 26px',
                    fontSize: 14,
                    fontWeight: 800,
                    background: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
                    boxShadow: '0 6px 20px rgba(180, 140, 54, 0.35)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    cursor: 'pointer',
                    border: '1px solid #fef08a',
                    color: '#ffffff',
                    borderRadius: 9999,
                    transition: 'all 0.2s ease',
                  }}
                >
                  <Send style={{ width: 16, height: 16 }} />
                  <span>Send Gift Coins to Friend</span>
                  <ArrowRight style={{ width: 15, height: 15 }} />
                </button>

                <button
                  onClick={handleClaimDailyCoins}
                  disabled={dailyClaimed}
                  style={{
                    padding: '12px 22px',
                    fontSize: 13,
                    fontWeight: 800,
                    background: dailyClaimed ? '#f5f5f4' : '#ffffff',
                    color: dailyClaimed ? '#a8a29e' : '#92400e',
                    border: '1.5px solid',
                    borderColor: dailyClaimed ? '#e7e5e4' : '#fed7aa',
                    borderRadius: 9999,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    cursor: dailyClaimed ? 'default' : 'pointer',
                    boxShadow: dailyClaimed ? 'none' : '0 2px 10px rgba(180, 140, 54, 0.1)',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <Sparkles style={{ width: 15, height: 15, color: '#f59e0b' }} />
                  <span>{dailyClaimed ? '✓ Claimed +50 Today' : 'Claim Daily +50 Coins'}</span>
                </button>
              </div>
            </div>

            {/* Visual Value Box (Lite Theme) */}
            <div
              style={{
                background: 'linear-gradient(135deg, #fef8ee 0%, #fffbeb 100%)',
                border: '1.5px solid rgba(212, 175, 55, 0.4)',
                borderRadius: 20,
                padding: '1.5rem 2rem',
                minWidth: 240,
                boxShadow: '0 8px 24px rgba(180, 140, 54, 0.1)',
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  color: '#92400e',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: 1,
                }}
              >
                Shopping & Gift Value
              </div>
              <div
                style={{
                  fontSize: '2.1rem',
                  fontWeight: 800,
                  color: '#b45309',
                  margin: '4px 0 6px',
                  fontFamily: 'var(--font-mono, monospace)',
                }}
              >
                ₹{coins.toLocaleString()}
              </div>
              <div style={{ fontSize: 12, color: '#78716c', lineHeight: 1.5 }}>
                100% usable for shopping on any frame or gift hamper, or transfer to friends.
              </div>
            </div>
          </div>

          {/* 3 Clear Pillars of HSCraft Coins Rule (Lite Theme Cards) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 16,
              marginTop: 26,
              paddingTop: 22,
              borderTop: '1px solid rgba(212, 175, 55, 0.25)',
              position: 'relative',
              zIndex: 2,
            }}
          >
            {/* Pillar 1 */}
            <div
              style={{
                display: 'flex',
                gap: 12,
                alignItems: 'flex-start',
                background: '#ffffff',
                padding: '14px 16px',
                borderRadius: 16,
                border: '1px solid rgba(212, 175, 55, 0.2)',
                boxShadow: '0 2px 8px rgba(180, 140, 54, 0.05)',
              }}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: '#ecfdf5',
                  border: '1.5px solid #a7f3d0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  color: '#059669',
                }}
              >
                <ShoppingBag style={{ width: 19, height: 19 }} />
              </div>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 800, color: '#1c1917', marginBottom: 3 }}>
                  1. Khud Shopping (100% Value)
                </div>
                <div style={{ fontSize: 12, color: '#57534e', lineHeight: 1.5 }}>
                  Aapke paas jitne coins hain (1 Coin = ₹1), utne rupaye tak ki poori shopping aap khud
                  kar sakte hain. Cart mein 100% order value coins se cover ho sakti hai!
                </div>
              </div>
            </div>

            {/* Pillar 2 */}
            <div
              style={{
                display: 'flex',
                gap: 12,
                alignItems: 'flex-start',
                background: '#ffffff',
                padding: '14px 16px',
                borderRadius: 16,
                border: '1px solid rgba(212, 175, 55, 0.2)',
                boxShadow: '0 2px 8px rgba(180, 140, 54, 0.05)',
              }}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: '#fef3c7',
                  border: '1.5px solid #fde68a',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  color: '#b45309',
                }}
              >
                <Gift style={{ width: 19, height: 19 }} />
              </div>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 800, color: '#1c1917', marginBottom: 3 }}>
                  2. Doston Ko Gift Bhejein
                </div>
                <div style={{ fontSize: 12, color: '#57534e', lineHeight: 1.5 }}>
                  Coins kisi bhi friend ya family member ko transfer kar sakte hain taaki wo HSCraft par
                  apne pasand ka bespoke frame ya gift buy kar sakein.
                </div>
              </div>
            </div>

            {/* Pillar 3 */}
            <div
              style={{
                display: 'flex',
                gap: 12,
                alignItems: 'flex-start',
                background: '#ffffff',
                padding: '14px 16px',
                borderRadius: 16,
                border: '1px solid rgba(212, 175, 55, 0.2)',
                boxShadow: '0 2px 8px rgba(180, 140, 54, 0.05)',
              }}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: '#fef2f2',
                  border: '1.5px solid #fecaca',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  color: '#dc2626',
                }}
              >
                <ShieldCheck style={{ width: 19, height: 19 }} />
              </div>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 800, color: '#1c1917', marginBottom: 3 }}>
                  3. Non-Withdrawable Store Credit
                </div>
                <div style={{ fontSize: 12, color: '#57534e', lineHeight: 1.5 }}>
                  In coins ko bank account ya cash mein nikal (withdraw) nahi sakte; yeh exclusive
                  atelier shopping aur gifting ke liye valid hain.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================
            3. TAB NAVIGATION (Wallet Ledger, Orders, Saved Memories)
            ======================================================== */}
        <div
          style={{
            display: 'flex',
            gap: 8,
            borderBottom: '1.5px solid rgba(180, 140, 54, 0.2)',
            marginBottom: '1.8rem',
            flexWrap: 'wrap',
          }}
        >
          {[
            { id: 'wallet', label: 'Coins Ledger & Transfer History', icon: Coins },
            { id: 'orders', label: 'Order History & Tracking', icon: ShoppingBag },
            { id: 'vault', label: 'Saved Memories Vault', icon: Heart },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  sounds.playPop(480);
                  setActiveTab(tab.id as any);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '11px 20px',
                  background: isActive ? '#fef8ee' : 'transparent',
                  border: 'none',
                  borderRadius: '12px 12px 0 0',
                  borderBottom: isActive ? '3px solid #b45309' : '3px solid transparent',
                  color: isActive ? '#b45309' : '#78716c',
                  fontWeight: isActive ? 800 : 600,
                  fontSize: 14,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                <Icon style={{ width: 16, height: 16, color: isActive ? '#b45309' : '#a8a29e' }} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ========================================================
            4. TAB CONTENT: WALLET LEDGER
            ======================================================== */}
        {activeTab === 'wallet' && (
          <div
            style={{
              background: '#ffffff',
              borderRadius: 20,
              border: '1.5px solid rgba(180, 140, 54, 0.22)',
              padding: '1.6rem',
              boxShadow: '0 8px 24px rgba(180, 140, 54, 0.06)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 16,
              }}
            >
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#1c1917', margin: 0 }}>
                Recent Wallet Activities
              </h3>
              <span style={{ fontSize: 12, color: '#78716c' }}>
                Showing last {coinTransactions.length} transactions
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {coinTransactions.map((tx) => {
                const isPositive = tx.type === 'earned' || tx.type === 'received';
                return (
                  <div
                    key={tx.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '13px 18px',
                      borderRadius: 14,
                      background: isPositive ? '#fdfbf7' : '#fafaf9',
                      border: '1px solid',
                      borderColor: isPositive ? 'rgba(212, 175, 55, 0.25)' : 'rgba(0,0,0,0.06)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <div
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: '50%',
                          background: isPositive ? '#ecfdf5' : '#fff1f2',
                          color: isPositive ? '#059669' : '#e11d48',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          border: `1px solid ${isPositive ? '#a7f3d0' : '#fecdd3'}`,
                        }}
                      >
                        {isPositive ? (
                          <ArrowDownLeft style={{ width: 18, height: 18 }} />
                        ) : (
                          <ArrowUpRight style={{ width: 18, height: 18 }} />
                        )}
                      </div>

                      <div>
                        <div style={{ fontSize: 13.5, fontWeight: 700, color: '#1c1917' }}>
                          {tx.description}
                        </div>
                        <div style={{ fontSize: 11.5, color: '#78716c', marginTop: 2 }}>
                          {tx.date} {tx.recipientOrSender && `• To: ${tx.recipientOrSender}`}
                          {tx.note && ` • "${tx.note}"`}
                        </div>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <span
                        style={{
                          fontSize: '1.15rem',
                          fontWeight: 800,
                          color: isPositive ? '#059669' : '#e11d48',
                          fontFamily: 'var(--font-mono, monospace)',
                        }}
                      >
                        {isPositive ? `+${tx.amount}` : `-${tx.amount}`} Coins
                      </span>
                      <div style={{ fontSize: 11, color: '#78716c', marginTop: 2 }}>
                        {isPositive ? `₹${tx.amount} Credited` : `₹${tx.amount} Sent`}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ========================================================
            5. TAB CONTENT: ORDER HISTORY
            ======================================================== */}
        {activeTab === 'orders' && (
          <div
            style={{
              background: '#ffffff',
              borderRadius: 20,
              border: '1.5px solid rgba(180, 140, 54, 0.22)',
              padding: '1.6rem',
              boxShadow: '0 8px 24px rgba(180, 140, 54, 0.06)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 16,
              }}
            >
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#1c1917', margin: 0 }}>
                Orders & Live Tracking
              </h3>
              <span style={{ fontSize: 12, color: '#059669', fontWeight: 700 }}>
                ● 1 Order In Active Air Transit
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Order 1 - Active */}
              <div
                style={{
                  border: '1.5px solid rgba(180, 140, 54, 0.35)',
                  borderRadius: 16,
                  padding: '18px 22px',
                  background: '#fdfbf7',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderBottom: '1px solid rgba(0,0,0,0.06)',
                    paddingBottom: 10,
                    marginBottom: 12,
                  }}
                >
                  <div>
                    <span style={{ fontSize: 12.5, fontWeight: 800, color: '#b45309' }}>
                      ORDER #LUM-94827
                    </span>
                    <span style={{ fontSize: 12, color: '#78716c', marginLeft: 8 }}>
                      • Placed Yesterday
                    </span>
                  </div>
                  <span
                    style={{
                      background: '#dcfce7',
                      color: '#15803d',
                      fontSize: 11,
                      fontWeight: 800,
                      padding: '3px 12px',
                      borderRadius: 9999,
                      border: '1px solid #bbf7d0',
                    }}
                  >
                    Out for Delivery • Expected by 2:00 PM
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <img
                      src="/assets/products/royal-gold-frame.jpg"
                      alt="Order Item"
                      style={{
                        width: 58,
                        height: 58,
                        borderRadius: 12,
                        objectFit: 'cover',
                        border: '1.5px solid #d4af37',
                      }}
                    />
                    <div>
                      <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#1c1917' }}>
                        The Royal Champagne 24K Gold Floating Frame
                      </h4>
                      <p style={{ margin: '3px 0 0', fontSize: 12, color: '#78716c' }}>
                        Portrait 16"x20" • Dual Optical Museum Glass • Free Velvet Packaging
                      </p>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div
                      style={{
                        fontSize: '1.25rem',
                        fontWeight: 800,
                        color: '#1c1917',
                        fontFamily: 'var(--font-mono, monospace)',
                      }}
                    >
                      ₹4,499
                    </div>
                    <div style={{ fontSize: 11.5, color: '#b45309', fontWeight: 700 }}>
                      +450 Coins Earned
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                    marginTop: 14,
                    paddingTop: 12,
                    borderTop: '1px solid rgba(0,0,0,0.06)',
                    fontSize: 12,
                    color: '#57534e',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Truck style={{ width: 14, height: 14, color: '#b45309' }} />
                    <span>Bluedart Express: AWB 784910284</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <ShieldCheck style={{ width: 14, height: 14, color: '#059669' }} />
                    <span>100% Insured Glass Transit</span>
                  </div>
                </div>
              </div>

              {/* Order 2 - Delivered */}
              <div
                style={{
                  border: '1px solid rgba(0,0,0,0.08)',
                  borderRadius: 16,
                  padding: '18px 22px',
                  background: '#ffffff',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderBottom: '1px solid rgba(0,0,0,0.06)',
                    paddingBottom: 10,
                    marginBottom: 12,
                  }}
                >
                  <div>
                    <span style={{ fontSize: 12.5, fontWeight: 800, color: '#1c1917' }}>
                      ORDER #LUM-88319
                    </span>
                    <span style={{ fontSize: 12, color: '#78716c', marginLeft: 8 }}>
                      • Delivered 18 Nov 2026
                    </span>
                  </div>
                  <span
                    style={{
                      background: '#f5f5f4',
                      color: '#57534e',
                      fontSize: 11,
                      fontWeight: 800,
                      padding: '3px 12px',
                      borderRadius: 9999,
                    }}
                  >
                    Delivered ✓
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <img
                      src="/assets/products/art-toy-collector.jpg"
                      alt="Order Item"
                      style={{ width: 58, height: 58, borderRadius: 12, objectFit: 'cover' }}
                    />
                    <div>
                      <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#1c1917' }}>
                        Mecha Bear Liquid Mirror Chrome Figurine
                      </h4>
                      <p style={{ margin: '3px 0 0', fontSize: 12, color: '#78716c' }}>
                        Articulated Joints • Collector Plaque No. 042 • Gift Wrapped
                      </p>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div
                      style={{
                        fontSize: '1.25rem',
                        fontWeight: 800,
                        color: '#1c1917',
                        fontFamily: 'var(--font-mono, monospace)',
                      }}
                    >
                      ₹3,999
                    </div>
                    <div style={{ fontSize: 11.5, color: '#059669', fontWeight: 700 }}>
                      +400 Coins Earned
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================
            6. TAB CONTENT: SAVED MEMORIES VAULT
            ======================================================== */}
        {activeTab === 'vault' && (
          <div
            style={{
              background: '#ffffff',
              borderRadius: 20,
              border: '1.5px solid rgba(180, 140, 54, 0.22)',
              padding: '1.6rem',
              boxShadow: '0 8px 24px rgba(180, 140, 54, 0.06)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 16,
              }}
            >
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#1c1917', margin: 0 }}>
                  Personal Memories Vault
                </h3>
                <p style={{ margin: '3px 0 0', fontSize: 12, color: '#78716c' }}>
                  Uploaded high-res photographs stored with lossless archival encryption for quick frame
                  re-ordering.
                </p>
              </div>
              <Link
                href="/shop?category=frames"
                className="btn-luxury-primary"
                style={{ padding: '8px 18px', fontSize: 12, borderRadius: 9999 }}
              >
                Frame a New Memory
              </Link>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                gap: 16,
              }}
            >
              {[
                {
                  title: 'Paris Honeymoon 2026',
                  img: '/assets/products/couple-portrait.jpg',
                  date: 'Mounted in 24K Gold Frame',
                },
                {
                  title: 'Family Reunion Jaipur',
                  img: '/assets/products/scandi-oak-frame.jpg',
                  date: 'Mounted in Nordic Oak Frame',
                },
                {
                  title: 'First Birthday Celebration',
                  img: '/assets/products/unboxing-moment.jpg',
                  date: 'Mounted in Acrylic Float',
                },
              ].map((mem, i) => (
                <div
                  key={i}
                  style={{
                    border: '1.5px solid rgba(180, 140, 54, 0.25)',
                    borderRadius: 16,
                    overflow: 'hidden',
                    background: '#ffffff',
                    boxShadow: '0 4px 14px rgba(180, 140, 54, 0.06)',
                  }}
                >
                  <img
                    src={mem.img}
                    alt={mem.title}
                    style={{ width: '100%', height: 165, objectFit: 'cover' }}
                  />
                  <div style={{ padding: '12px 14px' }}>
                    <h5 style={{ margin: 0, fontSize: 13.5, fontWeight: 700, color: '#1c1917' }}>
                      {mem.title}
                    </h5>
                    <p style={{ margin: '3px 0 0', fontSize: 11.5, color: '#b45309', fontWeight: 600 }}>
                      {mem.date}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ========================================================
          SEND GIFT COINS MODAL (LITE LUXURY)
          ======================================================== */}
      {isSendModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            background: 'rgba(28, 25, 23, 0.55)',
            backdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
          }}
          onClick={() => !sendSuccess && setIsSendModalOpen(false)}
        >
          <div
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: 480,
              background: '#ffffff',
              borderRadius: 24,
              border: '2px solid rgba(212, 175, 55, 0.45)',
              boxShadow: '0 25px 70px rgba(180, 140, 54, 0.25)',
              padding: '2rem',
              color: '#1c1917',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              onClick={() => setIsSendModalOpen(false)}
              style={{
                position: 'absolute',
                top: 18,
                right: 18,
                width: 32,
                height: 32,
                borderRadius: '50%',
                background: '#fef8ee',
                border: '1px solid rgba(212, 175, 55, 0.3)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X style={{ width: 16, height: 16, color: '#78350f' }} />
            </button>

            {sendSuccess ? (
              <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
                <div
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: '50%',
                    background: '#ecfdf5',
                    color: '#059669',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 16px',
                    border: '2px solid #a7f3d0',
                  }}
                >
                  <Check style={{ width: 36, height: 36 }} />
                </div>
                <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#064e3b', margin: '0 0 6px' }}>
                  {sendAmount} Coins Sent Successfully!
                </h3>
                <p style={{ fontSize: 13, color: '#57534e', margin: '0 0 16px', lineHeight: 1.5 }}>
                  Gift coins transferred to <strong>{recipientName || recipientContact}</strong>. They
                  can use these coins immediately to buy any keepsake on HSCraft 3D Atelier!
                </p>
                <div style={{ fontSize: 12, color: '#b45309', fontWeight: 700 }}>
                  A celebration SMS and gift certificate link has been sent!
                </div>
              </div>
            ) : (
              <form onSubmit={handleSendCoinsSubmit}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
                      border: '1.5px solid #d4af37',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#b45309',
                      boxShadow: '0 2px 8px rgba(180, 140, 54, 0.15)',
                    }}
                  >
                    <Gift style={{ width: 22, height: 22 }} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#1c1917' }}>
                      Gift HSCraft Coins
                    </h3>
                    <p style={{ margin: '2px 0 0', fontSize: 12, color: '#78716c' }}>
                      Share coins with friends so they can choose their own gift!
                    </p>
                  </div>
                </div>

                {/* Balance Pill */}
                <div
                  style={{
                    padding: '8px 14px',
                    background: '#fef8ee',
                    border: '1px solid rgba(212, 175, 55, 0.3)',
                    borderRadius: 12,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 16,
                  }}
                >
                  <span style={{ fontSize: 12, color: '#78716c' }}>Your Available Coins:</span>
                  <span style={{ fontSize: 14, fontWeight: 800, color: '#b45309' }}>
                    🪙 {coins.toLocaleString()} Coins
                  </span>
                </div>

                {/* Recipient Name */}
                <div style={{ marginBottom: 14 }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#44403c',
                      marginBottom: 4,
                    }}
                  >
                    Recipient's Name:
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Priya Verma"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: 10,
                      border: '1px solid #d6d3d1',
                      fontSize: 13,
                      outline: 'none',
                    }}
                  />
                </div>

                {/* Recipient Email or Phone */}
                <div style={{ marginBottom: 14 }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#44403c',
                      marginBottom: 4,
                    }}
                  >
                    Recipient's Email or Mobile Number:
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. priya@gmail.com or 9876543210"
                    value={recipientContact}
                    onChange={(e) => setRecipientContact(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: 10,
                      border: '1px solid #d6d3d1',
                      fontSize: 13,
                      outline: 'none',
                    }}
                  />
                </div>

                {/* Coin Amount */}
                <div style={{ marginBottom: 14 }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#44403c',
                      marginBottom: 4,
                    }}
                  >
                    Coins Amount to Gift:
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={coins}
                    value={sendAmount}
                    onChange={(e) => setSendAmount(Number(e.target.value))}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: 10,
                      border: '1px solid #d6d3d1',
                      fontSize: 15,
                      fontWeight: 800,
                      color: '#b45309',
                      outline: 'none',
                    }}
                  />

                  {/* Preset Pills */}
                  <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                    {[100, 250, 500, coins].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setSendAmount(amt)}
                        style={{
                          padding: '4px 12px',
                          borderRadius: 9999,
                          border: '1px solid',
                          borderColor: sendAmount === amt ? '#b45309' : '#e7e5e4',
                          background: sendAmount === amt ? '#fef3c7' : '#ffffff',
                          color: sendAmount === amt ? '#b45309' : '#57534e',
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {amt === coins ? 'Max All' : `${amt} Coins`}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Gift Greeting Note */}
                <div style={{ marginBottom: 20 }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#44403c',
                      marginBottom: 4,
                    }}
                  >
                    Personal Gift Greeting Message:
                  </label>
                  <textarea
                    rows={2}
                    value={giftNote}
                    onChange={(e) => setGiftNote(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: 10,
                      border: '1px solid #d6d3d1',
                      fontSize: 12.5,
                      outline: 'none',
                      resize: 'none',
                    }}
                  />
                </div>

                {/* Shopping & Gifting policy note */}
                <div
                  style={{
                    padding: '8px 12px',
                    background: '#fef8ee',
                    border: '1px solid rgba(212, 175, 55, 0.3)',
                    borderRadius: 8,
                    fontSize: 11,
                    color: '#78716c',
                    marginBottom: 16,
                    lineHeight: 1.45,
                  }}
                >
                  🔒 <strong>Policy Note:</strong> Yeh coins non-withdrawable hain (bank cash-out
                  nahi hoga). Aapka dost in coins se HSCraft par kisi bhi bespoke frame ya luxury
                  gift hamper ki <strong>100% shopping freely</strong> kar sakta hai!
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={sendAmount <= 0 || sendAmount > coins}
                  className="btn-luxury-primary"
                  style={{
                    width: '100%',
                    padding: '12px 20px',
                    fontSize: 14,
                    fontWeight: 800,
                    background: 'linear-gradient(135deg, #f59e0b 0%, #b45309 100%)',
                    boxShadow: '0 8px 24px rgba(245, 158, 11, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    cursor: sendAmount > coins ? 'not-allowed' : 'pointer',
                    opacity: sendAmount > coins ? 0.6 : 1,
                    borderRadius: 9999,
                    color: '#ffffff',
                    border: 'none',
                  }}
                >
                  <Send style={{ width: 16, height: 16 }} />
                  <span>Transfer {sendAmount} HSCraft Coins Now</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
