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
  Zap,
  Radio,
  Cpu,
  Orbit,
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
      particleCount: 65,
      spread: 75,
      origin: { y: 0.6 },
      colors: ['#d4af37', '#fde047', '#38bdf8', '#a855f7', '#ffffff'],
    });
  } catch {}
};

export type DimensionMode = 'cyber-gold' | 'neo-tokyo' | 'matrix-obsidian' | 'deep-cosmos';

export const DIMENSIONS: {
  id: DimensionMode;
  name: string;
  tag: string;
  lightColor: number;
  glowColor: string;
  particleColor: number;
}[] = [
  {
    id: 'cyber-gold',
    name: '24K Cyber Gold',
    tag: 'DIMENSION 01 // SOLARIS',
    lightColor: 0xd4af37,
    glowColor: 'radial-gradient(circle at 60% 50%, rgba(212, 175, 55, 0.25) 0%, rgba(254, 251, 246, 0) 70%)',
    particleColor: 0xfde047,
  },
  {
    id: 'neo-tokyo',
    name: 'Neo Prismatic',
    tag: 'DIMENSION 02 // CYBERPUNK',
    lightColor: 0x38bdf8,
    glowColor: 'radial-gradient(circle at 60% 50%, rgba(56, 189, 248, 0.24) 0%, rgba(254, 251, 246, 0) 70%)',
    particleColor: 0x38bdf8,
  },
  {
    id: 'matrix-obsidian',
    name: 'Matrix Obsidian',
    tag: 'DIMENSION 03 // STEALTH',
    lightColor: 0x10b981,
    glowColor: 'radial-gradient(circle at 60% 50%, rgba(16, 185, 129, 0.22) 0%, rgba(254, 251, 246, 0) 70%)',
    particleColor: 0x34d399,
  },
  {
    id: 'deep-cosmos',
    name: 'Deep Cosmos',
    tag: 'DIMENSION 04 // ASTRAL',
    lightColor: 0xa855f7,
    glowColor: 'radial-gradient(circle at 60% 50%, rgba(168, 85, 247, 0.22) 0%, rgba(254, 251, 246, 0) 70%)',
    particleColor: 0xe879f9,
  },
];

export const LUSION_CHAPTERS: (Quick3DProduct & {
  chapterIndex: string;
  themeColor: string;
})[] = [
  {
    id: 'lusion-frame-1',
    chapterIndex: '01 / 05',
    title: 'Royal Champagne 24K Gold Floating Photo Frame',
    category: 'Bespoke Atelier',
    price: 4499,
    originalPrice: 5999,
    image: '/assets/products/royal-gold-frame.jpg',
    badge: 'Atelier Signature',
    specs: '24K Beveled Gold • Dual Museum Glass • Anti-Reflective Clarity',
    description:
      'Engineered with dual optical glass standoffs that make your cherished photograph appear weightlessly suspended in zero gravity.',
    type: 'frame',
    themeColor: '#d4af37',
  },
  {
    id: 'lusion-crystal-2',
    chapterIndex: '02 / 05',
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
    themeColor: '#38bdf8',
  },
  {
    id: 'lusion-hamper-3',
    chapterIndex: '03 / 05',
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
    themeColor: '#e11d48',
  },
  {
    id: 'lusion-toy-4',
    chapterIndex: '04 / 05',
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
    themeColor: '#94a3b8',
  },
  {
    id: 'lusion-lamp-5',
    chapterIndex: '05 / 05',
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
    themeColor: '#f59e0b',
  },
];

interface LusionExperienceProps {
  onOpenInspect: (product: Quick3DProduct) => void;
}

