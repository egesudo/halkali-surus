// Yer cizgileri: bahce duvarlari ve santiye perdesi. Bir de taslik meydanin havuzu, oturma yerleri ve saati.
import * as THREE from "three";
import { alan, icinde, ortalama, sabitRastgele, uzaklik, type Nokta } from "../../ortak/geo";
import type { Engel } from "./esya";
import { boyali } from "./simge";

const SIVA = [0xd9d2c2, 0xc9bfa9, 0xbdb8ad, 0xd2c3a8, 0xa9a59c],
  KAPAK = 0x8f8a80,
  PERDE = [0x2f5f8c, 0x2b5882, 0x336693],
  BEYAZ = 0xe6e6e0,
  /** Egimli meydanda havuzun yere giren payi. */ GOMUK = 0.6;

/** Cizgi boyunca iki yuzu ve ustu olan ince duvar; kalinlik cizginin iki yanina yarimsar dagilir. */
function levhaDuvar(l: Nokta[], y: (q: Nokta) => number, alt: number, ust: number, kalin: number, renk: number) {
  const k: number[] = [],
    n: number[] = [],
    c: number[] = [],
    r = new THREE.Color(renk);
  const dort = (a: number[], b: number[], d: number[], e: number[], m: number[]) => {
    for (const v of [a, b, d, a, d, e]) {
      k.push(...v);
      n.push(...m);
      c.push(r.r, r.g, r.b);
    }
  };
  for (let i = 1; i < l.length; i++) {
    const a = l[i - 1],
      b = l[i],
      L = uzaklik(a, b);
    if (L < 0.05) continue;
    const u: Nokta = [(b[0] - a[0]) / L, (b[1] - a[1]) / L],
      s: Nokta = [(-u[1] * kalin) / 2, (u[0] * kalin) / 2],
      [ya, yb] = [y(a), y(b)],
      p = (q: Nokta, g: number, yy: number) => [q[0] + s[0] * g, yy, q[1] + s[1] * g];
    dort(p(a, 1, ya + alt), p(b, 1, yb + alt), p(b, 1, yb + ust), p(a, 1, ya + ust), [-u[1], 0, u[0]]);
    dort(p(b, -1, yb + alt), p(a, -1, ya + alt), p(a, -1, ya + ust), p(b, -1, yb + ust), [u[1], 0, -u[0]]);
    dort(p(a, 1, ya + ust), p(b, 1, yb + ust), p(b, -1, yb + ust), p(a, -1, ya + ust), [0, 1, 0]);
    for (const [q, yy, g] of [
      [a, ya, -1],
      [b, yb, 1],
    ] as [Nokta, number, number][])
      dort(p(q, g, yy + alt), p(q, -g, yy + alt), p(q, -g, yy + ust), p(q, g, yy + ust), [u[0] * g, 0, u[1] * g]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(k, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
  return g;
}

/** Cizgi boyunca esit aralikli noktalar; iki uc dahil. */
function ornekNokta(l: Nokta[], ara: number): Nokta[] {
  const s: Nokta[] = [l[0]];
  let kalan = ara;
  for (let i = 1; i < l.length; i++) {
    const [a, b] = [l[i - 1], l[i]],
      L = uzaklik(a, b);
    let u = kalan;
    for (; u < L; u += ara) s.push([a[0] + ((b[0] - a[0]) * u) / L, a[1] + ((b[1] - a[1]) * u) / L]);
    kalan = u - L;
  }
  if (uzaklik(s.at(-1)!, l.at(-1)!) > 0.5) s.push(l.at(-1)!);
  return s;
}
/** Cizgi boyunca tek yuzlu, iki yani gorunen parmaklik; u metre basina bir doku karesi. */
function parmaklik(l: Nokta[], y: (q: Nokta) => number, alt: number, ust: number, v0: number, v1: number) {
  const k: number[] = [],
    n: number[] = [],
    uv: number[] = [];
  let u = 0;
  for (let i = 1; i < l.length; i++) {
    const [a, b] = [l[i - 1], l[i]],
      L = uzaklik(a, b);
    if (L < 0.05) continue;
    const m = [-(b[1] - a[1]) / L, 0, (b[0] - a[0]) / L],
      [ya, yb] = [y(a), y(b)];
    for (const [q, h, s, t] of [
      [a, ya + alt, u, v0],
      [b, yb + alt, u + L, v0],
      [b, yb + ust, u + L, v1],
      [a, ya + alt, u, v0],
      [b, yb + ust, u + L, v1],
      [a, ya + ust, u, v1],
    ] as [Nokta, number, number, number][]) {
      k.push(q[0], h, q[1]);
      n.push(...m);
      uv.push(s, t);
    }
    u += L;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(k, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** Duvar kapinin onunden gecmez: k noktasindan d yonunde `uzun`, iki yana `yari` m'lik gecit bos kalir. */
export interface Gecit {
  k: Nokta;
  d: Nokta;
  yari: number;
  uzun: number;
}
export function gecitAc(w: number[][], X: number, Z: number, l: Gecit[]): number[][] {
  let s = w;
  for (const g of l)
    s = s.flatMap((c) => {
      const cikan: number[][] = [];
      let su = [c[0], c[1], c[2]];
      const bitir = () => {
        if (su.length > 4) cikan.push(su);
      };
      for (let i = 3; i < c.length; i += 2) {
        const [ax, az, bx, bz] = [c[i - 2], c[i - 1], c[i], c[i + 1]],
          // Dikdortgenin icinde kalan pay [t0, t1]
          u = [
            (X + ax / 100 - g.k[0]) * g.d[0] + (Z + az / 100 - g.k[1]) * g.d[1],
            ((bx - ax) * g.d[0] + (bz - az) * g.d[1]) / 100,
          ],
          v = [
            (X + ax / 100 - g.k[0]) * -g.d[1] + (Z + az / 100 - g.k[1]) * g.d[0],
            ((bx - ax) * -g.d[1] + (bz - az) * g.d[0]) / 100,
          ];
        let t0 = 0,
          t1 = 1;
        for (const [[o, e], al, ust] of [
          [u, -0.5, g.uzun],
          [v, -g.yari, g.yari],
        ] as [number[], number, number][])
          if (Math.abs(e) < 1e-6) {
            if (o < al || o > ust) t1 = -1;
          } else {
            const p = (al - o) / e,
              q = (ust - o) / e;
            t0 = Math.max(t0, Math.min(p, q));
            t1 = Math.min(t1, Math.max(p, q));
          }
        const yer = (t: number) => [Math.round(ax + (bx - ax) * t), Math.round(az + (bz - az) * t)];
        if (t1 <= t0) su.push(bx, bz);
        else {
          if (t0 > 0) su.push(...yer(t0));
          bitir();
          su = [c[0], ...yer(t1)];
          if (t1 < 1) su.push(bx, bz);
        }
      }
      bitir();
      return cikan;
    });
  return s;
}

export interface CizgiSonucu {
  tas: THREE.BufferGeometry[];
  /** Parmaklik yuzeyleri, dokusu alfa kesimli. */ cit: THREE.BufferGeometry[];
  /** Carpisma: dikey yuzler, ucgen. */ duvar: { k: number[]; s: number[] };
}
/** w: haritanin yer cizgileri; X, Z parcanin kosesi. */
export function cizgiKur(
  w: number[][],
  X: number,
  Z: number,
  kot: (x: number, z: number) => number,
  arazi: (x: number, z: number) => number = () => 0,
): CizgiSonucu {
  const s: CizgiSonucu = { tas: [], cit: [], duvar: { k: [], s: [] } },
    y = (q: Nokta) => {
      const h = kot(q[0], q[1]);
      return arazi(q[0], q[1]) + (Number.isFinite(h) && h > -0.3 && h < 1 ? h : 0.12);
    };
  for (const c of w) {
    const l: Nokta[] = [];
    for (let i = 1; i < c.length; i += 2) {
      const q: Nokta = [X + c[i] / 100, Z + c[i + 1] / 100],
        o = l.at(-1);
      // Egri arazide uzun duvar zeminden kopmasin
      if (
        o &&
        uzaklik(o, q) > 5 &&
        Math.abs(arazi((o[0] + q[0]) / 2, (o[1] + q[1]) / 2) * 2 - arazi(...o) - arazi(...q)) > 0.06
      ) {
        const n = Math.ceil(uzaklik(o, q) / 4);
        for (let j = 1; j < n; j++) l.push([o[0] + ((q[0] - o[0]) * j) / n, o[1] + ((q[1] - o[1]) * j) / n]);
      }
      l.push(q);
    }
    if (l.length < 2) continue;
    const r = (t: number) => sabitRastgele(Math.round(l[0][0] * 7 + l[0][1] * 131), 900 + t);
    let H: number;
    if (c[0] === 1) {
      H = 2.3;
      s.tas.push(
        levhaDuvar(l, y, -0.4, 1.95, 0.06, PERDE[Math.floor(r(0) * PERDE.length)]),
        levhaDuvar(l, y, 1.95, H, 0.09, BEYAZ),
      );
    } else if (c[0] === 3) {
      // Saha teli: direkler ve orgu
      H = 3.2;
      s.cit.push(parmaklik(l, y, 0.05, H, 0, 0.63));
      for (const d of ornekNokta(l, 3.2)) s.tas.push(levhaDuvar([d, [d[0] + 0.07, d[1]]], y, -0.3, H + 0.05, 0.07, 0x3f6b52));
    } else if (c[0] === 2) {
      // Alcak duvar, ustunde demir parmaklik; iki ucta kapi babasi
      const renk = SIVA[Math.floor(r(0) * SIVA.length)],
        al = 0.45 + 0.25 * r(1);
      H = al + 1.25;
      s.tas.push(levhaDuvar(l, y, -0.4, al, 0.22, renk), levhaDuvar(l, y, al, al + 0.05, 0.3, KAPAK));
      s.cit.push(parmaklik(l, y, al + 0.05, H, 0.67, 1));
      for (const [q, t] of [
        [l[0], l[1]],
        [l.at(-1)!, l.at(-2)!],
      ]) {
        const L = uzaklik(q, t) || 1,
          v: Nokta = [q[0] + ((t[0] - q[0]) / L) * 0.38, q[1] + ((t[1] - q[1]) / L) * 0.38];
        s.tas.push(levhaDuvar([q, v], y, -0.4, H + 0.2, 0.4, renk), levhaDuvar([q, v], y, H + 0.2, H + 0.27, 0.48, KAPAK));
      }
    } else {
      H = 0.55 + 0.6 * r(1);
      s.tas.push(
        levhaDuvar(l, y, -0.4, H, 0.2, SIVA[Math.floor(r(0) * SIVA.length)]),
        levhaDuvar(l, y, H, H + 0.06, 0.28, KAPAK),
      );
    }
    for (let i = 1; i < l.length; i++) {
      const [a, b] = [l[i - 1], l[i]],
        e = s.duvar.k.length / 3;
      s.duvar.k.push(a[0], y(a) - 0.1, a[1], b[0], y(b) - 0.1, b[1], b[0], y(b) + H, b[1], a[0], y(a) + H, a[1]);
      s.duvar.s.push(e, e + 1, e + 2, e, e + 2, e + 3);
    }
  }
  return s;
}

/** Cokgenin icine dogru `m` cekilmis kenar noktalari, `ara` metrede bir; yon ice bakar. */
export function icKenar(p: Nokta[], m: number, ara: number): { q: Nokta; a: number }[] {
  const son: { q: Nokta; a: number }[] = [],
    yn = alan(p) > 0 ? 1 : -1;
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length],
      L = uzaklik(a, b);
    if (L < 2 * m + 1) return;
    const u: Nokta = [(b[0] - a[0]) / L, (b[1] - a[1]) / L],
      d: Nokta = [-u[1] * yn, u[0] * yn],
      n = Math.max(1, Math.floor((L - 2 * m) / ara));
    for (let j = 0; j < n; j++) {
      const t = m + ((L - 2 * m) * (j + 0.5)) / n,
        q: Nokta = [a[0] + u[0] * t + d[0] * m, a[1] + u[1] * t + d[1] * m];
      if (icinde(q, p) && p.every((v, k) => cizgiden(q, v, p[(k + 1) % p.length]) > m * 0.8))
        son.push({ q, a: Math.atan2(d[0], d[1]) });
    }
  });
  return son;
}
function cizgiden(q: Nokta, a: Nokta, b: Nokta) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(q[0] - a[0] - dx * t, q[1] - a[1] - dz * t);
}

export interface MeydanSonucu {
  tas: THREE.BufferGeometry[];
  celik: THREE.BufferGeometry[];
  su: THREE.BufferGeometry[];
  engeller: Engel[];
  agac: [number, number, number, number][];
  /** Banklar: x, z, yon. */ oturak: number[];
}
/** Taslik meydan: ortada fiskiyesiz tas havuz ve saat, cevrede bank ve cicek kasalari. */
export function meydanKur(
  p: Nokta[],
  kot: (x: number, z: number) => number,
  bos: (q: Nokta, r: number) => boolean,
  yalin = false,
): MeydanSonucu {
  const s: MeydanSonucu = { tas: [], celik: [], su: [], engeller: [], agac: [], oturak: [] },
    o = ortalama(p),
    silindir = (r: number, h: number, q: Nokta, y: number, renk: number, n = 8, r2 = r) =>
      boyali(new THREE.CylinderGeometry(r2, r, h, n).rotateY(Math.PI / n).translate(q[0], kot(...q) + y + h / 2, q[1]), renk);
  if (!yalin && icinde(o, p) && bos(o, 3)) {
    // Sekizgen havuz: distan ice kenar, su ve ortadaki tas canak
    const kenar = new THREE.Shape();
    for (let i = 0; i <= 8; i++) kenar.lineTo(2.6 * Math.cos((i * Math.PI) / 4), 2.6 * Math.sin((i * Math.PI) / 4));
    const delik = new THREE.Path();
    for (let i = 8; i >= 0; i--) delik.lineTo(2.2 * Math.cos((i * Math.PI) / 4), 2.2 * Math.sin((i * Math.PI) / 4));
    kenar.holes.push(delik);
    s.tas.push(
      boyali(
        new THREE.ExtrudeGeometry(kenar, { depth: 0.55 + GOMUK, bevelEnabled: false })
          .rotateX(-Math.PI / 2)
          .translate(o[0], kot(...o) - GOMUK, o[1]),
        0xcfc7b6,
      ),
      silindir(0.32, 0.9, o, 0, 0xcfc7b6),
      silindir(0.3, 0.22, o, 0.9, 0xd9d2c4, 16, 0.85),
    );
    s.su.push(new THREE.CircleGeometry(2.25, 16).rotateX(-Math.PI / 2).translate(o[0], kot(...o) + 0.42, o[1]));
    s.engeller.push({ x: o[0], z: o[1], r: 2.6, h: 0.6 });
  }
  const uzak = yalin
    ? undefined
    : [...icKenar(p, 6, 4)].sort((a, b) => uzaklik(b.q, o) - uzaklik(a.q, o)).find((k) => bos(k.q, 1));
  if (uzak) {
    const { q, a } = uzak,
      y = kot(...q);
    s.celik.push(
      silindir(0.28, 0.35, q, 0, 0x3d4449, 12, 0.22),
      silindir(0.09, 3.1, q, 0.35, 0x2f3a40, 10, 0.07),
      boyali(new THREE.BoxGeometry(0.86, 0.86, 0.34).rotateY(a).translate(q[0], y + 3.85, q[1]), 0x2f3a40),
    );
    for (const yon of [1, -1]) {
      const M = new THREE.Matrix4().makeRotationY(a + (yon < 0 ? Math.PI : 0)).setPosition(q[0], y + 3.85, q[1]);
      s.celik.push(boyali(new THREE.CircleGeometry(0.36, 24).translate(0, 0, 0.176).applyMatrix4(M), 0xf2f0e8));
      for (const [b, w, d] of [
        [0.2, 0.035, -0.9],
        [0.28, 0.025, 1.7],
      ])
        s.celik.push(
          boyali(
            new THREE.BoxGeometry(w, b, 0.01)
              .translate(0, b / 2, 0.185)
              .rotateZ(d)
              .applyMatrix4(M),
            0x1c1f21,
          ),
        );
    }
    s.engeller.push({ x: q[0], z: q[1], r: 0.3, h: 4 });
  }
  icKenar(p, 2.4, 5.5).forEach(({ q, a }, i) => {
    // Cami avlusunda ve bina onunde kapi yolu acik kalir
    if (!bos(q, yalin ? 5 : 1.1) || (uzak && uzaklik(uzak.q, q) < 2.2) || uzaklik(q, o) < 4.4) return;
    const M = new THREE.Matrix4().makeRotationY(a).setPosition(q[0], kot(...q), q[1]),
      k = (w: number, h: number, d: number, x: number, y: number, z: number, r: number) =>
        boyali(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z).applyMatrix4(M), r);
    if (i % 2) {
      // Tas ayakli ahsap bank
      s.tas.push(k(0.35, 0.65, 0.42, -0.7, -0.25, 0, 0xbab4a6), k(0.35, 0.65, 0.42, 0.7, -0.25, 0, 0xbab4a6));
      for (const z of [-0.17, 0, 0.17]) s.celik.push(k(1.9, 0.05, 0.13, 0, 0.4, z, 0x8a5a34));
      for (const y of [0.6, 0.76]) s.celik.push(k(1.9, 0.11, 0.04, 0, y, -0.25, 0x8a5a34));
      for (const x of [-0.7, 0.7]) s.celik.push(k(0.05, 0.5, 0.05, x, 0.4, -0.28, 0x3a4146));
      s.oturak.push(q[0], q[1], a);
      s.engeller.push({ x: q[0], z: q[1], r: 0.75, h: 0.9 });
    } else {
      // Kare tas kasa ve icinde agac
      s.tas.push(k(1.7, 0.9, 1.7, 0, -0.4, 0, 0xc6bfae), k(1.46, 0.03, 1.46, 0, 0.5, 0, 0x4a3b2c));
      s.agac.push([q[0], q[1], 0.75 + 0.2 * sabitRastgele(Math.round(q[0] * 10), i), a]);
      s.engeller.push({ x: q[0], z: q[1], r: 0.95, h: 5 });
    }
  });
  return s;
}
