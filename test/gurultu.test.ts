import { expect, test } from "vitest";
import { gurultuVerisi } from "../src/oyun/goruntu/gurultu";
test("gurultu dokusu yinelenir, ortalamasi yarim, leke esikleri iki yana da duser", () => {
  const v = gurultuVerisi(),
    N = Math.sqrt(v.length / 2),
    al = (k: number, x: number, y: number) => v[((((y + N) % N) * N + ((x + N) % N)) << 1) + k] / 255;
  for (const k of [0, 1]) {
    let t = 0,
      kare = 0,
      ek = 0;
    for (let i = 0; i < N * N; i++) {
      const q = v[i * 2 + k] / 255;
      t += q;
      kare += q * q;
    }
    for (let i = 0; i < N; i++)
      ek = Math.max(ek, Math.abs(al(k, N - 1, i) - al(k, 0, i)), Math.abs(al(k, i, N - 1) - al(k, i, 0)));
    const ort = t / (N * N);
    expect(Math.abs(ort - 0.5)).toBeLessThan(0.04);
    expect(Math.sqrt(kare / (N * N) - ort * ort)).toBeGreaterThan(0.1);
    expect(ek).toBeLessThan(0.45);
  }
});
