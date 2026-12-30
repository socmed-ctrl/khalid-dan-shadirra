// Main berdua dari rumah masing-masing: satu HP menjadi Khalid, satu HP menjadi Shadirra, digerakkan tubuh lewat kamera.
// Game berjalan di layar ini saja. Rumah lain menerima gambar, suara, dan salinan papan tulisannya.
import { Jarak, kodeBaru, AKHIRAN } from './jarak.js';
const $ = i => document.getElementById(i), NAMA = { alid: 'Khalid', sha: 'Shadirra' }, SEMUA = ['alid', 'sha'], jepit = v => Math.max(-1, Math.min(1, v));
const CERMIN = ['menu', 'misi', 'tanda', 'ajak', 'panel', 'dialog', 'kabar', 'lembar', 'tabir', 'bingkai', 'polaroid', 'kilat', 'duaInfo', 'vr', 'kursor'], DI_HUD = new Set(['misi', 'tanda', 'ajak']);
export function pasangDua(G, { stik, Suara, mulai, lanjut, aksi }) {
  const pad = {}, D = { aktif: false, pad, mainkan: false }; let sendiri = null; G.dua = D; for (const n of SEMUA) pad[n] = { x: 0, y: 0, b: 0, g: 0, ada: false, siap: false, t: 0, lama: 0, sejak: 0, pilih: 0, tenaga: 0, hilang: 0, lompatT: 0, sudah: false, terkirim: {}, saluran: n };
  let kode; try { kode = sessionStorage.duaKhalid; } catch { } if (!/^[a-z2-7]{9}$/.test(kode || '')) { kode = kodeBaru(); try { sessionStorage.duaKhalid = kode; } catch { } }
  let media = null, relay = false, jalan = null; const siaran = () => { try { if (!media) { media = G.r.domElement.captureStream(30); const s = Suara.aliran(); if (s) for (const t of s.getAudioTracks()) media.addTrack(t); } return media; } catch (e) { console.warn(e); return null; } };
  const tautan = n => new URL(`gerak.html?r=${kode}${AKHIRAN[n]}`, location.href).href;
  // Langkah dari suara (v) berhenti saat cerita mulai, dan baru jalan lagi bila disuruh lagi
  const saring = p => { if (!p.v) return; if (!G.kendali) p.vMati = p.v; if (p.v === p.vMati) p.y = 0; };
  const terima = (p, m) => { if (![m.x, m.y].every(Number.isFinite) || !Number.isInteger(m.b) || !Number.isInteger(m.g)) return; const s = !!m.s; Object.assign(p, { x: jepit(m.x), y: jepit(m.y), b: m.b & 7, v: Number.isInteger(m.v) ? m.v : 0, vy: jepit(m.y), g: Math.min(2, Math.max(0, m.g)), t: performance.now(), h: Array.isArray(m.h) && m.h.length === 2 && m.h.every(Number.isFinite) ? m.h.map(v => Math.max(0, Math.min(1, v))) : null }); saring(p); if (p.b || p.h || Math.hypot(p.x, p.y) > .2) sendiri ? window.hitung?.('aktif') : window.hitung?.('gerak', 'kamera' + Math.floor(p.t / 5000)); if (s !== p.siap) { p.siap = s; gambar(); if (s && solo && !G.main) G.kabar('Lompat atau bilang "mulai" untuk bermain'); } };
  // Kamera di perangkat ini sendiri (kamera.js): satu pemain, tanpa QR dan tanpa relay. Selalu mengendalikan tokoh yang sedang memimpin.
  D.isi = m => { if (sendiri) terima(pad[sendiri], m); };
  let solo = false, simpanJ = null; // solo: satu HP dari QR di menu, kameranya mengendalikan tokoh yang memimpin
  D.lokal = v => { if (v === !!sendiri) return; const kosong = n => Object.assign(pad[n], { x: 0, y: 0, b: 0, g: 0, lama: 0, ada: false, siap: false, h: null, hilang: 0 }); SEMUA.forEach(kosong); if (v) { sendiri = G.pemain.siapa; pad[sendiri].ada = true; simpanJ = jalan; jalan = { alid: {}, sha: {} }; D.mainkan = D.aktif = true; } else { sendiri = null; jalan = simpanJ; simpanJ = null; D.mainkan = D.aktif = stik.paksa = false; stik.lepas?.(); stik.sorot?.(null); for (const n of SEMUA) { G[n].jongkok = false; pad[n].v = 0; } } };
  Object.defineProperty(D, 'sendiri', { get: () => !!sendiri }); Object.defineProperty(D, 'sibuk', { get: () => !!jalan && !sendiri && (!solo || SEMUA.some(n => pad[n].ada)) }); Object.defineProperty(D, 'kameraHP', { get: () => solo && SEMUA.some(n => pad[n].ada) });
  const papanInfo = () => { document.body.classList.add('pakaiHP'); if ($('duaInfo')) return; const i = document.createElement('div'); i.id = 'duaInfo'; document.body.append(i); }, asal = () => { const l = SEMUA.map(n => pad[n]); for (const p of l) pad[p.saluran] = p; };
  // Dipanggil saat HP memilih kamera di halaman stik. Hasilnya kode untuk gerak.html
  D.minta = () => { G.kamera?.mati(); if ($('ruangDua')) { $('lembar').classList.add('sembunyi'); $('lembar').innerHTML = ''; } sambung(); if (!D.mainkan) { if (!SEMUA.some(n => pad[n].ada)) asal(); solo = D.mainkan = true; } papanInfo(); const n = [G.pemain.siapa, G.teman.siapa].find(k => !pad[k].ada) || G.pemain.siapa; return kode + AKHIRAN[pad[n].saluran]; };
  function sambung() {
    if (jalan) return; jalan = {}; for (const n of SEMUA) { const p = pad[n]; jalan[n] = new Jarak('game', kode + AKHIRAN[n], { media: siaran, saat: {
      relay: v => { relay = v; gambar(); }, masuk: () => { if (sendiri) G.kamera?.mati(); p.ada = true; p.terkirim = {}; p.t = performance.now(); D.aktif = D.mainkan; G.bunyi.benar?.(); if (solo) papanInfo(); if (solo || G.main) G.kabar(solo ? 'Kamera HP tersambung' : NAMA[n] + ' masuk'); gambar(); stik.gambar?.(); }, layarSiap: () => { p.terkirim = {}; },
      lepas: () => { Object.assign(p, { x: 0, y: 0, b: 0, g: 0, lama: 0, ada: false, siap: false, sudah: false }); stik.lepas?.(); if (solo || G.main) G.kabar(solo ? 'Kamera HP terputus' : NAMA[n] + ' terputus'); if (solo && !stik.ada && !SEMUA.some(k => pad[k].ada)) { document.body.classList.remove('pakaiHP'); stik.sorot?.(null); $('duaInfo')?.remove(); infoLama = ''; } gambar(); stik.gambar?.(); },
      pesan: m => terima(p, m) } }); }
    addEventListener('pagehide', () => SEMUA.forEach(n => jalan[n].akhiri()));
  }
  // --- ruang tunggu
  const status = p => !p.ada ? 'Menunggu HP' : !p.siap ? 'HP masuk, menyiapkan kamera' : p.sudah ? 'Siap!' : 'Lompat untuk mulai';
  function gambar() {
    const r = $('ruangDua'); if (!r) return; for (const n of SEMUA) { const k = r.querySelector(`[data-n=${n}]`), p = pad[n]; k.classList.toggle('nyala', p.siap); k.querySelector('small').textContent = status(p); }
    r.querySelector('#relayMati').classList.toggle('sembunyi', relay); const n = SEMUA.filter(k => pad[k].siap).length, m = $('muDua'); m.disabled = !n; m.textContent = n === 2 ? 'Mulai berdua' : n ? 'Mulai dulu, teman menyusul' : 'Menunggu pemain';
  }
  D.buka = () => {
    G.kamera?.mati(); if (solo) { solo = D.mainkan = D.aktif = stik.paksa = false; stik.sorot?.(null); asal(); $('duaInfo')?.remove(); infoLama = ''; }
    Suara.mulaiSuara(); sambung(); const l = $('lembar'); l.classList.remove('penuh', 'sembunyi');
    l.innerHTML = `<div class="halaman" id="ruangDua"><h2>Main berdua dari rumah</h2><p>Tiap pemain scan satu QR dengan HP. Kamera HP membaca gerakan tubuh. Untuk teman di rumah lain, kirim tautannya.</p><div class="duaKartu">${SEMUA.map(n => `<div class="kartu" data-n="${n}"><b>${NAMA[n]}</b><img class="qr" src="${window.gambarQr(tautan(n))}" alt="Kode QR untuk ${NAMA[n]}"><small></small><button class="tombol kedua" data-salin="${n}">Salin tautan</button></div>`).join('')}</div><p id="relayMati" class="fakta sembunyi">Penghubung belum tersambung. Periksa internet.</p><div class="baris"><button class="tombol" id="muDua" disabled></button><button class="tombol kedua" id="btDua">Kembali</button></div></div>`;
    l.querySelectorAll('[data-salin]').forEach(b => b.onclick = async () => { const n = b.dataset.salin; try { await navigator.clipboard.writeText(tautan(n)); b.textContent = 'Tersalin'; setTimeout(() => b.textContent = 'Salin tautan', 1600); } catch { prompt('Salin tautan ini', tautan(n)); } });
    $('btDua').onclick = () => { l.classList.add('sembunyi'); l.innerHTML = ''; }; $('muDua').onclick = berangkat; gambar();
  };
  function berangkat() { if (G.main) return; $('lembar').classList.add('sembunyi'); $('lembar').innerHTML = ''; D.mainkan = D.aktif = true; papanInfo(); const ada = SEMUA.find(n => pad[n].siap); if (ada && !pad[G.pemain.siapa].siap) [G.pemain, G.teman] = [G.teman, G.pemain]; mulai(); }
  // --- tiap bingkai
  let infoLama = '', cerminT = 0, tahanT = 0, tL = 0; const PETUNJUK = { jalan: 'Lari di tempat untuk maju, makin lama makin kencang. Condong untuk belok. Lompat untuk mengambil', pov: 'Condong untuk memilih pijakan, lompat untuk melompat ke sana', pilih: 'Geser badan untuk memilih, lompat untuk oke', kata: 'Lompat untuk lanjut' };
  // panah kecil ke arah tujuan. Hanya penunjuk, tokoh tetap bebas berjalan ke mana saja
  const arah = mode => { if (mode !== 'jalan' || !G.tuju) return ''; const a = G.pemain.g.position, x = G.tuju.x - a.x, z = G.tuju.z - a.z, y = G.yaw(), d = Math.round(Math.atan2(Math.cos(y) * x - Math.sin(y) * z, -(Math.sin(y) * x + Math.cos(y) * z)) * 8 / Math.PI) * 22.5; return `<span class="panah"><svg viewBox="0 0 24 24" style="transform:rotate(${d}deg)"><path d="M12 2l8 18-8-5-8 5z" fill="currentColor"/></svg></span>`; };
  function ikutPemimpin() { if (solo && !sendiri && !pad[G.pemain.siapa].ada && pad[G.teman.siapa].ada) { [pad.alid, pad.sha] = [pad.sha, pad.alid]; G.alid.jongkok = G.sha.jongkok = false; } if (sendiri && G.pemain.siapa !== sendiri) { const a = pad[sendiri], b = pad[G.pemain.siapa]; Object.assign(b, a); Object.assign(a, { x: 0, y: 0, b: 0, g: 0, ada: false, siap: false, h: null, terkirim: {} }); G[sendiri].jongkok = false; sendiri = G.pemain.siapa; } }
  D.tiap = () => {
    const t = performance.now(), dt = Math.min(.1, (t - tL) / 1000); tL = t; if (!jalan) return; if (tahanT && t > tahanT) { tahanT = 0; stik.lepas(); } for (const n of SEMUA) { const p = pad[n]; saring(p); if (p.ada && t - p.t > 900) { p.x = p.y = p.b = p.g = 0; p.h = null; } }
    ikutPemimpin();
    const th = [G.pemain.siapa, G.teman.siapa].map(n => pad[n]).find(p => p.ada && p.h); G.kursor.kamera(th ? th.h : null, dt); ikutPemimpin(); // tangan bisa saja baru memilih tokoh lain
    if (!D.mainkan) { if ($('ruangDua')) { for (const n of SEMUA) { const p = pad[n]; if (p.b & 2 && !p.sudah && p.siap) { p.sudah = true; G.bunyi.benar?.(); G[n].lakukan('sorak', 1.4); gambar(); } } if (SEMUA.every(n => pad[n].siap && pad[n].sudah)) berangkat(); } return; }
    D.aktif = SEMUA.some(n => pad[n].ada); stik.paksa = D.aktif; if (!D.aktif) return; const mode = stik.mode();
    if (G.kendali && !G.bawa && !pad[G.pemain.siapa].ada && pad[G.teman.siapa].ada) [G.pemain, G.teman] = [G.teman, G.pemain];
    for (const n of SEMUA) {
      const p = pad[n], o = G[n], baru = p.b & ~p.lama; p.lama = p.b; p.hilang = p.siap ? 0 : p.hilang + dt; o.jongkok = p.ada && !!(p.b & 1); if (!p.ada) continue;
      if (G.pov) { if (!G.pov.boleh(n)) continue; if (baru & 6 || p.v && p.v !== p.vPov && p.vy < 0) G.pov.loncat(); p.vPov = p.v || p.vPov; const s = Math.abs(p.x) > .35 ? Math.sign(p.x) : 0; if (!s) p.pilih = 0; else if (t > p.pilih) { p.pilih = t + 900; G.pov.geser(s); } continue; }
      if (mode === 'jalan') { p.pilih = 0; if (baru & 4) n === G.pemain.siapa ? G.pakaiDekat() : aksi(n); if (baru & 2) { if (o.tanah) { o.vy = G.daya(); o.tanah = false; G.bunyi.lompat(); } aksi(n); } }
      else { if (baru & 6) { if (mode === 'pilih') { stik.tekan(1); tahanT = t + 3600; } else lanjut(); } // lompat = oke. Tombol yang perlu ditahan tetap tertekan sebentar
        const s = Math.abs(p.x) > .45 ? Math.sign(p.x) : 0; if (!s) p.pilih = 0; else if (mode === 'pilih' && t > p.pilih) { const awal = !p.pilih; p.pilih = t + (awal ? 1000 : 750); stik.linier(s); } }
      if (p.g && t - p.sejak > 1700 && o.gaya === 'diam') { p.sejak = t; o.lakukan(p.g === 2 ? 'sorak' : 'lambai', 1.5); }
    }
    if (sendiri) return;
    if (!$('duaInfo')) papanInfo(); const info = SEMUA.filter(n => !solo || pad[n].ada).map(n => `<span class="${pad[n].ada ? 'ada' : ''}"><img src="foto/${n}.webp" alt="">${pad[n].ada ? pad[n].siap ? '' : 'mencari badan' : 'belum masuk'}${mode === 'jalan' && pad[n].siap ? `<b class="tenaga">${[1, 2, 3, 4, 5].map(k => `<i class="${pad[n].tenaga * 5 >= k - .5 ? 'isi' : ''}"></i>`).join('')}</b>` : ''}</span>`).join('') + arah(mode) + `<p>${PETUNJUK[G.pov ? 'pov' : mode]}</p>`; if (info !== infoLama) $('duaInfo').innerHTML = infoLama = info;
    if (t - cerminT > 100) { cerminT = t; cermin(); }
  };
  // Salinan papan tulisan untuk rumah lain: hanya bagian yang berubah
  function cermin() {
    const buka = !$('hud').classList.contains('sembunyi'), kini = { ukuran: [innerWidth, innerHeight] }; for (const i of CERMIN) { const e = $(i); kini[i] = e && !e.classList.contains('sembunyi') && (buka || !DI_HUD.has(i)) ? e.outerHTML : ''; }
    for (const n of SEMUA) { const p = pad[n]; const J = jalan[p.saluran]; if (!p.ada || !J.dt) continue; const u = {}; let ada = 0; for (const k in kini) { const v = k === 'ukuran' ? kini[k].join() : kini[k]; if (p.terkirim[k] !== v) { u[k] = kini[k]; ada = 1; } } if (ada && J.tampil(JSON.stringify(u))) for (const k in u) p.terkirim[k] = k === 'ukuran' ? u[k].join() : u[k]; }
  }
  return D;
}
