'use client';

export interface DetectedFaceCropResult {
  faceCenter: { x: number; y: number } | null; // 0..1 normalized center of faces
  recommendedOffsetX: number; // -0.45..0.45 shift to center faces inside slot
  recommendedOffsetY: number;
  recommendedScale: number;
  faceCount: number;
  method: 'mediapipe' | 'native-detector' | 'center-fallback';
}

let mpDetectorPromise: Promise<any | null> | null = null;

async function getMediaPipeFaceDetector(): Promise<any | null> {
  if (typeof window === 'undefined') return null;
  if (mpDetectorPromise) return mpDetectorPromise;

  mpDetectorPromise = (async () => {
    try {
      const vision = await import('@mediapipe/tasks-vision');
      const { FaceDetector, FilesetResolver } = vision;
      const fileset = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm'
      );
      const detector = await FaceDetector.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite',
          delegate: 'CPU',
        },
        runningMode: 'IMAGE',
        minDetectionConfidence: 0.45,
      });
      return detector;
    } catch {
      return null;
    }
  })();

  return mpDetectorPromise;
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

/**
 * Runs AI Face Detection (MediaPipe BlazeFace -> Native Chrome FaceDetector -> safe portrait fallback)
 * and calculates smart centered offsets for single & group photos without cutting heads/faces.
 */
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

  // 1. MediaPipe FaceDetector
  try {
    const detector = await getMediaPipeFaceDetector();
    if (detector) {
      const result = detector.detect(img);
      const detections = result?.detections || [];
      if (detections.length > 0) {
        boxes = detections
          .map((d: any) => d.boundingBox)
          .filter(Boolean)
          .map((b: any) => ({
            x: (b.originX || 0) / w,
            y: (b.originY || 0) / h,
            width: (b.width || 0) / w,
            height: (b.height || 0) / h,
          }));
        method = 'mediapipe';
      }
    }
  } catch {
    // Fallback cleanly below
  }

  // 2. Native Browser FaceDetector API fallback
  if (boxes.length === 0 && typeof (window as any).FaceDetector === 'function') {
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
      // Fallback below
    }
  }

  if (boxes.length === 0) {
    // Portrait aspect bias slightly upward so heads are never cropped out
    const isPortrait = h > w * 1.1;
    return {
      faceCenter: { x: 0.5, y: isPortrait ? 0.36 : 0.45 },
      recommendedOffsetX: 0,
      recommendedOffsetY: isPortrait ? 0.12 : 0.04,
      recommendedScale: 1,
      faceCount: 0,
      method: 'center-fallback',
    };
  }

  // Group-safe union box so all detected faces stay comfortably inside the visible mask
  const minX = Math.min(...boxes.map((b) => b.x));
  const minY = Math.min(...boxes.map((b) => b.y));
  const maxX = Math.max(...boxes.map((b) => b.x + b.width));
  const maxY = Math.max(...boxes.map((b) => b.y + b.height));

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const spanW = maxX - minX;
  const spanH = maxY - minY;

  // Center faces nicely while reserving breathing headroom
  const offsetX = Math.max(-0.4, Math.min(0.4, Number((0.5 - cx).toFixed(3))));
  const offsetY = Math.max(-0.4, Math.min(0.4, Number((0.44 - cy).toFixed(3))));
  const idealScale =
    boxes.length === 1 && spanW < 0.25 && spanH < 0.25
      ? 1.18
      : Math.max(1, Math.min(1.1, 1));

  return {
    faceCenter: { x: cx, y: cy },
    recommendedOffsetX: offsetX,
    recommendedOffsetY: offsetY,
    recommendedScale: idealScale,
    faceCount: boxes.length,
    method,
  };
}
