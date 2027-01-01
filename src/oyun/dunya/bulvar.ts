// Bulvar ve kopru donanimi: gidilen yondeki semtleri yazan bas ustu yon levhalari, kopru duvarindaki lambalar.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { noktalar, PARCA } from "../../ortak/bicim";
import { izdusur, uzaklik, type Nokta } from "../../ortak/geo";
import type { Engel, EsyaPlani } from "./esya";
import type { Malzemeler } from "./malzeme";
import { boy, ornekle } from "./serit";
import { boyali } from "./simge";
import type { AdliParca, YolSonucu } from "./yol";

/** Cevredeki gercek yerler: enlem, boylam. Levhada yalniz gidilen yonde kalanlar yazar. */
const YERLER: [ad: string, enlem: number, boylam: number][] = [
  ["BAŞAKŞEHİR", 41.093, 28.802],
  ["İKİTELLİ", 41.062, 28.806],
  ["MAHMUTBEY", 41.055, 28.83],
  ["HALKALI MEYDAN", 41.0355, 28.7885],
  ["SEFAKÖY", 40.998, 28.797],
  ["KÜÇÜKÇEKMECE", 40.992, 28.776],
  ["AVCILAR", 40.98, 28.717],
  ["ISPARTAKULE", 41.062, 28.707],
  ["HALKALI GAR", 41.0187, 28.7665],
];
/** Gidis yonune (x dogu, z guney; birim) gore en uygun iki yer; yoksa bos. */
export function yonYerleri(p: Nokta, u: Nokta): string[] {
  return YERLER.map(([ad, e, b]) => {
    const q = izdusur(e, b),
      dx = q[0] - p[0],
      dz = q[1] - p[1],
      d = Math.hypot(dx, dz);
    return { ad, d, c: (dx * u[0] + dz * u[1]) / (d || 1) };
  })
    .filter((q) => q.d > 700 && q.c > 0.72)
    .sort((a, b) => b.c - b.d / 30000 - (a.c - a.d / 30000))
    .slice(0, 2)
    .sort((a, b) => b.d - a.d)
    .map((q) => q.ad);
}
/** Kopru duvarinin ustunde donanim konabilecek yer. y: duvar ustu, yol: tabliye kotu. */
export interface DuvarUstu {
  q: Nokta;
  /** Gidis yonu. */ u: Nokta;
  y: number;
  yol: number;
  /** Gidisin saginda mi. */ sag: boolean;
  tek: boolean;
  sira: number;
  g: number;
}
export interface BulvarSonucu {
  mesh: THREE.Mesh[];
  engeller: Engel[];
  /** x, z, kolun yonu, ayagin mutlak kotu. */ direk: [number, number, number, number][];
}
const ARA = 430,
  ALT = 5.35,
  EN = 4.4,
  YUK = 1.75;
/** Kol yola uzanir: lamba direginin +x yonu kenardan eksene bakar. */
export const kolAcisi = (u: Nokta, yan: 1 | -1) => Math.atan2(u[0] * yan, u[1] * yan);

