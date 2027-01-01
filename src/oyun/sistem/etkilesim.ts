// Yayanin E ile yaptiklari: oturur, cay icer, simit ya da pogaca alir. Duvar ardindaki ve arkada kalan yer secilmez.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { cayBardagi } from "../dunya/ic-esya";
import { boya, S } from "../dunya/nesne";
import type { EtkiYeri } from "../dunya/cevre";
import { durusKur, OTURMA, type Durus } from "../yaya/poz";
import { kolDurusu } from "../yaya/semsiye";
import type { Baglam } from "./baglam";

export type Ikram = "cay" | "simit" | "pogaca" | "su" | "ayran";
const MENZIL = 1.3,
  /** Yiyecek bu surede biter, sn. */ SURE = 75,
  /** Dukkana gore tezgahtan alinan ve yerinde sunulan. */
  TEZGAH: Record<string, [Ikram, string, string]> = {
    pastane: ["pogaca", "Poğaça al", "Afiyet olsun, sıcak poğaça"],
    cay: ["cay", "Çay al", "Tavşan kanı, afiyet olsun"],
    bakkal: ["su", "Su al", "Soğuk su, güle güle iç"],
    lokanta: ["ayran", "Ayran al", "Köpüklü ayran, afiyet olsun"],
  };
/** Ekrandaki oneri yazisi. */
export function etiket(y: EtkiYeri): string {
  if (y.tur === "simit") return "Simit al";
  if (y.tur === "tezgah") return TEZGAH[y.oda ?? ""]?.[1] ?? "Selam ver";
  if (y.tur === "koltuk") return "Berber koltuğuna otur";
  return y.oda && y.oda !== "berber" ? "Otur, çay iç" : "Otur";
}
/** Oyuncunun onundeki en yakin yer. yon: yuruyenin baktigi yon. */
export function yerSec(l: EtkiYeri[], k: { x: number; y: number; z: number }, yon: number): EtkiYeri | undefined {
  let en = Infinity,
    s: EtkiYeri | undefined;
  for (const y of l) {
    const dx = y.x - k.x,
      dz = y.z - k.z,
      u = Math.hypot(dx, dz);
    if (u > (y.tur === "simit" ? 1.9 : MENZIL) || Math.abs(y.y - k.y) > 0.9) continue;
    // Arkada kalan yer geri plana duser
    const p = u + (u > 0.3 ? 0.45 * (1 - (dx * Math.sin(yon) + dz * Math.cos(yon)) / u) : 0);
    if (p < en) [en, s] = [p, y];
  }
  return s;
}

const GEO: Record<Ikram, () => THREE.BufferGeometry[]> = {
  cay: () => cayBardagi(0, -0.035, 0),
  simit: () => [boya(new THREE.TorusGeometry(0.062, 0.017, 8, 20), 0xa8642a)],
  pogaca: () => [boya(new THREE.SphereGeometry(0.045, 12, 8).scale(1, 0.6, 1), 0xc98b45)],
  su: () => [
    S(0.03, 0.03, 0.15, 0, -0.05, 0, 0xbfdcea, 12),
    S(0.014, 0.028, 0.035, 0, 0.1, 0, 0xbfdcea, 12),
    S(0.016, 0.016, 0.018, 0, 0.135, 0, 0x2f6fb0, 12),
  ],
  ayran: () => [S(0.037, 0.03, 0.1, 0, -0.04, 0, 0xf4f4f0, 14), S(0.039, 0.039, 0.006, 0, 0.06, 0, 0x2a6cb5, 14)],
};

