// Parcanin kucuk duran nesnelerini (kapi onu esyasi, park ve saha donatimi) tek cizimde, saha cizgilerini ikinci cizimde toplar.
import * as THREE from "three";
import { noktalar, PARCA, type Temel } from "../../ortak/bicim";
import { alan, uzaklik, type Nokta } from "../../ortak/geo";
import { tabanKot, type EsyaPlani } from "./esya";
import type { Malzemeler } from "./malzeme";
import { nesneBirlestir, nesneOlcu } from "./nesne";
import type { BinaPlani } from "./plan";
import { camiAvlusu, sahaPlani } from "./saha";
import type { Koridor } from "./koridor";
import { camiKapisi } from "./simge";
import type { AdliParca, YolSonucu } from "./yol";

/** Cizgiyi araziye serer: her iki metrede bir kesit. */
function serit(l: number[][], yukseklik: (x: number, z: number) => number) {
  const k: number[] = [];
  for (const [en, ...d] of l)
    for (let i = 2; i < d.length; i += 2) {
      const a: Nokta = [d[i - 2], d[i - 1]],
        b: Nokta = [d[i], d[i + 1]],
        L = uzaklik(a, b);
      if (L < 0.01) continue;
      const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L],
        n = Math.ceil(L / 2),
        y = (t: number, v: number) => {
          const x = a[0] + u[0] * t - u[1] * v,
            z = a[1] + u[1] * t + u[0] * v;
          return [x, yukseklik(x, z) + 0.025, z];
        };
      for (let j = 0; j < n; j++) {
        const [t0, t1] = [(L * j) / n, (L * (j + 1)) / n],
          [p, q, r, s] = [y(t0, -en / 2), y(t1, -en / 2), y(t1, en / 2), y(t0, en / 2)];
        k.push(...p, ...r, ...q, ...p, ...s, ...r);
      }
    }
  if (!k.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(k, 3));
  const n = new Float32Array(k.length);
  for (let i = 1; i < n.length; i += 3) n[i] = 1;
  g.setAttribute("normal", new THREE.BufferAttribute(n, 3));
  return g;
}
export function donatiKur(
  p: AdliParca,
  temel: Temel,
  planlar: BinaPlani[],
  esya: EsyaPlani,
  yol: YolSonucu,
  icerde: (q: Nokta) => boolean,
  arac: Koridor,
  m: Malzemeler,
): THREE.Mesh[] {
  const [u, v] = p.ad.split("_").map(Number),
    X = u * PARCA,
    Z = v * PARCA,
    burada = ([x, z]: Nokta) => x >= X && x < X + PARCA && z >= Z && z < Z + PARCA,
    alanlar = temel.alanlar
      .filter((a) => a.o)
      .map((a) => ({ o: a.o!, p: noktalar(a.p) }))
      .filter(
        ({ p: q }) =>
          q.some(([x]) => x >= X) &&
          q.some(([x]) => x < X + PARCA) &&
          q.some(([, z]) => z >= Z) &&
          q.some(([, z]) => z < Z + PARCA),
      );
  const bos = (q: Nokta, r: number) => {
    // Komsu parcadaki yer orada denetlenir
    if (!burada(q)) return true;
    return (
      [0, 1, 2, 3, 4, 5].every((i) => {
        const k: Nokta = [q[0] + r * Math.cos(i * 1.047), q[1] + r * Math.sin(i * 1.047)];
        return !icerde(k) && !yol.asfaltta(...k);
      }) && !esya.engeller.some((e) => Math.hypot(e.x - q[0], e.z - q[1]) < e.r + r)
    );
  };
  const avlu = camiAvlusu(
    planlar
      .filter((b) => b.tur === "cami" && !b.elle && Math.abs(alan(b.ust)) > 120)
      .map((b) => ({ cepheler: b.cepheler, kapi: camiKapisi(b, planlar) })),
    (q, r) => burada(q) && bos(q, r) && !arac(q[0], q[1], r),
    (a, b) => {
      const n = Math.ceil(uzaklik(a, b) / 0.6);
      return Array.from({ length: n + 1 }, (_, i): Nokta => [
        a[0] + ((b[0] - a[0]) * i) / n,
        a[1] + ((b[1] - a[1]) * i) / n,
      ]).every((q) => !yol.asfaltta(...q) && !icerde(q));
    },
  );
  esya.nesne.push(...avlu.nesne);
  esya.engeller.push(...avlu.engel);
  const plan = sahaPlani(alanlar, bos);
  esya.nesne.push(...plan.nesne.filter((q) => burada([q[1], q[2]])));
  esya.engeller.push(...plan.engel.filter((e) => burada([e.x, e.z])));
  const mesh: THREE.Mesh[] = [],
    g = nesneBirlestir(
      esya.nesne.map(([ad, x, z, a, k]) => [
        ad,
        x,
        ad === "file" || ad === "kale" ? yol.yukseklik(x, z) : tabanKot(yol.yukseklik, x, z, Math.min(1, nesneOlcu(ad).r * 0.7)),
        z,
        a,
        k,
      ]),
    );
  if (g) {
    const o = new THREE.Mesh(g, m.parca);
    o.name = "donati";
    o.castShadow = true;
    mesh.push(o);
  }
  const c = serit(
    // Cizgi, ortasi bu parcadaysa burada cizilir
    plan.cizgi.filter((q) =>
      burada([(Math.min(...tek(q, 1)) + Math.max(...tek(q, 1))) / 2, (Math.min(...tek(q, 2)) + Math.max(...tek(q, 2))) / 2]),
    ),
    yol.yukseklik,
  );
  if (c) {
    const o = new THREE.Mesh(c, m.boya);
    o.name = "saha-cizgi";
    o.renderOrder = 5;
    mesh.push(o);
  }
  return mesh;
}
const tek = (q: number[], b: number) => q.filter((_, i) => i >= b && (i - b) % 2 === 0);
