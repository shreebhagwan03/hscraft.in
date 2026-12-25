'use client';

export interface DetectedFaceCropResult {
  faceCenter: { x: number; y: number } | null;
  recommendedOffsetX: number;
  recommendedOffsetY: number;
  recommendedScale: number;
  faceCount: number;
  method: 'native-detector' | 'center-fallback';
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function detectSmartFacePlacement(
  photoSrc: string
): Promise<DetectedFaceCropResult> {
  if (typeof window === 'undefined' || !photoSrc) {
    return {
      faceCenter: null,
      recommendedOffsetX: 0,
      recommendedOffsetY: 0,
      recommendedScale: 1,
      faceCount: 0,
      method: 'center-fallback',
    };
  }

  const img = await loadImg(photoSrc);
  if (!img || !img.naturalWidth || !img.naturalHeight) {
    return {
      faceCenter: null,
      recommendedOffsetX: 0,
      recommendedOffsetY: 0,
      recommendedScale: 1,
      faceCount: 0,
      method: 'center-fallback',
    };
  }

  const w = img.naturalWidth;
  const h = img.naturalHeight;
  let boxes: Array<{ x: number; y: number; width: number; height: number }> = [];
  let method: DetectedFaceCropResult['method'] = 'center-fallback';

  if (typeof (window as any).FaceDetector === 'function') {
    try {
      const nativeDet = new (window as any).FaceDetector({ fastMode: true, maxDetectedFaces: 8 });
      const faces = await nativeDet.detect(img);
      if (Array.isArray(faces) && faces.length > 0) {
        boxes = faces.map((f: any) => ({
          x: f.boundingBox.x / w,
          y: f.boundingBox.y / h,
          width: f.boundingBox.width / w,
          height: f.boundingBox.height / h,
        }));
        method = 'native-detector';
      }
    } catch {
      // Fall back cleanly
    }
  }

  if (boxes.length === 0) {
    return {
      faceCenter: null,
      recommendedOffsetX: 0,
      recommendedOffsetY: 0,
      recommendedScale: 1,
      faceCount: 0,
      method: 'center-fallback',
    };
  }

  const minX = Math.min(...boxes.map((b) => b.x));
  const minY = Math.min(...boxes.map((b) => b.y));
  const maxX = Math.max(...boxes.map((b) => b.x + b.width));
  const maxY = Math.max(...boxes.map((b) => b.y + b.height));
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  return {
    faceCenter: { x: cx, y: cy },
    recommendedOffsetX: Math.max(-0.22, Math.min(0.22, Number(((0.5 - cx) * 0.65).toFixed(3)))),
    recommendedOffsetY: Math.max(-0.22, Math.min(0.22, Number(((0.48 - cy) * 0.55).toFixed(3)))),
    recommendedScale: 1,
    faceCount: boxes.length,
    method,
  };
}
