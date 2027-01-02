// Yol, kaldirim ve avlu yuzeyleri: yollar enine genisletilip birlestirilir, sonra parca parca kesilir.
import C from "clipper-lib";
import {
  PARCA,
  type AlanTuru,
  type CizgiKaydi,
  type GecitKaydi,
  type SahaTuru,
  type ZeminKaydi,
  type ZeminTuru,
} from "../src/ortak/bicim";
import { alan, icinde, ortalama, sabitRastgele, SINIR, uzaklik, type Nokta } from "../src/ortak/geo";
import { BOMBE, BORDUR, BORDUR_GECIT, BORDUR_TASI, HALKA, KALDIRIM, kaldirimKotu, RAMPA } from "../src/ortak/zemin";
import type { Bina } from "./binalar";
import { SURULEBILIR, type Yol } from "./yollar";

export interface ZeminParcasi {
  z: ZeminKaydi[];
  k: number[][];
  c: GecitKaydi[];
  w: CizgiKaydi[];
}
export interface Yuzey {
  /** orman: agaclarin altindaki toprak. plaka: acik renk doseme; ada: asfaltin icindeki kaldirim; cizgisiz: kendiliginden duvar ve cit konmayan yer. sert: okul, carsi, sanayi avlusu; bakimli: site ve kampus bahcesi; kaldirim, asfalt, arsa: elle olculen yer (elle.json). */ t:
    AlanTuru | "sert" | "bakimli" | "kaldirim" | "asfalt" | "arsa" | "orman" | "plaka" | "ada" | "cizgisiz";
  p: Nokta[];
  /** Cevresi duvar ve parmaklikla cevrili. */ cit?: boolean;
  /** Donatimli alan, bkz. bicim.ts SahaTuru. */ o?: SahaTuru;
}
type Y = { X: number; Y: number }[];
type Yollar = Y[];
const O = 1000,
  PAY = 45;
const cev = (p: Nokta[]): Y => p.map((q) => ({ X: Math.round(q[0] * O), Y: Math.round(q[1] * O) }));
const { ctUnion, ctDifference, ctIntersection } = C.ClipType,
  NZ = C.PolyFillType.pftNonZero;

function islem(t: number, a: Yollar, b: Yollar): Yollar {
  const c = new C.Clipper(),
    s: Yollar = [];
  c.AddPaths(a as never, C.PolyType.ptSubject, true);
  if (b.length) c.AddPaths(b as never, C.PolyType.ptClip, true);
  c.Execute(t as never, s as never, NZ, NZ);
  return s;
}
const birlestir = (...a: Yollar[]) => islem(ctUnion, a.flat(), []);
const cikar = (a: Yollar, b: Yollar) => islem(ctDifference, a, b);
const kes = (a: Yollar, b: Yollar) => islem(ctIntersection, a, b);
function ote(a: Yollar, m: number, acik = false): Yollar {
  if (!a.length) return [];
  const c = new C.ClipperOffset(2, 0.015 * O),
    s: Yollar = [];
  c.AddPaths(a as never, C.JoinType.jtRound, acik ? C.EndType.etOpenRound : C.EndType.etClosedPolygon);
  c.Execute(s as never, m * O);
  return s;
}
/** Acik cizgiyi ucu duz kesilmis seride cevirir. */
function duzSerit(p: Y, m: number): Yollar {
  const c = new C.ClipperOffset(2, 0.015 * O),
    s: Yollar = [];
  c.AddPaths([p] as never, C.JoinType.jtRound, C.EndType.etOpenButt);
  c.Execute(s as never, m * O);
  return s;
}
const buyuk = (a: Yollar, m2: number) => a.filter((p) => Math.abs(C.Clipper.Area(p as never)) > m2 * O * O);

