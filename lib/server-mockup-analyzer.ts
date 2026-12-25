import sharp from 'sharp';
import {
  NormalizedSlot,
  TemplateShapeType,
  UniversalTemplate,
  getShapeSvgPath,
  inferCapabilitiesAndTemplate,
} from '@/lib/personalization-schema';
import {
  detectCutoutShape,
  detectFridgeMagnetCount,
  detectPhotoGridCount,
  isClockItem,
  isFlatFrameCategory,
} from '@/lib/photo-utils';

const ANALYSIS_SIZE = 224;

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function colorDist(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  return Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2);
}

function isSkinTone(r: number, g: number, b: number): boolean {
  return (
    r > 90 &&
    g > 40 &&
    b > 20 &&
    r > g &&
    r > b &&
    Math.abs(r - g) >= 10 &&
    Math.max(r, g, b) - Math.min(r, g, b) >= 14
  );
}

interface ImageMaps {
  lum: Float32Array;
  sat: Float32Array;
  gx: Float32Array;
  gy: Float32Array;
  edge: Float32Array;
  div: Uint8Array;
}

function computeImageMaps(rgba: Uint8Array, W: number, H: number): ImageMaps {
  const N = W * H;
  const lum = new Float32Array(N);
  const sat = new Float32Array(N);
  const gx = new Float32Array(N);
  const gy = new Float32Array(N);
  const edge = new Float32Array(N);
  const qColor = new Int32Array(N);

  for (let i = 0; i < N; i++) {
    const k = i * 4;
    const r = rgba[k];
    const g = rgba[k + 1];
    const b = rgba[k + 2];
    lum[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    sat[i] = Math.max(r, g, b) - Math.min(r, g, b);
    qColor[i] = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
  }

  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      gx[i] =
        (-lum[i - W - 1] +
          lum[i - W + 1] -
          2 * lum[i - 1] +
          2 * lum[i + 1] -
          lum[i + W - 1] +
          lum[i + W + 1]) /
        4;
      gy[i] =
        (-lum[i - W - 1] -
          2 * lum[i - W] -
          lum[i - W + 1] +
          lum[i + W - 1] +
          2 * lum[i + W] +
          lum[i + W + 1]) /
        4;
      edge[i] = Math.hypot(gx[i], gy[i]);
    }
  }

  const div = new Uint8Array(N);
  const seen = new Uint16Array(4096);
  let stamp = 1;
  for (let y = 4; y < H - 4; y++) {
    for (let x = 4; x < W - 4; x++) {
      stamp++;
      if (stamp >= 65000) {
        seen.fill(0);
        stamp = 1;
      }
      let uniq = 0;
      for (let dy = -4; dy <= 4; dy += 2) {
        const row = (y + dy) * W;
        for (let dx = -4; dx <= 4; dx += 2) {
          const qc = qColor[row + x + dx];
          if (seen[qc] !== stamp) {
            seen[qc] = stamp;
            uniq++;
          }
        }
      }
      div[y * W + x] = uniq;
    }
  }

  return { lum, sat, gx, gy, edge, div };
}

function getBorderMedianRGB(rgba: Uint8Array, W: number, H: number): [number, number, number] {
  const rs: number[] = [];
  const gs: number[] = [];
  const bs: number[] = [];
  for (let x = 0; x < W; x += 4) {
    rs.push(rgba[x * 4]);
    gs.push(rgba[x * 4 + 1]);
    bs.push(rgba[x * 4 + 2]);
    const b = ((H - 1) * W + x) * 4;
    rs.push(rgba[b]);
    gs.push(rgba[b + 1]);
    bs.push(rgba[b + 2]);
  }
  for (let y = 0; y < H; y += 4) {
    const l = y * W * 4;
    rs.push(rgba[l]);
    gs.push(rgba[l + 1]);
    bs.push(rgba[l + 2]);
    const r = (y * W + W - 1) * 4;
    rs.push(rgba[r]);
    gs.push(rgba[r + 1]);
    bs.push(rgba[r + 2]);
  }
  rs.sort((a, b) => a - b);
  gs.sort((a, b) => a - b);
  bs.sort((a, b) => a - b);
  const m = Math.floor(rs.length / 2);
  return [rs[m] || 245, gs[m] || 245, bs[m] || 245];
}

function findStudioBackdrop(
  rgba: Uint8Array,
  edge: Float32Array,
  W: number,
  H: number
): { bg: Uint8Array; isStudio: boolean } {
  const N = W * H;
  const [bgR, bgG, bgB] = getBorderMedianRGB(rgba, W, H);
  let uniformCount = 0;
  let sampleCount = 0;
  for (let x = 0; x < W; x += 4) {
    if (colorDist(rgba[x * 4], rgba[x * 4 + 1], rgba[x * 4 + 2], bgR, bgG, bgB) < 28) {
      uniformCount++;
    }
    const bi = ((H - 1) * W + x) * 4;
    if (colorDist(rgba[bi], rgba[bi + 1], rgba[bi + 2], bgR, bgG, bgB) < 28) {
      uniformCount++;
    }
    sampleCount += 2;
  }

  if (uniformCount / Math.max(1, sampleCount) < 0.72) {
    return { bg: new Uint8Array(N), isStudio: false };
  }

  const isPureFlatWhiteBg =
    bgR > 238 && bgG > 238 && bgB > 238 && uniformCount / sampleCount > 0.92;
  const maxGlobal = isPureFlatWhiteBg ? 11 : 75;
  const maxEdge = isPureFlatWhiteBg ? 4.2 : 14;
  const maxStep = isPureFlatWhiteBg ? 5 : 10;

  const bg = new Uint8Array(N);
  const q = new Int32Array(N);
  let hd = 0;
  let tl = 0;

  const push = (x: number, y: number, rr: number, rg: number, rb: number) => {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    const idx = y * W + x;
    if (bg[idx]) return;
    const i = idx * 4;
    const r = rgba[i];
    const g = rgba[i + 1];
    const b = rgba[i + 2];
    if (
      colorDist(r, g, b, bgR, bgG, bgB) <= maxGlobal &&
      colorDist(r, g, b, rr, rg, rb) <= maxStep &&
      edge[idx] < maxEdge
    ) {
      bg[idx] = 1;
      q[tl++] = idx;
    }
  };

  for (let x = 0; x < W; x++) {
    push(x, 0, bgR, bgG, bgB);
    push(x, H - 1, bgR, bgG, bgB);
  }
  for (let y = 0; y < H; y++) {
    push(0, y, bgR, bgG, bgB);
    push(W - 1, y, bgR, bgG, bgB);
  }

  while (hd < tl) {
    const cur = q[hd++];
    const cx = cur % W;
    const cy = (cur / W) | 0;
    const ci = cur * 4;
    const r = rgba[ci];
    const g = rgba[ci + 1];
    const b = rgba[ci + 2];
    push(cx - 1, cy, r, g, b);
    push(cx + 1, cy, r, g, b);
    push(cx, cy - 1, r, g, b);
    push(cx, cy + 1, r, g, b);
  }

  return { bg, isStudio: true };
}

function traceCustomSvgPath(
  mask: Uint8Array,
  W: number,
  H: number,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number
): { radialVariance: number; svgMaskPath: string } {
  const bw = Math.max(1, maxX - minX + 1);
  const bh = Math.max(1, maxY - minY + 1);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const RAYS = 96;
  const pts: Array<[number, number]> = [];
  const radii: number[] = [];
  const maxR = Math.hypot(bw, bh) * 0.65;

  for (let i = 0; i < RAYS; i++) {
    const ang = (i / RAYS) * Math.PI * 2;
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    let hx = cx + dx * bw * 0.3;
    let hy = cy + dy * bh * 0.3;
    let distHit = bw * 0.3;

    for (let st = maxR; st >= 1; st -= 0.5) {
      const px = Math.round(cx + dx * st);
      const py = Math.round(cy + dy * st);
      if (px < minX || px > maxX || py < minY || py > maxY) continue;
      if (mask[py * W + px]) {
        hx = px;
        hy = py;
        distHit = st;
        break;
      }
    }
    radii.push(distHit);
    pts.push([
      clamp(((hx - minX) / bw) * 100, 0, 100),
      clamp(((hy - minY) / bh) * 100, 0, 100),
    ]);
  }

  const meanR = radii.reduce((a, b) => a + b, 0) / RAYS;
  const stdR =
    Math.sqrt(radii.reduce((s, r) => s + (r - meanR) ** 2, 0) / RAYS) /
    Math.max(1, meanR);

  // Light corner-preserving smoothing removes 1px stairsteps without blunting star/gem peaks
  const smooth = pts.map(([x, y], i) => {
    const p = pts[(i - 1 + RAYS) % RAYS];
    const nx = pts[(i + 1) % RAYS];
    return [
      Number((0.08 * p[0] + 0.84 * x + 0.08 * nx[0]).toFixed(1)),
      Number((0.08 * p[1] + 0.84 * y + 0.08 * nx[1]).toFixed(1)),
    ];
  });

  return {
    radialVariance: Number(stdR.toFixed(3)),
    svgMaskPath: 'M ' + smooth.map(([x, y]) => `${x} ${y}`).join(' L ') + ' Z',
  };
}

interface DetectedBox {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  shape: TemplateShapeType;
  fillRatio: number;
  svgMaskPath?: string;
  perspectiveQuad?: [number, number, number, number, number, number, number, number];
}

function resolveKnownShapeForMockup(title: string, category: string): TemplateShapeType | null {
  const s = `${category} ${title}`.toLowerCase();
  if (/\b(jharokha)\b/.test(s)) return 'jharokha';
  if (/\b(owl|oval)\b/.test(s)) return 'ellipse';
  if (/4[\s-]*leaf|four[\s-]*leaf|clover|quatrefoil/.test(s)) return '4-leaf';
  if (/\b(drop|teardrop)\b/.test(s)) return 'drop';
  if (/\b(balloon)\b/.test(s)) return 'balloon';
  if (/\b(bean)\b/.test(s)) return 'bean';
  if (/\b(cloud)\b/.test(s)) return 'cloud';
  if (/chakra|starburst|sunburst|floral|flower|scallop/.test(s)) return 'starburst';
  if (/octa/.test(s)) return 'octagon';
  if (/penta/.test(s)) return 'pentagon';
  if (/hexa/.test(s)) return 'hexagon';
  if (/diamond|kite/.test(s)) return 'diamond';
  if (/triangle/.test(s)) return 'triangle';
  if (/heart/.test(s)) return 'heart';
  if (/leaf/.test(s)) return 'leaf';
  if (/arch|dome|door/.test(s)) return 'arch';
  if (/circle|round acrylic|round corners|wreath|round/.test(s)) {
    return /round corners|rounded/.test(s) ? 'rounded' : 'circle';
  }
  if (/square/.test(s)) return 'rounded';
  if (/curved|symmetrical|portrait|stand/.test(s)) return 'rounded';
  const fallback = detectCutoutShape(title, category);
  return fallback !== 'rounded' ? (fallback as TemplateShapeType) : null;
}

