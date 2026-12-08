'use client';

import React, { useState } from 'react';
import { FrameStudio } from '@/components/FrameStudio';
import { GiftUnboxer } from '@/components/GiftUnboxer';
import { ToyPlayground } from '@/components/ToyPlayground';
import { sounds } from '@/lib/audio';
import { Sparkles, Frame, Gift, Bot, ShieldCheck } from 'lucide-react';

export default function CustomizerPage() {
  const [activeStudio, setActiveStudio] = useState<'frames' | 'gifts' | 'toys'>('frames');

  const studios = [
    {
      id: 'frames',
      label: 'Photo Frame Atelier',
      icon: Frame,
      desc: '360° Real Photo Upload & PBR Materials',
    },
    {
      id: 'gifts',
      label: 'Mystery Gift Unboxer',
      icon: Gift,
      desc: 'Interactive Ribbon & Crystal Surprise',
    },
    {
      id: 'toys',
      label: 'Mecha Bear Toybox 360°',
      icon: Bot,
      desc: 'Art Collectible & Physics Motions',
    },
  ];

  return (
    <div className="customizer-page-wrapper">
      {/* Studio Selector Header */}
      <div className="customizer-hero-nav">
        <div className="section-header-centered">
          <div className="hero-tag-pill" style={{ margin: '0 auto 12px' }}>
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Interactive 3D WebGL Studio</span>
          </div>
          <h1 className="section-title-luxury">Bespoke 3D Living Atelier</h1>
          <p className="section-subtitle-luxury">
            Switch between our specialized studios to craft personalized floating frames, experience surprise unboxings, or customize designer art toys.
          </p>

          {/* Studio Switcher Buttons */}
          <div className="studio-tabs-row">
            {studios.map((s) => {
              const Icon = s.icon;
              const isActive = activeStudio === s.id;
              return (
                <button
                  key={s.id}
                  className={`studio-tab-btn ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    sounds.playPop(520);
                    setActiveStudio(s.id as any);
                  }}
                >
                  <Icon className="w-4 h-4" />
                  <div className="text-left">
                    <span className="studio-tab-title">{s.label}</span>
                    <span className="studio-tab-desc">{s.desc}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Render Active Studio */}
      <div className="active-studio-container">
        {activeStudio === 'frames' && <FrameStudio />}
        {activeStudio === 'gifts' && <GiftUnboxer />}
        {activeStudio === 'toys' && <ToyPlayground />}
      </div>
    </div>
  );
}
