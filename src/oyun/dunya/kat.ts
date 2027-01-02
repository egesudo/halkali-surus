// Zeminden ayrilan yollar: rampa, kopru, istinat duvarli alt gecit.
import * as THREE from "three";
import { noktalar, type YolParcasi } from "../../ortak/bicim";
import type { Arazi } from "../../ortak/arazi";
import { uzaklik, type Nokta } from "../../ortak/geo";
import type { DuvarUstu } from "./bulvar";
import type { Malzemeler } from "./malzeme";
import type { Buton, ButonRengi } from "./buton";
import { kenar } from "./serit";
import { kotOku, Yigin, yolSinifi, YUKARI, type AdliParca, type Koy, type KotVerisi } from "./yol";

const TABLIYE = 0.9,
  KORKULUK = 0.95,
  DOLGU = 3,
  TAVAN = 4.4,
  KALIN = 0.28,
  LAMBA_ARA = 19;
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
const araOrnek = (a: Ornek, b: Ornek, t: number): Ornek => {
  const f = (u: number, v: number) => u + (v - u) * t,
    n = (u: Nokta, v: Nokta): Nokta => [f(u[0], v[0]), f(u[1], v[1])];
  return { p: n(a.p, b.p), h: f(a.h, b.h), y: f(a.y, b.y), sol: n(a.sol, b.sol), sag: n(a.sag, b.sag), u: f(a.u, b.u) };
};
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
/** Duvarin yola bakan dibindeki egik etek: tekeri geri iten beton bariyer kesiti. */
function etekKur(y: Yigin, l: { k: Nokta; d: Nokta; u: number; yol: number }[]) {
  l.forEach((q, i) => {
    const n = [-q.d[0] * 0.8, 0.6, -q.d[1] * 0.8];
    for (const [a, b] of [
      [0.17, -0.04],
      [0.17, 0.07],
      [0.02, 0.36],
    ])
      y.kose(q.k[0] - q.d[0] * a, q.yol + b, q.k[1] - q.d[1] * a, q.u / 2.6, b / 2.6, [], n);
    if (i) {
      const e = y.k.length / 3 - 6;
      for (const c of [0, 1]) yuz(y, e + c, e + c + 1, e + c + 4, e + c + 3);
    }
  });
}
/** Duvar ustundeki celik boru korkuluk: iki yatay boru, uc metrede bir dikme. */
function boruKur(y: Yigin, l: { k: Nokta; d: Nokta; ust: number; u: number }[]) {
  const R = 0.035,
    x = (q: (typeof l)[number], a: number) => [q.k[0] + q.d[0] * (KALIN / 2 + a), q.k[1] + q.d[1] * (KALIN / 2 + a)];
  for (const h of [0.2, 0.42])
    l.forEach((q, i) => {
      for (const [a, b, n] of [
        [-R, -R, [-q.d[0], 0, -q.d[1]]],
        [-R, R, [-q.d[0], 0, -q.d[1]]],
        [-R, R, [0, 1, 0]],
        [R, R, [0, 1, 0]],
        [R, R, [q.d[0], 0, q.d[1]]],
        [R, -R, [q.d[0], 0, q.d[1]]],
      ] as [number, number, number[]][]) {
        const [X, Z] = x(q, a);
        y.kose(X, q.ust + h + b, Z, 0, 0, [], n);
      }
      if (i) {
        const e = y.k.length / 3 - 12;
        for (const c of [0, 2, 4]) yuz(y, e + c, e + c + 1, e + c + 7, e + c + 6);
      }
    });
  let son = -9;
  for (const q of l) {
    if (q.u - son < 2.6) continue;
    son = q.u;
    const [X, Z] = x(q, 0);
    ekGeo(y, new THREE.BoxGeometry(0.06, 0.44, 0.06).rotateY(Math.atan2(-q.d[1], q.d[0])).translate(X, q.ust + 0.22, Z));
  }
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
  duvarUstu: DuvarUstu[] = [],
  butonlar: Buton[] = [],
) {
  const yollar = p.y.filter((y) => y.y && y.s <= 5);
  if (!yollar.length) return;
  const ust = new Yigin(),
    beton = new Yigin(),
    boya = new Yigin(),
    iz = new Yigin(),
    etek = new Yigin(),
    boru = new Yigin(),
    kutu = new THREE.Box3()
      .setFromPoints(yollar.flatMap((y) => noktalar(y.p)).map((q) => new THREE.Vector3(q[0], 0, q[1])))
      .expandByScalar(12);
  const oteki = hepsi
    .flatMap((k) => k.y)
    .filter((y) => y.y && y.s <= 5)
    .flatMap((y) => {
      const q = noktalar(y.p);
      return q.slice(1).map((b, i) => ({
        y,
        i: y.i,
        a: q[i],
        b,
        ha: y.y![i] / 10,
        hb: y.y![i + 1] / 10,
        g: y.g / 20,
        /** Seridin ucunun otesinde kapladigi yaricap. */ ra: y.g / 20,
        rb: y.g / 20,
        onceki: q[i - 1],
        sonraki: q[i + 2],
        bas: !i,
        son: i === q.length - 2,
      }));
    })
    .filter((s) =>
      kutu.intersectsBox(
        new THREE.Box3().setFromPoints([new THREE.Vector3(s.a[0], 0, s.a[1]), new THREE.Vector3(s.b[0], 0, s.b[1])]),
      ),
    );
  // Tabliye ucta duz biter. Dar yola baglanan genis yol, ucunun otesinde ancak dar yol kadar yer kaplar:
  // yoksa genisligin degistigi yerde korkuluk acik kalir
  for (const s of oteki) {
    const uc = (q: Nokta, g: number) => {
      const l = oteki.filter((o) => o.y !== s.y && (uzaklik(o.a, q) < 0.6 || uzaklik(o.b, q) < 0.6));
      return l.length ? Math.min(g, Math.max(...l.map((o) => o.g))) : g;
    };
    if (s.bas) s.ra = uc(s.a, s.g);
    if (s.son) s.rb = uc(s.b, s.g);
  }
  /** Nokta, k kosesinden o'ya giden parcanin da gerisinde mi. */
  const kama = (q: Nokta, k: Nokta, o: Nokta) => (q[0] - k[0]) * (o[0] - k[0]) + (q[1] - k[1]) * (o[1] - k[1]) <= 0;
  /** Baska bir kotlu yolun ustune dusen kenarda korkuluk olmaz: baglanti acik kalir. Yolun kendi keskin donusunde de. */
  /** h: mutlak kot. uc: tabliye uclarinin otesi de sayilir. Belirgin alcakta kalan yol kenari kapatmaz: oraya dusulur. */
  const baskada = (q: Nokta, h: number, no: number, pay: number, haric?: YolParcasi, uc = true) =>
    oteki.some((s) => {
      if (s.y === haric) return false;
      const dx = s.b[0] - s.a[0],
        dz = s.b[1] - s.a[1],
        t0 = ((q[0] - s.a[0]) * dx + (q[1] - s.a[1]) * dz) / (dx * dx + dz * dz || 1),
        t = Math.max(0, Math.min(1, t0));
      if (!uc && t !== t0) return false;
      // Ara kosenin otesi yalniz donusun kamasinda sayilir; gerisi komsu parcanindir
      if ((t0 < 0 && !s.bas && !kama(q, s.a, s.onceki)) || (t0 > 1 && !s.son && !kama(q, s.b, s.sonraki))) return false;
      const X = s.a[0] + dx * t,
        Z = s.a[1] + dz * t;
      if (Math.hypot(X - q[0], Z - q[1]) >= (t0 < 0 ? s.ra : t0 > 1 ? s.rb : s.g) + (s.i === no ? -0.4 : pay)) return false;
      const fark = arazi.oku(X, Z) + s.ha + (s.hb - s.ha) * t - h;
      return fark > -0.6 && fark < 1.2;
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
    const ortuluMu = (q: Ornek, i: number, k: Nokta, d: Nokta) => {
        const [, no] = altKot([k[0] + d[0] * 0.35, k[1] + d[1] * 0.35]);
        return ortulu[i] || (q.h < 0 && no >= 0 && yolSinifi(zemin.asfalt[no / 3]));
      },
      kesit = (q: Ornek, i: number, k: Nokta, d: Nokta) => {
        const o = ortuluMu(q, i, k, d),
          yer = arazi.oku(k[0] + d[0] * 0.3, k[1] + d[1] * 0.3) - q.y;
        return {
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
      };
    // Genis tabliyenin dar yola baglandigi ucta acikta kalan alin da kapanir
    for (const [i, j] of [
      [0, 1],
      [l.length - 1, l.length - 2],
    ]) {
      const q = l[i],
        L = uzaklik(q.p, l[j].p) || 1,
        d: Nokta = [(q.p[0] - l[j].p[0]) / L, (q.p[1] - l[j].p[1]) / L];
      if (q.h < 0.35) continue;
      const komsu = oteki.filter((s) => s.y !== y && (uzaklik(s.a, q.p) < 0.6 || uzaklik(s.b, q.p) < 0.6));
      if (!komsu.length) continue;
      // Hemen otesinde ayni yukseklikte yol suren yere duvar gelmez: seridin ortasinda tas gibi kalir
      const otesiYol = (k: Nokta, d: Nokta, H: number) =>
        [0.25, 0.9, 1.6].some((e) => baskada([k[0] + d[0] * e, k[1] + d[1] * e], H, -1, 0.1, y));
      // Donuste iki yolun duz uclari arasinda bos kalan kama: asfaltla dolar, disi duvarla kapanir. Iki yoldan biri kurar
      if (komsu.some((s) => s.i !== y.i) && komsu.every((s) => s.i >= y.i)) {
        const R = Math.min(y.g / 20, Math.max(...komsu.map((s) => s.g))),
          N = 72,
          bas = Math.atan2(d[1], d[0]) - Math.PI / 2,
          yon = (n: number): Nokta => [Math.cos(bas + (Math.PI * n) / N), Math.sin(bas + (Math.PI * n) / N)],
          H = q.y + q.h;
        let sira: Parameters<typeof duvar>[1] = [];
        for (let n = 0; n <= N; n++) {
          const c = yon(n + 0.5),
            bos = n < N && !baskada([q.p[0] + c[0] * R * 0.96, q.p[1] + c[1] * R * 0.96], H, -1, 0, y, false);
          const e = yon(n),
            k: Nokta = [q.p[0] + e[0] * R, q.p[1] + e[1] * R];
          if ((bos || sira.length) && !otesiYol(k, e, H)) sira.push({ ...kesit(q, i, k, e), u: (Math.PI * R * n) / N });
          else {
            if (sira.length > 1) duvar(beton, sira);
            sira = [];
          }
          if (bos) {
            const e0 = ust.k.length / 3;
            for (const [x, z] of [
              q.p,
              ...[n, n + 1].map((m): Nokta => [q.p[0] + yon(m)[0] * (R + 0.1), q.p[1] + yon(m)[1] * (R + 0.1)]),
            ])
              ust.kose(x, H, z, x / 3, -z / 3, [0.4]);
            ust.uc(e0, e0 + 1, e0 + 2);
          } else {
            if (sira.length > 1) duvar(beton, sira);
            sira = [];
          }
        }
      }
      for (const kenari of [q.sol, q.sag]) {
        const G = uzaklik(kenari, q.p),
          sira: Parameters<typeof duvar>[1] = [];
        // Kenardan iceri, baska yolun basladigi yere kadar
        for (let e = G; e > 0; e -= 0.3) {
          const k: Nokta = [q.p[0] + ((kenari[0] - q.p[0]) * e) / G, q.p[1] + ((kenari[1] - q.p[1]) * e) / G];
          if (otesiYol(k, d, q.y + q.h)) break;
          sira.push({ ...kesit(q, i, k, d), u: G - e });
        }
        if (sira.length > 1) duvar(beton, sira);
      }
    }
    for (const yan of ["sol", "sag"] as const) {
      type D = (Parameters<typeof duvar>[1][number] & { /** Yol kotu: acikta yukselen duvarda. */ yol?: number })[];
      let dolu: D = [];
      const bosalt = () => {
        // Tek basina kalan kisa parca duvar degil, yolda duran bir tas olur
        if (dolu.length > 1 && dolu.at(-1)!.u - dolu[0].u > 0.8) {
          duvar(beton, dolu);
          const ac = dolu.filter((w) => w.yol !== undefined) as (D[number] & { yol: number })[];
          if (ac.length === dolu.length) {
            etekKur(etek, ac);
            if (ac.at(-1)!.u - ac[0].u > 5) boruKur(boru, ac);
          }
        }
        dolu = [];
      };
      const disa = (q: Ornek): Nokta => {
          const k = q[yan],
            L = uzaklik(k, q.p) || 1;
          return [(k[0] - q.p[0]) / L, (k[1] - q.p[1]) / L];
        },
        acik = (q: Ornek) => {
          const k = q[yan],
            d = disa(q);
          return (q.h <= -0.04 || q.h >= 0.35) && !baskada([k[0] + d[0] * 0.2, k[1] + d[1] * 0.2], q.y + q.h, y.i, 0.1);
        };
      // Duvarin basladigi ve bittigi yer iki ornek arasinda aranir: yoksa 3 metreye varan bosluk kalir
      const sira: [q: Ornek, i: number, acik: boolean][] = [];
      l.forEach((q, i) => {
        const bu = acik(q),
          o = l[i - 1];
        if (o && bu !== acik(o)) {
          let [u, v] = bu ? [0, 1] : [1, 0];
          for (let n = 0; n < 5; n++) {
            const m = (u + v) / 2;
            if (acik(araOrnek(o, q, m))) v = m;
            else u = m;
          }
          if (v > 0 && v < 1) sira.push([araOrnek(o, q, v), bu ? i : i - 1, true]);
        }
        sira.push([q, i, bu]);
      });
      // Uc kosesi egik kesilir: ucun hemen yaninda baslayan duvar uca kadar uzar
      const n = sira.length - 1;
      for (const [uc, ic] of [
        [0, 1],
        [n, n - 1],
      ])
        if (!sira[uc][2] && sira[ic][2] && Math.abs(sira[uc][0].u - sira[ic][0].u) < 1.5 && Math.abs(sira[uc][0].h) >= 0.35)
          sira[uc][2] = true;
      sira.forEach(([q, i, bu]) => {
        if (!bu) return bosalt();
        const k = q[yan],
          d = disa(q),
          o = ortuluMu(q, i, k, d),
          w: D[number] = { ...kesit(q, i, k, d), ...(q.h >= 0.35 && !o && { yol: q.y + q.h }) };
        // Ortulu bolumle acik bolum ve dolgu ile tabliye arasinda duvar basamak yapar
        const s = dolu.at(-1);
        if (s && (Math.abs(s.ust - w.ust) > 0.8 || Math.abs(s.alt - w.alt) > 0.8)) {
          dolu.push({ ...w, alt: Math.min(s.alt, w.alt), ust: Math.max(s.ust, w.ust) === s.ust && o ? s.ust : w.ust });
          bosalt();
        }
        dolu.push(w);
        // Lamba ve yon levhasi yerleri: duvarin ustunde, yol boyunca esit arayla
        const e = l[i - 1],
          no = Math.floor((q.u + y.m0) / LAMBA_ARA);
        if (w.yol !== undefined && e && q === l[i] && y.s <= 2 && y.g >= 55 && no !== Math.floor((e.u + y.m0) / LAMBA_ARA)) {
          const L = uzaklik(e.p, q.p) || 1;
          duvarUstu.push({
            q: [k[0] + (d[0] * KALIN) / 2, k[1] + (d[1] * KALIN) / 2],
            u: [(q.p[0] - e.p[0]) / L, (q.p[1] - e.p[1]) / L],
            y: w.ust,
            yol: w.yol,
            sag: yan === "sag",
            tek: y.t === 1,
            sira: no,
            g: y.g / 20,
          });
        }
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
    /** Enine `yer` noktasi, yolun yuzeyinde: kaplamanin iki kenari arazi yuzunden ayri yukseklikte olabilir. */
    const enine = (q: (typeof l)[number], yer: number): [number, number, number] => {
      const s = yer / (y.g / 10) + 0.5,
        [a, b] = [q.sol, q.sag].map((n): Nokta => {
          const L = uzaklik(n, q.p) || 1;
          return [n[0] + ((n[0] - q.p[0]) / L) * 0.32, n[1] + ((n[1] - q.p[1]) / L) * 0.32];
        }),
        x = q.sol[0] + (q.sag[0] - q.sol[0]) * s,
        z = q.sol[1] + (q.sag[1] - q.sol[1]) * s,
        [ya, yb] = [yan(q, a, arazi), yan(q, b, arazi)],
        k = uzaklik(a, [x, z]) / (uzaklik(a, b) || 1);
      return [x, q.h + ya + (yb - ya) * k, z];
    };
    // Kenar cizgisi, kesikli serit cizgisi, lastik izi
    const serit = (yer: number, en: number, kesik: boolean, boya_ = boya, boy = 4) =>
      l.forEach((q, i) => {
        for (const e of [-en / 2, en / 2]) {
          const k = enine(q, yer + e);
          boya_.kose(k[0], k[1] + YUKARI, k[2], e < 0 ? 0 : 1, (q.u + y.m0) / boy);
        }
        if (i && !(kesik && Math.floor((q.u + y.m0) / 3) % 3 === 2)) {
          const e = boya_.k.length / 3 - 4;
          boya_.uc(e, e + 1, e + 2);
          boya_.uc(e + 1, e + 3, e + 2);
        }
      });
    const yarim = y.g / 20;
    const buton = (yer: number, ara: number, kay: number, renk: ButonRengi) => {
      for (let i = 1, k = Math.ceil((y.m0 - kay) / ara); i < l.length; i++) {
        const [a, b] = [l[i - 1], l[i]];
        for (; k * ara + kay - y.m0 < b.u; k++) {
          const t = (k * ara + kay - y.m0 - a.u) / (b.u - a.u),
            [A, B] = [enine(a, yer), enine(b, yer)],
            L = Math.hypot(B[0] - A[0], B[2] - A[2]);
          if (t < 0 || L < 0.01) continue;
          const c = A.map((v, j) => v + (B[j] - v) * t);
          butonlar.push({ x: c[0], y: c[1], z: c[2], u: [(B[0] - A[0]) / L, (B[2] - A[2]) / L], egim: (B[1] - A[1]) / L, renk });
        }
      }
    };
    if (yarim > 2.4) {
      serit(-yarim + 0.35, 0.13, false);
      serit(yarim - 0.35, 0.13, false);
      const n = Math.max(1, Math.min(y.n || (y.t ? 1 : 2), Math.floor(yarim / 1.4)));
      for (let i = 1; i < n; i++) serit(-yarim + 0.35 + ((yarim * 2 - 0.7) * i) / n, 0.13, y.t === 1 || i !== n / 2);
      if (y.s <= 2) {
        for (let i = 1; i < n; i++)
          if (y.t === 1 || i !== n / 2) buton(-yarim + 0.35 + ((yarim * 2 - 0.7) * i) / n, y.s ? 9 : 18, 7.5, "beyaz");
        buton(yarim - 0.56, 15, 5.25, "kirmizi");
        buton(0.56 - yarim, 15, 5.25, y.t ? "sari" : "kirmizi");
      }
      const en = (yarim * 2 - 0.7) / n;
      for (let i = 0; i < n; i++) serit(-yarim + 0.35 + en * (i + 0.5), Math.min(3, en), false, iz, 6);
    }
  }
  koy(ust.geo("kenar"), m.asfalt, { kotlu: true });
  if (beton.s.length) {
    koy(beton.geo(), m.beton, { kotlu: true }).castShadow = true;
    carp(beton, 0);
  }
  if (etek.s.length) koy(etek.geo(), m.beton, { kotlu: true });
  if (boru.s.length) koy(boru.geo(), m.metal, { kotlu: true });
  if (iz.s.length) koy(iz.geo(), m.iz, { boya: true }, 1);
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
