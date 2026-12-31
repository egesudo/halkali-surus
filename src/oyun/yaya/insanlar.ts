// Yuruyen kalabalik: modelleri yukler, yuruyusu goruntuye baglar.
import type { Cevre } from "../dunya/cevre";
import * as THREE from "three";
import { json, model } from "../yukle";
import type { Poz } from "../dunya/yasam-plani";
import { pozKur, type PozAdi, type PozParcasi } from "./poz";
import type { FizikDunya } from "../fizik/dunya";
import { Dusus } from "./dusus";
import { Insan, InsanModeli, Klipler } from "./insan";
import { Yayalar, type CanliAg, type AracDurumu, type YayaAgi, type YayaTuru } from "./yuruyus";

/** Siralama kalabaligin dagilimidir; ilk 8'i dusuk kalitede de gorunur. */
const KISILER: [ad: string, cins: "m" | "f", tur: YayaTuru][] = [
  ["esarpli", "f", "yetiskin"],
  ["montlu", "m", "yetiskin"],
  ["yelekli", "m", "yasli"],
  ["genc_kadin", "f", "yetiskin"],
  ["genc_erkek", "m", "yetiskin"],
  ["hirkali", "f", "yetiskin"],
  ["takim_elbiseli", "m", "yasli"],
  ["ceketli", "f", "yetiskin"],
  ["erkek_cocuk", "m", "cocuk"],
  ["esarpli_genc", "f", "cocuk"],
];
/** Ayni model ikinci kez gelirse giysisi baska tonda olur. */
const TON = [undefined, 0xb9c4d6, 0xe0cdb4, 0xa9b0a4],
  EN_COK = 24,
  /** Ayni anda dusen en cok yaya. */ DUSEN_EN_COK = 4;

