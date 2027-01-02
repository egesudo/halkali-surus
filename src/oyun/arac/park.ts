// Park etmis tasitlarin yeri: sokak kenari, hizmet yollari ve otoparklar. Harita araci serit kaydirmak, isci yerlestirmek icin kullanir.
import { noktalar, type GecitKaydi, type Kavsak, type NoktaKaydi, type YolParcasi } from "../../ortak/bicim";
import { icinde, sabitRastgele, uzaklik, type Nokta } from "../../ortak/geo";
import { koseden, KARADUT_YOL, PARK_EDEN, SOKAK } from "../../ortak/elle";
import { boy, ornekle } from "../dunya/serit";

export const PARK_TURLERI = ["sedan", "hatchback", "kamyonet", "minibus", "taksi", "motosiklet"] as const;
const AGIRLIK = [40, 36, 8, 5, 2, 9],
  OLCU: [boy: number, en: number][] = [
    [4.6, 1.8],
    [4.03, 1.76],
    [5.2, 1.9],
    [6.1, 2],
    [4.6, 1.8],
    [1.95, 0.8],
  ];
/** 1: sagi, -1: solu, 2: iki yani, 0: park yok. Dar ara sokakta tek yana park edilir, gidis gelis obur yana kayar. */
export function parkTarafi(y: { i: number; s: number; t: boolean; g: number; k: number }): -1 | 0 | 1 | 2 {
  if (y.k || (y.s !== 4 && y.s !== 5)) return 0;
  if (y.i === KARADUT_YOL) return 1;
  const r = sabitRastgele(y.i, 71);
  if (y.s === 5) return r < 0.7 ? 2 : 0;
  if (Math.round(y.g * 10) < 59) return 0;
  if (y.t) return 2;
  return r < 0.42 ? 1 : r < 0.84 ? -1 : 0;
}
/** Park seridi yuzunden orta cizginin kaymasi (yolun yonune gore saga arti) ve seritlerin ona uzakligi. */
export const SERIT_KAYMA = 0.85,
  SERIT_YARI = 1.2;
/** Duz dizi: x, z, yon, tur, renk (0..1), plaka. */
export const PARK_ALAN = 6;
export interface ParkPlani {
  arac: number[];
  /** Otopark cizgileri: x, z, yon. */ cizgi: number[];
}
export interface ParkGirdisi {
  yollar: YolParcasi[];
  /** Komsularla birlikte butun yollar. */ hepsi: YolParcasi[];
  kavsak: Kavsak[];
  gecit: GecitKaydi[];
  nokta: NoktaKaydi[];
  otopark: Nokta[][];
  kutu: [number, number, number, number];
  asfaltta(x: number, z: number): boolean;
  kot(x: number, z: number): number;
  icerde(q: Nokta): boolean;
  engeller: { x: number; z: number; r: number }[];
}

