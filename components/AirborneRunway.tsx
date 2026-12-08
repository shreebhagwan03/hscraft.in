'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, AnimatePresence } from 'framer-motion';
import { sounds } from '@/lib/audio';
import { useCart } from '@/context/CartContext';
import { Quick3DProduct } from './Quick3DModal';
import {
  Sparkles,
  ShoppingBag,
  Rotate3d,
  ArrowRight,
  Eye,
  Check,
  ChevronDown,
  Volume2,
  VolumeX,
  Compass,
  Layers,
  Sun,
  ShieldCheck,
} from 'lucide-react';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

const fireConfetti = async () => {
  if (typeof window === 'undefined') return;
  try {
    const confettiModule = await import('canvas-confetti');
    const confettiFn = (confettiModule as any).default || confettiModule;
    confettiFn({
      particleCount: 50,
      spread: 65,
      origin: { y: 0.6 },
      colors: ['#d4af37', '#fde047', '#fed7aa', '#ffffff', '#fb7185'],
    });
  } catch {}
};

export const RUNWAY_PRODUCTS: (Quick3DProduct & {
  accentColor: string;
  glowBg: string;
})[] = [
  {
    id: 'air-frame-1',
    title: 'Royal Champagne 24K Gold Floating Photo Frame',
    category: 'Bespoke Memories',
    price: 4499,
    originalPrice: 5999,
    image: '/assets/products/royal-gold-frame.jpg',
    badge: 'Atelier Signature',
    specs: '24K Beveled Gold • Dual Museum Glass • Anti-Reflective Clarity',
    description:
      'Engineered with dual optical glass standoffs that make your cherished photograph appear weightlessly suspended in zero gravity.',
    type: 'frame',
    accentColor: '#d4af37',
    glowBg: 'radial-gradient(circle at 50% 50%, rgba(212, 175, 55, 0.18) 0%, rgba(253, 251, 247, 0) 70%)',
  },
  {
    id: 'air-crystal-2',
    title: 'Starlight Laser Optical Crystal Cube',
    category: 'Optical Keepsakes',
    price: 3499,
    originalPrice: 4299,
    image: '/assets/products/crystal-memory-cube.jpg',
    badge: 'Prismatic Glow',
    specs: 'Sub-Surface Micro Laser • K9 Optic Glass • LED Base Stand',
    description:
      'High-refractive optical crystal capturing thousands of light prisms. Laser-etched deep inside with microscopic accuracy.',
    type: 'crystal',
    accentColor: '#38bdf8',
    glowBg: 'radial-gradient(circle at 50% 50%, rgba(56, 189, 248, 0.16) 0%, rgba(253, 251, 247, 0) 70%)',
  },
  {
    id: 'air-hamper-3',
    title: 'Imperial Velvet Silk-Ribbon Surprise Chest',
    category: 'Luxury Unboxing',
    price: 2999,
    originalPrice: 3899,
    image: '/assets/products/velvet-gift-hamper.jpg',
    badge: 'Artisan Ribbon',
    specs: 'Hand-Stitched Velvet • 24K Gold Clasp • Satin Silk Bow',
    description:
      'Ceremonial gift chest that unties with gentle silk ribbons, opening to reveal sparkling personalized crystal keepsakes inside.',
    type: 'box',
    accentColor: '#e11d48',
    glowBg: 'radial-gradient(circle at 50% 50%, rgba(225, 29, 72, 0.14) 0%, rgba(253, 251, 247, 0) 70%)',
  },
  {
    id: 'air-toy-4',
    title: 'Mecha Bear Liquid Chrome Art Toy',
    category: 'Collector Edition',
    price: 3999,
    originalPrice: 4999,
    image: '/assets/products/art-toy-collector.jpg',
    badge: 'Numbered Edition (1 of 250)',
    specs: 'Liquid Mirror Chrome Finish • Articulated Limbs • 28cm Tall',
    description:
      'Sculpted with liquid chrome porcelain lacquer that mirrors every beam of light in your room. An eye-catching centerpiece.',
    type: 'toy',
    accentColor: '#94a3b8',
    glowBg: 'radial-gradient(circle at 50% 50%, rgba(148, 163, 184, 0.18) 0%, rgba(253, 251, 247, 0) 70%)',
  },
  {
    id: 'air-lamp-5',
    title: 'Levitating Magnetic Celestial Moon Lamp',
    category: 'Levitating Tech',
    price: 3799,
    originalPrice: 4799,
    image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600&auto=format&fit=crop&q=80',
    badge: 'Magnetic Levitation',
    specs: 'True Magnetic Float • Touch Dimming • 3 Color Temperatures',
    description:
      'Defies gravity in real life! The textured lunar sphere floats and rotates silently in mid-air via magnetic levitation.',
    type: 'lamp',
    accentColor: '#f59e0b',
    glowBg: 'radial-gradient(circle at 50% 50%, rgba(245, 158, 11, 0.18) 0%, rgba(253, 251, 247, 0) 70%)',
  },
  {
    id: 'air-rosette-6',
    title: 'Celestial Rosette Surprise Box',
    category: 'Bespoke Keepsakes',
    price: 2799,
    originalPrice: 3499,
    image: '/assets/products/rosette-gift-chest.jpg',
    badge: 'Celebration Edition',
    specs: 'Velvet Octagonal Trunk • Silk Petals • Confetti Spark Burst',
    description:
      'Crafted for milestone anniversaries and proposal moments. Reveals a floating photo pendant nestled in handcrafted silk petals.',
    type: 'box',
    accentColor: '#f43f5e',
    glowBg: 'radial-gradient(circle at 50% 50%, rgba(244, 63, 94, 0.15) 0%, rgba(253, 251, 247, 0) 70%)',
  },
];

