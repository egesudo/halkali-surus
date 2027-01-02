// Kavsaktaki tek tek olculen esya: trafik levhasi, lamba, kumbara, konteyner, masa, semsiye, saksi, duba, bos arsa, parmaklik.
import * as THREE from "three";
import { DOGU, koseden, SOKAK } from "../../../ortak/elle";
import { sabitRastgele, type Nokta } from "../../../ortak/geo";
import type { Engel, EsyaPlani } from "../esya";
import type { LevhaAdi } from "./levha";
import { duvarKodu } from "../bina";
import { KAPLAMA } from "../cephe/kural";
import { serbest, sivali, type V3, type Yapi, type Yuz } from "./yuz";

export interface ElleEsya {
  engeller: Engel[];
  agac: EsyaPlani["agac"];
  direk: EsyaPlani["direk"];
  duvar: { k: number[]; s: number[] };
  /** Bos sandalyeler: x, z, yon. */ oturak: number[];
}
const GUNEY: Nokta = [-SOKAK[0], -SOKAK[1]],
  BATI: Nokta = [-DOGU[0], -DOGU[1]],
  GALVANIZ = 0x9aa0a2,
  SIYAH = 0x1d1e20;
/** Sokak lambalari: yer ve kolun uzandigi yon. */
const LAMBA: [s: number, e: number, yon: Nokta][] = [
  [8.7, -4.3, DOGU],
  [-17.6, -4.4, DOGU],
  [36.6, -4.2, DOGU],
  [63, -4.2, DOGU],
  [-41, -4.4, DOGU],
  [9.9, 25.5, GUNEY],
];
/** Cinar: yer, olcek. */
const CINAR: [number, number, number][] = [
    [21.3, -9.2, 1.05],
    [33.7, -6.2, 1.75],
    [-11.3, 4.7, 1.35],
  ],
  CAM: [number, number][] = [
    [44.5, -5.9],
    [53.3, -5.3],
  ],
  /** Dogu kaldirimin kenarindaki beton dubalar. */ DUBA: Nokta[] = [
    [9.4, 5.4],
    [11, 4.1],
    ...Array.from({ length: 16 }, (_, i): Nokta => [13.6 + i * 2.75, 3.75]),
  ],
  MASA: [number, number, [number, number][]][] = [
    [
      20.3,
      6.35,
      [
        [-0.72, 0.1],
        [0.72, -0.05],
      ],
    ],
    [
      22.9,
      6.35,
      [
        [-0.72, 0],
        [0.74, 0.1],
      ],
    ],
    [
      25.3,
      6.3,
      [
        [-0.72, -0.08],
        [0.72, 0.05],
      ],
    ],
  ],
  SAKSI: [number, number, number][] = [
    [18.9, 5.1, 0.95],
    [24.1, 4.9, 1],
    [26.6, 5.1, 0.85],
    [13.9, 6.6, 1.15],
    [12.9, 6.5, 1.2],
    [14.8, 6.7, 0.9],
  ];