export function bulvarKur(
  p: AdliParca,
  yol: YolSonucu,
  icerde: (q: Nokta) => boolean,
  m: Malzemeler,
  dolu: Engel[],
  agac: EsyaPlani["agac"],
): BulvarSonucu {
  const s: BulvarSonucu = { mesh: [], engeller: [], direk: [] },
    celik: THREE.BufferGeometry[] = [],
    yuz = new Map<string, THREE.Matrix4[]>(),
    [X, Z] = p.ad.split("_").map((v) => Number(v) * PARCA);
  /** Tek ayakli konsol: ayak sagda, levha seritlerin ustunde. */
  const konsol = (q: Nokta, u: Nokta, taban: number, yolKotu: number, g: number) => {
    const yazi = yonYerleri(q, u);
    if (!yazi.length) return false;
    // Yerel eksen: +z gelene bakar, -x yolun ortasi
    const M = new THREE.Matrix4().makeRotationY(Math.atan2(-u[0], -u[1])).setPosition(q[0], 0, q[1]),
      kutu = (w: number, h: number, d: number, x: number, y: number, z: number, r: number) =>
        celik.push(boyali(new THREE.BoxGeometry(w, h, d).translate(x, y, z).applyMatrix4(M), r)),
      ust = yolKotu + ALT + YUK,
      orta = -(0.6 + Math.min(g - EN / 2, EN / 2 + 1.6)),
      son = orta - EN * 0.36;
    celik.push(
      boyali(
        new THREE.CylinderGeometry(0.13, 0.19, ust - taban + 0.3, 12).translate(0, (ust + taban - 0.3) / 2, 0).applyMatrix4(M),
        0x8d9394,
      ),
    );
    kutu(0.62, 0.05, 0.62, 0, taban + 0.02, 0, 0x6e7475);
    for (const y of [ALT + 0.42, ALT + YUK - 0.36]) kutu(-son, 0.13, 0.13, son / 2, yolKotu + y, -0.16, 0x8d9394);
    for (let i = 1; i < 5; i++) kutu(0.07, YUK - 0.8, 0.07, (son * i) / 4.4, yolKotu + ALT + YUK / 2, -0.16, 0x8d9394);
    kutu(EN + 0.08, YUK + 0.08, 0.05, orta, yolKotu + ALT + YUK / 2, -0.05, 0x9ba0a2);
    const k = `${yazi.join("/")}`;
    yuz.set(k, [
      ...(yuz.get(k) ?? []),
      M.clone().multiply(new THREE.Matrix4().makeTranslation(orta, yolKotu + ALT + YUK / 2, -0.02)),
    ]);
    return true;
  };
  for (const w of yol.duvarUstu) {
    if (w.sag && w.tek && w.sira % 11 === 4 && konsol(w.q, w.u, w.y, w.yol, w.g)) continue;
    // Karsilikli duvarlarda lambalar capraz durur
    if (w.sira % 2 === (w.sag ? 0 : 1) && !s.direk.some((d) => uzaklik([d[0], d[1]], w.q) < 9))
      s.direk.push([w.q[0], w.q[1], kolAcisi(w.u, w.sag ? 1 : -1), w.y - 0.05]);
  }
  for (const y of p.y) {
    if (y.s > 1 || y.y || y.k || !y.t || y.g < 65) continue;
    const l = noktalar(y.p),
      L = boy(l),
      g = y.g / 20;
    for (let k = Math.ceil((y.m0 - 150) / ARA); k * ARA + 150 < y.m0 + L; k++) {
      const a = k * ARA + 150 - y.m0;
      // Agac tacinin levhayi ortmedigi ilk yer
      for (const e of [0, 6, 12, 18, 24, -6, -12]) {
        const q = ornekle(l, a + e, a + e, 1)[0];
        if (!q || a + e < 0 || a + e > L) continue;
        const u = q.y,
          ayak: Nokta = [q.p[0] - u[1] * (g + 0.75), q.p[1] + u[0] * (g + 0.75)],
          on = (d: number): Nokta => [q.p[0] - u[1] * (g * 0.4) - u[0] * d, q.p[1] + u[0] * (g * 0.4) - u[1] * d];
        if (ayak[0] < X || ayak[0] >= X + PARCA || ayak[1] < Z || ayak[1] >= Z + PARCA) continue;
        if (icerde(ayak) || yol.asfaltta(...ayak) || yol.kot(...ayak) > 0.5) continue;
        if (dolu.some((e) => Math.hypot(e.x - ayak[0], e.z - ayak[1]) < e.r + 0.7)) continue;
        if (agac.some(([x, z]) => [0, 7, 14].some((d) => uzaklik([x, z], on(d)) < 5.2))) continue;
        const h = yol.yukseklik(...ayak);
        if (!konsol(ayak, u, h, yol.yukseklik(...q.p), g)) break;
        s.engeller.push({ x: ayak[0], z: ayak[1], r: 0.22, h: 7 });
        break;
      }
    }
  }
  if (celik.length) {
    const o = new THREE.Mesh(mergeGeometries(celik)!, m.parca);
    o.name = "simge-celik";
    o.castShadow = true;
    s.mesh.push(o);
  }
  for (const [k, l] of yuz) {
    const o = new THREE.InstancedMesh(new THREE.PlaneGeometry(EN, YUK), m.levha("yon", k), l.length);
    l.forEach((x, i) => o.setMatrixAt(i, x));
    o.name = "levha-yon";
    s.mesh.push(o);
  }
  return s;
}
