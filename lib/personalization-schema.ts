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
  | 'star'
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
  ellipse: 'M50 0 A50 50 0 1 1 49.9 0 Z',
  diamond: CUTOUT_SVG_PATHS.diamond,
  triangle: CUTOUT_SVG_PATHS.triangle,
  heart: CUTOUT_SVG_PATHS.heart,
  cloud: CUTOUT_SVG_PATHS.cloud,
  leaf: CUTOUT_SVG_PATHS.leaf,
  '4-leaf': CUTOUT_SVG_PATHS['4-leaf'],
  drop: CUTOUT_SVG_PATHS.drop,
  balloon: CUTOUT_SVG_PATHS.balloon,
  bean: CUTOUT_SVG_PATHS.bean,
  star: 'M50 4 L63 34 L96 38 L71 61 L78 94 L50 78 L22 94 L29 61 L4 38 L37 34 Z',
  starburst: CUTOUT_SVG_PATHS.starburst,
  octagon: CUTOUT_SVG_PATHS.octagon,
  pentagon: CUTOUT_SVG_PATHS.pentagon,
  hexagon: CUTOUT_SVG_PATHS.hexagon,
  arch: CUTOUT_SVG_PATHS.arch,
  jharokha: 'M6 96 L6 46 Q6 20 26 14 Q40 6 50 3 Q60 6 74 14 Q94 20 94 46 L94 96 Z',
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
  /** Optional 4-corner normalized [tlX, tlY, trX, trY, brX, brY, blX, blY] quad in 0..1 stage coords for tilted 3D mockups */
  perspectiveQuad?: [number, number, number, number, number, number, number, number];
  fitMode?: 'cover' | 'contain';
  faceDetectFit?: boolean;
  bleedPct?: number;
  safeAreaPct?: number;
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

export type TemplateStatus = 'draft' | 'published' | 'archived';
export type OrientationMode = 'locked' | 'auto' | 'portrait' | 'landscape';

export interface TemplateSizeOption {
  id: string;
  label: string;
  widthInches: number;
  heightInches: number;
  dpi?: number;
  extraPrice: number;
}

export interface TemplateVariantOption {
  id: string;
  label: string;
  extraPrice: number;
  thicknessMm?: number;
  materialType?: 'acrylic' | 'wood' | 'metal' | 'matte' | 'gloss';
  colorHex?: string;
}

export interface Template3DConfig {
  enabled: boolean;
  modelType:
    | 'acrylic-block'
    | 'framed-board'
    | 'clock-disc'
    | 'keychain-slab'
    | 'nameplate-plaque'
    | 'custom-glb';
  modelUrl?: string;
  thicknessMm: number;
  materialPreset: 'acrylic' | 'wood' | 'metal' | 'matte' | 'gloss';
  edgeColorHex?: string;
  allowFrontBack: boolean;
}

export interface SelectedCustomizationOptions {
  sizeId?: string;
  sizeLabel?: string;
  widthInches?: number;
  heightInches?: number;
  dpi?: number;
  thicknessLabel?: string;
  thicknessMm?: number;
  materialLabel?: string;
  materialPreset?: Template3DConfig['materialPreset'];
  finishLabel?: string;
  orientation?: 'portrait' | 'landscape' | 'square';
  priceExtra?: number;
}

export interface TemplateVersionSnapshot {
  version: number;
  status: TemplateStatus;
  savedAt: number;
  manualLocked?: boolean;
  slots: NormalizedSlot[];
  textLayers: NormalizedTextSlot[];
  capabilities: ProductCapabilities;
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
  decorationAssetUrl?: string;
  renderClockOverlay?: boolean;
  backdropMode: BackdropMode;
  orientationMode?: OrientationMode;
  supportsOrientationSwitch?: boolean;
  sizeOptions?: TemplateSizeOption[];
  thicknessOptions?: TemplateVariantOption[];
  materialOptions?: TemplateVariantOption[];
  finishOptions?: TemplateVariantOption[];
  threeDConfig?: Template3DConfig;
  notes?: string;
}

