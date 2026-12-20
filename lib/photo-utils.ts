// Shared helpers for global photo upload, compression, zoom/pan, and clock dial shapes

export const FLAT_FRAME_CATEGORIES = new Set([
  'acrylic-photos',
  'aluminium-framed-acrylic',
  'backlit-frames',
  'canvas-prints',
  'frames',
  'bespoke frames',
  'photo-frame',
  'photo-frames',
]);

export const PHOTO_CUSTOMIZABLE_CATEGORIES = new Set([
  'acrylic-photos',
  'aluminium-framed-acrylic',
  'backlit-frames',
  'canvas-prints',
  'wall-clocks',
  'acrylic-wall-clocks',
  'photobooks',
  'photo-albums',
  'fridge-magnets',
  'acrylic-fridge-magnets',
  'photo-stands',
  'acrylic-photo-stands',
  'keychains',
  'personalized-keychains',
  'luggage-tags',
  'travel-accessory',
  'car-dashboard',
  'mugs-coasters',
  'mugs',
  'frames',
  'bespoke frames',
  'photo-frame',
  'photo-frames',
  'gift-item',
  'gifts',
  'personalized-gifts',
  'phone-cases',
  'mobile-covers',
  'crystals',
  'lamps',
  'cushions',
]);

export function isFlatFrameCategory(category?: string, title?: string): boolean {
  if (!category) return false;
  if (isClockItem(category, title)) return false;
  const norm = category.toLowerCase().trim();
  const t = (title || '').toLowerCase();

  // Keep shaped / floral / decorative themed frames & shaped cutouts in mockup overlay mode so their silhouette & border art stay visible
  if (
    /butterfly|red hearts|red rose|candles|magic green|summer forest|happy birthday|hexa\s*7|love\s*4\s*pic|balloon|circle|dome|with love|love you|love story|3 pic|dad|cinematic memories|flower|nature|new born|you.re loved|door sign|valentine/.test(
      t
    )
  ) {
    return false;
  }

  if (FLAT_FRAME_CATEGORIES.has(norm)) return true;
  if ((norm.includes('wall') || norm.includes('acrylic')) && norm.includes('frame') && !norm.includes('stand')) {
    return true;
  }
  return false;
}

export function isPhotoCustomizableProduct(category?: string, title?: string): boolean {
  const norm = (category || '').toLowerCase().trim();
  const t = (title || '').toLowerCase();

  // Plain engraved / printed door nameplates, door signs & fixed-artwork cutouts without open photo slots customize text/numbers only
  if (
    (norm === 'nameplates' ||
      t.includes('nameplate') ||
      t.includes('name plate') ||
      t.includes('door sign') ||
      t.includes('welcome baby pram')) &&
    !/\b(photo|photos|collage|pic|pics|family photo)\b/i.test(t)
  ) {
    return false;
  }

  if (norm && PHOTO_CUSTOMIZABLE_CATEGORIES.has(norm)) return true;

  // Enable photo personalization across all gift, toy, other, and photo-enabled accessory categories
  if (
    /other|toy|photo|frame|clock|magnet|keychain|luggage|travel|stand|album|book|mug|coaster|gift|phone|mobile|cover|case|crystal|lamp|cushion|dashboard|acrylic/.test(
      norm
    )
  ) {
    return true;
  }

  return Boolean(norm || t);
}

export function isClockItem(category?: string, title?: string): boolean {
  const norm = (category || '').toLowerCase().trim();
  if (norm === 'wall-clocks' || norm === 'acrylic-wall-clocks') return true;
  if (title && title.toLowerCase().includes('clock')) return true;
  return false;
}

export type CutoutShapeType =
  | 'circle'
  | 'heart'
  | 'leaf'
  | '4-leaf'
  | 'drop'
  | 'balloon'
  | 'bean'
  | 'cloud'
  | 'starburst'
  | 'octagon'
  | 'pentagon'
  | 'hexagon'
  | 'diamond'
  | 'triangle'
  | 'arch'
  | 'rounded'
  | 'square';

