// Girilebilen dukkanlar: odanin olcusu, yerlesimi, carpismasi ve cizimi. Secilen yerler disinda vitrinler derinlikli resimle kalir.
// Oda ekseni: x cephe boyunca, o iceri dogru metre; kapi sagdaki son gozdedir.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { TURLER } from "../../ortak/dukkan";
import { icinde, sabitRastgele, type Nokta } from "../../ortak/geo";
import { dukkanlari, kapiX } from "./dukkanlar";
import { icBicim, type IcEsya } from "./ic-esya";
import { K } from "./nesne";
import { BODRUM_H, type BinaPlani } from "./plan";
import type { Poz } from "./yasam-plani";

export type OdaTuru = "pastane" | "cay" | "bakkal" | "berber" | "lokanta";
/** Oturulan ya da basinda durulan yer. aci 0: kapiya bakar. */
export interface IcNokta {
  x: number;
  o: number;
  aci: number;
  tur: "otur" | "koltuk" | "tezgah";
  /** Oturma yuksekligi, m. */ y?: number;
}
export interface Oda {
  tur: OdaTuru;
  dukkan: number;
  cephe: number;
  x0: number;
  x1: number;
  /** Derinlik. */ D: number;
  /** Binanin kotuna gore taban ve tavan. */ y0: number;
  y1: number;
  /** Kapi boslugu, cephe boyunca. */ kapi: [number, number];
  esya: [ad: IcEsya, x: number, o: number, aci: number, y?: number][];
  nokta: IcNokta[];
  kisi: [poz: Poz, x: number, o: number, aci: number][];
  lamba: [x: number, o: number][];
}
/** Secilen yerler: vitrin ortasi (x, z). Hangisi olduklari docs/rapor-faz-4.md'de. */
export const SECILI: [OdaTuru, number, number][] = [
  ["pastane", 1366, -958.8],
  ["lokanta", 1173, -936],
  ["berber", 1328, -807],
  ["cay", 757, -1091],
  ["bakkal", 757, -1126],
];
const DUVAR = 0.22,
  EN_DERIN = 8.2;

export function odaKur(p: BinaPlani, arazi: (x: number, z: number) => number, secili = SECILI): Oda[] {
  return dukkanlari(p).flatMap((d, no) => {
    const c = p.cepheler[d.cephe],
      dis = (x: number, o: number): Nokta => [
        c.a[0] + c.u[0] * x - c.d[0] * (c.iceri + o),
        c.a[1] + c.u[1] * x - c.d[1] * (c.iceri + o),
      ],
      m = dis((d.x0 + d.x1) / 2, 0),
      s = secili.find(([, x, z]) => Math.hypot(m[0] - x, m[1] - z) < 2.5);
    if (!s) return [];
    const son = d.vitrinler.at(-1)!,
      y0 = son.y0,
      kx = kapiX(d),
      ky = (son.x1 - son.x0) / 6 - 0.06;
    let x0 = d.x0 - 0.1,
      x1 = d.x1 + 0.1,
      D = 0;
    // Oda binanin icinde ve yamacin disinda kalacak kadar derin; yan duvarlar egri parselde iceri alinir
    for (let o = 0.5; o <= EN_DERIN; o += 0.25) {
      const sol = () => icinde(dis(x0 - DUVAR, o), p.zemin),
        sag = () => icinde(dis(x1 + DUVAR, o), p.zemin);
      let [a, b] = [x0, x1];
      for (let i = 0; i < 24 && !sol(); i++) x0 += 0.05;
      for (let i = 0; i < 12 && !sag(); i++) x1 -= 0.05;
      const uygun =
        sol() && sag() && x1 > kx + ky + 0.05 && [x0, (x0 + x1) / 2, x1].every((x) => arazi(...dis(x, o)) < p.kot0 + y0 - 0.02);
      if (!uygun) {
        [x0, x1] = [a, b];
        break;
      }
      D = o;
      [a, b] = [x0, x1];
    }
    if (D < 4.2 || x1 - x0 < 3.6) return [];
    const oda: Oda = {
      tur: s[0],
      dukkan: no,
      cephe: d.cephe,
      x0,
      x1,
      D,
      y0,
      y1: son.kat ? d.taban + BODRUM_H - 0.12 : p.zeminH - 0.12,
      kapi: [kx - ky, kx + ky],
      esya: [],
      nokta: [],
      kisi: [],
      lamba: [],
    };
    yerlestir(oda, p.i);
    return [oda];
  });
}

