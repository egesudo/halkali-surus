// Yol, kaldirim ve zemin: gorsel, carpisma yuzeyi ve ustune binen boya, yama, rogar, levha.
import * as THREE from "three";
import { noktalar, PARCA, parcaAdi, type Kavsak, type Parca, type YolParcasi, type ZeminTuru } from "../../ortak/bicim";
import { sabitRastgele, uzaklik, type Nokta } from "../../ortak/geo";
import { BOMBE, GECIT_BOYU } from "../../ortak/zemin";
import { Arazi } from "../../ortak/arazi";
import { bol, yasla } from "./bol";
import { CUBUK, enineYon, KASIS_BOYU, kasisKur } from "./kasis";
import { kotluYol } from "./kat";
import type { DuvarUstu } from "./bulvar";
import type { Malzemeler } from "./malzeme";
import { butonKur, type Buton, type ButonRengi } from "./buton";
import { boy, kenar, ornekle } from "./serit";

export type AdliParca = Parca & { ad: string };
export interface YolSonucu {
  gorsel: THREE.Group;
  carpisma: { kose: Float32Array; sira: Uint32Array };
  /** Mutlak yukseklik; ust verilmezse yerden 3 m'ye kadarki yuzeyler. */
  yukseklik(x: number, z: number, ust?: number): number;
  /** Araziye goreli kot: asfalt 0-0,1, kaldirim 0,15, kopru 6. ust da goreli. */
  kot(x: number, z: number, ust?: number): number;
  asfaltta(x: number, z: number): boolean;
  yuzey: KotVerisi;
  /** Kopru ve rampa duvarlarinin ustunde donanim yerleri. */ duvarUstu: DuvarUstu[];
  arazi: Arazi;
}
/** Kot okuma izgarasi: isciden ana is parcacigina kopyasiz aktarilir. asfalt: ucgen basina 1 asfalt, 2 cim, 3 toprak, 4 tas kapli yol, 0 oteki. */
export interface KotVerisi {
  /** Mutlak konum. */ kose: Float32Array;
  /** Kose basina araziye goreli kot. */ gore: Float32Array;
  sira: Uint32Array;
  asfalt: Uint8Array;
  u0: number;
  v0: number;
  nu: number;
  nv: number;
  bas: Uint32Array;
  oge: Uint32Array;
}
export const TAS_YOL = 4;
/** Aracin gittigi yuzey mi. */
export const yolSinifi = (a: number) => a === 1 || a === TAS_YOL;
export interface YolBaglami {
  parcalar: AdliParca[];
  kotlar: KotVerisi[];
  /** Komsulari da bilen arazi; yoksa parcalardan kurulur. */ arazi?: Arazi;
}
/** Bir doku karesinin metre karsiligi. */
const KARE: Record<ZeminTuru, number> = {
  asfalt: 3,
  tas: 1.9,
  bordur: 1.6,
  kaldirim: 1.15,
  yaya: 1.6,
  plaka: 2.4,
  avlu: 1.7,
  cim: 3,
  arsa: 3,
  dokme: 4,
  kaucuk: 4,
  toprak: 3,
  saha: 3,
  su: 8,
};
export const YUKARI = 0.008;

export class Yigin {
  k: number[] = [];
  n: number[] = [];
  uv: number[] = [];
  ek: number[] = [];
  s: number[] = [];
  kose(x: number, y: number, z: number, u: number, v: number, ek: number[] = [], n: number[] = [0, 1, 0]) {
    this.k.push(x, y, z);
    this.n.push(...n);
    this.uv.push(u, v);
    this.ek.push(...ek);
    return this.k.length / 3 - 1;
  }
  /** Yukari bakan ucgen; yonu gerekirse cevirir. */
  uc(a: number, b: number, c: number) {
    const k = this.k,
      y = (k[b * 3 + 2] - k[a * 3 + 2]) * (k[c * 3] - k[a * 3]) - (k[b * 3] - k[a * 3]) * (k[c * 3 + 2] - k[a * 3 + 2]);
    if (Math.abs(y) < 1e-7) return;
    if (y > 0) this.s.push(a, b, c);
    else this.s.push(a, c, b);
  }
  geo(ekAd?: string, ekBoy = 1) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.k, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    if (ekAd) g.setAttribute(ekAd, new THREE.Float32BufferAttribute(this.ek, ekBoy));
    g.setIndex(this.s);
    g.computeBoundingSphere();
    return g;
  }
}

