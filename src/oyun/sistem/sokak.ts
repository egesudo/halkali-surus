// Sokaktaki canlilar: trafik, yuruyenler, sokak hayati ve araçtan inen oyuncunun govdesi.
import * as THREE from "three";
import { YOGUNLUK } from "../ayarlar";
import { AYARLAR } from "../goruntu/kalite";
import { IsikDirekleri, TrafikAraclari } from "../trafik/gorsel";
import type { TrafikAgi } from "../trafik/serit";
import { Trafik, type Engel, type YolYayasi } from "../trafik/trafik";
import { aracDurumu, type AracDurumu } from "../yaya/yuruyus";
import { AmbulansSeferi } from "../trafik/ambulans";
import { ParkOyunu } from "../trafik/park-manevra";
import { Yolcular } from "../trafik/yolcu";
import { YolVer } from "../trafik/yolver";
import { okulCikisi, okulGirisi } from "../yaya/niyet";
import { secenek } from "../yukle";
import { kalabalik, trafikSaati } from "../zaman";
import type { Savrulan } from "../arac/savrulan";
import type { Baglam } from "./baglam";

/** Kent Hastanesi ve Mehmet Akif Ersoy Hastanesi'nin onu. */
const HASTANE = [
  [1145.7, -965.2],
  [-167.8, -854.5],
];
export class SokakSistemi {
  private hiz = new THREE.Vector3();
  private bakis = new THREE.Vector3();
  /** Cevredeki yollarin tasidigi arac payi. */ private yol = 0;
  /** Tasitin durdugu sure, sn. */ private duran = 0;
  private yolVer?: YolVer;
  private park?: ParkOyunu;
  private yolcular?: Yolcular;
  sefer?: AmbulansSeferi;
  constructor(
    private b: Baglam,
    private savrulan: Savrulan,
  ) {}