function measureSlotFromPixels(
  pixels: number[],
  W: number,
  H: number,
  fullMask: Uint8Array,
  allowRectForce = false
): DetectedBox {
  const n = pixels.length;
  let sx = 0;
  let sy = 0;
  let minX = W;
  let maxX = 0;
  let minY = H;
  let maxY = 0;

  for (const idx of pixels) {
    const x = idx % W;
    const y = (idx / W) | 0;
    sx += x;
    sy += y;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  const mx = sx / n;
  const my = sy / n;
  let bestAngle = 0;
  let bestArea = (maxX - minX + 1) * (maxY - minY + 1);
  let bestB = { minU: minX - mx, maxU: maxX - mx, minV: minY - my, maxV: maxY - my };

  for (let deg = -16; deg <= 16; deg++) {
    const rad = (deg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    let minU = 1e9;
    let maxU = -1e9;
    let minV = 1e9;
    let maxV = -1e9;
    for (let i = 0; i < n; i += 2) {
      const idx = pixels[i];
      const dx = (idx % W) - mx;
      const dy = ((idx / W) | 0) - my;
      const u = dx * cos + dy * sin;
      const v = -dx * sin + dy * cos;
      if (u < minU) minU = u;
      if (u > maxU) maxU = u;
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    const a = (maxU - minU) * (maxV - minV);
    const score = deg === 0 ? a * 0.96 : a;
    if (score < bestArea) {
      bestArea = score;
      bestAngle = deg;
      bestB = { minU, maxU, minV, maxV };
    }
  }

  const obw = bestB.maxU - bestB.minU + 1;
  const obh = bestB.maxV - bestB.minV + 1;
  const cu = (bestB.minU + bestB.maxU) / 2;
  const cv = (bestB.minV + bestB.maxV) / 2;
  const rad = (bestAngle * Math.PI) / 180;
  const cx = mx + cu * Math.cos(rad) - cv * Math.sin(rad);
  const cy = my + cu * Math.sin(rad) + cv * Math.cos(rad);
  const fillRatio = n / Math.max(1, obw * obh);
  const aspect = obw / Math.max(1, obh);
  const trace = traceCustomSvgPath(fullMask, W, H, minX, minY, maxX, maxY);

  if (
    Math.abs(aspect - 1) < 0.16 &&
    trace.radialVariance <= 0.055 &&
    fillRatio >= 0.68 &&
    fillRatio <= 0.86
  ) {
    return {
      x: Number(((cx - obw / 2) / W).toFixed(3)),
      y: Number(((cy - obh / 2) / H).toFixed(3)),
      width: Number((obw / W).toFixed(3)),
      height: Number((obh / H).toFixed(3)),
      rotation: bestAngle,
      shape: 'circle',
      fillRatio: Number(fillRatio.toFixed(2)),
    };
  }

  if (fillRatio >= 0.82 || (allowRectForce && fillRatio >= 0.68 && Math.abs(bestAngle) >= 3)) {
    return {
      x: Number(((cx - obw / 2) / W).toFixed(3)),
      y: Number(((cy - obh / 2) / H).toFixed(3)),
      width: Number((obw / W).toFixed(3)),
      height: Number((obh / H).toFixed(3)),
      rotation: bestAngle,
      shape: fillRatio >= 0.9 ? 'rect' : 'rounded',
      fillRatio: Number(fillRatio.toFixed(2)),
    };
  }

  return {
    x: Number((minX / W).toFixed(3)),
    y: Number((minY / H).toFixed(3)),
    width: Number(((maxX - minX + 1) / W).toFixed(3)),
    height: Number(((maxY - minY + 1) / H).toFixed(3)),
    rotation: 0,
    shape: 'custom-svg',
    fillRatio: Number(fillRatio.toFixed(2)),
    svgMaskPath: trace.svgMaskPath,
  };
}

function nmsLines<T extends Record<string, number>>(
  lines: T[],
  coordKey: keyof T,
  scoreKey: keyof T,
  distPx = 5,
  maxKeep = 22
): T[] {
  const sorted = lines.slice().sort((a, b) => b[scoreKey] - a[scoreKey]);
  const kept: T[] = [];
  for (const item of sorted) {
    if (kept.every((k) => Math.abs(k[coordKey] - item[coordKey]) >= distPx)) {
      kept.push(item);
      if (kept.length >= maxKeep) break;
    }
  }
  return kept;
}

function detectFramedRectOrCircle(
  rgba: Uint8Array,
  maps: ImageMaps,
  bgMask: Uint8Array,
  W: number,
  H: number,
  isStudio: boolean,
  title: string,
  isPhotobook = false
): DetectedBox | null {
  const { sat, gx, gy, edge, div } = maps;
  const angles = isStudio ? [0] : [0, -9, -8, -7, 8];
  let bestRect: (DetectedBox & { score: number; wallAvg: number; flatBorder: number }) | null = null;

  for (const deg of angles) {
    const rad = (deg * Math.PI) / 180;
    const ux = Math.cos(rad);
    const uy = Math.sin(rad);
    const vx = -uy;
    const vy = ux;
    const cx0 = W / 2;
    const cy0 = H / 2;
    const U_MIN = -Math.floor(W * 0.44);
    const U_MAX = Math.floor(W * 0.44);
    const V_MIN = -Math.floor(H * 0.44);
    const V_MAX = Math.floor(H * 0.44);

    const vLines: Array<{ u: number; score: number }> = [];
    const hLines: Array<{ v: number; score: number }> = [];

    for (let u = U_MIN; u <= U_MAX; u += 2) {
      let maxRun = 0;
      let run = 0;
      let edgeSum = 0;
      let curSum = 0;
      for (let v = V_MIN; v <= V_MAX; v += 2) {
        const px = Math.round(cx0 + ux * u + vx * v);
        const py = Math.round(cy0 + uy * u + vy * v);
        if (px < 2 || px >= W - 2 || py < 2 || py >= H - 2 || bgMask[py * W + px]) {
          run = 0;
          curSum = 0;
          continue;
        }
        let gp = 0;
        for (const dd of [-1, 0, 1]) {
          const bx = Math.round(px + ux * dd);
          const by = Math.round(py + uy * dd);
          if (bx >= 1 && bx < W - 1 && by >= 1 && by < H - 1) {
            const bi = by * W + bx;
            const gVal = Math.abs(gx[bi] * ux + gy[bi] * uy);
            if (gVal > gp) gp = gVal;
          }
        }
        if (gp >= 7.5) {
          run++;
          curSum += gp;
          if (run > maxRun) {
            maxRun = run;
            edgeSum = curSum;
          }
        } else {
          run = 0;
          curSum = 0;
        }
      }
      if (maxRun * 2 >= H * 0.05) {
        vLines.push({ u, score: maxRun * 2 + edgeSum * 0.04 });
      }
    }

    for (let v = V_MIN; v <= V_MAX; v += 2) {
      let maxRun = 0;
      let run = 0;
      let edgeSum = 0;
      let curSum = 0;
      for (let u = U_MIN; u <= U_MAX; u += 2) {
        const px = Math.round(cx0 + ux * u + vx * v);
        const py = Math.round(cy0 + uy * u + vy * v);
        if (px < 2 || px >= W - 2 || py < 2 || py >= H - 2 || bgMask[py * W + px]) {
          run = 0;
          curSum = 0;
          continue;
        }
        let gp = 0;
        for (const dd of [-1, 0, 1]) {
          const bx = Math.round(px + vx * dd);
          const by = Math.round(py + vy * dd);
          if (bx >= 1 && bx < W - 1 && by >= 1 && by < H - 1) {
            const bi = by * W + bx;
            const gVal = Math.abs(gx[bi] * vx + gy[bi] * vy);
            if (gVal > gp) gp = gVal;
          }
        }
        if (gp >= 7.5) {
          run++;
          curSum += gp;
          if (run > maxRun) {
            maxRun = run;
            edgeSum = curSum;
          }
        } else {
          run = 0;
          curSum = 0;
        }
      }
      if (maxRun * 2 >= W * 0.16) {
        hLines.push({ v, score: maxRun * 2 + edgeSum * 0.04 });
      }
    }

    const topV = nmsLines(vLines, 'u', 'score', 6, 18);
    const topH = nmsLines(hLines, 'v', 'score', 6, 18);

    for (let i = 0; i < topV.length; i++) {
      for (let j = i + 1; j < topV.length; j++) {
        const uL = Math.min(topV[i].u, topV[j].u);
        const uR = Math.max(topV[i].u, topV[j].u);
        const bw = uR - uL;
        if (bw < W * 0.18 || bw > W * (isPhotobook ? 0.54 : 0.66)) continue;

        for (let k = 0; k < topH.length; k++) {
          for (let l = k + 1; l < topH.length; l++) {
            const vT = Math.min(topH[k].v, topH[l].v);
            const vB = Math.max(topH[k].v, topH[l].v);
            const bh = vB - vT;
            if (bh < H * 0.14 || bh > H * (isPhotobook ? 0.54 : 0.66)) continue;

            const checkSide = (isVert: boolean, fixedCoord: number, outSign: number, s0: number, s1: number) => {
              let hits = 0;
              let flatOut = 0;
              let bgNear = 0;
              let tot = 0;
              for (let s = s0 + 4; s <= s1 - 4; s += 3) {
                const u = isVert ? fixedCoord : s;
                const v = isVert ? s : fixedCoord;
                const px = Math.round(cx0 + ux * u + vx * v);
                const py = Math.round(cy0 + uy * u + vy * v);
                if (px < 2 || px >= W - 2 || py < 2 || py >= H - 2) {
                  tot++;
                  continue;
                }
                if (bgMask[py * W + px]) bgNear++;
                tot++;
                const dx = isVert ? ux : vx;
                const dy = isVert ? uy : vy;
                let gp = 0;
                for (const dd of [-1.5, 0, 1.5]) {
                  const bx = Math.round(px + dx * dd);
                  const by = Math.round(py + dy * dd);
                  if (bx >= 1 && bx < W - 1 && by >= 1 && by < H - 1) {
                    const bi = by * W + bx;
                    const gVal = Math.abs(gx[bi] * dx + gy[bi] * dy);
                    if (gVal > gp) gp = gVal;
                  }
                }
                if (gp >= 8) hits++;
                const ox = Math.round(px + dx * outSign * 4);
                const oy = Math.round(py + dy * outSign * 4);
                const ox2 = Math.round(px + dx * outSign * 8);
                const oy2 = Math.round(py + dy * outSign * 8);
                const flat4 =
                  ox >= 1 && ox < W - 1 && oy >= 1 && oy < H - 1 && (bgMask[oy * W + ox] ? false : div[oy * W + ox] <= 6 || edge[oy * W + ox] < 9);
                const flat8 =
                  ox2 >= 1 && ox2 < W - 1 && oy2 >= 1 && oy2 < H - 1 && (bgMask[oy2 * W + ox2] ? false : div[oy2 * W + ox2] <= 6 || edge[oy2 * W + ox2] < 9);
                if (ox >= 1 && ox < W - 1 && oy >= 1 && oy < H - 1) {
                  const oi = oy * W + ox;
                  if (bgMask[oi]) bgNear += 0.6;
                  else if (flat4 || flat8) flatOut++;
                }
              }
              return {
                frac: tot > 0 ? hits / tot : 0,
                flatOut: tot > 0 ? flatOut / tot : 0,
                bgFrac: tot > 0 ? bgNear / tot : 1,
              };
            };

            const sL = checkSide(true, uL, -1, vT, vB);
            const sR = checkSide(true, uR, 1, vT, vB);
            const sT = checkSide(false, vT, -1, uL, uR);
            const sB = checkSide(false, vB, 1, uL, uR);
            const isHorizontalPill =
              sT.frac >= 0.84 &&
              sB.frac >= 0.84 &&
              sT.flatOut >= 0.58 &&
              sB.flatOut >= 0.58 &&
              sL.frac >= 0.34 &&
              sR.frac >= 0.34;
            if (!isHorizontalPill && (sL.frac < 0.72 || sR.frac < 0.72 || sT.frac < 0.72 || sB.frac < 0.72)) {
              continue;
            }

            const bgBorder = (sL.bgFrac + sR.bgFrac + sT.bgFrac + sB.bgFrac) / 4;
            if (bgBorder > 0.35) continue;

            let divSum = 0;
            let richCnt = 0;
            let skinCnt = 0;
            let bgIn = 0;
            let intTot = 0;
            for (let v = vT + 4; v <= vB - 4; v += 4) {
              for (let u = uL + 4; u <= uR - 4; u += 4) {
                const px = Math.round(cx0 + ux * u + vx * v);
                const py = Math.round(cy0 + uy * u + vy * v);
                if (px < 2 || px >= W - 2 || py < 2 || py >= H - 2) continue;
                const idx = py * W + px;
                intTot++;
                if (bgMask[idx]) bgIn++;
                divSum += div[idx];
                if (div[idx] >= 6 && sat[idx] >= 12) richCnt++;
                const k = idx * 4;
                if (isSkinTone(rgba[k], rgba[k + 1], rgba[k + 2])) skinCnt++;
              }
            }
            if (intTot < 16 || bgIn / intTot > 0.06) continue;
            const meanDiv = divSum / intTot;
            const richR = richCnt / intTot;
            const skinR = skinCnt / intTot;
            if (meanDiv < 4.5 && richR < 0.15 && skinR < 0.03) continue;

            const wallAvg = (sL.frac + sR.frac + sT.frac + sB.frac) / 4;
            const flatBorderAvg = (sL.flatOut + sR.flatOut + sT.flatOut + sB.flatOut) / 4;
            const areaFrac = (bw * bh) / (W * H);
            const cu = (uL + uR) / 2;
            const cv = (vT + vB) / 2;
            const cx = cx0 + ux * cu + vx * cv;
            const cy = cy0 + uy * cu + vy * cv;

            const score =
              wallAvg * 2.2 +
              flatBorderAvg * 2.0 +
              richR * 1.0 +
              Math.min(1.0, skinR * 2) +
              areaFrac * (isPhotobook ? 1.4 : 2.2) -
              bgBorder * 2.0 +
              (deg === 0 ? 0.06 : 0);

            if (!bestRect || score > bestRect.score) {
              bestRect = {
                score,
                wallAvg: Number(wallAvg.toFixed(2)),
                flatBorder: Number(flatBorderAvg.toFixed(2)),
                x: Number(((cx - bw / 2) / W).toFixed(3)),
                y: Number(((cy - bh / 2) / H).toFixed(3)),
                width: Number((bw / W).toFixed(3)),
                height: Number((bh / H).toFixed(3)),
                rotation: deg,
                shape: 'rounded',
                fillRatio: 0.92,
              };
            }
          }
        }
      }
    }
  }

  if (!bestRect && isStudio) {
    // Horizontal pill / wide rounded cutout fallback (e.g. Baby Pram pill frame with curved side caps)
    const cx0 = W / 2;
    const cy0 = H / 2;
    const hLines: Array<{ v: number; score: number }> = [];
    for (let v = -Math.floor(H * 0.4); v <= Math.floor(H * 0.4); v += 2) {
      let maxRun = 0, run = 0, edgeSum = 0, curSum = 0;
      const py = Math.round(cy0 + v);
      if (py < 2 || py >= H - 2) continue;
      for (let u = -Math.floor(W * 0.4); u <= Math.floor(W * 0.4); u += 2) {
        const px = Math.round(cx0 + u);
        if (px < 2 || px >= W - 2 || bgMask[py * W + px]) {
          run = 0; curSum = 0; continue;
        }
        const gp = Math.max(Math.abs(gy[(py - 1) * W + px]), Math.abs(gy[py * W + px]), Math.abs(gy[(py + 1) * W + px]));
        if (gp >= 8) {
          run++; curSum += gp;
          if (run > maxRun) { maxRun = run; edgeSum = curSum; }
        } else { run = 0; curSum = 0; }
      }
      if (maxRun * 2 >= W * 0.24) hLines.push({ v, score: maxRun * 2 + edgeSum * 0.04 });
    }
    const topH = nmsLines(hLines, 'v', 'score', 8, 12);
    for (let k = 0; k < topH.length; k++) {
      for (let l = k + 1; l < topH.length; l++) {
        const vT = Math.min(topH[k].v, topH[l].v);
        const vB = Math.max(topH[k].v, topH[l].v);
        const bh = vB - vT;
        if (bh < H * 0.14 || bh > H * 0.45) continue;
        const pyMid = Math.round(cy0 + (vT + vB) / 2);
        let xL = -1, xR = -1;
        for (let x = Math.round(W * 0.14); x < Math.round(W * 0.45); x++) {
          if (
            !bgMask[pyMid * W + x] &&
            Math.abs(gx[pyMid * W + x]) >= 8 &&
            !bgMask[pyMid * W + (x - 5)] &&
            div[pyMid * W + (x - 5)] <= 4
          ) {
            xL = x;
            break;
          }
        }
        for (let x = Math.round(W * 0.86); x > Math.round(W * 0.55); x--) {
          if (
            !bgMask[pyMid * W + x] &&
            Math.abs(gx[pyMid * W + x]) >= 8 &&
            !bgMask[pyMid * W + (x + 5)] &&
            div[pyMid * W + (x + 5)] <= 4
          ) {
            xR = x;
            break;
          }
        }
        if (xL > 0 && xR > xL && xR - xL >= W * 0.28) {
          // Verify exterior right above vT and below vB is flat painted card, NOT studio white bgMask
          const yT = Math.round(cy0 + vT), yB = Math.round(cy0 + vB);
          let flatTB = 0, tot = 0, bgTB = 0;
          for (let x = xL + 10; x <= xR - 10; x += 4) {
            tot += 2;
            const iT = clamp(yT - 5, 1, H - 2) * W + x;
            const iB = clamp(yB + 5, 1, H - 2) * W + x;
            if (bgMask[iT]) bgTB++; else if (div[iT] <= 4) flatTB++;
            if (bgMask[iB]) bgTB++; else if (div[iB] <= 4) flatTB++;
          }
          if (tot > 0 && bgTB / tot < 0.2 && flatTB / tot >= 0.42) {
            const sc = (flatTB / tot) * 3 + (bh * (xR - xL)) / (W * H);
            if (!bestRect || sc > bestRect.score) {
              bestRect = {
                score: sc,
                wallAvg: 0.8,
                flatBorder: Number((flatTB / tot).toFixed(2)),
                x: Number((xL / W).toFixed(3)),
                y: Number((yT / H).toFixed(3)),
                width: Number(((xR - xL) / W).toFixed(3)),
                height: Number((bh / H).toFixed(3)),
                rotation: 0,
                shape: 'rounded',
                fillRatio: 0.85,
              };
            }
          }
        }
      }
    }
  }

  let bestCircle: (DetectedBox & { sc: number; strongPts: number; flatOutside: number }) | null = null;
  for (let r = Math.round(W * 0.13); r <= Math.round(W * 0.24); r += 2) {
    let bestAtR: typeof bestCircle = null;
    for (let cy = Math.round(H * 0.22); cy <= Math.round(H * 0.74); cy += 4) {
      for (let cx = Math.round(W * 0.18); cx <= Math.round(W * 0.82); cx += 4) {
        if (bgMask[cy * W + cx] || cx < r + 4 || cx > W - r - 4 || cy < r + 4 || cy > H - r - 4) continue;
        let strongPts = 0;
        let flatOutside = 0;
        for (let k = 0; k < 36; k++) {
          const ang = (k / 36) * Math.PI * 2;
          const rx = Math.cos(ang);
          const ry = Math.sin(ang);
          let bestG = 0;
          for (const dr of [-1.5, 0, 1.5]) {
            const px = Math.round(cx + rx * (r + dr));
            const py = Math.round(cy + ry * (r + dr));
            const i = py * W + px;
            const gVal = Math.abs(gx[i] * rx + gy[i] * ry);
            if (gVal > bestG) bestG = gVal;
          }
          if (bestG >= 9.0) strongPts++;
          const ox = Math.round(cx + rx * (r + 5));
          const oy = Math.round(cy + ry * (r + 5));
          const ox2 = Math.round(cx + rx * (r + 9));
          const oy2 = Math.round(cy + ry * (r + 9));
          const flat5 = ox >= 1 && ox < W - 1 && oy >= 1 && oy < H - 1 && edge[oy * W + ox] < 13;
          const flat9 = ox2 >= 1 && ox2 < W - 1 && oy2 >= 1 && oy2 < H - 1 && edge[oy2 * W + ox2] < 13;
          if (flat5 || flat9) flatOutside++;
        }
        if (strongPts < 30 || flatOutside < 12) continue;

        let divSum = 0;
        let richCnt = 0;
        let tot = 0;
        let bgIn = 0;
        for (let dy = -r + 4; dy <= r - 4; dy += 4) {
          for (let dx = -r + 4; dx <= r - 4; dx += 4) {
            if (dx * dx + dy * dy >= (r - 3) * (r - 3)) continue;
            const idx = (cy + dy) * W + (cx + dx);
            tot++;
            if (bgMask[idx]) bgIn++;
            divSum += div[idx];
            if (div[idx] >= 6 && sat[idx] >= 10) richCnt++;
          }
        }
        if (tot < 12 || bgIn / tot > 0.05) continue;
        const meanDiv = divSum / tot;
        const richR = richCnt / tot;
        if (meanDiv < 6.0 && richR < 0.2) continue;

        const sc =
          (strongPts / 36) * 2.5 +
          (flatOutside / 36) * 1.4 +
          richR * 1.2 +
          Math.min(0.8, meanDiv / 12);

        if (!bestAtR || sc > bestAtR.sc) {
          bestAtR = {
            sc,
            strongPts,
            flatOutside,
            x: Number(((cx - r) / W).toFixed(3)),
            y: Number(((cy - r) / H).toFixed(3)),
            width: Number(((r * 2) / W).toFixed(3)),
            height: Number(((r * 2) / H).toFixed(3)),
            rotation: 0,
            shape: 'circle',
            fillRatio: 0.78,
          };
        }
      }
    }
    if (bestAtR && (!bestCircle || bestAtR.sc > bestCircle.sc + 0.12)) {
      bestCircle = bestAtR;
      if (bestAtR.strongPts >= 34 && bestAtR.flatOutside >= 28) break;
    }
  }

  const circleHint = /\b(circle|round|moon|wreath|hot air balloon|chakra|coin|ring|seal|sun|pin|compass|badge|globe|shield)\b/i.test(title);
  const strongCircle =
    bestCircle &&
    ((circleHint && bestCircle.strongPts >= 30 && bestCircle.flatOutside >= 14) ||
      (bestCircle.strongPts >= 34 && bestCircle.flatOutside >= 25));
  if (
    strongCircle &&
    bestCircle &&
    (!bestRect || bestRect.flatBorder < 0.56 || circleHint)
  ) {
    return bestCircle;
  }
  if (bestRect) return bestRect;
  return strongCircle ? bestCircle : null;
}

function fillMaskHoles(mask: Uint8Array, W: number, H: number): Uint8Array {
  const N = W * H;
  const outside = new Uint8Array(N);
  const q = new Int32Array(N);
  let hd = 0;
  let tl = 0;
  const push = (idx: number) => {
    if (!mask[idx] && !outside[idx]) {
      outside[idx] = 1;
      q[tl++] = idx;
    }
  };
  for (let x = 0; x < W; x++) {
    push(x);
    push((H - 1) * W + x);
  }
  for (let y = 0; y < H; y++) {
    push(y * W);
    push(y * W + W - 1);
  }
  while (hd < tl) {
    const c = q[hd++];
    const x = c % W;
    const y = (c / W) | 0;
    if (x > 0) push(c - 1);
    if (x < W - 1) push(c + 1);
    if (y > 0) push(c - W);
    if (y < H - 1) push(c + W);
  }
  const out = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    out[i] = outside[i] ? 0 : 1;
  }
  return out;
}

function collectComponentsFromMask(
  seedMask: Uint8Array,
  expandMask: Uint8Array | null,
  W: number,
  H: number,
  minPix: number,
  maxPix: number
): Array<{ pix: number[]; mask: Uint8Array }> {
  const N = W * H;
  const lab = new Int32Array(N);
  const q = new Int32Array(N);
  let lbl = 0;
  const out: Array<{ pix: number[]; mask: Uint8Array }> = [];

  for (let y = 2; y < H - 2; y++) {
    for (let x = 2; x < W - 2; x++) {
      const s = y * W + x;
      if (!seedMask[s] || lab[s]) continue;
      lbl++;
      let hd = 0;
      let tl = 0;
      q[tl++] = s;
      lab[s] = lbl;
      const pix: number[] = [];
      while (hd < tl) {
        const c = q[hd++];
        pix.push(c);
        const cx = c % W;
        const cy = (c / W) | 0;
        const nbs = [
          cx > 1 ? c - 1 : -1,
          cx < W - 2 ? c + 1 : -1,
          cy > 1 ? c - W : -1,
          cy < H - 2 ? c + W : -1,
        ];
        for (const nb of nbs) {
          if (nb >= 0 && seedMask[nb] && !lab[nb]) {
            lab[nb] = lbl;
            q[tl++] = nb;
          }
        }
      }
      if (pix.length < minPix || pix.length > maxPix) continue;
      let m = new Uint8Array(N);
      for (const p of pix) m[p] = 1;
      if (expandMask) {
        const exp = new Uint8Array(m);
        for (const p of pix) {
          const px = p % W;
          const py = (p / W) | 0;
          for (let dy = -2; dy <= 2; dy++) {
            const yy = py + dy;
            if (yy < 1 || yy >= H - 1) continue;
            for (let dx = -2; dx <= 2; dx++) {
              const xx = px + dx;
              if (xx < 1 || xx >= W - 1) continue;
              const ni = yy * W + xx;
              if (expandMask[ni]) exp[ni] = 1;
            }
          }
        }
        m = exp;
      }
      const solid = fillMaskHoles(m, W, H);
      const solidPix: number[] = [];
      for (let i = 0; i < N; i++) {
        if (solid[i]) solidPix.push(i);
      }
      if (solidPix.length >= minPix && solidPix.length <= maxPix) {
        out.push({ pix: solidPix, mask: solid });
      }
    }
  }
  return out;
}

function detectFridgeMagnetsCV(
  rgba: Uint8Array,
  maps: ImageMaps,
  W: number,
  H: number,
  title = ''
): DetectedBox[] {
  const N = W * H;
  const cornerWhite = (x: number, y: number) => {
    const k = (y * W + x) * 4;
    return rgba[k] > 240 && rgba[k + 1] > 240 && rgba[k + 2] > 240;
  };
  const isVignette =
    cornerWhite(4, 4) && cornerWhite(W - 5, 4) && cornerWhite(4, H - 5) && cornerWhite(W - 5, H - 5);

  // Measure neutral steel R-B tint on border pixels & 5x5-smoothed R-B map so brushed steel edges stay smooth
  let rbSum = 0;
  let rbCnt = 0;
  for (const [sx, sy] of [[0.2, 0.12], [0.84, 0.12], [0.2, 0.78], [0.84, 0.78]]) {
    const k = (Math.round(sy * H) * W + Math.round(sx * W)) * 4;
    if (Math.max(rgba[k], rgba[k + 1], rgba[k + 2]) - Math.min(rgba[k], rgba[k + 1], rgba[k + 2]) < 15) {
      rbSum += rgba[k] - rgba[k + 2];
      rbCnt++;
    }
  }
  const baseRB = rbCnt ? rbSum / rbCnt : -5;
  const rbSmooth = new Float32Array(N);
  for (let y = 2; y < H - 2; y++) {
    for (let x = 2; x < W - 2; x++) {
      let acc = 0;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const kk = ((y + dy) * W + (x + dx)) * 4;
          acc += rgba[kk] - rgba[kk + 2];
        }
      }
      rbSmooth[y * W + x] = acc / 25;
    }
  }

  // Allow up to x=0.93 (covers sharp 45-0017 apex) and y=0.850 (above freezer seal bar for low Door/Top Depth Corners rims)
  const xStart = Math.floor((isVignette ? 0.22 : 0.14) * W);
  const xEnd = Math.floor((isVignette ? 0.80 : 0.93) * W);
  const yStart = Math.floor((isVignette ? 0.18 : 0.03) * H);
  const yEnd = Math.floor((isVignette ? 0.75 : 0.85) * H);

  const isSteelPixel = (idx: number, x: number, y: number) => {
    if (isVignette) {
      const dx = x / W - 0.5;
      const dy = y / H - 0.5;
      if (dx * dx + dy * dy > 0.33 * 0.33 && maps.sat[idx] < 18) return true;
    }
    return (
      maps.sat[idx] <= 15 &&
      maps.lum[idx] >= 60 &&
      maps.div[idx] <= 6 &&
      maps.edge[idx] < 10 &&
      rbSmooth[idx] - baseRB <= 8.5
    );
  };

  // Perimeter flood-fill from clean steel edges so white/pale areas INSIDE magnets are never hollowed out
  const steelBg = new Uint8Array(N);
  const q = new Int32Array(N);
  let hd = 0;
  let tl = 0;
  const seedSteel = (x: number, y: number) => {
    if (x < xStart || x >= xEnd || y < yStart || y >= yEnd) return;
    const i = y * W + x;
    if (!steelBg[i] && isSteelPixel(i, x, y)) {
      steelBg[i] = 1;
      q[tl++] = i;
    }
  };
  for (let x = xStart; x < xEnd; x++) {
    seedSteel(x, yStart);
    seedSteel(x, yStart + 2);
    seedSteel(x, yEnd - 1);
    seedSteel(x, yEnd - 3);
    if (isVignette) {
      seedSteel(x, Math.round(0.24 * H));
      seedSteel(x, Math.round(0.70 * H));
    }
  }
  for (let y = yStart; y < yEnd; y++) {
    seedSteel(xStart, y);
    seedSteel(xStart + 2, y);
    seedSteel(xEnd - 1, y);
    seedSteel(xEnd - 3, y);
  }
  while (hd < tl) {
    const c = q[hd++];
    const cx = c % W;
    const cy = (c / W) | 0;
    const nbs = [
      cx > xStart ? c - 1 : -1,
      cx < xEnd - 1 ? c + 1 : -1,
      cy > yStart ? c - W : -1,
      cy < yEnd - 1 ? c + W : -1,
    ];
    for (const nb of nbs) {
      if (nb >= 0 && !steelBg[nb]) {
        const nx = nb % W;
        const ny = (nb / W) | 0;
        if (isSteelPixel(nb, nx, ny)) {
          steelBg[nb] = 1;
          q[tl++] = nb;
        }
      }
    }
  }

  const fg = new Uint8Array(N);
  for (let y = yStart; y < yEnd; y++) {
    for (let x = xStart; x < xEnd; x++) {
      const idx = y * W + x;
      if (isVignette) {
        const dx = x / W - 0.5;
        const dy = y / H - 0.5;
        if (dx * dx + dy * dy > 0.33 * 0.33) continue;
      }
      if (!steelBg[idx]) fg[idx] = 1;
    }
  }

  // 1px erosion breaks thin glare/shadow bridges joining nearby magnets on steel
  const eroded = new Uint8Array(N);
  for (let y = yStart + 1; y < yEnd - 1; y++) {
    for (let x = xStart + 1; x < xEnd - 1; x++) {
      const i = y * W + x;
      if (fg[i] && fg[i - 1] && fg[i + 1] && fg[i - W] && fg[i + W]) {
        eroded[i] = 1;
      }
    }
  }

  const knownShape = resolveKnownShapeForMockup(title, 'fridge-magnets');
  const rawComps = collectComponentsFromMask(eroded, fg, W, H, N * 0.012, N * 0.55);
  const comps: Array<{ pix: number[]; mask: Uint8Array }> = [];

  for (const c of rawComps) {
    let minX = W, maxX = 0, minY = H, maxY = 0;
    for (const p of c.pix) {
      const px = p % W, py = (p / W) | 0;
      if (px < minX) minX = px; if (px > maxX) maxX = px;
      if (py < minY) minY = py; if (py > maxY) maxY = py;
    }
    const bw = (maxX - minX + 1) / W;
    const bh = (maxY - minY + 1) / H;
    // If two adjacent magnets merged across a drop-shadow bridge (wide/tall blob), split cleanly along its thinnest valley
    if (bw > 0.48 || bh > 0.48) {
      const splitMask = new Uint8Array(c.mask);
      if (bw >= bh) {
        const mid = (minX + maxX) / 2;
        const xFrom = Math.floor(minX + (maxX - minX) * 0.32);
        const xTo = Math.ceil(maxX - (maxX - minX) * 0.32);
        let bestX = Math.round(mid);
        let bestScore = 1e9;
        for (let x = xFrom; x <= xTo; x++) {
          let cnt = 0;
          for (let y = minY; y <= maxY; y++) {
            if (c.mask[y * W + x]) cnt++;
          }
          const score = cnt + Math.abs(x - mid) * 0.05;
          if (score < bestScore) {
            bestScore = score;
            bestX = x;
          }
        }
        for (let dx = -2; dx <= 2; dx++) {
          const xx = bestX + dx;
          if (xx >= 0 && xx < W) {
            for (let y = minY; y <= maxY; y++) splitMask[y * W + xx] = 0;
          }
        }
      } else {
        const mid = (minY + maxY) / 2;
        const yFrom = Math.floor(minY + (maxY - minY) * 0.32);
        const yTo = Math.ceil(maxY - (maxY - minY) * 0.32);
        let bestY = Math.round(mid);
        let bestScore = 1e9;
        for (let y = yFrom; y <= yTo; y++) {
          let cnt = 0;
          for (let x = minX; x <= maxX; x++) {
            if (c.mask[y * W + x]) cnt++;
          }
          const score = cnt + Math.abs(y - mid) * 0.05;
          if (score < bestScore) {
            bestScore = score;
            bestY = y;
          }
        }
        for (let dy = -2; dy <= 2; dy++) {
          const yy = bestY + dy;
          if (yy >= 0 && yy < H) {
            for (let x = minX; x <= maxX; x++) splitMask[yy * W + x] = 0;
          }
        }
      }
      const subComps = collectComponentsFromMask(splitMask, null, W, H, N * 0.016, N * 0.28);
      if (subComps.length >= 2) {
        comps.push(...subComps);
        continue;
      }
    }
    comps.push(c);
  }
  const boxes = comps
    .map((c) => {
      const box = measureSlotFromPixels(c.pix, W, H, c.mask);
      let minX = W, maxX = 0, minY = H, maxY = 0;
      for (const p of c.pix) {
        const px = p % W;
        const py = (p / W) | 0;
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
      }
      const trace = traceCustomSvgPath(c.mask, W, H, minX, minY, maxX, maxY);
      // Preserve true 1:1 pixel contour & tilt (`custom-svg`) unless it is an exact axis-symmetric circle,
      // preventing generic `rotation: 0` presets from distorting tilted diamonds/leaves/drops/clouds/beans.
      if (knownShape === 'circle' && trace.radialVariance < 0.045) {
        return {
          ...box,
          rotation: 0,
          shape: 'circle' as TemplateShapeType,
          svgMaskPath: undefined,
        };
      }
      return {
        x: Number((minX / W).toFixed(3)),
        y: Number((minY / H).toFixed(3)),
        width: Number(((maxX - minX + 1) / W).toFixed(3)),
        height: Number(((maxY - minY + 1) / H).toFixed(3)),
        rotation: 0,
        shape: 'custom-svg' as TemplateShapeType,
        fillRatio: box.fillRatio,
        svgMaskPath: trace.svgMaskPath,
      };
    })
    .filter(
      (b) =>
        b.width >= 0.11 &&
        b.height >= 0.11 &&
        b.width <= 0.48 &&
        b.height <= 0.48 &&
        b.fillRatio >= 0.35
    );

  boxes.sort((a, b) => {
    const rowDiff = Math.round(a.y * 4) - Math.round(b.y * 4);
    return rowDiff !== 0 ? rowDiff : a.x - b.x;
  });
  const compact =
    boxes.length <= 4
      ? boxes
      : boxes
          .filter((b) => b.width < 0.44 && b.height < 0.44 && b.x + b.width < 0.90)
          .sort((a, b) => b.width * b.height - a.width * a.height)
          .slice(0, 3);
  return compact.slice(0, 4);
}

