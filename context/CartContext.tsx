'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { sounds } from '@/lib/audio';
import { compressImageToDataUrl } from '@/lib/photo-utils';

export interface SlotOverrideEntry {
    src: string;
    zoom: number;
    pan: { x: number; y: number };
    /** When true, keeps this specific slot blank on this product instead of mirroring global Master Photo */
    empty?: boolean;
}

export interface CartItem {
    id: string;
    productId?: string;
    productMockupImage?: string;
    title: string;
    category?: string;
    variant: string;
    size?: string;
    price: number;
    image: string;
    framedImage?: string;
    originalPhotos?: string[];
    slotTransforms?: Array<{ zoom: number; pan: { x: number; y: number } }>;
    designId?: string;
    templateId?: string;
    templateVersion?: number;
    previewUrl?: string;
    frontArtworkUrl?: string;
    backArtworkUrl?: string;
    customTextSummary?: string;
    exportStatus?: 'pending' | 'ready' | 'failed';
    quantity: number;
}

export interface CoinTransaction {
    id: string;
    type: 'earned' | 'sent' | 'received' | 'redeemed';
    amount: number;
    description: string;
    recipientOrSender?: string;
    note?: string;
    date: string;
}

interface CartContextType {
    cart: CartItem[];
    wishlist: string[];
    coins: number;
    coinTransactions: CoinTransaction[];
    isOpen: boolean;
    isCheckoutModalOpen: boolean;
    isMuted: boolean;
    addToCart: (product: Omit<CartItem, 'quantity'> & { quantity?: number }) => void;
    removeFromCart: (id: string) => void;
    updateQuantity: (id: string, delta: number) => void;
    clearCart: () => void;
    toggleCart: () => void;
    openCart: () => void;
    closeCart: () => void;
    openCheckoutModal: () => void;
    closeCheckoutModal: () => void;
    toggleWishlist: (id: string) => void;
    isWishlisted: (id: string) => boolean;
    toggleAudio: () => void;
    addCoins: (amount: number, description: string) => void;
    sendCoins: (recipient: string, recipientName: string, amount: number, note?: string) => boolean;
    receiveGiftCoins: (giftId: string, amount: number, senderName?: string, note?: string) => boolean;
    hasClaimedGift: (giftId: string) => boolean;
    redeemCoins: (amount: number) => boolean;
    totalCount: number;
    totalPrice: number;
    wishlistCount: number;
    // Global Custom Photo Sync across all customizable products (Frames, Clocks, Collages, etc.)
    customPhoto: string | null;
    customPhotos: string[];
    photoZoom: number;
    photoPan: { x: number; y: number };
    productSlotOverrides: Record<string, Record<number, SlotOverrideEntry>>;
    setGlobalCustomPhoto: (dataUrl: string | null) => void;
    setGlobalCustomPhotos: (dataUrls: string[]) => void;
    uploadGlobalPhotoFile: (file: File) => Promise<void>;
    uploadGlobalPhotoFiles: (files: File[]) => Promise<void>;
    setPhotoZoom: React.Dispatch<React.SetStateAction<number>>;
    setPhotoPan: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
    resetPhotoTransform: () => void;
    setProductSlotOverride: (productId: string, slotIdx: number, entry: SlotOverrideEntry | null) => void;
    setProductAllSlotOverrides: (productId: string, entries: Record<number, SlotOverrideEntry>) => void;
    clearProductSlotOverrides: (productId: string) => void;
    resolveProductSlotPhotos: (productId: string, slotCount?: number) => string[];
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [cart, setCart] = useState<CartItem[]>([]);
    const [wishlist, setWishlist] = useState<string[]>([]);
    const [coins, setCoins] = useState<number>(850);
    const [coinTransactions, setCoinTransactions] = useState<CoinTransaction[]>([
        {
            id: 'tx-welcome-01',
            type: 'earned',
            amount: 500,
            description: 'HSCraft Atelier Welcome Gift Bonus',
            date: '25 Nov 2026',
        },
        {
            id: 'tx-order-02',
            type: 'earned',
            amount: 350,
            description: 'Shopping Reward (10% Cashback on 24K Gold Frame)',
            date: '25 Nov 2026',
        },
    ]);
    const [isOpen, setIsOpen] = useState(false);
    const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [customPhoto, setCustomPhoto] = useState<string | null>(null);
    const [customPhotos, setCustomPhotos] = useState<string[]>([]);
    const [photoZoom, setPhotoZoom] = useState<number>(1);
    const [photoPan, setPhotoPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
    const [productSlotOverrides, setProductSlotOverrides] = useState<Record<string, Record<number, SlotOverrideEntry>>>({});

    // Initial load from localStorage
    useEffect(() => {
        try {
            const savedCart = localStorage.getItem('hscraft_cart_3d');
            if (savedCart) {
                setCart(JSON.parse(savedCart));
            }

            const savedWishlist = localStorage.getItem('hscraft_wishlist_3d');
            if (savedWishlist) {
                setWishlist(JSON.parse(savedWishlist));
            }

            const savedCoins = localStorage.getItem('hscraft_coins_balance');
            if (savedCoins !== null) {
                setCoins(Number(savedCoins));
            }

            const savedTxs = localStorage.getItem('hscraft_coin_transactions');
            if (savedTxs) {
                setCoinTransactions(JSON.parse(savedTxs));
            }

            const savedPhoto = localStorage.getItem('hscraft_custom_photo_v1');
            if (savedPhoto) {
                setCustomPhoto(savedPhoto);
            }

            const savedPhotos = localStorage.getItem('hscraft_custom_photos_v1');
            if (savedPhotos) {
                const parsedPhotos = JSON.parse(savedPhotos);
                if (Array.isArray(parsedPhotos) && parsedPhotos.length > 0) {
                    setCustomPhotos(parsedPhotos.filter((s) => typeof s === 'string' && Boolean(s)));
                }
            } else if (savedPhoto) {
                setCustomPhotos([savedPhoto]);
            }

            const savedTransform = localStorage.getItem('hscraft_photo_transform_v1');
            if (savedTransform) {
                const parsed = JSON.parse(savedTransform);
                if (typeof parsed.zoom === 'number') {
                    setPhotoZoom(Math.max(1, Math.min(2.5, parsed.zoom)));
                }
                if (parsed.pan && typeof parsed.pan.x === 'number' && typeof parsed.pan.y === 'number') {
                    setPhotoPan(parsed.pan);
                }
            }

            const savedOverrides =
                sessionStorage.getItem('hscraft_slot_overrides_v1') ||
                localStorage.getItem('hscraft_slot_overrides_v1');
            if (savedOverrides) {
                const parsedOv = JSON.parse(savedOverrides);
                if (parsedOv && typeof parsedOv === 'object' && !Array.isArray(parsedOv)) {
                    setProductSlotOverrides(parsedOv);
                }
            }
        } catch {
            // Ignore storage errors
        }
    }, []);

    // Save to localStorage (with quota fallback for large multi-photo orders)
    useEffect(() => {
        try {
            localStorage.setItem('hscraft_cart_3d', JSON.stringify(cart));
        } catch {
            try {
                const compactCart = cart.map(({ originalPhotos, ...rest }) => rest);
                localStorage.setItem('hscraft_cart_3d', JSON.stringify(compactCart));
            } catch {}
        }
    }, [cart]);

    useEffect(() => {
        try {
            localStorage.setItem('hscraft_wishlist_3d', JSON.stringify(wishlist));
        } catch {}
    }, [wishlist]);

    useEffect(() => {
        try {
            localStorage.setItem('hscraft_coins_balance', String(coins));
        } catch {}
    }, [coins]);

    useEffect(() => {
        try {
            localStorage.setItem('hscraft_coin_transactions', JSON.stringify(coinTransactions));
        } catch {}
    }, [coinTransactions]);

    useEffect(() => {
        try {
            if (customPhoto) {
                localStorage.setItem('hscraft_custom_photo_v1', customPhoto);
            } else {
                localStorage.removeItem('hscraft_custom_photo_v1');
            }
        } catch {}
    }, [customPhoto]);

    useEffect(() => {
        try {
            if (customPhotos.length > 0) {
                localStorage.setItem('hscraft_custom_photos_v1', JSON.stringify(customPhotos.slice(0, 8)));
            } else {
                localStorage.removeItem('hscraft_custom_photos_v1');
            }
        } catch {}
    }, [customPhotos]);

    useEffect(() => {
        try {
            localStorage.setItem(
                'hscraft_photo_transform_v1',
                JSON.stringify({ zoom: photoZoom, pan: photoPan })
            );
        } catch {}
    }, [photoZoom, photoPan]);

    useEffect(() => {
        try {
            const keys = Object.keys(productSlotOverrides);
            const bounded: Record<string, Record<number, SlotOverrideEntry>> = {};
            keys.slice(-18).forEach((k) => {
                if (productSlotOverrides[k] && Object.keys(productSlotOverrides[k]).length > 0) {
                    bounded[k] = productSlotOverrides[k];
                }
            });
            const serialized = JSON.stringify(bounded);
            try {
                sessionStorage.setItem('hscraft_slot_overrides_v1', serialized);
            } catch {}
            try {
                localStorage.setItem('hscraft_slot_overrides_v1', serialized);
            } catch {
                // Keep at least latest 6 products if localStorage is near quota
                const mini: Record<string, Record<number, SlotOverrideEntry>> = {};
                Object.keys(bounded).slice(-6).forEach((k) => {
                    mini[k] = bounded[k];
                });
                try {
                    localStorage.setItem('hscraft_slot_overrides_v1', JSON.stringify(mini));
                } catch {}
            }
        } catch {}
    }, [productSlotOverrides]);

    const setGlobalCustomPhoto = (dataUrl: string | null) => {
        setCustomPhoto(dataUrl);
        setCustomPhotos(dataUrl ? [dataUrl] : []);
        setPhotoZoom(1);
        setPhotoPan({ x: 0, y: 0 });
    };

    const setGlobalCustomPhotos = (dataUrls: string[]) => {
        const cleaned = dataUrls.filter(Boolean).slice(0, 12);
        setCustomPhotos(cleaned);
        setCustomPhoto(cleaned[0] || null);
        setPhotoZoom(1);
        setPhotoPan({ x: 0, y: 0 });
    };

    const uploadGlobalPhotoFile = async (file: File) => {
        const compressed = await compressImageToDataUrl(file);
        // Global storefront "Upload Photo Once -> Apply to All" applies everywhere across all frames & grids
        setProductSlotOverrides({});
        setGlobalCustomPhoto(compressed);
    };

    const uploadGlobalPhotoFiles = async (files: File[]) => {
        const picked = files.slice(0, 10);
        if (!picked.length) return;
        const compressedList = await Promise.all(
            picked.map((f) => compressImageToDataUrl(f, 640, 0.78))
        );
        setProductSlotOverrides({});
        setGlobalCustomPhotos(compressedList);
    };

    const resetPhotoTransform = () => {
        setPhotoZoom(1);
        setPhotoPan({ x: 0, y: 0 });
    };

    const setProductSlotOverride = (
        productId: string,
        slotIdx: number,
        entry: SlotOverrideEntry | null
    ) => {
        if (!productId || slotIdx < 0) return;
        setProductSlotOverrides((prev) => {
            const currentProd = { ...(prev[productId] || {}) };
            if (entry && (entry.src || entry.empty)) {
                currentProd[slotIdx] = entry;
            } else {
                delete currentProd[slotIdx];
            }
            const next = { ...prev };
            if (Object.keys(currentProd).length === 0) {
                delete next[productId];
            } else {
                // Re-insert key at end for simple LRU trimming
                delete next[productId];
                next[productId] = currentProd;
            }
            return next;
        });
    };

    const setProductAllSlotOverrides = (
        productId: string,
        entries: Record<number, SlotOverrideEntry>
    ) => {
        if (!productId) return;
        setProductSlotOverrides((prev) => {
            const cleaned: Record<number, SlotOverrideEntry> = {};
            Object.entries(entries).forEach(([k, v]) => {
                if (v && (v.src || v.empty)) cleaned[Number(k)] = v;
            });
            const next = { ...prev };
            if (Object.keys(cleaned).length === 0) {
                delete next[productId];
            } else {
                delete next[productId];
                next[productId] = cleaned;
            }
            return next;
        });
    };

    const clearProductSlotOverrides = (productId: string) => {
        if (!productId) return;
        setProductSlotOverrides((prev) => {
            if (!prev[productId]) return prev;
            const next = { ...prev };
            delete next[productId];
            return next;
        });
    };

    const resolveProductSlotPhotos = (productId: string, slotCount = 1): string[] => {
        const masterPool =
            customPhotos.length > 0 ? customPhotos.filter(Boolean) : customPhoto ? [customPhoto] : [];
        const ov = productSlotOverrides[productId];
        if (!ov || Object.keys(ov).length === 0) return masterPool;
        const maxOvIdx = Object.keys(ov).reduce((m, k) => Math.max(m, Number(k) || 0), 0);
        const total = Math.max(slotCount, masterPool.length, maxOvIdx + 1);
        const out: string[] = [];
        for (let i = 0; i < total; i++) {
            if (ov[i]?.src) {
                out.push(ov[i].src);
            } else if (ov[i]?.empty) {
                out.push('');
            } else if (masterPool.length > 0) {
                out.push(masterPool[i % masterPool.length]);
            } else {
                out.push('');
            }
        }
        return out;
    };

    const addCoins = (amount: number, description: string) => {
        if (amount <= 0) return;
        setCoins(prev => prev + amount);
        const newTx: CoinTransaction = {
            id: `tx-${Date.now()}`,
            type: 'earned',
            amount,
            description,
            date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
        };
        setCoinTransactions(prev => [newTx, ...prev]);
    };

    const sendCoins = (recipient: string, recipientName: string, amount: number, note?: string): boolean => {
        if (amount <= 0 || coins < amount) return false;
        sounds.playPop(520);
        setCoins(prev => prev - amount);
        const newTx: CoinTransaction = {
            id: `tx-${Date.now()}`,
            type: 'sent',
            amount,
            description: `Gifted to ${recipientName || recipient}`,
            recipientOrSender: recipient,
            note: note || 'Enjoy this HSCraft Gift Coin balance for your celebration!',
            date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
        };
        setCoinTransactions(prev => [newTx, ...prev]);
        return true;
    };

    const hasClaimedGift = (giftId: string): boolean => {
        if (!giftId || typeof window === 'undefined') return false;
        try {
            const raw = localStorage.getItem('hscraft_claimed_gifts_v1');
            const claimedIds: string[] = raw ? JSON.parse(raw) : [];
            return Array.isArray(claimedIds) && claimedIds.includes(giftId);
        } catch {
            return false;
        }
    };

    const receiveGiftCoins = (giftId: string, amount: number, senderName?: string, note?: string): boolean => {
        if (amount <= 0) return false;
        if (giftId && hasClaimedGift(giftId)) return false;

        if (giftId && typeof window !== 'undefined') {
            try {
                const raw = localStorage.getItem('hscraft_claimed_gifts_v1');
                const claimedIds: string[] = raw ? JSON.parse(raw) : [];
                const nextIds = Array.isArray(claimedIds) ? [...claimedIds, giftId] : [giftId];
                localStorage.setItem('hscraft_claimed_gifts_v1', JSON.stringify(nextIds));
            } catch {
                // ignore storage write errors
            }
        }

        sounds.playChime();
        setCoins(prev => prev + amount);
        const newTx: CoinTransaction = {
            id: `tx-${Date.now()}`,
            type: 'received',
            amount,
            description: senderName ? `Gift received from ${senderName}` : 'Gift Coins Claimed',
            recipientOrSender: senderName || 'Friend',
            note: note || 'Claimed via WhatsApp Coin Gift link. Remaining coins stay in your wallet!',
            date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
        };
        setCoinTransactions(prev => [newTx, ...prev]);
        return true;
    };

    const redeemCoins = (amount: number): boolean => {
        if (amount <= 0 || coins < amount) return false;
        sounds.playPop(480);
        setCoins(prev => prev - amount);
        const newTx: CoinTransaction = {
            id: `tx-${Date.now()}`,
            type: 'redeemed',
            amount,
            description: 'Redeemed on Order Checkout Discount',
            date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
        };
        setCoinTransactions(prev => [newTx, ...prev]);
        return true;
    };

    const addToCart = (product: Omit<CartItem, 'quantity'> & { quantity?: number }) => {
        sounds.playChime();
        // Automatically award 10% cashback in HSCraft Gift Coins as customer shops!
        const earnedReward = Math.max(50, Math.round(product.price * 0.1));
        addCoins(earnedReward, `Earned 10% Cashback on ${product.title}`);

        setCart(prev => {
            const existing = prev.find(item => item.id === product.id && item.variant === product.variant && item.size === product.size);
            if (existing) {
                return prev.map(item =>
                    item === existing
                        ? { ...item, quantity: item.quantity + (product.quantity || 1) }
                        : item
                );
            }
            return [...prev, { ...product, quantity: product.quantity || 1 }];
        });
        setIsOpen(true);
    };

    const removeFromCart = (id: string) => {
        sounds.playPop(320);
        setCart(prev => prev.filter(item => item.id !== id));
    };

    const updateQuantity = (id: string, delta: number) => {
        sounds.playPop(480);
        setCart(prev =>
            prev
                .map(item => {
                    if (item.id === id) {
                        const newQ = item.quantity + delta;
                        return newQ > 0 ? { ...item, quantity: newQ } : null;
                    }
                    return item;
                })
                .filter(Boolean) as CartItem[]
        );
    };

    const clearCart = () => {
        setCart([]);
    };

    const toggleCart = () => {
        sounds.playPop(400);
        setIsOpen(prev => !prev);
    };

    const openCart = () => setIsOpen(true);
    const closeCart = () => setIsOpen(false);

    const openCheckoutModal = () => {
        setIsOpen(false);
        setIsCheckoutModalOpen(true);
    };

    const closeCheckoutModal = () => {
        sounds.playPop(450);
        setIsCheckoutModalOpen(false);
    };

    const toggleWishlist = (id: string) => {
        sounds.playPop(520);
        setWishlist(prev =>
            prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
        );
    };

    const isWishlisted = (id: string) => wishlist.includes(id);

    const toggleAudio = () => {
        const muted = sounds.toggleMute();
        setIsMuted(muted);
    };

    const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const wishlistCount = wishlist.length;

    return (
        <CartContext.Provider
            value={{
                cart,
                wishlist,
                coins,
                coinTransactions,
                isOpen,
                isCheckoutModalOpen,
                isMuted,
                addToCart,
                removeFromCart,
                updateQuantity,
                clearCart,
                toggleCart,
                openCart,
                closeCart,
                openCheckoutModal,
                closeCheckoutModal,
                toggleWishlist,
                isWishlisted,
                toggleAudio,
                addCoins,
                sendCoins,
                receiveGiftCoins,
                hasClaimedGift,
                redeemCoins,
                totalCount,
                totalPrice,
                wishlistCount,
                customPhoto,
                customPhotos,
                photoZoom,
                photoPan,
                productSlotOverrides,
                setGlobalCustomPhoto,
                setGlobalCustomPhotos,
                uploadGlobalPhotoFile,
                uploadGlobalPhotoFiles,
                setPhotoZoom,
                setPhotoPan,
                resetPhotoTransform,
                setProductSlotOverride,
                setProductAllSlotOverrides,
                clearProductSlotOverrides,
                resolveProductSlotPhotos,
            }}
        >
            {children}
        </CartContext.Provider>
    );
};

export const useCartSafe = () => useContext(CartContext);

export const useCart = () => {
    const context = useContext(CartContext);
    if (!context) {
        throw new Error('useCart must be used within a CartProvider');
    }
    return context;
};
