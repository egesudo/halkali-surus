// Gezinin izi: gecilen sokak, yakalanan hava, mevsim, gun dogumu ve batimi deftere girer; istenince fotograf cekilir.
import { fotoCek, type An } from "../defter";
import { MEVSIM_ADLARI } from "../mevsim";
import { saatYaz } from "../zaman";
import type { Baglam } from "./baglam";

/** Ayni sokakta art arda bu kadar bakista kalinca gezilmis sayilir; isinlanirken gecilen sayilmaz. */
const KALIS = 3,
  HAVA_ANI: Partial<Record<string, An>> = { yagmurlu: "yagmur", sisli: "sis", karli: "kar" };
export class DefterIzi {
  private sokak = "";
  private kez = 0;
  constructor(private b: Baglam) {}
  /** Yarim saniyede bir. */
  adim(sokak: string) {
    const { defter, hava, mevsim, gun, zaman } = this.b;
    this.kez = sokak === this.sokak ? this.kez + 1 : 1;
    this.sokak = sokak;
    if (sokak && this.kez === KALIS) defter.sokakGor(sokak);
    if (this.kez < KALIS) return;
    defter.an(mevsim.mevsim);
    const h = HAVA_ANI[hava.tur];
    if (h) defter.an(h);
    else if (Math.abs(gun.gunes.y) < 0.07) defter.an(zaman.saat < 12 ? "dogum" : "batim");
  }
  /** Cizimden hemen sonra: tuvalin icerigi ancak o an okunur. */
  foto() {
    const { b } = this;
    if (!b.fotoIste) return;
    b.fotoIste = false;
    return b.defter.fotoEkle({
      gun: Date.now(),
      yer: b.rehber.burasi ?? (this.sokak || "Halkalı"),
      an: `${MEVSIM_ADLARI[b.mevsim.mevsim]}, ${saatYaz(b.zaman.saat)}`,
      resim: fotoCek(b.r.domElement),
    });
  }
}
