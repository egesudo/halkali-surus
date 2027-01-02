// Elle modellenen cephenin cizim araclari. Cephe ekseni: m koseden cephe boyunca, y giris kotundan yukari, o disa dogru; metre.
import * as THREE from "three";
import type { Nokta } from "../../../ortak/geo";
import { duvarKodu, Yuzey } from "../bina";
import { KAPLAMA } from "../cephe/kural";
import type { Cephe } from "../plan";
import { LEVHA_BOY, TUM_YERLER as LEVHA_YERI, type TumLevha as LevhaAdi } from "./levha";

/** Camin arkasindaki dukkanin turu, bkz. ortak/dukkan.ts. */
export type DukkanAdi = "market" | "pastane" | "doner" | "nalbur" | "eczane";
export type V3 = [m: number, y: number, o: number];
/** Delikli duvarin ya da kutunun kaplamasi: kod duvarKodu'ndan, en ve boy pano olcusu. */
export interface Kaplama {
  renk: number;
  kod: number;
  en: number;
  boy: number;
}
const SIVA = 2.4,
  /** malzeme.ts'deki pano deseninin kendi olcusu. */ PANO: Nokta = [1.6, 1.45];
export const sivali = (renk: number, yas = 1): Kaplama => ({ renk, kod: duvarKodu(KAPLAMA.duz, yas), en: 1, boy: 1 });
/** Derzli kompozit pano; en x boy metre. */
export const panolu = (renk: number, en: number, boy: number, yas = 0): Kaplama => ({
  renk,
  kod: duvarKodu(KAPLAMA.pano, yas),
  en: PANO[0] / en,
  boy: PANO[1] / boy,
});
export interface Delik {
  m0: number;
  m1: number;
  y0: number;
  y1: number;
  /** Pencerenin girintisi; 0: yan yuz cizilmez. */ derin?: number;
}
const RENK = new Map<number, THREE.Color>();
const renkli = (r: number) => {
  let c = RENK.get(r);
  if (!c) RENK.set(r, (c = new THREE.Color(r)));
  return c;
};