  /** Kisa yazi gosterir; oyun kurulurken baglanir. */ uyar: (s: string) => void = () => {};
  trafikKur(ag: TrafikAgi) {
    const { b } = this,
      { k } = b;
    if (b.kapaliMi() || secenek("trafiksiz")) return;
    const t = new Trafik(ag, AYARLAR[b.secici.basamak].trafik, Math.floor(Math.random() * 1e9)),
      kesit = new THREE.Frustum(),
      mt = new THREE.Matrix4(),
      kure = new THREE.Sphere(new THREE.Vector3(), 6);
    t.gizli = (x, z, u) => {
      if (u > 260) return true;
      kesit.setFromProjectionMatrix(mt.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse));
      kure.center.set(x, b.cevre.arazi.oku(x, z) + 1, z);
      return !kesit.intersectsSphere(kure);
    };
    t.asfalt = (x, z) => b.cevre.asfaltta(x, z);
    t.egim = (x, z, yon) => {
      const [dx, dz] = b.cevre.arazi.egim(x, z, 3);
      return dx * Math.sin(yon) + dz * Math.cos(yon);
    };
    b.trafik = new TrafikAraclari(t, b.f, b.cevre);
    b.direkler = new IsikDirekleri(t, b.cevre, b.f);
    b.s.add(b.direkler.grup);
    this.yolVer = new YolVer(t);
    this.park = new ParkOyunu(
      t,
      b.park,
      (x, z) => t.yakinSeritler(x, z),
      () => this.yolcular,
      () => b.insanlar?.yuruyus.liste ?? [],
    );
    const p = { x: 0, y: 0, z: 0 },
      varis = HASTANE.map(([x, z]) => {
        let en = 90,
          s = -1;
        for (const i of t.yakinSeritler(x, z)) {
          t.serit[i].yer(t.serit[i].izdus(x, z), p);
          const r = Math.hypot(p.x - x, p.z - z);
          if (r < en) [en, s] = [r, i];
        }
        return s;
      }).filter((i) => i >= 0);
    if (varis.length) this.sefer = new AmbulansSeferi(t, varis);
  }

  /** Yayalar gecitteki trafik isigini gorur; bag bir kez kurulur. */
  private isikBagla() {
    const y = this.b.insanlar?.yuruyus,
      t = this.b.trafik!.t;
    if (!y || y.isikli) return;
    const yer = new Map<object, number>();
    y.isikli = true;
    y.isik = (g) => {
      let i = yer.get(g);
      if (i === undefined) {
        i = t.ag.c.findIndex((c) => Math.hypot(c.p[0] / 100 - g.p[0], c.p[1] / 100 - g.p[1]) < 0.6);
        yer.set(g, i);
      }
      return i < 0 ? undefined : t.yayaIsigi(i);
    };
  }

  /** Trafik oyuncuyu, asfalttaki yayalari ve yolda kalmis tasitlari gorur. */
  trafikAdimi = (dt: number, oyuncu = this.oyuncuDurumu()) => {
    const { trafik, cevre, oy, insanlar, secici, zaman, park } = this.b;
    if (!trafik) return;
    const { ag } = cevre,
      K = oy.konum,
      // Trafik goreli kotla calisir: egimde uzaktaki arac da ayni katta sayilir
      kot = K.y - cevre.arazi.oku(K.x, K.z),
      o = oyuncu;
    this.duran = o && Math.hypot(...o.hiz) < 0.3 ? this.duran + dt : 0;
    const engel: Engel[] = o
      ? [{ x: o.x, z: o.z, y: kot, yon: o.yon, boy: o.boy, en: o.en, vx: o.hiz[0], vz: o.hiz[1], sabit: this.duran > 4 }]
      : [];
    // Secilen yogunluk x saat x cevredeki yollarin sinifi
    if (this.b.sayac % 30 === 0 || !this.yol) this.yol = trafik.t.yogunluk(K);
    trafik.t.sayi = Math.round(
      AYARLAR[secici.basamak].trafik *
        YOGUNLUK[this.b.yogunluk].k *
        trafikSaati(zaman.saat) *
        this.yol *
        (trafik.t.okul ? 1.3 : 1),
    );
    if (this.b.sayac % 15 === 0)
      trafik.t.ekEngel = [
        ...park.engeller(K.x, K.z).map((e) => ({ ...e, sabit: true })),
        ...this.savrulan.engeller().map((e) => ({ ...e, vx: 0, vz: 0, sabit: e.hiz < 0.3 })),
      ].map((e) => ({ ...e, y: e.y - cevre.arazi.oku(e.x, e.z) }));
    this.isikBagla();
    const yayalar: YolYayasi[] = [];
    for (const y of insanlar?.yuruyus.liste ?? [])
      if (!y.uyku) yayalar.push({ x: y.x, z: y.z, y: y.y, yolda: ag.asfaltta(y.x, y.z), bekliyor: y.bekliyor });
    if (!o && !this.b.yolculuk.icinde) yayalar.push({ x: K.x, z: K.z, y: kot, yolda: ag.asfaltta(K.x, K.z) });
    this.yasat(dt, K, [...engel, ...trafik.t.ekEngel], yayalar, !!o);
    trafik.adim(dt, K, engel, yayalar);
  };
  /** Trafigin gundelik isleri: yolcu, park, yol verme, ambulans, okul saati. */
  private yasat(dt: number, K: { x: number; z: number }, engel: Engel[], yayalar: YolYayasi[], arac: boolean) {
    const { trafik, insanlar, cevre, zaman } = this.b,
      t = trafik!.t;
    if (insanlar && !this.yolcular) this.yolcular = new Yolcular(t, insanlar.yuruyus, (x, z) => cevre.yukseklik(x, z));
    this.yolcular?.adim(dt, K);
    this.yolVer?.adim(dt);
    this.park?.adim(dt, K, engel, yayalar, arac || this.b.yolculuk.icinde);
    this.sefer?.adim(dt, K);
    if (this.b.sayac % 30 === 0) {
      const { saat, hafta } = zaman;
      t.okul =
        (okulGirisi(saat, hafta) || okulCikisi(saat, hafta)) &&
        (cevre.ag.ugrak ?? []).some((u) => u.cins === "okul" && Math.hypot(u.x - K.x, u.z - K.z) < 160);
    }
  }

  private oyuncuDurumu(): AracDurumu | undefined {
    return this.b.oy.arac ? aracDurumu(this.b.oy.arac) : undefined;
  }

  guncelle(dt: number) {
    const { b } = this,
      { oy, k, insanlar, yasam, kisi, trafik } = b,
      ayar = AYARLAR[b.secici.basamak],
      o = this.oyuncuDurumu();
    this.trafikAdimi(dt, o);
    b.direkler?.guncelle(k.position);
    b.otlar()?.guncelle(dt, k.position);
    const araclar = [
      ...(o ? [{ ...o, y: oy.konum.y - b.cevre.arazi.oku(oy.konum.x, oy.konum.z) }] : []),
      ...(trafik?.durumlar(oy.konum) ?? []),
      ...this.savrulan.engeller().map((e) => ({
        ...e,
        y: e.y - b.cevre.arazi.oku(e.x, e.z),
        hiz: [0, 0] as [number, number],
        esya: true,
      })),
    ];
    if (insanlar) {
      insanlar.yagmur = b.hava.yagmur + 0.35 * b.hava.kar;
      insanlar.sicaklik = b.mevsim.sicaklik;
      insanlar.yuruyus.kotuHava = b.hava.yagmur > 0.2 || b.hava.ortu > 0.2;
      insanlar.yuruyus.saat = b.zaman.saat;
      insanlar.yuruyus.hafta = b.zaman.hafta;
      insanlar.yuruyus.dolu2 = b.oturma;
    }
    insanlar?.guncelle(dt, araclar, oy.konum, k, Math.round(ayar.yaya * YOGUNLUK[b.yogunluk].k * kalabalik(b.zaman.saat)));
    const h = oy.hizi(this.hiz);
    yasam.yagmur(Math.max(b.hava.yagmur, b.hava.kar, b.hava.ortu));
    yasam.guncelle(dt, k, ayar.yakin, [{ x: oy.konum.x, z: oy.konum.z, v: Math.hypot(h.x, h.z) }]);
    if (!kisi) return;
    const y = oy.yuruyen,
      haber = b.yolculuk.guncelle(dt);
    if (haber) this.uyar(haber);
    const s = this.sefer?.a;
    b.ambulans?.guncelle(s && trafik?.poz(s), !!s?.siren, performance.now() / 1000);
    if (!y) b.etkilesim.guncelle(dt);
    kisi.grup.visible = !!y && !b.yolculuk.icinde && b.takip.gorunum !== 2;
    if (!y) return;
    kisi.grup.position.copy(y.araKonum(b.saat.oran));
    kisi.grup.rotation.set(0, y.yon, 0);
    b.etkilesim.guncelle(dt);
    kisi.guncelle(dt, b.oturma ? 0 : y.gercek, 0);
    if (b.oturma) return;
    // Bas kameranin baktigi yere doner
    k.getWorldDirection(this.bakis).multiplyScalar(20).add(kisi.grup.position);
    this.bakis.y += 1.6;
    kisi.canlan(dt, y.gercek, this.bakis);
    const { cevre } = b,
      kat = kisi.grup.position.y - cevre.arazi.oku(kisi.grup.position.x, kisi.grup.position.z);
    kisi.ayakBas(dt, (x, z) => cevre.katta(x, z, kat));
  }
}
