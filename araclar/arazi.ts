// Yukseklik alani: uydu yukseltisini yol agina uydurur. Yol boyuna egim sinirinda, enine duz; kopruler araziden bagimsiz duz gecer.
import { readFileSync } from "node:fs";
import { ARALIK, araziYaz, KENAR } from "../src/ortak/arazi";
import { KALDIRIM } from "../src/ortak/zemin";
import { PARCA, type KabaArazi } from "../src/ortak/bicim";
import { BOYLAM0, ENLEM0, icinde, KX, KZ, SINIR, uzaklik, type Nokta } from "../src/ortak/geo";
import { ACIKLIK, caprazlar, SURULEBILIR, type Yol } from "./yollar";

export type Yukselti = (x: number, z: number) => number;
export interface Duz {
  p: Nokta[];
  /** Gol alcak kiyiya iner, dere vadiyle alcalir; oteki duzlukler ortalamaya. */
  su?: boolean;
  /** Elle verilen egik duzlem. */ duzlem?: Duzlem;
}
/** x0, z0, oradaki kot ve iki yondeki egim. */
export type Duzlem = [x: number, z: number, kot: number, dx: number, dz: number];
export interface AraziSonucu {
  yollar: Yol[];
  alan: Yukselti;
}
interface Girdi {
  dem: Yukselti;
  raylar: Nokta[][];
  duzler: Duz[];
  /** Agir iki adimin sonucunu saklar: girdisi ayni kalinca yeniden hesaplanmaz. */ bellek?: Bellek;
}
export type Bellek = (ad: string, hesapla: () => Float64Array) => Float64Array;
/** Uydu yukseltisi, metre; hucreler arasinda kubik. */
export function demOku(dosya = "veri/arazi.json"): Yukselti {
  const d = JSON.parse(readFileSync(dosya, "utf8")) as {
    boylam0: number;
    enlem0: number;
    adimB: number;
    adimE: number;
    en: number;
    boy: number;
    h: number[];
  };
  const k = (a: number, b: number, c: number, e: number, t: number) =>
      b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - e + t * (3 * (b - c) + e - a))),
    al = (i: number, j: number) => d.h[Math.max(0, Math.min(d.boy - 1, j)) * d.en + Math.max(0, Math.min(d.en - 1, i))] / 10;
  return (x, z) => {
    const u = (x / KX + BOYLAM0 - d.boylam0) / d.adimB,
      v = (d.enlem0 - ENLEM0 + z / KZ) / d.adimE,
      i = Math.floor(u),
      j = Math.floor(v),
      s = [-1, 0, 1, 2].map((e) => k(al(i - 1, j + e), al(i, j + e), al(i + 1, j + e), al(i + 2, j + e), u - i));
    return k(s[0], s[1], s[2], s[3], v - j);
  };
}

const SIK = 6,
  OMUZ = 1.5,
  /** Kaldirim da yolun kotunda gider; yamac kaldirimin arkasindan baslar. */
  kenarPayi = (y: Yol) => Math.max(OMUZ, (KALDIRIM[y.sinif] ?? 0) + 0.4),
  GECIS = 12,
  /** Kiyisi bundan cok alcalan su gol degil deredir. */ DERE = 5;
/** Yol kenarindaki topragin en dik hali (metre basina). */
const SEV = 0.55;
const sinir = (sinif: number) => (sinif < 0 ? 0.025 : sinif <= 1 ? 0.08 : sinif <= 3 ? 0.12 : 0.2);

/** Yolun araya sik noktalar konmus hali; ara noktalarin kimligi eksi. */
function siklastir(y: Yol, adim: number, no: { n: number }): Yol {
  const dugum: number[] = [],
    p: Nokta[] = [],
    h: number[] = [];
  y.p.forEach((b, i) => {
    if (i) {
      const a = y.p[i - 1],
        n = Math.ceil(uzaklik(a, b) / adim);
      for (let j = 1; j < n; j++) {
        const t = j / n;
        dugum.push(no.n--);
        p.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        h.push(y.y[i - 1] + (y.y[i] - y.y[i - 1]) * t);
      }
    }
    dugum.push(y.dugum[i]);
    p.push(b);
    h.push(y.y[i]);
  });
  return { ...y, dugum, p, y: h };
}

