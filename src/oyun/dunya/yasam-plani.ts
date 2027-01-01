// Sokak yasaminin yeri: simit arabasi, cay ocagi, kedi, kopek, guvercin, bayrak, pazar, elektrik telleri. Yalniz hesap; iscide calisir.
import type { Koridor } from "./koridor";
import { noktalar } from "../../ortak/bicim";
import { alan, icinde, ortalama, sabitRastgele, uzaklik, type Nokta } from "../../ortak/geo";
import type { Engel, EsyaPlani } from "./esya";
import { balkonZari, CAMASIR, type BinaPlani } from "./plan";
import { boy, ornekle } from "./serit";
import type { AdliParca } from "./yol";

export const YASAM_MODELLERI = [
  "kedi_dur",
  "kedi_otur",
  "kedi_yat",
  "kopek_dur",
  "kopek_otur",
  "kopek_yat",
  "simit_arabasi",
  "tezgah_meyve",
  "tezgah_sebze",
  "tezgah_giysi",
  "semaver",
  "elektrik",
  "gonder",
] as const;
export type YasamModeli = (typeof YASAM_MODELLERI)[number];
/** Duran insanlar: oturan ikisi, cay icen, satici ikisi, alisveriste ikisi. */
export const POZLAR = ["otur1", "otur2", "cay", "satici1", "satici2", "bakan1", "bakan2"] as const;
export type Poz = (typeof POZLAR)[number];
export interface YasamPlani {
  /** x, z, yon, ton (0..1) dorderli. */ nesne: Partial<Record<YasamModeli, number[]>>;
  /** x, z, yon, ton. */ kisi: Partial<Record<Poz, number[]>>;
  /** x, z, sayi. */ suru: number[];
  /** x, y, z, yon, olcek; y yerden degil mutlak. */ bayrak: number[];
  /** Tel parcalari: iki ucun x, y, z'si. */ tel: number[];
  /** Pazarin kendi ampulleri: x, z. */ isik: number[];
  engeller: Engel[];
}

const ONCE = new WeakMap<Nokta[], boolean>();
/** Haftalik pazarin kuruldugu otoparklar. */
export function pazarMi(p: Nokta[]): boolean {
  let v = ONCE.get(p);
  if (v === undefined) {
    const a = Math.abs(alan(p)),
      o = ortalama(p);
    ONCE.set(p, (v = a > 1000 && a < 6500 && sabitRastgele(Math.round(o[0]) * 13 + Math.round(o[1]), 77) < 0.16));
  }
  return v;
}
export interface YasamGirdisi {
  parca: AdliParca;
  binalar: BinaPlani[];
  esya: EsyaPlani;
  otopark: Nokta[][];
  /** Tas doseli meydanlar. */ meydan: Nokta[][];
  burada(q: Nokta): boolean;
  asfaltta(x: number, z: number): boolean;
  /** Araziye goreli. */ kot(x: number, z: number): number;
  yukseklik(x: number, z: number): number;
  icerde(q: Nokta): boolean;
  arac?: Koridor;
}

