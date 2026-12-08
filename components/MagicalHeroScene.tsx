'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { sounds } from '@/lib/audio';

export const MagicalHeroScene: React.FC = () => {
  const [isHovered, setIsHovered] = useState(false);
  const [clickCount, setClickCount] = useState(0);

  const handleBearClick = () => {
    sounds.playPop(580);
    setClickCount((c) => c + 1);
  };

  const handleTrainClick = () => {
    sounds.playPop(440);
  };

  return (
    <div
      className={`magical-3d-scene-wrap ${isHovered ? 'hovered' : ''}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* 1. Volumetric Golden Ambient Halo & Light Rays */}
      <div className="scene-ambient-glow" />
      <div className="scene-sunburst-rays" />

      {/* 2. Floating Magical Sparkles & Starbursts */}
      <div className="scene-sparkle-star s-star-1">✦</div>
      <div className="scene-sparkle-star s-star-2">★</div>
      <div className="scene-sparkle-star s-star-3">✨</div>
      <div className="scene-sparkle-star s-star-4">✦</div>
      <div className="scene-sparkle-star s-star-5">⭐</div>
      <div className="scene-sparkle-star s-star-6">✨</div>

      {/* 3. Open Luxury 3D Pink Gift Box with Glow & Ribbon */}
      <div className="scene-giftbox-assembly">
        {/* Tilted Open Box Lid behind with Gold Ribbon */}
        <div className="giftbox-tilted-lid">
          <div className="lid-surface">
            <div className="lid-gold-ribbon-h" />
            <div className="lid-gold-ribbon-v" />
            <div className="lid-ribbon-bow">
              <span className="bow-loop left" />
              <span className="bow-loop right" />
              <span className="bow-center" />
            </div>
          </div>
        </div>

        {/* Box Interior Golden Radiance */}
        <div className="giftbox-interior-glow" />

        {/* ============================================================== */}
        {/* 4. ADORABLE 3D PLUSH TEDDY BEAR (Sitting Joyfully in the Box)   */}
        {/* ============================================================== */}
        <div
          className="scene-plush-bear"
          onClick={handleBearClick}
          title="Click the cute teddy bear!"
        >
          {/* Bear Ears */}
          <div className="bear-ear ear-left">
            <div className="ear-inner-pad" />
          </div>
          <div className="bear-ear ear-right">
            <div className="ear-inner-pad" />
          </div>

          {/* Bear Head */}
          <div className="bear-head">
            {/* Sparkly Eyes */}
            <div className="bear-eye eye-left">
              <span className="glint" />
            </div>
            <div className="bear-eye eye-right">
              <span className="glint" />
            </div>

            {/* Snout & Nose */}
            <div className="bear-snout">
              <div className="bear-nose" />
              <div className="bear-mouth" />
            </div>

            {/* Rosy Cheeks */}
            <div className="bear-blush blush-left" />
            <div className="bear-blush blush-right" />
          </div>

          {/* Red Satin Bowtie */}
          <div className="bear-bowtie">
            <div className="bowtie-wing left" />
            <div className="bowtie-knot" />
            <div className="bowtie-wing right" />
          </div>

          {/* Bear Paws Resting Over Box Rim */}
          <div className="bear-paw paw-left">
            <div className="paw-pad" />
          </div>
          <div className="bear-paw paw-right">
            <div className="paw-pad" />
          </div>
        </div>

        {/* Front Wall of the Gift Box */}
        <div className="giftbox-front-body">
          <div className="box-gold-ribbon-stripe" />
        </div>
      </div>

      {/* ================================================================ */}
      {/* 5. WRAPPED COMPANION GIFT BOXES (Front Left)                     */}
      {/* ================================================================ */}
      <div className="scene-wrapped-boxes">
        {/* Red Box with Gold Ribbon */}
        <div className="small-giftbox box-red">
          <div className="s-ribbon-h" />
          <div className="s-ribbon-v" />
          <div className="s-bow" />
        </div>

        {/* Golden Yellow Box with Red Ribbon */}
        <div className="small-giftbox box-yellow">
          <div className="y-ribbon-h" />
          <div className="y-ribbon-v" />
          <div className="y-bow" />
        </div>
      </div>

      {/* ================================================================ */}
      {/* 6. MINIATURE 3D TOY STEAM TRAIN (Front Center)                   */}
      {/* ================================================================ */}
      <div
        className="scene-mini-train"
        onClick={handleTrainClick}
        title="Royal Rail Express Locomotive"
      >
        {/* Animated Puffy Steam Clouds */}
        <div className="train-steam-funnel">
          <span className="steam-puff p1" />
          <span className="steam-puff p2" />
          <span className="steam-puff p3" />
        </div>

        {/* Locomotive Body */}
        <div className="train-locomotive">
          <div className="train-chimney" />
          <div className="train-dome" />
          <div className="train-boiler">
            <div className="boiler-stripe" />
          </div>
          <div className="train-cab">
            <div className="cab-window" />
          </div>
          <div className="train-headlight" />
          <div className="train-chassis">
            <div className="train-wheel w1" />
            <div className="train-wheel w2" />
            <div className="train-wheel w3" />
          </div>
        </div>
      </div>

      {/* ================================================================ */}
      {/* 7. HANDCRAFTED WOODEN PHOTO FRAME (Right Side)                   */}
      {/* ================================================================ */}
      <Link
        href="/product/frame-scandi-oak"
        className="scene-photo-frame-wrap"
        title="Inspect Handcrafted Photo Frame"
        onClick={() => sounds.playPop(520)}
      >
        <div className="wooden-frame-moulding">
          <div className="frame-bevel-mat">
            <div className="frame-photo-window">
              <img
                src="/assets/products/couple-portrait.jpg"
                alt="Framed Family Sunset Memory"
                className="frame-real-photo"
              />
              <div className="frame-glass-sheen" />
            </div>
          </div>
        </div>
        {/* Ground shadow */}
        <div className="frame-tabletop-shadow" />
      </Link>

      {/* ================================================================ */}
      {/* 8. STANDING FOLDED GREETING CARD (Back Right)                    */}
      {/* ================================================================ */}
      <div className="scene-standing-greeting-card">
        <div className="card-paper-face">
          <div className="card-heart-sticker">❤️</div>
          <div className="card-handwritten-text">
            <span>Gifts, Toys,</span>
            <span>Frames & More...</span>
          </div>
        </div>
      </div>
    </div>
  );
};
