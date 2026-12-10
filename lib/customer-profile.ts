import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface CustomerProfile {
  id: string;
  name: string;
  phone: string;
  city: string;
  joinedAt: string;
}

export const PROFILE_STORAGE_KEY = 'hscraft_customer_profile_v1';
export const PROFILE_EVENT_NAME = 'hscraft_profile_updated';
export const OPEN_ONBOARDING_EVENT = 'hscraft_open_onboarding';

export function normalizePhone10(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length >= 10) {
    return digits.slice(-10);
  }
  return digits;
}

export function loadCustomerProfile(): CustomerProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CustomerProfile>;
    if (!parsed || !parsed.name || !parsed.phone) return null;
    return {
      id: String(parsed.id || `CUST-${normalizePhone10(parsed.phone)}`),
      name: String(parsed.name),
      phone: String(parsed.phone),
      city: String(parsed.city || 'India'),
      joinedAt: String(
        parsed.joinedAt ||
          new Date().toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })
      ),
    };
  } catch {
    return null;
  }
}

export function saveCustomerProfileLocal(profile: CustomerProfile): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    window.dispatchEvent(new CustomEvent(PROFILE_EVENT_NAME, { detail: profile }));
  } catch {
    // ignore storage quota errors
  }
}

export function openCustomerProfileModal(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OPEN_ONBOARDING_EVENT));
}

export async function upsertCustomerInFirestore(
  profile: CustomerProfile,
  coinsBalance: number,
  orderDelta?: { spentDelta: number }
): Promise<boolean> {
  try {
    const custRef = doc(db, 'website', 'hscraft.in', 'customers', profile.id);
    const snap = await getDoc(custRef);
    const existing = snap.exists() ? snap.data() : null;

    const existingOrders = Number(existing?.ordersCount) || 0;
    const existingSpent = Number(existing?.totalSpent) || 0;
    const nextOrders = existingOrders + (orderDelta ? 1 : 0);
    const nextSpent = existingSpent + (orderDelta ? orderDelta.spentDelta : 0);
    const existingCoins = Number(existing?.coinsBalance) || 0;

    await setDoc(
      custRef,
      {
        id: profile.id,
        name: profile.name,
        contact: profile.phone,
        city: profile.city || existing?.city || 'India',
        ordersCount: nextOrders,
        totalSpent: nextSpent,
        coinsBalance: Math.max(coinsBalance, existingCoins),
        tier: nextSpent >= 5000 ? 'VIP Gold' : existing?.tier || 'Atelier Member',
        joinedAt: String(existing?.joinedAt || profile.joinedAt),
        updatedAt: Date.now(),
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    console.warn('Unable to sync customer profile to Firestore:', err);
    return false;
  }
}

export async function saveCustomerProfileAndSync(
  input: { name: string; phone: string; city?: string },
  coinsBalance: number
): Promise<CustomerProfile> {
  const digits10 = normalizePhone10(input.phone);
  const existing = loadCustomerProfile();
  const profile: CustomerProfile = {
    id: `CUST-${digits10}`,
    name: input.name.trim(),
    phone: `+91 ${digits10}`,
    city: (input.city || '').trim() || existing?.city || 'India',
    joinedAt:
      existing?.joinedAt ||
      new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
  };

  saveCustomerProfileLocal(profile);
  await upsertCustomerInFirestore(profile, coinsBalance);
  return profile;
}
