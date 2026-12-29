// Perintah suara, bagian dari mode kamera: menyala dan mati bersama kamera, tanpa tombol sendiri. Masuknya lewat jalur gerak tubuh yang sama (duaRumah.js).
import { baca, buatPerintah, buatPendengar, gemaVideo, SEBUT } from './perintah.js';
export function pasangMik(G) {
  const $ = i => document.getElementById(i), C = buatPerintah(); let putar = 0, isiT = 0, kata = '', kataT = 0; const kini = () => performance.now() / 1000;
  const P = buatPendengar({ lewati: (k, teks) => $('lembar').classList.contains('digital') ? gemaVideo(k, teks) : k !== 'henti' && !$('dialog').classList.contains('sembunyi') && G.Suara.terdengar() && baca($('kata').textContent).includes(k),
    saat: k => { if (k === 'henti' && $('lembar').classList.contains('digital')) k = 'oke'; C.laksana(k, kini()); kata = 'Suara: ' + SEBUT[k]; kataT = kini() + 1.6; G.bunyi.kecil(); },
    kabar: (t, galat) => { if (galat) { clearInterval(putar); G.kabar(t); } else if (t.startsWith('Pengenal')) { kata = t; kataT = kini() + 4; } } });
  G.mik = { batal: C.batal, get nyala() { return P.nyala; }, get kata() { return kini() < kataT ? kata : ''; }, gabung(m) { if (!P.nyala) return m; isiT = kini(); return { ...C.gabung(m, isiT), s: 1 }; },
    mulai() { if (!P.mulai()) return; clearInterval(putar); putar = setInterval(() => { if (!G.kendali) C.batal(); if (kini() - isiT > .2) G.dua.isi(C.gabung({ x: 0, y: 0, b: 0, g: 0, s: 1, h: null }, kini())); }, 50); }, // tetap berjalan walau gambar kamera tersendat
    mati() { P.mati(); clearInterval(putar); C.batal(); kataT = 0; } };
}
