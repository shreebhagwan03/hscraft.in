'use client';

import React, { useEffect, useState } from 'react';
import {
  Stage,
  Layer,
  Rect,
  Image as KonvaImage,
  Path as KonvaPath,
  Text as KonvaText,
  Group,
} from 'react-konva';
import {
  CustomerSlotState,
  CustomerTextState,
  NormalizedSlot,
  UniversalTemplate,
  getShapeSvgPath,
} from '@/lib/personalization-schema';

interface KonvaCustomerStageProps {
  template: UniversalTemplate;
  side: 'front' | 'back';
  slotStates: CustomerSlotState[];
  textStates: CustomerTextState[];
  selectedSlotId: string | null;
  onSelectSlot: (slotId: string | null) => void;
  onUpdateSlotState: (slotId: string, patch: Partial<CustomerSlotState>) => void;
  onUpdateTextState: (layerId: string, patch: Partial<CustomerTextState>) => void;
  maxWidth?: number;
}

export const KonvaCustomerStage: React.FC<KonvaCustomerStageProps> = ({
  template,
  side,
  slotStates,
  textStates,
  selectedSlotId,
  onSelectSlot,
  onUpdateSlotState,
  onUpdateTextState,
  maxWidth = 440,
}) => {
  const aspect = (template.canvasWidth || 1000) / Math.max(1, template.canvasHeight || 1000);
  const w = aspect >= 1 ? maxWidth : Math.round(maxWidth * aspect);
  const h = aspect >= 1 ? Math.round(maxWidth / aspect) : maxWidth;

  const [bgImg, setBgImg] = useState<HTMLImageElement | null>(null);
  const [loadedPhotos, setLoadedPhotos] = useState<Record<string, HTMLImageElement>>({});

  const bgUrl =
    side === 'back'
      ? template.mockupBackAssetUrl || template.backgroundBackAssetUrl || template.mockupAssetUrl
      : template.mockupAssetUrl || template.backgroundAssetUrl;

  useEffect(() => {
    if (!bgUrl || template.backdropMode === 'transparent') {
      setBgImg(null);
      return;
    }
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => setBgImg(img);
    img.onerror = () => setBgImg(null);
    img.src = bgUrl;
  }, [bgUrl, template.backdropMode]);

  useEffect(() => {
    const urls = Array.from(new Set(slotStates.map((s) => s.photoUrl).filter(Boolean)));
    urls.forEach((url) => {
      if (loadedPhotos[url]) return;
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        setLoadedPhotos((prev) => ({ ...prev, [url]: img }));
      };
      img.src = url;
    });
  }, [slotStates, loadedPhotos]);

  const sideSlots = [...(template.slots || [])]
    .filter((s) => (s.side || 'front') === side)
    .sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));

  const sideTexts = [...(template.textLayers || [])]
    .filter((t) => (t.side || 'front') === side)
    .sort((a, b) => (a.zIndex || 10) - (b.zIndex || 10));

  const buildClipFunc = (slot: NormalizedSlot, sw: number, sh: number) => {
    const pathStr = getShapeSvgPath(slot.shape, slot.svgMaskPath);
    return (ctx: any) => {
      if (typeof Path2D !== 'undefined') {
        const p2d = new Path2D(pathStr);
        ctx.save();
        ctx.scale(sw / 100, sh / 100);
        // Path2D clip on native CanvasRenderingContext2D
        ctx.clip(p2d);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.rect(0, 0, sw, sh);
        ctx.closePath();
      }
    };
  };

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        background: '#faf8f5',
        borderRadius: 16,
        border: '1px solid #e7e5e4',
        padding: 10,
        boxShadow: 'inset 0 2px 8px rgba(0,0,0,0.04)',
      }}
    >
      <Stage
        width={w}
        height={h}
        onMouseDown={(e) => {
          if (e.target === e.target.getStage() || e.target.name() === 'stage-bg') {
            onSelectSlot(null);
          }
        }}
        onTouchStart={(e) => {
          if (e.target === e.target.getStage() || e.target.name() === 'stage-bg') {
            onSelectSlot(null);
          }
        }}
      >
        <Layer>
          <Rect
            name="stage-bg"
            x={0}
            y={0}
            width={w}
            height={h}
            fill={template.backdropMode === 'studio-fridge' ? '#dde3ea' : '#ffffff'}
          />

          {bgImg && (
            <KonvaImage name="stage-bg" image={bgImg} x={0} y={0} width={w} height={h} />
          )}

          {sideSlots.map((slot) => {
            const sx = slot.x * w;
            const sy = slot.y * h;
            const sw = Math.max(24, slot.width * w);
            const sh = Math.max(24, slot.height * h);
            const state = slotStates.find((st) => st.slotId === slot.id);
            const photoImg = state?.photoUrl ? loadedPhotos[state.photoUrl] : null;
            const svgPath = getShapeSvgPath(slot.shape, slot.svgMaskPath);
            const isSelected = selectedSlotId === slot.id;

            // Compute cover fit inside sw x sh
            let drawW = sw;
            let drawH = sh;
            if (photoImg && photoImg.naturalWidth && photoImg.naturalHeight) {
              const imgRatio = photoImg.naturalWidth / photoImg.naturalHeight;
              const boxRatio = sw / sh;
              if (imgRatio > boxRatio) {
                drawH = sh;
                drawW = sh * imgRatio;
              } else {
                drawW = sw;
                drawH = sw / Math.max(0.01, imgRatio);
              }
            }
            const zoom = Math.max(0.6, Math.min(3.5, state?.scale || 1));
            const offX = (state?.offsetX || 0) * sw * 0.45;
            const offY = (state?.offsetY || 0) * sh * 0.45;

            return (
              <Group
                key={slot.id}
                x={sx}
                y={sy}
                width={sw}
                height={sh}
                rotation={slot.rotation || 0}
                onClick={() => onSelectSlot(slot.id)}
                onTap={() => onSelectSlot(slot.id)}
              >
                {/* Clipped customer photo layer */}
                <Group clipFunc={photoImg ? buildClipFunc(slot, sw, sh) : undefined}>
                  {photoImg ? (
                    <KonvaImage
                      image={photoImg}
                      x={sw / 2 + offX}
                      y={sh / 2 + offY}
                      width={drawW}
                      height={drawH}
                      offsetX={drawW / 2}
                      offsetY={drawH / 2}
                      scaleX={zoom}
                      scaleY={zoom}
                      rotation={state?.rotation || 0}
                      draggable
                      onDragEnd={(e) => {
                        const nx = Math.max(-0.85, Math.min(0.85, (e.target.x() - sw / 2) / (sw * 0.45)));
                        const ny = Math.max(-0.85, Math.min(0.85, (e.target.y() - sh / 2) / (sh * 0.45)));
                        onUpdateSlotState(slot.id, {
                          offsetX: Number(nx.toFixed(3)),
                          offsetY: Number(ny.toFixed(3)),
                        });
                      }}
                    />
                  ) : (
                    <KonvaPath
                      data={svgPath}
                      scaleX={sw / 100}
                      scaleY={sh / 100}
                      fill="rgba(255, 255, 255, 0.72)"
                    />
                  )}
                </Group>

                {/* Crisp shape border & selection ring */}
                <KonvaPath
                  data={svgPath}
                  scaleX={sw / 100}
                  scaleY={sh / 100}
                  fill="transparent"
                  stroke={isSelected ? '#b45309' : photoImg ? 'rgba(255,255,255,0.85)' : '#d97706'}
                  strokeWidth={isSelected ? 2.5 : 1.5}
                  dash={photoImg ? undefined : [5, 4]}
                  listening={false}
                />

                {!photoImg && (
                  <KonvaText
                    x={4}
                    y={sh / 2 - 8}
                    width={sw - 8}
                    text={slot.label}
                    fontSize={11}
                    fontStyle="bold"
                    fill="#92400e"
                    align="center"
                    listening={false}
                  />
                )}
              </Group>
            );
          })}

          {sideTexts.map((layer) => {
            const st = textStates.find((x) => x.layerId === layer.id);
            const value = st?.text ?? layer.defaultText ?? '';
            if (!value) return null;
            const lx = (st?.x ?? layer.x) * w;
            const ly = (st?.y ?? layer.y) * h;
            const lw = layer.width * w;
            const fontSize = Math.max(12, Math.round((st?.fontSizePct ?? layer.fontSizePct) * h));

            return (
              <KonvaText
                key={layer.id}
                x={lx}
                y={ly}
                width={lw}
                text={value}
                fontSize={fontSize}
                fontFamily={st?.fontFamily || layer.fontFamily || 'Georgia, serif'}
                fontStyle={layer.fontWeight >= 700 ? 'bold' : 'normal'}
                fill={st?.color || layer.color || '#1c1917'}
                align={layer.align || 'center'}
                rotation={layer.rotation || 0}
                draggable
                onDragEnd={(e) => {
                  onUpdateTextState(layer.id, {
                    x: Number((Math.max(0, Math.min(w - 20, e.target.x())) / w).toFixed(3)),
                    y: Number((Math.max(0, Math.min(h - 15, e.target.y())) / h).toFixed(3)),
                  });
                }}
              />
            );
          })}
        </Layer>
      </Stage>
    </div>
  );
};