/** Bir noktanin cizgilere en yakin uzakligi ve en yakin nokta. */
class Kenarlar {
  private g = new Map<string, [number, number, number, number][]>();
  constructor(a: Yollar) {
    for (const p of a)
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const s: [number, number, number, number] = [p[j].X / O, p[j].Y / O, p[i].X / O, p[i].Y / O];
        for (let u = Math.floor(Math.min(s[0], s[2]) / 6); u <= Math.floor(Math.max(s[0], s[2]) / 6); u++)
          for (let v = Math.floor(Math.min(s[1], s[3]) / 6); v <= Math.floor(Math.max(s[1], s[3]) / 6); v++) {
            const k = `${u},${v}`,
              l = this.g.get(k);
            if (l) l.push(s);
            else this.g.set(k, [s]);
          }
      }
  }
  yakin(x: number, z: number): [number, number, number] {
    let e: [number, number, number] = [6, x, z];
    for (let u = Math.floor(x / 6) - 1; u <= Math.floor(x / 6) + 1; u++)
      for (let v = Math.floor(z / 6) - 1; v <= Math.floor(z / 6) + 1; v++)
        for (const s of this.g.get(`${u},${v}`) ?? []) {
          const dx = s[2] - s[0],
            dz = s[3] - s[1],
            t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1))),
            px = s[0] + dx * t,
            pz = s[1] + dz * t,
            d = Math.hypot(x - px, z - pz);
          if (d < e[0]) e = [d, px, pz];
        }
    return e;
  }
}

/** Gecidin yakininda bordur ustu 2 cm'e iner. */
function bordurUstu(x: number, z: number, c: Gecit[]): number {
  let h = BORDUR;
  for (const g of c) {
    const dx = x - g.p[0],
      dz = z - g.p[1],
      boy = Math.abs(dx * Math.cos(g.a) + dz * Math.sin(g.a)),
      en = Math.abs(-dx * Math.sin(g.a) + dz * Math.cos(g.a));
    if (en < g.g / 2 + 4) h = Math.min(h, BORDUR_GECIT + (BORDUR - BORDUR_GECIT) * Math.max(0, Math.min(1, (boy - 1.7) / 1.1)));
  }
  return h;
}
interface Gecit {
  p: Nokta;
  a: number;
  g: number;
}

/** Isaretli gecitler ve buyuk yollarin bulustugu kavsaklarin kollari. */
export function gecitler(yollar: Yol[], isaretli: Nokta[]): Gecit[] {
  const s: Gecit[] = [],
    ekle = (p: Nokta, a: number, g: number, ara = 9) => {
      if (!s.some((q) => uzaklik(q.p, p) < ara)) s.push({ p, a, g });
    };
  const ana = yollar.filter((y) => y.sinif <= 4 && y.y.every((h) => Math.abs(h) < 0.05));
  for (const q of isaretli) {
    let e: [number, Gecit] | undefined;
    for (const y of ana)
      for (let i = 1; i < y.p.length; i++) {
        const [a, b] = [y.p[i - 1], y.p[i]],
          dx = b[0] - a[0],
          dz = b[1] - a[1],
          t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))),
          p: Nokta = [a[0] + dx * t, a[1] + dz * t],
          d = uzaklik(p, q);
        if (d < 4 && (!e || d < e[0])) e = [d, { p, a: Math.atan2(dz, dx), g: y.g }];
      }
    if (e) ekle(e[1].p, e[1].a, e[1].g);
  }
  const kol = new Map<number, { y: Yol; p: Nokta; yon: [number, number]; boy: number }[]>();
  for (const y of yollar)
    if (y.sinif <= SURULEBILIR && y.y.every((h) => Math.abs(h) < 0.05))
      y.dugum.forEach((d, i) => {
        for (const j of [i - 1, i + 1])
          if (y.p[j]) {
            const u = uzaklik(y.p[i], y.p[j]);
            if (!kol.has(d)) kol.set(d, []);
            kol.get(d)!.push({ y, p: y.p[i], yon: [(y.p[j][0] - y.p[i][0]) / u, (y.p[j][1] - y.p[i][1]) / u], boy: u });
          }
      });
  for (const l of kol.values())
    if (l.length > 2 && l.filter((k) => k.y.sinif <= 2).length > 2)
      for (const k of l) {
        const digeri = Math.max(
            ...l.filter((o) => Math.abs(o.yon[0] * k.yon[0] + o.yon[1] * k.yon[1]) < 0.8).map((o) => o.y.g / 2),
            0,
          ),
          u = digeri + 5;
        if (digeri && k.y.sinif <= 4 && k.boy > u + 4)
          ekle([k.p[0] + k.yon[0] * u, k.p[1] + k.yon[1] * u], Math.atan2(k.yon[1], k.yon[0]), k.y.g);
      }
  // Cadde ile sokagin birlestigi yerde, caddede en az 70 m arayla
  for (const l of kol.values())
    if (l.length > 2 && l.some((k) => k.y.sinif === 4))
      for (const k of l) {
        const u = Math.max(...l.filter((o) => o.y.sinif === 4).map((o) => o.y.g / 2)) + 4.5;
        if (k.y.sinif <= 2 && k.boy > u + 4)
          ekle([k.p[0] + k.yon[0] * u, k.p[1] + k.yon[1] * u], Math.atan2(k.yon[1], k.yon[0]), k.y.g, 70);
      }
  return s;
}

