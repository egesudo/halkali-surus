// Yuruyen kalabalik: modelleri yukler, yuruyusu goruntuye baglar.
import type { Cevre } from "../dunya/cevre";
import * as THREE from "three";
import { aynada } from "../goruntu/yansima/ayna";
import type { Orten } from "../dunya/orten";
import { sabitRastgele } from "../../ortak/geo";
import { json, model } from "../yukle";
import type { Poz } from "../dunya/yasam-plani";
import { durusKur, pozKur, type PozAdi, type PozParcasi } from "./poz";
import { okulCikisi, okulGirisi, rolPayi } from "./niyet";
import type { UstEsya } from "./yuk";
import type { FizikDunya } from "../fizik/dunya";
import { Dusus } from "./dusus";
import { kolDurusu, semsiyeYap, type KolDurusu } from "./semsiye";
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
  EN_COK = 34,
  /** Lider ve yaninda yuruyen: arkadas, cift, anne ile cocuk, iki emekli. */
  ESLER: [number, number][] = [
    [3, 4],
    [7, 8],
    [2, 6],
    [0, 9],
    [13, 14],
    [17, 18],
    [10, 15],
    [23, 24],
    [22, 26],
    [27, 28],
  ],
  /** Bu yagmurdan sonra semsiyeler acilir. */ SEMSIYE = 0.25,
  /** Ayni anda dusen en cok yaya. */ DUSEN_EN_COK = 4;

const INCE = ["genc_erkek", "genc_kadin", "erkek_cocuk"],
  KALIN: Record<string, number> = { montlu: 0.12, ceketli: 0.3, hirkali: 0.45, yelekli: 0.6, takim_elbiseli: 0.6 };
/** Kisin ince, yazin kalin giyimli azalir; gecis mevsiminde hepsi birdir. */
export const giysiPayi = (ad: string, derece: number) =>
  derece < 11 ? (INCE.includes(ad) ? 0.4 : 1) : 1 + ((KALIN[ad] ?? 1) - 1) * Math.min(1, Math.max(0, (derece - 18) / 5));
/** Kisin bere ve atki, yazin kimi kasket takar. Basortulu ve kasketlide yoktur. */
export function mevsimlik(ad: string, no: number, derece: number): UstEsya[] {
  const r = (t: number) => sabitRastgele(no, t),
    l: UstEsya[] = [];
  if (ad.startsWith("esarpli")) return l;
  // Yelekli amcanin kasketi vardir
  const bas = ad !== "yelekli";
  if (derece < 11) {
    if (bas && r(51) < 0.55) l.push("bere");
    if (r(52) < 0.5) l.push("atki");
  } else if (bas && derece > 22 && r(53) < (ad === "genc_kadin" || ad === "takim_elbiseli" ? 0.05 : 0.28)) l.push("sapka");
  return l;
}

