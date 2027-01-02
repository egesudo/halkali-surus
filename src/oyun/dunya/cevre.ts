// Haritadan akan dunya: yakin parcalar iscide hesaplanir, kucuk islere bolunup eklenir; uzaklasan silinir.
import type { ZeminSinifi } from "../fizik/zemin";
import * as THREE from "three";
import { anaKatman, Orten } from "./orten";
import { AYNA_KATMANI } from "../goruntu/yansima/ayna";
import { PARCA, parcaAdi, type Parca, type Temel } from "../../ortak/bicim";
import { uzaklik, type Nokta } from "../../ortak/geo";
import type { FizikDunya } from "../fizik/dunya";
import { dene, ikili, json } from "../yukle";
import { CanliAg, doluluk, type Doluluk } from "../yaya/yuruyus";
import type { HafifEsya } from "../arac/savrulan";
import { Esyalar } from "./esya";
import type { GeceIsiklari } from "../goruntu/gece";
import type { Yasam } from "./yasam";
import { BinaKatmani } from "./katman";
import { odaAcisi, odada, odaYeri, type Oda, type OdaTuru } from "./ic-mekan";
import { dukkanlari, kapiX } from "./dukkanlar";
import { tabanKot } from "./esya";
import type { Malzemeler } from "./malzeme";
import type { BinaPlani } from "./plan";
import { meshKur, ParcaKurucu, type ParcaVerisi } from "./parca-kur";
import { Silusya, type SilusyaVerisi } from "./silusya";
import { Arazi } from "../../ortak/arazi";
import { gokPayiYukle } from "../goruntu/gok-pay";
import { kotOku, TAS_YOL, yolSinifi } from "./yol";

/** Serit, haritadaki genislikten degil gercek asfalt kenarindan olculur: bina yaninda yol daralir. */
export function seritYeri(
  sokaklar: { p: Nokta[]; bos?: number }[],
  kot: (x: number, z: number) => number,
  x: number,
  z: number,
  yon: number,
): { x: number; z: number; yon: number } {
  let e = Infinity,
    bos: number | undefined,
    r = { x, z, yon };
  for (const s of sokaklar)
    for (let i = 1; i < s.p.length; i++) {
      const a = s.p[i - 1],
        b = s.p[i],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        L = Math.hypot(dx, dz);
      if (L < 1) continue;
      const t = Math.max(0.02, Math.min(0.98, ((x - a[0]) * dx + (z - a[1]) * dz) / (L * L))),
        px = a[0] + dx * t,
        pz = a[1] + dz * t,
        d = Math.hypot(px - x, pz - z);
      if (d >= e) continue;
      e = d;
      const y = Math.atan2(dx, dz);
      bos = s.bos;
      r = { x: px, z: pz, yon: bos === undefined && Math.cos(y - yon) < 0 ? y + Math.PI : y };
    }
  // Bir yaninda arac duran tek yonlu sokak: bos seride, yolun yonunde
  if (bos !== undefined) return { x: r.x - Math.cos(r.yon) * bos, z: r.z + Math.sin(r.yon) * bos, yon: r.yon };
  const c = -Math.cos(r.yon),
    n = Math.sin(r.yon),
    acik = (i: 1 | -1) => {
      let w = 0;
      while (
        w < 6.4 &&
        [-2.2, 0, 2.2].every(
          (b) => kot(r.x + c * (w + 0.1) * i + Math.sin(r.yon) * b, r.z + n * (w + 0.1) * i + Math.cos(r.yon) * b) < 0.115,
        )
      )
        w += 0.1;
      return w;
    };
  const sag = acik(1),
    sol = acik(-1),
    o = sag > 2.5 ? Math.min(3.2, sag / 2) : Math.max((sag - sol) / 2, sag - 1.25);
  return { x: r.x + c * o, z: r.z + n * o, yon: r.yon };
}

