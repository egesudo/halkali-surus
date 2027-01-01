import { beforeAll, expect, test } from "vitest";
import * as THREE from "three";
import { Arac, type Girdi, type TasitAyari, type Yardim } from "../src/oyun/fizik/arac";
import { FizikDunya } from "../src/oyun/fizik/dunya";
import { TASITLAR } from "../src/oyun/arac/tasitlar";
import { sinirDuvarlari } from "../src/oyun/fizik/dunya";
import { SINIR } from "../src/ortak/geo";
import { TakipKamera } from "../src/oyun/kamera";

beforeAll(() => FizikDunya.hazirla());
const DT = 1 / 120,
  bos: Girdi = { gaz: 0, fren: 0, direksiyon: 0, elFreni: false };
function kur(egim: number, ayar: TasitAyari = TASITLAR.sedan.ayar, yardim: Partial<Yardim> = {}, yon = 0) {
  const d = new FizikDunya(),
    B = 4000;
  d.yuzey(
    new Float32Array([-B, -B * egim, -B, B, -B * egim, -B, B, B * egim, B, -B, B * egim, B]),
    new Uint32Array([0, 2, 1, 0, 3, 2]),
  );
  d.adim();
  const a = new Arac(d, ayar, new THREE.Vector3(0, 0, 0), yon);
  Object.assign(a.yardim, yardim);
  return { d, a };
}
const kos = ({ d, a }: ReturnType<typeof kur>, sn: number, g: Partial<Girdi>, her?: () => void) => {
  for (let t = 0; t < sn; t += DT) {
    a.adim({ ...bos, ...g }, DT);
    d.adim();
    her?.();
  }
};

test("konunca egime yatar, siclamaz", () => {
  for (const [e, yon] of [
    [0.2, 0],
    [0.2, Math.PI],
    [0.15, Math.PI / 2],
  ]) {
    const k = kur(e, undefined, {}, yon);
    expect(k.a.yukari.y).toBeCloseTo(1 / Math.hypot(1, e), 2);
    let en = 0;
    kos(k, 1, { elFreni: true }, () => (en = Math.max(en, Math.abs(k.a.konum.y - k.a.konum.z * e))));
    expect(en).toBeLessThan(0.12);
  }
});
test("yokusta frenden cekince destek tutar, desteksiz geri kayar", () => {
  for (const [yokus, en, cok] of [
    [true, 0, 0.1],
    [false, 0.5, 9],
  ] as const) {
    const k = kur(0.2, undefined, { yokus });
    kos(k, 0.2, { elFreni: true });
    kos(k, 0.8, { elFreni: true });
    const p = k.a.konum.clone();
    kos(k, 1.5, {});
    const u = p.distanceTo(k.a.konum);
    expect(u).toBeGreaterThanOrEqual(en);
    expect(u).toBeLessThan(cok);
  }
});
test("el freni %25'te tutar", () => {
  const k = kur(0.25, undefined, { yokus: false });
  kos(k, 1, { elFreni: true });
  const p = k.a.konum.clone();
  kos(k, 10, { elFreni: true });
  expect(p.distanceTo(k.a.konum)).toBeLessThan(0.05);
});
test("butun tasitlar yokusu kalkarak cikar, kalkarken geri kaymaz", () => {
  for (const [ad, egim] of [
    ["sedan", 0.2],
    ["otobus", 0.12],
    ["minibus", 0.18],
    ["kamyonet", 0.16],
    ["motosiklet", 0.2],
  ] as const) {
    const T = TASITLAR[ad as keyof typeof TASITLAR];
    if (!T) continue;
    const k = kur(egim, T.ayar);
    kos(k, 1, { elFreni: true });
    const z = k.a.konum.z;
    let geri = 0;
    kos(k, 8, { gaz: 1 }, () => (geri = Math.min(geri, k.a.konum.z - z)));
    expect(k.a.konum.z - z, ad).toBeGreaterThan(20);
    expect(geri, ad).toBeGreaterThan(-0.25);
  }
});
test("%10 yokusta son hiz duzdekinden dusuk; vites avlanmaz", () => {
  const duz = kur(0);
  kos(duz, 40, { gaz: 1 });
  const k = kur(0.1);
  let degisim = 0,
    v = k.a.motor.vites;
  kos(k, 30, { gaz: 1 }, () => {
    if (k.a.motor.vites !== v) degisim++;
    v = k.a.motor.vites;
  });
  expect(k.a.hizKmh).toBeLessThan(duz.a.hizKmh * 0.85);
  expect(k.a.hizKmh).toBeGreaterThan(50);
  expect(degisim).toBeLessThanOrEqual(4);
});
test("kamera yokusta yere girmez, bakis egimi izler", () => {
  for (const e of [0.2, -0.2]) {
    const k = new THREE.PerspectiveCamera(56, 1.6),
      zemin = (b: THREE.Vector3, y: THREE.Vector3, boy: number) => {
        const p = b.y - b.z * e,
          h = -(y.y - y.z * e);
        return h > 1e-6 && p / h < boy ? p / h : null;
      },
      T = new TakipKamera(k, zemin, TASITLAR.sedan.kamera),
      donus = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, e, 1).normalize());
    T.sifirla({ konum: new THREE.Vector3(), donus, hiz: 10 });
    expect(k.position.y - k.position.z * e).toBeGreaterThan(0.59);
    expect(k.position.z).toBeLessThan(-3);
  }
});

