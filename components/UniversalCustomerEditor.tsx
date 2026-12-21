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
} from 'lucide-react';
import {
  CustomerDesignRecord,
  CustomerSlotState,
  CustomerTextState,
  UniversalTemplate,
} from '@/lib/personalization-schema';
import { compressImageToDataUrl } from '@/lib/photo-utils';
import { detectSmartFacePlacement } from '@/lib/ai-face-detect';
import { saveCustomerDesignToFirestore } from '@/lib/personalization-db';
import { sounds } from '@/lib/audio';

const KonvaCustomerStage = dynamic(
  () => import('@/components/KonvaCustomerStage').then((m) => m.KonvaCustomerStage),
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
  masterPhoto?: string | null;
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

export const UniversalCustomerEditor: React.FC<UniversalCustomerEditorProps> = ({
  template,
  productTitle,
  productPrice,
  productImage,
  masterPhoto = null,
  onCompleteDesign,
}) => {
  const [activeSide, setActiveSide] = useState<'front' | 'back'>('front');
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

  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(
    template.slots?.[0]?.id || null
  );
  const [history, setHistory] = useState<EditorSnapshot[]>([]);
  const [future, setFuture] = useState<EditorSnapshot[]>([]);
  const [aiStatusNote, setAiStatusNote] = useState<string | null>(null);
  const [instructions, setInstructions] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  const multiUploadRef = useRef<HTMLInputElement | null>(null);
  const singleSlotUploadRef = useRef<HTMLInputElement | null>(null);
  const targetSlotRef = useRef<string | null>(null);

  // Reset cleanly if product template changes
  useEffect(() => {
    setSlotStates(
      (template.slots || []).map((s) => ({
        slotId: s.id,
        photoUrl: '',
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
    setSelectedSlotId(template.slots?.[0]?.id || null);
    setActiveSide('front');
    setHistory([]);
    setFuture([]);
  }, [template.id]);

  // Reuse the shared master photo for every photo slot when a product is opened.
  // A customer can still replace any individual slot with the existing slot editor.
  useEffect(() => {
    if (!masterPhoto) return;
    setSlotStates((current) =>
      (template.slots || []).map((slot) => {
        const existing = current.find((state) => state.slotId === slot.id);
        return {
          slotId: slot.id,
          photoUrl: masterPhoto,
          scale: 1,
          offsetX: 0,
          offsetY: 0,
          rotation: 0,
          faceCenter: null,
          ...(existing || {}),
          photoUrl: masterPhoto,
          scale: 1,
          offsetX: 0,
          offsetY: 0,
          rotation: 0,
          faceCenter: null,
        };
      })
    );
    setHistory([]);
    setFuture([]);
  }, [masterPhoto, template.id]);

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

  const processUploadIntoSlot = async (file: File): Promise<Partial<CustomerSlotState>> => {
    const compressed = await compressImageToDataUrl(file, 960, 0.88);
    const faceFit = await detectSmartFacePlacement(compressed);
    return {
      photoUrl: compressed,
      originalFileName: file.name,
      scale: faceFit.recommendedScale,
      offsetX: faceFit.recommendedOffsetX,
      offsetY: faceFit.recommendedOffsetY,
      rotation: 0,
      faceCenter: faceFit.faceCenter,
    };
  };

  // Multi-photo distribution: each photo fills its own independent slot without stretching one across all
  const handleDistributeFiles = async (files: FileList | null) => {
    if (!files || files.length === 0 || !template.slots?.length) return;
    const picked = Array.from(files).slice(0, template.slots.length);
    setAiStatusNote('Running AI Face-Fit across uploaded photo(s)...');
    const processed = await Promise.all(picked.map((f) => processUploadIntoSlot(f)));

    const nextSlots = slotStates.map((st, idx) => {
      const assigned = processed[idx];
      if (!assigned) return st;
      return { ...st, ...assigned };
    });

    pushHistory(nextSlots, textStates);
    setAiStatusNote(
      `Distributed ${processed.length} photo(s) cleanly into independent slots (${processed.length} face/fit checks completed).`
    );
    sounds.playChime();
  };

  const handleSingleSlotUpload = async (files: FileList | null) => {
    const file = files?.[0];
    const slotId = targetSlotRef.current || selectedSlotId;
    if (!file || !slotId) return;
    setAiStatusNote('Detecting face & smart positioning...');
    const processed = await processUploadIntoSlot(file);
    updateSlotState(slotId, processed);
    setAiStatusNote(
      processed.faceCenter
        ? 'AI Face-Fit centered subject inside the mask. Drag or zoom anytime to refine.'
        : 'Photo added. Drag, zoom, or rotate manually as desired.'
    );
    sounds.playChime();
  };

  const selectedSlotDef = useMemo(
    () => template.slots?.find((s) => s.id === selectedSlotId) || null,
    [template.slots, selectedSlotId]
  );
  const selectedSlotState = useMemo(
    () => slotStates.find((s) => s.slotId === selectedSlotId) || null,
    [slotStates, selectedSlotId]
  );

  const handleSaveAndAdd = async (openDrawer: boolean) => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const designId = `HSC-DES-${Date.now().toString(36).toUpperCase()}`;
      let previewUrl = productImage;
      let frontArtworkUrl = '';
      let backArtworkUrl = '';
      let exportStatus: CustomerDesignRecord['exportStatus'] = 'ready';

      try {
        const resFront = await fetch('/api/export-artwork', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            template,
            slots: slotStates,
            textStates,
            outputFormat: template.transparentBackground ? 'png' : 'jpeg',
            side: 'front',
          }),
        });
        const dataFront = await resFront.json();
        if (dataFront.ok) {
          previewUrl = dataFront.previewDataUrl || previewUrl;
          frontArtworkUrl = dataFront.artworkDataUrl || '';
        } else {
          exportStatus = 'failed';
        }

        if (template.capabilities.supportsFrontBack) {
          const resBack = await fetch('/api/export-artwork', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              template,
              slots: slotStates,
              textStates,
              outputFormat: template.transparentBackground ? 'png' : 'jpeg',
              side: 'back',
            }),
          });
          const dataBack = await resBack.json();
          if (dataBack.ok) {
            backArtworkUrl = dataBack.artworkDataUrl || '';
          }
        }
      } catch {
        exportStatus = 'failed';
      }

      const designRecord: CustomerDesignRecord = {
        designId,
        productId: template.productId,
        productTitle,
        categoryId: template.categoryId,
        templateId: template.id,
        templateVersion: template.version,
        slots: slotStates.filter((s) => Boolean(s.photoUrl)),
        textStates: textStates.filter((t) => Boolean(t.text.trim())),
        previewUrl,
        frontArtworkUrl: frontArtworkUrl || undefined,
        backArtworkUrl: backArtworkUrl || undefined,
        exportStatus,
        approvalStatus: 'pending',
        productionStatus: 'queued',
        instructions: instructions.trim() || undefined,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      await saveCustomerDesignToFirestore(designRecord).catch(() => {});
      await onCompleteDesign({ designRecord, openCartDrawer: openDrawer });
    } finally {
      setIsExporting(false);
    }
  };

  const caps = template.capabilities;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
        gap: 20,
        alignItems: 'start',
        width: '100%',
      }}
    >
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

      {/* Left: Live Konva Personalization Canvas */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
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
              Live Interactive Customizer • v{template.version}
            </span>
          )}

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              disabled={history.length === 0}
              onClick={handleUndo}
              title="Undo"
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
              title="Redo"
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
          template={template}
          side={activeSide}
          slotStates={slotStates}
          textStates={textStates}
          selectedSlotId={selectedSlotId}
          onSelectSlot={setSelectedSlotId}
          onUpdateSlotState={updateSlotState}
          onUpdateTextState={updateTextState}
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

      {/* Right: Capability-Aware Controls */}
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
        <div>
          <div style={{ fontSize: 11, fontWeight: 800, color: '#b45309', textTransform: 'uppercase' }}>
            {template.productType.replace(/-/g, ' ')}
          </div>
          <h3 style={{ margin: '2px 0 4px', fontSize: '1.15rem', fontWeight: 800, color: '#1c1917' }}>
            {productTitle}
          </h3>
          <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#92400e' }}>
            ₹{productPrice.toLocaleString('en-IN')}
          </div>
        </div>

        {/* Photo Upload & Independent Slot Controls (Only shown when template supports photos) */}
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
                  ? `Upload Up to ${template.slots.length} Photos (Auto-Distributes to Slots)`
                  : 'Upload Your Photo'}
              </span>
            </button>

            {/* Independent Slot Selector Chips */}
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
                        background: isSel ? '#fef3c7' : filled ? '#f5f3ff' : '#ffffff',
                        color: isSel ? '#78350f' : filled ? '#5b21b6' : '#57534e',
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {slot.label} {filled ? '✓' : ''}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Selected Slot Transform Controls */}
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
                    Active: {selectedSlotDef.label} ({selectedSlotDef.shape})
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
                      {selectedSlotState.photoUrl ? 'Replace' : 'Pick Photo'}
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5 }}>
                      <ZoomOut className="w-3.5 h-3.5 text-stone-500" />
                      <input
                        type="range"
                        min={0.65}
                        max={2.6}
                        step={0.05}
                        value={selectedSlotState.scale}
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

        {/* Capability-Driven Text Layers (Door Nameplates, Dates, Couple Names, Inscriptions) */}
        {caps.supportsText && (template.textLayers || []).length > 0 && (
          <div style={{ borderTop: '1px dashed #e7e5e4', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#1c1917', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Type className="w-4 h-4 text-amber-600" />
              <span>Custom Text & Personalization</span>
            </div>

            {template.textLayers.map((layer) => {
              const st = textStates.find((x) => x.layerId === layer.id);
              return (
                <div key={layer.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: 11.5, fontWeight: 700, color: '#57534e' }}>
                    {layer.label} {layer.required ? '*' : ''}
                  </label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      type="text"
                      value={st?.text ?? ''}
                      placeholder={layer.placeholder}
                      onChange={(e) => updateTextState(layer.id, { text: e.target.value })}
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

        <div>
          <label style={{ fontSize: 11.5, fontWeight: 700, color: '#57534e', display: 'block', marginBottom: 4 }}>
            Special Atelier Instructions (Optional)
          </label>
          <input
            type="text"
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="e.g. Gift wrap + Birthday card message..."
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

        <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
          <button
            type="button"
            disabled={isExporting}
            onClick={() => handleSaveAndAdd(false)}
            style={{
              flex: 1,
              padding: '12px 14px',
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
            <span>{isExporting ? 'Exporting 300 DPI...' : 'Add Custom Design'}</span>
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={() => handleSaveAndAdd(true)}
            style={{
              flex: 1,
              padding: '12px 14px',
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
        </div>
      </div>
    </div>
  );
};
