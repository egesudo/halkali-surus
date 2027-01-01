// Kucuk duran nesneler: kapi onu esyasi, park ve saha donatimi. Her bicim bir kez kurulur, parcanin tek cizimine eklenir.
// Yerel eksen: ayak yerde, x cephe boyunca, +z disari (kaldirima) bakar.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type G = THREE.BufferGeometry;
export const boya = (g: G, r: number) => {
  const h = g.index ? g.toNonIndexed() : g,
    c = new THREE.Color(r),
    a = new Float32Array(h.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
  h.setAttribute("color", new THREE.BufferAttribute(a, 3));
  h.deleteAttribute("uv");
  return h;
};
/** Kutu: orta x, alt y, orta z. */
export const K = (w: number, h: number, d: number, x: number, y: number, z: number, r: number, rx = 0) =>
  boya(new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y + h / 2, z), r);
export const S = (r1: number, r2: number, h: number, x: number, y: number, z: number, r: number, n = 10) =>
  boya(new THREE.CylinderGeometry(r1, r2, h, n).translate(x, y + h / 2, z), r);
/** Iki nokta arasi boru. */
export const B = (a: number[], b: number[], r: number, renk: number, n = 6) => {
  const A = new THREE.Vector3(...a),
    d = new THREE.Vector3(...b).sub(A),
    L = d.length();
  return boya(
    new THREE.CylinderGeometry(r, r, L, n, 1)
      .translate(0, L / 2, 0)
      .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()))
      .translate(A.x, A.y, A.z),
    renk,
  );
};
export const Y = (r: number, x: number, y: number, z: number, renk: number, ey = 1) =>
  boya(new THREE.IcosahedronGeometry(r, 0).scale(1, ey, 1).translate(x, y, z), renk);
export const H = (R: number, r: number, x: number, y: number, z: number, renk: number, yatay = true, n = 14) => {
  const t = new THREE.TorusGeometry(R, r, 6, n);
  return boya((yatay ? t.rotateX(Math.PI / 2) : t).translate(x, y, z), renk);
};
const AHSAP = 0x9a6a3c,
  DEMIR = 0x4a4f52,
  GALVANIZ = 0xa3a7a8,
  BEYAZ = 0xe9e7e0;
export const dizi = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
const tabure = (x: number, z: number, r = 0x8c5a2e): G[] => [
  K(0.3, 0.04, 0.3, x, 0.4, z, r),
  ...[-0.12, 0.12].flatMap((a) => [-0.12, 0.12].map((b) => K(0.03, 0.4, 0.03, x + a, 0, z + b, 0x6e4522))),
];

