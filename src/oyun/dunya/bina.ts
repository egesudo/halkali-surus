import * as THREE from "three";
import { icinde, ortalama, sabitRastgele, uzaklik, type Nokta } from "../../ortak/geo";
import { AFISLER } from "./dukkan-yuzu";
import { odaCarpisma, odaYeri } from "./ic-mekan";
import { ACIL, dukkanlari, KAMU, levhaNo } from "./dukkanlar";
import { icMekan } from "./vitrin";
import { APARTMANLAR, TABELALAR, TURLER } from "../../ortak/dukkan";
import { cepheEki } from "./cephe/ek";
import { KAPLAMA, KURALLAR } from "./cephe/kural";
import type { Malzemeler } from "./malzeme";
import { parcaGeometrileri, type ParcaAdi } from "./parcalar";
import type { Aciklik, BinaPlani, Cephe } from "./plan";
import { cepheKodu } from "./uzak-cephe";
import { balkonZari, BASAMAK_EN, BODRUM_H, CAMASIR, SAHANLIK } from "./plan";

/** Golge dusuren parcalar; kucukler golge gecisine girmez. */
const GOLGELI = new Set(["demir", "duvar", "kapali", "camKorkuluk", "camli", "tente", "klima", "camasir", "gunes", "baca"]);
const GIRINTI = 0.12,
  SIVA = 2.4;
/** Balkonu sonradan kapatanlarin sectigi renkler. */
const KAPATMA = [0xf2f2ef, 0x8a6244, 0xb9c3c8, 0xdcd2b8, 0x6f7c86].map((c) => new THREE.Color(c));
const TENTE = [0x9c2a24, 0x1f5c3a, 0x274c84, 0xb0752a, 0x6d2b4d];

export class Yuzey {
  k: number[] = [];
  n: number[] = [];
  uv: number[] = [];
  c: number[] = [];
  s: number[] = [];
  dortgen(p: number[][], n: number[], uv: number[][], c: THREE.Color) {
    const o = this.k.length / 3;
    p.forEach((q, i) => {
      this.k.push(q[0], q[1], q[2]);
      this.n.push(n[0], n[1], n[2]);
      this.uv.push(uv[i][0], uv[i][1]);
      this.c.push(c.r, c.g, c.b);
    });
    this.s.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  /** Her kosesi kendi normalini tasiyan dortgen: kubbe ve silindir yuvarlak gorunur. */
  yumusak(p: number[][], n: number[][], uv: number[][], c: THREE.Color) {
    const o = this.k.length / 3;
    this.dortgen(p, n[0], uv, c);
    n.forEach((q, i) => this.n.splice((o + i) * 3, 3, q[0], q[1], q[2]));
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.k, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.s);
    g.computeBoundingSphere();
    return g;
  }
}
type Tekrar = Map<string, { m: THREE.Matrix4[]; c: THREE.Color[] }>;
const beyaz = new THREE.Color(1, 1, 1);

/** Cephe duzleminde (x, y, disa) noktasini dunyaya cevirir; o: cephenin iceri alinma payi. */
const nokta = (c: Cephe, x: number, y: number, o: number): number[] => [
  c.a[0] + c.u[0] * x + c.d[0] * o,
  y,
  c.a[1] + c.u[1] * x + c.d[1] * o,
];

/** Duvarin kaplamasi ve eskimesi u degerinde tasinir: 128'lik dilim = kaplama + 16 x eskime. 0: duz, orta. */
export const duvarKodu = (kaplama: number, yas: number) => 128 * (kaplama + 16 * yas) + 8;
/** Boyasiz yuzun rengi ve kaplamasi; digerlerinde binanin kendisi. */
export function yuzBoyasi(p: BinaPlani, c: Cephe): { renk: number; kod: number } {
  if (c.boyasiz === 2) return { renk: 0xb98d78, kod: duvarKodu(KAPLAMA.tugla, 1) };
  if (c.boyasiz === 1) return { renk: 0xa39e94, kod: duvarKodu(KAPLAMA.duz, 2) };
  // Pahali kaplama yalniz sokak yuzunde
  const k = c.tur !== "sokak" && p.sinif === "eskiApartman" && p.kaplama !== KAPLAMA.dokuk ? KAPLAMA.duz : p.kaplama;
  return { renk: p.renk, kod: duvarKodu(k, p.yas) };
}
/** Aciklikli duvar: her bolme acikligin cevresinde dort dortgen ve dort girinti yuzu. */
function duvar(
  y: Yuzey,
  c: Cephe,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  l: Aciklik[],
  o: number,
  renk: THREE.Color,
  kod = 0,
) {
  const n = [c.d[0], 0, c.d[1]],
    uv = (x: number, h: number) => [kod + x / SIVA, h / SIVA],
    q = (a: number, b: number, d: number, e: number) => {
      if (d - a > 1e-3 && e - b > 1e-3)
        y.dortgen(
          [nokta(c, a, b, o), nokta(c, d, b, o), nokta(c, d, e, o), nokta(c, a, e, o)],
          n,
          [uv(a, b), uv(d, b), uv(d, e), uv(a, e)],
          renk,
        );
    };
  let bas = x0;
  l.forEach((a, i) => {
    const son = i === l.length - 1 ? x1 : (a.x1 + l[i + 1].x0) / 2;
    q(bas, y0, son, a.y0);
    q(bas, a.y1, son, y1);
    q(bas, a.y0, a.x0, a.y1);
    q(a.x1, a.y0, son, a.y1);
    const g = o - GIRINTI,
      u = [c.u[0], 0, c.u[1]],
      t = [-c.u[0], 0, -c.u[1]],
      k = (p: number[][], m: number[], w: number, h: number) =>
        y.dortgen(
          p,
          m,
          [
            [0, 0],
            [w / SIVA, 0],
            [w / SIVA, h / SIVA],
            [0, h / SIVA],
          ],
          renk,
        ),
      W = a.x1 - a.x0,
      H = a.y1 - a.y0;
    k([nokta(c, a.x0, a.y0, o), nokta(c, a.x0, a.y0, g), nokta(c, a.x0, a.y1, g), nokta(c, a.x0, a.y1, o)], u, GIRINTI, H);
    k([nokta(c, a.x1, a.y0, g), nokta(c, a.x1, a.y0, o), nokta(c, a.x1, a.y1, o), nokta(c, a.x1, a.y1, g)], t, GIRINTI, H);
    k(
      [nokta(c, a.x0, a.y1, g), nokta(c, a.x1, a.y1, g), nokta(c, a.x1, a.y1, o), nokta(c, a.x0, a.y1, o)],
      [0, -1, 0],
      W,
      GIRINTI,
    );
    k(
      [nokta(c, a.x0, a.y0, o), nokta(c, a.x1, a.y0, o), nokta(c, a.x1, a.y0, g), nokta(c, a.x0, a.y0, g)],
      [0, 1, 0],
      W,
      GIRINTI,
    );
    bas = son;
  });
  if (!l.length) q(x0, y0, x1, y1);
}

