'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  CheckCircle2,
  Coins,
  Gift,
  ShoppingBag,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { fetchCoinGift, markCoinGiftClaimed } from '@/lib/coin-gifts';

function GiftClaimContent() {
  const searchParams = useSearchParams();
  const { coins, receiveGiftCoins, hasClaimedGift } = useCart();

  const giftId = searchParams.get('id') || '';
  const paramAmount = Math.max(0, Math.floor(Number(searchParams.get('amt') || '0')));
  const paramSender = searchParams.get('from') || 'Your Friend';
  const paramRecipient = searchParams.get('to') || 'Friend';
  const paramNote =
    searchParams.get('note') ||
    'Enjoy these HSCraft Coins! Pick anything you love for your space.';

  const [loading, setLoading] = useState(Boolean(giftId));
  const [amount, setAmount] = useState(paramAmount);
  const [senderName, setSenderName] = useState(paramSender);
  const [recipientName, setRecipientName] = useState(paramRecipient);
  const [note, setNote] = useState(paramNote);
  const [alreadyClaimed, setAlreadyClaimed] = useState(false);
  const [justClaimed, setJustClaimed] = useState(false);
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadGift() {
      const locallyClaimed = giftId ? hasClaimedGift(giftId) : false;
      if (locallyClaimed && active) {
        setAlreadyClaimed(true);
      }

      if (giftId) {
        const record = await fetchCoinGift(giftId);
        if (record && active) {
          setAmount(record.amount);
          setSenderName(record.senderName || paramSender);
          setRecipientName(record.recipientName || paramRecipient);
          setNote(record.note || paramNote);
          if (record.claimed) {
            setAlreadyClaimed(true);
          }
        }
      }

      if (active) {
        setLoading(false);
      }
    }

    loadGift();
    return () => {
      active = false;
    };
  }, [giftId, paramSender, paramRecipient, paramNote, hasClaimedGift]);

  const handleClaim = async () => {
    if (claiming || alreadyClaimed || justClaimed || amount <= 0) return;
    setClaiming(true);
    try {
      const ok = receiveGiftCoins(
        giftId || `legacy-${amount}-${senderName}`,
        amount,
        senderName,
        note
      );
      if (ok) {
        if (giftId) {
          await markCoinGiftClaimed(giftId);
        }
        setJustClaimed(true);
      } else {
        setAlreadyClaimed(true);
      }
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '82vh',
        padding: '110px 16px 64px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background:
          'radial-gradient(circle at top right, rgba(124, 42, 232, 0.12), transparent 45%), radial-gradient(circle at bottom left, rgba(245, 158, 11, 0.14), transparent 45%)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '520px',
          background: '#ffffff',
          borderRadius: '26px',
          border: '1px solid rgba(124, 42, 232, 0.16)',
          boxShadow: '0 24px 60px rgba(30, 27, 75, 0.14)',
          overflow: 'hidden',
        }}
      >
        {/* Top banner */}
        <div
          style={{
            background: 'linear-gradient(135deg, #1e1b4b 0%, #5b21b6 60%, #7c2ae8 100%)',
            padding: '28px 24px',
            textAlign: 'center',
            color: '#ffffff',
          }}
        >
          <div
            style={{
              width: '62px',
              height: '62px',
              borderRadius: '18px',
              background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 14px',
              boxShadow: '0 10px 24px rgba(217, 119, 6, 0.35)',
            }}
          >
            <Gift size={30} color="#ffffff" />
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 12px',
              borderRadius: '999px',
              background: 'rgba(255, 255, 255, 0.14)',
              color: '#fde68a',
              fontSize: '11.5px',
              fontWeight: 700,
              marginBottom: '10px',
            }}
          >
            <Sparkles size={13} />
            HSCraft Coin Gift
          </div>

          <h1
            style={{
              margin: 0,
              fontSize: '25px',
              fontWeight: 800,
              letterSpacing: '-0.02em',
            }}
          >
            {justClaimed
              ? 'Coins Added to Your Wallet!'
              : alreadyClaimed
              ? 'Gift Coins Claimed'
              : amount > 0
              ? `Hi ${recipientName}, You Received a Gift!`
              : 'HSCraft Coin Gifting'}
          </h1>
        </div>

        {/* Card Body */}
        <div style={{ padding: '26px 24px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '28px 0', color: '#4b5563', fontSize: '14px' }}>
              Verifying your HSCraft Coin Gift...
            </div>
          ) : amount <= 0 ? (
            <div style={{ textAlign: 'center' }}>
              <p style={{ margin: '0 0 18px', fontSize: '14px', color: '#4b5563', lineHeight: 1.6 }}>
                This coin gift link does not contain a valid balance. Explore handcrafted acrylic photo frames, illuminated gifts, and keepsakes at HSCraft!
              </p>
              <Link
                href="/shop"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '12px 22px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #7c2ae8 0%, #5b21b6 100%)',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '14px',
                  textDecoration: 'none',
                }}
              >
                <ShoppingBag size={16} />
                Browse HSCraft Shop
              </Link>
            </div>
          ) : (
            <>
              <div
                style={{
                  background: 'linear-gradient(135deg, #faf5ff 0%, #fffbeb 100%)',
                  border: '1px solid rgba(217, 119, 6, 0.25)',
                  borderRadius: '16px',
                  padding: '18px',
                  textAlign: 'center',
                  marginBottom: '18px',
                }}
              >
                <div
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    color: '#6b7280',
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                  }}
                >
                  From {senderName}
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    margin: '8px 0 4px',
                    fontSize: '34px',
                    fontWeight: 900,
                    color: '#1e1b4b',
                  }}
                >
                  <Coins size={28} color="#d97706" />
                  <span>{amount.toLocaleString()} Coins</span>
                </div>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#92400e' }}>
                  Worth ₹{amount.toLocaleString()} toward any purchase
                </div>
                {note && (
                  <p
                    style={{
                      margin: '12px 0 0',
                      paddingTop: '12px',
                      borderTop: '1px dashed rgba(124, 42, 232, 0.22)',
                      fontSize: '13px',
                      fontStyle: 'italic',
                      color: '#374151',
                      lineHeight: 1.5,
                    }}
                  >
                    &ldquo;{note}&rdquo;
                  </p>
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  background: '#f9fafb',
                  border: '1px solid #e5e7eb',
                  marginBottom: '18px',
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    fontSize: '13px',
                    fontWeight: 600,
                    color: '#374151',
                  }}
                >
                  <Wallet size={16} color="#7c2ae8" />
                  Your Current HSCraft Wallet
                </span>
                <span style={{ fontSize: '15px', fontWeight: 800, color: '#1e1b4b' }}>
                  {coins.toLocaleString()} Coins
                </span>
              </div>

              {justClaimed || alreadyClaimed ? (
                <div style={{ textAlign: 'center' }}>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '7px',
                      background: '#dcfce7',
                      color: '#15803d',
                      padding: '8px 14px',
                      borderRadius: '999px',
                      fontSize: '13px',
                      fontWeight: 700,
                      marginBottom: '14px',
                    }}
                  >
                    <CheckCircle2 size={16} />
                    {justClaimed
                      ? `${amount.toLocaleString()} Coins credited to your wallet!`
                      : 'This coin gift has already been claimed.'}
                  </div>
                  <p
                    style={{
                      margin: '0 0 18px',
                      fontSize: '13px',
                      color: '#4b5563',
                      lineHeight: 1.55,
                    }}
                  >
                    You can shop for any item at checkout using your coins. Any unused coins stay safely in your wallet for future orders!
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <Link
                      href="/shop"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        padding: '13px 18px',
                        borderRadius: '12px',
                        background: 'linear-gradient(135deg, #7c2ae8 0%, #5b21b6 100%)',
                        color: '#ffffff',
                        fontWeight: 800,
                        fontSize: '14px',
                        textDecoration: 'none',
                      }}
                    >
                      <ShoppingBag size={17} />
                      Start Shopping Now
                      <ArrowRight size={16} />
                    </Link>
                    <Link
                      href="/profile"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        padding: '11px 18px',
                        borderRadius: '12px',
                        border: '1px solid #d1d5db',
                        background: '#ffffff',
                        color: '#1f2937',
                        fontWeight: 700,
                        fontSize: '13.5px',
                        textDecoration: 'none',
                      }}
                    >
                      <Wallet size={15} />
                      View My Wallet & Transactions
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  <p
                    style={{
                      margin: '0 0 16px',
                      fontSize: '13px',
                      color: '#4b5563',
                      textAlign: 'center',
                      lineHeight: 1.55,
                    }}
                  >
                    Tap below to add these coins to your HSCraft Wallet. Shop for any amount—any remaining coins stay in your wallet automatically.
                  </p>
                  <button
                    type="button"
                    onClick={handleClaim}
                    disabled={claiming}
                    style={{
                      width: '100%',
                      border: 'none',
                      borderRadius: '13px',
                      padding: '14px 18px',
                      background: claiming
                        ? '#9ca3af'
                        : 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)',
                      color: '#ffffff',
                      fontSize: '15px',
                      fontWeight: 800,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      cursor: claiming ? 'not-allowed' : 'pointer',
                      boxShadow: '0 10px 24px rgba(22, 163, 74, 0.28)',
                    }}
                  >
                    <Gift size={18} />
                    <span>
                      {claiming
                        ? 'Claiming Coins...'
                        : `Claim ${amount.toLocaleString()} Coins to Wallet`}
                    </span>
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function GiftClaimPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: '70vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '14px',
            color: '#4b5563',
          }}
        >
          Loading your HSCraft Coin Gift...
        </div>
      }
    >
      <GiftClaimContent />
    </Suspense>
  );
}
