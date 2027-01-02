// Sokak direkleri, agaclar, cop konteynerleri ve dukkan onu esyalari.
import { onEsyasi } from "./dukkan-esyasi";
import { dukkanlari, kapiX } from "./dukkanlar";
import type { NesneAdi } from "./nesne";
import { TAHTALAR } from "./dukkan-yuzu";
import { kolAcisi } from "./bulvar";
import type { Koridor } from "./koridor";
import * as THREE from "three";
import { GOLGE_KATMANI, type Orten } from "./orten";
import { camKur, caliKur, serviKur, tacGeo, tacGolgesi, tacMalzemesi, tacSaati } from "./tac";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { noktalar, type AlanKaydi } from "../../ortak/bicim";
import { aynada } from "../goruntu/yansima/ayna";
import { elleAlanda } from "../../ortak/elle";
import { cizgiye, icinde, sabitRastgele, uzaklik, type Nokta } from "../../ortak/geo";
import type { Malzemeler } from "./malzeme";
import { CINS, ormanPlani, type AgacKaydi } from "./orman";
import type { BinaPlani } from "./plan";
import { boy, ornekle } from "./serit";
import type { AdliParca } from "./yol";

export interface Engel {
  x: number;
  z: number;
  r: number;
  h: number;
}
export interface EsyaPlani {
  /** y: ayagin mutlak kotu; yoksa zemin. */ direk: [x: number, z: number, aci: number, y?: number][];
  /** Ayni sokagin ardisik direkleri. */ hat: number[][];
  /** cins: orman.ts CINS; boy: yukseklik carpani. */ agac: AgacKaydi[];
  konteyner: [x: number, z: number, aci: number][];
  kasa: [x: number, z: number, aci: number][];
  masa: [x: number, z: number, aci: number][];
  /** Dukkan onundeki ayakli tahta. */ ayak: [x: number, z: number, aci: number][];
  /** Cay ocagi kapisinda: [x, z, aci]. */ semaver: [number, number, number][];
  /** Dunya/nesne.ts bicimleri: ad, x, z, aci. */ nesne: [ad: NesneAdi, x: number, z: number, aci: number, olcek?: number][];
  engeller: Engel[];
}

type Kot = (x: number, z: number) => number;
/** Ayaklari r kadar acik esyanin tabani: en alcak ayak yerde, hicbiri havada kalmaz. */
export const tabanKot = (kot: Kot, x: number, z: number, r: number) =>
  Math.min(kot(x, z), kot(x + r, z), kot(x - r, z), kot(x, z + r), kot(x, z - r));
