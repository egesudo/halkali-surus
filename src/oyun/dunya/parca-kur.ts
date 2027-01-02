// Tek harita parcasinin butun hesabi: iscide (Web Worker) ya da sinamada calisir. Sonuc duz veridir, kopyasiz aktarilir.
import { gecitBaslari, koridorKur, type Koridor } from "./koridor";
import type { TrafikAgi } from "../trafik/serit";
import * as THREE from "three";
import { UZAK_KATMAN } from "../goruntu/golge";
import { bloklar, ortenKur, type OrtenVerisi } from "./orten";
import { YANSIMA_KATMANI } from "../goruntu/yansima/islak";
import { noktalar, PARCA, type Parca, type Temel } from "../../ortak/bicim";
import { Arazi, araziCoz, KENAR } from "../../ortak/arazi";
import { elleAlanda } from "../../ortak/elle";
import { cizgiye, icinde, sabitRastgele, type Nokta } from "../../ortak/geo";
import { doluluk, yayaAgi, type YayaAgi } from "../yaya/yuruyus";
import { binaCarpisma } from "./bina";
import { donatiKur } from "./donati";
import { esyaPlani, type EsyaPlani } from "./esya";
import { elleKur } from "./elle/kur";
import { elleMesh } from "./elle/mesh";
import { odaAcisi, odaCiz, odaKur, odaYeri } from "./ic-mekan";
import { bosMalzemeler, type Malzemeler } from "./malzeme";
import { binaPlani, type BinaPlani } from "./plan";
import { parkPlani, type ParkPlani, parkTarafi, SERIT_KAYMA } from "../arac/park";
import { avlular, banklar, duraklar, kapilar } from "../yaya/ugrak";
import { bulvarKur } from "./bulvar";
import { levhaKur } from "./levhalar";
import { duvarEkle, simgeKur } from "./simge";
import { pazarMi, yasamPlani, type YasamPlani } from "./yasam-plani";
import { yolKur, type AdliParca, type KotVerisi } from "./yol";

type LevhaTuru = Parameters<Malzemeler["levha"]>[0];
export interface MeshVerisi {
  malzeme: string;
  ad: string;
  ek: Record<string, unknown>;
  sira: number;
  golge: boolean;
  nitelik: Record<string, { d: Float32Array; b: number }>;
  indeks?: Uint32Array;
  ornek?: Float32Array;
  /** Ornek basina renk. */ renk?: Float32Array;
  /** Dokundugu kareler ve oradaki tepesi; ortme elemesi icin. */ blok: Float32Array;
}
export interface ParcaVerisi {
  ad: string;
  mesh: MeshVerisi[];
  yuzey: KotVerisi;
  /** Arazi izgarasi, metre. */ arazi: Float32Array;
  planlar: BinaPlani[];
  orten: OrtenVerisi;
  park: ParkPlani;
  duvar: { kose: Float32Array; sira: Uint32Array };
  esya: EsyaPlani;
  yasam: YasamPlani;
  /** bos: tek yana park edilen tek yonlu sokakta bos seridin ortasi, yolun yonune gore saga arti. */ sokaklar: {
    ad: string;
    p: Nokta[];
    bos?: number;
  }[];
  yaya: Pick<YayaAgi, "dugum" | "gecit" | "ugrak">;
}

const YAN = [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => [a, b])).filter(([a, b]) => a || b);
/** Bina tabanlarinin 20 metrelik izgarasi. */
function icerdeMi(halkalar: Nokta[][]): (q: Nokta) => boolean {
  const iz = new Map<string, Nokta[][]>();
  for (const h of halkalar) {
    const xs = h.map((q) => q[0]),
      zs = h.map((q) => q[1]);
    for (let u = Math.floor(Math.min(...xs) / 20); u <= Math.floor(Math.max(...xs) / 20); u++)
      for (let v = Math.floor(Math.min(...zs) / 20); v <= Math.floor(Math.max(...zs) / 20); v++) {
        const k = `${u},${v}`,
          l = iz.get(k);
        if (l) l.push(h);
        else iz.set(k, [h]);
      }
  }
  return (q) => (iz.get(`${Math.floor(q[0] / 20)},${Math.floor(q[1] / 20)}`) ?? []).some((h) => icinde(q, h));
}