function detectKeychainCharmCV(maps: ImageMaps, W: number, H: number, title = ''): DetectedBox | null {
  const N = W * H;
  const fg = new Uint8Array(N);
  for (let y = Math.floor(H * 0.34); y < Math.floor(H * 0.88); y++) {
    for (let x = Math.floor(W * 0.18); x < Math.floor(W * 0.78); x++) {
      const idx = y * W + x;
      // Include marble table AND its soft gray cast shadow (low saturation + low color diversity)
      const isMarbleOrShadow = maps.sat[idx] <= 14 && maps.lum[idx] >= 92 && maps.div[idx] <= 6;
      const isSilverMetal = maps.sat[idx] <= 14 && maps.lum[idx] >= 165 && maps.edge[idx] >= 7;
      if (!isMarbleOrShadow && !isSilverMetal) fg[idx] = 1;
    }
  }
  const eroded = new Uint8Array(N);
  for (let y = Math.floor(H * 0.35); y < Math.floor(H * 0.87); y++) {
    for (let x = Math.floor(W * 0.19); x < Math.floor(W * 0.77); x++) {
      const i = y * W + x;
      if (
        fg[i] &&
        fg[i - 1] &&
        fg[i + 1] &&
        fg[i - W] &&
        fg[i + W] &&
        fg[i - 2] &&
        fg[i + 2] &&
        fg[i - 2 * W] &&
        fg[i + 2 * W]
      ) {
        eroded[i] = 1;
      }
    }
  }
  const comps = collectComponentsFromMask(eroded, fg, W, H, N * 0.035, N * 0.36);
  let best: { box: DetectedBox; comp: { pix: number[]; mask: Uint8Array }; score: number } | null = null;
  for (const c of comps) {
    const b = measureSlotFromPixels(c.pix, W, H, c.mask);
    if (b.width < 0.18 || b.height < 0.18 || b.width > 0.54 || b.height > 0.54) continue;
    const cx = b.x + b.width / 2;
    const cy = b.y + b.height / 2;
    if (cx < 0.28 || cx > 0.72 || cy < 0.40 || cy > 0.80) continue;
    const area = b.width * b.height;
    const centerDist = Math.hypot(cx - 0.5, cy - 0.6);
    const sc = area * 2.5 - centerDist;
    if (!best || sc > best.score) best = { box: b, comp: c, score: sc };
  }
  const knownShape = resolveKnownShapeForMockup(title, 'keychains');
  if (!best) return null;
  let minX = W, maxX = 0, minY = H, maxY = 0;
  for (const p of best.comp.pix) {
    const px = p % W;
    const py = (p / W) | 0;
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }
  const trace = traceCustomSvgPath(best.comp.mask, W, H, minX, minY, maxX, maxY);
  if (knownShape === 'circle' && trace.radialVariance < 0.045) {
    return {
      ...best.box,
      rotation: 0,
      shape: 'circle',
      svgMaskPath: undefined,
    };
  }
  return {
    x: Number((minX / W).toFixed(3)),
    y: Number((minY / H).toFixed(3)),
    width: Number(((maxX - minX + 1) / W).toFixed(3)),
    height: Number(((maxY - minY + 1) / H).toFixed(3)),
    rotation: 0,
    shape: 'custom-svg',
    fillRatio: best.box.fillRatio,
    svgMaskPath: trace.svgMaskPath,
  };
}