/** Esyanin yerlesimi; x oda icinde 0..W. */
function yerlestir(o: Oda, tohum: number) {
  const W = o.x1 - o.x0,
    { D } = o,
    P = Math.PI,
    r = (n: number) => sabitRastgele(tohum, 4000 + n),
    koy = (ad: IcEsya, x: number, z: number, aci = 0, y?: number) =>
      void o.esya.push(y === undefined ? [ad, x, z, aci] : [ad, x, z, aci, y]),
    /** Masa ve sandalyeleri; dolu: oturan yanlar. */
    masa = (ad: IcEsya, sandalye: IcEsya, x: number, z: number, yon: number[], dolu: [number, Poz][]) => {
      koy(ad, x, z);
      const u = ad === "masa" ? 0.58 : 0.66;
      for (const a of yon) {
        const [sx, sz] = [x + Math.sin(a) * u, z - Math.cos(a) * u],
          k = dolu.find(([q]) => q === a);
        koy(sandalye, sx, sz, a + P);
        if (k) o.kisi.push([k[1], sx, sz, a + P]);
        else o.nokta.push({ x: sx, o: sz, aci: a + P, tur: "otur", y: 0.5 });
      }
    };
  for (let z = 1.3; z < D; z += 2.3) for (const x of W > 4.6 ? [W * 0.27, W * 0.73] : [W / 2]) o.lamba.push([x, z]);
  if (o.tur === "pastane") {
    const t = D - 1.75;
    koy("pastaTezgahi", 1.45, t);
    koy("duvarRafi", 1.4, D - 0.2);
    koy("icecekDolabi", W - 0.5, D - 0.36);
    o.kisi.push(["satici2", 1.5, t + 0.85, 0]);
    o.nokta.push({ x: 1.5, o: t - 0.85, aci: P, tur: "tezgah" });
    masa("masa", "sandalye", 0.95, 1.05, [P / 2, -P / 2], [[-P / 2, "otur2"]]);
    masa(
      "masa",
      "sandalye",
      0.95,
      2.75,
      [P / 2, -P / 2],
      [
        [P / 2, "otur1"],
        [-P / 2, "cay"],
      ],
    );
    if (t > 4.9) masa("masa", "sandalye", 0.95, 4.35, [P / 2, -P / 2], []);
    masa("masa", "sandalye", 2.95, 1.9, [0, P], []);
    koy("tablo", 0.02, 1.9, P / 2);
    koy("saat", 0.02, 3.6, P / 2);
    koy("saksi", 0.3, 0.35);
    koy("tablo", W - 0.02, 2.6, -P / 2);
    koy("tablo", W - 0.02, 3.7, -P / 2);
  } else if (o.tur === "cay") {
    koy("ocak", W - 1.15, D - 0.42);
    o.kisi.push(["satici1", W - 1.2, D - 1.05, -2.4]);
    o.nokta.push({ x: W - 2.0, o: D - 1.35, aci: P, tur: "tezgah" });
    const doluluk: [number, Poz][][] = [
      [
        [P / 2, "otur1"],
        [-P / 2, "cay"],
        [0, "otur2"],
      ],
      [[0, "cay"]],
      [
        [P, "otur1"],
        [-P / 2, "otur2"],
      ],
      [],
    ];
    let n = 0;
    for (let z = 1.25; z < D - 1.7; z += 2.05)
      for (const x of [1.05, ...(W > 4.4 && z > 2 ? [W - 1.5] : [])])
        masa("okey", r(n) < 0.5 ? "sandalye2" : "tabure", x, z, [0, P / 2, P, -P / 2], doluluk[n++ % 4]);
    koy("televizyon", 1.2, D - 0.04);
    koy("askilik", 0.02, D - 0.8, P / 2);
    for (const z of [1.6, 3.4]) koy("tablo", 0.02, z, P / 2);
    koy("saat", W - 0.02, 2.8, -P / 2);
  } else if (o.tur === "bakkal") {
    koy("kasa", 1.15, 1.55, P);
    o.kisi.push(["satici1", 1.15, 0.85, P]);
    o.nokta.push({ x: 1.2, o: 2.35, aci: 0, tur: "tezgah" });
    koy("meyve", 2.75, 0.5, P);
    for (let z = 3.2; z + 0.9 < D; z += 1.82) koy("raf", 0.23, z, P / 2);
    for (let z = 2.3; z + 0.9 < D - 0.6; z += 1.82) koy("raf", W - 0.23, z, -P / 2);
    for (let z = 3.6; z + 0.9 < D - 1.3; z += 1.84) koy("gondol", W / 2 - 0.1, z, P / 2);
    koy("icecekDolabi", W / 2 - 0.9, D - 0.36);
    koy("icecekDolabi", W / 2 - 0.14, D - 0.36);
    koy("ekmekDolabi", W / 2 + 0.8, D - 0.28);
  } else if (o.tur === "berber") {
    const n = D > 6.2 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const z = 1.35 + i * 1.75;
      koy("aynaTezgahi", 0.24, z, P / 2);
      koy("berberKoltugu", 1.25, z, -P / 2);
      if (i === 1) {
        o.kisi.push(["otur1", 1.25, z, -P / 2], ["satici1", 1.95, z + 0.1, -P / 2]);
      } else o.nokta.push({ x: 1.25, o: z, aci: -P / 2, tur: "koltuk", y: 0.53 });
    }
    koy("kanepe", W - 0.36, 3.1, -P / 2);
    o.kisi.push(["otur2", W - 0.42, 2.55, -P / 2]);
    o.nokta.push({ x: W - 0.42, o: 3.65, aci: -P / 2, tur: "otur", y: 0.47 });
    koy("lavabo", 1.4, D - 0.22);
    koy("askilik", W - 1.1, D - 0.02);
    koy("tablo", W - 0.02, 4.6, -P / 2);
    koy("saat", W - 0.02, 3.1, -P / 2);
    koy("saksi", W - 0.35, D - 0.9);
  } else {
    koy("benmari", 1.5, D - 1.6);
    koy("duvarRafi", 1.5, D - 0.2);
    koy("icecekDolabi", W - 0.5, D - 0.36);
    o.kisi.push(["satici1", 1.5, D - 0.8, 0]);
    o.nokta.push({ x: 1.6, o: D - 2.45, aci: P, tur: "tezgah" });
    const doluluk: [number, Poz][][] = [
      [[P / 2, "otur2"]],
      [
        [0, "otur1"],
        [P, "otur2"],
      ],
      [],
      [[-P / 2, "otur1"]],
    ];
    let n = 0;
    for (let z = 1.2; z < D - 2.9; z += 1.95)
      for (const x of [1.0, ...(z > 2 ? [W - 1.55] : [])])
        masa("ortulu", "sandalye", x, z, n % 2 ? [0, P] : [P / 2, -P / 2], doluluk[n++ % 4]);
    koy("lavabo", W - 0.24, D - 1.6, -P / 2);
    for (const z of [1.3, 3.1]) koy("tablo", 0.02, z, P / 2);
    koy("saat", W - 0.02, 3.2, -P / 2);
  }
}

