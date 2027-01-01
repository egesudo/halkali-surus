import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import type { DizinKaydi } from "../src/ortak/dizin";
import { icinde } from "../src/ortak/geo";
import type { EtkiYeri } from "../src/oyun/dunya/cevre";
import { ParcaKurucu } from "../src/oyun/dunya/parca-kur";
import { etiket, yerSec } from "../src/oyun/sistem/etkilesim";
import { kapiyaTasi, yerTani } from "../src/oyun/sistem/rehber";

const oku = (ad: string) => JSON.parse(readFileSync(`public/harita/${ad}.json`, "utf8")),
  yer = (x: number, z: number, ek: Partial<EtkiYeri> = {}): EtkiYeri => ({ x, z, y: 0, yon: 0, tur: "otur", ...ek });

test("yakindaki ve ondeki yer secilir; uzaktaki, baska kattaki secilmez", () => {
  const k = { x: 0, y: 0, z: 0 };
  expect(yerSec([yer(0, 1.2), yer(0, -1)], k, 0)).toMatchObject({ z: 1.2 });
  expect(yerSec([yer(0, 2)], k, 0)).toBeUndefined();
  expect(yerSec([yer(0, 1, { y: 2.8 })], k, 0)).toBeUndefined();
  expect(yerSec([yer(0, 1.8, { tur: "simit" })], k, 0)).toBeTruthy();
});
test("oneri yazisi yere gore", () => {
  expect(etiket(yer(0, 0))).toBe("Otur");
  expect(etiket(yer(0, 0, { oda: "cay" }))).toBe("Otur, çay iç");
  expect(etiket(yer(0, 0, { oda: "pastane", tur: "tezgah" }))).toBe("Poğaça al");
  expect(etiket(yer(0, 0, { tur: "simit" }))).toBe("Simit al");
});
test("onunden gecilen yerin adi; sokak adi sayilmaz", () => {
  const l = oku("dizin") as DizinKaydi[],
    p = l.find((q) => q[0].startsWith("Çavuşoğulları"))!;
  expect(yerTani(l, p[2], p[3], 11)![0]).toBe(p[0]);
  expect(yerTani([["Uzak", 0, 50, 0]], 0, 0, 11)).toBeUndefined();
});
test("Merkez Camii: sadirvan, ayakkabilik, bank; her oturak binanin disinda", async () => {
  const k = new ParcaKurucu(oku("temel"), async (ad) => oku(ad)),
    v = await k.kur("2_-5"),
    yakin = v.esya.nesne.filter(([, x, z]) => Math.hypot(x - 573.9, z + 1079) < 45),
    say = (ad: string) => yakin.filter((q) => q[0] === ad).length;
  expect(say("sadirvan")).toBe(1);
  expect(say("ayakkabilik")).toBe(2);
  expect(say("bank")).toBeGreaterThan(0);
  const o = v.yasam.oturak;
  expect(o.length % 3).toBe(0);
  expect(o.length / 3).toBeGreaterThan(4);
  for (let i = 0; i < o.length; i += 3)
    for (const p of v.planlar) expect(icinde([o[i], o[i + 1]], p.zemin), `${o[i]},${o[i + 1]}`).toBe(false);
}, 60_000);
test("dizindeki dukkan, kurulunca kapisina tasinir; uzaktaki ayni ad tasinmaz", () => {
  const l: DizinKaydi[] = [
    ["Simge Büfe", 0, 0, 0],
    ["Simge Büfe", 0, 400, 0],
  ];
  expect(kapiyaTasi(l, "Simge Büfe", 10, 5)).toBe(l[0]);
  expect(l).toEqual([
    ["Simge Büfe", 0, 10, 5],
    ["Simge Büfe", 0, 400, 0],
  ]);
  expect(kapiyaTasi(l, "Başka", 10, 5)).toBeUndefined();
});
