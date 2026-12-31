import * as THREE from "three";
import { YARIM_X, YARIM_Z } from "../ortak/geo";
import { Cevre } from "./dunya/cevre";
import { malzemeleriKur } from "./dunya/malzeme";
import type { Girdi } from "./fizik/arac";
import { ADIM, FizikDunya, SabitAdim } from "./fizik/dunya";
import { GirdiOkuyucu } from "./girdi";
import { Isik } from "./isik";
import { ILK_AYAR, type Ayar } from "./ayarlar";
import { GeceIsiklari } from "./gece";
import { haritaCiz, type HaritaResmi } from "./kroki";
import { isikDurumu, kalabalik, saatYaz, Zaman } from "./zaman";
import type { Kroki } from "../ortak/bicim";
import { TakipKamera, type Hedef, type KameraAyari } from "./kamera";
import { Oyuncu, type Kimlik } from "./oyuncu";
import { ParkAraclari } from "./park-araclari";
import { Ses } from "./ses";
import { aracCizimi, TasitCizer, TasitModelleri, type TasitCizimi } from "./tasit";
import { TASITLAR, type TasitAdi } from "./tasitlar";
import { AYARLAR, ilkBasamak, KaliteSecici, type Basamak } from "./kalite";
import { Yasam } from "./dunya/yasam";
import type { Insan } from "./yaya/insan";
import { Insanlar } from "./yaya/insanlar";
import { aracDurumu, yayaKoru } from "./yaya/yuruyus";
import { IsikDirekleri, TrafikAraclari } from "./trafik/gorsel";
import type { TrafikAgi } from "./trafik/serit";
import { Trafik, type Engel, type YolYayasi } from "./trafik/trafik";
import { dene, json, model, secenek } from "./yukle";
import { seritBul, yanYer, type SeritNoktasi } from "./yer";

export interface Durum {
  yukleme: number;
  hiz: number;
  sokak: string;
  vites?: string;
  hata?: string;
  bilgi?: string;
  mod?: "arac" | "yaya";
  /** Inme/binme onerisi. */ oneri?: string;
  uyari?: string;
  sessiz?: boolean;
  saat?: string;
  /** Yeni acilan pencere; kapaninca bosalir. */ pencere?: "harita" | "ayar";
  /** Harita resmi hazir. */ harita?: boolean;
  /** Ekran karti baglami koptu: oyun yeniden kurulmali. */ koptu?: boolean;
}
/** Yeniden kurulunca kaldigi yer ve tasit. */
export interface Devam {
  x: number;
  z: number;
  yon: number;
  kimlik?: Kimlik;
}
/** Baslangic: Yunus Emre Caddesi, kuzeye bakar. */
export const BASLANGIC = { x: -447.4, z: -452, yon: Math.PI };
const YAYA_KAMERA: KameraAyari = { uzak: 3.9, yuk: 1.75, goz: [1.62, 0.12] },
  YAYA_GOVDE: [number, number, number, number, number] = [0.5, 1.7, 0.5, 0.9, 0];
export interface HaritaBilgisi {
  resim: HaritaResmi;
  konum(): { x: number; z: number; /** Harita saat yonunde, 0 kuzey. */ yon: number };
}
export interface Oyun {
  kapat(): void;
  girdi: GirdiOkuyucu;
  readonly harita?: HaritaBilgisi;
  yer(): Devam | undefined;
  ayarla(a: Partial<Ayar>): void;
  saat(): number;
  /** Haritada secilen yere en yakin serit. */ git(x: number, z: number): void;
}
let acikDongu = 0;

