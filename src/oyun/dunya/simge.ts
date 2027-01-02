// Semtin simgeleri: camiler, tren hatti ve gar, otobus duraklari, harita sinirindaki bariyerler.
import type { Koridor } from "./koridor";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { noktalar, PARCA, parcaAdi, type Temel } from "../../ortak/bicim";
import { alan, icinde, ortalama, uzaklik, type Nokta } from "../../ortak/geo";
import { camiGirisi } from "../yaya/ugrak";
import type { UgrakYeri } from "../yaya/ag";
import { cizgiKur, gecitAc, meydanKur } from "./cizgi";
import type { EsyaPlani } from "./esya";
import { santiyeKur } from "./santiye";
import type { Malzemeler } from "./malzeme";
import { CAMI_RENGI, type BinaPlani } from "./plan";
import type { AdliParca, YolSonucu } from "./yol";
const SANTIYE_ORTA: Nokta = [838, -805];
type Engel = EsyaPlani["engeller"][number];

type G = THREE.BufferGeometry;
const TAS = CAMI_RENGI,
  ACIK = 0xeae4d6,
  KURSUN = 0x66717a,
  ALTIN = 0xc9992e,
  CAMR = 0x26323a,
  AHSAP = 0x5a3a22,
  CELIK = 0x6d7478;
export const boyali = (g: G, r: number) => {
  const h = g.index ? g.toNonIndexed() : g,
    c = new THREE.Color(r),
    a = new Float32Array(h.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
  h.setAttribute("color", new THREE.BufferAttribute(a, 3));
  h.deleteAttribute("uv");
  return h;
};
const kutu = (w: number, h: number, d: number, x: number, y: number, z: number, r: number) =>
  boyali(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), r);
const sil = (r1: number, r2: number, h: number, x: number, y: number, z: number, r: number, n = 12) =>
  boyali(new THREE.CylinderGeometry(r1, r2, h, n).translate(x, y + h / 2, z), r);
/** Yarim kure, dibi y kotunda. */
const kubbe = (R: number, x: number, y: number, z: number, basik = 0.86, n = 28) =>
  boyali(
    new THREE.SphereGeometry(R, n, Math.ceil(n / 3), 0, Math.PI * 2, 0, Math.PI / 2).scale(1, basik, 1).translate(x, y, z),
    KURSUN,
  );
function alem(x: number, y: number, z: number, b: number): G[] {
  return [
    sil(0.05 * b, 0.09 * b, 0.9 * b, x, y, z, ALTIN, 8),
    ...[0.2, 0.5, 0.72].map((h, i) =>
      boyali(new THREE.SphereGeometry((0.2 - i * 0.05) * b, 10, 7).translate(x, y + h * b, z), ALTIN),
    ),
    boyali(
      new THREE.TorusGeometry(0.26 * b, 0.045 * b, 6, 18, Math.PI * 1.62)
        .rotateZ(Math.PI / 2 + Math.PI * 0.19)
        .translate(x, y + 1.16 * b, z),
      ALTIN,
    ),
  ];
}
/** Sivri kemerli pencere ya da kapi: x ekseni duvar boyunca, z disari. */
function kemer(w: number, h: number, sove: number, ic: number, der = 0.1): G[] {
  const sek = (a: number, b: number) => {
    const s = new THREE.Shape();
    s.moveTo(-a, 0);
    s.lineTo(a, 0);
    s.lineTo(a, b - a * 1.15);
    s.quadraticCurveTo(a * 0.92, b - a * 0.3, 0, b);
    s.quadraticCurveTo(-a * 0.92, b - a * 0.3, -a, b - a * 1.15);
    s.closePath();
    return s;
  };
  const dis = sek(w / 2 + sove, h + sove);
  dis.holes.push(
    new THREE.Path(
      sek(w / 2, h)
        .getPoints(5)
        .reverse(),
    ),
  );
  return [
    boyali(new THREE.ExtrudeGeometry(dis, { depth: der, bevelEnabled: false, curveSegments: 5 }), ACIK),
    boyali(new THREE.ShapeGeometry(sek(w / 2, h), 5).translate(0, 0, 0.03), ic),
  ];
}
function minare(x: number, z: number, H: number, taban: number): G[] {
  const s = H * 0.64,
    r = Math.min(1.15, 0.55 + H / 60),
    g = [
      kutu(r * 2.7, taban, r * 2.7, x, 0, z, TAS),
      sil(r, r * 1.75, r * 1.6, x, taban, z, TAS, 8),
      sil(r * 0.92, r, s - taban - r * 1.6, x, taban + r * 1.6, z, ACIK, 14),
      sil(r * 1.14, r * 1.14, 0.22, x, taban + r * 1.6, z, TAS, 14),
    ];
  [1.08, 1.3, 1.52].forEach((k, i) => g.push(sil(r * (k + 0.2), r * k, 0.34, x, s + i * 0.34, z, i % 2 ? TAS : ACIK, 16)));
  g.push(
    sil(r * 1.78, r * 1.78, 0.16, x, s + 1.02, z, TAS, 16),
    boyali(new THREE.CylinderGeometry(r * 1.72, r * 1.72, 1.05, 16, 1, true).translate(x, s + 1.7, z), ACIK),
    sil(r * 1.8, r * 1.8, 0.1, x, s + 2.2, z, TAS, 16),
  );
  g.push(
    sil(r * 0.72, r * 0.76, H * 0.2 - 1.1, x, s + 1.1, z, ACIK, 14),
    sil(r * 0.92, r * 0.92, 0.25, x, s + H * 0.2, z, TAS, 14),
    boyali(new THREE.ConeGeometry(r * 0.9, H * 0.16, 14).translate(x, s + H * 0.28 + 0.25, z), KURSUN),
    ...alem(x, s + H * 0.36 + 0.1, z, 0.85),
  );
  return g;
}
/** Tabanin yonlu sinir kutusu: eksen en uzun kenar. */
function kutuYon(p: Nokta[]) {
  let e = 0,
    a = 0;
  p.forEach((q, i) => {
    const b = p[(i + 1) % p.length],
      L = uzaklik(q, b);
    if (L > e) {
      e = L;
      a = Math.atan2(b[1] - q[1], b[0] - q[0]);
    }
  });
  const c = Math.cos(a),
    s = Math.sin(a),
    us = p.map((q) => q[0] * c + q[1] * s),
    vs = p.map((q) => -q[0] * s + q[1] * c),
    u0 = Math.min(...us),
    u1 = Math.max(...us),
    v0 = Math.min(...vs),
    v1 = Math.max(...vs),
    u = (u0 + u1) / 2,
    v = (v0 + v1) / 2;
  return { a, c, s, x: u * c - v * s, z: u * s + v * c, U: (u1 - u0) / 2, V: (v1 - v0) / 2 };
}
export interface CamiOlcu {
  x: number;
  z: number;
  R: number;
  a: number;
  U: number;
  V: number;
  H: number;
  iki: boolean;
}
export function camiOlcu(ust: Nokta[], h: number): CamiOlcu {
  const k = kutuYon(ust),
    R = Math.min(9, Math.max(2.4, Math.min(k.U, k.V) * 0.74)),
    A = Math.abs(alan(ust));
  return { ...k, R, H: Math.max(21, Math.min(38, h * 1.7 + R * 2.1)), iki: A > 520 };
}

