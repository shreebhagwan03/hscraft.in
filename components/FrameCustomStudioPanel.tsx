'use client';

import React from 'react';
import {
  Plus,
  Trash2,
  Calendar,
  User,
  MessageSquare,
  Sparkles,
  LayoutGrid,
  Type,
  ZoomIn,
  ZoomOut,
  Images,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { compressImageToDataUrl } from '@/lib/photo-utils';
import { sounds } from '@/lib/audio';

export interface CustomTextLayer {
  id: string;
  kind: 'name' | 'dob' | 'note' | 'extra';
  label: string;
  text: string;
  x: number;
  y: number;
  fontSize: number;
  styleType: 'plate' | 'clean' | 'ivory';
}

export interface FrameCollagePhoto {
  id: string;
  src: string;
  zoom: number;
  pan?: { x: number; y: number };
  empty?: boolean;
}

export type CollageLayoutMode = 'grid' | 'mosaic' | 'polaroid';

interface FrameCustomStudioPanelProps {
  collagePhotos: FrameCollagePhoto[];
  setCollagePhotos: React.Dispatch<React.SetStateAction<FrameCollagePhoto[]>>;
  collageLayout: CollageLayoutMode;
  setCollageLayout: (mode: CollageLayoutMode) => void;
  collageGap: number;
  setCollageGap: (gap: number) => void;
  textLayers: CustomTextLayer[];
  setTextLayers: React.Dispatch<React.SetStateAction<CustomTextLayer[]>>;
  onSyncPrimaryPhoto: (dataUrl: string) => void;
  maxGridPhotos?: number;
  selectedSlotIndex?: number | null;
  onSelectSlotIndex?: (idx: number | null) => void;
}

export const FrameCustomStudioPanel: React.FC<FrameCustomStudioPanelProps> = ({
  collagePhotos,
  setCollagePhotos,
  collageLayout,
  setCollageLayout,
  collageGap,
  setCollageGap,
  textLayers,
  setTextLayers,
  onSyncPrimaryPhoto,
  maxGridPhotos,
  selectedSlotIndex,
  onSelectSlotIndex,
}) => {
  const [nameInput, setNameInput] = React.useState(
    () => textLayers.find((l) => l.kind === 'name')?.text || ''
  );
  const [dobInput, setDobInput] = React.useState('');
  const [dobPrefix, setDobPrefix] = React.useState('🎂 DOB:');
  const [noteInput, setNoteInput] = React.useState(
    () => textLayers.find((l) => l.kind === 'note')?.text || ''
  );
  const [extraInput, setExtraInput] = React.useState('');
  const [activeLayerStyle, setActiveLayerStyle] = React.useState<'plate' | 'clean' | 'ivory'>(
    () => textLayers[0]?.styleType || 'plate'
  );

  // Sync structured fields (Name, DOB, Note) with live draggable text layers
  const upsertNamedLayer = (
    kind: 'name' | 'dob' | 'note',
    label: string,
    formattedText: string,
    defaultPos: { x: number; y: number },
    defaultSize: number
  ) => {
    setTextLayers((prev) => {
      const cleaned = formattedText.trim();
      const idx = prev.findIndex((l) => l.kind === kind);
      if (!cleaned) {
        return idx >= 0 ? prev.filter((l) => l.kind !== kind) : prev;
      }
      if (idx >= 0) {
        return prev.map((l) => (l.kind === kind ? { ...l, text: cleaned } : l));
      }
      return [
        ...prev,
        {
          id: `layer-${kind}-${Date.now()}`,
          kind,
          label,
          text: cleaned,
          x: defaultPos.x,
          y: defaultPos.y,
          fontSize: defaultSize,
          styleType: activeLayerStyle,
        },
      ];
    });
  };

  const handleMultiPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    sounds.playPop(560);

    const remaining =
      typeof maxGridPhotos === 'number' && maxGridPhotos > 1
        ? Math.max(0, maxGridPhotos - collagePhotos.length)
        : files.length;
    const filesToProcess = remaining > 0 ? files.slice(0, remaining) : files.slice(0, 1);

    const compressedList: FrameCollagePhoto[] = [];
    for (let i = 0; i < filesToProcess.length; i++) {
      const src = await compressImageToDataUrl(filesToProcess[i], 640, 0.78);
      compressedList.push({
        id: `cphoto-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        src,
        zoom: 1,
        pan: { x: 0, y: 0 },
      });
    }

    setCollagePhotos((prev) => {
      const merged = [...prev, ...compressedList];
      return typeof maxGridPhotos === 'number' && maxGridPhotos > 1
        ? merged.slice(0, maxGridPhotos)
        : merged;
    });
    if (compressedList.length > 0) {
      onSyncPrimaryPhoto(compressedList[compressedList.length - 1].src);
    }
    e.target.value = '';
  };

  const formatDobDisplay = (rawDate: string, prefix: string) => {
    if (!rawDate) return '';
    try {
      const d = new Date(rawDate + 'T00:00:00');
      if (!isNaN(d.getTime())) {
        const formatted = d.toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        });
        return `${prefix} ${formatted}`.trim();
      }
    } catch {}
    return `${prefix} ${rawDate}`.trim();
  };

  const handleAddExtraText = () => {
    const val = extraInput.trim();
    if (!val) return;
    sounds.playPop(540);
    setTextLayers((prev) => [
      ...prev,
      {
        id: `layer-extra-${Date.now()}`,
        kind: 'extra',
        label: 'Custom Text',
        text: val,
        x: 50,
        y: Math.min(88, 28 + prev.length * 14),
        fontSize: 13,
        styleType: activeLayerStyle,
      },
    ]);
    setExtraInput('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* 1. UNLIMITED MULTI-PHOTO UPLOAD SECTION */}
      <div
        style={{
          padding: 12,
          borderRadius: 12,
          background: '#faf8f5',
          border: '1px solid rgba(180, 140, 54, 0.25)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 8,
          }}
        >
          <span
            style={{
              fontSize: 12,
              fontWeight: 800,
              color: '#78350f',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Images className="w-3.5 h-3.5 text-amber-600" />
            <span>
              {maxGridPhotos && maxGridPhotos > 1
                ? `Frame Grid Photos (${collagePhotos.length} / ${maxGridPhotos} added)`
                : `Frame Photos (${collagePhotos.length} added)`}
            </span>
          </span>
          {collagePhotos.length > 0 && (
            <button
              type="button"
              onClick={() => {
                sounds.playPop(420);
                setCollagePhotos([]);
              }}
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: '#be123c',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              Clear All
            </button>
          )}
        </div>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            padding: '9px 12px',
            borderRadius: 9,
            background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
            border: '1.5px dashed #d97706',
            color: '#92400e',
            fontSize: 12,
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          <Plus className="w-4 h-4" />
          <span>Add Multiple Photos (Add as many as you want)</span>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleMultiPhotoUpload}
            style={{ display: 'none' }}
          />
        </label>

        {/* Thumbnails of added photos with per-photo Zoom & Remove */}
        {collagePhotos.length > 0 && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(68px, 1fr))',
              gap: 8,
              marginTop: 10,
            }}
          >
            {collagePhotos.map((p, idx) => {
              const isActive = selectedSlotIndex === idx;
              return (
                <div
                  key={p.id}
                  onClick={() => onSelectSlotIndex?.(idx)}
                  style={{
                    position: 'relative',
                    borderRadius: 8,
                    overflow: 'hidden',
                    border: isActive
                      ? '2px solid #7c3aed'
                      : '1.5px solid rgba(180, 140, 54, 0.35)',
                    background: '#ffffff',
                    cursor: 'pointer',
                  }}
                >
                  <img
                    src={p.src}
                    alt={`Photo ${idx + 1}`}
                    style={{
                      width: '100%',
                      height: 54,
                      objectFit: 'cover',
                      display: 'block',
                      transform: `translate(${p.pan?.x || 0}%, ${p.pan?.y || 0}%) scale(${p.zoom})`,
                    }}
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      sounds.playPop(420);
                      setCollagePhotos((prev) => prev.filter((item) => item.id !== p.id));
                    }}
                    title="Remove photo"
                    style={{
                      position: 'absolute',
                      top: 2,
                      right: 2,
                      width: 18,
                      height: 18,
                      borderRadius: '50%',
                      background: 'rgba(255,255,255,0.94)',
                      border: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      color: '#be123c',
                    }}
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '2px 4px',
                      background: isActive ? '#f5f3ff' : '#faf8f5',
                      borderTop: '1px solid #e7e5e4',
                    }}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCollagePhotos((prev) =>
                          prev.map((it) =>
                            it.id === p.id
                              ? { ...it, zoom: Math.max(0.6, Number((it.zoom - 0.15).toFixed(2))) }
                              : it
                          )
                        );
                      }}
                      title="Zoom out photo"
                      style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 1 }}
                    >
                      <ZoomOut className="w-2.5 h-2.5 text-stone-700" />
                    </button>
                    <span style={{ fontSize: 9, fontWeight: 800, color: '#92400e' }}>
                      {Math.round(p.zoom * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCollagePhotos((prev) =>
                          prev.map((it) =>
                            it.id === p.id
                              ? { ...it, zoom: Math.min(2.5, Number((it.zoom + 0.15).toFixed(2))) }
                              : it
                          )
                        );
                      }}
                      title="Zoom in photo"
                      style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 1 }}
                    >
                      <ZoomIn className="w-2.5 h-2.5 text-stone-700" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Collage Layout & Spacing */}
        {collagePhotos.length >= 2 && (
          <div
            style={{
              marginTop: 10,
              paddingTop: 8,
              borderTop: '1px dashed rgba(180, 140, 54, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <LayoutGrid className="w-3.5 h-3.5 text-amber-600" />
              {(['grid', 'mosaic', 'polaroid'] as CollageLayoutMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    sounds.playPop(480);
                    setCollageLayout(mode);
                  }}
                  style={{
                    padding: '4px 9px',
                    borderRadius: 6,
                    fontSize: 11,
                    fontWeight: 700,
                    textTransform: 'capitalize',
                    border:
                      collageLayout === mode ? '1px solid #d97706' : '1px solid #e7e5e4',
                    background: collageLayout === mode ? '#fef3c7' : '#ffffff',
                    color: collageLayout === mode ? '#92400e' : '#57534e',
                    cursor: 'pointer',
                  }}
                >
                  {mode}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11 }}>
              <span style={{ fontWeight: 700, color: '#78716c' }}>Gap:</span>
              {[0, 4, 8].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setCollageGap(g)}
                  style={{
                    padding: '3px 7px',
                    borderRadius: 5,
                    fontSize: 10.5,
                    fontWeight: 700,
                    border: collageGap === g ? '1px solid #d97706' : '1px solid #e7e5e4',
                    background: collageGap === g ? '#fef3c7' : '#ffffff',
                    color: collageGap === g ? '#92400e' : '#57534e',
                    cursor: 'pointer',
                  }}
                >
                  {g}px
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 2. NAME, DOB & ANY CUSTOM TEXT FIELDS */}
      <div
        style={{
          padding: 12,
          borderRadius: 12,
          background: '#faf8f5',
          border: '1px solid rgba(180, 140, 54, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          gap: 9,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span
            style={{
              fontSize: 12,
              fontWeight: 800,
              color: '#78350f',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Add Name, DOB & Custom Details</span>
          </span>

          {/* Plaque Style Picker */}
          <div style={{ display: 'flex', gap: 4 }}>
            {(['plate', 'ivory', 'clean'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setActiveLayerStyle(st);
                  setTextLayers((prev) => prev.map((l) => ({ ...l, styleType: st })));
                }}
                style={{
                  padding: '2px 7px',
                  borderRadius: 5,
                  fontSize: 10,
                  fontWeight: 700,
                  border: activeLayerStyle === st ? '1px solid #d97706' : '1px solid #e7e5e4',
                  background: activeLayerStyle === st ? '#fef3c7' : '#ffffff',
                  color: '#57534e',
                  cursor: 'pointer',
                }}
              >
                {st === 'plate' ? 'Gold' : st === 'ivory' ? 'White' : 'Dark'}
              </button>
            ))}
          </div>
        </div>

        {/* Name Input */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <User className="w-3.5 h-3.5 text-amber-700 shrink-0" />
          <input
            type="text"
            value={nameInput}
            onChange={(e) => {
              const v = e.target.value;
              setNameInput(v);
              upsertNamedLayer('name', 'Name', v, { x: 50, y: 16 }, 15);
            }}
            placeholder="Name (e.g. Aarav Sharma / Deepak & Priya)"
            style={{
              flex: 1,
              padding: '7px 10px',
              borderRadius: 8,
              border: '1px solid #d6d3d1',
              background: '#ffffff',
              fontSize: 12,
              fontWeight: 600,
            }}
          />
        </div>

        {/* DOB / Special Date Input */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Calendar className="w-3.5 h-3.5 text-amber-700 shrink-0" />
          <select
            value={dobPrefix}
            onChange={(e) => {
              const p = e.target.value;
              setDobPrefix(p);
              if (dobInput) {
                upsertNamedLayer('dob', 'Date', formatDobDisplay(dobInput, p), { x: 50, y: 74 }, 12);
              }
            }}
            style={{
              padding: '7px 6px',
              borderRadius: 8,
              border: '1px solid #d6d3d1',
              background: '#ffffff',
              fontSize: 11,
              fontWeight: 700,
              color: '#78350f',
            }}
          >
            <option value="🎂 DOB:">DOB</option>
            <option value="👶 Born:">Born</option>
            <option value="💍 Date:">Anniv</option>
            <option value="📅">Date</option>
          </select>
          <input
            type="date"
            value={dobInput}
            onChange={(e) => {
              const v = e.target.value;
              setDobInput(v);
              upsertNamedLayer(
                'dob',
                'Date',
                v ? formatDobDisplay(v, dobPrefix) : '',
                { x: 50, y: 74 },
                12
              );
            }}
            style={{
              flex: 1,
              padding: '6px 10px',
              borderRadius: 8,
              border: '1px solid #d6d3d1',
              background: '#ffffff',
              fontSize: 12,
              fontWeight: 600,
            }}
          />
        </div>

        {/* Custom Quote / Birth Info / Any Message */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <MessageSquare className="w-3.5 h-3.5 text-amber-700 shrink-0" />
          <input
            type="text"
            value={noteInput}
            onChange={(e) => {
              const v = e.target.value;
              setNoteInput(v);
              upsertNamedLayer('note', 'Message', v, { x: 50, y: 88 }, 12);
            }}
            placeholder="Message / Time / Weight / Wish (kuchh bhi likhein)"
            style={{
              flex: 1,
              padding: '7px 10px',
              borderRadius: 8,
              border: '1px solid #d6d3d1',
              background: '#ffffff',
              fontSize: 12,
              fontWeight: 600,
            }}
          />
        </div>

        {/* Add Unlimited Extra Custom Text / Badges */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Type className="w-3.5 h-3.5 text-amber-700 shrink-0" />
          <input
            type="text"
            value={extraInput}
            onChange={(e) => setExtraInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddExtraText();
              }
            }}
            placeholder="Add extra line / tag / city / emoji..."
            style={{
              flex: 1,
              padding: '7px 10px',
              borderRadius: 8,
              border: '1px solid #d6d3d1',
              background: '#ffffff',
              fontSize: 12,
              fontWeight: 600,
            }}
          />
          <button
            type="button"
            onClick={handleAddExtraText}
            style={{
              padding: '7px 11px',
              borderRadius: 8,
              border: 'none',
              background: '#b45309',
              color: '#ffffff',
              fontSize: 11.5,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>

        {/* Active Text Layers List with Size +/- & Delete */}
        {textLayers.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginTop: 4 }}>
            <span style={{ fontSize: 10.5, fontWeight: 700, color: '#78716c' }}>
              Active Texts on Frame (Drag any text on the frame):
            </span>
            {textLayers.map((layer) => (
              <div
                key={layer.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                  padding: '5px 8px',
                  borderRadius: 7,
                  background: '#ffffff',
                  border: '1px solid #e7e5e4',
                  fontSize: 11.5,
                }}
              >
                <span
                  style={{
                    fontWeight: 700,
                    color: '#1c1917',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    flex: 1,
                  }}
                >
                  {layer.text}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <button
                    type="button"
                    onClick={() =>
                      setTextLayers((prev) =>
                        prev.map((l) =>
                          l.id === layer.id ? { ...l, fontSize: Math.max(9, l.fontSize - 1) } : l
                        )
                      )
                    }
                    style={{ width: 20, height: 20, borderRadius: 4, border: '1px solid #d6d3d1', background: '#faf8f5', fontWeight: 800, cursor: 'pointer' }}
                  >
                    -
                  </button>
                  <span style={{ fontSize: 10, fontFamily: 'monospace', fontWeight: 800, color: '#b45309' }}>
                    {layer.fontSize}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setTextLayers((prev) =>
                        prev.map((l) =>
                          l.id === layer.id ? { ...l, fontSize: Math.min(26, l.fontSize + 1) } : l
                        )
                      )
                    }
                    style={{ width: 20, height: 20, borderRadius: 4, border: '1px solid #d6d3d1', background: '#faf8f5', fontWeight: 800, cursor: 'pointer' }}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (layer.kind === 'name') setNameInput('');
                      if (layer.kind === 'dob') setDobInput('');
                      if (layer.kind === 'note') setNoteInput('');
                      setTextLayers((prev) => prev.filter((l) => l.id !== layer.id));
                    }}
                    title="Delete text"
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 4,
                      border: 'none',
                      background: '#fff1f2',
                      color: '#be123c',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
