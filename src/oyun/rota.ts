// Yol tarifi: serit aginda en kisa sureli yol, donusleri ve oyuncunun yoldaki izi. Cizim bilmez.
import type { Kroki } from "../ortak/bicim";
import { seritHatti, type Hat, type TrafikAgi } from "./trafik/serit";

export type Donus = "sag" | "sol" | "geri" | "duz";
export interface DonusYeri {
  /** Rotanin basindan, m. */ u: number;
  tur: Donus;
  /** Girilen sokagin adi. */ ad?: string;
}
export interface Rota {
  /** x, z, y (arazi ustu kot) */ p: [number, number, number][];
  u: number[];
  donus: DonusYeri[];
  varis: [number, number];
}
/** Keskin donus, geri donus cezasi; yan seride gecis, sn. */
const DON = 4,
  GERI = 25,
  SERIT = 2,
  /** Baslangicta ters yone donmek gerekirse, sn. */ TERS = 20;

interface Cizge {
  hat: Hat[];
  /** Seritten cikan baglantilar: [serit, derece]. */ cik: [number, number][][];
  /** Ayni yonde yan yana seritler. */ yan: number[][];
}
const ONCE = new WeakMap<TrafikAgi, Cizge>();
function cizge(ag: TrafikAgi): Cizge {
  const v = ONCE.get(ag);
  if (v) return v;
  const hat = ag.s.map((s, i) => seritHatti(s, i)),
    cik: Cizge["cik"] = ag.s.map(() => []),
    grup = new Map<string, number[]>();
  for (const k of ag.k) for (const [a, b, d] of k.b) cik[a].push([b, d]);
  ag.s.forEach((s, i) => {
    const k = `${s.b},${s.u}`;
    grup.set(k, [...(grup.get(k) ?? []), i]);
  });
  const yan = ag.s.map((s, i) =>
    grup.get(`${s.b},${s.u}`)!.filter((j) => {
      if (j === i) return false;
      const [a, b] = [hat[i], hat[j]];
      return Math.hypot(a.x[0] - b.x[0], a.z[0] - b.z[0]) < 9 && Math.cos(a.yon(0) - b.yon(0)) > 0.8;
    }),
  );
  const c = { hat, cik, yan };
  ONCE.set(ag, c);
  return c;
}
const YAYA = new WeakMap<TrafikAgi, TrafikAgi>();
/** Yuruyen icin ayni yollar iki yone de aciktir: her seridin tersi eklenir, kavsakta her koldan her kola gecilir. */
export function yayaAgi(ag: TrafikAgi): TrafikAgi {
  const v = YAYA.get(ag);
  if (v) return v;
  const n = ag.s.length,
    ters = (p: number[]) =>
      Array.from({ length: p.length / 2 }, (_, i) => p.slice(p.length - 2 - 2 * i, p.length - 2 * i)).flat(),
    s = [...ag.s, ...ag.s.map((q) => ({ ...q, p: ters(q.p), y: q.y && [...q.y].reverse(), d: undefined, b: q.u, u: q.b }))],
    hat = s.map((q, i) => seritHatti(q, i)),
    k = ag.k.map((q, no) => {
      const gir = s.flatMap((e, i) => (e.u === no ? [i] : [])),
        cik = s.flatMap((e, i) => (e.b === no ? [i] : []));
      return {
        ...q,
        b: gir.flatMap((a) =>
          cik.flatMap((b): [number, number, number][] => {
            if (a % n === b % n) return [];
            const d = (aci(hat[b].yon(Math.min(2, hat[b].boy / 2)) - hat[a].yon(hat[a].boy - 0.5)) * 180) / Math.PI;
            return [[a, b, d]];
          }),
        ),
      };
    }),
    y = { s, k, c: ag.c };
  YAYA.set(ag, y);
  return y;
}
/** Noktaya yakin seritler: [sira, serit basindan m, uzaklik]. */
function yakinlar(c: Cizge, x: number, z: number): [number, number, number][] {
  const l = c.hat.map((h, i): [number, number, number] => {
      const s = h.izdus(x, z),
        o = h.yer(s, { x: 0, y: 0, z: 0 });
      return [i, s, Math.hypot(o.x - x, o.z - z)];
    }),
    en = Math.min(...l.map((q) => q[2]));
  return l.filter((q) => q[2] < en + 9);
}
const aci = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** yon: aracin baktigi yon; ters yondeki serit pahalidir. Ulasilamiyorsa undefined. */
export function rotaBul(
  ag: TrafikAgi,
  bas: { x: number; z: number; yon?: number },
  son: { x: number; z: number },
  sokak: (x: number, z: number, yon: number) => string | undefined = () => undefined,
): Rota | undefined {
  const c = cizge(ag);
  if (!c.hat.length) return;
  const hedef = new Map(yakinlar(c, son.x, son.z).map(([i, s, u]) => [i, { s, u }])),
    ilk = yakinlar(c, bas.x, bas.z),
    sure = new Map<number, number>(),
    once = new Map<number, number>(),
    basla = new Map<number, number>(),
    V = 22,
    tahmin = (i: number) => Math.hypot(c.hat[i].x.at(-1)! - son.x, c.hat[i].z.at(-1)! - son.z) / V,
    yigin = new Yigin();
  let bitis: { i: number; t: number; tek?: boolean } | undefined;
  for (const [i, s, u] of ilk) {
    const h = c.hat[i],
      ters = bas.yon !== undefined && Math.cos(h.yon(s) - bas.yon) < 0 ? TERS : 0,
      t0 = ters + u / 3,
      q = hedef.get(i);
    // Varis ayni seritte ilerideyse kavsaga gerek yok
    if (q && q.s >= s) {
      const t = t0 + (q.s - s) / h.vEnCok + q.u / 3;
      if (!bitis || t < bitis.t) bitis = { i, t, tek: true };
    }
    const t = t0 + (h.boy - s) / h.vEnCok;
    if (t < (sure.get(i) ?? Infinity)) {
      sure.set(i, t);
      basla.set(i, s);
      yigin.koy(i, t + tahmin(i));
    }
  }
  const kapali = new Set<number>();
  for (let i = yigin.al(); i !== undefined; i = yigin.al()) {
    if (kapali.has(i)) continue;
    kapali.add(i);
    const t = sure.get(i)!;
    if (bitis && t + tahmin(i) * 0.2 > bitis.t) break;
    const cikis: [number, number, number][] = [
      ...c.cik[i].map(([j, d]): [number, number, number] => [j, d, 0]),
      ...c.yan[i].flatMap((k) => c.cik[k].map(([j, d]): [number, number, number] => [j, d, SERIT])),
    ];
    for (const [j, d, ek] of cikis) {
      const h = c.hat[j],
        D = Math.abs(d),
        t1 = t + ek + (D > 150 ? GERI : D > 50 ? DON : 0),
        q = hedef.get(j);
      if (q) {
        const T = t1 + q.s / h.vEnCok + q.u / 3;
        if (!bitis || T < bitis.t) {
          bitis = { i: j, t: T };
          once.set(-1 - j, i);
        }
      }
      const T = t1 + h.boy / h.vEnCok;
      if (T >= (sure.get(j) ?? Infinity) || kapali.has(j)) continue;
      sure.set(j, T);
      once.set(j, i);
      basla.delete(j);
      yigin.koy(j, T + tahmin(j));
    }
  }
  if (!bitis) return;
  const yol = [bitis.i];
  if (!bitis.tek) {
    let i = once.get(-1 - bitis.i);
    while (i !== undefined) {
      yol.unshift(i);
      i = basla.has(i) ? undefined : once.get(i);
    }
  }
  return ciz(c, yol, ilk.find((q) => q[0] === yol[0])![1], hedef.get(bitis.i)!.s, [son.x, son.z], sokak);
}
function ciz(
  c: Cizge,
  yol: number[],
  s0: number,
  s1: number,
  varis: [number, number],
  sokak: NonNullable<Parameters<typeof rotaBul>[3]>,
): Rota {
  const p: Rota["p"] = [],
    u: number[] = [],
    donus: DonusYeri[] = [],
    koy = (x: number, z: number, y: number) => {
      const o = p.at(-1),
        L = o ? Math.hypot(x - o[0], z - o[1]) : 0;
      if (o && L < 0.05) return;
      p.push([x, z, y]);
      u.push((u.at(-1) ?? 0) + L);
    },
    o = { x: 0, y: 0, z: 0 };
  yol.forEach((i, n) => {
    const h = c.hat[i],
      a = n ? 0 : s0,
      b = n === yol.length - 1 ? Math.max(s1, a) : h.boy;
    if (n) {
      const e = c.hat[yol[n - 1]],
        d = (aci(h.yon(Math.min(2, h.boy / 2)) - e.yon(e.boy - 0.5)) * 180) / Math.PI,
        D = Math.abs(d),
        m = h.yer(Math.min(14, h.boy * 0.6), o),
        ad = sokak(m.x, m.z, h.yon(Math.min(14, h.boy * 0.6))),
        s = (u.at(-1) ?? 0) + 2,
        son = donus.at(-1);
      // Donel kavsakta ve bolunmus yolda art arda gelen donusler tek sayilir
      if (D > 32) {
        const tur: Donus = D > 150 ? "geri" : d < 0 ? "sag" : "sol";
        if (son && s - son.u < 22 && son.tur === tur && tur !== "geri")
          Object.assign(son, { tur: son.tur === "sol" ? "geri" : tur, ad });
        else donus.push({ u: s, tur, ...(ad && { ad }) });
      }
    }
    h.yer(a, o);
    koy(o.x, o.z, o.y);
    for (let k = 0; k < h.x.length; k++) if (h.u[k] > a && h.u[k] < b) koy(h.x[k], h.z[k], h.y[k]);
    h.yer(b, o);
    koy(o.x, o.z, o.y);
  });
  return { p, u, donus, varis };
}

