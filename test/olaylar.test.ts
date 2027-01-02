import { expect, test } from "vitest";
import { Olaylar } from "../src/oyun/sistem/olaylar";

test("olaylar sirayla ve yalniz dagitilinca gelir; dagitirken dogan olay sonraki kareye kalir", () => {
  const o = new Olaylar(),
    l: number[] = [];
  const birak = o.dinle("carpma", ({ guc }) => {
    l.push(guc);
    if (guc === 1) o.yay("carpma", { guc: 9 });
  });
  o.yay("carpma", { guc: 1 });
  o.yay("carpma", { guc: 2 });
  expect(l).toEqual([]);
  o.dagit();
  expect(l).toEqual([1, 2]);
  o.dagit();
  expect(l).toEqual([1, 2, 9]);
  birak();
  o.yay("carpma", { guc: 3 });
  o.dagit();
  expect(l).toEqual([1, 2, 9]);
});
