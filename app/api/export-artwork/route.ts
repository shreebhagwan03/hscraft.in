import { NextRequest, NextResponse } from 'next/server';
import sharp, { OverlayOptions } from 'sharp';
import {
  CustomerSlotState,
  CustomerTextState,
  NormalizedSlot,
  UniversalTemplate,
  applyOrientationToTemplate,
  applySnapshotToTemplate,
  getShapeSvgPath,
} from '@/lib/personalization-schema';

export const runtime = 'nodejs';

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function isSafeImageInput(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('data:image/')) return true;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      host.endsWith('.local')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function fetchOrDecodeImage(src: string, reqOrigin?: string): Promise<Buffer> {
  if (src.startsWith('data:image/')) {
    const idx = src.indexOf(',');
    if (idx === -1) throw new Error('Malformed base64 photo');
    return Buffer.from(src.slice(idx + 1), 'base64');
  }
  const targetUrl = src.startsWith('/') && reqOrigin ? `${reqOrigin}${src}` : src;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(targetUrl, { signal: controller.signal });
    if (!res.ok) throw new Error(`Image fetch error ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Crops any overlay buffer that extends outside the target canvas so Sharp composite never fails on bleed/rotation overflow.
 */
async function buildClampedComposite(
  layerBuf: Buffer,
  targetLeft: number,
  targetTop: number,
  canvasW: number,
  canvasH: number
): Promise<OverlayOptions | null> {
  const meta = await sharp(layerBuf).metadata();
  const lw = meta.width || 0;
  const lh = meta.height || 0;
  if (lw <= 0 || lh <= 0) return null;

  const srcLeft = Math.max(0, -targetLeft);
  const srcTop = Math.max(0, -targetTop);
  const destLeft = Math.max(0, targetLeft);
  const destTop = Math.max(0, targetTop);
  const cropW = Math.min(lw - srcLeft, canvasW - destLeft);
  const cropH = Math.min(lh - srcTop, canvasH - destTop);
  if (cropW <= 0 || cropH <= 0) return null;

  const clipped =
    srcLeft === 0 && srcTop === 0 && cropW === lw && cropH === lh
      ? layerBuf
      : await sharp(layerBuf)
          .extract({ left: srcLeft, top: srcTop, width: cropW, height: cropH })
          .png()
          .toBuffer();

  return { input: clipped, left: destLeft, top: destTop };
}

/**
 * Generates both:
 * 1) High-resolution print-ready artwork (configurable physical dimensions & 300 DPI metadata, PNG w/ alpha or JPEG)
 * 2) Lightweight storefront preview JPEG
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawTemplate = body?.template as UniversalTemplate | undefined;
    const requestedVersion = Number(body?.templateVersion) || undefined;
    const slotStates = (Array.isArray(body?.slots) ? body.slots : []) as CustomerSlotState[];
    const textStates = (Array.isArray(body?.textStates) ? body.textStates : []) as CustomerTextState[];
    const side: 'front' | 'back' = body?.side === 'back' ? 'back' : 'front';
    const strictRequired = Boolean(body?.strictRequired);
    const includeDecorationOverlay = Boolean(body?.includeDecorationOverlay);
    const overrideWidthInches = Number(body?.overrideWidthInches) || 0;
    const overrideHeightInches = Number(body?.overrideHeightInches) || 0;
    const overrideDpi = Number(body?.overrideDpi) || 0;
    const requestedOrientation =
      body?.orientation === 'portrait' || body?.orientation === 'landscape'
        ? (body.orientation as 'portrait' | 'landscape')
        : null;
    const reqOrigin = req.nextUrl?.origin;

    if (!rawTemplate || !rawTemplate.id) {
      return NextResponse.json({ ok: false, error: 'Missing template' }, { status: 400 });
    }

    // Pin to requested published/historical template version when provided
    let template = rawTemplate;
    if (requestedVersion && requestedVersion !== rawTemplate.version) {
      if (rawTemplate.publishedSnapshot?.version === requestedVersion) {
        template = applySnapshotToTemplate(rawTemplate, rawTemplate.publishedSnapshot, 'published');
      } else {
        const hist = rawTemplate.versionHistory?.find((h) => h.version === requestedVersion);
        if (hist) {
          template = applySnapshotToTemplate(rawTemplate, hist, hist.status);
        }
      }
    }

    if (overrideWidthInches > 0 && overrideHeightInches > 0) {
      template = {
        ...template,
        physicalWidthInches: overrideWidthInches,
        physicalHeightInches: overrideHeightInches,
      };
    }

    if (requestedOrientation) {
      template = applyOrientationToTemplate(template, requestedOrientation);
    }

    const format: 'png' | 'jpeg' =
      body?.outputFormat === 'jpeg'
        ? 'jpeg'
        : body?.outputFormat === 'png'
        ? 'png'
        : template?.transparentBackground
        ? 'png'
        : 'jpeg';

    const dpi = Math.max(150, Math.min(600, overrideDpi || Number(template.dpi) || 300));
    const bleed = Math.max(0, Number(template.bleedInches) || 0);
    const trimPhysW = Math.max(1.5, Number(template.physicalWidthInches) || 8);
    const trimPhysH = Math.max(1.5, Number(template.physicalHeightInches) || 8);
    const targetPhysW = trimPhysW + bleed * 2;
    const targetPhysH = trimPhysH + bleed * 2;

    // Preserve exact physical aspect ratio at high print resolution (capped at 3600px per axis)
    const rawW = Math.round(targetPhysW * dpi);
    const rawH = Math.round(targetPhysH * dpi);
    const maxEdge = 3600;
    const scaleFactor = Math.max(rawW, rawH) > maxEdge ? maxEdge / Math.max(rawW, rawH) : 1;
    const outW = Math.max(400, Math.round(rawW * scaleFactor));
    const outH = Math.max(400, Math.round(rawH * scaleFactor));
    const bleedPx = Math.round(bleed * dpi * scaleFactor);
    const trimW = Math.max(200, outW - bleedPx * 2);
    const trimH = Math.max(200, outH - bleedPx * 2);

    const transparentBg = Boolean(template.transparentBackground) && format === 'png';

    // Base canvas (transparent for die-cut stickers/magnets/keychains or white print bleed canvas)
    let basePipeline = sharp({
      create: {
        width: outW,
        height: outH,
        channels: 4,
        background: transparentBg ? { r: 0, g: 0, b: 0, alpha: 0 } : { r: 255, g: 255, b: 255, alpha: 1 },
      },
    });

    const composites: OverlayOptions[] = [];

    // Optional clean decorative background artwork asset (never replace die-cut photo artwork with raw mockup frame unless explicitly configured)
    const bgAsset = side === 'back' ? template.backgroundBackAssetUrl : template.backgroundAssetUrl;
    if (!transparentBg && bgAsset && isSafeImageInput(bgAsset) && template.backdropMode === 'mockup' && bgAsset !== template.mockupAssetUrl) {
      try {
        const bgBuf = await fetchOrDecodeImage(bgAsset, reqOrigin);
        const resizedBg = await sharp(bgBuf)
          .resize(outW, outH, { fit: 'cover' })
          .ensureAlpha()
          .toBuffer();
        composites.push({ input: resizedBg, top: 0, left: 0 });
      } catch (err) {
        return NextResponse.json(
          {
            ok: false,
            error: `Failed to load template background asset: ${err instanceof Error ? err.message : 'Unknown error'}`,
          },
          { status: 422 }
        );
      }
    }

    // Strict slotId mapping — NEVER fall back to another slot's photo
    const sideSlots = [...(template.slots || [])]
      .filter((s) => (s.side || 'front') === side)
      .sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));

    for (const slot of sideSlots) {
      const state = slotStates.find((st) => st.slotId === slot.id);
      if (!state?.photoUrl) {
        if (strictRequired && slot.required) {
          return NextResponse.json(
            {
              ok: false,
              failedSlotId: slot.id,
              error: `Missing required customer photo for slot "${slot.label || slot.id}" (${slot.id}).`,
            },
            { status: 400 }
          );
        }
        continue;
      }

      if (!isSafeImageInput(state.photoUrl)) {
        return NextResponse.json(
          {
            ok: false,
            failedSlotId: slot.id,
            error: `Rejected unsafe or invalid photo URL for slot "${slot.label || slot.id}" (${slot.id}).`,
          },
          { status: 400 }
        );
      }

      const slotPxW = Math.max(40, Math.round(slot.width * trimW));
      const slotPxH = Math.max(40, Math.round(slot.height * trimH));
      const slotCenterX = bleedPx + Math.round((slot.x + slot.width / 2) * trimW);
      const slotCenterY = bleedPx + Math.round((slot.y + slot.height / 2) * trimH);

      try {
        const rawPhoto = await fetchOrDecodeImage(state.photoUrl, reqOrigin);
        const orientedPipe = sharp(rawPhoto).rotate();
        const photoMeta = await orientedPipe.metadata();
        const natW = photoMeta.width || 800;
        const natH = photoMeta.height || 800;

        const fitMode: NormalizedSlot['fitMode'] =
          state.fitMode === 'contain' || (!state.fitMode && slot.fitMode === 'contain')
            ? 'contain'
            : 'cover';
        const isContain = fitMode === 'contain';
        const minZoom = isContain ? 0.65 : 1;
        const zoom = Math.max(minZoom, Math.min(3.5, Number(state.scale) || 1));
        const photoRot = Number(state.rotation) || 0;

        // Parity with KonvaCustomerStage cover/contain fit & pan offset math (0.45 factor)
        const baseScale = isContain
          ? Math.min(slotPxW / natW, slotPxH / natH)
          : Math.max(slotPxW / natW, slotPxH / natH);
        const drawW = Math.max(8, Math.round(natW * baseScale * zoom));
        const drawH = Math.max(8, Math.round(natH * baseScale * zoom));

        let transformedPipe = orientedPipe.resize(drawW, drawH, { fit: 'fill' }).ensureAlpha();
        if (Math.abs(photoRot) > 0.1) {
          transformedPipe = transformedPipe.rotate(photoRot, {
            background: { r: 0, g: 0, b: 0, alpha: 0 },
          });
        }

        const { data: photoBuf, info: photoInfo } = await transformedPipe
          .png()
          .toBuffer({ resolveWithObject: true });

        const panX = Math.max(-1, Math.min(1, Number(state.offsetX) || 0));
        const panY = Math.max(-1, Math.min(1, Number(state.offsetY) || 0));
        const maxPanPxX = isContain
          ? Math.max(slotPxW * 0.25, (photoInfo.width - slotPxW) / 2)
          : Math.max(0, (photoInfo.width - slotPxW) / 2);
        const maxPanPxY = isContain
          ? Math.max(slotPxH * 0.25, (photoInfo.height - slotPxH) / 2)
          : Math.max(0, (photoInfo.height - slotPxH) / 2);
        const offX = Math.max(-maxPanPxX, Math.min(maxPanPxX, panX * slotPxW * 0.45));
        const offY = Math.max(-maxPanPxY, Math.min(maxPanPxY, panY * slotPxH * 0.45));

        const destLeft = Math.round(slotPxW / 2 + offX - photoInfo.width / 2);
        const destTop = Math.round(slotPxH / 2 + offY - photoInfo.height / 2);
        const layerComp = await buildClampedComposite(photoBuf, destLeft, destTop, slotPxW, slotPxH);

        let slotCanvas = sharp({
          create: {
            width: slotPxW,
            height: slotPxH,
            channels: 4,
            background: { r: 0, g: 0, b: 0, alpha: 0 },
          },
        });
        if (layerComp) {
          slotCanvas = slotCanvas.composite([layerComp]);
        }
        let croppedBuf = await slotCanvas.png().toBuffer();

        // Clip cleanly using normalized SVG vector mask
        if (slot.shape !== 'rect') {
          const svgPath = getShapeSvgPath(slot.shape, slot.svgMaskPath);
          const maskSvg = Buffer.from(
            `<svg xmlns="http://www.w3.org/2000/svg" width="${slotPxW}" height="${slotPxH}" viewBox="0 0 100 100" preserveAspectRatio="none">
              <path d="${escapeXml(svgPath)}" fill="#ffffff"/>
            </svg>`
          );
          croppedBuf = await sharp(croppedBuf)
            .composite([{ input: maskSvg, blend: 'dest-in' }])
            .png()
            .toBuffer();
        }

        // Apply slot rotation around slot center and composite centered on trim rectangle
        let finalSlotBuf = croppedBuf;
        if (slot.rotation && Math.abs(slot.rotation) > 0.2) {
          finalSlotBuf = await sharp(croppedBuf)
            .rotate(slot.rotation, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
            .png()
            .toBuffer();
        }

        const rotatedMeta = await sharp(finalSlotBuf).metadata();
        const fw = rotatedMeta.width || slotPxW;
        const fh = rotatedMeta.height || slotPxH;
        const targetLeft = slotCenterX - Math.round(fw / 2);
        const targetTop = slotCenterY - Math.round(fh / 2);
        const clamped = await buildClampedComposite(finalSlotBuf, targetLeft, targetTop, outW, outH);
        if (clamped) {
          composites.push(clamped);
        }
      } catch (err) {
        return NextResponse.json(
          {
            ok: false,
            failedSlotId: slot.id,
            error: `Failed to export photo slot "${slot.label || slot.id}" (${slot.id}): ${
              err instanceof Error ? err.message : 'Image processing failure'
            }`,
          },
          { status: 422 }
        );
      }
    }

    // Composite Text Layers matching side inside trim bounds
    const sideTextLayers = [...(template.textLayers || [])]
      .filter((t) => (t.side || 'front') === side)
      .sort((a, b) => (a.zIndex || 10) - (b.zIndex || 10));

    const textSvgNodes: string[] = [];
    for (const layer of sideTextLayers) {
      const st = textStates.find((x) => x.layerId === layer.id);
      const value = (st?.text ?? layer.defaultText ?? '').trim();
      if (!value) continue;

      const lx = st?.x ?? layer.x;
      const ly = st?.y ?? layer.y;
      const lw = layer.width;
      const lh = layer.height;
      const fontSize = Math.max(16, Math.round((st?.fontSizePct ?? layer.fontSizePct) * trimH));
      const color = st?.color || layer.color || '#1c1917';
      const font = st?.fontFamily || layer.fontFamily || 'Georgia, serif';
      const anchorX =
        bleedPx +
        (layer.align === 'left'
          ? Math.round(lx * trimW)
          : layer.align === 'right'
          ? Math.round((lx + lw) * trimW)
          : Math.round((lx + lw / 2) * trimW));
      const anchorY = bleedPx + Math.round((ly + lh * 0.65) * trimH);
      const textAnchor =
        layer.align === 'left' ? 'start' : layer.align === 'right' ? 'end' : 'middle';
      const rotX = bleedPx + Math.round((lx + lw / 2) * trimW);
      const rotY = bleedPx + Math.round((ly + lh / 2) * trimH);
      const rotAttr =
        layer.rotation && Math.abs(layer.rotation) > 0.2
          ? ` transform="rotate(${layer.rotation} ${rotX} ${rotY})"`
          : '';

      textSvgNodes.push(
        `<text x="${anchorX}" y="${anchorY}"${rotAttr} text-anchor="${textAnchor}" font-family="${escapeXml(
          font
        )}" font-size="${fontSize}" font-weight="${layer.fontWeight || 700}" letter-spacing="${
          layer.letterSpacing || 0
        }" fill="${escapeXml(color)}">${escapeXml(value)}</text>`
      );
    }

    if (textSvgNodes.length > 0) {
      const textOverlaySvg = Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${outW}" height="${outH}">${textSvgNodes.join(
          ''
        )}</svg>`
      );
      composites.push({ input: textOverlaySvg, top: 0, left: 0 });
    }

    if (template.renderClockOverlay && side === 'front') {
      const cx = outW / 2;
      const cy = outH / 2;
      const rDial = Math.min(outW, outH) * 0.31;
      const fs = Math.max(18, Math.round(Math.min(outW, outH) * 0.052));
      const numsSvg = Array.from({ length: 12 }, (_, hIdx) => {
        const num = hIdx === 0 ? 12 : hIdx;
        const rad = ((hIdx * 30) * Math.PI) / 180;
        const nx = (cx + rDial * Math.sin(rad)).toFixed(1);
        const ny = (cy - rDial * Math.cos(rad)).toFixed(1);
        return `<text x="${nx}" y="${ny}" text-anchor="middle" dominant-baseline="central" fill="#0f172a" stroke="#ffffff" stroke-width="${Math.max(2, fs * 0.2).toFixed(1)}" style="paint-order:stroke" font-family="sans-serif" font-size="${fs}" font-weight="800">${num}</text>`;
      }).join('');
      const hx = (cx - Math.min(outW, outH) * 0.14).toFixed(1);
      const hy = (cy - Math.min(outW, outH) * 0.09).toFixed(1);
      const mx = (cx + Math.min(outW, outH) * 0.17).toFixed(1);
      const my = (cy - Math.min(outW, outH) * 0.12).toFixed(1);
      const clockSvg = Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${outW}" height="${outH}">${numsSvg}<line x1="${cx}" y1="${cy}" x2="${hx}" y2="${hy}" stroke="#111827" stroke-width="${Math.max(4, outW * 0.014).toFixed(1)}" stroke-linecap="round"/><line x1="${cx}" y1="${cy}" x2="${mx}" y2="${my}" stroke="#111827" stroke-width="${Math.max(3, outW * 0.01).toFixed(1)}" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="${Math.max(6, outW * 0.018).toFixed(1)}" fill="#111827" stroke="#f59e0b" stroke-width="2"/></svg>`
      );
      composites.push({ input: clockSvg, top: 0, left: 0 });
    }

    if (
      includeDecorationOverlay &&
      side === 'front' &&
      template.decorationAssetUrl &&
      isSafeImageInput(template.decorationAssetUrl)
    ) {
      try {
        const decBuf = await fetchOrDecodeImage(template.decorationAssetUrl, reqOrigin);
        const decResized = await sharp(decBuf)
          .resize(trimW, trimH, { fit: 'fill' })
          .ensureAlpha()
          .toBuffer();
        composites.push({ input: decResized, top: bleedPx, left: bleedPx });
      } catch {
        // Optional decoration proof overlay
      }
    }

    if (composites.length > 0) {
      basePipeline = basePipeline.composite(composites);
    }

    const artworkBuffer =
      format === 'png'
        ? await basePipeline.withMetadata({ density: dpi }).png({ compressionLevel: 7 }).toBuffer()
        : await basePipeline.withMetadata({ density: dpi }).jpeg({ quality: 92, chromaSubsampling: '4:4:4' }).toBuffer();

    const outMeta = await sharp(artworkBuffer).metadata();
    if (!outMeta.width || !outMeta.height || artworkBuffer.length < 120) {
      throw new Error('Generated export artwork buffer failed validation.');
    }

    const previewBuffer = await sharp(artworkBuffer)
      .resize(520, 520, { fit: 'inside' })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 78 })
      .toBuffer();

    const artworkDataUrl = `data:image/${format};base64,${artworkBuffer.toString('base64')}`;
    const previewDataUrl = `data:image/jpeg;base64,${previewBuffer.toString('base64')}`;

    return NextResponse.json({
      ok: true,
      templateId: template.id,
      templateVersion: template.version,
      widthPx: outW,
      heightPx: outH,
      trimWidthPx: trimW,
      trimHeightPx: trimH,
      bleedPx,
      dpi,
      format,
      side,
      artworkDataUrl,
      previewDataUrl,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Artwork export failed' },
      { status: 500 }
    );
  }
}
