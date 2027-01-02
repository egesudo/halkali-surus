import * as THREE from "three";
import { aynada } from "../goruntu/yansima/ayna";
import { kutuKareleri, type Orten } from "./orten";
import { YANSIMA_KATMANI } from "../goruntu/yansima/islak";
import { DEGISIM, UZAK_KATMAN } from "../goruntu/golge";
import type { Malzemeler } from "./malzeme";
import { parcaTuru, uzakParcala, yakinParcala } from "./bina";
import type { BinaPlani } from "./plan";

/** Verilen binalarin tek seferlik gorunumu (test ve onizleme icin). */
export function binaGorseli(planlar: BinaPlani[], m: Malzemeler, a: "yakin" | "uzak"): THREE.Group {
  const g = new THREE.Group(),
    koy = (geo: THREE.BufferGeometry, mt: THREE.Material) => {
      const o = new THREE.Mesh(geo, mt);
      o.castShadow = o.receiveShadow = true;
      g.add(o);
    };
  if (a === "uzak") {
    const u = uzakParcala(planlar);
    koy(u.cephe.geo(), m.uzakCephe);
    koy(u.kiremit.geo(), m.kiremit);
    return g;
  }
  const y = yakinParcala(planlar);
  koy(y.siva.geo(), m.siva);
  koy(y.kiremit.geo(), m.kiremit);
  for (const [ad, l] of y.T) {
    const t = parcaTuru(ad, m),
      o = new THREE.InstancedMesh(t.geo, t.mt, l.m.length);
    l.m.forEach((x, i) => o.setMatrixAt(i, x));
    o.name = ad;
    o.castShadow = t.golge;
    g.add(o);
  }
  return g;
}

const PAY = 8,
  /** Kadrajin bu kadar disindaki binanin balkonu, korkulugu golgesi icin cizilir, metre. */ GOLGE_PAYI = 30;
interface Yakin {
  duvar: THREE.Mesh;
  T: Map<string, { m: Float32Array; c: Float32Array }>;
  son: number;
}
const INCE = new Set(["demir", "klima", "camasir", "baca", "gunes"]);
interface Tur {
  o: THREE.InstancedMesh;
  golge: boolean;
}

