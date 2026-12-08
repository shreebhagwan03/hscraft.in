'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { useCart } from '@/context/CartContext';
import { sounds } from '@/lib/audio';
import {
  Sparkles,
  Upload,
  RotateCcw,
  Check,
  ShoppingBag,
  Sliders,
  Maximize2,
  RefreshCw,
  Image as ImageIcon,
} from 'lucide-react';

export const FrameStudio: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { addToCart } = useCart();

  const [currentSize, setCurrentSize] = useState<'square' | 'portrait' | 'wide'>('portrait');
  const [currentMaterial, setCurrentMaterial] = useState<'gold' | 'oak' | 'black' | 'chrome' | 'neon'>('gold');
  const [activePreset, setActivePreset] = useState<string>('couple');
  const [customPhotoUrl, setCustomPhotoUrl] = useState<string | null>(null);
  const [isAutoRotate, setIsAutoRotate] = useState(true);

  // References for Three.js state
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const frameGroupRef = useRef<THREE.Group | null>(null);
  const photoMeshRef = useRef<THREE.Mesh | null>(null);
  const outerBorderRef = useRef<THREE.Mesh | null>(null);
  const currentPhotoTextureRef = useRef<THREE.Texture | null>(null);

  // Material Library
  const materials = {
    gold: {
      name: 'Satin Champagne Gold',
      color: 0xd4af37,
      metalness: 0.92,
      roughness: 0.2,
      bg: '#d4af37',
    },
    oak: {
      name: 'Nordic Warm Oak',
      color: 0xb88652,
      metalness: 0.05,
      roughness: 0.65,
      bg: '#b88652',
    },
    black: {
      name: 'Matte Charcoal Noir',
      color: 0x222428,
      metalness: 0.35,
      roughness: 0.4,
      bg: '#222428',
    },
    chrome: {
      name: 'Mirror Polished Chrome',
      color: 0xf8fafc,
      metalness: 0.98,
      roughness: 0.05,
      bg: '#e2e8f0',
    },
    neon: {
      name: 'Porcelain White Lacquer',
      color: 0xfdfdfd,
      metalness: 0.1,
      roughness: 0.15,
      bg: '#ffffff',
    },
  };

  // Price calculations
  const priceMap = {
    square: 3499,
    portrait: 4499,
    wide: 5999,
  };

  // 1. Initialize Three.js Scene
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 650;
    const height = container.clientHeight || 580;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 50);
    camera.position.set(0, 0, 7.8);
    cameraRef.current = camera;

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
    controls.maxDistance = 14;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.0;
    controlsRef.current = controls;

    // Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 2.0);
    scene.add(ambient);

    const spotLight = new THREE.SpotLight(0xfff8ee, 3.6);
    spotLight.position.set(5, 8, 7);
    spotLight.angle = Math.PI / 4;
    spotLight.penumbra = 0.6;
    scene.add(spotLight);

    const rimLight = new THREE.DirectionalLight(0xe0f2fe, 1.8);
    rimLight.position.set(-6, -2, -3);
    scene.add(rimLight);

    const softFill = new THREE.DirectionalLight(0xffffff, 1.2);
    softFill.position.set(0, -4, 4);
    scene.add(softFill);

    // Subtle studio halo ring
    const ringGeo = new THREE.TorusGeometry(3.6, 0.025, 16, 64);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xd4af37, transparent: true, opacity: 0.25 });
    const haloRing = new THREE.Mesh(ringGeo, ringMat);
    haloRing.rotation.x = Math.PI / 2.3;
    haloRing.position.y = -1.8;
    scene.add(haloRing);

    // Initial load texture
    const texLoader = new THREE.TextureLoader();
    texLoader.load('/assets/products/couple-portrait.jpg', (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      currentPhotoTextureRef.current = tex;
      rebuildFrame();
    });

    // Resize Handler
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

      if (frameGroupRef.current) {
        frameGroupRef.current.position.y = Math.sin(elapsed * 1.2) * 0.12;
      }

      haloRing.rotation.z += 0.002;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, []);

  // 2. Rebuild Frame Model when Size or Material Changes
  const rebuildFrame = () => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (frameGroupRef.current) {
      scene.remove(frameGroupRef.current);
    }

    const frameGroup = new THREE.Group();
    frameGroupRef.current = frameGroup;

    let w = 2.8,
      h = 3.6;
    if (currentSize === 'square') {
      w = 3.2;
      h = 3.2;
    } else if (currentSize === 'wide') {
      w = 4.2;
      h = 2.8;
    }

    const borderThickness = 0.28;
    const matConfig = materials[currentMaterial];
    const frameMat = new THREE.MeshStandardMaterial({
      color: matConfig.color,
      metalness: matConfig.metalness,
      roughness: matConfig.roughness,
    });

    // Outer Frame Moulding with beveled depth
    const outerBorder = new THREE.Mesh(
      new THREE.BoxGeometry(w + borderThickness * 2, h + borderThickness * 2, 0.32),
      frameMat
    );
    outerBorderRef.current = outerBorder;
    frameGroup.add(outerBorder);

    // Passe-partout Ivory Bevel Board
    const matBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(w + 0.1, h + 0.1),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 })
    );
    matBoard.position.z = 0.162;
    frameGroup.add(matBoard);

    // Real Photo Plane
    const photoMat = new THREE.MeshBasicMaterial({
      map: currentPhotoTextureRef.current,
      color: 0xffffff,
    });
    const photoMesh = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.4, h - 0.4), photoMat);
    photoMesh.position.z = 0.168;
    photoMeshRef.current = photoMesh;
    frameGroup.add(photoMesh);

    // Front Anti-Reflective Optical Glass
    const glassMat = new THREE.MeshPhysicalMaterial({
      roughness: 0.03,
      transmission: 0.96,
      thickness: 0.1,
      iridescence: 0.7,
      iridescenceIOR: 1.3,
      transparent: true,
      opacity: 0.38,
      color: 0xffffff,
    });
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.1, h + 0.1), glassMat);
    glass.position.z = 0.175;
    frameGroup.add(glass);

    scene.add(frameGroup);
  };

  useEffect(() => {
    rebuildFrame();
  }, [currentSize, currentMaterial]);

  // Handle Photo Preset Change
  const handlePresetSelect = (presetKey: string, imagePath: string) => {
    sounds.playCameraClick();
    setActivePreset(presetKey);
    setCustomPhotoUrl(null);

    const texLoader = new THREE.TextureLoader();
    texLoader.load(imagePath, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      currentPhotoTextureRef.current = tex;
      if (photoMeshRef.current) {
        photoMeshRef.current.material = new THREE.MeshBasicMaterial({ map: tex });
      }
    });
  };

  // Handle Custom Real Photo Upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    sounds.playCameraClick();
    const reader = new FileReader();
    reader.onload = (event) => {
      const url = event.target?.result as string;
      setCustomPhotoUrl(url);
      setActivePreset('custom');

      const texLoader = new THREE.TextureLoader();
      texLoader.load(url, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        currentPhotoTextureRef.current = tex;
        if (photoMeshRef.current) {
          photoMeshRef.current.material = new THREE.MeshBasicMaterial({ map: tex });
        }
      });
    };
    reader.readAsDataURL(file);
  };

  const toggleAutoRotate = () => {
    sounds.playPop(500);
    if (controlsRef.current) {
      controlsRef.current.autoRotate = !isAutoRotate;
      setIsAutoRotate(!isAutoRotate);
    }
  };

  const resetCamera = () => {
    sounds.playPop(420);
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(0, 0, 7.8);
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  };

  const handleAddToCart = () => {
    const currentPrice = priceMap[currentSize];
    const sizeName =
      currentSize === 'square'
        ? 'Square 10"x10"'
        : currentSize === 'portrait'
        ? 'Portrait 12"x16"'
        : 'Panoramic 16"x24"';

    addToCart({
      id: `frame-${currentSize}-${currentMaterial}`,
      title: 'Bespoke 3D Floating Frame',
      category: 'Living Memories',
      variant: materials[currentMaterial].name,
      size: sizeName,
      price: currentPrice,
      image: customPhotoUrl || '/assets/products/royal-gold-frame.jpg',
    });
  };

  return (
    <section className="atelier-section-luxury">
      <div className="section-header-centered">
        <div className="hero-tag-pill" style={{ margin: '0 auto 12px' }}>
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>Real-Time 3D Customizer</span>
        </div>
        <h2 className="section-title-luxury">Bespoke Floating Frame Atelier</h2>
        <p className="section-subtitle-luxury">
          Inspect every beveled angle in 360° 3D. Upload your cherished real photo or select our curated art presets.
        </p>
      </div>

      <div className="studio-workspace-grid">
        {/* Left: 3D Interactive Canvas */}
        <div className="studio-canvas-card">
          <div ref={containerRef} className="studio-canvas-viewport" />

          {/* Quick HUD controls overlay on canvas */}
          <div className="studio-viewport-hud">
            <button
              className={`hud-mini-btn ${isAutoRotate ? 'active' : ''}`}
              onClick={toggleAutoRotate}
              title="Toggle Auto Spin"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isAutoRotate ? 'Rotating' : 'Paused'}</span>
            </button>

            <button
              className="hud-mini-btn"
              onClick={resetCamera}
              title="Reset Camera View"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Recenter</span>
            </button>
          </div>
        </div>

        {/* Right: Customization Controls Panel */}
        <div className="studio-config-panel">
          {/* 1. Real Photo Source Selection */}
          <div className="config-group">
            <div className="config-label">
              <ImageIcon className="w-4 h-4 text-amber-500" />
              <span>1. Choose or Upload Real Photo</span>
            </div>

            <div className="preset-photos-row">
              <button
                className={`preset-thumb-btn ${activePreset === 'couple' ? 'active' : ''}`}
                onClick={() => handlePresetSelect('couple', '/assets/products/couple-portrait.jpg')}
              >
                <img src="/assets/products/couple-portrait.jpg" alt="Couple" />
                <span>Couples</span>
              </button>

              <button
                className={`preset-thumb-btn ${activePreset === 'gold' ? 'active' : ''}`}
                onClick={() => handlePresetSelect('gold', '/assets/products/royal-gold-frame.jpg')}
              >
                <img src="/assets/products/royal-gold-frame.jpg" alt="Gold Keepsake" />
                <span>Heritage</span>
              </button>

              <button
                className={`preset-thumb-btn ${activePreset === 'celebration' ? 'active' : ''}`}
                onClick={() => handlePresetSelect('celebration', '/assets/products/balloons-celebration.jpg')}
              >
                <img src="/assets/products/balloons-celebration.jpg" alt="Celebration" />
                <span>Joy</span>
              </button>
            </div>

            {/* Custom Real Upload Button */}
            <input
              type="file"
              ref={fileInputRef}
              accept="image/png, image/jpeg, image/webp"
              style={{ display: 'none' }}
              onChange={handleFileUpload}
            />

            <button
              className="btn-upload-luxury"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-4 h-4 text-amber-600" />
              <span>{customPhotoUrl ? '✓ Custom Photo Loaded (Change)' : 'Upload Your Own Photo (JPG / PNG)'}</span>
            </button>
          </div>

          {/* 2. Frame Moulding Material */}
          <div className="config-group">
            <div className="config-label">
              <Sliders className="w-4 h-4 text-amber-500" />
              <span>2. Luxury Material Finish</span>
            </div>

            <div className="swatch-list-luxury">
              {(Object.keys(materials) as (keyof typeof materials)[]).map((key) => {
                const item = materials[key];
                return (
                  <button
                    key={key}
                    className={`material-pill-btn ${currentMaterial === key ? 'active' : ''}`}
                    onClick={() => {
                      sounds.playPop(490);
                      setCurrentMaterial(key);
                    }}
                  >
                    <span className="swatch-circle" style={{ backgroundColor: item.bg }} />
                    <span className="swatch-name">{item.name}</span>
                    {currentMaterial === key && <Check className="w-3.5 h-3.5 text-amber-600 ml-auto" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Size Selection */}
          <div className="config-group">
            <div className="config-label">
              <Maximize2 className="w-4 h-4 text-amber-500" />
              <span>3. Frame Size & Live Pricing</span>
            </div>

            <div className="size-selector-grid">
              <button
                className={`size-card-btn ${currentSize === 'square' ? 'active' : ''}`}
                onClick={() => {
                  sounds.playPop(460);
                  setCurrentSize('square');
                }}
              >
                <span className="size-title">Square</span>
                <span className="size-dim">10" × 10"</span>
                <span className="size-price">₹3,499</span>
              </button>

              <button
                className={`size-card-btn ${currentSize === 'portrait' ? 'active' : ''}`}
                onClick={() => {
                  sounds.playPop(460);
                  setCurrentSize('portrait');
                }}
              >
                <span className="size-title">Classic Portrait</span>
                <span className="size-dim">12" × 16"</span>
                <span className="size-price">₹4,499</span>
              </button>

              <button
                className={`size-card-btn ${currentSize === 'wide' ? 'active' : ''}`}
                onClick={() => {
                  sounds.playPop(460);
                  setCurrentSize('wide');
                }}
              >
                <span className="size-title">Panoramic Wide</span>
                <span className="size-dim">16" × 24"</span>
                <span className="size-price">₹5,999</span>
              </button>
            </div>
          </div>

          {/* Live Order Summary & Add to Cart */}
          <div className="studio-checkout-box">
            <div className="price-tag-row">
              <div>
                <span className="price-label">Atelier Handcrafted Total</span>
                <div className="price-number">₹{priceMap[currentSize].toLocaleString('en-IN')}</div>
              </div>
              <span className="shipping-tag">Free Express Pan-India Air Delivery</span>
            </div>

            <button className="btn-luxury-primary full-width" onClick={handleAddToCart}>
              <ShoppingBag className="w-4 h-4" />
              <span>Add Customized 3D Frame to Cart</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