/** Parca verisini ureten yer: isci ya da (isci acilamazsa) ana is parcacigi. */
export interface Uretici {
  iste(ad: string): Promise<ParcaVerisi>;
  kapat(): void;
}
export function isciUretici(kok: string, temel: Temel, s: AbortSignal): Uretici {
  const yerinde = (): Uretici => {
    const k = new ParcaKurucu(temel, (ad) => dene(() => json<Parca>(`${kok}harita/${ad}.json`, s), s, 5));
    return { iste: (ad) => k.kur(ad), kapat() {} };
  };
  let w: Worker | undefined, yedek: Uretici | undefined;
  const bekleyen = new Map<string, { ver(v: ParcaVerisi): void; bozul(e: unknown): void }>();
  const bozuldu = () => {
    w?.terminate();
    w = undefined;
    yedek ??= yerinde();
    for (const [ad, b] of bekleyen) yedek.iste(ad).then(b.ver, b.bozul);
    bekleyen.clear();
  };
  try {
    w = new Worker(`${kok}isci/parca.js`);
    w.onerror = bozuldu;
    w.postMessage({ kok, temel });
    w.onmessage = ({ data: d }: MessageEvent<{ ad: string; veri?: ParcaVerisi; hata?: string }>) => {
      const b = bekleyen.get(d.ad);
      bekleyen.delete(d.ad);
      if (d.veri) b?.ver(d.veri);
      else b?.bozul(new Error(d.hata));
    };
  } catch {
    yedek = yerinde();
  }
  return {
    iste: (ad) =>
      yedek
        ? yedek.iste(ad)
        : new Promise((ver, bozul) => {
            bekleyen.set(ad, { ver, bozul });
            w!.postMessage({ ad });
          }),
    kapat() {
      w?.terminate();
      bekleyen.clear();
    },
  };
}

type Carpisma = ReturnType<FizikDunya["yuzey"]>;
/** Oyuncunun E ile kullandigi yer. y: ayagin bastigi kot; yuk: oturma yuksekligi. */
export interface EtkiYeri {
  x: number;
  z: number;
  y: number;
  yon: number;
  tur: "otur" | "koltuk" | "tezgah" | "simit";
  oda?: OdaTuru;
  yuk?: number;
}
interface Yuklu {
  v: ParcaVerisi;
  grup: THREE.Group;
  dolu: Doluluk;
  /** Icine girilen dukkanlar; m: odanin ortasi. */ odalar: { p: BinaPlani; oda: Oda; m: Nokta }[];
  carpisma: Carpisma[] | null;
  /** Carpisma kurulurken: yapilanlar ve kalan isler. */ kurulan?: { l: Carpisma[]; is: (() => void)[] };
  /** Esya engellerinin carpisma dizisindeki yeri. */ bas: number;
}
const DILIM = 3;
/** Agin, parcanin DILIM x DILIM bolumunden i'ncisine dusen ucgenleri; bossa null. */
export function dilim(
  kose: Float32Array,
  sira: Uint32Array,
  X: number,
  Z: number,
  i: number,
): [Float32Array, Uint32Array] | null {
  const no = (v: number) => Math.max(0, Math.min(DILIM - 1, Math.floor((v * DILIM) / PARCA))),
    yeni = new Map<number, number>(),
    k: number[] = [],
    s: number[] = [];
  for (let t = 0; t < sira.length; t += 3) {
    let x = 0,
      z = 0;
    for (let j = 0; j < 3; j++) {
      x += kose[sira[t + j] * 3] / 3;
      z += kose[sira[t + j] * 3 + 2] / 3;
    }
    if (no(z - Z) * DILIM + no(x - X) !== i) continue;
    for (let j = 0; j < 3; j++) {
      const a = sira[t + j];
      let b = yeni.get(a);
      if (b === undefined) {
        yeni.set(a, (b = k.length / 3));
        k.push(kose[a * 3], kose[a * 3 + 1], kose[a * 3 + 2]);
      }
      s.push(b);
    }
  }
  return s.length ? [Float32Array.from(k), Uint32Array.from(s)] : null;
}
const FIZIK = 90,
  FIZIK_BIRAK = 150;
/** Noktanin parca karesine uzakligi. */
const uzak = (ad: string, x: number, z: number) => {
  const [u, v] = ad.split("_").map(Number);
  return Math.hypot(Math.max(u * PARCA - x, 0, x - (u + 1) * PARCA), Math.max(v * PARCA - z, 0, z - (v + 1) * PARCA));
};

