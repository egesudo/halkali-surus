import { readFileSync } from "node:fs";
import { beforeAll, expect, test } from "vitest";
import * as THREE from "three";
import { glbOku as oku } from "./glb";
import { Insan, InsanModeli, Klipler } from "../src/oyun/yaya/insan";
let klip: Klipler;
beforeAll(async () => {
  klip = new Klipler(await oku("hareket"), JSON.parse(readFileSync("public/varlik/model/hareket.json", "utf8")));
});
/** Basan ayagin yerdeki kaymasi (m) ve en alt noktanin yerden sapmasi. */
function olc(i: Insan, v: number, sn = 4) {
  const u = new THREE.Vector3(),
    iz: Record<string, THREE.Vector3[]> = {},
    DT = 1 / 60;
  let z = 0,
    alt = 9,
    acik = 0;
  for (let t = 0; t < 1; t += DT) i.guncelle(DT, v, 0);
  for (let t = 0; t < sn; t += DT) {
    z += v * DT;
    i.grup.position.set(0, 0, z);
    i.guncelle(DT, v, 0);
    i.grup.updateMatrixWorld(true);
    let en = 9;
    for (const a of ["L", "R"]) {
      i.kemik(`Bip01_${a}_Toe0`).getWorldPosition(u);
      (iz[a] ??= []).push(u.clone());
      en = Math.min(en, u.y);
    }
    alt = Math.min(alt, en);
    acik = Math.max(acik, Math.abs(iz.L.at(-1)!.z - iz.R.at(-1)!.z));
  }
  let kay = 0;
  for (const l of Object.values(iz)) {
    let bas: THREE.Vector3 | undefined,
      n = 0;
    for (const q of l) {
      if (q.y < alt + 0.012) {
        bas ??= q;
        if (++n > 2) kay = Math.max(kay, Math.hypot(q.x - bas.x, q.z - bas.z));
      } else {
        bas = undefined;
        n = 0;
      }
    }
  }
  return { kay, alt, adim: acik };
}
test.each([
  ["genc_erkek", "yetiskin", 1.13, 1.4],
  ["genc_kadin", "yetiskin", 1.13, 1.4],
  ["takim_elbiseli", "yasli", 0.83, 0.97],
  ["erkek_cocuk", "cocuk", 1.12, 1.28],
] as const)("%s: ayak kaymaz, yere basar, ileri bakar", async (ad, tur, a, b) => {
  const m = new InsanModeli(await oku(`${ad}-dusuk`), klip, ad === "genc_kadin" ? "f" : "m", tur, tur === "yasli"),
    x = new Insan(m, 0.3),
    y = new Insan(m, 0.8),
    p = olc(x, a),
    q = olc(y, b);
  for (const o of [p, q]) {
    expect(o.kay).toBeLessThan(0.03);
    expect(Math.abs(o.alt - m.tabanY)).toBeLessThan(0.02);
  }
  expect(q.adim).toBeGreaterThan(p.adim * (tur === "cocuk" ? 0.999 : 1.01));
  expect(m.boy).toBeGreaterThan(tur === "cocuk" ? 1.1 : 1.55);
  expect(m.boy).toBeLessThan(2);
  const d = new Insan(m, 0.1);
  for (let i = 0; i < 90; i++) d.guncelle(1 / 60, 0, 0);
  d.grup.updateMatrixWorld(true);
  expect(olc(d, 0, 1).kay).toBeLessThan(0.03);
  expect(new Set(m.malzemeler).size).toBeGreaterThan(0);
  const s = new THREE.Vector3(),
    t = new THREE.Vector3();
  d.kemik("Bip01_L_Foot").getWorldPosition(s);
  d.kemik("Bip01_L_Toe0").getWorldPosition(t);
  expect(t.z).toBeGreaterThan(s.z);
});