/** Bicimler ve kaplayan yaricap (r), yukseklik (h). */
const BICIM = {
  ekmeklik: {
    r: 0.45,
    h: 1.5,
    f: () => [
      K(0.8, 1.42, 0.42, 0, 0.05, 0, 0x7a4f2a),
      K(0.7, 0.62, 0.02, 0, 0.74, 0.21, 0x9fb3b8),
      K(0.7, 0.5, 0.02, 0, 0.14, 0.21, 0x94683a),
      ...dizi(8, (i) =>
        boya(
          new THREE.CapsuleGeometry(0.045, 0.16, 2, 6)
            .rotateX(Math.PI / 2)
            .translate(-0.28 + (i % 4) * 0.18, 0.84 + Math.floor(i / 4) * 0.28, 0.13),
          0xc98a3c,
        ),
      ),
      K(0.84, 0.16, 0.46, 0, 1.46, 0, 0xc8352b),
    ],
  },
  damacana: {
    r: 0.5,
    h: 1,
    f: () =>
      dizi(5, (i) => {
        const x = i < 3 ? -0.34 + i * 0.34 : -0.17 + (i - 3) * 0.34,
          y = i < 3 ? 0 : 0.5;
        return [
          S(0.14, 0.14, 0.34, x, y, 0, 0x7fb0d0),
          S(0.05, 0.13, 0.1, x, y + 0.34, 0, 0x8fbcd8),
          S(0.05, 0.05, 0.05, x, y + 0.44, 0, 0x1f5fa8),
        ];
      }).flat(),
  },
  cicek: {
    r: 0.55,
    h: 0.9,
    f: () =>
      dizi(6, (i) => {
        const x = -0.5 + (i % 3) * 0.5,
          z = i < 3 ? -0.14 : 0.2,
          y = i < 3 ? 0.3 : 0;
        return [
          S(0.13, 0.1, 0.26, x, y, z, 0x6d7478, 8),
          Y(0.17, x, y + 0.34, z, 0x3f7032, 0.8),
          ...dizi(4, (j) =>
            Y(
              0.06,
              x + 0.1 * Math.cos(j * 1.57 + i),
              y + 0.44,
              z + 0.1 * Math.sin(j * 1.57 + i),
              [0xd6336c, 0xf2c037, 0xf3eef0, 0xe2552f, 0xb06ad0, 0xf4a6bd][i],
            ),
          ),
        ];
      })
        .flat()
        .concat([K(1.5, 0.3, 0.3, 0, 0, -0.16, AHSAP)]),
  },
  dondurma: {
    r: 0.55,
    h: 0.95,
    f: () => [
      K(1.05, 0.78, 0.6, 0, 0.06, 0, BEYAZ),
      K(1.07, 0.2, 0.62, 0, 0.3, 0, 0x2d7fc4),
      K(1.0, 0.04, 0.54, 0, 0.84, 0, 0x8fa9b3),
      ...[-0.44, 0.44].flatMap((x) => [-0.22, 0.22].map((z) => S(0.04, 0.04, 0.06, x, 0, z, 0x222222, 6))),
    ],
  },
  gazetelik: {
    r: 0.4,
    h: 1.3,
    f: () => [
      ...[-0.36, 0.36].map((x) => B([x, 0, -0.16], [x, 1.25, 0.02], 0.014, DEMIR)),
      ...dizi(4, (i) => K(0.72, 0.02, 0.12, 0, 0.2 + i * 0.27, 0.05 - i * 0.02, DEMIR)),
      ...dizi(12, (i) =>
        K(
          0.2,
          0.24,
          0.012,
          -0.24 + (i % 3) * 0.24,
          0.22 + Math.floor(i / 3) * 0.27,
          0.07 - Math.floor(i / 3) * 0.02,
          [0xe8e5da, 0xd8d4c6, 0xc64a3a, 0x3d6fa5, 0xe2c04a][(i * 7) % 5],
          -0.2,
        ),
      ),
    ],
  },
  aski: {
    r: 0.7,
    h: 1.6,
    f: () => [
      ...[-0.62, 0.62].flatMap((x) => [
        B([x, 0.06, 0], [x, 1.5, 0], 0.018, GALVANIZ),
        B([x, 0.05, -0.25], [x, 0.05, 0.25], 0.016, GALVANIZ),
      ]),
      B([-0.66, 1.5, 0], [0.66, 1.5, 0], 0.016, GALVANIZ),
      ...dizi(9, (i) =>
        K(
          0.045,
          0.66 + 0.12 * ((i * 3) % 3),
          0.4,
          -0.52 + i * 0.13,
          0.76 - 0.12 * ((i * 3) % 3),
          0,
          [0x7c2f3b, 0x2c3e57, 0xd8cfbd, 0x566b4a, 0xb7873f, 0x3a3a40, 0x8e5a78, 0xc7c2b6, 0x31586b][i],
        ),
      ),
    ],
  },
  lastik: {
    r: 0.45,
    h: 0.9,
    f: () => [
      ...dizi(4, (i) => H(0.24, 0.1, -0.12 + 0.02 * (i % 2), 0.1 + i * 0.2, 0, 0x1b1b1c)),
      H(0.24, 0.1, 0.36, 0.33, 0.06, 0x1b1b1c, false),
      S(0.13, 0.13, 0.03, -0.12, 0.72, 0, 0x8b8f92, 12),
    ],
  },
  merdiven: {
    r: 0.55,
    h: 1.9,
    f: () => [
      ...[-0.2, 0.2].flatMap((x) => [
        B([x, 0, 0.28], [x * 0.8, 1.8, 0], 0.02, GALVANIZ),
        B([x, 0, -0.28], [x * 0.8, 1.8, 0], 0.016, GALVANIZ),
      ]),
      ...dizi(5, (i) => K(0.38 - i * 0.02, 0.03, 0.09, 0, 0.3 + i * 0.33, 0.23 - i * 0.05, GALVANIZ)),
      ...dizi(3, (i) => S(0.15, 0.11, 0.26, 0.55, i * 0.09, 0, [0x2f6fb0, 0xc0392b, 0xe0b030][i], 10)),
      ...[0, 1].map((i) => B([-0.45 + i * 0.06, 0, -0.1], [-0.5 + i * 0.1, 1.35, -0.25], 0.014, AHSAP)),
    ],
  },
  cuval: {
    r: 0.5,
    h: 0.7,
    f: () =>
      dizi(4, (i) => [
        K(0.5, 0.17, 0.34, -0.14, i * 0.16, 0, [0xb5432c, 0x2f6a8c, 0xc79a35, 0x547a3b][i]),
        K(0.3, 0.02, 0.2, -0.14, i * 0.16 + 0.155, 0, BEYAZ),
      ])
        .flat()
        .concat([S(0.17, 0.15, 0.34, 0.34, 0, 0.02, 0x9fb7c0), Y(0.14, 0.34, 0.33, 0.02, 0xb98a4a, 0.4)]),
  },
  sepet: {
    r: 0.5,
    h: 1.1,
    f: () => [
      ...[-0.3, 0.3].map((x) => S(0.2, 0.2, 0.8, x, 0, 0, DEMIR, 8)),
      ...dizi(9, (i) =>
        Y(
          0.1,
          -0.34 + (i % 3) * 0.1,
          0.84 + 0.06 * (i % 2),
          -0.1 + Math.floor(i / 3) * 0.1,
          [0xe23b3b, 0x2f7fd0, 0xf2c530][i % 3],
        ),
      ),
      ...dizi(6, (i) =>
        B(
          [0.22 + (i % 3) * 0.08, 0.8, (i % 2) * 0.1],
          [0.2 + (i % 3) * 0.1, 1.1, (i % 2) * 0.14],
          0.016,
          [0xd8512f, 0x3a8a4d, 0x7a4fb0][i % 3],
        ),
      ),
    ],
  },
  tabureler: {
    r: 0.75,
    h: 0.75,
    f: () => [
      S(0.3, 0.3, 0.03, 0, 0.52, 0, 0xb9bdbd, 16),
      S(0.03, 0.03, 0.52, 0, 0, 0, DEMIR, 6),
      S(0.18, 0.2, 0.03, 0, 0, 0, DEMIR, 12),
      ...tabure(-0.55, 0.1),
      ...tabure(0.52, 0.16),
      ...tabure(0.05, -0.52),
      ...[-0.1, 0.09].flatMap((x) => [
        S(0.055, 0.045, 0.012, x, 0.55, 0.03, BEYAZ),
        S(0.026, 0.02, 0.08, x, 0.562, 0.03, 0x9a2f12, 8),
      ]),
    ],
  },
  /** Berberin donen direginin duran hali: duvara asili. */ berber: {
    r: 0.15,
    h: 2.4,
    f: () => [
      K(0.1, 0.5, 0.06, 0, 1.75, -0.02, GALVANIZ),
      S(0.11, 0.11, 0.06, 0, 1.62, 0.13, 0xd6d9da, 14),
      S(0.11, 0.11, 0.06, 0, 2.3, 0.13, 0xd6d9da, 14),
      ...dizi(6, (i) => S(0.085, 0.085, 0.105, 0, 1.68 + i * 0.104, 0.13, [0xc8202a, 0xf2f2ee, 0x1d4f9c][i % 3], 14)),
      Y(0.1, 0, 2.4, 0.13, 0xe9eced),
    ],
  },
  tezgah: {
    r: 0.95,
    h: 1,
    f: () =>
      dizi(8, (i) => {
        const x = -0.78 + (i % 4) * 0.52,
          u = Math.floor(i / 4),
          z = 0.22 - u * 0.44,
          y = 0.5 + u * 0.22,
          r = [0xc9302c, 0x6a9a34, 0xe08a1e, 0x8e2a4e, 0xd9b52b, 0x4d7a2e, 0xb5451f, 0x7b3f86][i];
        return [
          K(0.5, 0.04, 0.42, x, y, z, 0x8a6a42),
          K(0.5, 0.12, 0.02, x, y, z + 0.21, 0xa9855a),
          ...dizi(9, (j) => Y(0.07, x - 0.16 + (j % 3) * 0.16, y + 0.1, z - 0.12 + Math.floor(j / 3) * 0.12, r)),
        ];
      })
        .flat()
        .concat([K(2.06, 0.5, 0.06, 0, 0, 0.36, 0x6e5636), K(2.06, 0.7, 0.06, 0, 0, -0.36, 0x6e5636)]),
  },
  bank: {
    r: 0.8,
    h: 0.85,
    f: () => [
      ...[-0.62, 0.62].flatMap((x) => [K(0.06, 0.42, 0.44, x, 0, 0, DEMIR), K(0.06, 0.46, 0.05, x, 0.42, -0.22, DEMIR, -0.15)]),
      ...[-0.15, -0.02, 0.11].map((z) => K(1.55, 0.04, 0.11, 0, 0.42, z, AHSAP)),
      ...[0.58, 0.72].map((y) => K(1.55, 0.1, 0.035, 0, y, -0.24, AHSAP)),
    ],
  },
  kaydirak: {
    r: 1.6,
    h: 2.6,
    f: () => [
      ...[-0.5, 0.5].flatMap((x) => [-1.15, -0.15].map((z) => B([x, 0, z], [x, 2.35, z], 0.05, 0x2f6fb0))),
      K(1.06, 0.06, 1.06, 0, 1.3, -0.65, 0xe0b030),
      ...[-0.5, 0.5].map((x) => K(0.04, 0.55, 1, x, 1.4, -0.65, 0xd23b32)),
      boya(new THREE.ConeGeometry(0.95, 0.5, 4).rotateY(Math.PI / 4).translate(0, 2.6, -0.65), 0xd23b32),
      boya(new THREE.BoxGeometry(0.56, 0.04, 2.3).rotateX(0.58).translate(0, 0.76, 0.8), 0x3f9b57),
      ...[-0.29, 0.29].map((x) => boya(new THREE.BoxGeometry(0.04, 0.2, 2.3).rotateX(0.58).translate(x, 0.84, 0.8), 0x2f7d45)),
      ...dizi(5, (i) => B([-0.34, 0.22 + i * 0.24, -1.55 + i * 0.09], [0.34, 0.22 + i * 0.24, -1.55 + i * 0.09], 0.025, DEMIR)),
      ...[-0.34, 0.34].map((x) => B([x, 0, -1.62], [x, 1.4, -1.15], 0.03, DEMIR)),
    ],
  },
  salincak: {
    r: 1.9,
    h: 2.3,
    f: () => [
      B([-1.7, 2.2, 0], [1.7, 2.2, 0], 0.045, 0xd23b32),
      ...[-1.6, 1.6].flatMap((x) => [-0.8, 0.8].map((z) => B([x, 0, z], [x, 2.2, 0], 0.04, 0xe0b030))),
      ...[-0.75, 0.75].flatMap((x) => [
        ...[-0.22, 0.22].map((d) => B([x + d, 0.5, 0], [x + d, 2.18, 0], 0.01, DEMIR, 4)),
        K(0.48, 0.035, 0.2, x, 0.48, 0, 0x1f2224),
      ]),
    ],
  },
  tahterevalli: {
    r: 1.5,
    h: 0.9,
    f: () => [
      boya(new THREE.BoxGeometry(2.8, 0.07, 0.2).rotateZ(0.16).translate(0, 0.52, 0), 0xe0b030),
      B([-0.01, 0, -0.18], [0, 0.5, 0], 0.04, 0x2f6fb0),
      B([0.01, 0, 0.18], [0, 0.5, 0], 0.04, 0x2f6fb0),
      ...[-1, 1].map((q) => B([q * 1.05, 0.52 + q * 0.17, 0], [q * 1.05, 0.85 + q * 0.17, 0], 0.025, 0xd23b32)),
    ],
  },
  yayli: {
    r: 0.45,
    h: 0.9,
    f: () => [
      ...dizi(4, (i) => H(0.1, 0.018, 0, 0.06 + i * 0.07, 0, DEMIR, true, 10)),
      K(0.2, 0.32, 0.72, 0, 0.34, 0, 0xe86a3a),
      K(0.14, 0.36, 0.18, 0, 0.6, 0.28, 0xe86a3a),
      B([-0.2, 0.78, 0.22], [0.2, 0.78, 0.22], 0.02, 0x2f6fb0),
    ],
  },
  sporKurek: {
    r: 0.9,
    h: 1.3,
    f: () => [
      S(0.16, 0.16, 0.03, 0, 0, 0, DEMIR, 12),
      B([0, 0, 0], [0, 1.15, 0], 0.055, 0x2c7a4b),
      ...[-0.34, 0.34].map((x) => B([x, 0.3, 0.2], [x, 0.95, -0.1], 0.03, 0xe0b030)),
      B([-0.36, 0.95, -0.1], [0.36, 0.95, -0.1], 0.03, 0xe0b030),
      ...[-0.34, 0.34].map((x) => K(0.14, 0.03, 0.34, x, 0.28, 0.24, 0x1f2224)),
    ],
  },
  sporCevir: {
    r: 0.7,
    h: 1.7,
    f: () => [
      B([0, 0, 0], [0, 1.6, 0], 0.06, 0x2c7a4b),
      ...[-0.42, 0.42].flatMap((x) => [
        H(0.28, 0.022, x, 1.3, 0.04, 0xe0b030, false, 18),
        B([x - 0.28, 1.3, 0.04], [x + 0.28, 1.3, 0.04], 0.014, 0xe0b030),
      ]),
      B([-0.42, 1.3, 0], [0.42, 1.3, 0], 0.03, 0x2c7a4b),
    ],
  },
  /** Sekiz musluklu, kubbeli; cevresinde tas oturaklar. */ sadirvan: {
    r: 2.3,
    h: 3.9,
    f: () => [
      S(2.15, 2.25, 0.12, 0, 0, 0, 0xb9b3a6, 8),
      S(0.95, 0.95, 1.05, 0, 0.12, 0, 0xe2dccf, 16),
      S(1.03, 1.03, 0.09, 0, 1.15, 0, 0xcfc8ba, 16),
      S(0.9, 0.9, 0.02, 0, 1.225, 0, 0x6fa3b0, 16),
      ...dizi(8, (i) => {
        const a = (i * Math.PI) / 4,
          [s, c] = [Math.sin(a), Math.cos(a)],
          [s2, c2] = [Math.sin(a + Math.PI / 8), Math.cos(a + Math.PI / 8)];
        return [
          S(0.07, 0.08, 2.6, s2 * 1.95, 0.12, c2 * 1.95, 0xd9d2c4, 10),
          B([s * 0.94, 0.72, c * 0.94], [s * 1.1, 0.7, c * 1.1], 0.02, 0xc9a552),
          S(0.17, 0.15, 0.3, s * 1.6, 0.12, c * 1.6, 0xcfc8ba, 10),
        ];
      }).flat(),
      S(2.3, 2.3, 0.2, 0, 2.72, 0, 0xe2dccf, 8),
      boya(
        new THREE.SphereGeometry(1.9, 20, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1).translate(0, 2.92, 0),
        0x7d8f94,
      ),
      S(0.02, 0.05, 0.3, 0, 3.94, 0, 0xc9a552, 8),
      Y(0.07, 0, 4.2, 0, 0xc9a552),
    ],
  },
  /** Cami kapisinda, yuzu +z. */ ayakkabilik: {
    r: 0.95,
    h: 1.5,
    f: () => [
      K(0.04, 1.5, 0.36, -0.88, 0, 0, AHSAP),
      K(0.04, 1.5, 0.36, 0.88, 0, 0, AHSAP),
      K(1.8, 1.5, 0.02, 0, 0, -0.17, 0x7c5430),
      ...dizi(5, (k) => K(1.74, 0.03, 0.36, 0, 0.08 + k * 0.34, 0, AHSAP)),
      ...dizi(4, (k) =>
        dizi(6, (i) =>
          (k * 5 + i * 3) % 7 < 4
            ? [-0.055, 0.055].map((a) =>
                K(
                  0.085,
                  0.07,
                  0.24,
                  -0.72 + i * 0.29 + a,
                  0.11 + k * 0.34,
                  0.02,
                  [0x2a2522, 0x5a3a22, 0xe4e2dc, 0x23324f][(k + i) % 4],
                ),
              )
            : [],
        ).flat(),
      ).flat(),
    ],
  },
  kameriye: {
    r: 2.2,
    h: 3,
    f: () => [
      ...[-1.5, 1.5].flatMap((x) => [-1.5, 1.5].map((z) => K(0.13, 2.3, 0.13, x, 0, z, AHSAP))),
      boya(new THREE.ConeGeometry(2.7, 1, 4).rotateY(Math.PI / 4).translate(0, 2.78, 0), 0x8d3b2a),
      K(1.5, 0.06, 0.8, 0, 0.72, 0, AHSAP),
      ...[-0.5, 0.5].map((x) => K(0.08, 0.72, 0.6, x, 0, 0, 0x6e4522)),
      ...[-0.85, 0.85].flatMap((z) => [
        K(1.6, 0.05, 0.32, 0, 0.42, z, AHSAP),
        ...[-0.6, 0.6].map((x) => K(0.08, 0.42, 0.26, x, 0, z, 0x6e4522)),
      ]),
    ],
  },
  /** Cemberi +z yonune, sahanin icine bakar. */ pota: {
    r: 0.25,
    h: 3.9,
    f: () => [
      B([0, 0, -0.1], [0, 3.1, -0.1], 0.085, 0x2f4f7a, 10),
      B([0, 3.05, -0.1], [0, 3.2, 1.05], 0.06, 0x2f4f7a, 8),
      B([0, 2.2, -0.1], [0, 3.1, 0.9], 0.04, 0x2f4f7a, 6),
      K(1.8, 1.05, 0.04, 0, 2.9, 1.12, 0xeceeee),
      K(0.62, 0.05, 0.05, 0, 3.5, 1.13, 0xc8352b),
      K(0.62, 0.05, 0.05, 0, 3.06, 1.13, 0xc8352b),
      ...[-0.29, 0.29].map((x) => K(0.05, 0.46, 0.05, x, 3.07, 1.13, 0xc8352b)),
      H(0.23, 0.016, 0, 3.05, 1.4, 0xe0582a, true, 16),
      ...dizi(8, (i) => {
        const a = (i * Math.PI) / 4;
        return B(
          [0.22 * Math.cos(a), 3.04, 1.4 + 0.22 * Math.sin(a)],
          [0.13 * Math.cos(a + 0.5), 2.62, 1.4 + 0.13 * Math.sin(a + 0.5)],
          0.006,
          BEYAZ,
          3,
        );
      }),
    ],
  },
  /** Hali saha kalesi, 5 x 2 m. */ kale: {
    r: 0.1,
    h: 2,
    f: () => [
      ...[-2.5, 2.5].flatMap((x) => [
        B([x, 0, 0], [x, 2.05, 0], 0.055, 0xf0f0ec, 8),
        B([x, 2.05, 0], [x, 2.05, -0.7], 0.025, 0xd6d8d6),
        B([x, 2.05, -0.7], [x, 0, -1.3], 0.025, 0xd6d8d6),
      ]),
      B([-2.5, 2.05, 0], [2.5, 2.05, 0], 0.055, 0xf0f0ec, 8),
      ...dizi(14, (i) => B([-2.3 + i * 0.354, 2.05, -0.7], [-2.3 + i * 0.354, 0, -1.3], 0.007, 0xdfe2e0, 3)),
      ...dizi(5, (i) => B([-2.5, 1.8 - i * 0.4, -0.78 - i * 0.115], [2.5, 1.8 - i * 0.4, -0.78 - i * 0.115], 0.007, 0xdfe2e0, 3)),
    ],
  },
  /** Tenis ve voleybol filesi, birim uzunluk: x yonunde olceklenir. */ file: {
    r: 0.1,
    h: 1.1,
    f: () => [
      ...[-0.5, 0.5].map((x) => K(0.006, 1.1, 0.08, x, 0, 0, 0x2f5f45)),
      K(1, 0.07, 0.03, 0, 1, 0, BEYAZ),
      ...dizi(6, (i) => K(1, 0.012, 0.01, 0, 0.16 + i * 0.14, 0, 0x2b2f31)),
      ...dizi(40, (i) => K(0.0012, 0.86, 0.01, -0.49 + i * 0.0251, 0.12, 0, 0x2b2f31)),
    ],
  },
} satisfies Record<string, { r: number; h: number; f: () => G[] }>;
export type NesneAdi = keyof typeof BICIM;
export const NESNELER = Object.keys(BICIM) as NesneAdi[];
export const nesneOlcu = (ad: NesneAdi) => ({ r: BICIM[ad].r, h: BICIM[ad].h });
const bellek = new Map<NesneAdi, G>();
export function nesneGeo(ad: NesneAdi): G {
  let g = bellek.get(ad);
  if (!g) bellek.set(ad, (g = mergeGeometries(BICIM[ad].f().map((q) => (q.index ? q.toNonIndexed() : q)))!));
  return g;
}
/** ad, x, y (mutlak ya da parcaya goreli), z, aci, x olcegi, renk carpani. */
export type NesneYeri = [ad: NesneAdi, x: number, y: number, z: number, aci: number, olcek?: number];
/** Hepsini tek geometride toplar; liste bossa undefined. */
export function nesneBirlestir(l: NesneYeri[]): G | undefined {
  if (!l.length) return;
  const m = new THREE.Matrix4(),
    o = new THREE.Matrix4();
  return mergeGeometries(
    l.map(([ad, x, y, z, a, k = 1]) =>
      nesneGeo(ad)
        .clone()
        .applyMatrix4(
          m
            .makeRotationY(a)
            .multiply(o.makeScale(k, 1, 1))
            .setPosition(x, y, z),
        ),
    ),
  )!;
}