/** Cami kapisinin cephesi; yoksa -1. */
export function camiKapisi(p: Pick<BinaPlani, "cepheler">, komsu: Pick<BinaPlani, "cepheler" | "zemin">[] = []): number {
  const kible: Nokta = [0.47, 0.88];
  let kapi = -1,
    e = -9;
  p.cepheler.forEach((c, i) => {
    // Kapi yere yakin ve onu acik cephededir: ucurum tarafinda ya da komsu duvarina bakan yuzde olmaz
    const s =
      -(c.d[0] * kible[0] + c.d[1] * kible[1]) * 2 +
      Math.min(1, c.L / 12) -
      (c.alt && c.alt.bosluk > 2.3 ? 5 : 0) -
      (c.tur === "arka" ? 0.8 : 0) -
      ([2, 4, 6].some((u) => {
        const q: Nokta = [c.a[0] + (c.u[0] * c.L) / 2 + c.d[0] * u, c.a[1] + (c.u[1] * c.L) / 2 + c.d[1] * u];
        return komsu.some((b) => b.cepheler !== p.cepheler && icinde(q, b.zemin));
      })
        ? 4
        : 0);
    if (c.L > 4 && c.tur !== "bitisik" && s > e) {
      e = s;
      kapi = i;
    }
  });
  return kapi;
}
function cami(
  p: BinaPlani,
  kapi: number,
  bos: (q: Nokta, r: number) => boolean,
  engeller: Engel[],
  kot: (x: number, z: number) => number,
): { tas: G[]; parlak: G[]; basamak: [Nokta, number, number, number, number, number][]; giris?: UgrakYeri } {
  const basamak: [Nokta, number, number, number, number, number][] = [];
  let giris: UgrakYeri | undefined;
  const tas: G[] = [],
    parlak: G[] = [],
    o = camiOlcu(p.ust, p.h),
    yer = (u: number, v: number): Nokta => [
      o.x + u * Math.cos(o.a) - v * Math.sin(o.a),
      o.z + u * Math.sin(o.a) + v * Math.cos(o.a),
    ],
    h = p.h,
    R = o.R;
  // Kasnak, buyuk kubbe, kose kubbeleri ve uzun kenarda yarim kubbeler
  tas.push(
    boyali(new THREE.CylinderGeometry(R * 1.05, R * 1.1, 0.5, 8).rotateY(Math.PI / 8 - o.a).translate(o.x, h + 0.25, o.z), TAS),
    sil(R * 1.0, R * 1.0, 1.9, o.x, h + 0.4, o.z, ACIK, 24),
    sil(R * 1.05, R * 1.05, 0.22, o.x, h + 2.2, o.z, TAS, 24),
  );
  parlak.push(kubbe(R, o.x, h + 2.4, o.z), ...alem(o.x, h + 2.35 + R * 0.86, o.z, Math.max(1, R / 4)));
  const ps = kemer(0.62, 1.25, 0.1, CAMR, 0.06),
    nk = Math.max(8, Math.round(R * 2.4));
  for (let i = 0; i < nk; i++) {
    const a = (i / nk) * Math.PI * 2;
    for (const g of ps)
      tas.push(
        g
          .clone()
          .rotateY(a)
          .translate(o.x + Math.sin(a) * R, h + 0.6, o.z + Math.cos(a) * R),
      );
  }
  const rk = Math.min((o.U - R * 0.62) * 0.5, (o.V - R * 0.62) * 0.5, R * 0.42);
  if (rk > 0.7)
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        const q = yer(u * (o.U - rk * 1.25), v * (o.V - rk * 1.25));
        if (icinde(q, p.ust)) {
          tas.push(sil(rk * 1.04, rk * 1.04, 0.7, q[0], h, q[1], TAS, 14));
          parlak.push(kubbe(rk, q[0], h + 0.7, q[1], 0.9, 14), ...alem(q[0], h + 0.65 + rk * 0.9, q[1], 0.6));
        }
      }
  if (o.U > R * 1.45)
    for (const u of [-1, 1]) {
      const q = yer(u * R * 0.98, 0),
        r2 = Math.min(R * 0.7, o.U - R * 0.98);
      if (icinde(yer(u * (R * 0.98 + r2 * 0.8), 0), p.ust)) {
        tas.push(sil(r2, r2, 0.6, q[0], h, q[1], TAS, 20));
        parlak.push(kubbe(r2, q[0], h + 0.6, q[1], 0.8, 20));
      }
    }
  // Duvar saçağı ve iki sira pencere; kapi kibleden (guneydogu) uzak cephede
  const ustP = kemer(0.95, 2.3, 0.14, CAMR),
    altP = [
      kutu(1.24, 1.9, 0.1, 0, -0.12, 0.03, ACIK),
      kutu(0.95, 1.65, 0.05, 0, 0, 0.08, CAMR),
      ...[-0.24, 0, 0.24].map((x) => kutu(0.03, 1.65, 0.03, x, 0, 0.12, 0x3a3d3e)),
      ...[0.4, 0.82, 1.24].map((y) => kutu(0.95, 0.03, 0.03, 0, y, 0.12, 0x3a3d3e)),
    ],
    kapiG = [...kemer(1.9, 3.3, 0.35, AHSAP, 0.22), kutu(0.05, 2.6, 0.04, 0, 0, 0.05, 0x2f1d10)];
  p.cepheler.forEach((c, i) => {
    const don = Math.atan2(c.d[0], c.d[1]),
      koy = (g: G[], x: number, y: number, dis = 0) => {
        for (const q of g)
          tas.push(
            q
              .clone()
              .rotateY(don)
              .translate(c.a[0] + c.u[0] * x + c.d[0] * dis, y, c.a[1] + c.u[1] * x + c.d[1] * dis),
          );
      };
    koy([kutu(c.L + 0.36, 0.34, 0.36, 0, 0, 0.06, ACIK), kutu(c.L + 0.1, 0.16, 0.2, 0, -h * 0.47, 0.04, ACIK)], c.L / 2, h - 0.3);
    if (c.tur === "bitisik" || c.L < 3) return;
    const n = Math.max(1, Math.floor((c.L - 1) / 3.3));
    for (let j = 0; j < n; j++) {
      const x = c.L / 2 + (j - (n - 1) / 2) * 3.3;
      if (i === kapi && Math.abs(x - c.L / 2) < 1.9) continue;
      if (h > 6) koy(ustP, x, h * 0.6);
      koy(altP, x, 1.1);
    }
    if (i !== kapi) return;
    koy(kapiG, c.L / 2, 0.15);
    // Yamacta kapi yuksekte kalir: onune tam genislikte tas basamak
    const on = (o: number): Nokta => [c.a[0] + (c.u[0] * c.L) / 2 + c.d[0] * o, c.a[1] + (c.u[1] * c.L) / 2 + c.d[1] * o],
      dip = (o: number) => Math.min(...[-1.4, 0, 1.4].map((e) => kot(on(o)[0] + c.u[0] * e, on(o)[1] + c.u[1] * e))) - p.kot0;
    let fark = 0.15 - dip(1.2);
    // Zemin yola dogru alcalir: en alt basamak da bastigi yerden olculur
    for (let i = 0; i < 3 && fark > 0.25; i++)
      fark = Math.max(fark, 0.15 - dip(0.9 + (Math.ceil(fark / 0.17) - 1) * 0.29 + 0.15));
    if (fark > 0.25 && fark < 2.6) {
      const n = Math.ceil(fark / 0.17);
      for (let k = 0; k < n; k++) {
        const ust = 0.15 - (k * fark) / n,
          d = 0.9 + k * 0.29;
        koy(
          [kutu(2.9 + k * 0.01, ust + 3 - (0.15 - fark), d, 0, 0, d / 2, k % 2 ? 0xc9c2b3 : 0xd3ccbe)],
          c.L / 2,
          0.15 - fark - 3,
        );
        basamak.push([on(d / 2), don, 2.9, d, 0.15 - fark - 0.5, ust]);
      }
    }
    if (fark < 2.6) giris = camiGirisi(p, i, fark > 0.25 ? 0.29 * (Math.ceil(fark / 0.17) - 1) : 0);
    // Son cemaat yeri: uc gozlu revak
    const D = 3.4,
      g = Math.min(3.6, (c.L - 0.6) / 3),
      kose = (x: number, d: number): Nokta => [c.a[0] + c.u[0] * x + c.d[0] * d, c.a[1] + c.u[1] * x + c.d[1] * d];
    if (
      g < 2.4 ||
      ![-1.5, -0.5, 0.5, 1.5].every((t) => bos(kose(c.L / 2 + t * g, D + 0.4), 0.3) && bos(kose(c.L / 2 + t * g, D * 0.5), 0.3))
    )
      return;
    koy(
      [kutu(g * 3 + 0.5, 0.15, D + 0.3, 0, 0, D / 2, 0xc3bcae), kutu(g * 3 + 0.5, 0.4, D + 0.2, 0, 3.55, D / 2, ACIK)],
      c.L / 2,
      0,
    );
    for (const t of [-1.5, -0.5, 0.5, 1.5]) {
      koy(
        [
          sil(0.17, 0.2, 2.7, 0, 0.45, 0, 0xcfc8ba, 12),
          kutu(0.52, 0.3, 0.52, 0, 0.15, 0, ACIK),
          kutu(0.5, 0.42, 0.5, 0, 3.13, 0, ACIK),
        ],
        c.L / 2 + t * g,
        0,
        D - 0.15,
      );
      const q = kose(c.L / 2 + t * g, D - 0.15);
      engeller.push({ x: q[0], z: q[1], r: 0.28, h: 4 });
    }
    for (const t of [-1, 0, 1]) {
      const q = kose(c.L / 2 + t * g, D / 2);
      tas.push(sil(g * 0.43, g * 0.43, 0.3, q[0], 3.95, q[1], TAS, 16));
      parlak.push(kubbe(g * 0.42, q[0], 4.25, q[1], 0.8, 16));
    }
  });
  // Minare: once kapi tarafindaki koseler
  const kk = p.cepheler[kapi],
    sira = [
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ]
      .map(([u, v]) => ({ q: yer(u * (o.U + 1.5), v * (o.V - 0.8)), ic: yer(u * (o.U - 1.4), v * (o.V - 1.4)) }))
      .sort((a, b) => (kk ? (b.q[0] - a.q[0]) * kk.d[0] + (b.q[1] - a.q[1]) * kk.d[1] : 0));
  let n = o.iki ? 2 : 1;
  for (const { q, ic } of sira) {
    if (!n) break;
    const yerinde = bos(q, 1.7) ? q : icinde(ic, p.ust) ? ic : null;
    if (!yerinde) continue;
    n--;
    const g = minare(yerinde[0], yerinde[1], o.H, yerinde === q ? h * 0.75 : h + 1.4);
    tas.push(...g);
    if (yerinde === q) engeller.push({ x: q[0], z: q[1], r: 1.6, h: 8 });
  }
  return { tas, parlak, basamak, giris };
}

