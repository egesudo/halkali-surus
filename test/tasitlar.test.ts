import { beforeAll, expect, test } from "vitest";
import * as THREE from "three";
import { Arac, type Girdi } from "../src/oyun/fizik/arac";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { readFileSync } from "node:fs";
import { FizikDunya } from "../src/oyun/fizik/dunya";
import { TASITLAR, type TasitAdi } from "../src/oyun/arac/tasitlar";
beforeAll(() => FizikDunya.hazirla());
const DT = 1 / 120,
  bos: Girdi = { gaz: 0, fren: 0, direksiyon: 0, elFreni: false };
function kur(ad: TasitAdi, hiz = 0) {
  const d = new FizikDunya(),
    B = 3000;
  d.yuzey(new Float32Array([-B, 0, -B, B, 0, -B, B, 0, B, -B, 0, B]), new Uint32Array([0, 2, 1, 0, 3, 2]));
  const a = new Arac(d, TASITLAR[ad].ayar, new THREE.Vector3(), 0);
  for (let i = 0; i < 240; i++) {
    a.adim({ ...bos, elFreni: true }, DT);
    d.adim();
  }
  if (hiz) a.hizVer(hiz);
  return { d, a };
}
const kos = (
  { d, a }: ReturnType<typeof kur>,
  sn: number,
  g: (t: number) => Partial<Girdi>,
  her?: (t: number) => boolean | void,
) => {
  let t = 0;
  for (; t < sn; t += DT) {
    a.adim({ ...bos, ...g(t) }, DT);
    d.adim();
    if (her?.(t)) break;
  }
  return t;
};
const tut = (a: Arac, kmh: number) => (a.hizKmh < kmh ? { gaz: Math.min(1, 0.15 + (kmh - a.hizKmh) * 0.25) } : { fren: 0 });
/** [0–50 sn, 50–0 m, donus capi m, 0,4 g'de yatma derecesi] sinif araliklari. */
const SINIF: Record<TasitAdi, [number, number][]> = {
  sedan: [
    [3, 5],
    [10, 14],
    [9.8, 11.8],
    [1, 4],
  ],
  taksi: [
    [3, 5],
    [10, 14],
    [9.8, 11.8],
    [1, 4],
  ],
  hatchback: [
    [3.2, 5.5],
    [10, 14],
    [9.2, 11.2],
    [1, 4],
  ],
  minibus: [
    [5, 8.5],
    [11, 16],
    [11.5, 14.8],
    [1.2, 5],
  ],
  ambulans: [
    [5, 8.5],
    [11, 16],
    [11.5, 14.8],
    [1.2, 5],
  ],
  otobus: [
    [11, 20],
    [13, 20],
    [18, 24],
    [1.2, 5.5],
  ],
  kamyonet: [
    [4.5, 8.5],
    [11, 16],
    [10.5, 13.5],
    [1, 5],
  ],
  deville: [
    [3, 6],
    [11, 16],
    [11, 15],
    [1.2, 6],
  ],
  motosiklet: [
    [3.8, 7],
    [10.5, 16],
    [4, 6.5],
    [18, 26],
  ],
};
test.each(Object.keys(SINIF) as TasitAdi[])("%s: hizlanma, fren, donus capi ve yatma sinifinda", (ad) => {
  const h = kur(ad),
    sn = kos(
      h,
      40,
      () => ({ gaz: 1 }),
      () => h.a.hizKmh >= 50,
    ),
    dur0 = h.a.konum.y;
  const z = h.a.konum.z;
  h.a.motor.vites = Math.min(3, h.a.a.vitesler.length);
  kos(
    h,
    12,
    () => ({ fren: 1 }),
    () => h.a.hizKmh < 0.6,
  );
  const m = h.a.konum.z - z;
  const c = kur(ad);
  let x0 = Infinity,
    x1 = -Infinity;
  kos(
    c,
    45,
    () => ({ direksiyon: 1, ...tut(c.a, 7) }),
    (t) => {
      if (t > 12) {
        x0 = Math.min(x0, c.a.konum.x);
        x1 = Math.max(x1, c.a.konum.x);
      }
    },
  );
  const cap = x1 - x0 + TASITLAR[ad].olcu.en * (ad === "motosiklet" ? 0.5 : 1);
  // 36 km/s ile 0,4 g'lik viraj: yaricap 25,5 m
  const y = kur(ad, 10),
    yatik: number[] = [];
  let dir = 0.1;
  const av = () => y.a.govde.angvel().y;
  let dik = 1;
  kos(
    y,
    9,
    () => {
      const hedef = (0.4 * 9.81) / 10;
      dir = Math.max(0, Math.min(1, dir + (hedef - av()) * 0.02));
      return { direksiyon: dir, ...tut(y.a, 36) };
    },
    (t) => {
      dik = Math.min(dik, y.a.yukari.y);
      if (t > 6) yatik.push(y.a.a.yatma ? y.a.yatis : Math.acos(Math.min(1, y.a.yukari.y)));
    },
  );
  const der = (yatik.reduce((p, q) => p + Math.abs(q), 0) / yatik.length) * 57.3,
    o = [sn, m, cap, der];
  console.log(ad, o.map((q) => q.toFixed(1)).join(" | "), "y", dur0.toFixed(2));
  o.forEach((q, i) => {
    expect(q, `${ad} olcu ${i}`).toBeGreaterThan(SINIF[ad][i][0]);
    expect(q, `${ad} olcu ${i}`).toBeLessThan(SINIF[ad][i][1]);
  });
  expect(dik).toBeGreaterThan(0.9);
  h.d.kapat();
  c.d.kapat();
  y.d.kapat();
});
test("motosiklet ani manevrada ve frende devrilmez, sola donerken sola yatar", () => {
  const k = kur("motosiklet", 50 / 3.6);
  let dik = 1,
    en = 0;
  kos(
    k,
    1.5,
    () => ({ direksiyon: 1, gaz: 0.3 }),
    () => {
      en = Math.max(en, k.a.yatis);
    },
  );
  expect(en).toBeGreaterThan(0.3);
  expect(k.a.konum.x).toBeGreaterThan(1);
  kos(
    k,
    5,
    (t) => ({ direksiyon: t % 2 < 1 ? -1 : 1, fren: t > 3 ? 1 : 0 }),
    () => {
      dik = Math.min(dik, k.a.yukari.y);
    },
  );
  expect(dik).toBeGreaterThan(0.93);
  k.d.kapat();
});
test("agir tasit 50 km/s ile savrulmaz; ani direksiyonda ayakta kalir", () => {
  for (const ad of ["otobus", "minibus", "kamyonet"] as const) {
    const k = kur(ad, 50 / 3.6);
    let dik = 1;
    kos(
      k,
      5,
      (t) => ({ direksiyon: t < 1.5 ? 1 : -1, gaz: 0.2 }),
      () => {
        dik = Math.min(dik, k.a.yukari.y);
      },
    );
    expect(dik, ad).toBeGreaterThan(0.93);
    k.d.kapat();
  }
});
test("modeller: ucgen siniri, teker yerleri ayarla ayni, plaka ve surucu var", async () => {
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder }),
    b = JSON.parse(readFileSync("public/varlik/model/tasit.json", "utf8")),
    no = (a: string) => b.palet.findIndex((q: { ad: string }) => q.ad === a);
  // Ana arac sahnede tek ve hep yakin oldugu icin daha ayrintilidir
  for (const [s, en, ana] of [
    ["yuksek", 60000, 72000],
    ["dusuk", 12000, 22000],
    ["uzak", 5000, 9000],
  ] as const) {
    const l = (await io.read(`public/varlik/model/tasit-${s}.glb`)).getRoot().listMeshes();
    for (const t of Object.values(TASITLAR)) {
      const u = (k: string) =>
          (l
            .find((m) => m.getName() === `${t.model}-${k}`)
            ?.listPrimitives()[0]
            .getIndices()!
            .getCount() ?? 0) / 3,
        n = t.ayar.tekerler.length;
      expect(u("opak")).toBeGreaterThan(300);
      expect(u("opak") + u("cam") + n * u("teker"), `${t.ad} ${s}`).toBeLessThanOrEqual(t.model === "deville" ? ana : en);
      const uv = l
          .find((m) => m.getName() === `${t.model}-opak`)!
          .listPrimitives()[0]
          .getAttribute("TEXCOORD_0")!,
        var_ = new Set<number>(),
        e: number[] = [];
      for (let i = 0; i < uv.getCount(); i++) var_.add(Math.floor(uv.getElement(i, e)[0] * 64));
      for (const a of ["boya", "levha", "giysi"]) expect(var_.has(no(a)), `${t.ad} ${s} ${a}`).toBe(true);
    }
  }
  for (const t of Object.values(TASITLAR)) {
    const m = b.modeller[t.model],
      y = Object.values(m.teker) as number[][];
    expect(y.length).toBe(t.ayar.tekerler.length);
    for (const q of t.ayar.tekerler)
      expect(
        y.some((p) => Math.hypot(p[0] - q.x, p[1] - q.r, p[2] - q.z) < 0.02),
        `${t.ad} teker`,
      ).toBe(true);
    expect(m.levhalar.some((q: { ad: string }) => q.ad === "plaka")).toBe(true);
  }
});
