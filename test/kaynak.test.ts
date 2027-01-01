import { expect, test } from "vitest";
import { kaynakSvg } from "../araclar/kaynak-haritasi";
import type { BinaKaydi } from "../src/ortak/bicim";

test("kaynak haritasi: her bina kendi sinifinda, aciklamadaki sayilar dogru, kunye var", () => {
  const b = (i: number, ek: Partial<BinaKaydi>): BinaKaydi => ({
      i,
      t: "konut",
      p: [0, 0, 100, 0, 100, 100, 0, 100].map((v) => v + i * 200),
      h: 120,
      ...ek,
    }),
    s = kaynakSvg([{ b: [b(0, { k: 0, s: [3] }), b(1, { k: 1 }), b(2, { s: [] }), b(900, {})], y: [] }], {
      orta: [0, 0],
      r: 200,
    });
  const siniflar = [...s.matchAll(/<path class="([^"]+)"/g)].map((m) => m[1]);
  expect(siniflar.sort()).toEqual(["k0 bilinen", "k1", "tahmin bilinmeyen"]);
  for (const t of ["doğrulandı: 1", "yazıyor: 1", "tahmin: 1", "gerçek veriden: 1", "türü tahmin: 1", "© OpenStreetMap"])
    expect(s).toContain(t);
});