export class ParcaKurucu {
  private ham = new Map<string, Promise<AdliParca>>();
  private kotlar = new Map<string, KotVerisi>();
  private arazi: Arazi;
  private m = bosMalzemeler();
  private anahtar = new Map<THREE.Material, string>();
  private varOlan: Set<string>;
  private otopark: Nokta[][];
  private meydan: Nokta[][];
  constructor(
    private temel: Temel,
    private oku: (ad: string) => Promise<Parca>,
  ) {
    this.varOlan = new Set(temel.parcalar);
    this.arazi = new Arazi(temel.kaba);
    this.otopark = temel.alanlar.filter((a) => a.t === "otopark").map((a) => noktalar(a.p));
    this.meydan = temel.alanlar.filter((a) => a.t === "meydan").map((a) => noktalar(a.p));
    for (const [k, x] of Object.entries(this.m)) if (x instanceof THREE.Material) this.anahtar.set(x, k);
    this.m.levha = (tur, metin = "", renk = 0) => {
      const x = new THREE.MeshStandardMaterial();
      this.anahtar.set(x, `levha|${tur}|${metin}|${renk}`);
      return x;
    };
  }
  private yolu?: Promise<Koridor | undefined>;
  /** Araclarin gectigi yer. Serit dosyasi inmezse sehir yine kurulur. */
  private koridor() {
    return (this.yolu ??= this.oku("trafik").then(
      (ag) => koridorKur(ag as unknown as TrafikAgi),
      () => (this.yolu = undefined),
    ));
  }
  private getir(ad: string): Promise<AdliParca> {
    let p = this.ham.get(ad);
    if (!p) {
      p = this.oku(ad).then((q) => ({ ad, ...q }));
      p.catch(() => this.ham.delete(ad));
      this.ham.set(ad, p);
      this.buda(this.ham);
    }
    return p;
  }
  private buda(m: Map<string, unknown>) {
    while (m.size > 70) m.delete(m.keys().next().value!);
  }
  async kur(ad: string): Promise<ParcaVerisi> {
    const [u, v] = ad.split("_").map(Number),
      yan = YAN.map(([a, b]) => `${u + a}_${v + b}`).filter((k) => this.varOlan.has(k)),
      [serit, [p, ...komsu]] = await Promise.all([this.koridor(), Promise.all([ad, ...yan].map((k) => this.getir(k)))]);
    for (const k of [p, ...komsu]) this.arazi.ekle(k.ad, k.e);
    const gecitte = gecitBaslari([p, ...komsu]),
      arac: Koridor = (x, z, r, h) => gecitte(x, z, r) || !!serit?.(x, z, r, h);
    const kotlar = komsu.map((k) => {
      let q = this.kotlar.get(k.ad);
      if (!q) {
        q = yolKur([k], this.m, this.temel.adlar, { parcalar: [], kotlar: [], arazi: this.arazi }, true).yuzey;
        this.kotlar.set(k.ad, q);
        this.buda(this.kotlar);
      }
      return q;
    });
    const yol = yolKur([p], this.m, this.temel.adlar, { parcalar: komsu, kotlar, arazi: this.arazi }),
      planlar = binaPlani(
        p.b,
        yol.kot,
        [p, ...komsu].flatMap((k) => k.b),
        this.arazi.oku,
        yol.asfaltta,
      ),
      yanBina = komsu.flatMap((k) => k.b.filter((b) => !b.a).map((b) => ({ zemin: noktalar(b.p) })));
    for (const b of planlar) {
      const l = odaKur(b, this.arazi.oku);
      if (l.length) b.odalar = l;
    }
    // Ray, peron, rampa ve kopru altinda agac olmaz
    const hat = [
        ...this.temel.raylar.map((r) => ({ l: noktalar(r), g: 3.6 })),
        ...[p, ...komsu]
          .flatMap((k) => k.y)
          .filter((y) => y.y && y.s <= 5)
          .map((y) => ({ l: noktalar(y.p), g: y.g / 20 + 2.6 })),
      ]
        .flatMap(({ l, g }) => l.slice(1).map((b, i) => [l[i], b, g] as const))
        .filter(
          ([a, b]) =>
            Math.max(a[0], b[0]) > u * PARCA - 9 &&
            Math.min(a[0], b[0]) < (u + 1) * PARCA + 9 &&
            Math.max(a[1], b[1]) > v * PARCA - 9 &&
            Math.min(a[1], b[1]) < (v + 1) * PARCA + 9,
        ),
      peron = this.temel.alanlar.filter((a) => a.t === "peron").map((a) => noktalar(a.p)),
      agacsiz = (q: Nokta) => hat.some(([a, b, g]) => cizgiye(q, a, b) < g) || peron.some((r) => icinde(q, r));
    const esya = esyaPlani(
      [p],
      planlar,
      yol.kot,
      icerdeMi([...planlar.map((b) => b.ust), ...yanBina.map((b) => b.zemin)]),
      arac,
      yol.yukseklik,
      this.temel.alanlar,
    );
    esya.agac = esya.agac.filter(([x, z]) => !agacsiz([x, z]));
    esya.engeller = esya.engeller.filter((e) => e.h !== 5 || !agacsiz([e.x, e.z]));
    const simge = simgeKur(
      p,
      this.temel,
      planlar,
      yol,
      icerdeMi([...planlar.map((b) => b.ust), ...yanBina.map((b) => b.zemin)]),
      this.m,
      arac,
    );
    esya.engeller.push(...simge.engeller);
    esya.agac.push(...simge.agac);
    for (const o of simge.mesh) yol.gorsel.add(o);
    const X = u * PARCA,
      Z = v * PARCA,
      otopark = this.otopark.filter((q) =>
        q.some(([x, z]) => x > X - 200 && x < X + PARCA + 200 && z > Z - 200 && z < Z + PARCA + 200),
      ),
      icerde = icerdeMi([...planlar.map((b) => b.ust), ...yanBina.map((b) => b.zemin)]),
      burada = ([x, z]: Nokta) => x >= X && x < X + PARCA && z >= Z && z < Z + PARCA,
      /** Elle modellenen kavsaga kendiliginden levha, donati konmaz. */ kapali = (q: Nokta) => elleAlanda(q) || icerde(q);
    const elle = elleKur(planlar, yol.yukseklik, burada, yol.asfaltta);
    esya.engeller.push(...elle.engeller);
    esya.agac.push(...elle.agac);
    esya.direk.push(...elle.direk);
    for (const y of elle.yapi) for (const o of elleMesh(y, this.m)) yol.gorsel.add(o);
    for (const o of donatiKur(p, this.temel, planlar, esya, yol, kapali, arac, this.m)) yol.gorsel.add(o);
    const yasam = yasamPlani({
      parca: p,
      binalar: planlar,
      esya,
      otopark,
      meydan: this.meydan,
      burada,
      asfaltta: yol.asfaltta,
      kot: yol.kot,
      yukseklik: yol.yukseklik,
      icerde,
      arac,
    });
    esya.engeller.push(...yasam.engeller);
    yasam.oturak.push(...elle.oturak);
    const cay = banklar(yasam.oturak, "kahve");
    yasam.oturak.push(...simge.oturak);
    const durakta: number[] = [];
    // Durak bankinda iki kisilik yer
    for (const { x, z, aci } of simge.durak)
      for (const u of [-0.95, 0.35])
        durakta.push(x + u * Math.cos(aci) - 0.36 * Math.sin(aci), z - u * Math.sin(aci) - 0.36 * Math.cos(aci), aci);
    for (const [ad, x, z, a] of esya.nesne) if (ad === "bank") yasam.oturak.push(x, z, a);
    const bankta = banklar(yasam.oturak.slice(cay.length * 3));
    yasam.oturak.push(...durakta);
    for (const b of planlar)
      for (const o of b.odalar ?? []) {
        for (const [poz, x, z, a] of o.kisi) {
          const q = odaYeri(b, o, x, z);
          (yasam.kisi[poz] ??= []).push(q[0], q[1], odaAcisi(b, o, a), sabitRastgele(b.i, x * 100 + z * 7));
        }
        const [govde, cam] = odaCiz(b, o);
        for (const [g, mt, ad] of [
          [govde, this.m.icMekan, "ic-mekan"],
          [cam, this.m.saydam, "ic-cam"],
        ] as const)
          if (g) {
            const k = new THREE.Mesh(g, mt);
            k.name = ad;
            k.userData.ic = true;
            yol.gorsel.add(k);
          }
      }
    const bulvar = bulvarKur(p, yol, kapali, this.m, esya.engeller, esya.agac);
    for (const o of bulvar.mesh) yol.gorsel.add(o);
    esya.engeller.push(...bulvar.engeller);
    esya.direk.push(...bulvar.direk);
    const levhalar = levhaKur(p, yol, kapali, arac, this.m, esya.engeller);
    for (const o of levhalar.mesh) yol.gorsel.add(o);
    esya.engeller.push(...levhalar.engeller);
    const ag = yayaAgi([p], { asfaltta: yol.asfaltta, dolu: doluluk([...planlar, ...yanBina], esya.engeller) }, [
        ...kapilar(planlar, yol.yukseklik),
        ...duraklar(simge.durak),
        ...cay,
        ...bankta,
        ...banklar(durakta, "durak"),
        ...simge.camiKapi,
        ...elle.kapi,
        ...avlular(esya.nesne.filter((q) => q[0] === "sadirvan").map((q): Nokta => [q[1], q[2]])),
      ]),
      mesh = yol.gorsel.children.map((o) => this.duzle(o as THREE.Mesh)).filter((q) => !q.ornek || q.ornek.length);
    // Komsular da ayni kot dizisini kullanabilir: aktarilan kopya ana is parcacigina gider
    const Y = yol.yuzey,
      yuzey = {
        ...Y,
        kose: Y.kose.slice(),
        gore: Y.gore.slice(),
        sira: Y.sira.slice(),
        asfalt: Y.asfalt.slice(),
        bas: Y.bas.slice(),
        oge: Y.oge.slice(),
      };
    this.kotlar.set(ad, Y);
    this.buda(this.kotlar);
    const tum = [p, ...komsu],
      park = parkPlani({
        yollar: p.y,
        hepsi: tum.flatMap((k) => k.y),
        kavsak: tum.flatMap((k) => k.d),
        gecit: tum.flatMap((k) => k.c ?? []),
        nokta: tum.flatMap((k) => k.n),
        otopark: otopark.filter((q) => !pazarMi(q)),
        kutu: [X, Z, X + PARCA, Z + PARCA],
        asfaltta: yol.asfaltta,
        kot: yol.kot,
        icerde,
        engeller: esya.engeller,
      });
    return {
      ad,
      mesh,
      yuzey,
      arazi: p.e ? araziCoz(p.e).slice() : new Float32Array(KENAR * KENAR),
      planlar,
      orten: ortenKur(planlar, ...(ad.split("_").map(Number) as [number, number]), yol.yuzey),
      park,
      duvar: duvarEkle(duvarEkle(binaCarpisma(planlar), simge.duvar), elle.duvar),
      esya,
      yasam,
      sokaklar: p.y
        .filter((y) => y.ad !== undefined && y.s <= 5)
        .map((y) => {
          const t = y.t ? parkTarafi({ i: y.i, s: y.s, t: true, g: y.g / 10, k: y.k ?? 0 }) : 0;
          return { ad: this.temel.adlar[y.ad!], p: noktalar(y.p), ...(Math.abs(t) === 1 && { bos: -t * SERIT_KAYMA }) };
        }),
      yaya: { dugum: ag.dugum, gecit: ag.gecit, ugrak: ag.ugrak },
    };
  }
  private duzle(o: THREE.Mesh): MeshVerisi {
    const g = o.geometry,
      i = o as THREE.InstancedMesh,
      nitelik: MeshVerisi["nitelik"] = {};
    for (const [k, a] of Object.entries(g.attributes))
      nitelik[k] = { d: a.array instanceof Float32Array ? a.array : Float32Array.from(a.array), b: a.itemSize };
    const indeks = g.index ? Uint32Array.from(g.index.array) : undefined,
      ornek = i.isInstancedMesh ? Float32Array.from(i.instanceMatrix.array) : undefined;
    return {
      malzeme: this.anahtar.get(o.material as THREE.Material) ?? "beton",
      ad: o.name,
      ek: o.userData,
      sira: o.renderOrder,
      golge: o.castShadow,
      nitelik,
      indeks,
      ornek,
      blok: bloklar(g.attributes.position.array, indeks, ornek),
      renk: i.instanceColor ? Float32Array.from(i.instanceColor.array) : undefined,
    };
  }
}
export function aktarilan(v: ParcaVerisi): ArrayBuffer[] {
  const l: ArrayBufferView[] = [
    v.yuzey.kose,
    v.yuzey.gore,
    v.yuzey.sira,
    v.yuzey.asfalt,
    v.yuzey.bas,
    v.yuzey.oge,
    v.arazi,
    v.duvar.kose,
    v.duvar.sira,
    v.orten.maske,
    v.orten.h,
    v.orten.yer,
  ];
  for (const q of v.mesh) {
    l.push(q.blok, ...Object.values(q.nitelik).map((n) => n.d));
    if (q.indeks) l.push(q.indeks);
    if (q.ornek) l.push(q.ornek);
    if (q.renk) l.push(q.renk);
  }
  return [...new Set(l.map((a) => a.buffer as ArrayBuffer))];
}
/** Veriyi gercek malzemelerle sahneye konacak nesneye cevirir. */
export function meshKur(v: MeshVerisi, m: Malzemeler): THREE.Mesh {
  const g = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(v.nitelik)) g.setAttribute(k, new THREE.BufferAttribute(a.d, a.b));
  if (v.indeks) g.setIndex(new THREE.BufferAttribute(v.indeks, 1));
  g.computeBoundingSphere();
  const [tur, a, b, c] = v.malzeme.split("|"),
    mt = tur === "levha" ? m.levha(a as LevhaTuru, b, Number(c)) : (m[tur as keyof Malzemeler] as THREE.Material);
  let o: THREE.Mesh;
  if (v.ornek) {
    const i = new THREE.InstancedMesh(g, mt, v.ornek.length / 16);
    (i.instanceMatrix.array as Float32Array).set(v.ornek);
    if (v.renk) i.instanceColor = new THREE.InstancedBufferAttribute(v.renk, 3);
    i.computeBoundingSphere();
    o = i;
  } else o = new THREE.Mesh(g, mt);
  o.name = v.ad;
  o.userData = { ...v.ek, blok: v.blok };
  o.renderOrder = v.sira;
  o.castShadow = v.golge;
  if (v.ad === "simge-tas" || v.ad === "simge-parlak") o.layers.enable(UZAK_KATMAN);
  if (v.ek.zemin || v.ek.kotlu || v.ad.startsWith("simge-")) o.layers.enable(YANSIMA_KATMANI);
  o.receiveShadow = true;
  return o;
}
