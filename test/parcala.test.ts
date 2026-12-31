import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { beforeAll, expect, test } from "vitest";
import { binaKur, bosDuzeltme, type Bina } from "../araclar/binalar";
import { oku, type Ham } from "../araclar/oku";
import { parcala } from "../araclar/parcala";
import { yolKur, type Yol } from "../araclar/yollar";
import { noktalar, parcaAdi } from "@/ortak/bicim";
const bos: Ham = { binalar: [], yollar: [], raylar: [], alanlar: [], noktalar: [], sinirlar: [], atlanan: {} };
const yol = (p: [number, number][], ek: Partial<Yol> = {}): Yol => ({
  kimlik: 7,
  sinif: 4,
  g: 6,
  kot: 0,
  tekYon: false,
  serit: 2,
  ad: "Deneme",
  dugum: p.map((_, i) => i + 1),
  p,
  y: p.map((_, i) => i),
  ...ek,
});
test("parca adi", () => {
  expect(parcaAdi(1, 1)).toBe("0_0");
  expect(parcaAdi(-1, 260)).toBe("-1_1");
});
test("uc parcadan gecen yol eksiksiz ve ekleri uyumlu", () => {
  const p: [number, number][] = [
    [10, 10],
    [200, 20],
    [240, 40],
    [300, 30],
    [480, 60],
    [520, 80],
    [600, 90],
  ];
  const { parcalar, temel } = parcala([], [yol(p)], bos);
  const s = ["0_0", "1_0", "2_0"].map((a) => parcalar.get(a)!.y[0]);
  const ham = s.map((q) => noktalar(q.p));
  expect([...ham[0], ...ham[1].slice(1), ...ham[2].slice(1)]).toEqual(p);
  expect(ham[0].at(-1)).toEqual(ham[1][0]);
  expect(s[0].y!.at(-1)).toBe(s[1].y![0]);
  expect(s[0].once).toBeUndefined();
  expect(s[0].sonra).toEqual([ham[1][1][0] * 10, ham[1][1][1] * 10]);
  expect(s[1].once).toEqual([ham[0].at(-2)![0] * 10, ham[0].at(-2)![1] * 10]);
  let u = 0;
  for (let i = 1; i < ham[0].length; i++) u += Math.hypot(ham[0][i][0] - ham[0][i - 1][0], ham[0][i][1] - ham[0][i - 1][1]);
  expect(s[0].m0).toBe(0);
  expect(s[1].m0).toBeCloseTo(u, 1);
  expect(temel.adlar[s[0].ad!]).toBe("Deneme");
});
test("kavsak: uc kol, en genis yaricap; duz devam kavsak degil", () => {
  const { parcalar } = parcala(
    [],
    [
      yol(
        [
          [0, 0],
          [50, 0],
        ],
        { dugum: [1, 2], y: [0, 0] },
      ),
      yol(
        [
          [50, 0],
          [90, 0],
        ],
        { dugum: [2, 3], y: [0, 0], g: 9, sinif: 1 },
      ),
      yol(
        [
          [50, 0],
          [50, 40],
        ],
        { dugum: [2, 4], y: [0, 0] },
      ),
      yol(
        [
          [90, 0],
          [120, 0],
        ],
        { dugum: [3, 5], y: [0, 0] },
      ),
    ],
    bos,
  );
  expect(parcalar.get("0_0")!.d).toEqual([{ p: [500, 0], y: 0, r: 45, s: 1, n: 3 }]);
});
let h: Ham, b: Bina[], y: Yol[];
beforeAll(() => {
  const d = { ...bosDuzeltme, ...JSON.parse(readFileSync("veri/duzeltmeler.json", "utf8")) };
  h = oku("veri/ham");
  b = binaKur(h, d);
  y = yolKur(h, d);
}, 60000);
test("gercek veri: her bina bir kez, cikti ayni, boyut kucuk, bariyer var", () => {
  const yaz = () => {
    const s = parcala(b, y, h);
    return [JSON.stringify(s.temel), ...[...s.parcalar].map(([a, p]) => a + JSON.stringify(p))];
  };
  const s = parcala(b, y, h),
    say = [...s.parcalar.values()].flatMap((p) => p.b.map((q) => q.i));
  expect(say).toHaveLength(b.length);
  expect(new Set(say).size).toBe(b.length);
  const oz = (l: string[]) => createHash("sha256").update(l.join("\n")).digest("hex");
  const ilk = yaz();
  expect(oz(yaz())).toBe(oz(ilk));
  expect(ilk.reduce((t, q) => t + gzipSync(q).length, 0)).toBeLessThan(3e6);
  expect(s.temel.bariyer.length).toBeGreaterThan(20);
  expect(s.temel.parcalar).toEqual([...s.parcalar.keys()]);
});