/** Normalized 100x100 SVG paths matching every laser-cut acrylic magnet/keychain/stand/gift shape */
export const CUTOUT_SVG_PATHS: Record<CutoutShapeType, string> = {
  circle: 'M50 5 A45 45 0 1 1 49.9 5 Z',
  heart:
    'M50 92 C47 90 6 63 6 33 C6 16 19 6 33 6 C42 6 48 11 50 17 C52 11 58 6 67 6 C81 6 94 16 94 33 C94 63 53 90 50 92 Z',
  leaf: 'M6 40 Q6 6 40 6 L94 6 L94 60 Q94 94 60 94 L6 94 Z',
  '4-leaf':
    'M50 17 C65 3 95 6 85 37 C82 46 82 54 85 63 C95 94 65 97 50 83 C35 97 5 94 15 63 C18 54 18 46 15 37 C5 6 35 3 50 17 Z',
  drop: 'M50 4 C56 18 90 44 90 66 C90 85 72 96 50 96 C28 96 10 85 10 66 C10 44 44 18 50 4 Z',
  balloon:
    'M50 94 C42 94 34 86 26 74 C14 58 10 44 10 34 C10 15 28 5 50 5 C72 5 90 15 90 34 C90 44 86 58 74 74 C66 86 58 94 50 94 Z',
  bean: 'M36 10 C58 4 86 16 88 46 C90 76 68 95 42 92 C20 89 12 72 20 56 C26 44 24 38 18 28 C12 18 22 13 36 10 Z',
  cloud:
    'M26 78 C12 78 6 68 8 56 C9 46 17 40 25 40 C26 24 40 16 55 19 C66 21 74 29 77 38 C88 38 95 47 94 58 C93 70 84 78 72 78 Z',
  starburst:
    'M50 3 L57 12 L67 6 L70 17 L82 14 L81 26 L92 27 L87 38 L97 44 L89 53 L96 63 L85 68 L88 79 L76 80 L75 92 L63 88 L58 98 L49 91 L41 98 L36 88 L24 92 L23 80 L11 79 L14 68 L3 63 L10 53 L2 44 L12 38 L7 27 L18 26 L17 14 L29 17 L32 6 L42 12 Z',
  octagon:
    'M24 6 L76 6 C82 14 86 18 94 24 L94 76 C86 82 82 86 76 94 L24 94 C18 86 14 82 6 76 L6 24 C14 18 18 14 24 6 Z',
  pentagon: 'M50 4 L95 37 L78 92 L22 92 L5 37 Z',
  hexagon: 'M50 4 L92 27 L92 73 L50 96 L8 73 L8 27 Z',
  diamond: 'M50 4 L94 50 L50 96 L6 50 Z',
  triangle: 'M50 6 L94 90 L6 90 Z',
  arch: 'M12 94 L12 46 A38 38 0 0 1 88 46 L88 94 Z',
  rounded: 'M22 8 L78 8 Q92 8 92 22 L92 78 Q92 92 78 92 L22 92 Q8 92 8 78 L8 22 Q8 8 22 8 Z',
  square: 'M10 10 L90 10 L90 90 L10 90 Z',
};

export function detectCutoutShape(titleOrId?: string, category?: string): CutoutShapeType {
  const s = `${category || ''} ${titleOrId || ''}`.toLowerCase();
  if (/4[\s-]*leaf|four[\s-]*leaf|clover|quatrefoil/.test(s)) return '4-leaf';
  if (s.includes('drop') || s.includes('teardrop')) return 'drop';
  if (s.includes('balloon')) return 'balloon';
  if (s.includes('bean')) return 'bean';
  if (s.includes('cloud')) return 'cloud';
  if (/chakra|starburst|sunburst|floral|flower|scallop|sun|seal/.test(s)) return 'starburst';
  if (s.includes('octa') || s.includes('symmetrical') || s.includes('curved') || s.includes('depth')) return 'octagon';
  if (s.includes('penta')) return 'pentagon';
  if (s.includes('hexa')) return 'hexagon';
  if (s.includes('diamond') || s.includes('kite')) return 'diamond';
  if (s.includes('triangle')) return 'triangle';
  if (s.includes('heart')) return 'heart';
  if (s.includes('leaf')) return 'leaf';
  if (s.includes('arch') || s.includes('dome') || s.includes('door') || s.includes('jharokha')) return 'arch';
  if (s.includes('circle') || s.includes('round') || s.includes('oval') || s.includes('wreath')) return 'circle';
  if (s.includes('square')) return 'square';
  return 'rounded';
}

export type StudioMockupKind = 'fridge-magnet' | 'keychain' | 'luggage-tag' | 'photo-stand';

export function getStudioMockupKind(category?: string, title?: string): StudioMockupKind | null {
  // Always keep real product mockups & shapes intact rather than replacing product.image with synthetic backgrounds
  void category;
  void title;
  return null;
}

export function detectFridgeMagnetCount(title?: string, category?: string): number {
  const s = `${category || ''} ${title || ''}`.toLowerCase();
  const explicit = s.match(/(?:set\s*of|pack\s*of)?\s*(\d+)\s*(?:pc|pcs|piece|pieces|magnet|magnets)/i);
  if (explicit) {
    const n = parseInt(explicit[1], 10);
    if (n >= 1 && n <= 4) return n;
  }
  const shape = detectCutoutShape(title, category);
  if (shape === 'cloud') return 2;
  if (shape === '4-leaf' || shape === 'drop' || shape === 'balloon' || shape === 'bean' || shape === 'leaf') {
    return 3;
  }
  return 1;
}

