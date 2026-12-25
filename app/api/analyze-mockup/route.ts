import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';
import { inferCapabilitiesAndTemplate } from '@/lib/personalization-schema';
import { analyzeMockupBuffer } from '@/lib/server-mockup-analyzer';

export const runtime = 'nodejs';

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

async function loadImageBuffer(imageUrl: string): Promise<Buffer> {
  if (imageUrl.startsWith('data:image/')) {
    const commaIdx = imageUrl.indexOf(',');
    if (commaIdx === -1) throw new Error('Invalid base64 image');
    return Buffer.from(imageUrl.slice(commaIdx + 1), 'base64');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(imageUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'HSCraft-TemplateAnalyzer/2.0' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const imageUrl = String(body?.imageUrl || '').trim();
    const category = String(body?.category || 'other').trim();
    const title = String(body?.title || 'Product').trim();
    const productId = String(body?.productId || `prod-${Date.now()}`).trim();
    const autoGenerateAssets = Boolean(body?.autoGenerateAssets);

    if (!isSafeImageInput(imageUrl)) {
      const inferred = inferCapabilitiesAndTemplate({
        id: productId,
        title,
        category,
        image: imageUrl,
      });
      return NextResponse.json({
        ok: true,
        strategy: 'metadata-fallback',
        confidence: 'low',
        needsManualReview: true,
        suggestedSlots: inferred.slots,
        template: { ...inferred, status: 'draft', isAutoSuggested: true, needsManualReview: true },
        note: 'No readable mockup image URL supplied; using metadata-inferred template.',
      });
    }

    const inputBuf = await loadImageBuffer(imageUrl);
    const meta = await sharp(inputBuf).metadata();
    const result = await analyzeMockupBuffer({
      buffer: inputBuf,
      productId,
      title,
      category,
      imageUrl,
      autoGenerateAssets,
    });

    return NextResponse.json({
      ok: true,
      strategy: result.strategy,
      imageWidth: meta.width || 500,
      imageHeight: meta.height || 500,
      detectedRegionCount: result.slots.length,
      confidence: result.confidence,
      needsManualReview: result.needsManualReview,
      suggestedSlots: result.slots,
      generatedMockupAssetUrl: result.template.mockupAssetUrl || '',
      generatedDecorationAssetUrl: result.template.decorationAssetUrl || '',
      template: {
        ...result.template,
        status: 'draft',
        isAutoSuggested: true,
        needsManualReview: result.needsManualReview,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Mockup analysis failed' },
      { status: 400 }
    );
  }
}