export function yasamPlani(g: YasamGirdisi): YasamPlani {
  const s: YasamPlani = { nesne: {}, kisi: {}, suru: [], bayrak: [], tel: [], isik: [], engeller: [] },
    { parca, kot, icerde, asfaltta } = g,
    tut: Nokta[] = [],
    engel = [...g.esya.engeller];
  const koy = (ad: YasamModeli, q: Nokta, a: number, r = 0) => {
      (s.nesne[ad] ??= []).push(+q[0].toFixed(2), +q[1].toFixed(2), +a.toFixed(3), +r.toFixed(3));
    },
    kisi = (ad: Poz, q: Nokta, a: number, r = 0) => {
      (s.kisi[ad] ??= []).push(+q[0].toFixed(2), +q[1].toFixed(2), +a.toFixed(3), +r.toFixed(3));
    };
  const cevre = (q: Nokta, u: number): Nokta[] => [
      q,
      ...[0, 1, 2, 3, 4, 5].map((i): Nokta => [q[0] + u * Math.cos(i * 1.047), q[1] + u * Math.sin(i * 1.047)]),
    ],
    kaldirim = (q: Nokta, u: number) => cevre(q, u).every((k) => !icerde(k) && !asfaltta(k[0], k[1]) && kot(k[0], k[1]) > 0.1),
    bos = (q: Nokta, u: number) =>
      !g.arac?.(q[0], q[1], Math.min(u, 0.6)) &&
      !tut.some((k) => uzaklik(k, q) < u) &&
      !engel.some((e) => Math.hypot(e.x - q[0], e.z - q[1]) < e.r + u * 0.75);
  const dik = (q: Nokta, r: number, h: number) => {
      tut.push(q);
      const e = { x: q[0], z: q[1], r, h };
      engel.push(e);
      s.engeller.push(e);
    },
    yerel = (q: Nokta, a: number, x: number, z: number): Nokta => [
      q[0] + x * Math.cos(a) + z * Math.sin(a),
      q[1] - x * Math.sin(a) + z * Math.cos(a),
    ];
  const yollar = parca.y
    .filter((y) => y.s <= 4 && !y.y && !y.k)
    .map((y) => {
      const l = noktalar(y.p);
      return { y, l, L: boy(l) };
    });
  // Kaldirimda, yola bakan bir yer
  const kenar = (l: Nokta[], a: number, o: number): { q: Nokta; a: number } | undefined => {
    const p = ornekle(l, a, a, 1)[0];
    if (!p) return;
    const yn = Math.sign(o);
    return { q: [p.p[0] - p.y[1] * o, p.p[1] + p.y[0] * o], a: Math.atan2(p.y[1] * yn, -p.y[0] * yn) };
  };

  // Simit arabasi: durak yakininda ve islek caddelerde; satici kaldirimin ic yaninda
  const simitler: Nokta[] = [],
    simit = (l: Nokta[], a: number, o: number, r: number) => {
      const k = kenar(l, a, o);
      if (!k || !g.burada(k.q) || !kaldirim(k.q, 0.75) || !bos(k.q, 1.7) || simitler.some((q) => uzaklik(q, k.q) < 140))
        return false;
      const v = yerel(k.q, k.a, 0.1, -0.78);
      if (icerde(v) || asfaltta(...v)) return false;
      koy("simit_arabasi", k.q, k.a);
      kisi(r < 0.6 ? "satici1" : "satici2", v, k.a, r);
      dik(k.q, 0.75, 1.6);
      simitler.push(k.q);
      if (r < 0.8) s.suru.push(...yerel(k.q, k.a, 3.4, 0.1).map((x) => +x.toFixed(2)), 7 + Math.floor(r * 8));
      return true;
    };
  for (const n of parca.n)
    if (n.t === "durak") {
      const q: Nokta = [n.p[0] / 10, n.p[1] / 10],
        r = sabitRastgele(Math.round(q[0] * 3 + q[1]), 120);
      if (r > 0.6) continue;
      let en: { d: number; i: number; a: number; yn: number } | undefined;
      yollar.forEach(({ l, L }, i) => {
        for (let a = 2; a < L; a += 3) {
          const p = ornekle(l, a, a, 1)[0];
          if (!p) continue;
          const d = uzaklik(p.p, q);
          if (!en || d < en.d) en = { d, i, a, yn: Math.sign(-(q[0] - p.p[0]) * p.y[1] + (q[1] - p.p[1]) * p.y[0]) || 1 };
        }
      });
      if (en && en.d < 18)
        for (const u of [7, -7, 10, -10, 14])
          if (simit(yollar[en.i].l, en.a + u, (yollar[en.i].y.g / 20 + 1.5) * en.yn, r)) break;
    }
  for (const { y, l, L } of yollar)
    if (y.s <= 3 && L > 30 && sabitRastgele(y.i, 121) < 0.3)
      for (const u of [0.35, 0.5, 0.65])
        if (simit(l, L * u, (y.g / 20 + 1.5) * (y.i % 2 ? 1 : -1), sabitRastgele(y.i, 122))) break;

  // Cay ocagi: dukkan onundeki masalarda oturanlar, kapida semaver
  g.esya.masa.forEach(([x, z, a], i) => {
    const r = (t: number) => sabitRastgele(Math.round(x * 10) * 31 + Math.round(z * 10), 130 + t);
    if (i % 2 === 0) {
      for (const u of [1.35, -1.35]) {
        const v = yerel([x, z], a, u * 1.15, -0.25);
        if (r(0) < 0.8 && kaldirim(v, 0.4) && bos(v, 1)) {
          koy("semaver", v, a);
          dik(v, 0.45, 0.8);
          break;
        }
      }
    }
    (
      [
        [-0.62, 0.05, 1],
        [0.62, -0.08, -1],
      ] as const
    ).forEach(([u, v, yn], j) => {
      if (r(1 + j) < 0.68)
        kisi(
          r(3 + j) < 0.38 ? "cay" : r(3 + j) < 0.7 ? "otur1" : "otur2",
          yerel([x, z], a, u, v),
          a + (yn * Math.PI) / 2,
          r(5 + j),
        );
    });
  });

  // Kediler: cop konteyneri, dukkan onu, duvar dibi
  const kedi = (q: Nokta, r: number, t: number) => {
    if (!g.burada(q) || icerde(q) || asfaltta(...q) || kot(...q) < 0.02 || !bos(q, 0.35)) return;
    koy((["kedi_otur", "kedi_yat", "kedi_dur"] as const)[Math.floor(r * 2.99)], q, r * 40, t);
    dik(q, 0.13, 0.3);
  };
  for (const [x, z, a] of g.esya.konteyner) {
    const r = (t: number) => sabitRastgele(Math.round(x * 7 + z * 3), 140 + t);
    if (r(0) < 0.75) kedi(yerel([x, z], a, 1.15, 0.2 - r(1) * 0.5), r(2), r(3));
    if (r(4) < 0.4) kedi(yerel([x, z], a, -1.2, r(5) * 0.5 - 0.3), r(6), r(7));
  }
  for (const b of g.binalar) {
    const r = (t: number) => sabitRastgele(b.i, 150 + t);
    if (b.taban || r(0) > (b.dukkan ? 0.35 : 0.2)) continue;
    const c = b.cepheler.find((q) => q.tur === "sokak") ?? b.cepheler[0];
    if (!c || c.L < 4) continue;
    const x = 1 + r(1) * (c.L - 2),
      o = 0.45 - c.iceri;
    kedi([c.a[0] + c.u[0] * x + c.d[0] * o, c.a[1] + c.u[1] * x + c.d[1] * o], r(2), r(3));
  }
  // Kopekler: genis kaldirimda ya da cimde yatar
  for (const { y, l, L } of yollar)
    if (L > 40) {
      const r = (t: number) => sabitRastgele(y.i * 3 + Math.round(y.m0), 160 + t);
      if (r(0) > 0.13) continue;
      const k = kenar(l, L * (0.2 + 0.6 * r(1)), (y.g / 20 + 1.9) * (r(2) < 0.5 ? 1 : -1));
      if (k && g.burada(k.q) && kaldirim(k.q, 0.6) && bos(k.q, 0.9)) {
        koy(r(3) < 0.6 ? "kopek_yat" : r(3) < 0.82 ? "kopek_otur" : "kopek_dur", k.q, r(4) * 6.28, r(5));
        dik(k.q, 0.3, 0.5);
      }
    }

  for (const m of g.meydan) {
    const o = ortalama(m);
    if (!g.burada(o)) continue;
    const k = [5, 6.5, 8]
      .flatMap((u) => [0, 1, 2, 3, 4, 5].map((i): Nokta => [o[0] + u * Math.cos(i * 1.047), o[1] + u * Math.sin(i * 1.047)]))
      .find((q) => icinde(q, m) && kaldirim(q, 1) && bos(q, 1.2));
    if (k) {
      koy("gonder", k, 0);
      s.bayrak.push(+k[0].toFixed(2), +(g.yukseklik(...k) + 6.55).toFixed(2), +k[1].toFixed(2), 0.6, 1.5);
      dik(k, 0.12, 7);
    }
  }
  // Okul, belediye gibi kamu yapilarinda gonder; bazi balkonlarda bayrak
  for (const b of g.binalar) {
    const r = (t: number) => sabitRastgele(b.i, 170 + t);
    if (b.tur === "kamu" && !b.taban && Math.abs(alan(b.ust)) > 120) {
      const c = [...b.cepheler].sort((p, q) => Number(q.tur === "sokak") - Number(p.tur === "sokak") || q.L - p.L);
      let tamam = false;
      for (const q of c)
        for (const o of [4, 6, 2.6]) {
          const k: Nokta = [q.a[0] + q.u[0] * q.L * 0.5 + q.d[0] * o, q.a[1] + q.u[1] * q.L * 0.5 + q.d[1] * o];
          if (tamam || !cevre(k, 1.1).every((v) => !icerde(v) && !asfaltta(...v)) || !bos(k, 1.4)) continue;
          tamam = true;
          koy("gonder", k, 0);
          s.bayrak.push(+k[0].toFixed(2), +(g.yukseklik(...k) + 6.55).toFixed(2), +k[1].toFixed(2), 0.6, 1.5);
          dik(k, 0.12, 7);
        }
    } else if (b.tur === "konut" && b.kat > 1 && r(0) < 0.11) {
      const l = b.cepheler.flatMap((c, ci) =>
          c.tur === "bitisik"
            ? []
            : c.balkonlar
                .filter((q) => q.t !== "kapali" && q.t !== "camli" && balkonZari(b.i, ci, q, 1) >= CAMASIR && q.x1 - q.x0 > 1.9)
                .map((q) => ({ c, q })),
        ),
        k = l[Math.floor(r(1) * l.length)];
      if (k) {
        const { c, q } = k,
          x = (q.x0 + q.x1) / 2,
          o = q.der + 0.07;
        s.bayrak.push(
          +(c.a[0] + c.u[0] * x + c.d[0] * o).toFixed(2),
          +(b.kot0 + q.y + 0.42).toFixed(2),
          +(c.a[1] + c.u[1] * x + c.d[1] * o).toFixed(2),
          +Math.atan2(c.d[0], c.d[1]).toFixed(3),
          -1,
        );
      }
    }
  }

  // Mahalle arasinda elektrik telleri aydinlatma direklerinden gecer
  const alcak = new Map<string, boolean>();
  for (const b of g.binalar)
    if (b.tur === "konut" && b.kat <= 7)
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) alcak.set(`${Math.floor(b.orta[0] / 25) + i},${Math.floor(b.orta[1] / 25) + j}`, true);
  for (const sira of g.esya.hat) {
    const l = sira.map((i) => g.esya.direk[i]);
    const var_ = l.map(([x, z]) => !!alcak.get(`${Math.floor(x / 25)},${Math.floor(z / 25)}`));
    l.forEach(([x, z, a], i) => {
      const ust = (var_[i] && var_[i + 1]) || (var_[i] && var_[i - 1]);
      if (ust) koy("elektrik", [x, z], a);
      if (!var_[i] || !var_[i + 1]) return;
      const [X, Z, A] = l[i + 1],
        y0 = g.yukseklik(x, z),
        y1 = g.yukseklik(X, Z),
        u = Math.hypot(X - x, Z - z);
      if (u > 48) return;
      for (const [o, h] of [
        [-0.68, 7.52],
        [0, 7.52],
        [0.68, 7.52],
        [-0.48, 6.92],
        [0.48, 6.92],
      ]) {
        const p = yerel([x, z], a, o, 0),
          q = yerel([X, Z], A, Math.cos(A - a) < 0 ? -o : o, 0),
          N = 7,
          sark = 0.35 + u * 0.012;
        let on = [p[0], y0 + h, p[1]];
        for (let t = 1; t <= N; t++) {
          const f = t / N,
            yeni = [p[0] + (q[0] - p[0]) * f, y0 + h + (y1 - y0) * f - 4 * sark * f * (1 - f), p[1] + (q[1] - p[1]) * f];
          s.tel.push(...on.map((v) => +v.toFixed(2)), ...yeni.map((v) => +v.toFixed(2)));
          on = yeni;
        }
      }
    });
  }

  // Pazar: sirt sirta tezgah sokaklari
  for (const p of g.otopark)
    if (pazarMi(p)) {
      let en = 0,
        u: Nokta = [1, 0];
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length],
          m = uzaklik(a, b);
        if (m > en) {
          en = m;
          u = [(b[0] - a[0]) / m, (b[1] - a[1]) / m];
        }
      });
      const n: Nokta = [-u[1], u[0]],
        U = p.map((q) => q[0] * u[0] + q[1] * u[1]),
        V = p.map((q) => q[0] * n[0] + q[1] * n[1]),
        u0 = Math.min(...U),
        u1 = Math.max(...U),
        v0 = Math.min(...V),
        v1 = Math.max(...V);
      for (let m = 0; v0 + 2.2 + m * 8.8 < v1; m++)
        for (const [d, bak] of [
          [2.4, -1],
          [5.1, 1],
        ] as const)
          for (let a = u0 + 2.4, i = 0; a < u1 - 2; a += 2.95, i++) {
            const v = v0 + d + m * 8.8,
              q: Nokta = [u[0] * a + n[0] * v, u[1] * a + n[1] * v];
            if (!g.burada(q)) continue;
            const r = (t: number) => sabitRastgele(Math.round(q[0] * 10) * 17 + Math.round(q[1] * 10), 180 + t),
              yon = Math.atan2(n[0] * bak, n[1] * bak);
            if (
              r(0) > 0.9 ||
              ![
                [1.35, 1.5],
                [-1.35, 1.5],
                [1.35, -1.2],
                [-1.35, -1.2],
                [0, 0],
              ].every(([x, z]) => {
                const k = yerel(q, yon, x, z);
                return icinde(k, p) && !icerde(k);
              }) ||
              engel.some((e) => Math.hypot(e.x - q[0], e.z - q[1]) < e.r + 1.6 && !s.engeller.includes(e))
            )
              continue;
            koy(r(1) < 0.4 ? "tezgah_meyve" : r(1) < 0.78 ? "tezgah_sebze" : "tezgah_giysi", q, yon);
            for (const x of [-0.62, 0.62]) {
              const k = yerel(q, yon, x, 0.28);
              s.engeller.push({ x: k[0], z: k[1], r: 0.62, h: 0.8 });
            }
            if (i % 9 === 4) {
              const k = yerel(q, yon, 0, 1.6);
              s.isik.push(+k[0].toFixed(1), +k[1].toFixed(1));
            }
            if (r(2) < 0.85) kisi(r(3) < 0.55 ? "satici1" : "satici2", yerel(q, yon, (r(4) - 0.5) * 1.2, -0.72), yon, r(5));
            if (r(6) < 0.6)
              kisi(
                r(7) < 0.5 ? "bakan1" : "bakan2",
                yerel(q, yon, (r(8) - 0.5) * 1.6, 1.42 + r(9) * 0.2),
                yon + Math.PI + (r(10) - 0.5) * 0.7,
                r(11),
              );
          }
      const o = ortalama(p);
      if (g.burada(o) && icinde(o, p)) s.suru.push(+o[0].toFixed(2), +o[1].toFixed(2), 14);
    }
  // Cami avlusu ve yesil alanlarda guvercin
  for (const b of g.binalar)
    if (b.tur === "cami" && Math.abs(alan(b.ust)) > 90)
      for (const c of b.cepheler) {
        const k: Nokta = [c.a[0] + c.u[0] * c.L * 0.5 + c.d[0] * 5, c.a[1] + c.u[1] * c.L * 0.5 + c.d[1] * 5];
        if (cevre(k, 2.2).every((v) => !icerde(v) && !asfaltta(...v)) && bos(k, 2)) {
          s.suru.push(+k[0].toFixed(2), +k[1].toFixed(2), 16);
          break;
        }
      }
  return s;
}
