'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  Upload,
  RotateCcw,
  RotateCw,
  Undo2,
  Redo2,
  Trash2,
  Sparkles,
  Type,
  ShoppingBag,
  ZoomIn,
  ZoomOut,
  Check,
  Image as ImageIcon,
  ArrowRight,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  AlertTriangle,
  Sliders,
  Box,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import {
  CustomerDesignRecord,
  CustomerSlotState,
  CustomerTextState,
  SelectedCustomizationOptions,
  TemplateSizeOption,
  TemplateVariantOption,
  UniversalTemplate,
  applyOrientationToTemplate,
  canTemplateSwitchOrientation,
  computeSlotPrintQuality,
  extractTemplateSnapshot,
  getEffectiveSizeOptions,
  resolveTemplate3DConfig,
} from '@/lib/personalization-schema';
import { compressImageToDataUrl } from '@/lib/photo-utils';
import { ProductSizeOption } from '@/lib/products-data';
import { detectSmartFacePlacement } from '@/lib/ai-face-detect';
import { saveCustomerDesignToFirestore } from '@/lib/personalization-db';
import { sounds } from '@/lib/audio';

const KonvaCustomerStage = dynamic(
  () => import('@/components/KonvaCustomerStage').then((m) => m.KonvaCustomerStage),
  { ssr: false }
);

const ThreeDProductPreview = dynamic(
  () => import('@/components/ThreeDProductPreview').then((m) => m.ThreeDProductPreview),
  { ssr: false }
);

interface EditorSnapshot {
  slots: CustomerSlotState[];
  textStates: CustomerTextState[];
}

interface UniversalCustomerEditorProps {
  template: UniversalTemplate;
  productTitle: string;
  productPrice: number;
  productImage: string;
  productSizes?: ProductSizeOption[];
  masterPhoto?: string | null;
  isAdminTestMode?: boolean;
  onCompleteDesign: (payload: {
    designRecord: CustomerDesignRecord;
    openCartDrawer: boolean;
  }) => Promise<void> | void;
}

const FONT_CHOICES = [
  'Playfair Display, Georgia, serif',
  'Cinzel, Georgia, serif',
  'Inter, sans-serif',
  'Cormorant Garamond, Georgia, serif',
];

function measureImageDimensions(src: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !src) {
      resolve({ w: 0, h: 0 });
      return;
    }
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve({ w: img.naturalWidth || 0, h: img.naturalHeight || 0 });
    img.onerror = () => resolve({ w: 0, h: 0 });
    img.src = src;
  });
}

