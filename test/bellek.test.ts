import { expect, test } from "vitest";
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { bellekKur } from "../araclar/bellek";

test("ayni girdi yeniden hesaplanmaz; girdi ya da kod degisince hesaplanir; en cok dort sonuc kalir", () => {
  const yer = mkdtempSync(join(tmpdir(), "bellek-")),
    kod = join(yer, "kod.ts");
  let say = 0;
  const al = (girdi: unknown) =>
    bellekKur(
      girdi,
      [kod],
      join(yer, "s"),
    )("x", () => {
      say++;
      return Float64Array.of(0.1, say);
    });
  writeFileSync(kod, "1");
  expect([...al([1])]).toEqual([0.1, 1]);
  expect([...al([1])]).toEqual([0.1, 1]);
  expect([...al([2])]).toEqual([0.1, 2]);
  writeFileSync(kod, "2");
  expect([...al([2])]).toEqual([0.1, 3]);
  for (let i = 3; i < 9; i++) al([i]);
  expect(readdirSync(join(yer, "s"))).toHaveLength(4);
  rmSync(yer, { recursive: true });
});
