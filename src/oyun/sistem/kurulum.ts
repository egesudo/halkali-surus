// Cizici, fizik dunyasi ve cevre: oyunun ilk karesinden once gereken her sey.
import * as THREE from "three";
import { SINIR } from "../../ortak/geo";
import type { Ayar } from "../ayarlar";
import { Cevre } from "../dunya/cevre";
import { malzemeleriKur } from "../dunya/malzeme";
import { Yasam } from "../dunya/yasam";
import { FizikDunya, SabitAdim } from "../fizik/dunya";
import { GeceIsiklari } from "../gece";
import { Hava, HAVA_ADLARI, havaUygula, type HavaSecimi } from "../hava";
import { zeminTutusu } from "../fizik/zemin";
import { GirdiOkuyucu } from "../girdi";
import { OyunKolu } from "../oyun-kolu";
import { Isik } from "../isik";
import { AYARLAR, ilkBasamak, KaliteSecici, type Basamak } from "../kalite";
import { TakipKamera } from "../kamera";
import { Oyuncu, type Kimlik } from "../oyuncu";
import { ParkAraclari } from "../park-araclari";
import { Ses } from "../ses";
import { TASITLAR, type TasitAdi } from "../tasitlar";
import { secenek } from "../yukle";
import { isikDurumu, Zaman } from "../zaman";
import type { Baglam, Devam, Durum } from "./baglam";

/** Baslangic: Yunus Emre Caddesi, kuzeye bakar. */
export const BASLANGIC = { x: -447.4, z: -452, yon: Math.PI };

export interface Kurulum {
  b: Baglam;
  kapat(): void;
  /** Kalite basamagini cozunurluge ve goruntu etkilerine yansitir. */
  uygula(d: { basamak?: Basamak; oran?: number }): void;
  /** Dokular indi. */
  malzemeHazir: Promise<void>;
}

const adresSecimi = (ad: string) => new URLSearchParams(location.search).get(ad);

function ilkKimlik(devam?: Devam): Kimlik {
  if (devam?.kimlik) return devam.kimlik;
  const ad = ((secenek("debug") && adresSecimi("tasit")) || "sedan") as TasitAdi;
  return { ad, renk: new THREE.Color(ad === "sedan" ? 0x7d1a1d : TASITLAR[ad].renkler[0][0]), no: 7 };
}

/** Haritanin kenarina gorunmez dort duvar. */
function sinirDuvarlari(f: FizikDunya) {
  const { x0, x1, z0, z1, en, boy } = SINIR;
  for (const x of [x0, x1]) f.kutu(x, 10, (z0 + z1) / 2, 2, 40, boy);
  for (const z of [z0, z1]) f.kutu((x0 + x1) / 2, 10, z, en, 40, 2);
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
    [ilk, tavan] = ilkBasamak(secim.kalite),
    ayar = AYARLAR[ilk],
    bas = devam ?? BASLANGIC;
  const r = new THREE.WebGLRenderer({ canvas: tuval, antialias: false, powerPreference: "high-performance", stencil: false }),
    s = new THREE.Scene(),
    k = new THREE.PerspectiveCamera(58, 1, 0.12, 1600);
  r.info.autoReset = false;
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
    f = new FizikDunya();
    kapatilacak.push(() => f.kapat());
    cevre = await Cevre.kur(kok, m, sinyal, (o) => bildir({ yukleme: o * 0.7 }), f, ayar.yaricap, bas);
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
  const gece = new GeceIsiklari();
  let simdiki = ilk,
    carpan = 1;
  const uygula = ({ basamak, oran }: { basamak?: Basamak; oran?: number }) => {
    simdiki = basamak ?? simdiki;
    carpan = oran ?? carpan;
    const a = AYARLAR[simdiki];
    r.setPixelRatio(Math.min(devicePixelRatio, a.oran) * carpan);
    boyutla();
    if (!basamak) return;
    isik.kur(a);
    gece.kur(a.farGolgesi);
  };
  uygula({ basamak: ilk });
  const goz = new ResizeObserver(boyutla);
  goz.observe(tuval);
  kapatilacak.push(() => goz.disconnect());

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

  const zaman = new Zaman(secim.saat),
    istenen = Number(adresSecimi("saat") ?? NaN);
  zaman.akis = secim.akis;
  if (istenen >= 0 && istenen < 24) {
    zaman.saat = istenen;
    zaman.akis = false;
  }
  zaman.gun = devam?.gun ?? 0;
  const hava = new Hava(),
    istenenHava = adresSecimi("hava") ?? devam?.hava ?? secim.hava;
  if (istenenHava in HAVA_ADLARI) hava.sec(istenenHava as HavaSecimi, true);
  if (devam && secim.hava === "oto") hava.sec("oto");
  oy.surusSec({
    yardim: secim.yardim,
    elle: secim.vites === "elle",
    zemin: (x, z, y) => zeminTutusu(cevre.zeminSinifi(x, z, y + 0.4), hava.islak),
  });
  const gun = havaUygula(isikDurumu(zaman.saat, zaman.gun), hava);
  isik.saat(gun);
  f.adim();

  const b: Baglam = {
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
    gece,
    zaman,
    hava,
    girdi,
    kol: new OyunKolu(girdi),
    bildir,
    kapatilacak,
    gun,
    ses: sesiKur(secim, kapatilacak),
    takip: new TakipKamera(k, (a, y, u) => f.isin(a, y, u)?.u ?? null, TASITLAR[kimlik.ad].kamera),
    secici: new KaliteSecici(ilk, tavan),
    saat: new SabitAdim(),
    doku: ayar.doku,
    kapaliMi: () => kapali,
    sayac: 0,
    carpma: 0,
    serit: [],
    ek: [],
  };
  kapatilacak.push(
    () => b.insanlar?.kapat(),
    () => b.cizer?.kapat(),
    () => b.direkler?.kapat(),
  );
  return { b, kapat, uygula, malzemeHazir: m.hazir };
}
