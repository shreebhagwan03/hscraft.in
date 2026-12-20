import { NextRequest, NextResponse } from 'next/server';
import sharp, { OverlayOptions } from 'sharp';
import {
  CustomerSlotState,
  CustomerTextState,
  UniversalTemplate,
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

async function fetchOrDecodeImage(src: string): Promise<Buffer> {
  if (src.startsWith('data:image/')) {
    const idx = src.indexOf(',');
    if (idx === -1) throw new Error('Malformed base64 photo');
    return Buffer.from(src.slice(idx + 1), 'base64');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(src, { signal: controller.signal });
    if (!res.ok) throw new Error(`Image fetch error ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Generates both:
 * 1) High-resolution print-ready artwork (configurable physical dimensions & 300 DPI metadata, PNG w/ alpha or JPEG)
 * 2) Lightweight storefront preview JPEG
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const template = body?.template as UniversalTemplate | undefined;
    const slotStates = (Array.isArray(body?.slots) ? body.slots : []) as CustomerSlotState[];
    const textStates = (Array.isArray(body?.textStates) ? body.textStates : []) as CustomerTextState[];
    const side: 'front' | 'back' = body?.side === 'back' ? 'back' : 'front';
    const format: 'png' | 'jpeg' =
      body?.outputFormat === 'jpeg'
        ? 'jpeg'
        : body?.outputFormat === 'png'
        ? 'png'
        : template?.transparentBackground
        ? 'png'
        : 'jpeg';

    if (!template || !template.id) {
      return NextResponse.json({ ok: false, error: 'Missing template' }, { status: 400 });
    }

    const dpi = Math.max(150, Math.min(600, Number(template.dpi) || 300));
    const bleed = Math.max(0, Number(template.bleedInches) || 0);
    const targetPhysW = Math.max(2, Number(template.physicalWidthInches) || 8) + bleed * 2;
    const targetPhysH = Math.max(2, Number(template.physicalHeightInches) || 8) + bleed * 2;

    // Preserve exact physical aspect ratio at high print resolution (capped at 3600px per axis)
    const rawW = Math.round(targetPhysW * dpi);
    const rawH = Math.round(targetPhysH * dpi);
    const maxEdge = 3600;
    const scaleFactor = Math.max(rawW, rawH) > maxEdge ? maxEdge / Math.max(rawW, rawH) : 1;
    const outW = Math.max(400, Math.round(rawW * scaleFactor));
    const outH = Math.max(400, Math.round(rawH * scaleFactor));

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

    // Optional decorative clean background artwork asset if configured on non-transparent canvas
    const bgAsset = side === 'back' ? template.backgroundBackAssetUrl : template.backgroundAssetUrl;
    if (!transparentBg && bgAsset && isSafeImageInput(bgAsset) && template.backdropMode === 'mockup') {
      try {
        const bgBuf = await fetchOrDecodeImage(bgAsset);
        const resizedBg = await sharp(bgBuf)
          .resize(outW, outH, { fit: 'cover' })
          .ensureAlpha()
          .toBuffer();
        composites.push({ input: resizedBg, top: 0, left: 0 });
      } catch {
        // Keep clean white canvas if optional asset cannot load
      }
    }

    // Sort & composite every filled customer photo slot for this side
    const sideSlots = [...(template.slots || [])]
      .filter((s) => (s.side || 'front') === side)
      .sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));

    for (let i = 0; i < sideSlots.length; i++) {
      const slot = sideSlots[i];
      const state =
        slotStates.find((st) => st.slotId === slot.id) ||
        slotStates[i] ||
        slotStates[0];
      if (!state?.photoUrl || !isSafeImageInput(state.photoUrl)) continue;

      const slotPxW = Math.max(40, Math.round(slot.width * outW));
      const slotPxH = Math.max(40, Math.round(slot.height * outH));
      const slotLeft = Math.round(slot.x * outW);
      const slotTop = Math.round(slot.y * outH);

      try {
        const rawPhoto = await fetchOrDecodeImage(state.photoUrl);
        const zoom = Math.max(0.6, Math.min(3.5, Number(state.scale) || 1));
        const rot = Number(state.rotation) || 0;

        // Apply inner pan/zoom by scaling source onto an enlarged canvas then extracting centered crop
        const zoomedW = Math.max(slotPxW, Math.round(slotPxW * zoom));
        const zoomedH = Math.max(slotPxH, Math.round(slotPxH * zoom));

        let photoPipe = sharp(rawPhoto).rotate(rot);
        const scaledBuf = await photoPipe
          .resize(zoomedW, zoomedH, { fit: 'cover', position: 'centre' })
          .ensureAlpha()
          .toBuffer();

        const maxShiftX = Math.max(0, Math.floor((zoomedW - slotPxW) / 2));
        const maxShiftY = Math.max(0, Math.floor((zoomedH - slotPxH) / 2));
        const panX = Math.max(-1, Math.min(1, Number(state.offsetX) || 0));
        const panY = Math.max(-1, Math.min(1, Number(state.offsetY) || 0));

        const extractLeft = Math.max(0, Math.min(zoomedW - slotPxW, maxShiftX - Math.round(panX * (slotPxW * 0.35))));
        const extractTop = Math.max(0, Math.min(zoomedH - slotPxH, maxShiftY - Math.round(panY * (slotPxH * 0.35))));

        let croppedBuf = await sharp(scaledBuf)
          .extract({ left: extractLeft, top: extractTop, width: slotPxW, height: slotPxH })
          .ensureAlpha()
          .toBuffer();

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

        // Apply slot rotation if specified on template
        if (slot.rotation && Math.abs(slot.rotation) > 0.2) {
          croppedBuf = await sharp(croppedBuf)
            .rotate(slot.rotation, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
            .png()
            .toBuffer();
        }

        composites.push({
          input: croppedBuf,
          left: Math.max(0, Math.min(outW - 1, slotLeft)),
          top: Math.max(0, Math.min(outH - 1, slotTop)),
        });
      } catch {
        // Continue exporting remaining valid layers
      }
    }

    // Composite Text Layers matching side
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
      const fontSize = Math.max(16, Math.round((st?.fontSizePct ?? layer.fontSizePct) * outH));
      const color = st?.color || layer.color || '#1c1917';
      const font = st?.fontFamily || layer.fontFamily || 'Georgia, serif';
      const anchorX =
        layer.align === 'left'
          ? Math.round(lx * outW)
          : layer.align === 'right'
          ? Math.round((lx + lw) * outW)
          : Math.round((lx + lw / 2) * outW);
      const anchorY = Math.round((ly + lh * 0.65) * outH);
      const textAnchor =
        layer.align === 'left' ? 'start' : layer.align === 'right' ? 'end' : 'middle';

      textSvgNodes.push(
        `<text x="${anchorX}" y="${anchorY}" text-anchor="${textAnchor}" font-family="${escapeXml(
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

    if (composites.length > 0) {
      basePipeline = basePipeline.composite(composites);
    }

    const artworkBuffer =
      format === 'png'
        ? await basePipeline.withMetadata({ density: dpi }).png({ compressionLevel: 7 }).toBuffer()
        : await basePipeline.withMetadata({ density: dpi }).jpeg({ quality: 92, chromaSubsampling: '4:4:4' }).toBuffer();

    const previewBuffer = await sharp(artworkBuffer)
      .resize(520, 520, { fit: 'inside' })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 78 })
      .toBuffer();

    const artworkDataUrl = `data:image/${format};base64,${artworkBuffer.toString('base64')}`;
    const previewDataUrl = `data:image/jpeg;base64,${previewBuffer.toString('base64')}`;

    return NextResponse.json({
      ok: true,
      widthPx: outW,
      heightPx: outH,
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