function kiremitCati(p: BinaPlani, kiremit: Yuzey, sacak: Yuzey) {
  const e = 0.45,
    u = p.ust,
    k = u.map((q, i): Nokta => {
      const a = p.cepheler[(i + 3) % 4].d,
        b = p.cepheler[i].d;
      return [q[0] + (a[0] + b[0]) * e, q[1] + (a[1] + b[1]) * e];
    });
  const kisa = uzaklik(k[0], k[1]) < uzaklik(k[1], k[2]) ? 0 : 1,
    A = k[kisa],
    B = k[kisa + 1],
    C = k[(kisa + 2) % 4],
    D = k[(kisa + 3) % 4],
    en = (uzaklik(A, B) + uzaklik(C, D)) / 2,
    by = (uzaklik(B, C) + uzaklik(D, A)) / 2,
    h0 = p.h + 0.12,
    h1 = h0 + en * 0.5 * 0.42,
    t = Math.min(0.49, en / 2 / by);
  const m1: Nokta = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2],
    m2: Nokta = [(C[0] + D[0]) / 2, (C[1] + D[1]) / 2],
    r1 = [m1[0] + (m2[0] - m1[0]) * t, h1, m1[1] + (m2[1] - m1[1]) * t],
    r2 = [m2[0] + (m1[0] - m2[0]) * t, h1, m2[1] + (m1[1] - m2[1]) * t],
    y = (q: Nokta) => [q[0], h0, q[1]],
    c = new THREE.Color().setScalar(0.82 + 0.3 * sabitRastgele(p.i, 40));
  const yuz = (a: number[], b: number[], d: number[], f: number[]) => {
    const v = new THREE.Vector3(b[0] - a[0], 0, b[2] - a[2]).normalize(),
      w = new THREE.Vector3((d[0] + f[0]) / 2 - (a[0] + b[0]) / 2, d[1] - a[1], (d[2] + f[2]) / 2 - (a[2] + b[2]) / 2),
      n = new THREE.Vector3().crossVectors(v, w).normalize(),
      s = new THREE.Vector3().crossVectors(n, v),
      uv = (q: number[]) => {
        const g = new THREE.Vector3(q[0] - a[0], q[1] - a[1], q[2] - a[2]);
        return [g.dot(v) / 2, g.dot(s) / 2];
      };
    kiremit.dortgen([a, b, d, f], n.toArray(), [uv(a), uv(b), uv(d), uv(f)], c);
  };
  yuz(y(A), y(B), r1, r1);
  yuz(y(B), y(C), r2, r1);
  yuz(y(C), y(D), r2, r2);
  yuz(y(D), y(A), r1, r2);
  // Sacak alti ve alni
  const g = new THREE.Color(0xd8d2c4),
    alt = p.h - 0.03;
  k.forEach((q, i) => {
    const s = k[(i + 1) % 4],
      a = u[i],
      b = u[(i + 1) % 4],
      d = p.cepheler[i].d;
    sacak.dortgen(
      [
        [q[0], alt, q[1]],
        [s[0], alt, s[1]],
        [s[0], h0 + 0.02, s[1]],
        [q[0], h0 + 0.02, q[1]],
      ],
      [d[0], 0, d[1]],
      [
        [0.02, 0.5],
        [0.03, 0.5],
        [0.03, 0.55],
        [0.02, 0.55],
      ],
      g,
    );
    sacak.dortgen(
      [
        [a[0], alt, a[1]],
        [b[0], alt, b[1]],
        [s[0], alt, s[1]],
        [q[0], alt, q[1]],
      ],
      [0, -1, 0],
      [
        [0.02, 0.5],
        [0.03, 0.5],
        [0.03, 0.55],
        [0.02, 0.55],
      ],
      g,
    );
  });
  return { r1, r2, h1 };
}
/** Yuksek blogun catisindaki asansor ve merdiven kulesi: uzaktan da gorunen cati cizgisi. */
export const catiKulesi = (p: Nokta[], h: number): [x: number, z: number, yari: number, boy: number] | undefined => {
  const o = ortalama(p),
    R = 2.3;
  if (
    h < 17 ||
    ![
      [-R, -R],
      [R, -R],
      [R, R],
      [-R, R],
    ].every(([x, z]) => icinde([o[0] + x, o[1] + z], p))
  )
    return;
  return [o[0], o[1], R, h > 30 ? 3.6 : 2.7];
};
/** Duz cati: cokgen yuzey ve 0,9 m korkuluk duvari. */
function terasCati(p: BinaPlani, y: Yuzey, renk: THREE.Color, korkuluk: boolean) {
  const o = y.k.length / 3,
    gri = new THREE.Color(0x8d8a83),
    h = p.h - 0.02;
  for (const q of p.ust) {
    y.k.push(q[0], h, q[1]);
    y.n.push(0, 1, 0);
    y.uv.push(korkuluk ? q[0] / 3 : 0.02, korkuluk ? q[1] / 3 : 0.5);
    y.c.push(gri.r, gri.g, gri.b);
  }
  for (const f of THREE.ShapeUtils.triangulateShape(
    p.ust.map((q) => new THREE.Vector2(q[0], q[1])),
    [],
  )) {
    const [a, b, c] = f,
      A = p.ust[a],
      B = p.ust[b],
      C = p.ust[c],
      s = (B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]);
    if (s > 0) y.s.push(o + a, o + b, o + c);
    else y.s.push(o + a, o + c, o + b);
  }
  const kule = catiKulesi(p.ust, p.h);
  if (kule) {
    const [x, z, R, H] = kule,
      K: Nokta[] = [
        [x - R, z - R],
        [x + R, z - R],
        [x + R, z + R],
        [x - R, z + R],
      ],
      uv = [
        [0.02, 0],
        [0.02, 0],
        [0.02, 0.1],
        [0.02, 0.1],
      ];
    K.forEach((b, i) => {
      const a = K[(i + 1) % 4];
      y.dortgen(
        [
          [a[0], p.h, a[1]],
          [b[0], p.h, b[1]],
          [b[0], p.h + H, b[1]],
          [a[0], p.h + H, a[1]],
        ],
        [(a[0] + b[0]) / 2 - x, 0, (a[1] + b[1]) / 2 - z].map((v) => v / R) as [number, number, number],
        uv,
        renk,
      );
    });
    y.dortgen(
      [
        [K[3][0], p.h + H, K[3][1]],
        [K[2][0], p.h + H, K[2][1]],
        [K[1][0], p.h + H, K[1][1]],
        [K[0][0], p.h + H, K[0][1]],
      ],
      [0, 1, 0],
      uv,
      gri,
    );
  }
  if (!korkuluk) return;
  for (const c of p.cepheler) {
    const H = p.h + 0.85,
      uv = [
        [0, 0],
        [c.L / SIVA, 0],
        [c.L / SIVA, 0.36],
        [0, 0.36],
      ],
      e = 0.18;
    y.dortgen(
      [nokta(c, 0, p.h, 0), nokta(c, c.L, p.h, 0), nokta(c, c.L, H, 0), nokta(c, 0, H, 0)],
      [c.d[0], 0, c.d[1]],
      uv,
      renk,
    );
    y.dortgen(
      [nokta(c, c.L, p.h, -e), nokta(c, 0, p.h, -e), nokta(c, 0, H, -e), nokta(c, c.L, H, -e)],
      [-c.d[0], 0, -c.d[1]],
      uv,
      renk,
    );
    y.dortgen([nokta(c, 0, H, 0), nokta(c, c.L, H, 0), nokta(c, c.L, H, -e), nokta(c, 0, H, -e)], [0, 1, 0], uv, beyaz);
  }
}