/** Binaya 80 cm'den yakin gecen yolu butun boyunca daraltir (en cok ucte bir); yerel disler olusmaz. */
export function daralt(yollar: Yol[], binalar: Bina[], sabit: number[] = []): Yol[] {
  const k = new Kenarlar(binalar.filter((b) => !b.taban).map((b) => cev(b.p)));
  return yollar.map((y) => {
    if (y.sinif > SURULEBILIR || sabit.includes(y.kimlik) || y.y.some((h) => Math.abs(h) > 0.05)) return y;
    let e = Infinity;
    for (let i = 1; i < y.p.length; i++) {
      const u = uzaklik(y.p[i - 1], y.p[i]),
        n = Math.ceil(u / 1.5);
      for (let j = 0; j <= n; j++)
        e = Math.min(
          e,
          k.yakin(
            y.p[i - 1][0] + ((y.p[i][0] - y.p[i - 1][0]) * j) / n,
            y.p[i - 1][1] + ((y.p[i][1] - y.p[i - 1][1]) * j) / n,
          )[0],
        );
    }
    return e < 6 ? { ...y, g: Math.round(Math.min(y.g, Math.max(y.g * (2 / 3), 2 * (e - 0.8))) * 10) / 10 } : y;
  });
}

/** Kapali cizgilerin, alanin icinde kalip dolu yerlere girmeyen bolumleri. */
function cizgiKes(halka: Yollar, icinde: Yollar, dolu: Yollar): Yollar {
  if (!halka.length || !icinde.length) return [];
  let l = halka.map((p) => [...p, p[0]]);
  for (const [tur, k] of [
    [C.ClipType.ctIntersection, icinde],
    [C.ClipType.ctDifference, dolu],
  ] as const) {
    if (!k.length || !l.length) continue;
    const c = new C.Clipper(),
      t = new C.PolyTree();
    c.AddPaths(l as never, C.PolyType.ptSubject, false);
    c.AddPaths(k as never, C.PolyType.ptClip, true);
    c.Execute(tur, t, NZ, NZ);
    l = (C.Clipper.OpenPathsFromPolyTree as unknown as (a: unknown) => Yollar)(t);
  }
  return l;
}
/** Cizgiyi `boy(i)` uzunlugunda dolu, `ara` uzunlugunda bos parcalara boler; kisa artiklar atilir. */
export function kapiAc(p: Nokta[], boy: (i: number) => number, ara: number): Nokta[][] {
  const son: Nokta[][] = [];
  let i = 0,
    dolu = true,
    kalan = boy(0),
    l: Nokta[] = [p[0]];
  for (let j = 1; j < p.length; j++) {
    let a = p[j - 1],
      u = uzaklik(a, p[j]);
    while (u > kalan) {
      const t = kalan / u,
        q: Nokta = [a[0] + (p[j][0] - a[0]) * t, a[1] + (p[j][1] - a[1]) * t];
      if (dolu) son.push([...l, q]);
      l = [q];
      a = q;
      u -= kalan;
      dolu = !dolu;
      kalan = dolu ? boy(++i) : ara;
    }
    kalan -= u;
    l.push(p[j]);
  }
  if (dolu) son.push(l);
  return son.filter((q) => q.slice(1).reduce((t, r, k) => t + uzaklik(q[k], r), 0) > 1.4);
}
/** Kaldirimla avlu arasindaki bahce duvarlari, santiyelerin perdesi, okul ve site cevresinin parmakligi. */
function yerCizgileri(
  kare: Yollar,
  K: Yollar,
  bina: Yollar,
  avlu: Yollar,
  santiye: Yollar,
  delik: Yollar,
  cizgisiz: Yollar,
  cit: { alan: Yollar; engel: Yollar; saha: Yollar },
  X: number,
  Z: number,
) {
  const w: CizgiKaydi[] = [],
    engel = birlestir(ote(bina, 0.7), delik, cizgisiz);
  const yaz = (tur: number, l: Yollar, boy: (n: number, i: number) => number, ara: number) => {
    for (const p of l) {
      const q = p.map((r): Nokta => [r.X / O, r.Y / O]),
        no = Math.round(q[0][0] * 3 + q[0][1] * 17);
      for (const s of kapiAc(q, (i) => boy(no, i), ara))
        w.push([tur, ...s.flatMap((r) => [Math.round((r[0] - X) * 100), Math.round((r[1] - Z) * 100)])]);
    }
  };
  if (K.length) yaz(0, cizgiKes(ote(K, 0.3), kes(avlu, kare), engel), (n, i) => 6 + 9 * sabitRastgele(n, i), 2.4);
  if (santiye.length)
    yaz(
      1,
      cizgiKes(ote(santiye, -0.4), kare, birlestir(ote(K, 0.2), ote(bina, 0.7), cizgisiz)),
      (n, i) => 45 + 40 * sabitRastgele(n, i),
      6,
    );
  // Kapi araligi 4 m; yol, yaya yolu ve bina cevresi bos kalir
  for (const p of cit.alan)
    yaz(
      2,
      cizgiKes([p], kare, birlestir(ote(K, 0.45), ote(bina, 1), cit.engel, delik, cizgisiz)),
      (n, i) => 34 + 26 * sabitRastgele(n, i),
      4,
    );
  // Saha teli: cevrede bir iki kapi
  for (const p of cit.saha)
    yaz(
      3,
      cizgiKes([p], kare, birlestir(ote(K, 0.3), ote(bina, 0.6), delik, cizgisiz)),
      (n, i) => 38 + 20 * sabitRastgele(n, i),
      2.4,
    );
  return w;
}

