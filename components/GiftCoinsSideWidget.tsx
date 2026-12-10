'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Check,
  Coins,
  Copy,
  Gift,
  MessageCircle,
  Minimize2,
  Send,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { createCoinGift, generateGiftId } from '@/lib/coin-gifts';
import { sounds } from '@/lib/audio';

interface SentGiftSummary {
  giftId: string;
  amount: number;
  recipientName: string;
  claimUrl: string;
  waUrl: string;
}

export const GiftCoinsSideWidget: React.FC = () => {
  const pathname = usePathname();
  const { coins, sendCoins } = useCart();

  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [hasBottomBar, setHasBottomBar] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const [hovered, setHovered] = useState(false);

  const [recipientName, setRecipientName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [senderName, setSenderName] = useState('');
  const [amountInput, setAmountInput] = useState('100');
  const [note, setNote] = useState('Enjoy these HSCraft Coins! Pick anything you love for your space.');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentSummary, setSentSummary] = useState<SentGiftSummary | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setMounted(true);
    const updateViewport = () => {
      const w = window.innerWidth;
      setIsMobile(w < 640);
      setHasBottomBar(w <= 1024);
    };
    updateViewport();
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  if (!mounted || pathname === '/gift') return null;

  const openGiftModal = () => {
    sounds.playPop(620);
    setErrorMsg('');
    setSentSummary(null);
    setCopied(false);
    if (coins > 0) {
      const currentNum = Number(amountInput);
      if (!currentNum || currentNum > coins || currentNum <= 0) {
        setAmountInput(String(Math.min(100, coins)));
      }
    }
    setModalOpen(true);
  };

  const closeGiftModal = () => {
    setModalOpen(false);
    setErrorMsg('');
  };

  const formatWhatsappPhone = (raw: string): string => {
    const digits = raw.replace(/\D/g, '');
    if (!digits) return '';
    if (digits.length === 10) return `91${digits}`;
    return digits;
  };

  const handleSendGift = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const parsedAmount = Math.floor(Number(amountInput));
    if (!parsedAmount || parsedAmount <= 0) {
      setErrorMsg('Please enter a valid number of coins (minimum 1 Coin).');
      return;
    }
    if (parsedAmount > coins) {
      setErrorMsg(`You only have ${coins.toLocaleString()} Coins available in your wallet.`);
      return;
    }

    const cleanRecipient = recipientName.trim() || 'Friend';
    const cleanSender = senderName.trim() || 'Your Friend';
    const cleanNote =
      note.trim() || 'Enjoy these HSCraft Coins! Pick anything you love for your space.';
    const cleanPhone = formatWhatsappPhone(whatsappNumber);

    setSubmitting(true);
    try {
      const deducted = sendCoins(
        cleanPhone || cleanRecipient,
        cleanRecipient,
        parsedAmount,
        cleanNote
      );

      if (!deducted) {
        setErrorMsg('Unable to deduct coins from your wallet. Please check your balance.');
        setSubmitting(false);
        return;
      }

      const giftId = generateGiftId();
      await createCoinGift({
        giftId,
        senderName: cleanSender,
        recipientName: cleanRecipient,
        amount: parsedAmount,
        note: cleanNote,
      });

      const params = new URLSearchParams({
        id: giftId,
        amt: String(parsedAmount),
        from: cleanSender,
        to: cleanRecipient,
        note: cleanNote,
      });
      const claimUrl = `${window.location.origin}/gift?${params.toString()}`;

      const waLines = [
        `*You have received an HSCraft Coin Gift!*`,
        '',
        `Hi ${cleanRecipient},`,
        `${cleanSender} just gifted you *${parsedAmount.toLocaleString()} HSCraft Coins* (worth Rs. ${parsedAmount.toLocaleString()})!`,
        '',
        `"${cleanNote}"`,
        '',
        `Tap the link below to claim your coins into your HSCraft Wallet. You can shop for any amount, and any unused coins stay safely in your wallet:`,
        claimUrl,
      ];
      const encodedText = encodeURIComponent(waLines.join('\n'));
      const waUrl = cleanPhone
        ? `https://wa.me/${cleanPhone}?text=${encodedText}`
        : `https://wa.me/?text=${encodedText}`;

      setSentSummary({
        giftId,
        amount: parsedAmount,
        recipientName: cleanRecipient,
        claimUrl,
        waUrl,
      });

      window.open(waUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyLink = async () => {
    if (!sentSummary) return;
    try {
      await navigator.clipboard.writeText(sentSummary.claimUrl);
      setCopied(true);
      sounds.playPop(700);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const quickPresets = [100, 250, 500].filter((v) => v <= coins);

  return (
    <>
      {/* Sleek Light Floating Card — Bottom Left */}
      <div
        style={{
          position: 'fixed',
          left: isMobile ? '10px' : '22px',
          bottom: hasBottomBar ? 'calc(104px + env(safe-area-inset-bottom, 0px))' : '68px',
          zIndex: 95,
          maxWidth: isMobile ? 'calc(100vw - 88px)' : 'calc(100vw - 24px)',
        }}
      >
        {minimized ? (
          <button
            type="button"
            onClick={() => {
              sounds.playPop(640);
              setMinimized(false);
            }}
            aria-label="Open Gift Coins to Friends card"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 14px',
              borderRadius: '999px',
              border: '1px solid #e9e4f5',
              background: 'rgba(255, 255, 255, 0.96)',
              backdropFilter: 'blur(12px)',
              color: '#1e1b4b',
              boxShadow: '0 8px 22px rgba(30, 27, 75, 0.1)',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.01em',
            }}
          >
            <Gift size={14} color="#b45309" />
            <span>Gift Coins</span>
            <span
              style={{
                background: '#fffbeb',
                border: '1px solid #fde68a',
                padding: '1px 8px',
                borderRadius: '999px',
                fontSize: '11px',
                color: '#b45309',
                fontWeight: 700,
              }}
            >
              {coins}
            </span>
          </button>
        ) : (
          <div
            role="region"
            aria-label="Gift HSCraft Coins to Friends"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              background: 'rgba(255, 255, 255, 0.96)',
              backdropFilter: 'blur(14px)',
              borderRadius: '16px',
              border: hovered ? '1px solid #ddd6fe' : '1px solid #ede9fe',
              boxShadow: hovered
                ? '0 14px 30px rgba(30, 27, 75, 0.12)'
                : '0 8px 22px rgba(30, 27, 75, 0.08)',
              padding: isMobile ? '10px 12px' : '11px 14px',
              transform: hovered ? 'translateY(-2px)' : 'translateY(0)',
              transition: 'all 0.2s ease',
              width: isMobile ? 'auto' : '276px',
            }}
          >
            {/* Main clickable area opens modal */}
            <button
              type="button"
              onClick={openGiftModal}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '11px',
                border: 'none',
                background: 'transparent',
                padding: 0,
                margin: 0,
                cursor: 'pointer',
                textAlign: 'left',
                flex: 1,
                minWidth: 0,
              }}
            >
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '11px',
                  background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
                  border: '1px solid #fde68a',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Gift size={17} color="#b45309" strokeWidth={2.2} />
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: '12.5px',
                    fontWeight: 700,
                    color: '#1e1b4b',
                    lineHeight: 1.25,
                    whiteSpace: 'nowrap',
                  }}
                >
                  Gift Coins to Friends
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    marginTop: '3px',
                    fontSize: '11px',
                    fontWeight: 500,
                    color: '#64748b',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <MessageCircle size={11} color="#16a34a" />
                  <span>Send on WhatsApp</span>
                  <span style={{ color: '#cbd5e1' }}>•</span>
                  <span style={{ color: '#b45309', fontWeight: 700 }}>
                    {coins.toLocaleString()} Coins
                  </span>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMinimized(true)}
              aria-label="Minimize Gift Coins card"
              title="Minimize"
              style={{
                border: '1px solid #e2e8f0',
                background: '#f8fafc',
                color: '#64748b',
                width: '24px',
                height: '24px',
                borderRadius: '999px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <Minimize2 size={11} />
            </button>
          </div>
        )}
      </div>

      {/* Gift Coins Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="gift-coins-modal-title"
          onClick={closeGiftModal}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1200,
            background: 'rgba(15, 23, 42, 0.36)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '18px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '450px',
              maxHeight: '88vh',
              display: 'flex',
              flexDirection: 'column',
              background: '#ffffff',
              borderRadius: '22px',
              boxShadow: '0 24px 60px rgba(30, 27, 75, 0.16)',
              border: '1px solid #ede9fe',
              overflow: 'hidden',
            }}
          >
            {/* Light Pastel Header */}
            <div
              style={{
                background: 'linear-gradient(135deg, #faf7ff 0%, #fffcf5 100%)',
                borderBottom: '1px solid #ede9fe',
                padding: '22px 24px 18px',
                color: '#1e1b4b',
                position: 'relative',
                flexShrink: 0,
              }}
            >
              <button
                type="button"
                onClick={closeGiftModal}
                aria-label="Close modal"
                style={{
                  position: 'absolute',
                  top: '16px',
                  right: '16px',
                  width: '32px',
                  height: '32px',
                  borderRadius: '999px',
                  border: '1px solid #e2e8f0',
                  background: '#ffffff',
                  color: '#64748b',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <X size={16} />
              </button>

              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: '#f3e8ff',
                  border: '1px solid #e9d5ff',
                  padding: '4px 11px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  fontWeight: 700,
                  marginBottom: '10px',
                  color: '#6d28d9',
                }}
              >
                <Sparkles size={12} />
                HSCraft Coin Gifting
              </div>

              <h2
                id="gift-coins-modal-title"
                style={{
                  margin: 0,
                  paddingRight: '36px',
                  fontSize: '19px',
                  fontWeight: 800,
                  color: '#1e1b4b',
                  letterSpacing: '-0.01em',
                }}
              >
                Gift HSCraft Coins to a Friend
              </h2>

              <div
                style={{
                  marginTop: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: '#ffffff',
                  border: '1px solid #fde68a',
                  borderRadius: '12px',
                  padding: '10px 14px',
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    color: '#475569',
                  }}
                >
                  <Wallet size={15} color="#b45309" />
                  Available Balance
                </span>
                <span style={{ fontSize: '14.5px', fontWeight: 800, color: '#b45309' }}>
                  {coins.toLocaleString()} Coins (₹{coins.toLocaleString()})
                </span>
              </div>
            </div>

            {/* Body */}
            <div style={{ padding: '20px 24px 24px', flex: 1, overflowY: 'auto' }}>
              {sentSummary ? (
                <div style={{ textAlign: 'center' }}>
                  <div
                    style={{
                      width: '56px',
                      height: '56px',
                      borderRadius: '999px',
                      background: '#dcfce7',
                      color: '#16a34a',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 12px',
                    }}
                  >
                    <Check size={28} />
                  </div>
                  <h3
                    style={{
                      margin: '0 0 6px',
                      fontSize: '18px',
                      fontWeight: 800,
                      color: '#111827',
                    }}
                  >
                    {sentSummary.amount.toLocaleString()} Coins Sent to {sentSummary.recipientName}!
                  </h3>
                  <p
                    style={{
                      margin: '0 0 16px',
                      fontSize: '13px',
                      color: '#4b5563',
                      lineHeight: 1.5,
                    }}
                  >
                    <strong>{sentSummary.amount.toLocaleString()} Coins</strong> have been deducted from your wallet (Remaining balance: <strong>{coins.toLocaleString()} Coins</strong>). Your friend can claim this gift and shop for any amount—any leftover coins remain in their wallet.
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <a
                      href={sentSummary.waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        padding: '12px 16px',
                        borderRadius: '12px',
                        background: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)',
                        border: '1px solid #86efac',
                        color: '#166534',
                        fontWeight: 700,
                        fontSize: '14px',
                        textDecoration: 'none',
                      }}
                    >
                      <MessageCircle size={17} />
                      Open WhatsApp Message
                    </a>

                    <button
                      type="button"
                      onClick={handleCopyLink}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        padding: '11px 16px',
                        borderRadius: '12px',
                        border: '1px solid #d1d5db',
                        background: '#f9fafb',
                        color: '#1f2937',
                        fontWeight: 600,
                        fontSize: '13px',
                        cursor: 'pointer',
                      }}
                    >
                      {copied ? <Check size={15} color="#16a34a" /> : <Copy size={15} />}
                      {copied ? 'Gift Link Copied!' : 'Copy Gift Claim Link'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSentSummary(null);
                        setRecipientName('');
                        setWhatsappNumber('');
                      }}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: '#7c2ae8',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        marginTop: '4px',
                      }}
                    >
                      Send Another Coin Gift
                    </button>
                  </div>
                </div>
              ) : coins <= 0 ? (
                <div style={{ textAlign: 'center', padding: '12px 4px' }}>
                  <div
                    style={{
                      width: '54px',
                      height: '54px',
                      borderRadius: '999px',
                      background: '#fef3c7',
                      color: '#d97706',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 12px',
                    }}
                  >
                    <Coins size={26} />
                  </div>
                  <h3 style={{ margin: '0 0 6px', fontSize: '17px', fontWeight: 800, color: '#111827' }}>
                    Your Wallet Has 0 Coins Right Now
                  </h3>
                  <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#4b5563', lineHeight: 1.5 }}>
                    Earn 10% instant HSCraft Coins whenever you add handcrafted gifts, frames, or keepsakes to your bag—then share your coins with friends anytime.
                  </p>
                  <Link
                    href="/shop"
                    onClick={closeGiftModal}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '11px 20px',
                      borderRadius: '12px',
                      background: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)',
                      border: '1px solid #ddd6fe',
                      color: '#5b21b6',
                      fontWeight: 700,
                      fontSize: '13.5px',
                      textDecoration: 'none',
                    }}
                  >
                    Explore Products & Earn Coins
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleSendGift} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div>
                    <label
                      htmlFor="gift-amount-input"
                      style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#374151', marginBottom: '6px' }}
                    >
                      Coins to Gift (1 to {coins.toLocaleString()})
                    </label>
                    <input
                      id="gift-amount-input"
                      type="number"
                      min={1}
                      max={coins}
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      required
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '11px',
                        border: '1px solid #d1d5db',
                        fontSize: '15px',
                        fontWeight: 700,
                        color: '#111827',
                        outline: 'none',
                        boxSizing: 'border-box',
                      }}
                    />
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
                      {quickPresets.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setAmountInput(String(preset))}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '999px',
                            border: Number(amountInput) === preset ? '1px solid #c4b5fd' : '1px solid #ede9fe',
                            background: Number(amountInput) === preset ? '#ede9fe' : '#faf7ff',
                            color: Number(amountInput) === preset ? '#5b21b6' : '#7c3aed',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {preset} Coins
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setAmountInput(String(coins))}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '999px',
                          border: Number(amountInput) === coins ? '1px solid #fcd34d' : '1px solid #fde68a',
                          background: Number(amountInput) === coins ? '#fef3c7' : '#fffbeb',
                          color: '#92400e',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Max ({coins})
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label
                        htmlFor="gift-friend-name"
                        style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '5px' }}
                      >
                        Friend&apos;s Name *
                      </label>
                      <input
                        id="gift-friend-name"
                        type="text"
                        placeholder="e.g. Aarav"
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                        required
                        style={{
                          width: '100%',
                          padding: '9px 11px',
                          borderRadius: '10px',
                          border: '1px solid #d1d5db',
                          fontSize: '13px',
                          boxSizing: 'border-box',
                        }}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="gift-sender-name"
                        style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '5px' }}
                      >
                        Your Name
                      </label>
                      <input
                        id="gift-sender-name"
                        type="text"
                        placeholder="e.g. Deepak"
                        value={senderName}
                        onChange={(e) => setSenderName(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '9px 11px',
                          borderRadius: '10px',
                          border: '1px solid #d1d5db',
                          fontSize: '13px',
                          boxSizing: 'border-box',
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="gift-whatsapp-number"
                      style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '5px' }}
                    >
                      Friend&apos;s WhatsApp Number (Optional)
                    </label>
                    <input
                      id="gift-whatsapp-number"
                      type="tel"
                      placeholder="e.g. 9876543210 (leave blank to pick in WhatsApp)"
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '9px 11px',
                        borderRadius: '10px',
                        border: '1px solid #d1d5db',
                        fontSize: '13px',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="gift-note"
                      style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '5px' }}
                    >
                      Personal Gift Message
                    </label>
                    <textarea
                      id="gift-note"
                      rows={2}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '9px 11px',
                        borderRadius: '10px',
                        border: '1px solid #d1d5db',
                        fontSize: '12.5px',
                        resize: 'vertical',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>

                  {errorMsg && (
                    <div
                      style={{
                        background: '#fef2f2',
                        border: '1px solid #fecaca',
                        color: '#b91c1c',
                        borderRadius: '10px',
                        padding: '9px 12px',
                        fontSize: '12.5px',
                        fontWeight: 600,
                      }}
                    >
                      {errorMsg}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    style={{
                      width: '100%',
                      border: submitting ? '1px solid #e5e7eb' : '1px solid #86efac',
                      borderRadius: '12px',
                      padding: '12px 16px',
                      marginTop: '4px',
                      background: submitting
                        ? '#f3f4f6'
                        : 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)',
                      color: submitting ? '#9ca3af' : '#166534',
                      fontSize: '13.5px',
                      fontWeight: 800,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      cursor: submitting ? 'not-allowed' : 'pointer',
                      boxShadow: submitting ? 'none' : '0 4px 12px rgba(22, 163, 74, 0.1)',
                    }}
                  >
                    <Send size={16} />
                    <span>{submitting ? 'Preparing Gift...' : 'Deduct Coins & Send via WhatsApp'}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
