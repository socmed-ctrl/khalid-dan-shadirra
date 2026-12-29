// Perintah suara: kalimat menjadi perintah, perintah menjadi gerakan. Dipakai layar game (mik.js) dan HP (gerak.html).
const POLA = [['balik', 'putar balik|putar badan|balik badan|balik arah|berbalik'], ['henti', 'berhenti|henti|stop|setop|diam|tunggu'], ['kanan', '(?:belok |ke |geser )?kanan'], ['kiri', '(?:belok |ke |geser )?kiri'], ['mundur', 'mundur'], ['lompat', 'lompat|loncat|melompat'], ['jongkok', 'jongkok'], ['lari', 'lari|berlari|cepat'], ['jalan', 'jalan|berjalan|maju'], ['oke', 'oke|ok|pilih|ambil|lanjut|buka|tutup|mulai|putar|lihat']];
const SEMUA = new RegExp(`(?<![a-z])(jangan )?(?:${POLA.map(([, p]) => `(${p})`).join('|')})(?:lah|kan)?(?![a-z])`, 'g');
export const SEBUT = { jalan: 'Jalan', lari: 'Lari', henti: 'Berhenti', kanan: 'Belok kanan', kiri: 'Belok kiri', balik: 'Putar balik', mundur: 'Mundur', lompat: 'Lompat', jongkok: 'Jongkok', oke: 'Oke' };
export function baca(teks) { const l = []; for (const m of teks.toLowerCase().replace(/[^a-z ]+/g, ' ').replace(/ +/g, ' ').matchAll(SEMUA)) { const k = POLA[m.slice(2).findIndex(Boolean)][0]; if (!m[1]) l.push(k); else if (['jalan', 'lari', 'mundur'].includes(k)) l.push('henti'); } return l; }
// Jalan terus sampai "berhenti". Belok = condong sebentar, kira-kira 45 derajat di game (1,6 radian per detik).
const BELOK = .49, BALIK = 1.96;
export function buatPerintah() {
  let y = 0, v = 0, x = 0, xs = 0, b = 0, bs = 0, rem = 0;
  return {
    laksana(k, t) { if (k === 'henti') { y = x = 0; rem = t + 1.2; } else if (k === 'jalan' || k === 'lari' || k === 'mundur') { y = { jalan: -.6, lari: -1, mundur: .75 }[k]; v++; rem = 0; } else if (k === 'kanan' || k === 'kiri' || k === 'balik') { const a = k === 'kiri' ? -1 : 1; xs = (a === x && xs > t ? xs : t) + (k === 'balik' ? BALIK : BELOK); x = a; } else { b = { lompat: 2, jongkok: 1, oke: 4 }[k]; bs = t + (b === 1 ? 1.5 : .25); } },
    batal() { y = 0; }, get jalan() { return y; },
    // Gerakan badan didahulukan, suara mengisi yang kosong. v menandai langkah yang berasal dari suara.
    gabung(m, t) { if (t > xs) x = 0; if (t > bs) b = 0; if (t < rem) return { ...m, x: 0, y: 0, b: m.b | b, v: 0 }; const badan = Math.abs(m.y) > .1; return { ...m, x: Math.abs(m.x) > .1 ? m.x : x, y: badan ? m.y : y, b: m.b | b, v: !badan && y ? v : 0 }; },
  };
}
// Pendengar dari peramban. saat(perintah), kabar(kalimat, galat). lewati(perintah, teks) = benar bila itu suara dari game sendiri.
export function buatPendengar({ saat, kabar, lewati = () => false }) {
  let R = null, nyala = false, gagal = 0, mulaiT = 0, tunda = 0; const hidup = () => { clearTimeout(tunda); if (!nyala || document.hidden || R) return;
    const K = window.SpeechRecognition || window.webkitSpeechRecognition, r = R = new K(); let sudah = [], dasar = 0; r.lang = 'id-ID'; r.interimResults = true; r.continuous = !/Android/.test(navigator.userAgent); r.maxAlternatives = 1; mulaiT = performance.now();
    r.onstart = () => { if (R === r) kabar('Mendengarkan'); };
    // Satu ucapan bisa datang terpecah dalam beberapa hasil ("belok", " kanan"), jadi semua yang belum selesai disatukan dulu
    const jalankan = (teks, selesai) => { const l = baca(teks); let k = 0; while (k < sudah.length && l[k] === sudah[k]) k++; if (k < sudah.length && !selesai) return; for (; k < l.length; k++) { sudah[k] = l[k]; if (!lewati(l[k], teks)) saat(l[k]); } };
    r.onresult = e => { if (R !== r) return; gagal = 0; for (; dasar < e.results.length && e.results[dasar].isFinal; dasar++) { jalankan(e.results[dasar][0].transcript, true); sudah = []; } let teks = ''; for (let i = dasar; i < e.results.length; i++) teks += e.results[i][0].transcript + ' '; if (teks) jalankan(teks, false); };
    r.onerror = e => { if (R !== r) return; if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { mati(); kabar('Izin mikrofon ditolak. Izinkan mikrofon untuk halaman ini, lalu coba lagi.', true); } else if (e.error === 'audio-capture') { mati(); kabar('Mikrofon tidak ditemukan di perangkat ini.', true); } else if (e.error === 'language-not-supported') { mati(); kabar('Peramban ini belum mengenal bahasa Indonesia. Pakai Chrome.', true); } else if (e.error === 'network' && ++gagal > 2) kabar('Pengenal suara tidak tersambung. Periksa internet.'); };
    r.onend = () => { if (R !== r) return; R = null; if (nyala) tunda = setTimeout(hidup, performance.now() - mulaiT < 700 || gagal ? Math.min(6000, 800 * (gagal + 1)) : 120); };
    try { r.start(); } catch (e) { console.warn(e); R = null; tunda = setTimeout(hidup, 1500); } };
  function mati() { nyala = false; clearTimeout(tunda); const r = R; R = null; try { r?.abort(); } catch { } }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { const r = R; R = null; try { r?.abort(); } catch { } } else hidup(); });
  return { mulai() { if (nyala) return true; if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) { kabar('Peramban ini belum bisa mendengar perintah. Pakai Chrome, Edge, atau Safari.', true); return false; } nyala = true; gagal = 0; kabar('Menyiapkan mikrofon'); hidup(); return true; }, mati, get nyala() { return nyala; } };
}
export const gemaVideo = (k, teks) => !(teks.trim().split(/\s+/).length <= 2 && (k === 'oke' || k === 'henti')); // selama video, hanya kalimat pendek "tutup" atau "oke" yang dianggap perintah pemain
