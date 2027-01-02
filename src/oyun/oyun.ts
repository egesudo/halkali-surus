// Oyunun girisi: sistemleri kurar, her karede sirayla calistirir, arayuze kucuk bir yuz verir.
import * as THREE from "three";
import { ILK_AYAR, type Ayar } from "./ayarlar";
import { ADIM } from "./fizik/dunya";
import { kartUyarisi } from "./goruntu/ekran-karti";
import type { GirdiOkuyucu } from "./girdi/girdi";
import { enCok, Isinma } from "./goruntu/isinma";
import { AYARLAR } from "./goruntu/kalite";
import { Olcum, type OlcumSonucu } from "./olcum";
import type { Baglam, Devam, Durum, HaritaBilgisi } from "./sistem/baglam";
import { Denetim } from "./sistem/denetim";
import { carpmaDuyumu, sesAdimi } from "./sistem/duyum";
import { EtkiSistemi } from "./sistem/etki";
import { FizikSistemi } from "./sistem/fizik";
import { mevsimSec } from "./sistem/mevsim";
import { GorunumSistemi } from "./sistem/gorunum";
import { KarIziSistemi } from "./sistem/kar-izi";
import { kur } from "./sistem/kurulum";
import { SurucuSistemi } from "./sistem/surucu";
import { SokakSistemi } from "./sistem/sokak";
import { varliklariYukle } from "./sistem/yukleme";
import type { Defter } from "./defter";
import { DefterIzi } from "./sistem/defter-izi";
import { GpuSure } from "./goruntu/gpu-sure";
import { secenek } from "./yukle";
import { saatYaz } from "./zaman";

export type { Devam, Durum, HaritaBilgisi } from "./sistem/baglam";
export { BASLANGIC } from "./sistem/kurulum";
export interface Oyun {
  kapat(): void;
  girdi: GirdiOkuyucu;
  readonly harita?: HaritaBilgisi;
  readonly defter: Defter;
  yer(): Devam | undefined;
  ayarla(a: Partial<Ayar>): void;
  saat(): number;
  /** Haritada secilen yere en yakin serit. */
  git(x: number, z: number): void;
  /** Yol tarifi baslatir; oraya yol yoksa false. */
  tarifVer(x: number, z: number, ad: string): boolean;
  tarifBirak(): void;
  /** Bes durakta kare hizini olcer; iptalde ya da sekme gizlenince bos doner. Sonunda oyuncu, saat ve hava eski halindedir. */
  olc(bildir: (durak: number, toplam: number) => void, iptal: AbortSignal): Promise<OlcumSonucu | undefined>;
}
/** Varliklar bu surede inmezse oyun yedek gorunumle baslar. */
const EN_COK_BEKLE = 12000;
/** Golgelendiriciler bu surede derlenmezse beklenmez. */
const EN_COK_ISIN = 15000;
let acikDongu = 0;