/** Butun yuzlerin toplandigi yuzeyler: siva kaplamali duvar, boyali parca, yazili levha, saydam cam, derinlikli pencere. */
export class Yapi {
  constructor(/** Tabelalarinin dokusu. */ readonly atlas: "karadut" | "meydan" = "karadut") {}
  /** Parlak renkli cam cephe; uv.x pencerenin numarasi. */ ayna = new Yuzey();
  siva = new Yuzey();
  parca = new Yuzey();
  levha = new Yuzey();
  saydam = new Yuzey();
  cam: number[] = [];
  /** Dukkan cami: donusum ve dukkan turu. */ vitrin: { m: number[]; tur: DukkanAdi[] } = { m: [], tur: [] };
  get ucgen() {
    return (
      [this.siva, this.parca, this.levha, this.saydam, this.ayna].reduce((t, y) => t + y.s.length / 3, 0) +
      (this.cam.length / 16) * 2
    );
  }
}
export interface PencereSecimi {
  /** Dograma rengi; 0: dogramasiz. */ renk: number;
  kanat?: number;
  /** Dogramanin duvar yuzunden iceride kalmasi. */ derin?: number;
  /** Dikey yerlerin orani: ustte ayri goz. */ ustGoz?: number;
  kalin?: number;
}
export class Yuz {
  readonly L: number;
  constructor(
    readonly y: Yapi,
    readonly c: Pick<Cephe, "a" | "u" | "d" | "L">,
    readonly kot0: number,
    readonly ters = false,
  ) {
    this.L = c.L;
  }
  private x = (m: number) => (this.ters ? this.L - m : m);
  P(m: number, y: number, o: number): [number, number, number] {
    const { a, u, d } = this.c,
      x = this.x(m);
    return [a[0] + u[0] * x + d[0] * o, this.kot0 + y, a[1] + u[1] * x + d[1] * o];
  }
  private N([m, y, o]: V3): [number, number, number] {
    const { u, d } = this.c,
      k = this.ters ? -m : m;
    return [u[0] * k + d[0] * o, y, u[1] * k + d[1] * o];
  }
  /** Dortgen: koseler sirali, yonu n'ye gore duzeltilir. */
  dort(Y: Yuzey, p: [V3, V3, V3, V3], n: V3, renk: THREE.Color, uv: Nokta[] = BOS_UV) {
    const q = p.map((v) => this.P(...v)),
      N = this.N(n),
      [A, B, C] = q,
      e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
      e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]],
      k =
        (e1[1] * e2[2] - e1[2] * e2[1]) * N[0] + (e1[2] * e2[0] - e1[0] * e2[2]) * N[1] + (e1[0] * e2[1] - e1[1] * e2[0]) * N[2];
    if (k < 0) Y.dortgen([q[0], q[3], q[2], q[1]], N, [uv[0], uv[3], uv[2], uv[1]] as Nokta[], renk);
    else Y.dortgen(q, N, uv, renk);
  }
  private uv(k: Kaplama, m: number, y: number): Nokta {
    return [k.kod + (Math.max(0, m + 4) * k.en) / SIVA, (y * k.boy) / SIVA];
  }
  /** Duvar parcasi. */
  yuz(m0: number, m1: number, y0: number, y1: number, k: Kaplama, o = 0) {
    if (m1 - m0 < 1e-3 || y1 - y0 < 1e-3) return;
    this.dort(
      this.y.siva,
      [
        [m0, y0, o],
        [m1, y0, o],
        [m1, y1, o],
        [m0, y1, o],
      ],
      [0, 0, 1],
      renkli(k.renk),
      [this.uv(k, m0, y0), this.uv(k, m1, y0), this.uv(k, m1, y1), this.uv(k, m0, y1)],
    );
  }
  /** Delikli duvar: yatay seritlere bolunur, deliklerin girinti yuzleri eklenir. */
  duvar(m0: number, m1: number, y0: number, y1: number, k: Kaplama, delik: Delik[] = [], o = 0) {
    const l = delik
        .map((d) => ({ ...d, m0: Math.max(m0, d.m0), m1: Math.min(m1, d.m1), y0: Math.max(y0, d.y0), y1: Math.min(y1, d.y1) }))
        .filter((d) => d.m1 - d.m0 > 1e-3 && d.y1 - d.y0 > 1e-3),
      ys = [...new Set([y0, y1, ...l.flatMap((d) => [d.y0, d.y1])])].sort((a, b) => a - b);
    for (let i = 1; i < ys.length; i++) {
      const [a, b] = [ys[i - 1], ys[i]],
        bu = l.filter((d) => d.y0 < b - 1e-6 && d.y1 > a + 1e-6).sort((p, q) => p.m0 - q.m0);
      let bas = m0;
      for (const d of bu) {
        this.yuz(bas, d.m0, a, b, k, o);
        bas = Math.max(bas, d.m1);
      }
      this.yuz(bas, m1, a, b, k, o);
    }
    const r = renkli(k.renk),
      w = this.uv(k, 0.3, 0.3),
      uv = [w, w, w, w];
    for (const d of l) {
      const g = o - (d.derin ?? 0.13);
      if (g === o) continue;
      this.dort(
        this.y.siva,
        [
          [d.m0, d.y0, o],
          [d.m0, d.y0, g],
          [d.m0, d.y1, g],
          [d.m0, d.y1, o],
        ],
        [1, 0, 0],
        r,
        uv,
      );
      this.dort(
        this.y.siva,
        [
          [d.m1, d.y0, o],
          [d.m1, d.y0, g],
          [d.m1, d.y1, g],
          [d.m1, d.y1, o],
        ],
        [-1, 0, 0],
        r,
        uv,
      );
      this.dort(
        this.y.siva,
        [
          [d.m0, d.y1, o],
          [d.m1, d.y1, o],
          [d.m1, d.y1, g],
          [d.m0, d.y1, g],
        ],
        [0, -1, 0],
        r,
        uv,
      );
      this.dort(
        this.y.siva,
        [
          [d.m0, d.y0, o],
          [d.m1, d.y0, o],
          [d.m1, d.y0, g],
          [d.m0, d.y0, g],
        ],
        [0, 1, 0],
        r,
        uv,
      );
    }
  }
  /** Arkasi acik kutu; kaplama verilirse siva malzemesiyle. */
  kutu(m0: number, m1: number, y0: number, y1: number, o0: number, o1: number, renk: number | Kaplama) {
    const s = typeof renk === "object",
      Y = s ? this.y.siva : this.y.parca,
      r = renkli(s ? renk.renk : renk),
      w = s ? this.uv(renk, 0.3, 0.3) : ([0, 0] as Nokta),
      b = [w, w, w, w],
      uv = s ? [this.uv(renk, m0, y0), this.uv(renk, m1, y0), this.uv(renk, m1, y1), this.uv(renk, m0, y1)] : b;
    this.dort(
      Y,
      [
        [m0, y0, o1],
        [m1, y0, o1],
        [m1, y1, o1],
        [m0, y1, o1],
      ],
      [0, 0, 1],
      r,
      uv,
    );
    this.dort(
      Y,
      [
        [m0, y0, o0],
        [m0, y0, o1],
        [m0, y1, o1],
        [m0, y1, o0],
      ],
      [-1, 0, 0],
      r,
      b,
    );
    this.dort(
      Y,
      [
        [m1, y0, o0],
        [m1, y0, o1],
        [m1, y1, o1],
        [m1, y1, o0],
      ],
      [1, 0, 0],
      r,
      b,
    );
    this.dort(
      Y,
      [
        [m0, y1, o0],
        [m1, y1, o0],
        [m1, y1, o1],
        [m0, y1, o1],
      ],
      [0, 1, 0],
      r,
      b,
    );
    this.dort(
      Y,
      [
        [m0, y0, o0],
        [m1, y0, o0],
        [m1, y0, o1],
        [m0, y0, o1],
      ],
      [0, -1, 0],
      r,
      b,
    );
  }
  /** Kirik cizgi boyunca dikey levha; cizgi m artarken disari bakar. */
  serit(p: Nokta[], y0: number, y1: number, kalin: number, renk: number | Kaplama) {
    const s = typeof renk === "object",
      Y = s ? this.y.siva : this.y.parca,
      r = renkli(s ? renk.renk : renk),
      w = s ? this.uv(renk, 0.3, 0.3) : ([0, 0] as Nokta),
      n = p.slice(1).map((b, i): Nokta => {
        const a = p[i],
          u = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [-(b[1] - a[1]) / u, (b[0] - a[0]) / u];
      }),
      ic = p.map((q, i): Nokta => {
        const a = n[Math.max(0, i - 1)],
          b = n[Math.min(n.length - 1, i)],
          t = 1 + a[0] * b[0] + a[1] * b[1] || 1;
        return [q[0] - ((a[0] + b[0]) / t) * kalin, q[1] - ((a[1] + b[1]) / t) * kalin];
      });
    let yol = 0;
    for (let i = 1; i < p.length; i++) {
      const [a, b, c, d] = [p[i - 1], p[i], ic[i], ic[i - 1]],
        [x, z] = n[i - 1],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        bos = [w, w, w, w];
      this.dort(
        Y,
        [
          [a[0], y0, a[1]],
          [b[0], y0, b[1]],
          [b[0], y1, b[1]],
          [a[0], y1, a[1]],
        ],
        [x, 0, z],
        r,
        s ? [this.uv(renk, yol, y0), this.uv(renk, yol + L, y0), this.uv(renk, yol + L, y1), this.uv(renk, yol, y1)] : bos,
      );
      yol += L;
      if (!kalin) continue;
      this.dort(
        Y,
        [
          [d[0], y0, d[1]],
          [c[0], y0, c[1]],
          [c[0], y1, c[1]],
          [d[0], y1, d[1]],
        ],
        [-x, 0, -z],
        r,
        bos,
      );
      this.dort(
        Y,
        [
          [a[0], y1, a[1]],
          [b[0], y1, b[1]],
          [c[0], y1, c[1]],
          [d[0], y1, d[1]],
        ],
        [0, 1, 0],
        r,
        bos,
      );
      this.dort(
        Y,
        [
          [a[0], y0, a[1]],
          [b[0], y0, b[1]],
          [c[0], y0, c[1]],
          [d[0], y0, d[1]],
        ],
        [0, -1, 0],
        r,
        bos,
      );
    }
  }
  /** Yatay cokgen: doseme, tavan, cati. ust: yukari bakar. */
  plak(p: Nokta[], y: number, ust: boolean, renk: number | Kaplama) {
    const s = typeof renk === "object",
      Y = s ? this.y.siva : this.y.parca,
      r = renkli(s ? renk.renk : renk);
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(
      p.map((q) => new THREE.Vector2(q[0], q[1])),
      [],
    )) {
      const v = [p[a], p[b], p[c], p[c]].map(([m, o]): V3 => [m, y, o]) as [V3, V3, V3, V3],
        uv = [a, b, c, c].map((i): Nokta => (s ? [renk.kod + (p[i][0] + 40) / SIVA, p[i][1] / SIVA] : [0, 0]));
      this.dort(Y, v, [0, ust ? 1 : -1, 0], r, uv);
    }
  }
  /** Kare kesitli boru; yatay ya da dikey fark etmez. */
  boru(p: V3[], r: number, renk: number) {
    for (let i = 1; i < p.length; i++) {
      const [a, b] = [p[i - 1], p[i]],
        d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        L = Math.hypot(...d) || 1,
        t = d.map((q) => q / L),
        dik = Math.abs(t[1]) > 0.9,
        // Eksene dik iki yon
        y: V3 = dik ? [1, 0, 0] : [0, 1, 0],
        x: V3 = [t[1] * y[2] - t[2] * y[1], t[2] * y[0] - t[0] * y[2], t[0] * y[1] - t[1] * y[0]],
        k = (q: V3, i: number, j: number): V3 => [
          q[0] + (x[0] * i + y[0] * j) * r,
          q[1] + (x[1] * i + y[1] * j) * r,
          q[2] + (x[2] * i + y[2] * j) * r,
        ],
        c = renkli(renk);
      for (const [i0, j0, i1, j1, n] of [
        [-1, -1, -1, 1, [-x[0], -x[1], -x[2]]],
        [1, -1, 1, 1, x],
        [-1, 1, 1, 1, y],
        [-1, -1, 1, -1, [-y[0], -y[1], -y[2]]],
      ] as [number, number, number, number, V3][])
        this.dort(this.y.parca, [k(a, i0, j0), k(b, i0, j0), k(b, i1, j1), k(a, i1, j1)], n, c);
    }
  }
  /** Dunyadaki noktanin bu eksendeki (m, o) karsiligi. */
  yerel([x, z]: Nokta): Nokta {
    const { a, u, d } = this.c,
      p = [x - a[0], z - a[1]],
      m = p[0] * u[0] + p[1] * u[1];
    return [this.ters ? this.L - m : m, p[0] * d[0] + p[1] * d[1]];
  }
  /** Dikey eksende donel cisim: [y, yaricap] dizisi asagidan yukari. */
  donel(m: number, o: number, l: [y: number, r: number][], n: number, renk: number) {
    const c = renkli(renk);
    for (let i = 1; i < l.length; i++)
      for (let j = 0; j < n; j++) {
        const [a, b] = [(j / n) * Math.PI * 2, ((j + 1) / n) * Math.PI * 2],
          t = (a + b) / 2,
          [y0, r0] = l[i - 1],
          [y1, r1] = l[i],
          e = Math.hypot(y1 - y0, r0 - r1) || 1,
          k = (q: number, r: number, y: number): V3 => [m + Math.cos(q) * r, y, o + Math.sin(q) * r];
        this.dort(
          this.y.parca,
          [k(a, r0, y0), k(b, r0, y0), k(b, r1, y1), k(a, r1, y1)],
          [(Math.cos(t) * (y1 - y0)) / e, (r0 - r1) / e, (Math.sin(t) * (y1 - y0)) / e],
          c,
        );
      }
  }
  /** Cephe duzleminde yuvarlak. */
  disk(m: number, y: number, o: number, r: number, n: V3, renk: number) {
    for (let j = 0; j < 8; j++) {
      const k = (i: number): V3 => [m + Math.cos((i * Math.PI) / 8) * r, y + Math.sin((i * Math.PI) / 8) * r, o];
      this.dort(this.y.parca, [[m, y, o], k(j * 2), k(j * 2 + 1), k(j * 2 + 2)], n, renkli(renk));
    }
  }
  /** Levhadan kesilen ucgen; uv -1..1 arasinda. */
  levhaUcgen(ad: LevhaAdi, p: [V3, V3, V3], uv: [Nokta, Nokta, Nokta], n: V3) {
    const [x, y, w, h] = LEVHA_YERI[ad],
      U = uv.map(([a, b]): Nokta => [(x + w * (0.5 + a * 0.49)) / LEVHA_BOY[0], 1 - (y + h * (0.5 + b * 0.49)) / LEVHA_BOY[1]]);
    this.dort(this.y.levha, [p[0], p[1], p[2], p[2]], n, BEYAZ, [U[0], U[1], U[2], U[2]]);
  }
  /** Iki yuzu de gorunen kesme resim: orta nokta, yarim en ve yarim boy yonleri; isik icin ortak normal. */
  yaprak(ad: LevhaAdi, o: V3, u: V3, v: V3, n: V3) {
    const [x, y, w, h] = LEVHA_YERI[ad],
      U = (a: number, b: number): Nokta => [(x + w * a) / LEVHA_BOY[0], 1 - (y + h * b) / LEVHA_BOY[1]],
      k = (i: number, j: number) => this.P(o[0] + u[0] * i + v[0] * j, o[1] + u[1] * i + v[1] * j, o[2] + u[2] * i + v[2] * j),
      p = [k(-1, -1), k(1, -1), k(1, 1), k(-1, 1)],
      t = [U(0.01, 0.99), U(0.99, 0.99), U(0.99, 0.01), U(0.01, 0.01)],
      N = this.N(n);
    this.y.levha.dortgen(p, N, t, BEYAZ);
    this.y.levha.dortgen([p[0], p[3], p[2], p[1]], N, [t[0], t[3], t[2], t[1]], BEYAZ);
  }
  /** Derinlikli oda goruntulu cam. */
  camEkle(m0: number, m1: number, y0: number, y1: number, o: number, tur?: DukkanAdi) {
    const p = this.P((m0 + m1) / 2, (y0 + y1) / 2, o),
      { u, d } = this.c,
      w = m1 - m0,
      h = y1 - y0;
    if (tur) this.y.vitrin.tur.push(tur);
    (tur ? this.y.vitrin.m : this.y.cam).push(u[0] * w, 0, u[1] * w, 0, 0, h, 0, 0, d[0], 0, d[1], 0, p[0], p[1], p[2], 1);
  }
  saydam(p: [V3, V3, V3, V3], n: V3) {
    this.dort(this.y.saydam, p, n, renkli(0xffffff));
  }
  saydamDik(m0: number, m1: number, y0: number, y1: number, o: number) {
    this.saydam(
      [
        [m0, y0, o],
        [m1, y0, o],
        [m1, y1, o],
        [m0, y1, o],
      ],
      [0, 0, 1],
    );
  }
  /** Pencere: dis dograma, kanat dikmeleri, cam. */
  pencere(m0: number, m1: number, y0: number, y1: number, s: PencereSecimi, o = 0) {
    const g = o - (s.derin ?? 0.13),
      e = s.kalin ?? 0.07,
      n = s.kanat ?? 2;
    this.camEkle(m0, m1, y0, y1, g + 0.02);
    if (!s.renk) return;
    const K = (a: number, b: number, c: number, d: number) => this.kutu(a, b, c, d, g, g + 0.07, s.renk);
    K(m0, m1, y0, y0 + e);
    K(m0, m1, y1 - e, y1);
    K(m0, m0 + e, y0 + e, y1 - e);
    K(m1 - e, m1, y0 + e, y1 - e);
    for (let i = 1; i < n; i++) {
      const m = m0 + ((m1 - m0) * i) / n;
      K(m - e * 0.6, m + e * 0.6, y0 + e, y1 - e);
    }
    if (s.ustGoz) {
      const y = y1 - (y1 - y0) * s.ustGoz;
      K(m0 + e, m1 - e, y - e / 2, y + e / 2);
    }
  }
  /** Cephe ustune yazi ya da resim; cevir: metni 90 derece dondurmez, yalniz yerlestirir. */
  levha(ad: LevhaAdi, m0: number, m1: number, y0: number, y1: number, o: number, n: V3 = [0, 0, 1]) {
    this.levhaDort(
      ad,
      [
        [m0, y0, o],
        [m1, y0, o],
        [m1, y1, o],
        [m0, y1, o],
      ],
      n,
    );
  }
  /** p: sol alt, sag alt, sag ust, sol ust (ters cephede sol-sag kendiliginden duzelir). */
  levhaDort(ad: LevhaAdi, p: [V3, V3, V3, V3], n: V3) {
    const [x, y, w, h] = LEVHA_YERI[ad],
      [u0, u1] = this.ters ? [x + w, x] : [x, x + w],
      U = (a: number, b: number): Nokta => [a / LEVHA_BOY[0], 1 - b / LEVHA_BOY[1]];
    this.dort(this.y.levha, p, n, BEYAZ, [U(u0, y + h), U(u1, y + h), U(u1, y), U(u0, y)]);
  }
}
const BOS_UV: Nokta[] = [
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 0],
  ],
  BEYAZ = new THREE.Color(1, 1, 1);
/** Yay: m0-m1 arasinda disari `der` kadar sisen cizgi. */
export const yay = (m0: number, m1: number, der: number, n = 8): Nokta[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = (i / n) * 2 - 1;
    return [m0 + ((m1 - m0) * i) / n, der * Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 2.4))];
  });
/** Dunyada herhangi bir yere bakan duz yuz: direk levhasi, pano, semsiye gibi tek durmalar icin. */
export const serbest = (y: Yapi, p: Nokta, d: Nokta, kot: number): Yuz => new Yuz(y, { a: p, u: [d[1], -d[0]], d, L: 0 }, kot);