/** Oda noktasinin dunyadaki yeri. */
export function odaYeri(p: BinaPlani, oda: Oda, x: number, o: number): Nokta {
  const c = p.cepheler[oda.cephe],
    [u, v] = [oda.x0 + x, c.iceri + o];
  return [c.a[0] + c.u[0] * u - c.d[0] * v, c.a[1] + c.u[1] * u - c.d[1] * v];
}
/** Yerel acinin dunyadaki donusu: 0 kapiya (disari) bakar. */
export function odaAcisi(p: BinaPlani, oda: Oda, aci: number): number {
  const c = p.cepheler[oda.cephe],
    [s, k] = [Math.sin(aci), Math.cos(aci)];
  return Math.atan2(c.u[0] * s + c.d[0] * k, c.u[1] * s + c.d[1] * k);
}
/** Dunya noktasi odanin icinde mi; pay: yan ve arka duvarin otesi, metre. */
export function odada(p: BinaPlani, oda: Oda, x: number, z: number, pay = 0): boolean {
  const c = p.cepheler[oda.cephe],
    dx = x - c.a[0],
    dz = z - c.a[1],
    u = dx * c.u[0] + dz * c.u[1],
    o = -(dx * c.d[0] + dz * c.d[1]) - c.iceri;
  return u > oda.x0 - pay && u < oda.x1 + pay && o > 0 && o < oda.D + pay;
}

