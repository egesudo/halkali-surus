// Gunun isigi, farlar ve butun tasitlarin cizim listesi.
import { AYARLAR } from "../kalite";
import { aracCizimi } from "../tasit";
import { isikDurumu } from "../zaman";
import type { Baglam } from "./baglam";

export class GorunumSistemi {
  /** L tusuyla secilen far; hava tam kararip acilinca unutulur. */
  private farSecimi?: boolean;
  constructor(private b: Baglam) {}
  farDegis = () => {
    this.farSecimi = !(this.farSecimi ?? this.b.gun.lamba > 0.4);
  };
  farUnut() {
    this.farSecimi = undefined;
  }
  private get far() {
    return this.farSecimi === undefined ? this.b.gun.lamba : this.farSecimi ? 1 : 0;
  }
  isikAdimi = (dt: number) => {
    const { b } = this,
      { zaman, gece, k, trafik, oy, saat } = b,
      once = b.gun.lamba > 0.5;
    zaman.ilerle(dt);
    const D = (b.gun = isikDurumu(zaman.saat));
    if (once !== D.lamba > 0.5) this.farUnut();
    b.isik.saat(D);
    const a = oy.arac,
      o = a && this.far ? { konum: a.araKonum(saat.oran), donus: a.araDonus(saat.oran), on: a.a.govde[2] / 2 } : undefined;
    gece.guncelle(k.position, D.lamba, D.ev, D.dukkan, [...(o ? [o] : []), ...(trafik?.farlar(k.position) ?? [])], o);
  };
  tasitlariCiz = (oran: number) => {
    const { cizer, k, oy, trafik, park, gun, secici, ek } = this.b;
    if (!cizer) return;
    cizer.basla(k);
    if (oy.arac) cizer.ekle(aracCizimi(oy.arac, oy.kimlik, oran, { far: this.far }));
    trafik?.ciz(cizer, gun.lamba);
    park.ciz(cizer, k.position.x, k.position.z, AYARLAR[secici.basamak].yaricap * 0.75);
    for (const q of ek) cizer.ekle(q);
    cizer.bitir();
  };
}