test("ayak yere basar: duz yerde iskelet degismez, egimde ve kaldirimda taban yerden ayrilmaz", async () => {
  const m = new InsanModeli(await oku("genc_erkek-yuksek"), klip, "m", "yetiskin"),
    zemin = {
      duz: () => 2,
      egim: (x: number, z: number) => 2 + z * 0.16 + x * 0.05,
      kaldirim: (x: number) => (x > 0 ? 2.07 : 2),
    };
  for (const [ad, yer] of Object.entries(zemin) as [string, (x: number, z: number) => number][]) {
    const k = new Insan(m, 0),
      dunya = (b: string) => k.kemik(b).getWorldPosition(new THREE.Vector3());
    new THREE.Scene().add(k.grup);
    k.grup.position.set(0, yer(0, 0), 0);
    k.grup.rotation.y = 0.6;
    let fark = 0;
    for (let i = 0; i < 240; i++) {
      // Once yurur, sonra durur
      k.guncelle(1 / 60, i < 120 ? 1.2 : 0, 0);
      k.grup.updateWorldMatrix(true, true);
      const once = ["L", "R"].map((y) => dunya(`Bip01_${y}_Toe0`));
      k.ayakBas(1 / 60, yer);
      // Duran kisinin ayagi bastigi yere kilitlenir; iskeletin degismemesi yuruyus icindir
      if (i < 120) ["L", "R"].forEach((y, j) => (fark = Math.max(fark, once[j].distanceTo(dunya(`Bip01_${y}_Toe0`)))));
    }
    if (ad === "duz") expect(fark).toBe(0);
    else
      for (const y of ["L", "R"]) {
        const t = dunya(`Bip01_${y}_Toe0`);
        expect(Math.abs(t.y - yer(t.x, t.z) - m.tabanY), `${ad} ${y}`).toBeLessThan(0.03);
      }
    k.kapat();
  }
});
/** Kisiyi verilen hiz ve donusle yurutur; her karede ayaklarin yerini verir. */
function oynat(
  i: Insan,
  sn: number,
  hal: (t: number) => { v: number; donus?: number; bak?: THREE.Vector3 },
  her: (t: number) => void,
) {
  const DT = 1 / 60;
  for (let t = 0; t < sn; t += DT) {
    const { v, donus = 0, bak } = hal(t);
    i.grup.rotation.y += donus * DT;
    i.grup.position.x += Math.sin(i.grup.rotation.y) * v * DT;
    i.grup.position.z += Math.cos(i.grup.rotation.y) * v * DT;
    i.guncelle(DT, v, 0);
    i.canlan(DT, v, bak);
    i.ayakBas(DT, () => 0);
    i.grup.updateMatrixWorld(true);
    her(t);
  }
}
const yeri = (i: Insan, ad: string) => i.kemik(`Bip01_${ad}`).getWorldPosition(new THREE.Vector3());
test("duran ve yerinde donen kiside basan ayak kaymaz; havadaki ayak tek tek yerine basar", async () => {
  const m = new InsanModeli(await oku("genc_erkek-dusuk"), klip, "m", "yetiskin"),
    i = new Insan(m, 0.3);
  let once: THREE.Vector3[] | undefined,
    ikisi = 0,
    adim = 0;
  oynat(
    i,
    6,
    (t) => ({ v: t < 2 ? 1.4 : 0, donus: t > 3.5 && t < 5 ? 2 : 0 }),
    (t) => {
      const s = ["L_Foot", "R_Foot"].map((a) => yeri(i, a));
      if (once && t > 2.1) {
        const k = s.map((q, j) => Math.hypot(q.x - once![j].x, q.z - once![j].z) > 0.004);
        if (k[0] && k[1]) ikisi++;
        if (k[0] || k[1]) adim++;
      }
      once = s;
    },
  );
  expect(adim).toBeGreaterThan(30);
  expect(ikisi).toBe(0);
  // Sonunda ayaklar govdenin altindadir
  for (const q of once!) expect(Math.hypot(q.x - i.grup.position.x, q.z - i.grup.position.z)).toBeLessThan(0.35);
});
test("hizlanan one, donen ice yatar; bas bakilan yere doner ve duran kiside birikmez", async () => {
  const m = new InsanModeli(await oku("genc_erkek-dusuk"), klip, "m", "yetiskin"),
    egil = (i: Insan) => {
      const a = yeri(i, "Head").sub(yeri(i, "Pelvis")),
        y = i.grup.rotation.y;
      return { ileri: a.x * Math.sin(y) + a.z * Math.cos(y), sol: a.x * Math.cos(y) - a.z * Math.sin(y) };
    },
    dene = (hal: Parameters<typeof oynat>[2], sn: number) => {
      const i = new Insan(m, 0.3);
      oynat(i, sn, hal, () => {});
      return { i, ...egil(i) };
    },
    duz = dene(() => ({ v: 4 }), 2.5);
  expect(dene((t) => ({ v: Math.min(4, Math.max(0, t - 2.1) * 8) }), 2.5).ileri).toBeGreaterThan(duz.ileri + 0.03);
  expect(dene(() => ({ v: 4, donus: 0.6 }), 2.5).sol).toBeGreaterThan(duz.sol + 0.02);
  const yuz = (i: Insan) => {
      const g = yeri(i, "LEye").add(yeri(i, "REye")).multiplyScalar(0.5).sub(yeri(i, "Head"));
      return Math.atan2(g.x, g.z);
    },
    sola = new THREE.Vector3(8, 1.5, 6),
    b = dene(() => ({ v: 0, bak: sola }), 2),
    arka = dene(() => ({ v: 0, bak: new THREE.Vector3(0.5, 1.5, -8) }), 2);
  expect(yuz(b.i)).toBeGreaterThan(0.6);
  expect(Math.abs(yuz(arka.i))).toBeLessThan(0.35);
  const a0 = yuz(b.i);
  // Oyun durmusken ve uzun sure ayni yere bakarken donus ust uste binmez
  for (let n = 0; n < 200; n++) {
    b.i.guncelle(0, 0, 0);
    b.i.canlan(0, 0, sola);
  }
  b.i.grup.updateMatrixWorld(true);
  expect(Math.abs(yuz(b.i) - a0)).toBeLessThan(0.02);
});
