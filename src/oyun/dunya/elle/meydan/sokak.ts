// Meydan hattinin sokak esyasi: metro perdesi, kaldirim dubalari, okul duvari, tabelalar, kafe onu, geri donusum kutulari, lambalar.
import { sabitRastgele, type Nokta } from "../../../../ortak/geo";
import { CADDE, CEP, PERDE, SAC_CIT } from "../../../../ortak/meydan";
import type { UgrakYeri } from "../../../yaya/ag";
import type { TumLevha } from "../levha";
import type { ElleEsya } from "../sokak";
import { serbest, sivali, type V3, type Yapi, type Yuz } from "../yuz";
import { MEYDAN_OLCU } from "./plan";
import { camiCiti, SADIRVAN, sadirvan } from "./cami";
import { pano, renk, yuvarlak, yuzAB } from "./cizim";

const GALVANIZ = 0x9aa0a2,
  SIYAH = 0x1d1e20,
  BATI: Nokta = [-1, 0],
  GUNEY: Nokta = [0, 1],
  DOGU: Nokta = [1, 0];
const birim = ([x, z]: Nokta): Nokta => {
  const L = Math.hypot(x, z) || 1;
  return [x / L, z / L];
};
/** Cizgiden pay kadar saga (gidis yonune gore) kayan, esit aralikli noktalar: yer ve disari bakan yon. */
export function dizi(l: Nokta[], pay: number, ara: number, bas = 0): { q: Nokta; d: Nokta }[] {
  const r: { q: Nokta; d: Nokta }[] = [];
  let s = bas;
  for (let i = 1; i < l.length; i++) {
    const [a, b] = [l[i - 1], l[i]],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      u: Nokta = [(b[0] - a[0]) / L, (b[1] - a[1]) / L],
      d: Nokta = [-u[1], u[0]];
    for (; s < L; s += ara) r.push({ q: [a[0] + u[0] * s + d[0] * pay, a[1] + u[1] * s + d[1] * pay], d });
    s -= L;
  }
  return r;
}
/** Okulun bahce duvari, kuzeyden guneye; son parca gri. */
const OKUL_DUVARI: Nokta[] = [
    [804.5, -986],
    [809, -979],
    [830, -946],
    [840, -936],
    [854, -919],
  ],
  /** Direk ustu levhalar: yer, baktigi yon, levha, eni, boyu. */
  LEVHALAR: [Nokta, Nokta, TumLevha, number, number][] = [
    [[866.4, -784], GUNEY, "hiz30", 0.6, 0.6],
    [[863.6, -806], GUNEY, "durYasak", 0.6, 0.6],
    [[862.9, -829], GUNEY, "parkYasak", 0.55, 0.55],
    [[853.5, -868], GUNEY, "parkYasak", 0.55, 0.55],
    [[842.4, -903], GUNEY, "durYasak", 0.6, 0.6],
    [[826.6, -928], GUNEY, "hiz30", 0.6, 0.6],
    [[856, -776], [0, -1], "hiz30", 0.6, 0.6],
    [[868.6, -771.5], [-0.5, 0.87], "adHalkali", 1.05, 0.39],
    [[856.5, -917.2], [-0.8, 0.6], "adOkul", 0.77, 0.39],
  ],
  KUTU: [Nokta, number][] = [
    [[864.9, -798.5], 0],
    [[864.9, -801.4], 0],
  ];

