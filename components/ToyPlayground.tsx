'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { sounds } from '@/lib/audio';
import { useCart } from '@/context/CartContext';
import { Bot, Sparkles, ShoppingBag, RefreshCw, Compass } from 'lucide-react';

export const ToyPlayground: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [currentColor, setCurrentColor] = useState<'porcelain' | 'chrome' | 'gold' | 'obsidian'>('porcelain');
  const { addToCart } = useCart();

  const toyGroupRef = useRef<THREE.Group | null>(null);
  const headGroupRef = useRef<THREE.Group | null>(null);
  const bodyMeshRef = useRef<THREE.Mesh | null>(null);
  const actionStateRef = useRef<'idle' | 'jump' | 'spin' | 'float'>('idle');
  const actionTimerRef = useRef(0);

  const toyMaterials = {
    porcelain: {
      name: 'Porcelain White Lacquer',
      color: 0xffffff,
      metalness: 0.15,
      roughness: 0.12,
      bg: '#ffffff',
    },
    chrome: {
      name: 'Liquid Mirror Chrome',
      color: 0xf1f5f9,
      metalness: 0.98,
      roughness: 0.05,
      bg: '#e2e8f0',
    },
    gold: {
      name: '24K Brushed Gold',
      color: 0xd4af37,
      metalness: 0.92,
      roughness: 0.2,
      bg: '#d4af37',
    },
    obsidian: {
      name: 'Stealth Carbon Noir',
      color: 0x1c1917,
      metalness: 0.85,
      roughness: 0.25,
      bg: '#1c1917',
    },
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 650;
    const height = container.clientHeight || 580;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 50);
    camera.position.set(0, 1.2, 7.5);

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
    controls.minDistance = 3.5;
    controls.maxDistance = 12;

    // Lights
    const ambient = new THREE.AmbientLight(0xffffff, 2.0);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff3e0, 2.8);
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 1.6);
    fillLight.position.set(-5, 2, -4);
    scene.add(fillLight);

    const groundBounce = new THREE.PointLight(0xfef3c7, 1.5, 10);
    groundBounce.position.set(0, -3, 3);
    scene.add(groundBounce);

    // Build Designer Art Toy Figurine
    const toyGroup = new THREE.Group();
    toyGroupRef.current = toyGroup;

    const matConfig = toyMaterials[currentColor];
    const bodyMat = new THREE.MeshStandardMaterial({
      color: matConfig.color,
      roughness: matConfig.roughness,
      metalness: matConfig.metalness,
    });

    const goldAccent = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.92,
      roughness: 0.18,
    });

    // Torso with smooth ergonomic bevels
    const torsoGeo = new THREE.CylinderGeometry(0.75, 0.65, 1.4, 32);
    const torso = new THREE.Mesh(torsoGeo, bodyMat);
    bodyMeshRef.current = torso;
    toyGroup.add(torso);

    // Chest luxury emblem
    const emblemGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.08, 32);
    const emblem = new THREE.Mesh(emblemGeo, goldAccent);
    emblem.rotation.x = Math.PI / 2;
    emblem.position.set(0, 0.2, 0.68);
    toyGroup.add(emblem);

    // Head & Designer Ears
    const headGroup = new THREE.Group();
    headGroupRef.current = headGroup;

    const headGeo = new THREE.SphereGeometry(0.9, 32, 32);
    const head = new THREE.Mesh(headGeo, bodyMat);
    headGroup.add(head);

    // Designer Spherical Ears (Bearbrick Art Aesthetic)
    const earGeo = new THREE.SphereGeometry(0.38, 32, 32);
    const earL = new THREE.Mesh(earGeo, bodyMat);
    earL.position.set(-0.78, 0.72, 0);
    headGroup.add(earL);

    const earR = new THREE.Mesh(earGeo, bodyMat);
    earR.position.set(0.78, 0.72, 0);
    headGroup.add(earR);

    // Luminescent Golden Visor
    const visorGeo = new THREE.BoxGeometry(1.0, 0.28, 0.42);
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.9,
      roughness: 0.1,
    });
    const visor = new THREE.Mesh(visorGeo, visorMat);
    visor.position.set(0, 0.1, 0.8);
    headGroup.add(visor);

    headGroup.position.set(0, 1.35, 0);
    toyGroup.add(headGroup);

    // Limbs
    const armGeo = new THREE.CapsuleGeometry(0.24, 0.7, 16, 16);
    const armL = new THREE.Mesh(armGeo, bodyMat);
    armL.position.set(-0.95, -0.1, 0);
    toyGroup.add(armL);

    const armR = new THREE.Mesh(armGeo, bodyMat);
    armR.position.set(0.95, -0.1, 0);
    toyGroup.add(armR);

    const legGeo = new THREE.CapsuleGeometry(0.28, 0.8, 16, 16);
    const legL = new THREE.Mesh(legGeo, bodyMat);
    legL.position.set(-0.42, -1.2, 0);
    toyGroup.add(legL);

    const legR = new THREE.Mesh(legGeo, bodyMat);
    legR.position.set(0.42, -1.2, 0);
    toyGroup.add(legR);

    // Jetpack Booster
    const jetpack = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.35), goldAccent);
    jetpack.position.set(0, 0.1, -0.65);
    toyGroup.add(jetpack);

    toyGroup.position.y = -0.2;
    scene.add(toyGroup);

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
      const dt = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      controls.update();

      // Action triggers
      if (actionStateRef.current === 'jump') {
        actionTimerRef.current += dt * 4.0;
        const jumpY = Math.sin(actionTimerRef.current * Math.PI) * 1.8;
        toyGroup.position.y = -0.2 + Math.max(0, jumpY);
        if (actionTimerRef.current >= 1.0) {
          actionStateRef.current = 'idle';
          toyGroup.position.y = -0.2;
        }
      } else if (actionStateRef.current === 'spin') {
        actionTimerRef.current += dt * 3.5;
        toyGroup.rotation.y += 0.25;
        if (actionTimerRef.current >= 1.0) {
          actionStateRef.current = 'idle';
          toyGroup.rotation.y = 0;
        }
      } else if (actionStateRef.current === 'float') {
        toyGroup.position.y = -0.2 + Math.sin(elapsed * 2.0) * 0.4;
        toyGroup.rotation.y = elapsed * 0.6;
        toyGroup.rotation.x = Math.sin(elapsed * 1.2) * 0.15;
      } else {
        // Idle breathing
        toyGroup.position.y = -0.2 + Math.sin(elapsed * 1.5) * 0.08;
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

  // Update Material
  useEffect(() => {
    if (!bodyMeshRef.current || !toyGroupRef.current) return;
    const config = toyMaterials[currentColor];
    const newMat = new THREE.MeshStandardMaterial({
      color: config.color,
      metalness: config.metalness,
      roughness: config.roughness,
    });

    toyGroupRef.current.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material !== undefined) {
        if (child.geometry instanceof THREE.CylinderGeometry || child.geometry instanceof THREE.SphereGeometry || child.geometry instanceof THREE.CapsuleGeometry) {
          child.material = newMat;
        }
      }
    });
  }, [currentColor]);

  const triggerJump = () => {
    sounds.playBoing();
    actionStateRef.current = 'jump';
    actionTimerRef.current = 0;
  };

  const triggerSpin = () => {
    sounds.playWhoosh();
    actionStateRef.current = 'spin';
    actionTimerRef.current = 0;
  };

  const toggleFloat = () => {
    sounds.playPop(520);
    actionStateRef.current = actionStateRef.current === 'float' ? 'idle' : 'float';
  };

  const handleAddToyToCart = () => {
    addToCart({
      id: `mecha-bear-${currentColor}`,
      title: 'Mecha Bear Designer Figurine',
      category: 'Collector Art Toy',
      variant: toyMaterials[currentColor].name,
      price: 3999,
      image: '/assets/products/art-toy-collector.jpg',
    });
  };

  return (
    <section className="atelier-section-luxury">
      <div className="section-header-centered">
        <div className="hero-tag-pill" style={{ margin: '0 auto 12px' }}>
          <Bot className="w-3.5 h-3.5 text-amber-500" />
          <span>Collector 3D Art Toys</span>
        </div>
        <h2 className="section-title-luxury">Mecha Bear Designer Toybox 360°</h2>
        <p className="section-subtitle-luxury">
          Full 360° orbital controls. Customize high-gloss porcelain and mirror chrome finishes, and trigger interactive spring physics motions.
        </p>
      </div>

      <div className="studio-workspace-grid">
        {/* 3D Toy Canvas */}
        <div className="studio-canvas-card">
          <div ref={containerRef} className="studio-canvas-viewport" />
        </div>

        {/* Action & Color Customizer */}
        <div className="studio-config-panel">
          <div className="config-group">
            <div className="config-label">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Designer Finish</span>
            </div>

            <div className="swatch-list-luxury">
              {(Object.keys(toyMaterials) as (keyof typeof toyMaterials)[]).map((key) => {
                const item = toyMaterials[key];
                return (
                  <button
                    key={key}
                    className={`material-pill-btn ${currentColor === key ? 'active' : ''}`}
                    onClick={() => {
                      sounds.playPop(480);
                      setCurrentColor(key);
                    }}
                  >
                    <span className="swatch-circle" style={{ backgroundColor: item.bg }} />
                    <span className="swatch-name">{item.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Animations */}
          <div className="config-group">
            <div className="config-label">
              <Compass className="w-4 h-4 text-amber-500" />
              <span>Interactive Physics Motions</span>
            </div>

            <div className="size-selector-grid">
              <button className="size-card-btn" onClick={triggerJump}>
                <span className="size-title">Spring Jump</span>
                <span className="size-dim">Boing Physics</span>
              </button>

              <button className="size-card-btn" onClick={triggerSpin}>
                <span className="size-title">Tornado Spin</span>
                <span className="size-dim">360° Pirouette</span>
              </button>

              <button className="size-card-btn" onClick={toggleFloat}>
                <span className="size-title">Zero-G Float</span>
                <span className="size-dim">Weightless Drift</span>
              </button>
            </div>
          </div>

          <div className="studio-checkout-box">
            <div className="price-tag-row">
              <div>
                <span className="price-label">Limited Edition Figurine</span>
                <div className="price-number">₹3,999</div>
              </div>
              <span className="shipping-tag">Numbered Certificate Included</span>
            </div>

            <button className="btn-luxury-primary full-width" onClick={handleAddToyToCart}>
              <ShoppingBag className="w-4 h-4" />
              <span>Add Mecha Bear to Cart</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
