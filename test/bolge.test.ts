// Gercek harita uzerinde, ekransiz surus: arac serit ortasinda hicbir seye degmeden durur ve gider.
import { beforeAll, expect, test } from "vitest";
import * as THREE from "three";
import { seritYeri } from "../src/oyun/dunya/cevre";
import { noktalar } from "../src/ortak/bicim";
import { Arac, OTOMOBIL } from "../src/oyun/fizik/arac";
import { ADIM, FizikDunya } from "../src/oyun/fizik/dunya";
import { bolge } from "./bolge";
beforeAll(() => FizikDunya.hazirla());
test("ornek bolgedeki her sokakta arac yere oturur, bir seyin ustunde veya icinde kalmaz", () => {
  const { temel, ps, yol, sokaklar, fizik } = bolge(),
    f = fizik();
  const a = new Arac(f, OTOMOBIL, new THREE.Vector3(0, 5, 0), 0),
    kotu: string[] = [];
  let n = 0;
  f.adim();
  for (const p of ps)
    for (const y of p.y) {
      if (y.s > 5 || y.ad === undefined || y.y?.some(Boolean)) continue;
      const l = noktalar(y.p);
      for (let i = 1; i < l.length; i++) {
        const [q, r] = [l[i - 1], l[i]],
          L = Math.hypot(r[0] - q[0], r[1] - q[1]);
        if (L < 12) continue;
        const x = (q[0] + r[0]) / 2,
          z = (q[1] + r[1]) / 2;
        if (x < -500 || x > -200 || z < -600 || z > -300) continue;
        const { yon, ...s } = seritYeri(sokaklar, yol.kot, x, z, n % 2 ? 0 : Math.PI),
          k = new THREE.Vector3(s.x, 0, s.z);
        k.y = yol.yukseklik(k.x, k.z);
        a.yerlestir(k, yon);
        for (let t = 0; t < 1; t += ADIM) {
          a.adim({ gaz: 0, fren: 0, direksiyon: 0, elFreni: true }, ADIM);
          f.adim();
        }
        n++;
        // Aracin yatmasi yalniz yolun kendi egiminden olmali
        const h = yol.yukseklik,
          egim = new THREE.Vector3(
            (h(k.x - 1.5, k.z) - h(k.x + 1.5, k.z)) / 3,
            1,
            (h(k.x, k.z - 1.5) - h(k.x, k.z + 1.5)) / 3,
          ).normalize();
        if (Math.abs(a.konum.y - k.y) > 0.12 || Math.hypot(a.konum.x - k.x, a.konum.z - k.z) > 0.3 || a.yukari.dot(egim) < 0.995)
          kotu.push(
            `${temel.adlar[y.ad!] ?? "-"} ${k.toArray().map((v) => v.toFixed(2))} -> ${a.konum.toArray().map((v) => v.toFixed(2))} teker ${a.tekerler.map((t) => Math.round(t.yuk))}`,
          );
      }
    }
  console.log(n, "yer");
  expect(n).toBeGreaterThan(20);
  expect(kotu).toEqual([]);
}, 60000);