test("birakilan her tasit yokusta durur: konunca da, frenle durunca da", () => {
  for (const ad of ["sedan", "minibus", "otobus", "motosiklet"] as const)
    for (const e of [0.1, 0.2]) {
      const k = kur(e, TASITLAR[ad].ayar);
      if (ad === "motosiklet") expect(k.a.yukari.z).toBeLessThan(-e * 0.8);
      kos(k, 5, {});
      expect(Math.hypot(k.a.konum.x, k.a.konum.z), `${ad} ${e} konunca`).toBeLessThan(0.2);
      k.a.hizVer(5);
      for (let i = 0; i < 400 && k.a.hizKmh > 1; i++) kos(k, DT, { fren: 0.6 });
      const p = k.a.konum.clone();
      kos(k, 5, {});
      expect(p.distanceTo(k.a.konum), `${ad} ${e} frenle`).toBeLessThan(0.35);
    }
});
test("iniste kucuk vites hizi tutar", () => {
  for (const [ad, egim, en] of [
    ["otobus", 0.08, 50],
    ["sedan", 0.08, 42],
  ] as const) {
    const k = kur(-egim, TASITLAR[ad].ayar);
    k.a.hizVer(8);
    kos(k, 20, {});
    expect(k.a.hizKmh, ad).toBeLessThan(en);
  }
});
test("harita duvari en alcak ve en yuksek yerde de tutar", () => {
  for (const y of [0, 130]) {
    const d = new FizikDunya();
    sinirDuvarlari(d);
    d.adim();
    const z = (SINIR.z0 + SINIR.z1) / 2,
      h = d.isin({ x: SINIR.x1 - 10, y: y + 1, z }, { x: 1, y: 0, z: 0 }, 20);
    expect(h?.u, String(y)).toBeCloseTo(9, 0);
  }
});
test("her tasit en dik sokakta (%20) geri geri cikar, duzde geri hizi sakin kalir", () => {
  for (const [ad, t] of Object.entries(TASITLAR)) {
    const k = kur(-0.2, t.ayar);
    kos(k, 0.5, { elFreni: true });
    const z = k.a.konum.z;
    kos(k, 7, { fren: 1 });
    expect(z - k.a.konum.z, ad).toBeGreaterThan(5);
    expect(k.a.hizKmh, ad).toBeGreaterThan(5);
    expect(k.a.yukari.y, ad).toBeGreaterThan(0.95);
    const d = kur(0, t.ayar);
    kos(d, 20, { fren: 1 });
    expect(d.a.hizKmh, ad).toBeLessThan(62);
  }
});