export function zeminKur(
  yollar: Yol[],
  binalar: Bina[],
  alanlar: Yuzey[],
  isaretli: Nokta[],
  sec: (u: number, v: number) => boolean = () => true,
): Map<string, ZeminParcasi> {
  // Yerdeki kesintisiz yol bolumleri
  const bolum = yollar.flatMap((y) => {
    const s: { y: Yol; p: Nokta[] }[] = [];
    let p: Nokta[] = [];
    y.p.forEach((q, i) => {
      if (Math.abs(y.y[i]) < 0.05) p.push(q);
      else {
        if (p.length > 1) s.push({ y, p });
        p = [];
      }
    });
    if (p.length > 1) s.push({ y, p });
    return s;
  });
  const sayac = new Map<number, { p: Nokta; n: number; r: number }>();
  for (const { y } of bolum)
    if (y.sinif <= SURULEBILIR)
      y.dugum.forEach((d, i) => {
        const e = sayac.get(d) ?? { p: y.p[i], n: 0, r: 0 };
        e.n += i && i < y.p.length - 1 ? 2 : 1;
        e.r = Math.max(e.r, y.g / 2);
        sayac.set(d, e);
      });
  const kavsak = [...sayac.values()].filter((e) => e.n > 2),
    gec = gecitler(yollar, isaretli),
    son = new Map<string, ZeminParcasi>();
  const kutu = (p: Nokta[]) => {
    let a = Infinity,
      b = Infinity,
      c = -Infinity,
      d = -Infinity;
    for (const q of p) {
      a = Math.min(a, q[0]);
      b = Math.min(b, q[1]);
      c = Math.max(c, q[0]);
      d = Math.max(d, q[1]);
    }
    return [a, b, c, d];
  };
  const yb = bolum.map((b) => ({ ...b, k: kutu(b.p) })),
    bb = binalar.filter((b) => !b.taban).map((b) => ({ p: b.p, k: kutu(b.p), s: b.dukkan, c: b.sinif })),
    ab = alanlar.map((a) => ({ ...a, k: kutu(a.p) }));

  // Kopru ve alt gecit rampalarinin zemine degen ya da zemini delen bolumu; ustu kapali tunel (kot -1) delmez
  type Agiz = { p: Nokta[]; g: number; k: number[] };
  const agiz: Agiz[] = [],
    sig: Agiz[] = [];
  const topla = (y: Yol, l: Agiz[], tut: (h: number, duz: boolean) => boolean) => {
    let s: Nokta[] = [];
    const kapat = () => {
      if (s.length > 1) l.push({ p: s, g: y.g, k: kutu(s) });
      s = [];
    };
    for (let i = 1; i < y.p.length; i++) {
      const L = uzaklik(y.p[i - 1], y.p[i]),
        n = Math.max(1, Math.ceil(L));
      for (let j = 0; j <= n; j++) {
        const t = j / n;
        if (tut(y.y[i - 1] + (y.y[i] - y.y[i - 1]) * t, y.y[i - 1] === 0 && y.y[i] === 0)) {
          const q: Nokta = [y.p[i - 1][0] + (y.p[i][0] - y.p[i - 1][0]) * t, y.p[i - 1][1] + (y.p[i][1] - y.p[i - 1][1]) * t];
          if (!s.length || uzaklik(s.at(-1)!, q) > 0.01) s.push(q);
        } else kapat();
      }
    }
    kapat();
  };
  // sig: rampanin basi; oradaki zemin asfalti da kesilir ki basamak olmasin
  for (const y of yollar)
    if (y.sinif <= SURULEBILIR && y.y.some((h) => Math.abs(h) > 0.05) && y.kot >= 0) {
      topla(y, agiz, (h, duz) => h < 0.4 && !duz);
      topla(y, sig, (h, duz) => h > -3.5 && Math.abs(h) > 0.03 && h < 0.9 && !duz);
    }

  for (let u = Math.floor(SINIR.x0 / PARCA); u <= Math.floor(SINIR.x1 / PARCA); u++)
    for (let v = Math.floor(SINIR.z0 / PARCA); v <= Math.floor(SINIR.z1 / PARCA); v++) {
      if (!sec(u, v)) continue;
      const X = u * PARCA,
        Z = v * PARCA,
        yk = (k: number[]) => k[0] < X + PARCA + PAY && k[2] > X - PAY && k[1] < Z + PARCA + PAY && k[3] > Z - PAY;
      const kare = (e: number): Yollar => [
        cev([
          [X - e, Z - e],
          [X + PARCA + e, Z - e],
          [X + PARCA + e, Z + PARCA + e],
          [X - e, Z + PARCA + e],
        ]),
      ];
      const yol = yb.filter((b) => yk(b.k)),
        arac = yol.filter((b) => b.y.sinif <= SURULEBILIR),
        bina = bb
          .filter((b) => yk(b.k))
          .map((b) => birlestir([cev(b.p)]))
          .flat(),
        al = ab.filter((a) => yk(a.k));
      const seritler = (l: typeof yol, g: (y: Yol) => number) => {
        const m = new Map<number, Yollar>();
        for (const b of l) {
          const e = g(b.y);
          if (e > 0) m.set(e, [...(m.get(e) ?? []), cev(b.p)]);
        }
        return birlestir(...[...m].map(([e, p]) => ote(p, e, true)));
      };
      // Otoparklar da asfalttir
      let A = birlestir(
        seritler(arac, (y) => y.g / 2),
        al
          .filter((a) => a.t === "otopark" || a.t === "asfalt")
          .map((a) => cev(a.p))
          .flatMap((p) => birlestir([p])),
      );
      const daire = kavsak
        .filter((k) => yk([k.p[0], k.p[1], k.p[0], k.p[1]]))
        .map((k) => {
          const r = k.r + 7;
          return cev(
            Array.from({ length: 24 }, (_, i): Nokta => [
              k.p[0] + r * Math.cos((i * Math.PI) / 12),
              k.p[1] + r * Math.sin((i * Math.PI) / 12),
            ]),
          );
        });
      if (daire.length) A = birlestir(A, kes(ote(ote(A, 3.5), -3.5), birlestir(daire)));
      if (bina.length) A = cikar(A, ote(bina, 0.35));
      const ada = al.filter((a) => a.t === "ada").flatMap((a) => birlestir([cev(a.p)]));
      if (ada.length) A = cikar(A, ada);
      const serit = (l: Agiz[], pay: number) =>
          birlestir(l.filter((q) => yk(q.k)).flatMap((q) => duzSerit(cev(q.p), q.g / 2 + pay))),
        sigD = serit(sig, 0.05);
      if (sigD.length) A = cikar(A, sigD);
      A = buyuk(birlestir(A), 3);
      const c = gec.filter((g) => yk([g.p[0], g.p[1], g.p[0], g.p[1]])),
        kenar = new Kenarlar(A),
        tas = ote(A, BORDUR_TASI),
        rampa = ote(A, RAMPA),
        kose = daire.length ? ote(kes(A, birlestir(daire)), 1.8) : [];
      const delik = serit(agiz, 0.25);
      const K = birlestir(
          tas,
          seritler(arac, (y) => (KALDIRIM[y.sinif] ? y.g / 2 + KALDIRIM[y.sinif] : 0)),
          kose,
          al.filter((a) => a.t === "kaldirim" || a.t === "plaka" || a.t === "ada").flatMap((a) => birlestir([cev(a.p)])),
        ),
        yaya = cikar(
          seritler(
            yol.filter((b) => b.y.sinif > SURULEBILIR),
            (y) => y.g / 2,
          ),
          K,
        );
      // Alani haritada cizilmemis okul, hastane ve fabrikanin onu de betondur
      const kurum = bb
        .filter((b) => yk(b.k) && ["okul", "hastane", "sanayi", "carsi", "isMerkezi"].includes(b.c))
        .flatMap((b) => birlestir([cev(b.p)]));
      const dolu = birlestir(K, yaya),
        tur = (...t: Yuzey["t"][]) => al.filter((a) => t.includes(a.t)).flatMap((a) => birlestir([cev(a.p)]));
      const plaka = tur("plaka");
      let kalan = cikar(kare(0), dolu);
      const meydanlar = al.filter((a) => a.t === "meydan"),
        cimAdasi = (a: Yuzey) =>
          a.t === "yesil" && meydanlar.some((m) => Math.abs(alan(a.p)) < Math.abs(alan(m.p)) / 2 && icinde(ortalama(a.p), m.p));
      const alt: [ZeminTuru, Yollar][] = [];
      for (const [m, p] of [
        ["arsa", tur("arsa")],
        ["su", tur("su")],
        ["saha", tur("saha")],
        // Oyun parkinin zemini renkli kaucuk
        ["kaucuk", al.filter((a) => a.o === "oyun").flatMap((a) => birlestir([cev(a.p)]))],
        ["toprak", tur("toprak", "orman")],
        // Meydanin icindeki cim adalari cim kalir
        ["yaya", cikar(tur("meydan"), birlestir(al.filter(cimAdasi).map((a) => cev(a.p))))],
        ["cim", tur("yesil")],
        // Okul, carsi ve sanayi avlusu dokme beton
        ["dokme", birlestir(tur("sert"), ote(kurum, 16))],
        // Sik dokuda bina aralari da beton avludur: 32 metreden dar bosluklar kapanir
        ["avlu", birlestir(ote(bina, 6), ote(ote(bina, 16), -12))],
        ["cim", tur("bakimli")],
      ] as [ZeminTuru, Yollar][])
        if (p.length) {
          alt.push([m, kes(kalan, p)]);
          kalan = cikar(kalan, p);
        }
      // Kalan yer bos arsa
      alt.push(["arsa", kalan], ["yaya", kes(yaya, kare(0))], ["kaldirim", kes(cikar(K, birlestir(tas, plaka)), kare(0))]);
      if (plaka.length) alt.push(["plaka", kes(cikar(kes(K, plaka), tas), kare(0))]);

      // Dukkanin onune bahce duvari gelmez
      const vitrin = ote(birlestir(bb.filter((b) => b.s && yk(b.k)).map((b) => cev(b.p))), 9);
      const w = yerCizgileri(
        kare(0),
        K,
        bina,
        alt.find(([m]) => m === "avlu")?.[1] ?? [],
        tur("toprak"),
        birlestir(delik, vitrin),
        tur("cizgisiz"),
        {
          saha: al
            .filter((a) => (a.o === "futbol" || a.o === "tenis" || a.o === "basket") && Math.abs(alan(a.p)) > 250)
            .flatMap((a) => ote([cev(a.p)], 0.9)),
          alan: al.filter((a) => a.cit).map((a) => cev(a.p)),
          engel: birlestir(ote(yaya, 0.6), tur("saha", "meydan", "su"), vitrin),
        },
        X,
        Z,
      );

      const kot = (x: number, z: number, asfalt: boolean) => {
        const [d, px, pz] = kenar.yakin(x, z);
        return Math.round(1000 * (asfalt ? Math.min(d, HALKA.at(-1)!) * BOMBE : kaldirimKotu(d, bordurUstu(px, pz, c))));
      };
      /** Gecit yakinindaki kenarlari sik noktalara boler. */
      const sik = (p: Y, kapali: boolean): Y =>
        p.flatMap((q, i) => {
          const s = p[(i + 1) % p.length];
          if (!kapali && i === p.length - 1) return [q];
          const n = Math.ceil(Math.hypot(s.X - q.X, s.Y - q.Y) / 400);
          if (
            n < 2 ||
            !c.some((g) => {
              const dx = s.X - q.X,
                dz = s.Y - q.Y,
                t = Math.max(0, Math.min(1, ((g.p[0] * O - q.X) * dx + (g.p[1] * O - q.Y) * dz) / (dx * dx + dz * dz)));
              return Math.hypot(q.X + dx * t - g.p[0] * O, q.Y + dz * t - g.p[1] * O) < (g.g / 2 + 4) * O;
            })
          )
            return [q];
          return Array.from({ length: n }, (_, k) => ({ X: q.X + ((s.X - q.X) * k) / n, Y: q.Y + ((s.Y - q.Y) * k) / n }));
        });
      const uclu = (p: Y, asfalt: boolean) =>
        p.flatMap((q) => [Math.round(q.X / 10 - X * 100), Math.round(q.Y / 10 - Z * 100), kot(q.X / O, q.Y / O, asfalt)]);
      const z: ZeminKaydi[] = [];
      const yaz = (m: ZeminTuru, a: Yollar) => {
        const cl = new C.Clipper(),
          agac = new C.PolyTree();
        cl.StrictlySimple = true;
        cl.AddPaths(a as never, C.PolyType.ptSubject, true);
        cl.Execute(C.ClipType.ctUnion, agac, NZ, NZ);
        for (const e of C.JS.PolyTreeToExPolygons(agac) as unknown as { outer: Y; holes: Yollar }[])
          if (Math.abs(C.Clipper.Area(e.outer as never)) > 0.02 * O * O)
            z.push({
              m,
              r: [e.outer, ...e.holes].map((p) =>
                uclu(m === "asfalt" || m === "tas" ? p : sik(p, true), m === "asfalt" || m === "tas"),
              ),
            });
      };
      // Tas kapli sokak, kavsakta asfalt yola yerini birakir
      const tasli = arac.filter((b) => b.y.tas),
        tasYol = tasli.length
          ? cikar(
              seritler(tasli, (y) => y.g / 2 + 1),
              seritler(
                arac.filter((b) => !b.y.tas),
                (y) => y.g / 2,
              ),
            )
          : [];
      const kapla = (a: Yollar) => {
        yaz("asfalt", tasYol.length ? cikar(a, tasYol) : a);
        if (tasYol.length) yaz("tas", kes(a, tasYol));
      };
      const ic = kes(A, kare(0));
      let once = ic;
      for (const h of HALKA.slice(1)) {
        const s = kes(ote(A, -h), kare(0));
        kapla(cikar(once, s));
        once = s;
      }
      kapla(once);
      yaz("bordur", kes(cikar(cikar(tas, A), delik), kare(0)));
      for (const [m, q] of alt) {
        const p = cikar(q, delik);
        yaz(m, kes(p, rampa));
        yaz(m, cikar(p, rampa));
      }

      // Bordur cizgileri: asfalt kenarinin kare icinde kalan bolumleri
      const k: number[][] = [];
      if (A.length) {
        const cl = new C.Clipper(),
          agac = new C.PolyTree();
        cl.AddPaths(A.map((p) => [...p, p[0]]) as never, C.PolyType.ptSubject, false);
        cl.AddPaths(kare(0) as never, C.PolyType.ptClip, true);
        cl.Execute(C.ClipType.ctIntersection, agac, NZ, NZ);
        let acik = (C.Clipper.OpenPathsFromPolyTree as unknown as (a: unknown) => Yollar)(agac);
        if (delik.length) {
          const c2 = new C.Clipper(),
            t2 = new C.PolyTree();
          c2.AddPaths(acik as never, C.PolyType.ptSubject, false);
          c2.AddPaths(delik as never, C.PolyType.ptClip, true);
          c2.Execute(C.ClipType.ctDifference, t2, NZ, NZ);
          acik = (C.Clipper.OpenPathsFromPolyTree as unknown as (a: unknown) => Yollar)(t2);
        }
        // Yol, asfalt hep solda kalacak yonde tutulur (oyunda bordurun yuzu asfalta bakar).
        for (const p of acik) {
          const o = p.length >> 1,
            a = p[Math.max(0, o - 1)],
            b = p[Math.max(1, o)],
            L = Math.hypot(b.X - a.X, b.Y - a.Y) || 1,
            q = {
              X: Math.round((a.X + b.X) / 2 + ((b.Y - a.Y) / L) * 30),
              Y: Math.round((a.Y + b.Y) / 2 - ((b.X - a.X) / L) * 30),
            };
          const ics = A.reduce((n, r) => n + (C.Clipper.PointInPolygon(q as never, r as never) ? 1 : 0), 0) % 2 === 1;
          k.push(uclu(sik(ics ? p : p.reverse(), false), false));
        }
      }
      const cc = gec
        .filter((g) => g.p[0] >= X && g.p[0] < X + PARCA && g.p[1] >= Z && g.p[1] < Z + PARCA)
        .map((g): GecitKaydi => ({
          p: [Math.round(g.p[0] * 100), Math.round(g.p[1] * 100)],
          a: Math.round(g.a * 1e4) / 1e4,
          g: Math.round(g.g * 100),
        }));
      son.set(`${u}_${v}`, { z, k, c: cc, w });
    }
  return son;
}
