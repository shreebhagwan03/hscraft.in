'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import { sounds } from '@/lib/audio';
import { useCart } from '@/context/CartContext';
import {
  X,
  Rotate3d,
  Sparkles,
  ShoppingBag,
  Check,
  ShieldCheck,
  Truck,
} from 'lucide-react';

export interface Quick3DProduct {
  id: string;
  title: string;
  category: string;
  price: number;
  originalPrice: number;
  image: string;
  badge: string;
  specs: string;
  description: string;
  type?: 'frame' | 'crystal' | 'hamper' | 'toy' | 'lamp' | 'box';
}

interface Quick3DModalProps {
  product: Quick3DProduct | null;
  onClose: () => void;
}

export const Quick3DModal: React.FC<Quick3DModalProps> = ({ product, onClose }) => {
  const { addToCart } = useCart();
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const [materialPreset, setMaterialPreset] = useState<'gold' | 'oak' | 'chrome' | 'obsidian'>('gold');
  const [zeroGravity, setZeroGravity] = useState<boolean>(true);
  const [added, setAdded] = useState(false);
  const isDraggingRef = useRef(false);
  const prevMouseRef = useRef({ x: 0, y: 0 });
  const objectGroupRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    if (!product || !canvasContainerRef.current) return;

    const container = canvasContainerRef.current;
    const width = container.clientWidth || 480;
    const height = container.clientHeight || 450;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0, 7.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xfffbf5, 2.8);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffeedd, 3.6);
    dirLight1.position.set(5, 8, 6);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xddeeff, 2.2);
    dirLight2.position.set(-6, -4, 4);
    scene.add(dirLight2);

    const pointLight = new THREE.PointLight(0xffd700, 2.5, 15);
    pointLight.position.set(0, 0, 4);
    scene.add(pointLight);

    const particleCount = 200;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount * 3; i += 3) {
      pPos[i] = (Math.random() - 0.5) * 12;
      pPos[i + 1] = (Math.random() - 0.5) * 12;
      pPos[i + 2] = (Math.random() - 0.5) * 8;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xd4af37,
      size: 0.05,
      transparent: true,
      opacity: 0.7,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);
    objectGroupRef.current = rootGroup;

    const textureLoader = new THREE.TextureLoader();
    const pType = product.type || 'frame';

    if (pType === 'crystal') {
      const crystalTex = textureLoader.load(product.image || '/assets/products/crystal-memory-cube.jpg');
      const cubeGeo = new THREE.BoxGeometry(2.5, 2.5, 2.5);
      const cubeMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        metalness: 0.08,
        roughness: 0.03,
        transmission: 0.95,
        thickness: 2.5,
        ior: 1.55,
        reflectivity: 0.95,
      });
      const crystalMesh = new THREE.Mesh(cubeGeo, cubeMat);
      rootGroup.add(crystalMesh);

      const innerGeo = new THREE.BoxGeometry(1.4, 1.4, 1.4);
      const innerMat = new THREE.MeshStandardMaterial({
        map: crystalTex,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.9,
      });
      const innerCore = new THREE.Mesh(innerGeo, innerMat);
      rootGroup.add(innerCore);
    } else if (pType === 'toy') {
      const mat = new THREE.MeshStandardMaterial({
        color: materialPreset === 'chrome' ? 0xe2e8f0 : 0xd4af37,
        metalness: 0.96,
        roughness: 0.08,
      });

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 1.6, 24), mat);
      body.position.y = -0.3;
      rootGroup.add(body);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.85, 32, 32), mat);
      head.position.y = 1.1;
      rootGroup.add(head);

      const ear1 = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 16), mat);
      ear1.position.set(-0.65, 1.8, 0);
      const ear2 = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 16), mat);
      ear2.position.set(0.65, 1.8, 0);
      rootGroup.add(ear1, ear2);

      const arm1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.8, 8, 16), mat);
      arm1.position.set(-1.1, -0.2, 0);
      arm1.rotation.z = 0.35;
      const arm2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.8, 8, 16), mat);
      arm2.position.set(1.1, -0.2, 0);
      arm2.rotation.z = -0.35;
      rootGroup.add(arm1, arm2);
    } else if (pType === 'lamp') {
      const moonGeo = new THREE.SphereGeometry(1.4, 48, 48);
      const moonMat = new THREE.MeshStandardMaterial({
        color: 0xfffaed,
        emissive: 0xffeed5,
        emissiveIntensity: 1.2,
        roughness: 0.85,
      });
      const moon = new THREE.Mesh(moonGeo, moonMat);
      rootGroup.add(moon);

      const ringGeo = new THREE.TorusGeometry(2.1, 0.05, 16, 64);
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0xd4af37,
        metalness: 0.92,
        roughness: 0.18,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2.8;
      rootGroup.add(ring);

      const baseGeo = new THREE.CylinderGeometry(1.6, 1.8, 0.25, 32);
      const baseMat = new THREE.MeshStandardMaterial({
        color: 0x1c1917,
        metalness: 0.8,
        roughness: 0.25,
      });
      const base = new THREE.Mesh(baseGeo, baseMat);
      base.position.y = -2.2;
      rootGroup.add(base);
    } else {
      // Default: Luxury Beveled Photo Frame
      const frameColor =
        materialPreset === 'oak'
          ? 0x854d0e
          : materialPreset === 'chrome'
          ? 0xe2e8f0
          : materialPreset === 'obsidian'
          ? 0x1c1917
          : 0xd4af37;

      const frameMat = new THREE.MeshStandardMaterial({
        color: frameColor,
        metalness: materialPreset === 'oak' ? 0.05 : 0.92,
        roughness: materialPreset === 'oak' ? 0.75 : 0.18,
      });

      const frameGroup = new THREE.Group();
      const horizGeo = new THREE.BoxGeometry(3.6, 0.26, 0.35);
      const topRail = new THREE.Mesh(horizGeo, frameMat);
      topRail.position.set(0, 2.15, 0);
      const btmRail = new THREE.Mesh(horizGeo, frameMat);
      btmRail.position.set(0, -2.15, 0);

      const vertGeo = new THREE.BoxGeometry(0.26, 4.56, 0.35);
      const leftStile = new THREE.Mesh(vertGeo, frameMat);
      leftStile.position.set(-1.8, 0, 0);
      const rightStile = new THREE.Mesh(vertGeo, frameMat);
      rightStile.position.set(1.8, 0, 0);

      frameGroup.add(topRail, btmRail, leftStile, rightStile);
      rootGroup.add(frameGroup);

      const matGeo = new THREE.PlaneGeometry(3.35, 4.3);
      const matMat = new THREE.MeshStandardMaterial({ color: 0xfdfbf7, roughness: 0.95 });
      const matMesh = new THREE.Mesh(matGeo, matMat);
      matMesh.position.z = -0.05;
      rootGroup.add(matMesh);

      // Real Product Texture
      const photoTex = textureLoader.load(product.image || '/assets/products/royal-gold-frame.jpg');
      const photoGeo = new THREE.PlaneGeometry(2.5, 3.4);
      const photoMat = new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.35 });
      const photoMesh = new THREE.Mesh(photoGeo, photoMat);
      photoMesh.position.z = 0.02;
      rootGroup.add(photoMesh);

      const glassGeo = new THREE.PlaneGeometry(3.35, 4.3);
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.26,
        roughness: 0.04,
        transmission: 0.9,
        reflectivity: 0.95,
      });
      const glassMesh = new THREE.Mesh(glassGeo, glassMat);
      glassMesh.position.z = 0.14;
      rootGroup.add(glassMesh);
    }

    let animId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (rootGroup) {
        if (zeroGravity) {
          rootGroup.position.y = Math.sin(t * 1.8) * 0.18;
          rootGroup.position.x = Math.cos(t * 1.2) * 0.08;
          rootGroup.rotation.y += 0.008;
          rootGroup.rotation.x = Math.sin(t * 0.8) * 0.06;
        } else {
          rootGroup.position.y = 0;
          rootGroup.position.x = 0;
        }
      }

      particles.rotation.y = t * 0.05;
      renderer.render(scene, camera);
    };

    animate();

    const handleMouseDown = (e: MouseEvent) => {
      isDraggingRef.current = true;
      prevMouseRef.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current || !objectGroupRef.current) return;
      const deltaX = e.clientX - prevMouseRef.current.x;
      const deltaY = e.clientY - prevMouseRef.current.y;
      objectGroupRef.current.rotation.y += deltaX * 0.012;
      objectGroupRef.current.rotation.x += deltaY * 0.012;
      prevMouseRef.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    const handleResize = () => {
      if (!container) return;
      const nw = container.clientWidth;
      const nh = container.clientHeight;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      domEl.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      pGeo.dispose();
      pMat.dispose();
    };
  }, [product, materialPreset, zeroGravity]);

  if (!product) return null;

  const handleAdd = () => {
    sounds.playBoing();
    addToCart({
      id: product.id,
      title: product.title,
      category: product.category,
      variant: materialPreset.toUpperCase(),
      price: product.price,
      image: product.image,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2200);
  };

  return (
    <AnimatePresence>
      <div className="quick3d-overlay">
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 24 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 24 }}
          transition={{ type: 'spring', damping: 24, stiffness: 220 }}
          className="quick3d-modal"
        >
          {/* Close Button */}
          <button
            onClick={() => {
              sounds.playPop(380);
              onClose();
            }}
            className="quick3d-close-btn"
          >
            <X style={{ width: 18, height: 18 }} />
          </button>

          {/* 3D Canvas Showcase Area */}
          <div className="quick3d-canvas-wrap">
            <div ref={canvasContainerRef} style={{ width: '100%', height: '100%', cursor: 'grab' }} />

            {/* 3D Floating Control Badges */}
            <div style={{ position: 'absolute', top: 16, left: 16, display: 'flex', flexDirection: 'column', gap: 8, pointerEvents: 'none' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 12px',
                  borderRadius: 9999,
                  background: 'rgba(254, 243, 199, 0.9)',
                  border: '1px solid rgba(212, 175, 55, 0.4)',
                  color: '#78350f',
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                <Rotate3d style={{ width: 14, height: 14, color: '#b45309' }} />
                <span>Drag to Spin 360°</span>
              </span>
            </div>

            {/* Zero-G Toggle Pill */}
            <div style={{ position: 'absolute', bottom: 16, left: 16, zIndex: 10 }}>
              <button
                onClick={() => {
                  sounds.playPop(520);
                  setZeroGravity((prev) => !prev);
                }}
                style={{
                  padding: '6px 14px',
                  borderRadius: 9999,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  border: zeroGravity ? '1px solid #78350f' : '1px solid rgba(180, 140, 54, 0.3)',
                  background: zeroGravity ? '#b45309' : '#ffffff',
                  color: zeroGravity ? '#ffffff' : '#382a1c',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
                }}
              >
                <Sparkles style={{ width: 13, height: 13 }} />
                <span>{zeroGravity ? 'Zero-G Floating: Active' : 'Enable Zero-G'}</span>
              </button>
            </div>
          </div>

          {/* Product Details & Actions */}
          <div className="quick3d-details-wrap">
            <div>
              <div
                style={{
                  display: 'inline-block',
                  padding: '3px 10px',
                  borderRadius: 9999,
                  background: '#fef3c7',
                  border: '1px solid rgba(212, 175, 55, 0.4)',
                  color: '#78350f',
                  fontSize: 10.5,
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: 1.2,
                  marginBottom: 8,
                }}
              >
                {product.badge || 'Atelier Masterpiece'}
              </div>

              <h3
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: '1.65rem',
                  fontWeight: 700,
                  color: '#292524',
                  lineHeight: 1.25,
                  margin: '0 0 8px 0',
                }}
              >
                {product.title}
              </h3>

              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 14 }}>
                <span style={{ fontSize: '1.6rem', fontFamily: 'monospace', fontWeight: 800, color: '#854d0e' }}>
                  ₹{product.price.toLocaleString('en-IN')}
                </span>
                {product.originalPrice > product.price && (
                  <span style={{ fontSize: '0.9rem', fontFamily: 'monospace', color: '#a8a29e', textDecoration: 'line-through' }}>
                    ₹{product.originalPrice.toLocaleString('en-IN')}
                  </span>
                )}
              </div>

              <p style={{ fontSize: 13, color: '#57534e', lineHeight: 1.6, marginBottom: 16 }}>
                {product.description ||
                  'Handcrafted in our boutique atelier with museum-grade precision, zero-gap beveled seams, and high-clarity optical glass.'}
              </p>

              {/* Material Finish Picker */}
              <div style={{ marginBottom: 16 }}>
                <label
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    color: '#78716c',
                    textTransform: 'uppercase',
                    letterSpacing: 1.2,
                    display: 'block',
                    marginBottom: 8,
                  }}
                >
                  Bespoke Finish:
                </label>
                <div className="quick3d-mat-grid">
                  {[
                    { id: 'gold', name: '24K Royal Gold', color: '#d4af37' },
                    { id: 'oak', name: 'Nordic Oak', color: '#854d0e' },
                    { id: 'chrome', name: 'Liquid Chrome', color: '#94a3b8' },
                    { id: 'obsidian', name: 'Obsidian Matte', color: '#1c1917' },
                  ].map((mat) => (
                    <button
                      key={mat.id}
                      onClick={() => {
                        sounds.playPop(480);
                        setMaterialPreset(mat.id as any);
                      }}
                      className={`quick3d-mat-btn ${materialPreset === mat.id ? 'active' : ''}`}
                    >
                      <span
                        style={{
                          width: 12,
                          height: 12,
                          borderRadius: '50%',
                          backgroundColor: mat.color,
                          display: 'inline-block',
                        }}
                      />
                      <span>{mat.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Specs */}
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 14,
                  background: '#fef9ee',
                  border: '1px solid rgba(212, 175, 55, 0.25)',
                  fontSize: 11.5,
                  color: '#854d0e',
                  marginBottom: 20,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                  <Truck style={{ width: 14, height: 14 }} />
                  <span>Insured Pan-India Air Delivery (3-5 Days)</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                  <ShieldCheck style={{ width: 14, height: 14 }} />
                  <span>100% Break-Proof Transit Guarantee</span>
                </div>
              </div>
            </div>

            {/* Action Button */}
            <button
              onClick={handleAdd}
              className={`quick3d-add-cart-btn ${added ? 'added' : ''}`}
            >
              {added ? (
                <>
                  <Check style={{ width: 16, height: 16 }} />
                  <span>Added To Atelier Bag!</span>
                </>
              ) : (
                <>
                  <ShoppingBag style={{ width: 16, height: 16 }} />
                  <span>Add To Atelier Bag • ₹{product.price.toLocaleString('en-IN')}</span>
                </>
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
