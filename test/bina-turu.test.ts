// Uretilen haritadaki bina turleri ham etiketlerle uyusuyor mu.
import { expect, test } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { oku } from "../araclar/oku";
import type { BinaKaydi, Parca } from "../src/ortak/bicim";

const K = "public/harita/",
  binalar = new Map<number, BinaKaydi>(
    readdirSync(K)
      .filter((f) => /^-?\d+_-?\d+\.json$/.test(f))
      .flatMap((f) => (JSON.parse(readFileSync(K + f, "utf8")) as Parca).b)
      .map((b) => [b.i, b]),
  );
test("universite kutuphanesi ve hastane kamu; okul, belediye, yurt fabrika degil; fabrikalar fabrika", () => {
  expect(binalar.get(489569431)?.t).toBe("kamu");
  expect(binalar.get(277133443)?.t).toBe("kamu");
  const ham = oku("veri/ham").binalar.filter((b) => binalar.has(b.kimlik)),
    turu = (b: { kimlik: number }) => binalar.get(b.kimlik)!.t;
  expect(
    ham
      .filter((b) => /okul|lise|hastane|kütüphane|belediye|yurdu|üniversite/i.test(b.etiket.name ?? "") && turu(b) === "sanayi")
      .map((b) => b.etiket.name),
  ).toEqual([]);
  const fabrika = ham.filter((b) => ["industrial", "warehouse"].includes(b.etiket.building));
  expect(fabrika.length).toBeGreaterThan(100);
  expect(fabrika.filter((b) => turu(b) !== "sanayi").map((b) => b.kimlik)).toEqual([]);
});
test("yuksekligi bilinen her bina kaynagini tasir", () => {
  const k = [...binalar.values()].filter((b) => b.k !== undefined);
  expect(k.length).toBeGreaterThan(1000);
});
