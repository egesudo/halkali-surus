// Zeminden ayrilan yollar: rampa, kopru, istinat duvarli alt gecit.
import * as THREE from "three";
import { noktalar, type YolParcasi } from "../../ortak/bicim";
import type { Arazi } from "../../ortak/arazi";
import { uzaklik, type Nokta } from "../../ortak/geo";
import type { Malzemeler } from "./malzeme";
import { kenar } from "./serit";
import { kotOku, Yigin, YUKARI, type AdliParca, type Koy, type KotVerisi } from "./yol";

const TABLIYE = 0.9,
  KORKULUK = 0.95,
  DOLGU = 3,
  TAVAN = 4.4,
  KALIN = 0.28;
interface Ornek {
  p: Nokta;
  /** Araziye goreli kot. */ h: number;
  /** Eksendeki arazi: tabliyenin iki yani da bunu kullanir, enine duz kalir. */ y: number;
  sol: Nokta;
  sag: Nokta;
  u: number;
}
/** Yolu en cok 3 metrelik adimlara boler; ucta komsu parcanin yonu kullanilir. */
function ornekler(y: YolParcasi, arazi: Arazi): Ornek[] {
  const q = noktalar(y.p),
    P: Nokta[] = [],
    h: number[] = [];
  q.forEach((b, i) => {
    if (!i) {
      P.push(b);
      h.push(y.y![0] / 10);
      return;
    }
    const a = q[i - 1],
      n = Math.max(1, Math.ceil(uzaklik(a, b) / 3));
    for (let j = 1; j <= n; j++) {
      const t = j / n;
      P.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      h.push((y.y![i - 1] + (y.y![i] - y.y![i - 1]) * t) / 10);
    }
  });
  const o = y.once && ([y.once[0] / 10, y.once[1] / 10] as Nokta),
    s = y.sonra && ([y.sonra[0] / 10, y.sonra[1] / 10] as Nokta),
    [sol, sag] = kenar(P, y.g / 10, o, s);
  let u = 0;
  return P.map((p, i) => {
    if (i) u += uzaklik(P[i - 1], p);
    return { p, h: h[i], y: arazi.oku(p[0], p[1]), sol: sol[i], sag: sag[i], u };
  });
}
/** Kendi ekseni boyunca dikdortgen kesitli serit: korkuluk, duvar. a..b arasi, ic kenar k, disa dogru KALIN. */
function duvar(y: Yigin, l: { k: Nokta; d: Nokta; alt: number; ust: number; u: number }[]) {
  l.forEach((q, i) => {
    const [x, z] = q.k,
      ox = x + q.d[0] * KALIN,
      oz = z + q.d[1] * KALIN,
      v = (h: number) => h / 2.6;
    y.kose(x, q.alt, z, q.u / 2.6, v(q.alt), [], [-q.d[0], 0, -q.d[1]]);
    y.kose(x, q.ust, z, q.u / 2.6, v(q.ust), [], [-q.d[0], 0, -q.d[1]]);
    y.kose(x, q.ust, z, q.u / 2.6, 0);
    y.kose(ox, q.ust, oz, q.u / 2.6, KALIN / 2.6);
    y.kose(ox, q.ust, oz, q.u / 2.6, v(q.ust), [], [q.d[0], 0, q.d[1]]);
    y.kose(ox, q.alt, oz, q.u / 2.6, v(q.alt), [], [q.d[0], 0, q.d[1]]);
    if (i) {
      const e = y.k.length / 3 - 12;
      for (const c of [0, 2, 4]) yuz(y, e + c, e + c + 1, e + c + 7, e + c + 6);
    }
  });
}
/** Dortgeni ilk kosesinin normaline bakacak yonde ekler. */
function yuz(y: Yigin, a: number, b: number, c: number, d: number) {
  const v = (i: number) => new THREE.Vector3(y.k[i * 3], y.k[i * 3 + 1], y.k[i * 3 + 2]),
    n = v(b)
      .sub(v(a))
      .cross(v(c).sub(v(a))),
    m = new THREE.Vector3(y.n[a * 3], y.n[a * 3 + 1], y.n[a * 3 + 2]);
  if (n.dot(m) >= 0) y.s.push(a, b, c, a, c, d);
  else y.s.push(a, c, b, a, d, c);
}

