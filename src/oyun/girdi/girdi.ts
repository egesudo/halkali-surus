import type { Girdi } from "../fizik/arac";
export type Olay =
  "kamera" | "duzelt" | "bin" | "ses" | "harita" | "ayar" | "defter" | "foto" | "far" | "vitesArti" | "vitesEksi";
const TUS: Record<string, "gaz" | "fren" | "sol" | "sag" | "el" | "kos" | "korna"> = {
  KeyW: "gaz",
  ArrowUp: "gaz",
  KeyS: "fren",
  ArrowDown: "fren",
  KeyA: "sol",
  ArrowLeft: "sol",
  KeyD: "sag",
  ArrowRight: "sag",
  Space: "el",
  ShiftLeft: "kos",
  ShiftRight: "kos",
  KeyH: "korna",
};
const OLAY: Record<string, Olay> = {
  KeyC: "kamera",
  KeyR: "duzelt",
  KeyE: "bin",
  KeyF: "bin",
  KeyM: "ses",
  KeyN: "harita",
  KeyO: "ayar",
  KeyK: "defter",
  KeyP: "foto",
  KeyL: "far",
  KeyX: "vitesArti",
  KeyZ: "vitesEksi",
};
const sikistir = (x: number, a: number) => Math.max(a, Math.min(1, x)),
  BOS: Girdi = { gaz: 0, fren: 0, direksiyon: 0, elFreni: false, kos: false };

/** Klavye, fare ve dokunmayi tek girdiye cevirir. */
export class GirdiOkuyucu {
  olay: (o: Olay) => void = () => {};
  /** Bakisi cevirme, piksel. */ bak: (dx: number, dy: number) => void = () => {};
  private basili = new Set<string>();
  private el: Girdi = { ...BOS };
  private kornaEl = false;
  /** Oyun kolunun son durumu; takili degilse bos. */ kol?: Girdi & { korna?: boolean };
  /** Tus oyuna aitse true doner. */
  tus(kod: string, bas: boolean): boolean {
    if (!(kod in TUS) && !(kod in OLAY)) return false;
    const yeni = bas && !this.basili.has(kod);
    if (bas) this.basili.add(kod);
    else this.basili.delete(kod);
    if (yeni && OLAY[kod]) this.olay(OLAY[kod]);
    return true;
  }
  dokun(g: Partial<Girdi>) {
    Object.assign(this.el, g);
  }
  kornaBas(a: boolean) {
    this.kornaEl = a;
  }
  get korna() {
    return this.kornaEl || !!this.kol?.korna || this.basili.has("KeyH");
  }
  birak() {
    this.basili.clear();
    this.el = { ...BOS };
    this.kornaEl = false;
    this.kol = undefined;
  }
  oku(): Girdi {
    const v = (t: string) => (Object.entries(TUS).some(([k, x]) => x === t && this.basili.has(k)) ? 1 : 0),
      e = this.el,
      k = this.kol ?? BOS;
    return {
      gaz: sikistir(v("gaz") + e.gaz + k.gaz, 0),
      fren: sikistir(v("fren") + e.fren + k.fren, 0),
      direksiyon: sikistir(v("sol") - v("sag") + e.direksiyon + k.direksiyon, -1),
      elFreni: !!v("el") || e.elFreni || k.elFreni,
      kos: !!v("kos") || !!e.kos || !!k.kos,
    };
  }
  /** Pencere olaylarini baglar; donus baglantiyi keser. */
  bagla(tuval?: HTMLElement): () => void {
    const f = (bas: boolean) => (e: KeyboardEvent) => {
        if (!bas && e.code.startsWith("Meta")) this.birak();
        /* Mac, Cmd basiliyken harflerin birakildigini bildirmez */ if (
          bas &&
          (e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]"))
        )
          return;
        if (this.tus(e.code, bas)) e.preventDefault();
      },
      a = f(true),
      b = f(false),
      c = () => this.birak();
    const parmak = new Map<number, [number, number]>(),
      in_ = (e: PointerEvent) => {
        parmak.set(e.pointerId, [e.clientX, e.clientY]);
        tuval?.setPointerCapture(e.pointerId);
      },
      git = (e: PointerEvent) => {
        const p = parmak.get(e.pointerId);
        if (!p) return;
        this.bak(e.clientX - p[0], e.clientY - p[1]);
        parmak.set(e.pointerId, [e.clientX, e.clientY]);
      },
      bit = (e: PointerEvent) => parmak.delete(e.pointerId);
    addEventListener("keydown", a);
    addEventListener("keyup", b);
    addEventListener("blur", c);
    tuval?.addEventListener("pointerdown", in_);
    tuval?.addEventListener("pointermove", git);
    tuval?.addEventListener("pointerup", bit);
    tuval?.addEventListener("pointercancel", bit);
    return () => {
      removeEventListener("keydown", a);
      removeEventListener("keyup", b);
      removeEventListener("blur", c);
      tuval?.removeEventListener("pointerdown", in_);
      tuval?.removeEventListener("pointermove", git);
      tuval?.removeEventListener("pointerup", bit);
      tuval?.removeEventListener("pointercancel", bit);
    };
  }
}
