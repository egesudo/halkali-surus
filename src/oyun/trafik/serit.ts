// Serit agi: harita araci uretir, oyun okur. Bir "hat" ya serit ya da kavsak icindeki donus egrisidir.
import { boy, kenar } from "../dunya/serit";
import { uzaklik, type Nokta } from "../../ortak/geo";

/** p, y desimetre; v m/s; b/u bastaki ve sondaki kavsak; dur: durma cizgisi (dm); d: durak yerleri (dm). */
export interface SeritKaydi {
  p: number[];
  y?: number[];
  s: number;
  v: number;
  g: number;
  b: number;
  u: number;
  dur: number;
  d?: number[];
  /** Kasis yerleri, dm. */ h?: number[];
}
/** b: [giren serit, cikan serit, donus derecesi]; x: her baglantinin carpistigi baglantilar; e: isik evreleri (yesil yanan giren seritler); f: evre sureleri. */
export interface KavsakKaydi {
  p: [number, number];
  b: [number, number, number][];
  x: number[][];
  e?: number[][];
  f?: number[];
  o?: number;
}
/** Yaya gecidi: p cm; l: [serit, yer (dm)]; k: isikli kavsak ve gecidin kestigi giren seritler. */
export interface GecitHatti {
  p: [number, number];
  l: [number, number][];
  k?: number;
  s?: number[];
}
export interface TrafikAgi {
  s: SeritKaydi[];
  k: KavsakKaydi[];
  c: GecitHatti[];
}
export const SARI = 3,
  BOS_ARA = 2,
  HAZIR = 1,
  YANAL = 2.65,
  FREN = 1.8,
  /** Kasisten gecis hizi, m/s. */ KASIS_HIZI = 4.5;

