import { expect, test } from "vitest";
import { SayacliDepo } from "../src/oyun/dunya/depo";

test("levha deposu: ayni levha paylasilir, son kullanan birakinca atilir, yabanci nesneye dokunulmaz", () => {
  const atilan: object[] = [],
    d = new SayacliDepo<object>((v) => atilan.push(v)),
    a = d.al("sokak|Gül", () => ({})),
    b = d.al("sokak|Gül", () => ({}));
  expect(b).toBe(a);
  d.birak(a);
  d.birak({});
  expect(atilan).toEqual([]);
  d.birak(a);
  d.birak(a);
  expect(atilan).toEqual([a]);
  expect(d.boy).toBe(0);
  const c = d.al("sokak|Gül", () => ({}));
  expect(c).not.toBe(a);
  d.kapat();
  expect(atilan).toEqual([a, c]);
});