export function parkPlani(g: ParkGirdisi): ParkPlani {
  const arac: number[] = [],
    cizgi: number[] = [],
    var_: [x: number, z: number, r: number][] = [],
    izgara = new Map<string, { x: number; z: number; r: number }[]>();
  for (const e of g.engeller) {
    const k = `${Math.floor(e.x / 10)},${Math.floor(e.z / 10)}`,
      v = izgara.get(k);
    if (v) v.push(e);
    else izgara.set(k, [e]);
  }
  const cevre = (x: number, z: number, a: number, b: number, e: number, pay = 0.15): Nokta[] =>
    [
      [1, 1],
      [1, 0],
      [1, -1],
      [0, -1],
      [-1, -1],
      [-1, 0],
      [-1, 1],
      [0, 1],
    ].map(([u, w]) => {
      const s = Math.sin(a),
        c = Math.cos(a),
        U = u * (b / 2 + pay),
        W = w * (e / 2 + pay);
      return [x + s * U + c * W, z + c * U - s * W];
    });
  const bos = (x: number, z: number, a: number, b: number, e: number) => {
    const s = Math.sin(a),
      c = Math.cos(a);
    if (var_.some(([p, q, r]) => Math.hypot(p - x, q - z) < 7 && Math.hypot(p - x, q - z) < r + b / 2)) return false;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const o of izgara.get(`${Math.floor(x / 10) + i},${Math.floor(z / 10) + j}`) ?? []) {
          const dx = o.x - x,
            dz = o.z - z;
          if (Math.abs(dx * s + dz * c) < b / 2 + o.r + 0.12 && Math.abs(dx * c - dz * s) < e / 2 + o.r + 0.08) return false;
        }
    return !cevre(x, z, a, b, e).some((q) => g.icerde(q));
  };
  const tur = (r: number) => {
      let t = r * AGIRLIK.reduce((a, b) => a + b, 0);
      for (let i = 0; i < AGIRLIK.length; i++) if ((t -= AGIRLIK[i]) < 0) return i;
      return 0;
    },
    ekle = (x: number, z: number, a: number, t: number, r: (n: number) => number) => {
      arac.push(+x.toFixed(2), +z.toFixed(2), +a.toFixed(3), t, +r(4).toFixed(3), Math.floor(r(5) * 120));
    };
  // Elle modellenen sokakta tasitlar fotograftaki yerinde durur, sonra bosluklar dolar
  for (const [s, t, renk, no] of PARK_EDEN) {
    const [x, z] = koseden(s, -2.75),
      yon = Math.atan2(-SOKAK[0], -SOKAK[1]);
    if (x < g.kutu[0] || x >= g.kutu[2] || z < g.kutu[1] || z >= g.kutu[3]) continue;
    arac.push(+x.toFixed(2), +z.toFixed(2), +yon.toFixed(3), t, renk, no);
    var_.push([x, z, OLCU[t][0] / 2 - 0.4]);
  }
  const kav = g.kavsak.map((k) => [k.p[0] / 10, k.p[1] / 10, k.r / 10 + 6.5] as const),
    gec = g.gecit.map((c) => [c.p[0] / 100, c.p[1] / 100] as const),
    dur = g.nokta.filter((n) => n.t === "durak" || n.t === "isik").map((n) => [n.p[0] / 10, n.p[1] / 10] as const);
  for (const y of g.yollar) {
    const gen = y.g / 10,
      yan = parkTarafi({ i: y.i, s: y.s, t: !!y.t, g: gen, k: y.k });
    if (!yan || y.y) continue;
    const l = noktalar(y.p),
      L = boy(l);
    for (const w of yan === 2 ? [1, -1] : [yan])
      for (let a = 6.5 - (y.m0 % 5.7); a < L - 3; a += 5.7) {
        const no = Math.round((y.m0 + a) / 5.7),
          r = (t: number) => sabitRastgele(y.i * 31 + no * 7 + w, 80 + t);
        if (a < 3 || r(1) > (y.s === 5 ? 0.34 : 0.46 + 0.3 * Math.sin(no * 0.45 + (y.i % 7)))) continue;
        const q = ornekle(l, a, a, 1)[0];
        if (!q) continue;
        const t = tur(r(2)),
          [b, e] = OLCU[t],
          o = (y.s === 5 ? gen / 2 + e / 2 + 0.2 : t === 5 ? gen / 2 + 0.05 : gen / 2 - 0.55) * w,
          x = q.p[0] - q.y[1] * o,
          z = q.p[1] + q.y[0] * o,
          ileri = (y.t || w === 1) !== r(3) < 0.13,
          yon = Math.atan2(q.y[0], q.y[1]) + (ileri ? 0 : Math.PI) + (r(6) - 0.5) * 0.05;
        if (
          kav.some((k) => Math.hypot(k[0] - x, k[1] - z) < k[2]) ||
          gec.some((k) => Math.hypot(k[0] - x, k[1] - z) < 7) ||
          dur.some((k) => Math.hypot(k[0] - x, k[1] - z) < 13)
        )
          continue;
        // Dis yanda asfalt varsa yan yol ya da otopark girisidir
        const dx = -q.y[1] * w,
          dz = q.y[0] * w,
          dis = y.s === 5 ? 0.1 : 1.15;
        if (
          [-b / 2 - 0.6, 0, b / 2 + 0.6].some((u) =>
            [dis, 1.7].some((v) => g.asfaltta(x + q.y[0] * u + dx * v, z + q.y[1] * u + dz * v)),
          )
        )
          continue;
        if (y.s === 5 && cevre(x, z, yon, b, e, 0).some((k) => g.asfaltta(k[0], k[1]))) continue;
        if (!bos(x, z, yon, b, e)) continue;
        ekle(x, z, yon, t, r);
        var_.push([x, z, b / 2 - 0.4]);
      }
  }
  // Otopark: 5 m'lik iki sira, aralarinda 6,2 m yol
  const yakinYol = g.hepsi.filter((y) => y.s <= 5).map((y) => ({ l: noktalar(y.p), g: y.g / 20 }));
  for (const p of g.otopark) {
    let en = 0,
      u: Nokta = [1, 0];
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length],
        m = uzaklik(a, b);
      if (m > en) {
        en = m;
        u = [(b[0] - a[0]) / m, (b[1] - a[1]) / m];
      }
    });
    const n: Nokta = [-u[1], u[0]],
      U = p.map((q) => q[0] * u[0] + q[1] * u[1]),
      V = p.map((q) => q[0] * n[0] + q[1] * n[1]),
      [u0, u1, v0, v1] = [Math.min(...U), Math.max(...U), Math.min(...V), Math.max(...V)],
      yer = (a: number, b: number): Nokta => [u[0] * a + n[0] * b, u[1] * a + n[1] * b],
      tek = v1 - v0 < 15.5;
    for (let m = 0; v0 + 0.6 + m * 16.4 + 5 < v1; m++)
      for (const [d, bak] of [
        [2.6, 1],
        [13.8, -1],
      ] as const) {
        const v = v0 + 0.6 + m * 16.4 + d;
        if (v + 2.4 > v1 || (tek && bak < 0)) continue;
        for (let a = u0 + 1.6, s = 0; a < u1 - 1.4; a += 2.6, s++) {
          const q = yer(a, v);
          if (q[0] < g.kutu[0] || q[0] >= g.kutu[2] || q[1] < g.kutu[1] || q[1] >= g.kutu[3]) continue;
          const yon = Math.atan2(n[0] * bak, n[1] * bak);
          if (cevre(q[0], q[1], yon, 5, 2.5, 0).some((k) => !icinde(k, p) || g.icerde(k))) continue;
          if (
            yakinYol.some(({ l, g: yg }) => l.slice(1).some((b, i) => mesafe(q, l[i], b) < yg + 2.2)) ||
            !g.asfaltta(q[0], q[1]) ||
            g.engeller.some((e) => Math.hypot(e.x - q[0], e.z - q[1]) < e.r + 1.3)
          )
            continue;
          const c = yer(a - 1.3, v);
          cizgi.push(+c[0].toFixed(2), +c[1].toFixed(2), +yon.toFixed(3));
          const r = (t: number) => sabitRastgele(Math.round(q[0] * 10) * 131 + Math.round(q[1] * 10), 90 + t);
          if (r(1) > 0.6) continue;
          let t = tur(r(2));
          if (t === 3) t = 0;
          const ters = r(3) < 0.4 ? Math.PI : 0;
          ekle(q[0] + (r(7) - 0.5) * 0.25, q[1] + (r(8) - 0.5) * 0.25, yon + ters + (r(6) - 0.5) * 0.05, t, r);
        }
      }
  }
  return { arac, cizgi };
}
function mesafe(q: Nokta, a: Nokta, b: Nokta): number {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(a[0] + dx * t - q[0], a[1] + dz * t - q[1]);
}
