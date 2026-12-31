import { existsSync, readFileSync, statSync } from "node:fs";
import { expect, test } from "vitest";
import { denetle, type Varlik } from "../araclar/varlik/liste";
const kok = "public/varlik/";
const ornek: Varlik = { ad: "a", kaynak: "https://x.y", lisans: "CC0", yazar: "z", dosyalar: { yuksek: [], dusuk: [] } };
test("lisanssiz veya kaynaksiz kayit reddedilir", () => {
  expect(denetle([ornek])).toEqual([]);
  expect(denetle([{ ...ornek, lisans: "GPL" as never }])).toHaveLength(1);
  expect(denetle([{ ...ornek, kaynak: "" }])).toHaveLength(1);
  expect(denetle([{ ...ornek, yazar: "" }])).toHaveLength(1);
});
const l: Varlik[] = existsSync("varliklar.json") ? JSON.parse(readFileSync("varliklar.json", "utf8")) : [];
const boy = (k: "yuksek" | "dusuk") =>
  [...new Set(l.flatMap((v) => v.dosyalar[k]))].reduce((t, f) => t + statSync(kok + f).size, 0);
test("butun kayitlar gecerli, dosyalar yerinde, boyut sinirda", () => {
  expect(l.length).toBeGreaterThan(20);
  expect(denetle(l)).toEqual([]);
  for (const v of l) for (const f of [...v.dosyalar.yuksek, ...v.dosyalar.dusuk]) expect(existsSync(kok + f), f).toBe(true);
  for (const v of l.filter((v) => v.tur === "doku"))
    expect(v.dosyalar.dusuk.map((f) => f.split("/").at(-1))).toEqual(["renk.webp", "kabartma.webp", "orm.webp"]);
  expect(boy("dusuk")).toBeLessThanOrEqual(11e6);
  expect(boy("yuksek")).toBeLessThanOrEqual(24e6);
});
test("insanlar: 10 model, ucgen siniri; hareketler olculu", () => {
  const i = l.filter((v) => v.tur === "insan");
  expect(i).toHaveLength(10);
  for (const v of i) {
    expect(v.ucgen!).toBeLessThanOrEqual(9000);
    expect(v.ucgen!).toBeGreaterThan(3000);
  }
  const h = JSON.parse(readFileSync(kok + "model/hareket.json", "utf8"));
  for (const c of ["m_yuru", "f_yuru", "m_yavas", "m_kos", "f_kos", "m_dur", "f_dur"]) expect(h, c).toHaveProperty(c);
  expect(h.m_yuru.hiz).toBeCloseTo(1.4, 1);
  expect(h.f_yuru.hiz).toBeGreaterThan(1);
  expect(h.m_dur.hiz).toBeLessThan(0.05);
});
