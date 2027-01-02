import * as THREE from "three";
import { beforeAll, expect, test } from "vitest";
import { glbOku } from "./glb";
import { Hasar, PARCALAR } from "../src/oyun/arac/hasar";
import { KopanParcalar } from "../src/oyun/arac/kopan";
import { TASITLAR } from "../src/oyun/arac/tasitlar";
import { Arac, type Girdi } from "../src/oyun/fizik/arac";
import { ADIM, FizikDunya } from "../src/oyun/fizik/dunya";
import { zeminTutusu } from "../src/oyun/fizik/zemin";

beforeAll(() => FizikDunya.hazirla());
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z),
  BOS: Girdi = { gaz: 0, fren: 0, direksiyon: 0, elFreni: false },
  T = TASITLAR.deville;
function kur(bozuk?: Hasar, hiz = 0) {
  const f = new FizikDunya();
  f.kutu(0, -0.5, 0, 3000, 1, 3000);
  const a = new Arac(f, T.ayar, V(0, 0, 0), 0);
  a.bozuk = bozuk?.tekerler;
  for (let i = 0; i < 240; i++) {
    a.adim({ ...BOS, elFreni: true }, ADIM);
    f.adim();
  }
  if (hiz) a.hizVer(hiz);
  return {
    a,
    f,
    kos(sn: number, g: (a: Arac) => Partial<Girdi>) {
      for (let t = 0; t < sn; t += ADIM) {
        a.adim({ ...BOS, ...g(a) }, ADIM);
        f.adim();
      }
    },
  };
}
/** Sol on tekere yandan agir darbe. */
const solOn = (guc = 12) => {
  const h = new Hasar();
  h.ekle(V(1, 0.5, 1.9), V(-1, 0, 0), guc, T);
  return h;
};

