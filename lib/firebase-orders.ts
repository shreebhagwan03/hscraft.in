import { doc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { CartItem } from '@/context/CartContext';
import { recompressDataUrl } from '@/lib/photo-utils';
import { loadCustomerProfile, upsertCustomerInFirestore } from '@/lib/customer-profile';

export async function saveOrderToFirestore(
  cartItems: CartItem[],
  subtotal: number,
  coinsRedeemed: number,
  totalPaid: number
): Promise<string> {
  const orderId = `HSC-2026-${Math.floor(8500 + Math.random() * 1400)}`;
  const buildItems = async (compact = false) =>
    Promise.all(
      cartItems.map(async (it) => {
        const rawOriginals = Array.isArray(it.originalPhotos)
          ? it.originalPhotos.filter(Boolean)
          : [];
        const originals = compact
          ? await Promise.all(rawOriginals.map((src) => recompressDataUrl(src, 360, 0.58)))
          : rawOriginals;
        const framed = compact && it.framedImage
          ? await recompressDataUrl(it.framedImage, 480, 0.68)
          : it.framedImage || it.image || '';

        return {
          id: it.id,
          productId: it.productId || it.id,
          title: it.title,
          category: it.category || '',
          variant: it.variant || '',
          price: Number(it.price) || 0,
          quantity: Number(it.quantity) || 1,
          image: framed || it.previewUrl || it.image || '',
          framedImage: framed,
          originalPhotos: originals,
          designId: it.designId || '',
          templateId: it.templateId || '',
          templateVersion: it.templateVersion || 1,
          previewUrl: it.previewUrl || framed || '',
          frontArtworkUrl: it.frontArtworkUrl || '',
          backArtworkUrl: it.backArtworkUrl || '',
          customTextSummary: it.customTextSummary || '',
          exportStatus: it.exportStatus || (it.designId ? 'ready' : 'pending'),
        };
      })
    );

  const profile = loadCustomerProfile();
  let itemsPayload = await buildItems(false);
  const basePayload = {
    orderId,
    customerName: profile?.name || 'Storefront Customer',
    customerPhone: profile?.phone || '+91 98XXX XXXXX',
    customerCity: profile?.city || 'Pan-India Express',
    createdAt: new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
    status: 'Pending',
    items: itemsPayload,
    subtotal,
    coinsRedeemed,
    totalPaid,
    paymentMethod: totalPaid === 0 ? 'HSCraft Coins' : 'UPI / Cards',
    notes: 'Placed from HSCraft Storefront Checkout',
    updatedAt: Date.now(),
  };

  if (JSON.stringify(basePayload).length > 880_000) {
    itemsPayload = await buildItems(true);
    basePayload.items = itemsPayload;
  }

  await setDoc(doc(db, 'website', 'hscraft.in', 'orders', orderId), basePayload);

  if (profile) {
    let coinsNow = 0;
    try {
      coinsNow = Number(localStorage.getItem('hscraft_coins_balance') || '0') || 0;
    } catch { }
    upsertCustomerInFirestore(profile, coinsNow, { spentDelta: totalPaid }).catch(() => { });
  }

  return orderId;
}