/** Ayagi yere bastirilan yayalarin uzakligi, m. */
const AYAK_UZAGI = 25;
export class Insanlar {
  readonly grup = new THREE.Group();
  private kisi: Insan[] = [];
  private kare = 0;
  private bakis = new THREE.Vector3();
  private bakisAni = 0;
  private surum = 0;
  private dusen = new Map<number, Dusus>();
  private olcek: number[] = [];
  private semsiye = new Map<number, THREE.Mesh>();
  private kol = new Map<InsanModeli, KolDurusu>();
  private canli = 1;
  /** Kimin sokakta oldugu: kisi turunun bu saatteki payina gore sira. */ private sira: number[] = [];
  private yukDurusu = new Map<string, Map<string, THREE.Quaternion>>();
  /** 0..1 */ yagmur = 0;
  /** Havanin sicakligi, derece; giysiyi belirler. */ sicaklik = 17;
  private constructor(
    readonly yuruyus: Yayalar,
    private modeller: InsanModeli[],
    private yer: Pick<Cevre, "yukseklik" | "arazi"> & { orten?: Orten },
  ) {
    // Gorunmeyen kisinin 80 kemigi bosuna hesaplanmaz; grup yerinden oynamaz
    this.grup.updateMatrixWorld = (zorla) => {
      for (const p of this.kisi) if (p.grup.visible) p.grup.updateMatrixWorld(zorla);
    };
    yuruyus.liste.forEach((y, i) => {
      const p = new Insan(modeller[i % modeller.length], y.faz, undefined, TON[Math.floor(i / modeller.length) % TON.length]);
      this.kisi.push(p);
      // Boy ve yapi kisiden kisiye degisir
      const k = 0.955 + sabitRastgele(i, 21) * 0.09,
        en = k * (0.96 + sabitRastgele(i, 22) * 0.1);
      this.olcek.push(k);
      p.grup.scale.set(en, k, en);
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
        d === "yuksek" ? EN_COK : 18,
        KISILER.map((q) => q[2]),
        merkez,
        11,
        ESLER,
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
    if (this.dusen.size >= DUSEN_EN_COK || this.dusen.has(i) || y.uyku || y.iceride) return false;
    this.semsiyeAc(i, false);
    this.kisi[i].grup.scale.setScalar(1);
    const d = new Dusus(f, this.kisi[i], this.yer.yukseklik);
    y.hal = "dustu";
    y.ugrak = y.asama = y.eylem = y.varis = y.yol = y.kot = undefined;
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
    const k = this.olcek[i];
    this.kisi[i].grup.scale.setScalar(k);
    this.yuruyus.kaldir(i, d.yon);
  }
  private semsiyeAc(i: number, ac: boolean) {
    const p = this.kisi[i],
      o = this.semsiye.get(i);
    if (!!o === ac) return;
    if (!ac) {
      o!.removeFromParent();
      this.semsiye.delete(i);
      p.tut = undefined;
      return;
    }
    let k = this.kol.get(p.model);
    if (!k) this.kol.set(p.model, (k = kolDurusu(p.model)));
    p.tasi(mevsimlik(KISILER[i % KISILER.length][0], i, this.sicaklik), i);
    const y = semsiyeYap(i, k.el);
    p.tut = k.q;
    p.grup.add(y);
    this.semsiye.set(i, y);
  }
  /** Elindeki ve sirtindaki: semsiye varsa kol ona ayrilir. */
  private donat(i: number, p: Insan) {
    const y = this.yuruyus.liste[i],
      l: UstEsya[] = [],
      { saat, hafta } = this.yuruyus;
    if (y.rol === "ogrenci" && saat !== undefined && hafta % 7 && hafta % 7 < 6 && saat > 7 && saat < 17) l.push("canta");
    if (!this.semsiye.has(i)) {
      if (y.eylem === "telefon" || y.eylem === "telefonda") l.push(y.eylem);
      const yuk = y.yuk === "koli" && y.eylem ? undefined : y.yuk;
      if (yuk) l.push(yuk);
      p.tut = yuk && y.eylem !== "otur" ? this.yukKolu(p.model, yuk) : undefined;
    }
    if (!this.semsiye.has(i)) l.push(...mevsimlik(KISILER[i % KISILER.length][0], i, this.sicaklik));
    p.tasi(l, i);
  }
  private yukKolu(m: InsanModeli, yuk: "torba" | "koli") {
    const ad = `${this.modeller.indexOf(m)}-${yuk}`;
    let q = this.yukDurusu.get(ad);
    if (!q) this.yukDurusu.set(ad, (q = durusKur(m, yuk).q));
    return q;
  }
  /** Her kisi turu saatine gore azalir: gece cocuk, sabah erken emekli yoktur. */
  private sirala() {
    const { saat, hafta, liste } = this.yuruyus;
    if (saat === undefined) return (this.sira = liste.map((_, i) => i));
    const puan = liste.map(
      (y, i) =>
        (i + 0.5) /
        Math.max(0.01, rolPayi(y.rol ?? "calisan", saat, hafta) * giysiPayi(KISILER[i % KISILER.length][0], this.sicaklik)),
    );
    this.sira = [];
    liste
      .map((_, i) => i)
      .sort((a, b) => puan[a] - puan[b])
      .forEach((i, k) => (this.sira[i] = puan[i] > 90 * liste.length ? 1e3 : k));
  }
  /** Kisinin o an baktigi yer: gecit basinda yolun iki yani, yanindaki arkadasi ya da yaklasan oyuncu. */
  private bakilan(i: number, merkez: { x: number; z: number }): THREE.Vector3 | undefined {
    const l = this.yuruyus.liste,
      y = l[i],
      r = sabitRastgele(i, 41),
      // Bakislar kisacik ve herkeste baska andadir
      an = (this.bakisAni * 0.16 + r) % 1,
      kot = (y.kot ?? y.zemin ?? 0) + 1.55;
    if (y.eylem === "telefon" || y.eylem === "telefonda") return;
    if (y.bekliyor || y.hal === "bekle") {
      const a = y.yon + (an % 0.5 < 0.25 ? 1 : -1) * 0.95;
      return this.bakis.set(y.x + Math.sin(a) * 8, kot - 0.4, y.z + Math.cos(a) * 8);
    }
    const es = y.es ?? y.lider;
    if (es !== undefined && !l[es].uyku && an < 0.4) return this.bakis.set(l[es].x, kot, l[es].z);
    const u = Math.hypot(merkez.x - y.x, merkez.z - y.z);
    if (u > 0.6 && u < 5.5 && an > 0.5 && an < 0.5 + 0.35 * r + 0.1) return this.bakis.set(merkez.x, kot - 0.1, merkez.z);
  }
  guncelle(dt: number, araclar: AracDurumu[], merkez: { x: number; z: number }, k: THREE.PerspectiveCamera, sayi: number) {
    this.kare++;
    this.bakisAni = (this.bakisAni + dt) % 1e4;
    const l = this.yuruyus.liste,
      surum = (this.yuruyus.ag as Partial<CanliAg>).surum ?? 0;
    if (surum !== this.surum) {
      this.surum = surum;
      this.yuruyus.yenile();
    }
    // Carsida kalabalik, kapisiz yerde tenha
    if (this.kare % 90 === 1) {
      const { saat, hafta, ag } = this.yuruyus;
      this.canli = 0.7 + 0.3 * this.yuruyus.canlilik(merkez);
      // Okul kapisinin onu giris ve cikista dolar
      if (
        saat !== undefined &&
        (okulCikisi(saat, hafta) || okulGirisi(saat, hafta)) &&
        ag.ugrak?.some((u) => u.cins === "okul" && Math.hypot(u.x - merkez.x, u.z - merkez.z) < 120)
      )
        this.canli = 1.4;
      this.sirala();
    }
    sayi = Math.round(sayi * this.canli);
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
      y.zemin = kot;
      y.y = kot - this.yer.arazi.oku(y.x, y.z);
      p.grup.position.set(y.x, y.kot ?? kot, y.z);
      p.grup.rotation.y = y.yon;
      b.center.set(y.x, p.grup.position.y + 0.9, y.z);
      const gor = !y.uyku && !y.iceride && u < 85,
        icinde = f.intersectsSphere(b) || aynada(b);
      if (this.sira[i] < sayi) this.yuruyus.uyut(i, false);
      else if (!y.uyku && (this.kare === 1 || !gor || (!icinde && u > 12))) {
        this.yuruyus.uyut(i, true);
        p.grup.visible = false;
        return;
      } // Goz onundeki yaya kaybolmaz: once uzaklasir
      // Arkada kalan yakindakinin yalniz golgesi gorunebilir
      p.grup.visible = gor && (icinde || u < 7) && this.yer.orten?.nesne(y.x, y.z, p.grup.position.y + 2.2) !== false;
      // Semsiye goz onunde acilip kapanmaz: yaya kapidan cikarken ya da uzaktayken
      if (!p.grup.visible || u > 30) this.semsiyeAc(i, this.yagmur > SEMSIYE && y.tur !== "cocuk" && sabitRastgele(i, 23) < 0.62);
      if (!p.grup.visible) return;
      if ((this.kare + i) % 6 === 0 || this.kare < 3) this.donat(i, p);
      p.guncelle(dt, y.gercek / this.olcek[i], u > 45 ? 2 : u > AYAK_UZAGI ? 1 : 0, this.kare + i, y.eylem);
      if (u < AYAK_UZAGI && y.eylem !== "otur") p.canlan(dt, y.gercek, this.bakilan(i, merkez));
      if (u < AYAK_UZAGI && y.eylem !== "otur" && y.kot === undefined) p.ayakBas(dt, this.yer.yukseklik);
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