export class Etkilesim {
  /** Simdi E'nin calisacagi yer. */ yakin?: EtkiYeri;
  private durus = new Map<string, Durus>();
  private elde?: { ad: Ikram; mesh: THREE.Mesh; sure: number };
  private mt?: THREE.Material;
  private sira = 0;
  constructor(private b: Baglam) {
    b.kapatilacak.push(() => {
      this.birak();
      this.mt?.dispose();
    });
  }
  get oturan() {
    return !!this.b.oturma;
  }
  oneri(): string | undefined {
    if (this.b.oturma) return "Kalk";
    return this.yakin && etiket(this.yakin);
  }
  /** E: is yapildiysa yazisi, yapilacak is yoksa undefined. */
  kullan(): string | undefined {
    const { b } = this;
    if (b.oturma) return (this.kalk(), "");
    const y = this.yakin;
    if (!y || !b.oy.yuruyen) return;
    if (y.tur === "simit") return (this.al("simit"), "Çıtır simit, afiyet olsun");
    if (y.tur === "tezgah") {
      const t = TEZGAH[y.oda ?? ""];
      if (!t) return "Kolay gelsin";
      return (this.al(t[0]), t[2]);
    }
    b.oturma = { x: y.x, y: y.y + (y.yuk ?? OTURMA) - OTURMA, z: y.z, yon: y.yon };
    if (y.oda && y.oda !== "berber") {
      this.al("cay");
      return "Çayın geldi, afiyet olsun";
    }
    if (y.tur === "koltuk" || !y.oda) b.defter.an(y.oda ? "berber" : "bank");
    return y.tur === "koltuk" ? "Sıhhatler olsun" : "";
  }
  kalk() {
    const { oturma: o, oy } = this.b;
    if (!o) return;
    this.b.oturma = undefined;
    if (oy.yuruyen) oy.yuruyen.yon = o.yon;
    if (this.elde?.ad === "cay") this.birakEl();
  }
  /** Tasita binince ya da isinlaninca: elindeki kalmaz. */
  birak() {
    this.b.yolculuk?.birak();
    this.birakEl();
  }
  /** Gecen minibuse el kaldirir. */
  elKaldir() {
    this.birakEl();
    this.el = 3.2;
  }
  private el = 0;
  private birakEl() {
    this.b.oturma = undefined;
    this.elde?.mesh.removeFromParent();
    this.elde?.mesh.geometry.dispose();
    this.elde = undefined;
  }
  private al(ad: Ikram) {
    this.b.defter.an(ad);
    const o = this.b.oturma;
    this.birakEl();
    this.b.oturma = o;
    const g = mergeGeometries(
        GEO[ad]()
          .map((q) => (q.index ? q.toNonIndexed() : q))
          .map(sade),
      )!,
      mesh = new THREE.Mesh(g, (this.mt ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })));
    mesh.name = "ikram";
    mesh.castShadow = true;
    this.elde = { ad, mesh, sure: SURE };
  }
  private poz(ad: "otur" | "cay" | "kol" | "el"): Durus {
    const v = this.durus.get(ad);
    if (v) return v;
    const m = this.b.kisi!.model,
      d = ad === "kol" ? { ...kolDurusu(m), y: 0 } : durusKur(m, ad);
    this.durus.set(ad, d);
    return d;
  }
  guncelle(dt: number) {
    const { b } = this,
      { oy, kisi } = b,
      w = oy.yuruyen;
    this.el -= dt;
    if (!w || b.yolculuk.icinde) {
      if (b.oturma || this.elde) this.birakEl();
      this.yakin = undefined;
    } else if (!b.oturma && this.sira++ % 6 === 0)
      this.yakin = yerSec(
        b.cevre.etkiYerleri(w.konum.x, w.konum.z, 2.2).filter(
          // Yayanin oturdugu yere oturulmaz
          (q) =>
            q.tur === "tezgah" ||
            q.tur === "simit" ||
            !b.insanlar?.yuruyus.liste.some((y) => Math.hypot(y.x - q.x, y.z - q.z) < 0.45),
        ),
        w.konum,
        w.yon,
      );
    if (this.elde && (this.elde.sure -= dt) <= 0) this.birakYalniz();
    if (!kisi) return;
    const { oturma: o } = b,
      e = this.elde,
      d = o ? this.poz(e ? "cay" : "otur") : e ? this.poz("kol") : this.el > 0 ? this.poz("el") : undefined;
    kisi.tut = d?.q;
    if (o) {
      kisi.grup.position.set(o.x, o.y + d!.y, o.z);
      kisi.grup.rotation.y = o.yon;
    }
    if (e && d) {
      if (e.mesh.parent !== kisi.grup) kisi.grup.add(e.mesh);
      e.mesh.position.copy(d.el);
    }
  }
  private birakYalniz() {
    const o = this.b.oturma;
    this.birakEl();
    this.b.oturma = o;
  }
}
/** Birlestirme icin yalniz yer, normal ve renk kalir. */
function sade(g: THREE.BufferGeometry) {
  for (const ad of Object.keys(g.attributes)) if (!["position", "normal", "color"].includes(ad)) g.deleteAttribute(ad);
  return g;
}