export function araziKur(yollar: Yol[], { dem, raylar, duzler, bellek = (_, f) => f() }: Girdi): AraziSonucu {
  const no = { n: -1e9 },
    ray: Yol[] = raylar.map((p, i) => ({
      kimlik: -i - 1,
      sinif: -1,
      g: 4,
      kot: 0,
      tekYon: false,
      serit: 1,
      ad: "",
      dugum: p.map(() => no.n--),
      p,
      y: p.map(() => 0),
    })),
    kotlu = (y: Yol) => y.sinif <= SURULEBILIR && y.y.some((h) => Math.abs(h) > 0.001),
    // Kotlu yollar 4 m'de bir nokta tasir: tabliye, altindaki arazi oynasa da duz kalsin
    sonuc = yollar.map((y) => (kotlu(y) ? siklastir(y, 4, no) : y)),
    sik = [...sonuc.filter((y) => y.sinif <= SURULEBILIR), ...ray].map((y) => siklastir(y, SIK, no));

  // Duzlukler: su kiyinin en alcagina, buyuk yapi ve meydan ortalamaya
  const duz = duzler.map(({ p, su, duzlem: e }) => {
    if (e) return { p, su, k: kutu(p), h: (x: number, z: number) => e[2] + (x - e[0]) * e[3] + (z - e[1]) * e[4] };
    const kiyi = p.map((q) => dem(q[0], q[1])),
      en = Math.min(...kiyi),
      // Uydu verisi kiyida tek tuk cukur gosterir: gol, kiyinin alttan ucte birine oturur
      gol = [...kiyi].sort((a, b) => a - b)[Math.floor(kiyi.length * 0.3)],
      ort = kiyi.reduce((a, b) => a + b, 0) / kiyi.length,
      h = su ? gol : ort;
    if (!su || Math.max(...kiyi) - en < DERE) return { p, su, k: kutu(p), h: () => h };
    // Dere: enine duz, boyuna cevresindeki kiyilarin agirlikli ortalamasi
    const yerel = (x: number, z: number) => {
      let W = 0,
        T = 0;
      p.forEach((q, i) => {
        const w = Math.exp(-((q[0] - x) ** 2 + (q[1] - z) ** 2) / 1600) + 1e-9;
        W += w;
        T += w * kiyi[i];
      });
      return T / W - 0.5;
    };
    return { p, su, k: kutu(p), h: yerel };
  });

  // 1. Boyuna kesit: dugum -> mutlak kot
  interface D {
    x: number;
    hedef: number;
    y: number;
  }
  const d = new Map<number, D>(),
    ayrit: { a: D; b: D; e: number }[] = [];
  for (const y of sik)
    y.dugum.forEach((n, i) => {
      if (!d.has(n)) {
        const h = dem(y.p[i][0], y.p[i][1]) + y.y[i];
        d.set(n, { x: h, hedef: h, y: y.y[i] });
      }
      if (i) {
        const L = uzaklik(y.p[i - 1], y.p[i]);
        ayrit.push({ a: d.get(y.dugum[i - 1])!, b: d.get(n)!, e: Math.max(L, 0.3) * sinir(y.sinif) });
      }
    });
  // Farkli katli kesismeler: iki yolun kesisme yerindeki uclari
  const bag = caprazlar(yollar)
    .filter((c) => c.fark > 1.5)
    .flatMap((c) => {
      type Yer = { p: D; q: D; t: number; yon: Nokta; g: number };
      const yer = (kimlik: number, k: Nokta) => {
        let e = Infinity,
          s: Yer | undefined;
        for (const y of sik)
          if (y.kimlik === kimlik)
            for (let i = 1; i < y.p.length; i++) {
              const [a, b] = [y.p[i - 1], y.p[i]],
                [m, t] = izUzakligi(k, a, b),
                L = uzaklik(a, b) || 1;
              if (m < e) {
                e = m;
                s = { p: d.get(y.dugum[i - 1])!, q: d.get(y.dugum[i])!, t, yon: [(b[0] - a[0]) / L, (b[1] - a[1]) / L], g: y.g };
              }
            }
        return s!;
      };
      const A = yer(c.a, c.p),
        B = yer(c.b, c.p),
        rel = ({ p, q, t }: Yer) => p.y + (q.y - p.y) * t,
        [ust, alt, U, V] = rel(A) > rel(B) ? [c.a, c.b, A, B] : [c.b, c.a, B, A],
        // Alttaki yol tabliyenin iki kenarinda da sigmali, yalniz eksende degil
        r = (U.g / 2 + 0.6) / Math.max(0.5, Math.abs(U.yon[0] * V.yon[1] - U.yon[1] * V.yon[0]));
      return [-r, 0, r].map((o): [[D, D, number], [D, D, number]] => {
        const k: Nokta = [c.p[0] + V.yon[0] * o, c.p[1] + V.yon[1] * o],
          [x, z] = [yer(ust, k), yer(alt, k)];
        return [
          [x.p, x.q, x.t],
          [z.p, z.q, z.t],
        ];
      });
    });
  // Yan yana ayni kattaki paralel yollar (bolunmus cadde, katilma kolu) ayni kotta gider: aralarinda basamak olmaz.
  // Aralari acildikca kot farki, aradaki sevin tasiyacagi kadar olabilir (pay)
  const esler: { n: D; a: D; b: D; t: number; pay: number; biner: boolean }[] = [],
    yanlar = new Map<string, { y: Yol; i: number }[]>(),
    Y = 20;
  for (const y of sik)
    if (y.sinif >= 0)
      for (let i = 1; i < y.p.length; i++) {
        const k = `${Math.floor(y.p[i][0] / Y)},${Math.floor(y.p[i][1] / Y)}`,
          l = yanlar.get(k);
        if (l) l.push({ y, i });
        else yanlar.set(k, [{ y, i }]);
      }
  for (const y of sik)
    if (y.sinif >= 0)
      y.p.forEach((q, j) => {
        const u = Math.floor(q[0] / Y),
          v = Math.floor(q[1] / Y),
          [p0, p1] = [y.p[Math.max(0, j - 1)], y.p[Math.min(y.p.length - 1, j + 1)]],
          en = new Map<number, { m: number; a: D; b: D; t: number; pay: number; biner: boolean }>();
        for (let du = -1; du <= 1; du++)
          for (let dv = -1; dv <= 1; dv++)
            for (const { y: o, i } of yanlar.get(`${u + du},${v + dv}`) ?? []) {
              if (o === y) continue;
              const [m, t] = izUzakligi(q, o.p[i - 1], o.p[i]);
              const bosluk = m - (y.g + o.g) / 2;
              if (bosluk > 7 || m >= (en.get(o.kimlik)?.m ?? Infinity)) continue;
              const [ax, az, bx, bz] = [p1[0] - p0[0], p1[1] - p0[1], o.p[i][0] - o.p[i - 1][0], o.p[i][1] - o.p[i - 1][1]],
                a = d.get(o.dugum[i - 1])!,
                b = d.get(o.dugum[i])!;
              // Acili yol ancak otekinin asfaltina giriyorsa eslenir
              if (m > o.g / 2 && Math.abs(ax * bx + az * bz) < 0.85 * Math.hypot(ax, az) * Math.hypot(bx, bz)) continue;
              if (Math.abs(a.y + (b.y - a.y) * t - y.y[j]) > 1.2) continue;
              en.set(o.kimlik, { m, a, b, t, pay: Math.max(0, bosluk - 1) * SEV, biner: bosluk < 0 });
            }
        for (const { a, b, t, pay, biner } of en.values()) esler.push({ n: d.get(y.dugum[j])!, a, b, t, pay, biner });
      });
  const esle = () => {
    for (const { n, a, b, t, pay, biner } of esler) {
      // Ust uste binen kollarin yuzeyi, yalniz komsu olanlarin zemini esitlenir
      const fark = n.x - a.x * (1 - t) - b.x * t - (biner ? 0 : n.y - a.y * (1 - t) - b.y * t);
      if (Math.abs(fark) <= pay) continue;
      const f = (fark - Math.sign(fark) * pay) / (1 + (1 - t) ** 2 + t * t);
      n.x -= f;
      a.x += f * (1 - t);
      b.x += f * t;
    }
  };
  /** Duzeltmeyi yol boyunca yayar: kirik yerine yumusak gecis. */
  const yay = (k: number) => {
    for (const { a, b } of ayrit) {
      const f = (b.x - b.hedef - (a.x - a.hedef)) * k;
      a.x += f;
      b.x -= f;
    }
  };
  // Tabliye ve rampada dusey kurba: yerden yuksek ara noktada egim birden degismez (alt gecit derinligini korur)
  const komsu = new Map<D, { q: D; L: number; d: Nokta }[]>();
  for (const y of sik)
    for (let i = 1; i < y.p.length; i++) {
      const [a, b] = [d.get(y.dugum[i - 1])!, d.get(y.dugum[i])!],
        L = Math.max(uzaklik(y.p[i - 1], y.p[i]), 0.3),
        yon: Nokta = [(y.p[i][0] - y.p[i - 1][0]) / L, (y.p[i][1] - y.p[i - 1][1]) / L];
      for (const [n, q, s] of [
        [a, b, 1],
        [b, a, -1],
      ] as const)
        if (n.y > 0.3) (komsu.get(n) ?? komsu.set(n, []).get(n)!).push({ q, L, d: [yon[0] * s, yon[1] * s] });
    }
  // Catallanan dugumde duz devam eden iki kol yumusatilir
  const kurba = [...komsu].flatMap(([n, l]) => {
      let en = -0.9,
        s: [(typeof l)[0], (typeof l)[0]] | undefined;
      for (let i = 1; i < l.length; i++)
        for (let j = 0; j < i; j++) {
          const c = l[i].d[0] * l[j].d[0] + l[i].d[1] * l[j].d[1];
          if (l.length === 2 || c < en) {
            en = c;
            s = [l[j], l[i]];
          }
        }
      return s ? [[n, s] as const] : [];
    }),
    kurbala = (k: number) => {
      for (const [n, [a, b]] of kurba) n.x += ((a.q.x * b.L + b.q.x * a.L) / (a.L + b.L) - n.x) * k;
    };
  const egimle = () => {
      let en = 0;
      for (const { a, b, e } of ayrit) {
        const f = b.x - a.x,
          t = Math.abs(f) - e;
        if (t <= 0) continue;
        en = Math.max(en, t / e);
        const k = (Math.sign(f) * t) / 2;
        a.x += k;
        b.x -= k;
      }
      return en;
    },
    acikla = () => {
      for (const [[a, b, t], [c, e, s]] of bag) {
        const f = ACIKLIK + 0.25 - (a.x + (b.x - a.x) * t - (c.x + (e.x - c.x) * s));
        if (f <= 0) continue;
        for (const q of [a, b]) q.x += f / 2;
        for (const q of [c, e]) q.x -= f / 2;
      }
    };
  const coz = () => {
    for (let tur = 0; tur < 60; tur++) {
      for (let i = 0; i < 40; i++) egimle();
      esle();
      acikla();
      for (let i = 0; i < 6; i++) {
        esle();
        yay(0.2);
      }
    }
    // Esleme, egim ve aciklik birlikte oturur; sonunda yalniz egim ile aciklik kalir
    for (let i = 0; i < 2500; i++) {
      esle();
      if (i < 1800) yay(0.05);
      if (i > 1000) {
        kurbala(i < 2100 ? 0.3 : 0.06);
        esle();
      }
      egimle();
      if (i % 5 === 0) acikla();
    }
    for (let i = 0; i < 1500 && egimle() > 0.01; i++) if (i % 10 === 0) acikla();
    acikla();
    return Float64Array.from([...d.values()].map((n) => n.x));
  };
  const cozum = bellek("dugum", coz);
  [...d.values()].forEach((n, i) => (n.x = cozum[i]));

  // 2. Alan: yolun yakininda kesit, uzaginda uydu yukseltisi
  const H = 20,
    iz = new Map<string, { no: number; a: Nokta; b: Nokta; ha: number; hb: number; g: number }[]>();
  for (const y of sik) {
    if (y.kot < 0) continue;
    for (let i = 1; i < y.p.length; i++) {
      const a = y.p[i - 1],
        b = y.p[i],
        A = d.get(y.dugum[i - 1])!,
        B = d.get(y.dugum[i])!,
        g = y.g / 2 + kenarPayi(y),
        s = { no: y.kimlik, a, b, ha: A.x - A.y, hb: B.x - B.y, g },
        r = g + GECIS;
      // Yerden kopmus tabliye araziyi cekmez
      if (Math.abs(A.y) > 3 && Math.abs(B.y) > 3) continue;
      for (let u = Math.floor((Math.min(a[0], b[0]) - r) / H); u <= Math.floor((Math.max(a[0], b[0]) + r) / H); u++)
        for (let v = Math.floor((Math.min(a[1], b[1]) - r) / H); v <= Math.floor((Math.max(a[1], b[1]) + r) / H); v++) {
          const k = `${u},${v}`,
            l = iz.get(k);
          if (l) l.push(s);
          else iz.set(k, [s]);
        }
    }
  }
  const ham: Yukselti = (x, z) => {
    let W = 0,
      T = 0,
      en = 0;
    // Ust uste gelen cekirdeklerde eksene yakin olan agir basar: yan yana iki yol da enine duz kalir
    const kat = (w: number, h: number, ic = 1) => {
      const k = (w / (1 - w + 0.0005)) * ic;
      W += k;
      T += k * h;
      en = Math.max(en, w);
    };
    // Her yolun yalniz en yakin parcasi: ayni yolun ardisik parcalari egimi basamaklamasin
    const yakin = new Map<number, [uzaklik: number, h: number, g: number]>();
    for (const s of iz.get(`${Math.floor(x / H)},${Math.floor(z / H)}`) ?? []) {
      const [m, t] = izUzakligi([x, z], s.a, s.b);
      if (m < s.g + GECIS && m < (yakin.get(s.no)?.[0] ?? Infinity)) yakin.set(s.no, [m, s.ha + (s.hb - s.ha) * t, s.g]);
    }
    for (const [m, h, g] of yakin.values()) kat(yumusak(1 - (m - g) / GECIS), h, (g / (m + 0.5)) ** 4);
    if (en < 1)
      for (const q of duz) {
        const [a, b, c, e] = q.k;
        if (x < a - GECIS || z < b - GECIS || x > c + GECIS || z > e + GECIS) continue;
        const m = icinde([x, z], q.p) ? 0 : kenaraUzaklik([x, z], q.p);
        // Yol her zaman kazanir: duzluk en cok 0,98 agirlik tasir
        if (m < GECIS) kat(0.98 * yumusak(1 - (m - 1) / GECIS), q.h(x, z));
      }
    const h = dem(x, z);
    return W ? h + (T / W - h) * en : h;
  };

  const sular = duz.filter((q) => q.su).map((q) => q.p),
    alan = sevle(ham, sular, sik, (q) => Math.abs(d.get(q)!.y) < 3, bellek);

  // 3. Kotlu yolun goreli kotu: kesit - alan. Zemine degen uclari sifir kalir
  const izgara = izgaraAlan(alan),
    ayni = new Map<number, number>();
  for (const y of sonuc) {
    if (!kotlu(y)) continue;
    y.y = y.y.map((h, i) => {
      if (Math.abs(h) < 0.001) return 0;
      const n = y.dugum[i];
      if (!ayni.has(n)) {
        const v = d.get(n)!.x - izgara(y.p[i][0], y.p[i][1]);
        // Yere degen uca dogru kesitten sifira yumusak gecis
        const w = Math.min(1, Math.abs(h) / 0.6);
        ayni.set(n, h + (v - h) * w);
      }
      return ayni.get(n)!;
    });
  }
  // Tabliyenin alti yarik ya da tepe olabilir: iki dugum arasi mutlak kotta duz gitsin diye ara noktalar eklenir
  let yeni = -1e9;
  for (const y of sonuc) {
    if (!kotlu(y)) continue;
    const p: Nokta[] = [y.p[0]],
      h = [y.y[0]],
      n = [y.dugum[0]];
    for (let i = 1; i < y.p.length; i++) {
      const [a, b] = [y.p[i - 1], y.p[i]],
        N = Math.ceil(uzaklik(a, b) / 0.6),
        ha = y.y[i - 1] + izgara(...a),
        hb = y.y[i] + izgara(...b),
        // Yukselen yol yere, alcalan yol yerin ustune tasmaz
        alt = Math.min(y.y[i - 1], y.y[i]),
        ust = Math.max(y.y[i - 1], y.y[i]),
        ara = Array.from({ length: N + 1 }, (_, j): [Nokta, number] => {
          const t = j / N,
            q: Nokta = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
            v = ha + (hb - ha) * t - izgara(...q);
          return [q, alt >= 0 ? Math.max(0, v) : ust <= 0 ? Math.min(0, v) : v];
        });
      ara[0][1] = y.y[i - 1];
      ara[N][1] = y.y[i];
      // Gerekmeyen ara nokta yazilmaz: en cok 2 cm sapma
      const bol = (u: number, v: number) => {
        let en = 0.02,
          k = -1;
        for (let j = u + 1; j < v; j++) {
          const s = Math.abs(ara[j][1] - ara[u][1] - ((ara[v][1] - ara[u][1]) * (j - u)) / (v - u));
          if (s > en) [en, k] = [s, j];
        }
        if (k < 0) return;
        bol(u, k);
        p.push(ara[k][0]);
        h.push(ara[k][1]);
        n.push(yeni--);
        bol(k, v);
      };
      if (Math.abs(y.y[i - 1]) > 0.001 || Math.abs(y.y[i]) > 0.001) bol(0, N);
      p.push(b);
      h.push(y.y[i]);
      n.push(y.dugum[i]);
    }
    Object.assign(y, { p, y: h, dugum: n });
  }
  return { yollar: sonuc, alan };
}

