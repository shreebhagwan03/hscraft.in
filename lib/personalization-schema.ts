import {
  CUTOUT_SVG_PATHS,
  CutoutShapeType,
  detectCutoutShape,
  detectFridgeMagnetCount,
  detectPhotoGridCount,
  getProductCollageLayout,
  isClockItem,
  isFlatFrameCategory,
} from '@/lib/photo-utils';

export type TemplateShapeType =
  | 'rect'
  | 'square'
  | 'rounded'
  | 'circle'
  | 'ellipse'
  | 'diamond'
  | 'heart'
  | 'cloud'
  | 'leaf'
  | '4-leaf'
  | 'drop'
  | 'balloon'
  | 'bean'
  | 'starburst'
  | 'octagon'
  | 'pentagon'
  | 'hexagon'
  | 'triangle'
  | 'arch'
  | 'jharokha'
  | 'custom-svg';

export const UNIVERSAL_SHAPE_SVG_PATHS: Record<Exclude<TemplateShapeType, 'custom-svg'>, string> = {
  rect: 'M4 4 L96 4 L96 96 L4 96 Z',
  square: CUTOUT_SVG_PATHS.square,
  rounded: CUTOUT_SVG_PATHS.rounded,
  circle: CUTOUT_SVG_PATHS.circle,
  ellipse: 'M50 8 A44 38 0 1 1 49.9 8 Z',
  diamond: CUTOUT_SVG_PATHS.diamond,
  triangle: CUTOUT_SVG_PATHS.triangle,
  heart: CUTOUT_SVG_PATHS.heart,
  cloud: CUTOUT_SVG_PATHS.cloud,
  leaf: CUTOUT_SVG_PATHS.leaf,
  '4-leaf': CUTOUT_SVG_PATHS['4-leaf'],
  drop: CUTOUT_SVG_PATHS.drop,
  balloon: CUTOUT_SVG_PATHS.balloon,
  bean: CUTOUT_SVG_PATHS.bean,
  starburst: CUTOUT_SVG_PATHS.starburst,
  octagon: CUTOUT_SVG_PATHS.octagon,
  pentagon: CUTOUT_SVG_PATHS.pentagon,
  hexagon: CUTOUT_SVG_PATHS.hexagon,
  arch: CUTOUT_SVG_PATHS.arch,
  jharokha: 'M12 94 L12 46 Q12 22 30 16 Q42 8 50 4 Q58 8 70 16 Q88 22 88 46 L88 94 Z',
};

export interface ProductCapabilities {
  customizable: boolean;
  supportsPhotos: boolean;
  supportsMultiplePhotos: boolean;
  supportsText: boolean;
  supportsName: boolean;
  supportsDate: boolean;
  supportsFrontBack: boolean;
  supportsCustomShapes: boolean;
  supportsMultipleLayers: boolean;
  minPhotos: number;
  maxPhotos: number;
  unsupportedReason?: string;
}

export interface NormalizedSlot {
  id: string;
  side: 'front' | 'back';
  label: string;
  x: number; // 0..1 normalized top-left X
  y: number; // 0..1 normalized top-left Y
  width: number; // 0..1 normalized width
  height: number; // 0..1 normalized height
  rotation: number; // degrees
  shape: TemplateShapeType;
  borderRadiusPct?: number;
  svgMaskPath?: string; // in normalized 0..100 viewBox
  required: boolean;
  zIndex: number;
  faceDetectFit?: boolean;
  bleedPct?: number;
}

export interface NormalizedTextSlot {
  id: string;
  side: 'front' | 'back';
  role: 'name' | 'date' | 'house-number' | 'subtitle' | 'custom';
  label: string;
  defaultText: string;
  placeholder: string;
  x: number; // 0..1 normalized top-left X
  y: number; // 0..1 normalized top-left Y
  width: number; // 0..1 normalized width
  height: number; // 0..1 normalized height
  rotation: number;
  fontFamily: string;
  fontSizePct: number; // height ratio (e.g. 0.055)
  fontWeight: number;
  color: string;
  align: 'left' | 'center' | 'right';
  letterSpacing?: number;
  zIndex: number;
  required?: boolean;
}

export type BackdropMode =
  | 'mockup'
  | 'transparent'
  | 'studio-fridge'
  | 'studio-keychain'
  | 'studio-tag'
  | 'studio-stand'
  | 'studio-frame'
  | 'studio-clock'
  | 'studio-nameplate';