test("zemin: her teker kendi izine gore tutar; biri izde biri karda iki ayri deger", () => {
  const izde = zeminTutusu(0, 0, 1, 0, 1, 0),
    karda = zeminTutusu(0, 0, 1, 0, 0, 1);
  expect(izde).not.toBe(karda);
  expect(izde.tutus).toBeGreaterThan(karda.tutus + 0.1);
  expect(izde.direnc).toBeLessThan(karda.direnc - 0.008);
  // Gece donunca buz izdedir
  expect(zeminTutusu(0, 0, 1, 1, 1, 2).tutus).toBeLessThan(zeminTutusu(0, 0, 1, 1, 0, 3).tutus);
});
test("arac dort tekerin zeminini ayri ayri sorar", () => {
  const { a } = kur(),
    sorulan = new Set<number>();
  a.zemin = (_x, _z, _y, i) => (sorulan.add(i), zeminTutusu(0, 0));
  a.adim(BOS, ADIM);
  expect([...sorulan].sort()).toEqual([0, 1, 2, 3]);
});
test("hafif darbe tekeri bozmaz, agir darbe yalniz yakin tekeri bozar; sinirlar asilmaz, onarinca duzelir", () => {
  const hafif = solOn(2.5);
  expect(hafif.tekerler.every((t) => t.toe === 0 && t.yay === 1)).toBe(true);
  const h = solOn();
  for (let i = 0; i < 6; i++) h.ekle(V(1, 0.5, 1.9), V(-1, 0, 0), 14, T);
  const bozuk = h.tekerler.filter((t) => t.toe !== 0);
  expect(bozuk).toHaveLength(1);
  expect(Math.abs(bozuk[0].toe)).toBeLessThanOrEqual(0.06);
  expect(Math.abs(bozuk[0].kamber)).toBeLessThanOrEqual(0.08);
  expect(bozuk[0].yay).toBeGreaterThanOrEqual(0.7);
  expect(bozuk[0].sonum).toBeGreaterThanOrEqual(0.4);
  h.onar();
  expect(h.tekerler.every((t) => t.toe === 0 && t.kamber === 0 && t.yay === 1 && t.sonum === 1)).toBe(true);
});
test("carpilmis arac bir yana ceker; direksiyon biraz egik tutulunca duz gider", () => {
  const surus = (h?: Hasar) => {
      const k = kur(h, 14);
      k.kos(4, (a) => ({ gaz: a.hizKmh < 50 ? 0.5 : 0.1 }));
      return k.a.konum.x;
    },
    saglam = surus(),
    bozuk = surus(solOn());
  expect(Math.abs(saglam)).toBeLessThan(0.5);
  expect(Math.abs(bozuk)).toBeGreaterThan(1.2);
  expect(Math.abs(bozuk)).toBeLessThan(20);
  const k = kur(solOn(), 14);
  let d = 0,
    once = 0;
  k.kos(8, (a) => {
    const x = a.konum.x,
      vx = (x - once) / ADIM;
    once = x;
    d += Math.max(-0.004, Math.min(0.004, -(x * 0.1 + vx * 0.25) - d));
    return { gaz: a.hizKmh < 50 ? 0.5 : 0.1, direksiyon: d };
  });
  expect(Math.abs(k.a.konum.x)).toBeLessThan(1.5);
  expect(Math.abs(d)).toBeGreaterThan(0.005);
});
test("en agir hasarda arac gene surulur, durur, devrilmez", () => {
  const h = new Hasar();
  for (const t of T.ayar.tekerler) for (let i = 0; i < 5; i++) h.ekle(V(t.x, 0.5, t.z), V(-Math.sign(t.x), 0, 0.2), 14, T);
  const k = kur(h);
  k.kos(8, () => ({ gaz: 1 }));
  expect(k.a.hizKmh).toBeGreaterThan(55);
  let en = 99;
  // Durunca ayni pedal geri vitese alir
  k.kos(8, (a) => ((en = Math.min(en, a.hizKmh)), { fren: en > 1 ? 1 : 0, elFreni: en <= 1 }));
  expect(en).toBeLessThan(1);
  expect(V(0, 1, 0).applyQuaternion(k.a.donus).y).toBeGreaterThan(0.97);
});
test("parca: hafif vurus koparmaz, ust uste vurus koparir; kapi aynayi da goturur; ayrilmamis modelde kopmaz", () => {
  const h = new Hasar(),
    on = () => h.ekle(V(0, 0.5, 2.8), V(0, 0, -1), 5, T);
  expect(on()).toEqual([]);
  expect(on()).toEqual([]);
  expect(on()).toEqual(["onTampon"]);
  expect(on()).toEqual([]);
  expect(on()).toEqual(["kaput"]);
  expect(h.ekle(V(1, 0.6, -0.3), V(-1, 0, 0), 14, T)).toEqual(["solKapi", "solAyna"]);
  expect(h.kopan).toBe(0b0101101);
  h.onar();
  expect(h.kopan).toBe(0);
  expect(new Hasar().ekle(V(0, 0.5, 2.2), V(0, 0, -1), 14, TASITLAR.sedan)).toEqual([]);
});
test("kopan parca yere duser, en cok alti tane durur, 20 saniyede kalkar", () => {
  const f = new FizikDunya();
  f.kutu(0, -0.5, 0, 200, 1, 200);
  const k = new KopanParcalar(f, () => new THREE.Box3(V(-0.6, 0.85, 1), V(0.6, 1, 2.7)));
  const o = () => ({
    parca: PARCALAR[2],
    tasit: { ad: "deville" as const, renk: new THREE.Color(), no: 1, hasar: new Hasar() },
    konum: V(0, 0, 0),
    donus: new THREE.Quaternion(),
    hiz: V(0, 0, 5),
  });
  for (let i = 0; i < 9; i++) k.dogur(o());
  expect(k.liste).toHaveLength(6);
  for (let i = 0; i < 5 * 120; i++) {
    f.adim();
    k.guncelle(ADIM);
  }
  for (const q of k.liste) {
    expect(q.b.translation().y).toBeGreaterThan(0);
    expect(q.b.translation().y).toBeLessThan(1);
    expect(Math.hypot(q.b.linvel().x, q.b.linvel().z)).toBeLessThan(0.6);
  }
  k.ciz((d, M) => {
    expect(d.parca).toBe("kaput");
    expect(M.elements.every(Number.isFinite)).toBe(true);
  });
  k.guncelle(16);
  expect(k.liste).toHaveLength(0);
});
test("DeVille modelinin uc ayrintisinda da butun parcalar ayridir; baska modelde kopan parca yoktur", async () => {
  for (const s of ["yuksek", "dusuk", "uzak"]) {
    const g = await glbOku(`tasit-${s}`),
      say = (ad: string) => {
        const uv = (g.scene.getObjectByName(`${ad}-opak`) as THREE.Mesh).geometry.attributes.uv,
          l = new Set<number>();
        for (let i = 0; i < uv.count; i++) l.add(Math.floor(uv.getY(i) * 16));
        return [...l].sort();
      };
    expect(say("deville")).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    // 8: donen direksiyon
    expect(say("sedan")).toEqual([0, 8]);
    expect(say("minibus")).toEqual([0]);
  }
});