interface AirborneRunwayProps {
  onOpenInspect: (product: Quick3DProduct) => void;
}

export const AirborneRunway: React.FC<AirborneRunwayProps> = ({ onOpenInspect }) => {
  const { addToCart, isMuted, toggleAudio } = useCart();
  const runwayWrapperRef = useRef<HTMLDivElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [isAdded, setIsAdded] = useState<boolean>(false);
  const [gravityBoost, setGravityBoost] = useState<boolean>(false);
  const [isExploded, setIsExploded] = useState<boolean>(false);
  const [selectedFinish, setSelectedFinish] = useState<'gold' | 'oak' | 'obsidian' | 'rose'>('gold');

  const activeProductIndexRef = useRef<number>(0);
  const scrollProgressRef = useRef<number>(0);
  const isExplodedRef = useRef<boolean>(false);
  const selectedFinishRef = useRef<'gold' | 'oak' | 'obsidian' | 'rose'>('gold');
  const mousePosRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const isDraggingRef = useRef(false);
  const prevDragMouseRef = useRef({ x: 0, y: 0 });
  const dragRotOffsetRef = useRef({ x: 0.1, y: -0.3 });

  // Keep refs synchronized
  useEffect(() => {
    isExplodedRef.current = isExploded;
  }, [isExploded]);

  useEffect(() => {
    selectedFinishRef.current = selectedFinish;
  }, [selectedFinish]);

  const activeProduct = RUNWAY_PRODUCTS[activeIndex];

  // 1. GSAP ScrollTrigger pinning & progress tracking
  useEffect(() => {
    const wrapper = runwayWrapperRef.current;
    if (!wrapper) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: wrapper,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.6,
        onUpdate: (self) => {
          const p = self.progress;
          scrollProgressRef.current = p;
          setScrollProgress(p);

          const total = RUNWAY_PRODUCTS.length;
          const newIdx = Math.min(Math.floor(p * total), total - 1);
          if (newIdx !== activeProductIndexRef.current) {
            activeProductIndexRef.current = newIdx;
            setActiveIndex(newIdx);
            sounds.playPop(440 + newIdx * 45);
          }
        },
      });
    }, wrapper);

    return () => {
      ctx.revert();
    };
  }, []);

  // 2. Three.js 3D WebGL Photorealistic Floating Runway
  useEffect(() => {
    const container = canvasContainerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // A. Scene & Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0, 11);

    // B. Renderer with Cinematic Studio Tone Mapping
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // C. Studio Lighting
    const ambientLight = new THREE.AmbientLight(0xfffbf5, 2.5);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffeedd, 3.8);
    keyLight.position.set(7, 10, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdbeafe, 2.4);
    rimLight.position.set(-9, -5, 6);
    scene.add(rimLight);

    const goldPoint = new THREE.PointLight(0xd4af37, 3.0, 20);
    goldPoint.position.set(0, 1.5, 4);
    scene.add(goldPoint);

    // D. Texture Loader
    const textureLoader = new THREE.TextureLoader();

    // Floating Stardust Particles
    const particleCount = 700;
    const pGeo = new THREE.BufferGeometry();
    const pPositions = new Float32Array(particleCount * 3);
    const pBaseSpeed = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 28;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 22;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 36;
      pBaseSpeed[i] = 0.02 + Math.random() * 0.04;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xfde047,
      size: 0.065,
      transparent: true,
      opacity: 0.6,
    });
    const starField = new THREE.Points(pGeo, pMat);
    scene.add(starField);

    // E. 3D Models Registry
    const productGroups: THREE.Group[] = [];

    // Ref to frame parts for Explode view
    const framePartsRef: {
      outerFrame?: THREE.Group;
      glass?: THREE.Mesh;
      photo?: THREE.Mesh;
      mat?: THREE.Mesh;
      backing?: THREE.Mesh;
      materials?: { [key: string]: THREE.Material };
    } = {};

    // ==========================================
    // Model 0: BESPOKE 3D FLOATING PHOTO FRAME
    // ==========================================
    const g0 = new THREE.Group();
    {
      // Textures
      const photoTex = textureLoader.load('/assets/products/couple-portrait.jpg');
      photoTex.generateMipmaps = true;
      photoTex.minFilter = THREE.LinearMipmapLinearFilter;

      // 4 Finish Materials
      const finishMaterials: { [key: string]: THREE.MeshStandardMaterial } = {
        gold: new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.95, roughness: 0.16 }),
        oak: new THREE.MeshStandardMaterial({ color: 0x854d0e, metalness: 0.05, roughness: 0.72 }),
        obsidian: new THREE.MeshStandardMaterial({ color: 0x1c1917, metalness: 0.45, roughness: 0.28 }),
        rose: new THREE.MeshStandardMaterial({ color: 0xe0a899, metalness: 0.9, roughness: 0.2 }),
      };
      framePartsRef.materials = finishMaterials;

      // Outer Beveled Frame
      const outerFrame = new THREE.Group();
      const horizGeo = new THREE.BoxGeometry(4.2, 0.3, 0.38);
      const vertGeo = new THREE.BoxGeometry(0.3, 5.0, 0.38);

      const tRail = new THREE.Mesh(horizGeo, finishMaterials.gold);
      tRail.position.set(0, 2.35, 0);
      const bRail = new THREE.Mesh(horizGeo, finishMaterials.gold);
      bRail.position.set(0, -2.35, 0);
      const lStile = new THREE.Mesh(vertGeo, finishMaterials.gold);
      lStile.position.set(-2.1, 0, 0);
      const rStile = new THREE.Mesh(vertGeo, finishMaterials.gold);
      rStile.position.set(2.1, 0, 0);

      outerFrame.add(tRail, bRail, lStile, rStile);
      g0.add(outerFrame);
      framePartsRef.outerFrame = outerFrame;

      // Front Museum Optical Glass
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.25,
        roughness: 0.04,
        transmission: 0.9,
        reflectivity: 0.98,
        thickness: 0.15,
      });
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 4.7), glassMat);
      glass.position.z = 0.16;
      g0.add(glass);
      framePartsRef.glass = glass;

      // Cherished Photo Artwork (REAL PHOTOGRAPH TEXTURE!)
      const photoMat = new THREE.MeshStandardMaterial({
        map: photoTex,
        roughness: 0.35,
        metalness: 0.05,
      });
      const photo = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 3.6), photoMat);
      photo.position.z = 0.02;
      g0.add(photo);
      framePartsRef.photo = photo;

      // Acid-Free Ivory Mat Board
      const matMat = new THREE.MeshStandardMaterial({ color: 0xfdfbf7, roughness: 0.95 });
      const mat = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 4.7), matMat);
      mat.position.z = -0.05;
      g0.add(mat);
      framePartsRef.mat = mat;

      // Sturdy Backing Board with Wall Standoffs
      const backingMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.8 });
      const backing = new THREE.Mesh(new THREE.BoxGeometry(4.0, 4.8, 0.12), backingMat);
      backing.position.z = -0.15;
      g0.add(backing);
      framePartsRef.backing = backing;

      // Floor Shadow
      const shadowTex = textureLoader.load('/assets/products/royal-gold-frame.jpg');
      const shadowGeo = new THREE.PlaneGeometry(4.2, 1.8);
      const shadowMat = new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.2,
      });
      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.position.set(0, -3.2, 0);
      shadow.rotation.x = -Math.PI / 2;
      g0.add(shadow);
    }
    productGroups.push(g0);
    scene.add(g0);

    // ==========================================
    // Model 1: STARLIGHT OPTICAL CRYSTAL CUBE
    // ==========================================
    const g1 = new THREE.Group();
    {
      const crystalTex = textureLoader.load('/assets/products/crystal-memory-cube.jpg');
      const cubeMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        metalness: 0.05,
        roughness: 0.03,
        transmission: 0.94,
        thickness: 3.2,
        ior: 1.58,
        reflectivity: 0.95,
      });
      const cube = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.2, 3.2), cubeMat);
      g1.add(cube);

      // Inner Laser Core with Texture & Emissive Galaxy
      const coreMat = new THREE.MeshStandardMaterial({
        map: crystalTex,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.2,
        roughness: 0.2,
      });
      const core = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 1.8), coreMat);
      g1.add(core);

      // Rotating inner crystal lattice
      const lattice = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.2, 2),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, wireframe: true })
      );
      g1.add(lattice);
    }
    productGroups.push(g1);
    scene.add(g1);

    // ==========================================
    // Model 2: IMPERIAL VELVET SURPRISE CHEST
    // ==========================================
    const g2 = new THREE.Group();
    {
      const hamperTex = textureLoader.load('/assets/products/velvet-gift-hamper.jpg');
      const velvetMat = new THREE.MeshStandardMaterial({
        color: 0x831843,
        roughness: 0.9,
        metalness: 0.05,
      });
      const goldTrimMat = new THREE.MeshStandardMaterial({
        color: 0xd4af37,
        metalness: 0.95,
        roughness: 0.18,
      });

      // Box Base
      const box = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.4, 2.6), velvetMat);
      g2.add(box);

      // Front Lid Photo Plaque
      const lidPlaque = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 2.0),
        new THREE.MeshStandardMaterial({ map: hamperTex, roughness: 0.4 })
      );
      lidPlaque.position.set(0, 0, 1.32);
      g2.add(lidPlaque);

      // Gold Clasp & Edge Brackets
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.8, 0.15), goldTrimMat);
      clasp.position.set(0, 0.3, 1.4);
      g2.add(clasp);

      // Floating Silk Ribbon Bow
      const ribbon = new THREE.Mesh(
        new THREE.TorusGeometry(1.4, 0.12, 16, 48, Math.PI * 1.5),
        new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.3 })
      );
      ribbon.rotation.x = Math.PI / 2;
      ribbon.position.y = 1.3;
      g2.add(ribbon);
    }
    productGroups.push(g2);
    scene.add(g2);

    // ==========================================
    // Model 3: MECHA BEAR LIQUID CHROME ART TOY
    // ==========================================
    const g3 = new THREE.Group();
    {
      const toyTex = textureLoader.load('/assets/products/art-toy-collector.jpg');
      const chromeMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        metalness: 0.98,
        roughness: 0.05,
      });

      const head = new THREE.Mesh(new THREE.SphereGeometry(1.2, 32, 32), chromeMat);
      head.position.y = 1.2;
      const earL = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 16), chromeMat);
      earL.position.set(-0.9, 2.2, 0);
      const earR = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 16), chromeMat);
      earR.position.set(0.9, 2.2, 0);
      g3.add(head, earL, earR);

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 2.2, 32), chromeMat);
      torso.position.y = -0.6;
      g3.add(torso);

      // Front Art Decal
      const decal = new THREE.Mesh(
        new THREE.PlaneGeometry(1.2, 1.2),
        new THREE.MeshStandardMaterial({ map: toyTex, transparent: true, opacity: 0.9 })
      );
      decal.position.set(0, -0.4, 1.15);
      g3.add(decal);

      const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.1, 8, 16), chromeMat);
      armL.position.set(-1.45, -0.4, 0);
      armL.rotation.z = 0.35;
      const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.1, 8, 16), chromeMat);
      armR.position.set(1.45, -0.4, 0);
      armR.rotation.z = -0.35;
      g3.add(armL, armR);
    }
    productGroups.push(g3);
    scene.add(g3);

    // ==========================================
    // Model 4: LEVITATING MOON LAMP
    // ==========================================
    const g4 = new THREE.Group();
    {
      const moonGeo = new THREE.SphereGeometry(1.8, 64, 64);
      const moonMat = new THREE.MeshStandardMaterial({
        color: 0xfffaed,
        emissive: 0xfef3c7,
        emissiveIntensity: 1.2,
        roughness: 0.88,
      });
      const moon = new THREE.Mesh(moonGeo, moonMat);
      g4.add(moon);

      const ringMat = new THREE.MeshStandardMaterial({
        color: 0xd4af37,
        metalness: 0.94,
        roughness: 0.16,
      });
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.06, 16, 64), ringMat);
      ring1.rotation.x = Math.PI / 3;
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.06, 16, 64), ringMat);
      ring2.rotation.y = Math.PI / 2.6;
      g4.add(ring1, ring2);

      const baseMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.8, roughness: 0.25 });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.2, 0.3, 32), baseMat);
      base.position.y = -2.7;
      g4.add(base);
    }
    productGroups.push(g4);
    scene.add(g4);

    // ==========================================
    // Model 5: CELESTIAL ROSETTE SURPRISE BOX
    // ==========================================
    const g5 = new THREE.Group();
    {
      const rosetteTex = textureLoader.load('/assets/products/rosette-gift-chest.jpg');
      const boxMat = new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.85, metalness: 0.05 });
      const octGeo = new THREE.CylinderGeometry(2.0, 2.0, 1.6, 8);
      const box = new THREE.Mesh(octGeo, boxMat);
      g5.add(box);

      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(2.02, 0.07, 16, 8),
        new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.95, roughness: 0.18 })
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.8;
      g5.add(rim);

      const rosette = new THREE.Mesh(
        new THREE.PlaneGeometry(1.6, 1.6),
        new THREE.MeshStandardMaterial({ map: rosetteTex, roughness: 0.5 })
      );
      rosette.position.set(0, 0.9, 0);
      rosette.rotation.x = -Math.PI / 2;
      g5.add(rosette);
    }
    productGroups.push(g5);
    scene.add(g5);

    // Interactive Mouse Tracking
    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      mousePosRef.current.targetX = nx;
      mousePosRef.current.targetY = ny;
    };

    const handleMouseDown = (e: MouseEvent) => {
      isDraggingRef.current = true;
      prevDragMouseRef.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseDrag = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const dx = e.clientX - prevDragMouseRef.current.x;
      const dy = e.clientY - prevDragMouseRef.current.y;
      dragRotOffsetRef.current.x += dy * 0.008;
      dragRotOffsetRef.current.y += dx * 0.008;
      prevDragMouseRef.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener('mousemove', handleMouseMove);
    dom.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseDrag);
    window.addEventListener('mouseup', handleMouseUp);

    // Render Loop
    let animId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const time = clock.getElapsedTime();

      // Smooth mouse lerp
      mousePosRef.current.x += (mousePosRef.current.targetX - mousePosRef.current.x) * 0.06;
      mousePosRef.current.y += (mousePosRef.current.targetY - mousePosRef.current.y) * 0.06;

      const p = scrollProgressRef.current;
      const totalCount = productGroups.length;
      const exactPos = p * (totalCount - 1);

      // Stardust particle stream
      const positions = pGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        let z = positions[i * 3 + 2];
        z += pBaseSpeed[i] * 1.6;
        if (z > 14) z = -25;
        positions[i * 3 + 2] = z;
      }
      pGeo.attributes.position.needsUpdate = true;

      // Handle Exploded Layers Interpolation on Frame
      if (framePartsRef.outerFrame && framePartsRef.glass && framePartsRef.photo && framePartsRef.mat && framePartsRef.backing) {
        const targetFrameZ = isExplodedRef.current ? 1.6 : 0;
        const targetGlassZ = isExplodedRef.current ? 0.9 : 0.16;
        const targetPhotoZ = isExplodedRef.current ? 0.0 : 0.02;
        const targetMatZ = isExplodedRef.current ? -0.8 : -0.05;
        const targetBackingZ = isExplodedRef.current ? -1.6 : -0.15;

        framePartsRef.outerFrame.position.z += (targetFrameZ - framePartsRef.outerFrame.position.z) * 0.1;
        framePartsRef.glass.position.z += (targetGlassZ - framePartsRef.glass.position.z) * 0.1;
        framePartsRef.photo.position.z += (targetPhotoZ - framePartsRef.photo.position.z) * 0.1;
        framePartsRef.mat.position.z += (targetMatZ - framePartsRef.mat.position.z) * 0.1;
        framePartsRef.backing.position.z += (targetBackingZ - framePartsRef.backing.position.z) * 0.1;

        // Apply selected finish material to frame rails
        const curFinishMat = framePartsRef.materials ? framePartsRef.materials[selectedFinishRef.current] : null;
        if (curFinishMat) {
          framePartsRef.outerFrame.children.forEach((child) => {
            if ((child as THREE.Mesh).isMesh) {
              (child as THREE.Mesh).material = curFinishMat;
            }
          });
        }
      }

      // Position each 3D product group in zero gravity flight space
      productGroups.forEach((grp, idx) => {
        const diff = idx - exactPos;

        const targetZ = -diff * 14.0;
        grp.position.z += (targetZ - grp.position.z) * 0.12;

        const targetX = diff * 3.5 + mousePosRef.current.x * 1.2;
        grp.position.x += (targetX - grp.position.x) * 0.1;

        const floatY = Math.sin(time * 2.0 + idx * 1.3) * 0.3 + mousePosRef.current.y * 0.6;
        grp.position.y += (floatY - grp.position.y) * 0.1;

        if (idx === activeProductIndexRef.current) {
          const autoSpin = isExplodedRef.current ? 0 : time * 0.25;
          grp.rotation.y = autoSpin + dragRotOffsetRef.current.y + mousePosRef.current.x * 0.35;
          grp.rotation.x = Math.sin(time * 1.1) * 0.08 + dragRotOffsetRef.current.x - mousePosRef.current.y * 0.25;
          grp.rotation.z = Math.cos(time * 0.8) * 0.05;
          grp.scale.set(1.0, 1.0, 1.0);
        } else {
          grp.rotation.y += 0.008;
          grp.scale.set(0.7, 0.7, 0.7);
        }

        const distFromCamera = Math.abs(diff);
        grp.visible = distFromCamera <= 2.2;
      });

      camera.position.x = mousePosRef.current.x * 0.3;
      camera.position.y = mousePosRef.current.y * 0.3;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };

    animate();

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
      dom.removeEventListener('mousemove', handleMouseMove);
      dom.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseDrag);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      pGeo.dispose();
      pMat.dispose();
    };
  }, []);

  const jumpToProduct = (idx: number) => {
    sounds.playPop(520);
    const wrapper = runwayWrapperRef.current;
    if (!wrapper) return;
    const rect = wrapper.getBoundingClientRect();
    const scrollY = window.scrollY || window.pageYOffset;
    const targetScroll =
      scrollY + rect.top + (idx / (RUNWAY_PRODUCTS.length - 1)) * (wrapper.clientHeight - window.innerHeight);
    window.scrollTo({ top: targetScroll, behavior: 'smooth' });
  };

  const handleDefyGravity = () => {
    sounds.playBoing();
    setGravityBoost(true);
    fireConfetti();
    setTimeout(() => setGravityBoost(false), 1600);
  };

  const handleToggleExplode = () => {
    sounds.playPop(480);
    setIsExploded((prev) => !prev);
    if (!isExploded) {
      dragRotOffsetRef.current = { x: 0.25, y: -0.6 }; // tilt to see layers
    }
  };

  const handleAddProduct = () => {
    sounds.playPop(580);
    addToCart({
      id: activeProduct.id,
      title: activeProduct.title,
      category: activeProduct.category,
      variant: selectedFinish.toUpperCase(),
      price: activeProduct.price,
      image: activeProduct.image,
    });
    setIsAdded(true);
    fireConfetti();
    setTimeout(() => setIsAdded(false), 2400);
  };

  return (
    <div ref={runwayWrapperRef} className="airborne-runway-wrapper">
      {/* Sticky Fullscreen 3D Stage */}
      <div
        className="airborne-sticky-stage"
        style={{
          background: activeProduct.glowBg,
          transition: 'background 0.8s ease',
        }}
      >
        {/* WebGL Canvas Background */}
        <div ref={canvasContainerRef} className="airborne-canvas-container" />

        {/* TOP HUD BAR (Positioned with safe clearance below sticky header) */}
        <div className="airborne-top-hud" style={{ marginTop: '12px' }}>
          <div className="airborne-hud-left">
            <div className="airborne-live-beacon">
              <span className="airborne-beacon-ping" />
              <span className="airborne-beacon-dot" />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span className="airborne-hud-title">
                <Sparkles style={{ width: 14, height: 14, color: activeProduct.accentColor }} />
                <span>Zero-Gravity 3D Flight Runway</span>
              </span>
              <span className="airborne-hud-sub">
                Drag to orbit 360° in air • Scroll down to fly between products
              </span>
            </div>
          </div>

          <div className="airborne-hud-right">
            <span className="airborne-step-pill">
              0{activeIndex + 1} / 0{RUNWAY_PRODUCTS.length}
            </span>

            <button
              onClick={toggleAudio}
              className="airborne-sound-btn"
              title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
            >
              {isMuted ? (
                <VolumeX style={{ width: 16, height: 16, color: '#a8a29e' }} />
              ) : (
                <Volume2 style={{ width: 16, height: 16, color: '#b45309' }} />
              )}
            </button>
          </div>
        </div>

        {/* CENTER AIR: Floating 3D Product Interactive HUD Card */}
        <div className="airborne-card-area">
          {/* Left Side: Product Story & Specifications Card */}
          <motion.div
            key={activeProduct.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', damping: 24, stiffness: 200 }}
            className="airborne-flight-card"
          >
            <div className="airborne-card-header">
              <span className="airborne-card-badge">
                <Sparkles style={{ width: 12, height: 12, color: '#b45309' }} />
                <span>{activeProduct.badge}</span>
              </span>
              <span className="airborne-card-category">{activeProduct.category}</span>
            </div>

            <h3 className="airborne-card-title">{activeProduct.title}</h3>

            <p className="airborne-card-desc">{activeProduct.description}</p>

            {/* Interactive Material Finish Switcher (Active on Frame) */}
            {activeProduct.type === 'frame' && (
              <div style={{ marginBottom: 14 }}>
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: 1.2,
                    color: '#78716c',
                    display: 'block',
                    marginBottom: 6,
                  }}
                >
                  Live 3D Finish:
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  {[
                    { id: 'gold', name: '24K Gold', color: '#d4af37' },
                    { id: 'oak', name: 'Nordic Oak', color: '#854d0e' },
                    { id: 'obsidian', name: 'Obsidian', color: '#1c1917' },
                    { id: 'rose', name: 'Rose Gold', color: '#e0a899' },
                  ].map((mat) => (
                    <button
                      key={mat.id}
                      onClick={() => {
                        sounds.playPop(500);
                        setSelectedFinish(mat.id as any);
                      }}
                      style={{
                        padding: '4px 10px',
                        borderRadius: 9999,
                        fontSize: 11,
                        fontWeight: 700,
                        border: selectedFinish === mat.id ? '1.5px solid #b45309' : '1px solid rgba(180, 140, 54, 0.2)',
                        background: selectedFinish === mat.id ? '#fef3c7' : '#ffffff',
                        color: selectedFinish === mat.id ? '#78350f' : '#57534e',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                      }}
                    >
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          backgroundColor: mat.color,
                        }}
                      />
                      <span>{mat.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="airborne-card-specs">
              <Rotate3d style={{ width: 16, height: 16, color: '#b45309', flexShrink: 0 }} />
              <span>{activeProduct.specs}</span>
            </div>

            {/* Price & Action Row */}
            <div className="airborne-card-price-row">
              <div className="airborne-price-block">
                <span className="airborne-price-label">Boutique Price</span>
                <div style={{ display: 'flex', alignItems: 'baseline' }}>
                  <span className="airborne-price-val">
                    ₹{activeProduct.price.toLocaleString('en-IN')}
                  </span>
                  <span className="airborne-price-orig">
                    ₹{activeProduct.originalPrice.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  sounds.playPop(500);
                  onOpenInspect(activeProduct);
                }}
                className="airborne-inspect-btn"
              >
                <Eye style={{ width: 14, height: 14 }} />
                <span>Inspect 360°</span>
              </button>
            </div>

            {/* Add To Bag Primary Button */}
            <button
              onClick={handleAddProduct}
              className={`airborne-add-btn ${isAdded ? 'added' : ''}`}
            >
              {isAdded ? (
                <>
                  <Check style={{ width: 16, height: 16 }} />
                  <span>Added To Atelier Bag!</span>
                </>
              ) : (
                <>
                  <ShoppingBag style={{ width: 16, height: 16 }} />
                  <span>Add To Bag • ₹{activeProduct.price.toLocaleString('en-IN')}</span>
                </>
              )}
            </button>
          </motion.div>

          {/* Right Side: Air Float & Defy Gravity Action Badges */}
          <div className="airborne-side-actions">
            {/* Explode / Deconstruct Layers Button */}
            {activeProduct.type === 'frame' && (
              <button
                onClick={handleToggleExplode}
                className={`airborne-defy-btn ${isExploded ? 'active' : ''}`}
                style={{
                  background: isExploded ? '#b45309' : 'rgba(255, 255, 255, 0.94)',
                  color: isExploded ? '#ffffff' : '#382a1c',
                }}
              >
                <Layers style={{ width: 16, height: 16, color: isExploded ? '#ffffff' : '#b45309' }} />
                <span>{isExploded ? 'Reassemble 3D Frame' : '⚡ Explode 3D Layers'}</span>
              </button>
            )}

            <button
              onClick={handleDefyGravity}
              className={`airborne-defy-btn ${gravityBoost ? 'active' : ''}`}
            >
              <Sparkles style={{ width: 16, height: 16, color: '#d97706' }} />
              <span>{gravityBoost ? 'Zero-G Boost Activated!' : 'Defy Gravity (Lift Higher)'}</span>
            </button>

            <div className="airborne-orbit-hint">
              <Compass style={{ width: 14, height: 14, color: '#b45309' }} />
              <span>Interactive: Drag to rotate in 3D air</span>
            </div>
          </div>
        </div>

        {/* BOTTOM RUNWAY CONTROLS & PRODUCT JUMP PILLS */}
        <div className="airborne-bottom-controls">
          <div className="airborne-scrubber-pills">
            {RUNWAY_PRODUCTS.map((p, idx) => (
              <button
                key={p.id}
                onClick={() => jumpToProduct(idx)}
                className={`airborne-pill-btn ${activeIndex === idx ? 'active' : ''}`}
              >
                <span>0{idx + 1} </span>
                <span>{p.title.split(' ')[0]}</span>
              </button>
            ))}
          </div>

          <div className="airborne-scroll-indicator">
            <span>Scroll down for next floating masterpiece</span>
            <ChevronDown style={{ width: 14, height: 14 }} />
          </div>
        </div>

        {/* Scroll Progress Bar at very bottom */}
        <div className="airborne-scrub-track">
          <div
            className="airborne-scrub-fill"
            style={{ width: `${Math.min(100, scrollProgress * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
};