/**
 * Yol disindaki topragi SEV egimine kadar yumusatir: 2,5 m'lik izgarada komsu iki nokta arasindaki fazla fark
 * iki uca bolusturulur, yolun altindaki ve sudaki noktalar yerinde kalir. Izgaranin disinda alan oldugu gibi okunur.
 */
function sevle(alan: Yukselti, sular: Nokta[][], yollar: Yol[], yerde: (dugum: number) => boolean, bellek: Bellek): Yukselti {
  const l = yollar.flatMap((y) => y.p);
  if (!l.length) return alan;
  // Izgara oynanan alani 100 m asar; disarida kalan yollar yalniz uzak goruntudedir
  const PAY = 40,
    k = kutu(l),
    x0 = Math.floor(Math.max(k[0], SINIR.x0) / ARALIK) - PAY,
    z0 = Math.floor(Math.max(k[1], SINIR.z0) / ARALIK) - PAY,
    x1 = Math.ceil(Math.min(k[2], SINIR.x1) / ARALIK) + PAY,
    z1 = Math.ceil(Math.min(k[3], SINIR.z1) / ARALIK) + PAY,
    en = x1 - x0 + 1,
    boy = z1 - z0 + 1,
    h = bellek("alan", () => Float64Array.from(izgaraCoz()));
  function izgaraCoz() {
    const h = new Float32Array(en * boy),
      sabit = new Uint8Array(en * boy);
    for (let j = 0; j < boy; j++) for (let i = 0; i < en; i++) h[j * en + i] = alan((x0 + i) * ARALIK, (z0 + j) * ARALIK);
    for (const y of yollar) {
      if (y.kot < 0) continue;
      // Rampanin kenari yarigin yamacina bitisik: bir sira genis tutulur ki asfaltin kiyisi yukari kivrilmasin
      const r = y.g / 2 + ARALIK * (y.y.some((v) => Math.abs(v) > 0.05) ? 0.7 : 0.5);
      for (let i = 1; i < y.p.length; i++) {
        if (!yerde(y.dugum[i - 1]) && !yerde(y.dugum[i])) continue;
        const [a, b, c, e] = kutu([y.p[i - 1], y.p[i]]);
        for (let v = Math.max(z0, Math.floor((b - r) / ARALIK)); v <= Math.min(z1, (e + r) / ARALIK); v++)
          for (let u = Math.max(x0, Math.floor((a - r) / ARALIK)); u <= Math.min(x1, (c + r) / ARALIK); u++)
            if (izUzakligi([u * ARALIK, v * ARALIK], y.p[i - 1], y.p[i])[0] <= r) sabit[(v - z0) * en + u - x0] = 1;
      }
    }
    for (const p of sular) {
      const [a, b, c, e] = kutu(p).map((v) => v / ARALIK);
      for (let v = Math.max(z0, Math.ceil(b)); v <= Math.min(z1, e); v++)
        for (let u = Math.max(x0, Math.ceil(a)); u <= Math.min(x1, c); u++)
          if (icinde([u * ARALIK, v * ARALIK], p)) sabit[(v - z0) * en + u - x0] = 1;
    }
    kavsakYumusat(h, sabit, en, x0, z0, yollar);
    // Yalniz oynayan bloklar ve komsulari yeniden gezilir
    const B = 16,
      bu = Math.ceil(en / B),
      bv = Math.ceil(boy / B),
      enCok = SEV * ARALIK;
    let is = new Uint8Array(bu * bv).fill(1);
    const duzelt = (p: number, q: number) => {
      const f = h[q] - h[p],
        t = Math.abs(f) - enCok,
        say = 2 - sabit[p] - sabit[q];
      if (t <= 0.005 || !say) return false;
      const k = (Math.sign(f) * t) / say;
      if (!sabit[p]) h[p] += k;
      if (!sabit[q]) h[q] -= k;
      return true;
    };
    for (let tur = 0, var_ = true; tur < 4000 && var_; tur++) {
      var_ = false;
      const yeni = new Uint8Array(bu * bv);
      for (let v = 0; v < bv; v++)
        for (let u = 0; u < bu; u++) {
          if (!is[v * bu + u]) continue;
          let oynadi = false;
          for (let j = v * B; j < Math.min(boy - 1, v * B + B); j++)
            for (let i = u * B; i < Math.min(en - 1, u * B + B); i++) {
              const p = j * en + i;
              if (duzelt(p, p + 1)) oynadi = true;
              if (duzelt(p, p + en)) oynadi = true;
            }
          if (!oynadi) continue;
          var_ = true;
          for (let b = Math.max(0, v - 1); b <= Math.min(bv - 1, v + 1); b++)
            for (let a = Math.max(0, u - 1); a <= Math.min(bu - 1, u + 1); a++) yeni[b * bu + a] = 1;
        }
      is = yeni;
    }
    return h;
  }
  return (x, z) => {
    const u = x / ARALIK - x0,
      v = z / ARALIK - z0,
      i = Math.floor(u),
      j = Math.floor(v);
    if (i < 0 || j < 0 || i >= en - 1 || j >= boy - 1) return alan(x, z);
    const a = u - i,
      b = v - j,
      o = j * en + i;
    return (h[o] * (1 - a) + h[o + 1] * a) * (1 - b) + (h[o + en] * (1 - a) + h[o + en + 1] * a) * b;
  };
}

