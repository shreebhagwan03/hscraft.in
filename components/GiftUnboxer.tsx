'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { sounds } from '@/lib/audio';

const fireConfetti = async (opts: any) => {
  if (typeof window === 'undefined') return;
  try {
    const confettiModule = await import('canvas-confetti');
    const confettiFn = (confettiModule as any).default || confettiModule;
    confettiFn(opts);
  } catch {}
};
import { useCart } from '@/context/CartContext';
import { Sparkles, Gift, RotateCcw, ShoppingBag, Eye } from 'lucide-react';

export const GiftUnboxer: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [currentTheme, setCurrentTheme] = useState<'ruby' | 'emerald' | 'sapphire' | 'obsidian'>('ruby');
  const { addToCart } = useCart();

  const sceneRef = useRef<THREE.Scene | null>(null);
  const boxGroupRef = useRef<THREE.Group | null>(null);
  const lidGroupRef = useRef<THREE.Group | null>(null);
  const prizeGroupRef = useRef<THREE.Group | null>(null);
  const boxMeshRef = useRef<THREE.Mesh | null>(null);
  const lidMeshRef = useRef<THREE.Mesh | null>(null);

  const themeColors = {
    ruby: { name: 'Ruby Velvet', box: 0x881337, ribbon: 0xd4af37, bg: '#881337' },
    emerald: { name: 'Royal Emerald', box: 0x064e3b, ribbon: 0xd4af37, bg: '#064e3b' },
    sapphire: { name: 'Sapphire Cosmos', box: 0x1e3a8a, ribbon: 0xf1f5f9, bg: '#1e3a8a' },
    obsidian: { name: 'Obsidian Noir', box: 0x18181b, ribbon: 0xd4af37, bg: '#18181b' },
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 650;
    const height = container.clientHeight || 580;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 50);
    camera.position.set(0, 2.5, 7.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 4;
    controls.maxDistance = 12;

    // Lights
    const ambient = new THREE.AmbientLight(0xffffff, 2.0);
    scene.add(ambient);

    const spot = new THREE.SpotLight(0xfff3e0, 3.5);
    spot.position.set(5, 9, 6);
    spot.angle = Math.PI / 4;
    spot.penumbra = 0.5;
    scene.add(spot);

    const goldGlow = new THREE.PointLight(0xd4af37, 2.5, 10);
    goldGlow.position.set(-3, 2, 2);
    scene.add(goldGlow);

    const softFill = new THREE.DirectionalLight(0xe0f2fe, 1.2);
    softFill.position.set(3, -2, -2);
    scene.add(softFill);

    // Build Gift Box
    const boxGroup = new THREE.Group();
    boxGroupRef.current = boxGroup;

    const boxSize = 2.4;
    const boxHeight = 2.0;

    const boxMat = new THREE.MeshStandardMaterial({
      color: themeColors[currentTheme].box,
      roughness: 0.35,
      metalness: 0.1,
    });

    const ribbonMat = new THREE.MeshStandardMaterial({
      color: themeColors[currentTheme].ribbon,
      metalness: 0.92,
      roughness: 0.18,
    });

    const baseGeo = new THREE.BoxGeometry(boxSize, boxHeight, boxSize);
    const baseMesh = new THREE.Mesh(baseGeo, boxMat);
    baseMesh.position.y = -boxHeight / 2;
    boxMeshRef.current = baseMesh;
    boxGroup.add(baseMesh);

    // Bottom Ribbons
    const ribBottomX = new THREE.Mesh(new THREE.BoxGeometry(boxSize + 0.03, boxHeight, 0.4), ribbonMat);
    ribBottomX.position.y = -boxHeight / 2;
    boxGroup.add(ribBottomX);

    const ribBottomZ = new THREE.Mesh(new THREE.BoxGeometry(0.4, boxHeight, boxSize + 0.03), ribbonMat);
    ribBottomZ.position.y = -boxHeight / 2;
    boxGroup.add(ribBottomZ);

    // Separable Lid Group
    const lidGroup = new THREE.Group();
    lidGroupRef.current = lidGroup;
    const lidThickness = 0.45;
    const lidGeo = new THREE.BoxGeometry(boxSize + 0.1, lidThickness, boxSize + 0.1);
    const lidMesh = new THREE.Mesh(lidGeo, boxMat);
    lidMesh.position.y = lidThickness / 2;
    lidMeshRef.current = lidMesh;
    lidGroup.add(lidMesh);

    // Lid Ribbon Cross
    const ribTopX = new THREE.Mesh(new THREE.BoxGeometry(boxSize + 0.12, lidThickness + 0.02, 0.4), ribbonMat);
    ribTopX.position.y = lidThickness / 2;
    lidGroup.add(ribTopX);

    const ribTopZ = new THREE.Mesh(new THREE.BoxGeometry(0.4, lidThickness + 0.02, boxSize + 0.12), ribbonMat);
    ribTopZ.position.y = lidThickness / 2;
    lidGroup.add(ribTopZ);

    // Luxury Bow Ribbon Loops
    const bowGroup = new THREE.Group();
    const loop1 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.1, 16, 32), ribbonMat);
    loop1.rotation.y = Math.PI / 4;
    loop1.position.set(0.18, lidThickness + 0.28, 0.18);
    bowGroup.add(loop1);

    const loop2 = loop1.clone();
    loop2.rotation.y = -Math.PI / 4;
    loop2.position.set(-0.18, lidThickness + 0.28, -0.18);
    bowGroup.add(loop2);

    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), ribbonMat);
    knot.position.set(0, lidThickness + 0.26, 0);
    bowGroup.add(knot);

    lidGroup.add(bowGroup);
    boxGroup.add(lidGroup);
    boxGroup.position.y = -0.4;
    scene.add(boxGroup);

    // Surprise Keepsake Prize (Hidden inside box)
    const prizeGroup = new THREE.Group();
    prizeGroupRef.current = prizeGroup;

    // Faceted Diamond Gemstone
    const crystalGeo = new THREE.OctahedronGeometry(0.9, 0);
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: 0xfef08a,
      emissive: 0xd4af37,
      emissiveIntensity: 0.35,
      roughness: 0.08,
      metalness: 0.45,
      transmission: 0.88,
      thickness: 1.2,
      reflectivity: 0.96,
    });
    const crystalMesh = new THREE.Mesh(crystalGeo, crystalMat);
    prizeGroup.add(crystalMesh);

    // Core light beam
    const coreGeo = new THREE.SphereGeometry(0.38, 32, 32);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    prizeGroup.add(new THREE.Mesh(coreGeo, coreMat));

    // Floating Halo Rings
    const ringGeo = new THREE.TorusGeometry(1.4, 0.02, 16, 64);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xd4af37, transparent: true, opacity: 0.6 });
    const ringMesh1 = new THREE.Mesh(ringGeo, ringMat);
    ringMesh1.rotation.x = Math.PI / 3;
    prizeGroup.add(ringMesh1);

    const ringMesh2 = new THREE.Mesh(ringGeo, ringMat);
    ringMesh2.rotation.y = Math.PI / 3;
    prizeGroup.add(ringMesh2);

    prizeGroup.position.y = -0.8;
    prizeGroup.scale.set(0.01, 0.01, 0.01);
    prizeGroup.visible = false;
    scene.add(prizeGroup);

    // Resize
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 650;
      const h = container.clientHeight || 580;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Animation Loop
    const clock = new THREE.Clock();
    let animId: number;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      controls.update();

      if (prizeGroup.visible) {
        prizeGroup.rotation.y = elapsed * 0.8;
        ringMesh1.rotation.z = elapsed * 0.6;
        ringMesh2.rotation.x = elapsed * 0.4;
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, []);

  // Update theme colors
  useEffect(() => {
    if (!boxMeshRef.current || !lidMeshRef.current) return;
    const config = themeColors[currentTheme];
    const newMat = new THREE.MeshStandardMaterial({
      color: config.box,
      roughness: 0.35,
      metalness: 0.1,
    });
    boxMeshRef.current.material = newMat;
    lidMeshRef.current.material = newMat;
  }, [currentTheme]);

  // Unbox / Seal Action
  const handleToggleUnbox = () => {
    if (!isOpen) {
      // Unbox surprise!
      sounds.playChime();
      sounds.playWhoosh();
      setIsOpen(true);

      // Trigger Confetti twin cannons
      fireConfetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#d4af37', '#e5c158', '#fef08a', '#ffffff'],
      });

      // Animate lid flying off
      if (lidGroupRef.current) {
        const lid = lidGroupRef.current;
        let start = performance.now();
        const duration = 800;

        const liftLid = (now: number) => {
          const progress = Math.min((now - start) / duration, 1);
          const ease = 1 - Math.pow(1 - progress, 3);
          lid.position.y = ease * 3.2;
          lid.position.z = -ease * 1.5;
          lid.rotation.x = -ease * 0.8;

          if (progress < 1) requestAnimationFrame(liftLid);
        };
        requestAnimationFrame(liftLid);
      }

      // Animate prize floating out
      if (prizeGroupRef.current) {
        const prize = prizeGroupRef.current;
        prize.visible = true;
        let start = performance.now();
        const duration = 1000;

        const floatPrize = (now: number) => {
          const progress = Math.min((now - start) / duration, 1);
          const ease = 1 - Math.pow(1 - progress, 3);
          prize.position.y = -0.8 + ease * 2.4;
          const s = ease * 1.0;
          prize.scale.set(s, s, s);

          if (progress < 1) requestAnimationFrame(floatPrize);
        };
        requestAnimationFrame(floatPrize);
      }
    } else {
      // Re-wrap Box
      sounds.playPop(380);
      setIsOpen(false);

      if (lidGroupRef.current) {
        const lid = lidGroupRef.current;
        lid.position.set(0, 0, 0);
        lid.rotation.set(0, 0, 0);
      }

      if (prizeGroupRef.current) {
        const prize = prizeGroupRef.current;
        prize.position.y = -0.8;
        prize.scale.set(0.01, 0.01, 0.01);
        prize.visible = false;
      }
    }
  };

  const handleAddGiftToCart = () => {
    addToCart({
      id: `mystery-gift-${currentTheme}`,
      title: 'Celestial Mystery Gift Box',
      category: 'Unboxing Surprises',
      variant: themeColors[currentTheme].name,
      price: 2999,
      image: '/assets/products/rosette-gift-chest.jpg',
    });
  };

  return (
    <section className="atelier-section-luxury">
      <div className="section-header-centered">
        <div className="hero-tag-pill" style={{ margin: '0 auto 12px' }}>
          <Gift className="w-3.5 h-3.5 text-amber-500" />
          <span>Interactive 3D Unboxing</span>
        </div>
        <h2 className="section-title-luxury">Mystery Gift Surprise Experience</h2>
        <p className="section-subtitle-luxury">
          Tap the box or click below to release the untying ribbon, spring the lid, and reveal the floating celestial crystal keepsake.
        </p>
      </div>

      <div className="studio-workspace-grid">
        {/* 3D Box Canvas Viewport */}
        <div className="studio-canvas-card">
          <div ref={containerRef} className="studio-canvas-viewport" />
          <div className="studio-viewport-hud">
            <button className="hud-mini-btn active" onClick={handleToggleUnbox}>
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isOpen ? 'Wrap Box Again' : 'Tap to Unbox Mystery'}</span>
            </button>
          </div>
        </div>

        {/* Configuration Panel */}
        <div className="studio-config-panel">
          <div className="config-group">
            <div className="config-label">
              <Gift className="w-4 h-4 text-amber-500" />
              <span>Velvet Color Theme</span>
            </div>

            <div className="swatch-list-luxury">
              {(Object.keys(themeColors) as (keyof typeof themeColors)[]).map((key) => {
                const item = themeColors[key];
                return (
                  <button
                    key={key}
                    className={`material-pill-btn ${currentTheme === key ? 'active' : ''}`}
                    onClick={() => {
                      sounds.playPop(480);
                      setCurrentTheme(key);
                    }}
                  >
                    <span className="swatch-circle" style={{ backgroundColor: item.bg }} />
                    <span className="swatch-name">{item.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="config-group">
            <button className="btn-luxury-primary full-width" onClick={handleToggleUnbox}>
              <Sparkles className="w-4 h-4" />
              <span>{isOpen ? 'Wrap & Re-seal Gift Box' : 'Unbox Mystery Surprise'}</span>
            </button>
          </div>

          <div className="studio-checkout-box">
            <div className="price-tag-row">
              <div>
                <span className="price-label">Curated Surprise Hamper</span>
                <div className="price-number">₹2,999</div>
              </div>
              <span className="shipping-tag">Includes 3D Faceted Crystal</span>
            </div>

            <button className="btn-luxury-secondary full-width" onClick={handleAddGiftToCart}>
              <ShoppingBag className="w-4 h-4" />
              <span>Add Celestial Gift Box to Cart</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