/** Kapidan noktaya esyaya degmeyen yol, oda koordinatinda; son nokta noktanin kendisi. Varilamiyorsa undefined. */
export function odaYolu(oda: Oda, n: Pick<IcNokta, "x" | "o">, H = 0.2): Nokta[] | undefined {
  const W = oda.x1 - oda.x0,
    [gx, gy] = [Math.floor(W / H), Math.floor(oda.D / H)],
    PAY = 0.2,
    engel = oda.esya.flatMap(([ad, x, o, aci]) => {
      const k = icBicim(ad).kutu;
      return k ? [{ x, o, s: Math.sin(aci), c: Math.cos(aci), w: k[0] / 2 + PAY, d: k[1] / 2 + PAY }] : [];
    }),
    bos = (x: number, o: number) =>
      x > PAY + 0.05 &&
      x < W - PAY - 0.05 &&
      o < oda.D - PAY - 0.05 &&
      engel.every((e) => {
        const [u, v] = [x - e.x, o - e.o];
        return Math.abs(u * e.c + v * e.s) > e.w || Math.abs(u * e.s - v * e.c) > e.d;
      }) &&
      oda.kisi.every(([, kx, ko]) => Math.hypot(kx - x, ko - o) > 0.35),
    merkez = (i: number): Nokta => [((i % gx) + 0.5) * H, (Math.floor(i / gx) + 0.5) * H],
    kx = (oda.kapi[0] + oda.kapi[1]) / 2 - oda.x0,
    bas = Math.floor(0.5 / H) * gx + Math.floor(kx / H);
  if (!bos(...merkez(bas))) return;
  const once = new Map<number, number>([[bas, -1]]),
    sira = [bas];
  let en = 0.95,
    son = -1;
  for (let k = 0; k < sira.length; k++) {
    const i = sira[k],
      [x, o] = merkez(i),
      u = Math.hypot(x - n.x, o - n.o);
    if (u < en) [en, son] = [u, i];
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const [p, q] = [(i % gx) + a, Math.floor(i / gx) + b],
        j = q * gx + p;
      if (p < 0 || q < 0 || p >= gx || q >= gy || once.has(j) || !bos(...merkez(j))) continue;
      once.set(j, i);
      sira.push(j);
    }
  }
  if (son < 0) return;
  const iz: Nokta[] = [];
  for (let i = son; i >= 0; i = once.get(i)!) iz.push(merkez(i));
  iz.reverse();
  // Merdiven gibi kirik cizgi: gorulen en uzak noktaya dogrudan gidilir
  const acik = (a: Nokta, b: Nokta) => {
      const m = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1);
      for (let t = 1; t < m; t++) if (!bos(a[0] + ((b[0] - a[0]) * t) / m, a[1] + ((b[1] - a[1]) * t) / m)) return false;
      return true;
    },
    l: Nokta[] = [iz[0]];
  for (let i = 0; i < iz.length - 1;) {
    let j = iz.length - 1;
    while (j > i + 1 && !acik(iz[i], iz[j])) j--;
    l.push(iz[(i = j)]);
  }
  l.push([n.x, n.o]);
  return l;
}

