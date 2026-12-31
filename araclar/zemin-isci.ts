// isle.ts'in actigi yan surec: parcalarin n'de birinin zeminini hesaplar, sonucu stdout'a yazar.
import { zeminGirdisi } from "./girdi";
import { zeminKur } from "./zemin";

const [i, n] = process.argv.slice(2).map(Number),
  g = zeminGirdisi();
process.stdout.write(
  JSON.stringify([...zeminKur(g.yollar, g.binalar, g.yuzey, g.gecit, (u, v) => (((u * 7 + v * 3) % n) + n) % n === i)]),
);
