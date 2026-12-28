// Alat umum: angka acak berbenih, derau, gerak halus (tween), geometri gabungan.
import * as THREE from 'three';
export const PI = Math.PI, sin = Math.sin, cos = Math.cos;
export const lerp = (a, b, t) => a + (b - a) * t, jepit = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const halus = (a, b, x) => { const t = jepit((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export function acak(s) { return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const has = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export function derau(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(has(i, j), has(i + 1, j), a), lerp(has(i, j + 1), has(i + 1, j + 1), a), b); }
export const fbm = (x, y) => derau(x, y) * .55 + derau(x * 2.1 + 9, y * 2.1 + 4) * .3 + derau(x * 4.3 + 2, y * 4.3 + 7) * .15;

const gerakan = new Set();
export const MUDAH = { io: t => t * t * (3 - 2 * t), o: t => 1 - (1 - t) ** 3, lin: t => t, pantul: t => { const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; } };
export const gerak = (lama, fn, mudah = 'io') => new Promise(ok => gerakan.add({ t: 0, lama, fn, m: MUDAH[mudah], ok }));
export const tunggu = d => gerak(d, () => { });
export function majukan(dt) { for (const g of [...gerakan]) { g.t += dt; const k = Math.min(1, g.t / g.lama); g.fn(g.m(k), k); if (k >= 1) { gerakan.delete(g); g.ok(); } } }

// Gabung geometri [geo, matriks, warna] jadi satu, dengan warna per titik.
export function gabung(daftar) {
  let n = 0, m = 0; const d = daftar.map(([g, mat, w]) => { g = g.clone(); if (mat) g.applyMatrix4(mat); n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; return [g, w]; });
  const p = new Float32Array(n * 3), o = new Float32Array(n * 3), c = new Float32Array(n * 3), u = new Float32Array(n * 2), ix = new Uint32Array(m); let a = 0, b = 0;
  for (const [g, w] of d) {
    const k = g.attributes.position.count; p.set(g.attributes.position.array, a * 3); o.set(g.attributes.normal.array, a * 3); if (g.attributes.uv) u.set(g.attributes.uv.array, a * 2);
    if (g.attributes.color && !w) c.set(g.attributes.color.array, a * 3); else { const q = new THREE.Color(w ?? '#fff'); for (let i = 0; i < k; i++) c.set([q.r, q.g, q.b], (a + i) * 3); }
    if (g.index) for (let i = 0; i < g.index.count; i++) ix[b++] = g.index.array[i] + a; else for (let i = 0; i < k; i++) ix[b++] = i + a; a += k;
  }
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(p, 3)); h.setAttribute('normal', new THREE.BufferAttribute(o, 3)); h.setAttribute('color', new THREE.BufferAttribute(c, 3)); h.setAttribute('uv', new THREE.BufferAttribute(u, 2)); h.setIndex(new THREE.BufferAttribute(ix, 1)); return h;
}
const _e = new THREE.Euler(), _q = new THREE.Quaternion();
export const mat = (x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)).clone(), new THREE.Vector3(sx, sy, sz));
export function kanvas(w, h, gambar, ulang) { const c = document.createElement('canvas'); c.width = w; c.height = h; gambar(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (ulang) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
