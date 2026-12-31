export interface MotorAyari {
  tork: [devir: number, nm: number][];
  vitesler: number[];
  sonOran: number;
  geri: number;
  devirler?: Devirler;
}
/** Vites degistirme devirleri: [tabanda, tam gazda eklenen]; ara: gecis suresi (sn). */
export interface Devirler {
  rolanti: number;
  kesici: number;
  kalkis: number;
  yukari: [number, number];
  asagi: [number, number];
  ara: number;
}
const VERIM = 0.9,
  BENZINLI: Devirler = { rolanti: 850, kesici: 6300, kalkis: 1500, yukari: [3000, 3000], asagi: [1250, 1700], ara: 0.28 };
/** Tork egrisi, otomatik vites ve kavrama. */
export class Motor {
  devir: number;
  vites = 1;
  /** Vitesi oyuncu degistirir. */ elle = false;
  private bekle = 0;
  private bagli = 0;
  readonly d: Devirler;
  constructor(private a: MotorAyari) {
    this.d = a.devirler ?? BENZINLI;
    this.devir = this.d.rolanti;
  }
  tork(d: number) {
    const t = this.a.tork;
    if (d <= t[0][0]) return t[0][1];
    for (let i = 1; i < t.length; i++)
      if (d <= t[i][0]) {
        const [a, b] = [t[i - 1], t[i]];
        return a[1] + ((b[1] - a[1]) * (d - a[0])) / (b[0] - a[0]);
      }
    return 0;
  }
  /** Elle: motoru asiri devirlendirecek kucultme yapilmaz. */
  vitesDegis(yon: 1 | -1) {
    const v = this.vites + yon,
      o = this.a.vitesler;
    if (this.vites < 1 || v < 1 || v > o.length) return false;
    if (yon < 0 && (this.bagli / o[this.vites - 1]) * o[v - 1] > this.d.kesici * 1.03) return false;
    this.vites = v;
    this.bekle = this.d.ara * 0.75;
    return true;
  }
  /**
   * Teker donusu (rad/s) ve gaza gore cekis tekerlerine giden toplam tork (Nm).
   * yokus: egimi yenmek icin tekerlerde gereken tork; ust vites bunu tasiyamayacaksa buyutulmez.
   * Eksiyse inis: gazsiz inerken kucuk viteste motor freni tutar.
   */
  adim(teker: number, gaz: number, geri: boolean, dt: number, yokus = 0): number {
    if (geri) this.vites = -1;
    else if (this.vites < 0) this.vites = 1;
    const { rolanti, kesici, kalkis: kalk, yukari, asagi, ara } = this.d,
      oran = (geri ? -this.a.geri : this.a.vitesler[this.vites - 1]) * this.a.sonOran,
      bagli = Math.abs(teker * oran) * 9.549,
      kalkis = rolanti + gaz * kalk;
    this.bagli = bagli;
    this.bekle = Math.max(0, this.bekle - dt);
    if (!this.elle && !geri && !this.bekle) {
      const ust = yukari[0] + gaz * yukari[1],
        alt = asagi[0] + gaz * asagi[1],
        bir = (v: number) => (bagli / this.a.vitesler[this.vites - 1]) * this.a.vitesler[v - 1];
      const inis = yokus < 0 && gaz < 0.1,
        tasir = (v: number) =>
          yokus <= 0 || gaz * this.tork(bir(v)) * this.a.vitesler[v - 1] * this.a.sonOran * VERIM > yokus * 1.15;
      if (
        bagli > ust &&
        this.vites < this.a.vitesler.length &&
        (inis ? bagli > kesici * 0.95 : tasir(this.vites + 1) || bagli > kesici * 0.98)
      ) {
        this.vites++;
        this.bekle = ara;
      } else if (inis && this.vites > 1 && bir(this.vites - 1) < kesici * 0.6) {
        this.vites--;
        this.bekle = ara * 0.8;
      } else if (this.vites > 1 && bagli < alt && bir(this.vites - 1) < ust * 0.92) {
        this.vites--;
        this.bekle = ara * 0.8;
      }
    }
    const hedef = Math.max(bagli, kalkis);
    this.devir += (hedef - this.devir) * Math.min(1, dt * 14);
    if (this.bekle > 0.05) return 0;
    if (bagli > kesici) return 0;
    // Agir tasitta inis freni (retarder) motor frenine eklenir
    const inisFreni = yokus < 0 && gaz < 0.1 && kesici < 3000 ? 3 : 1,
      surtunme = bagli > rolanti * 1.2 ? inisFreni * (1 - gaz) * (12 + bagli * 0.005) * (this.a.tork[2][1] / 148) : 0;
    return (gaz * this.tork(hedef) - surtunme * Math.sign(teker * oran || 1)) * oran * VERIM;
  }
}