/** Carpisma: duvar halkasindaki bosluk, oda kabugu, esya. yaz: dikey dortgen (a, b, alt, ust) ya da yatay. */
export function odaCarpisma(
  p: BinaPlani,
  oda: Oda,
  dik: (a: Nokta, b: Nokta, y0: number, y1: number) => void,
  yatay: (q: [Nokta, Nokta, Nokta, Nokta], y: number) => void,
) {
  const Q = (x: number, o: number) => odaYeri(p, oda, x, o),
    W = oda.x1 - oda.x0,
    y = p.kot0 + oda.y0,
    t = p.kot0 + oda.y1;
  dik(Q(0, 0.05), Q(0, oda.D), y - 0.2, t);
  dik(Q(W, 0.05), Q(W, oda.D), y - 0.2, t);
  dik(Q(0, oda.D), Q(W, oda.D), y - 0.2, t);
  yatay([Q(0, -0.02), Q(W, -0.02), Q(W, oda.D), Q(0, oda.D)], y);
  // Tavan: yagmur ve kamera isini burada durur
  yatay([Q(0, 0), Q(W, 0), Q(W, oda.D), Q(0, oda.D)], t);
  for (const [ad, x, o, aci] of oda.esya) {
    const k = icBicim(ad).kutu;
    if (!k) continue;
    const [w, d, h] = k,
      s = Math.sin(aci),
      c = Math.cos(aci),
      kose = [
        [-w / 2, -d / 2],
        [w / 2, -d / 2],
        [w / 2, d / 2],
        [-w / 2, d / 2],
      ].map(([a, b]) => Q(x + a * c + b * s, o - (b * c - a * s)));
    for (let i = 0; i < 4; i++) dik(kose[i], kose[(i + 1) % 4], y, y + Math.max(h, 0.75));
    yatay(kose as [Nokta, Nokta, Nokta, Nokta], y + Math.max(h, 0.75));
  }
}

/** Kabuk desenleri; koordinata 64'un kati olarak yazilir. */
export const DESEN = { duz: 0, karo: 1, parke: 2, fayans: 3, lambri: 4, ayna: 5 } as const;
const GORUNUM: Record<
  OdaTuru,
  { zemin: [number, number]; duvar: number; alt: [number, number, number]; tavan: number; lamba: IcEsya }
> = {
  pastane: {
    zemin: [0xd9cfbb, DESEN.karo],
    duvar: 0xf0dfc0,
    alt: [0x8a5a38, DESEN.lambri, 1.05],
    tavan: 0xf4efe4,
    lamba: "sarkit",
  },
  cay: { zemin: [0xa8693e, DESEN.parke], duvar: 0xd8d3b4, alt: [0x6f4a2c, DESEN.lambri, 1.15], tavan: 0xe9e4d6, lamba: "panel" },
  bakkal: { zemin: [0xc9c6bd, DESEN.karo], duvar: 0xe6e3d9, alt: [0xe6e3d9, DESEN.duz, 0], tavan: 0xeeece5, lamba: "panel" },
  berber: { zemin: [0xbfc3c4, DESEN.karo], duvar: 0xdfe5e6, alt: [0xe9efef, DESEN.fayans, 1.4], tavan: 0xf2f2ee, lamba: "panel" },
  lokanta: {
    zemin: [0xb9a68a, DESEN.karo],
    duvar: 0xf0e3cf,
    alt: [0xb9483a, DESEN.fayans, 1.2],
    tavan: 0xf3eee2,
    lamba: "sarkit",
  },
};