let geoBellek: Record<ParcaAdi, THREE.BufferGeometry> | undefined;
const camGeo = new THREE.PlaneGeometry(1, 1),
  tabelaGeo = new THREE.BoxGeometry(1, 1, 1);
tabelaGeo.clearGroups();
const metni = (l: [string, number][]) => l.map(([a, r]) => `${a.includes("|") ? a : a + "|"}|${r}`).join("\n"),
  /** Yazili levhalar: [levha turu, satirlar]. */ YAZILI: Record<string, ["dukkan" | "yan" | "apartman" | "afis", string]> = {
    tabela: ["dukkan", metni(TABELALAR.map(([a, r]) => [a, r]))],
    yanTabela: ["yan", metni(TURLER.map((t) => [t.yan, t.tabela[0][1]]))],
    afis: ["afis", AFISLER.join("\n")],
    apartman: ["apartman", metni(APARTMANLAR.map((a) => [a, 0x1d3f86]))],
  };

/** Yakin gorunumun parcalari: duvar yuzeyi, kiremit ve parca adina gore ornekler. */
const BETON = new THREE.Color(0xa9a59c),
  DEMIR = new THREE.Color(0x2f3336),
  KOL = new THREE.Color(0xc9ccd0),
  DOGRAMA = new THREE.Color(0x3a3430);
