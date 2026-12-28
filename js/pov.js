// Mode petualang: pandangan mata sendiri, melompat dari pijakan ke pijakan. Sebagian pijakan rapuh. Salah injak = ulang dari awal.
// Tiap level punya tempat, bentuk pijakan, dan cara menebak sendiri. Level 3 berjalan di jembatan sungai yang sesungguhnya.
import * as THREE from 'three';
import { G } from './main.js';
import { stik } from './stikHP.js';
import { acak, lerp, jepit, gabung, mat, PI, sin, cos } from './alat.js';
import { U, jala, warnaTitik } from './bahan.js';
import { jalurX, tinggi, K, AIR } from './dunia.js';
import { J, V3, b, tabung, pipa, sampai } from './misi.js';
import { pijar } from './satwa.js';
const $ = i => document.getElementById(i), TINGGI = 60, MATA = 1.28, kotak = (x, y, z, a, c, d, w, rx = 0, ry = 0, rz = 0) => [new THREE.BoxGeometry(a, c, d), mat(x, y, z, 1, 1, 1, rx, ry, rz), w];
// n = langkah, L = lajur, bahaya = baris yang punya pijakan rapuh, cara = petunjuk, lantai = [warna dekat, warna jauh, kedalaman]
export const POV = [
  { teks: 'Loncat di atas jamur segar', bentuk: 'jamur', cara: 'lihat', n: 8, L: 2, bahaya: 2, lantai: ['#a9c95a', '#7f9f45', -1.5], tepi: 'bukit' },
  { teks: 'Ikuti jejak kaki di kayu', bentuk: 'gelondong', cara: 'jejak', n: 9, L: 2, bahaya: 5, lantai: ['#6f9a58', '#3f6f4a', -1.1], tepi: 'bukit' },
  { teks: 'Injak kayu yang kuat', bentuk: 'kayu', cara: 'lihat', n: 10, L: 2, bahaya: 3, jembatan: 1 },
  { teks: 'Hindari batu yang bergoyang', bentuk: 'batu', cara: 'goyang', n: 10, L: 2, bahaya: 4, lantai: ['#f3d9b0', '#e8c39a', -13], tepi: 'pilar' },
  { teks: 'Ingat papan yang menyala merah', bentuk: 'papan', cara: 'ingat', n: 10, L: 2, bahaya: 4, lantai: ['#ffffff', '#c9b9dc', -7], tepi: 'pilar', tali: 1 },
  { teks: 'Awas bulu babi di atas batu', bentuk: 'karang', cara: 'lihat', n: 10, L: 3, bahaya: 6, ganda: 1, lantai: ['#6fe3d8', '#2a93cf', -.55], tepi: 'bukit' },
  { teks: 'Hindari papan berlumut', bentuk: 'titian', cara: 'dekat', n: 10, L: 3, bahaya: 6, ganda: 1, lantai: ['#8fae86', '#4f8478', -.9], tepi: 'bukit', tali: 1 },
  { teks: 'Loncat saat gelembungnya besar', bentuk: 'gelembung', cara: 'waktu', n: 10, L: 2, bahaya: 0, lantai: ['#f2e6c0', '#8fd0dc', -3.2], tepi: 'bukit' },
  { teks: 'Cari papan yang tidak retak', bentuk: 'geladak', cara: 'dekat', n: 11, L: 3, bahaya: 7, ganda: 1, lantai: ['#7fa39a', '#3f7f96', -4], tepi: 'bukit', tali: 1 },
  { teks: 'Ingat kristal yang merah', bentuk: 'kristal', cara: 'ingat', n: 10, L: 3, bahaya: 6, ganda: 1, lantai: ['#3f4f94', '#1f3270', -3.4], tepi: 'bukit' },
];
// ---------- bentuk pijakan. Permukaan atas di y = 0. p = lebar, d = panjang. Mengembalikan [badan, petunjuk rapuh]
const retakan = (p, d, w = '#33201a') => [[-.3, -.32, .5], [-.12, -.02, -.45], [.1, .22, .55], [-.02, .36, -.7], [.24, -.12, -.3]].map(([x, z, a]) => kotak(x * p, .006, z * d, .035, .012, d * .36, w, 0, a, 0));
const bilah = (p, d, w, buruk, R) => [-1, 0, 1].flatMap(i => { const c = w[(i + 1 + (R() * 2 | 0)) % w.length], z = i * d * .335; return buruk && !i ? [kotak(-p * .31, -.075, z, p * .36, .1, d * .3, c, 0, .08, -.16), kotak(p * .33, -.07, z, p * .32, .1, d * .3, c, 0, -.1, .15)] : [kotak((R() - .5) * .05, -.06, z, p, .12, d * .31, c, 0, (R() - .5) * .03, 0), b(-p * .44, .004, z, .028, .012, .028, '#5b4a3c'), b(p * .44, .004, z, .028, .012, .028, '#5b4a3c')]; });
const tapak = (x, z, a, w = '#5a3420') => [[0, 0, .1, .085], [-.105, -.1, .036, .045], [-.037, -.145, .038, .048], [.037, -.145, .038, .048], [.105, -.1, .036, .045]].map(([u, v, r, s]) => b(x + (u * cos(a) + v * sin(a)) * 1.25, .008, z + (v * cos(a) - u * sin(a)) * 1.25, r * 1.25, .012, s * 1.25, w, 0, a, 0));
const BENTUK = {
  jamur: (p, d, buruk, R, t) => buruk ? [[tabung(0, t / 2 - .15, 0, .13, .2, -t, '#cbb898', 0, 0, .07), b(0, -.2, 0, .5, .2, .48, '#94816c', .1, 0, .16), b(.3, -.28, .1, .2, .14, .3, '#7d6b58', 0, 0, .5), b(-.2, -.02, .14, .14, .02, .1, '#6f5e4c', 0, .4, .16), b(.12, -.05, -.2, .1, .02, .13, '#6f5e4c', 0, 0, .16)]] : [[tabung(0, t / 2 - .15, 0, .24, .34, -t, '#fff1d6'), b(0, -.2, 0, .66, .2, .64, '#ef5a4c'), tabung(0, -.25, 0, .56, .34, .1, '#ffe3c2'), ...[[.3, .1, .12], [-.26, .22, .1], [-.06, -.28, .13], [.02, .02, .09], [-.38, -.12, .08], [.34, -.28, .08]].map(([x, z, r]) => b(x, -.2 + .2 * Math.sqrt(Math.max(.05, 1 - (x / .66) ** 2 - (z / .64) ** 2)), z, r, .025, r, '#fffaf0'))]],
  gelondong: (p, d, buruk, R, t, jejak) => { const r = Math.min(p, d) * .5; return [[tabung(0, t / 2 - .05, 0, r, r * 1.08, -t, '#7d5638'), tabung(0, -.03, 0, r * .95, r * .95, .06, '#d9b07a'), ...[.74, .5, .26].map((k, i) => [new THREE.TorusGeometry(r * k, .012, 5, 26), mat(0, .001, 0, 1, 1, 1, PI / 2), '#b98a55']), b(r * .8, -.12, r * .5, .16, .08, .14, '#6fa04a'), b(-r * .9, -.2, -.1, .12, .1, .2, '#7fb052'), ...(jejak ? [...tapak(-.15, .16, .1), ...tapak(.14, -.16, -.12)] : [])]]; },
  kayu: (p, d, buruk, R) => [[...bilah(p, d, buruk ? ['#8f8272', '#83766a'] : ['#c08a55', '#b27b48', '#c99561'], buruk, R)], buruk ? retakan(p, d) : null],
  papan: (p, d, buruk, R) => [bilah(p, d, ['#b98a66', '#a87a5a', '#c2946e'], 0, R)],
  titian: (p, d, buruk, R) => [bilah(p, d, ['#a58a66', '#97805e', '#b09670'], 0, R), buruk ? [[-.3, -.25, .22], [.05, .1, .3], [.32, -.2, .2], [-.24, .3, .2], [.3, .32, .18]].map(([x, z, r]) => b(x * p, .0, z * d, r * p, .035, r * d * 1.1, '#4fa83a')) : null],
  geladak: (p, d, buruk, R) => [bilah(p, d, ['#6f8078', '#61746f', '#7c8a7c'], 0, R), buruk ? [...retakan(p, d, '#101c22'), b(.08 * p, .004, .05 * d, .15 * p, .012, .12 * d, '#101c22')] : null],
  batu: (p, d, buruk, R, t) => { const r = Math.min(p, d) * .5; return [[tabung(0, -.16, 0, r, r * .92, .32, '#9d968c', 0, R() * 3), tabung(0, t / 2 - .3, 0, r * .72, r * 1.25, -t, '#8a8178'), ...(buruk ? [] : [b(0, -.015, 0, r * .96, .03, r * .94, '#a9a298'), b(-r * .5, .0, r * .35, .2, .035, .16, '#8fb257'), b(r * .55, 0, -r * .3, .16, .03, .2, '#7fa54c')])]]; },
  karang: (p, d, buruk, R, t) => { const r = Math.min(p, d) * .5, l = [b(0, -.3, 0, r * 1.05, .3, r * .98, '#d9c4a0'), tabung(0, -.02, 0, r * .72, r * .9, .05, '#e6d4b2'), b(r * .7, -.22, .2, .16, .12, .15, '#c9b08a')]; if (buruk) { l.push(b(0, .15, 0, .22, .18, .22, '#3b2350')); for (let i = 0; i < 46; i++) { const y = 1 - (i + .5) / 46 * 1.25, a = i * 2.4, s = Math.sqrt(1 - y * y), m = new THREE.Matrix4().compose(new V3(cos(a) * s * .3, .15 + y * .28, sin(a) * s * .3), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), new V3(cos(a) * s, y, sin(a) * s)), new V3(1, 1, 1)); l.push([new THREE.ConeGeometry(.02, .36, 5), m, i % 3 ? '#4b2d66' : '#6f4590']); } } return [l]; },
  kristal: (p, d, buruk, R, t) => { const r = Math.min(p, d) * .5, h = (x, z, q, y, w, a = 0) => [new THREE.CylinderGeometry(q, q * .7, y, 6), mat(x, -y / 2, z, 1, 1, 1, 0, a, 0), w]; return [[h(0, 0, r, .5, '#7fe0f4'), [new THREE.ConeGeometry(r * .7, 1.6, 6), mat(0, -1.25, 0, 1, 1, 1, PI, 0, 0), '#4f9fe0'], [new THREE.CylinderGeometry(r * .78, r * .78, .02, 6), mat(0, .004, 0), '#c4f6ff'], [new THREE.ConeGeometry(.1, .3, 6), mat(r * .9, -.3, 0, 1, 1, 1, 0, 0, -.7), '#a58cff'], [new THREE.ConeGeometry(.09, .26, 6), mat(-r * .85, -.34, .2, 1, 1, 1, 0, 0, .8), '#a58cff']]]; },
};
const bahanGelembung = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n,v; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 n,v; void main(){ vec3 m=normalize(n); float d=max(0.,dot(m,normalize(v))), f=pow(1.-d,1.8), k=smoothstep(.95,.985,dot(m,normalize(vec3(-.45,.7,.55)))); vec3 c=mix(vec3(.55,.9,1.),vec3(1.,.72,.95),.5+.5*sin(d*9.)); gl_FragColor=vec4(mix(c,vec3(1.),k),.2+f*.65+k*.6); }' });
// lantai luas di bawah pijakan: air, kabut, atau pasir. Memudar ke warna kabut
const bahanLantai = ([a, c]) => new THREE.ShaderMaterial({ uniforms: { t: U.uWaktu, a: { value: new THREE.Color(a) }, c: { value: new THREE.Color(c) }, k: { value: new THREE.Color() }, j: { value: new THREE.Vector2() }, g: { value: 1 } }, vertexShader: 'varying vec3 w; varying float l; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; p=viewMatrix*p; l=-p.z; gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 w; varying float l; uniform vec3 a,c,k; uniform vec2 j; uniform float t,g; void main(){ vec2 p=w.xz; float n=sin(p.x*.9+t*.6+sin(p.y*.7))*sin(p.y*1.1-t*.5)+.5*sin(p.x*2.1-p.y*1.6+t*.9); vec3 q=mix(a,c,smoothstep(3.,26.,l)); q*=.93+.09*n; q=mix(q,vec3(1.),smoothstep(1.02,1.35,n)*.28*smoothstep(40.,6.,l)); gl_FragColor=vec4(mix(q*g,k,smoothstep(j.x,j.y,l)),1.); \n#include <colorspace_fragment>\n }' });
const BILAH = { kayu: 1, papan: 1, titian: 1, geladak: 1 };
// ---------- bangun tempat
function bangunTempat(A, O, jarak, lebar) {
  const g = new THREE.Group(), R = acak(Math.random() * 1e6 | 0), dalam = A.lantai?.[2] ?? AIR - O.y, akhir = -(A.n + 1) * jarak; g.position.copy(O); G.scene.add(g); const S = [], pinjam = new Set();
  // baris rapuh dipilih acak, tidak pernah baris pertama
  const baris = Array.from({ length: A.n - 1 }, (_, i) => i + 1).map(r => [R(), r]).sort((x, y) => x[0] - y[0]).slice(0, A.bahaya).map(x => x[1]), rapuh = new Set(); baris.forEach((r, i) => { const l = R() * A.L | 0; rapuh.add(r * 9 + l); if (A.ganda && A.L > 2 && i % 2) rapuh.add(r * 9 + (l + 1 + (R() * 2 | 0)) % 3); });
  const naik = z => A.jembatan ? .75 * (1 - Math.min(1, Math.abs(z / akhir * 2 - 1)) ** 2) : 0, p = lebar * (BILAH[A.bentuk] ? .93 : .86), d = jarak * (BILAH[A.bentuk] ? .8 : .72);
  for (let r = 0; r < A.n; r++) { const aman = []; for (let l = 0; l < A.L; l++) if (!rapuh.has(r * 9 + l)) aman.push(l); const jejak = aman[R() * aman.length | 0];
    for (let l = 0; l < A.L; l++) { const buruk = rapuh.has(r * 9 + l), s = { r, l, buruk, g: new THREE.Group(), tk: 9, jatuh: 0, buka: 1, fase: r * .31 + l / A.L }; const z = -(r + 1) * jarak; s.x = (l - (A.L - 1) / 2) * lebar; s.y = naik(z); s.z = z; s.g.position.set(s.x, s.y, z);
      if (A.bentuk === 'gelembung') { const m = new THREE.Mesh(new THREE.SphereGeometry(.68, 28, 20), bahanGelembung()); m.position.y = -.58; m.scale.y = .85; s.g.add(m); }
      else { const [bd, tj] = BENTUK[A.bentuk](p, d, buruk, R, dalam, A.cara === 'jejak' && l === jejak); J(bd, s.g, .008); if (tj) { s.petunjuk = jala(gabung(tj), warnaTitik, { bayang: false }); s.g.add(s.petunjuk); } }
      // tanda silang merah: dipakai saat mengingat dan saat dibantu
      const t = s.tanda = new THREE.Mesh(gabung([[new THREE.CylinderGeometry(p * .42, p * .42, .02, 26), mat(0, .03, 0, 1, 1, Math.min(1, d / p)), '#ff3b30'], kotak(0, .05, 0, p * .56, .02, .1, '#ffffff', 0, PI / 4, 0), kotak(0, .05, 0, p * .56, .02, .1, '#ffffff', 0, -PI / 4, 0)]), new THREE.MeshBasicMaterial({ vertexColors: true })); t.visible = false; s.g.add(t); g.add(s.g); S.push(s); } }
  // pagar tali
  if (A.tali || A.jembatan) { const l = [], X = lebar * A.L / 2 + .12, m = 7; for (const s of [-1, 1]) { const q = []; for (let i = 0; i <= m; i++) { const z = lerp(-jarak * .3, akhir + jarak * .3, i / m), y = naik(z); l.push(tabung(s * X, y + .3, z, .055, .07, 1.3, A.bentuk === 'geladak' ? '#50635e' : '#8d5f3a')); q.push([s * X, y + .9, z]); if (i < m) q.push([s * X, naik(z) + .72, z + akhir / m / 2]); } l.push(pipa(q, .035, '#e2c38c', 70), pipa(q.map(([x, y, z]) => [x, y - .82, z]), .04, '#8d5f3a', 70)); } J(l, g, .008); }
  let lantai = null; if (!A.jembatan) {
    lantai = new THREE.Mesh(new THREE.CircleGeometry(400, 64), bahanLantai(A.lantai)); lantai.rotation.x = -PI / 2; lantai.position.y = dalam; g.add(lantai);
    const rumput = K.rumput, l = [], X = lebar * A.L / 2 + 1.1; for (const [z, s] of [[1.5, 1], [akhir - 1.9, 1.15]]) l.push(tabung(0, dalam / 2 - .06, z, 2.5 * s, 3 * s, -dalam + .1, K.batu), b(0, -.12, z, 2.6 * s, .16, 2.6 * s, rumput[1]), b(1.6, .05, z + .9, .4, .3, .36, K.batu), b(-1.8, 0, z - .8, .3, .24, .34, K.batu));
    const pasang = [...new Map(G.D.pohon.map(q => [q.a.geometry.uuid, q])).values()], dudukan = []; const pilar = A.tepi === 'pilar';
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, x = s * (X + 2.6 + R() * 11), z = 5 - i / 26 * (24 - akhir) - R() * 2; if (pilar) { const y = lerp(dalam * .5, -.6, R()), r = 1.1 + R() * 1.1; l.push(tabung(x, (y + dalam) / 2, z, r * .85, r * 1.25, y - dalam + .2, K.batu), b(x, y, z, r * 1.02, .28, r * 1.02, rumput[i % 3])); dudukan.push([x, y + .05, z]); } else { const r = 2 + R() * 2.4; l.push(b(x, dalam - .1, z, r * 1.3, .5 + R() * .5, r, rumput[i % 3])); dudukan.push([x, dalam + .3, z]); if (i % 3 === 0) l.push(b(x - s * r * .9, dalam + .15, z + 1, .5, .4, .45, K.batu)); } }
    if (!K.laut && !pilar && !K.pesisir) for (let i = 0; i < 16; i++) { const x = (R() - .5) * 2 * (X + 6), z = R() * akhir; if (Math.abs(x) < X) continue; if (A.bentuk !== 'jamur') l.push([new THREE.CylinderGeometry(.42, .4, .03, 16, 1, false, 0, 5.7), mat(x, dalam + .04, z, 1, 1, 1, 0, R() * 6), '#5fa94f']); }
    J(l, g, .012);
    const M = new THREE.Object3D(), per = pasang.map(() => []); dudukan.forEach((q, i) => pasang.length && per[i % pasang.length].push(q)); pasang.forEach((q, i) => { const n = per[i].length; if (!n) return; for (const k of ['a', 'b']) { const m = new THREE.InstancedMesh(q[k].geometry, q[k].material, n); pinjam.add(q[k].geometry); per[i].forEach(([x, y, z], e) => { M.position.set(x, y, z); M.rotation.set(0, x * 7 + z, 0); M.scale.setScalar((pilar ? .5 : .72) + (e * .37 % .35)); M.updateMatrix(); m.setMatrixAt(e, M.matrix); if (q[k].instanceColor) { const w = new THREE.Color(); q[k].getColorAt(q.i, w); m.setColorAt(e, w); } }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); } });
  }
  // cincin di pijakan yang dipilih dan cahaya di seberang
  const cincin = new THREE.Mesh(new THREE.TorusGeometry(Math.min(p, d) * .46, .035, 8, 40), new THREE.MeshBasicMaterial({ color: '#ffd23c', transparent: true })); cincin.rotation.x = PI / 2; g.add(cincin);
  const cahaya = new THREE.Sprite(new THREE.SpriteMaterial({ map: pijar(), color: '#ffe08a', blending: THREE.AdditiveBlending, depthWrite: false })); cahaya.scale.setScalar(4.5); cahaya.position.set(0, 1.2, akhir - 2.4); g.add(cahaya);
  return { g, S, lantai, cincin, akhir, dalam, naik, buang() { G.scene.remove(g); g.traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.geometry && !o.isSprite && !pinjam.has(o.geometry)) o.geometry.dispose(); }); } };
}
// sepasang tangan di tepi pandangan
const LENGAN = { alid: ['#2c7a58', '#f6c49e'], sha: ['#fff1ea', '#f6c49e'] };
function buatTangan(n) { const g = new THREE.Group(), [w, k] = LENGAN[n]; for (const s of [-1, 1]) { const t = new THREE.Group(); J([b(0, 0, 0, .062, .052, .075, k), b(-s * .05, .012, -.02, .024, .022, .04, k, 0, s * .5, 0), tabung(s * .03, -.035, .13, .05, .075, .22, w, 1.32, 0, s * .25)], t, .003); t.position.set(s * .33, -.27, -.52); t.userData = { s }; g.add(t); } G.scene.add(g); return g; }
const halusLompat = k => k * k * (3 - 2 * k), layarGelap = v => $('vr').classList.toggle('gelap', v);
// ---------- jalankan. i = level. Selesai saat pemain sampai di seberang
export async function pov(i) {
  const A = POV[i], jb = A.jembatan ? G.D.jembatan : null, jarak = jb ? 14.6 / (A.n + 1) : 1.62, lebar = jb ? 1.2 : 1.42;
  // pintu masuk di jalan
  const zP = jb ? -17.3 : (Math.min(...K.temu.map(t => t[1])) + K.lokasi) / 2, xP = jalurX(zP), yP = G.D.tinggiPijak(xP, zP), pintu = new THREE.Group(); pintu.position.set(xP, yP, zP); G.scene.add(pintu);
  if (!jb) { J([[new THREE.TorusGeometry(1.35, .11, 12, 48), mat(0, 1.35, 0), '#ffd257'], ...[0, 1, 2, 3, 4, 5, 6].map(k => b(cos(k * .9) * 1.35, 1.35 + sin(k * .9) * 1.35, .06, .16, .16, .1, ['#ff8fb3', '#7fd3f7', '#9be07a'][k % 3]))], pintu); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: pijar(), color: '#9fe8ff', blending: THREE.AdditiveBlending, depthWrite: false })); s.position.y = 1.35; s.scale.setScalar(4); pintu.add(s); }
  G.tugas(i, jb ? 'Ikuti jalan ke jembatan' : 'Masuk ke lingkaran cahaya', { x: xP, z: zP }); await sampai(xP, zP, 1.9); G.kendali = false; G.tuju = null; G.bunyi.tumbuh();
  let vr = $('vr'); if (!vr) { vr = document.createElement('div'); vr.id = 'vr'; document.body.append(vr); } vr.className = 'gelap'; vr.innerHTML = '<b>Mode petualang</b>'; await G.tunggu(.7);
  const O = jb ? new V3(jb.x, 7.22, -16.7) : new V3(xP, TINGGI, zP), W = bangunTempat(A, O, jarak, lebar), P = G.pemain, Q = G.teman, tangan = { alid: buatTangan('alid'), sha: buatTangan('sha') }; const sembunyi = jb ? [jb.m, ...G.satwa.filter(s => s.id === 'kodok').map(s => s.g)].filter(o => o.visible) : []; sembunyi.forEach(o => o.visible = false); G.scene.remove(pintu);
  P.g.visible = false; Q.g.position.set(O.x + .7, jb ? G.D.tinggiPijak(O.x + .7, O.z + W.akhir - 1.3) : O.y + .03, O.z + W.akhir - (jb ? 1.3 : 1.9)); Q.arah = Q.g.rotation.y = 0; Q.kecepatan.set(0, 0, 0); Q.laju = 0; Q.udara = false;
  let beres; const janji = new Promise(ok => beres = ok), c = { x: 0, y: 0, z: 0, yaw: 0, pitch: -.36, roll: 0, turun: 0 }, tengah = (A.L - 1) / 2, ambil = (r, l) => W.S[r * A.L + l];
  const pn = G.panel('', `<div class="baris">${Array.from({ length: A.L }, (_, l) => `<button class="langkah" data-l="${l}" aria-label="${['Kiri', 'Kanan', 'Tengah'][A.L === 2 ? l : [0, 2, 1][l]]}"><svg viewBox="0 0 24 24"><path d="M12 3l8 9h-5v9H9v-9H4z" transform="rotate(${(l - tengah) * (A.L === 2 ? 70 : 38)} 12 12)" fill="currentColor"/></svg></button>`).join('')}</div>`), tb = [...pn.querySelectorAll('.langkah')];
  const terbuka = (s, t) => { const f = (t * .27 + s.fase) % 1; return f < .56 ? 1 : f < .64 ? 1 - (f - .56) / .08 : f < .92 ? 0 : (f - .92) / .08; };
  const berdua = () => G.dua?.aktif && G.dua.pad.alid.ada && G.dua.pad.sha.ada, giliran = () => berdua() ? ['alid', 'sha'][(M.baris + 1) % 2] : G.dua?.aktif ? ['alid', 'sha'].find(n => G.dua.pad[n].ada) || P.siapa : P.siapa;
  const tulis = () => G.tugas(i, (berdua() ? `Giliran ${giliran() === 'alid' ? 'Khalid' : 'Shadirra'}. ` : '') + A.teks, null, M.baris + 1, A.n);
  const M = G.pov = {
    baris: -1, n: A.n, L: A.L, lajur: 0, jatuh: 0, bantu: false, sibuk: true, t: 0, sinar: 0, y: O.y, selesai: false, cara: A.cara,
    aman() { if (M.sibuk || M.selesai || M.baris >= A.n - 1) return -1; const c = Array.from({ length: A.L }, (_, l) => l).filter(l => { const s = ambil(M.baris + 1, l); return A.cara === 'waktu' ? terbuka(s, M.t + .5) > .9 && terbuka(s, M.t + .8) > .9 : !s.buruk; }); return c.includes(M.lajur) ? M.lajur : c.length ? c[0] : -1; },
    boleh: n => !berdua() || giliran() === n,
    pilih(l) { l = jepit(l, 0, A.L - 1); if (l !== M.lajur) G.bunyi.kecil(); M.lajur = l; tb.forEach((e, k) => { e.classList.toggle('kini', k === l); }); if (stik.ada || stik.paksa) stik.sorot(tb[l]); },
    geser(s) { M.pilih(M.lajur + s); },
    tombol(k) { if (k === 'KeyA' || k === 'ArrowLeft') return M.geser(-1), true; if (k === 'KeyD' || k === 'ArrowRight') return M.geser(1), true; if (k === 'Space' || k === 'KeyW' || k === 'ArrowUp' || k === 'Enter') return M.loncat(), true; return false; },
    ketuk(x) { let m = 1e9, k = M.lajur; if (M.baris >= A.n - 1) return; for (let l = 0; l < A.L; l++) { const s = ambil(M.baris + 1, l), v = new V3(O.x + s.x, O.y + s.y, O.z + s.z).project(G.cam), d = Math.abs((v.x * .5 + .5) * innerWidth - x); if (d < m) { m = d; k = l; } } M.pilih(k); M.loncat(); },
    async loncat(l = M.lajur) {
      if (M.sibuk || M.selesai) return; M.sibuk = true; M.pilih(l); const s = ambil(M.baris + 1, l), x0 = c.x, y0 = c.y, z0 = c.z; G.bunyi.lompat();
      await G.gerak(.52, k => { c.x = lerp(x0, s.x, k); c.z = lerp(z0, s.z, k); c.y = lerp(y0, s.y, k) + sin(k * PI) * .42; }, 'lin');
      if (s.buruk || (A.cara === 'waktu' && terbuka(s, M.t) < .35)) return gagal(s);
      s.tk = 0; s.kena = true; M.baris++; G.bunyi.langkah(); G.bunyi.sentuh(M.baris); G.percik(di(s), ['#ffd257', '#ffffff'], 7, { v: 1, y: 1.4 }); if (M.baris < A.n - 1) { tulis(); M.sibuk = false; return; }
      M.selesai = true; tulis(); await G.tunggu(.35); const a = [c.x, c.y, c.z]; G.bunyi.lompat(); await G.gerak(.6, k => { c.x = lerp(a[0], 0, k); c.z = lerp(a[2], W.akhir - .2, k); c.y = lerp(a[1], 0, k) + sin(k * PI) * .45; }, 'lin'); G.bunyi.menang(); Q.lakukan('sorak', 2.4); for (let k = 0; k < 3; k++) G.percik(new V3(O.x + (k - 1) * .8, O.y + 1.6, O.z + W.akhir - 1.8), ['#ffd257', '#ff8fb3', '#7fd3f7', '#9be07a'], 16, { v: 2.4, y: 3 }); await G.bicara('vrMenang'); beres();
    },
  };
  const di = s => new V3(O.x + s.x, O.y + s.y + .1, O.z + s.z);
  async function gagal(s) {
    M.jatuh++; G.bunyi.kartu(); G.bunyi.daun(); s.tk = 0; G.percik(di(s), A.bentuk === 'gelembung' ? ['#dff8ff', '#ffffff'] : ['#8a6a4a', '#d9b88a'], 16, { v: 1.4, y: 1.6, sebar: .8 }); const x0 = c.x; await G.gerak(.32, k => { c.x = x0 + sin(k * 26) * .03; s.g.rotation.z = sin(k * 30) * .07; }, 'lin');
    G.bunyi.salah(); s.jatuh = .001; const y0 = c.y, h = Math.max(W.dalam + .5 - MATA * .55, -5.5) - y0; let basah = false; await G.gerak(K.laut ? 1.15 : .75, k => { c.y = y0 + h * k * k; c.turun = k; if (k > .75 && !basah) { basah = true; layarGelap(true); if (W.dalam > -6) { G.bunyi.ceplas(); G.percik(new V3(O.x + c.x, O.y + W.dalam + .1, O.z + c.z - .8), ['#d8f4ff', '#ffffff'], 22, { v: 2, y: 3.4, g: 8 }); } } }, 'lin');
    await G.tunggu(.45); for (const q of W.S) { q.jatuh = 0; q.kena = false; q.tk = 9; q.g.rotation.set(0, 0, 0); } Object.assign(c, { x: 0, y: 0, z: 0, turun: 0, roll: 0 }); M.baris = -1; if (M.jatuh === 3) M.bantu = true; tulis(); G.bicara(M.jatuh === 3 ? 'vrBantu' : M.jatuh % 2 ? 'vrGagal1' : 'vrGagal2'); layarGelap(false); await mulaiLagi();
  }
  async function mulaiLagi() { if (A.cara === 'ingat') { M.sinar = 3.4; await G.tunggu(3.4); M.sinar = 0; G.bunyi.kartu(); } M.sibuk = false; }
  const e = new THREE.Euler(0, 0, 0, 'YXZ'), tenang = matchMedia('(prefers-reduced-motion: reduce)').matches ? .25 : 1; let salamT = 1;
  G.terbang = dt => {
    M.t += dt; const nx = M.baris < A.n - 1 && !M.selesai ? ambil(M.baris + 1, M.lajur) : null, k = 1 - Math.exp(-dt * 7);
    c.yaw = lerp(c.yaw, nx && !c.turun ? -Math.atan2(nx.x - c.x, jarak * 2.2) * .7 : 0, k); c.pitch = lerp(c.pitch, c.turun ? -.75 : M.selesai ? -.06 : -.42, k * .7); c.roll = lerp(c.roll, c.turun ? .22 * tenang : 0, k);
    const cam = G.cam; cam.position.set(O.x + c.x, O.y + c.y + MATA + sin(M.t * 1.7) * .012 * tenang, O.z + c.z + .12); e.set(c.pitch, c.yaw, c.roll); cam.quaternion.setFromEuler(e); cam.updateMatrixWorld();
    const s0 = giliran(); for (const n in tangan) { const g = tangan[n]; g.visible = n === s0 && !M.selesai; g.position.copy(cam.position); g.quaternion.copy(cam.quaternion); const udara = M.sibuk && !M.sinar && !M.selesai ? 1 : 0; g.children.forEach(t => { const { s } = t.userData; t.position.y = lerp(t.position.y, -.27 + udara * .1 + sin(M.t * 1.7 + s) * .006, k); t.position.x = lerp(t.position.x, s * (.33 + udara * .07), k); t.rotation.z = lerp(t.rotation.z, s * udara * .35, k); }); }
    for (const s of W.S) { s.tk += dt; const jauh = s.r - M.baris; let y = s.y - (s.tk < 2 ? Math.exp(-s.tk * 5) * sin(s.tk * 16) * .09 : 0), rz = 0; if (s.jatuh) { s.jatuh += dt; y -= s.jatuh * s.jatuh * 6; s.g.rotation.x += dt * 1.6; } else if (s.buruk && A.cara === 'goyang' && jauh >= 0 && jauh < 3) { rz = sin(M.t * 7 + s.r) * .085; s.g.rotation.x = sin(M.t * 5.3) * .05; if (jauh === 1 && Math.random() < dt * 5) G.percik(di(s).add(new V3((Math.random() - .5) * .8, -.2, .3)), ['#b8aea0', '#8a8178'], 1, { v: .3, y: .1, g: 6, b: .09 }); } else if (s.buruk && A.cara === 'lihat' && jauh === 1 && BILAH[A.bentuk]) rz = sin(M.t * 4) * .025;
      s.g.position.y = y; if (!s.jatuh) s.g.rotation.z = rz; if (s.petunjuk && A.cara === 'dekat') s.petunjuk.visible = jauh <= 1; s.tanda.visible = s.buruk && !s.jatuh && (M.bantu || M.sinar > 0);
      if (A.cara === 'waktu') { const q = s.kena ? 1 : terbuka(s, M.t), f = (M.t * .27 + s.fase) % 1; s.g.scale.setScalar(.16 + q * .84); s.g.position.x = s.x + (!s.kena && f > .46 && f < .56 ? sin(M.t * 40) * .025 : 0); } }
    W.cincin.visible = !!nx && !M.sibuk; if (nx) { W.cincin.position.set(nx.x, nx.y + .07 + sin(M.t * 4) * .02, nx.z); W.cincin.material.opacity = .75 + sin(M.t * 5) * .25; }
    if (W.lantai) { const u = W.lantai.material.uniforms, f = G.akar.fog; u.k.value.copy(f.color); u.j.value.set(f.near, f.far); u.g.value = 1 - (G.malam || 0) * .55; }
    G.kikoDi = (G.kikoDi || new V3()).set(O.x + c.x * .4 + 1.35 * (A.L / 2), O.y + c.y * (c.turun ? 0 : 1) + 1.5, O.z + c.z - 3.6); salamT -= dt; if (salamT < 0 && !M.selesai) { salamT = 4.5; Q.lakukan('lambai', 2); }
  };
  tb.forEach((t, l) => t.onclick = () => M.loncat(l)); G.ukuran(); M.pilih(0); tulis(); await G.tunggu(.25); vr.className = 'nyala'; G.bicara('vr' + i); await mulaiLagi(); await janji;
  // kembali ke jalan
  layarGelap(true); await G.tunggu(.5); G.tutupPanel(); const zS = jb ? -33 : zP - 2.6, xS = jalurX(zS); G.pov = G.terbang = G.kikoDi = null; P.g.visible = true; W.buang(); for (const n in tangan) { G.scene.remove(tangan[n]); tangan[n].traverse(o => o.geometry?.dispose()); } sembunyi.forEach(o => o.visible = true); G.batasMaju = null; G.taruh(xS, zS); G.ukuran(); const y = G.D.tinggiPijak(xS, zS), a = G.yaw(); G.kameraBebas(new V3(xS + sin(a) * 6, y + 3, zS + cos(a) * 6), new V3(xS, y + 1.1, zS)); await G.tunggu(.15); G.lepas(); vr.className = ''; G.tambahBintang(5); G.pesta(1.4);
}