export async function oyunBaslat(
  tuval: HTMLCanvasElement,
  bildir: (d: Partial<Durum>) => void,
  sinyal: AbortSignal,
  secim: Ayar = ILK_AYAR,
  devam?: Devam,
): Promise<Oyun> {
  const kok = new URL("./", document.baseURI).href,
    [ilk, tavan] = ilkBasamak(secim.kalite),
    secici = new KaliteSecici(ilk, tavan),
    hata = secenek("debug");
  const r = new THREE.WebGLRenderer({ canvas: tuval, antialias: false, powerPreference: "high-performance", stencil: false }),
    s = new THREE.Scene(),
    k = new THREE.PerspectiveCamera(58, 1, 0.12, 1600);
  r.setPixelRatio(Math.min(devicePixelRatio, AYARLAR[ilk].oran));
  r.info.autoReset = false;
  const isik = new Isik(r, s, k),
    m = malzemeleriKur({
      kalite: AYARLAR[ilk].doku,
      kok: `${kok}varlik/`,
      keskinlik: Math.min(AYARLAR[ilk].keskinlik, r.capabilities.getMaxAnisotropy()),
    }),
    kapatilacak: (() => void)[] = [
      () => m.kapat(),
      () => isik.kapat(),
      () => {
        r.dispose();
        r.forceContextLoss();
      },
    ];
  let kapali = false;
  const kapat = () => {
    if (kapali) return;
    kapali = true;
    kapatilacak.reverse().forEach((f) => f());
  };
  sinyal.addEventListener("abort", kapat, { once: true });
  tuval.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    if (!kapali) {
      r.setAnimationLoop(null);
      bildir({ koptu: true });
    }
  });
  const BAS = devam ?? BASLANGIC;
  const girdi = new GirdiOkuyucu();
  kapatilacak.push(girdi.bagla(tuval));
  let cevre: Cevre;
  let f: FizikDunya;
  try {
    await FizikDunya.hazirla();
    f = new FizikDunya();
    kapatilacak.push(() => f.kapat());
    cevre = await Cevre.kur(kok, m, sinyal, (o) => bildir({ yukleme: o * 0.7 }), f, AYARLAR[ilk].yaricap, BAS);
  } catch (e) {
    if (!sinyal.aborted) bildir({ hata: "Harita açılamadı. Bağlantını kontrol edip sayfayı yenile." });
    kapat();
    throw e;
  }
  s.add(cevre.grup);
  kapatilacak.push(() => cevre.kapat());
  const boyutla = () => {
    const w = tuval.clientWidth || 1,
      h = tuval.clientHeight || 1;
    k.aspect = w / h;
    k.updateProjectionMatrix();
    r.setSize(w, h, false);
    isik.boyutla(w, h);
  };
  const uygula = (b: Basamak) => {
    r.setPixelRatio(Math.min(devicePixelRatio, AYARLAR[b].oran));
    boyutla();
    isik.kur(AYARLAR[b]);
  };
  uygula(ilk);
  const goz = new ResizeObserver(boyutla);
  goz.observe(tuval);
  kapatilacak.push(() => goz.disconnect());

  const saat = new SabitAdim(),
    x0 = -YARIM_X,
    x1 = YARIM_X,
    z0 = -YARIM_Z,
    z1 = YARIM_Z,
    gx = x1 - x0,
    gz = z1 - z0;
  for (const [x, z, w, d] of [
    [x0, (z0 + z1) / 2, 2, gz],
    [x1, (z0 + z1) / 2, 2, gz],
    [(x0 + x1) / 2, z0, gx, 2],
    [(x0 + x1) / 2, z1, gx, 2],
  ])
    f.kutu(x, 10, z, w, 40, d);
  const yer = (x: number, z: number, yon: number) => {
      const q = cevre.seritYeri(x, z, yon);
      return { k: new THREE.Vector3(q.x, cevre.yukseklik(q.x, q.z), q.z), yon: q.yon };
    },
    ilkYer = yer(BAS.x, BAS.z, BAS.yon),
    kimlik: Kimlik = devam?.kimlik ?? {
      ad: ((hata && new URLSearchParams(location.search).get("tasit")) || "sedan") as TasitAdi,
      renk: new THREE.Color(0x7d1a1d),
      no: 7,
    };
  if (!devam?.kimlik && kimlik.ad !== "sedan") kimlik.renk.set(TASITLAR[kimlik.ad].renkler[0][0]);
  const park = new ParkAraclari(f, cevre),
    oy = new Oyuncu(f, park, cevre.yukseklik, kimlik, ilkYer.k, ilkYer.yon);
  s.add(park.grup);
  kapatilacak.push(() => park.kapat());
  cevre.binalar.sade = AYARLAR[ilk].doku === "dusuk";
  cevre.parkBagla(park);
  const yasam = new Yasam(AYARLAR[ilk].doku);
  s.add(yasam.grup);
  cevre.yasamBagla(yasam);
  kapatilacak.push(() => yasam.kapat());
  const gece = new GeceIsiklari();
  s.add(gece.grup);
  cevre.geceBagla(gece);
  kapatilacak.push(() => gece.kapat());
  const zaman = new Zaman(secim.saat);
  zaman.akis = secim.akis;
  {
    const q = Number(new URLSearchParams(location.search).get("saat") ?? NaN);
    if (q >= 0 && q < 24) {
      zaman.saat = q;
      zaman.akis = false;
    }
  }
  let D = isikDurumu(zaman.saat),
    farSecimi: boolean | undefined;
  isik.saat(D);
  f.adim();
  const dik = new THREE.Quaternion(),
    UST = new THREE.Vector3(0, 1, 0),
    hedef = (): Hedef => {
      const { arac, yuruyen } = oy;
      if (arac) return { konum: arac.araKonum(saat.oran), donus: arac.araDonus(saat.oran), hiz: arac.ileriHiz };
      return {
        konum: yuruyen!.araKonum(saat.oran),
        donus: dik.setFromAxisAngle(UST, yuruyen!.yon),
        hiz: yuruyen!.gercek,
        yaya: true,
      };
    },
    takip = new TakipKamera(k, (a, b, c) => f.isin(a, b, c)?.u ?? null, TASITLAR[kimlik.ad].kamera);
  let serit: TrafikAgi["s"] = [];
  /** Seride, seridin kendi katinda oturtur; yaya yanindaki bos yere iner. */
  const seride = (q: SeritNoktasi) => {
    if (oy.arac) oy.arac.yerlestir(new THREE.Vector3(q.x, cevre.yukseklik(q.x, q.z, q.y + 1), q.z), q.yon);
    else {
      const y = yanYer(q, cevre.yukseklik, (x, z, k) => oy.bosMu(x, z, k));
      oy.yuruyen!.yerlestir(new THREE.Vector3(y.x, y.y + 0.05, y.z));
    }
    takip.sifirla(hedef());
  };
  const duzelt = () => {
    const { arac, yuruyen } = oy,
      K = oy.konum;
    if (K.y > 1.2 || cevre.yukseklik(K.x, K.z, 99) - K.y > 3) {
      const q = seritBul(serit, K.x, K.z, { y: Math.max(0, K.y), yon: oy.yon });
      if (q && Math.hypot(q.x - K.x, q.z - K.z) < 60) return seride(q);
    }
    if (arac) {
      const i = new THREE.Vector3(0, 0, 1).applyQuaternion(arac.donus),
        y = yer(arac.konum.x, arac.konum.z, Math.atan2(i.x, i.z));
      arac.yerlestir(y.k, y.yon);
    } else {
      const y = yer(yuruyen!.konum.x, yuruyen!.konum.z, yuruyen!.yon);
      yuruyen!.yerlestir(y.k.setY(y.k.y + 0.1));
    }
    takip.sifirla(hedef());
  };
  const ses = new Ses();
  ses.ayarla(secim.ses);
  {
    const ac = () => ses.baslat(),
      gizli = () => ses.beklet(document.hidden);
    addEventListener("pointerdown", ac);
    addEventListener("keydown", ac);
    document.addEventListener("visibilitychange", gizli);
    kapatilacak.push(() => {
      removeEventListener("pointerdown", ac);
      removeEventListener("keydown", ac);
      document.removeEventListener("visibilitychange", gizli);
      ses.kapat();
    });
  }
  let uyariBitis = 0;
  const degis = () => {
    const u = oy.degis();
    if (u) {
      uyariBitis = performance.now() + 2200;
      bildir({ uyari: u });
      return;
    }
    ses.kapi();
    takip.ayarla(oy.arac ? TASITLAR[oy.kimlik.ad].kamera : YAYA_KAMERA);
    if (oy.arac) takip.sifirla(hedef());
    bildir({ mod: oy.arac ? "arac" : "yaya", uyari: undefined, oneri: oy.oneri() });
  };
  girdi.bak = (x, y) => takip.bak(x, y);
  girdi.olay = (o) => {
    if (o === "kamera") takip.degistir();
    else if (o === "duzelt") duzelt();
    else if (o === "bin") degis();
    else if (o === "ses") {
      ses.sus(!ses.sessiz);
      bildir({ sessiz: ses.sessiz });
    } else if (o === "far") {
      farSecimi = !(farSecimi ?? D.lamba > 0.4);
    } else if (o !== "harita" || harita) {
      girdi.birak();
      bildir({ pencere: o });
    }
  };
  takip.sifirla(hedef());
  let harita: HaritaBilgisi | undefined, insanlar: Insanlar | undefined;
  kapatilacak.push(() => insanlar?.kapat());
  let cizer: TasitCizer | undefined;
  kapatilacak.push(() => cizer?.kapat());
  /** L tusu otomatik fari degistirir; hava tam kararip acilinca secim unutulur. */
  const farYanar = () => (farSecimi === undefined ? D.lamba : farSecimi ? 1 : 0);
  const tasitlariCiz = (o: number) => {
      if (!cizer) return;
      cizer.basla(k);
      if (oy.arac) cizer.ekle(aracCizimi(oy.arac, oy.kimlik, o, { far: farYanar() }));
      trafik?.ciz(cizer, D.lamba);
      park.ciz(cizer, k.position.x, k.position.z, AYARLAR[secici.basamak].yaricap * 0.75);
      for (const q of ek) cizer.ekle(q);
      cizer.bitir();
    },
    ek: TasitCizimi[] = [];
  let kisi: Insan | undefined, trafik: TrafikAraclari | undefined, direkler: IsikDirekleri | undefined;
  kapatilacak.push(() => direkler?.kapat());
  const trafikKur = (ag: TrafikAgi) => {
    if (kapali || secenek("trafiksiz")) return;
    const t = new Trafik(ag, AYARLAR[ilk].trafik, Math.floor(Math.random() * 1e9)),
      kesit = new THREE.Frustum(),
      mt = new THREE.Matrix4(),
      kure = new THREE.Sphere(new THREE.Vector3(), 6);
    t.gizli = (x, z, u) => {
      if (u > 260) return true;
      kesit.setFromProjectionMatrix(mt.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse));
      kure.center.set(x, 1, z);
      return !kesit.intersectsSphere(kure);
    };
    trafik = new TrafikAraclari(t, f, cevre);
    direkler = new IsikDirekleri(t, cevre, f);
    s.add(direkler.grup);
  };
  let indir: SeritNoktasi | undefined,
    otur = 0;
  const d = AYARLAR[ilk].doku,
    yedek = Promise.allSettled([
      dene(() => isik.yukle(`${kok}varlik/`, d), sinyal),
      Promise.all([
        model(`${kok}varlik/model/agac-${d}.glb`, sinyal),
        model(`${kok}varlik/model/agac-${d === "yuksek" ? "dusuk" : "uzak"}.glb`, sinyal),
      ]).then(([a, b]) => {
        if (!kapali) cevre.esya.agacKur(a.scene, b.scene, r);
      }),
      m.hazir,
      Promise.all([
        model(`${kok}varlik/model/yasam-${d}.glb`, sinyal),
        ...(d === "yuksek" ? [model(`${kok}varlik/model/yasam-dusuk.glb`, sinyal)] : []),
      ]).then(([a, b]) => {
        if (!kapali) yasam.modelKur(a, b);
      }),
      Insanlar.yukle(kok, d, sinyal, cevre.ag, cevre.yukseklik, oy.konum).then((y) => {
        if (kapali) y.kapat();
        else {
          insanlar = y;
          s.add(y.grup);
          yasam.pozKur(y.pozlar());
          kisi = y.kisiYap(Math.random() < 0.5 ? "genc_kadin" : "genc_erkek");
          kisi.grup.visible = false;
          s.add(kisi.grup);
        }
      }),
      dene(() => json<TrafikAgi>(`${kok}harita/trafik.json`, sinyal), sinyal).then((ag) => {
        serit = ag.s;
        trafikKur(ag);
      }),
      dene(() => json<Kroki>(`${kok}harita/kroki.json`, sinyal), sinyal).then((q) => {
        if (kapali) return;
        harita = {
          resim: haritaCiz(q, cevre.temel),
          konum: () => ({ x: oy.konum.x, z: oy.konum.z, yon: Math.PI - (oy.arac ? oy.arac.yon : takip.bakisYonu) }),
        };
        bildir({ harita: true });
      }),
      TasitModelleri.yukle(kok, d, sinyal).then((g) => {
        if (!kapali) {
          cizer = new TasitCizer(g);
          s.add(cizer.grup);
          tasitlariCiz(0);
        } else g.kapat();
      }),
    ]);
  cevre.guncelle(k, AYARLAR[ilk].yakin, true);
  bildir({ yukleme: 0.8 });
  await Promise.race([yedek, new Promise((c) => setTimeout(c, 12000))]);
  if (kapali) return { kapat, girdi, ayarla() {}, git() {}, yer: () => undefined, saat: () => zaman.saat };

  /** Yer henuz yuklenmemis olabilir: once seride konur, parca gelince yola oturtulur. */
  const git = (x: number, z: number) => {
    const T = trafik?.t,
      q = seritBul(serit, x, z, {
        bos: (X, Z) =>
          !T?.liste.some((a) => {
            const K = T.kutu(a);
            return Math.hypot(K.x - X, K.z - Z) < 9;
          }),
      });
    if (!q) return;
    const p = new THREE.Vector3(q.x, q.y + 0.05, q.z);
    if (oy.arac) oy.arac.yerlestir(p, q.yon);
    else oy.yuruyen!.yerlestir(p);
    indir = q;
    otur = 0;
    takip.sifirla(hedef());
  };

  /** Yolu henuz yuklenmemis araci bekletir: bosluga dusmez. */
  const fizikAdimi = (g: Girdi) => {
      const { arac, yuruyen } = oy,
        { x, z } = oy.konum;
      if (indir && cevre.hazir(x, z) && ++otur > 2) {
        const q = indir;
        indir = undefined;
        seride(q);
      }
      park.fizik(x, z);
      if (yuruyen) {
        if (!indir && cevre.hazir(x, z)) yuruyen.adim(g, takip.bakisYonu);
        trafik?.fizik({ konum: yuruyen.konum, yon: yuruyen.yon, hiz: oy.hizi(gecici), govde: YAYA_GOVDE, yaya: true }, ADIM);
        f.adim();
        return;
      }
      const h = arac!.hizVektoru(gecici),
        B = arac!.govde;
      if (!cevre.hazir(x, z)) {
        B.setLinvel({ x: 0, y: 0, z: 0 }, true);
        B.setAngvel({ x: 0, y: 0, z: 0 }, true);
        return;
      }
      if (!cevre.hazir(x + h.x * 1.2, z + h.z * 1.2)) B.setLinvel({ x: h.x * 0.97, y: h.y, z: h.z * 0.97 }, true);
      const v0 = h.length();
      arac!.adim(g, ADIM);
      if (insanlar) yayaKoru(arac!, insanlar.yuruyus.liste, ADIM);
      trafik?.fizik({ konum: arac!.konum, yon: arac!.yon, hiz: h, govde: arac!.a.govde }, ADIM);
      f.adim();
      // Ani hiz kaybi carpmadir
      const s = B.linvel(),
        kayip = v0 - Math.hypot(s.x, s.y, s.z);
      if (kayip > 0.55) carpma = Math.max(carpma, kayip * 1.6);
    },
    gecici = new THREE.Vector3(),
    gecici2 = new THREE.Vector3();
  let carpma = 0;
  const oyuncuDurumu = () => (oy.arac ? aracDurumu(oy.arac) : undefined);
  /** Trafik oyuncuyu, asfalttaki yayalari ve yolda kalmis tasitlari gorur. */
  const trafikAdimi = (dt: number) => {
    if (!trafik) return;
    const o = oyuncuDurumu(),
      { ag } = cevre,
      K = oy.konum,
      e: Engel[] = o ? [{ x: o.x, z: o.z, y: K.y, yon: o.yon, boy: o.boy, en: o.en, vx: o.hiz[0], vz: o.hiz[1] }] : [];
    trafik.t.sayi = Math.round(AYARLAR[secici.basamak].trafik * (0.35 + 0.65 * kalabalik(zaman.saat)));
    if (sayac % 15 === 0) trafik.t.ekEngel = park.engeller(K.x, K.z);
    if (insanlar && !insanlar.yuruyus.isikli) {
      const y = insanlar.yuruyus,
        t = trafik.t,
        yer = new Map<object, number>();
      y.isikli = true;
      y.isik = (g) => {
        let i = yer.get(g);
        if (i === undefined)
          yer.set(g, (i = t.ag.c.findIndex((c) => Math.hypot(c.p[0] / 100 - g.p[0], c.p[1] / 100 - g.p[1]) < 0.6)));
        return i < 0 ? undefined : t.yayaIsigi(i);
      };
    }
    const l: YolYayasi[] =
      insanlar?.yuruyus.liste
        .filter((y) => !y.uyku)
        .map((y) => ({ x: y.x, z: y.z, y: y.y, yolda: ag.asfaltta(y.x, y.z), bekliyor: y.bekliyor })) ?? [];
    if (!o) l.push({ x: K.x, z: K.z, y: K.y, yolda: ag.asfaltta(K.x, K.z) });
    trafik.adim(dt, K, e, l);
  };
  const cevreAdimi = (dt: number) => {
    trafikAdimi(dt);
    const o = oyuncuDurumu();
    direkler?.guncelle(k.position);
    insanlar?.guncelle(
      dt,
      [...(o ? [o] : []), ...(trafik?.durumlar(oy.konum) ?? [])],
      oy.konum,
      k,
      Math.round(AYARLAR[secici.basamak].yaya * kalabalik(zaman.saat)),
    );
    {
      const h = oy.hizi(gecici2),
        t = [{ x: oy.konum.x, z: oy.konum.z, v: Math.hypot(h.x, h.z) }];
      yasam.guncelle(dt, k, AYARLAR[secici.basamak].yakin, t);
    }
    if (kisi) {
      const y = oy.yuruyen;
      kisi.grup.visible = !!y && takip.gorunum !== 2;
      if (y) {
        kisi.grup.position.copy(y.araKonum(saat.oran));
        kisi.grup.rotation.y = y.yon;
        kisi.guncelle(dt, y.gercek, 0);
      }
    }
  };
  const isikAdimi = (dt: number) => {
    const once = D.lamba > 0.5;
    zaman.ilerle(dt);
    D = isikDurumu(zaman.saat);
    if (once !== D.lamba > 0.5) farSecimi = undefined;
    isik.saat(D);
    const a = oy.arac,
      far = farYanar();
    const o = a && far ? { konum: a.araKonum(saat.oran), donus: a.araDonus(saat.oran), on: a.a.govde[2] / 2 } : undefined;
    gece.guncelle(k.position, D.lamba, D.ev, D.dukkan, [...(o ? [o] : []), ...(trafik?.farlar(k.position) ?? [])], o);
  };
  const sesAdimi = (dt: number, g: Girdi) => {
    const a = oy.arac,
      t = trafik;
    if (t) {
      for (const q of t.korna.splice(0)) {
        const K = t.t.kutu(q);
        if (Math.hypot(K.x - oy.konum.x, K.z - oy.konum.z) < 70) ses.trafikKornasi({ ad: q.ad, x: K.x, y: K.y, z: K.z });
      }
      carpma = Math.max(carpma, t.carpma());
    }
    if (carpma) {
      ses.carp(carpma);
      carpma = 0;
    }
    if (yasam.kalkan) ses.kanat();
    const yakin = t
      ? t.t.liste
          .map((q) => {
            const K = t.t.kutu(q);
            return { id: q.id, ad: q.ad, x: K.x, y: K.y, z: K.z, v: q.v, u: Math.hypot(K.x - oy.konum.x, K.z - oy.konum.z) };
          })
          .filter((q) => q.u < 60)
          .sort((q, w) => q.u - w.u)
      : [];
    ses.guncelle(
      {
        ad: a ? oy.kimlik.ad : undefined,
        devir: a?.motor.devir ?? 0,
        gaz: a ? (a.vites === "R" ? g.fren : g.gaz) : 0,
        hiz: a?.ileriHiz ?? 0,
        kayma: a ? Math.max(...a.tekerler.map((q) => q.kayma)) : 0,
        korna: girdi.korna && !!a,
        yuruyus: oy.yuruyen?.gercek ?? 0,
        konum: k.position,
        bakis: takip.bakisYonu,
        yakin,
        kalabalik: insanlar?.yuruyus.liste.filter((y) => Math.hypot(y.x - oy.konum.x, y.z - oy.konum.z) < 25).length ?? 0,
      },
      dt,
    );
  };
  let disKamera = false,
    once = performance.now(),
    sayac = 0,
    kareler = 0,
    sure = 0,
    sonHiz = "",
    sonOneri: string | undefined;
  const adim = (t: number) => {
    const ms = t - once;
    once = t;
    const dt = Math.min(0.1, ms / 1000),
      y = secici.kare(ms);
    if (y) uygula(y);
    const g = girdi.oku();
    if (!disKamera) {
      saat.ilerle(dt, () => {
        fizikAdimi(g);
      });
      const a = oy.arac;
      if (oy.konum.y < -12 || (a && a.yukari.y < 0.3 && a.hizKmh < 2)) duzelt();
      takip.guncelle(hedef(), dt);
    }
    cevreAdimi(dt);
    isikAdimi(dt);
    tasitlariCiz(saat.oran);
    sesAdimi(dt, g);
    {
      const a = oy.arac,
        v = a ? a.hizKmh : oy.yuruyen!.gercek * 3.6,
        w = a?.vites ?? "",
        hz = `${Math.round(v)} ${w}`;
      if (hz !== sonHiz && sayac % 4 === 0) {
        sonHiz = hz;
        bildir({ hiz: v, vites: w });
      }
    }
    if (sayac % 10 === 3) {
      const q = oy.oneri();
      if (q !== sonOneri) {
        sonOneri = q;
        bildir({ oneri: q });
      }
      if (uyariBitis && t > uyariBitis) {
        uyariBitis = 0;
        bildir({ uyari: undefined });
      }
    }
    {
      const q = disKamera ? k.position : oy.konum;
      cevre.akit(q.x, q.z);
    }
    if (sayac++ % 6 === 0) cevre.guncelle(k, AYARLAR[secici.basamak].yakin);
    r.info.reset();
    isik.ciz(dt);
    if (sayac > 5) {
      kareler++;
      sure += ms;
    }
    if (sayac % 30 === 1) {
      bildir({
        sokak: cevre.sokakAdi(oy.konum.x, oy.konum.z),
        saat: saatYaz(zaman.saat),
        ...(hata && {
          bilgi: `${sure ? Math.round((kareler * 1000) / sure) : "–"} kare/sn • ${secici.basamak} • ${r.info.render.calls} çağrı • ${Math.round(r.info.render.triangles / 1000)} bin üçgen`,
        }),
      });
      kareler = sure = 0;
    }
  };
  r.setAnimationLoop(adim);
  acikDongu++;
  kapatilacak.push(() => {
    r.setAnimationLoop(null);
    acikDongu--;
  });
  if (hata)
    Object.assign(window, {
      __oyun: {
        ek,
        THREE,
        trafik: () => trafik,
        trafikAdimi,
        cizer: () => cizer,
        dongu: () => acikDongu,
        k,
        r,
        s,
        cevre,
        get arac() {
          return oy.arac;
        },
        oy,
        park,
        yasam,
        gece,
        zaman,
        isikAdimi,
        git,
        takip,
        ses,
        girdi,
        fizik: f,
        insanlar: () => insanlar,
        serbest: (a: boolean) => {
          disKamera = a;
        },
        ilerlet: (sn: number) => {
          for (let t = 0; t < sn; t += ADIM) {
            fizikAdimi(girdi.oku());
            cevre.akit(oy.konum.x, oy.konum.z);
            if (t % (1 / 60) < ADIM) {
              takip.guncelle(hedef(), 1 / 60);
              cevreAdimi(1 / 60);
            }
          }
          tasitlariCiz(1);
          bildir({ hiz: oy.arac?.hizKmh ?? 0, vites: oy.arac?.vites ?? "", oneri: oy.oneri() });
          isikAdimi(0);
        },
        kare: () => adim(performance.now()),
        ciz: () => {
          tasitlariCiz(1);
          cevre.guncelle(k, AYARLAR[secici.basamak].yakin, true);
          isik.ciz(0.016);
        },
      },
    });
  bildir({ yukleme: 1 });
  return {
    kapat,
    girdi,
    git,
    saat: () => zaman.saat,
    get harita() {
      return harita;
    },
    yer: () => ({ x: oy.konum.x, z: oy.konum.z, yon: oy.yon, kimlik: { ...oy.kimlik } }),
    ayarla: (a) => {
      if (a.ses !== undefined) ses.ayarla(a.ses);
      if (a.saat !== undefined) {
        zaman.saat = a.saat;
        farSecimi = undefined;
      }
      if (a.akis !== undefined) zaman.akis = a.akis;
    },
  };
}