interface Kayit {
  p: BinaPlani;
  kure: THREE.Sphere;
  /** Izinin sinirlari: x0, x1, z0, z1. */ kutu: [number, number, number, number];
  cephe: THREE.BatchedMesh;
  no: number;
}
interface Parca {
  kayitlar: number[];
  cephe: THREE.BatchedMesh;
  kiremit: THREE.BatchedMesh;
}
/** Butun binalar: uzak gorunum parca basina iki toplu cizim, yakin gorunum bina basina duvar ve ortak parca kumeleri. */
export class BinaKatmani {
  readonly grup = new THREE.Group();
  private b = new Map<number, Kayit>();
  private parcalar = new Map<string, Parca>();
  private yakin = new Map<number, Yakin>();
  private acik = new Set<number>();
  private tur = new Map<string, Tur>();
  private imza = "";
  private levhalar = new Set<number>();
  private sayac = 0;
  private no = 0;
  /** Telefonda ince parcalar golge dusurmez: secilmez, ama iki kat cizim yuku olur. */ sade = false;
  constructor(
    private m: Malzemeler,
    private orten?: Orten,
  ) {}
  ekle(ad: string, hepsi: BinaPlani[]) {
    const p = hepsi.filter((b) => !b.elle);
    if (!p.length || this.parcalar.has(ad)) return;
    const g = p.map((b) => {
        const u = uzakParcala([b]);
        return [u.cephe.geo(), u.kiremit.geo()] as const;
      }),
      top = (i: 0 | 1, f: (q: THREE.BufferGeometry) => number) => g.reduce((t, q) => t + f(q[i]), 0);
    const toplu = (i: 0 | 1, mt: THREE.Material) => {
      const o = new THREE.BatchedMesh(
        p.length,
        Math.max(
          1,
          top(i, (q) => q.attributes.position.count),
        ),
        Math.max(
          1,
          top(i, (q) => q.index!.count),
        ),
        mt,
      );
      o.castShadow = o.receiveShadow = true;
      o.layers.enable(UZAK_KATMAN);
      o.layers.enable(YANSIMA_KATMANI);
      o.sortObjects = false;
      this.grup.add(o);
      return o;
    };
    const cephe = toplu(0, this.m.uzakCephe),
      kiremit = toplu(1, this.m.kiremit),
      birim = new THREE.Matrix4(),
      kayitlar: number[] = [];
    p.forEach((b, i) => {
      const n = cephe.addInstance(cephe.addGeometry(g[i][0]));
      cephe.setMatrixAt(n, birim);
      if (g[i][1].index!.count) kiremit.setMatrixAt(kiremit.addInstance(kiremit.addGeometry(g[i][1])), birim);
      g[i].forEach((q) => q.dispose());
      const k = this.no++,
        alt = Math.max(...b.cepheler.map((c) => c.alt.bosluk));
      kayitlar.push(k);
      this.b.set(k, {
        p: b,
        cephe,
        no: n,
        kutu: [0, 1].flatMap((e) => [Math.min, Math.max].map((f) => f(...b.ust.map((q) => q[e])))) as Kayit["kutu"],
        kure: new THREE.Sphere(
          new THREE.Vector3(b.orta[0], b.kot0 + (b.h - alt) / 2, b.orta[1]),
          Math.hypot((b.h + alt) / 2 + 2, Math.max(...b.ust.map((q) => Math.hypot(q[0] - b.orta[0], q[1] - b.orta[1]))) + 1.5),
        ),
      });
    });
    cephe.userData.blok = kiremit.userData.blok = Float32Array.from(kayitlar.flatMap((k) => [...this.kareler(k)]));
    cephe.computeBoundingSphere();
    kiremit.computeBoundingSphere();
    this.parcalar.set(ad, { kayitlar, cephe, kiremit });
    DEGISIM.bina++;
  }
  cikar(ad: string) {
    const q = this.parcalar.get(ad);
    if (!q) return;
    this.parcalar.delete(ad);
    for (const k of q.kayitlar) {
      this.b.delete(k);
      this.acik.delete(k);
      const y = this.yakin.get(k);
      if (y) {
        this.sil(y.duvar);
        y.duvar.geometry.dispose();
        this.yakin.delete(k);
      }
    }
    for (const o of [q.cephe, q.kiremit]) {
      o.removeFromParent();
      o.dispose();
    }
    this.imza = "";
  }
  yakinMi(kimlik: number) {
    return [...this.acik].some((i) => this.b.get(i)!.p.i === kimlik);
  }
  /** Binanin dokundugu 10 m'lik kareler; tepesine cati ve anten payi eklenir. */
  private kareler(i: number) {
    const { p, kutu } = this.b.get(i)!;
    return kutuKareleri(...kutu, p.kot0 + p.h + 3);
  }
  private gorunur(i: number) {
    const { p, kutu } = this.b.get(i)!;
    return !this.orten || this.orten.kutu(...kutu, p.kot0 + p.h + 3);
  }
  private kur(i: number) {
    const y = yakinParcala([this.b.get(i)!.p]),
      duvar = new THREE.Mesh(y.siva.geo(), this.m.siva);
    duvar.castShadow = duvar.receiveShadow = true;
    duvar.layers.enable(UZAK_KATMAN);
    duvar.layers.enable(YANSIMA_KATMANI);
    duvar.visible = false;
    duvar.userData.blok = this.kareler(i);
    this.grup.add(duvar);
    this.yakin.set(i, {
      duvar,
      son: 0,
      T: new Map(
        [...y.T].map(([ad, l]) => {
          const a = new Float32Array(l.m.length * 16),
            c = new Float32Array(l.m.length * 3);
          l.m.forEach((x, j) => {
            x.toArray(a, j * 16);
            l.c[j].toArray(c, j * 3);
          });
          return [ad, { m: a, c }];
        }),
      ),
    });
  }
  guncelle(k: THREE.PerspectiveCamera, yakin: number, hepsi = false) {
    this.sayac++;
    let hak = hepsi ? Infinity : 3;
    const ac: [number, number][] = [];
    this.b.forEach(({ p: b, kure }, i) => {
      const dx = b.orta[0] - k.position.x,
        dz = b.orta[1] - k.position.z,
        kaba = Math.hypot(dx, dz) - kure.radius;
      if (kaba > yakin + PAY) return;
      const u = Math.min(
        ...b.cepheler.map((c) => {
          const t = Math.max(0, Math.min(c.L, (k.position.x - c.a[0]) * c.u[0] + (k.position.z - c.a[1]) * c.u[1]));
          return Math.hypot(c.a[0] + c.u[0] * t - k.position.x, c.a[1] + c.u[1] * t - k.position.z);
        }),
      );
      if (u < yakin + (this.acik.has(i) ? PAY : 0)) ac.push([u, i]);
    });
    const yeni = new Set<number>();
    for (const [, i] of ac.sort((a, b) => a[0] - b[0])) {
      if (!this.yakin.has(i)) {
        if (hak-- <= 0) continue;
        this.kur(i);
      }
      this.yakin.get(i)!.son = this.sayac;
      // Arkada kalan bina hazir bekler ama uzak haliyle durur: gorunecegi an yakini acilir
      if (this.gorunur(i)) yeni.add(i);
    }
    for (const i of this.acik)
      if (!yeni.has(i)) {
        this.goster(i, true);
        this.yakin.get(i)!.duvar.visible = false;
      }
    for (const i of yeni)
      if (!this.acik.has(i)) {
        this.goster(i, false);
        // Ortme durumu eski olabilir: uzak hali kapanan bina ayni karede gorunsun
        const { duvar } = this.yakin.get(i)!;
        duvar.visible = true;
        duvar.layers.enable(0);
        duvar.userData.surum = -1;
      }
    this.acik = yeni;
    // Kucuk parcalar yalniz gorus alanindaki binalar icin; golge dusurenler biraz disindakiler icin de
    const f = new THREE.Frustum(),
      genis = k.clone();
    genis.fov = Math.min(150, k.fov * 1.35);
    genis.updateProjectionMatrix();
    k.updateMatrixWorld();
    f.setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(genis.projectionMatrix, k.matrixWorldInverse.copy(k.matrixWorld).invert()),
    );
    const s = new THREE.Sphere(),
      icinde = (pay: number) =>
        new Set(
          [...yeni].filter((i) => {
            const { kure } = this.b.get(i)!;
            s.set(kure.center, kure.radius + pay);
            return f.intersectsSphere(s) || aynada(s);
          }),
        ),
      gor = icinde(0),
      golgeli = icinde(GOLGE_PAYI),
      imza = [yeni, gor, golgeli].map((q) => [...q].join()).join("|");
    if (imza !== this.imza) this.levhalar = this.adLevhalari(yeni);
    this.m.adTabela.iste(this.levhalar);
    if (imza === this.imza) return;
    this.imza = imza;
    const say = new Map<string, number>();
    for (const i of yeni)
      for (const [ad, l] of this.yakin.get(i)!.T) {
        if (!this.tur.has(ad)) this.turKur(ad, 64);
        if ((this.tur.get(ad)!.golge ? golgeli : gor).has(i)) say.set(ad, (say.get(ad) ?? 0) + l.m.length / 16);
      }
    for (const [ad, t] of this.tur) {
      const n = say.get(ad) ?? 0;
      let o = t.o;
      if (n > o.instanceMatrix.count) {
        this.sil(o);
        o = this.turKur(ad, Math.ceil(n * 1.5)).o;
      }
      o.count = 0;
      o.visible = n > 0;
      if (!n) continue;
      for (const i of yeni) {
        const l = this.yakin.get(i)!.T.get(ad);
        if (!l || !(t.golge ? golgeli : gor).has(i)) continue;
        (o.instanceMatrix.array as Float32Array).set(l.m, o.count * 16);
        (o.instanceColor!.array as Float32Array).set(l.c, o.count * 3);
        o.count += l.m.length / 16;
      }
      o.instanceMatrix.needsUpdate = o.instanceColor!.needsUpdate = true;
    }
    if (this.yakin.size > 160)
      for (const [i, y] of this.yakin)
        if (this.sayac - y.son > 200) {
          this.sil(y.duvar);
          y.duvar.geometry.dispose();
          this.yakin.delete(i);
        }
  }
  /** Yakindaki gercek adli levhalarin siralari. */
  private adLevhalari(acik: Set<number>) {
    const s = new Set<number>();
    for (const i of acik) {
      const c = this.yakin.get(i)!.T.get("adTabela")?.c;
      if (c) for (let j = 0; j < c.length; j += 3) s.add(Math.round(c[j] * 255) + 256 * Math.round(c[j + 1] * 255));
    }
    return s;
  }
  private goster(i: number, uzak: boolean) {
    const k = this.b.get(i)!;
    k.cephe.setVisibleAt(k.no, uzak);
  }
  private turKur(ad: string, n: number): Tur {
    const t = parcaTuru(ad, this.m),
      golge = t.golge && !(this.sade && INCE.has(ad)),
      o = new THREE.InstancedMesh(t.geo, t.mt, n);
    o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
    o.castShadow = golge;
    o.receiveShadow = true;
    o.frustumCulled = false;
    o.count = 0;
    o.name = ad;
    this.grup.add(o);
    const s = { o, golge };
    this.tur.set(ad, s);
    return s;
  }
  private sil(o: THREE.Mesh) {
    o.removeFromParent();
    if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose();
  }
  /** Ortak parca geometrileri paylasildigindan burada silinmez. */
  kapat() {
    this.tur.forEach((t) => this.sil(t.o));
    this.yakin.forEach((y) => y.duvar.geometry.dispose());
    for (const ad of [...this.parcalar.keys()]) this.cikar(ad);
  }
}