export async function oyunBaslat(
  tuval: HTMLCanvasElement,
  bildir: (d: Partial<Durum>) => void,
  sinyal: AbortSignal,
  secim: Ayar = ILK_AYAR,
  devam?: Devam,
): Promise<Oyun> {
  const { b, kapat, uygula, malzemeHazir } = await kur(tuval, bildir, sinyal, secim, devam),
    { r, k, cevre, oy, zaman, ses, girdi, takip, saat, secici, isik } = b,
    hata = secenek("debug");
  const etki = new EtkiSistemi(b),
    karIzi = new KarIziSistemi(b, b.ezik),
    surucu = new SurucuSistemi(b),
    gorunum = new GorunumSistemi(b, etki.kopan, surucu),
    denetim = new Denetim(b, gorunum.farDegis),
    fizik = new FizikSistemi(b, denetim, etki),
    sokak = new SokakSistemi(b, etki.savrulan);
  sokak.uyar = (s) => denetim.uyar(s);

  const varliklar = varliklariYukle(b, sinyal, malzemeHazir, (ag) => sokak.trafikKur(ag));
  cevre.guncelle(k, AYARLAR[secici.basamak].yakin, true);
  bildir({ yukleme: 0.8 });
  await Promise.race([varliklar, new Promise((c) => setTimeout(c, EN_COK_BEKLE))]);
  const kapandi: Oyun = {
    kapat,
    girdi,
    defter: b.defter,
    ayarla() {},
    git() {},
    tarifVer: () => false,
    tarifBirak() {},
    yer: () => undefined,
    saat: () => zaman.saat,
    olc: async () => undefined,
  };
  if (b.kapaliMi()) return kapandi;
  // Ilk kareden once: sahnedeki ve yolda gelebilecek butun malzemeler derlenir, dokular ekran kartina gider
  bildir({ yukleme: 0.9 });
  const isinma = new Isinma(r, b.s, k, () => isik.tampon);
  b.cizer?.hazirla();
  await enCok(isinma.isit(b.s) ?? Promise.resolve(), EN_COK_ISIN);
  if (b.kapaliMi()) return kapandi;
  cevre.isit = (o) => {
    const p = isinma.isit(o);
    return p && enCok(p, 1500);
  };

  let serbestKamera = false,
    once = performance.now(),
    olcum: Olcum | undefined;
  const gpu = new GpuSure(r.getContext() as WebGL2RenderingContext);
  b.kapatilacak.push(() => gpu.kapat());
  const iz = new DefterIzi(b);
  const carpmaSesi = carpmaDuyumu(b);
  const gosterge = new Gosterge(b, hata || secim.gosterge);
  const kare = (t: number) => {
    const ms = t - once,
      // Ilk karenin damgasi kurulumun bitisinden eski olabilir
      dt = Math.max(0, Math.min(0.1, ms / 1000));
    once = t;
    // Olcum surerken kalite ve cozunurluk sabit kalir
    const yeni = olcum?.suruyor ? undefined : secici.kare(ms);
    if (yeni?.agir) bildir({ agir: true });
    else if (yeni) uygula(yeni);
    b.kol.guncelle(dt, !oy.arac);
    const g = girdi.oku();
    if (!serbestKamera) {
      saat.ilerle(dt, () => fizik.adim(g));
      const a = oy.arac;
      if (oy.konum.y < cevre.arazi.oku(oy.konum.x, oy.konum.z) - 20 || (a && a.yukari.y < 0.3 && a.hizKmh < 2)) denetim.yolaDon();
      takip.guncelle(denetim.hedef(), dt);
      if (olcum?.suruyor) cevir(k, oy.konum, olcum.aci);
    }
    b.olaylar.dagit();
    cevre.ortenAdimi(k, AYARLAR[secici.basamak].yakin);
    sokak.guncelle(dt);
    surucu.guncelle(dt);
    const varilan = b.rehber.guncelle(dt);
    if (varilan) denetim.uyar(`Vardın: ${varilan}`);
    etki.guncelle(dt);
    karIzi.guncelle(dt);
    gorunum.isikAdimi(dt);
    gorunum.tasitlariCiz(saat.oran);
    carpmaSesi();
    sesAdimi(b, dt, g, etki.surtme);
    if (b.sayac % 10 === 3) denetim.yazilar(t);
    const { x, z } = serbestKamera ? k.position : oy.konum;
    cevre.akit(x, z);
    if (b.sayac++ % 6 === 0) cevre.guncelle(k, AYARLAR[secici.basamak].yakin);
    r.info.reset();
    isik.gecis = olcum?.suruyor ? (ad) => gpu.basla(ad) : undefined;
    isik.gecis?.("hazırlık");
    surucu.aynaCiz();
    isik.ciz(dt);
    if (olcum?.suruyor) gpu.bitir();
    const foto = iz.foto();
    if (foto) denetim.uyar(foto);
    if (!olcum?.suruyor && !serbestKamera) iz.adim(dt);
    olcum?.kare(ms);
    gosterge.kare(ms);
  };
  r.setAnimationLoop(kare);
  acikDongu++;
  b.kapatilacak.push(() => {
    r.setAnimationLoop(null);
    acikDongu--;
  });

  if (hata)
    sinamaKapisi(b, {
      git: (x: number, z: number) => denetim.git(x, z),
      sokak,
      etki,
      trafikAdimi: sokak.trafikAdimi,
      isikAdimi: gorunum.isikAdimi,
      tasitlariCiz: gorunum.tasitlariCiz,
      serbest: (a: boolean) => void (serbestKamera = a),
      kare: () => kare(performance.now()),
      ilerlet: (sn: number) => {
        for (let t = 0; t < sn; t += ADIM) {
          fizik.adim(girdi.oku());
          cevre.akit(oy.konum.x, oy.konum.z);
          if (t % (1 / 60) < ADIM) {
            takip.guncelle(denetim.hedef(), 1 / 60);
            b.olaylar.dagit();
            sokak.guncelle(1 / 60);
            surucu.guncelle(1 / 60);
            b.rehber.guncelle(1 / 60);
            iz.adim(1 / 60);
            etki.guncelle(1 / 60);
            karIzi.guncelle(1 / 60);
            b.sayac++;
          }
        }
        gorunum.tasitlariCiz(1);
        bildir({ hiz: oy.arac?.hizKmh ?? 0, vites: oy.arac?.vites ?? "", oneri: oy.oneri() });
        gorunum.isikAdimi(0);
      },
      ciz: () => {
        cevre.ortenAdimi(k, AYARLAR[secici.basamak].yakin);
        gorunum.tasitlariCiz(1);
        cevre.guncelle(k, AYARLAR[secici.basamak].yakin, true);
        surucu.aynaCiz();
        isik.ciz(0.016);
      },
    });
  bildir({ yukleme: 1, kart: kartUyarisi(b.kart), cizen: b.kart });
  return {
    kapat,
    girdi,
    defter: b.defter,
    git: (x, z) => denetim.git(x, z),
    saat: () => zaman.saat,
    olc: async (ilerleme, iptal) => {
      if (olcum?.suruyor || iptal.aborted || document.hidden) return;
      const { saat: eskiSaat, gun, akis } = zaman,
        havaKoy = b.hava.sakla(),
        yerKoy = denetim.yeriSakla();
      girdi.birak();
      zaman.akis = false;
      const o = (olcum = new Olcum(
          {
            durakta: (d) => {
              zaman.saat = d.saat;
              b.hava.sec(d.hava, true);
              gorunum.farUnut();
              denetim.git(d.x, d.z);
            },
            hazir: () => !denetim.bekliyor && cevre.tamam(oy.konum.x, oy.konum.z),
            sayac: () => ({ cagri: r.info.render.calls, ucgen: r.info.render.triangles, gpu: gpu.ms.splice(0) }),
            geriKoy: () => {
              Object.assign(zaman, { saat: eskiSaat, gun, akis });
              havaKoy();
              gorunum.farUnut();
              yerKoy();
            },
          },
          ilerleme,
        )),
        dur = () => o.iptal(),
        gizli = () => document.hidden && dur();
      iptal.addEventListener("abort", dur);
      sinyal.addEventListener("abort", dur);
      document.addEventListener("visibilitychange", gizli);
      const duraklar = await o.bitis;
      iptal.removeEventListener("abort", dur);
      sinyal.removeEventListener("abort", dur);
      document.removeEventListener("visibilitychange", gizli);
      return (
        duraklar && {
          duraklar,
          kart: b.kart.ad,
          kalite: KALITE_ADI[secici.basamak],
          oran: secici.oran,
          ekran: [r.domElement.width, r.domElement.height],
        }
      );
    },
    get harita() {
      return b.harita;
    },
    tarifVer: (x, z, ad) => b.rehber.sec(x, z, ad),
    tarifBirak: () => b.rehber.birak(),
    yer: () => ({ x: oy.konum.x, z: oy.konum.z, yon: oy.yon, kimlik: { ...oy.kimlik }, gun: zaman.gun, hava: b.hava.hal() }),
    ayarla: (a) => {
      if (a.ses !== undefined) ses.ayarla(a.ses);
      if (a.saat !== undefined) {
        zaman.saat = a.saat;
        gorunum.farUnut();
      }
      if (a.akis !== undefined) zaman.akis = a.akis;
      if (a.yardim !== undefined) oy.surusSec({ yardim: a.yardim });
      if (a.vites !== undefined) oy.surusSec({ elle: a.vites === "elle" });
      if (a.mevsim !== undefined) mevsimSec(b, a.mevsim);
      if (a.hava !== undefined) b.hava.sec(a.hava);
      if (a.yogunluk !== undefined) b.yogunluk = a.yogunluk;
      if (a.ayna !== undefined) b.ayna = a.ayna;
      if (a.gosterge !== undefined) gosterge.ac(a.gosterge);
    },
  };
}

