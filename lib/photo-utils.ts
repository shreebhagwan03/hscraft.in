// Shared helpers for global photo upload, compression, zoom/pan, and clock dial shapes

export const PHOTO_CUSTOMIZABLE_CATEGORIES = new Set([
  'acrylic-photos',
  'aluminium-framed-acrylic',
  'backlit-frames',
  'canvas-prints',
  'wall-clocks',
  'photobooks',
  'fridge-magnets',
  'photo-stands',
  'keychains',
  'luggage-tags',
  'car-dashboard',
  'mugs-coasters',
  'frames',
  'bespoke frames',
]);

export function isPhotoCustomizableProduct(category?: string, title?: string): boolean {
  if (!category) return false;
  const norm = category.toLowerCase().trim();
  if (norm === 'toys' || norm === 'nameplates') return false;
  if (PHOTO_CUSTOMIZABLE_CATEGORIES.has(norm)) return true;
  if (title && title.toLowerCase().includes('clock')) return true;
  return false;
}

export function isClockItem(category?: string, title?: string): boolean {
  if (category?.toLowerCase() === 'wall-clocks') return true;
  if (title && title.toLowerCase().includes('clock')) return true;
  return false;
}

export type ClockShapeType =
  | 'circle'
  | 'heart'
  | 'leaf'
  | 'square-round'
  | 'floral'
  | 'curved'
  | 'symmetrical'
  | 'square';

export function detectClockShape(titleOrId: string): ClockShapeType {
  const s = titleOrId.toLowerCase();
  if (s.includes('heart')) return 'heart';
  if (s.includes('leaf')) return 'leaf';
  if (s.includes('floral')) return 'floral';
  if (s.includes('curved')) return 'curved';
  if (s.includes('symmetrical')) return 'symmetrical';
  if (s.includes('square round') || s.includes('square-round') || s.includes('wall-clock-2')) return 'square-round';
  if (s.includes('circle')) return 'circle';
  return 'square';
}

/**
 * Compresses an uploaded image File to a crisp JPEG data URL (max 900px edge)
 * so it stores reliably inside localStorage and updates instantaneously across all products.
 */
