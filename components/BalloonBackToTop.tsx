'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ArrowUp, Sparkles } from 'lucide-react';
import { sounds } from '@/lib/audio';

interface PetalParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  rotationSpeed: number;
  sway: number;
  swaySpeed: number;
  color: string;
  secondaryColor: string;
  alpha: number;
  type: 'rose' | 'sakura' | 'marigold' | 'jasmine' | 'stardust';
  spiralRadius: number;
  spiralAngle: number;
  spiralSpeed: number;
}

const BOTANICAL_COLORS = [
  { primary: '#e11d48', secondary: '#9f1239' }, // Royal Crimson Rose
  { primary: '#fb7185', secondary: '#f43f5e' }, // Sakura Blossom Pink
  { primary: '#f59e0b', secondary: '#d97706' }, // Auspicious Marigold Gold
  { primary: '#fde047', secondary: '#eab308' }, // 24K Champagne Gold
  { primary: '#f472b6', secondary: '#db2777' }, // Lotus Pink
  { primary: '#ffffff', secondary: '#fef3c7' }, // Pure White Jasmine
  { primary: '#c084fc', secondary: '#7e22ce' }, // Royal Purple Orchid
];

export const BalloonBackToTop: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [isBlooming, setIsBlooming] = useState(false);
  const [isBurstAnimation, setIsBurstAnimation] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const petalsRef = useRef<PetalParticle[]>([]);
  const isSpawningRef = useRef(false);
  const animationFrameRef = useRef<number | null>(null);
  const lastScrollYRef = useRef(0);
  const lotusPosRef = useRef({ x: 0, y: 0 });

  // 1. Monitor scroll to show/hide the floating Royal Lotus
  useEffect(() => {
    const handleScroll = () => {
      const currentY = window.scrollY;
      lastScrollYRef.current = currentY;

      // Show lotus when scrolled past 260px (or forced in test mode via ?lotus=1)
      const forceTest = typeof window !== 'undefined' && (window.location.search.includes('lotus=1') || window.location.search.includes('balloon=1'));
      if (currentY > 260 || forceTest) {
        if (!isBlooming && !isSpawningRef.current) {
          setIsVisible(true);
        }
      } else {
        // When user reaches the top of the page, smoothly stop and reset
        if (currentY <= 15) {
          if (isSpawningRef.current) {
            isSpawningRef.current = false;
          }
          setIsBlooming(false);
          setIsVisible(false);
          setIsBurstAnimation(false);
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isBlooming]);

  // 2. Play Royal Lotus Bell Chime & Blossom Sound via Procedural Web Audio
  const playLotusBloomSound = () => {
    try {
      sounds.playPop(520);
      setTimeout(() => sounds.playPop(780), 90);

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') ctx.resume();

      // Crystalline bell chord (C6, E6, G6)
      const notes = [1046.5, 1318.51, 1567.98];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.05);

        gain.gain.setValueAtTime(0.2, ctx.currentTime + idx * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6 + idx * 0.05);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.05);
        osc.stop(ctx.currentTime + 0.65 + idx * 0.05);
      });
    } catch {}
  };

  // 3. Spawns high-velocity floral petals from the Lotus coordinates
  const spawnPetals = (count: number, originX: number, originY: number) => {
    for (let i = 0; i < count; i++) {
      const typeRand = Math.random();
      const type: PetalParticle['type'] =
        typeRand > 0.65 ? 'rose' : typeRand > 0.45 ? 'sakura' : typeRand > 0.25 ? 'marigold' : typeRand > 0.1 ? 'jasmine' : 'stardust';

      const palette = BOTANICAL_COLORS[Math.floor(Math.random() * BOTANICAL_COLORS.length)];
      const angle = (Math.random() * -Math.PI * 0.85) - 0.1; // upward fountain arch
      const speed = Math.random() * 8 + 4;

      petalsRef.current.push({
        x: originX + (Math.random() - 0.5) * 36,
        y: originY + (Math.random() - 0.5) * 30,
        vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 4,
        vy: Math.sin(angle) * speed - Math.random() * 5,
        size: type === 'stardust' ? Math.random() * 6 + 3 : Math.random() * 14 + 10,
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 8,
        sway: Math.random() * Math.PI * 2,
        swaySpeed: Math.random() * 0.07 + 0.03,
        color: palette.primary,
        secondaryColor: palette.secondary,
        alpha: 1,
        type,
        spiralRadius: Math.random() * 130 + 40,
        spiralAngle: Math.random() * Math.PI * 2,
        spiralSpeed: (Math.random() * 0.05 + 0.02) * (Math.random() > 0.5 ? 1 : -1),
      });
    }
  };

  // 4. Botanical Petal Drawing on Canvas
  const drawPetal = (ctx: CanvasRenderingContext2D, p: PetalParticle) => {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate((p.rotation * Math.PI) / 180);
    ctx.globalAlpha = Math.max(0, p.alpha);

    if (p.type === 'rose') {
      // Curved Velvet Rose Petal
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.bezierCurveTo(p.size * 0.9, -p.size * 0.4, p.size * 0.8, p.size * 0.7, 0, p.size);
      ctx.bezierCurveTo(-p.size * 0.8, p.size * 0.7, -p.size * 0.9, -p.size * 0.4, 0, -p.size);
      const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, p.size);
      grad.addColorStop(0, p.color);
      grad.addColorStop(1, p.secondaryColor);
      ctx.fillStyle = grad;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 6;
      ctx.fill();

      // Golden Edge Rim
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.45)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    } else if (p.type === 'sakura') {
      // Notched Cherry Blossom Petal
      ctx.beginPath();
      ctx.moveTo(0, p.size);
      ctx.bezierCurveTo(p.size * 0.7, p.size * 0.5, p.size * 0.8, -p.size * 0.4, p.size * 0.35, -p.size);
      ctx.lineTo(0, -p.size * 0.7); // Center notch
      ctx.lineTo(-p.size * 0.35, -p.size);
      ctx.bezierCurveTo(-p.size * 0.8, -p.size * 0.4, -p.size * 0.7, p.size * 0.5, 0, p.size);
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 4;
      ctx.fill();
    } else if (p.type === 'marigold') {
      // Golden Marigold Fluted Flakes
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 0.5, p.size * 0.9, 0, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.shadowColor = '#d97706';
      ctx.shadowBlur = 5;
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 0.25, p.size * 0.6, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#fef08a';
      ctx.fill();
    } else if (p.type === 'jasmine') {
      // Jasmine Star Blossom
      const count = 5;
      const petalLen = p.size * 0.6;
      for (let i = 0; i < count; i++) {
        const a = (i * 2 * Math.PI) / count;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(0, -petalLen, petalLen * 0.35, petalLen * 0.6, 0, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.2, 0, Math.PI * 2);
      ctx.fillStyle = '#fde047';
      ctx.shadowColor = '#eab308';
      ctx.shadowBlur = 6;
      ctx.fill();
    } else {
      // Sparkling Stardust Star
      const r = p.size;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(0, 0, r, 0);
      ctx.quadraticCurveTo(0, 0, 0, r);
      ctx.quadraticCurveTo(0, 0, -r, 0);
      ctx.quadraticCurveTo(0, 0, 0, -r);
      ctx.fillStyle = '#fef08a';
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 8;
      ctx.fill();
    }

    ctx.restore();
  };

  // 5. Canvas Animation Loop (Runs during ascent to top)
  const startCanvasLoop = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const currentScrollY = window.scrollY;

      // CONTINUOUS FLOWER FOUNTAIN:
      // While page has NOT yet reached the top (scrollY > 15), keep continuously erupting fresh petals!
      if (isSpawningRef.current && currentScrollY > 15) {
        spawnPetals(5, lotusPosRef.current.x, lotusPosRef.current.y);
      } else if (currentScrollY <= 15) {
        isSpawningRef.current = false;
      }

      // Update and draw each petal
      for (let i = petalsRef.current.length - 1; i >= 0; i--) {
        const p = petalsRef.current[i];

        // 3D Vortex Whirlwind Physics
        p.spiralAngle += p.spiralSpeed;
        p.sway += p.swaySpeed;

        const spiralX = Math.cos(p.spiralAngle) * (p.spiralRadius * 0.035);
        p.x += p.vx + Math.sin(p.sway) * 2.4 + spiralX;
        p.y += p.vy;
        p.rotation += p.rotationSpeed;

        p.vy *= 0.982;
        p.vx *= 0.985;

        if (p.y < 90 || !isSpawningRef.current) {
          p.alpha -= 0.016;
        }

        drawPetal(ctx, p);

        if (p.alpha <= 0 || p.y < -120 || p.x < -100 || p.x > canvas.width + 100) {
          petalsRef.current.splice(i, 1);
        }
      }

      if (petalsRef.current.length > 0 || isSpawningRef.current) {
        animationFrameRef.current = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        animationFrameRef.current = null;
        setIsBlooming(false);
        setIsBurstAnimation(false);
      }
    };

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    animationFrameRef.current = requestAnimationFrame(render);
  };

  // 6. Handle Click: Bloom the Lotus -> Launch Flower Vortex -> Fly to Top
  const handleLotusClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isBlooming) return;

    const rect = e.currentTarget.getBoundingClientRect();
    lotusPosRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };

    // 1. Play Bell Chime
    playLotusBloomSound();

    // 2. Blooming state
    setIsBurstAnimation(true);
    setIsBlooming(true);
    setShowTooltip(false);

    // 3. Flower vortex eruption
    isSpawningRef.current = true;
    startCanvasLoop();

    // Initial blossoming burst of 45 petals
    spawnPetals(45, lotusPosRef.current.x, lotusPosRef.current.y);

    // 4. Smooth, swift flight to top
    // Release any active scroll lock from Sandook or other sections
    if (typeof (window as any).__unlockSandookScroll === 'function') {
      try {
        (window as any).__unlockSandookScroll();
      } catch {}
    }
    if ((window as any).__sandookLockHandlers) {
      try {
        const handlers = (window as any).__sandookLockHandlers;
        window.removeEventListener('wheel', handlers.preventScroll, { capture: true } as any);
        window.removeEventListener('touchmove', handlers.preventScroll, { capture: true } as any);
        window.removeEventListener('keydown', handlers.preventKeyScroll, { capture: true } as any);
        delete (window as any).__sandookLockHandlers;
      } catch {}
    }

    const lenis = (window as any).__lenis;
    if (lenis) {
      try {
        // Ensure Lenis is not in a stopped or locked state
        lenis.start();
        lenis.scrollTo(0, {
          duration: 1.1,
          immediate: false,
          force: true,
          lock: true,
        });
      } catch {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Safety fallback: Guarantee arrival at absolute top (scrollY = 0)
    const startTime = performance.now();
    const flightInterval = setInterval(() => {
      const elapsed = performance.now() - startTime;
      if (elapsed >= 1400) {
        clearInterval(flightInterval);
        if (window.scrollY > 0) {
          if ((window as any).__lenis) {
            (window as any).__lenis.scrollTo(0, { immediate: true });
          }
          window.scrollTo(0, 0);
        }
      } else if (window.scrollY === 0) {
        clearInterval(flightInterval);
      }
    }, 80);

    // Safety timeout: 4s
    setTimeout(() => {
      isSpawningRef.current = false;
    }, 4000);
  };

  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  return (
    <>
      {/* FULLSCREEN FLOWER PETAL VORTEX CANVAS */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'fixed',
          inset: 0,
          width: '100vw',
          height: '100vh',
          pointerEvents: 'none',
          zIndex: 99998,
        }}
      />

      {/* FLOATING 3D ROYAL LOTUS BLOSSOM ("SHAHI KAMAL") */}
      {isVisible && (
        <div
          className="royal-lotus-back-to-top-wrapper"
          style={{
            position: 'fixed',
            bottom: '26px',
            right: '26px',
            zIndex: 99999,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            cursor: 'pointer',
            userSelect: 'none',
          }}
          onMouseEnter={() => setShowTooltip(true)}
          onMouseLeave={() => setShowTooltip(false)}
        >
          {/* Tooltip Pill */}
          {showTooltip && !isBlooming && (
            <div
              className="lotus-tooltip-bubble"
              style={{
                position: 'absolute',
                top: '-44px',
                background: 'rgba(28, 25, 23, 0.94)',
                backdropFilter: 'blur(12px)',
                color: '#ffffff',
                fontSize: '11px',
                fontWeight: 700,
                padding: '5px 15px',
                borderRadius: '999px',
                whiteSpace: 'nowrap',
                boxShadow: '0 6px 20px rgba(0, 0, 0, 0.25)',
                border: '1.5px solid rgba(212, 175, 55, 0.6)',
                animation: 'balloonTooltipFade 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Sparkles style={{ width: 13, height: 13, color: '#fde047' }} />
              <span>Touch the Magic Lotus to Fly Up!</span>
            </div>
          )}

          {/* THE 3D ROYAL LOTUS FLOWER BUTTON */}
          {!isBlooming ? (
            <button
              onClick={handleLotusClick}
              aria-label="Back to Top"
              className="royal-lotus-button-trigger"
              style={{
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '68px',
                height: '68px',
                animation: 'royalLotusFloat 3.2s ease-in-out infinite alternate',
                outline: 'none',
              }}
            >
              {/* Golden Ambient Halo & Aura */}
              <div
                style={{
                  position: 'absolute',
                  inset: '-12px',
                  borderRadius: '50%',
                  background: 'radial-gradient(circle, rgba(212, 175, 55, 0.45) 0%, rgba(244, 63, 94, 0.2) 45%, transparent 70%)',
                  filter: 'blur(10px)',
                  pointerEvents: 'none',
                  zIndex: 0,
                }}
              />

              {/* TIER 1: OUTER 24K GOLD SEPALS (8 Petals radiating) */}
              <div
                className="lotus-outer-ring"
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'transform 0.3s ease',
                }}
              >
                {[...Array(8)].map((_, i) => {
                  const angle = (i * 360) / 8;
                  return (
                    <div
                      key={`outer-${i}`}
                      style={{
                        position: 'absolute',
                        width: '18px',
                        height: '32px',
                        borderRadius: '50% 50% 30% 30% / 70% 70% 30% 30%',
                        background: 'linear-gradient(180deg, #fef08a 0%, #d4af37 55%, #78350f 100%)',
                        boxShadow: '0 3px 8px rgba(0, 0, 0, 0.25), inset 0 1px 2px rgba(255, 255, 255, 0.7)',
                        border: '0.8px solid rgba(254, 240, 138, 0.8)',
                        transform: `rotate(${angle}deg) translateY(-18px)`,
                        transformOrigin: 'bottom center',
                      }}
                    />
                  );
                })}
              </div>

              {/* TIER 2: MIDDLE VELVET ROSE & RUBY PETALS (8 Petals offset by 22.5 deg) */}
              <div
                className="lotus-middle-ring"
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'transform 0.3s ease',
                }}
              >
                {[...Array(8)].map((_, i) => {
                  const angle = (i * 360) / 8 + 22.5;
                  return (
                    <div
                      key={`mid-${i}`}
                      style={{
                        position: 'absolute',
                        width: '16px',
                        height: '28px',
                        borderRadius: '50% 50% 30% 30% / 65% 65% 35% 35%',
                        background: 'linear-gradient(180deg, #fbcfe8 0%, #e11d48 60%, #9f1239 100%)',
                        boxShadow: '0 3px 6px rgba(159, 18, 57, 0.35), inset 0 1px 2px rgba(255, 255, 255, 0.5)',
                        border: '0.6px solid rgba(254, 205, 211, 0.6)',
                        transform: `rotate(${angle}deg) translateY(-14px)`,
                        transformOrigin: 'bottom center',
                      }}
                    />
                  );
                })}
              </div>

              {/* TIER 3: INNER GOLDEN COROLLA (6 Delicate Petals) */}
              <div
                className="lotus-inner-ring"
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'transform 0.3s ease',
                }}
              >
                {[...Array(6)].map((_, i) => {
                  const angle = (i * 360) / 6;
                  return (
                    <div
                      key={`inner-${i}`}
                      style={{
                        position: 'absolute',
                        width: '13px',
                        height: '22px',
                        borderRadius: '50% 50% 30% 30%',
                        background: 'linear-gradient(180deg, #ffffff 0%, #fef08a 40%, #d4af37 100%)',
                        boxShadow: '0 2px 4px rgba(0, 0, 0, 0.2)',
                        transform: `rotate(${angle}deg) translateY(-10px)`,
                        transformOrigin: 'bottom center',
                      }}
                    />
                  );
                })}
              </div>

              {/* CENTER JEWEL CORE: AMBER GOLDEN PEARL WITH "TOP" */}
              <div
                className="lotus-center-pearl"
                style={{
                  position: 'relative',
                  zIndex: 10,
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #1c1917 0%, #292524 100%)',
                  border: '1.8px solid #fde047',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.5), inset 0 2px 3px rgba(255, 255, 255, 0.4), 0 0 14px rgba(212, 175, 55, 0.6)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fef08a',
                }}
              >
                <ArrowUp style={{ width: 14, height: 14, strokeWidth: 3.2 }} />
                <span style={{ fontSize: '7.5px', fontWeight: 900, letterSpacing: 0.8, marginTop: -2 }}>
                  TOP
                </span>
              </div>
            </button>
          ) : (
            // RADIANT LOTUS BLOOM BURST ANIMATION
            isBurstAnimation && (
              <div
                className="lotus-burst-container"
                style={{
                  position: 'relative',
                  width: '72px',
                  height: '72px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {/* Golden Radial Aura Shockwave */}
                <div
                  style={{
                    position: 'absolute',
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    background: 'radial-gradient(circle, #fde047 0%, #f43f5e 50%, transparent 100%)',
                    animation: 'popCoreFlash 0.4s ease-out forwards',
                  }}
                />

                {/* 12 Radiant Petals Opening & Launching radially */}
                {[...Array(12)].map((_, i) => {
                  const angle = (i * 360) / 12;
                  const isGold = i % 2 === 0;
                  return (
                    <div
                      key={i}
                      style={{
                        position: 'absolute',
                        width: isGold ? '10px' : '12px',
                        height: isGold ? '18px' : '20px',
                        borderRadius: '50% 50% 30% 30%',
                        background: isGold
                          ? 'linear-gradient(135deg, #fef08a, #d4af37)'
                          : 'linear-gradient(135deg, #fb7185, #e11d48)',
                        boxShadow: isGold ? '0 0 10px #fde047' : '0 0 8px #f43f5e',
                        transform: `rotate(${angle}deg) translateY(-36px)`,
                        animation: 'popShardFly 0.45s cubic-bezier(0.16, 1, 0.3, 1) forwards',
                      }}
                    />
                  );
                })}
              </div>
            )
          )}
        </div>
      )}
    </>
  );
};
