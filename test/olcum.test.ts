import { expect, test, vi } from "vitest";
import { DURAKLAR, gpuOrt, metin, Olcum, ozetle } from "../src/oyun/olcum";

test("ozet: ortalama, en yavas yuzde bir, en uzun; bos listede sayi bozulmaz", () => {
  expect(ozetle([...Array<number>(99).fill(10), 100])).toEqual({ ort: 91.7, dusuk: 10, enUzun: 100 });
  expect(ozetle([])).toEqual({ ort: 0, dusuk: 0, enUzun: 0 });
});
test("olcum bes duragi gezer, yuklenmeyi bekler, bir tam tur doner, sonunda eski hali geri koyar", async () => {
  let hazir = false;
  const kapi = { durakta: vi.fn(), hazir: () => hazir, sayac: () => ({ cagri: 400, ucgen: 2e6 }), geriKoy: vi.fn() },
    bildir = vi.fn(),
    o = new Olcum(kapi, bildir);
  for (let i = 0; i < 50; i++) o.kare(20);
  expect(o.aci).toBe(0);
  hazir = true;
  let aci = 0;
  for (let i = 0; i < 5000 && o.suruyor; i++) {
    o.kare(20);
    aci = Math.max(aci, o.aci);
  }
  const s = (await o.bitis)!;
  expect(s.map((d) => d.ad)).toEqual(DURAKLAR.map((d) => d.ad));
  expect(s[0]).toMatchObject({ ort: 50, dusuk: 50, enUzun: 20, cagri: 400 });
  expect(aci).toBeGreaterThan(6.2);
  expect(bildir.mock.calls.map((c) => c[0] as number)).toEqual([1, 2, 3, 4, 5]);
  expect(kapi.geriKoy).toHaveBeenCalledTimes(1);
  const m = metin({ kart: "NVIDIA GeForce RTX 5060", kalite: "Yüksek", oran: 1, ekran: [1920, 1080], duraklar: s });
  expect(m).toContain("RTX 5060");
  for (const d of DURAKLAR) expect(m).toContain(d.ad);
});
test("iptal: sonuc bos, eski hal bir kez geri gelir, sonraki kareler bir sey yapmaz", async () => {
  const kapi = { durakta: vi.fn(), hazir: () => true, sayac: () => ({ cagri: 1, ucgen: 1 }), geriKoy: vi.fn() },
    o = new Olcum(kapi, () => {});
  o.kare(20);
  o.iptal();
  o.iptal();
  o.kare(20);
  expect(await o.bitis).toBeUndefined();
  expect(kapi.geriKoy).toHaveBeenCalledTimes(1);
  expect(kapi.durakta).toHaveBeenCalledTimes(1);
});
test("ekran karti suresi is is ortalanir ve yazilir; kart bildirmiyorsa satirda gecmez", () => {
  const g = gpuOrt([
    ["dünya ve gölge", 4],
    ["son işlem", 1],
    ["dünya ve gölge", 5],
  ]);
  expect(g).toEqual({ gpu: { "dünya ve gölge": 4.5, "son işlem": 1 } });
  expect(gpuOrt([])).toEqual({});
  const d = { ad: "Meydan", ort: 60, dusuk: 40, enUzun: 30, cagri: 200, ucgen: 1e6 },
    yaz = (q: object) => metin({ kart: "", kalite: "Yüksek", oran: 1, ekran: [1, 1], duraklar: [{ ...d, ...q }] });
  expect(yaz(g)).toContain("ekran kartı 5,5 ms (dünya ve gölge 4,5 + son işlem 1)");
  expect(yaz({})).not.toContain(" ms (");
});