/** Olcumde kamera oyuncunun ustunden cevreye bakarak doner. */
function cevir(k: THREE.PerspectiveCamera, { x, y, z }: { x: number; y: number; z: number }, aci: number) {
  k.position.set(x - Math.sin(aci) * 6, y + 3, z - Math.cos(aci) * 6);
  k.lookAt(x + Math.sin(aci) * 20, y + 1.5, z + Math.cos(aci) * 20);
}
const KALITE_ADI = { yuksek: "Yüksek", orta: "Orta", dusuk: "Düşük" };
/** Hiz, saat ve sokak adi; yalniz degisince arayuze gider. */
class Gosterge {
  private kareler = 0;
  private sure = 0;
  private enUzun = 0;
  private sonHiz = "";
  constructor(
    private b: Baglam,
    private acik: boolean,
  ) {}
  ac(a: boolean) {
    this.acik = a;
    if (!a) this.b.bildir({ bilgi: undefined });
  }
  kare(ms: number) {
    const { b } = this,
      { oy, bildir, sayac } = b,
      a = oy.arac;
    if (sayac > 6) {
      this.kareler++;
      this.sure += ms;
      this.enUzun = Math.max(this.enUzun, ms);
    }
    const hiz = a ? a.hizKmh : oy.yuruyen!.gercek * 3.6,
      vites = a?.vites ?? "",
      yazi = `${Math.round(hiz)} ${vites}`;
    if (yazi !== this.sonHiz && sayac % 4 === 0) {
      this.sonHiz = yazi;
      bildir({ hiz, vites });
    }
    if (sayac % 30 !== 1) return;
    bildir({
      sokak: b.cevre.sokakAdi(oy.konum.x, oy.konum.z),
      saat: saatYaz(b.zaman.saat),
      ...(this.acik && { bilgi: this.bilgi() }),
    });
    this.kareler = this.sure = this.enUzun = 0;
  }
  private bilgi() {
    const { calls, triangles } = this.b.r.info.render,
      hizi = this.sure ? Math.round((this.kareler * 1000) / this.sure) : "–";
    return [
      `${hizi} kare/sn, en uzun ${Math.round(this.enUzun)} ms`,
      `${KALITE_ADI[this.b.secici.basamak]} kalite, çözünürlük %${Math.round(this.b.secici.oran * 100)}`,
      `${calls} çizim, ${Math.round(triangles / 1000)} bin üçgen`,
      this.b.kart.ad,
    ].join("\n");
  }
}

/** ?debug ile acilan sinama kapisi: tarayici sinamalari ve ekran resimleri buradan surer. */
function sinamaKapisi(b: Baglam, islev: object) {
  const { ek, k, r, s, cevre, oy, park, yasam, gece, zaman, hava, takip, ses, girdi, f } = b;
  const kapi = {
    ...{ THREE, b, ek, k, r, s, cevre, oy, park, yasam, gece, zaman, hava, takip, ses, girdi, fizik: f },
    ...islev,
    trafik: () => b.trafik,
    cizer: () => b.cizer,
    insanlar: () => b.insanlar,
    dongu: () => acikDongu,
    get arac() {
      return oy.arac;
    },
  };
  Object.assign(window, { __oyun: kapi });
}
