// Main berdua dari rumah masing-masing: satu HP menjadi Khalid, satu HP menjadi Shadirra, digerakkan tubuh lewat kamera.
// Game berjalan di layar ini saja. Rumah lain menerima gambar, suara, dan salinan papan tulisannya.
import { Jarak, kodeBaru, AKHIRAN } from './jarak.js';
const $ = i => document.getElementById(i), NAMA = { alid: 'Khalid', sha: 'Shadirra' }, SEMUA = ['alid', 'sha'], jepit = v => Math.max(-1, Math.min(1, v));
const CERMIN = ['misi', 'tanda', 'ajak', 'panel', 'dialog', 'kabar', 'lembar', 'tabir', 'bingkai', 'polaroid', 'kilat', 'duaInfo'], DI_HUD = new Set(['misi', 'tanda', 'ajak']);
export function pasangDua(G, { stik, Suara, mulai, lanjut, aksi }) {
  const pad = {}, D = { aktif: false, pad, mainkan: false }; G.dua = D; for (const n of SEMUA) pad[n] = { x: 0, y: 0, b: 0, g: 0, ada: false, siap: false, t: 0, lama: 0, sejak: 0, pilih: 0, sudah: false, terkirim: {} };
  let kode; try { kode = sessionStorage.duaKhalid; } catch { } if (!/^[a-z2-7]{9}$/.test(kode || '')) { kode = kodeBaru(); try { sessionStorage.duaKhalid = kode; } catch { } }
  let media = null, relay = false, jalan = null; const siaran = () => { try { if (!media) { media = G.r.domElement.captureStream(30); const s = Suara.aliran(); if (s) for (const t of s.getAudioTracks()) media.addTrack(t); } return media; } catch (e) { console.warn(e); return null; } };
  const tautan = n => new URL(`gerak.html?r=${kode}${AKHIRAN[n]}`, location.href).href;
  function sambung() {
    if (jalan) return; jalan = {}; for (const n of SEMUA) { const p = pad[n]; jalan[n] = new Jarak('game', kode + AKHIRAN[n], { media: siaran, saat: {
      relay: v => { relay = v; gambar(); }, masuk: () => { p.ada = true; p.terkirim = {}; p.t = performance.now(); D.aktif = D.mainkan; G.bunyi.benar?.(); if (G.main) G.kabar(NAMA[n] + ' masuk'); gambar(); }, layarSiap: () => { p.terkirim = {}; },
      lepas: () => { Object.assign(p, { x: 0, y: 0, b: 0, g: 0, lama: 0, ada: false, siap: false, sudah: false }); stik.lepas?.(); if (G.main) G.kabar(NAMA[n] + ' terputus'); gambar(); },
      pesan: m => { if (![m.x, m.y].every(Number.isFinite) || !Number.isInteger(m.b) || !Number.isInteger(m.g)) return; const s = !!m.s; Object.assign(p, { x: jepit(m.x), y: jepit(m.y), b: m.b & 3, g: Math.min(2, Math.max(0, m.g)), t: performance.now() }); if (s !== p.siap) { p.siap = s; gambar(); } } } }); }
    addEventListener('pagehide', () => SEMUA.forEach(n => jalan[n].akhiri()));
  }
  // --- ruang tunggu
  const status = p => !p.ada ? 'Menunggu HP' : !p.siap ? 'HP masuk, menyiapkan kamera' : p.sudah ? 'Siap!' : 'Lompat untuk mulai';
  function gambar() {
    const r = $('ruangDua'); if (!r) return; for (const n of SEMUA) { const k = r.querySelector(`[data-n=${n}]`), p = pad[n]; k.classList.toggle('nyala', p.siap); k.querySelector('small').textContent = status(p); }
    r.querySelector('#relayMati').classList.toggle('sembunyi', relay); const n = SEMUA.filter(k => pad[k].siap).length, m = $('muDua'); m.disabled = !n; m.textContent = n === 2 ? 'Mulai berdua' : n ? 'Mulai dulu, teman menyusul' : 'Menunggu pemain';
  }
  D.buka = () => {
    Suara.mulaiSuara(); sambung(); const l = $('lembar'); l.classList.remove('penuh', 'sembunyi');
    l.innerHTML = `<div class="halaman" id="ruangDua"><h2>Main berdua dari rumah</h2><p>Tiap pemain scan satu QR dengan HP. Kamera HP membaca gerakan tubuh. Untuk teman di rumah lain, kirim tautannya.</p><div class="duaKartu">${SEMUA.map(n => `<div class="kartu" data-n="${n}"><b>${NAMA[n]}</b><img class="qr" src="${window.gambarQr(tautan(n))}" alt="Kode QR untuk ${NAMA[n]}"><small></small><button class="tombol kedua" data-salin="${n}">Salin tautan</button></div>`).join('')}</div><p id="relayMati" class="fakta sembunyi">Penghubung belum tersambung. Periksa internet.</p><div class="baris"><button class="tombol" id="muDua" disabled></button><button class="tombol kedua" id="btDua">Kembali</button></div></div>`;
    l.querySelectorAll('[data-salin]').forEach(b => b.onclick = async () => { const n = b.dataset.salin; try { await navigator.clipboard.writeText(tautan(n)); b.textContent = 'Tersalin'; setTimeout(() => b.textContent = 'Salin tautan', 1600); } catch { prompt('Salin tautan ini', tautan(n)); } });
    $('btDua').onclick = () => { l.classList.add('sembunyi'); l.innerHTML = ''; }; $('muDua').onclick = berangkat; gambar();
  };
  function berangkat() { if (G.main) return; $('lembar').classList.add('sembunyi'); $('lembar').innerHTML = ''; D.mainkan = D.aktif = true; const i = document.createElement('div'); i.id = 'duaInfo'; document.body.append(i); document.body.classList.add('pakaiHP'); const ada = SEMUA.find(n => pad[n].siap); if (ada && !pad[G.pemain.siapa].siap) [G.pemain, G.teman] = [G.teman, G.pemain]; mulai(); }
  // --- tiap bingkai
  let infoLama = '', cerminT = 0; const PETUNJUK = { jalan: 'Jalan di tempat untuk maju, langkah mundur untuk mundur, geser badan untuk belok, jongkok untuk mengambil', pilih: 'Geser badan untuk memilih, jongkok untuk oke', kata: 'Lompat untuk lanjut' };
  D.tiap = () => {
    const t = performance.now(); if (!jalan) return; for (const n of SEMUA) { const p = pad[n]; if (p.ada && t - p.t > 900) p.x = p.y = p.b = p.g = 0; }
    if (!D.mainkan) { if ($('ruangDua')) { for (const n of SEMUA) { const p = pad[n]; if (p.b & 2 && !p.sudah && p.siap) { p.sudah = true; G.bunyi.benar?.(); G[n].lakukan('sorak', 1.4); gambar(); } } if (SEMUA.every(n => pad[n].siap && pad[n].sudah)) berangkat(); } return; }
    D.aktif = SEMUA.some(n => pad[n].ada); stik.paksa = D.aktif; if (!D.aktif) return; const mode = stik.mode();
    if (G.kendali && !G.bawa && !pad[G.pemain.siapa].ada && pad[G.teman.siapa].ada) [G.pemain, G.teman] = [G.teman, G.pemain];
    for (const n of SEMUA) {
      const p = pad[n], o = G[n], baru = p.b & ~p.lama, lepas = p.lama & ~p.b; p.lama = p.b; o.jongkok = p.ada && !!(p.b & 1); if (!p.ada) continue;
      if (mode === 'jalan') { p.pilih = 0; if (baru & 2 && o.tanah) { o.vy = 6; o.tanah = false; G.bunyi.lompat(); } if (baru & 1) aksi(n); }
      else { if (baru & 2 && mode === 'kata') lanjut(); if (baru & 1) mode === 'pilih' ? stik.tekan(1) : lanjut(); if (lepas & 1) stik.lepas(); const s = Math.abs(p.x) > .45 ? Math.sign(p.x) : 0; if (!s) p.pilih = 0; else if (mode === 'pilih' && t > p.pilih) { const awal = !p.pilih; p.pilih = t + (awal ? 1000 : 750); stik.linier(s); } }
      if (p.g && t - p.sejak > 1700 && o.gaya === 'diam') { p.sejak = t; o.lakukan(p.g === 2 ? 'sorak' : 'lambai', 1.5); }
    }
    const info = SEMUA.map(n => `<span class="${pad[n].ada ? 'ada' : ''}"><img src="foto/${n}.webp" alt="">${pad[n].ada ? pad[n].siap ? '' : 'mencari badan' : 'belum masuk'}</span>`).join('') + `<p>${PETUNJUK[mode]}</p>`; if (info !== infoLama) $('duaInfo').innerHTML = infoLama = info;
    if (t - cerminT > 100) { cerminT = t; cermin(); }
  };
  // Salinan papan tulisan untuk rumah lain: hanya bagian yang berubah
  function cermin() {
    const buka = !$('hud').classList.contains('sembunyi'), kini = { ukuran: [innerWidth, innerHeight] }; for (const i of CERMIN) { const e = $(i); kini[i] = e && !e.classList.contains('sembunyi') && (buka || !DI_HUD.has(i)) ? e.outerHTML : ''; }
    for (const n of SEMUA) { const p = pad[n]; if (!p.ada || !jalan[n].dt) continue; const u = {}; let ada = 0; for (const k in kini) { const v = k === 'ukuran' ? kini[k].join() : kini[k]; if (p.terkirim[k] !== v) { u[k] = kini[k]; ada = 1; } } if (ada && jalan[n].tampil(JSON.stringify(u))) for (const k in u) p.terkirim[k] = k === 'ukuran' ? u[k].join() : u[k]; }
  }
  return D;
}
