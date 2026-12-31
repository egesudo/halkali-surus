export interface MotorAyari { tork: [devir: number, nm: number][]; vitesler: number[]; sonOran: number; geri: number }
const VERIM = 0.9, ROLANTI = 850, KESICI = 6300;
/** Tork egrisi, otomatik vites ve kavrama. */
export class Motor {
  devir = ROLANTI; vites = 1; private bekle = 0;
  constructor(private a: MotorAyari) {}
  tork(d: number) { const t = this.a.tork; if (d <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (d <= t[i][0]) { const [a, b] = [t[i - 1], t[i]]; return a[1] + ((b[1] - a[1]) * (d - a[0])) / (b[0] - a[0]); } return 0; }
  /** Teker donusu (rad/s) ve gaza gore cekis tekerlerine giden toplam tork (Nm). */
  adim(teker: number, gaz: number, geri: boolean, dt: number): number {
    if (geri) this.vites = -1; else if (this.vites < 0) this.vites = 1;
    const oran = (geri ? -this.a.geri : this.a.vitesler[this.vites - 1]) * this.a.sonOran, bagli = Math.abs(teker * oran) * 9.549, kalkis = ROLANTI + gaz * 1500;
    this.bekle = Math.max(0, this.bekle - dt);
    if (!geri && !this.bekle) {
      const ust = 3000 + gaz * 3000, alt = 1250 + gaz * 1700, bir = (v: number) => (bagli / this.a.vitesler[this.vites - 1]) * this.a.vitesler[v - 1];
      if (bagli > ust && this.vites < this.a.vitesler.length) { this.vites++; this.bekle = 0.28; } else if (this.vites > 1 && bagli < alt && bir(this.vites - 1) < ust * 0.92) { this.vites--; this.bekle = 0.22; }
    }
    const hedef = Math.max(bagli, kalkis); this.devir += (hedef - this.devir) * Math.min(1, dt * 14);
    if (this.bekle > 0.05) return 0; if (bagli > KESICI) return 0;
    const surtunme = bagli > ROLANTI * 1.2 ? (1 - gaz) * (12 + bagli * 0.005) : 0; return (gaz * this.tork(hedef) - surtunme * Math.sign(teker * oran || 1)) * oran * VERIM;
  }
}
