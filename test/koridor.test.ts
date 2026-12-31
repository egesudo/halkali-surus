import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import type { Parca, Temel } from "../src/ortak/bicim";
import { gecitBaslari } from "../src/oyun/dunya/koridor";
import { ParcaKurucu } from "../src/oyun/dunya/parca-kur";
import { donusHatti, seritHatti, type Hat, type TrafikAgi } from "../src/oyun/trafik/serit";

const oku = <T>(a: string) => JSON.parse(readFileSync(`public/harita/${a}.json`, "utf8")) as T;
test("direk, agac, konteyner, tezgah ve levha araclarin gectigi yolda durmaz; sokaklar yine dolu", async () => {
  const temel = oku<Temel>("temel"),
    ag = oku<TrafikAgi>("trafik"),
    kurucu = new ParcaKurucu(temel, async (ad) => oku<Parca>(ad)),
    iz = new Map<string, [number, number, number][]>(),
    p = { x: 0, y: 0, z: 0 },
    ekle = (h: Hat, ek = 0) => {
      for (let u = 0; u < h.boy; u += 0.5) {
        h.yer(u, p);
        // Koprudeki serit, altindaki esyayi ilgilendirmez
        if (Math.abs(p.y) > 1) continue;
        const k = `${Math.floor(p.x / 4)},${Math.floor(p.z / 4)}`;
        (iz.get(k) ?? iz.set(k, []).get(k)!).push([p.x, p.z, ek]);
      }
    },
    h = ag.s.map(seritHatti);
  h.forEach((q) => ekle(q));
  ag.k.forEach((k, i) => k.b.forEach(([a, b], j) => ekle(donusHatti(h[a], h[b], j, i), 0.6)));
  // Yukaridan gecen kopru seritleri: altindaki direk ve agac tabliyeyi delmez
  const ust: [number, number, number][] = [];
  for (const q of h)
    for (let u = 0; u < q.boy; u += 0.5) {
      q.yer(u, p);
      if (p.y > 1.3 && p.y < 7) ust.push([p.x, p.z, p.y]);
    }
  const delen: string[] = [],
    gecitte: string[] = [];
  const kotu: string[] = [];
  const say: Record<string, number> = {};
  // Ucte bir parca: butun sehir bir dakikayi bulur
  for (const ad of temel.parcalar.filter((_, i) => i % 3 === 0))
    for (const e of (await kurucu.kur(ad)).esya.engeller) {
      if (gecitBaslari([oku<Parca>(ad)])(e.x, e.z, e.r - 0.05)) gecitte.push(`${e.x.toFixed(0)},${e.z.toFixed(0)} h${e.h}`);
      say[e.h] = (say[e.h] ?? 0) + 1;
      if (e.h >= 5 && ust.some((q) => q[2] < e.h - 0.5 && Math.hypot(q[0] - e.x, q[1] - e.z) < 1.2 + e.r))
        delen.push(`${e.x.toFixed(0)},${e.z.toFixed(0)} h${e.h}`);
      let m = 9;
      for (let i = -1; i < 2; i++)
        for (let j = -1; j < 2; j++)
          for (const q of iz.get(`${Math.floor(e.x / 4) + i},${Math.floor(e.z / 4) + j}`) ?? [])
            m = Math.min(m, Math.hypot(q[0] - e.x, q[1] - e.z) - e.r - q[2]);
      if (m < 1.05) kotu.push(`${e.x.toFixed(0)},${e.z.toFixed(0)} h${e.h} ${m.toFixed(2)}`);
    }
  console.log(kotu.length, say);
  expect(kotu).toEqual([]);
  expect(delen).toEqual([]);
  expect(gecitte).toEqual([]);
  // Yer degistirme esyayi yok etmemeli
  expect(say[8]).toBeGreaterThan(1700);
  expect(say[5]).toBeGreaterThan(5000);
}, 100_000);
