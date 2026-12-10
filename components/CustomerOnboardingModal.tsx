'use client';

import React, { useEffect, useState } from 'react';
import { Check, MapPin, Phone, Sparkles, User, X } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { sounds } from '@/lib/audio';
import {
  loadCustomerProfile,
  normalizePhone10,
  OPEN_ONBOARDING_EVENT,
  saveCustomerProfileAndSync,
} from '@/lib/customer-profile';

const DISMISS_SESSION_KEY = 'hscraft_onboarding_dismissed';

export const CustomerOnboardingModal: React.FC = () => {
  const { coins } = useCart();

  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [hasExistingProfile, setHasExistingProfile] = useState(false);

  useEffect(() => {
    const existing = loadCustomerProfile();
    if (existing) {
      setName(existing.name);
      setPhone(normalizePhone10(existing.phone));
      setCity(existing.city === 'India' ? '' : existing.city);
      setHasExistingProfile(true);
    } else {
      const dismissed =
        typeof sessionStorage !== 'undefined' &&
        sessionStorage.getItem(DISMISS_SESSION_KEY) === '1';
      if (!dismissed) {
        const timer = setTimeout(() => setIsOpen(true), 350);
        return () => clearTimeout(timer);
      }
    }
  }, []);

  useEffect(() => {
    const handleOpen = () => {
      const existing = loadCustomerProfile();
      if (existing) {
        setName(existing.name);
        setPhone(normalizePhone10(existing.phone));
        setCity(existing.city === 'India' ? '' : existing.city);
        setHasExistingProfile(true);
      }
      setErrorMsg('');
      setIsOpen(true);
    };
    window.addEventListener(OPEN_ONBOARDING_EVENT, handleOpen);
    return () => window.removeEventListener(OPEN_ONBOARDING_EVENT, handleOpen);
  }, []);

  const handleClose = () => {
    try {
      sessionStorage.setItem(DISMISS_SESSION_KEY, '1');
    } catch {}
    setIsOpen(false);
    setErrorMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanName = name.trim();
    const digits10 = normalizePhone10(phone);

    if (cleanName.length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (digits10.length !== 10) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      return;
    }

    setSaving(true);
    try {
      await saveCustomerProfileAndSync(
        {
          name: cleanName,
          phone: digits10,
          city: city.trim(),
        },
        coins
      );
      setHasExistingProfile(true);
      sounds.playChime();
      setIsOpen(false);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-onboarding-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1300,
        background: 'rgba(15, 23, 42, 0.42)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '420px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          background: '#ffffff',
          borderRadius: '22px',
          border: '1px solid #ede9fe',
          boxShadow: '0 24px 60px rgba(30, 27, 75, 0.18)',
          overflow: 'hidden',
        }}
      >
        {/* Clean Light Header */}
        <div
          style={{
            background: 'linear-gradient(135deg, #faf7ff 0%, #fffcf5 100%)',
            borderBottom: '1px solid #ede9fe',
            padding: '20px 22px 16px',
            position: 'relative',
          }}
        >
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close popup"
            style={{
              position: 'absolute',
              top: '14px',
              right: '14px',
              width: '30px',
              height: '30px',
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
            <X size={15} />
          </button>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: '#f3e8ff',
              border: '1px solid #e9d5ff',
              padding: '4px 10px',
              borderRadius: '999px',
              fontSize: '11px',
              fontWeight: 700,
              color: '#6d28d9',
              marginBottom: '8px',
            }}
          >
            <Sparkles size={12} />
            HSCraft Customer Profile
          </div>

          <h2
            id="customer-onboarding-title"
            style={{
              margin: 0,
              paddingRight: '32px',
              fontSize: '19px',
              fontWeight: 800,
              color: '#1e1b4b',
            }}
          >
            {hasExistingProfile ? 'Update Your Profile' : 'Welcome to HSCraft'}
          </h2>
          <p
            style={{
              margin: '5px 0 0',
              fontSize: '12.5px',
              color: '#64748b',
              lineHeight: 1.45,
            }}
          >
            Enter your name and mobile number to personalize your orders and wallet.
          </p>
        </div>

        {/* Form Body */}
        <div style={{ padding: '20px 22px 22px', overflowY: 'auto' }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label
                htmlFor="onboarding-name"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12px',
                  fontWeight: 700,
                  color: '#374151',
                  marginBottom: '6px',
                }}
              >
                <User size={13} color="#7c3aed" />
                <span>Full Name *</span>
              </label>
              <input
                id="onboarding-name"
                type="text"
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoFocus
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '11px',
                  border: '1px solid #d1d5db',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  color: '#111827',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div>
              <label
                htmlFor="onboarding-phone"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12px',
                  fontWeight: 700,
                  color: '#374151',
                  marginBottom: '6px',
                }}
              >
                <Phone size={13} color="#7c3aed" />
                <span>Mobile Number *</span>
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    padding: '10px 11px',
                    borderRadius: '11px',
                    background: '#f8fafc',
                    border: '1px solid #d1d5db',
                    fontSize: '13.5px',
                    fontWeight: 700,
                    color: '#475569',
                    flexShrink: 0,
                  }}
                >
                  +91
                </span>
                <input
                  id="onboarding-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={12}
                  placeholder="10-digit mobile number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/[^\d\s]/g, ''))}
                  required
                  style={{
                    flex: 1,
                    minWidth: 0,
                    padding: '10px 12px',
                    borderRadius: '11px',
                    border: '1px solid #d1d5db',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    color: '#111827',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="onboarding-city"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12px',
                  fontWeight: 700,
                  color: '#374151',
                  marginBottom: '6px',
                }}
              >
                <MapPin size={13} color="#b45309" />
                <span>City (Optional)</span>
              </label>
              <input
                id="onboarding-city"
                type="text"
                placeholder="e.g. Delhi, Mumbai, Bengaluru"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '11px',
                  border: '1px solid #d1d5db',
                  fontSize: '13px',
                  color: '#111827',
                  outline: 'none',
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
              disabled={saving}
              style={{
                width: '100%',
                border: saving ? '1px solid #e5e7eb' : '1px solid #ddd6fe',
                borderRadius: '12px',
                padding: '12px 16px',
                marginTop: '2px',
                background: saving
                  ? '#f3f4f6'
                  : 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)',
                color: saving ? '#9ca3af' : '#5b21b6',
                fontSize: '13.5px',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                cursor: saving ? 'not-allowed' : 'pointer',
                boxShadow: saving ? 'none' : '0 4px 12px rgba(109, 40, 217, 0.1)',
              }}
            >
              <Check size={16} />
              <span>{saving ? 'Saving Profile...' : 'Save Profile & Continue'}</span>
            </button>

            <button
              type="button"
              onClick={handleClose}
              style={{
                border: 'none',
                background: 'transparent',
                color: '#64748b',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                padding: '2px 0',
              }}
            >
              {hasExistingProfile ? 'Cancel' : 'Skip for now'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