export class Hat {
  readonly u: Float32Array;
  readonly boy: number;
  readonly vs: Float32Array;
  constructor(
    readonly x: Float32Array,
    readonly z: Float32Array,
    readonly y: Float32Array,
    readonly vEnCok: number,
    readonly tur: "serit" | "donus",
    readonly no: number,
    /** Donuste: kavsak ve kavsaktaki sira. */ readonly kavsak = -1,
    /** Kasislerin yeri, bastan metre. */ kasis: number[] = [],
  ) {
    const n = x.length;
    this.u = new Float32Array(n);
    for (let i = 1; i < n; i++) this.u[i] = this.u[i - 1] + Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]);
    this.boy = this.u[n - 1];
    // Viraj hizi: 2,2 m/s² yanal ivme; geriye dogru frenle yumusatilir
    this.vs = new Float32Array(n).fill(vEnCok);
    for (let i = 1; i < n - 1; i++) {
      const a = Math.atan2(x[i] - x[i - 1], z[i] - z[i - 1]),
        b = Math.atan2(x[i + 1] - x[i], z[i + 1] - z[i]),
        d = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))),
        L = (this.u[i + 1] - this.u[i - 1]) / 2;
      if (d > 0.01) this.vs[i] = Math.max(2.2, Math.min(this.vs[i], Math.sqrt((2.2 * Math.max(L, 1.5)) / d)));
    }
    for (const s of kasis)
      for (let i = 0; i < n; i++) if (Math.abs(this.u[i] - s) < 1.6) this.vs[i] = Math.min(this.vs[i], KASIS_HIZI);
    for (let i = n - 2; i >= 0; i--)
      this.vs[i] = Math.min(this.vs[i], Math.sqrt(this.vs[i + 1] ** 2 + 2 * FREN * (this.u[i + 1] - this.u[i])));
  }
  private ara(s: number): [number, number] {
    const { u } = this;
    let a = 0,
      b = u.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (u[m] <= s) a = m;
      else b = m;
    }
    return [a, (s - u[a]) / (u[b] - u[a] || 1)];
  }
  /** s uclarin disindaysa ayni yonde uzar. */
  yer(s: number, o: { x: number; y: number; z: number }) {
    const [i, t] = this.ara(s),
      { x, y, z } = this;
    o.x = x[i] + (x[i + 1] - x[i]) * t;
    o.y = y[i] + (y[i + 1] - y[i]) * Math.max(0, Math.min(1, t));
    o.z = z[i] + (z[i + 1] - z[i]) * t;
    return o;
  }
  /** Noktaya en yakin yerin uzakligi, bastan metre. */
  izdus(px: number, pz: number) {
    const { x, z, u } = this;
    let en = Infinity,
      s = 0;
    for (let i = 1; i < x.length; i++) {
      const dx = x[i] - x[i - 1],
        dz = z[i] - z[i - 1],
        L = dx * dx + dz * dz || 1,
        t = Math.max(0, Math.min(1, ((px - x[i - 1]) * dx + (pz - z[i - 1]) * dz) / L)),
        d = (x[i - 1] + dx * t - px) ** 2 + (z[i - 1] + dz * t - pz) ** 2;
      if (d < en) {
        en = d;
        s = u[i - 1] + (u[i] - u[i - 1]) * t;
      }
    }
    return s;
  }
  yon(s: number) {
    const [i] = this.ara(s);
    return Math.atan2(this.x[i + 1] - this.x[i], this.z[i + 1] - this.z[i]);
  }
  hiz(s: number) {
    const [i, t] = this.ara(Math.max(0, Math.min(this.boy, s)));
    return this.vs[i] + (this.vs[i + 1] - this.vs[i]) * Math.max(0, Math.min(1, t));
  }
}
export function seritHatti(k: SeritKaydi, no: number): Hat {
  const P: [number, number, number][] = [],
    kasis = (k.h ?? []).map((s) => s / 10);
  let u = 0;
  for (let i = 0; i < k.p.length / 2; i++) {
    const q: [number, number, number] = [k.p[i * 2] / 10, k.p[i * 2 + 1] / 10, (k.y?.[i] ?? 0) / 10],
      o = P.at(-1);
    if (o) {
      // Kasisin iki yanina nokta girer: seridin gerisi kendi hizinda kalir
      const L = Math.hypot(q[0] - o[0], q[1] - o[1]),
        bas = u;
      for (const s of kasis.flatMap((s) => [s - 1.5, s + 1.5]).sort((a, b) => a - b)) {
        const t = (s - bas) / L;
        if (t > 0.02 && t < 0.98) P.push([o[0] + (q[0] - o[0]) * t, o[1] + (q[1] - o[1]) * t, o[2] + (q[2] - o[2]) * t]);
      }
      u += L;
    }
    P.push(q);
  }
  return new Hat(
    Float32Array.from(P, (q) => q[0]),
    Float32Array.from(P, (q) => q[1]),
    Float32Array.from(P, (q) => q[2]),
    k.v,
    "serit",
    no,
    -1,
    kasis,
  );
}
/** Bir seridin sonundan digerinin basina yumusak egri; 90 derecede ceyrek cembere yakin. */
export function donusHatti(a: Hat, b: Hat, no: number, kavsak: number): Hat {
  const n1 = a.x.length - 1,
    [x0, z0, y0, x3, z3, y3] = [a.x[n1], a.z[n1], a.y[n1], b.x[0], b.z[0], b.y[0]],
    ya = a.yon(a.boy),
    yb = b.yon(0),
    c = Math.hypot(x3 - x0, z3 - z0),
    don = Math.abs(Math.atan2(Math.sin(yb - ya), Math.cos(yb - ya))),
    h = c * (0.34 + 0.05 * (don / 1.57) ** 2 + 0.2 * Math.max(0, don - 1.8)),
    x1 = x0 + Math.sin(ya) * h,
    z1 = z0 + Math.cos(ya) * h,
    x2 = x3 - Math.sin(yb) * h,
    z2 = z3 - Math.cos(yb) * h,
    n = Math.max(4, Math.ceil(c / 0.9)),
    X = new Float32Array(n + 1),
    Z = new Float32Array(n + 1),
    Y = new Float32Array(n + 1);
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      u = 1 - t,
      A = u * u * u,
      B = 3 * u * u * t,
      C = 3 * u * t * t,
      D = t * t * t;
    X[i] = A * x0 + B * x1 + C * x2 + D * x3;
    Z[i] = A * z0 + B * z1 + C * z2 + D * z3;
    Y[i] = y0 + (y3 - y0) * t;
  }
  return new Hat(X, Z, Y, Math.min(a.vEnCok, b.vEnCok), "donus", no, kavsak);
}
/** Iki hat bir yerde birbirine `en` metreden yakin mi. */
export function yakin(a: Hat, b: Hat, en = YANAL): boolean {
  for (let i = 0; i < a.x.length; i++)
    for (let j = 0; j < b.x.length; j++)
      if (Math.abs(a.y[i] - b.y[j]) < 3 && (a.x[i] - b.x[j]) ** 2 + (a.z[i] - b.z[j]) ** 2 < en * en) return true;
  return false;
}
/** Cizginin saga o metre kaydirilmisi, iki ucundan kirpilmis. */
export function kaydir(p: Nokta[], y: number[], o: number, bas: number, son: number): { p: Nokta[]; y: number[] } {
  const L = boy(p),
    q: Nokta[] = [],
    h: number[] = [];
  let u = 0;
  const k = o ? kenar(p, Math.abs(o) * 2)[o > 0 ? 1 : 0] : p;
  const ekle = (i: number, t: number) => {
    const a = k[i - 1],
      b = k[i],
      n: Nokta = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    if (!q.length || uzaklik(q[q.length - 1], n) > 0.4) {
      q.push(n);
      h.push(y[i - 1] + (y[i] - y[i - 1]) * t);
    }
  };
  for (let i = 1; i < p.length; i++) {
    const l = uzaklik(p[i - 1], p[i]);
    if (l < 1e-6) continue;
    if (!q.length && u + l > bas) ekle(i, Math.max(0, (bas - u) / l));
    if (u + l >= L - son) {
      ekle(i, Math.min(1, (L - son - u) / l));
      break;
    }
    if (u + l > bas) ekle(i, 1);
    u += l;
  }
  // Keskin koseler yuvarlanir; ic kosede az, kaldirima cikmasin
  const P: Nokta[] = [],
    H: number[] = [];
  q.forEach((c, i) => {
    const a = q[i - 1],
      b = q[i + 1];
    if (a && b) {
      const la = uzaklik(a, c),
        lb = uzaklik(c, b),
        ax = (a[0] - c[0]) / la,
        az = (a[1] - c[1]) / la,
        bx = (b[0] - c[0]) / lb,
        bz = (b[1] - c[1]) / lb,
        don = Math.PI - Math.acos(Math.max(-1, Math.min(1, ax * bx + az * bz)));
      if (don > 0.2) {
        const k = Math.min(ax * bz - az * bx > 0 ? 6 : 3, la * 0.48, lb * 0.48);
        for (let j = 0; j <= 5; j++) {
          const t = j / 5,
            A = (1 - t) ** 2,
            B = 2 * t * (1 - t),
            C = t * t;
          P.push([(c[0] + ax * k) * A + c[0] * B + (c[0] + bx * k) * C, (c[1] + az * k) * A + c[1] * B + (c[1] + bz * k) * C]);
          H.push(h[i]);
        }
        return;
      }
    }
    P.push(c);
    H.push(h[i]);
  });
  return { p: P, y: H };
}
/** Bir kavsagin tam turu, saniye. */
export const tur = (k: KavsakKaydi) => k.f!.reduce((a, b) => a + b + SARI + BOS_ARA + HAZIR, 0);