export const LusionExperience: React.FC<LusionExperienceProps> = ({ onOpenInspect }) => {
  const { addToCart, isMuted, toggleAudio } = useCart();
  const pinnedWrapperRef = useRef<HTMLDivElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  const [activeStage, setActiveStage] = useState<number>(0);
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [isExploded, setIsExploded] = useState<boolean>(false);
  const [isScannerActive, setIsScannerActive] = useState<boolean>(true);
  const [activeDimension, setActiveDimension] = useState<DimensionMode>('cyber-gold');
  const [selectedFinish, setSelectedFinish] = useState<'gold' | 'oak' | 'obsidian' | 'rose'>('gold');
  const [isAdded, setIsAdded] = useState<boolean>(false);
  const [gravityBoost, setGravityBoost] = useState<boolean>(false);

  const activeStageRef = useRef<number>(0);
  const scrollProgressRef = useRef<number>(0);
  const scrollVelocityRef = useRef<number>(0);
  const lastScrollYRef = useRef<number>(0);
  const isExplodedRef = useRef<boolean>(false);
  const isScannerActiveRef = useRef<boolean>(true);
  const activeDimensionRef = useRef<DimensionMode>('cyber-gold');
  const selectedFinishRef = useRef<'gold' | 'oak' | 'obsidian' | 'rose'>('gold');

  const mousePosRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const isDraggingRef = useRef(false);
  const prevDragMouseRef = useRef({ x: 0, y: 0 });
  const dragRotOffsetRef = useRef({ x: 0.1, y: -0.35 });

  // 3D Objects Dynamic Refs
  const dynamicLightRef = useRef<THREE.PointLight | null>(null);
  const shockwaveRef = useRef<THREE.Mesh | null>(null);
  const laserBeamRef = useRef<THREE.Mesh | null>(null);
  const shockwaveTriggerRef = useRef<number>(0);

  useEffect(() => {
    isExplodedRef.current = isExploded;
  }, [isExploded]);

  useEffect(() => {
    isScannerActiveRef.current = isScannerActive;
  }, [isScannerActive]);

  useEffect(() => {
    selectedFinishRef.current = selectedFinish;
  }, [selectedFinish]);

  useEffect(() => {
    activeDimensionRef.current = activeDimension;
    const curDim = DIMENSIONS.find((d) => d.id === activeDimension);
    if (curDim && dynamicLightRef.current) {
      dynamicLightRef.current.color.setHex(curDim.lightColor);
    }
  }, [activeDimension]);

  const activeProduct = LUSION_CHAPTERS[activeStage];
  const curDimensionConfig = DIMENSIONS.find((d) => d.id === activeDimension) || DIMENSIONS[0];

  // 1. GSAP ScrollTrigger timeline tracking + velocity calculation
  useEffect(() => {
    const wrapper = pinnedWrapperRef.current;
    if (!wrapper) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: wrapper,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.8,
        onUpdate: (self) => {
          const p = self.progress;
          scrollProgressRef.current = p;
          setScrollProgress(p);

          // Calculate instantaneous scroll velocity for warp streaks
          const currentY = window.scrollY || window.pageYOffset;
          const delta = Math.abs(currentY - lastScrollYRef.current);
          scrollVelocityRef.current = Math.min(delta * 0.12, 4.0);
          lastScrollYRef.current = currentY;

          const total = LUSION_CHAPTERS.length;
          const newIdx = Math.min(Math.floor(p * total), total - 1);
          if (newIdx !== activeStageRef.current) {
            activeStageRef.current = newIdx;
            setActiveStage(newIdx);
            sounds.playPop(440 + newIdx * 50);
          }
        },
      });
    }, wrapper);

    return () => {
      ctx.revert();
    };
  }, []);

  // 2. Three.js Unified Futuristic WebGL Canvas
  useEffect(() => {
    const container = canvasContainerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // A. Scene & Perspective Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0, 11);

    // B. High-Performance ACES Filmic Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // C. Studio & Ambient Lighting
    const ambientLight = new THREE.AmbientLight(0xfffbf5, 2.6);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffedd5, 3.8);
    keyLight.position.set(8, 12, 10);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdbeafe, 2.6);
    rimLight.position.set(-10, -6, 6);
    scene.add(rimLight);

    const dynamicSpot = new THREE.PointLight(0xd4af37, 3.8, 30);
    dynamicSpot.position.set(2, 2, 5);
    scene.add(dynamicSpot);
    dynamicLightRef.current = dynamicSpot;

    const textureLoader = new THREE.TextureLoader();

    // D. 1,400 Futuristic Hyperspace Stardust Particles
    const particleCount = 1400;
    const pGeo = new THREE.BufferGeometry();
    const pPositions = new Float32Array(particleCount * 3);
    const pSpeeds = new Float32Array(particleCount);
    const pOriginals = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      const rx = (Math.random() - 0.5) * 34;
      const ry = (Math.random() - 0.5) * 26;
      const rz = (Math.random() - 0.5) * 44;
      pPositions[i * 3] = rx;
      pPositions[i * 3 + 1] = ry;
      pPositions[i * 3 + 2] = rz;
      pOriginals[i * 3] = rx;
      pOriginals[i * 3 + 1] = ry;
      pOriginals[i * 3 + 2] = rz;
      pSpeeds[i] = 0.025 + Math.random() * 0.06;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xfde047,
      size: 0.055,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
    });
    const particleSwarm = new THREE.Points(pGeo, pMat);
    scene.add(particleSwarm);

    // E. Futuristic 3D Shockwave Torus Ring (Anti-Gravity Burst)
    const shockGeo = new THREE.TorusGeometry(3.5, 0.08, 16, 64);
    const shockMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    });
    const shockwaveMesh = new THREE.Mesh(shockGeo, shockMat);
    shockwaveMesh.scale.set(0.1, 0.1, 0.1);
    scene.add(shockwaveMesh);
    shockwaveRef.current = shockwaveMesh;

    // F. Holographic Scanner Laser Beam Plane
    const laserGeo = new THREE.PlaneGeometry(6.5, 0.06);
    const laserMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const laserBeam = new THREE.Mesh(laserGeo, laserMat);
    laserBeam.position.set(0, 0, 0.5);
    scene.add(laserBeam);
    laserBeamRef.current = laserBeam;

    // G. 3D Models Registry
    const productGroups: THREE.Group[] = [];

    const framePartsRef: {
      outerFrame?: THREE.Group;
      glass?: THREE.Mesh;
      photo?: THREE.Mesh;
      mat?: THREE.Mesh;
      backing?: THREE.Mesh;
      laserConnectors?: THREE.LineSegments;
      materials?: { [key: string]: THREE.Material };
    } = {};

    // ------------------------------------------
    // Model 0: 24K Gold Floating Photo Frame
    // ------------------------------------------
    const g0 = new THREE.Group();
    {
      const photoTex = textureLoader.load('/assets/products/couple-portrait.jpg');
      photoTex.generateMipmaps = true;

      const finishMaterials: { [key: string]: THREE.MeshStandardMaterial } = {
        gold: new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.96, roughness: 0.15 }),
        oak: new THREE.MeshStandardMaterial({ color: 0x854d0e, metalness: 0.05, roughness: 0.72 }),
        obsidian: new THREE.MeshStandardMaterial({ color: 0x1c1917, metalness: 0.45, roughness: 0.28 }),
        rose: new THREE.MeshStandardMaterial({ color: 0xe0a899, metalness: 0.92, roughness: 0.2 }),
      };
      framePartsRef.materials = finishMaterials;

      const outerFrame = new THREE.Group();
      const tRail = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.3, 0.38), finishMaterials.gold);
      tRail.position.set(0, 2.35, 0);
      const bRail = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.3, 0.38), finishMaterials.gold);
      bRail.position.set(0, -2.35, 0);
      const lStile = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.0, 0.38), finishMaterials.gold);
      lStile.position.set(-2.1, 0, 0);
      const rStile = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.0, 0.38), finishMaterials.gold);
      rStile.position.set(2.1, 0, 0);

      outerFrame.add(tRail, bRail, lStile, rStile);
      g0.add(outerFrame);
      framePartsRef.outerFrame = outerFrame;

      // Front Museum Glass with Realistic Reflection
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.28,
        roughness: 0.04,
        transmission: 0.9,
        reflectivity: 0.98,
      });
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 4.7), glassMat);
      glass.position.z = 0.16;
      g0.add(glass);
      framePartsRef.glass = glass;

      // Cherished Photo Artwork (REAL TEXTURE)
      const photoMat = new THREE.MeshStandardMaterial({
        map: photoTex,
        roughness: 0.35,
        metalness: 0.05,
      });
      const photo = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 3.6), photoMat);
      photo.position.z = 0.02;
      g0.add(photo);
      framePartsRef.photo = photo;

      // Ivory Mat Board
      const mat = new THREE.Mesh(
        new THREE.PlaneGeometry(3.9, 4.7),
        new THREE.MeshStandardMaterial({ color: 0xfdfbf7, roughness: 0.95 })
      );
      mat.position.z = -0.05;
      g0.add(mat);
      framePartsRef.mat = mat;

      // Solid Backing
      const backing = new THREE.Mesh(
        new THREE.BoxGeometry(4.0, 4.8, 0.12),
        new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.8 })
      );
      backing.position.z = -0.15;
      g0.add(backing);
      framePartsRef.backing = backing;

      // Soft Floating Contact Shadow
      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(4.2, 1.8),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18 })
      );
      shadow.position.set(0, -3.2, 0);
      shadow.rotation.x = -Math.PI / 2;
      g0.add(shadow);
    }
    productGroups.push(g0);
    scene.add(g0);

    // ------------------------------------------
    // Model 1: Starlight Laser Optical Crystal
    // ------------------------------------------
    const g1 = new THREE.Group();
    {
      const crystalTex = textureLoader.load('/assets/products/crystal-memory-cube.jpg');
      const cubeMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        metalness: 0.05,
        roughness: 0.03,
        transmission: 0.95,
        thickness: 3.2,
        ior: 1.58,
        reflectivity: 0.95,
      });
      const cube = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.2, 3.2), cubeMat);
      g1.add(cube);

      const coreMat = new THREE.MeshStandardMaterial({
        map: crystalTex,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.4,
        roughness: 0.2,
      });
      const core = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 1.8), coreMat);
      g1.add(core);

      const lattice = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.2, 2),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, wireframe: true })
      );
      g1.add(lattice);
    }
    productGroups.push(g1);
    scene.add(g1);

    // ------------------------------------------
    // Model 2: Imperial Velvet Keepsake Trunk
    // ------------------------------------------
    const g2 = new THREE.Group();
    {
      const hamperTex = textureLoader.load('/assets/products/velvet-gift-hamper.jpg');
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 2.4, 2.6),
        new THREE.MeshStandardMaterial({ color: 0x831843, roughness: 0.9, metalness: 0.05 })
      );
      g2.add(box);

      const plaque = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 2.0),
        new THREE.MeshStandardMaterial({ map: hamperTex, roughness: 0.4 })
      );
      plaque.position.set(0, 0, 1.32);
      g2.add(plaque);

      const clasp = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.8, 0.15),
        new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.95, roughness: 0.18 })
      );
      clasp.position.set(0, 0.3, 1.4);
      g2.add(clasp);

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

    // ------------------------------------------
    // Model 3: Mecha Bear Liquid Chrome Art Toy
    // ------------------------------------------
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

    // ------------------------------------------
    // Model 4: Levitating Celestial Moon Lamp
    // ------------------------------------------
    const g4 = new THREE.Group();
    {
      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(1.8, 64, 64),
        new THREE.MeshStandardMaterial({ color: 0xfffaed, emissive: 0xfef3c7, emissiveIntensity: 1.2, roughness: 0.88 })
      );
      g4.add(moon);

      const ringMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.94, roughness: 0.16 });
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.06, 16, 64), ringMat);
      ring1.rotation.x = Math.PI / 3;
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.06, 16, 64), ringMat);
      ring2.rotation.y = Math.PI / 2.6;
      g4.add(ring1, ring2);

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(2.0, 2.2, 0.3, 32),
        new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.8, roughness: 0.25 })
      );
      base.position.y = -2.7;
      g4.add(base);
    }
    productGroups.push(g4);
    scene.add(g4);

    // Mouse Tracking for Interactive 3D Perspective Tilt & Orbital Drag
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

      // Mouse lerp
      mousePosRef.current.x += (mousePosRef.current.targetX - mousePosRef.current.x) * 0.06;
      mousePosRef.current.y += (mousePosRef.current.targetY - mousePosRef.current.y) * 0.06;

      // Scroll velocity decay
      scrollVelocityRef.current *= 0.92;

      const p = scrollProgressRef.current;
      const totalCount = productGroups.length;
      const exactPos = p * (totalCount - 1);

      // 1. Hyperspace Warp Stardust: particles streak along Z when scrolling fast!
      const positions = pGeo.attributes.position.array as Float32Array;
      const warpSpeed = 1.0 + scrollVelocityRef.current * 3.5;
      for (let i = 0; i < particleCount; i++) {
        let z = positions[i * 3 + 2];
        z += pSpeeds[i] * 1.6 * warpSpeed;
        if (z > 14) z = -26;
        positions[i * 3 + 2] = z;

        // Subtle particle magnetic drift
        positions[i * 3] += (pOriginals[i * 3] + mousePosRef.current.x * 2.2 - positions[i * 3]) * 0.015;
        positions[i * 3 + 1] += (pOriginals[i * 3 + 1] + mousePosRef.current.y * 2.2 - positions[i * 3 + 1]) * 0.015;
      }
      pGeo.attributes.position.needsUpdate = true;

      // 2. Holographic Scanner Laser Beam sweep
      if (laserBeamRef.current) {
        if (isScannerActiveRef.current) {
          laserBeamRef.current.visible = true;
          laserBeamRef.current.position.y = Math.sin(time * 2.8) * 2.6;
          laserBeamRef.current.position.x = window.innerWidth > 900 ? 1.8 : 0;
          laserBeamRef.current.rotation.z = Math.sin(time * 1.5) * 0.05;
          const laserMat = laserBeamRef.current.material as THREE.MeshBasicMaterial;
          laserMat.opacity = 0.5 + Math.abs(Math.sin(time * 5.0)) * 0.45;
        } else {
          laserBeamRef.current.visible = false;
        }
      }

      // 3. Shockwave Torus Pulse
      if (shockwaveRef.current) {
        if (shockwaveTriggerRef.current > 0) {
          shockwaveTriggerRef.current -= 0.02;
          const scale = (1.0 - shockwaveTriggerRef.current) * 4.5 + 0.5;
          shockwaveRef.current.scale.set(scale, scale, scale);
          const sMat = shockwaveRef.current.material as THREE.MeshBasicMaterial;
          sMat.opacity = Math.max(0, shockwaveTriggerRef.current * 0.8);
          shockwaveRef.current.position.x = window.innerWidth > 900 ? 1.8 : 0;
        } else {
          const sMat = shockwaveRef.current.material as THREE.MeshBasicMaterial;
          sMat.opacity = 0;
        }
      }

      // 4. Handle Exploded Layers Interpolation on Frame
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

        const curFinishMat = framePartsRef.materials ? framePartsRef.materials[selectedFinishRef.current] : null;
        if (curFinishMat) {
          framePartsRef.outerFrame.children.forEach((child) => {
            if ((child as THREE.Mesh).isMesh) {
              (child as THREE.Mesh).material = curFinishMat;
            }
          });
        }
      }

      // 5. Position each 3D product group in zero gravity flight space
      productGroups.forEach((grp, idx) => {
        const diff = idx - exactPos;

        const targetZ = -diff * 14.0;
        grp.position.z += (targetZ - grp.position.z) * 0.12;

        const targetX = (window.innerWidth > 900 ? 1.8 : 0) + diff * 3.2 + mousePosRef.current.x * 1.0;
        grp.position.x += (targetX - grp.position.x) * 0.1;

        const floatY = Math.sin(time * 2.0 + idx * 1.3) * 0.28 + mousePosRef.current.y * 0.5;
        grp.position.y += (floatY - grp.position.y) * 0.1;

        if (idx === activeStageRef.current) {
          const autoSpin = isExplodedRef.current ? 0 : time * 0.22;
          grp.rotation.y = autoSpin + dragRotOffsetRef.current.y + mousePosRef.current.x * 0.3;
          grp.rotation.x = Math.sin(time * 1.1) * 0.08 + dragRotOffsetRef.current.x - mousePosRef.current.y * 0.22;
          grp.rotation.z = Math.cos(time * 0.8) * 0.05;
          grp.scale.set(1.0, 1.0, 1.0);
        } else {
          grp.rotation.y += 0.008;
          grp.scale.set(0.7, 0.7, 0.7);
        }

        const distFromCamera = Math.abs(diff);
        grp.visible = distFromCamera <= 2.2;
      });

      camera.position.x = mousePosRef.current.x * 0.25;
      camera.position.y = mousePosRef.current.y * 0.25;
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

  const jumpToStage = (idx: number) => {
    sounds.playPop(520);
    const wrapper = pinnedWrapperRef.current;
    if (!wrapper) return;
    const rect = wrapper.getBoundingClientRect();
    const scrollY = window.scrollY || window.pageYOffset;
    const targetScroll =
      scrollY + rect.top + (idx / (LUSION_CHAPTERS.length - 1)) * (wrapper.clientHeight - window.innerHeight);
    window.scrollTo({ top: targetScroll, behavior: 'smooth' });
  };

  const handleDefyGravity = () => {
    sounds.playBoing();
    setGravityBoost(true);
    shockwaveTriggerRef.current = 1.0;
    fireConfetti();
    setTimeout(() => setGravityBoost(false), 1600);
  };

  const handleToggleExplode = () => {
    sounds.playPop(480);
    setIsExploded((prev) => !prev);
    if (!isExploded) {
      dragRotOffsetRef.current = { x: 0.25, y: -0.6 };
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
    <div ref={pinnedWrapperRef} className="airborne-runway-wrapper" style={{ height: '520vh' }}>
      {/* Sticky Fullscreen 3D Stage */}
      <div
        className="airborne-sticky-stage"
        style={{
          background: curDimensionConfig.glowColor,
          transition: 'background 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Three.js Canvas */}
        <div ref={canvasContainerRef} className="airborne-canvas-container" />

        {/* TOP SCI-FI HUD BAR */}
        <div className="airborne-top-hud">
          <div className="airborne-hud-left">
            <div className="airborne-live-beacon">
              <span className="airborne-beacon-ping" style={{ backgroundColor: activeProduct.themeColor }} />
              <span className="airborne-beacon-dot" style={{ backgroundColor: activeProduct.themeColor }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span className="airborne-hud-title">
                <Cpu style={{ width: 14, height: 14, color: activeProduct.themeColor }} />
                <span>Zero-Gravity Holographic Studio</span>
              </span>
              <span className="airborne-hud-sub">
                // TELEMETRY: 60 FPS • ZERO_G: ACTIVE • SCROLL TO WARP SPEED
              </span>
            </div>
          </div>

          <div className="airborne-hud-right">
            {/* Dimension Preset Switcher */}
            <div style={{ display: 'flex', gap: 4, background: 'rgba(255, 255, 255, 0.7)', padding: '2px', borderRadius: 9999, border: '1px solid rgba(180, 140, 54, 0.2)' }}>
              {DIMENSIONS.map((dim) => (
                <button
                  key={dim.id}
                  onClick={() => {
                    sounds.playPop(520);
                    setActiveDimension(dim.id);
                  }}
                  title={dim.name}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 9999,
                    fontSize: 10,
                    fontWeight: 800,
                    cursor: 'pointer',
                    border: 'none',
                    background: activeDimension === dim.id ? '#1c1917' : 'transparent',
                    color: activeDimension === dim.id ? '#ffffff' : '#78716c',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {dim.name.split(' ')[0]}
                </button>
              ))}
            </div>

            <span className="airborne-step-pill">
              {activeProduct.chapterIndex}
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

        {/* CENTER AIR: Floating Glassmorphism Product Card & Controls */}
        <div className="airborne-card-area">
          {/* Left Side: Floating Editorial Card with Framer Motion */}
          <motion.div
            key={activeProduct.id}
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ type: 'spring', damping: 24, stiffness: 200 }}
            className="airborne-flight-card"
          >
            <div className="airborne-card-header">
              <span className="airborne-card-badge">
                <Sparkles style={{ width: 12, height: 12, color: '#b45309' }} />
                <span>{activeProduct.badge}</span>
              </span>
              <span className="airborne-card-category" style={{ fontFamily: 'monospace' }}>
                {curDimensionConfig.tag}
              </span>
            </div>

            <h3 className="airborne-card-title">{activeProduct.title}</h3>

            <p className="airborne-card-desc">{activeProduct.description}</p>

            {/* Material Finish Switcher (Active on Frame) */}
            {activeProduct.type === 'frame' && (
              <div style={{ marginBottom: 14 }}>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    fontFamily: 'monospace',
                    textTransform: 'uppercase',
                    letterSpacing: 1.2,
                    color: '#78716c',
                    display: 'block',
                    marginBottom: 6,
                  }}
                >
                  // MATERIAL_PBR_MATRIX:
                </span>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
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

          {/* Right Side: Futuristic Action Controls */}
          <div className="airborne-side-actions">
            {/* Holographic Laser Scanner Toggle */}
            <button
              onClick={() => {
                sounds.playPop(520);
                setIsScannerActive((prev) => !prev);
              }}
              className="airborne-defy-btn"
              style={{
                background: isScannerActive ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255, 255, 255, 0.92)',
                borderColor: isScannerActive ? '#38bdf8' : 'rgba(212, 175, 55, 0.45)',
                color: isScannerActive ? '#0284c7' : '#382a1c',
              }}
            >
              <Radio style={{ width: 16, height: 16, color: isScannerActive ? '#0284c7' : '#b45309' }} />
              <span>{isScannerActive ? 'Laser Scanner: ACTIVE' : 'Enable Laser Scanner'}</span>
            </button>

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

            {/* Anti-Gravity Shockwave Burst Button */}
            <button
              onClick={handleDefyGravity}
              className={`airborne-defy-btn ${gravityBoost ? 'active' : ''}`}
            >
              <Zap style={{ width: 16, height: 16, color: '#d97706' }} />
              <span>{gravityBoost ? '⚡ Shockwave Pulse Fired!' : 'Anti-Gravity Shockwave'}</span>
            </button>

            <div className="airborne-orbit-hint" style={{ fontFamily: 'monospace' }}>
              <Compass style={{ width: 14, height: 14, color: '#b45309' }} />
              <span>// 360° DRAG ORBIT ENGINE</span>
            </div>
          </div>
        </div>

        {/* BOTTOM RUNWAY CONTROLS & PRODUCT JUMP PILLS */}
        <div className="airborne-bottom-controls">
          <div className="airborne-scrubber-pills">
            {LUSION_CHAPTERS.map((p, idx) => (
              <button
                key={p.id}
                onClick={() => jumpToStage(idx)}
                className={`airborne-pill-btn ${activeStage === idx ? 'active' : ''}`}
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
