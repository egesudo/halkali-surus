// Gunun isigi, farlar ve butun tasitlarin cizim listesi.
import * as THREE from "three";
import { havaUygula } from "../hava";
import { AYARLAR } from "../goruntu/kalite";
import { Yagmur } from "../goruntu/yagmur";
import { ISLAK } from "../goruntu/yansima/islak";
import type { KopanParcalar } from "../arac/kopan";
import { aracCizimi } from "../arac/tasit";
import { odaYeri } from "../dunya/ic-mekan";
import { GECE } from "../goruntu/gece";
import { IC_ISIK, OT_MEVSIM } from "../dunya/malzeme";
import { icIsigi, isikDurumu } from "../zaman";
import type { Baglam } from "./baglam";
import type { SurucuSistemi } from "./surucu";

export class GorunumSistemi {
  /** L tusuyla secilen far; hava tam kararip acilinca unutulur. */
  private farSecimi?: boolean;
  private yagmur?: Yagmur;
  private kar?: Yagmur;
  private basamak = "";
  private goz = new THREE.Vector3();
  private hiz = new THREE.Vector3();
  private ortulu = false;
  private oda = false;
  constructor(
    private b: Baglam,
    private kopan?: KopanParcalar,
    private surucu?: SurucuSistemi,
  ) {
    b.kapatilacak.push(() => {
      this.yagmur?.kapat();
      this.kar?.kapat();
      ISLAK.suHali.value.set(0, 0, 0, 0);
      ISLAK.karHali.value.set(0, 0, 0, 0);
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
    b.hava.ilerle(dt, zaman.akis, b.gun.gunes.y);
    const D = (b.gun = havaUygula(isikDurumu(zaman.saat, zaman.gun, b.mevsim.boylam), b.hava));
    if (once !== D.far > 0.5) this.farUnut();
    b.isik.saat(D);
    const ic = icIsigi(D);
    IC_ISIK.icGuc.value.set(...ic);
    this.icYeri();
    GECE.icYon.value.w = this.oda ? ic[0] + ic[1] * 0.12 : 0;
    this.havaAdimi(dt);
    const a = oy.arac,
      o = a && this.far ? { konum: a.araKonum(saat.oran), donus: a.araDonus(saat.oran), on: a.a.govde[2] / 2 } : undefined;
    gece.guncelle(k.position, D.lamba, D.ev, D.dukkan, [...(o ? [o] : []), ...(trafik?.farlar(k.position) ?? [])], o);
  };
  /** Girilen dukkanin icindeki insan ve esya, sokagin degil dukkanin isigini alir. */
  private icYeri() {
    const { position: K } = this.b.k,
      q = this.b.cevre.odalar(K.x, K.z, 30)[0];
    this.oda = !!q;
    if (!q) return;
    const { p, oda } = q,
      W = oda.x1 - oda.x0,
      c = p.cepheler[oda.cephe],
      m = odaYeri(p, oda, W / 2, oda.D / 2);
    GECE.icYer.value.set(m[0], m[1], c.u[0], c.u[1]);
    GECE.icYon.value.set(W / 2, oda.D / 2, p.kot0 + oda.y0, GECE.icYon.value.w);
  }
  private havaAdimi(dt: number) {
    const { b } = this,
      { hava, k, isik, oy, secici, gun } = b;
    ISLAK.suHali.value.x = hava.islak;
    ISLAK.suHali.value.y = hava.yagmur;
    ISLAK.suHali.value.w = gun.kapali;
    ISLAK.karHali.value.set(hava.ortu, hava.buz, 0, 0);
    OT_MEVSIM.value.w = hava.ortu;
    isik.merkez.copy(oy.konum);
    if (b.trafik) b.trafik.t.hizCarpani = 1 - 0.22 * hava.yagmur - 0.25 * hava.sis - 0.3 * hava.ortu - 0.12 * hava.buz;
    if (this.basamak !== secici.basamak) {
      this.basamak = secici.basamak;
      this.yagmur?.kapat();
      this.kar?.kapat();
      const n = AYARLAR[secici.basamak].damla;
      this.yagmur = new Yagmur(n);
      this.kar = new Yagmur(Math.round(n * 1.4), true);
      b.s.add(this.yagmur.mesh, this.kar.mesh);
    }
    if (dt > 0) this.hiz.copy(k.position).sub(this.goz).divideScalar(dt);
    if (this.hiz.lengthSq() > 60 * 60) this.hiz.set(0, 0, 0);
    this.goz.copy(k.position);
    if (hava.yagmur + hava.kar > 0 && b.sayac % 12 === 0) this.ortulu = b.f.isin(k.position, { x: 0, y: 1, z: 0 }, 14) !== null;
    this.yagmur!.guncelle(dt, k.position, this.hiz, hava.yagmur, this.ortulu, gun.sis, 0.05 * gun.lamba);
    this.kar!.guncelle(dt, k.position, this.hiz, hava.kar, this.ortulu, gun.sis, 0.05 * gun.lamba);
  }
  tasitlariCiz = (oran: number) => {
    const { cizer, k, oy, trafik, park, gun, secici, ek } = this.b;
    if (!cizer) return;
    cizer.basla(k);
    if (oy.arac) cizer.ekle(aracCizimi(oy.arac, oy.kimlik, oran, { far: this.far, kokpit: this.surucu?.oturuyor }));
    trafik?.ciz(cizer, gun.far);
    park.ciz(cizer, k.position.x, k.position.z, AYARLAR[secici.basamak].yaricap * 0.75);
    for (const q of ek) cizer.ekle(q);
    const simit = this.surucu?.direksiyon();
    if (simit) cizer.parca({ ...oy.kimlik, parca: "direksiyon" }, simit);
    this.kopan?.ciz((t, M) => cizer.parca(t, M));
    cizer.bitir();
  };
}