/** Tekerlekli ya da kutu esya egime yatar. */
export function yatir(kot: Kot, x: number, z: number, aci: number, r = 0.5) {
  const n = new THREE.Vector3(kot(x - r, z) - kot(x + r, z), 2 * r, kot(x, z - r) - kot(x, z + r)).normalize(),
    y = new THREE.Vector3(0, 1, 0);
  // Kaldirim basamagi egim sayilmaz
  if (n.y < 0.94) n.copy(y);
  return new THREE.Matrix4()
    .makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(y, n))
    .multiply(new THREE.Matrix4().makeRotationY(aci))
    .setPosition(x, kot(x, z), z);
}
/** Esyalarin yeri: kaldirimda, yoldan ve binadan uzakta. */
export function esyaPlani(
  parcalar: AdliParca[],
  binalar: BinaPlani[],
  kot: (x: number, z: number) => number,
  icerde: (q: Nokta) => boolean,
  /** Noktadan arac gecer mi: esya oraya konmaz. */ arac: Koridor = () => false,
  /** Yerin mutlak yuksekligi: merdivenle cikilan dukkanin onune esya konmaz. */ yukseklik?: (x: number, z: number) => number,
  /** Haritadaki alanlar; agaclik olanlara orman dikilir. */ alanlar: AlanKaydi[] = [],
): EsyaPlani {
  const e: EsyaPlani = {
      direk: [],
      hat: [],
      agac: [],
      konteyner: [],
      kasa: [],
      masa: [],
      ayak: [],
      semaver: [],
      nesne: [],
      engeller: [],
    },
    dolu = new Map<string, Nokta[]>();
  const bos = (q: Nokta, u: number) => {
    // Elle modellenen kavsagin esyasi tek tek yerlestirilir: elle/sokak.ts
    if (elleAlanda(q)) return false;
    const a = Math.floor(q[0] / 8),
      b = Math.floor(q[1] / 8);
    for (let i = a - 1; i <= a + 1; i++)
      for (let j = b - 1; j <= b + 1; j++) if ((dolu.get(`${i},${j}`) ?? []).some((p) => uzaklik(p, q) < u)) return false;
    return true;
  };
  const tut = (q: Nokta, r: number, h: number) => {
    const k = `${Math.floor(q[0] / 8)},${Math.floor(q[1] / 8)}`;
    dolu.set(k, [...(dolu.get(k) ?? []), q]);
    if (r) e.engeller.push({ x: q[0], z: q[1], r, h });
  };
  const kaldirim = (q: Nokta, u: number) =>
    kot(q[0], q[1]) > 0.145 &&
    !icerde(q) &&
    [0, 1.57, 3.14, 4.71].every((a) => !icerde([q[0] + u * Math.cos(a), q[1] + u * Math.sin(a)]));
  for (const p of parcalar)
    for (const y of p.y) {
      if (y.s > 4 || y.y) continue;
      let sira: number[] | undefined;
      const l = noktalar(y.p),
        L = boy(l),
        g = y.g / 20,
        ara = y.s <= 2 ? 27 : 32;
      for (let a = ara / 2 - (y.m0 % ara) + (y.m0 % ara > ara / 2 ? ara : 0); a < L; a += ara) {
        const q = ornekle(l, a, a, 1)[0];
        if (!q) continue;
        const yn = y.s <= 2 ? 1 : y.s === 4 ? (sabitRastgele(y.i, 12) < 0.5 ? 1 : -1) : Math.floor((y.m0 + a) / ara) % 2 ? 1 : -1,
          // Dar sokakta ve kose basinda direk, araclarin gectigi yerden disariya kayar
          k = [0.45, 0.8, 1.15, 1.5]
            .map((o): Nokta => [q.p[0] - q.y[1] * (g + o) * yn, q.p[1] + q.y[0] * (g + o) * yn])
            .find((k) => kot(k[0], k[1]) > 0.121 && !icerde(k) && !arac(k[0], k[1], 0.35, 9));
        if (k && bos(k, 6)) {
          if (y.s === 4) {
            if (!sira) e.hat.push((sira = []));
            sira.push(e.direk.length);
          }
          e.direk.push([k[0], k[1], kolAcisi(q.y, yn)]);
          tut(k, 0.1, 8);
        }
      }
      const at = y.s <= 2 ? 11 : 19;
      for (let a = 5; a < L; a += at)
        for (const yn of [-1, 1]) {
          const r = (t: number) => sabitRastgele(y.i * 7 + Math.round((y.m0 + a) * 10) + yn, t),
            q = ornekle(l, a, a, 1)[0];
          if (!q || r(1) > (y.s <= 2 ? 0.75 : 0.45)) continue;
          const k = [0.95, 1.3, 1.65]
            .map((o): Nokta => [q.p[0] - q.y[1] * (g + o) * yn, q.p[1] + q.y[0] * (g + o) * yn])
            .find((k) => kaldirim(k, 1.9) && !arac(k[0], k[1], 0.4, 7));
          if (k && bos(k, 4.5)) {
            e.agac.push([k[0], k[1], 0.95 + 0.45 * r(2), r(3) * 6.28]);
            tut(k, 0.16, 5);
          }
        }
      if (y.s === 4 && L > 25 && sabitRastgele(y.i, 9) < 0.6) {
        const q = ornekle(l, L * 0.45, L * 0.45, 1)[0],
          k = [1.1, 1.5, 1.9]
            .map((o): Nokta => [q.p[0] + q.y[1] * (g + o), q.p[1] - q.y[0] * (g + o)])
            .find((k) => kaldirim(k, 0.9) && !arac(k[0], k[1], 0.75));
        if (k && bos(k, 2.5)) {
          e.konteyner.push([k[0], k[1], Math.atan2(-q.y[1], q.y[0])]);
          tut(k, 0.75, 1.3);
        }
      }
    }
  // Yesil alanlar
  const orman = alanlar.filter((a) => a.orman).map((a) => noktalar(a.p)),
    /** Yaya yollarinin uzerine agac dikilmez. */ patika = parcalar.flatMap((p) =>
      p.y.filter((y) => y.s > 4 && !y.y).map((y) => ({ l: noktalar(y.p), g: y.g / 20 })),
    );
  for (const p of parcalar) {
    const [X, Z] = p.ad.split("_").map((v) => Number(v) * 250);
    for (const a of ormanPlani(alanlar, [X, Z, 250], (q, r) => {
      const yol = patika.some(({ l, g }) => l.some((b, i) => i > 0 && cizgiye(q, l[i - 1], b) < g + 0.7));
      return !yol && kaldirim(q, r) && bos(q, 2.6) && !arac(q[0], q[1], 0.25, 9);
    })) {
      e.agac.push(a);
      const cali = a[4] === CINS.cali;
      tut([a[0], a[1]], cali ? 0 : 0.17 * a[2], 5);
    }
    for (const z of p.z ?? [])
      if (z.m === "cim" || z.m === "arsa")
        for (let i = 0; i < z.r[0].length; i += 3 * 5) {
          const q: Nokta = [X + z.r[0][i] / 100, Z + z.r[0][i + 1] / 100],
            r = sabitRastgele(Math.round(q[0] * 13 + q[1] * 7), 5);
          if (r > (z.m === "cim" ? 0.45 : 0.13) || orman.some((o) => icinde(q, o))) continue;
          const k: Nokta = [q[0] + (r - 0.2) * 14, q[1] + (sabitRastgele(Math.round(q[1] * 31), 6) - 0.5) * 7];
          if (kaldirim(k, 2.4) && bos(k, 6) && !arac(k[0], k[1], 0.18, 7)) {
            const t = sabitRastgele(Math.round(q[0] * 3 + q[1]), 8),
              cins = t < 0.26 ? CINS.cam : t < 0.34 ? CINS.servi : t < 0.52 ? CINS.cali : CINS.genis;
            e.agac.push([k[0], k[1], cins === CINS.genis || cins === CINS.cam ? 1.05 + r : 0.85 + r, r * 20, cins]);
            tut(k, cins === CINS.cali ? 0 : 0.18, 5);
          }
        }
  }
  for (const b of binalar) {
    if (!b.dukkan) continue;
    // Kapi onu, basamak ve komsu vitrinin onu acik kalir
    for (const d of dukkanlari(b)) {
      const c = b.cepheler[d.cephe],
        a = Math.atan2(-c.u[1], c.u[0]),
        q = (x: number, o: number): Nokta => [
          c.a[0] + c.u[0] * x + c.d[0] * (o - c.iceri),
          c.a[1] + c.u[1] * x + c.d[1] * (o - c.iceri),
        ];
      const basamak = b.dukkanBasamak?.find((q) => q.cephe === d.cephe && Math.abs(q.x - kapiX(d)) < 0.1),
        // Basamaklarin kapladigi aralik
        uzun = basamak?.yan ? 1 + basamak.n * 0.3 : 1,
        bos0 = basamak ? basamak.x - (basamak.yan < 0 ? uzun : 1) : Infinity,
        bos1 = basamak ? basamak.x + (basamak.yan > 0 ? uzun : 1) : -Infinity;
      for (const { ad, x, o, r, h } of onEsyasi(b.i, d)) {
        if (x + r > bos0 && x - r < bos1) continue;
        const k = q(x, o);
        if (yukseklik && Math.abs(yukseklik(...k) - b.kot0 - d.taban) > 0.7) continue;
        // Kendi cikmasinin alti disaridir
        const cikmada = o < c.iceri + 0.05 && x > 0.3 && x < c.L - 0.3;
        if (kot(...k) <= 0.14 || (!cikmada && icerde(k)) || arac(...k, Math.min(0.45, r)) || !bos(k, r + 0.25)) continue;
        if (ad === "kasa" || ad === "masa" || ad === "semaver") e[ad].push([k[0], k[1], a]);
        else if (ad === "ayak") e.ayak.push([k[0], k[1], a + Math.PI / 2 + (sabitRastgele(b.i, 77 + d.cephe) - 0.5) * 0.5]);
        else e.nesne.push([ad, k[0], k[1], a]);
        if (r) tut(k, Math.min(r, 0.5), h);
      }
    }
  }
  return e;
}

