import { readFileSync } from "node:fs";
import { beforeAll, expect, test } from "vitest";
import type { Parca, Temel } from "../src/ortak/bicim";
import { icinde } from "../src/ortak/geo";
import { Cevre } from "../src/oyun/dunya/cevre";
import { bosMalzemeler } from "../src/oyun/dunya/malzeme";
import { odada } from "../src/oyun/dunya/ic-mekan";
import { ParcaKurucu } from "../src/oyun/dunya/parca-kur";
import { rolPayi } from "../src/oyun/yaya/niyet";
import { Yayalar, yolBul, type Eylem } from "../src/oyun/yaya/yuruyus";

const oku = <T>(a: string) => JSON.parse(readFileSync(`public/harita/${a}.json`, "utf8")) as T,
  temel = oku<Temel>("temel"),
  kurucu = new ParcaKurucu(temel, async (ad) => oku<Parca>(ad)),
  /** Yer, hangi gun benzetilecegi (5 cuma). */
  YERLER: [ad: string, x: number, z: number, gun: number][] = [
    ["Merkez Camii", 574, -1079, 5],
    ["1. Karadut", 1369, -982, 2],
  ],
  c: Cevre[] = [];
beforeAll(async () => {
  for (const [, x, z] of YERLER) {
    const q = new Cevre(temel, bosMalzemeler(), { iste: (ad) => kurucu.kur(ad), kapat() {} }, null, 130);
    for (let i = 0, n = 0; i < 4000 && n < 6; i++) {
      q.akit(x, z, 50);
      if (i % 8 === 7) await new Promise<void>((r) => setTimeout(r, 0));
      n = !q["isler"].length && ![...q["yolda"].values()].some((t) => t > 0) ? n + 1 : 0;
    }
    c.push(q);
  }
}, 120_000);

const TURLER = [
  "yetiskin",
  "yetiskin",
  "yasli",
  "yetiskin",
  "yetiskin",
  "yetiskin",
  "yasli",
  "yetiskin",
  "cocuk",
  "cocuk",
] as const;
for (const [no, [ad, x, z, gun]] of YERLER.entries())
  test(`${ad}: bir gun boyunca kimse duvardan gecmez, takilip kalmaz; herkesin isi vardir`, () => {
    const q = c[no],
      m = { x, z },
      y = new Yayalar(q.ag, 30, [...TURLER], m, 5, [
        [3, 4],
        [0, 9],
        [13, 14],
      ]),
      binalar = [...q.parcalar.values()].flatMap((p) => p.v.planlar),
      DT = 1 / 15,
      is = new Map<Eylem | "iceri" | "varis" | "yuk", number>(),
      yeri = y.liste.map((p) => ({ x: p.x, z: p.z, t: 0 })),
      gelen = new Map<string, number>();
    y.hafta = gun;
    let duvarda = 0,
      takilan = 0,
      enUzun = 0;
    const artir = (k: Eylem | "iceri" | "varis" | "yuk") => is.set(k, (is.get(k) ?? 0) + 1);
    // Her oyun saatinden 50 saniye
    for (let saat = 0; saat < 24; saat++) {
      y.saat = saat + 0.4;
      y.liste.forEach((p, i) => y.uyut(i, rolPayi(p.rol!, y.saat!, gun) < 0.1));
      for (let k = 0; k < 50 / DT; k++) {
        const once = y.liste.map((p) => p.asama);
        y.adim(DT, [], m);
        y.liste.forEach((p, i) => {
          if (p.uyku) return;
          if (p.asama === 2 && once[i] !== 2) gelen.set(p.ugrak!.cins, (gelen.get(p.ugrak!.cins) ?? 0) + 1);
          if (k % 15 === 0) {
            if (p.eylem) artir(p.eylem);
            if (p.iceride) artir("iceri");
            if (p.varis) artir("varis");
            if (p.yuk) artir("yuk");
            p.zemin = q.yukseklik(p.x, p.z);
            // Kapidan gecen ve odadaki disinda kimse bina icinde degildir
            if (
              !p.iceride &&
              !(p.ugrak && (p.ugrak.tur === "kapi" || p.ugrak.yol) && p.asama !== 0) &&
              binalar.some((b) => Math.hypot(b.orta[0] - p.x, b.orta[1] - p.z) < 60 && icinde([p.x, p.z], b.zemin))
            )
              duvarda++;
            if (p.ugrak?.oda !== undefined && p.asama === 2 && p.ugrak.yol)
              expect(q.odalar(p.x, p.z, 12).some((o) => odada(o.p, o.oda, p.x, p.z))).toBe(true);
            const s = yeri[i];
            if (Math.hypot(s.x - p.x, s.z - p.z) > 0.7 || p.asama === 2 || p.eylem || p.hal === "dur" || p.hal === "bekle")
              yeri[i] = { x: p.x, z: p.z, t: 0 };
            else if ((s.t += DT * 15) > 15) {
              takilan++;
              enUzun = Math.max(enUzun, s.t);
            }
          }
        });
      }
    }
    const o = Object.fromEntries(is),
      g = Object.fromEntries(gelen);
    console.log(ad, JSON.stringify(o), JSON.stringify(g), "duvarda", duvarda, "takilan", takilan, enUzun.toFixed(0));
    expect(duvarda).toBe(0);
    expect(takilan, "15 saniyeden uzun kimildamayan, kisi-saniye").toBeLessThan(40);
    for (const k of ["telefon", "konus", "dinle", "bak", "otur", "varis", "yuk", "iceri"] as const)
      expect(o[k] ?? 0, k).toBeGreaterThan(0);
    if (ad === "Merkez Camii") expect(g.cami ?? 0).toBeGreaterThan(3);
    else expect(g.firin ?? 0).toBeGreaterThan(1);
  }, 120_000);

test("en kisa yol: uclari baglar, kopuk agda bulunamaz", () => {
  const d = [
    { x: 0, z: 0, k: [1, 3] },
    { x: 10, z: 0, k: [0, 2] },
    { x: 20, z: 0, k: [1, 3] },
    { x: 10, z: 30, k: [0, 2] },
    { x: 99, z: 0, k: [] },
  ];
  expect(yolBul({ dugum: d }, 0, 2)).toEqual([1, 2]);
  expect(yolBul({ dugum: d }, 0, 0)).toEqual([]);
  expect(yolBul({ dugum: d }, 0, 4)).toBeUndefined();
});
