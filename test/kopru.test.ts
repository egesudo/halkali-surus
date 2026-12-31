import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { izgaraAlan } from "../araclar/arazi";
import { zeminGirdisi } from "../araclar/girdi";
import { SURULEBILIR } from "../araclar/yollar";
import type { Parca, Temel } from "../src/ortak/bicim";
import { uzaklik, type Nokta } from "../src/ortak/geo";
import { ParcaKurucu, type ParcaVerisi } from "../src/oyun/dunya/parca-kur";
import { kotOku } from "../src/oyun/dunya/yol";

const oku = <T>(a: string) => JSON.parse(readFileSync(`public/harita/${a}.json`, "utf8")) as T;
test("oyundaki kopru yuzeyi basamaksiz: 2 metrede egim sicramasi yok", async () => {
  const kurucu = new ParcaKurucu(oku<Temel>("temel"), async (ad) => oku<Parca>(ad)),
    { yollar, alan } = zeminGirdisi().arazi,
    yer = izgaraAlan(alan),
    kurulan = new Map<string, ParcaVerisi>(),
    kotu: string[] = [];
  let n = 0;
  // Son incelemede arabanin havalandigi dort tabliye
  for (const m of [
    [829, -317],
    [-928, -815],
    [-1149, -558],
    [-1016, 992],
  ] as Nokta[])
    for (const y of yollar) {
      if (y.sinif > SURULEBILIR) continue;
      const l: number[] = [];
      let kalan = 0;
      for (let i = 1; i < y.p.length; i++) {
        const [a, b] = [y.p[i - 1], y.p[i]],
          L = uzaklik(a, b);
        for (; kalan < L; kalan += 2) {
          const t = kalan / L,
            q: Nokta = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
            h = y.y[i - 1] + (y.y[i] - y.y[i - 1]) * t;
          if (h < 1 || uzaklik(q, m) > 25) {
            l.length = 0;
            continue;
          }
          const ad = `${Math.floor(q[0] / 250)}_${Math.floor(q[1] / 250)}`;
          if (!kurulan.has(ad)) kurulan.set(ad, await kurucu.kur(ad));
          const s = kotOku(kurulan.get(ad)!.yuzey, q[0], q[1], yer(...q) + h + 0.6)[0];
          l.push(s);
          if (l.length < 3) continue;
          n++;
          const k = Math.abs(l.at(-1)! - 2 * l.at(-2)! + l.at(-3)!);
          // Bir ayrimda 15 cm kadar tumsek kaldi
          if (k > 0.3) kotu.push(`${q.map(Math.round)} ${k.toFixed(2)}`);
        }
        kalan -= L;
      }
    }
  console.log("kopru yuzeyi", n, kotu.length, kotu.join(" | "));
  expect(n).toBeGreaterThan(60);
  expect(kotu).toEqual([]);
}, 120_000);