export interface UniversalTemplate {
  id: string;
  productId: string;
  productTitle?: string;
  categoryId: string;
  productType: string;
  name: string;
  version: number;
  status: TemplateStatus;
  schemaVersion?: number;
  disabledByAdmin?: boolean;
  manualLocked?: boolean;
  isAutoSuggested?: boolean;
  needsManualReview?: boolean;
  publishedSnapshot?: TemplateVersionSnapshot;
  versionHistory?: TemplateVersionSnapshot[];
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
  decorationAssetUrl?: string;
  renderClockOverlay?: boolean;
  backdropMode: BackdropMode;
  orientationMode?: OrientationMode;
  supportsOrientationSwitch?: boolean;
  sizeOptions?: TemplateSizeOption[];
  thicknessOptions?: TemplateVariantOption[];
  materialOptions?: TemplateVariantOption[];
  finishOptions?: TemplateVariantOption[];
  threeDConfig?: Template3DConfig;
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
  /** Optional 4-corner normalized [tlX, tlY, trX, trY, brX, brY, blX, blY] quad in 0..1 stage coords for tilted 3D mockups */
  perspectiveQuad?: [number, number, number, number, number, number, number, number];
  fitMode?: 'cover' | 'contain';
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
  templateSnapshot?: TemplateVersionSnapshot;
  variantLabel?: string;
  selectedOptions?: SelectedCustomizationOptions;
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
  personalizationEnabled?: boolean;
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

  // 1. NAMEPLATES & DOOR SIGNS (Text-first customization)
  if (
    cat === 'nameplates' ||
    t.includes('nameplate') ||
    t.includes('name plate') ||
    t.includes('door sign')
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
    const explicitFrontBack =
      t.includes('front and back') ||
      t.includes('front & back') ||
      t.includes('dual sided') ||
      t.includes('double sided') ||
      t.includes('2 side') ||
      t.includes('both side');
    const slotCount = Math.max(explicitFrontBack ? 2 : 1, detectPhotoGridCount(title, cat));
    const hasFrontBack = explicitFrontBack || slotCount >= 2;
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

export interface TemplateValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export function isValidSvgPathString(pathStr?: string): boolean {
  const s = (pathStr || '').trim();
  if (!s || s.length < 6) return false;
  // Must start with M/m move command and contain valid SVG path tokens only
  return /^[Mm]\s*[-\d.,\s]+[A-Za-z0-9\s.,-]+$/.test(s) && /[LlHhVvCcSsQqTtAaZz]/.test(s);
}

/**
 * Validates normalized bounds, SVG paths, capabilities, front/back sides,
 * physical print dimensions, DPI, bleed, and accidental overlap before publishing.
 */
export function validateUniversalTemplate(template: UniversalTemplate): TemplateValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!template.productId) errors.push('Template is missing productId.');
  if (!template.capabilities) errors.push('Template is missing capabilities matrix.');

  const physW = Number(template.physicalWidthInches) || 0;
  const physH = Number(template.physicalHeightInches) || 0;
  const dpi = Number(template.dpi) || 0;
  const bleed = Number(template.bleedInches) || 0;

  if (physW <= 0 || physH <= 0) {
    errors.push('Physical print width and height must be greater than 0 inches.');
  }
  if (dpi < 150 || dpi > 600) {
    errors.push('Export DPI must be between 150 and 600.');
  }
  if (bleed < 0 || bleed >= Math.min(physW || 1, physH || 1) * 0.4) {
    errors.push('Bleed margin must be non-negative and smaller than 40% of print size.');
  }

  const slots = template.slots || [];
  const textLayers = template.textLayers || [];

  if (template.capabilities?.customizable) {
    if (template.capabilities.supportsPhotos && slots.length === 0) {
      errors.push('Photo-enabled template must contain at least one photo slot.');
    }
    if (
      !template.capabilities.supportsPhotos &&
      template.capabilities.supportsText &&
      textLayers.length === 0
    ) {
      errors.push('Text-only personalized template must contain at least one text layer.');
    }
  }

