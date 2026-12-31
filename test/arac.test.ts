import { beforeAll, expect, test } from "vitest";
import * as THREE from "three";
import { FizikDunya, SabitAdim } from "../src/oyun/fizik/dunya";
import { Arac, OTOMOBIL, type Girdi } from "../src/oyun/fizik/arac";
beforeAll(() => FizikDunya.hazirla());
const DT = 1 / 120,
  bos: Girdi = { gaz: 0, fren: 0, direksiyon: 0, elFreni: false };
/** Duz zemin; egim: +z yonunde yukselis orani. */
function kur(yon = 0, egim = 0, hiz = 0) {
  const d = new FizikDunya(),
    B = 4000;
  d.yuzey(
    new Float32Array([-B, -B * egim, -B, B, -B * egim, -B, B, B * egim, B, -B, B * egim, B]),
    new Uint32Array([0, 2, 1, 0, 3, 2]),
  );
  const a = new Arac(d, OTOMOBIL, new THREE.Vector3(0, 0, 0), yon);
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
  g: Partial<Girdi> | ((t: number) => Partial<Girdi>),
  her?: (t: number) => boolean | void,
) => {
  let t = 0;
  for (; t < sn; t += DT) {
    a.adim({ ...bos, ...(typeof g === "function" ? g(t) : g) }, DT);
    d.adim();
    if (her?.(t)) break;
  }
  return t;
};
test("hizlanma, fren ve son hiz gercekci", () => {
  const k = kur(),
    sifirdanYuze = kos(k, 20, { gaz: 1 }, () => k.a.hizKmh >= 100);
  expect(sifirdanYuze).toBeGreaterThan(10);
  expect(sifirdanYuze).toBeLessThan(14);
  const z = k.a.konum.z;
  kos(k, 8, { fren: 1 }, () => k.a.hizKmh < 0.5);
  const dur = k.a.konum.z - z;
  expect(dur).toBeGreaterThan(38);
  expect(dur).toBeLessThan(50);
  expect(Math.abs(k.a.konum.x)).toBeLessThan(0.5);
  const s = kur(0, 0, 150 / 3.6);
  kos(s, 60, { gaz: 1 });
  expect(s.a.hizKmh).toBeGreaterThan(165);
  expect(s.a.hizKmh).toBeLessThan(195);
});
test("viraj siniri 0,88 g; dis yuk artar; ani donuste devrilmez", () => {
  const k = kur(0, 0, 60 / 3.6);
  let en = 0,
    dis = 0,
    ic = 0;
  const v = new THREE.Vector3(),
    o = new THREE.Vector3(),
    s: number[] = [];
  kos(
    k,
    9,
    (t) => ({ direksiyon: Math.min(1, t / 6), gaz: k.a.hizKmh < 58 ? 0.6 : 0.1 }),
    () => {
      k.a.hizVektoru(v);
      s.push(v.x, v.z);
      if (s.length > 120) {
        const n = s.length,
          a = Math.hypot(s[n - 2] - s[n - 62], s[n - 1] - s[n - 61]) / (30 * DT) / 9.81;
        if (a > en) {
          en = a;
          const y = k.a.tekerler.map((q) => q.yuk);
          [ic, dis] = [y[1] + y[3], y[0] + y[2]].sort((p, q) => p - q);
        }
      }
      o.copy(v);
    },
  );
  expect(en).toBeCloseTo(0.88, 1);
  expect(dis).toBeGreaterThan(ic * 1.6);
  const d = kur(0, 0, 60 / 3.6);
  let egik = 1;
  kos(
    d,
    4,
    (t) => ({ direksiyon: t < 1 ? 1 : t < 2 ? -1 : 1 }),
    () => {
      egik = Math.min(egik, d.a.yukari.y);
    },
  );
  expect(egik).toBeGreaterThan(0.9);
});
test("duz gider; yukler agirliga esit; frende one biner", () => {
  const k = kur(0, 0, 100 / 3.6),
    t = () => k.a.tekerler.reduce((a, q) => a + q.yuk, 0);
  kos(k, 7.2, { gaz: 0.35 });
  expect(k.a.konum.z).toBeGreaterThan(190);
  expect(Math.abs(k.a.konum.x)).toBeLessThan(0.5);
  expect(t() / (OTOMOBIL.kutle * 9.81)).toBeGreaterThan(0.98);
  expect(t() / (OTOMOBIL.kutle * 9.81)).toBeLessThan(1.02);
  const on = k.a.tekerler[0].yuk + k.a.tekerler[1].yuk;
  kos(k, 0.8, { fren: 1 });
  expect(k.a.tekerler[0].yuk + k.a.tekerler[1].yuk).toBeGreaterThan(on * 1.2);
});
test("yuzde 8 yokusta el freniyle kaymaz; geri vitese gecer", () => {
  const k = kur(0, 0.08),
    a = k.a.konum.clone();
  kos(k, 10, { elFreni: true });
  expect(k.a.konum.distanceTo(a)).toBeLessThan(0.02);
  const g = kur();
  kos(g, 3, { fren: 1 });
  expect(g.a.konum.z).toBeLessThan(-2);
  expect(g.a.vites).toBe("R");
  kos(g, 4, { gaz: 1 });
  expect(g.a.hizKmh).toBeGreaterThan(10);
  expect(g.a.vites).not.toBe("R");
});
test("30, 60 ve 144 kare/s ayni yere varir", () => {
  const son = [30, 60, 144].map((f) => {
    const k = kur(),
      s = new SabitAdim();
    for (let i = 0; i < f * 10; i++) {
      const t = i / f;
      s.ilerle(1 / f, () => {
        k.a.adim({ ...bos, gaz: 0.8, direksiyon: 0.15 }, DT);
        k.d.adim();
      });
      void t;
    }
    return k.a.araKonum(s.oran).clone();
  });
  expect(son[0].distanceTo(son[1])).toBeLessThan(0.1);
  expect(son[0].distanceTo(son[2])).toBeLessThan(0.1);
  expect(son[0].length()).toBeGreaterThan(50);
});
test("50 km/s ile bordur ve duvar: arac dunyada kalir, ucmaz", () => {
  for (const aci of [0, 0.5, 1.2]) {
    const d = new FizikDunya(),
      B = 400,
      h = 0.15;
    d.yuzey(
      new Float32Array([-B, 0, -B, B, 0, -B, B, 0, 10, -B, 0, 10, B, h, 10, -B, h, 10, B, h, 400, -B, h, 400]),
      new Uint32Array([0, 2, 1, 0, 3, 2, 3, 4, 2, 3, 5, 4, 5, 6, 4, 5, 7, 6]),
    );
    d.yuzey(new Float32Array([-B, 0, 18, B, 0, 18, B, 12, 18, -B, 12, 18]), new Uint32Array([0, 1, 2, 0, 2, 3]));
    const a = new Arac(d, OTOMOBIL, new THREE.Vector3(0, 0, 0), aci);
    for (let i = 0; i < 120; i++) {
      a.adim(bos, DT);
      d.adim();
    }
    a.hizVer(50 / 3.6);
    let y = 0;
    kos({ d, a }, 4, { gaz: 0.5 }, () => {
      y = Math.max(y, a.konum.y);
    });
    expect(Number.isFinite(a.konum.x + a.konum.y + a.konum.z)).toBe(true);
    expect(y).toBeLessThan(1.15);
    expect(a.konum.y).toBeGreaterThan(-0.2);
    expect(a.konum.z).toBeLessThan(18);
    expect(a.yukari.y).toBeGreaterThan(0.6);
  }
});
