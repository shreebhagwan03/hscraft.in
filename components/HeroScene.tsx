'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { sounds } from '@/lib/audio';
import { MagneticButton } from '@/components/MagneticButton';
import {
  Sparkles,
  Sun,
  Eye,
  Compass,
  ShieldCheck,
  Gift,
  Rotate3d,
  Layers,
  ArrowRight,
  Cpu,
  Radio,
} from 'lucide-react';

const fireConfetti = async () => {
  if (typeof window === 'undefined') return;
  try {
    const confettiModule = await import('canvas-confetti');
    const confettiFn = (confettiModule as any).default || confettiModule;
    confettiFn({
      particleCount: 50,
      spread: 65,
      origin: { y: 0.55 },
      colors: ['#d4af37', '#fde047', '#fed7aa', '#ffffff', '#fb7185'],
    });
  } catch {}
};

interface HeroSceneProps {
  onExploreClick: () => void;
  onCustomizeClick: () => void;
}

export const HeroScene: React.FC<HeroSceneProps> = ({
  onExploreClick,
  onCustomizeClick,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zeroG, setZeroG] = useState(false);
  const [lightingPreset, setLightingPreset] = useState<'studio' | 'sunset' | 'cyber' | 'starlight'>('studio');
  const [isBoxOpen, setIsBoxOpen] = useState(false);
  const [interactionTip, setInteractionTip] = useState<string>('Click gift box or frame to interact');

  const zeroGRef = useRef(false);
  const isBoxOpenRef = useRef(false);
  const boxLidGroupRef = useRef<THREE.Group | null>(null);
  const boxGemRef = useRef<THREE.Mesh | null>(null);

  const lightsRef = useRef<{
    ambient?: THREE.AmbientLight;
    key?: THREE.DirectionalLight;
    sky?: THREE.DirectionalLight;
    accent?: THREE.PointLight;
  }>({});

  useEffect(() => {
    zeroGRef.current = zeroG;
  }, [zeroG]);

  useEffect(() => {
    isBoxOpenRef.current = isBoxOpen;
  }, [isBoxOpen]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1200);
    const height = container.clientHeight || (typeof window !== 'undefined' ? Math.max(window.innerHeight, 720) : 800);

    // 1. Scene & Perspective Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0, 13.5);

    // 2. High-performance WebGL Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 3. Cinematic Studio Lighting Setup
    const ambientLight = new THREE.AmbientLight(0xfffbf5, 2.4);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 3.2);
    keyLight.position.set(7, 10, 8);
    scene.add(keyLight);

    const skyFill = new THREE.DirectionalLight(0xe0f2fe, 1.8);
    skyFill.position.set(-8, -4, 6);
    scene.add(skyFill);

    const roseAccent = new THREE.PointLight(0xfecdd3, 2.5, 30);
    roseAccent.position.set(0, 2, 6);
    scene.add(roseAccent);

    const mouseLight = new THREE.PointLight(0xfffaed, 2.8, 14);
    mouseLight.position.set(0, 0, 5);
    scene.add(mouseLight);

    lightsRef.current = { ambient: ambientLight, key: keyLight, sky: skyFill, accent: roseAccent };

    // Floating groups & objects registry
    const floatingObjects: {
      group: THREE.Group | THREE.Mesh;
      basePos: THREE.Vector3;
      baseRot: THREE.Vector3;
      freq: number;
      rotSpeed: number;
      spinVelocity: number;
      type: string;
    }[] = [];

    const liquidOrbs: {
      mesh: THREE.Mesh;
      basePos: THREE.Vector3;
      freq: number;
      phase: number;
    }[] = [];

    // ==========================================
    // A. CENTERPIECE 1: PHOTO FRAME WITH REAL PORTRAIT
    // ==========================================
    const frameGroup = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.92,
      roughness: 0.18,
    });
    const outerBorder = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.0, 0.26), frameMat);
    frameGroup.add(outerBorder);

    // Matboard
    const matBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 3.6),
      new THREE.MeshStandardMaterial({ color: 0xfdfbf7, roughness: 0.95 })
    );
    matBoard.position.z = 0.135;
    frameGroup.add(matBoard);

    // Real Portrait Texture
    const texLoader = new THREE.TextureLoader();
    texLoader.load('/assets/products/couple-portrait.jpg', (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const photoMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.35, 3.15),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      photoMesh.position.z = 0.14;
      frameGroup.add(photoMesh);
    });

    // Anti-Reflective Iridescent Front Glass
    const frontGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 3.6),
      new THREE.MeshPhysicalMaterial({
        roughness: 0.04,
        transmission: 0.95,
        thickness: 0.12,
        iridescence: 0.75,
        iridescenceIOR: 1.3,
        transparent: true,
        opacity: 0.35,
        color: 0xffffff,
      })
    );
    frontGlass.position.z = 0.148;
    frameGroup.add(frontGlass);

    frameGroup.position.set(2.4, 0.4, 1.2);
    frameGroup.rotation.set(0.1, 0.32, -0.05);
    scene.add(frameGroup);

    floatingObjects.push({
      group: frameGroup,
      basePos: new THREE.Vector3(2.4, 0.4, 1.2),
      baseRot: new THREE.Vector3(0.1, 0.32, -0.05),
      freq: 1.05,
      rotSpeed: 0.004,
      spinVelocity: 0,
      type: 'frame',
    });

    // ==========================================
    // B. CENTERPIECE 2: INTERACTIVE VELVET GIFT BOX
    // ==========================================
    const giftBoxGroup = new THREE.Group();
    const boxMat = new THREE.MeshStandardMaterial({
      color: 0xfffcf7,
      roughness: 0.32,
      metalness: 0.08,
    });
    const ribMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.92,
      roughness: 0.16,
    });

    // Box Body
    const boxBase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.8, 2.2), boxMat);
    giftBoxGroup.add(boxBase);

    // Body Ribbons
    const bodyRibX = new THREE.Mesh(new THREE.BoxGeometry(2.24, 1.84, 0.38), ribMat);
    const bodyRibZ = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.84, 2.24), ribMat);
    giftBoxGroup.add(bodyRibX);
    giftBoxGroup.add(bodyRibZ);

    // Separated Box Lid Group (For Interactive Opening Animation)
    const boxLidGroup = new THREE.Group();
    boxLidGroup.position.set(0, 0.95, -1.1); // Hinge pivot at back top
    boxLidGroupRef.current = boxLidGroup;

    const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.32, 2.32), boxMat);
    lidMesh.position.set(0, 0.16, 1.1);
    boxLidGroup.add(lidMesh);

    const lidRibX = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.34, 0.4), ribMat);
    lidRibX.position.set(0, 0.17, 1.1);
    boxLidGroup.add(lidRibX);

    const lidRibZ = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.34, 2.36), ribMat);
    lidRibZ.position.set(0, 0.17, 1.1);
    boxLidGroup.add(lidRibZ);

    const bowMesh = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.09, 16, 32), ribMat);
    bowMesh.position.set(0, 0.38, 1.1);
    bowMesh.rotation.x = Math.PI / 2;
    boxLidGroup.add(bowMesh);

    giftBoxGroup.add(boxLidGroup);

    // Surprise Gem Inside Box (Rises when box opens)
    const gemGeo = new THREE.OctahedronGeometry(0.65, 0);
    const gemMat = new THREE.MeshPhysicalMaterial({
      color: 0xfef08a,
      emissive: 0xd4af37,
      emissiveIntensity: 0.4,
      roughness: 0.05,
      metalness: 0.3,
      transmission: 0.88,
      thickness: 1.2,
    });
    const boxGem = new THREE.Mesh(gemGeo, gemMat);
    boxGem.position.set(0, 0.4, 0);
    boxGemRef.current = boxGem;
    giftBoxGroup.add(boxGem);

    giftBoxGroup.position.set(4.8, -0.6, 0.3);
    giftBoxGroup.rotation.set(-0.12, -0.38, 0.1);
    scene.add(giftBoxGroup);

    floatingObjects.push({
      group: giftBoxGroup,
      basePos: new THREE.Vector3(4.8, -0.6, 0.3),
      baseRot: new THREE.Vector3(-0.12, -0.38, 0.1),
      freq: 0.95,
      rotSpeed: 0.005,
      spinVelocity: 0,
      type: 'gift',
    });

    // ==========================================
    // C. CENTERPIECE 3: 3D TEDDY BEAR / ART TOY FIGURINE
    // ==========================================
    const toyGroup = new THREE.Group();
    const toyMat = new THREE.MeshStandardMaterial({
      color: 0xfefce8,
      roughness: 0.22,
      metalness: 0.18,
    });
    const goldAccentMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.92,
      roughness: 0.15,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0x1c1917,
      roughness: 0.1,
    });

    // Torso
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.75, 24, 24), toyMat);
    torso.scale.set(1.0, 1.2, 0.9);
    toyGroup.add(torso);

    // Heart Badge on chest
    const chestBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 20), goldAccentMat);
    chestBadge.position.set(0, 0.2, 0.7);
    chestBadge.rotation.x = Math.PI / 2;
    toyGroup.add(chestBadge);

    // Head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.68, 24, 24), toyMat);
    head.position.set(0, 1.35, 0);
    toyGroup.add(head);

    // Snout
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), goldAccentMat);
    snout.position.set(0, 1.25, 0.55);
    snout.scale.set(1.0, 0.8, 0.9);
    toyGroup.add(snout);

    // Eyes
    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), eyeMat);
    leftEye.position.set(-0.22, 1.45, 0.58);
    const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), eyeMat);
    rightEye.position.set(0.22, 1.45, 0.58);
    toyGroup.add(leftEye);
    toyGroup.add(rightEye);

    // Ears
    const leftEar = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 16), toyMat);
    leftEar.position.set(-0.55, 1.85, 0);
    const rightEar = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 16), toyMat);
    rightEar.position.set(0.55, 1.85, 0);
    toyGroup.add(leftEar);
    toyGroup.add(rightEar);

    // Arms
    const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.55, 12, 16), toyMat);
    leftArm.position.set(-0.95, 0.1, 0.1);
    leftArm.rotation.z = 0.45;
    const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.55, 12, 16), toyMat);
    rightArm.position.set(0.95, 0.1, 0.1);
    rightArm.rotation.z = -0.45;
    toyGroup.add(leftArm);
    toyGroup.add(rightArm);

    // Legs
    const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.5, 12, 16), toyMat);
    leftLeg.position.set(-0.4, -0.95, 0.1);
    const rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.5, 12, 16), toyMat);
    rightLeg.position.set(0.4, -0.95, 0.1);
    toyGroup.add(leftLeg);
    toyGroup.add(rightLeg);

    toyGroup.position.set(-2.8, -1.1, 1.6);
    toyGroup.rotation.set(0.15, 0.4, -0.08);
    scene.add(toyGroup);

    floatingObjects.push({
      group: toyGroup,
      basePos: new THREE.Vector3(-2.8, -1.1, 1.6),
      baseRot: new THREE.Vector3(0.15, 0.4, -0.08),
      freq: 1.15,
      rotSpeed: 0.007,
      spinVelocity: 0,
      type: 'toy',
    });

    // ==========================================
    // D. CENTERPIECE 4: MULTIFACETED OPTICAL CRYSTAL
    // ==========================================
    const crystalGeo = new THREE.OctahedronGeometry(0.9, 0);
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: 0xfef08a,
      emissive: 0xd4af37,
      emissiveIntensity: 0.35,
      roughness: 0.06,
      metalness: 0.35,
      transmission: 0.9,
      thickness: 1.4,
      reflectivity: 0.95,
    });
    const crystalMesh = new THREE.Mesh(crystalGeo, crystalMat);
    crystalMesh.position.set(0.4, -2.1, 1.5);
    scene.add(crystalMesh);

    floatingObjects.push({
      group: crystalMesh,
      basePos: new THREE.Vector3(0.4, -2.1, 1.5),
      baseRot: new THREE.Vector3(0.3, 0.2, 0),
      freq: 1.35,
      rotSpeed: 0.012,
      spinVelocity: 0,
      type: 'crystal',
    });

    // ==========================================
    // E. CELESTIAL HALO RING & IRIDESCENT ORBS
    // ==========================================
    const ringGeo = new THREE.TorusGeometry(3.8, 0.026, 16, 90);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xd4af37, transparent: true, opacity: 0.4 });
    const haloRing = new THREE.Mesh(ringGeo, ringMat);
    haloRing.rotation.x = Math.PI / 2.2;
    haloRing.position.set(2.2, -2.2, 0);
    scene.add(haloRing);

    // Glass & Pearl Floating Orbs
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.05,
      metalness: 0.1,
      transmission: 0.92,
      thickness: 1.5,
      ior: 1.52,
      iridescence: 1.0,
      iridescenceIOR: 1.35,
      transparent: true,
      opacity: 0.85,
    });
    const pearlMat = new THREE.MeshPhysicalMaterial({
      color: 0xfef9ee,
      roughness: 0.15,
      metalness: 0.45,
      iridescence: 0.6,
      iridescenceIOR: 1.4,
    });

    const orbCount = 14;
    for (let i = 0; i < orbCount; i++) {
      const radius = 0.3 + Math.random() * 0.45;
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 24), i % 2 === 0 ? glassMat : pearlMat);
      const angle = (i / orbCount) * Math.PI * 2;
      const dist = 2.6 + Math.random() * 3.2;
      const x = 1.8 + Math.cos(angle) * dist + (Math.random() - 0.5) * 0.8;
      const y = Math.sin(angle) * (dist * 0.7) + (Math.random() - 0.5) * 0.8;
      const z = (Math.random() - 0.5) * 3.5;
      mesh.position.set(x, y, z);
      scene.add(mesh);

      liquidOrbs.push({
        mesh,
        basePos: new THREE.Vector3(x, y, z),
        freq: 0.8 + Math.random() * 1.2,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // ==========================================
    // F. 350+ FLOATING GOLDEN STARDUST PARTICLES
    // ==========================================
    const particleCount = 350;
    const particleGeo = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount * 3; i += 3) {
      particlePositions[i] = (Math.random() - 0.5) * 26;
      particlePositions[i + 1] = (Math.random() - 0.5) * 18;
      particlePositions[i + 2] = (Math.random() - 0.5) * 16;
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0xd4af37,
      size: 0.065,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
    });
    const particlePoints = new THREE.Points(particleGeo, particleMat);
    scene.add(particlePoints);

    // ==========================================
    // G. MOUSE TRACKING, PARALLAX & RAYCASTER
    // ==========================================
    const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-999, -999);
    let scrollYOffset = 0;

    const onPointerMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      mouse.targetX = x * 2.2;
      mouse.targetY = y * 1.6;
      pointer.x = x;
      pointer.y = y;
    };

    const onScroll = () => {
      scrollYOffset = window.scrollY;
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    const onClick = () => {
      raycaster.setFromCamera(pointer, camera);
      const targets = floatingObjects.map((o) => o.group);
      const intersects = raycaster.intersectObjects(targets, true);

      if (intersects.length > 0) {
        let hitGroup: THREE.Object3D | null = intersects[0].object;
        while (hitGroup && hitGroup.parent && hitGroup.parent !== scene) {
          hitGroup = hitGroup.parent;
        }

        const match = floatingObjects.find((o) => o.group === hitGroup);
        if (match) {
          if (match.type === 'gift') {
            // Interactive Gift Box Opening!
            sounds.playChime();
            fireConfetti();
            setIsBoxOpen((prev) => {
              const next = !prev;
              setInteractionTip(next ? 'Gift Unboxed! Multifaceted crystal keepsake revealed' : 'Gift Box closed. Click again to unbox');
              return next;
            });
            match.spinVelocity = 0.08;
          } else if (match.type === 'toy') {
            sounds.playBoing();
            setInteractionTip('Teddy Bear boing jump triggered!');
            match.spinVelocity = 0.22;
            match.basePos.y += 0.9;
            setTimeout(() => {
              match.basePos.y -= 0.9;
            }, 650);
          } else if (match.type === 'frame') {
            sounds.playPop(520);
            setInteractionTip('3D Photo Frame 360° pirouette!');
            match.spinVelocity = 0.25;
          } else {
            sounds.playPop(640);
            match.spinVelocity = 0.2;
          }
        }
      }
    };

    window.addEventListener('mousemove', onPointerMove);
    container.addEventListener('click', onClick);

    // Responsive Resize
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || Math.max(window.innerHeight, 720);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // ==========================================
    // H. ANIMATION LOOP & SCROLL DEPTH
    // ==========================================
    const clock = new THREE.Clock();
    let animId: number;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Smooth mouse damping
      mouse.x += (mouse.targetX - mouse.x) * 0.05;
      mouse.y += (mouse.targetY - mouse.y) * 0.05;

      // Camera position reacts to mouse parallax + scroll depth!
      const scrollFactor = Math.min(scrollYOffset / 800, 1);
      camera.position.x = mouse.x * 0.8 + scrollFactor * 1.5;
      camera.position.y = mouse.y * 0.6 - scrollFactor * 2.2;
      camera.position.z = 13.5 - scrollFactor * 4.0;
      camera.lookAt(0, -scrollFactor * 1.5, 0);

      mouseLight.position.set(mouse.x * 4, mouse.y * 4, 4.5);

      // Animate Lid opening if box is open
      if (boxLidGroupRef.current) {
        const targetRotX = isBoxOpenRef.current ? -1.3 : 0;
        boxLidGroupRef.current.rotation.x += (targetRotX - boxLidGroupRef.current.rotation.x) * 0.12;
      }
      if (boxGemRef.current) {
        const targetGemY = isBoxOpenRef.current ? 1.6 : 0.4;
        boxGemRef.current.position.y += (targetGemY - boxGemRef.current.position.y) * 0.1;
        boxGemRef.current.rotation.y += 0.02;
        boxGemRef.current.rotation.x += 0.01;
      }

      // Animate floating items
      floatingObjects.forEach((item) => {
        const floatOffset = Math.sin(elapsed * item.freq) * 0.24;
        const currentZeroG = zeroGRef.current;
        const targetY = currentZeroG
          ? item.basePos.y + Math.sin(elapsed * 1.5) * 1.8 + 2.0
          : item.basePos.y + floatOffset;

        item.group.position.y += (targetY - item.group.position.y) * 0.06;

        if (item.spinVelocity > 0.001) {
          item.group.rotation.y += item.spinVelocity;
          item.spinVelocity *= 0.94;
        } else {
          item.group.rotation.y += item.rotSpeed;
        }
      });

      // Animate liquid orbs
      liquidOrbs.forEach((orb) => {
        const currentZeroG = zeroGRef.current;
        const lift = currentZeroG ? 2.5 : 0;
        const floatY = Math.sin(elapsed * orb.freq + orb.phase) * 0.38 + lift;
        orb.mesh.position.y += (orb.basePos.y + floatY - orb.mesh.position.y) * 0.08;
      });

      haloRing.rotation.z += 0.002;
      particlePoints.rotation.y += 0.0008;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      container.removeEventListener('click', onClick);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, []);

  const toggleZeroG = () => {
    sounds.playWhoosh();
    setZeroG((prev) => !prev);
  };

  const cycleLighting = () => {
    sounds.playPop(520);
    const presets: ('studio' | 'sunset' | 'cyber' | 'starlight')[] = ['studio', 'sunset', 'cyber', 'starlight'];
    const nextIdx = (presets.indexOf(lightingPreset) + 1) % presets.length;
    const next = presets[nextIdx];
    setLightingPreset(next);

    const lights = lightsRef.current;
    if (!lights.ambient || !lights.key || !lights.sky || !lights.accent) return;

    if (next === 'sunset') {
      lights.ambient.color.setHex(0xfef3c7);
      lights.key.color.setHex(0xfb923c);
      lights.sky.color.setHex(0xf43f5e);
      lights.accent.color.setHex(0xfbbf24);
    } else if (next === 'cyber') {
      lights.ambient.color.setHex(0xf5f3ff);
      lights.key.color.setHex(0x38bdf8);
      lights.sky.color.setHex(0xa855f7);
      lights.accent.color.setHex(0xec4899);
    } else if (next === 'starlight') {
      lights.ambient.color.setHex(0xf8fafc);
      lights.key.color.setHex(0x94a3b8);
      lights.sky.color.setHex(0x64748b);
      lights.accent.color.setHex(0xd4af37);
    } else {
      // Studio
      lights.ambient.color.setHex(0xfffbf5);
      lights.key.color.setHex(0xfff1dc);
      lights.sky.color.setHex(0xe0f2fe);
      lights.accent.color.setHex(0xfecdd3);
    }
  };

  return (
    <section className="hero-viewport-luxury">
      {/* Three.js Interactive WebGL Canvas */}
      <div ref={containerRef} className="hero-canvas-full" />

      {/* Floating Hero Content Overlay */}
      <div className="hero-content-luxury">
        <div className="hero-tag-pill">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>Real-Time 3D WebGL Atelier</span>
        </div>

        {/* Phase 3 Exact Typography Requirement */}
        <h1 className="hero-heading-main">
          Every Gift Holds <br />
          <span className="gold-italic">A Story.</span>
        </h1>

        <p className="hero-subtext">
          Discover extraordinary gifts, personalized memories and little moments made unforgettable.
        </p>

        {/* Action Button Row: Magnetic Spring CTAs */}
        <div className="hero-cta-group">
          <MagneticButton
            className="btn-luxury-primary"
            onClick={onExploreClick}
            soundFreq={580}
          >
            <Sparkles className="w-4 h-4" />
            <span>Explore The 3D Collection</span>
          </MagneticButton>

          <MagneticButton
            className="btn-luxury-secondary"
            onClick={onCustomizeClick}
            soundFreq={480}
          >
            <Layers className="w-4 h-4" />
            <span>Create Your Own Gift</span>
          </MagneticButton>
        </div>

        {/* Interactive Tip Indicator */}
        <div className="hero-interaction-indicator">
          <Rotate3d className="w-3.5 h-3.5 text-amber-600 animate-spin" style={{ animationDuration: '6s' }} />
          <span>{interactionTip}</span>
        </div>

        {/* 3D Scene Controls HUD */}
        <div className="hero-hud-controls">
          <button
            className={`hud-pill-btn ${zeroG ? 'active' : ''}`}
            onClick={toggleZeroG}
            title="Toggle Weightless Physics"
          >
            <Compass className="w-3.5 h-3.5 text-amber-600" />
            <span>{zeroG ? 'Zero-G: ACTIVE' : 'Zero-G Physics'}</span>
          </button>

          <button
            className="hud-pill-btn"
            onClick={cycleLighting}
            title="Switch Studio Lighting Mood"
          >
            <Sun className="w-3.5 h-3.5 text-amber-600" />
            <span>Mood: {lightingPreset.toUpperCase()}</span>
          </button>
        </div>

        {/* Trust Badges */}
        <div className="hero-trust-row">
          <div className="trust-item">
            <ShieldCheck className="w-4 h-4 text-amber-500" />
            <span>Museum-Grade Optics</span>
          </div>
          <div className="trust-item">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>24K Gold & Natural Oak</span>
          </div>
          <div className="trust-item">
            <Compass className="w-4 h-4 text-amber-500" />
            <span>120 FPS Real-Time 3D</span>
          </div>
        </div>
      </div>
    </section>
  );
};