const H = 4;
/** Ucgenlerin icinden kot okuyan izgara. */
export function kotDizini(k: Float32Array, s: Uint32Array, asfalt: Map<number, number>, gore: Float32Array): KotVerisi {
  let x0 = Infinity,
    z0 = Infinity,
    x1 = -Infinity,
    z1 = -Infinity;
  for (let i = 0; i < k.length; i += 3) {
    x0 = Math.min(x0, k[i]);
    x1 = Math.max(x1, k[i]);
    z0 = Math.min(z0, k[i + 2]);
    z1 = Math.max(z1, k[i + 2]);
  }
  const n = s.length / 3,
    bayrak = new Uint8Array(n);
  asfalt.forEach((s, i) => (bayrak[i / 3] = s));
  if (!n)
    return {
      kose: k,
      gore,
      sira: s,
      asfalt: bayrak,
      u0: 0,
      v0: 0,
      nu: 0,
      nv: 0,
      bas: new Uint32Array(1),
      oge: new Uint32Array(0),
    };
  const u0 = Math.floor(x0 / H),
    v0 = Math.floor(z0 / H),
    nu = Math.floor(x1 / H) - u0 + 1,
    nv = Math.floor(z1 / H) - v0 + 1,
    say = new Uint32Array(nu * nv + 1);
  const gez = (f: (hucre: number, ucgen: number) => void) => {
    for (let i = 0; i < s.length; i += 3) {
      const a = s[i] * 3,
        b = s[i + 1] * 3,
        c = s[i + 2] * 3;
      if (Math.abs((k[b] - k[a]) * (k[c + 2] - k[a + 2]) - (k[c] - k[a]) * (k[b + 2] - k[a + 2])) < 1e-7) continue;
      const ua = Math.floor(Math.min(k[a], k[b], k[c]) / H) - u0,
        ub = Math.floor(Math.max(k[a], k[b], k[c]) / H) - u0,
        va = Math.floor(Math.min(k[a + 2], k[b + 2], k[c + 2]) / H) - v0,
        vb = Math.floor(Math.max(k[a + 2], k[b + 2], k[c + 2]) / H) - v0;
      for (let u = ua; u <= ub; u++) for (let v = va; v <= vb; v++) f(u * nv + v, i);
    }
  };
  gez((h) => say[h + 1]++);
  for (let i = 1; i < say.length; i++) say[i] += say[i - 1];
  const bas = say.slice(),
    oge = new Uint32Array(say[say.length - 1]);
  gez((h, i) => (oge[say[h]++] = i));
  return { kose: k, gore, sira: s, asfalt: bayrak, u0, v0, nu, nv, bas, oge };
}
/** ust: bu mutlak yuksekligin ustundeki yuzeyler (kopru) sayilmaz. Yuzey yoksa ucgen -1. */
export function kotOku(
  { kose: k, gore, sira: s, u0, v0, nu, nv, bas, oge }: KotVerisi,
  x: number,
  z: number,
  ust = Infinity,
): [yukseklik: number, ucgen: number, kot: number] {
  const u = Math.floor(x / H) - u0,
    v = Math.floor(z / H) - v0;
  let e = -Infinity,
    no = -1,
    g = 0;
  if (u < 0 || v < 0 || u >= nu || v >= nv) return [0, -1, 0];
  for (let j = bas[u * nv + v]; j < bas[u * nv + v + 1]; j++) {
    const i = oge[j],
      a = s[i] * 3,
      b = s[i + 1] * 3,
      c = s[i + 2] * 3,
      d = (k[b + 2] - k[c + 2]) * (k[a] - k[c]) + (k[c] - k[b]) * (k[a + 2] - k[c + 2]);
    const p = ((k[b + 2] - k[c + 2]) * (x - k[c]) + (k[c] - k[b]) * (z - k[c + 2])) / d,
      q = ((k[c + 2] - k[a + 2]) * (x - k[c]) + (k[a] - k[c]) * (z - k[c + 2])) / d,
      r = 1 - p - q;
    if (p >= -1e-4 && q >= -1e-4 && r >= -1e-4) {
      const h = p * k[a + 1] + q * k[b + 1] + r * k[c + 1];
      if (h > e && h <= ust) {
        e = h;
        no = i;
        g = p * gore[s[i]] + q * gore[s[i + 1]] + r * gore[s[i + 2]];
      }
    }
  }
  return [no < 0 ? 0 : e, no, g];
}
/** Birkac parcanin en ustteki yuzeyi. */
export function kotCoklu(l: KotVerisi[], arazi: Arazi) {
  const ara = (x: number, z: number, ust: number) => {
    let e = -Infinity,
      g = 0,
      as = false;
    for (const v of l) {
      const [h, i, k] = kotOku(v, x, z, ust);
      if (i >= 0 && h > e) {
        e = h;
        g = k;
        as = yolSinifi(v.asfalt[i / 3]);
      }
    }
    return [e, as, g] as const;
  };
  return {
    yukseklik: (x: number, z: number, ust?: number) => {
      const h = arazi.oku(x, z),
        e = ara(x, z, ust ?? h + 3)[0];
      return e === -Infinity ? h : e;
    },
    kot: (x: number, z: number, ust = 3) => ara(x, z, arazi.oku(x, z) + ust)[2],
    asfaltta: (x: number, z: number) => ara(x, z, arazi.oku(x, z) + 3)[1],
  };
}