const durakG = () => {
  const G: G[] = [
    kutu(3.7, 0.1, 1.5, 0, 2.45, 0.05, 0xe8e9e7),
    kutu(3.7, 0.16, 0.05, 0, 2.42, 0.82, 0x17478c),
    kutu(2.5, 0.05, 0.38, -0.3, 0.45, -0.38, 0x9b6b3d),
    kutu(2.5, 0.3, 0.04, -0.3, 0.62, -0.56, 0x9b6b3d),
  ];
  for (const x of [-1.75, 1.75]) for (const z of [-0.62, 0.6]) G.push(kutu(0.07, 2.45, 0.07, x, 0, z, CELIK));
  for (const x of [-1.2, 0.6]) G.push(kutu(0.05, 0.45, 0.32, x, 0, -0.38, CELIK));
  G.push(kutu(0.07, 3, 0.07, 2.35, 0, 0.55, CELIK));
  return G;
};
const durakCam = () => [
  new THREE.BoxGeometry(3.4, 1.9, 0.02).translate(0, 1.35, -0.62),
  new THREE.BoxGeometry(0.02, 1.9, 1.05).translate(-1.75, 1.35, 0),
];

export interface SimgeSonucu {
  /** Meydan kasalarindaki agaclar. */ agac: EsyaPlani["agac"];
  /** Meydan banklari: x, z, yon. */ oturak: number[];
  /** Yayanin girdigi cami kapilari. */ camiKapi: UgrakYeri[];
  mesh: THREE.Mesh[];
  engeller: Engel[];
  duvar: { k: number[]; s: number[] };
  /** Duraklar: yeri ve yola bakan yonu. */ durak: { x: number; z: number; aci: number }[];
}
export function simgeKur(
  p: AdliParca,
  temel: Temel,
  planlar: BinaPlani[],
  yol: Pick<YolSonucu, "yukseklik" | "kot" | "asfaltta" | "arazi">,
  icerde: (q: Nokta) => boolean,
  m: Malzemeler,
  arac: Koridor = () => false,
): SimgeSonucu {
  const engeller: Engel[] = [],
    tas: G[] = [],
    parlak: G[] = [],
    celik: G[] = [],
    saydam: G[] = [],
    mesh: THREE.Mesh[] = [],
    camiKapi: UgrakYeri[] = [],
    D = { k: [] as number[], s: [] as number[] },
    durak: SimgeSonucu["durak"] = [];
  const bos = (q: Nokta, r: number) =>
      !arac(q[0], q[1], Math.min(r, 0.6)) &&
      [
        [0, 0],
        [r, 0],
        [-r, 0],
        [0, r],
        [0, -r],
      ].every(
        ([a, b]) => !icerde([q[0] + a, q[1] + b]) && !yol.asfaltta(q[0] + a, q[1] + b) && yol.kot(q[0] + a, q[1] + b) > -0.3,
      ),
    burada = (q: Nokta) => parcaAdi(q[0], q[1]) === p.ad;
  const levha = (mt: THREE.Material, w: number, h: number, x: number, y: number, z: number, a: number) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(a).translate(x, y, z), mt);
    o.name = "simge-levha";
    mesh.push(o);
  };
  // Camiler: birbirine yakin kayitlarin en buyugu
  const camiler = planlar.filter((b) => b.tur === "cami");
  for (const b of camiler)
    if (
      !b.elle &&
      Math.abs(alan(b.ust)) > 90 &&
      !camiler.some((c) => c !== b && uzaklik(c.orta, b.orta) < 45 && Math.abs(alan(c.ust)) > Math.abs(alan(b.ust)))
    ) {
      const g = cami(b, camiKapisi(b, planlar), bos, engeller, yol.yukseklik);
      for (const x of [...g.tas, ...g.parlak]) x.translate(0, b.kot0, 0);
      tas.push(...g.tas);
      parlak.push(...g.parlak);
      if (g.giris) camiKapi.push(g.giris);
      // Basamaga yurunerek cikilir
      for (const [q, a, w, d, alt, ust] of g.basamak) {
        const o = D.k.length / 3;
        for (const y of [alt, ust])
          for (const [x, z] of [
            [-w / 2, -d / 2],
            [w / 2, -d / 2],
            [w / 2, d / 2],
            [-w / 2, d / 2],
          ])
            D.k.push(q[0] + x * Math.cos(a) + z * Math.sin(a), b.kot0 + y, q[1] - x * Math.sin(a) + z * Math.cos(a));
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4;
          D.s.push(o + i, o + j, o + 4 + j, o + i, o + 4 + j, o + 4 + i);
        }
        D.s.push(o + 4, o + 5, o + 6, o + 4, o + 6, o + 7);
      }
    }

  // Duraklar: en yakin yolun kaldirimi, yolcu yola bakar
  const yerler: Nokta[] = [];
  for (const n of p.n)
    if (n.t === "durak") {
      const q: Nokta = [n.p[0] / 10, n.p[1] / 10];
      let en: { d: number; a: Nokta; u: Nokta; t: number; g: number; yn: number } | undefined;
      for (const y of p.y)
        if (y.s <= 4 && !y.y) {
          const l = noktalar(y.p);
          for (let i = 1; i < l.length; i++) {
            const L = uzaklik(l[i - 1], l[i]);
            if (L < 1) continue;
            const u: Nokta = [(l[i][0] - l[i - 1][0]) / L, (l[i][1] - l[i - 1][1]) / L],
              t = Math.max(0, Math.min(L, (q[0] - l[i - 1][0]) * u[0] + (q[1] - l[i - 1][1]) * u[1])),
              dx = q[0] - l[i - 1][0] - u[0] * t,
              dz = q[1] - l[i - 1][1] - u[1] * t,
              d = Math.hypot(dx, dz);
            if (d < 22 && (!en || d < en.d)) en = { d, a: l[i - 1], u, t, g: y.g / 20, yn: u[0] * dz - u[1] * dx >= 0 ? 1 : -1 };
          }
        }
      if (!en) continue;
      const { a, u, t, g, yn } = en;
      let k: Nokta | undefined;
      for (const o of [1.75, 1.45, 2.3])
        for (const s of [0, 4, -4, 8, -8]) {
          const c: Nokta = [a[0] + u[0] * (t + s) - u[1] * (g + o) * yn, a[1] + u[1] * (t + s) + u[0] * (g + o) * yn];
          if (
            !k &&
            [
              [-1.9, -0.7],
              [1.9, -0.7],
              [-1.9, 0.6],
              [2.4, 0.6],
              [0, 0],
            ].every(([i, j]) => {
              const r: Nokta = [c[0] + u[0] * i - u[1] * j * -yn, c[1] + u[1] * i + u[0] * j * -yn];
              return yol.kot(r[0], r[1]) > 0.121 && yol.kot(r[0], r[1]) < 0.4 && !yol.asfaltta(r[0], r[1]) && !icerde(r);
            }) &&
            [-1.75, 0, 1.75].every((i) => !arac(c[0] + u[0] * i + u[1] * -yn * 0.6, c[1] + u[1] * i - u[0] * -yn * 0.6, 0.35)) &&
            !yerler.some((r) => uzaklik(r, c) < 6)
          )
            k = c;
        }
      if (!k) continue;
      yerler.push(k);
      const aci = Math.atan2(u[1] * yn, -u[0] * yn),
        h = yol.yukseklik(k[0], k[1]),
        M = new THREE.Matrix4().makeRotationY(aci).setPosition(k[0], h, k[1]),
        yer = (x: number, z: number) => new THREE.Vector3(x, 0, z).applyMatrix4(M);
      durak.push({ x: k[0], z: k[1], aci });
      celik.push(...durakG().map((x) => x.applyMatrix4(M)));
      // Yokusta durak duz durur: altina beton taban gelir
      const alcak = Math.min(
        ...[-1.9, 1.9].flatMap((x) => [-0.7, 0.6].map((z) => yer(x, z))).map((q) => yol.yukseklik(q.x, q.z)),
      );
      if (h - alcak > 0.06) tas.push(kutu(4.3, h - alcak + 0.1, 1.6, 0, alcak - h - 0.08, -0.05, 0xa9a59c).applyMatrix4(M));
      saydam.push(...durakCam().map((x) => x.applyMatrix4(M)));
      const l = yer(2.35, 0.6),
        mt = m.levha("durak", (n.ad ?? "Halkalı").slice(0, 26));
      levha(mt, 0.95, 0.48, l.x, h + 2.72, l.z, aci);
      for (const x of [-1.75, 0, 1.75]) {
        const c = yer(x, -0.6);
        engeller.push({ x: c.x, z: c.z, r: 0.35, h: 2.4 });
      }
    }

  const [X, Z] = p.ad.split("_").map((v) => Number(v) * PARCA),
    cz = cizgiKur(
      gecitAc(
        p.w ?? [],
        X,
        Z,
        // Bahce duvari cami kapisinin onunde acilir
        camiler.flatMap((b) => {
          const c = b.cepheler[camiKapisi(b, planlar)];
          return c
            ? [{ k: [c.a[0] + (c.u[0] * c.L) / 2, c.a[1] + (c.u[1] * c.L) / 2] as Nokta, d: c.d, yari: 1.9, uzun: 7 }]
            : [];
        }),
      ),
      X,
      Z,
      yol.kot,
      yol.arazi.oku,
    ),
    agac: EsyaPlani["agac"] = [],
    oturak: number[] = [];
  tas.push(...cz.tas);
  D.k.push(...cz.duvar.k);
  D.s.push(...cz.duvar.s);
  for (const al of temel.alanlar)
    if (al.t === "meydan") {
      const q = noktalar(al.p);
      if (!burada(ortalama(q))) continue;
      const g = meydanKur(q, yol.yukseklik, bos, !!al.yalin);
      tas.push(...g.tas);
      celik.push(...g.celik);
      parlak.push(...g.su.map((s) => boyali(s, 0x2f5560)));
      engeller.push(...g.engeller);
      agac.push(...g.agac);
      oturak.push(...g.oturak);
    } else if (al.t === "toprak") {
      const q = noktalar(al.p);
      // Metro santiyesinin perdesi ve yonetim binasi elle modellendi
      if (icinde(SANTIYE_ORTA, q)) continue;
      if (!q.some(([x, z]) => Math.abs(x - X - PARCA / 2) < 1200 && Math.abs(z - Z - PARCA / 2) < 1200)) continue;
      const g = santiyeKur({ p: q, burada, yukseklik: yol.yukseklik, bos: (k) => bos(k, 1.5) });
      tas.push(...g.tas);
      celik.push(...g.celik);
      engeller.push(...g.engeller);
      const e = D.k.length / 3;
      D.k.push(...g.duvar.k);
      D.s.push(...g.duvar.s.map((v) => v + e));
    }

  // Harita sinirinda beton bariyer ve levha
  for (const [bx, bz, a] of temel.bariyer) {
    const q: Nokta = [bx / 10, bz / 10],
      ic: Nokta = [q[0] - Math.cos(a) * 3, q[1] - Math.sin(a) * 3];
    if (!burada(ic)) continue;
    const h = yol.yukseklik(ic[0], ic[1]),
      u: Nokta = [-Math.sin(a), Math.cos(a)];
    for (const t of [-1.5, -0.5, 0.5, 1.5]) {
      const s = new THREE.Shape(
          [
            [-0.3, 0],
            [0.3, 0],
            [0.3, 0.08],
            [0.13, 0.33],
            [0.08, 0.85],
            [-0.08, 0.85],
            [-0.13, 0.33],
            [-0.3, 0.08],
          ].map(([x, y]) => new THREE.Vector2(x, y)),
        ),
        x = ic[0] + u[0] * t * 3,
        z = ic[1] + u[1] * t * 3;
      tas.push(
        boyali(
          new THREE.ExtrudeGeometry(s, { depth: 2.9, bevelEnabled: false }).translate(0, 0, -1.45).rotateY(-a).translate(x, h, z),
          0xb9b5ab,
        ),
      );
    }
    levha(
      m.levha("kapali"),
      3.2,
      0.6,
      ic[0] - Math.cos(a) * 0.22,
      h + 1.3,
      ic[1] - Math.sin(a) * 0.22,
      Math.atan2(-Math.cos(a), -Math.sin(a)),
    );
    for (const t of [-1.2, 1.2]) celik.push(kutu(0.08, 1.62, 0.08, ic[0] + u[0] * t, h, ic[1] + u[1] * t, CELIK));
  }
  const hat: G[] = [],
    balast: G[] = [];
  ray(p, temel, yol, hat, balast, burada, engeller);
  for (const g of [...hat, ...balast]) {
    const k = g.attributes.position;
    for (let i = 0; i < k.count; i++) k.setY(i, k.getY(i) + yol.arazi.oku(k.getX(i), k.getZ(i)));
  }
  celik.push(...hat);
  tas.push(...balast);
  peron(p, temel, celik, tas, levha, m, D, burada, yol.arazi.oku);
  const birlestir = (l: G[], mt: THREE.Material, ad: string) => {
    if (!l.length) return;
    const g = mergeGeometries(
      l.map((x) => {
        const y = x.index ? x.toNonIndexed() : x;
        if (mt === m.saydam) y.deleteAttribute("uv");
        return y;
      }),
    )!;
    const o = new THREE.Mesh(g, mt);
    o.name = ad;
    o.castShadow = mt !== m.saydam;
    mesh.push(o);
  };
  birlestir(tas, m.parcaSiva, "simge-tas");
  birlestir(parlak, m.parca, "simge-parlak");
  birlestir(celik, m.parca, "simge-celik");
  birlestir(saydam, m.saydam, "simge-cam");
  birlestir(cz.cit, m.citle, "simge-cit");
  return { mesh, engeller, duvar: D, agac, durak, oturak, camiKapi };
}

