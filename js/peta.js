// Lima peta. Tiap level punya jalan, bentuk tanah, tumbuhan, jam, dan satwa sendiri. z turun = maju.
import { sin, cos, halus } from './alat.js';
// Cahaya: zenit, tengah, kaki langit, kabut, surya, kuat, langit, kuat, malam 0-1, arah surya, tinggi surya, kabut dekat, kabut jauh, gunung jauh, gunung dekat
export const JAM = {
  fajar: ['#4a74b8', '#f0b7a0', '#ffd9a0', '#f3cfae', '#ffc38a', 2.4, '#ffe6dc', 2.0, .1, -1.75, .33, 35, 230, '#a58aa0', '#c79a8c'],
  pagi: ['#3f9be0', '#a5dcf2', '#fff0cf', '#e6efd8', '#ffedc4', 2.6, '#e8f2ff', 1.5, 0, -1.1, .8, 50, 290, '#7fb0a6', '#93b083'],
  embun: ['#5fa9c8', '#bfe3d6', '#f6f3cf', '#cfe6cc', '#fff0bf', 2.6, '#e2f2e2', 2.0, 0, -1.0, .75, 14, 115, '#8fbfa6', '#6fa585'],
  pagiHutan: ['#3b93d0', '#9ed6e6', '#f3f3cf', '#cfe5cf', '#fff3c4', 2.6, '#e2f3e6', 1.8, 0, -.6, .95, 26, 170, '#7fb0a6', '#5f9a72'],
  siang: ['#1f86e0', '#7fcbf5', '#f2f8ec', '#d2eaf0', '#fffaf0', 2.8, '#e2f2ff', 1.55, 0, .5, 1.2, 55, 310, '#7fb0b6', '#74a988'],
  sore: ['#4f93cf', '#b9d3e0', '#ffe6b8', '#f0dfbd', '#ffdda0', 2.7, '#f6efe2', 1.75, 0, .9, .72, 45, 260, '#9aa9a0', '#a5a67c'],
  emas: ['#5c86c0', '#f4c08f', '#ffcf7a', '#f6cf94', '#ffb765', 2.8, '#ffe8d0', 1.8, 0, 1.45, .42, 40, 240, '#b08f86', '#b58f62'],
  senja: ['#3b4f9a', '#e58a7d', '#ffb066', '#e0a088', '#ff9a62', 2.5, '#f6d2d4', 2.1, .2, -2.4, .24, 40, 260, '#80638c', '#94687a'],
  malam: ['#08153c', '#1b3168', '#4a5f9a', '#2c4275', '#b9ceff', 1.35, '#8fa8ea', 1.3, 1, .6, .9, 40, 260, '#2a3a66', '#33497a'],
  terbit: ['#5a86cc', '#ffc4a0', '#ffe2a0', '#ffd9b8', '#ffcf90', 2.6, '#ffe6da', 1.5, 0, -2.0, .4, 60, 330, '#a58aa0', '#c79a8c'],
};
const lama = z => 10 * sin(z * .045) + 4 * sin(z * .021 + 1);
// temu: [satwa, z, jarak dari jalan, skala, cara]
export const PETA = [
  { no: 0, nama: 'Padang savana', jam: ['fajar', 'pagi'], jamNama: 'Fajar ke pagi', mulai: 128, lokasi: 68, akhir: 48, lebar: 34, bukit: .55, gel: 3.2, batas: 27, jalur: z => 13 * sin(z * .062) + 4 * sin(z * .021 + 1), dasar: [[170, 3], [128, 2], [95, .8], [66, 1.2], [30, 3], [-20, 6]],
    rumput: ['#8f9a3f', '#b9ad4c', '#d8c468'], tanah: '#c79c66', batu: '#a89478', pohon: [[3, 6], [5, 3], [0, 1]], padat: .3, maksPohon: 120, rapat: 4.4, tinggiRumput: 1.15, kecilSemak: .5, pakis: 0, bunga: 900, jamur: 14, semak: ['#9aa24a', '#b0a850', '#84903e'], kolam: [[16, 95, 7.5]], gunung: ['tunggal', 'rendah'],
    temu: [['rusa', 114, 6, 1, 'jejak'], ['jalak', 102, -4.6, 1.9, 'cari'], ['banteng', 90, 7.5, 1, 'foto'], ['merak', 79, -6, 1, 'foto']] },
  { no: 1, nama: 'Hutan hujan', jam: ['embun', 'pagiHutan'], jamNama: 'Pagi berembun', mulai: 90, lokasi: 26, akhir: 5, lebar: 24, bukit: .8, gel: 2.6, batas: 17, jalur: z => 9 * sin(z * .088) + 5 * sin(z * .037 + 2), dasar: [[130, 2.6], [92, 2.4], [60, 4.6], [26, 4.4], [6, 5.6], [-40, 8]],
    rumput: ['#3f7d38', '#5b9a42', '#7fb552'], tanah: '#8f6b48', batu: '#7f8a78', pohon: [[4, 5], [1, 4], [0, 2], [8, 2]], padat: .6, maksPohon: 250, rapat: 3.6, tinggiRumput: .9, pakis: 420, bunga: 260, jamur: 60, semak: ['#3f8f47', '#4f9440', '#2f7a45'], kolam: [[-15, 70, 6.5]], gunung: ['punggung', 'hutan'], sinar: 1,
    temu: [['gajah', 76, -8.5, 1, 'foto'], ['tapir', 64, 6, 1, 'jejak'], ['rangkong', 52, -4.8, 1.3, 'foto'], ['harimau', 41, 6.6, 1, 'cari']] },
  { no: 2, nama: 'Sungai dan danau', jam: ['siang', 'siang'], jamNama: 'Siang terik', mulai: 46, lokasi: -17, akhir: -42, lebar: 23, bukit: .45, gel: 1.6, batas: 21, jalur: z => lama(z) - 9 * sin((z + 4) * .1) * halus(-6, 10, z), dasar: [[90, 9.4], [46, 9], [10, 7.9], [-8, 7.6], [-40, 7.6], [-54, 9], [-110, 13]],
    rumput: ['#58a04a', '#7fbf55', '#a8d068'], tanah: '#d3b27c', batu: '#9c9a86', pohon: [[7, 5], [6, 4], [0, 2]], padat: .42, maksPohon: 130, rapat: 4, tinggiRumput: 1, pakis: 90, bunga: 520, jamur: 14, semak: ['#4f9d55', '#63ad5a', '#3f8f56'], kolam: [[17, 8, 11.5], [-14, 36, 6]], gunung: ['rendah', 'hutan'], sungai: 1, teratai: 1,
    temu: [['bekantan', 27, -5.4, 1.05, 'cari'], ['pesut', 8, 10.5, 1.15, 'foto']] },
  { no: 3, nama: 'Lereng gunung', jam: ['sore', 'emas'], jamNama: 'Sore keemasan', mulai: 8, lokasi: -57, akhir: -96, lebar: 22, bukit: .8, gel: 2, batas: 20, jalur: z => lama(z) + 7 * sin((z + 50) * .15) * halus(-50, -36, z), dasar: [[60, -3], [8, 1.5], [-20, 5.4], [-54, 10], [-92, 19.5], [-108, 25], [-160, 34]],
    rumput: ['#6f9a3c', '#97ad4a', '#c0bd5c'], tanah: '#a9794e', batu: '#8d8a86', pohon: [[2, 6], [8, 2], [0, 2]], padat: .42, maksPohon: 150, rapat: 3.8, tinggiRumput: .95, pakis: 150, bunga: 420, jamur: 24, semak: ['#6f9440', '#83a047', '#5a8a42'], kolam: [], gunung: ['kerucut', 'punggung'], gersang: 1, candi: [-11, -30],
    temu: [['badak', -8, 7.5, 1, 'foto'], ['trenggiling', -21, -4.8, 1.25, 'cari']] },
  { no: 4, nama: 'Puncak di atas awan', jam: ['senja', 'malam'], jamNama: 'Senja ke malam', mulai: -48, lokasi: -114, akhir: null, lebar: 13, bukit: -1.5, gel: 1.4, batas: 13, jalur: z => lama(z) + 6 * sin((z + 110) * .13) * halus(-112, -100, z), dasar: [[20, 6], [-40, 13], [-62, 15.5], [-90, 20], [-112, 25.6], [-140, 26], [-165, 14], [-200, -10]],
    rumput: ['#5f8f5a', '#83a566', '#a9b877'], tanah: '#9a8272', batu: '#8f8b96', pohon: [[9, 6], [2, 3]], padat: .36, maksPohon: 90, rapat: 3.8, tinggiRumput: .8, pakis: 30, bunga: 760, jamur: 0, semak: ['#7d8f58', '#a56a4a', '#8f9a5c'], kolam: [], gunung: ['kerucut', 'kerucut'], awan: 1, warnaBunga: ['#fffdf0', '#fff4c8', '#f3ecff', '#ffe0ee'],
    temu: [['komodo', -59, 5.4, 1, 'jejak'], ['anoa', -69, -5.6, 1, 'foto'], ['cenderawasih', -79, 4.4, 1.9, 'foto'], ['tarsius', -89, -4.2, 1.7, 'cari'], ['kukang', -99, 4.4, 1.5, 'cari']] },
];
