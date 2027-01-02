// Ani olaylar: fizik adiminda yazilir, karede bir kez dagitilir. Surekli degerler (islaklik, yuk, direksiyon) buradan gecmez, dogrudan okunur.
import type { KopanParca } from "../arac/kopan";

export interface OlayTuru {
  /** guc: yitirilen hiz, m/s. */ carpma: { guc: number };
  parcaKoptu: KopanParca;
}
type Ad = keyof OlayTuru;
export class Olaylar {
  private kuyruk: [Ad, unknown][] = [];
  private dinleyen = new Map<Ad, Set<(v: never) => void>>();
  /** Donen islev dinlemeyi birakir. */
  dinle<K extends Ad>(ad: K, f: (v: OlayTuru[K]) => void): () => void {
    const l = this.dinleyen.get(ad) ?? new Set();
    this.dinleyen.set(ad, l.add(f as (v: never) => void));
    return () => void l.delete(f as (v: never) => void);
  }
  yay<K extends Ad>(ad: K, v: OlayTuru[K]) {
    this.kuyruk.push([ad, v]);
  }
  /** Dagitirken dogan olay sonraki kareye kalir. */
  dagit() {
    if (!this.kuyruk.length) return;
    const l = this.kuyruk;
    this.kuyruk = [];
    for (const [ad, v] of l) this.dinleyen.get(ad)?.forEach((f) => f(v as never));
  }
}