const renkli = (g: THREE.BufferGeometry, r: number) => {
  const h = g.index ? g.toNonIndexed() : g,
    c = new THREE.Color(r),
    a = new Float32Array(h.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
  h.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return h;
};
const kutu = (x: number, y: number, z: number, w: number, h: number, d: number, r: number, ry = 0) =>
  renkli(new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z), r);
const sil = (x: number, y: number, z: number, r1: number, r2: number, h: number, r: number, n = 10) =>
  renkli(new THREE.CylinderGeometry(r1, r2, h, n).translate(x, y, z), r);

/** Iki yuzlu ayakli tahta: her yuz atlastaki bir goz, kenarlar gozun ahsap cercevesi. */
function tahtaGeo() {
  const l = [0, Math.PI].flatMap((a) => {
    const yuz = new THREE.PlaneGeometry(0.58, 0.9).translate(0, 0.49, 0).rotateX(-0.2).translate(0, 0, 0.24),
      sirt = new THREE.BoxGeometry(0.62, 0.96, 0.025).translate(0, 0.48, -0.016).rotateX(-0.2).translate(0, 0, 0.24),
      u = sirt.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setXY(i, 0.02, 0.5);
    return [yuz, sirt].map((g) => g.rotateY(a));
  });
  return mergeGeometries(l);
}
const KUCUK = ["direk", "konteyner", "kasa", "masa", "ayak"] as const,
  EN_COK = { direk: 700, konteyner: 80, kasa: 160, masa: 160, ayak: 120 },
  /** Yakin, orta ve uzak ayrintida ayni anda cizilen agac. */ AGAC_EN_COK = [90, 420, 3200],
  /** Cinslerin boyu, m: orman.ts CINS sirasiyla. */ CINS_BOYU = [9, 9, 15, 2],
  /** Cinslerin gorundugu uzaklik, m. */ CINS_ERIM = [420, 420, 420, 110];