/** Basamak kutulari: cephe duzleminde orta x, alt y, orta disa, en, boy, derinlik. */
export function basamakKutulari(p: BinaPlani, b = p.basamak): [number, number, number, number, number, number][] {
  if (!b) return [];
  const l: ReturnType<typeof basamakKutulari> = [],
    h = b.fark / b.n,
    alt = b.y - b.fark - 0.4;
  if (!b.yan) {
    // Ust basamak kapi esigi; her biri bir oncekinden disari tasar
    for (let i = 0; i < b.n; i++) {
      const y = b.y - i * h - 0.01,
        // Yanina inemeyen dar cephede basamaklar da kisalir
        d = Math.min(0.4 + i * BASAMAK_EN, b.sahan < SAHANLIK ? b.sahan + i * 0.05 : 9);
      l.push([b.x, alt, d / 2, 1.9 + (i ? 0.004 * i : 0), y - alt, d]);
    }
    return l;
  }
  l.push([b.x, alt, b.sahan / 2, 1.9, b.y - 0.01 - alt, b.sahan]);
  for (let i = 1; i < b.n; i++)
    l.push([b.x + b.yan * (0.95 + (i - 0.5) * BASAMAK_EN), alt, b.sahan / 2, BASAMAK_EN, b.y - i * h - alt, b.sahan]);
  // Demir korkuluk: iki yatay boru, dikmeler
  for (const y of [0.45, 0.88]) l.push([b.x, b.y + y, b.sahan - 0.04, 1.9, 0.045, 0.045]);
  for (const x of [-0.92, 0, 0.92]) l.push([b.x + x, b.y, b.sahan - 0.04, 0.045, 0.9, 0.045]);
  return l;
}
type Koyucu = (ad: string, x: number, y: number, o: number, w: number, h: number, d: number, renk?: THREE.Color) => void;
/** Apartmanin zemin katinda pencere aralarina afis ve sayac panosu. Cami ve kamu binasina asilmaz. */
function duvarDibi(p: BinaPlani, c: Cephe, ci: number, ic: number, zemin: Aciklik[], koy: Koyucu) {
  if (p.tur !== "konut" || p.taban || p.kat < 3 || c.tur === "bitisik" || c.alt.bosluk > 0.6) return;
  const r = (t: number) => sabitRastgele(p.i, 1700 + ci * 31 + t),
    // Zemini yuksekte kalan pencere yamaca giren yuzdedir: orada duvar dibi toprak altindadir
    duz = (q?: Aciklik) => !!q && (q.t !== "pencere" || q.y0 < 1.2);
  let pano = false;
  for (let i = 0; i + 1 < zemin.length; i++) {
    const [a, b] = [zemin[i], zemin[i + 1]],
      x = (a.x1 + b.x0) / 2;
    // Kapinin sagi dogalgaz kutusunun yeridir
    if (b.x0 - a.x1 < 1.35 || a.t === "giris" || !duz(a) || !duz(b)) continue;
    if (!pano && r(i) < 0.12) {
      pano = true;
      koy("kutu", x, 1.15, -ic + 0.11, 0.85, 1.1, 0.22, new THREE.Color(0x8d9692));
      koy("kutu", x, 1.72, -ic + 0.13, 0.95, 0.05, 0.28, new THREE.Color(0x6f7774));
      koy("kutu", x, 1.15, -ic + 0.222, 0.012, 1, 0.01, new THREE.Color(0x4e5553));
    } else if (r(40 + i) < (c.tur === "sokak" ? 0.3 : 0.08))
      koy("afis", x, 1.78, -ic + 0.012, 0.92, 1.3, 0.012, new THREE.Color(Math.floor(r(80 + i) * AFISLER.length) / 255, 0, 0));
  }
}
/** Girilen dukkanin onu: saydam camlar, dogramalar; son gozde iceri acik duran cam kapi. */
function acikVitrin(q: Aciklik, kapili: boolean, o: number, koy: Koyucu) {
  const w = (q.x1 - q.x0) / 3,
    h = q.y1 - q.y0,
    z = o - GIRINTI + 0.04,
    K = DOGRAMA,
    dik = (x: number, o2 = z) => koy("kutu", x, q.y0 + h / 2, o2, 0.06, h, 0.07, K);
  for (let i = 0; i <= 3; i++) dik(Math.min(q.x1 - 0.03, Math.max(q.x0 + 0.03, q.x0 + i * w)));
  koy("kutu", (q.x0 + q.x1) / 2, q.y1 - 0.03, z, q.x1 - q.x0, 0.06, 0.07, K);
  for (let i = 0; i < (kapili ? 2 : 3); i++) {
    const x = q.x0 + (i + 0.5) * w;
    koy("camPano", x, q.y0 + h / 2 + 0.1, z, w - 0.06, h - 0.25, 1, undefined);
    koy("kutu", x, q.y0 + 0.13, z, w, 0.26, 0.06, K);
  }
  if (!kapili) return;
  koy("kutu", q.x1 - w / 2, q.y0 + 2.14, z, w, 0.05, 0.07, K);
  koy("camPano", q.x1 - w / 2, q.y0 + (2.16 + h) / 2, z, w - 0.06, h - 2.22, 1, undefined);
}
export function yakinParcala(planlar: BinaPlani[]) {
  const siva = new Yuzey(),
    kiremit = new Yuzey();
  const T: Tekrar = new Map();
  const ekle = (ad: string, x: THREE.Matrix4, c: THREE.Color = beyaz) => {
    let l = T.get(ad);
    if (!l) T.set(ad, (l = { m: [], c: [] }));
    // Ayni matris birden cok parcaya verilebilir: kopyasi kalkar
    const y = x.clone();
    y.elements[13] += kot0;
    l.m.push(y);
    l.c.push(c);
  };
  let kot0 = 0;
  for (const p of planlar) {
    if (p.elle) continue;
    kot0 = p.kot0;
    const bas = [siva.k.length, kiremit.k.length];
    const r = (t: number) => sabitRastgele(p.i, t),
      renk = new THREE.Color(p.renk),
      vurgu = new THREE.Color(p.vurgu),
      subasman = new THREE.Color(0x8d8a84).lerp(renk, 0.25),
      R = KURALLAR[p.sinif],
      ev = p.sinif === "eskiApartman" || p.sinif === "yeniApartman" || p.sinif === "topluKonut",
      zeminRenk = !ev ? renk : r(30) < 0.4 ? vurgu : renk.clone().multiplyScalar(0.88),
      cerceve = new THREE.Color(p.cerceve),
      vurguAcik = vurgu.clone().lerp(beyaz, 0.55),
      soveRenk = r(29) < 0.7 ? beyaz : vurgu,
      koyuCam = ["isMerkezi", "carsi", "hastane"].includes(p.sinif);
    p.cepheler.forEach((c, ci) => {
      const yon = new THREE.Matrix4().makeBasis(
        new THREE.Vector3(c.u[0], 0, c.u[1]),
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(c.d[0], 0, c.d[1]),
      );
      /** Cephe uzerindeki (x, y, o) noktasina olcekli parca matrisi. */
      const M = (x: number, y: number, o: number, sx = 1, sy = 1, sz = 1) => {
        const q = nokta(c, x, y, o);
        return yon
          .clone()
          .scale(new THREE.Vector3(sx, sy, sz))
          .setPosition(q[0], q[1], q[2]);
      };
      const boya = yuzBoyasi(p, c),
        yuz = c.boyasiz ? new THREE.Color(boya.renk) : renk;
      const ic = c.iceri,
        z0 = (p.zemin[ci][0] - c.a[0]) * c.u[0] + (p.zemin[ci][1] - c.a[1]) * c.u[1],
        s = p.zemin[(ci + 1) % p.zemin.length],
        z1 = (s[0] - c.a[0]) * c.u[0] + (s[1] - c.a[1]) * c.u[1];
      const kat = (f: number) => c.acikliklar.filter((q) => q.kat === f).sort((x, y) => x.x0 - y.x0);
      if (!p.taban) duvar(siva, c, z0, z1, 0.02, p.zeminH, kat(0), -ic, c.boyasiz ? yuz : p.kat > 1 ? zeminRenk : renk, boya.kod);
      if (!p.taban) {
        // Yamacta aciga cikan alt duvar: kisa boslukta subasman, yuksek boslukta pencereli bodrum
        const B = c.alt.bodrum;
        for (let f = 1; f <= B; f++)
          duvar(siva, c, z0, z1, -f * BODRUM_H, f === 1 ? 0.02 : (1 - f) * BODRUM_H, kat(-f), -ic, yuz, boya.kod);
        duvar(siva, c, z0, z1, -c.alt.bosluk - 0.5, B ? -B * BODRUM_H : 0.02, [], -ic + 0.03, subasman);
      }
      if (ic)
        siva.dortgen(
          [nokta(c, z0, p.zeminH, -ic), nokta(c, z1, p.zeminH, -ic), nokta(c, c.L, p.zeminH, 0), nokta(c, 0, p.zeminH, 0)],
          [0, -1, 0],
          [
            [0, 0],
            [c.L / SIVA, 0],
            [c.L / SIVA, ic / SIVA],
            [0, ic / SIVA],
          ],
          renk,
        );
      for (let f = 1; f < p.kat + (p.taban ? 1 : 0); f++) {
        const y = (p.taban || p.zeminH) + (f - 1) * p.katH;
        duvar(siva, c, 0, c.L, y, y + p.katH, kat(f), 0, yuz, boya.kod);
      }
      if (p.kat > 1 && c.tur !== "bitisik" && !c.boyasiz && r(31) < R.bant)
        for (let f = 1; f <= p.kat - 1; f++)
          if (f === 1 || r(32) < 0.4)
            ekle(
              "kutu",
              M(c.L / 2, p.zeminH + (f - 1) * p.katH, 0.03, c.L + 0.06, 0.14, 0.06),
              r(33) < 0.5 ? vurgu : beyaz.clone().multiplyScalar(0.82),
            );

      cepheEki(p, c, ci, (x, y, o, w, h, d, k) => ekle("kutu", M(x, y, o, w, h, d), k));
      const dukkani = new Map(dukkanlari(p).flatMap((d) => (d.cephe === ci ? d.vitrinler.map((v) => [v, d] as const) : [])));
      for (const q of c.acikliklar) {
        const x = (q.x0 + q.x1) / 2,
          y = (q.y0 + q.y1) / 2,
          w = q.x1 - q.x0,
          h = q.y1 - q.y0,
          o = -(q.kat > 0 ? 0 : ic),
          s = (t: number) => sabitRastgele(p.i, 1000 + ci * 211 + Math.round(q.x0 * 7) + q.kat * 37 + t * 1009);
        const pencere = q.t === "pencere" || q.t === "bodrum",
          oda = q.t === "vitrin" ? p.odalar?.find((k) => k.dukkan === dukkanlari(p).indexOf(dukkani.get(q)!)) : undefined;
        if (oda)
          acikVitrin(q, dukkani.get(q)!.vitrinler.at(-1) === q, o, (ad, x, y, o, w, h, d, renk) =>
            ekle(ad, M(x, y, o, w, h, d), renk),
          );
        else
          ekle(
            pencere ? (koyuCam && q.t === "pencere" ? "vitrin" : "pencere") : q.t,
            M(x, y, o - GIRINTI + 0.035, w, h, 1),
            pencere || q.t === "kapi" || q.t === "kucuk" ? (koyuCam ? beyaz : cerceve) : q.t === "fabrika" ? vurguAcik : beyaz,
          );
        if (pencere && q.kat > 0 && p.sinif === "yeniApartman" && !c.boyasiz) ekle("sove", M(x, y, o, w, h, 1), soveRenk);
        if (q.t !== "vitrin" && q.t !== "fabrika") ekle("cam", M(x, y, o - GIRINTI + 0.02, w, h, 1));
        if (q.t === "vitrin") {
          const d = dukkani.get(q)!,
            n = d.tabela,
            tur = d.tur;
          if (!oda)
            ekle(
              "camDukkan",
              M(x, y, o - GIRINTI + 0.02, w, h, 1),
              new THREE.Color(Math.max(0, icMekan(TURLER[tur].ad)) / 255, tur / 255, 0),
            );
          ekle("kepenk", M(x, q.y1 + 0.1, o, w + 0.1, 1, 1));
          // Kapi kolu: son vitrinin sagdaki gozu kapidir
          if (!oda && d.vitrinler.at(-1) === q)
            ekle("kutu", M(q.x1 - w / 3 + 0.12, d.taban + 1.1, o - GIRINTI + 0.1, 0.035, 0.55, 0.045), KOL);
          if (d.vitrinler[0] === q) {
            const x2 = d.x1,
              W = x2 - q.x0 + 0.3,
              no = d.ad ? levhaNo(d.ad, tur) : 0;
            ekle(
              d.ad ? "adTabela" : "tabela",
              M(
                (q.x0 + x2) / 2,
                q.kat ? q.y1 + 0.52 : Math.min(p.zeminH - 0.26, q.y1 + 0.52),
                o + 0.1,
                Math.min(W, 6.4),
                0.62,
                0.16,
              ),
              d.ad ? new THREE.Color((no % 256) / 255, Math.floor(no / 256) / 255, 0) : new THREE.Color(n / 255, 0, 0),
            );
            if (s(6) < (TURLER[tur].yan === "E" ? 1 : 0.55))
              ekle(
                "yanTabela",
                M(q.x0 + 0.08, q.kat ? q.y1 + 0.45 : p.zeminH - 0.36, o + 0.56, 0.09, 0.5, 0.72),
                new THREE.Color(tur / 255, 0, 0),
              );
            if (s(1) < 0.6)
              ekle("tente", M((q.x0 + x2) / 2, q.y1 + 0.02, o + 0.1, W, 1, 1.15), new THREE.Color(TENTE[n % TENTE.length]));
          }
        }
        if ((q.t === "bodrum" || (q.t === "pencere" && !q.kat)) && p.tur === "konut") ekle("parmaklik", M(x, y, o, w, h, 1));
        if (q.t === "pencere" && q.kat && p.tur === "konut") {
          if (s(2) < (p.yas ? 0.2 : 0.07)) ekle("klima", M(x + (w / 2 + 0.55 < c.bolme / 2 ? w / 2 + 0.5 : 0), q.y0 - 0.42, 0));
          else if (s(3) < 0.18) ekle("saksi", M(x, q.y0 + 0.01, 0.12, w, 1, 1));
        }
      }
      for (const b of c.balkonlar) {
        const x = (b.x0 + b.x1) / 2,
          w = b.x1 - b.x0,
          s = (t: number) => balkonZari(p.i, ci, b, t);
        const cam = b.t === "cam" || b.t === "camli";
        ekle(
          b.t === "cam" ? "camKorkuluk" : b.t,
          M(x, b.y, 0, w, 1, 1),
          b.t === "demir" || cam
            ? beyaz
            : // Sonradan kapatilan balkon binanin rengine uymaz
              b.t === "kapali" && p.yas && s(6) < 0.45
              ? KAPATMA[Math.floor(s(7) * KAPATMA.length)]
              : r(34) < 0.5
                ? vurgu
                : renk,
        );
        if (cam) {
          for (const [y0, y1] of b.t === "cam"
            ? [[0.12, 1.03]]
            : [
                [0.12, 1.03],
                [1.1, 2.64],
              ]) {
            ekle("camPano", M(x, b.y + (y0 + y1) / 2, b.der - 0.05, w - 0.04, y1 - y0, 1));
            for (const yn of [-1, 1]) {
              const k = nokta(c, x + yn * w * 0.49, b.y + (y0 + y1) / 2, b.der / 2);
              ekle(
                "camPano",
                new THREE.Matrix4()
                  .makeBasis(
                    new THREE.Vector3(-c.d[0] * yn, 0, -c.d[1] * yn),
                    new THREE.Vector3(0, 1, 0),
                    new THREE.Vector3(c.u[0] * yn, 0, c.u[1] * yn),
                  )
                  .scale(new THREE.Vector3(b.der - 0.1, y1 - y0, 1))
                  .setPosition(k[0], k[1], k[2]),
              );
            }
          }
          if (b.t === "cam" && s(2) < 0.3) ekle("saksi", M(x, b.y + 0.02, b.der - 0.22, w * 0.7, 1.5, 1));
        } else if (b.t === "kapali") {
          ekle("cam", M(x, b.y + 1.86, b.der - 0.06, w - 0.04, 1.6, 1));
          for (const yn of [-1, 1]) {
            const k = nokta(c, x + yn * (w * 0.485), b.y + 1.86, b.der / 2);
            ekle(
              "cam",
              new THREE.Matrix4()
                .makeBasis(
                  new THREE.Vector3(-c.d[0] * yn, 0, -c.d[1] * yn),
                  new THREE.Vector3(0, 1, 0),
                  new THREE.Vector3(c.u[0] * yn, 0, c.u[1] * yn),
                )
                .scale(new THREE.Vector3(b.der - 0.1, 1.6, 1))
                .setPosition(k[0], k[1], k[2]),
            );
          }
        } else {
          if (s(1) < CAMASIR) ekle("camasir", M(x, b.y + 1.16, b.der + 0.12, w * 0.86, 1, 1));
          if (s(2) < 0.4) ekle("saksi", M(x, b.y + 1.05, b.der - 0.06, w * 0.8, 1, 1));
          if (s(3) < 0.2) ekle("canak", M(b.x1 - 0.3, b.y + 1.45, b.der));
          if (s(4) < 0.15) ekle("klima", M(b.x0 + 0.5, b.y + 0.36, 0.05));
        }
      }
      kamuLevhasi(p, c, ci, (ad, tur, x, y, w, h) => {
        const no = levhaNo(ad, tur);
        ekle("adTabela", M(x, y, 0.1, w, h, 0.14), new THREE.Color((no % 256) / 255, Math.floor(no / 256) / 255, 0));
      });
      duvarDibi(p, c, ci, ic, kat(0), (ad, x, y, o, w, h, d, renk) => ekle(ad, M(x, y, o, w, h, d), renk));
      if (p.basamak?.cephe === ci)
        for (const [x, y, o, w, h, d] of basamakKutulari(p))
          ekle("kutu", M(x, y + h / 2, o - ic, w, h, d), d < 0.05 ? DEMIR : BETON);
      for (const b of p.dukkanBasamak ?? [])
        if (b.cephe === ci)
          for (const [x, y, o, w, h, d] of basamakKutulari(p, b))
            ekle("kutu", M(x, y + h / 2, o - ic, w, h, d), d < 0.05 ? DEMIR : BETON);
      // Dogalgaz kutusu ve sari boru; yagmur inisi
      const gr = c.acikliklar.find((q) => q.t === "giris");
      if (gr) {
        const x = gr.x1 + 0.42,
          sari = new THREE.Color(0xd6a514);
        ekle("gazKutusu", M(x, gr.y0 + 1.1, -ic));
        if (p.tur === "konut" && p.kat > 2 && !p.taban)
          ekle(
            "apartman",
            M((gr.x0 + gr.x1) / 2, gr.y1 + 0.2, -ic + 0.03, 1.5, 0.27, 0.05),
            new THREE.Color(Math.floor(r(39) * APARTMANLAR.length) / 255, 0, 0),
          );
        if (p.kat > 1) {
          ekle("kutu", M(x + 0.1, (gr.y0 + 1.3 + p.zeminH) / 2, -ic + 0.05, 0.034, p.zeminH - gr.y0 - 1.3, 0.034), sari);
          if (ic) ekle("kutu", M(x + 0.1, p.zeminH - 0.05, -ic / 2 + 0.05, 0.034, 0.034, ic), sari);
          const son = p.zeminH + (p.kat - 2) * p.katH + 0.5;
          if (!c.balkonlar.some((b) => b.x0 < x + 0.2 && b.x1 > x))
            ekle("kutu", M(x + 0.1, (p.zeminH + son) / 2 - 0.05, 0.05, 0.034, son - p.zeminH + 0.1, 0.034), sari);
        }
      }
      if (c.tur !== "bitisik" && c.L > 5 && !c.balkonlar.some((b) => b.x0 < 0.35))
        ekle(
          "kutu",
          M(Math.max(0, z0) + 0.16, (p.h + (ic ? p.zeminH : 0.3)) / 2, 0.06, 0.09, p.h - (ic ? p.zeminH : 0.3), 0.09),
          new THREE.Color(r(35) < 0.5 ? 0x8f9293 : 0xd8d5cc),
        );
    });
    const [ox, oz] = ortalama(p.ust),
      don = Math.atan2(p.cepheler[0].u[0], p.cepheler[0].u[1]),
      dur = (x: number, y: number, z: number, ry: number, o = 1) =>
        new THREE.Matrix4()
          .makeRotationY(ry)
          .scale(new THREE.Vector3(o, o, o))
          .setPosition(x, y, z);
    if (p.cati === "kiremit") {
      const k = kiremitCati(p, kiremit, siva),
        t = 0.3 + 0.4 * r(36),
        bx = k.r1[0] + (k.r2[0] - k.r1[0]) * t,
        bz = k.r1[2] + (k.r2[2] - k.r1[2]) * t;
      ekle("baca", dur(bx, k.h1 - 0.35, bz, don));
      if (r(37) < 0.6) ekle("canak", dur(bx + 0.9, k.h1 + 0.35, bz, 0.5));
    } else {
      terasCati(p, siva, renk, p.h > 4);
      if (p.kat > 2) {
        ekle(
          "kutu",
          new THREE.Matrix4()
            .makeRotationY(don)
            .scale(new THREE.Vector3(2.6, 2.4, 3.2))
            .setPosition(ox, p.h + 1.2, oz),
          renk,
        );
        ekle("baca", dur(ox + 2, p.h, oz + 1.3, don));
      }
      if (r(38) < 0.4 && p.kat > 1) ekle("gunes", dur(ox - 2.2, p.h, oz - 1, 0));
      for (let j = 0; j < 3; j++)
        if (r(41 + j) < 0.5 && p.kat > 1)
          ekle("canak", dur(ox + (r(44 + j) - 0.5) * 5, p.h + 0.7, oz + (r(47 + j) - 0.5) * 4, 0.4 + r(50 + j) * 0.3));
    }
    kaldir(siva, bas[0], kot0);
    kaldir(kiremit, bas[1], kot0);
  }
  return { siva, kiremit, T };
}
const kaldir = (y: Yuzey, bas: number, h: number) => {
  if (h) for (let i = bas + 1; i < y.k.length; i += 3) y.k[i] += h;
};
export function uzakParcala(planlar: BinaPlani[]) {
  const cephe = new Yuzey(),
    kiremit = new Yuzey();
  for (const p of planlar) {
    if (p.elle) continue;
    const r = new THREE.Color(p.renk),
      subasman = new THREE.Color(0x8d8a84).lerp(r, 0.25),
      bas = [cephe.k.length, kiremit.k.length],
      kod = cepheKodu(p.i, p.kat, p.dukkan, p.sinif, p.grup);
    for (const c of p.cepheler) {
      const uv = c.tur === "bitisik" || !c.n ? 0 : 1,
        y0 = p.taban || (c.alt.bodrum ? -c.alt.bosluk - 0.5 : 0),
        L = c.L;
      // u: bolme sayisi (0: penceresiz), v: kat; ikinci sutun balkonlu cizim
      const yuz = c.boyasiz ? new THREE.Color(yuzBoyasi(p, c).renk) : r;
      const U = (x: number) => (uv ? kod + ((x - c.bosluk) / c.bolme) * 0.5 : 0.02),
        V = (h: number) => (h - p.zeminH) / p.katH;
      cephe.dortgen(
        [nokta(c, 0, y0, 0), nokta(c, L, y0, 0), nokta(c, L, p.h, 0), nokta(c, 0, p.h, 0)],
        [c.d[0], 0, c.d[1]],
        [
          [U(0), V(y0)],
          [U(L), V(y0)],
          [U(L), V(p.h)],
          [U(0), V(p.h)],
        ],
        yuz,
      );
      if (!p.taban && !c.alt.bodrum)
        cephe.dortgen(
          [nokta(c, 0, -c.alt.bosluk - 0.5, 0), nokta(c, L, -c.alt.bosluk - 0.5, 0), nokta(c, L, 0, 0), nokta(c, 0, 0, 0)],
          [c.d[0], 0, c.d[1]],
          [
            [0.02, 0],
            [0.02, 0],
            [0.02, 0.1],
            [0.02, 0.1],
          ],
          subasman,
        );
    }
    if (p.cati === "kiremit") kiremitCati(p, kiremit, cephe);
    else terasCati(p, cephe, r, false);
    kaldir(cephe, bas[0], p.kot0);
    kaldir(kiremit, bas[1], p.kot0);
  }
  return { cephe, kiremit };
}
/** Kamu binasinin adi girisin ustunde; hastanede ayrica ACIL levhasi. Girissiz binada en uzun sokak cephesi. */
function kamuLevhasi(
  p: BinaPlani,
  c: Cephe,
  ci: number,
  koy: (ad: string, tur: number, x: number, y: number, w: number, h: number) => void,
) {
  if (!p.ad || p.tur !== "kamu" || p.taban) return;
  const acik = p.cepheler.map((q, i) => ({ q, i })).filter(({ q }) => q.tur !== "bitisik"),
    giris = acik.find(({ q }) => q.acikliklar.some((a) => a.t === "giris")),
    ana = giris ?? acik.sort((a, b) => Number(b.q.tur === "sokak") - Number(a.q.tur === "sokak") || b.q.L - a.q.L)[0];
  if (!ana || ana.i !== ci) return;
  const g = c.acikliklar.find((a) => a.t === "giris"),
    w = Math.min(c.L - 0.4, 9, Math.max(3.4, p.ad.length * 0.2)),
    x = Math.max(w / 2 + 0.2, Math.min(c.L - w / 2 - 0.2, g ? (g.x0 + g.x1) / 2 : c.L / 2)),
    y = p.zeminH + 0.28;
  if (w < 2) return;
  koy(p.ad, KAMU, x, y, w, 0.9);
  if (p.sinif === "hastane") {
    const bos = [x - w / 2 - 2, x + w / 2 + 2].find((q) => q > 1.5 && q < c.L - 1.5);
    if (bos) koy("ACİL", ACIL, bos, y, 2.8, 0.9);
  }
}
/** Bir parca turunun geometrisi, malzemesi ve golge secimi. */
export function parcaTuru(ad: string, m: Malzemeler) {
  const G = (geoBellek ??= parcaGeometrileri()),
    tab = YAZILI[ad],
    cam = ad === "cam" || ad === "camDukkan";
  return {
    geo: tab || ad === "adTabela" ? tabelaGeo : cam ? camGeo : G[ad as ParcaAdi],
    mt:
      ad === "adTabela"
        ? m.adTabela.malzeme
        : tab
          ? m.levha(...tab)
          : ad === "cam"
            ? m.cam
            : ad === "camPano"
              ? m.saydam
              : ad === "camDukkan"
                ? m.camDukkan
                : ["duvar", "kapali", "kutu"].includes(ad)
                  ? m.parcaSiva
                  : m.parca,
    golge: ad === "tabela" || ad === "adTabela" || GOLGELI.has(ad),
  };
}