/**
 * Genis cadde enine duzdur, ona inen yan sokak ise ortadan egimlidir: ikisinin birlestigi kosede dik basamak kalabiliyor.
 * Kavsagin cevresindeki asfaltta komsu iki nokta arasi KOSE egimini asmayana kadar iki uc birbirine yaklasir.
 */
function kavsakYumusat(h: Float32Array, sabit: Uint8Array, en: number, x0: number, z0: number, yollar: Yol[]) {
  const KOSE = 0.2 * ARALIK,
    R = 16,
    kol = new Map<number, { p: Nokta; k: Set<number> }>(),
    bolge = new Set<number>();
  // Kopru ucunun kotu tabliyeyle birlikte hesaplanir: oraya dokunulmaz
  const kopru = new Set(yollar.filter((y) => y.kot !== 0 || y.y.some((v) => Math.abs(v) > 0.05)).flatMap((y) => y.dugum));
  for (const y of yollar) {
    if (y.kot !== 0 || y.sinif > SURULEBILIR) continue;
    y.dugum.forEach((n, i) => {
      if (n < 0 || kopru.has(n)) return;
      const e = kol.get(n);
      if (e) e.k.add(y.kimlik);
      else kol.set(n, { p: y.p[i], k: new Set([y.kimlik]) });
    });
  }
  for (const { p, k } of kol.values()) {
    if (k.size < 2) continue;
    for (let v = Math.ceil((p[1] - R) / ARALIK); v <= (p[1] + R) / ARALIK; v++)
      for (let u = Math.ceil((p[0] - R) / ARALIK); u <= (p[0] + R) / ARALIK; u++) {
        const i = u - x0,
          o = (v - z0) * en + i;
        if (i > 0 && i < en - 1 && o > en && o < h.length - en && sabit[o]) bolge.add(o);
      }
  }
  let l = [...bolge];
  for (let tur = 0; tur < 300 && l.length; tur++) {
    const yeni = new Set<number>();
    for (const o of l)
      for (const d of [1, -1, en, -en]) {
        const q = o + d,
          f = h[q] - h[o],
          t = Math.abs(f) - KOSE;
        if (!sabit[q] || t <= 0.005) continue;
        const ikisi = bolge.has(q);
        h[o] += (Math.sign(f) * t) / (ikisi ? 2 : 1);
        if (ikisi) h[q] -= (Math.sign(f) * t) / 2;
        for (const k of [o, o + 1, o - 1, o + en, o - en, q, q + 1, q - 1, q + en, q - en]) if (bolge.has(k)) yeni.add(k);
      }
    l = [...yeni];
  }
}

