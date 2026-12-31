// Oyuncunun fizik adimi (120 Hz): arac ya da yuruyen, trafik govdeleri ve carpma siddeti.
import * as THREE from "three";
import type { Girdi } from "../fizik/arac";
import { ADIM } from "../fizik/dunya";
import { yayaCarp } from "../yaya/yuruyus";
import type { AracGovdesi, Baglam } from "./baglam";
import type { Denetim } from "./denetim";
import type { EtkiSistemi } from "./etki";

const YAYA_GOVDE: AracGovdesi = [0.5, 1.7, 0.5, 0.9, 0],
  DUR = { x: 0, y: 0, z: 0 };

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
      if (!this.denetim.bekliyor && cevre.hazir(x, z)) yuruyen.adim(g, takip.bakisYonu);
      const o = { konum: yuruyen.konum, yon: yuruyen.yon, hiz: oy.hizi(this.hiz), govde: YAYA_GOVDE, yaya: true };
      trafik?.fizik(o, ADIM);
      return f.adim();
    }
    const h = arac!.hizVektoru(this.hiz),
      govde = arac!.govde;
    // Yolu henuz yuklenmemis arac bekler: bosluga dusmez
    if (!cevre.hazir(x, z)) {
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
