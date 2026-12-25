'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Rotate3d, ZoomIn, ZoomOut, RefreshCw, Eye } from 'lucide-react';
import { Template3DConfig, UniversalTemplate } from '@/lib/personalization-schema';

export interface ThreeDProductPreviewProps {
  template: UniversalTemplate;
  config: Template3DConfig;
  frontPreviewUrl: string;
  backPreviewUrl?: string;
  widthInches: number;
  heightInches: number;
  thicknessMm: number;
  materialPreset: Template3DConfig['materialPreset'];
  materialLabel?: string;
}

const MATERIAL_STYLES: Record<
  Template3DConfig['materialPreset'],
  { color: number; metalness: number; roughness: number; clearcoat: number; transmission: number }
> = {
  acrylic: { color: 0xeff6ff, metalness: 0.06, roughness: 0.06, clearcoat: 1.0, transmission: 0.65 },
  wood: { color: 0xa47148, metalness: 0.08, roughness: 0.62, clearcoat: 0.25, transmission: 0 },
  metal: { color: 0xd4af37, metalness: 0.9, roughness: 0.2, clearcoat: 0.85, transmission: 0 },
  gloss: { color: 0xf8fafc, metalness: 0.12, roughness: 0.08, clearcoat: 1.0, transmission: 0 },
  matte: { color: 0x334155, metalness: 0.05, roughness: 0.8, clearcoat: 0.05, transmission: 0 },
};

