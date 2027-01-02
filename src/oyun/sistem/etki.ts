// Gozle gorulen etkiler: carpma ezikleri, kivilcim, lastik dumani ve izi, toz, islak yolda serpinti.
import * as THREE from "three";
import type RAPIER from "@dimforge/rapier3d-compat";
import type { Arac } from "../fizik/arac";
import { carpmaYerel, Hasar } from "../arac/hasar";
import { KopanParcalar } from "../arac/kopan";
import { AYARLAR } from "../goruntu/kalite";
import { IZ, LastikIzi } from "../arac/lastik-izi";
import { Parcacik, TUR } from "../goruntu/parcacik";
import { Savrulan } from "../arac/savrulan";
import type { Kimlik } from "../arac/tasit";
import { TASITLAR } from "../arac/tasitlar";
import type { Baglam } from "./baglam";

/** Camurun tekere dolmasi ve asfaltta silinmesi icin gereken yol, m. */
const DOLMA = 7,
  SILINME = 34;
/** Tekerin tasidigi toprak, 0-1: toprakta dolar (yas toprak daha cok yapisir), asfaltta yolla azalir. */
export const camurla = (c: number, yol: number, toprakta: boolean, islak: number) =>
  toprakta ? Math.min(0.55 + 0.45 * islak, Math.max(c, 0) + yol / DOLMA) : c * Math.exp(-yol / SILINME);

