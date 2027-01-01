// Cephelerde tekrarlanan parcalarin geometrileri. Yerel eksen: x saga, y yukari, z disa.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const nx = (g: THREE.BufferGeometry) => (g.index ? g.toNonIndexed() : g);
type Kutu = [x: number, y: number, z: number, w: number, h: number, d: number, renk?: number];
function boya(g: THREE.BufferGeometry, renk: number) {
  const c = new THREE.Color(renk),
    n = g.attributes.position.count,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return g;
}
const kutu = ([x, y, z, w, h, d, r = 0xffffff]: Kutu) => boya(new THREE.BoxGeometry(w, h, d).translate(x, y, z), r);
const birles = (l: THREE.BufferGeometry[]) => mergeGeometries(l.map((g) => (g.index ? g : g)))!;
const PVC = 0xeceeed,
  DEMIR = 0x34383b,
  BETON = 0xb9b4a8,
  SARI = 0xd6a514;

/** 1 x 1 aciklik icin cerceve; olcek ile buyur. kanat: dikey kayit sayisi. */
function cerceve(kanat: number, renk: number, denizlik: boolean) {
  const k = 0.05,
    l: Kutu[] = [
      [0, 0.5 - k / 2, 0, 1, k, 0.07, renk],
      [0, -0.5 + k / 2, 0, 1, k, 0.07, renk],
      [-0.5 + k / 2, 0, 0, k, 1 - 2 * k, 0.07, renk],
      [0.5 - k / 2, 0, 0, k, 1 - 2 * k, 0.07, renk],
    ];
  for (let i = 1; i < kanat; i++) l.push([i / kanat - 0.5, 0, 0.005, k * 0.9, 1 - 2 * k, 0.075, renk]);
  if (denizlik) l.push([0, -0.52, 0.11, 1.1, 0.03, 0.26, 0xcac5ba]);
  return birles(l.map(kutu));
}

export type ParcaAdi =
  | "pencere"
  | "kapi"
  | "kucuk"
  | "vitrin"
  | "giris"
  | "demir"
  | "duvar"
  | "kapali"
  | "parmaklik"
  | "klima"
  | "canak"
  | "camasir"
  | "saksi"
  | "tente"
  | "kepenk"
  | "kutu"
  | "gunes"
  | "baca"
  | "gazKutusu"
  | "camKorkuluk"
  | "camli"
  | "camPano"
  | "sove"
  | "fabrika";