type Kucuk = (typeof KUCUK)[number];
/** Kamera bu kadar donunce (5 derece) liste yenilenir; kadraj disinda da golgesi icin cizilen cevre ve agac boyu, metre. */
const DONUS = Math.cos(0.087),
  GOLGE_YAKIN = 16;
interface Agac {
  x: number;
  y: number;
  z: number;
  olcek: number;
  boy: number;
  cins: number;
  /** Yesilinin tonu, 0-1. */ ton: number;
  m: THREE.Matrix4;
}
export interface AgacModeli {
  yakin: THREE.Mesh[];
  orta: THREE.Mesh[];
}
export class Esyalar {
  readonly grup = new THREE.Group();
  private yaprakGolge?: THREE.Material;
  /** Uzak agac resmini yeniden ceker. */ private resimler: (() => void)[] = [];
  private agac: { ornek: THREE.InstancedMesh; tur: 0 | 1 | 2; cins: number; yerel: THREE.Matrix4; renkli: boolean }[] = [];
  private kucuk: { o: THREE.InstancedMesh; ad: Kucuk; kat: number }[] = [];
  private parcalar = new Map<string, { m: Record<Kucuk, THREE.Matrix4[]>; agac: Agac[] }>();
  private son = new THREE.Vector3(1e9, 0, 0);
  private yon = new THREE.Vector3();
  private sonYon = new THREE.Vector3();
  private sonSurum = -1;
  private sonYakin = 0;
  private kesit = new THREE.Frustum();
  private kure = new THREE.Sphere();
  private atik: { dispose(): void }[] = [];
  constructor(
    m: Malzemeler,
    private orten?: Orten,
  ) {
    const galvaniz = 0xa3a7a8,
      geo = {
        direk: mergeGeometries([
          sil(0, 0.25, 0, 0.13, 0.15, 0.5, 0x7d8182),
          sil(0, 4, 0, 0.055, 0.095, 8, galvaniz),
          renkli(new THREE.CylinderGeometry(0.035, 0.045, 1.7, 8).rotateZ(-1.38).translate(0.82, 8.1, 0), galvaniz),
          kutu(1.85, 8.26, 0, 0.62, 0.09, 0.24, 0x5d6163),
          kutu(1.88, 8.21, 0, 0.46, 0.02, 0.18, 0xf2efe2),
        ]),
        konteyner: mergeGeometries([
          kutu(0, 0.68, 0, 1.36, 0.92, 0.95, 0x4d6b52),
          kutu(0, 1.18, 0, 1.44, 0.09, 1.03, 0x3c5541),
          kutu(0, 0.98, 0.5, 1.44, 0.05, 0.07, 0x3c5541),
          kutu(0, 0.98, -0.5, 1.44, 0.05, 0.07, 0x3c5541),
          ...[-0.55, 0.55].flatMap((x) =>
            [-0.36, 0.36].map((z) =>
              renkli(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 10).rotateX(Math.PI / 2).translate(x, 0.1, z), 0x1d1d1e),
            ),
          ),
        ]),
        kasa: mergeGeometries(
          [0, 1, 2]
            .flatMap((i) => {
              const x = -0.62 + i * 0.62,
                r = [0xc6402c, 0xd98a26, 0x5f8a35][i];
              return [
                kutu(x, 0.62, 0, 0.56, 0.05, 0.4, 0x8a6a42),
                kutu(x, 0.7, 0.2, 0.56, 0.18, 0.02, 0xa07b4c),
                kutu(x, 0.7, -0.2, 0.56, 0.18, 0.02, 0xa07b4c),
                kutu(x - 0.28, 0.7, 0, 0.02, 0.18, 0.4, 0xa07b4c),
                kutu(x + 0.28, 0.7, 0, 0.02, 0.18, 0.4, 0xa07b4c),
                ...Array.from({ length: 15 }, (_, j) =>
                  renkli(
                    new THREE.IcosahedronGeometry(0.062, 0).translate(
                      x - 0.2 + (j % 5) * 0.1,
                      0.775 + 0.018 * ((j * 7) % 3),
                      -0.12 + Math.floor(j / 5) * 0.12,
                    ),
                    r,
                  ),
                ),
              ];
            })
            .concat([kutu(0, 0.3, 0, 1.8, 0.6, 0.34, 0x6e5636)]),
        ),
        masa: mergeGeometries([
          sil(0, 0.7, 0, 0.32, 0.32, 0.03, 0x7a4a2a, 18),
          sil(0, 0.35, 0, 0.025, 0.025, 0.7, 0x3b3e40),
          sil(0, 0.02, 0, 0.2, 0.22, 0.03, 0x3b3e40, 14),
          ...[
            [-0.62, 0.05],
            [0.62, -0.08],
          ].flatMap(([x, z]) => [
            kutu(x, 0.43, z, 0.32, 0.05, 0.32, 0xb48a55),
            ...[-0.13, 0.13].flatMap((a) => [-0.13, 0.13].map((b) => kutu(x + a, 0.2, z + b, 0.03, 0.42, 0.03, 0x8f6a3e))),
          ]),
          ...[-0.12, 0.11].flatMap((x) => [
            sil(x, 0.722, 0.05, 0.055, 0.045, 0.012, 0xe9e7e0, 12),
            sil(x, 0.77, 0.05, 0.026, 0.02, 0.09, 0x9a2f12, 10),
          ]),
        ]),
        ayak: tahtaGeo(),
      };
    for (const ad of KUCUK) {
      const o = new THREE.InstancedMesh(geo[ad]!, ad === "ayak" ? m.levha("ayak", TAHTALAR.join("\n")) : m.parca, EN_COK[ad]);
      o.castShadow = o.receiveShadow = true;
      o.name = ad;
      o.frustumCulled = false;
      o.count = 0;
      this.grup.add(o);
      this.atik.push(o, geo[ad]!);
      this.kucuk.push({ o, ad, kat: ad === "direk" ? 4 : 1.3 });
    }
  }
  /** Savrulan esya ayni gorunumu kullanir. */
  gorsel(ad: "konteyner" | "kasa"): [THREE.BufferGeometry, THREE.Material] {
    const { o } = this.kucuk.find((q) => q.ad === ad)!;
    return [o.geometry, o.material as THREE.Material];
  }
  /** Yerinden kalkan esyayi cizimden cikarir. */
  al(parca: string, ad: "konteyner" | "kasa", x: number, z: number) {
    const l = this.parcalar.get(parca)?.m[ad],
      i = l?.findIndex((q) => Math.hypot(q.elements[12] - x, q.elements[14] - z) < 0.05) ?? -1;
    if (i >= 0) l!.splice(i, 1);
    this.son.x = 1e9;
  }
  ekle(ad: string, p: EsyaPlani, kot: (x: number, z: number) => number) {
    this.parcalar.set(ad, {
      m: Object.fromEntries(
        KUCUK.map((k) => [
          k,
          p[k].map(([x, z, a, y]) =>
            k === "konteyner" || k === "kasa"
              ? yatir(kot, x, z, a)
              : new THREE.Matrix4()
                  .makeRotationY(a)
                  .setPosition(x, k === "masa" ? tabanKot(kot, x, z, 0.6) : (y ?? kot(x, z)), z),
          ),
        ]),
      ) as Record<Kucuk, THREE.Matrix4[]>,
      agac: p.agac.map(([x, z, olcek, a, cins, boy = 1]) => {
        const y = kot(x, z) - 0.03;
        return {
          x,
          y,
          z,
          olcek,
          boy,
          cins: cins ?? 0,
          ton: sabitRastgele(Math.round(x * 7 + z * 3), 41),
          m: new THREE.Matrix4()
            .makeRotationY(a)
            .scale(new THREE.Vector3(olcek, olcek * boy, olcek))
            .setPosition(x, y, z),
        };
      }),
    });
    this.son.x = 1e9;
  }
  cikar(ad: string) {
    this.parcalar.delete(ad);
    this.son.x = 1e9;
  }
  /** Agac modeli ve yaprak dokusu indikten sonra cagrilir; uzaktakiler icin tek kare resim cekilir. */
  agacKur(yakin: THREE.Object3D, orta: THREE.Object3D, yaprak: THREE.Texture, r: THREE.WebGLRenderer) {
    const mt = tacMalzemesi(yaprak);
    mt.userData.kar = 0.8;
    this.yaprakGolge = tacGolgesi(yaprak);
    this.atik.push(mt, yaprak, this.yaprakGolge);
    // Yapraksiz govde ve dallar modelden gelir; yaprak kumeleri modelin kendi yapraklarinin yerine oturur
    const ayir = (o: THREE.Object3D) => {
      const govde: [THREE.BufferGeometry, THREE.Material, THREE.Matrix4][] = [],
        nokta: THREE.Vector3[] = [];
      o.updateMatrixWorld(true);
      o.traverse((q) => {
        const n = q as THREE.Mesh;
        if (!n.isMesh) return;
        if (!/lea/i.test((n.material as THREE.Material).name)) {
          govde.push([n.geometry, n.material as THREE.Material, n.matrixWorld.clone()]);
          return;
        }
        const k = n.geometry.attributes.position,
          adim = Math.max(1, Math.floor(k.count / 1500));
        for (let i = 0; i < k.count; i += adim)
          nokta.push(new THREE.Vector3().fromBufferAttribute(k as THREE.BufferAttribute, i).applyMatrix4(n.matrixWorld));
      });
      return { govde, nokta };
    };
    const a = ayir(yakin),
      b = ayir(orta),
      kabuk = a.govde.find(([, m]) => /trunk/i.test(m.name))?.[1] ?? a.govde[0][1],
      cam = camKur(),
      birim = new THREE.Matrix4();
    this.turKur(0, mt, r, [
      { govde: a.govde, tac: tacGeo(a.nokta, { boy: 1.05, sayi: 300, goz: [0, 1, 2] }) },
      { govde: b.govde, tac: tacGeo(b.nokta, { boy: 1.45, sayi: 120, goz: [0, 1, 2] }) },
    ]);
    this.turKur(1, mt, r, [
      { govde: [[cam.govde, kabuk, birim]], tac: tacGeo(cam.nokta, { boy: 1.1, sayi: 230, goz: [3] }) },
      { govde: [[cam.govde, kabuk, birim]], tac: tacGeo(cam.nokta, { boy: 1.6, sayi: 90, goz: [3] }) },
    ]);
    const servi = serviKur(),
      cali = caliKur();
    this.turKur(CINS.servi, mt, r, [
      {
        govde: [[servi.govde, kabuk, birim]],
        tac: tacGeo(servi.nokta, { boy: 1.25, sayi: 250, goz: [3], dik: 1.5, koyu: 0.62 }),
      },
      { govde: [[servi.govde, kabuk, birim]], tac: tacGeo(servi.nokta, { boy: 1.9, sayi: 84, goz: [3], dik: 1.5, koyu: 0.62 }) },
    ]);
    this.turKur(CINS.cali, mt, r, [
      { govde: [], tac: tacGeo(cali, { boy: 0.72, sayi: 90, goz: [0, 1, 2] }) },
      { govde: [], tac: tacGeo(cali, { boy: 0.95, sayi: 34, goz: [0, 1, 2] }) },
    ]);
    this.son.x = 1e9;
  }
  /** Mevsim degisince uzaktaki agaclarin resmi yenilenir. */
  mevsim() {
    this.resimler.forEach((f) => f());
  }
  private turKur(
    cins: number,
    mt: THREE.Material,
    r: THREE.WebGLRenderer,
    l: { govde: [THREE.BufferGeometry, THREE.Material, THREE.Matrix4][]; tac: THREE.BufferGeometry }[],
  ) {
    l.forEach(({ govde, tac }, tur) => {
      for (const [g, m, yerel] of [...govde, [tac, mt, new THREE.Matrix4()] as (typeof govde)[number]]) {
        const i = new THREE.InstancedMesh(g, m, AGAC_EN_COK[tur]);
        i.castShadow = i.receiveShadow = true;
        i.frustumCulled = false;
        i.name = g === tac ? "yaprak" : "govde";
        if (g === tac) {
          i.customDepthMaterial = this.yaprakGolge;
        }
        // Yakin agacin govdesi ayrintili, golgesi orta ayrintidandir
        if (!tur && g !== tac && l[1].govde[0]?.[0] !== g) i.castShadow = false;
        this.agac.push({ ornek: i, tur: tur as 0 | 1, cins, yerel, renkli: g === tac });
        this.grup.add(i);
        this.atik.push(i, ...(g === tac ? [tac] : []));
      }
    });
    if (l[1].govde[0]?.[0] !== l[0].govde[0]?.[0])
      for (const [g, m, yerel] of l[1].govde) {
        const i = new THREE.InstancedMesh(g, m, AGAC_EN_COK[0]);
        i.castShadow = true;
        i.frustumCulled = false;
        i.name = "govde-golge";
        i.layers.set(GOLGE_KATMANI);
        this.agac.push({ ornek: i, tur: 0, cins, yerel, renkli: false });
        this.grup.add(i);
        this.atik.push(i);
      }
    const { govde, tac } = l[1],
      s = new THREE.Scene();
    for (const [g, m, yerel] of [...govde, [tac, mt, new THREE.Matrix4()] as (typeof govde)[number]]) {
      const o = new THREE.Mesh(g, m);
      o.applyMatrix4(yerel);
      s.add(o);
    }
    const kutu3 = new THREE.Box3().setFromObject(s),
      b = kutu3.getSize(new THREE.Vector3()),
      en = Math.max(b.x, b.z),
      ort = kutu3.getCenter(new THREE.Vector3());
    const h = new THREE.WebGLRenderTarget(256, 512, {
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
        colorSpace: THREE.SRGBColorSpace,
      }),
      k = new THREE.OrthographicCamera(-en / 2, en / 2, b.y / 2, -b.y / 2, 0.1, 50);
    k.position.set(ort.x, ort.y, ort.z + 20);
    s.add(new THREE.HemisphereLight(0xffffff, 0x8a8a78, 3.1));
    const cek = () => {
      const eski = [r.getRenderTarget(), r.getClearAlpha()] as const;
      r.setRenderTarget(h);
      r.setClearColor(0x3f5230, 0);
      r.clear();
      r.render(s, k);
      r.setRenderTarget(eski[0]);
      r.setClearAlpha(eski[1]);
    };
    cek();
    this.resimler.push(cek);
    // Arka yuz ayri levhadir: cift yuzlu malzeme normali ters cevirip agaci karartir
    const levha = new THREE.PlaneGeometry(en, b.y).translate(0, ort.y, 0),
      g = mergeGeometries(
        [0, 1, 2, 3].map((i) =>
          levha
            .clone()
            .rotateY((i * Math.PI) / 2)
            .translate(i % 2 ? 0 : ort.x, 0, i % 2 ? ort.z : 0),
        ),
      )!;
    {
      const n = g.attributes.normal;
      for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
    }
    const um = new THREE.MeshStandardMaterial({ map: h.texture, alphaTest: 0.35, roughness: 1 }),
      i = new THREE.InstancedMesh(g, um, AGAC_EN_COK[2]);
    i.frustumCulled = false;
    i.name = "agac-uzak";
    this.agac.push({ ornek: i, tur: 2, cins, yerel: new THREE.Matrix4(), renkli: true });
    this.grup.add(i);
    this.atik.push(i, g, um, h);
  }
  /** Agaclari uzakliga gore uc ayrintidan birine dagitir; arkada ve binalarin ardinda kalani atlar. */
  guncelle(k: THREE.PerspectiveCamera, yakin: number) {
    tacSaati();
    k.getWorldDirection(this.yon);
    const surum = this.orten?.surum ?? 0,
      K = k.position;
    if (
      K.distanceToSquared(this.son) < 9 &&
      this.yon.dot(this.sonYon) > DONUS &&
      surum === this.sonSurum &&
      yakin === this.sonYakin
    )
      return;
    this.son.copy(K);
    this.sonYon.copy(this.yon);
    this.sonSurum = surum;
    this.sonYakin = yakin;
    // Liste kamera biraz donene kadar yenilenmez: kadraj o kadar genis tutulur
    const genis = k.clone();
    genis.fov = Math.min(150, k.fov * 1.35);
    genis.updateProjectionMatrix();
    genis.updateMatrixWorld();
    this.kesit.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(genis.projectionMatrix, genis.matrixWorldInverse));
    /** Yakindaki gorunmese de golgesi kadraja duser. */
    const cizilir = (x: number, y: number, z: number, h: number, u: number) => {
      this.kure.center.set(x, y + h / 2, z);
      this.kure.radius = h / 2 + 3;
      return (
        (u < GOLGE_YAKIN || this.kesit.intersectsSphere(this.kure) || aynada(this.kure)) &&
        (!this.orten || this.orten.nesne(x, z, y + h))
      );
    };
    for (const { o, ad, kat } of this.kucuk) {
      let n = 0;
      for (const p of this.parcalar.values())
        for (const q of p.m[ad]) {
          const [x, y, z] = [q.elements[12], q.elements[13], q.elements[14]],
            u = Math.hypot(x - K.x, z - K.z);
          if (n < EN_COK[ad] && u < yakin * kat && cizilir(x, y, z, ad === "direk" ? 8.6 : 1.6, u)) o.setMatrixAt(n++, q);
        }
      o.count = n;
      o.visible = n > 0;
      o.instanceMatrix.needsUpdate = true;
    }
    /** Cins x ayrinti; u: kameraya uzaklik. */
    const l: { a: Agac; u: number }[][] = Array.from({ length: CINS_BOYU.length * 3 }, () => []),
      /** Yakin agaclardan kadrajda olanlar; otekilerin yalniz golgesi cizilir. */ gorunen: { a: Agac; u: number }[][] =
        CINS_BOYU.map(() => []);
    for (const p of this.parcalar.values())
      for (const a of p.agac) {
        const u = Math.hypot(a.x - K.x, a.z - K.z);
        if (u > CINS_ERIM[a.cins]) continue;
        const t = u < yakin * 0.42 ? 0 : u < yakin * 1.35 ? 1 : 2;
        if (cizilir(a.x, a.y, a.z, CINS_BOYU[a.cins] * a.olcek * a.boy, u)) l[a.cins * 3 + t].push({ a, u });
      }
    // Sik ormanda sigmayan en uzaktakiler bir alt ayrintiya iner, kaybolmaz
    l.forEach((q, i) => {
      const t = i % 3;
      if (q.length <= AGAC_EN_COK[t]) return;
      q.sort((a, b) => a.u - b.u);
      const artan = q.splice(AGAC_EN_COK[t]);
      if (t < 2) l[i + 1].push(...artan);
    });
    gorunen.forEach((g, c) => {
      for (const q of l[c * 3]) {
        this.kure.center.set(q.a.x, q.a.y + (CINS_BOYU[c] * q.a.olcek * q.a.boy) / 2, q.a.z);
        this.kure.radius = (CINS_BOYU[c] * q.a.olcek * q.a.boy) / 2 + 3;
        if (this.kesit.intersectsSphere(this.kure) || aynada(this.kure)) g.push(q);
      }
    });
    const t = new THREE.Matrix4(),
      c = new THREE.Color();
    for (const a of this.agac) {
      const j = a.tur || a.ornek.castShadow ? l[a.cins * 3 + a.tur] : gorunen[a.cins];
      j.forEach(({ a: q }, i) => {
        a.ornek.setMatrixAt(i, t.multiplyMatrices(q.m, a.yerel));
        // Her agacin yesili biraz baska: sarimsi, koyu, soluk
        const k = q.ton;
        if (a.renkli) a.ornek.setColorAt(i, c.setRGB(0.82 + k * 0.42, 0.9 + ((k * 7) % 1) * 0.2, 0.72 + ((k * 13) % 1) * 0.3));
      });
      a.ornek.count = j.length;
      a.ornek.visible = j.length > 0;
      a.ornek.instanceMatrix.needsUpdate = true;
      if (a.ornek.instanceColor) a.ornek.instanceColor.needsUpdate = true;
    }
  }
  kapat() {
    this.atik.forEach((a) => a.dispose());
  }
}