function detectPhotoStandCV(
  rgba: Uint8Array,
  maps: ImageMaps,
  W: number,
  H: number,
  title: string
): DetectedBox | null {
  const N = W * H;
  const fg = new Uint8Array(N);
  const woodY = Math.floor(H * 0.68);
  const gxBarrier = 10.0;

  // Step 1: Segment upper acrylic slab above wood horizon via |gx| OR distinct color departure from outer wall corner
  const rawL: number[] = [];
  const rawR: number[] = [];
  const rawY: number[] = [];
  const xMinScan = Math.floor(W * 0.14);
  const xMaxScan = Math.floor(W * 0.87);

  for (let y = Math.floor(H * 0.07); y < woodY; y++) {
    const li = (y * W + 4) * 4;
    const ri = (y * W + (W - 5)) * 4;
    const lr = rgba[li], lg = rgba[li + 1], lb = rgba[li + 2];
    const rr = rgba[ri], rg = rgba[ri + 1], rb = rgba[ri + 2];

    let xL = -1;
    for (let x = xMinScan; x < Math.floor(W * 0.62); x++) {
      const i = y * W + x;
      const k = i * 4;
      const dist = colorDist(rgba[k], rgba[k + 1], rgba[k + 2], lr, lg, lb);
      if (Math.abs(maps.gx[i]) >= gxBarrier || (Math.abs(maps.gx[i]) >= 6.5 && dist > 65)) {
        xL = x;
        break;
      }
    }
    let xR = -1;
    for (let x = xMaxScan; x > Math.floor(W * 0.38); x--) {
      const i = y * W + x;
      const k = i * 4;
      const dist = colorDist(rgba[k], rgba[k + 1], rgba[k + 2], rr, rg, rb);
      if (Math.abs(maps.gx[i]) >= gxBarrier || (Math.abs(maps.gx[i]) >= 6.5 && dist > 65)) {
        xR = x;
        break;
      }
    }
    if (xL >= xMinScan && xR <= xMaxScan && xR - xL >= W * 0.16 && xL < W * 0.52 && xR > W * 0.45) {
      rawY.push(y);
      rawL.push(xL);
      rawR.push(xR);
    }
  }

  if (rawY.length < H * 0.22) return null;

  // 5-row median smoothing removes isolated background bookshelf ticks while preserving Dome/Hexa/Leaf curves
  const leftEdges: Array<{ y: number; x: number }> = [];
  const rightEdges: Array<{ y: number; x: number }> = [];
  for (let idx = 0; idx < rawY.length; idx++) {
    const lo = Math.max(0, idx - 3);
    const hi = Math.min(rawY.length - 1, idx + 3);
    const ls = rawL.slice(lo, hi + 1).sort((a, b) => a - b);
    const rs = rawR.slice(lo, hi + 1).sort((a, b) => a - b);
    const xl = ls[Math.floor(ls.length / 2)];
    const xr = rs[Math.floor(rs.length / 2)];
    const y = rawY[idx];
    leftEdges.push({ y, x: xl });
    rightEdges.push({ y, x: xr });
    for (let x = xl; x <= xr; x++) fg[y * W + x] = 1;
  }

  // Step 2: Extrapolate acrylic slab side edges onto wooden desk down to crisp acrylic base edge
  const safeIdx = leftEdges.filter((p) => p.y >= Math.floor(H * 0.35) && p.y <= Math.floor(H * 0.64));
  const safeR = rightEdges.filter((p) => p.y >= Math.floor(H * 0.35) && p.y <= Math.floor(H * 0.64));
  const tailL = (safeIdx.length >= 10 ? safeIdx : leftEdges).slice(-20);
  const tailR = (safeR.length >= 10 ? safeR : rightEdges).slice(-20);
  const avgL = tailL.reduce((s, p) => s + p.x, 0) / tailL.length;
  const avgR = tailR.reduce((s, p) => s + p.x, 0) / tailR.length;
  const slopeL =
    tailL.length > 5
      ? (tailL[tailL.length - 1].x - tailL[0].x) / Math.max(1, tailL[tailL.length - 1].y - tailL[0].y)
      : 0;
  const slopeR =
    tailR.length > 5
      ? (tailR[tailR.length - 1].x - tailR[0].x) / Math.max(1, tailR[tailR.length - 1].y - tailR[0].y)
      : 0;
  const yRefL = tailL[Math.floor(tailL.length / 2)].y;
  const yRefR = tailR[Math.floor(tailR.length / 2)].y;

  let baseBottomY = Math.floor(H * 0.89);
  let bestBottomScore = 0;
  const colStart = Math.max(xMinScan, Math.round(avgL + 10));
  const colEnd = Math.min(xMaxScan, Math.round(avgR - 10));
  for (let y = woodY + 8; y < Math.floor(H * 0.95); y++) {
    let strong = 0;
    let tot = 0;
    for (let x = colStart; x <= colEnd; x += 3) {
      tot++;
      if (Math.abs(maps.gy[y * W + x]) >= 8) strong++;
    }
    if (tot > 0 && strong / tot > 0.35 && strong > bestBottomScore) {
      bestBottomScore = strong;
      baseBottomY = y;
    }
  }

  for (let y = woodY; y <= baseBottomY; y++) {
    const lx = clamp(Math.round(avgL + clamp(slopeL, -0.35, 0.35) * (y - yRefL)), xMinScan, Math.floor(W * 0.55));
    const rx = clamp(Math.round(avgR + clamp(slopeR, -0.35, 0.35) * (y - yRefR)), Math.floor(W * 0.45), xMaxScan);
    if (rx - lx >= W * 0.25) {
      for (let x = lx; x <= rx; x++) fg[y * W + x] = 1;
    }
  }

  const comps = collectComponentsFromMask(fg, null, W, H, N * 0.14, N * 0.72);
  if (comps.length === 0) return null;
  comps.sort((a, b) => b.pix.length - a.pix.length);
  const top = comps[0];
  const isRectStand = /portrait|curved|symmetrical|Acrylic Photo Stand$/i.test(title);
  const knownShape = resolveKnownShapeForMockup(title, 'photo-stands');
  const box = measureSlotFromPixels(top.pix, W, H, top.mask, isRectStand);
  if (knownShape && knownShape !== 'custom-svg') {
    return { ...box, rotation: 0, shape: knownShape, svgMaskPath: undefined };
  }
  if (box.fillRatio >= 0.65) {
    return { ...box, rotation: 0, shape: 'rounded', svgMaskPath: undefined };
  }
  return box;
}

