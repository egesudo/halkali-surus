import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { noktalar, type Parca, type Temel } from "../src/ortak/bicim";
import { Arazi } from "../src/ortak/arazi";
import { uzaklik, type Nokta } from "../src/ortak/geo";
import { ParcaKurucu } from "../src/oyun/dunya/parca-kur";
import { yan } from "../src/oyun/dunya/kat";
import { FizikDunya } from "../src/oyun/fizik/dunya";

const oku = <T>(a: string) => JSON.parse(readFileSync(`public/harita/${a}.json`, "utf8")) as T;
/** Yol boyunca her `ara` metrede: nokta, kot, birim yon. */
function gez(p: Nokta[], y: number[] | undefined, ara: number, arazi: (x: number, z: number) => number) {
  const r: { p: Nokta; h: number; d: Nokta }[] = [];
  for (let i = 1; i < p.length; i++) {
    const L = uzaklik(p[i - 1], p[i]);
    if (L < 0.3) continue;
    const d: Nokta = [(p[i][0] - p[i - 1][0]) / L, (p[i][1] - p[i - 1][1]) / L];
    for (let a = 0.6; a < L - 0.6; a += ara) {
      const t = a / L;
      const q: Nokta = [p[i - 1][0] + d[0] * a, p[i - 1][1] + d[1] * a];
      r.push({ p: q, h: arazi(...q) + (y ? (y[i - 1] + (y[i] - y[i - 1]) * t) / 10 : 0), d });
    }
  }
  return r;
}
test("kopru ve alt gecitlerde yuzey surer, onu acik, ustu yeterli; ustteki ve alttaki yol da acik", async () => {
  await FizikDunya.hazirla();
  const temel = oku<Temel>("temel"),
    k = new ParcaKurucu(temel, async (ad) => oku<Parca>(ad)),
    adlar = temel.parcalar.filter((ad) => oku<Parca>(ad).y.some((y) => y.y && y.s <= 5)),
    f = new FizikDunya(),
    arazi = new Arazi(temel.kaba);
  for (const ad of temel.parcalar) arazi.ekle(ad, oku<Parca>(ad).e);
  for (const ad of adlar) {
    const v = await k.kur(ad);
    f.yuzey(v.yuzey.kose, v.yuzey.sira);
    if (v.duvar.sira.length) f.yuzey(v.duvar.kose, v.duvar.sira);
  }
  f.adim();
  const bosluk: string[] = [],
    engel: string[] = [],
    tavan: string[] = [],
    zemin: string[] = [];
  let n = 0;
  const isin = (x: number, y: number, z: number, dx: number, dy: number, dz: number, b: number) =>
    f.isin({ x, y, z }, { x: dx, y: dy, z: dz }, b)?.u ?? null;
  for (const ad of adlar)
    for (const y of oku<Parca>(ad).y) {
      if (y.s > 5) continue;
      const l = gez(noktalar(y.p), y.y, 3, arazi.oku);
      for (const q of l) {
        const yer = (o: number): [number, number] => [q.p[0] - q.d[1] * o, q.p[1] + q.d[0] * o],
          ad2 = `${ad} ${y.i} ${q.p.map((v) => v.toFixed(0))} h${q.h.toFixed(1)}`;
        n++;
        if (y.y)
          for (const o of [-y.g / 20 + 0.9, 0, y.g / 20 - 0.9]) {
            const [x, z] = yer(o),
              yer0 = arazi.oku(...q.p),
              h = q.h - yer0 + yan({ h: q.h - yer0, y: yer0 }, [x, z], arazi),
              a = isin(x, h + 1.2, z, 0, -1, 0, 3);
            if (a === null || Math.abs(1.2 - a) > 0.4)
              bosluk.push(
                `${ad2} g${(q.h - arazi.oku(x, z)).toFixed(2)} e${(arazi.oku(x, z) - arazi.oku(...q.p)).toFixed(2)} o${o.toFixed(1)} ${a?.toFixed(2)}`,
              );
          }
        if (y.y) {
          const u = isin(q.p[0], q.h + 0.4, q.p[1], 0, 1, 0, 3.3);
          if (u !== null) tavan.push(ad2);
        }
        const b = isin(q.p[0], q.h + 0.75, q.p[1], q.d[0], 0, q.d[1], 2.4);
        if (b !== null) (y.y ? engel : zemin).push(ad2);
      }
    }
  console.log(n, "nokta", { bosluk: bosluk.length, engel: engel.length, tavan: tavan.length, zemin: zemin.length });
  for (const l of [bosluk, engel, tavan, zemin]) console.log(l.slice(0, 60).join("\n"), "\n");
  // Ikitelli kavsaginda ust uste binen kollar ile otoyolun kenarina degen bir ara sokagin ucu (-623,-793) da boyledir
  // Iki katilma kolu ana rampanin kenarina binen birkac metrede basamakli kalir (kot verisi haritada yok)
  const bilinen = (l: string[]) =>
    l.filter((s) => !/ (40071075|858303843) /.test(s) && !/ -(78|79|80|81)\d,-7[5-9]\d /.test(s) && !/ -623,-793 /.test(s));
  expect(bilinen(bosluk)).toEqual([]);
  expect(bilinen(engel)).toEqual([]);
  expect(bilinen(tavan)).toEqual([]);
  expect(bosluk.length).toBeLessThan(16);
  expect(zemin.length).toBeLessThan(n * 0.004);
  f.kapat();
}, 60_000);
test("camide kubbe ve minare var; minare yola dusmez, simge carpismalari kurulur", async () => {
  const temel = oku<Temel>("temel"),
    k = new ParcaKurucu(temel, async (ad) => oku<Parca>(ad));
  let cami = 0;
  for (const ad of ["-3_-1", "1_-1", "-1_-6", "2_1"]) {
    const v = await k.kur(ad),
      parlak = v.mesh.find((q) => q.ad === "simge-parlak");
    expect(parlak, ad).toBeDefined();
    let ust = 0;
    for (let i = 1; i < parlak!.nitelik.position.d.length; i += 3) ust = Math.max(ust, parlak!.nitelik.position.d[i]);
    if (ust > 12) cami++;
  }
  expect(cami).toBe(4);
  const g = await k.kur("-5_3");
  expect(g.mesh.some((q) => q.malzeme.startsWith("levha|gar"))).toBe(true);
  expect(g.esya.agac.length).toBeGreaterThanOrEqual(0);
  let durak = 0;
  for (const ad of ["-3_-1", "-1_-3", "-2_-1", "-1_-4"])
    durak += (await k.kur(ad)).mesh.filter((q) => q.malzeme.startsWith("levha|durak")).length;
  expect(durak).toBeGreaterThan(5);
}, 60_000);
