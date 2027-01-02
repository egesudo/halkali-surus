import { expect, test } from "vitest";
import { DIP, karsitlik, KARSITLIK, PARLAKLIK } from "../src/oyun/goruntu/renk";

test("karsitlik hicbir tonu sifirin altina indirmez, sira bozulmaz", () => {
  let once = -1;
  for (let i = 0; i <= 1000; i++) {
    const y = karsitlik(i / 1000);
    expect(y).toBeGreaterThan(0);
    expect(y).toBeLessThanOrEqual(1);
    if (y < 1) expect(y).toBeGreaterThan(once);
    once = y;
  }
  expect(karsitlik(-0.5)).toBeGreaterThan(0);
});
test("karanlik dip disinda eski gorunum aynen kalir", () => {
  for (const c of [0.2, 0.35, 0.5, 0.7, 0.85]) {
    const eski = (c + PARLAKLIK - 0.5) / (1 - KARSITLIK) + 0.5;
    expect(eski).toBeGreaterThan(DIP);
    expect(karsitlik(c)).toBeCloseTo(eski, 10);
  }
  // Siyah gozle siyah kalir
  expect(karsitlik(0)).toBeLessThan(0.012);
});