/** Balast, travers, iki ray ve katener direkleri; asfaltta hat yola gomulur. */
function ray(
  p: AdliParca,
  temel: Temel,
  yol: Pick<YolSonucu, "asfaltta" | "kot">,
  celik: G[],
  tas: G[],
  burada: (q: Nokta) => boolean,
  engeller: Engel[],
) {
  const [X, Z] = p.ad.split("_").map((v) => Number(v) * PARCA),
    hepsi = temel.raylar.map(noktalar),
    yakin = hepsi.filter((l) => l.some((q) => q[0] > X - 60 && q[0] < X + PARCA + 60 && q[1] > Z - 60 && q[1] < Z + PARCA + 60));
  if (!yakin.length) return;
  const k = { b: [] as number[], c: [] as number[] },
    r = { b: [] as number[], c: [] as number[] },
    R = (h: number) => new THREE.Color(h),
    CAKIL = [R(0x5f5a54), R(0x4f4a45)],
    TRV = R(0x908b80),
    RAY = R(0x7a6a5e),
    UST = R(0xb9bcbe);
  const dort = (h: typeof k, a: number[], b: number[], c: number[], d: number[], renk: THREE.Color) => {
    for (const v of [a, b, c, a, c, d]) {
      h.b.push(...v);
      h.c.push(renk.r, renk.g, renk.b);
    }
  };
  yakin.forEach((l, no) => {
    let u = 0;
    for (let i = 1; i < l.length; i++) {
      const a = l[i - 1],
        b = l[i],
        L = uzaklik(a, b);
      if (L < 0.2) continue;
      const d: Nokta = [(b[0] - a[0]) / L, (b[1] - a[1]) / L],
        N = Math.ceil(L / 5);
      for (let j = 0; j < N; j++) {
        const s0 = (L * j) / N,
          s1 = (L * (j + 1)) / N,
          o: Nokta = [a[0] + (d[0] * (s0 + s1)) / 2, a[1] + (d[1] * (s0 + s1)) / 2];
        if (!burada(o)) continue;
        const as = yol.asfaltta(o[0], o[1]),
          zemin = yol.kot(o[0], o[1]);
        if (zemin < -0.6) continue;
        const h = as ? zemin - 0.14 : 0.3,
          P = (s: number, y: number, t: number) => [a[0] + d[0] * s - d[1] * t, y, a[1] + d[1] * s + d[0] * t],
          e0 = s0 - (j ? 0 : 0.03),
          e1 = s1 + 0.03;
        if (!as) {
          dort(k, P(e0, h, -1.55), P(e0, h, 1.55), P(e1, h, 1.55), P(e1, h, -1.55), CAKIL[(i + j) % 2]);
          for (const t of [-1, 1]) {
            const x = [P(e0, h, 1.55 * t), P(e0, -0.02, 2.2 * t), P(e1, -0.02, 2.2 * t), P(e1, h, 1.55 * t)];
            if (t < 0) x.reverse();
            dort(k, x[0], x[1], x[2], x[3], CAKIL[1]);
          }
          for (let s = Math.ceil((u + s0) / 0.62) * 0.62 - u; s < s1; s += 0.62)
            dort(k, P(s, h + 0.03, -1.25), P(s, h + 0.03, 1.25), P(s + 0.26, h + 0.03, 1.25), P(s + 0.26, h + 0.03, -1.25), TRV);
        }
        for (const t of [-0.7525, 0.7525]) {
          dort(
            r,
            P(e0, h + 0.17, t - 0.036),
            P(e0, h + 0.17, t + 0.036),
            P(e1, h + 0.17, t + 0.036),
            P(e1, h + 0.17, t - 0.036),
            UST,
          );
          if (!as) {
            dort(
              r,
              P(e0, h + 0.17, t + 0.036),
              P(e0, h + 0.02, t + 0.06),
              P(e1, h + 0.02, t + 0.06),
              P(e1, h + 0.17, t + 0.036),
              RAY,
            );
            dort(
              r,
              P(e0, h + 0.02, t - 0.06),
              P(e0, h + 0.17, t - 0.036),
              P(e1, h + 0.17, t - 0.036),
              P(e1, h + 0.02, t - 0.06),
              RAY,
            );
          }
        }
      }
      // Katener: 48 metrede bir direk; baska hattin ustune gelmez
      for (let s = Math.ceil(u / 48) * 48 - u; s < L; s += 48)
        for (const t of [2.9, -2.9]) {
          const q: Nokta = [a[0] + d[0] * s - d[1] * t, a[1] + d[1] * s + d[0] * t];
          if (
            !burada(q) ||
            yol.asfaltta(q[0], q[1]) ||
            yol.kot(q[0], q[1]) < -0.3 ||
            yakin.some((o, n2) => n2 !== no && o.some((v, w) => w && cizgiye(q, o[w - 1], v) < 2.3)) ||
            engeller.some((e) => Math.hypot(e.x - q[0], e.z - q[1]) < 2)
          )
            continue;
          const y = Math.atan2(d[1], d[0]),
            g = [
              kutu(0.26, 7.2, 0.26, 0, 0, 0, 0x8b9194),
              kutu(0.07, 0.07, 3.1, 0, 6.6, -1.5, 0x8b9194),
              kutu(0.05, 0.05, 2.7, 0, 5.75, -1.4, 0x8b9194),
              kutu(0.5, 0.35, 0.5, 0, 0, 0, 0xa9a59c),
            ];
          celik.push(...g.map((x) => (t < 0 ? x.rotateY(Math.PI) : x).rotateY(-y).translate(q[0], 0, q[1])));
          engeller.push({ x: q[0], z: q[1], r: 0.25, h: 7 });
          break;
        }
      {
        const o: Nokta = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (burada(o) && yol.kot(o[0], o[1]) > -0.6)
          for (const y of [5.5, 6.6])
            celik.push(
              boyali(
                new THREE.BoxGeometry(L + 0.02, 0.025, 0.025).rotateY(-Math.atan2(d[1], d[0])).translate(o[0], y, o[1]),
                0x2b2b2b,
              ),
            );
      }
      u += L;
    }
  });
  const geo = (h: typeof k) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(h.b, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(h.c, 3));
    g.computeVertexNormals();
    const n = g.attributes.normal;
    for (let i = 0; i < n.count; i += 3)
      if (n.getY(i) < 0) {
        for (let j = i; j < i + 3; j++) n.setXYZ(j, -n.getX(j), -n.getY(j), -n.getZ(j));
        const v = h.b.slice((i + 1) * 3, (i + 2) * 3),
          w = h.b.slice((i + 2) * 3, (i + 3) * 3);
        g.attributes.position.setXYZ(i + 1, w[0], w[1], w[2]);
        g.attributes.position.setXYZ(i + 2, v[0], v[1], v[2]);
      }
    return g;
  };
  if (k.b.length) tas.push(geo(k));
  if (r.b.length) celik.push(geo(r));
}
export const cizgiye = (q: Nokta, a: Nokta, b: Nokta) => {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(a[0] + dx * t - q[0], a[1] + dz * t - q[1]);
};