export class Insanlar {
  readonly grup = new THREE.Group();
  private kisi: Insan[] = [];
  private kare = 0;
  private surum = 0;
  private dusen = new Map<number, Dusus>();
  private constructor(
    readonly yuruyus: Yayalar,
    private modeller: InsanModeli[],
    private yer: Pick<Cevre, "yukseklik" | "arazi">,
  ) {
    yuruyus.liste.forEach((y, i) => {
      const p = new Insan(modeller[i % modeller.length], y.faz, undefined, TON[Math.floor(i / modeller.length) % TON.length]);
      this.kisi.push(p);
      this.grup.add(p.grup);
    });
  }
  static async yukle(
    kok: string,
    d: "yuksek" | "dusuk",
    s: AbortSignal,
    ag: YayaAgi,
    yer: Pick<Cevre, "yukseklik" | "arazi">,
    merkez: { x: number; z: number },
  ): Promise<Insanlar> {
    const y = `${kok}varlik/model/`,
      [h, b, ...g] = await Promise.all([
        model(`${y}hareket.glb`, s),
        json<Record<string, { hiz: number; sure: number }>>(`${y}hareket.json`, s),
        ...KISILER.map(([ad]) => model(`${y}${ad}-${d}.glb`, s)),
      ]);
    const k = new Klipler(h, b),
      m = KISILER.map(([ad, cins, tur], i) => new InsanModeli(g[i], k, cins, tur, ad === "yelekli", d === "dusuk"));
    return new Insanlar(
      new Yayalar(
        ag,
        d === "yuksek" ? EN_COK : 14,
        KISILER.map((q) => q[2]),
        merkez,
        11,
      ),
      m,
      yer,
    );
  }
  /** Oturan, satan ve bakan insanlarin pisirilmis halleri. */
  pozlar(): Partial<Record<Poz, PozParcasi[]>> {
    const k = (ad: string, z: PozAdi, an: number) => pozKur(this.modeller[KISILER.findIndex(([q]) => q === ad)], z, an);
    return {
      otur1: k("yelekli", "otur", 1),
      otur2: k("montlu", "otur", 3),
      cay: k("takim_elbiseli", "cay", 2),
      satici1: k("montlu", "satici", 1),
      satici2: k("hirkali", "satici", 2),
      bakan1: k("esarpli", "bakan", 1),
      bakan2: k("ceketli", "bakan", 4),
    };
  }
  /** Oyuncunun kisisi: ayni modelden ayri bir ornek. */
  kisiYap(ad: string): Insan {
    return new Insan(
      this.modeller[
        Math.max(
          0,
          KISILER.findIndex(([k]) => k === ad),
        )
      ],
      0,
    );
  }
  /** Aracin degdigi yaya duser; yer yoksa false. */
  dusur(i: number, hiz: THREE.Vector3, f: FizikDunya): boolean {
    const y = this.yuruyus.liste[i];
    if (this.dusen.size >= DUSEN_EN_COK || this.dusen.has(i) || y.uyku) return false;
    const d = new Dusus(f, this.kisi[i], this.yer.yukseklik);
    y.hal = "dustu";
    y.bekliyor = false;
    y.gercek = 0;
    d.baslat(hiz);
    this.dusen.set(i, d);
    return true;
  }
  private duseniGuncelle(i: number, d: Dusus, dt: number, merkez: { x: number; z: number }) {
    const y = this.yuruyus.liste[i];
    // Oyuncu isinlandi ya da parca silindi: govdeler birakilir, yaya yeniden yerlestirilir
    if (Math.hypot(d.yer.x - merkez.x, d.yer.z - merkez.z) > 110 || y.x > 1e5) d.kapat();
    else {
      d.adim(dt);
      y.x = d.yer.x;
      y.z = d.yer.z;
      this.kisi[i].grup.visible = true;
    }
    if (!d.bitti) return;
    this.dusen.delete(i);
    this.yuruyus.kaldir(i, d.yon);
  }
  guncelle(dt: number, araclar: AracDurumu[], merkez: { x: number; z: number }, k: THREE.PerspectiveCamera, sayi: number) {
    this.kare++;
    const l = this.yuruyus.liste,
      surum = (this.yuruyus.ag as Partial<CanliAg>).surum ?? 0;
    if (surum !== this.surum) {
      this.surum = surum;
      this.yuruyus.yenile();
    }
    if (dt > 0) this.yuruyus.adim(Math.min(dt, 0.05), araclar, merkez);
    const f = new THREE.Frustum().setFromProjectionMatrix(
        new THREE.Matrix4().multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse),
      ),
      b = new THREE.Sphere(new THREE.Vector3(), 1.5);
    l.forEach((y, i) => {
      const dusen = this.dusen.get(i);
      if (dusen) return this.duseniGuncelle(i, dusen, dt, merkez);
      const p = this.kisi[i],
        u = Math.hypot(y.x - k.position.x, y.z - k.position.z);
      const kot = this.yer.yukseklik(y.x, y.z);
      y.y = kot - this.yer.arazi.oku(y.x, y.z);
      p.grup.position.set(y.x, kot, y.z);
      p.grup.rotation.y = y.yon;
      b.center.set(y.x, p.grup.position.y + 0.9, y.z);
      const gor = !y.uyku && u < 85,
        icinde = f.intersectsSphere(b);
      if (i < sayi) this.yuruyus.uyut(i, false);
      else if (!y.uyku && (this.kare === 1 || !gor || (!icinde && u > 12))) {
        this.yuruyus.uyut(i, true);
        p.grup.visible = false;
        return;
      } // Goz onundeki yaya kaybolmaz: once uzaklasir
      // Arkada kalan yakindakinin yalniz golgesi gorunebilir
      p.grup.visible = gor && (icinde || u < 7);
      if (p.grup.visible) p.guncelle(dt, y.gercek, u > 45 ? 2 : u > 25 ? 1 : 0, this.kare + i);
    });
  }
  kapat() {
    this.dusen.forEach((d) => d.kapat());
    this.dusen.clear();
    this.kisi.forEach((p) => p.kapat());
    this.modeller.forEach((m) =>
      m.sahne.traverse((o) => {
        const q = o as THREE.Mesh;
        if (!q.isMesh) return;
        q.geometry.dispose();
        const t = q.material as THREE.MeshStandardMaterial;
        t.map?.dispose();
        t.normalMap?.dispose();
        t.dispose();
      }),
    );
    this.grup.removeFromParent();
  }
}
