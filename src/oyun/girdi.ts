import type { Girdi } from "./fizik/arac";
export type Olay = "kamera" | "duzelt";
const TUS: Record<string, "gaz" | "fren" | "sol" | "sag" | "el"> = { KeyW: "gaz", ArrowUp: "gaz", KeyS: "fren", ArrowDown: "fren", KeyA: "sol", ArrowLeft: "sol", KeyD: "sag", ArrowRight: "sag", Space: "el" };
const OLAY: Record<string, Olay> = { KeyC: "kamera", KeyR: "duzelt" };
const sikistir = (x: number, a: number) => Math.max(a, Math.min(1, x));

/** Klavye ve dokunmayi tek girdiye cevirir. */
export class GirdiOkuyucu {
  olay: (o: Olay) => void = () => {}; private basili = new Set<string>(); private el: Girdi = { gaz: 0, fren: 0, direksiyon: 0, elFreni: false };
  /** Tus oyuna aitse true doner. */
  tus(kod: string, bas: boolean): boolean {
    if (!(kod in TUS) && !(kod in OLAY)) return false; const yeni = bas && !this.basili.has(kod); if (bas) this.basili.add(kod); else this.basili.delete(kod); if (yeni && OLAY[kod]) this.olay(OLAY[kod]); return true;
  }
  dokun(g: Partial<Girdi>) { Object.assign(this.el, g); }
  birak() { this.basili.clear(); this.el = { gaz: 0, fren: 0, direksiyon: 0, elFreni: false }; }
  oku(): Girdi {
    const v = (t: string) => (Object.entries(TUS).some(([k, x]) => x === t && this.basili.has(k)) ? 1 : 0), e = this.el;
    return { gaz: sikistir(v("gaz") + e.gaz, 0), fren: sikistir(v("fren") + e.fren, 0), direksiyon: sikistir(v("sol") - v("sag") + e.direksiyon, -1), elFreni: !!v("el") || e.elFreni };
  }
  /** Pencere olaylarini baglar; donus baglantiyi keser. */
  bagla(): () => void {
    const f = (bas: boolean) => (e: KeyboardEvent) => { if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return; if (this.tus(e.code, bas)) e.preventDefault(); }, a = f(true), b = f(false), c = () => this.birak();
    addEventListener("keydown", a); addEventListener("keyup", b); addEventListener("blur", c); return () => { removeEventListener("keydown", a); removeEventListener("keyup", b); removeEventListener("blur", c); };
  }
}
