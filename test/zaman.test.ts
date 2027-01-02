import { expect, test } from "vitest";
import * as THREE from "three";
import { ayarCoz, ILK_AYAR } from "../src/oyun/ayarlar";
import { binaKareleri, lambaDokusu } from "../src/oyun/goruntu/gece";
import { GUNES } from "../src/oyun/goruntu/isik";
import { Alisma } from "../src/oyun/goruntu/pozlama";
import { trafikSaati, gunesYonu, ILK_SAAT, isikDurumu, saatYaz, Zaman } from "../src/oyun/zaman";

test("gunes: sabah dogudan, ogle guneyden, ilk saatte gorseldeki yerinde", () => {
  const s = gunesYonu(7.5),
    o = gunesYonu(13.07),
    a = gunesYonu(18.5),
    g = gunesYonu(0);
  expect(s.x).toBeGreaterThan(0.9);
  expect(s.y).toBeGreaterThan(0.1);
  expect(Math.abs(o.x)).toBeLessThan(0.01);
  expect(o.z).toBeGreaterThan(0.4);
  expect(a.x).toBeLessThan(-0.9);
  expect(g.y).toBeLessThan(-0.5);
  expect(s.length()).toBeCloseTo(1, 5);
  expect(gunesYonu(ILK_SAAT).angleTo(GUNES)).toBeLessThan(0.05);
});
test("isik: gun boyunca kesintisiz degisir, gece lamba yanar, gunduz soner", () => {
  let e = isikDurumu(0);
  for (let h = 0.02; h < 24; h += 0.02) {
    const d = isikDurumu(h);
    expect(Math.abs(d.guc - e.guc)).toBeLessThan(0.2);
    expect(Math.abs(d.poz - e.poz)).toBeLessThan(0.05);
    expect(Math.abs(d.lamba - e.lamba)).toBeLessThan(0.1);
    if (d.yon.angleTo(e.yon) > 0.05) expect(d.guc + e.guc).toBeLessThan(0.02);
    expect(d.yon.y > 0 || d.guc < 0.6).toBe(true);
    e = d;
  }
  expect(isikDurumu(22).lamba).toBe(1);
  expect(isikDurumu(13).lamba).toBe(0);
  expect(isikDurumu(21).ev).toBeGreaterThan(isikDurumu(3).ev);
  expect(isikDurumu(13).ev).toBe(0);
  expect(saatYaz(ILK_SAAT)).toBe("10:45");
  expect(saatYaz(24)).toBe("00:00");
  const z = new Zaman(23.99);
  z.ilerle(10);
  expect(z.saat).toBeLessThan(1);
  z.akis = false;
  const s = z.saat;
  z.ilerle(100);
  expect(z.saat).toBe(s);
});
test("lamba dokusu: en parlak yer lambanin altidir, yon lambayi gosterir, kenarda sifirdir", () => {
  const v = lambaDokusu([{ x: 11, y: 0.5, z: -7 }], 0, 0),
    n = Math.sqrt(v.length / 4),
    al = (x: number, z: number) => [...v.slice((Math.floor(z / 2 + n / 2) * n + Math.floor(x / 2 + n / 2)) * 4).slice(0, 4)];
  const [e, dx, , y] = al(11, -7);
  expect(e).toBeGreaterThan(0.95);
  expect(y / e).toBeCloseTo(0.5, 3);
  expect(Math.abs(dx / e) * 20).toBeLessThan(1.5);
  const u = al(1, -7);
  expect(u[0]).toBeLessThan(0.4);
  expect((u[1] / u[0]) * 20).toBeCloseTo(10, 0);
  for (let i = 0; i < n; i++) expect(v[i * 4] + v[i * n * 4]).toBe(0);
  const kenar = lambaDokusu([{ x: 159, y: 0, z: 0 }], 0, 0);
  for (let i = 0; i < n; i++) expect(kenar[(i * n + n - 1) * 4]).toBe(0);
  expect(THREE.DataUtils.toHalfFloat(1)).toBe(15360);
});
test("lamba isigi binanin arkasina gecmez, lambaya bakan cepheyi aydinlatir", () => {
  const l = [{ x: 0.5, y: 0, z: 0.5 }],
    dolu = binaKareleri(
      [
        [
          [6, -8],
          [16, -8],
          [16, 8],
          [6, 8],
        ],
      ],
      0,
      0,
    ),
    v = lambaDokusu(l, 0, 0, undefined, 0, 1, dolu),
    n = Math.sqrt(v.length / 4),
    al = (x: number, z: number) => v[(Math.floor(z / 2 + n / 2) * n + Math.floor(x / 2 + n / 2)) * 4];
  expect(al(7, 1)).toBeGreaterThan(0.1);
  expect(al(19, 1)).toBe(0);
  expect(al(-19, 1)).toBeGreaterThan(0);
});
test("goz alismasi sinirlar icinde kalir; aydinliga karanliktan hizli alisir", () => {
  const a = new Alisma();
  for (let i = 0; i < 600; i++) a.adim(0.02, 0.01, 0.4);
  expect(a.carpan).toBeCloseTo(1.35, 2);
  const once = a.carpan;
  a.adim(0.1, 10, 0.4);
  const hizli = once - a.carpan;
  for (let i = 0; i < 600; i++) a.adim(0.02, 10, 0.4);
  expect(a.carpan).toBeCloseTo(0.75, 2);
  a.adim(0.1, 0.01, 0.4);
  expect(a.carpan - 0.75).toBeLessThan(hizli);
  expect(a.adim(0.1, NaN, 0.4)).toBeLessThan(1.35);
  expect(a.adim(0.1, 0, 0.4)).toBe(a.carpan);
});
test("ayar: bozuk kayit ilk degerlere doner, iyi kayit korunur", () => {
  expect(ayarCoz(null)).toEqual({ ...ILK_AYAR, saat: undefined });
  expect(ayarCoz("{bozuk")).toEqual(ILK_AYAR);
  expect(ayarCoz('{"kalite":"ultra","ses":9,"saat":-3,"hava":"toString"}')).toEqual({ ...ILK_AYAR, saat: undefined });
  expect(ayarCoz('{"kalite":"orta","ses":0.2,"saat":21.5,"akis":false,"hava":"sisli"}')).toEqual({
    kalite: "orta",
    ses: 0.2,
    saat: 21.5,
    akis: false,
    hava: "sisli",
    mevsim: "oto",
    yardim: true,
    vites: "oto",
    yogunluk: "normal",
    gosterge: false,
    // Eski kayitta bu ayar yoktur: acik gelir
    ayna: true,
  });
  expect(ayarCoz('{"ayna":false}').ayna).toBe(false);
  expect(ayarCoz("null")).toEqual(expect.objectContaining({ kalite: "oto" }));
});
test("trafik sabah ve aksam dorukta, gece az; yogunluk secimi saklanir", () => {
  expect(trafikSaati(18)).toBeGreaterThan(trafikSaati(13));
  expect(trafikSaati(8)).toBeGreaterThan(trafikSaati(11));
  expect(trafikSaati(3)).toBeLessThan(0.3);
  expect(trafikSaati(24)).toBeCloseTo(trafikSaati(0), 2);
  expect(ayarCoz('{"yogunluk":"yogun"}').yogunluk).toBe("yogun");
  expect(ayarCoz('{"yogunluk":"toString"}').yogunluk).toBe("normal");
});