/** Yerdeki binalarin taban izleri. */
const izler = (v: ParcaVerisi) => v.planlar.filter((b) => !b.taban).map((b) => b.zemin);

export class Cevre {
  readonly grup = new THREE.Group();
  readonly binalar: BinaKatmani;
  readonly esya: Esyalar;
  readonly ag: CanliAg;
  readonly arazi: Arazi;
  readonly orten = new Orten();
  private bak = new Uint32Array(2);
  private aynaBak = new Uint32Array(2);
  /** Ekran kartina henuz gitmemis aglar; karede ikisi gorunmese de cizilir ki kose donunce hepsi birden yuklenmesin. */
  private yuklenecek: THREE.Object3D[] = [];
  private zorlu: THREE.Object3D[] = [];
  readonly parcalar = new Map<string, Yuklu>();
  private yolda = new Map<string, number>();
  private isler: { ad: string; f: () => void }[] = [];
  private kapali = false;
  private sayac = 0;
  private silusya?: Silusya;
  private gokKapat?: () => void;
  constructor(
    readonly temel: Temel,
    private m: Malzemeler,
    private uretici: Uretici,
    private fizik: FizikDunya | null,
    public yaricap: number,
    private saat = () => performance.now(),
  ) {
    this.arazi = new Arazi(temel.kaba);
    this.binalar = new BinaKatmani(m, this.orten);
    this.esya = new Esyalar(m, this.orten);
    this.grup.add(this.binalar.grup, this.esya.grup);
    this.ag = new CanliAg(
      new Map(temel.parcalar.map((ad, i) => [ad, i])),
      (x, z) => this.asfaltta(x, z),
      (x, z, r) => this.dolu(x, z, r),
      (x, z) => this.arazi.egim(x, z),
    );
  }
  /** Baslangic cevresi hazir olana kadar bekler. */
  static async kur(
    kok: string,
    m: Malzemeler,
    s: AbortSignal,
    ilerle: (o: number) => void,
    fizik: FizikDunya,
    yaricap: number,
    yer: { x: number; z: number },
  ): Promise<Cevre> {
    const temel = await json<Temel>(`${kok}harita/temel.json`, s),
      c = new Cevre(temel, m, isciUretici(kok, temel, s), fizik, yaricap),
      ilk = temel.parcalar.filter((ad) => uzak(ad, yer.x, yer.z) < 130);
    try {
      ilerle(0.1);
      let hata = 0;
      while (ilk.some((ad) => !c.parcalar.has(ad))) {
        s.throwIfAborted();
        c.akit(yer.x, yer.z, 30);
        hata = ilk.some((ad) => (c.yolda.get(ad) ?? 0) < 0) ? hata + 1 : 0;
        if (hata > 3) throw new Error("harita parcasi inmedi");
        ilerle(0.1 + (0.9 * ilk.filter((ad) => c.parcalar.has(ad)).length) / ilk.length);
        await new Promise((r) => setTimeout(r, 8));
      }
      c.fizikAyarla(yer.x, yer.z);
      if (temel.gok)
        try {
          c.gokKapat = await dene(() => gokPayiYukle(kok, temel.gok!), s, 3);
        } catch (e) {
          s.throwIfAborted();
          console.warn("gök payı inmedi", e);
        }
      // Uzak sehir: inmezse oyun yine acilir
      try {
        const [v, r] = await Promise.all([
          dene(() => json<SilusyaVerisi>(`${kok}harita/silusya.json`, s), s, 3),
          dene(() => ikili(`${kok}harita/zemin.webp`, (a) => new THREE.TextureLoader().loadAsync(a)), s, 3),
        ]);
        r.colorSpace = THREE.SRGBColorSpace;
        r.anisotropy = 4;
        c.silusya = new Silusya(v, m.uzakCephe, r, yaricap + 650, temel.kaba);
        c.grup.add(c.silusya.grup);
        c.silusya.guncelle(
          yer.x,
          yer.z,
          (ad) => c.parcalar.has(ad),
          (ad) => c.ag.var(ad),
        );
      } catch (e) {
        s.throwIfAborted();
        console.warn("uzak görünüm inmedi", e);
      }
      s.throwIfAborted();
      return c;
    } catch (e) {
      c.kapat();
      throw e;
    }
  }
  /** Her karede cagrilir: eksik parcayi ister, gelenin islerini sureye bolerek yapar. */
  akit(x: number, z: number, sure = 5) {
    if (this.sayac++ % 12 === 0) {
      const istenen = this.temel.parcalar
        .map((ad) => [uzak(ad, x, z), ad] as const)
        .filter(([u]) => u < this.yaricap)
        .sort((a, b) => a[0] - b[0]);
      let acik = [...this.yolda.values()].filter((t) => t > 0).length;
      for (const [, ad] of istenen) {
        if (acik >= 3) break;
        const t = this.yolda.get(ad) ?? 0;
        if (this.parcalar.has(ad) || t > 0 || (t < 0 && this.saat() < -t)) continue;
        acik++;
        this.yolda.set(ad, 1);
        this.uretici.iste(ad).then(
          (v) => this.geldi(v),
          () => this.yolda.set(ad, -(this.saat() + 4000)),
        );
      }
      for (const ad of this.parcalar.keys()) if (uzak(ad, x, z) > this.yaricap + 110) this.sil(ad);
      this.silusya?.guncelle(
        x,
        z,
        (ad) => this.parcalar.has(ad),
        (ad) => this.ag.var(ad),
      );
    }
    if (this.fizik) this.fizikAyarla(x, z);
    const son = this.saat() + sure;
    while (this.isler.length && this.saat() < son) this.isler.shift()!.f();
  }
  private park?: { ekle(ad: string, p: ParcaVerisi["park"]): void; cikar(ad: string): void };
  private yasam?: Yasam;
  yasamBagla(y: Yasam) {
    this.yasam = y;
    for (const [ad, q] of this.parcalar) y.ekle(ad, q.v.yasam, this.tabanda);
  }
  /** Yeni parcanin malzemelerini gorunmeden once hazirlar; oyun baslamadan bos kalir. */
  isit?: (o: THREE.Object3D) => Promise<unknown> | undefined;
  private gece?: GeceIsiklari;
  geceBagla(g: GeceIsiklari) {
    this.gece = g;
    for (const [ad, q] of this.parcalar) g.ekle(ad, q.v.esya.direk, q.v.yasam.isik, (x, z) => this.yukseklik(x, z), izler(q.v));
  }
  parkBagla(p: NonNullable<Cevre["park"]>) {
    this.park = p;
    for (const [ad, y] of this.parcalar) p.ekle(ad, y.v.park);
  }
  private geldi(v: ParcaVerisi) {
    if (this.kapali) return;
    const grup = new THREE.Group(),
      ad = v.ad,
      y: Yuklu = {
        v,
        grup,
        dolu: doluluk(v.planlar, v.esya.engeller),
        odalar: v.planlar.flatMap((p) =>
          (p.odalar ?? []).map((oda) => ({ p, oda, m: odaYeri(p, oda, (oda.x1 - oda.x0) / 2, oda.D / 2) })),
        ),
        carpisma: null,
        bas: 0,
      },
      is = (f: () => void) => this.isler.push({ ad, f });
    is(() => {
      this.arazi.ekle(ad, v.arazi);
      this.parcalar.set(ad, y);
      // Derlenmemis malzemeyle cizilen ilk kare donar; parca hazir olunca gorunur
      if (this.isit) grup.visible = false;
      this.grup.add(grup);
    });
    for (let i = 0; i < v.mesh.length; i += 4)
      is(() => {
        for (const q of v.mesh.slice(i, i + 4)) grup.add(meshKur(q, this.m));
      });
    is(() => this.binalar.ekle(ad, v.planlar));
    is(() => this.esya.ekle(ad, v.esya, (x, z) => this.yukseklik(x, z)));
    is(() => this.ag.ekle(ad, v.yaya));
    is(() => this.yasam?.ekle(ad, v.yasam, this.tabanda));
    is(() => this.gece?.ekle(ad, v.esya.direk, v.yasam.isik, (x, z) => this.yukseklik(x, z), izler(v)));
    is(() => this.park?.ekle(ad, v.park));
    is(() => {
      this.yolda.delete(ad);
      v.mesh = [];
      this.yuklenecek.push(...grup.children);
      this.orten.ekle(ad, v.orten, Math.max(0, ...v.planlar.map((p) => p.kot0 + p.h)));
      const ac = () => void (grup.visible = true),
        p = this.isit?.(grup);
      if (p) void p.finally(ac);
      else ac();
    });
  }
  private sil(ad: string) {
    if (this.yolda.has(ad)) return;
    const y = this.parcalar.get(ad)!;
    this.parcalar.delete(ad);
    this.orten.cikar(ad);
    this.arazi.cikar(ad);
    this.fizikSil(y);
    this.binalar.cikar(ad);
    this.esya.cikar(ad);
    this.ag.cikar(ad);
    this.park?.cikar(ad);
    this.yasam?.cikar(ad);
    this.gece?.cikar(ad);
    y.grup.traverse((o) => {
      const n = o as THREE.InstancedMesh;
      if (n.isInstancedMesh) n.dispose();
      if (!(n as THREE.Mesh).isMesh) return;
      n.geometry.dispose();
      this.m.levhaBirak(n.material as THREE.Material);
    });
    y.grup.removeFromParent();
  }
  private fizikSil(y: Yuklu) {
    (y.carpisma ?? y.kurulan?.l)?.forEach((c) => this.fizik!.sil(c));
    y.carpisma = null;
    y.kurulan = undefined;
  }
  /** Yakin parcalarin carpisma govdeleri: karede bir dilim; oyuncunun ayaginin altindaki beklemeden biter. */
  private fizikAyarla(x: number, z: number) {
    let hak = 1;
    for (const [ad, y] of [...this.parcalar].sort((a, b) => uzak(a[0], x, z) - uzak(b[0], x, z))) {
      const u = uzak(ad, x, z);
      if (u > FIZIK_BIRAK && (y.carpisma || y.kurulan)) this.fizikSil(y);
      if (y.carpisma || u > FIZIK || (hak <= 0 && u > 25)) continue;
      const k = (y.kurulan ??= this.fizikIsleri(ad, y));
      do k.is.shift()!();
      while (k.is.length && u <= 25);
      hak--;
      if (k.is.length) continue;
      y.carpisma = k.l;
      y.kurulan = undefined;
    }
  }
  private fizikIsleri(ad: string, y: Yuklu) {
    const f = this.fizik!,
      l: Carpisma[] = [],
      [u, v] = ad.split("_").map(Number),
      is = [y.v.yuzey, y.v.duvar].flatMap((g) =>
        Array.from({ length: DILIM * DILIM }, (_, i) => () => {
          const p = dilim(g.kose, g.sira, u * PARCA, v * PARCA, i);
          if (p) l.push(f.yuzey(...p));
        }),
      );
    is.push(() => {
      y.bas = l.length;
      for (const e of y.v.esya.engeller) l.push(f.silindir(e.x, this.yukseklik(e.x, e.z) - 0.2, e.z, e.r, e.h));
    });
    return { l, is };
  }
  hafifEsya(x: number, z: number, r: number): HafifEsya[] {
    return this.yanlar(x, z, r).flatMap((y) =>
      (["konteyner", "kasa"] as const).flatMap((ad) =>
        y.v.esya[ad].filter((q) => Math.hypot(q[0] - x, q[1] - z) < r).map((q) => ({ ad, x: q[0], z: q[1], aci: q[2] })),
      ),
    );
  }
  /** Esyayi cizimden ve duragan carpismadan kaldirir; kotunu dondurur. */
  esyaAl(e: HafifEsya): number {
    for (const [parca, y] of this.parcalar) {
      const l = y.v.esya[e.ad],
        i = l.findIndex((q) => q[0] === e.x && q[1] === e.z);
      if (i < 0) continue;
      l.splice(i, 1);
      this.esya.al(parca, e.ad, e.x, e.z);
      const E = y.v.esya.engeller;
      for (let j = E.length - 1; j >= 0; j--)
        if (Math.hypot(E[j].x - e.x, E[j].z - e.z) < 0.7 && E[j].h < 1.6) {
          y.dolu.sil(E[j]);
          E.splice(j, 1);
          if (y.carpisma) this.fizik!.sil(y.carpisma.splice(y.bas + j, 1)[0]);
        }
      this.ag.duzelt(e.x, e.z);
    }
    return this.yukseklik(e.x, e.z);
  }
  /** Noktanin altinda carpisma yuzeyi kurulu mu. Harita disi hazir sayilir: orada sinir duvari var. */
  hazir(x: number, z: number) {
    const ad = parcaAdi(x, z);
    return !this.ag.var(ad) || !!this.parcalar.get(ad)?.carpisma;
  }
  /** Gorunen butun parcalar kurulu, bekleyen is yok. */
  tamam(x: number, z: number) {
    return !this.isler.length && this.temel.parcalar.every((ad) => uzak(ad, x, z) >= this.yaricap || this.parcalar.has(ad));
  }
  private yanlar(x: number, z: number, pay: number): Yuklu[] {
    const r: Yuklu[] = [],
      a = Math.floor((x - pay) / PARCA),
      b = Math.floor((x + pay) / PARCA),
      c = Math.floor((z - pay) / PARCA),
      d = Math.floor((z + pay) / PARCA);
    for (let u = a; u <= b; u++)
      for (let v = c; v <= d; v++) {
        const y = this.parcalar.get(`${u}_${v}`);
        if (y) r.push(y);
      }
    return r;
  }
  /** Mutlak yukseklik. ust: bunun ustundeki yuzeyler (kopru) sayilmaz; verilmezse yerden 3 m. */
  yukseklik = (x: number, z: number, ust?: number): number => {
    const yer = this.arazi.oku(x, z);
    let e = -Infinity;
    for (const y of this.yanlar(x, z, 0.5)) {
      const [h, i] = kotOku(y.v.yuzey, x, z, ust ?? yer + 3);
      if (i >= 0 && h > e) e = h;
    }
    return e === -Infinity ? yer : e;
  };
  /** Goreli kotu bilinen yerin (serit, tabliye, alt gecit) mutlak yuksekligi: kendi katinin yuzeyi. */
  katta = (x: number, z: number, kot: number): number => {
    const yer = this.arazi.oku(x, z) + kot;
    for (const y of this.yanlar(x, z, 0.5)) {
      const [h, i] = kotOku(y.v.yuzey, x, z, yer + 1);
      if (i >= 0 && Math.abs(h - yer) < 1.5) return h;
    }
    return yer;
  };
  /** Girilebilen dukkanlar ve binalari, yakindan uzaga. */
  odalar(x: number, z: number, r: number): { p: BinaPlani; oda: Oda; u: number }[] {
    return [...this.parcalar.values()]
      .flatMap((y) => y.odalar)
      .map(({ p, oda, m }) => ({ p, oda, u: Math.hypot(m[0] - x, m[1] - z) }))
      .filter((q) => q.u < r)
      .sort((a, b) => a.u - b.u);
  }
  /** Yuklu parcalarda gercek adi bilinen dukkanlarin kapi onu. */
  *kapilar(): Generator<[parca: string, [ad: string, x: number, z: number][]]> {
    for (const [ad, { v }] of this.parcalar)
      yield [
        ad,
        v.planlar.flatMap((p) =>
          dukkanlari(p).flatMap((d): [string, number, number][] => {
            if (!d.ad || !d.bilinen) return [];
            const c = p.cepheler[d.cephe],
              x = kapiX(d),
              o = 0.8 - c.iceri;
            return [[d.ad, c.a[0] + c.u[0] * x + c.d[0] * o, c.a[1] + c.u[1] * x + c.d[1] * o]];
          }),
        ),
      ];
  }
  /** Yakindaki etkilesim yerleri: oturaklar, simit arabasi ve dukkanlarin ici. */
  etkiYerleri(x: number, z: number, r: number): EtkiYeri[] {
    const l: EtkiYeri[] = [],
      yakin = (a: number, b: number) => Math.abs(a - x) < r && Math.abs(b - z) < r;
    for (const { v } of this.parcalar.values()) {
      const { oturak, nesne } = v.yasam,
        s = nesne.simit_arabasi ?? [];
      for (let i = 0; i < oturak.length; i += 3)
        if (yakin(oturak[i], oturak[i + 1]))
          l.push({
            x: oturak[i],
            z: oturak[i + 1],
            y: tabanKot(this.yukseklik, oturak[i], oturak[i + 1], 0.5),
            yon: oturak[i + 2],
            tur: "otur",
          });
      for (let i = 0; i < s.length; i += 4)
        if (yakin(s[i], s[i + 1]))
          l.push({ x: s[i], z: s[i + 1], y: this.yukseklik(s[i], s[i + 1]), yon: s[i + 2], tur: "simit" });
    }
    for (const { p, oda } of this.odalar(x, z, r + 6))
      for (const n of oda.nokta) {
        const q = odaYeri(p, oda, n.x, n.o);
        if (yakin(...q))
          l.push({ x: q[0], z: q[1], y: p.kot0 + oda.y0, yon: odaAcisi(p, oda, n.aci), tur: n.tur, oda: oda.tur, yuk: n.y });
      }
    return l;
  }
  /** Ic mekanda dukkan tabani, disarida yerin yuksekligi. */
  tabanda = (x: number, z: number): number => {
    for (const y of this.parcalar.values())
      for (const { p, oda, m } of y.odalar)
        if (Math.hypot(m[0] - x, m[1] - z) < 12 && odada(p, oda, x, z, 0.45)) return p.kot0 + oda.y0;
    return this.yukseklik(x, z);
  };
  /** Araziye goreli kot: asfalt 0-0,1, kaldirim 0,15, kopru 6. */
  kot = (x: number, z: number): number => {
    const yer = this.arazi.oku(x, z);
    let e = -Infinity,
      g = 0;
    for (const y of this.yanlar(x, z, 0.5)) {
      const [h, i, k] = kotOku(y.v.yuzey, x, z, yer + 3);
      if (i >= 0 && h > e) {
        e = h;
        g = k;
      }
    }
    return g;
  };
  asfaltta = (x: number, z: number): boolean => yolSinifi(this.yuzeySinifi(x, z));
  zeminSinifi = (x: number, z: number, ust?: number): ZeminSinifi => {
    const a = this.yuzeySinifi(x, z, ust);
    return (a === 3 ? 2 : a === TAS_YOL ? 0 : a) as ZeminSinifi;
  };
  private yuzeySinifi = (x: number, z: number, ust?: number): number => {
    const sinir = ust ?? this.arazi.oku(x, z) + 3;
    let e = -Infinity,
      a = 0;
    for (const y of this.yanlar(x, z, 0.5)) {
      const [h, i] = kotOku(y.v.yuzey, x, z, sinir);
      if (i >= 0 && h > e) {
        e = h;
        a = y.v.yuzey.asfalt[i / 3];
      }
    }
    return a;
  };
  /** Noktanin harita parcasi yuklu mu (harita disi yuklu sayilmaz). */
  yuklu = (x: number, z: number) => this.parcalar.has(parcaAdi(x, z));
  /** Cim uzerindeki noktanin kotu; cim degilse ya da bina altindaysa bos. */
  cimKotu = (x: number, z: number): number | undefined => {
    const sinir = this.arazi.oku(x, z) + 3;
    let e = -Infinity,
      a = 0;
    for (const y of this.yanlar(x, z, 0.5)) {
      const [h, i] = kotOku(y.v.yuzey, x, z, sinir);
      if (i >= 0 && h > e) {
        e = h;
        a = y.v.yuzey.asfalt[i / 3];
      }
    }
    return a === 2 && !this.dolu(x, z, 0.25) ? e : undefined;
  };
  dolu = (x: number, z: number, r: number): boolean => this.yanlar(x, z, 12).some((y) => y.dolu(x, z, r));
  /** Yakin binalarin ayrintisini kurar ve acar; hepsi: tek cagrida eksik kalmasin. */
  guncelle(k: THREE.PerspectiveCamera, yakin: number, hepsi = false) {
    this.binalar.guncelle(k, yakin, hepsi); // Uzaktaki yol cizgisi ve yama gozle secilmez
    for (const y of this.parcalar.values())
      for (const o of y.grup.children)
        if (!o.userData.zemin && !o.userData.hep) {
          const b = (o as THREE.InstancedMesh).isInstancedMesh
            ? (o as THREE.InstancedMesh).boundingSphere
            : (o as THREE.Mesh).geometry.boundingSphere;
          if (b) o.visible = b.center.distanceTo(k.position) - b.radius < yakin * (o.userData.ic ? 1 : 3);
        }
    this.esya.guncelle(k, yakin);
  }
  /** Her karede, cizilecekler secilmeden once: binalarin arkasinda kalanlari ayirir. */
  ortenAdimi(k: THREE.PerspectiveCamera, yakin: number) {
    k.updateMatrixWorld();
    this.orten.hesapla(k.position);
    const bak = this.bak,
      { surum } = this.orten;
    this.orten.bakis(k, bak);
    for (const g of [this.binalar.grup, ...[...this.parcalar.values()].map((y) => y.grup)])
      for (const o of g.children) {
        const b = o.userData as { blok?: Float32Array; yon?: Uint32Array; golgeli?: boolean; surum?: number };
        // Uzaklik yuzunden zaten kapali aga bakilmaz; acilinca sirasi gelir
        if (!b.blok || !o.visible) continue;
        b.yon ??= new Uint32Array(2);
        if (b.surum !== surum) {
          b.surum = surum;
          this.orten.yonler(b.blok, b.yon);
          // Binanin, minarenin golgesi uzaga duser: kendisi gizliyken de golgesi kalir
          b.golgeli =
            o.castShadow && (g === this.binalar.grup || o.name.startsWith("simge-") || this.orten.gorunur(b.blok, true));
        }
        anaKatman(o, ((b.yon[0] & bak[0]) | (b.yon[1] & bak[1])) !== 0, b.golgeli);
      }
    for (const o of this.zorlu) o.frustumCulled = true;
    this.zorlu = this.yuklenecek.splice(0, 2);
    for (const o of this.zorlu) {
      o.frustumCulled = false;
      o.layers.enable(0);
    }
    this.esya.guncelle(k, yakin);
  }
  /** Ana kameranin yonune gore gizlenen ama aynanin baktigi yonde gorunenleri ayna katmanina alir. */
  aynaKatmani(k: THREE.PerspectiveCamera) {
    const bak = this.aynaBak;
    this.orten.bakis(k, bak);
    for (const g of [this.binalar.grup, ...[...this.parcalar.values()].map((y) => y.grup)])
      for (const o of g.children) {
        const { yon } = o.userData as { yon?: Uint32Array };
        if (yon && ((yon[0] & bak[0]) | (yon[1] & bak[1])) !== 0) o.layers.enable(AYNA_KATMANI);
        else o.layers.disable(AYNA_KATMANI);
      }
  }
  private sokaklar(x: number, z: number, pay: number) {
    return this.yanlar(x, z, pay).flatMap((y) => y.v.sokaklar);
  }
  sokakAdi(x: number, z: number): string {
    let e = 14,
      ad = "";
    for (const s of this.sokaklar(x, z, 60))
      for (let i = 1; i < s.p.length; i++) {
        const a = s.p[i - 1],
          b = s.p[i];
        if (
          Math.min(a[0], b[0]) - 14 > x ||
          Math.max(a[0], b[0]) + 14 < x ||
          Math.min(a[1], b[1]) - 14 > z ||
          Math.max(a[1], b[1]) + 14 < z
        )
          continue;
        const dx = b[0] - a[0],
          dz = b[1] - a[1],
          t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))),
          d = uzaklik([a[0] + dx * t, a[1] + dz * t], [x, z]);
        if (d < e) {
          e = d;
          ad = s.ad;
        }
      }
    return ad;
  }
  /** En yakin sokakta sag serit: yer ve yon (yone en yakin gidis). */
  seritYeri(x: number, z: number, yon: number) {
    return seritYeri(this.sokaklar(x, z, 120), this.kot, x, z, yon);
  }
  kapat() {
    if (this.kapali) return;
    this.gokKapat?.();
    this.kapali = true;
    this.uretici.kapat();
    this.isler = [];
    this.yolda.clear();
    for (const ad of [...this.parcalar.keys()]) this.sil(ad);
    this.esya.kapat();
    this.binalar.kapat();
    this.silusya?.kapat();
    this.grup.removeFromParent();
  }
}