function detectLuggageTagCV(maps: ImageMaps, W: number, H: number): DetectedBox | null {
  const N = W * H;
  // Locate pitch-black acrylic bottom text banner ("The Luggage is property of ...")
  const darkRaw = new Uint8Array(N);
  for (let y = Math.floor(H * 0.50); y < Math.floor(H * 0.79); y++) {
    for (let x = Math.floor(W * 0.30); x < Math.floor(W * 0.72); x++) {
      const i = y * W + x;
      if (maps.lum[i] < 32 && maps.sat[i] <= 18) darkRaw[i] = 1;
    }
  }
  // Vertical close bridges white script text inside banner; 2px horizontal erode snaps suitcase seams
  const closed = new Uint8Array(N);
  for (let y = Math.floor(H * 0.50); y < Math.floor(H * 0.79); y++) {
    for (let x = Math.floor(W * 0.30); x < Math.floor(W * 0.72); x++) {
      let anyAbove = false;
      let anyBelow = false;
      for (let dy = 0; dy <= 6; dy++) {
        if (y - dy >= 0 && darkRaw[(y - dy) * W + x]) anyAbove = true;
        if (y + dy < H && darkRaw[(y + dy) * W + x]) anyBelow = true;
      }
      if (darkRaw[y * W + x] || (anyAbove && anyBelow)) closed[y * W + x] = 1;
    }
  }
  const cleanDark = new Uint8Array(N);
  for (let y = Math.floor(H * 0.51); y < Math.floor(H * 0.78); y++) {
    for (let x = Math.floor(W * 0.32); x < Math.floor(W * 0.70); x++) {
      const i = y * W + x;
      if (closed[i] && closed[i - 1] && closed[i + 1] && closed[i - 2] && closed[i + 2]) {
        cleanDark[i] = 1;
      }
    }
  }

  const comps = collectComponentsFromMask(cleanDark, null, W, H, N * 0.008, N * 0.09);
  let bestBand: DetectedBox | null = null;
  let bestArea = 0;
  for (const c of comps) {
    const b = measureSlotFromPixels(c.pix, W, H, c.mask, true);
    if (b.width < 0.13 || b.width > 0.34 || b.height < 0.05 || b.height > 0.20) continue;
    const area = b.width * b.height;
    if (area > bestArea) {
      bestArea = area;
      bestBand = b;
    }
  }
  if (!bestBand) return null;

  const cxBand = bestBand.x + bestBand.width / 2;
  const photoW = Number(clamp(bestBand.width * 0.96, 0.16, 0.32).toFixed(3));
  const photoH = Number(clamp(photoW * 1.48, 0.24, 0.38).toFixed(3));
  const rad = ((bestBand.rotation || 0) * Math.PI) / 180;
  const distCenters = (bestBand.height + photoH) * 0.5 + 0.01;
  const cxPhoto = cxBand + Math.sin(rad) * distCenters;
  const cyPhoto = bestBand.y + bestBand.height / 2 - Math.cos(rad) * distCenters;

  return {
    x: Number(clamp(cxPhoto - photoW / 2, 0.05, 0.85).toFixed(3)),
    y: Number(clamp(cyPhoto - photoH / 2, 0.05, 0.85).toFixed(3)),
    width: photoW,
    height: photoH,
    rotation: bestBand.rotation || 0,
    shape: 'rounded',
    fillRatio: 0.92,
  };
}

