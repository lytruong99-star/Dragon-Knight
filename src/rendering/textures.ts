import * as THREE from 'three';

/** Texture sinh thủ tục bằng canvas — sáng tác của dự án, không dùng ảnh bên ngoài. */
const cache = new Map<string, THREE.Texture>();

function hash(x: number, y: number, s: number) {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function valueNoise(x: number, y: number, seed: number, period: number) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const w = (a: number) => ((a % period) + period) % period;
  const a = hash(w(xi), w(yi), seed), b = hash(w(xi + 1), w(yi), seed), c = hash(w(xi), w(yi + 1), seed), d = hash(w(xi + 1), w(yi + 1), seed);
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm(x: number, y: number, seed = 1, period = 8, oct = 4) {
  let s = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) {
    s += valueNoise(x * f, y * f, seed + i, period * f) * amp;
    amp *= 0.5;
    f *= 2;
  }
  return s;
}

function canvasTex(key: string, size: number, draw: (ctx: CanvasRenderingContext2D, img: ImageData) => void, repeat = true): THREE.Texture {
  const c = cache.get(key);
  if (c) return c;
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  draw(ctx, img);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  cache.set(key, t);
  return t;
}

function noiseFill(img: ImageData, size: number, fn: (n: number, x: number, y: number) => [number, number, number]) {
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const n = fbm((x / size) * 8, (y / size) * 8, 3, 8, 5);
      const [r, g, b] = fn(n, x, y);
      const i = (y * size + x) * 4;
      img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
    }
}

export function grassTexture() {
  return canvasTex('grass', 256, (ctx, img) => {
    noiseFill(img, 256, (n, x, y) => {
      const d = hash(x, y, 9) * 0.12;
      return [70 + n * 60 + d * 80, 140 + n * 70 + d * 60, 60 + n * 30];
    });
    ctx.putImageData(img, 0, 0);
    // Các cọng cỏ nhỏ
    for (let i = 0; i < 900; i++) {
      const x = hash(i, 1, 4) * 256, y = hash(i, 2, 4) * 256;
      ctx.strokeStyle = `rgba(${150 + hash(i, 3, 4) * 60},${200 + hash(i, 5, 4) * 40},${90},0.35)`;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (hash(i, 6, 4) - 0.5) * 3, y - 3 - hash(i, 7, 4) * 4); ctx.stroke();
    }
  });
}

export function dirtTexture() {
  return canvasTex('dirt', 256, (ctx, img) => {
    noiseFill(img, 256, (n, x, y) => {
      const d = hash(x, y, 11) * 18;
      return [150 + n * 50 + d, 118 + n * 40 + d, 80 + n * 25 + d * 0.5];
    });
    ctx.putImageData(img, 0, 0);
    for (let i = 0; i < 120; i++) {
      const x = hash(i, 1, 8) * 256, y = hash(i, 2, 8) * 256, r = 1 + hash(i, 3, 8) * 2.5;
      ctx.fillStyle = `rgba(110,90,70,0.5)`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  });
}

export function cobbleTexture() {
  return canvasTex('cobble', 512, (ctx) => {
    ctx.fillStyle = '#8d8478';
    ctx.fillRect(0, 0, 512, 512);
    const cell = 32;
    for (let gy = 0; gy < 512 / cell; gy++)
      for (let gx = 0; gx < 512 / cell; gx++) {
        const off = gy % 2 ? cell / 2 : 0;
        const x = gx * cell + off + (hash(gx, gy, 2) - 0.5) * 4, y = gy * cell + (hash(gx, gy, 3) - 0.5) * 4;
        const v = 165 + hash(gx, gy, 5) * 45;
        ctx.fillStyle = `rgb(${v},${v - 8},${v - 20})`;
        ctx.beginPath();
        const w = cell - 4, h = cell - 4, r = 7;
        ctx.roundRect(x + 2, y + 2, w, h, r);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.beginPath(); ctx.roundRect(x + 4, y + 3, w - 6, 5, 3); ctx.fill();
        for (const wrap of [-512, 512]) if (x + cell > 512 || x < 0) { ctx.fillStyle = `rgb(${v},${v - 8},${v - 20})`; ctx.beginPath(); ctx.roundRect(x + 2 + wrap, y + 2, w, h, r); ctx.fill(); }
      }
  });
}

export function sandTexture() {
  return canvasTex('sand', 256, (ctx, img) => {
    noiseFill(img, 256, (n, x, y) => {
      const d = hash(x, y, 13) * 20;
      return [214 + n * 30 + d * 0.5, 188 + n * 28 + d * 0.4, 130 + n * 20];
    });
    ctx.putImageData(img, 0, 0);
  });
}

export function stoneTexture() {
  return canvasTex('stone', 256, (ctx, img) => {
    noiseFill(img, 256, (n, x, y) => {
      const d = hash(x, y, 17) * 14;
      const v = 120 + n * 80 + d;
      return [v, v * 0.97, v * 0.92];
    });
    ctx.putImageData(img, 0, 0);
  });
}

/** Chấm tròn mềm cho hạt (particle). */
export function softDotTexture() {
  return canvasTex('dot', 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.6)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }, false);
}

export function sparkTexture() {
  return canvasTex('spark', 64, (ctx) => {
    ctx.translate(32, 32);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(0, -3); ctx.lineTo(30, 0); ctx.lineTo(0, 3); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
  }, false);
}

/** Vòng ma pháp (rune circle) cho cổng dịch chuyển, triệu hồi, nền trận. */
export function runeCircleTexture() {
  return canvasTex('rune', 512, (ctx) => {
    ctx.translate(256, 256);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.shadowColor = 'white';
    ctx.shadowBlur = 8;
    for (const [r, w] of [[240, 6], [222, 2], [160, 3], [146, 1.5], [70, 3]] as const) { ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.lineWidth = 2.5;
    for (let k = 0; k < 2; k++) {
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI * 2 + k * Math.PI / 6; const p = [Math.cos(a) * 160, Math.sin(a) * 160]; i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
      ctx.stroke();
    }
    ctx.font = 'bold 22px serif';
    ctx.fillStyle = 'white';
    const glyphs = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
    for (let i = 0; i < 24; i++) {
      ctx.save(); ctx.rotate((i / 24) * Math.PI * 2); ctx.fillText(glyphs[i], -8, -196); ctx.restore();
    }
  }, false);
}

export function disposeTextures() {
  cache.forEach((t) => t.dispose());
  cache.clear();
}