/** baglam: komsu parcalar; kavsak, gecit ve kot bilgisi verir, kendileri cizilmez. */
export function yolKur(
  parcalar: AdliParca[],
  m: Malzemeler,
  adlar: string[],
  baglam: YolBaglami = { parcalar: [], kotlar: [] },
  yalnizKot = false,
): YolSonucu {
  const gorsel = new THREE.Group(),
    ck: number[] = [],
    cg: number[] = [],
    cs: number[] = [],
    arazi = baglam.arazi ?? new Arazi();
  if (!baglam.arazi) for (const p of [...parcalar, ...baglam.parcalar]) arazi.ekle(p.ad, p.e);
  const duvarUstu: DuvarUstu[] = [],
    buton: Buton[] = [],
    asfalt = new Map<number, number>(),
    /** dusuk: kose basina goreli kottan dusulecek pay (kasis yolu kaldirim sanilmasin). */
    carp = (y: Yigin, sinif = 1, dusuk?: number[]) => {
      const o = ck.length / 3;
      if (sinif) for (let i = 0; i < y.s.length; i += 3) asfalt.set(cs.length + i, sinif);
      for (const v of y.k) ck.push(v);
      for (let i = 0; i < y.k.length; i += 3) cg.push(y.k[i + 1] - arazi.oku(y.k[i], y.k[i + 2]) - (dusuk?.[i / 3] ?? 0));
      for (const i of y.s) cs.push(o + i);
    };
  const koy = (g: THREE.BufferGeometry, mt: THREE.Material, ek: Record<string, unknown> = {}, sira = 0) => {
    const o = new THREE.Mesh(g, mt);
    if (yalnizKot) return o;
    o.receiveShadow = true;
    o.renderOrder = sira;
    Object.assign(o.userData, ek);
    gorsel.add(o);
    return o;
  };
  const hepsi = [...parcalar, ...baglam.parcalar],
    kavsaklar = hepsi.flatMap((p) => p.d),
    buyuk = kavsaklar.filter((k) => k.s <= 2).map((k) => ({ p: [k.p[0] / 10, k.p[1] / 10] as Nokta, r: k.r / 10 }));

  for (const p of parcalar) {
    const [X, Z] = p.ad.split("_").map((v) => Number(v) * PARCA),
      tur = new Map<ZeminTuru, Yigin>();
    for (const z of p.z ?? []) {
      const y = tur.get(z.m) ?? new Yigin(),
        kare = KARE[z.m];
      tur.set(z.m, y);
      const h = z.r.map((r) => {
          const s: THREE.Vector2[] = [];
          for (let i = 0; i < r.length; i += 3) s.push(new THREE.Vector2(r[i], r[i + 1]));
          return s;
        }),
        kot = z.r.flatMap((r) => r.filter((_, i) => i % 3 === 2)),
        o = y.k.length / 3;
      h.flat().forEach((q, i) => {
        const x = X + q.x / 100,
          w = Z + q.y / 100,
          c = kot[i] / 1000;
        y.kose(
          x,
          c,
          w,
          x / kare,
          -w / kare,
          z.m === "asfalt" || z.m === "tas" ? [Math.min(1, c / BOMBE / 2)] : z.m === "bordur" ? [0, 0] : [],
        );
      });
      for (const f of THREE.ShapeUtils.triangulateShape(h[0], h.slice(1))) y.uc(o + f[0], o + f[1], o + f[2]);
    }
    // Bordurun yola bakan yuzu ve ustundeki 2 cm pah
    const b = tur.get("bordur") ?? new Yigin();
    for (const c of p.k ?? []) {
      const q: Nokta[] = [];
      for (let i = 0; i < c.length; i += 3) q.push([X + c[i] / 100, Z + c[i + 1] / 100]);
      const kapali = q.length > 2 && uzaklik(q[0], q.at(-1)!) < 0.02,
        [sol] = kenar(q, 2, kapali ? q.at(-2) : undefined, kapali ? q[1] : undefined);
      let u = 0;
      q.forEach((a, i) => {
        if (i) u += uzaklik(q[i - 1], a);
        const nx = sol[i][0] - a[0],
          nz = sol[i][1] - a[1],
          l = Math.hypot(nx, nz) || 1,
          h = c[i * 3 + 2] / 1000,
          boya = buyuk.some((k) => uzaklik(k.p, a) < k.r + 13) ? 1 : 0;
        for (const [dy, n] of [
          [-0.02, [nx / l, 0, nz / l]],
          [h, [(nx / l) * 0.75, 0.66, (nz / l) * 0.75]],
        ] as [number, number[]][])
          b.kose(a[0], dy, a[1], u / KARE.bordur, dy / KARE.bordur, [u, boya], n);
        if (i) {
          const e = b.k.length / 3 - 4;
          b.s.push(e, e + 1, e + 3, e, e + 3, e + 2);
        }
      });
    }
    for (const [t, y] of tur) {
      bol(y, arazi.oku);
      if (t === "bordur" && !yalnizKot) bordurUstuneYay(y, p, X, Z, buyuk);
      yasla(y, arazi);
      if (!yalnizKot)
        koy(y.geo(t === "asfalt" || t === "tas" ? "kenar" : t === "bordur" ? "boy" : undefined, t === "bordur" ? 2 : 1), m[t], {
          zemin: true,
        });
      carp(y, t === "asfalt" ? 1 : t === "tas" ? TAS_YOL : t === "cim" ? 2 : t === "toprak" || t === "arsa" ? 3 : 0);
    }
  }
  if (parcalar.some((p) => p.y.some((y) => y.y && y.s <= 5))) {
    const taban = kotDizini(Float32Array.from(ck), Uint32Array.from(cs), asfalt, Float32Array.from(cg));
    for (const p of parcalar) kotluYol(p, hepsi, taban, arazi, m, koy, carp, duvarUstu, buton);
  }
  if (parcalar.some((p) => p.h?.length)) {
    // Kasis, kurulmus yolun ustune oturur
    const taban = kotCoklu(
        [kotDizini(Float32Array.from(ck), Uint32Array.from(cs), asfalt, Float32Array.from(cg)), ...baglam.kotlar],
        arazi,
      ),
      lastik = new Yigin(),
      tumsek = new Yigin();
    for (const k of parcalar.flatMap((p) => p.h ?? [])) {
      const { y, dusuk } = kasisKur(k, taban.yukseklik);
      carp(y, 1, dusuk);
      if (k.t === 2) continue;
      const hedef = k.t ? tumsek : lastik,
        o = hedef.k.length / 3;
      for (const ad of ["k", "n", "uv", "ek"] as const) hedef[ad].push(...y[ad]);
      hedef.s.push(...y.s.map((i) => i + o));
    }
    if (!yalnizKot) {
      if (lastik.s.length) koy(lastik.geo("boy", 2), m.bordur, { zemin: true }).name = "kasis";
      if (tumsek.s.length) koy(tumsek.geo("kenar"), m.asfalt, { zemin: true }).name = "kasis";
    }
  }
  const kose = Float32Array.from(ck),
    sira = Uint32Array.from(cs),
    yuzey = kotDizini(kose, sira, asfalt, Float32Array.from(cg)),
    { yukseklik, kot, asfaltta } = kotCoklu([yuzey, ...baglam.kotlar], arazi);
  if (!yalnizKot) {
    ustuneCiz(parcalar, hepsi, kavsaklar, m, adlar, { kot, yukseklik, arazi }, koy, gorsel, buton);
    // Ust uste binen iki kaplamada alttaki buton gorunmez, yolun ortasina da dusebilir: konmaz
    const o = butonKur(
      buton.filter((b) => yukseklik(b.x, b.z, b.y + 0.3) - b.y < 0.015),
      m.buton,
    );
    if (o) gorsel.add(o);
  }
  return { gorsel, carpisma: { kose, sira }, yukseklik, kot, asfaltta, yuzey, arazi, duvarUstu };
}

