// Mengubah 33 titik tubuh (MediaPipe Pose) menjadi perintah game. Murni hitungan, tanpa kamera, supaya bisa diuji di Node.
// Keluaran: x kanan-kiri, y maju (-) mundur (+), b tombol (1 jongkok, 2 lompat), g tangan (1 satu tangan, 2 dua tangan).
const HIDUNG = 0, BAHU = [11, 12], PINGGUL = [23, 24], LUTUT = [25, 26], KAKI = [27, 28], TANGAN = [15, 16];
const { abs, max, min, hypot, exp } = Math, jepit = (v, a = 0, b = 1) => min(b, max(a, v));
// Semua batas memakai satuan u, yaitu panjang badan (bahu ke pinggul) saat ukur awal, jadi sama untuk anak dan orang dewasa.
export const BATAS = { lompat: .16, lompatTanpaKaki: .24, kaki: .1, lompatLari: .32, kakiLari: .2, bedaLari: .13, jongkok: .3, bangun: .17, tahanJongkok: .2, angkat: .13, mundur: .87, pulihMundur: .93, maju: 1.17, pulihMaju: 1.1, geser: .4, geserPenuh: 1.05, miring: .24 };
export function buatPembaca() {
  let dasar = null, contoh = [], hilang = 0, tL = 0, sk = 1, dy = 0, jongkok = false, turunSejak = 0, udara = false, udaraSejak = 0, beku = 0, sisi = 0, ganti = [], arahZ = 0, xh = 0, hipL = 0, vh = 0;
  const O = { siap: false, ukur: 0, ada: false, utuh: false, x: 0, y: 0, b: 0, g: 0, skala: 1, aksi: 'diam' };
  const nol = aksi => { O.x = O.y = O.b = O.g = 0; O.aksi = aksi; ganti = []; sisi = 0; jongkok = udara = false; turunSejak = 0; return O; };
  O.ulang = () => { dasar = null; contoh = []; O.siap = false; O.ukur = 0; sk = 1; dy = arahZ = xh = vh = 0; nol('ukur'); };
  // p: titik ternormal 0..1, rasio: lebar dibagi tinggi gambar, t: detik
  O.baca = (p, rasio, t) => {
    const dt = jepit(t - tL, .001, .2); tL = t; const lihat = i => p && p[i] && (p[i].visibility ?? 1) > .5 && p[i].y > -.05 && p[i].y < 1.05;
    O.ada = !!p && [...BAHU, ...PINGGUL].every(lihat); O.utuh = O.ada && lihat(HIDUNG) && [...LUTUT, ...KAKI].every(lihat);
    if (!O.ada) { hilang += dt; if (hilang > .5) { if (!O.siap) contoh = [], O.ukur = 0; nol('hilang'); } return O; } hilang = 0;
    const tengah = ([a, b]) => ({ x: (p[a].x + p[b].x) / 2 * rasio, y: (p[a].y + p[b].y) / 2 }), bahu = tengah(BAHU), hip = tengah(PINGGUL), badan = hypot(bahu.x - hip.x, bahu.y - hip.y), kakiAda = KAKI.every(lihat), kaki = kakiAda ? [p[27].y, p[28].y] : null, lutut = LUTUT.every(lihat) ? [p[25].y, p[26].y] : null;
    if (!dasar) { // ukur awal: berdiri tegak dan diam sekitar 1,5 detik
      if (!O.utuh) { contoh = []; O.ukur = 0; O.aksi = 'ukur'; return O; }
      contoh.push({ t, bahu, hip, badan, k: kaki }); contoh = contoh.filter(c => t - c.t < 1.5); const r = f => contoh.reduce((s, c) => s + f(c), 0) / contoh.length, u = r(c => c.badan), goyang = max(...contoh.map(c => abs(c.hip.y - r(d => d.hip.y)) + abs(c.hip.x - r(d => d.hip.x)))) / u;
      if (goyang > .16) contoh = contoh.slice(-2); O.ukur = jepit((t - contoh[0].t) / 1.4); O.aksi = 'ukur';
      if (O.ukur >= 1 && contoh.length > 8) { dasar = { u, x: r(c => c.bahu.x), hip: r(c => c.hip.y), bahu: r(c => c.bahu.y), kaki: [r(c => c.k[0]), r(c => c.k[1])] }; dasar.tinggi = (dasar.kaki[0] + dasar.kaki[1]) / 2 - dasar.hip; hipL = hip.y; O.siap = true; O.aksi = 'diam'; }
      return O;
    }
    const D = dasar, u = D.u * sk; vh = vh * .5 + (hipL - hip.y) / u / dt * .5; hipL = hip.y;
    const naikHip = (D.hip - hip.y) / u, naikBahu = (D.bahu - bahu.y) / u, naikKaki = kaki ? kaki.map((y, i) => (D.kaki[i] - y) / u) : null, panjangKaki = kaki ? (max(...kaki) - hip.y) / (D.tinggi * sk) : null;
    O.info = [naikHip, panjangKaki, vh, ...(naikKaki || [])];
    // lompat: pinggul, bahu, dan kedua kaki naik bersama dengan cepat
    // saat lari di tempat badan memantul dan tumit naik bergantian: lompat baru dihitung bila tinggi dan kedua kaki naik sama rata
    const berlari = ganti.length >= 2 && t - ganti.at(-1) < .6;
    if (!udara && t > beku && vh > .9 && (berlari ? naikKaki && naikHip > BATAS.lompatLari && naikBahu > BATAS.lompatLari && min(...naikKaki) > BATAS.kakiLari && abs(naikKaki[0] - naikKaki[1]) < BATAS.bedaLari : naikKaki ? naikHip > BATAS.lompat && naikBahu > BATAS.lompat && min(...naikKaki) > BATAS.kaki : naikHip > BATAS.lompatTanpaKaki && naikBahu > BATAS.lompatTanpaKaki)) { udara = true; jongkok = false; turunSejak = 0; udaraSejak = t; }
    if (udara && (t - udaraSejak > .9 || (t - udaraSejak > .16 && naikHip < .1))) { udara = false; beku = t + .3; }
    // jongkok: pinggul turun dan kaki memendek
    const rendah = -naikHip > (jongkok ? BATAS.bangun : BATAS.jongkok) && (panjangKaki === null || panjangKaki < (jongkok ? .88 : .8)); if (!rendah) { if (jongkok) beku = t + .25; jongkok = false; turunSejak = 0; } else if (!udara) { turunSejak ||= t; if (t - turunSejak >= BATAS.tahanJongkok) jongkok = true; }
    const tenang = !udara && !turunSejak && !(-naikHip > .18 && panjangKaki !== null && panjangKaki < .85) && t > beku;
    // jarak ke kamera: badan mengecil berarti mundur, membesar berarti maju
    if (tenang) { sk += (badan / D.u - sk) * (1 - exp(-dt / .16)); const a = 1 - exp(-dt / .7); D.hip += (hip.y - D.hip) * a; D.bahu += (bahu.y - D.bahu) * a; if (panjangKaki > 1.08) D.tinggi *= 1 + (panjangKaki - 1) * a; if (kaki) D.kaki = D.kaki.map((y, i) => abs(kaki[0] - kaki[1]) / u < BATAS.angkat ? y + (kaki[i] - y) * a : y); }
    O.skala = sk; if (arahZ > 0 ? sk > BATAS.pulihMundur : arahZ < 0 ? sk < BATAS.pulihMaju : true) arahZ = 0; if (sk < BATAS.mundur) arahZ = 1; else if (sk > BATAS.maju) arahZ = -1;
    // jalan di tempat: lutut atau kaki kiri dan kanan bergantian naik
    let beda = 0; if (kaki) beda = (kaki[1] - D.kaki[1] - kaki[0] + D.kaki[0]) / u; if (lutut) { const l = (lutut[1] - lutut[0]) / u; if (abs(l) > abs(beda)) beda = l; } dy += (beda - dy) * (1 - exp(-dt / .035)); const s = dy > BATAS.angkat ? 1 : dy < -BATAS.angkat ? -1 : 0;
    if (udara || jongkok) ganti = []; else if (s && s !== sisi) { sisi = s; ganti.push(t); } ganti = ganti.filter(v => t - v < 1.6); let jalan = 0; if (ganti.length >= 2 && t - ganti.at(-1) < .75) { const jeda = (ganti.at(-1) - ganti[0]) / (ganti.length - 1); jalan = jepit(.42 / max(.2, jeda), .6, 1); }
    // kanan dan kiri: geser badan atau miring. Gambar kamera tidak dicermin, jadi kanan pemain ada di kiri gambar.
    const geser = (D.x - bahu.x) / D.u, miring = (hip.x - bahu.x) / u, kuat = (v, a, b) => Math.sign(v) * jepit((abs(v) - a) / (b - a)); let x = kuat(geser, BATAS.geser, BATAS.geserPenuh); const m = kuat(miring, BATAS.miring, .6); if (abs(m) > abs(x)) x = m; xh += (x - xh) * (1 - exp(-dt / .09));
    const ty = TANGAN.filter(i => lihat(i) && p[i].y < p[HIDUNG].y - .1 * u).length;
    O.x = abs(xh) < .08 ? 0 : +xh.toFixed(2); O.y = jongkok ? 0 : jalan && arahZ <= 0 ? -jalan : arahZ > 0 ? .75 : arahZ < 0 ? -.7 : 0; O.b = (jongkok ? 1 : 0) | (udara ? 2 : 0); O.g = ty;
    O.aksi = udara ? 'lompat' : jongkok ? 'jongkok' : O.y > 0 ? 'mundur' : O.y < 0 ? 'jalan' : O.x ? (O.x > 0 ? 'kanan' : 'kiri') : ty ? 'tangan' : 'diam'; return O;
  };
  return O;
}
