import { izgaraAlan } from "../araclar/arazi";
import { beforeAll, expect, test } from "vitest";
import type { Bina } from "../araclar/binalar";
import { geriCek } from "../araclar/geri";
import { zeminGirdisi } from "../araclar/girdi";
import { SURULEBILIR, type Yol } from "../araclar/yollar";
import { alan, icinde, sinirda, uzaklik, type Nokta } from "../src/ortak/geo";

const bina = (p: Nokta[], ek: Partial<Bina> = {}) => ({ kimlik: 1, tur: "konut", p, delik: [], taban: 0, h: 12, gercek: false, dukkan: false, ...ek }) as Bina; // prettier-ignore
const yol = (g: number) => ({ kimlik: 2, sinif: 4, kot: 0, g, p: [[-50, 0], [50, 0]], dugum: [1, 2], y: [0, 0] }) as unknown as Yol; // prettier-ignore

test("asfalta tasan bina kenari yoldan geri cekilir, uzaktaki ve ustten gecen bina degismez", () => {
  const a = bina([[0, 2], [10, 2], [10, 14], [0, 14]]), // prettier-ignore
    uzak = bina([[0, 8], [10, 8], [10, 14], [0, 14]]), // prettier-ignore
    ust = bina([[0, 2], [10, 2], [10, 14], [0, 14]], { taban: 4.5 }), // prettier-ignore
    r = geriCek([a, uzak, ust], [yol(6)]);
  expect(r.bina).toBe(1);
  expect(Math.min(...a.p.map((q) => q[1]))).toBeCloseTo(3.6, 2);
  expect(Math.abs(alan(a.p))).toBeCloseTo(104, 0);
  expect(uzak.p).toHaveLength(4);
  expect(Math.min(...ust.p.map((q) => q[1]))).toBe(2);
});
test("yarisindan cogu gidecek bina oldugu gibi kalir", () => {
  const a = bina([[0, 1], [10, 1], [10, 5], [0, 5]]); // prettier-ignore
  expect(geriCek([a], [yol(6)]).bina).toBe(0);
  expect(a.p[0]).toEqual([0, 1]);
});
let g: ReturnType<typeof zeminGirdisi>;
beforeAll(() => {
  g = zeminGirdisi();
}, 90_000);
test("gercek veri: asfaltin icinde duvar yok denecek kadar az", () => {
  const H = 25,
    iz = new Map<string, Bina[]>();
  for (const b of g.binalar) {
    if (b.taban >= 4) continue;
    const xs = b.p.map((q) => q[0]),
      zs = b.p.map((q) => q[1]);
    for (let u = Math.floor(Math.min(...xs) / H); u <= Math.max(...xs) / H; u++)
      for (let v = Math.floor(Math.min(...zs) / H); v <= Math.max(...zs) / H; v++) {
        const k = `${u},${v}`;
        iz.set(k, [...(iz.get(k) ?? []), b]);
      }
  }
  let n = 0,
    ic = 0;
  const bin = new Set<number>();
  for (const y of g.yollar) {
    if (y.sinif < 0 || y.sinif > SURULEBILIR || y.kot !== 0) continue;
    for (let i = 1; i < y.p.length; i++) {
      const [a, b] = [y.p[i - 1], y.p[i]],
        L = uzaklik(a, b);
      if (L < 0.1) continue;
      for (let t = 0; t < L; t += 1.5)
        for (const o of [-1, 1]) {
          const w = (y.g / 2) * o,
            q: Nokta = [a[0] + ((b[0] - a[0]) * t - (b[1] - a[1]) * w) / L, a[1] + ((b[1] - a[1]) * t + (b[0] - a[0]) * w) / L];
          n++;
          for (const c of iz.get(`${Math.floor(q[0] / H)},${Math.floor(q[1] / H)}`) ?? [])
            if (icinde(q, c.p) && !c.delik.some((d) => icinde(q, d))) {
              ic++;
              bin.add(c.kimlik);
            }
        }
    }
  }
  console.log("asfalt kenari", n, "duvarda", ic, "bina", bin.size, g.geri);
  expect(n).toBeGreaterThan(200_000);
  expect(ic).toBeLessThan(n * 0.0005);
}, 60_000);
test("gercek veri: kavsak koselerinde aracin cikamayacagi basamak kalmaz", () => {
  // Oyunun gordugu 2,5 m'lik arazi. Rampanin altinda kalan toprak sayilmaz: arac orada tabliyeye basar
  const al = izgaraAlan(g.arazi.alan),
    kol = new Map<number, { p: Nokta; k: Yol[] }>();
  for (const y of g.yollar)
    if (y.sinif >= 0 && y.sinif <= SURULEBILIR && y.kot === 0)
      y.dugum.forEach((n, i) => {
        const e = kol.get(n);
        if (e) e.k.push(y);
        else kol.set(n, { p: y.p[i], k: [y] });
      });
  const icinde2 = (x: number, z: number, k: Yol[]) =>
    k.some((y) =>
      y.p.some((b, i) => {
        if (!i) return false;
        const a = y.p[i - 1],
          dx = b[0] - a[0],
          dz = b[1] - a[1],
          t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
        return (
          Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < y.g / 2 && Math.abs(y.y[i - 1] + (y.y[i] - y.y[i - 1]) * t) < 0.3
        );
      }),
    );
  let n = 0;
  const dik = new Set<number>();
  for (const [no, { p, k }] of kol) {
    if (new Set(k.map((y) => y.kimlik)).size < 2 || !sinirda(p)) continue;
    n++;
    for (let i = -6; i <= 6; i++)
      for (let j = -6; j <= 6; j++) {
        const x = p[0] + i * 2,
          z = p[1] + j * 2,
          // Iki ucu da asfaltta olan yonler: yolun disindaki sev koseyi dik gostermesin
          e = [
            [1, 0],
            [0, 1],
          ].map(([a, b]) =>
            icinde2(x + a, z + b, k) && icinde2(x - a, z - b, k) ? (al(x + a, z + b) - al(x - a, z - b)) / 2 : 0,
          );
        if (Math.hypot(e[0], e[1]) > 0.35 && icinde2(x, z, k)) dik.add(no);
      }
  }
  console.log("kavsak", n, "dik koseli", dik.size, [...dik].map((k) => kol.get(k)!.p.map(Math.round).join()).join(" "));
  expect(n).toBeGreaterThan(1500);
  expect(dik.size).toBe(0);
}, 60_000);
