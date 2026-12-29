// Tangan di layar: digeser dari HP seperti touchpad, ditekan untuk memilih, ditekan sambil digeser untuk menarik. Mouse memakai gambar tangan yang sama.
const TANGAN = '<path d="M20 34V14a5 5 0 0 1 10 0v13V9a5 5 0 0 1 10 0v18-13a5 5 0 0 1 10 0v26c0 12-8 19-18 19-9 0-13-4-17-11L8 37c-2-5 4-9 8-5z" transform="translate(4 0)"/>', TUNJUK = '<path d="M24 33V9a5 5 0 0 1 10 0v17a5 5 0 0 1 9 2a5 5 0 0 1 8 4v9c0 12-7 19-17 19-9 0-13-4-17-11l-6-11c-2-5 4-9 8-5z"/>', GENGGAM = '<path d="M20 34v-7a5 5 0 0 1 9-2 5 5 0 0 1 9 0 5 5 0 0 1 9 2 5 5 0 0 1 5 5v9c0 12-7 19-17 19-9 0-13-4-17-11l-3-8c-1-5 2-8 5-7z"/>';
const gambar = (p, w = 48) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${w}" height="${w}"><g fill="#fffaf0" stroke="#4a3124" stroke-width="4" stroke-linejoin="round">${p}</g></svg>`, css = (p, x, y) => `url("data:image/svg+xml,${encodeURIComponent(gambar(p, 40))}") ${x} ${y}`;
export function pasangKursor(G) {
  const e = document.createElement('div'); e.id = 'kursor'; e.className = 'sembunyi'; e.innerHTML = `<i>${gambar(TUNJUK, 62)}</i><i>${gambar(GENGGAM, 62)}</i>`; document.body.append(e);
  const s = document.createElement('style'); s.textContent = `html,#layar{cursor:${css(TANGAN, 18, 8)},grab}#layar:active{cursor:${css(GENGGAM, 20, 18)},grabbing}button,button *,.simpul.buka,.simpul.buka *{cursor:${css(TUNJUK, 18, 5)},pointer!important}`; document.head.append(s);
  let x = 0, y = 0, aktif = false, tekan = null, sorot = null; const lyr = document.getElementById('layar'), kirim = (el, n) => el.dispatchEvent(new PointerEvent(n, { clientX: x, clientY: y, pointerId: 77, bubbles: true, cancelable: true })), di = () => { const a = document.elementFromPoint(x, y); return a?.closest('button:not(:disabled), .simpul.buka') || (a === lyr ? lyr : a); };
  const taruh = () => { e.style.transform = `translate(${x}px,${y}px)`; const a = aktif && !tekan ? di() : tekan?.el, b = a?.matches?.('button, .simpul.buka') ? a : null; if (b !== sorot) { sorot?.classList.remove('sorotTangan'); sorot = b; b?.classList.add('sorotTangan'); } };
  // Dari kamera: tangan diam sebentar di atas sesuatu = menekan. Di atas tokoh = menggenggam, lalu tokoh ikut ditarik sampai tangan turun.
  const cincin = document.createElement('b'); e.prepend(cincin); let asal = '', kunci = null, lama = 0, sela = 0, tarik = false;
  const isiCincin = v => { cincin.style.setProperty('--p', v * 100); cincin.classList.toggle('ada', v > .02); }, sama = (a, b) => a === b || (a && b && a.a && a.a === b.a), tombol = a => a?.matches?.('button, .simpul.buka');
  // tangan di tepi atas atau bawah lembar yang panjang = menggulir
  function gulir(dt) { if (tekan || di()?.id === 'tutup') return; for (let a = document.elementFromPoint(x, y); a && a !== document.body; a = a.parentElement) if (a.scrollHeight > a.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(a).overflowY)) { const r = a.getBoundingClientRect(), k = (y - r.top) / r.height, v = k < .16 ? k / .16 - 1 : k > .84 ? (k - .84) / .16 : 0; if (v) a.scrollTop += v * 900 * dt; return; } }
  function diam(dt) {
    let k = di(); if (k === lyr) k = G.sasaran?.(x, y) || null; else if (!tombol(k)) k = null;
    if (tekan && !tarik) { if (k !== tekan.el || !tekan.el.isConnected || (sela += dt) > 5) { G.kursor.lepas(); sela = 0; } isiCincin(0); return; } if (tarik && !tombol(k)) k = null;
    if (!sama(k, kunci)) { kunci = k; lama = 0; } if (!k) return isiCincin(0); lama += dt; const perlu = k.id === 'awal' || k.closest?.('#kam') ? 3 : k === 'tokoh' ? .6 : .95; isiCincin(Math.max(0, lama / perlu)); if (lama < perlu) return; lama = -1.1; isiCincin(0); // tombol Dari awal menghapus kemajuan, jadi lebih lama
    if (tarik) { G.kursor.lepas(true); tarik = false; } if (k === 'tokoh') { G.kursor.tekan(); tarik = !!tekan; } else if (k.classList?.contains('tahan')) { G.kursor.tekan(); sela = 0; } else { G.kursor.tekan(); G.kursor.lepas(); }
  }
  G.kursor = {
    get aktif() { return aktif; }, get tarik() { return tarik; }, get pos() { return [x, y]; },
    kamera(h, dt) { if (!h) { if (asal === 'kamera') { this.nyala(false, 'kamera'); tarik = false; kunci = null; isiCincin(0); } return; } if (aktif && asal !== 'kamera') return; if (!aktif) { x = h[0] * innerWidth; y = h[1] * innerHeight; } this.nyala(true, 'kamera'); this.geser(h[0] * innerWidth - x, h[1] * innerHeight - y); gulir(dt); diam(dt); }, get pos() { return [x, y]; },
    nyala(v, dari = 'hp') { if (v === aktif || (!v && asal !== dari)) return; aktif = v; asal = v ? dari : ''; if (v && !x) { x = innerWidth / 2; y = innerHeight * .55; } if (!v && tekan) this.lepas(true); e.classList.toggle('sembunyi', !v); taruh(); },
    geser(dx, dy) { if (!aktif) return; x = Math.max(4, Math.min(innerWidth - 4, x + dx)); y = Math.max(4, Math.min(innerHeight - 4, y + dy)); if (tekan) kirim(tekan.el, 'pointermove'); taruh(); },
    tekan() { if (!aktif || tekan) return; const el = di(); if (!el) return; tekan = { el }; e.classList.add('tekan'); kirim(el, 'pointerdown'); },
    lepas(batal) { if (!tekan) return; const { el } = tekan; tekan = null; e.classList.remove('tekan'); kirim(el, batal ? 'pointercancel' : 'pointerup'); if (!batal && el !== lyr && el.isConnected && di() === el) el.dispatchEvent(new MouseEvent('click', { clientX: x, clientY: y, bubbles: true, cancelable: true })); taruh(); },
    segar: taruh,
  };
}