/** Duz panel, kosegenlere isik yazilabilsin diye bolunur. */
function pano(w: number, h: number, renk: number, desen: number, adim = 0.4): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, h, Math.max(1, Math.round(w / adim)), Math.max(1, Math.round(h / adim))).toNonIndexed(),
    u = g.attributes.uv,
    c = new THREE.Color(renk),
    a = new Float32Array(u.count * 3);
  for (let i = 0; i < u.count; i++) {
    u.setXY(i, desen * 64 + 8 + u.getX(i) * w, 8 + u.getY(i) * h);
    c.toArray(a, i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return g;
}
const uvsiz = (g: THREE.BufferGeometry) => {
  const q = g.index ? g.toNonIndexed() : g;
  q.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2).fill(8), 2));
  return q;
};
/** Odanin cizimi: [govde, cam]; kose niteligi ic: lamba ve gun isigi. */
export function odaCiz(p: BinaPlani, oda: Oda): [THREE.BufferGeometry, THREE.BufferGeometry | undefined] {
  const W = oda.x1 - oda.x0,
    { D } = oda,
    H = oda.y1 - oda.y0,
    G = GORUNUM[oda.tur],
    P = Math.PI,
    [altRenk, altDesen, A] = G.alt,
    l: THREE.BufferGeometry[] = [
      pano(W, D, G.zemin[0], G.zemin[1])
        .rotateX(-P / 2)
        .translate(W / 2, 0, -D / 2),
      pano(W, D, G.tavan, 0)
        .rotateX(P / 2)
        .translate(W / 2, H, -D / 2),
    ],
    yuz = (
      w: number,
      renk: number,
      desen: number,
      y0: number,
      y1: number,
      koy: (g: THREE.BufferGeometry) => THREE.BufferGeometry,
    ) => y1 - y0 > 0.01 && l.push(koy(pano(w, y1 - y0, renk, desen).translate(0, (y0 + y1) / 2, 0)));
  for (const [w, koy] of [
    [D, (g: THREE.BufferGeometry) => g.rotateY(P / 2).translate(0, 0, -D / 2)],
    [D, (g: THREE.BufferGeometry) => g.rotateY(-P / 2).translate(W, 0, -D / 2)],
    [W, (g: THREE.BufferGeometry) => g.translate(W / 2, 0, -D)],
  ] as const) {
    yuz(w, altRenk, altDesen, 0, A, koy);
    yuz(w, G.duvar, 0, A, H, koy);
  }
  // On duvarin ic yuzu: kapi ve vitrin bosluklari acik kalir
  const d = dukkanlari(p)[oda.dukkan],
    on = (a: number, b: number, y0: number, y1: number) =>
      b - a > 0.02 &&
      y1 - y0 > 0.02 &&
      l.push(
        pano(b - a, y1 - y0, G.duvar, 0)
          .rotateY(P)
          .translate((a + b) / 2, (y0 + y1) / 2, -0.03),
      );
  let bas = 0;
  for (const v of d.vitrinler) {
    const [a, b] = [Math.max(0, v.x0 - oda.x0), Math.min(W, v.x1 - oda.x0)];
    on(bas, a, 0, H);
    on(a, b, v.y1 - oda.y0, H);
    on(a, b, 0, v.y0 - oda.y0);
    bas = b;
  }
  on(bas, W, 0, H);
  // Supurgelik
  for (const [x, z, w, e] of [
    [0.008, -D / 2, 0.016, D],
    [W - 0.008, -D / 2, 0.016, D],
    [W / 2, -D + 0.008, W, 0.016],
  ])
    l.push(uvsiz(K(w, 0.09, e, x, 0, z, 0x6b5138)));
  const camlar: THREE.BufferGeometry[] = [],
    isikli: THREE.BufferGeometry[] = [];
  oda.esya.forEach(([ad, x, o, aci, y = 0], i) => {
    const b = icBicim(ad),
      r = (n: number) => sabitRastgele(p.i + i * 31, 6000 + n),
      koy = (g: THREE.BufferGeometry) => g.rotateY(aci).translate(x, y, -o);
    for (const g of b.f(r)) l.push(koy(uvsiz(g)));
    for (const g of b.cam?.() ?? []) camlar.push(koy(uvsiz(g)));
    if (ad === "aynaTezgahi") {
      const g = pano(1.3, 1.06, 0xb9c9cf, DESEN.ayna, 0.5);
      l.push(koy(g.translate(0, 1.59, -0.165)));
    }
  });
  for (const [x, o] of oda.lamba) for (const g of icBicim(G.lamba).f(() => 0.5)) isikli.push(uvsiz(g).translate(x, H, -o));
  const govde = mergeGeometries([...l, ...isikli])!,
    n0 = l.reduce((t, g) => t + g.attributes.position.count, 0);
  isikPisir(govde, oda, W, H, n0);
  const c = p.cepheler[oda.cephe],
    k = odaYeri(p, oda, 0, 0),
    M = new THREE.Matrix4()
      .makeBasis(new THREE.Vector3(c.u[0], 0, c.u[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(c.d[0], 0, c.d[1]))
      .setPosition(k[0], p.kot0 + oda.y0, k[1]);
  govde.applyMatrix4(M);
  const cam = camlar.length ? mergeGeometries(camlar)! : undefined;
  cam?.deleteAttribute("color");
  return [govde, cam?.applyMatrix4(M)];
}
/** Lambalarin ve camdan giren gunun isigi her koseye bir kez hesaplanir; duvar diplerine golge duser. */
function isikPisir(g: THREE.BufferGeometry, oda: Oda, W: number, H: number, n0: number) {
  const p = g.attributes.position,
    n = g.attributes.normal,
    a = new Float32Array(p.count * 2),
    guc = 3.1 / Math.sqrt(oda.lamba.length);
  for (let i = 0; i < p.count; i++) {
    if (i >= n0) {
      a[i * 2] = 3.2;
      a[i * 2 + 1] = 0.9;
      continue;
    }
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      [nx, ny, nz] = [n.getX(i), n.getY(i), n.getZ(i)];
    let e = 0.2 + 0.06 * ny;
    for (const [lx, lo] of oda.lamba) {
      const [dx, dy, dz] = [lx - x, H - 0.45 - y, -lo - z],
        r2 = dx * dx + dy * dy + dz * dz,
        k = (dx * nx + dy * ny + dz * nz) / Math.sqrt(r2 || 1);
      e += ((0.16 + 0.84 * Math.max(0, k)) * guc) / (r2 + 1.4);
    }
    const [dx, dy, dz] = [W / 2 - x, 1.3 - y, 0.6 - z],
      r2 = dx * dx + dy * dy + dz * dz,
      gun = ((0.22 + 0.78 * Math.max(0, (dx * nx + dy * ny + dz * nz) / Math.sqrt(r2))) * 6) / (r2 + 5),
      kose = (u: number) => 1 - 0.42 * Math.exp(-Math.max(0, u) / 0.22),
      // Kabuk yuzeyinde kenara, esyada yere uzaklik
      ao = (ny > 0.9 || ny < -0.9 ? kose(Math.min(x, W - x, oda.D + z)) : 1) * kose(Math.abs(ny) > 0.9 ? 9 : Math.min(y, H - y));
    a[i * 2] = e * ao;
    a[i * 2 + 1] = gun * ao;
  }
  g.setAttribute("ic", new THREE.BufferAttribute(a, 2));
}
export const odaTurAdi = (p: BinaPlani, oda: Oda) => TURLER[dukkanlari(p)[oda.dukkan].tur].ad;