function detectSealedWindowCV(maps: ImageMaps, bgMask: Uint8Array, W: number, H: number): DetectedBox | null {
  const N = W * H;
  // Seed flat painted card body right inside the outer card rim (ignoring outer acrylic bevel highlight), stopping at crisp inner photo ring
  const outerPaint = new Uint8Array(bgMask);
  const q = new Int32Array(N);
  let hd = 0;
  let tl = 0;
  for (let y = 8; y < H - 8; y++) {
    for (let x = 8; x < W - 8; x++) {
      const i = y * W + x;
      if (outerPaint[i] || maps.div[i] > 3 || maps.edge[i] >= 7) continue;
      // Seed flat surface near the outer border of the card
      const nearBg =
        bgMask[i - 8] || bgMask[i + 8] || bgMask[i - 8 * W] || bgMask[i + 8 * W] ||
        bgMask[i - 5] || bgMask[i + 5] || bgMask[i - 5 * W] || bgMask[i + 5 * W];
      if (nearBg) {
        outerPaint[i] = 1;
        q[tl++] = i;
      }
    }
  }
  while (hd < tl) {
    const c = q[hd++];
    const cx = c % W;
    const cy = (c / W) | 0;
    const nbs = [cx > 0 ? c - 1 : -1, cx < W - 1 ? c + 1 : -1, cy > 0 ? c - W : -1, cy < H - 1 ? c + W : -1];
    for (const nb of nbs) {
      if (nb >= 0 && !outerPaint[nb] && maps.edge[nb] < 10.5 && maps.div[nb] <= 5) {
        outerPaint[nb] = 1;
        q[tl++] = nb;
      }
    }
  }
  const interior = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (!outerPaint[i]) interior[i] = 1;
  }
  const comps = collectComponentsFromMask(interior, null, W, H, N * 0.035, N * 0.40);
  let best: DetectedBox | null = null;
  let bestScore = 0;
  for (const c of comps) {
    const b = measureSlotFromPixels(c.pix, W, H, c.mask, true);
    if (b.width < 0.22 || b.height < 0.11 || b.width > 0.65 || b.height > 0.55) continue;
    const sc = b.fillRatio * (b.width * b.height);
    if (sc > bestScore) {
      bestScore = sc;
      best = b;
    }
  }
  return best;
}

export interface AnalyzedMockupResult {
  strategy: string;
  confidence: 'high' | 'medium' | 'low';
  needsManualReview: boolean;
  slots: NormalizedSlot[];
  template: UniversalTemplate;
}

