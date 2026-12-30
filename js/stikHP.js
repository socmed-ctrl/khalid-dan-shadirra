// HP sebagai stik: scan QR di menu. Saat berjalan tongkat menggerakkan tokoh; saat memilih, tongkat memindah sorotan.
const $ = i => document.getElementById(i), tampak = e => !!e && !e.classList.contains('sembunyi') && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
export const stik = { ada: false };
export function pasangStik(G, { pj, aksi, lompat, ganti, peta, buku, lanjut }) {
  const acak = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), v => 'abcdefghijklmnopqrstuvwxyz234567'[v & 31]).join(''), simpan = k => { try { sessionStorage.stikKhalid = k; } catch { } return k; };
  let kode; try { kode = sessionStorage.stikKhalid; } catch { } kode ||= simpan(acak());
  let ws, x = 0, y = 0, b = 0, pilih = null, ulang = 0, tahan = null, kabarLama = '', segar = 0;
  const kartu = document.createElement('div'); kartu.id = 'qr'; kartu.className = 'sembunyi'; $('menu').append(kartu);
  const gambar = stik.gambar = () => { const kam = G.dua?.kameraHP; kartu.classList.toggle('sambung', stik.ada || !!kam); kartu.innerHTML = kam ? `<span class="hp">${G.IKON.hp}</span><b>Kamera HP tersambung</b><p>Berdiri sampai badan terlihat. Lompat atau bilang "mulai"</p>` : stik.ada ? `<span class="hp">${G.IKON.hp}</span><b>HP tersambung</b><p>Tongkat untuk memilih, tombol kuning untuk oke</p>` : `<img src="${window.gambarQr(new URL('stik.html?r=' + kode, location.href).href)}" alt="Kode QR untuk membuka stik di HP"><b>Main pakai HP</b><p>Scan, lalu pilih kamera atau tombol. HP jadi stik untuk layar ini.</p>`; const i = kartu.querySelector('img'); if (i) { i.onload = () => kartu.classList.remove('sembunyi'); i.onerror = () => kartu.classList.add('sembunyi'); } else kartu.classList.remove('sembunyi'); };
  const calon = () => { const m = $('menu'), l = $('lembar'); let c = []; if (!m.classList.contains('sembunyi')) c = m.querySelectorAll('button'); else if (tampak(l)) c = l.querySelectorAll('button, .simpul.buka'); else { c = [...document.querySelectorAll('#panel button')].filter(e => !e.classList.contains('pas') && !e.classList.contains('habis')); if (!G.kendali) c.push(...document.querySelectorAll('#tanda .tanda')); } return [...c].filter(e => tampak(e) && !e.disabled); };
  const sorot = e => { if (pilih === e) return; pilih?.classList.remove('sorotHP'); pilih = e; if (e) { e.classList.add('sorotHP'); e.scrollIntoView?.({ block: 'nearest' }); } };
  const pusat = e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  const lepasTahan = () => { tahan?.dispatchEvent(new PointerEvent('pointerup')); tahan = null; };
  function geser(dx, dy) { if (!pilih) return; const [a, c] = pusat(pilih); let m = 1e9, k = null; for (const e of calon()) { if (e === pilih) continue; const [u, v] = pusat(e), p = u - a, q = v - c, maju = p * dx + q * dy, samping = Math.abs(p * dy - q * dx); if (maju < 6 || samping > maju * 2.5) continue; const s = maju + samping * 1.8; if (s < m) { m = s; k = e; } } if (k) { sorot(k); if (G.pov && k.dataset.l) G.pov.pilih(+k.dataset.l); G.bunyi.kecil(); } }
  function tekan(n) {
    G.Suara.mulaiSuara(); if (G.pov) { if (n & 3) G.pov.loncat(+(pilih?.dataset.l ?? G.pov.lajur)); return; } const kata = tampak($('dialog'));
    if (n & 2) { if (kata && !G.kendali) lanjut(); else if (tampak($('tutup'))) $('tutup').click(); else lompat(); }
    if (n & 1) { if (pilih) { if (pilih.classList.contains('simpul') && !pilih.onclick) lanjut(); else if (pilih.classList.contains('tahan')) { tahan = pilih; pilih.dispatchEvent(new PointerEvent('pointerdown')); } else pilih.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); } else if (kata && !G.kendali) lanjut(); else aksi(); }
    if (n & 4) ganti(); if (n & 8 && G.main) peta(); if (n & 16 && G.main) buku();
  }
  // Dipakai duaRumah.js: gerakan tubuh memakai sorotan yang sama
  stik.mode = () => pilih ? 'pilih' : tampak($('dialog')) && !G.kendali ? 'kata' : 'jalan'; stik.tekan = tekan; stik.sorot = sorot; stik.lepas = lepasTahan;
  stik.linier = s => { const l = calon().map(e => [e, ...pusat(e)]).sort((a, c) => Math.abs(a[2] - c[2]) > 50 ? a[2] - c[2] : a[1] - c[1]).map(e => e[0]); if (l.length < 2) return; sorot(l[(l.indexOf(pilih) + s + l.length) % l.length]); G.bunyi.kecil(); };
  // Dipanggil tiap bingkai
  stik.tiap = () => {
    if ((stik.ada || stik.paksa) && G.kursor?.aktif) { if (pilih) sorot(null); pj.x = pj.y = 0; if (++segar % 12 === 0) G.kursor.segar(); return; }
    if (!stik.ada && !stik.paksa) { if (pilih) sorot(null); return; } const c = calon(); if (!c.includes(pilih)) sorot(c.find(e => e.matches('#mulai, .kini, #tutup, #jelajah')) || c[0] || null); if (tahan && !tahan.isConnected) tahan = null;
    if (pilih) { pj.x = pj.y = 0; const l = Math.hypot(x, y), t = performance.now(); if (l < .45) ulang = 0; else if (t > ulang && !tahan) { ulang = t + (ulang ? 260 : 420); Math.abs(x) > Math.abs(y) ? geser(Math.sign(x), 0) : geser(0, Math.sign(y)); } } else if (stik.ada) { pj.x = x; pj.y = y; }
    const k = JSON.stringify({ siapa: G.pemain?.siapa, a: pilih ? 'Pilih' : tampak($('dialog')) && !G.kendali ? 'Lanjut' : tampak($('ajak')) ? $('ajak').textContent : 'Oke' }); if (k !== kabarLama && ws?.readyState === 1) ws.send(kabarLama = k);
  };
  // Mode tangan di HP: t = nyala, dx dy = geseran jari (bagian tinggi layar HP), bit 32 = menekan
  function tangan(m) { const k = G.kursor; if (!k) return; k.nyala(m.t === 1, 'hp'); if (m.t !== 1) return; const f = v => Number.isFinite(v) ? Math.max(-2, Math.min(2, v)) * innerHeight * 1.5 : 0; if (m.dx || m.dy) k.geser(f(m.dx), f(m.dy)); if (m.b & 32 && !(b & 32)) { G.Suara.mulaiSuara(); k.tekan(); } else if (!(m.b & 32) && b & 32) k.lepas(); }
  function putus() { G.kursor?.nyala(false, 'hp'); x = y = b = pj.x = pj.y = 0; lepasTahan(); sorot(null); }
  function sambung() {
    ws = new window.Sambungan('game', kode); ws.onrelay = v => { if (!stik.ada) { if (v) gambar(); else kartu.classList.add('sembunyi'); } };
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if ('pad' in m) { const ada = !!m.pad; if (ada !== stik.ada) { stik.ada = ada; kabarLama = ''; if (!ada) putus(); if (G.main) G.kabar(ada ? 'HP tersambung' : 'HP terputus'); else if (ada) G.bunyi.benar?.(); document.body.classList.toggle('pakaiHP', ada); } gambar(); return; } if (m.kam === 1) { const g = G.dua?.minta(); if (g && ws.readyState === 1) ws.send(JSON.stringify({ g })); if (stik.ada) { stik.ada = false; kabarLama = ''; putus(); gambar(); } return; } if (!stik.ada) { stik.ada = true; gambar(); } if (!Number.isFinite(m.x) || !Number.isFinite(m.y) || !Number.isInteger(m.b)) return; window.hitung?.('gerak', e.data); tangan(m); const l = Math.max(1, Math.hypot(m.x, m.y)); x = m.x / l; y = m.y / l; const baru = m.b & ~b; if (!(m.b & 1)) lepasTahan(); b = m.b; if (baru) tekan(baru); };
    ws.onclose = e => { if (stik.ada) { stik.ada = false; putus(); } if (e.code === 4001) kode = simpan(acak()); kartu.classList.add('sembunyi'); setTimeout(sambung, 2000); };
  }
  sambung();
}
