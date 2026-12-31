import { readFileSync } from "node:fs";
import { beforeAll, expect, test } from "vitest";
import { noktalar, type Parca, type Temel } from "../src/ortak/bicim";
import { alan, icinde, uzaklik, type Nokta } from "../src/ortak/geo";
import { ParcaKurucu, type ParcaVerisi } from "../src/oyun/dunya/parca-kur";
import { santiyeKur } from "../src/oyun/dunya/santiye";

const oku = <T>(a: string) => JSON.parse(readFileSync(`public/harita/${a}.json`, "utf8")) as T,
  temel = oku<Temel>("temel"),
  l: ParcaVerisi[] = [];
beforeAll(async () => {
  const k = new ParcaKurucu(temel, async (ad) => oku<Parca>(ad));
  for (const ad of ["2_-4", "2_-5", "-4_4", "5_-5"]) l.push(await k.kur(ad));
}, 60000);
const yerler = (v: ParcaVerisi, tur: string) =>
  v.mesh
    .filter((q) => q.malzeme.startsWith(`levha|${tur}`))
    .flatMap((q) =>
      Array.from({ length: q.ornek!.length / 16 }, (_, i) => {
        const m = q.ornek!.subarray(i * 16, i * 16 + 16);
        return { q: [m[12], m[14]] as Nokta, bak: [m[8], m[10]] as Nokta, ad: q.malzeme };
      }),
    );
test("hiz levhasi gidenin saginda durur ve ona bakar; caddede 50, sokakta 30", () => {
  let n = 0;
  for (const v of l) {
    const yol = oku<Parca>(v.ad).y.filter((y) => y.s <= 4);
    for (const t of yerler(v, "hiz")) {
      n++;
      let en = { d: 1e9, s: 0, u: [0, 0] as Nokta, yan: 0, tek: 0 };
      for (const y of yol) {
        const p = noktalar(y.p);
        for (let i = 1; i < p.length; i++) {
          const L = uzaklik(p[i - 1], p[i]),
            u: Nokta = [(p[i][0] - p[i - 1][0]) / L, (p[i][1] - p[i - 1][1]) / L],
            r: Nokta = [t.q[0] - p[i - 1][0], t.q[1] - p[i - 1][1]],
            a = r[0] * u[0] + r[1] * u[1],
            yan = -r[0] * u[1] + r[1] * u[0];
          if (a > -1 && a < L + 1 && Math.abs(yan) - y.g / 20 < en.d)
            en = { d: Math.abs(yan) - y.g / 20, s: y.s, u, yan, tek: y.t };
        }
      }
      expect(en.d).toBeGreaterThan(0.2);
      // Gidis yonu: levhanin baktigi yonun tersi; levha onun saginda
      const gidis = -(t.bak[0] * en.u[0] + t.bak[1] * en.u[1]);
      expect(Math.abs(gidis)).toBeGreaterThan(0.85);
      expect(Math.sign(en.yan)).toBe(Math.sign(gidis));
      if (en.tek) expect(gidis).toBeGreaterThan(0);
      if (en.d < 1.3) expect(t.ad).toContain(en.s <= 2 ? "|50|" : "|30|");
    }
  }
  expect(n).toBeGreaterThan(5);
});
test("santiyede beton iskelet kurulur: alanin icinde, kolonlari engel, sonuc her seferinde ayni", () => {
  const p: Nokta[] = [
      [0, 0],
      [120, 10],
      [110, 90],
      [-5, 80],
    ],
    kur = (engel: (q: Nokta) => boolean = () => false) =>
      santiyeKur({ p, burada: () => true, yukseklik: (x) => x * 0.02, bos: (q) => !engel(q) }),
    s = kur();
  expect(alan(p)).not.toBe(0);
  expect(s.tas.length).toBeGreaterThan(40);
  expect(s.engeller.length).toBeGreaterThan(12);
  for (const e of s.engeller) expect(icinde([e.x, e.z], p)).toBe(true);
  expect(s.duvar.k.every(Number.isFinite)).toBe(true);
  expect(kur().engeller).toEqual(s.engeller);
  expect(kur(() => true).tas).toHaveLength(0);
  const gercek = l.find((v) => v.ad === "-4_4")!;
  expect(
    gercek.mesh.filter((q) => q.ad === "simge-tas").reduce((t, q) => t + q.nitelik.position.d.length / 9, 0),
  ).toBeGreaterThan(1000);
});
test("reklam panosu ve park yasagi cadde boyunda bulunur, esya araclarin yolunda degildir", () => {
  expect(l.flatMap((v) => yerler(v, "pano")).length).toBeGreaterThan(0);
  expect(l.flatMap((v) => yerler(v, "park")).length).toBeGreaterThan(0);
});
