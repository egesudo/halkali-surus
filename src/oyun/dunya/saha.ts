// Oyun parki, yesil park ve spor sahalarinin donatimi: aletlerin yeri ve saha cizgileri. Yalniz hesap; iscide calisir.
import { alan, icinde, sabitRastgele, uzaklik, type Nokta } from "../../ortak/geo";
import type { SahaTuru } from "../../ortak/bicim";
import { nesneOlcu, type NesneAdi } from "./nesne";

export interface SahaAlani {
  o: SahaTuru;
  p: Nokta[];
}
export type SahaNesnesi = [ad: NesneAdi, x: number, z: number, aci: number, olcek?: number];
export interface SahaPlani {
  nesne: SahaNesnesi[];
  /** Yer cizgileri: [en, x, z, x, z...]. */ cizgi: number[][];
  engel: { x: number; z: number; r: number; h: number }[];
}
/** Uzun kenara gore donmus cerceve: orta, yon, yari boylar. */
export function cerceve(p: Nokta[]) {
  let L = 0,
    a = 0;
  p.forEach((q, i) => {
    const b = p[(i + 1) % p.length],
      u = uzaklik(q, b);
    if (u > L) [L, a] = [u, Math.atan2(b[1] - q[1], b[0] - q[0])];
  });
  const olc = (a: number) => {
      const c = Math.cos(a),
        s = Math.sin(a),
        us = p.map((q) => q[0] * c + q[1] * s),
        vs = p.map((q) => -q[0] * s + q[1] * c),
        [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
      return {
        c,
        s,
        x: ((u0 + u1) / 2) * c - ((v0 + v1) / 2) * s,
        z: ((u0 + u1) / 2) * s + ((v0 + v1) / 2) * c,
        U: (u1 - u0) / 2,
        V: (v1 - v0) / 2,
      };
    },
    k = olc(a);
  return k.U >= k.V ? k : olc(a + Math.PI / 2);
}

/** Aletlerin sirasi: kucuk parkta bastakiler. */
const OYUN: NesneAdi[] = [
    "kaydirak",
    "salincak",
    "bank",
    "tahterevalli",
    "yayli",
    "yayli",
    "bank",
    "salincak",
    "kaydirak",
    "bank",
  ],
  PARK: NesneAdi[] = [
    "bank",
    "kameriye",
    "bank",
    "sporKurek",
    "sporCevir",
    "bank",
    "sporKurek",
    "bank",
    "bank",
    "kameriye",
    "bank",
    "bank",
  ];

export function sahaPlani(l: SahaAlani[], uygun: (q: Nokta, r: number) => boolean): SahaPlani {
  const s: SahaPlani = { nesne: [], cizgi: [], engel: [] };
  const koy = (ad: NesneAdi, q: Nokta, a: number, olcek?: number) => {
    const { r, h } = nesneOlcu(ad);
    s.nesne.push([ad, q[0], q[1], a, ...((olcek ? [olcek] : []) as [number?])]);
    // Kameriyenin alti gecilir; genis aletin yalniz ortasi engeldir
    s.engel.push({ x: q[0], z: q[1], r: ad === "kameriye" ? 0.8 : Math.min(r, 1.1), h });
  };
  /** Alanin icinde, kenardan ve birbirinden uzak yerler. */
  const dagit = (p: Nokta[], adlar: NesneAdi[], n: number) => {
    const k = cerceve(p),
      adim = 2.6,
      no = Math.round(k.x * 3 + k.z * 7),
      yer: [Nokta, number][] = [];
    for (let u = -k.U + 1.2; u <= k.U - 1.2; u += adim)
      for (let v = -k.V + 1.2; v <= k.V - 1.2; v += adim)
        yer.push([[k.x + u * k.c - v * k.s, k.z + u * k.s + v * k.c], sabitRastgele(no + yer.length, 31)]);
    yer.sort((a, b) => a[1] - b[1]);
    const dolu: [Nokta, number][] = [];
    for (const ad of adlar.slice(0, n)) {
      const { r } = nesneOlcu(ad),
        // Bank kenara, aletler ortaya yakin
        t = yer.find(
          ([q]) =>
            dolu.every(([d, e]) => uzaklik(d, q) > e + r + 0.6) &&
            [0, 1, 2, 3, 4, 5, 6, 7].every((i) =>
              icinde([q[0] + (r + 0.25) * Math.cos(i * 0.785), q[1] + (r + 0.25) * Math.sin(i * 0.785)], p),
            ) &&
            uygun(q, r),
        );
      if (!t) continue;
      dolu.push([t[0], r]);
      // Hepsi alanin ortasina bakar
      const a =
        ad === "bank" ? Math.atan2(k.x - t[0][0], k.z - t[0][1]) : Math.round(t[1] * 40) * (Math.PI / 2) - Math.atan2(k.s, k.c);
      koy(ad, t[0], a);
    }
  };
  for (const { o, p } of l) {
    const A = Math.abs(alan(p)),
      k = cerceve(p),
      // Saha yerel ekseni: u uzun kenar, v kisa kenar
      w = (u: number, v: number): Nokta => [k.x + u * k.c - v * k.s, k.z + u * k.s + v * k.c],
      hat = (en: number, ...n: [number, number][]) => s.cizgi.push([en, ...n.flatMap(([u, v]) => w(u, v))]),
      yay = (en: number, u: number, v: number, r: number, a0: number, a1: number, n = 20) =>
        hat(
          en,
          ...Array.from({ length: n + 1 }, (_, i): [number, number] => {
            const a = a0 + ((a1 - a0) * i) / n;
            return [u + r * Math.cos(a), v + r * Math.sin(a)];
          }),
        ),
      kutu = (en: number, u0: number, v0: number, u1: number, v1: number) =>
        hat(en, [u0, v0], [u1, v0], [u1, v1], [u0, v1], [u0, v0]),
      /** Yerel +z'si sahanin ortasina donuk aci; yn: uzun eksenin hangi ucu. */ ice = (yn: number) =>
        Math.atan2(-yn * k.c, -yn * k.s);
    if (o === "oyun") dagit(p, OYUN, Math.max(2, Math.min(OYUN.length, Math.floor(A / 22))));
    else if (o === "park") {
      if (A > 300)
        dagit(p, [...PARK, ...PARK, ...PARK], A < 3200 ? Math.floor(A / 260) : Math.min(36, 12 + Math.floor((A - 3200) / 1200)));
    } else if (o === "spor") dagit(p, ["sporKurek", "sporCevir", "sporKurek", "bank"], 4);
    else if (k.U < 5 || k.V < 3 || A < 0.75 * 4 * k.U * k.V) continue;
    else {
      const U = k.U - 0.7,
        V = k.V - 0.7;
      kutu(0.07, -U, -V, U, V);
      if (o === "basket") {
        const r = Math.min(6.2, V - 0.4, U * 0.62);
        hat(0.06, [0, -V], [0, V]);
        yay(0.06, 0, 0, Math.min(1.8, V * 0.5), 0, Math.PI * 2, 24);
        for (const yn of [-1, 1]) {
          const q = w(yn * (k.U - 0.35), 0);
          if (!uygun(q, 0.3)) continue;
          koy("pota", q, ice(yn));
          yay(0.06, yn * (U - 1.2), 0, r, yn > 0 ? Math.PI / 2 : -Math.PI / 2, yn > 0 ? Math.PI * 1.5 : Math.PI / 2);
          if (U > 7) kutu(0.06, yn * U, -Math.min(2.45, V * 0.5), yn * (U - 5.8), Math.min(2.45, V * 0.5));
        }
      } else if (o === "futbol") {
        const b = U > 35 ? 1.46 : U > 14 ? 1 : 0.62,
          cu = Math.min(16.5, U * 0.3),
          cv = Math.min(20, V * 0.62);
        hat(0.1, [0, -V], [0, V]);
        yay(0.1, 0, 0, Math.min(9.15, V * 0.32), 0, Math.PI * 2, 28);
        for (const yn of [-1, 1]) {
          const q = w(yn * (U - 0.05), 0);
          kutu(0.1, yn * U, -cv, yn * (U - cu), cv);
          if (!uygun(q, 0.3)) continue;
          koy("kale", q, ice(yn), b);
          s.engel.pop();
          for (const v of [-2.5 * b, 2.5 * b]) {
            const d = w(yn * (U - 0.05), v);
            s.engel.push({ x: d[0], z: d[1], r: 0.1, h: 2 });
          }
        }
      } else {
        // Tenis ve voleybol: ortada file
        const tenis = o === "tenis",
          u = Math.min(U, tenis ? 11.9 : 9),
          v = Math.min(V, tenis ? 5.5 : 4.5),
          q = w(0, 0);
        kutu(0.06, -u, -v, u, v);
        if (tenis) {
          for (const y of [-v * 0.75, v * 0.75]) hat(0.06, [-u, y], [u, y]);
          for (const x of [-u * 0.54, u * 0.54]) hat(0.06, [x, -v * 0.75], [x, v * 0.75]);
          hat(0.06, [-u * 0.54, 0], [u * 0.54, 0]);
        } else for (const x of [-3, 3]) hat(0.06, [x, -v], [x, v]);
        if (uygun(q, 0.3)) s.nesne.push(["file", q[0], q[1], Math.PI / 2 - Math.atan2(k.s, k.c), 2 * v + 0.8]);
      }
    }
  }
  return s;
}
/** Cami avlusu: kapinin iki yaninda ayakkabilik, onunde sadirvan ve ona bakan banklar. Yer yoksa konmaz. */
export function camiAvlusu(
  camiler: { cepheler: { a: Nokta; u: Nokta; d: Nokta; L: number }[]; kapi: number }[],
  bos: (q: Nokta, r: number) => boolean,
  /** Iki nokta arasinda yol ve bina yok. */ acik: (a: Nokta, b: Nokta) => boolean,
): Pick<SahaPlani, "nesne" | "engel"> {
  const s: Pick<SahaPlani, "nesne" | "engel"> = { nesne: [], engel: [] };
  for (const { cepheler, kapi } of camiler) {
    const c = cepheler[kapi];
    if (!c) continue;
    const yer = (x: number, o: number): Nokta => [c.a[0] + c.u[0] * x + c.d[0] * o, c.a[1] + c.u[1] * x + c.d[1] * o],
      yon = Math.atan2(c.d[0], c.d[1]),
      koy = (ad: SahaNesnesi[0], q: Nokta, a: number, r: number, h: number) => {
        s.nesne.push([ad, +q[0].toFixed(2), +q[1].toFixed(2), a]);
        s.engel.push({ x: q[0], z: q[1], r, h });
      };
    if (c.L > 7)
      for (const k of [-1, 1])
        if (bos(yer(c.L / 2 + k * 2.5, 0.85), 0.7)) koy("ayakkabilik", yer(c.L / 2 + k * 2.5, 0.32), yon, 0.3, 1.5);
    // Avlu caminin kendi yaninda kalir: kapi cephesinden baslanir, arada yol ya da bina olmaz
    const aday = [c, ...cepheler.filter((q) => q !== c && q.L > 5)]
      .flatMap((q) =>
        [5, 6.5, 8, 10, 12, 14].flatMap((o) =>
          [0, -4, 4, -8, 8].map((x): [Nokta, Nokta] => {
            const n = (v: number): Nokta => [
              q.a[0] + q.u[0] * (q.L / 2 + x) + q.d[0] * v,
              q.a[1] + q.u[1] * (q.L / 2 + x) + q.d[1] * v,
            ];
            return [n(0.6), n(o)];
          }),
        ),
      )
      .find(([a, b]) => bos(b, 2.5) && acik(a, b))?.[1];
    if (!aday) continue;
    koy("sadirvan", aday, yon, 1.75, 4);
    let n = 0;
    for (let i = 0; i < 8 && n < 2; i++) {
      const a = yon + Math.PI / 2 + (i * Math.PI) / 4,
        q: Nokta = [aday[0] + Math.sin(a) * 4.3, aday[1] + Math.cos(a) * 4.3];
      if (!bos(q, 0.95) || !acik(aday, q)) continue;
      koy("bank", q, a + Math.PI, 0.6, 0.9);
      n++;
      i++;
    }
  }
  return s;
}
