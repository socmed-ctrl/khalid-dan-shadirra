// Penghubung layar game dan HP pemain di rumah lain. Relay hanya mempertemukan; gambar, suara, dan gerakan lalu lewat WebRTC langsung.
// Bila jaringan menolak sambungan langsung, gerakan tetap lewat relay tetapi gambar tidak bisa dikirim.
const lokal = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), RELAY = lokal ? `ws://${location.host}` : 'wss://pongo.tail43bc0a.ts.net:10000', POTONG = 330, SEPI = 6500;
const acak = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), v => 'abcdefghijklmnopqrstuvwxyz234567'[v & 31]).join('');
export const kodeBaru = () => acak(9), AKHIRAN = { alid: 'k', sha: 's' };
// peran 'game' atau 'pad'. Kejadian: saat.masuk(), saat.lepas(), saat.pesan(o), saat.media(stream), saat.status(teks), saat.penuh()
export class Jarak {
  constructor(peran, ruang, { saat = {}, media = null, video = true } = {}) { Object.assign(this, { peran, ruang, saat, media, video, id: acak(8), lawan: null, dengar: 0, potong: {}, mati: false, jeda: 1000, coba: 0, n: 0, nl: -1 }); this.game = peran === 'game'; this.buka(); this.detak = setInterval(() => this.periksa(), 1500); }
  get langsung() { return this.dc?.readyState === 'open'; }
  buka() {
    if (this.mati) return; const w = this.w = new WebSocket(`${RELAY}/ws?role=${this.peran}&r=${this.ruang}&t=1`), batas = setTimeout(() => w.close(), 9000);
    w.onopen = () => { clearTimeout(batas); this.jeda = 1000; this.saat.relay?.(true); if (!this.game) this.lewat({ halo: 1, v: this.video ? 1 : 0 }); };
    w.onmessage = e => this.terima(e.data); w.onclose = e => { clearTimeout(batas); if (w !== this.w || this.mati) return; this.saat.relay?.(false); if (e.code === 4009) this.saat.penuh?.(); setTimeout(() => this.buka(), this.jeda); this.jeda = Math.min(12000, this.jeda * 1.6); };
  }
  lewat(m) { if (this.w?.readyState === 1) this.w.send(JSON.stringify({ ...m, d: this.id, ...(this.lawan ? { k: this.lawan } : {}) })); }
  // Gerakan: yang terlambat dibuang lewat nomor urut
  kirim(o) { const m = { i: o, n: this.n++, d: this.id }; if (this.langsung) { if (this.dc.bufferedAmount < 20000) this.dc.send(JSON.stringify(m)); } else if (this.lawan) this.lewat(m); }
  // Tampilan: teks panjang, dipotong, hanya lewat jalur langsung
  tampil(s) { const c = this.dt; if (c?.readyState !== 'open' || c.bufferedAmount > 2e6) return false; const P = 15000, k = Math.ceil(s.length / P); for (let i = 0; i < k; i++) c.send((i === k - 1 ? '1' : '0') + s.slice(i * P, i * P + P)); return true; }
  terima(t) {
    if (this.mati) return; let m; try { m = JSON.parse(t); } catch { return; } if (!m || typeof m.d !== 'string' || (m.k && m.k !== this.id)) return;
    if (this.game && m.d !== this.lawan) { if (!m.halo) return; if (this.lawan && performance.now() - this.dengar < SEPI) { this.w?.readyState === 1 && this.w.send(JSON.stringify({ penuh: 1, d: this.id, k: m.d })); return; } this.putus(); this.lawan = m.d; this.nl = -1; this.coba = 0; this.dengar = performance.now(); this.v = !!m.v; this.lewat({ layar: 1 }); this.saat.masuk?.(); this.tawar(); return; }
    if (!this.game) { if (m.penuh) return this.saat.penuh?.(); if (m.layar && m.d !== this.lawan) { if (m.k !== this.id) return; this.tutup(); this.lawan = m.d; this.nl = -1; this.dengar = performance.now(); this.saat.masuk?.(); return; } if (m.d !== this.lawan) return; }
    this.dengar = performance.now(); if (m.pamit) return this.putus(); if (m.rtc) return this.rakit(m.rtc); if (m.i && typeof m.i === 'object') { if (!(m.n > this.nl)) return; this.nl = m.n; this.saat.pesan?.(m.i); }
  }
  periksa() {
    if (this.mati) return; const h = this.game ? { layar: 1 } : { halo: 1, v: this.video ? 1 : 0 }; if (this.langsung) this.dc.send(JSON.stringify({ ...h, d: this.id, k: this.lawan })); if (!this.game || this.lawan) this.lewat(h);
    if (this.lawan && performance.now() - this.dengar > SEPI) this.putus(); else if (this.game && this.lawan && !this.langsung && performance.now() - (this.tT || 0) > 9000 && this.coba < 4) this.tawar();
  }
  tutup() { const p = this.pc; this.pc = this.dc = this.dt = null; p?.close(); this.saat.jalur?.(false); }
  putus() { this.tutup(); if (!this.lawan) return; this.lawan = null; this.saat.lepas?.(); }
  akhiri() { if (this.mati) return; this.lewat({ pamit: 1 }); this.mati = true; clearInterval(this.detak); this.tutup(); this.w?.close(); }
  // --- WebRTC. STUN hanya memberi tahu alamat internet masing-masing supaya dua rumah bisa bertemu.
  siapPc() { this.tutup(); const pc = this.pc = new RTCPeerConnection({ iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] }); pc.onconnectionstatechange = () => { if (pc === this.pc && /failed|closed/.test(pc.connectionState)) this.tutup(); }; return pc; }
  pasang(c) { if (c.label === 'gerak') { c.onopen = () => { this.dc = c; this.saat.jalur?.(true); }; c.onmessage = e => this.terima(e.data); c.onclose = () => { if (this.dc === c) this.tutup(); }; } else { let b = ''; c.onopen = () => { this.dt = c; this.saat.layarSiap?.(); }; c.onmessage = e => { if (typeof e.data !== 'string') return; b += e.data.slice(1); if (b.length > 8e6) b = ''; if (e.data[0] === '1') { const s = b; b = ''; this.saat.tampil?.(s); } }; } }
  async tawar() {
    this.tT = performance.now(); this.coba++; if (!window.RTCPeerConnection) return; const pc = this.siapPc(); try {
      this.pasang(pc.createDataChannel('gerak', { ordered: false, maxRetransmits: 0 })); if (this.v) { this.pasang(pc.createDataChannel('layar')); const s = this.media?.(); if (s) for (const t of s.getTracks()) { const k = pc.addTrack(t, s); if (t.kind === 'video') { t.contentHint = 'motion'; this.atur = async () => { const q = k.getParameters(); if (!q.encodings?.length) return; const h = t.getSettings().height || 1080; q.degradationPreference = 'maintain-framerate'; q.encodings[0].maxBitrate = 2.2e6; q.encodings[0].maxFramerate = 30; q.encodings[0].scaleResolutionDownBy = Math.max(1, h / 600); await k.setParameters(q).catch(() => { }); }; } } }
      await pc.setLocalDescription(await pc.createOffer()); await this.kirimSdp(pc);
    } catch (e) { console.warn('rtc', e); if (pc === this.pc) this.tutup(); }
  }
  async kirimSdp(pc) { if (pc.iceGatheringState !== 'complete') await Promise.race([new Promise(r => pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && r())), new Promise(r => setTimeout(r, 2500))]); if (pc !== this.pc || !this.lawan) return; const s = btoa(JSON.stringify(pc.localDescription)), k = Math.ceil(s.length / POTONG), id = acak(5); for (let i = 0; i < k; i++) { this.lewat({ rtc: [id, i, k, s.slice(i * POTONG, i * POTONG + POTONG)] }); if (i % 25 === 24) await new Promise(r => setTimeout(r, 400)); } }
  async rakit([id, i, k, s]) {
    if (!(k > 0 && k < 200 && i >= 0 && i < k) || typeof s !== 'string') return; if (this.potong.id !== id) this.potong = { id, b: [], n: 0 }; const P = this.potong; if (P.b[i] === undefined) P.n++; P.b[i] = s; if (P.n < k || P.jadi) return; P.jadi = true;
    try { const d = JSON.parse(atob(P.b.join(''))); if (this.game) { if (d.type === 'answer' && this.pc?.signalingState === 'have-local-offer') { await this.pc.setRemoteDescription(d); await this.atur?.(); } return; } if (d.type !== 'offer' || !window.RTCPeerConnection) return; const pc = this.siapPc(); pc.ondatachannel = e => this.pasang(e.channel); pc.ontrack = e => this.saat.media?.(e.streams[0]); await pc.setRemoteDescription(d); await pc.setLocalDescription(await pc.createAnswer()); await this.kirimSdp(pc); } catch (e) { console.warn('rtc', e); this.tutup(); }
  }
}
