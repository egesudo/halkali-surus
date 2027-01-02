// Cizici, fizik dunyasi ve cevre: oyunun ilk karesinden once gereken her sey.
import * as THREE from "three";

import type { Ayar } from "../ayarlar";
import { Cevre } from "../dunya/cevre";
import { malzemeleriKur } from "../dunya/malzeme";
import { Otlar } from "../dunya/ot";
import { Yasam } from "../dunya/yasam";
import { FizikDunya, SabitAdim, sinirDuvarlari } from "../fizik/dunya";
import { GeceIsiklari } from "../goruntu/gece";
import { havaBaslat, HAVA_ADLARI, havaUygula, type HavaSecimi } from "../hava";
import { zeminTutusu } from "../fizik/zemin";
import { GirdiOkuyucu } from "../girdi/girdi";
import { OyunKolu } from "../girdi/oyun-kolu";
import { Isik } from "../goruntu/isik";
import { kartOku } from "../goruntu/ekran-karti";
import { AYARLAR, ilkBasamak, KaliteSecici, type Basamak } from "../goruntu/kalite";
import { TakipKamera } from "../kamera";
import { Oyuncu, type Kimlik } from "../oyuncu";
import { ParkAraclari } from "../arac/park-araclari";
import { Ses } from "../ses";
import { TASITLAR, type TasitAdi } from "../arac/tasitlar";
import { secenek, sikisikKur } from "../yukle";
import { MEVSIM_ADLARI, type MevsimSecimi } from "../mevsim";
import { isikDurumu, Zaman } from "../zaman";
import { mevsimKur } from "./mevsim";
import { Yolculuk } from "./yolculuk";
import { izdusur } from "../../ortak/geo";
import { Etkilesim } from "./etkilesim";
import { Defter } from "../defter";
import { EzikHaritasi } from "../goruntu/kar-izi";
import { onundekiIz } from "./kar-izi";
import { Olaylar } from "./olaylar";
import { Rehber } from "./rehber";
import type { Baglam, Devam, Durum } from "./baglam";

/** Baslangic noktasi: veri/osm/map_anchor.geojson'daki igne, 1. Karadut Sokagi; oyuncu en yakin serite konur. */
const IGNE = { enlem: 41.035503, boylam: 28.796936 },
  [IGNE_X, IGNE_Z] = izdusur(IGNE.enlem, IGNE.boylam);
export const BASLANGIC = { x: IGNE_X, z: IGNE_Z, yon: -0.46 };

export interface Kurulum {
  b: Baglam;
  kapat(): void;
  /** Kalite basamagini cozunurluge ve goruntu etkilerine yansitir. */
  uygula(d: { basamak?: Basamak; oran?: number }): void;
  /** Dokular indi. */
  malzemeHazir: Promise<void>;
}

/** Oyun bu aracla baslar. */
const ANA_ARAC: TasitAdi = "deville";
const adresSecimi = (ad: string) => new URLSearchParams(location.search).get(ad);

function ilkKimlik(devam?: Devam): Kimlik {
  if (devam?.kimlik) return devam.kimlik;
  const ad = ((secenek("debug") && adresSecimi("tasit")) || ANA_ARAC) as TasitAdi;
  return { ad, renk: new THREE.Color(ad === "sedan" ? 0x7d1a1d : TASITLAR[ad].renkler[0][0]), no: 7 };
}

function sesiKur(secim: Ayar, kapatilacak: (() => void)[]): Ses {
  const ses = new Ses(),
    ac = () => ses.baslat(),
    gizli = () => ses.beklet(document.hidden);
  ses.ayarla(secim.ses);
  addEventListener("pointerdown", ac);
  addEventListener("keydown", ac);
  document.addEventListener("visibilitychange", gizli);
  kapatilacak.push(() => {
    removeEventListener("pointerdown", ac);
    removeEventListener("keydown", ac);
    document.removeEventListener("visibilitychange", gizli);
    ses.kapat();
  });
  return ses;
}

