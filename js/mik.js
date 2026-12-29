// Main pakai suara di perangkat ini. Bisa sendiri, bisa bersama kamera. Masuknya lewat jalur gerak tubuh yang sama (duaRumah.js).
import { baca, buatPerintah, buatPendengar, gemaVideo, SEBUT } from './perintah.js';
export function pasangMik(G) {
  const $ = i => document.getElementById(i), C = buatPerintah(); let kotak = null, putar = 0, isiT = 0, tutupT = 0; const kini = () => performance.now() / 1000;
  const ukuran = v => kotak?.classList.toggle('besar', v), tulis = t => { if (kotak) kotak.querySelector('p').textContent = t; };
  const P = buatPendengar({ lewati: (k, teks) => $('lembar').classList.contains('digital') ? gemaVideo(k, teks) : k !== 'henti' && !$('dialog').classList.contains('sembunyi') && G.Suara.terdengar() && baca($('kata').textContent).includes(k),
    saat: k => { if (k === 'henti' && $('lembar').classList.contains('digital')) k = 'oke'; C.laksana(k, kini()); tulis(SEBUT[k]); ukuran(false); kotak?.classList.remove('kena'); void kotak?.offsetWidth; kotak?.classList.add('kena'); G.bunyi.kecil(); },
    kabar: (t, galat) => { tulis(t); if (galat) { berhenti(); if (kotak) { ukuran(true); kotak.classList.add('galat'); } } } });
  function berhenti() { P.mati(); clearInterval(putar); C.batal(); if (!G.kamera.nyala) G.dua.lokal(false); document.body.classList.remove('pakaiSuara'); }
  function mati() { berhenti(); clearTimeout(tutupT); kotak?.remove(); kotak = null; }
  function mulai(ringkas) {
    if (P.nyala || (kotak && !ringkas)) return mati(); if (G.dua.sibuk) return G.kabar('Saat main berdua, pakai mikrofon di HP masing-masing'); kotak?.remove(); G.Suara.mulaiSuara(); kotak = document.createElement('div'); kotak.id = 'mik';
    kotak.innerHTML = `<span>${G.IKON.mik}</span><p role="status"></p><div class="isi"><ul><li>jalan</li><li>lari</li><li>berhenti</li><li>belok kanan</li><li>belok kiri</li><li>putar balik</li><li>mundur</li><li>lompat</li><li>oke</li></ul><small>Suara diubah menjadi tulisan oleh layanan peramban, misalnya Google di Chrome. Game tidak merekamnya. Anak bermain didampingi orang dewasa.</small></div><button>Matikan mikrofon</button>`; document.body.append(kotak); kotak.querySelector('button').onclick = mati; ukuran(!ringkas);
    if (!P.mulai()) return; document.body.classList.add('pakaiSuara'); G.dua.lokal(true); clearTimeout(tutupT); tutupT = setTimeout(() => P.nyala && ukuran(false), 12000);
    putar = setInterval(() => { if (!G.kendali) C.batal(); if (kini() - isiT > .2) G.dua.isi(C.gabung({ x: 0, y: 0, b: 0, g: 0, s: 1, h: null }, kini())); }, 50);
  }
  G.mik = { mulai, mati, batal: C.batal, get nyala() { return P.nyala; }, gabung(m) { if (!P.nyala) return m; isiT = kini(); return { ...C.gabung(m, isiT), s: 1 }; } };
}