function escapeXmlAttr(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildSvgHoleNodes(w: number, h: number, slots: NormalizedSlot[], padPx = 0): string {
  const nodes: string[] = [];
  for (const slot of slots) {
    if ((slot.side || 'front') === 'back') continue;
    if (Array.isArray(slot.perspectiveQuad) && slot.perspectiveQuad.length === 8) {
      const q = slot.perspectiveQuad;
      const pts: Array<[number, number]> = [
        [q[0] * w, q[1] * h],
        [q[2] * w, q[3] * h],
        [q[4] * w, q[5] * h],
        [q[6] * w, q[7] * h],
      ];
      if (padPx !== 0) {
        const cx = (pts[0][0] + pts[1][0] + pts[2][0] + pts[3][0]) / 4;
        const cy = (pts[0][1] + pts[1][1] + pts[2][1] + pts[3][1]) / 4;
        const scale = 1 + (padPx * 2) / Math.max(20, Math.hypot(pts[1][0] - pts[0][0], pts[3][1] - pts[0][1]));
        for (const pt of pts) {
          pt[0] = cx + (pt[0] - cx) * scale;
          pt[1] = cy + (pt[1] - cy) * scale;
        }
      }
      nodes.push(`<polygon points="${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}" fill="#ffffff"/>`);
      continue;
    }
    const baseW = Math.max(0.02, slot.width || 0.3) * w;
    const baseH = Math.max(0.02, slot.height || 0.3) * h;
    const sw = Math.max(8, baseW + padPx * 2);
    const sh = Math.max(8, baseH + padPx * 2);
    const sx = (slot.x || 0) * w - padPx;
    const sy = (slot.y || 0) * h - padPx;
    const cx = sx + sw / 2;
    const cy = sy + sh / 2;
    const rot = Number(slot.rotation) || 0;
    const svgPath = getShapeSvgPath(slot.shape, slot.svgMaskPath);
    const rotAttr = Math.abs(rot) > 0.1 ? ` transform="rotate(${rot.toFixed(2)} ${cx.toFixed(2)} ${cy.toFixed(2)})"` : '';
    nodes.push(
      `<g${rotAttr}><svg x="${sx.toFixed(2)}" y="${sy.toFixed(2)}" width="${sw.toFixed(2)}" height="${sh.toFixed(2)}" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${escapeXmlAttr(svgPath)}" fill="#ffffff"/></svg></g>`
    );
  }
  return nodes.join('');
}

async function buildCleanMagnetMockupDataUrl(origBuf: Buffer, slots: NormalizedSlot[]): Promise<string | undefined> {
  try {
    const frontSlots = slots.filter((s) => (s.side || 'front') !== 'back');
    if (frontSlots.length === 0) return undefined;
    const S = 640;
    const { data } = await sharp(origBuf).rotate().resize(S, S, { fit: 'fill' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const basePng = await sharp(origBuf).rotate().resize(S, S, { fit: 'fill' }).ensureAlpha().png().toBuffer();

    const maskSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}">${buildSvgHoleNodes(S, S, frontSlots, 3)}</svg>`;
    const wipeMask = await sharp(Buffer.from(maskSvg)).resize(S, S, { fit: 'fill' }).ensureAlpha().blur(1.2).png().toBuffer();
    const punched = await sharp(basePng).composite([{ input: wipeMask, blend: 'dest-out' }]).png().toBuffer();

    const rs: number[] = [];
    const gs: number[] = [];
    const bs: number[] = [];
    for (const [rx, ry] of [[0.2, 0.2], [0.8, 0.2], [0.2, 0.72], [0.8, 0.72]]) {
      const k = (Math.round(ry * S) * S + Math.round(rx * S)) * 4;
      if (Math.max(data[k], data[k + 1], data[k + 2]) - Math.min(data[k], data[k + 1], data[k + 2]) < 16) {
        rs.push(data[k]);
        gs.push(data[k + 1]);
        bs.push(data[k + 2]);
      }
    }
    const avgR = rs.length ? Math.round(rs.reduce((a, b) => a + b, 0) / rs.length) : 196;
    const avgG = gs.length ? Math.round(gs.reduce((a, b) => a + b, 0) / gs.length) : 200;
    const avgB = bs.length ? Math.round(bs.reduce((a, b) => a + b, 0) / bs.length) : 206;

    const shadowSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}"><g transform="translate(2 4)">${buildSvgHoleNodes(S, S, frontSlots, 0).replace(/fill="#ffffff"/g, 'fill="rgba(15,23,42,0.26)"')}</g></svg>`;
    const shadowBuf = await sharp(Buffer.from(shadowSvg)).resize(S, S, { fit: 'fill' }).blur(4).png().toBuffer();

    const cleanWebp = await sharp({ create: { width: S, height: S, channels: 4, background: { r: avgR, g: avgG, b: avgB, alpha: 1 } } })
      .composite([{ input: shadowBuf, left: 0, top: 0 }, { input: punched, left: 0, top: 0 }])
      .webp({ quality: 84 })
      .toBuffer();

    if (cleanWebp.length > 520 * 1024) return undefined;
    return `data:image/webp;base64,${cleanWebp.toString('base64')}`;
  } catch {
    return undefined;
  }
}

async function buildCutoutDecorationDataUrl(
  origBuf: Buffer,
  origW: number,
  origH: number,
  slots: NormalizedSlot[]
): Promise<string | undefined> {
  try {
    const frontSlots = slots.filter((s) => (s.side || 'front') !== 'back');
    if (frontSlots.length === 0) return undefined;

    for (const maxEdge of [720, 580, 460]) {
      const scale = Math.min(1, maxEdge / Math.max(origW, origH, 1));
      const outW = Math.max(120, Math.round(origW * scale));
      const outH = Math.max(120, Math.round(origH * scale));
      const basePng = await sharp(origBuf).rotate().resize(outW, outH, { fit: 'fill' }).ensureAlpha().png().toBuffer();
      const maskSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${outW}" height="${outH}" viewBox="0 0 ${outW} ${outH}">${buildSvgHoleNodes(outW, outH, frontSlots, 0)}</svg>`;
      const maskBuf = await sharp(Buffer.from(maskSvg)).resize(outW, outH, { fit: 'fill' }).ensureAlpha().blur(1.1).png().toBuffer();
      const cutout = await sharp(basePng).composite([{ input: maskBuf, blend: 'dest-out' }]).webp({ quality: 84, alphaQuality: 94 }).toBuffer();
      if (cutout.length <= 500 * 1024 || maxEdge === 460) {
        return `data:image/webp;base64,${cutout.toString('base64')}`;
      }
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export async function analyzeMockupBuffer(options: {
  buffer: Buffer;
  productId: string;
  title: string;
  category: string;
  imageUrl: string;
  autoGenerateAssets?: boolean;
}): Promise<AnalyzedMockupResult> {
  const { buffer, productId, title, category, imageUrl, autoGenerateAssets = false } = options;
  const inferred = inferCapabilitiesAndTemplate({
    id: productId,
    title,
    category,
    image: imageUrl,
  });

  // Skip image modification for non-photo text nameplates & dial clocks
  const isClock = isClockItem(category, title);
  const isShapedClock = isClock && /shaped-|new year clock/i.test(`${imageUrl} ${title}`);
  if (!inferred.capabilities.supportsPhotos || (isClock && !isShapedClock)) {
    return {
      strategy: isClock ? 'studio-clock' : 'text-only',
      confidence: 'high',
      needsManualReview: false,
      slots: inferred.slots,
      template: inferred,
    };
  }

  if (!buffer || buffer.length === 0) {
    if (isFlatFrameCategory(category, title)) {
      return {
        strategy: 'studio-frame-grid',
        confidence: 'high',
        needsManualReview: false,
        slots: inferred.slots,
        template: inferred,
      };
    }
    return {
      strategy: 'metadata-fallback',
      confidence: 'low',
      needsManualReview: true,
      slots: inferred.slots,
      template: inferred,
    };
  }

  const origMeta = await sharp(buffer).metadata().catch(() => ({ width: undefined, height: undefined }));
  const { data, info } = await sharp(buffer)
    .resize(ANALYSIS_SIZE, ANALYSIS_SIZE, { fit: 'fill' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const W = info.width;
  const H = info.height;
  const N = W * H;
  const rgba = data as unknown as Uint8Array;
  const maps = computeImageMaps(rgba, W, H);
  const { bg: bgMask, isStudio } = findStudioBackdrop(rgba, maps.edge, W, H);
  let bgArea = 0;
  for (let i = 0; i < N; i++) bgArea += bgMask[i];

  let detectedBoxes: DetectedBox[] = [];
  let strategy = 'fallback';
  let confidence: 'high' | 'medium' | 'low' = 'low';

  // Strategy 1: Brushed Stainless Steel Fridge Magnets (supports 1..4 isolated magnets)
  if (category.toLowerCase() === 'fridge-magnets' || /magnet/i.test(title)) {
    const magnetBoxes = detectFridgeMagnetsCV(rgba, maps, W, H, title);
    if (magnetBoxes.length > 0) {
      detectedBoxes = magnetBoxes;
      strategy = 'cv-fridge-magnet';
      confidence = 'high';
    }
  }

  // Strategy 1B: Tabletop Acrylic Keychains (exclude marble desk & silver ring)
  if (detectedBoxes.length === 0 && (category.toLowerCase() === 'keychains' || /keychain/i.test(title))) {
    const kc = detectKeychainCharmCV(maps, W, H, title);
    if (kc) {
      detectedBoxes = [kc];
      strategy = 'cv-keychain';
      confidence = 'high';
    }
  }

  // Strategy 1C: Acrylic Photo Stands on blurred room + wooden desk
  if (detectedBoxes.length === 0 && (category.toLowerCase() === 'photo-stands' || /photo stand/i.test(title))) {
    const ps = detectPhotoStandCV(rgba, maps, W, H, title);
    if (ps) {
      detectedBoxes = [ps];
      strategy = 'cv-photo-stand';
      confidence = 'high';
    }
  }

  // Strategy 1D: Hanging Luggage Tags above solid black name band
  if (detectedBoxes.length === 0 && (category.toLowerCase() === 'travel-accessory' || /luggage tag/i.test(title))) {
    const lt = detectLuggageTagCV(maps, W, H);
    if (lt) {
      detectedBoxes = [lt];
      strategy = 'cv-luggage-tag';
      confidence = 'high';
    }
  }

  // Strategy 2: Neutral Gray "Upload Your Photo" Placeholder Windows (STRICTLY studio mockups only!)
  if (detectedBoxes.length === 0 && isStudio && bgArea / N >= 0.25) {
    const phSeed = new Uint8Array(N);
    for (let y = 3; y < H - 3; y++) {
      for (let x = 3; x < W - 3; x++) {
        const idx = y * W + x;
        if (
          !bgMask[idx] &&
          maps.sat[idx] <= 10 &&
          maps.lum[idx] >= 216 &&
          maps.lum[idx] <= 246 &&
          maps.edge[idx] < 9.5
        ) {
          phSeed[idx] = 1;
        }
      }
    }
    const phLab = new Int32Array(N);
    const phQ = new Int32Array(N);
    let pLbl = 0;
    const phSlots: DetectedBox[] = [];
    for (let y = 4; y < H - 4; y++) {
      for (let x = 4; x < W - 4; x++) {
        const s = y * W + x;
        if (!phSeed[s] || phLab[s]) continue;
        pLbl++;
        let hd = 0;
        let tl = 0;
        phQ[tl++] = s;
        phLab[s] = pLbl;
        const pix: number[] = [];
        while (hd < tl) {
          const c = phQ[hd++];
          pix.push(c);
          const cx = c % W;
          const cy = (c / W) | 0;
          const nbs = [
            cx > 1 ? c - 1 : -1,
            cx < W - 2 ? c + 1 : -1,
            cy > 1 ? c - W : -1,
            cy < H - 2 ? c + W : -1,
          ];
          for (const nb of nbs) {
            if (
              nb >= 0 &&
              !phLab[nb] &&
              !bgMask[nb] &&
              maps.sat[nb] <= 10 &&
              maps.lum[nb] >= 205 &&
              maps.lum[nb] <= 247 &&
              maps.edge[nb] < 10.5
            ) {
              phLab[nb] = pLbl;
              phQ[tl++] = nb;
            }
          }
        }
        const minGrayPix =
          category.toLowerCase() === 'acrylic-photos' || category.toLowerCase() === 'photo-frame'
            ? N * 0.004
            : N * 0.024;
        if (pix.length > minGrayPix && pix.length < N * 0.72) {
          const initM = new Uint8Array(N);
          for (const p of pix) initM[p] = 1;
          const rawM = fillMaskHoles(initM, W, H);
          const solidPix: number[] = [];
          for (let i = 0; i < N; i++) {
            if (rawM[i]) solidPix.push(i);
          }
          if (solidPix.length > minGrayPix && solidPix.length < N * 0.72) {
            const slot = measureSlotFromPixels(solidPix, W, H, rawM, true);
            const isGridCollageTitle =
              /\b(grid|collage|masonry|corner star|mosaic|split|panorama|hero|side star|story|valentine|love 4|couple \d)\b/i.test(
                title
              ) &&
              !/\b(butterfly|heart|leaf|cloud|circle collage|round collage|hexa|balloon|bean|egg|moon|wreath|mom|dad)\b/i.test(
                title
              );
            const cleanSlot: DetectedBox =
              isGridCollageTitle && slot.fillRatio >= 0.48
                ? {
                    ...slot,
                    shape: /rounded|love 4/i.test(title) ? 'rounded' : 'rect',
                    rotation: 0,
                    svgMaskPath: undefined,
                  }
                : slot;
            if (
              cleanSlot.fillRatio >= 0.48 &&
              cleanSlot.width >= 0.05 &&
              cleanSlot.height >= 0.05 &&
              !(bgArea / N > 0.78 && phSlots.length === 0 && cleanSlot.width < 0.14 && !isGridCollageTitle)
            ) {
              phSlots.push(cleanSlot);
            }
          }
        }
      }
    }
    if (phSlots.length > 0) {
      // If a multi-slot grid is mostly clean rectangles/rounded cells, never leave 1-2 glare-broken cells as jagged custom-svg blobs
      const rectCount = phSlots.filter((s) => s.shape === 'rect' || s.shape === 'rounded' || s.shape === 'square').length;
      const isCollageRectGrid =
        phSlots.length >= 2 &&
        (rectCount >= Math.ceil(phSlots.length * 0.5) ||
          /\b(grid|collage|masonry|corner star|mosaic|split|panorama|hero|side star|story)\b/i.test(title));

      if (isCollageRectGrid) {
        const defaultCellShape: TemplateShapeType = phSlots.some((s) => s.shape === 'rounded') ? 'rounded' : 'rect';
        for (let idx = 0; idx < phSlots.length; idx++) {
          const cur = phSlots[idx];
          if (cur.shape === 'custom-svg' || cur.shape === 'diamond' || cur.shape === 'pentagon' || cur.shape === 'octagon') {
            cur.shape = defaultCellShape;
            cur.rotation = 0;
            cur.svgMaskPath = undefined;
          }
        }

        // Compute non-background card bounds so wall-expansion stops cleanly at outer frame border
        let cardX1 = W - 2;
        let cardY1 = H - 2;
        let cardX2 = 1;
        let cardY2 = 1;
        for (let y = 2; y < H - 2; y++) {
          for (let x = 2; x < W - 2; x++) {
            const idx = y * W + x;
            if (!bgMask[idx] && (maps.lum[idx] < 244 || maps.sat[idx] >= 12)) {
              if (x < cardX1) cardX1 = x;
              if (x > cardX2) cardX2 = x;
              if (y < cardY1) cardY1 = y;
              if (y > cardY2) cardY2 = y;
            }
          }
        }

        // Step 1: Expand each fragment outward across white glare & placeholder text,
        // stopping strictly at dark/colored divider walls, studio backdrop, or any other cell separated by a border.
        const rowIsDivider = (y: number, spanX1: number, spanX2: number) => {
          let wallCnt = 0;
          let bgHits = 0;
          let tot = 0;
          const xLo = clamp(spanX1, 2, W - 3);
          const xHi = clamp(spanX2, xLo + 4, W - 2);
          for (let x = xLo; x <= xHi; x += 2) {
            const idx = y * W + x;
            tot++;
            if (bgMask[idx]) bgHits++;
            if (bgMask[idx] || maps.lum[idx] < 155 || maps.sat[idx] >= 20) wallCnt++;
          }
          return tot === 0 || bgHits / tot >= 0.35 || wallCnt / tot >= 0.42;
        };

        const colIsDivider = (x: number, spanY1: number, spanY2: number) => {
          let wallCnt = 0;
          let bgHits = 0;
          let tot = 0;
          const yLo = clamp(spanY1, 2, H - 3);
          const yHi = clamp(spanY2, yLo + 4, H - 2);
          for (let y = yLo; y <= yHi; y += 2) {
            const idx = y * W + x;
            tot++;
            if (bgMask[idx]) bgHits++;
            if (bgMask[idx] || maps.lum[idx] < 155 || maps.sat[idx] >= 20) wallCnt++;
          }
          return tot === 0 || bgHits / tot >= 0.35 || wallCnt / tot >= 0.42;
        };

        const origBoxes = phSlots.map((s) => ({
          x1: Math.round(s.x * W),
          y1: Math.round(s.y * H),
          x2: Math.round((s.x + s.width) * W),
          y2: Math.round((s.y + s.height) * H),
        }));

        for (let idx = 0; idx < phSlots.length; idx++) {
          const cur = phSlots[idx];
          const ob = origBoxes[idx];
          let x1 = clamp(ob.x1, cardX1, cardX2);
          let y1 = clamp(ob.y1, cardY1, cardY2);
          let x2 = clamp(ob.x2, x1 + 4, cardX2);
          let y2 = clamp(ob.y2, y1 + 4, cardY2);

          // Hard directional limits from neighbor cells ONLY when separated by a dark divider wall
          const hasWallY = (gapStart: number, gapEnd: number, spanX1: number, spanX2: number) => {
            if (gapEnd < gapStart) return false;
            const gx1 = clamp(spanX1 + 2, 2, W - 4);
            const gx2 = clamp(spanX2 - 2, gx1 + 3, W - 2);
            for (let y = clamp(gapStart, 2, H - 3); y <= clamp(gapEnd, 2, H - 3); y++) {
              if (rowIsDivider(y, gx1, gx2)) return true;
            }
            return false;
          };
          const hasWallX = (gapStart: number, gapEnd: number, spanY1: number, spanY2: number) => {
            if (gapEnd < gapStart) return false;
            const gy1 = clamp(spanY1 + 2, 2, H - 4);
            const gy2 = clamp(spanY2 - 2, gy1 + 3, H - 2);
            for (let x = clamp(gapStart, 2, W - 3); x <= clamp(gapEnd, 2, W - 3); x++) {
              if (colIsDivider(x, gy1, gy2)) return true;
            }
            return false;
          };

          let minAllowedX = cardX1;
          let maxAllowedX = cardX2;
          let minAllowedY = cardY1;
          let maxAllowedY = cardY2;
          for (let j = 0; j < origBoxes.length; j++) {
            if (j === idx) continue;
            const nb = origBoxes[j];
            const overlapY = Math.min(ob.y2, nb.y2) - Math.max(ob.y1, nb.y1);
            const overlapX = Math.min(ob.x2, nb.x2) - Math.max(ob.x1, nb.x1);
            if (overlapY >= 4) {
              const sY1 = Math.max(ob.y1, nb.y1);
              const sY2 = Math.min(ob.y2, nb.y2);
              if (nb.x2 <= ob.x1 + 2 && hasWallX(nb.x2, ob.x1, sY1, sY2)) {
                minAllowedX = Math.max(minAllowedX, nb.x2 + 1);
              }
              if (nb.x1 >= ob.x2 - 2 && hasWallX(ob.x2, nb.x1, sY1, sY2)) {
                maxAllowedX = Math.min(maxAllowedX, nb.x1 - 1);
              }
            }
            if (overlapX >= 4) {
              const sX1 = Math.max(ob.x1, nb.x1);
              const sX2 = Math.min(ob.x2, nb.x2);
              if (nb.y2 <= ob.y1 + 2 && hasWallY(nb.y2, ob.y1, sX1, sX2)) {
                minAllowedY = Math.max(minAllowedY, nb.y2 + 1);
              }
              if (nb.y1 >= ob.y2 - 2 && hasWallY(ob.y2, nb.y1, sX1, sX2)) {
                maxAllowedY = Math.min(maxAllowedY, nb.y1 - 1);
              }
            }
          }

          const padX = Math.max(3, Math.round((x2 - x1) * 0.18));
          while (y1 > minAllowedY && !rowIsDivider(y1 - 1, x1 + padX, x2 - padX)) y1--;
          while (y2 < maxAllowedY && !rowIsDivider(y2 + 1, x1 + padX, x2 - padX)) y2++;

          const newPadY = Math.max(3, Math.round((y2 - y1) * 0.15));
          while (x1 > minAllowedX && !colIsDivider(x1 - 1, y1 + newPadY, y2 - newPadY)) x1--;
          while (x2 < maxAllowedX && !colIsDivider(x2 + 1, y1 + newPadY, y2 - newPadY)) x2++;

          cur.x = Number((x1 / W).toFixed(3));
          cur.y = Number((y1 / H).toFixed(3));
          cur.width = Number(((x2 - x1 + 1) / W).toFixed(3));
          cur.height = Number(((y2 - y1 + 1) / H).toFixed(3));
        }

        const dedupeOverlapSlots = (list: DetectedBox[]) => {
          const out: DetectedBox[] = [];
          const sorted = list.slice().sort((a, b) => b.width * b.height - a.width * a.height);
          for (const candidate of sorted) {
            const dup = out.find((kept) => {
              const ix = Math.max(0, Math.min(kept.x + kept.width, candidate.x + candidate.width) - Math.max(kept.x, candidate.x));
              const iy = Math.max(0, Math.min(kept.y + kept.height, candidate.y + candidate.height) - Math.max(kept.y, candidate.y));
              const inter = ix * iy;
              const minA = Math.max(0.0001, Math.min(kept.width * kept.height, candidate.width * candidate.height));
              return inter / minA >= 0.45;
            });
            if (!dup) out.push(candidate);
          }
          list.length = 0;
          list.push(...out);
        };

        // Step 2: Merge duplicate/overlapping fragments
        dedupeOverlapSlots(phSlots);

        // Step 3: Fine-align smaller cells along matching rows & columns (never shrink taller Hero cells!)
        for (let idx = 0; idx < phSlots.length; idx++) {
          const cur = phSlots[idx];
          const cy = cur.y + cur.height / 2;
          const rowPeers = phSlots.filter(
            (other, j) =>
              j !== idx &&
              Math.abs(other.y + other.height / 2 - cy) <= 0.05 &&
              other.height <= cur.height * 1.35 &&
              cur.height <= other.height * 1.35
          );
          if (rowPeers.length > 0) {
            const medY = rowPeers.map((r) => r.y).sort((a, b) => a - b)[Math.floor(rowPeers.length / 2)];
            const medH = rowPeers.map((r) => r.height).sort((a, b) => a - b)[Math.floor(rowPeers.length / 2)];
            if (cur.height < medH * 0.85) {
              cur.y = Number(medY.toFixed(3));
              cur.height = Number(medH.toFixed(3));
            }
          }

          const curRight = cur.x + cur.width;
          const colPeers = phSlots.filter((other, j) => {
            if (j === idx || Math.abs(other.y + other.height / 2 - cy) <= 0.06) return false;
            const oRight = other.x + other.width;
            const overlapX = Math.min(curRight, oRight) - Math.max(cur.x, other.x);
            return overlapX >= Math.min(cur.width, other.width) * 0.45;
          });
          if (colPeers.length > 0) {
            const validPeers = colPeers
              .filter(
                (peer) =>
                  cur.width < peer.width * 0.85 &&
                  peer.x <= curRight &&
                  peer.x + peer.width >= cur.x - 0.02 &&
                  !rowPeers.some(
                    (r) => peer.x < r.x + r.width + 0.008 && peer.x + peer.width + 0.008 > r.x
                  )
              )
              .sort((a, b) => b.width - a.width);
            const bestPeer = validPeers[0];
            if (bestPeer) {
              cur.x = Number(bestPeer.x.toFixed(3));
              cur.width = Number(bestPeer.width.toFixed(3));
            }
          }
        }
        dedupeOverlapSlots(phSlots);

        // Step 4: Recover any grid cell washed out by pure-white reflection where >=2 row peers & >=2 col peers intersect
        const rowBands: Array<{ y: number; h: number; members: DetectedBox[] }> = [];
        for (const s of phSlots) {
          const cyS = s.y + s.height / 2;
          const b = rowBands.find(
            (rb) => Math.abs(rb.y + rb.h / 2 - cyS) <= 0.045 && Math.abs(rb.h - s.height) <= 0.05
          );
          if (b) {
            b.members.push(s);
          } else {
            rowBands.push({ y: s.y, h: s.height, members: [s] });
          }
        }
        const colBands: Array<{ x: number; w: number; members: DetectedBox[] }> = [];
        for (const s of phSlots) {
          const cxS = s.x + s.width / 2;
          const b = colBands.find(
            (cb) => Math.abs(cb.x + cb.w / 2 - cxS) <= 0.045 && Math.abs(cb.w - s.width) <= 0.05
          );
          if (b) {
            b.members.push(s);
          } else {
            colBands.push({ x: s.x, w: s.width, members: [s] });
          }
        }

        const holeCandidates: DetectedBox[] = [];
        for (const rb of rowBands) {
          if (rb.members.length < 2) continue;
          const yR = rb.members.map((m) => m.y).sort((a, b) => a - b)[Math.floor(rb.members.length / 2)];
          const hR = rb.members.map((m) => m.height).sort((a, b) => a - b)[Math.floor(rb.members.length / 2)];
          for (const cb of colBands) {
            if (cb.members.length < 2) continue;
            const xC = cb.members.map((m) => m.x).sort((a, b) => a - b)[Math.floor(cb.members.length / 2)];
            const wC = cb.members.map((m) => m.width).sort((a, b) => a - b)[Math.floor(cb.members.length / 2)];

            const overlapsAny = [...phSlots, ...holeCandidates].some((ex) => {
              const ix = Math.max(0, Math.min(ex.x + ex.width, xC + wC) - Math.max(ex.x, xC));
              const iy = Math.max(0, Math.min(ex.y + ex.height, yR + hR) - Math.max(ex.y, yR));
              return ix * iy > 0.0005;
            });
            if (overlapsAny) continue;

            // Verify candidate intersection lies inside frame matte with high neutral placeholder brightness
            const px1 = clamp(Math.round((xC + wC * 0.15) * W), 2, W - 3);
            const px2 = clamp(Math.round((xC + wC * 0.85) * W), px1 + 2, W - 2);
            const py1 = clamp(Math.round((yR + hR * 0.15) * H), 2, H - 3);
            const py2 = clamp(Math.round((yR + hR * 0.85) * H), py1 + 2, H - 2);
            let lumSum = 0;
            let bgCnt = 0;
            let satCnt = 0;
            let ptTot = 0;
            for (let py = py1; py <= py2; py += 2) {
              for (let px = px1; px <= px2; px += 2) {
                const idx = py * W + px;
                ptTot++;
                if (bgMask[idx]) bgCnt++;
                if (maps.sat[idx] > 28) satCnt++;
                lumSum += maps.lum[idx];
              }
            }
            if (ptTot > 0 && bgCnt / ptTot < 0.2 && satCnt / ptTot < 0.2 && lumSum / ptTot >= 175) {
              holeCandidates.push({
                x: Number(xC.toFixed(3)),
                y: Number(yR.toFixed(3)),
                width: Number(wC.toFixed(3)),
                height: Number(hR.toFixed(3)),
                rotation: 0,
                shape: defaultCellShape,
                fillRatio: 0.95,
              });
            }
          }
        }
        phSlots.push(...holeCandidates);
      }

      phSlots.sort((a, b) => {
        const rd = Math.round(a.y * 5) - Math.round(b.y * 5);
        return rd !== 0 ? rd : a.x - b.x;
      });
      detectedBoxes = phSlots;
      strategy = 'cv-placeholder-gray';
      confidence = 'high';
    }
  }

  // Strategy 3: Framed Rect / Concentric Circle Detector for Mockups with Sample Photography
  if (detectedBoxes.length === 0) {
    const isPhotobook =
      category.toLowerCase() === 'photobooks' ||
      /\b(photo\s*album|photo\s*book|mother'?s\s*day|you'?re\s*my\s*dad|first\s*home)\b/i.test(title) ||
      /^HSC-38-/i.test(productId);
    const match = detectFramedRectOrCircle(rgba, maps, bgMask, W, H, isStudio, title, isPhotobook);
    if (match) {
      detectedBoxes = [match];
      strategy = `cv-${match.shape}`;
      confidence = 'medium';
    }
  }

  // Strategy 4: Studio Card Sealed Interior Window (pill / rounded / curved frames like Baby Pram)
  if (detectedBoxes.length === 0 && isStudio && bgArea / N >= 0.30) {
    const sealed = detectSealedWindowCV(maps, bgMask, W, H);
    if (sealed) {
      detectedBoxes = [sealed];
      strategy = 'cv-sealed-window';
      confidence = 'medium';
    }
  }

  // Build updated template preserving backdropMode: 'mockup' so product.image is NEVER replaced by synthetic art!
  const cutoutFallback = detectCutoutShape(title, category);
  const gridExpected = detectPhotoGridCount(title, category);

  const slots: NormalizedSlot[] =
    detectedBoxes.length > 0
      ? detectedBoxes.map((b, idx) => ({
          id: inferred.slots[idx]?.id || `cv-slot-${idx + 1}`,
          side: inferred.slots[idx]?.side || 'front',
          label:
            detectedBoxes.length > 1
              ? `Photo #${idx + 1}`
              : inferred.slots[0]?.label || 'Product Photo',
          x: clamp(b.x, 0.02, 0.92),
          y: clamp(b.y, 0.02, 0.92),
          width: clamp(b.width, 0.08, 0.96),
          height: clamp(b.height, 0.08, 0.96),
          rotation: b.rotation || 0,
          shape: b.shape,
          svgMaskPath: b.svgMaskPath,
          ...(b.perspectiveQuad ? { perspectiveQuad: b.perspectiveQuad } : {}),
          required: idx === 0,
          zIndex: idx + 1,
          faceDetectFit: true,
        }))
      : inferred.slots.map((s) => ({
          ...s,
          shape:
            s.shape === 'rounded' && cutoutFallback !== 'rounded'
              ? (cutoutFallback as TemplateShapeType)
              : s.shape,
        }));

  // Ensure mockups with detected CV slots ALWAYS render cleanly onto product.image!
  const finalBackdropMode =
    isClock && !isShapedClock
      ? 'studio-clock'
      : detectedBoxes.length > 0
      ? 'mockup'
      : isFlatFrameCategory(category, title)
      ? 'studio-frame'
      : 'mockup';

  const maxPhotos = Math.max(slots.length, gridExpected, 1);
  const mockupCanvasW =
    finalBackdropMode === 'mockup' && origMeta.width && origMeta.height
      ? 1000
      : inferred.canvasWidth;
  const mockupCanvasH =
    finalBackdropMode === 'mockup' && origMeta.width && origMeta.height
      ? Math.max(300, Math.round(1000 * (origMeta.height / origMeta.width)))
      : inferred.canvasHeight;
  let generatedMockupUrl = inferred.mockupAssetUrl;
  let generatedDecorationUrl = inferred.decorationAssetUrl;
  let assetNote = '';

  if (autoGenerateAssets && detectedBoxes.length > 0 && buffer.length > 0 && finalBackdropMode === 'mockup') {
    if (strategy === 'cv-fridge-magnet') {
      const cleaned = await buildCleanMagnetMockupDataUrl(buffer, slots);
      if (cleaned) {
        generatedMockupUrl = cleaned;
        generatedDecorationUrl = '';
        assetNote = ' + 1:1 clean interior';
      }
    } else if (strategy === 'cv-keychain' || strategy === 'cv-photo-stand' || strategy === 'cv-luggage-tag' || slots.some((s) => s.shape !== 'rect' && s.shape !== 'square')) {
      const overlay = await buildCutoutDecorationDataUrl(
        buffer,
        origMeta.width || 640,
        origMeta.height || 640,
        slots
      );
      if (overlay) {
        generatedMockupUrl = imageUrl || inferred.mockupAssetUrl;
        generatedDecorationUrl = overlay;
        assetNote = ' + 1:1 cutout overlay';
      }
    }
  }

  const template: UniversalTemplate = {
    ...inferred,
    canvasWidth: mockupCanvasW,
    canvasHeight: mockupCanvasH,
    backdropMode: finalBackdropMode,
    mockupAssetUrl: generatedMockupUrl,
    decorationAssetUrl: generatedDecorationUrl,
    transparentBackground: finalBackdropMode === 'mockup' ? false : inferred.transparentBackground,
    slots,
    capabilities: {
      ...inferred.capabilities,
      customizable: true,
      supportsPhotos: true,
      supportsMultiplePhotos: maxPhotos > 1 || slots.length > 1,
      minPhotos: 1,
      maxPhotos,
    },
    isAutoSuggested: detectedBoxes.length === 0,
    needsManualReview: confidence === 'low',
    notes: `Detected via ${strategy} (${slots.length} slot${slots.length === 1 ? '' : 's'})${assetNote}`,
    updatedAt: Date.now(),
  };

  return {
    strategy,
    confidence,
    needsManualReview: template.needsManualReview ?? false,
    slots,
    template,
  };
}