export type ProductPhotoShape =
  | 'circle'
  | 'heart'
  | 'leaf'
  | 'tag'
  | 'phone'
  | 'mug'
  | 'stand'
  | 'album'
  | 'wreath'
  | 'arch'
  | 'rounded'
  | 'square';

export interface ProductPhotoOverlaySpec {
  shape: ProductPhotoShape;
  cutoutShape: CutoutShapeType;
  /** True when the photo should fit inside the product silhouette over product.image */
  useOverlay: boolean;
  /** Positioned window inside the product artwork (percentages 0-100) */
  box: { top: number; left: number; width: number; height: number };
  borderRadius?: string;
  clipPath?: string;
  svgHeart?: boolean;
  surfaceStyle: 'acrylic' | 'bevel' | 'phone' | 'mug' | 'tag' | 'stand' | 'album' | 'wreath';
  cellBorderRadius?: string;
}

/**
 * Automatically determines how uploaded photo(s) should sit inside any product's image
 * from its category + title, requiring zero manual Admin setup.
 */
export function getProductPhotoOverlaySpec(
  category?: string,
  title?: string
): ProductPhotoOverlaySpec {
  const norm = (category || '').toLowerCase().trim();
  const t = `${norm} ${(title || '').toLowerCase()}`;
  const cutoutShape = detectCutoutShape(title, category);

  if (isClockItem(category, title) || isFlatFrameCategory(category, title)) {
    return {
      shape: 'square',
      cutoutShape: 'square',
      useOverlay: false,
      box: { top: 0, left: 0, width: 100, height: 100 },
      borderRadius: '0px',
      surfaceStyle: 'acrylic',
    };
  }

  const pickCutShape = (fallback: ProductPhotoShape): ProductPhotoShape => {
    if (t.includes('heart')) return 'heart';
    if (t.includes('leaf') || t.includes('teardrop') || t.includes('drop')) return 'leaf';
    if (t.includes('wreath')) return 'wreath';
    if (t.includes('arch') || t.includes('dome')) return 'arch';
    if (t.includes('circle') || t.includes('round')) return 'circle';
    return fallback;
  };

  // Phone Cases / Covers ("Best Friends Phone", "Custom Mobile Cover")
  if (t.includes('phone') || t.includes('mobile') || t.includes('iphone') || t.includes('cover') || t.includes('case')) {
    const isPolaroidPhone = t.includes('best friend') || t.includes('besties') || t.includes('polaroid');
    return {
      shape: 'phone',
      cutoutShape: 'rounded',
      useOverlay: true,
      box: isPolaroidPhone
        ? { top: 17, left: 32, width: 36, height: 47 }
        : { top: 14, left: 27, width: 46, height: 70 },
      borderRadius: isPolaroidPhone ? '4%' : '12%',
      surfaceStyle: 'phone',
      cellBorderRadius: '6%',
    };
  }

  // Keychains (studio mockup also uses cutoutShape cleanly)
  if (t.includes('keychain') || t.includes('keyring')) {
    const sub = pickCutShape('rounded');
    return {
      shape: sub,
      cutoutShape,
      useOverlay: true,
      box: { top: 31, left: 25, width: 50, height: 50 },
      borderRadius: sub === 'circle' ? '50%' : '18%',
      svgHeart: sub === 'heart',
      surfaceStyle: 'bevel',
      cellBorderRadius: '12%',
    };
  }

  // Luggage Tags / Travel Accessories
  if (t.includes('luggage') || t.includes('travel') || /\btag\b/.test(t)) {
    return {
      shape: 'tag',
      cutoutShape,
      useOverlay: true,
      box: { top: 22, left: 35, width: 30, height: 52 },
      borderRadius: '10%',
      surfaceStyle: 'tag',
      cellBorderRadius: '6%',
    };
  }

  // Mugs & Coasters
  if (t.includes('coaster')) {
    const sub = pickCutShape('circle');
    return {
      shape: sub,
      cutoutShape: sub === 'circle' || sub === 'heart' || sub === 'leaf' ? cutoutShape : 'circle',
      useOverlay: true,
      box: { top: 16, left: 16, width: 68, height: 68 },
      borderRadius: sub === 'circle' ? '50%' : '14%',
      svgHeart: sub === 'heart',
      surfaceStyle: 'acrylic',
    };
  }
  if (t.includes('mug') || t.includes('cup')) {
    return {
      shape: 'mug',
      cutoutShape: 'rounded',
      useOverlay: true,
      box: { top: 24, left: 24, width: 48, height: 52 },
      borderRadius: '7%',
      surfaceStyle: 'mug',
      cellBorderRadius: '4%',
    };
  }

  // Photobooks & Photo Albums
  if (t.includes('album') || t.includes('photobook') || t.includes('book')) {
    return {
      shape: 'album',
      cutoutShape: 'rounded',
      useOverlay: true,
      box: { top: 19, left: 18, width: 64, height: 62 },
      borderRadius: '4% 10% 10% 4%',
      surfaceStyle: 'album',
      cellBorderRadius: '4px',
    };
  }

  // Fridge Magnets
  if (t.includes('magnet') || t.includes('fridge')) {
    return {
      shape: pickCutShape('rounded'),
      cutoutShape,
      useOverlay: true,
      box: { top: 15, left: 15, width: 70, height: 70 },
      borderRadius: cutoutShape === 'circle' ? '50%' : '14%',
      svgHeart: cutoutShape === 'heart',
      surfaceStyle: 'acrylic',
      cellBorderRadius: '10%',
    };
  }

  // Acrylic Photo Stands, Tabletop & Car Dashboard Stands
  if (t.includes('stand') || t.includes('dashboard') || t.includes('desk') || t.includes('table')) {
    return {
      shape: pickCutShape('stand'),
      cutoutShape,
      useOverlay: true,
      box: { top: 14, left: 15, width: 70, height: 65 },
      borderRadius: cutoutShape === 'circle' ? '50%' : '8%',
      svgHeart: cutoutShape === 'heart',
      surfaceStyle: 'stand',
      cellBorderRadius: '5px',
    };
  }

  // Gift Items, Clapperboards, Wreaths, Butterfly & Decorative Themed Frames, Crystals, Lamps
  const sub = pickCutShape('rounded');
  if (t.includes('butterfly')) {
    return {
      shape: 'rounded',
      cutoutShape: 'rounded',
      useOverlay: true,
      box: { top: 24, left: 15, width: 70, height: 48 },
      borderRadius: '22%',
      surfaceStyle: 'bevel',
      cellBorderRadius: '44%',
    };
  }
  if (/red hearts|red rose|candles|magic green|summer forest/.test(t)) {
    return {
      shape: sub,
      cutoutShape: sub === 'heart' ? 'heart' : 'rounded',
      useOverlay: true,
      box: { top: 20, left: 20, width: 60, height: 60 },
      borderRadius: sub === 'heart' ? '22%' : '12%',
      svgHeart: cutoutShape === 'heart',
      surfaceStyle: 'bevel',
      cellBorderRadius: '8px',
    };
  }
  return {
    shape: sub,
    cutoutShape,
    useOverlay: true,
    box:
      t.includes('clapper') || t.includes('birthday')
        ? { top: 34, left: 22, width: 56, height: 47 }
        : { top: 23, left: 24, width: 52, height: 52 },
    borderRadius: sub === 'circle' || sub === 'wreath' ? '50%' : '12%',
    svgHeart: cutoutShape === 'heart',
    surfaceStyle: sub === 'wreath' ? 'wreath' : 'bevel',
    cellBorderRadius: '8px',
  };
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
  const norm = (category || '').toLowerCase().trim();
  const s = (title || '').toLowerCase().replace(/4[\s-]*leaf|four[\s-]*leaf/gi, 'quatrefoil');
  if (!s) return 1;

  // Photobooks & Nameplates use trailing design edition numbers ("Travel Photobook 4"), not photo slot counts
  if ((norm === 'photobooks' || norm === 'nameplates') && !/\d+\s*(?:photo|photos|pic|pics|collage|grid|slot|slots)/i.test(s)) {
    return 1;
  }

  // Match addition patterns like "1 Large + 5 Square" or "2 Big + 6 Small"
  const plusMatch = s.match(/(\d+)\s*[a-z]*\s*\+\s*(\d+)/i);
  if (plusMatch) {
    const a = parseInt(plusMatch[1], 10) || 0;
    const b = parseInt(plusMatch[2], 10) || 0;
    const sum = a + b;
    if (sum >= 2 && sum <= 24) return sum;
  }

  // Match explicit photo/pic/grid/circle counts like "12 Circle Photos", "4 Pics", "9 Photo", "10 Photo"
  const countMatch = s.match(/(\d+)\s*(?:photo|photos|pic|pics|grid|grids|slot|slots|collage|frame|frames|image|images|circle|circles)/i);
  if (countMatch) {
    const n = parseInt(countMatch[1], 10);
    if (n >= 2 && n <= 24) return n;
  }

  // Handle named multi-photo frame titles ("Couple 3 Acrylic Photo", "Couple Acrylic Photo 4/6/8", "Banner Plus 4", "Feature 6", "Mosaic 5")
  const namedMultiMatch = s.match(/(?:couple\s*acrylic\s*photo|couple|banner\s*plus|feature|mosaic)\s+(\d+)/i);
  if (namedMultiMatch) {
    const n = parseInt(namedMultiMatch[1], 10);
    if (n >= 2 && n <= 24) return n;
  }

  // Collage clocks/frames without a digit in title (e.g. "Square Round Collage Acrylic Photo Wall Clock")
  if (s.includes('collage') && (isClockItem(category, title) || isFlatFrameCategory(category, title))) {
    return 4;
  }

  return 1;
}