export async function kur(
  tuval: HTMLCanvasElement,
  bildir: (d: Partial<Durum>) => void,
  sinyal: AbortSignal,
  secim: Ayar,
  devam?: Devam,
): Promise<Kurulum> {
  const kok = new URL("./", document.baseURI).href,
    bas = devam ?? BASLANGIC;
  const r = new THREE.WebGLRenderer({ canvas: tuval, antialias: false, powerPreference: "high-performance", stencil: false }),
    kart = kartOku(r.getContext()),
    kalite = ilkBasamak(secim.kalite, kart.tur),
    { ilk } = kalite,
    ayar = AYARLAR[ilk],
    s = new THREE.Scene(),
    k = new THREE.PerspectiveCamera(58, 1, 0.12, 1600);
  r.info.autoReset = false;
  sikisikKur(kok, r);
  const isik = new Isik(r, s, k),
    m = malzemeleriKur({
      kalite: ayar.doku,
      kok: `${kok}varlik/`,
      keskinlik: Math.min(ayar.keskinlik, r.capabilities.getMaxAnisotropy()),
    });
  const cizici = () => {
    r.dispose();
    r.forceContextLoss();
  };
  const kapatilacak: (() => void)[] = [() => m.kapat(), () => isik.kapat(), cizici];
  let kapali = false;
  const kapat = () => {
    if (kapali) return;
    kapali = true;
    kapatilacak.reverse().forEach((f) => f());
  };
  sinyal.addEventListener("abort", kapat, { once: true });
  tuval.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    if (kapali) return;
    r.setAnimationLoop(null);
    bildir({ koptu: true });
  });
  const girdi = new GirdiOkuyucu();
  kapatilacak.push(girdi.bagla(tuval));

  let f: FizikDunya, cevre: Cevre;
  try {
    await FizikDunya.hazirla();
    // Beklerken vazgecildiyse kapat() coktan calisti: yeni acilan hicbir sey kapanmaz
    sinyal.throwIfAborted();
    f = new FizikDunya();
    kapatilacak.push(() => f.kapat());
    cevre = await Cevre.kur(kok, m, sinyal, (o) => bildir({ yukleme: o * 0.7 }), f, ayar.yaricap, bas);
  } catch (e) {
    if (!sinyal.aborted) bildir({ hata: "Harita açılamadı. Bağlantını kontrol edip sayfayı yenile." });
    kapat();
    throw e;
  }
  if (adresSecimi("orten") === "0") cevre.orten.sec(false);
  s.add(cevre.grup);
  kapatilacak.push(() => cevre.kapat());

  const boyutla = () => {
    const w = tuval.clientWidth || 1,
      h = tuval.clientHeight || 1;
    k.aspect = w / h;
    k.updateProjectionMatrix();
    r.setSize(w, h, false);
    isik.boyutla(w, h, r.getPixelRatio() / Math.min(devicePixelRatio, 1.5));
  };
  const gece = new GeceIsiklari();
  let simdiki = ilk,
    carpan = kalite.oran,
    otlar: Otlar | undefined;
  const uygula = ({ basamak, oran }: { basamak?: Basamak; oran?: number }) => {
    simdiki = basamak ?? simdiki;
    carpan = oran ?? carpan;
    const a = AYARLAR[simdiki];
    r.setPixelRatio(Math.min(devicePixelRatio, a.oran) * carpan);
    if (basamak) isik.kur(a);
    boyutla();
    if (!basamak) return;
    gece.kur(a.farGolgesi);
    otlar?.kapat();
    otlar = a.ot && new Otlar(a.ot, cevre.cimKotu, cevre.yuklu);
    if (otlar) s.add(otlar.grup);
  };
  uygula({ basamak: ilk });
  const goz = new ResizeObserver(boyutla);
  goz.observe(tuval);
  kapatilacak.push(
    () => goz.disconnect(),
    () => otlar?.kapat(),
  );

  sinirDuvarlari(f);
  const kimlik = ilkKimlik(devam),
    yer = cevre.seritYeri(bas.x, bas.z, bas.yon),
    park = new ParkAraclari(f, cevre),
    oy = new Oyuncu(f, park, cevre.yukseklik, kimlik, new THREE.Vector3(yer.x, cevre.yukseklik(yer.x, yer.z), yer.z), yer.yon),
    yasam = new Yasam(ayar.doku);
  s.add(park.grup, yasam.grup, gece.grup);
  cevre.binalar.sade = ayar.doku === "dusuk";
  cevre.parkBagla(park);
  cevre.yasamBagla(yasam);
  cevre.geceBagla(gece);
  kapatilacak.push(
    () => park.kapat(),
    () => yasam.kapat(),
    () => gece.kapat(),
  );

  const gunu = adresSecimi("gun"),
    zaman = new Zaman(secim.saat, gunu === null ? undefined : Number(gunu) % 7),
    istenen = Number(adresSecimi("saat") ?? NaN);
  zaman.akis = secim.akis;
  if (istenen >= 0 && istenen < 24) {
    zaman.saat = istenen;
    zaman.akis = false;
  }
  zaman.gun = devam?.gun ?? 0;
  const istenenMevsim = adresSecimi("mevsim") ?? "",
    mevsim = mevsimKur(istenenMevsim in MEVSIM_ADLARI ? (istenenMevsim as MevsimSecimi) : secim.mevsim),
    istenenHava = adresSecimi("hava") ?? "",
    hava = havaBaslat(istenenHava in HAVA_ADLARI ? (istenenHava as HavaSecimi) : secim.hava, devam?.hava, mevsim);
  const ezik = new EzikHaritasi();
  oy.surusSec({
    yardim: secim.yardim,
    elle: secim.vites === "elle",
    zemin: (x, z, y, i) =>
      zeminTutusu(
        cevre.zeminSinifi(x, z, y + 0.4),
        hava.islak,
        hava.ortu,
        hava.buz,
        ezik.acik ? onundekiIz(ezik, x, z, oy.arac?.govde.linvel()) : 0,
        i,
      ),
  });
  const gun = havaUygula(isikDurumu(zaman.saat, zaman.gun, mevsim.boylam), hava);
  isik.saat(gun);
  f.adim();

  const temel: Omit<Baglam, "rehber" | "etkilesim" | "yolculuk"> = {
    yogunluk: secim.yogunluk,
    ayna: secim.ayna,
    kok,
    r,
    s,
    k,
    isik,
    f,
    cevre,
    park,
    oy,
    yasam,
    otlar: () => otlar,
    gece,
    zaman,
    hava,
    mevsim,
    defter: new Defter(),
    girdi,
    kol: new OyunKolu(girdi),
    bildir,
    kapatilacak,
    gun,
    ses: sesiKur(secim, kapatilacak),
    takip: new TakipKamera(k, (a, y, u) => f.isin(a, y, u)?.u ?? null, TASITLAR[kimlik.ad].kamera, TASITLAR[kimlik.ad].olcu),
    secici: new KaliteSecici(ilk, kalite.tavan, kalite.secim, kalite.oran),
    kart,
    saat: new SabitAdim(),
    doku: ayar.doku,
    kapaliMi: () => kapali,
    sayac: 0,
    olaylar: new Olaylar(),
    ezik,
    serit: [],
    ek: [],
  };
  const b = temel as Baglam;
  b.rehber = new Rehber(b);
  b.etkilesim = new Etkilesim(b);
  b.yolculuk = new Yolculuk(b);
  kapatilacak.push(
    () => b.insanlar?.kapat(),
    () => b.cizer?.kapat(),
    () => b.direkler?.kapat(),
  );
  return { b, kapat, uygula, malzemeHazir: m.hazir };
}