export const ThreeDProductPreview: React.FC<ThreeDProductPreviewProps> = ({
  template,
  config,
  frontPreviewUrl,
  backPreviewUrl,
  widthInches,
  heightInches,
  thicknessMm,
  materialPreset,
  materialLabel,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  const [webglFailed, setWebglFailed] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [viewMode, setViewMode] = useState<'front' | 'angle' | 'edge' | 'back'>('angle');

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !config.enabled) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let frameId = 0;

    try {
      const width = el.clientWidth || 440;
      const height = 360;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
      camera.position.set(1.6, 0.6, 5.4);
      cameraRef.current = camera;

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      el.innerHTML = '';
      el.appendChild(renderer.domElement);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.07;
      controls.minDistance = 2.6;
      controls.maxDistance = 9.5;
      controls.autoRotate = autoRotate;
      controls.autoRotateSpeed = 1.4;
      controlsRef.current = controls;

      // Studio 3-point lighting
      scene.add(new THREE.AmbientLight(0xffffff, 2.2));
      const keyLight = new THREE.DirectionalLight(0xfff5ea, 2.8);
      keyLight.position.set(5, 7, 6);
      scene.add(keyLight);
      const fillLight = new THREE.DirectionalLight(0xe0f2fe, 1.8);
      fillLight.position.set(-5, -2, 4);
      scene.add(fillLight);
      const rimLight = new THREE.DirectionalLight(0xffffff, 1.5);
      rimLight.position.set(0, 4, -6);
      scene.add(rimLight);

      const safeW = Math.max(1, widthInches || 8);
      const safeH = Math.max(1, heightInches || 8);
      const maxDim = Math.max(safeW, safeH);
      const w3d = (safeW / maxDim) * 2.8;
      const h3d = (safeH / maxDim) * 2.8;
      const depth3d = Math.max(0.06, Math.min(0.42, (thicknessMm || 6) * 0.018));

      const loader = new THREE.TextureLoader();
      const frontTex = frontPreviewUrl ? loader.load(frontPreviewUrl) : null;
      if (frontTex) {
        frontTex.colorSpace = THREE.SRGBColorSpace;
        frontTex.anisotropy = 4;
      }
      const backSrc = config.allowFrontBack && backPreviewUrl ? backPreviewUrl : '';
      const backTex = backSrc ? loader.load(backSrc) : null;
      if (backTex) {
        backTex.colorSpace = THREE.SRGBColorSpace;
        backTex.anisotropy = 4;
      }

      const style = MATERIAL_STYLES[materialPreset] || MATERIAL_STYLES.acrylic;
      const edgeHex = config.edgeColorHex ? new THREE.Color(config.edgeColorHex).getHex() : style.color;

      const edgeMat = new THREE.MeshPhysicalMaterial({
        color: edgeHex,
        metalness: style.metalness,
        roughness: style.roughness,
        clearcoat: style.clearcoat,
        transparent: materialPreset === 'acrylic',
        opacity: materialPreset === 'acrylic' ? 0.88 : 1,
      });

      const backPlaneMat = backTex
        ? new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.3, metalness: 0.05 })
        : new THREE.MeshStandardMaterial({
            color: materialPreset === 'wood' ? 0x5c4033 : 0xf1f5f9,
            roughness: 0.65,
          });

      const frontPlaneMat = frontTex
        ? new THREE.MeshPhysicalMaterial({
            map: frontTex,
            roughness: materialPreset === 'matte' ? 0.72 : 0.14,
            clearcoat: materialPreset === 'acrylic' || materialPreset === 'gloss' ? 0.9 : 0.1,
            metalness: 0.02,
          })
        : edgeMat;

      const root = new THREE.Group();
      scene.add(root);

      if (config.modelType === 'clock-disc') {
        const radius = Math.min(w3d, h3d) * 0.5;
        const cylGeo = new THREE.CylinderGeometry(radius, radius, depth3d, 64);
        const cyl = new THREE.Mesh(cylGeo, [edgeMat, frontPlaneMat, backPlaneMat]);
        cyl.rotation.x = Math.PI / 2;
        if (frontTex) {
          // Align clock artwork upright
          cyl.rotation.z = 0;
        }
        root.add(cyl);
      } else {
        // Core slab (+X right, +Y up, +Z front)
        const slabGeo = new THREE.BoxGeometry(w3d, h3d, depth3d);
        const slabMats = [edgeMat, edgeMat, edgeMat, edgeMat, frontPlaneMat, backPlaneMat];
        const slab = new THREE.Mesh(slabGeo, slabMats);
        root.add(slab);

        if (config.modelType === 'framed-board' || config.modelType === 'nameplate-plaque') {
          const borderThick = 0.13;
          const frameDepth = depth3d + 0.06;
          const frameMat = new THREE.MeshStandardMaterial({
            color: edgeHex,
            metalness: style.metalness,
            roughness: style.roughness,
          });
          const topBar = new THREE.Mesh(new THREE.BoxGeometry(w3d + borderThick * 2, borderThick, frameDepth), frameMat);
          topBar.position.set(0, h3d / 2 + borderThick / 2, 0.01);
          const botBar = topBar.clone();
          botBar.position.set(0, -(h3d / 2 + borderThick / 2), 0.01);
          const leftBar = new THREE.Mesh(new THREE.BoxGeometry(borderThick, h3d, frameDepth), frameMat);
          leftBar.position.set(-(w3d / 2 + borderThick / 2), 0, 0.01);
          const rightBar = leftBar.clone();
          rightBar.position.set(w3d / 2 + borderThick / 2, 0, 0.01);
          root.add(topBar, botBar, leftBar, rightBar);
        }

        if (config.modelType === 'keychain-slab') {
          const ringGeo = new THREE.TorusGeometry(0.18, 0.032, 16, 40);
          const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.12 });
          const ring = new THREE.Mesh(ringGeo, chromeMat);
          ring.position.set(0, h3d / 2 + 0.16, 0);
          root.add(ring);
        }
      }

      const handleResize = () => {
        if (!el || !renderer) return;
        const nextW = el.clientWidth || 440;
        camera.aspect = nextW / height;
        camera.updateProjectionMatrix();
        renderer.setSize(nextW, height);
      };
      window.addEventListener('resize', handleResize);

      const animate = () => {
        frameId = requestAnimationFrame(animate);
        controls.update();
        renderer?.render(scene, camera);
      };
      animate();

      setWebglFailed(false);

      return () => {
        window.removeEventListener('resize', handleResize);
        cancelAnimationFrame(frameId);
        controls.dispose();
        renderer?.dispose();
      };
    } catch {
      setWebglFailed(true);
      if (renderer) renderer.dispose();
    }
  }, [config, frontPreviewUrl, backPreviewUrl, widthInches, heightInches, thicknessMm, materialPreset]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  const snapCamera = (mode: 'front' | 'angle' | 'edge' | 'back') => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    setViewMode(mode);
    if (mode === 'front') cam.position.set(0, 0, 5.4);
    else if (mode === 'angle') cam.position.set(1.9, 0.7, 5.1);
    else if (mode === 'edge') cam.position.set(4.8, 0.25, 1.4);
    else if (mode === 'back') cam.position.set(0, 0, -5.4);
    ctrl.target.set(0, 0, 0);
    ctrl.update();
  };

  const adjustZoom = (delta: number) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const dir = cam.position.clone().sub(ctrl.target);
    const curDist = dir.length();
    const nextDist = Math.max(2.6, Math.min(9.5, curDist + delta));
    dir.normalize().multiplyScalar(nextDist);
    cam.position.copy(ctrl.target).add(dir);
    ctrl.update();
  };

  // Fallback reliable 2D Proof View if 3D is unnecessary or WebGL unavailable
  if (!config.enabled || webglFailed) {
    return (
      <div
        style={{
          padding: 16,
          borderRadius: 16,
          background: '#faf8f5',
          border: '1px solid #e7e5e4',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <div style={{ fontSize: 12, fontWeight: 800, color: '#78350f', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Eye className="w-4 h-4" />
          <span>Production Proof View ({widthInches}&quot; × {heightInches}&quot;)</span>
        </div>
        {frontPreviewUrl && (
          <img
            src={frontPreviewUrl}
            alt="Production Front Proof"
            style={{
              maxWidth: '100%',
              maxHeight: 340,
              borderRadius: 12,
              boxShadow: '0 10px 28px rgba(0,0,0,0.12)',
              border: '1px solid #e7e5e4',
            }}
          />
        )}
        {config.allowFrontBack && backPreviewUrl && (
          <img
            src={backPreviewUrl}
            alt="Production Back Proof"
            style={{
              maxWidth: '100%',
              maxHeight: 240,
              borderRadius: 12,
              boxShadow: '0 8px 20px rgba(0,0,0,0.1)',
              border: '1px solid #e7e5e4',
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div
      style={{
        borderRadius: 16,
        background: 'radial-gradient(circle at 50% 35%, #fffbeb 0%, #f5f5f4 75%)',
        border: '1px solid #e7e5e4',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div
        style={{
          padding: '10px 12px',
          borderBottom: '1px solid rgba(0,0,0,0.06)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 6,
          background: '#ffffff',
        }}
      >
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {(
            [
              ['front', 'Front'],
              ['angle', '3D Angle'],
              ['edge', `${thicknessMm}mm Edge`],
              ...(config.allowFrontBack || template.capabilities.supportsFrontBack ? [['back', 'Back'] as const] : []),
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => snapCamera(id)}
              style={{
                padding: '5px 10px',
                borderRadius: 8,
                border: viewMode === id ? '1.5px solid #b45309' : '1px solid #e7e5e4',
                background: viewMode === id ? '#fef3c7' : '#ffffff',
                color: viewMode === id ? '#78350f' : '#57534e',
                fontSize: 11,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          <button
            type="button"
            title="Zoom In"
            onClick={() => adjustZoom(-0.7)}
            style={{
              padding: '5px 8px',
              borderRadius: 8,
              border: '1px solid #e7e5e4',
              background: '#ffffff',
              cursor: 'pointer',
            }}
          >
            <ZoomIn className="w-3.5 h-3.5 text-stone-700" />
          </button>
          <button
            type="button"
            title="Zoom Out"
            onClick={() => adjustZoom(0.7)}
            style={{
              padding: '5px 8px',
              borderRadius: 8,
              border: '1px solid #e7e5e4',
              background: '#ffffff',
              cursor: 'pointer',
            }}
          >
            <ZoomOut className="w-3.5 h-3.5 text-stone-700" />
          </button>
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            style={{
              padding: '5px 9px',
              borderRadius: 8,
              border: '1px solid #e7e5e4',
              background: autoRotate ? '#fef3c7' : '#ffffff',
              color: autoRotate ? '#78350f' : '#57534e',
              fontSize: 11,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              cursor: 'pointer',
            }}
          >
            <RefreshCw className="w-3 h-3" />
            <span>Spin</span>
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        style={{
          width: '100%',
          height: 360,
          cursor: 'grab',
          touchAction: 'none',
        }}
      />

      <div
        style={{
          padding: '8px 14px',
          background: '#ffffff',
          borderTop: '1px solid rgba(0,0,0,0.06)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 8,
          fontSize: 11.5,
          color: '#57534e',
          fontWeight: 700,
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#92400e' }}>
          <Rotate3d className="w-3.5 h-3.5" />
          Drag to orbit • Scroll/Pinch to zoom
        </span>
        <span>
          {widthInches}&quot; × {heightInches}&quot; • {thicknessMm}mm {materialLabel || materialPreset}
        </span>
      </div>
    </div>
  );
};