/** Kucukten buyuge ikili yigin. */
export class Yigin {
  private l: [number, number][] = [];
  koy(i: number, t: number) {
    const l = this.l;
    l.push([i, t]);
    for (let k = l.length - 1; k;) {
      const a = (k - 1) >> 1;
      if (l[a][1] <= l[k][1]) break;
      [l[a], l[k]] = [l[k], l[a]];
      k = a;
    }
  }
  al(): number | undefined {
    const l = this.l,
      r = l[0]?.[0],
      s = l.pop();
    if (r === undefined || !l.length) return r;
    l[0] = s!;
    for (let k = 0; ;) {
      let m = k;
      for (const q of [2 * k + 1, 2 * k + 2]) if (q < l.length && l[q][1] < l[m][1]) m = q;
      if (m === k) return r;
      [l[m], l[k]] = [l[k], l[m]];
      k = m;
    }
  }
}

export interface IzDurumu {
  /** Varisa kalan yol, m. */ kalan: number;
  /** Rotadan uzaklik, m. */ sapma: number;
  siradaki?: { tur: Donus; ad?: string; u: number };
  vardi: boolean;
}
/** Oyuncunun rotadaki yeri; geriye gidilse de dogru parcayi bulur. */
export class RotaIzi {
  /** Rotanin basindan, m. */ s = 0;
  private i = 0;
  constructor(readonly r: Rota) {}
  guncelle(x: number, z: number): IzDurumu {
    const { p, u, varis, donus } = this.r,
      dene = (a: number, b: number) => {
        let en = Infinity,
          s = 0,
          k = 0;
        for (let i = Math.max(1, a); i <= Math.min(p.length - 1, b); i++) {
          const [ax, az] = p[i - 1],
            dx = p[i][0] - ax,
            dz = p[i][1] - az,
            L = dx * dx + dz * dz || 1,
            t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)),
            d = Math.hypot(ax + dx * t - x, az + dz * t - z);
          if (d < en) [en, s, k] = [d, u[i - 1] + (u[i] - u[i - 1]) * t, i];
        }
        return { en, s, k };
      };
    let q = dene(this.i - 4, this.i + 40);
    if (q.en > 18) {
      const g = dene(1, p.length);
      if (g.en < q.en - 6) q = g;
    }
    if (q.k) [this.s, this.i] = [q.s, q.k];
    const kalan = Math.max(0, (u.at(-1) ?? 0) - this.s),
      d = donus.find((v) => v.u > this.s - 4);
    return {
      kalan,
      sapma: q.en,
      ...(d && { siradaki: { tur: d.tur, ad: d.ad, u: Math.max(0, d.u - this.s) } }),
      vardi: (kalan < 12 && q.en < 30) || Math.hypot(varis[0] - x, varis[1] - z) < 14,
    };
  }
  /** Oyuncunun onundeki ok yerleri: x, z, kot, yon. */
  oklar(ara = 9, n = 9): [number, number, number, number][] {
    const { p, u } = this.r,
      l: [number, number, number, number][] = [];
    let i = Math.max(1, this.i);
    for (let s = Math.ceil((this.s + 5) / ara) * ara; l.length < n && s < (u.at(-1) ?? 0) - 1; s += ara) {
      while (i < p.length - 1 && u[i] < s) i++;
      const [a, b] = [p[i - 1], p[i]],
        t = (s - u[i - 1]) / (u[i] - u[i - 1] || 1);
      l.push([
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t,
        Math.atan2(b[0] - a[0], b[1] - a[1]),
      ]);
    }
    return l;
  }
}