export function elleSokak(y: Yapi, kot: (x: number, z: number) => number, burada: (q: Nokta) => boolean): ElleEsya {
  const r: ElleEsya = { engeller: [], agac: [], direk: [], duvar: { k: [], s: [] }, oturak: [] };
  /** Yerinde ise d'ye bakan eksende cizer. */
  const koy = (s: number, e: number, d: Nokta, f: (b: Yuz, p: Nokta) => void, engel?: [r: number, h: number]) => {
    const p = koseden(s, e);
    if (!burada(p)) return;
    f(serbest(y, p, d, kot(...p)), p);
    if (engel) r.engeller.push({ x: p[0], z: p[1], r: engel[0], h: engel[1] });
  };
  const zar = (s: number, e: number, t: number) => sabitRastgele(Math.round(s * 10) * 977 + Math.round(e * 10), t);
  const cubuk = (b: Yuz, m: number, o: number, y0: number, y1: number, q: number, renk: number) =>
    b.donel(
      m,
      o,
      [
        [y0, q],
        [y1, q * 0.86],
      ],
      8,
      renk,
    );
  /** Direge bagli yuvarlak ya da dikdortgen levha; iki yuz ayni resim olabilir. */
  const levha = (b: Yuz, ad: LevhaAdi, yk: number, en: number, boy: number, o: number, arka?: LevhaAdi) => {
    b.levha(ad, -en / 2, en / 2, yk - boy / 2, yk + boy / 2, o + 0.016);
    if (arka) b.levha(arka, en / 2, -en / 2, yk - boy / 2, yk + boy / 2, -o - 0.016, [0, 0, -1]);
  };

  for (const [s, e, yon] of LAMBA) {
    const p = koseden(s, e);
    if (!burada(p)) continue;
    r.direk.push([p[0], p[1], Math.atan2(-yon[1], yon[0])]);
    r.engeller.push({ x: p[0], z: p[1], r: 0.1, h: 8 });
  }
  // Saga donulmez levhasi lambanin govdesinde, iki yuzu de ayni; altinda siyah bant
  koy(8.7, -4.3, SOKAK, (b) => {
    levha(b, "sagaDonulmez", 3.75, 0.84, 0.84, 0.1, "sagaDonulmez");
    b.donel(
      0,
      0,
      [
        [0.9, 0.118],
        [1.25, 0.116],
      ],
      10,
      SIYAH,
    );
  });
  koy(-17.6, -4.4, SOKAK, (b) => levha(b, "tekYon", 2.7, 0.95, 0.38, 0.1));
  koy(
    15,
    3.95,
    GUNEY,
    (b) => {
      cubuk(b, 0, 0, 0, 2.75, 0.03, GALVANIZ);
      levha(b, "girilmez", 2.4, 0.62, 0.62, 0.04);
      b.disk(0, 2.4, 0.03, 0.3, [0, 0, -1], 0x8b9092);
    },
    [0.07, 2.7],
  );

  // Cam kumbarasi, duyuru panosu, saha dolabi, gri dolap
  koy(
    -8.9,
    -4.6,
    DOGU,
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
      b.donel(
        0,
        0,
        [
          [0, 0.5],
          [0.1, 0.56],
        ],
        14,
        0x26292b,
      );
      b.disk(0, 1.12, 0.62, 0.13, [0, 0, 1], 0x141516);
      b.kutu(-0.28, 0.28, 0.45, 0.8, 0.5, 0.67, 0xe9ecea);
    },
    [0.66, 1.5],
  );
  koy(
    -10.6,
    -4.1,
    SOKAK,
    (b) => {
      b.kutu(-0.45, 0.45, 0.25, 1.9, -0.11, 0.11, 0x9fbdd0);
      b.kutu(-0.45, 0.45, 0.25, 1.9, -0.11, -0.1, 0x9fbdd0);
      b.levha("bilgi", -0.4, 0.4, 0.42, 1.84, 0.12);
      for (const m of [-0.4, 0.4])
        b.boru(
          [
            [m, 0, 0],
            [m, 0.3, 0],
          ],
          0.03,
          0x6d8796,
        );
    },
    [0.4, 1.9],
  );
  koy(
    -5.1,
    4.7,
    SOKAK,
    (b) => {
      b.kutu(-0.34, 0.34, 0, 0.12, -0.2, 0.2, 0xa9a9a4);
      b.kutu(-0.32, 0.32, 0.12, 1.32, -0.18, 0.18, 0xe2e3df);
      b.kutu(-0.36, 0.36, 1.32, 1.37, -0.22, 0.22, 0xd0d1cd);
      b.kutu(-0.01, 0.01, 0.16, 1.28, 0.17, 0.19, 0x8d908e);
      b.kutu(0.05, 0.1, 0.7, 0.82, 0.17, 0.2, 0x3a3d3f);
    },
    [0.35, 1.35],
  );
  koy(
    40.5,
    -6.3,
    DOGU,
    (b) => {
      b.kutu(-0.55, 0.55, 0, 1.25, -0.22, 0.22, 0x9b9f9f);
      b.kutu(-0.58, 0.58, 1.25, 1.3, -0.25, 0.25, 0x868a8a);
      for (const m of [-0.01, 0.52]) b.kutu(m, m + 0.02, 0.08, 1.2, 0.21, 0.23, 0x6f7373);
    },
    [0.5, 1.3],
  );
  // Kulenin onunde uc galvaniz konteyner ve sari korkuluk
  for (const [s, e, a] of [
    [-10.4, -10, 0.05],
    [-10.7, -11.8, -0.06],
    [-11, -13.6, 0.03],
  ])
    koy(
      s,
      e,
      [SOKAK[0] + a * DOGU[0], SOKAK[1] + a * DOGU[1]],
      (b) => {
        const g = 0x8d9496;
        b.kutu(-0.68, 0.68, 0.2, 1.1, -0.5, 0.5, g);
        b.kutu(-0.68, 0.68, 0.2, 1.1, -0.5, -0.49, g);
        for (const m of [-0.45, 0, 0.45]) b.kutu(m - 0.03, m + 0.03, 0.22, 1.08, 0.5, 0.54, 0x777e80);
        b.kutu(-0.72, 0.72, 1.06, 1.12, -0.54, 0.56, 0x6e7577);
        b.dort(
          b.y.parca,
          [
            [-0.7, 1.12, 0.5],
            [0.7, 1.12, 0.5],
            [0.7, 1.34, -0.5],
            [-0.7, 1.34, -0.5],
          ],
          [0, 1, 0.2],
          new THREE.Color(0x80878a),
        );
        for (const m of [-0.55, 0.55])
          for (const o of [-0.38, 0.38]) b.kutu(m - 0.03, m + 0.03, 0, 0.2, o - 0.09, o + 0.09, SIYAH);
      },
      [0.75, 1.3],
    );
  koy(
    -9.6,
    -11.8,
    SOKAK,
    (b) => {
      for (const m of [-2.6, 0, 2.6]) cubuk(b, m, 0, 0, 0.9, 0.035, 0xe0b31c);
      for (const yk of [0.5, 0.88])
        b.boru(
          [
            [-2.6, yk, 0],
            [2.6, yk, 0],
          ],
          0.03,
          0xe0b31c,
        );
    },
    [0.1, 0.9],
  );

  for (const [s, e] of DUBA)
    koy(
      s,
      e,
      DOGU,
      (b) =>
        b.donel(
          0,
          0,
          [
            [0, 0.2],
            [0.1, 0.19],
            [0.22, 0.13],
            [0.28, 0.06],
            [0.285, 0],
          ],
          9,
          0x8f8d86,
        ),
      [0.17, 0.28],
    );

  // Yagmur suyu izgarasi ve rogar kapaklari
  koy(7.5, 4.9, DOGU, (b) => {
    b.kutu(-1.35, 1.35, 0.004, 0.022, -0.3, 0.3, 0x4a3f36);
    for (let m = -1.28; m < 1.25; m += 0.11) b.kutu(m, m + 0.05, 0.01, 0.028, -0.25, 0.25, 0x15120f);
  });
  for (const [s, e] of [
    [5.2, 0.6],
    [-3.4, 1.4],
    [27, 0.5],
    [-24, -0.6],
  ])
    koy(s, e, DOGU, (b) => {
      b.donel(
        0,
        0,
        [
          [0, 0.36],
          [0.014, 0.36],
          [0.014, 0.3],
          [0.02, 0.3],
          [0.02, 0],
        ],
        18,
        0x6b6a66,
      );
    });

  // Kahve onu: kare mor semsiye, siyah masa ve sandalyeler, saksilar
  koy(
    22,
    5.35,
    BATI,
    (b) => {
      const R = 1.7,
        U = 2.72,
        A = 2.14,
        tepe: V3 = [0, U, 0],
        k: [number, number][] = [
          [-R, R],
          [R, R],
          [R, -R],
          [-R, -R],
        ];
      b.kutu(-0.34, 0.34, 0, 0.2, -0.26, 0.26, 0xe9e9e5);
      cubuk(b, 0, 0, 0.2, U, 0.026, 0xe2e3e0);
      k.forEach((p, i) => {
        const q = k[(i + 1) % 4],
          n: V3 = [(p[0] + q[0]) / 2, 3.4, (p[1] + q[1]) / 2],
          L = Math.hypot(...n),
          N = n.map((v) => v / L) as V3;
        b.levhaUcgen(
          "semsiye",
          [[p[0], A, p[1]], [q[0], A, q[1]], tepe],
          [
            [p[0] / R, p[1] / R],
            [q[0] / R, q[1] / R],
            [0, 0],
          ],
          N,
        );
        const d: V3 = [(p[0] + q[0]) / 2 / R, 0, (p[1] + q[1]) / 2 / R];
        // Sarkan etek; on ve arkada altin yazi
        b.levhaDort(
          "semsiyeEtek",
          [
            [p[0], A - 0.26, p[1]],
            [q[0], A - 0.26, q[1]],
            [q[0], A, q[1]],
            [p[0], A, p[1]],
          ],
          d,
        );
        b.boru(
          [
            [p[0] * 0.97, A + 0.01, p[1] * 0.97],
            [0, U - 0.05, 0],
          ],
          0.012,
          0xb9bbb8,
        );
        b.boru(
          [
            [p[0] * 0.5, (A + U) / 2, p[1] * 0.5],
            [0, 2, 0],
          ],
          0.01,
          0xb9bbb8,
        );
      });
    },
    [0.3, 1],
  );
  for (const [s, e, sandalye] of MASA)
    koy(
      s,
      e,
      BATI,
      (b, p) => {
        b.kutu(-0.34, 0.34, 0.71, 0.74, -0.34, 0.34, 0x202224);
        cubuk(b, 0, 0, 0.03, 0.71, 0.035, SIYAH);
        b.kutu(-0.26, 0.26, 0, 0.03, -0.05, 0.05, SIYAH);
        b.kutu(-0.05, 0.05, 0, 0.03, -0.26, 0.26, SIYAH);
        b.kutu(-0.05, 0.05, 0.74, 0.83, 0.04, 0.12, 0xd9dcdc);
        for (const [m, o] of sandalye) {
          const yn = Math.sign(-m),
            x0 = m - 0.24,
            x1 = m + 0.24,
            renk = zar(s, m, 3) < 0.25 ? 0x9a7f62 : 0x232527;
          b.kutu(x0, x1, 0.42, 0.455, o - 0.23, o + 0.23, renk);
          // Sirt, masanin obur yaninda
          const sm = m - yn * 0.24;
          for (const oo of [-0.18, -0.06, 0.06, 0.18])
            b.boru(
              [
                [sm, 0.44, o + oo],
                [sm - yn * 0.07, 0.86, o + oo],
              ],
              0.018,
              renk,
            );
          b.boru(
            [
              [sm - yn * 0.07, 0.86, o - 0.22],
              [sm - yn * 0.07, 0.86, o + 0.22],
            ],
            0.026,
            renk,
          );
          for (const q of [-0.22, 0.22]) {
            b.boru(
              [
                [sm, 0.66, o + q],
                [m + yn * 0.18, 0.66, o + q],
                [m + yn * 0.2, 0.44, o + q],
              ],
              0.018,
              renk,
            );
            for (const c of [x0 + 0.02, x1 - 0.02])
              b.boru(
                [
                  [c, 0, o + q],
                  [c, 0.43, o + q],
                ],
                0.018,
                renk,
              );
          }
          const w = b.P(m, 0, o);
          r.oturak.push(w[0], w[2], Math.atan2(p[0] - w[0], p[1] - w[2]));
        }
      },
      [0.5, 0.75],
    );
  for (const [s, e, k] of SAKSI)
    koy(
      s,
      e,
      DOGU,
      (b) => {
        b.donel(
          0,
          0,
          [
            [0, 0.15 * k],
            [0.05, 0.16 * k],
            [0.3 * k, 0.24 * k],
            [0.3 * k, 0.27 * k],
            [0.37 * k, 0.27 * k],
            [0.37 * k, 0.22 * k],
          ],
          12,
          0xa8603c,
        );
        b.donel(
          0,
          0,
          [
            [0.33 * k, 0.22 * k],
            [0.335 * k, 0],
          ],
          10,
          0x3d2c1e,
        );
        // Yaprak kumesi: her yaprak bir dortgen
        for (let i = 0; i < 90; i++) {
          const a = zar(s, e, i) * 6.28,
            q = 0.1 + 0.24 * zar(s, e, i + 200),
            h = 0.36 * k + 0.5 * k * zar(s, e, i + 400) * (1.15 - q * 1.6),
            t = a + (zar(s, e, i + 600) - 0.5) * 2,
            u: V3 = [Math.cos(t) * 0.07, 0.03, Math.sin(t) * 0.07],
            v: V3 = [Math.cos(a) * 0.05, 0.08, Math.sin(a) * 0.05],
            c: V3 = [Math.cos(a) * q * k, h, Math.sin(a) * q * k];
          b.dort(
            b.y.parca,
            [
              [c[0] - u[0], c[1] - u[1], c[2] - u[2]],
              [c[0] - v[0], c[1] - v[1], c[2] - v[2]],
              [c[0] + u[0], c[1] + u[1], c[2] + u[2]],
              [c[0] + v[0], c[1] + v[1], c[2] + v[2]],
            ],
            [Math.cos(a) * 0.6, 0.8, Math.sin(a) * 0.6],
            new THREE.Color([0x4b6b2a, 0x5d8034, 0x3c5a24, 0x6f8f3e][i % 4]),
          );
        }
      },
      [0.24, 0.6],
    );

  for (const [s, e, k] of CINAR) {
    const p = koseden(s, e);
    if (!burada(p)) continue;
    r.agac.push([p[0], p[1], k, s]);
    r.engeller.push({ x: p[0], z: p[1], r: 0.18 * k, h: 5 });
  }
  // Seyrek dalli ibreliler: govde ve asagi sarkan dal kumeleri
  for (const [s, e] of CAM)
    koy(
      s,
      e,
      DOGU,
      (b) => {
        const H = 6.6,
          z = (t: number) => zar(s, e, t);
        b.donel(
          0,
          0,
          [
            [-0.1, 0.13],
            [1.2, 0.1],
            [H, 0.015],
          ],
          8,
          0x5c4a3b,
        );
        for (let i = 0; i < 150; i++) {
          const t = Math.pow(i / 150, 0.9),
            h = 1.15 + (H - 1.2) * t,
            L = (1.85 * (1 - t) + 0.22) * (0.65 + 0.5 * z(i)),
            a = i * 2.4 + z(i + 300),
            [c, d] = [Math.cos(a), Math.sin(a)],
            kalk = 0.12 + 0.25 * t,
            uc: V3 = [c * L, h + L * kalk - 0.1, d * L],
            orta: V3 = [c * L * 0.55, h + L * 0.55 * (kalk + 0.12), d * L * 0.55];
          if (i % 3 === 0) b.boru([[0, h, 0], orta, uc], 0.012, 0x5c4a3b);
          for (let j = 0; j < 4; j++) {
            // Ibre demeti: dal boyunca yatik, kenari asagi bakan iki yuz
            const k = 0.3 + j * 0.22,
              m: V3 = [c * L * k, h + L * k * (kalk + 0.08) + 0.02, d * L * k],
              w = 0.34 * (1 - t * 0.5) * (0.8 + 0.5 * z(i * 5 + j)),
              g = a + (z(i * 7 + j) - 0.5) * 1.2,
              [u, v] = [Math.cos(g), Math.sin(g)],
              renk = new THREE.Color([0x3d5540, 0x486349, 0x324836, 0x55704f][(i + j) % 4]);
            for (const yn of [-1, 1])
              b.dort(
                b.y.parca,
                [
                  [m[0] - u * w * 0.5, m[1], m[2] - v * w * 0.5],
                  [m[0] + u * w * 0.7, m[1] + 0.05, m[2] + v * w * 0.7],
                  [m[0] + u * w * 0.5 - v * yn * w * 0.42, m[1] - 0.1, m[2] + v * w * 0.5 + u * yn * w * 0.42],
                  [m[0] - u * w * 0.3 - v * yn * w * 0.36, m[1] - 0.12, m[2] - v * w * 0.3 + u * yn * w * 0.36],
                ],
                [c * 0.35, 0.9, d * 0.35],
                renk,
              );
          }
        }
      },
      [0.14, 5],
    );

  /** Parcalara bolunen cit: her aralik zemini izler; carpisma duvari ekler. */
  const cit = (
    s0: number,
    e0: number,
    s1: number,
    e1: number,
    ara: number,
    h: number,
    f: (b: Yuz, L: number, k: number) => void,
  ) => {
    const n = Math.max(1, Math.round(Math.hypot(s1 - s0, e1 - e0) / ara));
    for (let i = 0; i < n; i++) {
      const a = koseden(s0 + ((s1 - s0) * i) / n, e0 + ((e1 - e0) * i) / n),
        c = koseden(s0 + ((s1 - s0) * (i + 1)) / n, e0 + ((e1 - e0) * (i + 1)) / n),
        L = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (!burada(a)) continue;
      const u: Nokta = [(c[0] - a[0]) / L, (c[1] - a[1]) / L],
        [ya, yc] = [kot(...a), kot(...c)];
      f(serbest(y, a, [-u[1], u[0]], ya), L, yc - ya);
      const o = r.duvar.k.length / 3;
      r.duvar.k.push(a[0], ya - 0.3, a[1], c[0], yc - 0.3, c[1], c[0], yc + h, c[1], a[0], ya + h, a[1]);
      r.duvar.s.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
  };
  // Arsanin pasli tel citi
  cit(21, -7.5, 39.2, -7.5, 2.6, 1.3, (b, L, k) => {
    const P = 0x6a4634;
    b.boru(
      [
        [0, -0.2, 0],
        [0, 1.45, 0],
      ],
      0.032,
      P,
    );
    for (const h of [0.14, 1.34])
      b.boru(
        [
          [0, h, 0],
          [L, h + k, 0],
        ],
        0.02,
        P,
      );
    for (let h = 0.34; h < 1.3; h += 0.2)
      b.boru(
        [
          [0, h, 0],
          [L, h + k, 0],
        ],
        0.005,
        0x7d6455,
      );
    for (let m = 0.2; m < L; m += 0.2)
      b.boru(
        [
          [m, 0.14 + (k * m) / L, 0],
          [m, 1.34 + (k * m) / L, 0],
        ],
        0.005,
        0x7d6455,
      );
  });
  // Sari binanin parmakligi: alcak duvar, dikey cubuklar, ustunde tel cemberler
  cit(39.7, -7.35, 71.4, -7.55, 2.2, 1.7, (b, L, k) => {
    const D = 0x232426,
      d = (m: number) => (k * m) / L,
      w = sivali(0xcbbd98, 2);
    b.dort(
      b.y.siva,
      [
        [0, -0.3, 0.1],
        [L, k - 0.3, 0.1],
        [L, k + 0.42, 0.1],
        [0, 0.42, 0.1],
      ],
      [0, 0, 1],
      new THREE.Color(w.renk),
      [
        [w.kod, 0],
        [w.kod + 1, 0],
        [w.kod + 1, 0.3],
        [w.kod, 0.3],
      ],
    );
    b.dort(
      b.y.siva,
      [
        [0, -0.3, -0.1],
        [L, k - 0.3, -0.1],
        [L, k + 0.42, -0.1],
        [0, 0.42, -0.1],
      ],
      [0, 0, -1],
      new THREE.Color(w.renk),
      [
        [w.kod, 0],
        [w.kod + 1, 0],
        [w.kod + 1, 0.3],
        [w.kod, 0.3],
      ],
    );
    b.dort(
      b.y.parca,
      [
        [0, 0.42, -0.12],
        [L, k + 0.42, -0.12],
        [L, k + 0.42, 0.12],
        [0, 0.42, 0.12],
      ],
      [0, 1, 0],
      new THREE.Color(0xb0a68c),
    );
    b.boru(
      [
        [0, 0.42, 0],
        [0, 1.75, 0],
      ],
      0.035,
      D,
    );
    for (const h of [0.6, 1.5])
      b.boru(
        [
          [0, h, 0],
          [L, h + k, 0],
        ],
        0.018,
        D,
      );
    const n = Math.round(L / 0.145);
    for (let i = 1; i < n; i++)
      b.boru(
        [
          [(L * i) / n, 0.5 + d((L * i) / n), 0],
          [(L * i) / n, 1.62 + d((L * i) / n), 0],
        ],
        0.009,
        D,
      );
    for (let i = 0; i < 4; i++) {
      const c = (L * (i + 0.5)) / 4,
        q: V3[] = [];
      for (let t = 0; t <= 7; t++)
        q.push([c - Math.cos((t / 7) * Math.PI) * 0.29, 1.62 + d(c) + Math.sin((t / 7) * Math.PI) * 0.33, 0]);
      b.boru(q, 0.007, D);
    }
  });
  arsa(y, kot, burada);
  return r;
}