export const UniversalCustomerEditor: React.FC<UniversalCustomerEditorProps> = ({
  template,
  productTitle,
  productPrice,
  productImage,
  productSizes,
  masterPhoto = null,
  isAdminTestMode = false,
  onCompleteDesign,
}) => {
  const [stageStep, setStageStep] = useState<1 | 2 | 3>(1);
  const [activeSide, setActiveSide] = useState<'front' | 'back'>('front');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>(() =>
    (template.physicalHeightInches || 8) >= (template.physicalWidthInches || 8)
      ? 'portrait'
      : 'landscape'
  );

  const allowOrientationSwitch = useMemo(
    () => canTemplateSwitchOrientation(template),
    [template]
  );

  const orientedTemplate = useMemo(
    () => (allowOrientationSwitch ? applyOrientationToTemplate(template, orientation) : template),
    [template, orientation, allowOrientationSwitch]
  );

  const availableSizes: TemplateSizeOption[] = useMemo(
    () => getEffectiveSizeOptions(template, productSizes),
    [template, productSizes]
  );
  const thicknessChoices: TemplateVariantOption[] = useMemo(
    () => template.thicknessOptions || [],
    [template.thicknessOptions]
  );
  const materialChoices: TemplateVariantOption[] = useMemo(
    () => template.materialOptions || [],
    [template.materialOptions]
  );
  const finishChoices: TemplateVariantOption[] = useMemo(
    () => template.finishOptions || [],
    [template.finishOptions]
  );

  const [selectedSizeId, setSelectedSizeId] = useState<string>(() => availableSizes[0]?.id || 'standard');
  const [selectedThicknessId, setSelectedThicknessId] = useState<string>(
    () => template.thicknessOptions?.[0]?.id || ''
  );
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>(
    () => template.materialOptions?.[0]?.id || ''
  );
  const [selectedFinishId, setSelectedFinishId] = useState<string>(
    () => template.finishOptions?.[0]?.id || ''
  );

  const [slotStates, setSlotStates] = useState<CustomerSlotState[]>(() =>
    (template.slots || []).map((s) => ({
      slotId: s.id,
      photoUrl: masterPhoto || '',
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      rotation: 0,
      faceCenter: null,
    }))
  );
  const [textStates, setTextStates] = useState<CustomerTextState[]>(() =>
    (template.textLayers || []).map((t) => ({
      layerId: t.id,
      text: t.defaultText || '',
      x: t.x,
      y: t.y,
      fontSizePct: t.fontSizePct,
      color: t.color,
      fontFamily: t.fontFamily,
    }))
  );

  const [photoDims, setPhotoDims] = useState<Record<string, { w: number; h: number }>>({});
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(
    template.slots?.[0]?.id || null
  );
  const [history, setHistory] = useState<EditorSnapshot[]>([]);
  const [future, setFuture] = useState<EditorSnapshot[]>([]);
  const [aiStatusNote, setAiStatusNote] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [instructions, setInstructions] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  // Stage 3 live composite canvas snapshot & view mode
  const [capturedFrontTexture, setCapturedFrontTexture] = useState<string>('');
  const [capturedBackTexture, setCapturedBackTexture] = useState<string>('');
  const [stage3ViewTab, setStage3ViewTab] = useState<'3d' | 'proof'>('3d');
  const [generatedProof, setGeneratedProof] = useState<{
    previewDataUrl?: string;
    frontArtworkUrl?: string;
    backArtworkUrl?: string;
    widthPx?: number;
    heightPx?: number;
    dpi?: number;
  } | null>(null);

  const stageRef = useRef<any>(null);
  const multiUploadRef = useRef<HTMLInputElement | null>(null);
  const singleSlotUploadRef = useRef<HTMLInputElement | null>(null);
  const targetSlotRef = useRef<string | null>(null);

  // Reset cleanly when product template changes
  useEffect(() => {
    setStageStep(1);
    setOrientation(
      (template.physicalHeightInches || 8) >= (template.physicalWidthInches || 8)
        ? 'portrait'
        : 'landscape'
    );
    setSelectedSizeId(availableSizes[0]?.id || 'standard');
    setSelectedThicknessId(template.thicknessOptions?.[0]?.id || '');
    setSelectedMaterialId(template.materialOptions?.[0]?.id || '');
    setSelectedFinishId(template.finishOptions?.[0]?.id || '');
    setSlotStates(
      (template.slots || []).map((s) => ({
        slotId: s.id,
        photoUrl: masterPhoto || '',
        scale: 1,
        offsetX: 0,
        offsetY: 0,
        rotation: 0,
        faceCenter: null,
      }))
    );
    setTextStates(
      (template.textLayers || []).map((t) => ({
        layerId: t.id,
        text: t.defaultText || '',
        x: t.x,
        y: t.y,
        fontSizePct: t.fontSizePct,
        color: t.color,
        fontFamily: t.fontFamily,
      }))
    );
    setPhotoDims({});
    setSelectedSlotId(template.slots?.[0]?.id || null);
    setActiveSide('front');
    setHistory([]);
    setFuture([]);
    setCapturedFrontTexture('');
    setCapturedBackTexture('');
    setGeneratedProof(null);
    setValidationError(null);
  }, [template.id]);

  useEffect(() => {
    if (!masterPhoto) return;
    setSlotStates((current) =>
      (template.slots || []).map((slot) => {
        const existing = current.find((state) => state.slotId === slot.id);
        return existing?.photoUrl
          ? existing
          : {
              slotId: slot.id,
              photoUrl: masterPhoto,
              scale: existing?.scale ?? 1,
              offsetX: existing?.offsetX ?? 0,
              offsetY: existing?.offsetY ?? 0,
              rotation: existing?.rotation ?? 0,
              faceCenter: existing?.faceCenter ?? null,
            };
      })
    );
  }, [masterPhoto, template.slots]);

  // Active chosen Stage 2 specs & dimensions
  const activeSizeOption = useMemo(
    () => availableSizes.find((s) => s.id === selectedSizeId) || availableSizes[0],
    [availableSizes, selectedSizeId]
  );
  const activeThicknessOption = useMemo(
    () => thicknessChoices.find((t) => t.id === selectedThicknessId) || null,
    [thicknessChoices, selectedThicknessId]
  );
  const activeMaterialOption = useMemo(
    () => materialChoices.find((m) => m.id === selectedMaterialId) || null,
    [materialChoices, selectedMaterialId]
  );
  const activeFinishOption = useMemo(
    () => finishChoices.find((f) => f.id === selectedFinishId) || null,
    [finishChoices, selectedFinishId]
  );

  const threeDConfig = useMemo(() => resolveTemplate3DConfig(orientedTemplate), [orientedTemplate]);

  // Compute physical inches from selected size + unlocked orientation
  const effectivePhysicalDims = useMemo(() => {
    const rawW = activeSizeOption?.widthInches || orientedTemplate.physicalWidthInches || 8;
    const rawH = activeSizeOption?.heightInches || orientedTemplate.physicalHeightInches || 8;
    if (!allowOrientationSwitch) {
      return { widthInches: rawW, heightInches: rawH };
    }
    return orientation === 'portrait'
      ? { widthInches: Math.min(rawW, rawH), heightInches: Math.max(rawW, rawH) }
      : { widthInches: Math.max(rawW, rawH), heightInches: Math.min(rawW, rawH) };
  }, [activeSizeOption, orientedTemplate, allowOrientationSwitch, orientation]);

  const effectiveDpi = activeSizeOption?.dpi || orientedTemplate.dpi || 300;
  const effectiveThicknessMm = activeThicknessOption?.thicknessMm || threeDConfig.thicknessMm || 6;
  const effectiveMaterialPreset =
    activeMaterialOption?.materialType || threeDConfig.materialPreset || 'acrylic';

  const optionExtraPrice =
    (activeSizeOption?.extraPrice || 0) +
    (activeThicknessOption?.extraPrice || 0) +
    (activeMaterialOption?.extraPrice || 0) +
    (activeFinishOption?.extraPrice || 0);
  const totalUnitPrice = Math.max(0, Number(productPrice) + optionExtraPrice);

  const selectedOptionsSummary: SelectedCustomizationOptions = useMemo(
    () => ({
      sizeId: activeSizeOption?.id,
      sizeLabel: activeSizeOption?.label,
      widthInches: effectivePhysicalDims.widthInches,
      heightInches: effectivePhysicalDims.heightInches,
      dpi: effectiveDpi,
      thicknessLabel: activeThicknessOption?.label || `${effectiveThicknessMm}mm Standard`,
      thicknessMm: effectiveThicknessMm,
      materialLabel: activeMaterialOption?.label || effectiveMaterialPreset,
      materialPreset: effectiveMaterialPreset,
      finishLabel: activeFinishOption?.label,
      orientation:
        effectivePhysicalDims.heightInches > effectivePhysicalDims.widthInches
          ? 'portrait'
          : effectivePhysicalDims.widthInches > effectivePhysicalDims.heightInches
          ? 'landscape'
          : 'square',
      priceExtra: optionExtraPrice,
    }),
    [
      activeSizeOption,
      effectivePhysicalDims,
      effectiveDpi,
      activeThicknessOption,
      effectiveThicknessMm,
      activeMaterialOption,
      effectiveMaterialPreset,
      activeFinishOption,
      optionExtraPrice,
    ]
  );

  // Sync Stage 2 canvas aspect ratio when size/orientation changes (preserving normalized 0..1 slots cleanly!)
  const stageDisplayTemplate = useMemo(() => {
    const ratio = effectivePhysicalDims.widthInches / Math.max(0.5, effectivePhysicalDims.heightInches);
    return {
      ...orientedTemplate,
      canvasWidth: ratio >= 1 ? 1000 : Math.round(1000 * ratio),
      canvasHeight: ratio >= 1 ? Math.round(1000 / ratio) : 1000,
      physicalWidthInches: effectivePhysicalDims.widthInches,
      physicalHeightInches: effectivePhysicalDims.heightInches,
      dpi: effectiveDpi,
    };
  }, [orientedTemplate, effectivePhysicalDims, effectiveDpi]);

  const pushHistory = (nextSlots: CustomerSlotState[], nextTexts: CustomerTextState[]) => {
    setHistory((h) => [...h.slice(-19), { slots: slotStates, textStates }]);
    setFuture([]);
    setSlotStates(nextSlots);
    setTextStates(nextTexts);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setFuture((f) => [{ slots: slotStates, textStates }, ...f]);
    setHistory((h) => h.slice(0, -1));
    setSlotStates(prev.slots);
    setTextStates(prev.textStates);
    sounds.playPop(460);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setHistory((h) => [...h, { slots: slotStates, textStates }]);
    setFuture((f) => f.slice(1));
    setSlotStates(next.slots);
    setTextStates(next.textStates);
    sounds.playPop(540);
  };

  const updateSlotState = (slotId: string, patch: Partial<CustomerSlotState>) => {
    const nextSlots = slotStates.map((s) => (s.slotId === slotId ? { ...s, ...patch } : s));
    pushHistory(nextSlots, textStates);
  };

  const updateTextState = (layerId: string, patch: Partial<CustomerTextState>) => {
    const nextTexts = textStates.map((t) => (t.layerId === layerId ? { ...t, ...patch } : t));
    setTextStates(nextTexts);
  };

  const processUploadIntoSlot = async (
    file: File
  ): Promise<{ patch: Partial<CustomerSlotState>; dims: { w: number; h: number } }> => {
    const compressed = await compressImageToDataUrl(file, 1400, 0.9);
    const dims = await measureImageDimensions(compressed);
    const faceFit = await detectSmartFacePlacement(compressed);
    return {
      patch: {
        photoUrl: compressed,
        originalFileName: file.name,
        scale: faceFit.recommendedScale || 1,
        offsetX: faceFit.recommendedOffsetX,
        offsetY: faceFit.recommendedOffsetY,
        rotation: 0,
        fitMode: undefined,
        faceCenter: faceFit.faceCenter,
      },
      dims,
    };
  };

  const nudgeSlotPosition = (slotId: string, curState: CustomerSlotState, dx: number, dy: number) => {
    const nx = Math.max(-0.85, Math.min(0.85, Number(((curState.offsetX || 0) + dx).toFixed(3))));
    const ny = Math.max(-0.85, Math.min(0.85, Number(((curState.offsetY || 0) + dy).toFixed(3))));
    updateSlotState(slotId, { offsetX: nx, offsetY: ny });
    sounds.playPop(490);
  };

  const maybeAutoDetectOrientation = (dims: { w: number; h: number }) => {
    if (!allowOrientationSwitch || template.orientationMode === 'portrait' || template.orientationMode === 'landscape') {
      return;
    }
    if (dims.w > 0 && dims.h > 0 && Math.abs(dims.w - dims.h) / Math.max(dims.w, dims.h) > 0.1) {
      setOrientation(dims.w > dims.h ? 'landscape' : 'portrait');
    }
  };

  const handleDistributeFiles = async (files: FileList | null) => {
    if (!files || files.length === 0 || !template.slots?.length) return;
    const picked = Array.from(files).slice(0, template.slots.length);
    setAiStatusNote('Analyzing photo dimensions, faces & fitting into independent slot(s)...');
    const processed = await Promise.all(picked.map((f) => processUploadIntoSlot(f)));

    if (processed[0]?.dims) {
      maybeAutoDetectOrientation(processed[0].dims);
    }

    const dimsMap: Record<string, { w: number; h: number }> = { ...photoDims };
    const nextSlots = slotStates.map((st, idx) => {
      const entry = processed[idx];
      if (!entry) return st;
      if (entry.patch.photoUrl) dimsMap[entry.patch.photoUrl] = entry.dims;
      return { ...st, ...entry.patch };
    });

    setPhotoDims(dimsMap);
    pushHistory(nextSlots, textStates);
    setValidationError(null);
    setAiStatusNote(
      `Fitted ${processed.length} photo(s) cleanly into independent slots (${processed.length} face/resolution check(s) completed).`
    );
    sounds.playChime();
  };

  const handleSingleSlotUpload = async (files: FileList | null) => {
    const file = files?.[0];
    const slotId = targetSlotRef.current || selectedSlotId;
    if (!file || !slotId) return;
    setAiStatusNote('Running AI Face-Fit & Resolution check...');
    const { patch, dims } = await processUploadIntoSlot(file);
    if (patch.photoUrl) {
      setPhotoDims((prev) => ({ ...prev, [patch.photoUrl!]: dims }));
    }
    maybeAutoDetectOrientation(dims);
    updateSlotState(slotId, patch);
    setValidationError(null);
    setAiStatusNote(
      patch.faceCenter
        ? 'AI Face-Fit centered subject inside the mask. Drag or zoom anytime to refine.'
        : 'Photo fitted cleanly. Adjust pan, zoom, or rotation as desired.'
    );
    sounds.playChime();
  };

  const selectedSlotDef = useMemo(
    () => stageDisplayTemplate.slots?.find((s) => s.id === selectedSlotId) || null,
    [stageDisplayTemplate.slots, selectedSlotId]
  );
  const selectedSlotState = useMemo(
    () => slotStates.find((s) => s.slotId === selectedSlotId) || null,
    [slotStates, selectedSlotId]
  );

  // Quality warnings across all filled slots based on Stage 2 print size
  const slotQualityReports = useMemo(() => {
    return (stageDisplayTemplate.slots || []).map((slot) => {
      const st = slotStates.find((x) => x.slotId === slot.id);
      const dims = st?.photoUrl ? photoDims[st.photoUrl] : undefined;
      if (!st?.photoUrl || !dims) return { slot, report: null };
      return {
        slot,
        report: computeSlotPrintQuality(
          slot,
          dims.w,
          dims.h,
          effectivePhysicalDims.widthInches,
          effectivePhysicalDims.heightInches,
          st.scale
        ),
      };
    });
  }, [stageDisplayTemplate.slots, slotStates, photoDims, effectivePhysicalDims]);

  const lowResWarnings = slotQualityReports.filter((x) => x.report?.level === 'low');

  const validateStage1 = (): boolean => {
    if (template.capabilities.supportsPhotos) {
      const missingReq = (template.slots || []).filter((slot) => {
        if (!slot.required) return false;
        const st = slotStates.find((x) => x.slotId === slot.id);
        return !st?.photoUrl;
      });
      if (missingReq.length > 0) {
        const first = missingReq[0];
        setSelectedSlotId(first.id);
        if (first.side && first.side !== activeSide) setActiveSide(first.side);
        setValidationError(`Please upload a photo for required slot: ${missingReq.map((s) => s.label).join(', ')}`);
        return false;
      }

      const filledCount = slotStates.filter((s) => Boolean(s.photoUrl)).length;
      const minNeeded = Math.max(0, Number(template.capabilities.minPhotos) || 0);
      if (filledCount < minNeeded) {
        setValidationError(`Please upload at least ${minNeeded} photo(s) for this product.`);
        return false;
      }
    }

    const missingText = (template.textLayers || []).filter((layer) => {
      if (!layer.required) return false;
      const st = textStates.find((x) => x.layerId === layer.id);
      return !(st?.text || layer.defaultText || '').trim();
    });
    if (missingText.length > 0) {
      setValidationError(`Please fill required text field: ${missingText.map((t) => t.label).join(', ')}`);
      return false;
    }

    setValidationError(null);
    return true;
  };

  const captureCanvasTextures = () => {
    try {
      const stageData = stageRef.current?.toDataURL({ pixelRatio: 2 });
      if (stageData) {
        if (activeSide === 'back') setCapturedBackTexture(stageData);
        else setCapturedFrontTexture(stageData);
      }
    } catch {
      // Non-fatal; Stage 3 can still use server proof or product image
    }
  };

  const handleGoToStep = (nextStep: 1 | 2 | 3) => {
    if (nextStep > 1 && !validateStage1()) return;
    if (stageStep === 1 && nextStep > 1) {
      captureCanvasTextures();
    }
    if (nextStep === 3 && stageStep !== 3) {
      setStage3ViewTab(threeDConfig.enabled ? '3d' : 'proof');
      void handleRunPrintExportPreview();
    }
    sounds.playPop(520);
    setStageStep(nextStep);
  };

  const runServerExport = async () => {
    const resFront = await fetch('/api/export-artwork', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        template: stageDisplayTemplate,
        templateVersion: template.version,
        slots: slotStates,
        textStates,
        outputFormat: stageDisplayTemplate.transparentBackground ? 'png' : 'jpeg',
        side: 'front',
        strictRequired: true,
        overrideWidthInches: effectivePhysicalDims.widthInches,
        overrideHeightInches: effectivePhysicalDims.heightInches,
        overrideDpi: effectiveDpi,
        orientation: allowOrientationSwitch ? orientation : undefined,
      }),
    });
    const dataFront = await resFront.json();
    if (!dataFront.ok) {
      throw new Error(dataFront.error || 'Front print artwork export failed.');
    }

    let backArtworkUrl = '';
    let backPreviewUrl = '';
    if (template.capabilities.supportsFrontBack) {
      const resBack = await fetch('/api/export-artwork', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          template: stageDisplayTemplate,
          templateVersion: template.version,
          slots: slotStates,
          textStates,
          outputFormat: stageDisplayTemplate.transparentBackground ? 'png' : 'jpeg',
          side: 'back',
          strictRequired: true,
          overrideWidthInches: effectivePhysicalDims.widthInches,
          overrideHeightInches: effectivePhysicalDims.heightInches,
          overrideDpi: effectiveDpi,
          orientation: allowOrientationSwitch ? orientation : undefined,
        }),
      });
      const dataBack = await resBack.json();
      if (!dataBack.ok) {
        throw new Error(dataBack.error || 'Back print artwork export failed.');
      }
      backArtworkUrl = dataBack.artworkDataUrl || '';
      backPreviewUrl = dataBack.previewDataUrl || '';
    }

    return {
      previewDataUrl: dataFront.previewDataUrl || '',
      frontArtworkUrl: dataFront.artworkDataUrl || '',
      backArtworkUrl,
      backPreviewUrl,
      widthPx: dataFront.widthPx,
      heightPx: dataFront.heightPx,
      dpi: dataFront.dpi,
    };
  };

  const handleRunPrintExportPreview = async () => {
    try {
      const exported = await runServerExport();
      setGeneratedProof(exported);
      if (exported.previewDataUrl && !capturedFrontTexture) {
        setCapturedFrontTexture(exported.previewDataUrl);
      }
      if (exported.backPreviewUrl && !capturedBackTexture) {
        setCapturedBackTexture(exported.backPreviewUrl);
      }
    } catch {
      // Final add/save will report loudly if anything fails
    }
  };

  const handleSaveAndAdd = async (openDrawer: boolean) => {
    if (isExporting) return;
    if (!validateStage1()) return;

    setValidationError(null);
    setIsExporting(true);
    try {
      const designId = `HSC-DES-${Date.now().toString(36).toUpperCase()}`;
      let exported;
      try {
        exported = await runServerExport();
        setGeneratedProof(exported);
      } catch (err) {
        setValidationError(
          err instanceof Error ? err.message : 'Unable to export print artwork. Please retry.'
        );
        return;
      }

      const previewUrl = capturedFrontTexture || exported.previewDataUrl || productImage;
      const variantDesc = [
        selectedOptionsSummary.sizeLabel,
        activeThicknessOption?.label,
        activeMaterialOption?.label,
        activeFinishOption?.label,
        allowOrientationSwitch ? `${orientation.toUpperCase()}` : null,
      ]
        .filter(Boolean)
        .join(' • ');

      const designRecord: CustomerDesignRecord = {
        designId,
        productId: template.productId,
        productTitle,
        categoryId: template.categoryId,
        templateId: template.id,
        templateVersion: template.version,
        templateSnapshot: extractTemplateSnapshot(stageDisplayTemplate),
        variantLabel: variantDesc || `Custom v${template.version}`,
        selectedOptions: selectedOptionsSummary,
        slots: slotStates.filter((s) => Boolean(s.photoUrl)),
        textStates: textStates.filter((t) => Boolean(t.text.trim())),
        previewUrl,
        frontArtworkUrl: exported.frontArtworkUrl || undefined,
        backArtworkUrl: exported.backArtworkUrl || undefined,
        exportStatus: 'ready',
        approvalStatus: 'pending',
        productionStatus: 'queued',
        instructions: instructions.trim() || undefined,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      if (!isAdminTestMode) {
        await saveCustomerDesignToFirestore(designRecord).catch(() => {});
      }
      await onCompleteDesign({ designRecord, openCartDrawer: openDrawer });
    } finally {
      setIsExporting(false);
    }
  };

  const caps = template.capabilities;
  const filledSlotCount = slotStates.filter((s) => Boolean(s.photoUrl)).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%' }}>
      {/* Top Three-Stage OMGS-Inspired Stepper Header */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: 8,
          padding: 8,
          borderRadius: 14,
          background: '#ffffff',
          border: '1px solid #e7e5e4',
        }}
      >
        {(
          [
            { step: 1, label: '1. Design Studio', sub: 'Upload, Crop & Text', icon: ImageIcon },
            { step: 2, label: '2. Size & Options', sub: `${effectivePhysicalDims.widthInches}"×${effectivePhysicalDims.heightInches}"`, icon: Sliders },
            { step: 3, label: threeDConfig.enabled ? '3. 3D Preview & Buy' : '3. Proof & Finalize', sub: 'Inspect & Checkout', icon: Box },
          ] as const
        ).map((st) => {
          const Icon = st.icon;
          const isCurrent = stageStep === st.step;
          const isDone = stageStep > st.step;
          return (
            <button
              key={st.step}
              type="button"
              onClick={() => handleGoToStep(st.step)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '9px 10px',
                borderRadius: 10,
                border: isCurrent ? '1.5px solid #b45309' : '1px solid transparent',
                background: isCurrent
                  ? 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)'
                  : isDone
                  ? '#f0fdf4'
                  : '#fafaf9',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <span
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 999,
                  background: isCurrent ? '#b45309' : isDone ? '#15803d' : '#e7e5e4',
                  color: isCurrent || isDone ? '#ffffff' : '#57534e',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {isDone ? <Check className="w-3.5 h-3.5" /> : <Icon className="w-3.5 h-3.5" />}
              </span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#1c1917', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {st.label}
                </div>
                <div style={{ fontSize: 10.5, color: '#78716c', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {st.sub}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Hidden File Inputs */}
      <input
        ref={multiUploadRef}
        type="file"
        accept="image/*"
        multiple={caps.supportsMultiplePhotos}
        style={{ display: 'none' }}
        onChange={(e) => handleDistributeFiles(e.target.files)}
      />
      <input
        ref={singleSlotUploadRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => handleSingleSlotUpload(e.target.files)}
      />

      {/* ================== STAGE 1: DESIGN EDITOR ================== */}
      {stageStep === 1 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            gap: 20,
            alignItems: 'start',
            width: '100%',
          }}
        >
          {/* Left: Live Konva Stage */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                {caps.supportsFrontBack ? (
                  <div style={{ display: 'flex', gap: 4, background: '#f5f5f4', padding: 4, borderRadius: 10 }}>
                    {(['front', 'back'] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setActiveSide(s)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 8,
                          border: 'none',
                          fontSize: 12,
                          fontWeight: 800,
                          cursor: 'pointer',
                          background: activeSide === s ? '#b45309' : 'transparent',
                          color: activeSide === s ? '#ffffff' : '#57534e',
                        }}
                      >
                        {s === 'front' ? 'Front Design' : 'Back Design'}
                      </button>
                    ))}
                  </div>
                ) : (
                  <span style={{ fontSize: 12, fontWeight: 800, color: '#92400e' }}>
                    Live Customizer • v{template.version}
                  </span>
                )}

                {allowOrientationSwitch && (
                  <div style={{ display: 'flex', gap: 4, background: '#f5f5f4', padding: 3, borderRadius: 8 }}>
                    {(['portrait', 'landscape'] as const).map((ori) => (
                      <button
                        key={ori}
                        type="button"
                        onClick={() => {
                          setOrientation(ori);
                          sounds.playPop(490);
                        }}
                        style={{
                          padding: '4px 9px',
                          borderRadius: 6,
                          border: 'none',
                          fontSize: 11,
                          fontWeight: 800,
                          cursor: 'pointer',
                          background: orientation === ori ? '#1c1917' : 'transparent',
                          color: orientation === ori ? '#ffffff' : '#57534e',
                          textTransform: 'capitalize',
                        }}
                      >
                        {ori}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  disabled={history.length === 0}
                  onClick={handleUndo}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    border: '1px solid #e7e5e4',
                    background: '#ffffff',
                    opacity: history.length === 0 ? 0.45 : 1,
                    cursor: history.length === 0 ? 'default' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  <Undo2 className="w-3.5 h-3.5" /> Undo
                </button>
                <button
                  type="button"
                  disabled={future.length === 0}
                  onClick={handleRedo}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    border: '1px solid #e7e5e4',
                    background: '#ffffff',
                    opacity: future.length === 0 ? 0.45 : 1,
                    cursor: future.length === 0 ? 'default' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  <Redo2 className="w-3.5 h-3.5" /> Redo
                </button>
              </div>
            </div>

            <KonvaCustomerStage
              template={stageDisplayTemplate}
              side={activeSide}
              slotStates={slotStates}
              textStates={textStates}
              selectedSlotId={selectedSlotId}
              onSelectSlot={setSelectedSlotId}
              onUpdateSlotState={updateSlotState}
              onUpdateTextState={updateTextState}
              stageRef={stageRef}
            />

            {aiStatusNote && (
              <div
                style={{
                  padding: '8px 12px',
                  borderRadius: 10,
                  background: '#fffbeb',
                  border: '1px solid #fde68a',
                  color: '#92400e',
                  fontSize: 12,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{aiStatusNote}</span>
              </div>
            )}
          </div>

          {/* Right: Photo Slot, Quality & Text Controls */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              padding: 18,
              borderRadius: 16,
              background: '#ffffff',
              border: '1px solid #e7e5e4',
              boxShadow: '0 8px 24px rgba(28,25,23,0.06)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, color: '#b45309', textTransform: 'uppercase' }}>
                  {template.productType.replace(/-/g, ' ')}
                </div>
                <h3 style={{ margin: '2px 0 4px', fontSize: '1.1rem', fontWeight: 800, color: '#1c1917' }}>
                  {productTitle}
                </h3>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#92400e' }}>
                  ₹{totalUnitPrice.toLocaleString('en-IN')}
                </div>
                <div style={{ fontSize: 10.5, color: '#78716c', fontWeight: 700 }}>
                  {effectivePhysicalDims.widthInches}&quot; × {effectivePhysicalDims.heightInches}&quot;
                </div>
              </div>
            </div>

            {caps.supportsPhotos && (template.slots || []).length > 0 && (
              <div style={{ borderTop: '1px dashed #e7e5e4', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => multiUploadRef.current?.click()}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    padding: '11px 14px',
                    borderRadius: 10,
                    background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
                    border: '1.5px dashed #d97706',
                    color: '#78350f',
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  <Upload className="w-4 h-4" />
                  <span>
                    {caps.supportsMultiplePhotos
                      ? `Upload Photos (${filledSlotCount}/${template.slots.length} Slots Filled)`
                      : filledSlotCount > 0
                      ? 'Replace Uploaded Photo'
                      : 'Upload Photo From Device'}
                  </span>
                </button>

                {template.slots.length > 1 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {template.slots.map((slot) => {
                      const st = slotStates.find((x) => x.slotId === slot.id);
                      const isSel = selectedSlotId === slot.id;
                      const filled = Boolean(st?.photoUrl);
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => {
                            setSelectedSlotId(slot.id);
                            if (slot.side && slot.side !== activeSide) setActiveSide(slot.side);
                          }}
                          style={{
                            padding: '5px 10px',
                            borderRadius: 999,
                            border: isSel ? '1.5px solid #b45309' : '1px solid #d6d3d1',
                            background: isSel ? '#fef3c7' : filled ? '#ecfdf5' : '#ffffff',
                            color: isSel ? '#78350f' : filled ? '#15803d' : '#57534e',
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {slot.label} {filled ? '✓' : slot.required ? '*' : ''}
                        </button>
                      );
                    })}
                  </div>
                )}

                {selectedSlotDef && selectedSlotState && (
                  <div
                    style={{
                      padding: 12,
                      borderRadius: 12,
                      background: '#faf8f5',
                      border: '1px solid #e7e5e4',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 12, fontWeight: 800, color: '#1c1917' }}>
                        {selectedSlotDef.label}
                      </span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => {
                            targetSlotRef.current = selectedSlotDef.id;
                            singleSlotUploadRef.current?.click();
                          }}
                          style={{
                            padding: '4px 9px',
                            borderRadius: 8,
                            border: '1px solid #d97706',
                            background: '#ffffff',
                            color: '#92400e',
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          <ImageIcon className="w-3 h-3 inline mr-1" />
                          {selectedSlotState.photoUrl ? 'Replace' : 'Choose Photo'}
                        </button>
                        {selectedSlotState.photoUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              updateSlotState(selectedSlotDef.id, {
                                photoUrl: '',
                                scale: 1,
                                offsetX: 0,
                                offsetY: 0,
                                rotation: 0,
                              })
                            }
                            title="Remove photo"
                            style={{
                              padding: '4px 8px',
                              borderRadius: 8,
                              border: '1px solid #fecdd3',
                              background: '#fff1f2',
                              color: '#be123c',
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    {selectedSlotState.photoUrl && (
                      <>
                        {/* Live Photo Resolution / Print Quality Indicator */}
                        {(() => {
                          const q = slotQualityReports.find((x) => x.slot.id === selectedSlotDef.id)?.report;
                          if (!q) return null;
                          return (
                            <div
                              style={{
                                padding: '5px 8px',
                                borderRadius: 8,
                                fontSize: 11,
                                fontWeight: 700,
                                background:
                                  q.level === 'excellent'
                                    ? '#ecfdf5'
                                    : q.level === 'good'
                                    ? '#eff6ff'
                                    : '#fffbeb',
                                color:
                                  q.level === 'excellent'
                                    ? '#15803d'
                                    : q.level === 'good'
                                    ? '#1d4ed8'
                                    : '#b45309',
                                border: `1px solid ${
                                  q.level === 'excellent'
                                    ? '#bbf7d0'
                                    : q.level === 'good'
                                    ? '#bfdbfe'
                                    : '#fde68a'
                                }`,
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                              }}
                            >
                              {q.level === 'low' ? (
                                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <Check className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>{q.label}</span>
                            </div>
                          );
                        })()}

                        {/* Position Nudge Arrows + Fill/Fit Switch (Mobile & Precision Friendly) */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <span style={{ fontSize: 11, fontWeight: 700, color: '#57534e', marginRight: 2 }}>Move:</span>
                            {(
                              [
                                ['Left', -0.08, 0, ArrowLeft],
                                ['Up', 0, -0.08, ArrowUp],
                                ['Down', 0, 0.08, ArrowDown],
                                ['Right', 0.08, 0, ArrowRight],
                              ] as const
                            ).map(([lbl, dx, dy, Icon]) => (
                              <button
                                key={lbl}
                                type="button"
                                title={`Move ${lbl}`}
                                onClick={() => nudgeSlotPosition(selectedSlotDef.id, selectedSlotState, dx, dy)}
                                style={{
                                  width: 26,
                                  height: 26,
                                  borderRadius: 6,
                                  border: '1px solid #d6d3d1',
                                  background: '#ffffff',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  cursor: 'pointer',
                                  color: '#44403c',
                                }}
                              >
                                <Icon className="w-3.5 h-3.5" />
                              </button>
                            ))}
                          </div>

                          <div style={{ display: 'flex', gap: 4, background: '#f5f5f4', padding: 2, borderRadius: 7 }}>
                            {(
                              [
                                ['cover', 'Fill Mask'],
                                ['contain', 'Fit All'],
                              ] as const
                            ).map(([mode, modeLabel]) => {
                              const activeMode = selectedSlotState.fitMode || selectedSlotDef.fitMode || 'cover';
                              const isSelMode = activeMode === mode;
                              return (
                                <button
                                  key={mode}
                                  type="button"
                                  onClick={() =>
                                    updateSlotState(selectedSlotDef.id, {
                                      fitMode: mode,
                                      offsetX: 0,
                                      offsetY: 0,
                                      scale: 1,
                                    })
                                  }
                                  style={{
                                    padding: '3px 7px',
                                    borderRadius: 5,
                                    border: 'none',
                                    fontSize: 10.5,
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    background: isSelMode ? '#1c1917' : 'transparent',
                                    color: isSelMode ? '#ffffff' : '#57534e',
                                  }}
                                >
                                  {modeLabel}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5 }}>
                          <ZoomOut className="w-3.5 h-3.5 text-stone-500" />
                          <input
                            type="range"
                            min={(selectedSlotState.fitMode || selectedSlotDef.fitMode || 'cover') === 'contain' ? 0.65 : 1}
                            max={2.6}
                            step={0.05}
                            value={
                              (selectedSlotState.fitMode || selectedSlotDef.fitMode || 'cover') === 'contain'
                                ? selectedSlotState.scale
                                : Math.max(1, selectedSlotState.scale)
                            }
                            onChange={(e) =>
                              updateSlotState(selectedSlotDef.id, { scale: Number(e.target.value) })
                            }
                            style={{ flex: 1 }}
                          />
                          <ZoomIn className="w-3.5 h-3.5 text-stone-500" />
                          <span style={{ fontFamily: 'monospace', fontWeight: 700, width: 38 }}>
                            {Math.round(selectedSlotState.scale * 100)}%
                          </span>
                        </div>

                        {/* Position Nudge Arrows + Fill/Fit Switch (Mobile & Precision Friendly) */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <span style={{ fontSize: 11, fontWeight: 700, color: '#57534e', marginRight: 2 }}>Move:</span>
                            {(
                              [
                                ['Left', -0.08, 0, ArrowLeft],
                                ['Up', 0, -0.08, ArrowUp],
                                ['Down', 0, 0.08, ArrowDown],
                                ['Right', 0.08, 0, ArrowRight],
                              ] as const
                            ).map(([lbl, dx, dy, Icon]) => (
                              <button
                                key={lbl}
                                type="button"
                                title={`Move ${lbl}`}
                                onClick={() => nudgeSlotPosition(selectedSlotDef.id, selectedSlotState, dx, dy)}
                                style={{
                                  width: 26,
                                  height: 26,
                                  borderRadius: 6,
                                  border: '1px solid #d6d3d1',
                                  background: '#ffffff',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  cursor: 'pointer',
                                  color: '#44403c',
                                }}
                              >
                                <Icon className="w-3.5 h-3.5" />
                              </button>
                            ))}
                          </div>

                          <div style={{ display: 'flex', gap: 4, background: '#f5f5f4', padding: 2, borderRadius: 7 }}>
                            {(
                              [
                                ['cover', 'Fill Mask'],
                                ['contain', 'Fit All'],
                              ] as const
                            ).map(([mode, modeLabel]) => {
                              const activeMode = selectedSlotState.fitMode || selectedSlotDef.fitMode || 'cover';
                              const isSelMode = activeMode === mode;
                              return (
                                <button
                                  key={mode}
                                  type="button"
                                  onClick={() =>
                                    updateSlotState(selectedSlotDef.id, {
                                      fitMode: mode,
                                      offsetX: 0,
                                      offsetY: 0,
                                      scale: 1,
                                    })
                                  }
                                  style={{
                                    padding: '3px 7px',
                                    borderRadius: 5,
                                    border: 'none',
                                    fontSize: 10.5,
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    background: isSelMode ? '#1c1917' : 'transparent',
                                    color: isSelMode ? '#ffffff' : '#57534e',
                                  }}
                                >
                                  {modeLabel}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5 }}>
                          <RotateCcw
                            className="w-3.5 h-3.5 text-stone-600 cursor-pointer"
                            onClick={() =>
                              updateSlotState(selectedSlotDef.id, {
                                rotation: selectedSlotState.rotation - 15,
                              })
                            }
                          />
                          <input
                            type="range"
                            min={-180}
                            max={180}
                            step={1}
                            value={selectedSlotState.rotation}
                            onChange={(e) =>
                              updateSlotState(selectedSlotDef.id, { rotation: Number(e.target.value) })
                            }
                            style={{ flex: 1 }}
                          />
                          <RotateCw
                            className="w-3.5 h-3.5 text-stone-600 cursor-pointer"
                            onClick={() =>
                              updateSlotState(selectedSlotDef.id, {
                                rotation: selectedSlotState.rotation + 15,
                              })
                            }
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateSlotState(selectedSlotDef.id, {
                                scale: 1,
                                offsetX: 0,
                                offsetY: 0,
                                rotation: 0,
                              })
                            }
                            style={{
                              padding: '2px 7px',
                              borderRadius: 6,
                              border: '1px solid #d6d3d1',
                              background: '#ffffff',
                              fontSize: 10.5,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            Reset
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {(caps.supportsText || (template.textLayers || []).length > 0) && (
              <div style={{ borderTop: '1px dashed #e7e5e4', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#1c1917', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Type className="w-3.5 h-3.5 text-amber-600" />
                  <span>Custom Text & Typography</span>
                </div>
                {(template.textLayers || []).map((layer) => {
                  const st = textStates.find((x) => x.layerId === layer.id);
                  return (
                    <div key={layer.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <label style={{ fontSize: 11.5, fontWeight: 700, color: '#57534e' }}>
                        {layer.label} {layer.required ? '*' : ''}
                      </label>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <input
                          type="text"
                          value={st?.text ?? ''}
                          placeholder={layer.placeholder || layer.defaultText || 'Enter custom text'}
                          onChange={(e) => {
                            if (layer.side && layer.side !== activeSide) setActiveSide(layer.side);
                            updateTextState(layer.id, { text: e.target.value });
                          }}
                          style={{
                            flex: 1,
                            padding: '8px 10px',
                            borderRadius: 8,
                            border: '1px solid #d6d3d1',
                            fontSize: 13,
                          }}
                        />
                        <input
                          type="color"
                          value={st?.color || layer.color || '#1c1917'}
                          onChange={(e) => updateTextState(layer.id, { color: e.target.value })}
                          style={{ width: 36, height: 36, padding: 2, borderRadius: 8, border: '1px solid #d6d3d1' }}
                        />
                        <select
                          value={st?.fontFamily || layer.fontFamily}
                          onChange={(e) => updateTextState(layer.id, { fontFamily: e.target.value })}
                          style={{
                            maxWidth: 110,
                            padding: '4px 6px',
                            borderRadius: 8,
                            border: '1px solid #d6d3d1',
                            fontSize: 11,
                          }}
                        >
                          {FONT_CHOICES.map((f) => (
                            <option key={f} value={f}>
                              {f.split(',')[0]}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {validationError && (
              <div
                style={{
                  padding: '9px 12px',
                  borderRadius: 10,
                  background: '#fff1f2',
                  border: '1px solid #fecdd3',
                  color: '#be123c',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {validationError}
              </div>
            )}

            <button
              type="button"
              onClick={() => handleGoToStep(2)}
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: 12,
                border: 'none',
                background: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: 13.5,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                boxShadow: '0 8px 20px rgba(180, 83, 9, 0.25)',
              }}
            >
              <span>Continue to Size &amp; Product Options</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ================== STAGE 2: SIZE & PRODUCT OPTIONS ================== */}
      {stageStep === 2 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            gap: 20,
            alignItems: 'start',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <KonvaCustomerStage
              template={stageDisplayTemplate}
              side={activeSide}
              slotStates={slotStates}
              textStates={textStates}
              selectedSlotId={null}
              onSelectSlot={() => {}}
              onUpdateSlotState={updateSlotState}
              onUpdateTextState={updateTextState}
              hideEditingGuides
            />
            <div
              style={{
                padding: '9px 12px',
                borderRadius: 10,
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                fontSize: 12,
                fontWeight: 700,
                color: '#475569',
                display: 'flex',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <span>
                Print Output: {effectivePhysicalDims.widthInches}&quot; × {effectivePhysicalDims.heightInches}&quot; @ {effectiveDpi} DPI
              </span>
              <span>
                ({Math.round(effectivePhysicalDims.widthInches * effectiveDpi)} × {Math.round(effectivePhysicalDims.heightInches * effectiveDpi)} px)
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              padding: 18,
              borderRadius: 16,
              background: '#ffffff',
              border: '1px solid #e7e5e4',
            }}
          >
            <div>
              <h3 style={{ margin: '0 0 4px', fontSize: '1.1rem', fontWeight: 800, color: '#1c1917' }}>
                Select Dimensions &amp; Specifications
              </h3>
              <p style={{ margin: 0, fontSize: 12, color: '#78716c' }}>
                Changing size dynamically recalculates final print resolution while preserving your exact design layout.
              </p>
            </div>

            {allowOrientationSwitch && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#1c1917', marginBottom: 6 }}>
                  Orientation
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {(['portrait', 'landscape'] as const).map((ori) => (
                    <button
                      key={ori}
                      type="button"
                      onClick={() => {
                        setOrientation(ori);
                        sounds.playPop(500);
                      }}
                      style={{
                        padding: '9px 12px',
                        borderRadius: 10,
                        border: orientation === ori ? '1.5px solid #b45309' : '1px solid #d6d3d1',
                        background: orientation === ori ? '#fffbeb' : '#ffffff',
                        color: orientation === ori ? '#78350f' : '#44403c',
                        fontSize: 12.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                        textTransform: 'capitalize',
                      }}
                    >
                      {ori}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Admin-Configured Size / Dimensions */}
            <div>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#1c1917', marginBottom: 6 }}>
                Dimensions / Size
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))', gap: 8 }}>
                {availableSizes.map((sz) => {
                  const isSel = sz.id === activeSizeOption?.id;
                  const dw = allowOrientationSwitch
                    ? orientation === 'portrait'
                      ? Math.min(sz.widthInches, sz.heightInches)
                      : Math.max(sz.widthInches, sz.heightInches)
                    : sz.widthInches;
                  const dh = allowOrientationSwitch
                    ? orientation === 'portrait'
                      ? Math.max(sz.widthInches, sz.heightInches)
                      : Math.min(sz.widthInches, sz.heightInches)
                    : sz.heightInches;
                  return (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => {
                        setSelectedSizeId(sz.id);
                        sounds.playPop(510);
                      }}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        border: isSel ? '1.5px solid #b45309' : '1px solid #d6d3d1',
                        background: isSel ? '#fffbeb' : '#ffffff',
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ fontSize: 12.5, fontWeight: 800, color: '#1c1917' }}>
                        {dw}&quot; × {dh}&quot;
                      </div>
                      <div style={{ fontSize: 11, color: '#78716c', marginTop: 2 }}>
                        {sz.label}
                      </div>
                      <div style={{ fontSize: 11.5, fontWeight: 800, color: '#b45309', marginTop: 4 }}>
                        {sz.extraPrice > 0 ? `+₹${sz.extraPrice}` : 'Included'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {thicknessChoices.length > 0 && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#1c1917', marginBottom: 6 }}>
                  Thickness
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {thicknessChoices.map((th) => {
                    const isSel = th.id === activeThicknessOption?.id;
                    return (
                      <button
                        key={th.id}
                        type="button"
                        onClick={() => {
                          setSelectedThicknessId(th.id);
                          sounds.playPop(510);
                        }}
                        style={{
                          padding: '8px 12px',
                          borderRadius: 10,
                          border: isSel ? '1.5px solid #b45309' : '1px solid #d6d3d1',
                          background: isSel ? '#fffbeb' : '#ffffff',
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {th.label} {th.extraPrice > 0 ? `(+₹${th.extraPrice})` : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {materialChoices.length > 0 && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#1c1917', marginBottom: 6 }}>
                  Material
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {materialChoices.map((m) => {
                    const isSel = m.id === activeMaterialOption?.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setSelectedMaterialId(m.id);
                          sounds.playPop(510);
                        }}
                        style={{
                          padding: '8px 12px',
                          borderRadius: 10,
                          border: isSel ? '1.5px solid #b45309' : '1px solid #d6d3d1',
                          background: isSel ? '#fffbeb' : '#ffffff',
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {m.label} {m.extraPrice > 0 ? `(+₹${m.extraPrice})` : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {finishChoices.length > 0 && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#1c1917', marginBottom: 6 }}>
                  Finish
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {finishChoices.map((f) => {
                    const isSel = f.id === activeFinishOption?.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          setSelectedFinishId(f.id);
                          sounds.playPop(510);
                        }}
                        style={{
                          padding: '8px 12px',
                          borderRadius: 10,
                          border: isSel ? '1.5px solid #b45309' : '1px solid #d6d3d1',
                          background: isSel ? '#fffbeb' : '#ffffff',
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {f.label} {f.extraPrice > 0 ? `(+₹${f.extraPrice})` : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {lowResWarnings.length > 0 && (
              <div
                style={{
                  padding: '9px 12px',
                  borderRadius: 10,
                  background: '#fffbeb',
                  border: '1px solid #fde68a',
                  color: '#92400e',
                  fontSize: 12,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  Notice for {effectivePhysicalDims.widthInches}&quot;×{effectivePhysicalDims.heightInches}&quot;: {lowResWarnings.length} slot(s) below optimal 130 DPI. Choose a sharper photo in Step 1 or a more compact size for crispest output.
                </span>
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
              <button
                type="button"
                onClick={() => setStageStep(1)}
                style={{
                  padding: '11px 14px',
                  borderRadius: 12,
                  border: '1px solid #d6d3d1',
                  background: '#ffffff',
                  color: '#44403c',
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Edit Design</span>
              </button>
              <button
                type="button"
                onClick={() => handleGoToStep(3)}
                style={{
                  flex: 1,
                  padding: '11px 16px',
                  borderRadius: 12,
                  border: 'none',
                  background: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: 13.5,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                <span>{threeDConfig.enabled ? 'Continue to 3D Preview' : 'Review Final Proof'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================== STAGE 3: 3D PRODUCT PREVIEW & FINALIZE ================== */}
      {stageStep === 3 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            gap: 20,
            alignItems: 'start',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {threeDConfig.enabled && (
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  onClick={() => setStage3ViewTab('3d')}
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    borderRadius: 10,
                    border: stage3ViewTab === '3d' ? '1.5px solid #b45309' : '1px solid #d6d3d1',
                    background: stage3ViewTab === '3d' ? '#fffbeb' : '#ffffff',
                    color: stage3ViewTab === '3d' ? '#78350f' : '#57534e',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                  }}
                >
                  <Box className="w-4 h-4" />
                  <span>3D Interactive Model</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStage3ViewTab('proof')}
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    borderRadius: 10,
                    border: stage3ViewTab === 'proof' ? '1.5px solid #b45309' : '1px solid #d6d3d1',
                    background: stage3ViewTab === 'proof' ? '#fffbeb' : '#ffffff',
                    color: stage3ViewTab === 'proof' ? '#78350f' : '#57534e',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                  }}
                >
                  <Layers className="w-4 h-4" />
                  <span>2D Print Proof</span>
                </button>
              </div>
            )}

            {threeDConfig.enabled && stage3ViewTab === '3d' ? (
              <ThreeDProductPreview
                template={stageDisplayTemplate}
                config={threeDConfig}
                frontPreviewUrl={capturedFrontTexture || generatedProof?.previewDataUrl || productImage}
                backPreviewUrl={capturedBackTexture || generatedProof?.backArtworkUrl}
                widthInches={effectivePhysicalDims.widthInches}
                heightInches={effectivePhysicalDims.heightInches}
                thicknessMm={effectiveThicknessMm}
                materialPreset={effectiveMaterialPreset}
                materialLabel={activeMaterialOption?.label}
              />
            ) : (
              <div
                style={{
                  padding: 16,
                  borderRadius: 16,
                  background: '#ffffff',
                  border: '1px solid #e7e5e4',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <img
                  src={generatedProof?.previewDataUrl || capturedFrontTexture || productImage}
                  alt="High-Resolution Print Proof"
                  style={{ maxWidth: '100%', maxHeight: 360, borderRadius: 12, border: '1px solid #e7e5e4' }}
                />
                {generatedProof?.widthPx && (
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: '#15803d' }}>
                    Print-Ready Artwork Verified: {generatedProof.widthPx} × {generatedProof.heightPx} px @ {generatedProof.dpi || effectiveDpi} DPI
                  </div>
                )}
              </div>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              padding: 18,
              borderRadius: 16,
              background: '#ffffff',
              border: '1px solid #e7e5e4',
              boxShadow: '0 8px 24px rgba(28,25,23,0.06)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#1c1917' }}>
                Final Design Check
              </h3>
              <span style={{ fontSize: '1.25rem', fontWeight: 900, color: '#92400e' }}>
                ₹{totalUnitPrice.toLocaleString('en-IN')}
              </span>
            </div>

            <div
              style={{
                padding: 12,
                borderRadius: 12,
                background: '#faf8f5',
                border: '1px solid #e7e5e4',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                fontSize: 12,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#78716c' }}>Dimensions</span>
                <strong>{effectivePhysicalDims.widthInches}&quot; × {effectivePhysicalDims.heightInches}&quot; ({effectiveDpi} DPI)</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#78716c' }}>Thickness / Material</span>
                <strong>{effectiveThicknessMm}mm • {activeMaterialOption?.label || effectiveMaterialPreset}</strong>
              </div>
              {activeFinishOption && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#78716c' }}>Finish</span>
                  <strong>{activeFinishOption.label}</strong>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#78716c' }}>Photo Slots Filled</span>
                <strong>{filledSlotCount} / {(template.slots || []).length}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#15803d', fontWeight: 700 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <ShieldCheck className="w-3.5 h-3.5" /> Shape &amp; Border Lock
                </span>
                <span>Original Mockup Preserved</span>
              </div>
            </div>

            <div>
              <label style={{ fontSize: 11.5, fontWeight: 700, color: '#57534e', display: 'block', marginBottom: 4 }}>
                Special Production Instructions (Optional)
              </label>
              <input
                type="text"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g. Gift wrap + celebration message card..."
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: '1px solid #d6d3d1',
                  fontSize: 12.5,
                  boxSizing: 'border-box',
                }}
              />
            </div>

            {validationError && (
              <div
                style={{
                  padding: '9px 12px',
                  borderRadius: 10,
                  background: '#fff1f2',
                  border: '1px solid #fecdd3',
                  color: '#be123c',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {validationError}
              </div>
            )}

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                onClick={() => setStageStep(2)}
                style={{
                  padding: '11px 12px',
                  borderRadius: 12,
                  border: '1px solid #d6d3d1',
                  background: '#ffffff',
                  color: '#44403c',
                  fontWeight: 700,
                  fontSize: 12.5,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Options
              </button>
              <button
                type="button"
                disabled={isExporting}
                onClick={() => handleSaveAndAdd(false)}
                style={{
                  flex: 1,
                  padding: '12px 12px',
                  borderRadius: 12,
                  border: '1.5px solid #d97706',
                  background: '#fffbeb',
                  color: '#78350f',
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <Check className="w-4 h-4" />
                <span>{isExporting ? 'Exporting 300 DPI...' : isAdminTestMode ? 'Generate Test Print' : 'Add Custom Design'}</span>
              </button>

              {!isAdminTestMode && (
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() => handleSaveAndAdd(true)}
                  style={{
                    flex: 1,
                    padding: '12px 12px',
                    borderRadius: 12,
                    border: 'none',
                    background: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
                    color: '#ffffff',
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    boxShadow: '0 8px 20px rgba(180, 83, 9, 0.25)',
                  }}
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{isExporting ? 'Generating Print...' : 'Buy Now'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