const r = (a = 1) => (Math.random() - 0.5) * 2 * a;
interface Darbe {
  p: THREE.Vector3;
  /** Araca gelen toplam hiz degisimi. */ itme: THREE.Vector3;
  guc: number;
  sakin: number;
  oteki?: RAPIER.RigidBody;
}
export class EtkiSistemi {
  readonly parcacik: Parcacik;
  readonly iz = new LastikIzi();
  readonly savrulan: Savrulan;
  readonly kopan: KopanParcalar;
  private darbe?: Darbe;
  private birikim = new Map<string, number>();
  private oran: number;
  private v = new THREE.Vector3();
  private surtunen = 0;
  /** Her tekerin tasidigi toprak. */ readonly camur = [0, 0, 0, 0, 0, 0];
  constructor(private b: Baglam) {
    this.oran = Math.min(1, AYARLAR[b.secici.basamak].damla / 3600);
    this.parcacik = new Parcacik(Math.round(160 + 540 * this.oran));
    this.savrulan = new Savrulan(b.f, b.cevre, (ad) => b.cevre.esya.gorsel(ad), b.cevre.arazi.oku);
    this.kopan = new KopanParcalar(b.f, (ad, parca) => b.cizer?.m.parca(TASITLAR[ad].model, parca)?.kutu, b.cevre.arazi.oku);
    b.kapatilacak.push(b.olaylar.dinle("parcaKoptu", (o) => this.kopan.dogur(o)));
    b.s.add(this.parcacik.mesh, this.iz.mesh, this.savrulan.grup);
    b.kapatilacak.push(() => {
      this.parcacik.kapat();
      this.iz.kapat();
      this.savrulan.kapat();
    });
  }
  /** Fizik adimindan once. */
  once(arac: Arac, hiz: THREE.Vector3) {
    for (const e of this.savrulan.vur(arac.konum, arac.yon, arac.a.govde, hiz)) {
      this.b.olaylar.yay("carpma", { guc: Math.min(6, 1.5 + hiz.length() * 0.25) });
      if (e.ad !== "kasa") continue;
      const y = arac.konum.y;
      for (let i = 0; i < 26 * this.oran + 6; i++)
        this.parcacik.at(
          TUR.meyve,
          e.x + r(0.7),
          y + 0.8,
          e.z + r(0.3),
          hiz.x * 0.6 + r(2),
          2 + Math.random() * 2.5,
          hiz.z * 0.6 + r(2),
          2.6,
          0.045,
          1,
          y + 0.04,
        );
    }
  }
  /** Fizik adimindan sonra: hiz degisimi carpmaysa birikir, carpma bitince kaportaya islenir. */
  sonra(arac: Arac, once: THREE.Vector3, dt: number) {
    const s = arac.govde.linvel(),
      dv = this.v.set(s.x - once.x, 0, s.z - once.z),
      kayip = dv.length(),
      hizli = Math.hypot(s.x, s.z) > 3 && this.b.sayac % 3 === 0;
    if (kayip > 0.3 || hizli) {
      const t = this.b.f.temaslar(arac.carpici).filter((q) => Math.abs(q.n.y) < 0.75);
      this.surtunen = t.length ? 0.12 : this.surtunen;
      if (t.length && kayip > 0.3) {
        const p = new THREE.Vector3();
        let w = 0;
        for (const q of t) {
          const g = q.guc + 1e-3;
          p.addScaledVector(q.p, g);
          w += g;
        }
        p.divideScalar(w);
        const d = (this.darbe ??= { p, itme: new THREE.Vector3(), guc: 0, sakin: 0 });
        d.p.lerp(p, kayip / (kayip + d.guc));
        d.itme.add(dv);
        d.guc = d.itme.length();
        d.sakin = 0;
        d.oteki ??= t.find((q) => q.oteki?.isDynamic())?.oteki;
      }
      if (t.length && hizli) this.kivilcim(t[0].p, s, 2, 0.5);
    }
    this.surtunen = Math.max(0, this.surtunen - dt);
    if (this.darbe && (this.darbe.sakin += dt) > 0.06) this.isle(arac, this.darbe);
  }
  private kivilcim(p: THREE.Vector3, h: { x: number; y: number; z: number }, n: number, guc: number) {
    for (let i = 0; i < n * (0.4 + 0.6 * this.oran); i++)
      this.parcacik.at(
        TUR.kivilcim,
        p.x,
        p.y,
        p.z,
        h.x * 0.5 + r(3.4 * guc + 1),
        1 + Math.random() * 4 * guc,
        h.z * 0.5 + r(3.4 * guc + 1),
        0.25 + Math.random() * 0.4,
        0.011,
        1,
        this.b.oy.konum.y,
      );
  }
  /** Darbeyi bir aracin kaportasina isler; kopan parcalari duyurur. */
  private ez(
    d: Darbe,
    itme: THREE.Vector3,
    guc: number,
    k: Omit<Kimlik, "hasar"> & { hasar: Hasar },
    konum: THREE.Vector3,
    donus: THREE.Quaternion,
    hiz: THREE.Vector3,
  ) {
    const T = TASITLAR[k.ad],
      [yerel, yon] = carpmaYerel(konum, donus, d.p, itme, T.olcu);
    for (const parca of k.hasar.ekle(yerel, yon, guc, T))
      this.b.olaylar.yay("parcaKoptu", {
        parca,
        tasit: { ad: k.ad, renk: k.renk, no: k.no, hasar: k.hasar.kopya() },
        konum: konum.clone(),
        donus: donus.clone(),
        hiz: hiz.clone(),
      });
  }
  private isle(arac: Arac, d: Darbe) {
    this.darbe = undefined;
    const { oy, park, trafik } = this.b,
      T = TASITLAR[oy.kimlik.ad];
    const hasar = (oy.kimlik.hasar ??= new Hasar());
    arac.bozuk = hasar.tekerler;
    // Kopan parca, carpmadan onceki hizin cogunu korur
    const firla = arac.hizVektoru(new THREE.Vector3()).addScaledVector(d.itme, -0.6);
    this.ez(d, d.itme, d.guc, { ...oy.kimlik, hasar }, arac.konum, arac.donus, firla);
    const q = d.oteki && (park.govdeden(d.oteki.handle) ?? trafik?.govdeden(d.oteki.handle));
    if (q) {
      const guc = Math.min(14, (d.guc * T.ayar.kutle) / TASITLAR[q.ad].ayar.kutle),
        hasar = (q.cizim.hasar ??= new Hasar());
      this.ez(
        d,
        d.itme.clone().negate(),
        guc,
        { ad: q.ad, renk: q.cizim.renk, no: q.cizim.no, hasar },
        q.p,
        q.q,
        d.itme.clone().multiplyScalar(-0.3),
      );
    }
    if (d.guc < 1.6) return;
    const y = arac.konum.y,
      h = arac.hizVektoru(new THREE.Vector3());
    this.kivilcim(d.p, h, Math.min(46, d.guc * 5), Math.min(1, d.guc / 8));
    for (let i = 0; i < Math.min(26, d.guc * 2.4) * this.oran; i++)
      this.parcacik.at(
        i % 3 ? TUR.kirinti : TUR.cam,
        d.p.x + r(0.3),
        d.p.y + r(0.15),
        d.p.z + r(0.3),
        h.x * 0.4 + r(2.6),
        1 + Math.random() * 3,
        h.z * 0.4 + r(2.6),
        1.6 + Math.random(),
        0.018 + Math.random() * 0.025,
        1,
        y,
      );
  }
  /** Saniyede `hiz` parcacik; kareler arasi kesir birikir. */
  private kac(ad: string, hiz: number, dt: number) {
    const t = (this.birikim.get(ad) ?? 0) + hiz * dt * (0.35 + 0.65 * this.oran),
      n = Math.floor(t);
    this.birikim.set(ad, t - n);
    return Math.min(4, n);
  }
  get surtme() {
    return this.surtunen > 0;
  }
  guncelle(dt: number) {
    const { oy, hava, gun, trafik, k, ezik } = this.b,
      { arac } = oy,
      P = this.parcacik;
    this.savrulan.ciz(oy.konum);
    this.kopan.guncelle(dt);
    if (arac && dt > 0) {
      const h = arac.hizVektoru(this.v),
        v = Math.hypot(h.x, h.z),
        yon = new THREE.Vector3(h.x, 0, h.z).normalize();
      arac.tekerler.forEach((t, i) => {
        const yer = t.yer,
          kay = t.temas && v > 1.5 ? Math.max(0, t.kayma - 1.25) : 0,
          sert = t.tutus > 0.62,
          kuru = 1 - hava.islak;
        const g = Math.min(1, kay * 0.55);
        const yanik = sert && v > 1.5 ? g * (0.2 + 0.6 * kuru) : 0,
          // Kar altinda ne toprak tasinir ne ezik gorunur: orada kar izi vardir
          acik = t.temas && v > 0.4 ? 1 - Math.min(1, hava.ortu * 3) : 0;
        if (acik) this.camur[i] = camurla(this.camur[i], v * dt, !sert, hava.islak);
        if (yanik > 0.05 || !acik) this.iz.cek(i, yer, yon, 0.17, yanik);
        else if (sert) this.iz.cek(i, yer, yon, 0.17, this.camur[i] * 0.72, IZ.camur);
        else this.iz.cek(i, yer, yon, 0.18, 0.5, IZ.ezik);
        for (let n = sert && kuru > 0.5 && g > 0.15 ? this.kac(`d${i}`, 46 * g, dt) : 0; n > 0; n--)
          P.at(
            TUR.duman,
            yer.x,
            yer.y + 0.08,
            yer.z,
            h.x * 0.25 + r(0.7),
            0.5 + Math.random() * 0.6,
            h.z * 0.25 + r(0.7),
            0.9 + Math.random() * 0.8,
            0.26,
            0.2 * g,
          );
        if (!t.temas || v < 4) return;
        if (hava.ortu > 0.3) {
          // Tekerin savurdugu kar
          for (let n = this.kac(`k${i}`, Math.min(22, v * 1.5) * hava.ortu * (1 - 0.7 * ezik.oku(yer.x, yer.z)), dt); n > 0; n--)
            P.at(
              TUR.su,
              yer.x + r(0.08),
              yer.y + 0.06,
              yer.z + r(0.08),
              h.x * 0.35 + r(0.7),
              0.6 + Math.random() * v * 0.08,
              h.z * 0.35 + r(0.7),
              0.5 + Math.random() * 0.5,
              0.14,
              0.3,
            );
          return;
        }
        for (let n = !sert ? this.kac(`t${i}`, Math.min(26, v * 1.6) * (0.3 + kuru), dt) : 0; n > 0; n--)
          P.at(
            TUR.toz,
            yer.x,
            yer.y + 0.06,
            yer.z,
            h.x * 0.3 + r(0.8),
            0.6 + Math.random() * 0.8,
            h.z * 0.3 + r(0.8),
            0.8 + Math.random() * 0.7,
            0.24,
            0.26,
          );
        this.serpinti(`s${i}`, yer.x, yer.y, yer.z, h.x, h.z, v, dt, hava.islak);
      });
    } else if (!arac) {
      this.darbe = undefined;
      this.camur.fill(0);
      for (let i = 0; i < 4; i++) this.iz.cek(i, oy.konum, oy.konum, 0, 0);
    }
    if (hava.islak > 0.3 && trafik && dt > 0)
      for (const a of trafik.t.liste) {
        if (a.v < 5) continue;
        const q = trafik.t.kutu(a);
        if (Math.hypot(q.x - k.position.x, q.z - k.position.z) > 45) continue;
        const s = Math.sin(q.yon),
          c = Math.cos(q.yon),
          yer = this.b.cevre.katta(q.x, q.z, q.y);
        for (const w of [1, -1])
          this.serpinti(
            `q${a.id}${w}`,
            q.x - s * a.boy * 0.42 + c * w * a.en * 0.4,
            yer,
            q.z - c * a.boy * 0.42 - s * w * a.en * 0.4,
            s * a.v,
            c * a.v,
            a.v,
            dt,
            hava.islak,
          );
      }
    P.guncelle(dt, gun.sis, 0.03 * gun.lamba);
  }
  private serpinti(ad: string, x: number, y: number, z: number, hx: number, hz: number, v: number, dt: number, islak: number) {
    if (islak < 0.3 || v < 5) return;
    for (let n = this.kac(ad, Math.min(34, v * 1.9) * islak, dt); n > 0; n--)
      this.parcacik.at(
        TUR.su,
        x + r(0.08),
        y + 0.1,
        z + r(0.08),
        hx * 0.45 + r(0.6),
        0.7 + Math.random() * v * 0.09,
        hz * 0.45 + r(0.6),
        0.45 + Math.random() * 0.4,
        0.17,
        0.13 + Math.min(0.12, v * 0.006),
      );
  }
}