/** Bordur tasinin ust yuzune, en yakin yuz kosesinin uzunluk ve boya bilgisini tasir. */
function bordurUstuneYay(y: Yigin, p: AdliParca, X: number, Z: number, buyuk: { p: Nokta; r: number }[]) {
  const g = new Map<string, [number, number, number][]>();
  for (const c of p.k ?? []) {
    let u = 0;
    for (let i = 0; i < c.length; i += 3) {
      const x = X + c[i] / 100,
        z = Z + c[i + 1] / 100;
      if (i) {
        const px = X + c[i - 3] / 100,
          pz = Z + c[i - 2] / 100,
          d = Math.hypot(x - px, z - pz),
          n = Math.ceil(d / 0.5);
        for (let j = 1; j <= n; j++) {
          const q: [number, number, number] = [px + ((x - px) * j) / n, pz + ((z - pz) * j) / n, u + (d * j) / n],
            k = `${Math.floor(q[0])},${Math.floor(q[1])}`,
            l = g.get(k);
          if (l) l.push(q);
          else g.set(k, [q]);
        }
        u += d;
      }
    }
  }
  for (let i = 0; i < y.k.length / 3; i++) {
    if (y.n[i * 3 + 1] < 1) continue;
    const x = y.k[i * 3],
      z = y.k[i * 3 + 2];
    let e = 1,
      u = 0;
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++)
        for (const q of g.get(`${Math.floor(x) + a},${Math.floor(z) + b}`) ?? []) {
          const d = Math.hypot(q[0] - x, q[1] - z);
          if (d < e) {
            e = d;
            u = q[2];
          }
        }
    y.ek[i * 2] = u;
    y.ek[i * 2 + 1] = buyuk.some((k) => uzaklik(k.p, [x, z]) < k.r + 13) ? 1 : 0;
  }
}