export interface UniversalTemplate {
  id: string;
  productId: string;
  productTitle?: string;
  categoryId: string;
  productType: string;
  name: string;
  version: number;
  status: 'draft' | 'published';
  isAutoSuggested?: boolean;
  needsManualReview?: boolean;
  canvasWidth: number;
  canvasHeight: number;
  physicalWidthInches: number;
  physicalHeightInches: number;
  dpi: number;
  bleedInches: number;
  safeAreaPct: number;
  transparentBackground: boolean;
  backgroundAssetUrl: string;
  mockupAssetUrl: string;
  backgroundBackAssetUrl?: string;
  mockupBackAssetUrl?: string;
  backdropMode: BackdropMode;
  slots: NormalizedSlot[];
  textLayers: NormalizedTextSlot[];
  capabilities: ProductCapabilities;
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

export interface CustomerSlotState {
  slotId: string;
  photoUrl: string;
  originalFileName?: string;
  scale: number;
  offsetX: number;
  offsetY: number;
  rotation: number;
  faceCenter?: { x: number; y: number } | null;
}

export interface CustomerTextState {
  layerId: string;
  text: string;
  x?: number;
  y?: number;
  fontSizePct?: number;
  color?: string;
  fontFamily?: string;
}

export interface CustomerDesignRecord {
  designId: string;
  productId: string;
  productTitle: string;
  categoryId: string;
  templateId: string;
  templateVersion: number;
  variantLabel?: string;
  slots: CustomerSlotState[];
  textStates: CustomerTextState[];
  previewUrl: string;
  frontArtworkUrl?: string;
  backArtworkUrl?: string;
  exportStatus: 'pending' | 'ready' | 'failed';
  approvalStatus: 'pending' | 'approved' | 'rejected';
  productionStatus: 'queued' | 'in-print' | 'qc' | 'completed';
  rejectionReason?: string;
  instructions?: string;
  createdAt: number;
  updatedAt: number;
}

function mapCutoutToTemplateShape(shape: CutoutShapeType, title?: string): TemplateShapeType {
  const s = (title || '').toLowerCase();
  if (s.includes('jharokha')) return 'jharokha';
  if (s.includes('chakra')) return 'starburst';
  if (shape === 'triangle') return 'custom-svg';
  return shape as TemplateShapeType;
}

export function getShapeSvgPath(shape: TemplateShapeType, customPath?: string): string {
  if (customPath) return customPath;
  if (shape === 'custom-svg') return 'M50 6 L94 90 L6 90 Z';
  return UNIVERSAL_SHAPE_SVG_PATHS[shape] || UNIVERSAL_SHAPE_SVG_PATHS.rounded;
}

export interface ProductLiteInput {
  id: string;
  title: string;
  category: string;
  categoryName?: string;
  image?: string;
}

/**
 * Dynamically detects capabilities and generates a starter UniversalTemplate
 * from any storefront or future product without hardcoded per-SKU rules.
 */
export function inferCapabilitiesAndTemplate(product: ProductLiteInput): UniversalTemplate {
  const cat = (product.category || 'general').toLowerCase().trim();
  const title = product.title || '';
  const t = `${cat} ${title}`.toLowerCase();
  const cutout = detectCutoutShape(title, cat);
  const templateShape = mapCutoutToTemplateShape(cutout, title);
  const now = Date.now();

  // Check truly plain toys (unless photo/custom explicitly mentioned)
  if (cat === 'toys' && !t.includes('photo') && !t.includes('custom') && !t.includes('name')) {
    return {
      id: `tpl-${product.id}`,
      productId: product.id,
      productTitle: title,
      categoryId: cat,
      productType: 'collectible-toy',
      name: `${title} Standard Collectible`,
      version: 1,
      status: 'draft',
      isAutoSuggested: true,
      needsManualReview: false,
      canvasWidth: 1000,
      canvasHeight: 1000,
      physicalWidthInches: 6,
      physicalHeightInches: 6,
      dpi: 300,
      bleedInches: 0.125,
      safeAreaPct: 0.05,
      transparentBackground: false,
      backgroundAssetUrl: product.image || '',
      mockupAssetUrl: product.image || '',
      backdropMode: 'mockup',
      slots: [],
      textLayers: [],
      capabilities: {
        customizable: false,
        supportsPhotos: false,
        supportsMultiplePhotos: false,
        supportsText: false,
        supportsName: false,
        supportsDate: false,
        supportsFrontBack: false,
        supportsCustomShapes: false,
        supportsMultipleLayers: false,
        minPhotos: 0,
        maxPhotos: 0,
        unsupportedReason: 'Designer collectible toy without print/engraving surface',
      },
      createdAt: now,
      updatedAt: now,
    };
  }

  // 1. NAMEPLATES, KIDS DOOR SIGNS & FIXED-ARTWORK TEXT CUTOUTS (Text-first customization)
  if (
    cat === 'nameplates' ||
    t.includes('nameplate') ||
    t.includes('name plate') ||
    t.includes('door sign') ||
    t.includes('welcome baby pram')
  ) {
    const hasPhotoCue = /\b(photo|photos|collage|pic|pics|family photo)\b/i.test(title);
    return {
      id: `tpl-${product.id}`,
      productId: product.id,
      productTitle: title,
      categoryId: cat,
      productType: 'door-nameplate',
      name: `${title} Template`,
      version: 1,
      status: 'published',
      isAutoSuggested: true,
      needsManualReview: true,
      canvasWidth: 1200,
      canvasHeight: 750,
      physicalWidthInches: 14,
      physicalHeightInches: 8.75,
      dpi: 300,
      bleedInches: 0.125,
      safeAreaPct: 0.08,
      transparentBackground: false,
      backgroundAssetUrl: product.image || '',
      mockupAssetUrl: product.image || '',
      backdropMode: 'studio-nameplate',
      slots: hasPhotoCue
        ? [
            {
              id: 'np-photo-1',
              side: 'front',
              label: 'Family Photo',
              x: 0.1,
              y: 0.22,
              width: 0.24,
              height: 0.56,
              rotation: 0,
              shape: 'rounded',
              required: false,
              zIndex: 1,
              faceDetectFit: true,
            },
          ]
        : [],
      textLayers: [
        {
          id: 'np-house-no',
          side: 'front',
          role: 'house-number',
          label: 'Flat / House Number',
          defaultText: 'A-402',
          placeholder: 'e.g. A-402 / 14B',
          x: hasPhotoCue ? 0.42 : 0.15,
          y: 0.2,
          width: hasPhotoCue ? 0.48 : 0.7,
          height: 0.16,
          rotation: 0,
          fontFamily: 'Playfair Display, Georgia, serif',
          fontSizePct: 0.09,
          fontWeight: 800,
          color: '#f5d061',
          align: 'center',
          letterSpacing: 2,
          zIndex: 5,
          required: false,
        },
        {
          id: 'np-family-name',
          side: 'front',
          role: 'name',
          label: 'Family / Studio Name',
          defaultText: 'THE SHARMAS',
          placeholder: 'Enter family or business name',
          x: hasPhotoCue ? 0.38 : 0.1,
          y: 0.4,
          width: hasPhotoCue ? 0.54 : 0.8,
          height: 0.24,
          rotation: 0,
          fontFamily: 'Playfair Display, Georgia, serif',
          fontSizePct: 0.11,
          fontWeight: 800,
          color: '#ffffff',
          align: 'center',
          letterSpacing: 1.5,
          zIndex: 6,
          required: true,
        },
        {
          id: 'np-subtitle',
          side: 'front',
          role: 'subtitle',
          label: 'Subtitle / Welcome Line',
          defaultText: 'Welcome Home',
          placeholder: 'Optional tagline or members',
          x: hasPhotoCue ? 0.42 : 0.15,
          y: 0.67,
          width: hasPhotoCue ? 0.48 : 0.7,
          height: 0.13,
          rotation: 0,
          fontFamily: 'Inter, sans-serif',
          fontSizePct: 0.055,
          fontWeight: 600,
          color: '#fef3c7',
          align: 'center',
          letterSpacing: 1,
          zIndex: 7,
          required: false,
        },
      ],
      capabilities: {
        customizable: true,
        supportsPhotos: hasPhotoCue,
        supportsMultiplePhotos: false,
        supportsText: true,
        supportsName: true,
        supportsDate: false,
        supportsFrontBack: false,
        supportsCustomShapes: false,
        supportsMultipleLayers: true,
        minPhotos: 0,
        maxPhotos: hasPhotoCue ? 1 : 0,
      },
      createdAt: now,
      updatedAt: now,
    };
  }

  // 2. KEYCHAINS (2 Keychains Front + Back = up to 4 independent slots!)
  if (cat === 'keychains' || t.includes('keychain') || t.includes('keyring')) {
    const slotCount = Math.max(1, detectPhotoGridCount(title, cat));
    const hasFrontBack = t.includes('front and back') || slotCount >= 2;
    const slots: NormalizedSlot[] = [];
    for (let i = 0; i < slotCount; i++) {
      const side: 'front' | 'back' = hasFrontBack && i >= Math.ceil(slotCount / 2) ? 'back' : 'front';
      const sideIdx = side === 'front' ? i : i - Math.ceil(slotCount / 2);
      const isSecondPair = slotCount >= 4 && (sideIdx % 2 === 1);
      slots.push({
        id: `kc-slot-${i + 1}`,
        side,
        label:
          slotCount === 1
            ? 'Keychain Photo'
            : `Keychain #${(i % 2) + 1} (${side === 'front' ? 'Front' : 'Back'})`,
        x: slotCount >= 2 && (side === 'front' ? slotCount > 1 && Math.ceil(slotCount / 2) > 1 : Math.floor(slotCount / 2) > 1) ? (isSecondPair ? 0.54 : 0.08) : 0.25,
        y: 0.32,
        width: slotCount >= 2 && Math.ceil(slotCount / 2) > 1 ? 0.38 : 0.5,
        height: slotCount >= 2 && Math.ceil(slotCount / 2) > 1 ? 0.38 : 0.5,
        rotation: 0,
        shape: templateShape === 'rounded' || templateShape === 'square' ? 'rounded' : templateShape,
        required: i === 0,
        zIndex: i + 1,
        faceDetectFit: true,
      });
    }
    return {
      id: `tpl-${product.id}`,
      productId: product.id,
      productTitle: title,
      categoryId: cat,
      productType: 'personalized-keychain',
      name: `${title} Template`,
      version: 1,
      status: 'published',
      isAutoSuggested: true,
      needsManualReview: false,
      canvasWidth: 1000,
      canvasHeight: 1000,
      physicalWidthInches: 2.2,
      physicalHeightInches: 2.2,
      dpi: 300,
      bleedInches: 0.06,
      safeAreaPct: 0.06,
      transparentBackground: false,
      backgroundAssetUrl: product.image || '',
      mockupAssetUrl: product.image || '',
      backdropMode: 'mockup',
      slots,
      textLayers: [
        {
          id: 'kc-text-1',
          side: 'front',
          role: 'name',
          label: 'Optional Initials / Name',
          defaultText: '',
          placeholder: 'e.g. A & R',
          x: 0.22,
          y: 0.84,
          width: 0.56,
          height: 0.09,
          rotation: 0,
          fontFamily: 'Playfair Display, serif',
          fontSizePct: 0.042,
          fontWeight: 700,
          color: '#1c1917',
          align: 'center',
          zIndex: 20,
          required: false,
        },
      ],
      capabilities: {
        customizable: true,
        supportsPhotos: true,
        supportsMultiplePhotos: slotCount > 1,
        supportsText: true,
        supportsName: true,
        supportsDate: true,
        supportsFrontBack: hasFrontBack,
        supportsCustomShapes: true,
        supportsMultipleLayers: true,
        minPhotos: 1,
        maxPhotos: slotCount,
      },
      createdAt: now,
      updatedAt: now,
    };
  }

  // 3. FRIDGE MAGNETS (1, 2, or 3 independent magnet cutouts)
  if (cat === 'fridge-magnets' || t.includes('magnet') || t.includes('fridge')) {
    const magnetCount = detectFridgeMagnetCount(title, cat);
    const placements =
      magnetCount === 3
        ? [
            { x: 0.48, y: 0.1, w: 0.32, rot: 7 },
            { x: 0.22, y: 0.42, w: 0.33, rot: -10 },
            { x: 0.56, y: 0.43, w: 0.32, rot: 6 },
          ]
        : magnetCount === 2
        ? [
            { x: 0.22, y: 0.2, w: 0.39, rot: -5 },
            { x: 0.48, y: 0.4, w: 0.39, rot: 6 },
          ]
        : [{ x: 0.28, y: 0.24, w: 0.46, rot: templateShape === 'pentagon' || templateShape === 'diamond' ? -5 : 0 }];

    return {
      id: `tpl-${product.id}`,
      productId: product.id,
      productTitle: title,
      categoryId: cat,
      productType: 'fridge-magnet',
      name: `${title} Template`,
      version: 1,
      status: 'published',
      isAutoSuggested: true,
      needsManualReview: false,
      canvasWidth: 1000,
      canvasHeight: 1000,
      physicalWidthInches: 3.5,
      physicalHeightInches: 3.5,
      dpi: 300,
      bleedInches: 0.08,
      safeAreaPct: 0.06,
      transparentBackground: false,
      backgroundAssetUrl: product.image || '',
      mockupAssetUrl: product.image || '',
      backdropMode: 'mockup',
      slots: placements.map((p, idx) => ({
        id: `mag-slot-${idx + 1}`,
        side: 'front',
        label: magnetCount > 1 ? `Magnet #${idx + 1}` : 'Magnet Cutout',
        x: p.x,
        y: p.y,
        width: p.w,
        height: p.w,
        rotation: p.rot,
        shape: templateShape,
        svgMaskPath: t.includes('triangle') ? 'M50 6 L94 90 L6 90 Z' : undefined,
        required: idx === 0,
        zIndex: idx + 1,
        faceDetectFit: true,
      })),
      textLayers: [],
      capabilities: {
        customizable: true,
        supportsPhotos: true,
        supportsMultiplePhotos: magnetCount > 1,
        supportsText: false,
        supportsName: false,
        supportsDate: false,
        supportsFrontBack: false,
        supportsCustomShapes: true,
        supportsMultipleLayers: true,
        minPhotos: 1,
        maxPhotos: magnetCount,
      },
      createdAt: now,
      updatedAt: now,
    };
  }

  // 4. WALL CLOCKS (1–12+ multi-slot or single dial)
  if (isClockItem(cat, title)) {
    const rawCount = detectPhotoGridCount(title, cat);
    const layout = rawCount > 1 && rawCount < 12 ? getProductCollageLayout(title, rawCount) : null;
    const slots: NormalizedSlot[] =
      rawCount >= 12
        ? Array.from({ length: rawCount }, (_, idx) => {
            const angle = ((idx / rawCount) * Math.PI * 2) - Math.PI / 2;
            const r = 0.35;
            const sz = 0.16;
            return {
              id: `clk-slot-${idx + 1}`,
              side: 'front' as const,
              label: `Dial Photo #${idx + 1}`,
              x: Number((0.5 + Math.cos(angle) * r - sz / 2).toFixed(3)),
              y: Number((0.5 + Math.sin(angle) * r - sz / 2).toFixed(3)),
              width: sz,
              height: sz,
              rotation: 0,
              shape: 'circle',
              required: idx === 0,
              zIndex: idx + 1,
              faceDetectFit: true,
            };
          })
        : layout
        ? layout.cells.map((c, idx) => ({
            id: `clk-slot-${idx + 1}`,
            side: 'front' as const,
            label: `Dial Photo #${idx + 1}`,
            x: Number((0.08 + ((c.colStart - 1) / layout.cols) * 0.84).toFixed(3)),
            y: Number((0.08 + ((c.rowStart - 1) / layout.rows) * 0.84).toFixed(3)),
            width: Number(((c.colSpan / layout.cols) * 0.84).toFixed(3)),
            height: Number(((c.rowSpan / layout.rows) * 0.84).toFixed(3)),
            rotation: 0,
            shape: 'rounded',
            required: idx === 0,
            zIndex: idx + 1,
            faceDetectFit: true,
          }))
        : [
            {
              id: 'clk-dial-1',
              side: 'front',
              label: 'Clock Dial Photo',
              x: 0.08,
              y: 0.08,
              width: 0.84,
              height: 0.84,
              rotation: 0,
              shape: templateShape,
              required: true,
              zIndex: 1,
              faceDetectFit: true,
            },
          ];

    return {
      id: `tpl-${product.id}`,
      productId: product.id,
      productTitle: title,
      categoryId: cat,
      productType: 'wall-clock',
      name: `${title} Template`,
      version: 1,
      status: 'published',
      isAutoSuggested: true,
      needsManualReview: rawCount > 4,
      canvasWidth: 1000,
      canvasHeight: 1000,
      physicalWidthInches: 12,
      physicalHeightInches: 12,
      dpi: 300,
      bleedInches: 0.125,
      safeAreaPct: 0.06,
      transparentBackground: true,
      backgroundAssetUrl: product.image || '',
      mockupAssetUrl: product.image || '',
      backdropMode: 'studio-clock',
      slots,
      textLayers: [
        {
          id: 'clk-text-1',
          side: 'front',
          role: 'name',
          label: 'Optional Dial Name / Date',
          defaultText: '',
          placeholder: 'e.g. Forever Together',
          x: 0.25,
          y: 0.68,
          width: 0.5,
          height: 0.1,
          rotation: 0,
          fontFamily: 'Playfair Display, serif',
          fontSizePct: 0.042,
          fontWeight: 700,
          color: '#ffffff',
          align: 'center',
          zIndex: 20,
          required: false,
        },
      ],
      capabilities: {
        customizable: true,
        supportsPhotos: true,
        supportsMultiplePhotos: rawCount > 1,
        supportsText: true,
        supportsName: true,
        supportsDate: true,
        supportsFrontBack: false,
        supportsCustomShapes: true,
        supportsMultipleLayers: true,
        minPhotos: 1,
        maxPhotos: rawCount,
      },
      createdAt: now,
      updatedAt: now,
    };
  }

  // 5. TRAVEL ACCESSORY / LUGGAGE TAGS
  if (cat === 'travel-accessory' || cat === 'luggage-tags' || t.includes('luggage') || /\btag\b/.test(t)) {
    const slotCount = Math.max(1, detectPhotoGridCount(title, cat));
    const layout = getProductCollageLayout(title, slotCount);
    const padX = 0.28;
    const padY = 0.26;
    const areaW = 0.44;
    const areaH = 0.62;
    const slots: NormalizedSlot[] = layout.cells.map((c, idx) => ({
      id: `tag-slot-${idx + 1}`,
      side: 'front',
      label: `Tag Photo #${idx + 1}`,
      x: Number((padX + ((c.colStart - 1) / layout.cols) * areaW).toFixed(3)),
      y: Number((padY + ((c.rowStart - 1) / layout.rows) * areaH).toFixed(3)),
      width: Number(((c.colSpan / layout.cols) * areaW).toFixed(3)),
      height: Number(((c.rowSpan / layout.rows) * areaH).toFixed(3)),
      rotation: 0,
      shape: 'rounded',
      required: idx === 0,
      zIndex: idx + 1,
      faceDetectFit: true,
    }));

    return {
      id: `tpl-${product.id}`,
      productId: product.id,
      productTitle: title,
      categoryId: cat,
      productType: 'luggage-tag',
      name: `${title} Template`,
      version: 1,
      status: 'published',
      isAutoSuggested: true,
      needsManualReview: false,
      canvasWidth: 900,
      canvasHeight: 1100,
      physicalWidthInches: 2.5,
      physicalHeightInches: 4.0,
      dpi: 300,
      bleedInches: 0.08,
      safeAreaPct: 0.06,
      transparentBackground: false,
      backgroundAssetUrl: product.image || '',
      mockupAssetUrl: product.image || '',
      backdropMode: 'mockup',
      slots,
      textLayers: [
        {
          id: 'tag-name',
          side: 'front',
          role: 'name',
          label: 'Traveler Name / Contact',
          defaultText: '',
          placeholder: 'e.g. Deepak • +91...',
          x: 0.28,
          y: 0.89,
          width: 0.44,
          height: 0.07,
          rotation: 0,
          fontFamily: 'Inter, sans-serif',
          fontSizePct: 0.035,
          fontWeight: 700,
          color: '#ffffff',
          align: 'center',
          zIndex: 10,
          required: false,
        },
      ],
      capabilities: {
        customizable: true,
        supportsPhotos: true,
        supportsMultiplePhotos: slotCount > 1,
        supportsText: true,
        supportsName: true,
        supportsDate: false,
        supportsFrontBack: false,
        supportsCustomShapes: true,
        supportsMultipleLayers: true,
        minPhotos: 1,
        maxPhotos: slotCount,
      },
      createdAt: now,
      updatedAt: now,
    };
  }

  // 6. PHOTO STANDS / CAR DASHBOARD
  if (cat === 'photo-stands' || cat === 'car-dashboard' || t.includes('stand')) {
    const slotCount = detectPhotoGridCount(title, cat);
    const layout = getProductCollageLayout(title, slotCount);
    const slots: NormalizedSlot[] = layout.cells.map((c, idx) => ({
      id: `stand-slot-${idx + 1}`,
      side: 'front',
      label: slotCount > 1 ? `Stand Photo #${idx + 1}` : 'Stand Photo',
      x: Number((0.18 + ((c.colStart - 1) / layout.cols) * 0.64).toFixed(3)),
      y: Number((0.11 + ((c.rowStart - 1) / layout.rows) * 0.65).toFixed(3)),
      width: Number(((c.colSpan / layout.cols) * 0.64).toFixed(3)),
      height: Number(((c.rowSpan / layout.rows) * 0.65).toFixed(3)),
      rotation: 0,
      shape: slotCount > 1 ? 'rounded' : templateShape,
      required: idx === 0,
      zIndex: idx + 1,
      faceDetectFit: true,
    }));

    return {
      id: `tpl-${product.id}`,
      productId: product.id,
      productTitle: title,
      categoryId: cat,
      productType: 'photo-stand',
      name: `${title} Template`,
      version: 1,
      status: 'published',
      isAutoSuggested: true,
      needsManualReview: false,
      canvasWidth: 1000,
      canvasHeight: 1000,
      physicalWidthInches: 6,
      physicalHeightInches: 6,
      dpi: 300,
      bleedInches: 0.1,
      safeAreaPct: 0.05,
      transparentBackground: false,
      backgroundAssetUrl: product.image || '',
      mockupAssetUrl: product.image || '',
      backdropMode: 'mockup',
      slots,
      textLayers: [
        {
          id: 'stand-text',
          side: 'front',
          role: 'name',
          label: 'Custom Name / Quote',
          defaultText: '',
          placeholder: 'e.g. Best Memories 2026',
          x: 0.2,
          y: 0.8,
          width: 0.6,
          height: 0.09,
          rotation: 0,
          fontFamily: 'Playfair Display, serif',
          fontSizePct: 0.042,
          fontWeight: 700,
          color: '#fef3c7',
          align: 'center',
          zIndex: 10,
          required: false,
        },
      ],
      capabilities: {
        customizable: true,
        supportsPhotos: true,
        supportsMultiplePhotos: slotCount > 1,
        supportsText: true,
        supportsName: true,
        supportsDate: true,
        supportsFrontBack: false,
        supportsCustomShapes: true,
        supportsMultipleLayers: true,
        minPhotos: 1,
        maxPhotos: slotCount,
      },
      createdAt: now,
      updatedAt: now,
    };
  }

  // 7. PHOTOBOOKS / PHOTO ALBUMS
  if (cat === 'photobooks' || t.includes('album') || t.includes('photobook')) {
    return {
      id: `tpl-${product.id}`,
      productId: product.id,
      productTitle: title,
      categoryId: cat,
      productType: 'photobook-album',
      name: `${title} Cover Template`,
      version: 1,
      status: 'published',
      isAutoSuggested: true,
      needsManualReview: false,
      canvasWidth: 1000,
      canvasHeight: 1000,
      physicalWidthInches: 8,
      physicalHeightInches: 8,
      dpi: 300,
      bleedInches: 0.125,
      safeAreaPct: 0.06,
      transparentBackground: false,
      backgroundAssetUrl: product.image || '',
      mockupAssetUrl: product.image || '',
      backdropMode: 'mockup',
      slots: [
        {
          id: 'album-cover-1',
          side: 'front',
          label: 'Cover Hero Photo',
          x: 0.18,
          y: 0.19,
          width: 0.64,
          height: 0.62,
          rotation: 0,
          shape: 'rounded',
          required: true,
          zIndex: 2,
          faceDetectFit: true,
        },
      ],
      textLayers: [
        {
          id: 'album-title',
          side: 'front',
          role: 'name',
          label: 'Album Title / Couple Name',
          defaultText: '',
          placeholder: 'e.g. Our Goa Trip 2026',
          x: 0.18,
          y: 0.84,
          width: 0.64,
          height: 0.09,
          rotation: 0,
          fontFamily: 'Playfair Display, serif',
          fontSizePct: 0.045,
          fontWeight: 700,
          color: '#ffffff',
          align: 'center',
          zIndex: 10,
          required: false,
        },
      ],
      capabilities: {
        customizable: true,
        supportsPhotos: true,
        supportsMultiplePhotos: false,
        supportsText: true,
        supportsName: true,
        supportsDate: true,
        supportsFrontBack: false,
        supportsCustomShapes: false,
        supportsMultipleLayers: true,
        minPhotos: 1,
        maxPhotos: 1,
      },
      createdAt: now,
      updatedAt: now,
    };
  }

  // 8. FLAT FRAMES & PHOTO COLLAGES (`acrylic-photos`, `photo-frame`, `canvas-prints`, etc.)
  if (isFlatFrameCategory(cat, title)) {
    const slotCount = detectPhotoGridCount(title, cat);
    const layout = getProductCollageLayout(title, slotCount);
    const cw = layout.orientation === 'landscape' ? 1200 : layout.orientation === 'portrait' ? 900 : 1000;
    const ch = layout.orientation === 'landscape' ? 900 : layout.orientation === 'portrait' ? 1200 : 1000;
    const pad = 0.04;
    const gap = 0.015;
    const usableW = 1 - pad * 2;
    const usableH = 1 - pad * 2;

    const slots: NormalizedSlot[] = layout.cells.map((c, idx) => ({
      id: `frame-slot-${idx + 1}`,
      side: 'front',
      label: slotCount > 1 ? `Photo #${idx + 1}` : 'Main Frame Photo',
      x: Number((pad + ((c.colStart - 1) / layout.cols) * usableW + gap * 0.25).toFixed(3)),
      y: Number((pad + ((c.rowStart - 1) / layout.rows) * usableH + gap * 0.25).toFixed(3)),
      width: Number((((c.colSpan / layout.cols) * usableW) - gap * 0.5).toFixed(3)),
      height: Number((((c.rowSpan / layout.rows) * usableH) - gap * 0.5).toFixed(3)),
      rotation: 0,
      shape: slotCount > 1 ? 'rect' : templateShape === 'rounded' || templateShape === 'square' ? 'rect' : templateShape,
      required: idx === 0,
      zIndex: idx + 1,
      faceDetectFit: true,
    }));

    return {
      id: `tpl-${product.id}`,
      productId: product.id,
      productTitle: title,
      categoryId: cat,
      productType: slotCount > 1 ? 'photo-collage-frame' : 'acrylic-photo-frame',
      name: `${title} Template`,
      version: 1,
      status: 'published',
      isAutoSuggested: true,
      needsManualReview: false,
      canvasWidth: cw,
      canvasHeight: ch,
      physicalWidthInches: layout.orientation === 'landscape' ? 16 : layout.orientation === 'portrait' ? 12 : 12,
      physicalHeightInches: layout.orientation === 'landscape' ? 12 : layout.orientation === 'portrait' ? 16 : 12,
      dpi: 300,
      bleedInches: 0.125,
      safeAreaPct: 0.04,
      transparentBackground: false,
      backgroundAssetUrl: product.image || '',
      mockupAssetUrl: product.image || '',
      backdropMode: 'studio-frame',
      slots,
      textLayers: [
        {
          id: 'frame-inscription',
          side: 'front',
          role: 'name',
          label: 'Custom Inscription / Name & Date',
          defaultText: '',
          placeholder: 'e.g. Deepak & Priya • HSCraft 2026',
          x: 0.15,
          y: 0.84,
          width: 0.7,
          height: 0.09,
          rotation: 0,
          fontFamily: 'Playfair Display, serif',
          fontSizePct: 0.045,
          fontWeight: 700,
          color: '#b45309',
          align: 'center',
          zIndex: 25,
          required: false,
        },
      ],
      capabilities: {
        customizable: true,
        supportsPhotos: true,
        supportsMultiplePhotos: slotCount > 1,
        supportsText: true,
        supportsName: true,
        supportsDate: true,
        supportsFrontBack: false,
        supportsCustomShapes: false,
        supportsMultipleLayers: true,
        minPhotos: 1,
        maxPhotos: slotCount,
      },
      createdAt: now,
      updatedAt: now,
    };
  }

  // 9. GIFT ITEMS, "OTHER" THEMED CUTOUTS, PHONE COVERS, MUGS, WREATHS, ETC.
  const isPhone = t.includes('phone') || t.includes('cover') || t.includes('case');
  const isBestiesPhone = t.includes('best friend') || t.includes('besties');
  const isMug = t.includes('mug') || t.includes('cup');
  const isClapperOrBday = t.includes('clapper') || t.includes('birthday');
  const slotCount = Math.max(1, detectPhotoGridCount(title, cat));
  const box = isBestiesPhone
    ? { x: 0.32, y: 0.17, w: 0.36, h: 0.47 }
    : isPhone
    ? { x: 0.27, y: 0.14, w: 0.46, h: 0.7 }
    : isMug
    ? { x: 0.24, y: 0.24, w: 0.48, h: 0.52 }
    : isClapperOrBday
    ? { x: 0.22, y: 0.34, w: 0.56, h: 0.47 }
    : { x: 0.2, y: 0.2, w: 0.6, h: 0.56 };

  return {
    id: `tpl-${product.id}`,
    productId: product.id,
    productTitle: title,
    categoryId: cat,
    productType: isPhone ? 'phone-case' : isMug ? 'custom-mug' : 'personalized-gift-cutout',
    name: `${title} Template`,
    version: 1,
    status: 'published',
    isAutoSuggested: true,
    // Irregular shaped gift-item / 'other' plaques benefit from Admin AI region inspect
    needsManualReview: !isPhone && !isMug,
    canvasWidth: 1000,
    canvasHeight: 1000,
    physicalWidthInches: isPhone ? 3.2 : 6,
    physicalHeightInches: isPhone ? 6.2 : 6,
    dpi: 300,
    bleedInches: 0.1,
    safeAreaPct: 0.05,
    transparentBackground: false,
    backgroundAssetUrl: product.image || '',
    mockupAssetUrl: product.image || '',
    backdropMode: 'mockup',
    slots: Array.from({ length: slotCount }, (_, idx) => {
      const cols = slotCount > 1 ? Math.ceil(Math.sqrt(slotCount)) : 1;
      const rows = slotCount > 1 ? Math.ceil(slotCount / cols) : 1;
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      return {
        id: `gift-slot-${idx + 1}`,
        side: 'front',
        label: slotCount > 1 ? `Photo #${idx + 1}` : 'Gift Cutout Photo',
        x: Number((box.x + (col / cols) * box.w).toFixed(3)),
        y: Number((box.y + (row / rows) * box.h).toFixed(3)),
        width: Number((box.w / cols).toFixed(3)),
        height: Number((box.h / rows).toFixed(3)),
        rotation: 0,
        shape: slotCount > 1 ? 'rounded' : templateShape,
        required: idx === 0,
        zIndex: idx + 1,
        faceDetectFit: true,
      };
    }),
    textLayers: [
      {
        id: 'gift-text-1',
        side: 'front',
        role: 'name',
        label: 'Recipient Name / Greeting',
        defaultText: '',
        placeholder: 'e.g. Happy Birthday Ananya',
        x: 0.18,
        y: 0.83,
        width: 0.64,
        height: 0.1,
        rotation: 0,
        fontFamily: 'Playfair Display, serif',
        fontSizePct: 0.045,
        fontWeight: 700,
        color: '#1c1917',
        align: 'center',
        zIndex: 20,
        required: false,
      },
    ],
    capabilities: {
      customizable: true,
      supportsPhotos: true,
      supportsMultiplePhotos: slotCount > 1,
      supportsText: true,
      supportsName: true,
      supportsDate: true,
      supportsFrontBack: false,
      supportsCustomShapes: true,
      supportsMultipleLayers: true,
      minPhotos: 1,
      maxPhotos: slotCount,
    },
    createdAt: now,
    updatedAt: now,
  };
}
