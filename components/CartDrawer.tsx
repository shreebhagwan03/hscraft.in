'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { useCatalog } from '@/context/CatalogContext';
import { ProductCustomPreview } from '@/components/ProductCustomPreview';
import { saveOrderToFirestore } from '@/lib/firebase-orders';
import { sounds } from '@/lib/audio';
import {
  X,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  PartyPopper,
  Coins,
  Check,
  Send,
} from 'lucide-react';

const fireConfetti = async (opts: any) => {
  if (typeof window === 'undefined') return;
  try {
    const confettiModule = await import('canvas-confetti');
    const confettiFn = (confettiModule as any).default || confettiModule;
    confettiFn(opts);
  } catch {}
};

export const CartDrawer: React.FC = () => {
  const {
    cart,
    isOpen,
    isCheckoutModalOpen,
    closeCart,
    removeFromCart,
    updateQuantity,
    openCheckoutModal,
    closeCheckoutModal,
    totalPrice,
    coins,
    redeemCoins,
    clearCart,
  } = useCart();
  const { settings } = useCatalog();

  const [useCoinsDiscount, setUseCoinsDiscount] = useState(false);

  // Coins can be applied up to 100% of the cart value (1 Coin = ₹1)
  const maxRedeemableCoins = Math.min(coins, totalPrice);
  const finalPrice = useCoinsDiscount ? Math.max(0, totalPrice - maxRedeemableCoins) : totalPrice;
  const cashbackRate = Math.max(0, Number(settings.cashbackPercent || 10)) / 100;
  const cashbackCoins = Math.round(finalPrice * cashbackRate);

  const handleCheckout = () => {
    sounds.playChime();
    const redeemed = useCoinsDiscount && maxRedeemableCoins > 0 ? maxRedeemableCoins : 0;
    const cartSnapshot = [...cart];
    if (redeemed > 0) {
      redeemCoins(redeemed);
    }
    if (cartSnapshot.length > 0) {
      saveOrderToFirestore(cartSnapshot, totalPrice, redeemed, finalPrice).catch(() => {});
    }
    clearCart();
    fireConfetti({
      particleCount: 120,
      spread: 90,
      origin: { y: 0.5 },
      colors: ['#d4af37', '#e5c158', '#fef08a', '#ffffff'],
    });
    openCheckoutModal();
  };

  if (!isOpen && !isCheckoutModalOpen) {
    return null;
  }

  return (
    <>
      {/* Drawer Overlay */}
      {isOpen && <div className="cart-backdrop-luxury" onClick={closeCart} />}

      {/* Slide-out Drawer */}
      <aside className={`cart-drawer-luxury ${isOpen ? 'open' : ''}`}>
        <div className="cart-header-luxury">
          <div className="cart-header-title">
            <ShoppingBag className="w-5 h-5 text-amber-500" />
            <span>Your Atelier Cart ({cart.reduce((s, i) => s + i.quantity, 0)})</span>
          </div>
          <button className="cart-close-btn" onClick={closeCart}>
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Item List */}
        <div className="cart-items-scroll">
          {cart.length === 0 ? (
            <div className="cart-empty-state">
              <ShoppingBag className="w-12 h-12 text-stone-300" />
              <p>Your luxury cart is currently empty.</p>
              <span>Explore our atelier collection to frame your precious moments.</span>
            </div>
          ) : (
            cart.map((item) => (
              <div key={`${item.id}-${item.variant}-${item.designId || ''}`} className="cart-item-card">
                {item.originalPhotos && item.originalPhotos.length > 0 && item.productId && item.productMockupImage ? (
                  <div
                    className="cart-item-thumb"
                    style={{ padding: 0, overflow: 'hidden', background: '#fafaf9' }}
                  >
                    <ProductCustomPreview
                      product={{
                        id: item.productId,
                        title: item.title.replace(/\s*\(#\d+\)$/, ''),
                        category: item.category || '',
                        image: item.productMockupImage,
                      }}
                      customPhoto={item.originalPhotos[0]}
                      customPhotos={item.originalPhotos}
                      slotTransforms={item.slotTransforms}
                      ignoreGlobalOverrides
                      loading="eager"
                      imgStyle={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    />
                  </div>
                ) : (
                  <img src={item.image} alt={item.title} className="cart-item-thumb" />
                )}

                <div className="cart-item-info">
                  <h4 className="cart-item-title">{item.title}</h4>
                  <div className="cart-item-variant">
                    {item.variant} {item.size && `• ${item.size}`}
                  </div>
                  <div className="cart-item-price">
                    ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                  </div>

                  <div className="cart-qty-row">
                    <div className="qty-counter">
                      <button onClick={() => updateQuantity(item.id, -1)}>
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span>{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.id, 1)}>
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      className="btn-remove-item"
                      onClick={() => removeFromCart(item.id)}
                      title="Remove item"
                    >
                      <Trash2 className="w-4 h-4 text-stone-400 hover:text-red-500" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Subtotal, Coins & Checkout */}
        {cart.length > 0 && (
          <div className="cart-footer-luxury">
            {/* HSCraft Coins Wallet Integration */}
            <div className="cart-coins-redemption-box">
              <div className="coins-box-top">
                <div className="coins-balance-pill">
                  <Coins className="w-4 h-4 text-amber-500" />
                  <span>Wallet: <strong>{coins} Coins</strong> (₹{coins})</span>
                </div>
                <Link href="/profile" className="coins-gift-link" onClick={closeCart}>
                  <Send className="w-3 h-3 mr-1" />
                  <span>Gift to Friend</span>
                </Link>
              </div>

              {coins > 0 && maxRedeemableCoins > 0 ? (
                <label className="coins-toggle-label">
                  <input
                    type="checkbox"
                    checked={useCoinsDiscount}
                    onChange={(e) => {
                      sounds.playPop(520);
                      setUseCoinsDiscount(e.target.checked);
                    }}
                  />
                  <span>
                    Use <strong>{maxRedeemableCoins} Coins</strong> for <strong>₹{maxRedeemableCoins} off</strong> {maxRedeemableCoins >= totalPrice ? '(100% Free Order!)' : '(1 Coin = ₹1)'}
                  </span>
                </label>
              ) : (
                <span className="coins-earn-hint">
                  🪙 Earn 10% HSCraft Coins on this order to spend on yourself or gift to friends!
                </span>
              )}
              <div style={{ fontSize: 11, color: '#78716c', marginTop: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ color: '#b45309', fontWeight: 700 }}>🔒 Policy:</span>
                <span>Non-withdrawable store credit. 100% redeemable for shopping or gifting.</span>
              </div>
            </div>

            {/* Subtotal & Discount Rows */}
            <div className="subtotal-row">
              <span>Subtotal</span>
              <span className="subtotal-val">₹{totalPrice.toLocaleString('en-IN')}</span>
            </div>

            {useCoinsDiscount && maxRedeemableCoins > 0 && (
              <div className="subtotal-row text-emerald-600 font-semibold">
                <span>Coins Redeemed ({maxRedeemableCoins} Coins)</span>
                <span>- ₹{maxRedeemableCoins.toLocaleString('en-IN')}</span>
              </div>
            )}

            <div className="subtotal-row final-total-row">
              <span>Grand Total</span>
              <span className="grand-total-val" style={{ color: finalPrice === 0 ? '#10b981' : '#b48c36' }}>
                ₹{finalPrice.toLocaleString('en-IN')} {finalPrice === 0 && '🎉 100% FREE'}
              </span>
            </div>

            <div className="cart-cashback-callout">
              <Sparkles className="w-3.5 h-3.5 text-amber-500 mr-1" />
              <span>You will earn <strong>+{cashbackCoins} HSCraft Coins</strong> on this order</span>
            </div>

            <p className="shipping-note">Complimentary insured Pan-India delivery included.</p>

            <button className="btn-checkout-luxury" onClick={handleCheckout}>
              <Sparkles className="w-4 h-4" />
              <span>Complete Secure Order</span>
              <ArrowRight className="w-4 h-4 ml-auto" />
            </button>
          </div>
        )}
      </aside>

      {/* Checkout Celebration Modal */}
      {isCheckoutModalOpen && (
        <div className="modal-overlay-luxury" onClick={closeCheckoutModal}>
          <div className="modal-dialog-luxury" onClick={(e) => e.stopPropagation()}>
            <div className="celebrate-ico">
              <PartyPopper className="w-12 h-12 text-amber-500 mx-auto" />
            </div>
            <h2>Order Placed In Real-Time 3D!</h2>
            <p>
              Your customized framed memories are being handcrafted at our atelier with precision and love. Prepare for pure joy upon delivery!
            </p>
            <div className="coins-reward-celebrate">
              <Coins className="w-5 h-5 text-amber-500" />
              <span>+{cashbackCoins} HSCraft Coins added to your wallet!</span>
            </div>
            <div className="trust-row-modal">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Order confirmation & tracking sent to your email.</span>
            </div>
            <button className="btn-luxury-primary" style={{ margin: '20px auto 0' }} onClick={closeCheckoutModal}>
              <span>Back To Atelier</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};