/** Balkonlar 1 m genislikte cizilir ve ene gore uzar; derinlik 1,15 m. */
export function parcaGeometrileri(): Record<ParcaAdi, THREE.BufferGeometry> {
  const D = 1.15,
    doseme: Kutu = [0, -0.075, D / 2, 1, 0.15, D, BETON];
  const demir = (): Kutu[] => [
    [0, 1.02, D - 0.03, 1, 0.045, 0.05, DEMIR],
    [0, 0.1, D - 0.03, 1, 0.03, 0.03, DEMIR],
    ...Array.from({ length: 19 }, (_, i): Kutu => [(i + 0.5) / 19 - 0.5, 0.55, D - 0.03, 0.0055, 0.9, 0.016, DEMIR]),
    ...[-1, 1].flatMap((s): Kutu[] => [
      [s * 0.492, 1.02, D / 2, 0.016, 0.045, D, DEMIR],
      [s * 0.492, 0.1, D / 2, 0.01, 0.03, D, DEMIR],
      ...Array.from({ length: 7 }, (_, i): Kutu => [s * 0.492, 0.55, (i + 0.5) * (D / 7.4), 0.006, 0.9, 0.016, DEMIR]),
    ]),
  ];
  const korkuluk: Kutu[] = [
    [0, 0.5, D - 0.06, 1, 1, 0.12],
    [-0.48, 0.5, D / 2 - 0.06, 0.04, 1, D - 0.12],
    [0.48, 0.5, D / 2 - 0.06, 0.04, 1, D - 0.12],
    [0, 1.02, D - 0.06, 1.015, 0.05, 0.17, 0xcac5ba],
  ];
  const camasir = [0x2f5f9e, 0xe8e6df, 0xb4433c, 0xe9d9a0, 0x3d3f45, 0x9fc0c9, 0xe8e6df].map((r, i): Kutu => [
    -0.42 + i * 0.14,
    -0.27 - (i % 3) * 0.04,
    0,
    0.115,
    0.52 + (i % 3) * 0.1,
    0.012,
    r,
  ]);
  const saksi: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) {
    const x = -0.375 + i * 0.25;
    saksi.push(boya(new THREE.CylinderGeometry(0.1, 0.075, 0.17, 7, 1, true).translate(x, 0.085, 0), 0xa65c3a));
    for (let j = 0; j < 4; j++)
      saksi.push(
        nx(
          boya(
            new THREE.IcosahedronGeometry(0.068 + 0.014 * (j % 3), 0)
              .scale(1, 0.8, 1)
              .translate(x + 0.075 * Math.cos(j * 1.6 + i), 0.22 + 0.04 * (j % 3), 0.075 * Math.sin(j * 1.6 + i)),
            j === 2 ? 0xb52b3a : [0x43602f, 0x547339, 0x38522b][j % 3],
          ),
        ),
      );
  }
  const klima: Kutu[] = [
    [0, 0, 0.17, 0.82, 0.56, 0.3, 0xdedfdc],
    [0, -0.31, 0.15, 0.7, 0.03, 0.34, 0x8c8f90],
    [0.33, -0.55, 0.03, 0.03, 0.6, 0.03, 0xd8d5cc],
  ];
  const canak = new THREE.SphereGeometry(0.62, 16, 5, 0, Math.PI * 2, 0, 0.62).rotateX(-Math.PI / 2).translate(0, 0, 0.62),
    ters = canak.clone();
  {
    const s = ters.index!.array as Uint16Array;
    for (let i = 0; i < s.length; i += 3) [s[i], s[i + 1]] = [s[i + 1], s[i]];
    const n = ters.attributes.normal.array;
    for (let i = 0; i < n.length; i++) n[i] *= -1;
  }
  const tente = () => {
    const g = new THREE.BufferGeometry(),
      k: number[] = [],
      c: number[] = [],
      S = 14;
    const q = (a: number[], b: number[], u: number[], v: number[], r: THREE.Color) => {
      k.push(...a, ...b, ...u, ...a, ...u, ...v);
      for (let i = 0; i < 6; i++) c.push(r.r, r.g, r.b);
    };
    for (let i = 0; i < S; i++) {
      const a = i / S - 0.5,
        b = (i + 1) / S - 0.5,
        r = new THREE.Color(i % 2 ? 0xf2efe6 : 0xffffff),
        kt = i % 2 ? 1 : 0;
      const rr = kt ? r : new THREE.Color(1, 1, 1);
      if (kt) rr.setRGB(2.5, 2.5, 2.5);
      q([a, -0.42, 1], [b, -0.42, 1], [b, 0, 0], [a, 0, 0], rr);
      q([a, -0.62, 1.01], [b, -0.62, 1.01], [b, -0.42, 1], [a, -0.42, 1], rr);
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(k, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((k.length / 3) * 2), 2));
    g.computeVertexNormals();
    return g;
  };
  return {
    pencere: cerceve(2, PVC, true),
    kapi: cerceve(3, PVC, false),
    kucuk: cerceve(1, PVC, true),
    vitrin: cerceve(3, 0x3a3d40, false),
    giris: birles([
      cerceve(2, 0x4a3a2c, false),
      ...[-0.25, 0.25].flatMap((x) => [
        kutu([x, -0.3, 0.01, 0.4, 0.3, 0.05, 0x4a3a2c]),
        ...[-0.12, 0, 0.12].map((o) => kutu([x + o, 0.16, 0.03, 0.012, 0.6, 0.02, 0x2b2622])),
      ]),
    ]),
    demir: birles([doseme, ...demir()].map(kutu)),
    duvar: birles([doseme, ...korkuluk].map(kutu)),
    kapali: birles(
      [
        doseme,
        ...korkuluk,
        [0, 2.72, D / 2, 1, 0.1, D] as Kutu,
        ...[-0.485, -0.245, 0, 0.245, 0.485].map((x): Kutu => [x, 1.86, D - 0.06, 0.018, 1.64, 0.06, PVC]),
        [0, 2.64, D - 0.06, 1, 0.07, 0.06, PVC] as Kutu,
        [0, 1.08, D - 0.06, 1, 0.06, 0.065, PVC] as Kutu,
        ...[-0.485, 0.485].flatMap((x): Kutu[] => [
          [x, 1.86, D / 2, 0.012, 1.64, 0.05, PVC],
          [x, 2.64, D / 2, 0.012, 0.07, D, PVC],
        ]),
      ].map(kutu),
    ),
    // Cam balkon: metal kupeste ve dikmeler; cami camPano olarak ayri cizilir
    camKorkuluk: birles(
      [
        doseme,
        [0, 1.06, D - 0.05, 1, 0.05, 0.06, 0xb9bdbf] as Kutu,
        [0, 0.06, D - 0.05, 1, 0.1, 0.05, 0x8b9093] as Kutu,
        ...[-0.49, 0, 0.49].map((x): Kutu => [x, 0.55, D - 0.05, 0.012, 0.98, 0.05, 0xb9bdbf]),
        ...[-0.49, 0.49].flatMap((x): Kutu[] => [[x, 1.06, D / 2, 0.018, 0.05, D - 0.1, 0xb9bdbf]]),
      ].map(kutu),
    ),
    // Katlanir cam balkon: korkulugun ustu de cam, araliklari ince
    camli: birles(
      [
        doseme,
        [0, 1.06, D - 0.05, 1, 0.07, 0.07, 0xc9cccd] as Kutu,
        [0, 0.06, D - 0.05, 1, 0.1, 0.05, 0x8b9093] as Kutu,
        [0, 2.68, D - 0.05, 1, 0.08, 0.08, 0xc9cccd] as Kutu,
        [0, 2.74, D / 2, 1, 0.06, D, BETON] as Kutu,
        ...[-0.495, -0.25, 0, 0.25, 0.495].map((x): Kutu => [x, 1.87, D - 0.05, 0.006, 1.6, 0.03, 0xaeb4b6]),
        ...[-0.494, 0.494].flatMap((x): Kutu[] => [
          [x, 1.06, D / 2, 0.012, 0.07, D - 0.1, 0xc9cccd],
          [x, 2.68, D / 2, 0.012, 0.08, D - 0.1, 0xc9cccd],
        ]),
      ].map(kutu),
    ),
    camPano: new THREE.PlaneGeometry(1, 1),
    sove: birles(
      (
        [
          [0, 0.535, 0.02, 1.16, 0.09, 0.06],
          [0, -0.535, 0.03, 1.2, 0.07, 0.09],
          [-0.54, 0, 0.02, 0.08, 1, 0.06],
          [0.54, 0, 0.02, 0.08, 1, 0.06],
        ] as Kutu[]
      ).map(kutu),
    ),
    fabrika: birles([
      kutu([0, 0, 0, 1, 1, 0.05, 0xb4b8b9]),
      ...Array.from({ length: 11 }, (_, i) => kutu([0, -0.46 + i * 0.092, 0.03, 0.98, 0.018, 0.03, 0x8d9294])),
      kutu([0, 0.53, 0.08, 1.06, 0.1, 0.2, 0x7b8082]),
      kutu([-0.51, 0, 0.02, 0.03, 1, 0.1, 0x6d7274]),
      kutu([0.51, 0, 0.02, 0.03, 1, 0.1, 0x6d7274]),
    ]),
    parmaklik: birles(
      [
        ...Array.from({ length: 10 }, (_, i): Kutu => [(i + 0.5) / 10 - 0.5, 0, 0.05, 0.011, 1.02, 0.016, DEMIR]),
        [0, 0.42, 0.05, 1.04, 0.022, 0.02, DEMIR] as Kutu,
        [0, 0, 0.05, 1.04, 0.022, 0.02, DEMIR] as Kutu,
        [0, -0.42, 0.05, 1.04, 0.022, 0.02, DEMIR] as Kutu,
      ].map(kutu),
    ),
    klima: birles([
      ...klima.map(kutu),
      boya(new THREE.CylinderGeometry(0.2, 0.2, 0.012, 18).rotateX(Math.PI / 2).translate(-0.12, 0, 0.325), 0x55595b),
    ]),
    canak: birles([
      boya(canak.toNonIndexed(), 0xd2d3d0),
      boya(ters.toNonIndexed(), 0xb9bab7),
      nx(kutu([0, 0, 0.32, 0.02, 0.02, 0.64, 0x8c8f90])),
      nx(kutu([0, 0, 0.64, 0.06, 0.06, 0.1, 0x55595b])),
      nx(kutu([0, -0.35, -0.02, 0.04, 0.7, 0.04, 0x8c8f90])),
    ]),
    camasir: birles([kutu([0, 0, 0, 1, 0.008, 0.008, 0xcfcfcf]), ...camasir.map(kutu)]),
    saksi: birles(saksi.map(nx)),
    tente: tente(),
    kepenk: birles([kutu([0, 0, 0.09, 1, 0.26, 0.2, 0x9a9b99]), kutu([0, -0.15, 0.09, 1, 0.03, 0.05, 0x6d6f70])]),
    kutu: kutu([0, 0, 0, 1, 1, 1]),
    gunes: birles([
      nx(boya(new THREE.BoxGeometry(1.9, 0.07, 1.1).rotateX(0.7).translate(0, 0.55, 0.3), 0x1c2b3d)),
      nx(boya(new THREE.CylinderGeometry(0.24, 0.24, 1.9, 14).rotateZ(Math.PI / 2).translate(0, 1.15, -0.25), 0xd9dad8)),
      nx(kutu([-0.8, 0.45, -0.25, 0.05, 0.9, 0.05, 0x8c8f90])),
      nx(kutu([0.8, 0.45, -0.25, 0.05, 0.9, 0.05, 0x8c8f90])),
    ]),
    baca: birles([
      nx(kutu([0, 0.5, 0, 0.55, 1, 0.45, 0xb9a48f])),
      nx(kutu([0, 1.03, 0, 0.68, 0.07, 0.58, 0x9b9890])),
      ...[-0.13, 0.13].map((x) => nx(boya(new THREE.CylinderGeometry(0.08, 0.08, 0.35, 8).translate(x, 1.2, 0), 0x77797a))),
    ]),
    gazKutusu: birles(
      [
        [0, 0, 0.1, 0.42, 0.5, 0.2, SARI],
        [0, 0.27, 0.1, 0.46, 0.03, 0.24, 0xb58a0f],
        [0.1, -0.45, 0.06, 0.035, 0.42, 0.035, SARI],
      ].map((k) => kutu(k as Kutu)),
    ),
  };
}