  const seenSlotIds = new Set<string>();
  for (const s of slots) {
    if (!s.id || !s.id.trim()) {
      errors.push('Every photo slot must have a unique non-empty ID.');
    } else if (seenSlotIds.has(s.id)) {
      errors.push(`Duplicate slot ID detected: "${s.id}".`);
    } else {
      seenSlotIds.add(s.id);
    }

    if (s.side !== 'front' && s.side !== 'back') {
      errors.push(`Slot "${s.label || s.id}" has invalid side "${s.side}".`);
    }
    if (s.width <= 0.01 || s.height <= 0.01) {
      errors.push(`Slot "${s.label || s.id}" has zero or tiny dimensions.`);
    }
    if (s.x < -0.001 || s.y < -0.001 || s.x + s.width > 1.005 || s.y + s.height > 1.005) {
      errors.push(`Slot "${s.label || s.id}" exceeds the 0..1 normalized canvas bounds.`);
    }
    if (s.shape === 'custom-svg' && !isValidSvgPathString(s.svgMaskPath)) {
      errors.push(`Slot "${s.label || s.id}" uses custom-svg without a valid SVG mask path.`);
    }
    if (s.perspectiveQuad !== undefined) {
      if (
        !Array.isArray(s.perspectiveQuad) ||
        s.perspectiveQuad.length !== 8 ||
        s.perspectiveQuad.some((n) => typeof n !== 'number' || !Number.isFinite(n) || n < -0.1 || n > 1.1)
      ) {
        errors.push(`Slot "${s.label || s.id}" has an invalid 4-corner perspective quad.`);
      }
    }
  }