/** Noktanin ustundeki sokagin adi; kavsakta yone uyan sokak. */
export function sokakBulucu(k: Kroki, adlar: string[]): (x: number, z: number, yon: number) => string | undefined {
  const H = 60,
    iz = new Map<string, [number, number, number, number, number][]>();
  for (const y of k.y) {
    if (y[1] < 0) continue;
    for (let i = 4; i < y.length; i += 2) {
      const d: [number, number, number, number, number] = [y[i - 2], y[i - 1], y[i], y[i + 1], y[1]];
      for (let a = Math.floor((Math.min(d[0], d[2]) - 15) / H); a <= Math.floor((Math.max(d[0], d[2]) + 15) / H); a++)
        for (let b = Math.floor((Math.min(d[1], d[3]) - 15) / H); b <= Math.floor((Math.max(d[1], d[3]) + 15) / H); b++) {
          const n = `${a},${b}`,
            l = iz.get(n);
          if (l) l.push(d);
          else iz.set(n, [d]);
        }
    }
  }
  return (x, z, yon) => {
    let en = 15,
      r: string | undefined;
    for (const [ax, az, bx, bz, ad] of iz.get(`${Math.floor(x / H)},${Math.floor(z / H)}`) ?? []) {
      const dx = bx - ax,
        dz = bz - az,
        L = Math.hypot(dx, dz) || 1,
        t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L ** 2)),
        // Dik sokak uzak sayilir
        u = Math.hypot(ax + dx * t - x, az + dz * t - z) + (1 - Math.abs((dx * Math.sin(yon) + dz * Math.cos(yon)) / L)) * 14;
      if (u < en) [en, r] = [u, adlar[ad]];
    }
    return r;
  };
}
/** Ekrandaki tarif: uzaklik yuvarlanir. */
export function tarif(d: IzDurumu): string {
  const m = (u: number) =>
      u < 1000 ? `${Math.max(10, Math.round(u / 10) * 10)} m` : `${(u / 1000).toFixed(1).replace(".", ",")} km`,
    q = d.siradaki;
  if (!q || q.u > d.kalan) return `${m(d.kalan)} düz`;
  const yon = { sag: "sağa dön", sol: "sola dön", geri: "geri dön", duz: "düz" }[q.tur];
  return q.u < 18 ? `Şimdi ${yon}` : `${m(q.u)} sonra ${yon}`;
}
