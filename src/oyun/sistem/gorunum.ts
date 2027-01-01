// Gunun isigi, farlar ve butun tasitlarin cizim listesi.
import * as THREE from "three";
import { havaUygula } from "../hava";
import { AYARLAR } from "../goruntu/kalite";
import { Yagmur } from "../goruntu/yagmur";
import { ISLAK } from "../goruntu/yansima/islak";
import { aracCizimi } from "../arac/tasit";
import { isikDurumu } from "../zaman";
import type { Baglam } from "./baglam";

export class GorunumSistemi {
  /** L tusuyla secilen far; hava tam kararip acilinca unutulur. */
  private farSecimi?: boolean;
  private yagmur?: Yagmur;
  private basamak = "";
  private goz = new THREE.Vector3();
  private hiz = new THREE.Vector3();
  private ortulu = false;
  constructor(private b: Baglam) {
    b.kapatilacak.push(() => {
      this.yagmur?.kapat();
      ISLAK.suHali.value.set(0, 0, 0, 0);
    });
  }
  farDegis = () => {
    this.farSecimi = !(this.farSecimi ?? this.b.gun.far > 0.4);
  };
  farUnut() {
    this.farSecimi = undefined;
  }
  private get far() {
    return this.farSecimi === undefined ? this.b.gun.far : this.farSecimi ? 1 : 0;
  }
  isikAdimi = (dt: number) => {
    const { b } = this,
      { zaman, gece, k, trafik, oy, saat } = b,
      once = b.gun.far > 0.5;
    zaman.ilerle(dt);
    b.hava.ilerle(dt, zaman.akis);
    const D = (b.gun = havaUygula(isikDurumu(zaman.saat, zaman.gun), b.hava));
    if (once !== D.far > 0.5) this.farUnut();
    b.isik.saat(D);
    this.havaAdimi(dt);
    const a = oy.arac,
      o = a && this.far ? { konum: a.araKonum(saat.oran), donus: a.araDonus(saat.oran), on: a.a.govde[2] / 2 } : undefined;
    gece.guncelle(k.position, D.lamba, D.ev, D.dukkan, [...(o ? [o] : []), ...(trafik?.farlar(k.position) ?? [])], o);
  };
  private havaAdimi(dt: number) {
    const { b } = this,
      { hava, k, isik, oy, secici, gun } = b;
    ISLAK.suHali.value.x = hava.islak;
    ISLAK.suHali.value.y = hava.yagmur;
    ISLAK.suHali.value.w = gun.kapali;
    isik.merkez.copy(oy.konum);
    if (b.trafik) b.trafik.t.hizCarpani = 1 - 0.22 * hava.yagmur - 0.25 * hava.sis;
    if (this.basamak !== secici.basamak) {
      this.basamak = secici.basamak;
      this.yagmur?.kapat();
      this.yagmur = new Yagmur(AYARLAR[secici.basamak].damla);
      b.s.add(this.yagmur.mesh);
    }
    if (dt > 0) this.hiz.copy(k.position).sub(this.goz).divideScalar(dt);
    if (this.hiz.lengthSq() > 60 * 60) this.hiz.set(0, 0, 0);
    this.goz.copy(k.position);
    if (hava.yagmur > 0 && b.sayac % 12 === 0) this.ortulu = b.f.isin(k.position, { x: 0, y: 1, z: 0 }, 14) !== null;
    this.yagmur!.guncelle(dt, k.position, this.hiz, hava.yagmur, this.ortulu, gun.sis, 0.05 * gun.lamba);
  }
  tasitlariCiz = (oran: number) => {
    const { cizer, k, oy, trafik, park, gun, secici, ek } = this.b;
    if (!cizer) return;
    cizer.basla(k);
    if (oy.arac) cizer.ekle(aracCizimi(oy.arac, oy.kimlik, oran, { far: this.far }));
    trafik?.ciz(cizer, gun.far);
    park.ciz(cizer, k.position.x, k.position.z, AYARLAR[secici.basamak].yaricap * 0.75);
    for (const q of ek) cizer.ekle(q);
    cizer.bitir();
  };
}
