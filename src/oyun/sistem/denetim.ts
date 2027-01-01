// Oyuncunun istekleri: inme, binme, yola donme, haritadan gitme, kamera ve pencereler.
import * as THREE from "three";
import { YAYA_KAMERA, type Hedef } from "../kamera";
import { TASITLAR } from "../arac/tasitlar";
import { seritBul, yanYer, type SeritNoktasi } from "../yer";
import type { Olay } from "../girdi/girdi";
import type { Baglam } from "./baglam";

const UST = new THREE.Vector3(0, 1, 0),
  UYARI_SURESI = 2200;

export class Denetim {
  private dik = new THREE.Quaternion();
  private koltuk = new THREE.Vector3();
  private uyariBitis = 0;
  private sonOneri?: string;
  /** Isinlanan oyuncu, parca gelene kadar bu seritte bekler. */
  private inis?: SeritNoktasi;
  private otur = 0;
  /** Serit yerine tam bir yere inilecekse. */ private inisYeri?: () => void;
  constructor(
    private b: Baglam,
    private farDegis: () => void,
  ) {
    b.girdi.bak = (x, y) => b.takip.bak(x, y);
    b.girdi.olay = (o) => this.olay(o);
    b.takip.sifirla(this.hedef());
  }
  get bekliyor() {
    return !!this.inis;
  }
  /** Kisa sureli uyari yazisi. */
  uyar(uyari: string) {
    this.uyariBitis = performance.now() + UYARI_SURESI;
    this.b.bildir({ uyari });
  }
  private olay(o: Olay) {
    const { takip, ses, girdi, bildir } = this.b;
    if (o === "kamera") takip.degistir();
    else if (o === "duzelt") this.yolaDon();
    else if (o === "bin") {
      const s = this.eylem();
      if (s) this.uyar(s);
      if (s !== undefined) this.b.bildir({ oneri: (this.sonOneri = this.oneri()) });
      else this.degis();
    } else if (o === "far") this.farDegis();
    else if (o === "vitesArti") this.b.oy.arac?.motor.vitesDegis(1);
    else if (o === "vitesEksi") this.b.oy.arac?.motor.vitesDegis(-1);
    else if (o === "ses") {
      ses.sus(!ses.sessiz);
      bildir({ sessiz: ses.sessiz });
    } else if (o === "foto") this.b.fotoIste = true;
    else if (o !== "harita" || this.b.harita) {
      girdi.birak();
      bildir({ pencere: o });
    }
  }
  /** E'nin isi: once elin altindaki, sonra acik kapi, sonra bos tasit, en son el kaldirma. */
  private eylem(): string | undefined {
    const { etkilesim, yolculuk, oy } = this.b;
    if (yolculuk.icinde) return yolculuk.kullan();
    const s = etkilesim.kullan();
    if (s !== undefined || (!yolculuk.kapida && oy.oneri())) return s;
    return yolculuk.kullan();
  }
  /** Kameranin izledigi yer; iki fizik adimi arasinda. */
  hedef(): Hedef {
    const { arac, yuruyen } = this.b.oy,
      o = this.b.saat.oran;
    if (arac) return { konum: arac.araKonum(o), donus: arac.araDonus(o), hiz: arac.ileriHiz };
    const yolcu = this.b.yolculuk.hedef();
    if (yolcu) return yolcu;
    const y = yuruyen!,
      t = this.b.oturma;
    if (t)
      return { konum: this.koltuk.set(t.x, t.y - 0.38, t.z), donus: this.dik.setFromAxisAngle(UST, t.yon), hiz: 0, yaya: true };
    return { konum: y.araKonum(o), donus: this.dik.setFromAxisAngle(UST, y.yon), hiz: y.gercek, yaya: true };
  }
  /** Seride, seridin kendi katinda oturtur; yaya yanindaki bos yere iner. */
  private seride(q: SeritNoktasi) {
    this.b.etkilesim.birak();
    const { oy, cevre, takip } = this.b;
    if (oy.arac) oy.arac.yerlestir(new THREE.Vector3(q.x, cevre.katta(q.x, q.z, q.y), q.z), q.yon);
    else {
      const y = yanYer({ ...q, y: cevre.katta(q.x, q.z, q.y) }, cevre.yukseklik, (x, z, kot) => oy.bosMu(x, z, kot));
      oy.yuruyen!.yerlestir(new THREE.Vector3(y.x, y.y + 0.05, y.z));
    }
    takip.sifirla(this.hedef());
  }
  yolaDon() {
    this.b.etkilesim.birak();
    if (this.b.oy.arac) this.b.oy.kimlik.hasar?.onar();
    const { oy, cevre, serit, takip } = this.b,
      { x, z } = oy.konum,
      y = oy.konum.y - cevre.arazi.oku(x, z);
    // Koprude ya da kopru altindayken kendi katindaki seride doner
    if (y > 1.2 || cevre.yukseklik(x, z, Infinity) - oy.konum.y > 3) {
      const q = seritBul(serit, x, z, { y: Math.abs(y) < 1.2 ? 0 : y, yon: oy.yon });
      if (q && Math.hypot(q.x - x, q.z - z) < 60) return this.seride(q);
    }
    const q = cevre.seritYeri(x, z, oy.yon),
      p = new THREE.Vector3(q.x, cevre.yukseklik(q.x, q.z), q.z);
    if (oy.arac) oy.arac.yerlestir(p, q.yon);
    else oy.yuruyen!.yerlestir(p.setY(p.y + 0.1));
    takip.sifirla(this.hedef());
  }
  private degis() {
    const { oy, ses, takip, bildir } = this.b,
      uyari = oy.degis();
    if (uyari) return this.uyar(uyari);
    this.b.etkilesim.birak();
    ses.kapi();
    const T = oy.arac && TASITLAR[oy.kimlik.ad];
    takip.ayarla(T ? T.kamera : YAYA_KAMERA, T?.olcu);
    if (oy.arac) takip.sifirla(this.hedef());
    bildir({ mod: oy.arac ? "arac" : "yaya", uyari: undefined, oneri: this.oneri() });
  }
  /** Haritada secilen yer: once seride konur, parca gelince yola oturtulur. */
  git(x: number, z: number) {
    const { oy, cevre, serit, takip, trafik } = this.b,
      T = trafik?.t;
    const bos = (X: number, Z: number) =>
      !T?.liste.some((a) => {
        const K = T.kutu(a);
        return Math.hypot(K.x - X, K.z - Z) < 9;
      });
    const q = seritBul(serit, x, z, { bos });
    if (!q) return;
    this.b.etkilesim.birak();
    const p = new THREE.Vector3(q.x, cevre.katta(q.x, q.z, q.y) + 0.05, q.z);
    if (oy.arac) oy.arac.yerlestir(p, q.yon);
    else oy.yuruyen!.yerlestir(p);
    this.inis = q;
    this.inisYeri = undefined;
    this.otur = 0;
    takip.sifirla(this.hedef());
  }
  /** Oyuncunun yerini saklar; donen islev onu tam ayni yere geri koyar, parca gelene kadar orada bekletir. */
  yeriSakla(): () => void {
    const { oy } = this.b,
      { x, y, z } = oy.konum,
      yon = oy.yon,
      koy = () => {
        const p = new THREE.Vector3(x, y, z);
        if (oy.arac) oy.arac.yerlestir(p, yon);
        else oy.yuruyen!.yerlestir(p);
        this.b.takip.sifirla(this.hedef());
      };
    return () => {
      koy();
      this.inis = { x, z, y: 0, yon } as SeritNoktasi;
      this.otur = 0;
      this.inisYeri = koy;
    };
  }
  /** Fizik adiminda: altindaki parca geldiyse isinlanan oyuncuyu yola oturtur. */
  inisAdimi() {
    const { x, z } = this.b.oy.konum;
    if (!this.inis || !this.b.cevre.hazir(x, z) || ++this.otur <= 2) return;
    const q = this.inis,
      koy = this.inisYeri;
    this.inis = this.inisYeri = undefined;
    if (koy) koy();
    else this.seride(q);
  }
  /** E'nin simdi yapacagi is. */
  private oneri() {
    const { etkilesim, yolculuk, oy } = this.b;
    if (yolculuk.icinde) return yolculuk.oneri();
    return etkilesim.oneri() ?? (yolculuk.kapida ? yolculuk.oneri() : undefined) ?? oy.oneri() ?? yolculuk.oneri();
  }
  /** Oneri ve uyari yazilari. */
  yazilar(t: number) {
    const { bildir } = this.b,
      q = this.oneri();
    if (q !== this.sonOneri) bildir({ oneri: (this.sonOneri = q) });
    if (this.uyariBitis && t > this.uyariBitis) {
      this.uyariBitis = 0;
      bildir({ uyari: undefined });
    }
  }
}