export function compressImageToDataUrl(
  file: File,
  maxDimension = 900,
  quality = 0.86
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const result = reader.result as string;
      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxDimension || height > maxDimension) {
            if (width >= height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(result);
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch {
          resolve(result);
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Detects how many photo grid slots a product requires (e.g. 6 for "1 Large + 5 Square Collage",
 * 10 for "10 Photo Classic Grid Collage", 4 for "4 Pics Square Frame", 1 for single frames/clocks).
 */
export function detectPhotoGridCount(title?: string, category?: string): number {
  if (isClockItem(category, title)) return 1;
  const s = (title || '').toLowerCase();
  if (!s) return 1;

  // Match addition patterns like "1 Large + 5 Square" or "2 Big + 6 Small"
  const plusMatch = s.match(/(\d+)\s*[a-z]*\s*\+\s*(\d+)/i);
  if (plusMatch) {
    const a = parseInt(plusMatch[1], 10) || 0;
    const b = parseInt(plusMatch[2], 10) || 0;
    const sum = a + b;
    if (sum >= 2 && sum <= 24) return sum;
  }

  // Match explicit photo/pic/grid counts like "10 Photo", "4 Pics", "8 Grid"
  const countMatch = s.match(/(\d+)\s*(?:photo|photos|pic|pics|grid|grids|slot|slots|collage|frame|frames|image|images)/i);
  if (countMatch) {
    const n = parseInt(countMatch[1], 10);
    if (n >= 2 && n <= 24) return n;
  }

  return 1;
}

export interface PhotoProofSlot {
  src: string;
  zoom: number;
  pan: { x: number; y: number };
}

function loadImageForCanvas(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCoverWithTransform(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  zoom: number,
  pan: { x: number; y: number }
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();

  const imgRatio = img.width / Math.max(1, img.height);
  const boxRatio = dw / Math.max(1, dh);
  let drawW = dw;
  let drawH = dh;
  if (imgRatio > boxRatio) {
    drawH = dh;
    drawW = dh * imgRatio;
  } else {
    drawW = dw;
    drawH = dw / Math.max(0.01, imgRatio);
  }

  const scale = Math.max(0.4, Math.min(3, zoom || 1));
  const scaledW = drawW * scale;
  const scaledH = drawH * scale;
  const panOffsetX = ((pan?.x || 0) / 100) * dw;
  const panOffsetY = ((pan?.y || 0) / 100) * dh;
  const x = dx + (dw - scaledW) / 2 + panOffsetX;
  const y = dy + (dh - scaledH) / 2 + panOffsetY;

  ctx.drawImage(img, x, y, scaledW, scaledH);
  ctx.restore();
}

function clipClockShapeOnCanvas(
  ctx: CanvasRenderingContext2D,
  shape: ClockShapeType,
  size: number
) {
  const cx = size / 2;
  const cy = size / 2;
  ctx.beginPath();
  if (shape === 'circle') {
    ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
  } else if (shape === 'heart') {
    const s = size / 100;
    ctx.moveTo(50 * s, 92 * s);
    ctx.bezierCurveTo(47 * s, 90 * s, 6 * s, 63 * s, 6 * s, 33 * s);
    ctx.bezierCurveTo(6 * s, 16 * s, 19 * s, 6 * s, 33 * s, 6 * s);
    ctx.bezierCurveTo(42 * s, 6 * s, 48 * s, 11 * s, 50 * s, 17 * s);
    ctx.bezierCurveTo(52 * s, 11 * s, 58 * s, 6 * s, 67 * s, 6 * s);
    ctx.bezierCurveTo(81 * s, 6 * s, 94 * s, 16 * s, 94 * s, 33 * s);
    ctx.bezierCurveTo(94 * s, 63 * s, 53 * s, 90 * s, 50 * s, 92 * s);
  } else if (shape === 'symmetrical') {
    const pts = [
      [0.18, 0.04], [0.82, 0.04], [0.96, 0.18], [0.96, 0.82],
      [0.82, 0.96], [0.18, 0.96], [0.04, 0.82], [0.04, 0.18],
    ];
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(px * size, py * size);
      else ctx.lineTo(px * size, py * size);
    });
  } else {
    const r = shape === 'square-round' ? size * 0.24 : shape === 'leaf' ? size * 0.34 : size * 0.12;
    ctx.roundRect(size * 0.02, size * 0.02, size * 0.96, size * 0.96, r);
  }
  ctx.closePath();
}

/**
 * Renders the final cropped/fitted framed image exactly as customized inside the clock,
 * frame, or multi-grid collage so Admin receives both the framed fit and original raw photos.
 */
export async function renderFramedPhotoProof(options: {
  slots: PhotoProofSlot[];
  isClock?: boolean;
  clockShape?: ClockShapeType;
  collageLayout?: 'grid' | 'mosaic' | 'polaroid';
  collageGap?: number;
  width?: number;
  height?: number;
}): Promise<string> {
  const filled = options.slots.filter((s) => Boolean(s.src));
  if (filled.length === 0) return '';

  const width = options.width || (options.isClock ? 640 : filled.length >= 2 ? 760 : 640);
  const height = options.height || (options.isClock ? 640 : filled.length >= 2 ? 600 : 640);

  try {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return filled[0].src;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    if (options.isClock) {
      const slot = filled[0];
      const img = await loadImageForCanvas(slot.src);
      if (!img) return slot.src;

      ctx.save();
      clipClockShapeOnCanvas(ctx, options.clockShape || 'circle', width);
      ctx.clip();
      drawCoverWithTransform(ctx, img, 0, 0, width, height, slot.zoom, slot.pan);
      ctx.restore();

      ctx.save();
      clipClockShapeOnCanvas(ctx, options.clockShape || 'circle', width);
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(180, 140, 54, 0.75)';
      ctx.stroke();
      ctx.restore();

      return canvas.toDataURL('image/jpeg', 0.8);
    }

    if (filled.length === 1) {
      const slot = filled[0];
      const img = await loadImageForCanvas(slot.src);
      if (!img) return slot.src;
      drawCoverWithTransform(ctx, img, 0, 0, width, height, slot.zoom, slot.pan);
      return canvas.toDataURL('image/jpeg', 0.8);
    }

    // Multi-slot grid layout
    const gap = Math.max(4, (options.collageGap ?? 4) * 2);
    const cols = filled.length <= 4 ? 2 : filled.length <= 9 ? 3 : 4;
    const hasMosaicSpan = options.collageLayout === 'mosaic' && filled.length % 2 === 1;
    const totalCells = hasMosaicSpan ? filled.length + 1 : filled.length;
    const rows = Math.ceil(totalCells / cols);
    const cellW = (width - gap * (cols + 1)) / cols;
    const cellH = (height - gap * (rows + 1)) / rows;

    const loadedImgs = await Promise.all(filled.map((s) => loadImageForCanvas(s.src)));
    let cursor = 0;

    for (let i = 0; i < filled.length; i++) {
      const slot = filled[i];
      const img = loadedImgs[i];
      const spanTwo = hasMosaicSpan && i === 0;
      const col = cursor % cols;
      const row = Math.floor(cursor / cols);
      const dx = gap + col * (cellW + gap);
      const dy = gap + row * (cellH + gap);
      const dw = spanTwo && col + 1 < cols ? cellW * 2 + gap : cellW;
      const dh = cellH;
      cursor += spanTwo && col + 1 < cols ? 2 : 1;

      if (img) {
        drawCoverWithTransform(ctx, img, dx, dy, dw, dh, slot.zoom, slot.pan);
      } else {
        ctx.fillStyle = '#f5f5f4';
        ctx.fillRect(dx, dy, dw, dh);
      }
    }

    return canvas.toDataURL('image/jpeg', 0.78);
  } catch {
    return filled[0]?.src || '';
  }
}

/**
 * Downsamples an existing image data URL when serializing multi-photo orders so
 * Firestore order documents always remain comfortably within the 1 MB document limit.
 */
export async function recompressDataUrl(
  dataUrl: string,
  maxDimension = 380,
  quality = 0.62
): Promise<string> {
  if (!dataUrl || !dataUrl.startsWith('data:image')) return dataUrl;
  const img = await loadImageForCanvas(dataUrl);
  if (!img) return dataUrl;
  try {
    let { width, height } = img;
    if (width > maxDimension || height > maxDimension) {
      if (width >= height) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      } else {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }
    }
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, width);
    canvas.height = Math.max(1, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) return dataUrl;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', quality);
  } catch {
    return dataUrl;
  }
}