/** Bos arsa: batiya yukselen moloz yigini, kirik beton ve tugla, kuru ot. */
function arsa(y: Yapi, kot: (x: number, z: number) => number, burada: (q: Nokta) => boolean) {
  const [S0, S1, E0, E1] = [20.9, 39.1, -7.9, -34],
    KOD = duvarKodu(KAPLAMA.duz, 2),
    gurultu = (s: number, e: number): number => {
      const k = (a: number, b: number) => sabitRastgele(a * 131 + b * 17 + 9000, 3),
        f = (q: number) => q * q * (3 - 2 * q);
      let t = 0;
      for (const [b, g] of [
        [4.2, 0.62],
        [1.7, 0.28],
        [0.8, 0.1],
      ]) {
        const [u, v] = [s / b, e / b],
          [i, j] = [Math.floor(u), Math.floor(v)],
          [x, z] = [f(u - i), f(v - j)];
        t += g * ((k(i, j) * (1 - x) + k(i + 1, j) * x) * (1 - z) + (k(i, j + 1) * (1 - x) + k(i + 1, j + 1) * x) * z);
      }
      return t;
    },
    yum = (a: number) => {
      const t = Math.min(1, Math.max(0, a));
      return t * t * (3 - 2 * t);
    },
    h = (s: number, e: number) => {
      const on = yum((E0 - e) / 5.5),
        yan = yum((s - S0) / 2.2) * yum((S1 - s) / 2.6) * yum((e - E1) / 3);
      return -0.06 + on * yan * (0.35 + 1.75 * gurultu(s, e));
    },
    yer = (s: number, e: number): [number, number, number] => {
      const p = koseden(s, e);
      return [p[0], kot(...p) + h(s, e), p[1]];
    };
  if (!burada(koseden((S0 + S1) / 2, (E0 + E1) / 2))) return;
  const n = 20,
    m = 28,
    p = Array.from({ length: n + 1 }, (_, i) =>
      Array.from({ length: m + 1 }, (_, j) => yer(S0 + ((S1 - S0) * i) / n, E0 + ((E1 - E0) * j) / m)),
    ),
    RENK = [0xa3937a, 0x94846b, 0xb3a58c, 0x8a7a5e].map((c) => new THREE.Color(c));
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const q = [p[i][j], p[i + 1][j], p[i + 1][j + 1], p[i][j + 1]],
        a = new THREE.Vector3().fromArray(q[2]).sub(new THREE.Vector3().fromArray(q[0])),
        b = new THREE.Vector3().fromArray(q[3]).sub(new THREE.Vector3().fromArray(q[1])),
        N = a.cross(b);
      if (N.y < 0) N.negate();
      N.normalize();
      const uv = [
          [KOD + i, j],
          [KOD + i + 1, j],
          [KOD + i + 1, j + 1],
          [KOD + i, j + 1],
        ],
        ters = kivrim(q) < 0;
      y.siva.dortgen(
        ters ? [q[0], q[3], q[2], q[1]] : q,
        N.toArray(),
        ters ? [uv[0], uv[3], uv[2], uv[1]] : uv,
        RENK[(i * 7 + j * 3 + ((i * j) % 5)) % 4],
      );
    }
  const z = (i: number, t: number) => sabitRastgele(70001 + i, t);
  for (let i = 0; i < 260; i++) {
    const s = S0 + 0.8 + (S1 - S0 - 1.6) * z(i, 1),
      e = E0 - 1 - (E0 - E1 - 3) * Math.pow(z(i, 2), 1.5),
      w = yer(s, e),
      a = z(i, 3) * 6.28,
      b = serbest(y, [w[0], w[2]], [Math.sin(a), Math.cos(a)], w[1]);
    if (i < 130) {
      // Moloz: beton, tugla, kiremit parcasi
      const k = 0.07 + 0.3 * Math.pow(z(i, 4), 3),
        r = new THREE.Color([0xb5b0a5, 0xa04f34, 0xc9c3b5, 0x8f4a32, 0x9b968a, 0xd6d2c6][i % 6]),
        t = (z(i, 5) - 0.5) * 0.9,
        [l, d, g] = [k * (1 + z(i, 6)), k * 0.6, k * (0.7 + z(i, 7) * 0.5)],
        c = (x: number, yy: number, o: number): V3 => [x * Math.cos(t) - yy * Math.sin(t), yy * Math.cos(t) + x * Math.sin(t), o];
      b.dort(y.parca, [c(-l, d, -g), c(l, d, -g), c(l, d, g), c(-l, d, g)], [0, 1, 0], r);
      b.dort(y.parca, [c(-l, -d, g), c(l, -d, g), c(l, d, g), c(-l, d, g)], [0, 0, 1], r);
      b.dort(y.parca, [c(-l, -d, -g), c(l, -d, -g), c(l, d, -g), c(-l, d, -g)], [0, 0, -1], r);
      b.dort(y.parca, [c(l, -d, -g), c(l, -d, g), c(l, d, g), c(l, d, -g)], [1, 0, 0], r);
      b.dort(y.parca, [c(-l, -d, -g), c(-l, -d, g), c(-l, d, g), c(-l, d, -g)], [-1, 0, 0], r);
    } else
      for (let j = 0; j < 9; j++) {
        // Kuru ve yesil ot tutami
        const q = z(i * 9 + j, 8) * 6.28,
          H = 0.25 + 0.55 * z(i * 9 + j, 9),
          [c, d] = [Math.cos(q), Math.sin(q)],
          o = 0.12 * z(i * 9 + j, 10);
        b.dort(
          y.parca,
          [
            [c * o - d * 0.018, -0.02, d * o + c * 0.018],
            [c * o + d * 0.018, -0.02, d * o - c * 0.018],
            [c * (o + H * 0.35) + d * 0.004, H, d * (o + H * 0.35) - c * 0.004],
            [c * (o + H * 0.35) - d * 0.004, H, d * (o + H * 0.35) + c * 0.004],
          ],
          [0, 1, 0],
          new THREE.Color([0x8f8a4a, 0x6f7d36, 0xb3a468, 0x5d7030][(i + j) % 4]),
        );
      }
  }
}
/** Ustten bakinca donus yonu. */
const kivrim = (q: number[][]) => {
  const [a, b, c] = q,
    e1 = [b[0] - a[0], b[2] - a[2]],
    e2 = [c[0] - a[0], c[2] - a[2]];
  return e1[1] * e2[0] - e1[0] * e2[1];
};
