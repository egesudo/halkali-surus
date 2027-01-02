import { existsSync, readdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as THREE from "three";
import { beforeAll, expect, test } from "vitest";
import { Arac } from "../src/oyun/fizik/arac";
import { ADIM, FizikDunya } from "../src/oyun/fizik/dunya";
import { Hasar } from "../src/oyun/arac/hasar";
import type { Baglam } from "../src/oyun/sistem/baglam";
import { Denetim } from "../src/oyun/sistem/denetim";
import { Olaylar } from "../src/oyun/sistem/olaylar";
import { EtkiSistemi } from "../src/oyun/sistem/etki";
import { FizikSistemi } from "../src/oyun/sistem/fizik";
import { TASITLAR } from "../src/oyun/arac/tasitlar";

beforeAll(() => FizikDunya.hazirla());
const BOS = { gaz: 0, fren: 0, direksiyon: 0, elFreni: false };
test("carpma bir kez sayilir: ezige giden siddet yitirilen hiz kadardir", () => {
  const f = new FizikDunya();
  f.kutu(0, -0.5, 0, 200, 0.5, 200);
  f.kutu(0, 1, 9, 20, 2, 1);
  const arac = new Arac(f, TASITLAR.sedan.ayar, new THREE.Vector3(0, 0, 0), 0),
    siddet: number[] = [],
    hasar = new Hasar();
  hasar.ekle = (_y, _n, s) => (siddet.push(s), []);
  const b = {
      f,
      s: new THREE.Group(),
      secici: { basamak: "dusuk" },
      kapatilacak: [],
      sayac: 1,
      olaylar: new Olaylar(),
      cevre: {
        hazir: () => true,
        arazi: { oku: () => 0 },
        hafifEsya: () => [],
        esya: { gorsel: () => [new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()] },
      },
      park: { fizik() {}, govdeden() {} },
      takip: {},
      oy: { arac, konum: arac.konum, kimlik: { ad: "sedan", hasar } },
    } as unknown as Baglam,
    fizik = new FizikSistemi(b, { inisAdimi() {} } as unknown as Denetim, new EtkiSistemi(b));
  for (let i = 0; i < 90; i++) fizik.adim(BOS);
  arac.hizVer(6);
  let en = 0,
    son = 6;
  for (let i = 0; i < 1.6 / ADIM; i++) {
    fizik.adim(BOS);
    const v = arac.govde.linvel().z;
    if (son - v > 0.3) en += son - v;
    son = v;
  }
  expect(siddet).toHaveLength(1);
  expect(siddet[0]).toBeGreaterThan(en * 0.8);
  expect(siddet[0]).toBeLessThan(en * 1.25);
});
test("yayayken yola donmek geride kalan araci onarmaz; aractayken onarir", () => {
  const hasar = new Hasar(),
    oy = { arac: undefined as object | undefined, kimlik: { hasar } },
    dur = new Error("gerisi gerekmez"),
    b = {
      oy: new Proxy(oy, {
        get(o, k) {
          if (k === "konum") throw dur;
          return Reflect.get(o, k);
        },
      }),
      etkilesim: { birak() {} },
    };
  const don = () => expect(() => Denetim.prototype.yolaDon.call({ b } as unknown as Denetim)).toThrow();
  hasar.ekle(new THREE.Vector3(0, 0.5, 2), new THREE.Vector3(0, 0, -1), 6);
  don();
  expect(hasar.izler).toHaveLength(1);
  oy.arac = {};
  don();
  expect(hasar.izler).toHaveLength(0);
});
test("yola donen arac birinci vitestedir", () => {
  const f = new FizikDunya(),
    a = new Arac(f, TASITLAR.sedan.ayar, new THREE.Vector3(0, 0, 0), 0);
  a.motor.vites = 5;
  a.yerlestir(new THREE.Vector3(0, 0, 0), 0);
  expect(a.motor.vites).toBe(1);
});
test("ham harita dosyalarinda haritaci adi ve hesabi yoktur", () => {
  const d = "veri/ham";
  if (!existsSync(d)) return;
  for (const ad of readdirSync(d).filter((q) => q.endsWith(".gz")))
    expect(/"(user|uid|changeset)":/.test(gunzipSync(readFileSync(`${d}/${ad}`)).toString()), ad).toBe(false);
});