export interface CollageCellRect {
  colStart: number;
  colSpan: number;
  rowStart: number;
  rowSpan: number;
  isLarge?: boolean;
}

export interface ProductCollageLayout {
  cols: number;
  rows: number;
  orientation: 'landscape' | 'portrait' | 'square';
  cells: CollageCellRect[];
}

function buildBalancedRowsLayout(
  totalSlots: number,
  orientation: 'landscape' | 'portrait' | 'square',
  explicitRowCounts?: number[]
): ProductCollageLayout {
  let rowCounts = explicitRowCounts;
  if (!rowCounts) {
    const targetCols =
      totalSlots <= 2
        ? orientation === 'portrait'
          ? 1
          : 2
        : totalSlots <= 4
        ? 2
        : totalSlots <= 6
        ? orientation === 'portrait'
          ? 2
          : 3
        : totalSlots <= 9
        ? 3
        : totalSlots <= 12
        ? orientation === 'portrait'
          ? 3
          : 4
        : 4;

    const numRows = Math.max(1, Math.ceil(totalSlots / targetCols));
    rowCounts = [];
    let remaining = totalSlots;
    for (let r = 0; r < numRows; r++) {
      const leftRows = numRows - r;
      const take = Math.ceil(remaining / leftRows);
      rowCounts.push(take);
      remaining -= take;
    }
  }

  const GRID_COLS = 60;
  const cells: CollageCellRect[] = [];
  rowCounts.forEach((countInRow, rIdx) => {
    const span = Math.floor(GRID_COLS / Math.max(1, countInRow));
    for (let c = 0; c < countInRow; c++) {
      cells.push({
        colStart: 1 + c * span,
        colSpan: c === countInRow - 1 ? GRID_COLS - c * span : span,
        rowStart: rIdx + 1,
        rowSpan: 1,
      });
    }
  });

  return {
    cols: GRID_COLS,
    rows: rowCounts.length,
    orientation,
    cells: cells.slice(0, totalSlots),
  };
}