export function meydanSokak(
  y: Yapi,
  kot: (x: number, z: number) => number,
  burada: (q: Nokta) => boolean,
  asfaltta: (x: number, z: number) => boolean,
): ElleEsya & { kapi: UgrakYeri[] } {
  const r: ElleEsya & { kapi: UgrakYeri[] } = {
      engeller: [],
      agac: [],
      direk: [],
      duvar: { k: [], s: [] },
      oturak: [],
      kapi: [],
    },
    K = (q: Nokta) => kot(q[0], q[1]);
  const koy = (q: Nokta, d: Nokta, f: (b: Yuz) => void, engel?: [r: number, h: number]) => {
    if (!burada(q)) return;
    f(serbest(y, q, birim(d), K(q)));
    if (engel) r.engeller.push({ x: q[0], z: q[1], r: engel[0], h: engel[1] });
  };
  const direk = (b: Yuz, m: number, o: number, y0: number, y1: number, q: number, c: number) =>
    b.donel(
      m,
      o,
      [
        [y0, q],
        [y1, q * 0.88],
      ],
      8,
      c,
    );
  /** Carpisma duvari. */
  const sert = (a: Nokta, b: Nokta, h: number) => {
    const o = r.duvar.k.length / 3,
      [p, q] = [K(a), K(b)];
    r.duvar.k.push(a[0], p - 0.3, a[1], b[0], q - 0.3, b[1], b[0], q + h, b[1], a[0], p + h, a[1]);
    r.duvar.s.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  const orta = (a: Nokta, b: Nokta, t: number): Nokta => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

  // 1. Metro santiyesinin perdesi: yokusla basamaklanan baskili saclar
  const BASKI: [TumLevha | "", number][] = [
    ["perde1", 3.8],
    ["perde4", 3.8],
    ["perde3", 3.8],
    ["perde2", 2.5],
    ["", 2.6],
    ["perde5", 2.5],
    ["perde3", 3.8],
  ];
  let sira = 0;
  for (let i = 1; i < PERDE.length; i++) {
    const [a, b] = [PERDE[i - 1], PERDE[i]],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      parca: [TumLevha | "", number][] = [];
    for (let s = 0; s < L - 1.2 || !parca.length;) {
      const q = BASKI[sira++ % BASKI.length];
      parca.push(q);
      s += q[1];
    }
    const top = parca.reduce((t, q) => t + q[1], 0);
    let s = 0;
    for (const [ad, w] of parca) {
      const [p, q] = [orta(a, b, s / top), orta(a, b, (s + w) / top)];
      s += w;
      if (!burada(orta(p, q, 0.5))) continue;
      const f = yuzAB(y, p, q, Math.max(K(p), K(q))),
        g = yuzAB(y, q, p, f.kot0);
      f.kutu(0, f.L, -0.7, 2.4, -0.02, 0, 0x8a2f2b);
      g.yuz(0, g.L, -0.7, 2.4, sivali(0x8d9194, 1), 0.03);
      if (ad) f.levha(ad, 0.02, f.L - 0.02, 0.28, 2.3, 0.012);
      f.kutu(0, f.L, 2.36, 2.46, -0.05, 0.05, 0xb9bec1);
      f.kutu(0, f.L, -0.7, 0.24, 0, 0.05, 0xa7a49c);
      f.kutu(-0.04, 0.04, -0.4, 2.46, -0.05, 0.045, 0xb9bec1);
      // Arkada egik payandalar
      if (sira % 2)
        g.boru(
          [
            [0.3, 2, 0.05],
            [0.3, -0.2, 1.3],
          ],
          0.03,
          GALVANIZ,
        );
      sert(p, q, 2.4);
    }
  }
  koy([852.2, -800.5], DOGU, (b) => {
    for (const m of [-2.4, 2.4]) direk(b, m, -0.1, 0, 3.6, 0.05, GALVANIZ);
    b.kutu(-2.8, 2.8, 2.6, 3.55, -0.08, 0, 0x1d2a63);
    b.levha("metroAd", -2.75, 2.75, 2.63, 3.52, 0.012);
  });

  // Perdenin bittigi yerde yesil oluklu sac cit
  for (let j = 0; j < 4; j++) {
    const [p, q] = [orta(SAC_CIT[0], SAC_CIT[1], j / 4), orta(SAC_CIT[0], SAC_CIT[1], (j + 1) / 4)];
    if (!burada(orta(p, q, 0.5))) continue;
    const f = yuzAB(y, p, q, Math.max(K(p), K(q)));
    f.kutu(0, f.L, -0.7, 2, -0.02, 0, 0x2f8a78);
    yuzAB(y, q, p, f.kot0).kutu(0, f.L, -0.7, 2, -0.02, 0, 0x2f8a78);
    for (let m = 0.1; m < f.L; m += 0.22) f.kutu(m, m + 0.1, -0.5, 2, 0, 0.035, 0x36988a);
    f.kutu(0, f.L, 2, 2.05, -0.04, 0.05, 0xb9bec1);
    if (j === 1) f.levha("metroAd", 0.3, f.L - 0.3, 0.9, 1.45, 0.045);
    sert(p, q, 2);
  }
  // Perdenin ardi: direkler ustunde santiye kunyesi, alcak beyaz baraka, agaclar
  koy([822.2, -885.2], [0.963, -0.27], (b) => {
    for (const m of [-2.6, 2.6]) {
      direk(b, m, -0.15, -0.5, 9.4, 0.13, 0x8d9396);
      b.boru(
        [
          [m, 6, -0.15],
          [m, 0, -2.2],
        ],
        0.06,
        0x8d9396,
      );
    }
    for (const [y0, y1] of [
      [3.1, 4.5],
      [4.6, 6.9],
      [7, 9.4],
    ]) {
      b.kutu(-3.1, 3.1, y0, y1, -0.05, 0, 0xe4e7e8);
      b.dort(
        y.parca,
        [
          [3.1, y0, -0.05],
          [-3.1, y0, -0.05],
          [-3.1, y1, -0.05],
          [3.1, y1, -0.05],
        ],
        [0, 0, -1],
        renk(0x9aa0a2),
      );
    }
    b.levha("metroAd", -3, 3, 8.1, 9.1, 0.012);
    b.levha("perde1", -2.9, -0.2, 3.15, 4.45, 0.012);
    b.levha("perde4", 0.2, 2.9, 3.15, 4.45, 0.012);
    for (let i = 0; i < 9; i++)
      b.kutu(
        -2.7,
        2.7 - ((i * 7) % 5) * 0.5,
        6.6 - i * 0.22 + (i > 4 ? 1.95 : 0) - (i > 4 ? 0.2 : 0),
        6.66 - i * 0.22 + (i > 4 ? 1.95 : 0) - (i > 4 ? 0.2 : 0),
        0,
        0.006,
        0x4a6173,
      );
  });
  koy([831.4, -846], [0.963, -0.27], (b) => {
    const [x, z] = [14, 3.2];
    b.kutu(-x, x, -1, 2.9, -z, z, 0xe9ebe9);
    b.dort(
      y.parca,
      [
        [x, -1, -z],
        [-x, -1, -z],
        [-x, 2.9, -z],
        [x, 2.9, -z],
      ],
      [0, 0, -1],
      renk(0xe9ebe9),
    );
    for (const k of [1, -1])
      b.dort(
        y.parca,
        [
          [-x - 0.3, 2.85, (z + 0.35) * k],
          [x + 0.3, 2.85, (z + 0.35) * k],
          [x + 0.3, 3.9, 0],
          [-x - 0.3, 3.9, 0],
        ],
        [0, 0.96, 0.28 * k],
        renk(0xf1f3f2),
      );
    for (const m of [-1, 1])
      b.dort(
        y.parca,
        [
          [x * m, 2.9, -z],
          [x * m, 2.9, z],
          [x * m, 3.85, 0],
          [x * m, 3.85, 0],
        ],
        [m, 0, 0],
        renk(0xe9ebe9),
      );
    for (let m = -12.5; m < 13; m += 3.1) b.camEkle(m, m + 1.1, 1, 2.1, z + 0.02);
  });
  // Camlik girisi: yesil ad levhasi ve uc duyuru panosu
  koy(
    [829.6, -758.6],
    [0.95, -0.3],
    (b) => {
      for (const m of [-1.25, 1.25]) direk(b, m, -0.05, -0.4, 2.5, 0.07, 0x2c5a3c);
      b.kutu(-1.5, 1.5, 1.45, 2.3, -0.05, 0, 0x1f6b3a);
      b.levha("camlik", -1.46, 1.46, 1.5, 2.25, 0.012);
    },
    [0.5, 2.4],
  );
  (["perde4", "perde5", "perde2"] as const).forEach((ad, i) =>
    koy(
      [823.2 - i * 3.1, -756.9 + i * 0.95],
      [0.9, 0.43],
      (b) => {
        for (const m of [-1.05, 1.05]) direk(b, m, -0.05, -0.4, 2.35, 0.07, GALVANIZ);
        b.kutu(-1.15, 1.15, 0.75, 2.25, -0.06, 0, 0xc9ced0);
        b.levha(ad, -1.1, 1.1, 0.8, 2.2, 0.012);
      },
      [0.5, 2.3],
    ),
  );
  const agacDik = (x: number, z: number, k: number, boy: number) => {
    if (!burada([x, z]) || asfaltta(x, z)) return;
    r.agac.push([x, z, k, sabitRastgele(Math.round(x * 10), 3) * 6, 0, boy]);
    r.engeller.push({ x, z, r: 0.18 * k, h: 5 });
  };
  for (const { q, d } of dizi(PERDE.slice(8), -4.2, 7.5, 34)) {
    const t = sabitRastgele(Math.round(q[1] * 10), 5);
    agacDik(q[0] - d[0] * t * 3, q[1] - d[1] * t * 3, 1.15 + t * 0.6, 1.1 + t * 0.35);
  }
  for (const [x, z] of [
    [846.5, -771.5],
    [844.5, -781],
  ])
    agacDik(x, z, 1.05, 1.2);

  // 2. Sari beyaz kubbe dubalar: caddenin ve cebin kenarlarinda
  const duba = (q: Nokta, tum = false) => {
    if (!burada(q)) return;
    // Yola ve cep agzina dusen noktada duba yoktur
    for (let i = 0; i < 8; i++) if (asfaltta(q[0] + Math.cos(i * 0.785) * 0.24, q[1] + Math.sin(i * 0.785) * 0.24)) return;
    if (r.engeller.some((e) => Math.hypot(e.x - q[0], e.z - q[1]) < (tum ? 0.9 : 1.4))) return;
    const k = K(q);
    yuvarlak(
      y,
      q,
      k,
      [
        [-0.1, 0.23],
        [0.06, 0.23],
      ],
      12,
      0x8c8a84,
    );
    yuvarlak(
      y,
      q,
      k,
      [
        [0.06, 0.21],
        [0.2, 0.19],
      ],
      12,
      0xe2b21c,
    );
    yuvarlak(
      y,
      q,
      k,
      [
        [0.2, 0.19],
        [0.28, 0.155],
        [0.34, 0.1],
        [0.36, 0.01],
      ],
      12,
      0xe9e7e0,
    );
    r.engeller.push({ x: q[0], z: q[1], r: 0.2, h: 0.36 });
  };
  for (const o of dizi(CADDE, 5.25 + 0.5, 2.6, 2)) duba(o.q);
  for (const o of dizi(CEP, 2 + 0.45, 2.6, 1)) duba(o.q);
  for (const o of dizi(CEP, -2 - 0.45, 2.6, 1)) duba(o.q);

  // 3. Okulun kirmizi bahce duvari, ustunde demir parmaklik
  for (let i = 1; i < OKUL_DUVARI.length; i++) {
    const [a, b] = [OKUL_DUVARI[i - 1], OKUL_DUVARI[i]],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.round(L / 3.2)),
      gri = i === OKUL_DUVARI.length - 1,
      KAPLI = sivali(gri ? 0xaaa9a4 : 0x8f3a34, 1),
      kapi = i === 2 ? 7 : -1;
    for (let j = 0; j < n; j++) {
      const [p, q] = [orta(a, b, j / n), orta(a, b, (j + 1) / n)];
      if (!burada(orta(p, q, 0.5))) continue;
      const f = yuzAB(y, p, q, Math.max(K(p), K(q)));
      for (const m of [0, f.L]) {
        f.kutu(m - 0.16, m + 0.16, -0.8, 2.35, -0.16, 0.16, KAPLI);
        yuzAB(y, q, p, f.kot0).kutu(f.L - m - 0.16, f.L - m + 0.16, -0.8, 2.35, -0.16, 0.16, KAPLI);
        f.kutu(m - 0.2, m + 0.2, 2.35, 2.43, -0.2, 0.2, 0xd8d5cc);
      }
      if (j === kapi) {
        // Ogrenci kapisi: ice acik iki demir kanat
        for (const [m, k] of [
          [0.16, 1],
          [f.L - 0.16, -1],
        ]) {
          const c = f.P(m, 0, 0),
            e = f.P(m + k * 0.5, 0, -1.25);
          pano(yuzAB(y, [c[0], c[2]], [e[0], e[2]], f.kot0), "demir", 0, 1.34, 0.05, 2.1, 0, 1.34);
        }
        continue;
      }
      f.kutu(0, f.L, -0.8, 1.05, -0.11, 0.11, KAPLI);
      yuzAB(y, q, p, f.kot0).yuz(0, f.L, -0.8, 1.05, KAPLI, 0.11);
      f.kutu(0, f.L, 1.05, 1.13, -0.15, 0.15, 0xd8d5cc);
      pano(f, "demir", 0.16, f.L - 0.16, 1.13, 2.25, 0, 1.1);
      if (i === 2 && j === 4) f.levha("resmi", 0.6, 2.6, 0.3, 0.94, 0.125);
      if (i === 4 && j === 2) f.levha("resmi", 0.6, 2.6, 0.3, 0.94, 0.125);
      if (i === 2 && j === 9) {
        f.kutu(-0.3, f.L + 0.3, 2.5, 3.3, -0.05, 0.03, 0xd8dcde);
        for (const m of [0, f.L]) f.kutu(m - 0.04, m + 0.04, 2.3, 3.3, -0.08, -0.02, GALVANIZ);
        f.levha("okulAd", -0.25, f.L + 0.25, 2.53, 3.28, 0.045);
      }
      sert(p, q, 2.3);
    }
  }

  // 4. Lambalar: perde boyunca ve karsi kaldirimda sasirtmali
  for (const [pay, ara, bas] of [
    [-5.25 - 0.55, 30, 10],
    [5.25 + 0.75, 30, 25],
  ])
    for (const { q, d } of dizi(CADDE, pay, ara, bas)) {
      if (!burada(q) || asfaltta(...q)) continue;
      const k = pay < 0 ? 1 : -1;
      // Santiye tarafindaki direklerde asili flama
      if (k > 0)
        koy(q, [-d[1], d[0]], (b) => {
          for (const h of [3.1, 5.4])
            b.boru(
              [
                [0.05, h, 0],
                [0.95, h, 0],
              ],
              0.018,
              GALVANIZ,
            );
          b.yaprak("flama", [0.52, 4.25, 0], [0.41, 0, 0], [0, 1.14, 0], [0, 0.3, 0.95]);
        });
      r.direk.push([q[0], q[1], Math.atan2(-d[1] * k, d[0] * k)]);
      r.engeller.push({ x: q[0], z: q[1], r: 0.1, h: 8 });
    }

  // 5. Trafik levhalari, sokak adlari, yon portali
  for (const [q, d, ad, en, boy] of LEVHALAR) {
    if (asfaltta(...q)) continue;
    koy(
      q,
      d,
      (b) => {
        const t = boy > 0.5 ? 2.5 : 2.75;
        direk(b, 0, -0.05, 0, t + 0.3, 0.032, GALVANIZ);
        b.levha(ad, -en / 2, en / 2, t - boy / 2, t + boy / 2, 0.02);
        if (boy > 0.5 && ad !== "parkYasak") b.disk(0, t, 0.005, en / 2, [0, 0, -1], 0x8b9092);
        else if (boy > 0.5)
          b.dort(
            y.parca,
            [
              [-en / 2, t - boy / 2, 0.005],
              [en / 2, t - boy / 2, 0.005],
              [en / 2, t + boy / 2, 0.005],
              [-en / 2, t + boy / 2, 0.005],
            ],
            [0, 0, -1],
            renk(0x8b9092),
          );
        else
          b.levhaDort(
            ad,
            [
              [en / 2, t - boy / 2, -0.09],
              [-en / 2, t - boy / 2, -0.09],
              [-en / 2, t + boy / 2, -0.09],
              [en / 2, t + boy / 2, -0.09],
            ],
            [0, 0, -1],
          );
      },
      [0.07, 2.7],
    );
  }
  koy(
    [861.6, -764.6],
    [-0.72, 0.69],
    (b) => {
      b.kutu(-0.35, 0.35, -0.2, 0.25, -0.35, 0.35, 0x9f9d96);
      direk(b, 0, 0, 0.2, 7, 0.16, GALVANIZ);
      for (const h of [5.5, 6.6])
        b.boru(
          [
            [-3.4, h, 0],
            [3.4, h, 0],
          ],
          0.07,
          GALVANIZ,
        );
      (
        [
          ["yon1", -3.35, -0.35],
          ["yon2", 0.35, 3.35],
        ] as const
      ).forEach(([ad, m0, m1]) => {
        b.kutu(m0, m1, 4.8, 7.35, 0.1, 0.16, 0xc9cccd);
        b.levha(ad, m0 + 0.02, m1 - 0.02, 4.82, 7.33, 0.17);
        b.levhaDort(
          "sirt",
          [
            [m1, 4.8, 0.09],
            [m0, 4.8, 0.09],
            [m0, 7.35, 0.09],
            [m1, 7.35, 0.09],
          ],
          [0, 0, -1],
        );
      });
    },
    [0.3, 7],
  );

  // 6. Geri donusum kutulari, cam kumbarasi, trafo dolabi
  for (const [q] of KUTU)
    koy(
      q,
      BATI,
      (b) => {
        for (const o of [1, -1])
          b.dort(
            y.parca,
            [
              [-0.65, 0.15, 0.45 * o],
              [0.65, 0.15, 0.45 * o],
              [0.7, 1.15, 0.5 * o],
              [-0.7, 1.15, 0.5 * o],
            ],
            [0, 0, o],
            renk(0x8f9698),
          );
        for (const m of [1, -1])
          b.dort(
            y.parca,
            [
              [0.65 * m, 0.15, -0.45],
              [0.65 * m, 0.15, 0.45],
              [0.7 * m, 1.15, 0.5],
              [0.7 * m, 1.15, -0.5],
            ],
            [m, 0, 0],
            renk(0x8f9698),
          );
        b.kutu(-0.74, 0.74, 1.15, 1.23, -0.54, 0.54, 0x6f7779);
        b.levha("cop", -0.5, 0.5, 0.4, 1.03, 0.51);
        for (const m of [-0.5, 0.5])
          for (const o of [-0.35, 0.35]) b.kutu(m - 0.04, m + 0.04, 0, 0.16, o - 0.08, o + 0.08, SIYAH);
      },
      [0.75, 1.2],
    );
  koy(
    [865.4, -793.2],
    BATI,
    (b) => {
      b.donel(
        0,
        0,
        [
          [0.08, 0.62],
          [0.95, 0.66],
          [1.3, 0.52],
          [1.52, 0.2],
          [1.56, 0],
        ],
        16,
        0x2f8f4e,
      );
      b.disk(0, 1.12, 0.62, 0.13, [0, 0, 1], 0x141516);
    },
    [0.66, 1.5],
  );
  koy(
    [867.6, -775.2],
    GUNEY,
    (b) => {
      b.kutu(-0.5, 0.5, 0, 1.45, -0.22, 0.22, 0x9b9f9f);
      b.kutu(-0.54, 0.54, 1.45, 1.52, -0.26, 0.26, 0x868a8a);
      b.kutu(-0.01, 0.01, 0.1, 1.4, 0.21, 0.23, 0x6f7373);
    },
    [0.45, 1.5],
  );

  // 7. Ekmek bufesi, simit bufesi, ilan panosu, flamalar
  const bufe = (q: Nokta, d: Nokta, w: number, e: number, govde: number, yazi: TumLevha, yw: number, yh: number) =>
    koy(
      q,
      d,
      (b) => {
        const [x, z] = [w / 2, e / 2];
        b.kutu(-x, x, 0, 1, -z, z, govde);
        b.kutu(-x, x, 2.1, 2.5, -z, z, govde);
        b.dort(
          y.parca,
          [
            [x, 0, -z],
            [-x, 0, -z],
            [-x, 2.5, -z],
            [x, 2.5, -z],
          ],
          [0, 0, -1],
          renk(govde),
        );
        for (const m of [-x, x - 0.08]) b.kutu(m, m + 0.08, 1, 2.1, -z, z, govde);
        b.camEkle(-x + 0.08, x - 0.08, 1, 2.1, z - 0.05, "pastane");
        b.kutu(-x, x, 0.96, 1.02, z, z + 0.3, 0xd7dadb);
        b.kutu(-x - 0.25, x + 0.25, 2.5, 2.62, -z - 0.15, z + 0.55, 0xe9e9e6);
        b.kutu(-yw / 2 - 0.05, yw / 2 + 0.05, 2.62, 2.7 + yh, z - 0.1, z, 0x2a2c2e);
        b.levha(yazi, -yw / 2, yw / 2, 2.66, 2.66 + yh, z + 0.01);
      },
      [Math.hypot(w, e) / 2 - 0.1, 2.6],
    );
  bufe([847.8, -918.6], [-0.75, 0.66], 2.6, 2, 0xb8131f, "halkEkmek", 2.3, 0.59);
  bufe([851.6, -886], [-0.95, 0.3], 2.8, 2, 0x6d1410, "bufe", 1.8, 0.82);
  koy(
    [846.8, -896.5],
    [-0.5, 0.87],
    (b) => {
      for (const m of [-1.2, 1.2]) direk(b, m, 0, 0, 1.1, 0.07, 0x50565a);
      b.kutu(-1.95, 1.95, 1, 3.1, -0.12, 0.12, 0x50565a);
      b.levha("perde4", -1.85, 1.85, 1.1, 3, 0.13);
      b.levhaDort(
        "perde1",
        [
          [1.85, 1.1, -0.13],
          [-1.85, 1.1, -0.13],
          [-1.85, 3, -0.13],
          [1.85, 3, -0.13],
        ],
        [0, 0, -1],
      );
      b.dort(
        y.parca,
        [
          [1.95, 1, -0.12],
          [-1.95, 1, -0.12],
          [-1.95, 3.1, -0.12],
          [1.95, 3.1, -0.12],
        ],
        [0, 0, -1],
        renk(0x50565a),
      );
    },
    [0.5, 3],
  );
  for (const q of [
    [863.8, -876.5],
    [861.6, -884],
    [859.5, -891.5],
  ] as Nokta[])
    koy(
      q,
      [0.25, 0.97],
      (b) => {
        direk(b, 0, 0, 0, 6.5, 0.06, 0xd5d8d9);
        b.boru(
          [
            [0, 6.3, 0],
            [-1.05, 6.3, 0],
          ],
          0.02,
          0xd5d8d9,
        );
        b.yaprak("flama", [-0.55, 4.9, 0], [0.49, 0, 0.05], [0, 1.37, 0], [0, 0.3, 0.95]);
      },
      [0.09, 6],
    );

  // 8. Kafenin onu: ahsap masa ve sandalyeler, kara tahta, iki ulu agac
  const KAFE: [Nokta, Nokta] = [
      [870, -849.5],
      [874.2, -836.5],
    ],
    kf = yuzAB(y, KAFE[0], KAFE[1], 0);
  [1.6, 4.2, 8.6, 11.6].forEach((m, i) => {
    const w = kf.P(m, 0, 1.15 + (i % 2) * 0.3);
    koy(
      [w[0], w[2]],
      kf.c.d,
      (b) => {
        const A = 0x8a5a33;
        b.kutu(-0.36, 0.36, 0.7, 0.74, -0.36, 0.36, A);
        for (const x of [-0.3, 0.3])
          for (const o of [-0.3, 0.3]) b.kutu(x - 0.025, x + 0.025, 0, 0.7, o - 0.025, o + 0.025, 0x6f4527);
        for (const s of [-1, 1]) {
          const x = s * 0.74;
          b.kutu(x - 0.21, x + 0.21, 0.42, 0.46, -0.21, 0.21, A);
          b.kutu(Math.min(x + s * 0.17, x + s * 0.21), Math.max(x + s * 0.17, x + s * 0.21), 0.46, 0.9, -0.21, 0.21, A);
          for (const p of [-0.18, 0.18])
            for (const o of [-0.18, 0.18]) b.kutu(x + p - 0.02, x + p + 0.02, 0, 0.42, o - 0.02, o + 0.02, 0x6f4527);
          const c = b.P(x, 0, 0),
            n = b.P(0, 0, 0);
          r.oturak.push(c[0], c[2], Math.atan2(n[0] - c[0], n[2] - c[2]));
        }
        b.donel(
          0.08,
          0.05,
          [
            [0.74, 0.03],
            [0.83, 0.04],
          ],
          8,
          0xc98a3a,
        );
      },
      [0.5, 0.75],
    );
  });
  for (const [x, z, k, boy] of [
    [872.4, -853.2, 1.9, 1.35],
    [878.6, -852.2, 1.7, 1.3],
    [883.2, -862.6 + 6, 1.2, 1.2],
    [869.2, -783.5, 1.15, 1.2],
    [872.8, -791.5, 1.05, 1.15],
  ]) {
    agacDik(x, z, k, boy);
  }
  for (const [x, z] of [
    [881, -793],
    [876.5, -781],
  ]) {
    if (!burada([x, z])) continue;
    r.agac.push([x, z, 1.1, x, 1, 1]);
    r.engeller.push({ x, z, r: 0.2, h: 5 });
  }

  // 9. Cami onu: sadirvan, parmaklik, banklar, yesil tel cit
  if (burada(SADIRVAN)) {
    sadirvan(y, kot(...SADIRVAN));
    // Caddeye bakan duvarin onunde iki parca alcak parmaklik
    const yuz = yuzAB(y, [875.4, -828.9], [888.9, -807.2], 0);
    for (const [m0, m1] of [
      [0.4, 7.6],
      [12.4, 15.2],
    ]) {
      const [a, b] = [yuz.P(m0, 0, 2.4), yuz.P(m1, 0, 2.4)].map((q): Nokta => [q[0], q[2]]),
        f = yuzAB(y, a, b, Math.min(K(a), K(b)));
      f.kutu(0, f.L, -0.3, 0.16, -0.08, 0.08, 0xcfcbc1);
      pano(f, "demir", 0, f.L, 0.16, 1.1, 0, 1);
      sert(a, b, 1.1);
    }
    r.engeller.push({ x: SADIRVAN[0], z: SADIRVAN[1], r: 3.1, h: 4 });
    for (const [a, b] of camiCiti(y, K)) sert(a, b, 1.5);
    const w = yuzAB(y, [875.4, -828.9], [888.9, -807.2], 0),
      [on, ic] = [w.P(9.9, 0, 1.6), w.P(9.9, 0, -0.9)],
      es = (MEYDAN_OLCU.cami.kot as number) + 0.15;
    r.kapi.push({
      tur: "kapi",
      cins: "cami",
      x: on[0],
      z: on[2],
      ix: ic[0],
      iz: ic[2],
      yon: 0,
      kapali: true,
      uzak: true,
      yol: [
        [...xz(w.P(9.9, 0, 0.6)), es],
        [...xz(ic), es],
      ],
    });
  }
  for (const [q, d] of [
    [
      [870.5, -823.5],
      [-0.85, 0.53],
    ],
    [
      [873.2, -817.5],
      [-0.85, 0.53],
    ],
    [[868.4, -795.5], BATI],
    [[866.9, -868.5], BATI],
    [[864.3, -881], BATI],
  ] as [Nokta, Nokta][])
    koy(
      q,
      d,
      (b) => {
        for (const o of [-0.2, 0, 0.2]) b.kutu(-0.9, 0.9, 0.42, 0.46, o - 0.08, o + 0.08, 0x8a5a33);
        for (const h of [0.6, 0.78]) b.kutu(-0.9, 0.9, h, h + 0.12, -0.32, -0.28, 0x8a5a33);
        for (const m of [-0.7, 0.7]) {
          b.kutu(m - 0.03, m + 0.03, 0, 0.42, -0.26, 0.24, SIYAH);
          b.kutu(m - 0.03, m + 0.03, 0.42, 0.92, -0.35, -0.31, SIYAH);
        }
        const p = b.P(0, 0, 0);
        r.oturak.push(p[0], p[2], Math.atan2(b.c.d[0], b.c.d[1]));
      },
      [0.55, 0.9],
    );
  for (let i = 0; i < 5; i++) {
    const [a, b] = [orta([878, -775], [886.3, -789.5], i / 5), orta([878, -775], [886.3, -789.5], (i + 1) / 5)];
    if (!burada(a)) continue;
    const f = yuzAB(y, a, b, Math.min(K(a), K(b)));
    for (const m of [0, f.L]) direk(f, m, 0, -0.2, 1.9, 0.03, 0x1f6b45);
    pano(f, "yesilCit", 0, f.L, 0.05, 1.8, 0, 1.75);
    sert(a, b, 1.8);
  }
  return r;
}
const xz = (q: V3 | number[]): [number, number] => [q[0], q[2]];
