// Yol kenari levhalari ve reklam panolari: hiz siniri, park yasagi, uydurma isletmelerin panolari.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { noktalar, PARCA } from "../../ortak/bicim";
import { REKLAMLAR } from "../../ortak/dukkan";
import { sabitRastgele, uzaklik, type Nokta } from "../../ortak/geo";
import type { Engel } from "./esya";
import type { Koridor } from "./koridor";
import type { Malzemeler } from "./malzeme";
import { boy, ornekle } from "./serit";
import { boyali } from "./simge";
import type { AdliParca, YolSonucu } from "./yol";

/** Caddede 50, sokakta 30. */
export const hizSiniri = (sinif: number) => (sinif <= 2 ? 50 : 30);

export interface LevhaSonucu {
  mesh: THREE.Mesh[];
  engeller: Engel[];
}
const HIZ_ARA = 190,
  PARK_ARA = 120,
  PANO_ARA = 230;
export function levhaKur(
  p: AdliParca,
  yol: YolSonucu,
  icerde: (q: Nokta) => boolean,
  arac: Koridor,
  m: Malzemeler,
  /** Kaldirimda baska esya: direk, agac, durak. */ dolu: Engel[],
): LevhaSonucu {
  const s: LevhaSonucu = { mesh: [], engeller: [] },
    yer = new Map<string, THREE.Matrix4[]>(),
    direk: THREE.Matrix4[] = [],
    arka: THREE.Matrix4[] = [],
    koyulan: Nokta[] = [],
    [X, Z] = p.ad.split("_").map((v) => Number(v) * PARCA),
    burada = (q: Nokta) => q[0] >= X && q[0] < X + PARCA && q[1] >= Z && q[1] < Z + PARCA,
    bos = (q: Nokta, r: number) =>
      burada(q) &&
      !icerde(q) &&
      !yol.asfaltta(q[0], q[1]) &&
      !arac(q[0], q[1], r, 5) &&
      !koyulan.some((k) => uzaklik(k, q) < 4) &&
      !dolu.some((e) => Math.hypot(e.x - q[0], e.z - q[1]) < e.r + r + 0.35);
  const kucuk = (tur: string, q: Nokta, a: number) => {
    const h = yol.yukseklik(...q);
    direk.push(new THREE.Matrix4().makeScale(1, 2.55, 1).setPosition(q[0], h, q[1]));
    const M = new THREE.Matrix4().makeRotationY(a).setPosition(q[0] + Math.sin(a) * 0.04, h + 2.25, q[1] + Math.cos(a) * 0.04);
    yer.set(tur, [...(yer.get(tur) ?? []), M]);
    arka.push(
      M.clone()
        .multiply(new THREE.Matrix4().makeRotationY(Math.PI))
        .multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.006)),
    );
    koyulan.push(q);
  };
  const ayak: THREE.BufferGeometry[] = [];
  for (const y of p.y) {
    if (y.s > 4 || y.y || y.k) continue;
    const l = noktalar(y.p),
      L = boy(l),
      g = y.g / 20;
    // a: yol boyunca yer; t: gidis yonu (1 cizim yonu). Levha gidenin saginda durur, ona bakar.
    const yan = (a: number, t: number, o: number) => {
      const q = ornekle(l, a, a, 1)[0];
      return (
        q && {
          q: [q.p[0] - q.y[1] * (g + o) * t, q.p[1] + q.y[0] * (g + o) * t] as Nokta,
          a: Math.atan2(-q.y[0] * t, -q.y[1] * t),
        }
      );
    };
    const diz = (ara: number, bas: number, f: (a: number, no: number) => void) => {
      for (let k = Math.ceil((y.m0 - bas) / ara); k * ara + bas < y.m0 + L; k++) f(k * ara + bas - y.m0, k);
    };
    const kaldirimda = (q: Nokta) => {
      const h = yol.kot(...q);
      return h > 0.121 && h < 0.4;
    };
    if (y.s !== 3 && y.g >= 40)
      diz(HIZ_ARA, 26, (a, no) => {
        for (const t of y.t ? [1] : no % 2 ? [1] : [-1])
          for (const o of [0.45, 0.75, 1.1]) {
            const k = yan(a, t, o);
            if (!k || !kaldirimda(k.q) || !bos(k.q, 0.15)) continue;
            return kucuk(`hiz|${hizSiniri(y.s)}`, k.q, k.a);
          }
      });
    if (y.s === 1 || y.s === 2 || (y.s === 4 && sabitRastgele(y.i, 31) < 0.22))
      diz(PARK_ARA, 71, (a, no) => {
        const t = y.t || no % 2 ? 1 : -1;
        for (const o of [0.45, 0.8]) {
          const k = yan(a, t, o);
          if (!k || !kaldirimda(k.q) || !bos(k.q, 0.15)) continue;
          return kucuk("park", k.q, k.a);
        }
      });
    if (y.s <= 1)
      diz(PANO_ARA, 120, (a, no) => {
        const t = y.t || no % 2 ? 1 : -1;
        for (const o of [2.9, 3.8, 5, 6.5]) {
          const k = yan(a, t, o);
          if (!k) continue;
          // Pano gelene biraz donuk durur; iki ayagi ve kenarlari da bos yerde olmali
          const aci = k.a + 0.32 * -1,
            u: Nokta = [Math.cos(aci), -Math.sin(aci)],
            nk = [-1.9, -1, 0, 1, 1.9].map((i): Nokta => [k.q[0] + u[0] * i, k.q[1] + u[1] * i]);
          if (!nk.every((q) => bos(q, 0.5) && Math.abs(yol.yukseklik(...q) - yol.yukseklik(...k.q)) < 0.7)) continue;
          const h = Math.max(...nk.map((q) => yol.yukseklik(...q))),
            M = new THREE.Matrix4().makeRotationY(aci).setPosition(k.q[0], h, k.q[1]),
            kutu = (w: number, b: number, d: number, x: number, yy: number, z: number, r: number) =>
              boyali(new THREE.BoxGeometry(w, b, d).translate(x, yy + b / 2, z).applyMatrix4(M), r);
          for (const x of [-1.25, 1.25]) {
            ayak.push(kutu(0.13, 3, 0.13, x, -0.8, -0.1, 0x55595c));
            s.engeller.push({ x: k.q[0] + u[0] * x, z: k.q[1] + u[1] * x, r: 0.12, h: 3 });
          }
          ayak.push(
            kutu(3.7, 0.12, 0.2, 0, 2.02, -0.06, 0x3a3e41),
            kutu(3.7, 0.12, 0.2, 0, 3.94, -0.06, 0x3a3e41),
            kutu(0.12, 1.9, 0.2, -1.79, 2.08, -0.06, 0x3a3e41),
            kutu(0.12, 1.9, 0.2, 1.79, 2.08, -0.06, 0x3a3e41),
            kutu(3.5, 1.86, 0.06, 0, 2.1, -0.1, 0x73787b),
          );
          const r = REKLAMLAR[Math.floor(sabitRastgele(y.i + no * 7, 53) * REKLAMLAR.length)];
          yer.set(`pano|${r}`, [
            ...(yer.get(`pano|${r}`) ?? []),
            M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 3.03, -0.06)),
          ]);
          koyulan.push(k.q);
          return;
        }
      });
  }
  const cok = (g: THREE.BufferGeometry, mt: THREE.Material, l: THREE.Matrix4[], ad: string) => {
    if (!l.length) return;
    const o = new THREE.InstancedMesh(g, mt, l.length);
    l.forEach((x, i) => o.setMatrixAt(i, x));
    o.name = ad;
    o.castShadow = ad === "direk";
    s.mesh.push(o);
  };
  cok(new THREE.CylinderGeometry(0.03, 0.03, 1, 10).translate(0, 0.5, 0), m.metal, direk, "direk");
  cok(new THREE.CircleGeometry(0.295, 24), m.metal, arka, "levha-arka");
  for (const [k, l] of yer) {
    const i = k.indexOf("|"),
      [tur, metin] = i < 0 ? [k, ""] : [k.slice(0, i), k.slice(i + 1)];
    if (tur === "pano") {
      // Malzeme anahtari "|" ile bolunur: reklam sirasiyla tasinir
      cok(new THREE.PlaneGeometry(3.48, 1.82), m.levha("pano", `${REKLAMLAR.indexOf(metin)}`), l, "levha-pano");
    } else cok(new THREE.CircleGeometry(0.3, 28), m.levha(tur as "hiz", metin), l, `levha-${tur}`);
  }
  if (ayak.length) {
    const o = new THREE.Mesh(mergeGeometries(ayak)!, m.parca);
    o.name = "simge-celik";
    o.castShadow = true;
    s.mesh.push(o);
  }
  return s;
}