/** Oyunun gordugu arazi: alanin 2,5 metrelik izgarada dogrusal ara degeri. Dik yarikta alandan yarim metre ayrilabilir. */
export function izgaraAlan(alan: Yukselti): Yukselti {
  const m = new Map<string, number>(),
    k = (i: number, j: number) => {
      const ad = `${i},${j}`;
      let v = m.get(ad);
      if (v === undefined) m.set(ad, (v = Math.round(alan(i * ARALIK, j * ARALIK) * 100) / 100));
      return v;
    };
  return (x, z) => {
    const i = Math.floor(x / ARALIK),
      j = Math.floor(z / ARALIK),
      a = x / ARALIK - i,
      b = z / ARALIK - j;
    return (k(i, j) * (1 - a) + k(i + 1, j) * a) * (1 - b) + (k(i, j + 1) * (1 - a) + k(i + 1, j + 1) * a) * b;
  };
}
export function parcaArazi(alan: Yukselti, ad: string): number[] {
  const [X, Z] = ad.split("_").map((v) => Number(v) * PARCA),
    h: number[] = [];
  for (let j = 0; j < KENAR; j++) for (let i = 0; i < KENAR; i++) h.push(alan(X + i * ARALIK, Z + j * ARALIK));
  return araziYaz(h);
}
export function kabaArazi(alan: Yukselti, pay = 700, adim = 50): KabaArazi {
  const x0 = Math.floor((SINIR.x0 - pay) / adim) * adim,
    z0 = Math.floor((SINIR.z0 - pay) / adim) * adim,
    en = Math.ceil((SINIR.x1 + pay - x0) / adim) + 1,
    boy = Math.ceil((SINIR.z1 + pay - z0) / adim) + 1,
    h: number[] = [];
  for (let j = 0; j < boy; j++) for (let i = 0; i < en; i++) h.push(Math.round(alan(x0 + i * adim, z0 + j * adim) * 10));
  return { x0, z0, adim, en, h };
}

const yumusak = (t: number) => {
  const q = Math.max(0, Math.min(1, t));
  return q * q * (3 - 2 * q);
};
function kutu(p: Nokta[]): [number, number, number, number] {
  const x = p.map((q) => q[0]),
    z = p.map((q) => q[1]);
  return [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)];
}
function izUzakligi(q: Nokta, a: Nokta, b: Nokta): [uzaklik: number, t: number] {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return [Math.hypot(a[0] + dx * t - q[0], a[1] + dz * t - q[1]), t];
}
const kenaraUzaklik = (q: Nokta, p: Nokta[]) => Math.min(...p.map((a, i) => izUzakligi(q, a, p[(i + 1) % p.length])[0]));
