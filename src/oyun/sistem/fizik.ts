// Oyuncunun fizik adimi (120 Hz): arac ya da yuruyen, trafik govdeleri ve carpma siddeti.
import * as THREE from "three";
import type { Girdi } from "../fizik/arac";
import { ADIM } from "../fizik/dunya";
import { yayaCarp } from "../yaya/yuruyus";
import type { AracGovdesi, Baglam } from "./baglam";
import type { Denetim } from "./denetim";
import type { EtkiSistemi } from "./etki";

const YAYA_GOVDE: AracGovdesi = [0.5, 1.7, 0.5, 0.9, 0],
  DURAN: Girdi = { gaz: 0, fren: 0, direksiyon: 0, elFreni: false, kos: false },
  DUR = { x: 0, y: 0, z: 0 };

/** Burnu ya da arkasi yuklenmemis parcanin uzerine cikacak arac bekler: tekeri bosa dusup devrilmesin. */
export function kenardaBekler(
  hazir: (x: number, z: number) => boolean,
  k: { x: number; z: number },
  yon: number,
  boy: number,
  ileriHiz: number,
  g: Girdi,
): boolean {
  if (!hazir(k.x, k.z)) return true;
  const uc = (q: number) => hazir(k.x + Math.sin(yon) * q, k.z + Math.cos(yon) * q),
    y = boy / 2 + 0.6,
    geri = ileriHiz < -0.1 || (ileriHiz < 0.5 && g.fren > 0);
  return geri ? !uc(-y) : !uc(y);
}

export class FizikSistemi {
  private hiz = new THREE.Vector3();
  private oncekiHiz = new THREE.Vector3();
  constructor(
    private b: Baglam,
    private denetim: Denetim,
    private etki: EtkiSistemi,
  ) {}
  adim(g: Girdi) {
    const { oy, park, trafik, f, cevre, takip } = this.b;
    this.denetim.inisAdimi();
    const { arac, yuruyen } = oy,
      { x, z } = oy.konum;
    park.fizik(x, z);
    if (yuruyen) {
      // Oturan oyuncu yurumek isteyince kalkar
      if (this.b.oturma && Math.hypot(g.gaz - g.fren, g.direksiyon) > 0.3) this.b.etkilesim.kalk();
      if (this.b.yolculuk.icinde) this.b.yolculuk.adim();
      else if (!this.denetim.bekliyor && cevre.hazir(x, z)) yuruyen.adim(this.b.oturma ? DURAN : g, takip.bakisYonu);
      const o = { konum: yuruyen.konum, yon: yuruyen.yon, hiz: oy.hizi(this.hiz), govde: YAYA_GOVDE, yaya: true };
      trafik?.fizik(o, ADIM);
      return f.adim();
    }
    const h = arac!.hizVektoru(this.hiz),
      govde = arac!.govde;
    // Yolu henuz yuklenmemis arac bekler: bosluga dusmez
    if (kenardaBekler((X, Z) => cevre.hazir(X, Z), arac!.konum, arac!.yon, arac!.a.govde[2], arac!.ileriHiz, g)) {
      govde.setLinvel(DUR, true);
      govde.setAngvel(DUR, true);
      return;
    }
    if (!cevre.hazir(x + h.x * 1.2, z + h.z * 1.2)) govde.setLinvel({ x: h.x * 0.97, y: h.y, z: h.z * 0.97 }, true);
    const once = h.length();
    this.etki.once(arac!, h);
    // `h` son adimin basindandir; carpma olcusu icin govdenin su anki hizi gerekir
    this.oncekiHiz.copy(govde.linvel() as THREE.Vector3);
    arac!.adim(g, ADIM);
    const { insanlar } = this.b;
    if (insanlar)
      for (const { i, hiz } of yayaCarp(
        arac!,
        insanlar.yuruyus.liste,
        ADIM,
        arac!.konum.y - cevre.arazi.oku(arac!.konum.x, arac!.konum.z),
      )) {
        if (!insanlar.dusur(i, hiz, f)) continue;
        this.b.carpma = Math.max(this.b.carpma, 1.4);
        this.denetim.uyar("Yayaya çarptın! Yavaşla, kalkıyor");
      }
    trafik?.fizik({ konum: arac!.konum, yon: arac!.yon, hiz: h, govde: arac!.a.govde }, ADIM);
    f.adim();
    this.etki.sonra(arac!, this.oncekiHiz, ADIM);
    // Ani hiz kaybi carpmadir
    const s = govde.linvel(),
      kayip = once - Math.hypot(s.x, s.y, s.z);
    if (kayip > 0.55) this.b.carpma = Math.max(this.b.carpma, kayip * 1.6);
  }
}
