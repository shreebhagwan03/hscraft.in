'use client';

import React from 'react';
import { Sparkles, Star, Zap, Orbit, Crown } from 'lucide-react';

interface KineticMarqueeProps {
  items?: string[];
  speed?: number;
  reverse?: boolean;
}

export const KineticMarquee: React.FC<KineticMarqueeProps> = ({
  items = [
    'BESPOKE 3D ATELIER',
    'ZERO-GRAVITY PHYSICS',
    '24K BRUSHED GOLD',
    'K9 OPTICAL CRYSTAL',
    'COLLECTOR ART TOYS',
    'AUTHENTIC LIVING MEMORIES',
    'INSURED AIR DELIVERY',
  ],
  speed = 28,
  reverse = false,
}) => {
  const content = [...items, ...items, ...items, ...items];

  return (
    <div
      style={{
        width: '100%',
        overflow: 'hidden',
        padding: '14px 0',
        background: 'linear-gradient(90deg, #1c1917 0%, #292524 50%, #1c1917 100%)',
        borderTop: '1px solid rgba(212, 175, 55, 0.4)',
        borderBottom: '1px solid rgba(212, 175, 55, 0.4)',
        position: 'relative',
        zIndex: 10,
        userSelect: 'none',
      }}
    >
      <div
        style={{
          display: 'flex',
          gap: 36,
          width: 'max-content',
          animation: `${reverse ? 'marqueeSlideReverse' : 'marqueeSlide'} ${speed}s linear infinite`,
        }}
        className="marquee-track"
      >
        {content.map((text, idx) => (
          <div
            key={idx}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 12,
              fontFamily: 'monospace',
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: 2.5,
              textTransform: 'uppercase',
              color: idx % 2 === 0 ? '#fef08a' : '#d4af37',
              whiteSpace: 'nowrap',
            }}
          >
            {idx % 3 === 0 ? (
              <Crown style={{ width: 13, height: 13, color: '#f59e0b' }} />
            ) : idx % 3 === 1 ? (
              <Sparkles style={{ width: 13, height: 13, color: '#38bdf8' }} />
            ) : (
              <Orbit style={{ width: 13, height: 13, color: '#a855f7' }} />
            )}
            <span>{text}</span>
            <span style={{ color: 'rgba(212, 175, 55, 0.4)', marginLeft: 8 }}>✦</span>
          </div>
        ))}
      </div>
    </div>
  );
};