export type Koy = (g: THREE.BufferGeometry, mt: THREE.Material, ek?: Record<string, unknown>, sira?: number) => THREE.Mesh;
function ustuneCiz(
  parcalar: AdliParca[],
  hepsi: AdliParca[],
  kavsaklar: Kavsak[],
  m: Malzemeler,
  adlar: string[],
  { kot, yukseklik, arazi }: Pick<YolSonucu, "kot" | "yukseklik" | "arazi">,
  koy: Koy,
  gorsel: THREE.Group,
  butonlar: Buton[],
) {
  const yeni = () => ({
      boya: new Yigin(),
      iz: new Yigin(),
      yama: new Yigin(),
      catlak: new Yigin(),
      rogar: new Yigin(),
      hissedilir: new Yigin(),
    }),
    yiginlar = new Map(parcalar.map((p) => [p.ad, yeni()]));
  let { boya, iz, yama, catlak, rogar, hissedilir } = yeni();
  const gec_ = (ad: string) => ({ boya, iz, yama, catlak, rogar, hissedilir } = yiginlar.get(ad) ?? [...yiginlar.values()][0]);
  const K = kavsaklar.map((k) => ({ p: [k.p[0] / 10, k.p[1] / 10] as Nokta, r: k.r / 10, s: k.s, n: k.n })),
    gecitler = (l: AdliParca[]) =>
      l.flatMap((p) => p.c ?? []).map((g) => ({ p: [g.p[0] / 100, g.p[1] / 100] as Nokta, a: g.a, g: g.g / 100 })),
    gec = gecitler(parcalar),
    butunGec = gecitler(hepsi);
  const izgara = new Map<string, typeof K>();
  for (const k of K)
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++) {
        const q = `${Math.floor(k.p[0] / 25) + a},${Math.floor(k.p[1] / 25) + b}`;
        izgara.set(q, [...(izgara.get(q) ?? []), k]);
      }
  const yakin = (p: Nokta, pay: number) =>
    (izgara.get(`${Math.floor(p[0] / 25)},${Math.floor(p[1] / 25)}`) ?? []).some((k) => uzaklik(k.p, p) < k.r + pay) ||
    butunGec.some((g) => uzaklik(g.p, p) < GECIT_BOYU / 2 + pay - 0.4 && pay > 0);
  // Baska bir yolun ustune dusen serit cizgisi cizilmez
  const yi = new Map<string, { y: YolParcasi; p: Nokta[]; j: number }[]>();
  for (const pr of hepsi)
    for (const y of pr.y)
      if (y.s <= 5 && !y.y) {
        const p = noktalar(y.p);
        for (let j = 1; j < p.length; j++)
          for (const [x, z] of ornekle([p[j - 1], p[j]], 0, uzaklik(p[j - 1], p[j]), 8).map((q) => q.p))
            for (let a = -1; a < 2; a++)
              for (let b = -1; b < 2; b++) {
                const k = `${Math.floor(x / 10) + a},${Math.floor(z / 10) + b}`,
                  l = yi.get(k);
                if (!l) yi.set(k, [{ y, p, j }]);
                else if (l.at(-1)!.p !== p || l.at(-1)!.j !== j) l.push({ y, p, j });
              }
      }
  const baskaYolda = (q: Nokta, y: YolParcasi) =>
    (yi.get(`${Math.floor(q[0] / 10)},${Math.floor(q[1] / 10)}`) ?? []).some((o) => {
      if (o.y.i === y.i) return false;
      const a = o.p[o.j - 1],
        b = o.p[o.j],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        t = ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / (dx * dx + dz * dz || 1);
      return t > 0 && t < 1 && Math.hypot(a[0] + dx * t - q[0], a[1] + dz * t - q[1]) < o.y.g / 20 + (o.y.i < y.i ? 0.5 : -0.31); // yan yana iki yolun kenar cizgileri ust uste binmez: biri kalir
    });
  /** Cizgi boyunca, yandan `yan` kadar kaymis, `en` genislikte, yuzeye yapisan serit. */
  const serit = (y: Yigin, l: ReturnType<typeof ornekle>, yan: number, en: number, bol = 1, vOlcu = 4) => {
    l.forEach((q, i) => {
      for (let j = 0; j <= bol; j++) {
        const o = yan + en * (j / bol - 0.5),
          x = q.p[0] - q.y[1] * o,
          z = q.p[1] + q.y[0] * o;
        y.kose(x, yukseklik(x, z) + YUKARI + (y === hissedilir ? 0.006 : 0), z, j / bol, q.m / vOlcu, [kot(x, z)]);
      }
      if (i)
        for (let j = 0; j < bol; j++) {
          const e = y.k.length / 3 - 2 * (bol + 1) + j,
            d = [e, e + 1, e + bol + 1, e + bol + 2];
          // Cizgi yalniz yolda, hissedilir yuzey yalniz kaldirimda durur
          if (y === hissedilir ? d.some((q) => y.ek[q] < 0.107) : d.some((q) => y.ek[q] > 0.107)) continue;
          y.uc(d[0], d[1], d[2]);
          y.uc(d[1], d[3], d[2]);
        }
    });
  };
  /** Yonlu dikdortgen cikartma. */
  const kutu = (y: Yigin, p: Nokta, a: number, b: number, e: number, bol = 3, enine = bol) => {
    const c = Math.cos(a),
      s = Math.sin(a),
      l = Array.from({ length: bol + 1 }, (_, i) => {
        const t = (i / bol - 0.5) * b;
        return { p: [p[0] + c * t, p[1] + s * t] as Nokta, y: [c, s] as Nokta, m: i / bol };
      });
    serit(y, l, 0, e, enine, 1);
  };

  /** Kasisin ustunde yama, catlak ve rogar olmaz. */
  const kasiste = (q: Nokta, pay = 3.4) =>
    hepsi.some((p) => p.h?.some((k) => k.t !== 2 && Math.hypot(k.p[0] / 100 - q[0], k.p[1] / 100 - q[1]) < pay));
  /** Dogalgaz ve su kazisinin yamasi: yol boyunca giden dar serit, arada yolu enine kesen kollar. */
  const kaziIzi = (y: YolParcasi, p: Nokta[], L: number, g: number) => {
    const r = (t: number) => sabitRastgele(y.i * 7 + Math.round(y.m0), t),
      bas = 4 + 20 * r(21),
      son = Math.min(L - 3, bas + 14 + 46 * r(22)),
      yan = (r(23) < 0.5 ? -1 : 1) * (g / 2 - 1.1 - 0.6 * r(24)),
      en = 0.5 + 0.3 * r(25);
    if (son - bas < 8 || g < 4) return;
    let l: ReturnType<typeof ornekle> = [];
    const bitir = () => {
      // Kenar karartmasi uv'den gelir: uclar 0 ve 1, arasi orta
      if (l.length > 2)
        serit(
          yama,
          l.map((q, i) => ({ ...q, m: i === 0 ? 0 : i === l.length - 1 ? 1 : 0.5 })),
          yan,
          en,
          1,
          1,
        );
      l = [];
    };
    for (const q of ornekle(p, bas, son, 1.5)) {
      if (yakin(q.p, 0.5) || kasiste(q.p) || baskaYolda([q.p[0] - q.y[1] * yan, q.p[1] + q.y[0] * yan], y)) bitir();
      else l.push(q);
    }
    bitir();
    for (let a = bas + 5, j = 0; a < son - 2; a += 9 + 14 * r(30 + j), j++) {
      const q = ornekle(p, a, a, 1)[0];
      if (!q || yakin(q.p, 1) || kasiste(q.p) || r(40 + j) < 0.45) continue;
      // Kol, seritten karsi kaldirima uzanir
      const o = (yan - Math.sign(yan) * (g / 2 - 0.7)) / 2,
        uz = Math.abs(yan) + g / 2 - 0.7;
      kutu(yama, [q.p[0] - q.y[1] * o, q.p[1] + q.y[0] * o], Math.atan2(q.y[1], q.y[0]) + Math.PI / 2, uz, en * 0.9, 4, 1);
    }
  };
  const kollar: { p: Nokta; y: Nokta; yol: YolParcasi; s: number; r: number }[] = [];
  for (const pr of parcalar)
    for (const y of (gec_(pr.ad), pr.y)) {
      if (y.s > 5 || y.y?.some(Boolean)) continue;
      const p = noktalar(y.p),
        L = boy(p),
        g = y.g / 10,
        n = y.s <= 3 ? y.n : y.t ? 1 : 2,
        se = g / n;
      // Lastik ve yag izleri
      for (let i = 0; i < n; i++) if (y.s <= 4) serit(iz, ornekle(p, 0, L, 2.5), (i + 0.5) * se - g / 2, Math.min(3, se), 2, 6);
      if (y.s <= 3) {
        const silik = 0.3 * Math.max(0, sabitRastgele(y.i, 9) - 0.4);
        const cizgi = (yan: number, en: number, dolu: number, bos: number, pay: number) => {
          for (let a = bos ? Math.ceil(y.m0 / (dolu + bos)) * (dolu + bos) - y.m0 : 0; a < L; a += dolu + bos) {
            // Eski yolda kesik cizginin bazisi silinmistir
            if (bos && sabitRastgele(y.i * 13 + Math.round(y.m0 + a), 3) < silik) continue;
            const l = ornekle(p, a, Math.min(L, a + dolu), 1);
            if (l.length > 1 && !l.some((q) => yakin(q.p, pay) || baskaYolda([q.p[0] - q.y[1] * yan, q.p[1] + q.y[0] * yan], y)))
              serit(boya, l, yan, en);
          }
        };
        // Kedi gozleri cizgilerle ayni yerde kesilir
        const buton = (yan: number, ara: number, kay: number, pay: number, renk: ButonRengi) => {
          if (y.s > 2) return;
          for (let a = Math.ceil((y.m0 - kay) / ara) * ara + kay - y.m0; a < L; a += ara) {
            const q = ornekle(p, a, a, 1)[0];
            if (!q || yakin(q.p, pay)) continue;
            const c: Nokta = [q.p[0] - q.y[1] * yan, q.p[1] + q.y[0] * yan];
            if (baskaYolda(c, y) || kot(c[0], c[1]) > 0.107) continue;
            const h = (t: number) => yukseklik(c[0] + q.y[0] * t, c[1] + q.y[1] * t);
            butonlar.push({ x: c[0], y: h(0), z: c[1], u: q.y, egim: (h(0.3) - h(-0.3)) / 0.6, renk });
          }
        };
        for (let i = 1; i < n; i++) {
          const o = i * se - g / 2;
          if (!y.t && n % 2 === 0 && i === n / 2) {
            if (n > 2) {
              cizgi(o - 0.12, 0.12, 1, 0, 2);
              cizgi(o + 0.12, 0.12, 1, 0, 2);
              buton(o, 7.5, 5.25, 2, "sari");
            } else {
              cizgi(o, 0.12, 3, 3, 1);
              buton(o, 12, 4.5, 1, "beyaz");
            }
          } else {
            cizgi(o, 0.12, 3, 4.5, 1);
            buton(o, y.s ? 7.5 : 15, 5.25, 1, "beyaz");
          }
        }
        if (y.s <= 2) {
          cizgi(g / 2 - 0.3, 0.12, 1, 0, 4);
          cizgi(0.3 - g / 2, 0.12, 1, 0, 4);
          buton(g / 2 - 0.5, 15, 5.25, 4, "kirmizi");
          buton(0.5 - g / 2, 15, 5.25, 4, y.t ? "sari" : "kirmizi");
        }
      }
      // Kaplama yasi: sokak arasi eski, ana yol yeni. Tas kapli sokakta yama ve catlak olmaz
      const yas = Math.min(1, (y.s >= 4 ? 0.35 : 0.1) + 0.65 * sabitRastgele(y.i, 9));
      if (!y.z && y.s >= 2 && yas > 0.5) kaziIzi(y, p, L, g);
      // Yama, catlak, rogar
      for (
        let a = 6 + 14 * sabitRastgele(y.i, 1), j = 0;
        a < L - 3;
        a += (9 + 22 * sabitRastgele(y.i + j, 2)) * (y.z ? 2.5 : 1.45 - 0.7 * yas), j++
      ) {
        const q = ornekle(p, a, a, 1)[0],
          r = (t: number) => sabitRastgele(y.i * 31 + j + Math.round(y.m0), t),
          yan = (r(3) - 0.5) * (g - 2.4),
          c: Nokta = [q.p[0] - q.y[1] * yan, q.p[1] + q.y[0] * yan],
          aci = Math.atan2(q.y[1], q.y[0]);
        if (kasiste(q.p, 4.6)) continue;
        if (y.z) kutu(rogar, c, r(7) * 6, 0.64, 0.64, 1);
        else if (r(4) < 0.32) kutu(yama, c, aci, 1.2 + 3 * r(5), 0.8 + 1.1 * r(6));
        else if (r(4) < 0.72) kutu(catlak, c, aci + r(7) * 3, 2.4 + 1.8 * r(5), 2 + 1.2 * r(6));
        else kutu(rogar, c, r(7) * 6, 0.64, 0.64, 1);
      }
      for (const [u, k] of [
        [0, 1],
        [p.length - 1, p.length - 2],
      ] as const) {
        const kv = K.find((q) => uzaklik(q.p, p[u]) < 0.3);
        if (kv && y.s === 4 && kv.s <= 2 && !(y.t && u === 0)) {
          const d = uzaklik(p[u], p[k]);
          if (d > 1) kollar.push({ p: p[u], y: [(p[k][0] - p[u][0]) / d, (p[k][1] - p[u][1]) / d], yol: y, s: kv.s, r: kv.r });
        }
      }
    }
  for (const g of gec) {
    gec_(parcaAdi(...g.p));
    const c = Math.cos(g.a),
      s = Math.sin(g.a),
      n = Math.floor((g.g - 0.5) / 1);
    for (let i = 0; i < n; i++) {
      const o = i - (n - 1) / 2;
      kutu(boya, [g.p[0] - s * o, g.p[1] + c * o], g.a, GECIT_BOYU, 0.5, 3);
    }
    for (const yn of [-1, 1]) {
      const o = yn * (g.g / 2 + 0.75),
        x: Nokta = [g.p[0] - s * o, g.p[1] + c * o];
      kutu(hissedilir, x, g.a, GECIT_BOYU, 0.6, 14, 2);
    }
  }
  for (const pr of parcalar) {
    gec_(pr.ad);
    for (const k of pr.h ?? []) {
      const { p, a } = enineYon(k),
        en = k.g / 100 - 0.8,
        kay = (u: number): Nokta => [p[0] + Math.cos(k.a) * u, p[1] + Math.sin(k.a) * u];
      if (k.t === 2) for (const u of CUBUK) kutu(boya, kay(u), a, en, 0.2, 6, 1);
      // Tumsegin iki rampasinda kisa boyuna cizgiler
      else if (k.t && !butunGec.some((g) => uzaklik(g.p, p) < 5))
        for (const yn of [-1, 1])
          for (let o = 0.5 - en / 2; o < en / 2; o += 1) {
            const q = kay(yn * (KASIS_BOYU[k.t] / 2 - 0.55));
            kutu(boya, [q[0] - Math.sin(k.a) * o, q[1] + Math.cos(k.a) * o], k.a, 0.8, 0.45, 4, 1);
          }
    }
  }
  const metin = new Map<string, THREE.Matrix4[]>(),
    dur: THREE.Matrix4[] = [],
    gecit: THREE.Matrix4[] = [],
    direk: THREE.Matrix4[] = [];
  const ayak = (x: number, z: number, h: number) =>
    direk.push(
      new THREE.Matrix4().compose(new THREE.Vector3(x, yukseklik(x, z), z), new THREE.Quaternion(), new THREE.Vector3(1, h, 1)),
    );
  const levha = (l: THREE.Matrix4[], x: number, z: number, h: number, bak: number) =>
    l.push(new THREE.Matrix4().makeRotationY(bak).setPosition(x, yukseklik(x, z) + h, z));
  for (const k of kollar) {
    gec_(parcaAdi(...k.p));
    const u = k.r + 1.6,
      g = k.yol.g / 10,
      a = Math.atan2(k.y[1], k.y[0]),
      dur0: Nokta = [k.p[0] + k.y[0] * u, k.p[1] + k.y[1] * u],
      yarim = k.yol.t ? g - 0.6 : g / 2 - 0.3,
      sol = k.yol.t ? 0 : -g / 4;
    kutu(boya, [dur0[0] - k.y[1] * sol, dur0[1] + k.y[0] * sol], a + Math.PI / 2, yarim, 0.4, 3);
    // Kavsaga gelen surucunun saginda levha
    const yan = -(g / 2 + 0.45),
      x = k.p[0] + k.y[0] * (u + 1.2) - k.y[1] * yan,
      z = k.p[1] + k.y[1] * (u + 1.2) + k.y[0] * yan;
    if (kot(x, z) < 0.121) continue;
    ayak(x, z, 2.55);
    levha(dur, x + k.y[0] * 0.04, z + k.y[1] * 0.04, 2.2, Math.atan2(k.y[0], k.y[1]));
  }
  for (const g of gec)
    for (const yn of [-1, 1]) {
      const c = Math.cos(g.a) * yn,
        s = Math.sin(g.a) * yn,
        o = -(g.g / 2 + 0.45),
        x = g.p[0] + c * 3 - s * o,
        z = g.p[1] + s * 3 + c * o;
      if (kot(x, z) > 0.121) {
        ayak(x, z, 2.6);
        levha(gecit, x + c * 0.04, z + s * 0.04, 2.25, Math.atan2(c, s));
      }
    }
  // Sokak adlari: her ad, buldugu en cok uc kavsakta
  const say = new Map<number, number>();
  for (const pr of parcalar)
    for (const y of pr.y) {
      if (y.ad === undefined || y.s > 4 || y.y) continue;
      const p = noktalar(y.p),
        i0 = K.find((k) => uzaklik(k.p, p[0]) < 0.3);
      if (!i0 || p.length < 2 || (say.get(y.ad) ?? 0) > 2) continue;
      const d = uzaklik(p[0], p[1]);
      if (d < i0.r + 3) continue;
      const u: Nokta = [(p[1][0] - p[0][0]) / d, (p[1][1] - p[0][1]) / d],
        yan = y.g / 20 + 0.7,
        bo = i0.r + 1.9,
        x = p[0][0] + u[0] * bo - u[1] * yan,
        z = p[0][1] + u[1] * bo + u[0] * yan;
      if (kot(x, z) < 0.121) continue;
      say.set(y.ad, (say.get(y.ad) ?? 0) + 1);
      const ad = adlar[y.ad],
        l = metin.get(ad) ?? [];
      metin.set(ad, l);
      ayak(x, z, 2.75);
      for (const t of [1, -1])
        l.push(
          new THREE.Matrix4()
            .makeRotationY(Math.atan2(-u[1] * t, u[0] * t))
            .multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.034))
            .premultiply(new THREE.Matrix4().makeTranslation(x, yukseklik(x, z) + 2.55, z)),
        );
    }
  for (const g of yiginlar.values())
    for (const [y, mt, s] of [
      [g.yama, m.yama, 1],
      [g.iz, m.iz, 2],
      [g.catlak, m.catlak, 3],
      [g.rogar, m.rogar, 4],
      [g.boya, m.boya, 5],
      [g.hissedilir, m.hissedilir, 1],
    ] as [Yigin, THREE.Material, number][])
      if (y.s.length) {
        yasla(y, arazi, false);
        koy(y.geo(), mt, { boya: true }, s);
      }
  const cok = (g: THREE.BufferGeometry, mt: THREE.Material, l: THREE.Matrix4[], ad: string) => {
    const o = new THREE.InstancedMesh(g, mt, l.length);
    l.forEach((x, i) => o.setMatrixAt(i, x));
    o.name = ad;
    o.castShadow = ad === "direk";
    o.receiveShadow = true;
    o.computeBoundingSphere();
    gorsel.add(o);
  };
  cok(new THREE.CylinderGeometry(0.03, 0.03, 1, 10).translate(0, 0.5, 0), m.metal, direk, "direk");
  cok(sekizgen(0.6), m.levha("dur"), dur, "levha-dur");
  cok(new THREE.PlaneGeometry(0.6, 0.6), m.levha("gecit"), gecit, "levha-gecit");
  // Levha arkalari
  const arka = [...dur, ...gecit].map((x) =>
    x
      .clone()
      .multiply(new THREE.Matrix4().makeRotationY(Math.PI))
      .multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.004)),
  );
  cok(sekizgen(0.59), m.metal, arka, "levha-arka");
  for (const [ad, l] of metin) cok(new THREE.PlaneGeometry(0.62, 0.213), m.levha("sokak", ad), l, "levha-sokak");
}

function sekizgen(b: number) {
  const g = new THREE.CircleGeometry(b / 2 / Math.cos(Math.PI / 8), 8, Math.PI / 8),
    p = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / b + 0.5, p.getY(i) / b + 0.5);
  return g;
}