/** Peron: 1 metre yuksek tabliye, sari cizgi, orta bolumde sacak, HALKALI levhalari. */
function peron(
  p: AdliParca,
  temel: Temel,
  celik: G[],
  tas: G[],
  levha: (mt: THREE.Material, w: number, h: number, x: number, y: number, z: number, a: number) => void,
  m: Malzemeler,
  D: { k: number[]; s: number[] },
  burada: (q: Nokta) => boolean,
  arazi: (x: number, z: number) => number,
) {
  for (const al of temel.alanlar)
    if (al.t === "peron") {
      let q = noktalar(al.p);
      if (!burada(ortalama(q))) continue;
      if (alan(q) < 0) q = q.reverse();
      const yer = arazi(...ortalama(q)),
        PH = yer + 1,
        o = kutuYon(q),
        govde = (l: Nokta[], y0: number, y1: number, r: number) => {
          const s = new THREE.Shape(l.map((v) => new THREE.Vector2(v[0], -v[1])));
          return boyali(
            new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0),
            r,
          );
        };
      tas.push(govde(q, yer - 0.4, PH, 0xa9a59b));
      q.forEach((a, i) => {
        const b = q[(i + 1) % q.length],
          e = D.k.length / 3;
        D.k.push(a[0], yer - 0.3, a[1], b[0], yer - 0.3, b[1], b[0], PH, b[1], a[0], PH, a[1]);
        D.s.push(e, e + 1, e + 2, e, e + 2, e + 3);
      });
      // Sari uyari seridi: uzun kenarlarin 0.8 m icinde
      q.forEach((a, i) => {
        const b = q[(i + 1) % q.length],
          L = uzaklik(a, b);
        if (L < 6) return;
        const d: Nokta = [(b[0] - a[0]) / L, (b[1] - a[1]) / L],
          o2 = icinde([(a[0] + b[0]) / 2 - d[1] * 0.8, (a[1] + b[1]) / 2 + d[0] * 0.8], q) ? 0.8 : -0.8;
        tas.push(
          boyali(
            new THREE.BoxGeometry(L - 0.5, 0.02, 0.4)
              .rotateY(-Math.atan2(d[1], d[0]))
              .translate((a[0] + b[0]) / 2 - d[1] * o2, PH + 0.01, (a[1] + b[1]) / 2 + d[0] * o2),
            0xd8a92a,
          ),
        );
      });
      if (o.U < 40 || o.V > 14) continue; // Orta %45'te sacak
      const eks = (l: Nokta[], s: number, isaret: number): Nokta[] => {
        const f = (v: Nokta) => isaret * ((v[0] - o.x) * o.c + (v[1] - o.z) * o.s - s),
          r: Nokta[] = [];
        l.forEach((a, i) => {
          const b = l[(i + 1) % l.length],
            x = f(a),
            y = f(b);
          if (x >= 0) r.push(a);
          if (x * y < 0) {
            const t = x / (x - y);
            r.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
          }
        });
        return r;
      };
      const Y = o.U * 0.45,
        orta = eks(eks(q, -Y, 1), Y, -1);
      if (orta.length < 3) continue;
      tas.push(govde(orta, PH + 3.3, PH + 3.52, 0xd9dcdb));
      celik.push(govde(orta, PH + 3.2, PH + 3.3, 0x55606a));
      for (let s = -Y + 3, n = 0; s < Y - 2; s += 9, n++) {
        const c0 = eks(eks(q, s - 0.5, 1), s + 0.5, -1);
        if (c0.length < 3) continue;
        const c = ortalama(c0);
        celik.push(sil(0.12, 0.12, 3.25, c[0], PH, c[1], 0x4e5a63, 12), kutu(0.5, 0.06, 0.5, c[0], PH, c[1], 0x4e5a63));
        const bx = c[0] + o.c * 4.2,
          bz = c[1] + o.s * 4.2;
        if (n % 2 === 0) {
          celik.push(
            boyali(new THREE.BoxGeometry(2.2, 0.06, 0.5).rotateY(-o.a).translate(bx, PH + 0.45, bz), 0x8a5a34),
            boyali(new THREE.BoxGeometry(1.8, 0.42, 0.08).rotateY(-o.a).translate(bx, PH + 0.21, bz), 0x4e5a63),
          );
        } else
          for (const t of [0, Math.PI])
            levha(
              m.levha("gar", "Halkalı"),
              2.6,
              0.49,
              bx - o.s * (t ? -0.03 : 0.03),
              PH + 2.75,
              bz + o.c * (t ? -0.03 : 0.03),
              -o.a + t,
            );
      }
    }
}
export function duvarEkle(a: { kose: Float32Array; sira: Uint32Array }, b: { k: number[]; s: number[] }) {
  if (!b.s.length) return a;
  const o = a.kose.length / 3,
    kose = new Float32Array(a.kose.length + b.k.length),
    sira = new Uint32Array(a.sira.length + b.s.length);
  kose.set(a.kose);
  kose.set(b.k, a.kose.length);
  sira.set(a.sira);
  sira.set(
    b.s.map((v) => v + o),
    a.sira.length,
  );
  return { kose, sira };
}