/** Yol kenarinin arazisi: yere degen yol yamaca yatar, yukselen tabliye enine duz kalir. */
export const yan = (q: { h: number; y: number }, k: Nokta, arazi: Arazi) =>
  q.y + (arazi.oku(k[0], k[1]) - q.y) * Math.max(0, 1 - Math.abs(q.h) / 0.8);
export function kotluYol(
  p: AdliParca,
  hepsi: AdliParca[],
  zemin: KotVerisi,
  arazi: Arazi,
  m: Malzemeler,
  koy: Koy,
  carp: (y: Yigin, sinif?: number) => void,
) {
  const yollar = p.y.filter((y) => y.y && y.s <= 5);
  if (!yollar.length) return;
  const ust = new Yigin(),
    beton = new Yigin(),
    boya = new Yigin(),
    kutu = new THREE.Box3()
      .setFromPoints(yollar.flatMap((y) => noktalar(y.p)).map((q) => new THREE.Vector3(q[0], 0, q[1])))
      .expandByScalar(12);
  const oteki = hepsi
    .flatMap((k) => k.y)
    .filter((y) => y.y && y.s <= 5)
    .flatMap((y) => {
      const q = noktalar(y.p);
      return q.slice(1).map((b, i) => ({ i: y.i, a: q[i], b, ha: y.y![i] / 10, hb: y.y![i + 1] / 10, g: y.g / 20 }));
    })
    .filter((s) =>
      kutu.intersectsBox(
        new THREE.Box3().setFromPoints([new THREE.Vector3(s.a[0], 0, s.a[1]), new THREE.Vector3(s.b[0], 0, s.b[1])]),
      ),
    );
  /** Baska bir kotlu yolun ustune dusen kenarda korkuluk olmaz: baglanti acik kalir. Yolun kendi keskin donusunde de. */
  const baskada = (q: Nokta, h: number, no: number, pay: number) =>
    oteki.some((s) => {
      const dx = s.b[0] - s.a[0],
        dz = s.b[1] - s.a[1],
        t = Math.max(0, Math.min(1, ((q[0] - s.a[0]) * dx + (q[1] - s.a[1]) * dz) / (dx * dx + dz * dz || 1)));
      return (
        Math.hypot(s.a[0] + dx * t - q[0], s.a[1] + dz * t - q[1]) < s.g + (s.i === no ? -0.4 : pay) &&
        Math.abs(s.ha + (s.hb - s.ha) * t - h) < 1.2
      );
    });
  const altKot = (q: Nokta): [kot: number, ucgen: number] => {
    const [, no, g] = kotOku(zemin, q[0], q[1], arazi.oku(q[0], q[1]) + 0.5);
    return [g, no];
  };
  for (const y of yollar) {
    const l = ornekler(y, arazi);
    l.forEach((q, i) => {
      for (const n of [q.sol, q.sag]) {
        const L = uzaklik(n, q.p) || 1,
          k: Nokta = [n[0] + ((n[0] - q.p[0]) / L) * 0.32, n[1] + ((n[1] - q.p[1]) / L) * 0.32];
        ust.kose(k[0], q.h + yan(q, k, arazi), k[1], k[0] / 3, -k[1] / 3, [0.4]);
      }
      if (i) {
        const e = ust.k.length / 3 - 4;
        ust.uc(e, e + 1, e + 2);
        ust.uc(e + 1, e + 3, e + 2);
      }
    });
    // Ustu ortulu bolum: tunel ya da baska yolun alti
    const ortulu = l.map((q) => q.h < -2.6 && (y.k === -1 || altKot(q.p)[1] >= 0));
    for (const yan of ["sol", "sag"] as const) {
      type D = Parameters<typeof duvar>[1];
      let dolu: D = [];
      const bosalt = () => {
        if (dolu.length > 1) duvar(beton, dolu);
        dolu = [];
      };
      l.forEach((q, i) => {
        const k = q[yan],
          L = uzaklik(k, q.p) || 1,
          d: Nokta = [(k[0] - q.p[0]) / L, (k[1] - q.p[1]) / L],
          bitis = y.i;
        if ((q.h > -0.04 && q.h < 0.35) || baskada([k[0] + d[0] * 0.2, k[1] + d[1] * 0.2], q.h, bitis, 0.1)) return bosalt();
        const [, no] = altKot([k[0] + d[0] * 0.35, k[1] + d[1] * 0.35]),
          o = ortulu[i] || (q.h < 0 && no >= 0 && zemin.asfalt[no / 3] === 1),
          yer = arazi.oku(k[0] + d[0] * 0.3, k[1] + d[1] * 0.3) - q.y,
          w = {
            k,
            d,
            u: q.u,
            alt: q.y + (q.h < 0 ? q.h - 0.3 : q.h < DOLGU ? Math.min(yer, 0) - 0.3 : q.h - TABLIYE),
            ust:
              q.y +
              (q.h < 0
                ? o
                  ? Math.min(yer - 0.06, q.h + TAVAN + 0.3)
                  : yer + (q.h > -0.35 ? 0.13 : KORKULUK - 0.1)
                : q.h + KORKULUK),
          };
        // Ortulu bolumle acik bolum ve dolgu ile tabliye arasinda duvar basamak yapar
        const s = dolu.at(-1);
        if (s && (Math.abs(s.ust - w.ust) > 0.8 || Math.abs(s.alt - w.alt) > 0.8)) {
          dolu.push({ ...w, alt: Math.min(s.alt, w.alt), ust: Math.max(s.ust, w.ust) === s.ust && o ? s.ust : w.ust });
          bosalt();
        }
        dolu.push(w);
      });
      bosalt();
    }
    // Alt yuzler: koprunun tabani, tunelin tavani
    const taban = (kosul: (q: Ornek, i: number) => number | null) => {
      let once = false;
      l.forEach((q, i) => {
        const h = kosul(q, i);
        if (h === null) {
          once = false;
          return;
        }
        for (const k of [q.sol, q.sag]) beton.kose(k[0], h + q.y, k[1], k[0] / 2.6, k[1] / 2.6, [], [0, -1, 0]);
        if (once) {
          const e = beton.k.length / 3 - 4;
          yuz(beton, e, e + 1, e + 3, e + 2);
        }
        once = true;
      });
    };
    taban((q) => (q.h >= DOLGU ? q.h - TABLIYE : null));
    taban((q, i) => (ortulu[i] || ortulu[i - 1] || ortulu[i + 1] ? Math.min(-0.08, q.h + TAVAN) : null));
    // Ayaklar: altta yol yoksa
    let son = -9;
    l.forEach((q) => {
      if (q.h < 4 || q.u - son < 17) return;
      const [h, no] = altKot(q.p),
        a = Math.atan2(q.sag[0] - q.sol[0], q.sag[1] - q.sol[1]),
        en = y.g / 20;
      if (
        no < 0 ||
        [-0.55, 0, 0.55].some((t) => {
          const r: Nokta = [q.p[0] + Math.sin(a) * en * t, q.p[1] + Math.cos(a) * en * t];
          return (
            [
              [0, 0],
              [1.5, 0],
              [-1.5, 0],
              [0, 1.5],
              [0, -1.5],
            ].some(([x, z]) => {
              const [, u] = altKot([r[0] + x, r[1] + z]);
              return u >= 0 && zemin.asfalt[u / 3] === 1;
            }) ||
            oteki.some((s) => {
              const t2 = Math.max(
                0,
                Math.min(
                  1,
                  ((r[0] - s.a[0]) * (s.b[0] - s.a[0]) + (r[1] - s.a[1]) * (s.b[1] - s.a[1])) / (uzaklik(s.a, s.b) ** 2 || 1),
                ),
              );
              return (
                s.i !== y.i &&
                s.ha + (s.hb - s.ha) * t2 < q.h - 1.5 &&
                uzaklik([s.a[0] + (s.b[0] - s.a[0]) * t2, s.a[1] + (s.b[1] - s.a[1]) * t2], r) < s.g + 1
              );
            })
          );
        })
      )
        return;
      son = q.u;
      const altta = q.y + q.h - TABLIYE - 0.8,
        yer = q.y + h;
      ekGeo(beton, new THREE.BoxGeometry(1.5, 0.82, y.g / 10 - 0.3).rotateY(a).translate(q.p[0], altta + 0.4, q.p[1]));
      for (const t of en > 3.6 ? [-0.55, 0.55] : [0])
        ekGeo(
          beton,
          new THREE.CylinderGeometry(0.55, 0.55, altta - yer + 0.3, 16, 1, true).translate(
            q.p[0] + Math.sin(a) * en * t,
            (altta + yer - 0.3) / 2,
            q.p[1] + Math.cos(a) * en * t,
          ),
        );
    });
    // Kenar cizgisi ve kesikli serit cizgisi
    const serit = (yer: number, en: number, kesik: boolean) =>
      l.forEach((q, i) => {
        const t = (e: number) => {
          const s = (yer + e) / (y.g / 10) + 0.5;
          return [q.sol[0] + (q.sag[0] - q.sol[0]) * s, q.sol[1] + (q.sag[1] - q.sol[1]) * s] as Nokta;
        };
        for (const e of [-en / 2, en / 2]) {
          const k = t(e);
          boya.kose(k[0], q.h + q.y + YUKARI, k[1], e < 0 ? 0 : 1, (q.u + y.m0) / 4);
        }
        if (i && !(kesik && Math.floor((q.u + y.m0) / 3) % 3 === 2)) {
          const e = boya.k.length / 3 - 4;
          boya.uc(e, e + 1, e + 2);
          boya.uc(e + 1, e + 3, e + 2);
        }
      });
    const yarim = y.g / 20;
    if (yarim > 2.4) {
      serit(-yarim + 0.35, 0.13, false);
      serit(yarim - 0.35, 0.13, false);
      const n = Math.max(1, Math.min(y.n || (y.t ? 1 : 2), Math.floor(yarim / 1.4)));
      for (let i = 1; i < n; i++) serit(-yarim + 0.35 + ((yarim * 2 - 0.7) * i) / n, 0.13, y.t === 1 || i !== n / 2);
    }
  }
  koy(ust.geo("kenar"), m.asfalt, { kotlu: true });
  if (beton.s.length) {
    koy(beton.geo(), m.beton, { kotlu: true }).castShadow = true;
    carp(beton, 0);
  }
  if (boya.s.length) koy(boya.geo(), m.boya, { boya: true }, 5);
  carp(ust);
}
function ekGeo(y: Yigin, g: THREE.BufferGeometry) {
  const o = y.k.length / 3,
    k = g.attributes.position.array,
    n = g.attributes.normal.array,
    u = g.attributes.uv;
  for (let i = 0; i < k.length / 3; i++)
    y.kose(k[i * 3], k[i * 3 + 1], k[i * 3 + 2], u.getX(i) * 1.3, k[i * 3 + 1] / 2.6, [], [n[i * 3], n[i * 3 + 1], n[i * 3 + 2]]);
  for (const i of g.index!.array) y.s.push(o + i);
}
