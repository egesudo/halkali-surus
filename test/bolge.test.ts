// Gercek harita uzerinde, ekransiz surus: arac serit ortasinda hicbir seye degmeden durur ve gider.
import { readFileSync } from "node:fs";
import { beforeAll, expect, test } from "vitest";
import * as THREE from "three";
import type { Parca, Temel } from "../src/ortak/bicim";
import { binaCarpisma } from "../src/oyun/dunya/bina";
import { seritYeri } from "../src/oyun/dunya/cevre";
import { esyaPlani } from "../src/oyun/dunya/esya";
import { bosMalzemeler } from "../src/oyun/dunya/malzeme";
import { binaPlani } from "../src/oyun/dunya/plan";
import { yolKur, type AdliParca } from "../src/oyun/dunya/yol";
import { noktalar } from "../src/ortak/bicim";
import { icinde } from "../src/ortak/geo";
import { Arac, OTOMOBIL } from "../src/oyun/fizik/arac";
import { ADIM, FizikDunya } from "../src/oyun/fizik/dunya";
beforeAll(() => FizikDunya.hazirla());
test("ornek bolgedeki her sokakta arac yere oturur, bir seyin ustunde veya icinde kalmaz", () => {
  const oku = <T,>(a: string) => JSON.parse(readFileSync(`public/harita/${a}.json`, "utf8")) as T, temel = oku<Temel>("temel"), ps: AdliParca[] = ["-2_-3", "-2_-2", "-1_-3", "-1_-2"].map((ad) => ({ ad, ...oku<Parca>(ad) }));
  const yol = yolKur(ps, bosMalzemeler(), temel.adlar), pl = binaPlani(ps.flatMap((p) => p.b), yol.yukseklik), es = esyaPlani(ps, pl, yol.yukseklik, (q) => pl.some((b) => icinde(q, b.ust))), bd = binaCarpisma(pl);
  const f = new FizikDunya(); f.yuzey(yol.carpisma.kose, yol.carpisma.sira); f.yuzey(bd.kose, bd.sira); for (const e of es.engeller) f.silindir(e.x, yol.yukseklik(e.x, e.z) - 0.2, e.z, e.r, e.h);
  const a = new Arac(f, OTOMOBIL, new THREE.Vector3(0, 5, 0), 0), kotu: string[] = [], sokaklar = ps.flatMap((p) => p.y.filter((y) => y.s <= 5 && y.ad !== undefined).map((y) => ({ p: noktalar(y.p) }))); let n = 0; f.adim();
  for (const p of ps) for (const y of p.y) { if (y.s > 5 || y.ad === undefined || y.y?.some(Boolean)) continue; const l = noktalar(y.p); for (let i = 1; i < l.length; i++) { const [q, r] = [l[i - 1], l[i]], L = Math.hypot(r[0] - q[0], r[1] - q[1]); if (L < 12) continue; const x = (q[0] + r[0]) / 2, z = (q[1] + r[1]) / 2; if (x < -500 || x > -200 || z < -600 || z > -300) continue; const { yon, ...s } = seritYeri(sokaklar, yol.yukseklik, x, z, n % 2 ? 0 : Math.PI), k = new THREE.Vector3(s.x, 0, s.z); k.y = yol.yukseklik(k.x, k.z);
    a.yerlestir(k, yon); for (let t = 0; t < 1; t += ADIM) { a.adim({ gaz: 0, fren: 0, direksiyon: 0, elFreni: true }, ADIM); f.adim(); } n++; if (Math.abs(a.konum.y - k.y) > 0.12 || Math.hypot(a.konum.x - k.x, a.konum.z - k.z) > 0.3 || a.yukari.y < 0.99) kotu.push(`${temel.adlar[y.ad!] ?? "-"} ${k.toArray().map((v) => v.toFixed(2))} -> ${a.konum.toArray().map((v) => v.toFixed(2))} teker ${a.tekerler.map((t) => Math.round(t.yuk))}`); } }
  console.log(n, "yer"); expect(n).toBeGreaterThan(20); expect(kotu).toEqual([]);
}, 60000);
