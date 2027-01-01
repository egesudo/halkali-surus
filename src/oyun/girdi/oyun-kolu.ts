// Oyun kolu: standart dugme duzeni, titresim. Takili degilse hicbir sey yapmaz.
import type { Girdi } from "../fizik/arac";
import type { GirdiOkuyucu, Olay } from "./girdi";

const OLU = 0.12,
  /** Dugme numarasi (standart duzen) ve olayi. */
  DUGME: [number, Olay][] = [
    [2, "duzelt"],
    [3, "bin"],
    [4, "vitesEksi"],
    [5, "vitesArti"],
    [8, "harita"],
    [9, "ayar"],
    [11, "kamera"],
    [12, "far"],
  ];
type Kol = Pick<Gamepad, "axes" | "buttons">;
/** Orta bosluk atilir; kalan yol hafif egriyle inceltilir. */
const eksen = (v = 0) => {
  const a = Math.abs(v);
  return a < OLU ? 0 : Math.sign(v) * ((Math.min(1, a) - OLU) / (1 - OLU)) ** 1.5;
};
/** Kolun surus ya da yuruyus karsiligi. */
export function kolOku(p: Kol, yaya = false): Girdi {
  const x = eksen(p.axes[0]),
    y = eksen(p.axes[1]),
    d = (i: number) => p.buttons[i]?.value ?? 0,
    direksiyon = x ? -x : 0;
  if (yaya) return { gaz: Math.max(0, -y), fren: Math.max(0, y), direksiyon, elFreni: false, kos: d(0) > 0.5 || d(7) > 0.5 };
  return { gaz: d(7), fren: d(6), direksiyon, elFreni: d(0) > 0.5 };
}
export class OyunKolu {
  private basili = new Set<number>();
  private sonTitresim = 0;
  private sonGuc = 0;
  private p?: Gamepad;
  constructor(
    private girdi: GirdiOkuyucu,
    private bul: () => (Gamepad | null)[] = () => (typeof navigator !== "undefined" ? (navigator.getGamepads?.() ?? []) : []),
    private pencere: () => { close(): void } | null = () =>
      typeof document === "undefined" ? null : document.querySelector<HTMLDialogElement>("dialog[open]"),
  ) {}
  /** Her karede: kol cikarilinca gaz da birakilir. */
  guncelle(dt: number, yaya: boolean) {
    const p = (this.p = this.bul().find((q) => q?.connected && q.mapping === "standard") ?? undefined);
    this.sonTitresim = Math.max(0, this.sonTitresim - dt);
    if (!p) {
      this.girdi.kol = undefined;
      this.basili.clear();
      return;
    }
    const w = this.pencere(),
      yeni = (i: number) => {
        const b = !!p.buttons[i]?.pressed,
          y = b && !this.basili.has(i);
        if (b) this.basili.add(i);
        else this.basili.delete(i);
        return y;
      };
    const olaylar = DUGME.filter(([i]) => yeni(i)).map(([, o]) => o),
      kapa = yeni(1);
    if (w) {
      this.girdi.kol = undefined;
      if (kapa || olaylar.includes("ayar") || olaylar.includes("harita")) w.close();
      return;
    }
    this.girdi.kol = { ...kolOku(p, yaya), korna: !!p.buttons[1]?.pressed };
    olaylar.forEach((o) => this.girdi.olay(o));
    const bx = eksen(p.axes[2]),
      by = eksen(p.axes[3]);
    if (bx || by) this.girdi.bak(-bx * dt * 620, -by * dt * 380);
  }
  /** guc 0..1; kisa araliklarla en cok bir titresim. */
  titret(guc: number, ms = 120) {
    const t = this.p?.vibrationActuator;
    if (!t || guc < 0.05 || (this.sonTitresim > 0 && guc <= this.sonGuc)) return;
    this.sonGuc = guc;
    this.sonTitresim = ms / 1000;
    void t
      .playEffect?.("dual-rumble", {
        duration: ms,
        strongMagnitude: Math.min(1, guc),
        weakMagnitude: Math.min(1, guc * 0.7),
      })
      ?.catch(() => {});
  }
}
