// isle.ts'in actigi yan surec: parcalarin n'de birinin zeminini hesaplar, sonucu stdout'a yazar.
import { readFileSync } from "node:fs";
import type { ZeminIsi } from "./girdi";
import { zeminKur } from "./zemin";

const [i, n] = process.argv.slice(2, 4).map(Number),
  g = JSON.parse(readFileSync(process.argv[4], "utf8")) as ZeminIsi;
process.stdout.write(
  JSON.stringify([...zeminKur(g.yollar, g.binalar, g.yuzey, g.gecit, (u, v) => (((u * 7 + v * 3) % n) + n) % n === i)]),
);