  // Warn on significant unintentional overlap between same-side slots
  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      const a = slots[i];
      const b = slots[j];
      if ((a.side || 'front') !== (b.side || 'front')) continue;
      const ix = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
      const iy = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
      const interArea = ix * iy;
      const minArea = Math.max(0.0001, Math.min(a.width * a.height, b.width * b.height));
      if (interArea / minArea > 0.25) {
        warnings.push(
          `Slots "${a.label || a.id}" and "${b.label || b.id}" (${a.side}) overlap by more than 25%.`
        );
      }
    }
  }

  for (const t of textLayers) {
    if (t.x < -0.02 || t.y < -0.02 || t.x + t.width > 1.05 || t.y + t.height > 1.05) {
      errors.push(`Text layer "${t.label || t.id}" extends outside normalized canvas bounds.`);
    }
  }

  if (template.capabilities?.customizable && template.backdropMode === 'mockup' && !template.mockupAssetUrl) {
    warnings.push('No front product mockup asset URL configured.');
  }
  if (template.capabilities?.supportsFrontBack && !slots.some((s) => s.side === 'back') && !textLayers.some((t) => t.side === 'back')) {
    warnings.push('Front & Back capability enabled, but Back side currently has no photo or text slots.');
  }
  if (template.needsManualReview) {
    warnings.push('AI mockup analysis flagged low/uncertain confidence — verify slot positions visually before publishing.');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

export function extractTemplateSnapshot(tpl: UniversalTemplate): TemplateVersionSnapshot {
  return JSON.parse(
    JSON.stringify({
      version: tpl.version || 1,
      status: tpl.status,
      savedAt: Date.now(),
      manualLocked: Boolean(tpl.manualLocked),
      slots: tpl.slots || [],
      textLayers: tpl.textLayers || [],
      capabilities: tpl.capabilities,
      canvasWidth: tpl.canvasWidth || 1000,
      canvasHeight: tpl.canvasHeight || 1000,
      physicalWidthInches: tpl.physicalWidthInches || 8,
      physicalHeightInches: tpl.physicalHeightInches || 8,
      dpi: tpl.dpi || 300,
      bleedInches: tpl.bleedInches ?? 0.125,
      safeAreaPct: tpl.safeAreaPct ?? 0.05,
      transparentBackground: Boolean(tpl.transparentBackground),
      backgroundAssetUrl: tpl.backgroundAssetUrl || '',
      mockupAssetUrl: tpl.mockupAssetUrl || '',
      backgroundBackAssetUrl: tpl.backgroundBackAssetUrl || '',
      mockupBackAssetUrl: tpl.mockupBackAssetUrl || '',
      decorationAssetUrl: tpl.decorationAssetUrl || '',
      renderClockOverlay: Boolean(tpl.renderClockOverlay),
      backdropMode: tpl.backdropMode || 'mockup',
      orientationMode: tpl.orientationMode,
      supportsOrientationSwitch: tpl.supportsOrientationSwitch,
      sizeOptions: tpl.sizeOptions,
      thicknessOptions: tpl.thicknessOptions,
      materialOptions: tpl.materialOptions,
      finishOptions: tpl.finishOptions,
      threeDConfig: tpl.threeDConfig,
      notes: tpl.notes || '',
    })
  );
}

export function applySnapshotToTemplate(
  base: UniversalTemplate,
  snap: TemplateVersionSnapshot,
  statusOverride?: TemplateStatus,
  newVersion?: number
): UniversalTemplate {
  return {
    ...base,
    version: newVersion ?? snap.version,
    status: statusOverride ?? snap.status,
    manualLocked: snap.manualLocked ?? base.manualLocked,
    slots: JSON.parse(JSON.stringify(snap.slots || [])),
    textLayers: JSON.parse(JSON.stringify(snap.textLayers || [])),
    capabilities: JSON.parse(JSON.stringify(snap.capabilities)),
    canvasWidth: snap.canvasWidth,
    canvasHeight: snap.canvasHeight,
    physicalWidthInches: snap.physicalWidthInches,
    physicalHeightInches: snap.physicalHeightInches,
    dpi: snap.dpi,
    bleedInches: snap.bleedInches,
    safeAreaPct: snap.safeAreaPct,
    transparentBackground: snap.transparentBackground,
    backgroundAssetUrl: snap.backgroundAssetUrl,
    mockupAssetUrl: snap.mockupAssetUrl,
    backgroundBackAssetUrl: snap.backgroundBackAssetUrl,
    mockupBackAssetUrl: snap.mockupBackAssetUrl,
    decorationAssetUrl: snap.decorationAssetUrl,
    renderClockOverlay: snap.renderClockOverlay ?? base.renderClockOverlay,
    backdropMode: snap.backdropMode,
    orientationMode: snap.orientationMode,
    supportsOrientationSwitch: snap.supportsOrientationSwitch,
    sizeOptions: snap.sizeOptions ? JSON.parse(JSON.stringify(snap.sizeOptions)) : base.sizeOptions,
    thicknessOptions: snap.thicknessOptions ? JSON.parse(JSON.stringify(snap.thicknessOptions)) : base.thicknessOptions,
    materialOptions: snap.materialOptions ? JSON.parse(JSON.stringify(snap.materialOptions)) : base.materialOptions,
    finishOptions: snap.finishOptions ? JSON.parse(JSON.stringify(snap.finishOptions)) : base.finishOptions,
    threeDConfig: snap.threeDConfig ? JSON.parse(JSON.stringify(snap.threeDConfig)) : base.threeDConfig,
    notes: snap.notes,
    updatedAt: Date.now(),
  };
}

/**
 * Resolves defaults for Stage 2 Options & Stage 3 3D Preview from template metadata when
 * an Admin has not overridden them yet. Never alters fixed product shape or pricing.
 */
export function resolveTemplate3DConfig(tpl: UniversalTemplate): Template3DConfig {
  if (tpl.threeDConfig) return tpl.threeDConfig;
  const t = `${tpl.categoryId} ${tpl.productType} ${tpl.productTitle || ''}`.toLowerCase();
  if (!tpl.capabilities?.customizable || tpl.productType === 'collectible-toy') {
    return {
      enabled: false,
      modelType: 'acrylic-block',
      thicknessMm: 5,
      materialPreset: 'matte',
      allowFrontBack: false,
    };
  }
  if (t.includes('clock')) {
    return {
      enabled: true,
      modelType: 'clock-disc',
      thicknessMm: 5,
      materialPreset: 'acrylic',
      allowFrontBack: false,
    };
  }
  if (t.includes('keychain')) {
    return {
      enabled: true,
      modelType: 'keychain-slab',
      thicknessMm: 4,
      materialPreset: 'acrylic',
      allowFrontBack: Boolean(tpl.capabilities?.supportsFrontBack),
    };
  }
  if (t.includes('nameplate') || t.includes('door sign')) {
    return {
      enabled: true,
      modelType: 'nameplate-plaque',
      thicknessMm: 6,
      materialPreset: 'wood',
      allowFrontBack: false,
    };
  }
  if (t.includes('magnet')) {
    return {
      enabled: true,
      modelType: 'acrylic-block',
      thicknessMm: 4,
      materialPreset: 'acrylic',
      allowFrontBack: false,
    };
  }
  if (tpl.backdropMode === 'studio-frame' || t.includes('frame')) {
    return {
      enabled: true,
      modelType: t.includes('acrylic') ? 'acrylic-block' : 'framed-board',
      thicknessMm: t.includes('acrylic') ? 8 : 18,
      materialPreset: t.includes('acrylic') ? 'acrylic' : 'wood',
      allowFrontBack: Boolean(tpl.capabilities?.supportsFrontBack),
    };
  }
  return {
    enabled: true,
    modelType: 'acrylic-block',
    thicknessMm: 8,
    materialPreset: 'acrylic',
    allowFrontBack: Boolean(tpl.capabilities?.supportsFrontBack),
  };
}

export function canTemplateSwitchOrientation(tpl: UniversalTemplate): boolean {
  if (tpl.orientationMode === 'locked') return false;
  if (tpl.supportsOrientationSwitch === true) return true;
  if (tpl.supportsOrientationSwitch === false) return false;
  // Auto-allow orientation switch ONLY for clean rectangular/rounded flat frame layouts (never shaped cutouts/clocks/magnets)
  const slots = tpl.slots || [];
  if (tpl.backdropMode === 'studio-frame' && slots.length === 1) {
    return slots[0].shape === 'rect' || slots[0].shape === 'rounded' || slots[0].shape === 'square';
  }
  return false;
}

export function applyOrientationToTemplate(
  tpl: UniversalTemplate,
  target: 'portrait' | 'landscape'
): UniversalTemplate {
  if (!canTemplateSwitchOrientation(tpl)) return tpl;
  const cw = tpl.canvasWidth || 1000;
  const ch = tpl.canvasHeight || 1000;
  const pw = tpl.physicalWidthInches || 8;
  const ph = tpl.physicalHeightInches || 8;

  const isPortraitNow = ph > pw || ch > cw;
  const wantsPortrait = target === 'portrait';
  if ((wantsPortrait && isPortraitNow) || (!wantsPortrait && pw > ph)) {
    return tpl;
  }

  return {
    ...tpl,
    canvasWidth: wantsPortrait ? Math.min(cw, ch) : Math.max(cw, ch),
    canvasHeight: wantsPortrait ? Math.max(cw, ch) : Math.min(cw, ch),
    physicalWidthInches: wantsPortrait ? Math.min(pw, ph) : Math.max(pw, ph),
    physicalHeightInches: wantsPortrait ? Math.max(pw, ph) : Math.min(pw, ph),
  };
}

export interface SlotQualityReport {
  effectiveDpi: number;
  level: 'excellent' | 'good' | 'low';
  label: string;
}

export function computeSlotPrintQuality(
  slot: NormalizedSlot,
  naturalW: number,
  naturalH: number,
  physicalWidthInches: number,
  physicalHeightInches: number,
  scale = 1
): SlotQualityReport {
  if (!naturalW || !naturalH) {
    return { effectiveDpi: 0, level: 'low', label: 'Unknown resolution' };
  }
  const slotWIn = Math.max(0.5, physicalWidthInches * slot.width);
  const slotHIn = Math.max(0.5, physicalHeightInches * slot.height);
  const effectiveZoom = Math.max(1, scale || 1);
  const dpiX = naturalW / (slotWIn * effectiveZoom);
  const dpiY = naturalH / (slotHIn * effectiveZoom);
  const minDpi = Math.round(Math.min(dpiX, dpiY));

  if (minDpi >= 220) {
    return { effectiveDpi: minDpi, level: 'excellent', label: `Print Sharp (${minDpi} DPI)` };
  }
  if (minDpi >= 130) {
    return { effectiveDpi: minDpi, level: 'good', label: `Good Print Quality (${minDpi} DPI)` };
  }
  return {
    effectiveDpi: minDpi,
    level: 'low',
    label: `Low Resolution (${minDpi} DPI — try a sharper photo or smaller size)`,
  };
}

export function getEffectiveSizeOptions(
  tpl: UniversalTemplate,
  productSizes?: Array<{ id: string; label: string; dimensions: string; extraPrice: number }>
): TemplateSizeOption[] {
  if (Array.isArray(tpl.sizeOptions) && tpl.sizeOptions.length > 0) {
    return tpl.sizeOptions;
  }
  if (Array.isArray(productSizes) && productSizes.length > 0) {
    return productSizes.map((s) => {
      const m = (s.dimensions || '').match(/(\d+(?:\.\d+)?)\s*["”x×*]+\s*(\d+(?:\.\d+)?)/i);
      const w = m ? Number(m[1]) : tpl.physicalWidthInches || 8;
      const h = m ? Number(m[2]) : tpl.physicalHeightInches || 8;
      return {
        id: s.id,
        label: s.dimensions ? `${s.label} (${s.dimensions})` : s.label,
        widthInches: w > 0 ? w : 8,
        heightInches: h > 0 ? h : 8,
        dpi: tpl.dpi || 300,
        extraPrice: Math.max(0, Number(s.extraPrice) || 0),
      };
    });
  }
  const pw = tpl.physicalWidthInches || 8;
  const ph = tpl.physicalHeightInches || 8;
  return [
    {
      id: 'standard',
      label: `Standard (${pw}" × ${ph}")`,
      widthInches: pw,
      heightInches: ph,
      dpi: tpl.dpi || 300,
      extraPrice: 0,
    },
  ];
}

/**
 * Resolves the authoritative storefront template for a product:
 * - Honors product-level disable (`personalizationEnabled === false`) & admin disable.
 * - Archived templates never appear on storefront.
 * - Never leaks unapproved Draft templates to the storefront (falls back to publishedSnapshot if present,
 *   or returns a non-customizable draft sentinel when no published version exists yet).
 */
export function resolveActiveStorefrontTemplate(
  product: ProductLiteInput,
  saved?: UniversalTemplate | null
): UniversalTemplate {
  if (product.personalizationEnabled === false) {
    const base = saved || inferCapabilitiesAndTemplate(product);
    return {
      ...base,
      disabledByAdmin: true,
      capabilities: {
        ...base.capabilities,
        customizable: false,
        supportsPhotos: false,
        supportsMultiplePhotos: false,
        supportsText: false,
        minPhotos: 0,
        maxPhotos: 0,
        unsupportedReason: 'Personalization disabled by administrator',
      },
    };
  }

  if (saved) {
    if (saved.status === 'archived') {
      return {
        ...saved,
        capabilities: {
          ...saved.capabilities,
          customizable: false,
          supportsPhotos: false,
          supportsMultiplePhotos: false,
          supportsText: false,
          minPhotos: 0,
          maxPhotos: 0,
          unsupportedReason: 'Template archived by administrator',
        },
      };
    }

    if (saved.disabledByAdmin || !saved.capabilities?.customizable) {
      return {
        ...saved,
        capabilities: {
          ...saved.capabilities,
          customizable: false,
          supportsPhotos: false,
          supportsMultiplePhotos: false,
          supportsText: false,
          minPhotos: 0,
          maxPhotos: 0,
          unsupportedReason:
            saved.capabilities?.unsupportedReason || 'Personalization disabled by administrator',
        },
      };
    }

    if (saved.status === 'published') {
      return saved;
    }

    // Active template doc is currently saved as a newer Draft -> serve last published snapshot if available
    if (saved.publishedSnapshot && saved.publishedSnapshot.status === 'published') {
      return applySnapshotToTemplate(saved, saved.publishedSnapshot, 'published');
    }

    // Draft-only template with no published version yet -> do not activate draft slots on storefront
    return {
      ...saved,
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
        unsupportedReason: 'Template is awaiting admin publication',
      },
    };
  }

  return inferCapabilitiesAndTemplate(product);
}