/**
 * Generates an accurate collage grid template matching the product's title style
 * ("1 Large + 5 Square", "Corner Star", "Hero + Stack", "Classic Grid", "Panorama Top", etc.).
 */
export function getProductCollageLayout(
  title?: string,
  overrideSlots?: number
): ProductCollageLayout {
  const s = (title || '').toLowerCase();
  const totalSlots = Math.max(1, overrideSlots ?? detectPhotoGridCount(title));
  const orientation: 'landscape' | 'portrait' | 'square' = s.includes('landscape')
    ? 'landscape'
    : s.includes('portrait')
    ? 'portrait'
    : 'square';

  if (totalSlots <= 1) {
    return {
      cols: 1,
      rows: 1,
      orientation,
      cells: [{ colStart: 1, colSpan: 1, rowStart: 1, rowSpan: 1, isLarge: true }],
    };
  }

  const hasHeroStyle =
    /\d+\s*[a-z]*\s*\+\s*\d+/.test(s) ||
    s.includes('corner star') ||
    s.includes('side star') ||
    s.includes('hero') ||
    s.includes('large') ||
    s.includes('masonry');

  // "1 Large + 5 Square" (6 slots): 2x2 hero top-left + 2 right + 3 bottom
  if (totalSlots === 6 && hasHeroStyle) {
    return {
      cols: 3,
      rows: 3,
      orientation,
      cells: [
        { colStart: 1, colSpan: 2, rowStart: 1, rowSpan: 2, isLarge: true },
        { colStart: 3, colSpan: 1, rowStart: 1, rowSpan: 1 },
        { colStart: 3, colSpan: 1, rowStart: 2, rowSpan: 1 },
        { colStart: 1, colSpan: 1, rowStart: 3, rowSpan: 1 },
        { colStart: 2, colSpan: 1, rowStart: 3, rowSpan: 1 },
        { colStart: 3, colSpan: 1, rowStart: 3, rowSpan: 1 },
      ],
    };
  }

  // "10 Photo Corner Star Landscape/Square Collage" (1 hero + 4 top-right 2x2 + 5 bottom)
  if (totalSlots === 10 && hasHeroStyle) {
    const heroOnRight = s.includes('side star');
    const heroColStart = heroOnRight ? 3 : 1;
    const stackColStart = heroOnRight ? 1 : 4;
    return {
      cols: 5,
      rows: 3,
      orientation,
      cells: [
        { colStart: heroColStart, colSpan: 3, rowStart: 1, rowSpan: 2, isLarge: true },
        { colStart: stackColStart, colSpan: 1, rowStart: 1, rowSpan: 1 },
        { colStart: stackColStart + 1, colSpan: 1, rowStart: 1, rowSpan: 1 },
        { colStart: stackColStart, colSpan: 1, rowStart: 2, rowSpan: 1 },
        { colStart: stackColStart + 1, colSpan: 1, rowStart: 2, rowSpan: 1 },
        { colStart: 1, colSpan: 1, rowStart: 3, rowSpan: 1 },
        { colStart: 2, colSpan: 1, rowStart: 3, rowSpan: 1 },
        { colStart: 3, colSpan: 1, rowStart: 3, rowSpan: 1 },
        { colStart: 4, colSpan: 1, rowStart: 3, rowSpan: 1 },
        { colStart: 5, colSpan: 1, rowStart: 3, rowSpan: 1 },
      ],
    };
  }

  // "10 Photo Classic Grid Landscape Collage" (4 top + 3 middle + 3 bottom)
  if (totalSlots === 10) {
    return buildBalancedRowsLayout(10, orientation, [4, 3, 3]);
  }

  // "2 Photo Hero + Stack" vs standard 2
  if (totalSlots === 2) {
    if (hasHeroStyle) {
      return {
        cols: 3,
        rows: 1,
        orientation,
        cells: [
          { colStart: 1, colSpan: 2, rowStart: 1, rowSpan: 1, isLarge: true },
          { colStart: 3, colSpan: 1, rowStart: 1, rowSpan: 1 },
        ],
      };
    }
    return buildBalancedRowsLayout(2, orientation);
  }

  // "3 Photo Corner Star / Masonry"
  if (totalSlots === 3 && hasHeroStyle) {
    return {
      cols: 3,
      rows: 2,
      orientation,
      cells: [
        { colStart: 1, colSpan: 2, rowStart: 1, rowSpan: 2, isLarge: true },
        { colStart: 3, colSpan: 1, rowStart: 1, rowSpan: 1 },
        { colStart: 3, colSpan: 1, rowStart: 2, rowSpan: 1 },
      ],
    };
  }

  // "4 Photo Corner Star / Hero + Stack"
  if (totalSlots === 4 && hasHeroStyle) {
    return {
      cols: 3,
      rows: 3,
      orientation,
      cells: [
        { colStart: 1, colSpan: 3, rowStart: 1, rowSpan: 2, isLarge: true },
        { colStart: 1, colSpan: 1, rowStart: 3, rowSpan: 1 },
        { colStart: 2, colSpan: 1, rowStart: 3, rowSpan: 1 },
        { colStart: 3, colSpan: 1, rowStart: 3, rowSpan: 1 },
      ],
    };
  }

  // 5 Photo Hero + 2x2 Stack
  if (totalSlots === 5 && hasHeroStyle) {
    return {
      cols: 4,
      rows: 2,
      orientation,
      cells: [
        { colStart: 1, colSpan: 2, rowStart: 1, rowSpan: 2, isLarge: true },
        { colStart: 3, colSpan: 1, rowStart: 1, rowSpan: 1 },
        { colStart: 4, colSpan: 1, rowStart: 1, rowSpan: 1 },
        { colStart: 3, colSpan: 1, rowStart: 2, rowSpan: 1 },
        { colStart: 4, colSpan: 1, rowStart: 2, rowSpan: 1 },
      ],
    };
  }

  // 7, 8, 9 with Hero/Star
  if (totalSlots === 7 && hasHeroStyle) {
    return {
      cols: 4,
      rows: 3,
      orientation,
      cells: [
        { colStart: 1, colSpan: 2, rowStart: 1, rowSpan: 2, isLarge: true },
        { colStart: 3, colSpan: 2, rowStart: 1, rowSpan: 1 },
        { colStart: 3, colSpan: 2, rowStart: 2, rowSpan: 1 },
        { colStart: 1, colSpan: 1, rowStart: 3, rowSpan: 1 },
        { colStart: 2, colSpan: 1, rowStart: 3, rowSpan: 1 },
        { colStart: 3, colSpan: 1, rowStart: 3, rowSpan: 1 },
        { colStart: 4, colSpan: 1, rowStart: 3, rowSpan: 1 },
      ],
    };
  }

  if ((totalSlots === 8 || totalSlots === 9) && hasHeroStyle) {
    const bottomCount = totalSlots === 8 ? 3 : 4;
    const GRID_COLS = 12;
    const bottomSpan = GRID_COLS / bottomCount;
    const cells: CollageCellRect[] = [
      { colStart: 1, colSpan: 6, rowStart: 1, rowSpan: 2, isLarge: true },
      { colStart: 7, colSpan: 3, rowStart: 1, rowSpan: 1 },
      { colStart: 10, colSpan: 3, rowStart: 1, rowSpan: 1 },
      { colStart: 7, colSpan: 3, rowStart: 2, rowSpan: 1 },
      { colStart: 10, colSpan: 3, rowStart: 2, rowSpan: 1 },
    ];
    for (let i = 0; i < bottomCount; i++) {
      cells.push({
        colStart: 1 + i * bottomSpan,
        colSpan: bottomSpan,
        rowStart: 3,
        rowSpan: 1,
      });
    }
    return { cols: GRID_COLS, rows: 3, orientation, cells };
  }

  // 11 Photo ("Hero + Stack", "Corner Star", "Classic Grid", "Panorama Top")
  if (totalSlots === 11) {
    if (s.includes('panorama')) {
      return {
        cols: 5,
        rows: 3,
        orientation,
        cells: [
          { colStart: 1, colSpan: 5, rowStart: 1, rowSpan: 1, isLarge: true },
          ...[1, 2, 3, 4, 5].map((c) => ({ colStart: c, colSpan: 1, rowStart: 2, rowSpan: 1 })),
          ...[1, 2, 3, 4, 5].map((c) => ({ colStart: c, colSpan: 1, rowStart: 3, rowSpan: 1 })),
        ],
      };
    }
    if (hasHeroStyle) {
      return {
        cols: 12,
        rows: 3,
        orientation,
        cells: [
          { colStart: 1, colSpan: 6, rowStart: 1, rowSpan: 2, isLarge: true },
          { colStart: 7, colSpan: 3, rowStart: 1, rowSpan: 1 },
          { colStart: 10, colSpan: 3, rowStart: 1, rowSpan: 1 },
          { colStart: 7, colSpan: 3, rowStart: 2, rowSpan: 1 },
          { colStart: 10, colSpan: 3, rowStart: 2, rowSpan: 1 },
          ...[0, 1, 2, 3, 4, 5].map((i) => ({
            colStart: 1 + i * 2,
            colSpan: 2,
            rowStart: 3,
            rowSpan: 1,
          })),
        ],
      };
    }
    return buildBalancedRowsLayout(11, orientation, [4, 4, 3]);
  }

  // 12 Photo ("Panorama Top", "Corner Star", "Side Star", "Hero + Stack", "Classic Grid")
  if (totalSlots === 12) {
    if (s.includes('panorama')) {
      const cells: CollageCellRect[] = [
        { colStart: 1, colSpan: 60, rowStart: 1, rowSpan: 1, isLarge: true },
      ];
      for (let i = 0; i < 6; i++) {
        cells.push({ colStart: 1 + i * 10, colSpan: 10, rowStart: 2, rowSpan: 1 });
      }
      for (let i = 0; i < 5; i++) {
        cells.push({ colStart: 1 + i * 12, colSpan: 12, rowStart: 3, rowSpan: 1 });
      }
      return { cols: 60, rows: 3, orientation, cells };
    }
    if (hasHeroStyle) {
      const heroSide = s.includes('side star');
      const cells: CollageCellRect[] = [
        {
          colStart: heroSide ? 19 : 1,
          colSpan: 24,
          rowStart: 1,
          rowSpan: 2,
          isLarge: true,
        },
      ];
      const stackCols = heroSide ? [1, 10, 43, 52] : [25, 37, 49];
      const stackSpan = heroSide ? 9 : 12;
      if (heroSide) {
        // 4 left/right cols x 2 rows = 8? Only need 6 around center + 5 bottom -> use 3+3+5 = 11 -> better 3x2 + 5 bottom
        return {
          cols: 60,
          rows: 3,
          orientation,
          cells: [
            { colStart: 21, colSpan: 20, rowStart: 1, rowSpan: 2, isLarge: true },
            { colStart: 1, colSpan: 10, rowStart: 1, rowSpan: 1 },
            { colStart: 11, colSpan: 10, rowStart: 1, rowSpan: 1 },
            { colStart: 1, colSpan: 10, rowStart: 2, rowSpan: 1 },
            { colStart: 11, colSpan: 10, rowStart: 2, rowSpan: 1 },
            { colStart: 41, colSpan: 10, rowStart: 1, rowSpan: 1 },
            { colStart: 51, colSpan: 10, rowStart: 1, rowSpan: 1 },
            { colStart: 41, colSpan: 20, rowStart: 2, rowSpan: 1 },
            ...[0, 1, 2, 3].map((i) => ({ colStart: 1 + i * 15, colSpan: 15, rowStart: 3, rowSpan: 1 })),
          ],
        };
      }
      stackCols.forEach((cStart) => {
        cells.push({ colStart: cStart, colSpan: stackSpan, rowStart: 1, rowSpan: 1 });
        cells.push({ colStart: cStart, colSpan: stackSpan, rowStart: 2, rowSpan: 1 });
      });
      for (let i = 0; i < 5; i++) {
        cells.push({ colStart: 1 + i * 12, colSpan: 12, rowStart: 3, rowSpan: 1 });
      }
      return { cols: 60, rows: 3, orientation, cells };
    }
    return buildBalancedRowsLayout(12, orientation, orientation === 'portrait' ? [3, 3, 3, 3] : [4, 4, 4]);
  }

  return buildBalancedRowsLayout(totalSlots, orientation);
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
  } else if (shape === 'leaf') {
    ctx.roundRect(size * 0.02, size * 0.02, size * 0.96, size * 0.96, [
      size * 0.35,
      size * 0.04,
      size * 0.35,
      size * 0.04,
    ]);
  } else if (shape === 'curved') {
    ctx.roundRect(size * 0.02, size * 0.02, size * 0.96, size * 0.96, [
      size * 0.4,
      size * 0.08,
      size * 0.04,
      size * 0.16,
    ]);
  } else {
    const r = shape === 'square-round' ? size * 0.19 : size * 0.06;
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
  productTitle?: string;
  productCategory?: string;
  totalSlots?: number;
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
      const clockTotal = Math.max(filled.length, options.totalSlots || 1);
      if (clockTotal <= 1) {
        const slot = filled[0];
        const img = await loadImageForCanvas(slot.src);
        if (!img) return slot.src;

        ctx.save();
        clipClockShapeOnCanvas(ctx, options.clockShape || 'circle', width);
        ctx.clip();
        drawCoverWithTransform(ctx, img, 0, 0, width, height, slot.zoom, slot.pan);
        ctx.restore();
      } else {
        const layout = getProductCollageLayout(options.productTitle, clockTotal);
        const gap = 6;
        const cellW = (width - gap * (layout.cols + 1)) / layout.cols;
        const cellH = (height - gap * (layout.rows + 1)) / layout.rows;
        const imgs = await Promise.all(
          Array.from({ length: clockTotal }, (_, i) =>
            loadImageForCanvas((filled[i % filled.length] || filled[0]).src)
          )
        );

        ctx.save();
        clipClockShapeOnCanvas(ctx, options.clockShape || 'circle', width);
        ctx.clip();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);

        for (let i = 0; i < layout.cells.length; i++) {
          const cell = layout.cells[i];
          const slot = filled[i % filled.length] || filled[0];
          const img = imgs[i];
          if (!cell || !img) continue;
          const dx = gap + (cell.colStart - 1) * (cellW + gap);
          const dy = gap + (cell.rowStart - 1) * (cellH + gap);
          const dw = cell.colSpan * cellW + (cell.colSpan - 1) * gap;
          const dh = cell.rowSpan * cellH + (cell.rowSpan - 1) * gap;
          drawCoverWithTransform(ctx, img, dx, dy, dw, dh, slot.zoom, slot.pan);
        }
        ctx.restore();
      }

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
      const spec = getProductPhotoOverlaySpec(options.productCategory, options.productTitle);
      if (spec.useOverlay && spec.cutoutShape !== 'square' && typeof Path2D !== 'undefined') {
        const svgPath = CUTOUT_SVG_PATHS[spec.cutoutShape] || CUTOUT_SVG_PATHS.rounded;
        const size = Math.min(width, height);
        const scale = size / 100;
        const path = new Path2D(svgPath);

        ctx.save();
        ctx.scale(scale, scale);
        ctx.clip(path);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        drawCoverWithTransform(ctx, img, 0, 0, width, height, slot.zoom, slot.pan);
        ctx.restore();

        ctx.save();
        ctx.scale(scale, scale);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = 'rgba(180, 140, 54, 0.65)';
        ctx.stroke(path);
        ctx.restore();
      } else {
        drawCoverWithTransform(ctx, img, 0, 0, width, height, slot.zoom, slot.pan);
      }
      return canvas.toDataURL('image/jpeg', 0.8);
    }

    // Multi-slot grid layout matching exact product collage geometry
    const gap = Math.max(4, (options.collageGap ?? 4) * 2);
    const layout = getProductCollageLayout(
      options.productTitle,
      Math.max(filled.length, options.totalSlots || filled.length)
    );
    const cellW = (width - gap * (layout.cols + 1)) / layout.cols;
    const cellH = (height - gap * (layout.rows + 1)) / layout.rows;

    const loadedImgs = await Promise.all(filled.map((s) => loadImageForCanvas(s.src)));

    for (let i = 0; i < filled.length; i++) {
      const slot = filled[i];
      const img = loadedImgs[i];
      const cell = layout.cells[i];
      if (!cell) continue;
      const dx = gap + (cell.colStart - 1) * (cellW + gap);
      const dy = gap + (cell.rowStart - 1) * (cellH + gap);
      const dw = cell.colSpan * cellW + (cell.colSpan - 1) * gap;
      const dh = cell.rowSpan * cellH + (cell.rowSpan - 1) * gap;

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
