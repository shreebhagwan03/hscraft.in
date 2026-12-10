import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface CoinGiftRecord {
  giftId: string;
  senderName: string;
  recipientName: string;
  amount: number;
  note: string;
  claimed: boolean;
  createdAt: string;
  claimedAt?: string;
}

const COIN_GIFTS_PATH = ['website', 'hscraft.in', 'coinGifts'] as const;

export function generateGiftId(): string {
  const randomPart = Math.random().toString(36).slice(2, 8).toUpperCase();
  const timePart = Date.now().toString(36).slice(-5).toUpperCase();
  return `HSCGIFT-${timePart}-${randomPart}`;
}

export async function createCoinGift(
  payload: Omit<CoinGiftRecord, 'claimed' | 'createdAt'>
): Promise<boolean> {
  try {
    const giftRef = doc(db, ...COIN_GIFTS_PATH, payload.giftId);
    const record: CoinGiftRecord = {
      ...payload,
      claimed: false,
      createdAt: new Date().toISOString(),
    };
    await setDoc(giftRef, record);
    return true;
  } catch (err) {
    console.warn('Unable to sync coin gift to Firestore:', err);
    return false;
  }
}

export async function fetchCoinGift(giftId: string): Promise<CoinGiftRecord | null> {
  if (!giftId) return null;
  try {
    const giftRef = doc(db, ...COIN_GIFTS_PATH, giftId);
    const snap = await getDoc(giftRef);
    if (!snap.exists()) return null;
    return snap.data() as CoinGiftRecord;
  } catch (err) {
    console.warn('Unable to read coin gift from Firestore:', err);
    return null;
  }
}

export async function markCoinGiftClaimed(giftId: string): Promise<boolean> {
  if (!giftId) return false;
  try {
    const giftRef = doc(db, ...COIN_GIFTS_PATH, giftId);
    await setDoc(
      giftRef,
      {
        claimed: true,
        claimedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    console.warn('Unable to mark coin gift claimed in Firestore:', err);
    return false;
  }
}
