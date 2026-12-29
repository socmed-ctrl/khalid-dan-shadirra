// Benda padat: bentuk asli tiap benda dipetakan jadi rentang [bawah, atas] per kotak 10 cm, dihitung saat pemain mendekat.
import { sin, cos } from './alat.js';
import * as THREE from 'three';
const S = .1, PETAK = 4, TUBUH = 1.2, LANGKAH = .36, LEBAR = .27, ARAH = [...Array(12)].map((_, i) => [cos(i * .5236), sin(i * .5236)]);
function petakan(b) { // tembakan tegak lurus ke tiap segitiga, lalu celah yang terlalu sempit untuk badan ditutup
  const { geo, m, x0, z0, nx, nz } = b, P = geo.attributes.position, I = geo.index, n = I ? I.count : P.count, v = new Float32Array(P.count * 3), a = new THREE.Vector3(), kena = new Array(nx * nz); for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i).applyMatrix4(m); v[i * 3] = (a.x - x0) / S; v[i * 3 + 1] = a.y; v[i * 3 + 2] = (a.z - z0) / S; }
  for (let t = 0; t < n; t += 3) {
    const [i, j, k] = [0, 1, 2].map(q => (I ? I.getX(t + q) : t + q) * 3), ax = v[i], az = v[i + 2], bx = v[j] - ax, bz = v[j + 2] - az, cx = v[k] - ax, cz = v[k + 2] - az, d = bx * cz - bz * cx; if (Math.abs(d) < 1e-7) continue; const naik = d < 0;
    const xa = Math.max(0, Math.ceil(Math.min(ax, v[j], v[k]) - .5)), xb = Math.min(nx - 1, Math.floor(Math.max(ax, v[j], v[k]) - .5)), za = Math.max(0, Math.ceil(Math.min(az, v[j + 2], v[k + 2]) - .5)), zb = Math.min(nz - 1, Math.floor(Math.max(az, v[j + 2], v[k + 2]) - .5));
    for (let z = za; z <= zb; z++) for (let x = xa; x <= xb; x++) { const px = x + .5 - ax, pz = z + .5 - az, u = (px * cz - pz * cx) / d, w = (bx * pz - bz * px) / d; if (u < 0 || w < 0 || u + w > 1) continue; (kena[z * nx + x] ||= []).push([v[i + 1] + u * (v[j + 1] - v[i + 1]) + w * (v[k + 1] - v[i + 1]), naik]); }
  }
  b.isi = kena.map(l => { l.sort((p, q) => p[0] - q[0]); if (b.penuh) return [[-1e3, l.at(-1)[0]]]; const r = [[l[0][0], l[0][0]]]; for (let i = 1; i < l.length; i++) { const [y] = l[i]; if (y - l[i - 1][0] > TUBUH + .1 && l[i - 1][1] && !l[i][1]) r.push([y, y]); else r.at(-1)[1] = y; } return r; });
}
export function buatPadat() {
  const peta = new Map(), kunci = (x, z) => Math.floor(x / PETAK) * 4096 + Math.floor(z / PETAK), kotak = new THREE.Box3();
  const semua = []; let giliran = 0; const D = {
    jumlah: 0, semua, hitung: b => petakan(b),
    // dicicil: satu benda per bingkai dihitung sebelum pemain sampai di sana
    siapkan(p) { for (let i = 0; i < 40 && semua.length; i++) { giliran = (giliran + 1) % semua.length; const b = semua[giliran]; if (b.isi) { semua.splice(giliran, 1); continue; } if (Math.abs(b.x0 + b.nx * S / 2 - p.x) < 16 && Math.abs(b.z0 + b.nz * S / 2 - p.z) < 16) return petakan(b); } },
    tambah(geo, m, o = {}) { geo.boundingBox || geo.computeBoundingBox(); kotak.copy(geo.boundingBox).applyMatrix4(m); const x0 = Math.floor(kotak.min.x / S) * S, z0 = Math.floor(kotak.min.z / S) * S, b = { geo, m: m.clone(), x0, z0, nx: Math.ceil((kotak.max.x - x0) / S) + 1, nz: Math.ceil((kotak.max.z - z0) / S) + 1, penuh: o.penuh }; D.jumlah++; semua.push(b); for (let i = Math.floor(kotak.min.x / PETAK); i <= Math.floor(kotak.max.x / PETAK); i++) for (let j = Math.floor(kotak.min.z / PETAK); j <= Math.floor(kotak.max.z / PETAK); j++) { const k = i * 4096 + j; peta.has(k) ? peta.get(k).push(b) : peta.set(k, [b]); } return b; },
    jala(m, o) { m.updateMatrix(); return D.tambah(m.geometry, m.matrix, o); },
    tiap(x, z, f) { const l = peta.get(kunci(x, z)); if (l) for (const b of l) { const i = Math.floor((x - b.x0) / S), j = Math.floor((z - b.z0) / S); if (i < 0 || j < 0 || i >= b.nx || j >= b.nz) continue; if (!b.isi) petakan(b); const r = b.isi[j * b.nx + i]; if (r) for (const q of r) f(q[0], q[1]); } },
    // apakah badan yang kakinya di y menabrak sesuatu di titik ini
    kena(x, z, y) { let k = false; D.tiap(x, z, (a, b) => { if (b > y + LANGKAH && a < y + TUBUH) k = true; }); return k; },
    puncak(x, z, maks) { let h = -1e9; D.tiap(x, z, (a, b) => { if (b <= maks && b > h) h = b; }); return h; },
    // tinggi pijakan: rata-rata beberapa titik di bawah telapak supaya tidak bergetar di permukaan kasar
    lantai(x, z, y, tanah) { const m = y + LANGKAH, h0 = D.puncak(x, z, m); if (h0 <= tanah) return tanah; let s = h0, n = 1; for (const [a, b] of [[.1, 0], [-.1, 0], [0, .1], [0, -.1]]) { const h = D.puncak(x + a, z + b, m); if (Math.abs(h - h0) < .25) { s += h; n++; } } return Math.max(tanah, s / n); },
    langit(x, z, y) { let k = 1e9; D.tiap(x, z, a => { if (a > y + .3 && a < k) k = a; }); return k; },
    // dorong badan keluar dari sisi benda; hasil: jumlah titik yang menyentuh
    tahan(p, lx, lz) {
      let awal = 0; for (let i = 0; i < 6; i++) { let sx = 0, sz = 0, n = 0; for (const [c, s] of ARAH) if (D.kena(p.x + c * LEBAR, p.z + s * LEBAR, p.y)) { sx -= c; sz -= s; n++; } if (!i) awal = n; if (!n) return awal; const m = Math.hypot(sx, sz); if (m < .5) break; p.x += sx / m * .035; p.z += sz / m * .035; }
      if (D.kena(p.x, p.z, p.y)) { p.x = lx; p.z = lz; if (D.kena(lx, lz, p.y)) { const h = D.puncak(lx, lz, 1e8); if (h > p.y) p.y = h; } } return awal;
    },
  }; return D;
}