/** Duvarlar: zemin kati iceride, ust katlar dista; cikmanin alti bos kalir. */
export function binaCarpisma(planlar: BinaPlani[]): { kose: Float32Array; sira: Uint32Array } {
  const k: number[] = [],
    s: number[] = [];
  const halka = (p: Nokta[], y0: number, y1: number) =>
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length],
        o = k.length / 3;
      k.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1]);
      s.push(o, o + 1, o + 2, o, o + 2, o + 3);
    });
  const dortgen = (q: Nokta[], y: number[]) => {
    const o = k.length / 3;
    q.forEach((n, i) => k.push(n[0], y[i], n[1]));
    s.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  for (const p of planlar) {
    const y = p.kot0;
    if (p.odalar && !p.taban) odaliHalka(p, dortgen);
    else if (!p.taban) halka(p.zemin, y - Math.max(...p.cepheler.map((c) => c.alt.bosluk)) - 0.5, y + p.zeminH);
    for (const b of [...(p.basamak ? [p.basamak] : []), ...(p.dukkanBasamak ?? [])]) {
      const c = p.cepheler[b.cephe];
      // Ustune basilir: her basamagin ust yuzu de vardir
      for (const [x, alt, o, w, h, d] of basamakKutulari(p, b).filter((k) => k[5] > 0.05 || k[3] > 1)) {
        const q = [
          [x - w / 2, o - d / 2],
          [x + w / 2, o - d / 2],
          [x + w / 2, o + d / 2],
          [x - w / 2, o + d / 2],
        ].map(([u, v]): Nokta => {
          const n = nokta(c, u, 0, v - c.iceri);
          return [n[0], n[2]];
        });
        halka(q, y + alt, y + alt + h);
        dortgen(
          q,
          q.map(() => y + alt + h),
        );
      }
    }
    if (p.kat > 1 || p.taban) halka(p.ust, y + (p.taban || p.zeminH), y + p.h);
  }
  return { kose: Float32Array.from(k), sira: Uint32Array.from(s) };
}
/** Zemin duvarlari; girilen dukkanin kapisi acik kalir, odanin kendi duvarlari eklenir. */
function odaliHalka(p: BinaPlani, dortgen: (q: Nokta[], y: number[]) => void) {
  const alt = p.kot0 - Math.max(...p.cepheler.map((c) => c.alt.bosluk)) - 0.5,
    ust = p.kot0 + p.zeminH,
    dik = (a: Nokta, b: Nokta, y0: number, y1: number) => dortgen([a, b, b, a], [y0, y0, y1, y1]);
  p.zemin.forEach((a, i) => {
    const b = p.zemin[(i + 1) % p.zemin.length],
      l = p.odalar!.filter((o) => o.cephe === i).sort((x, y) => x.kapi[0] - y.kapi[0]);
    let once = a;
    for (const o of l) {
      const [s, t] = o.kapi.map((x) => odaYeri(p, o, x - o.x0, 0));
      dik(once, s, alt, ust);
      dik(s, t, alt, p.kot0 + o.y0);
      dik(s, t, p.kot0 + o.y0 + 2.14, ust);
      once = t;
    }
    dik(once, b, alt, ust);
  });
  for (const o of p.odalar!) odaCarpisma(p, o, dik, (q, y) => dortgen(q, [y, y, y, y]));
}
