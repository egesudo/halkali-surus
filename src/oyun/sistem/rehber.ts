// Yol tarifi ve yer tanima: secilen yere rota, yoldaki oklar, siradaki donus; oyuncunun onundeki yerin adi.
import * as THREE from "three";
import { DIZIN_TUR, kamuTur, type DizinKaydi } from "../../ortak/dizin";
import { rotaBul, RotaIzi, tarif, yayaAgi, type Rota } from "../rota";
import type { TrafikAgi } from "../trafik/serit";
import type { Baglam } from "./baglam";

const OK = 9,
  ARA = 9,
  /** Rotadan bu kadar uzaklasip bu kadar kalinca yeniden hesaplanir: m, sn. */ SAPMA = 35,
  SAPMA_SURESI = 3,
  SOKAK = kamuTur("Sokak"),
  /** Kapisi tek nokta olmayan yerler daha uzaktan taninir. */ GENIS = new Set(
    (["Park", "Meydan", "Üniversite", "Hastane", "İstasyon", "Spor sahası"] as const).map(kamuTur),
  ),
  GENIS_PAY = 2.6;
/** Ok ucu: yola yatik, burnu +z. */
function okGeo() {
  const s = new THREE.Shape(
    [
      [0, 0.8],
      [0.8, -0.1],
      [0.8, -0.65],
      [0, 0.25],
      [-0.8, -0.65],
      [-0.8, -0.1],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  );
  return new THREE.ShapeGeometry(s).rotateX(Math.PI / 2).scale(1.35, 1, 2.4);
}
/** Dizindeki nokta binanin onudur; dukkan kurulunca kapisina tasinir. Tasinan kaydi doner. */
export function kapiyaTasi(l: DizinKaydi[], ad: string, x: number, z: number): DizinKaydi | undefined {
  let en = 45,
    s: DizinKaydi | undefined;
  for (const k of l) {
    if (k[0] !== ad) continue;
    const u = Math.hypot(k[2] - x, k[3] - z);
    if (u < en) [en, s] = [u, k];
  }
  if (s) [s[2], s[3]] = [x, z];
  return s;
}
/** Oyuncunun tanidigi yer: yurürken 11 m, yavas araçtan 18 m; park ve kampus gibi genis yerler daha uzaktan. */
export function yerTani(l: DizinKaydi[], x: number, z: number, r: number): DizinKaydi | undefined {
  let en = r,
    enGenis = r * GENIS_PAY,
    s: DizinKaydi | undefined,
    g: DizinKaydi | undefined;
  for (const k of l) {
    if (k[1] === SOKAK || Math.abs(k[2] - x) > r * GENIS_PAY) continue;
    const u = Math.hypot(k[2] - x, k[3] - z);
    if (GENIS.has(k[1])) {
      if (u < enGenis) [enGenis, g] = [u, k];
    } else if (u < en) [en, s] = [u, k];
  }
  // Parkin icindeki dukkan once gelir
  return s ?? g;
}

export class Rehber {
  dizin: DizinKaydi[] = [];
  ag?: TrafikAgi;
  sokak: (x: number, z: number, yon: number) => string | undefined = () => undefined;
  hedef?: { x: number; z: number; ad: string };
  private iz?: RotaIzi;
  private sapan = 0;
  private yazi = "";
  private yer?: DizinKaydi;
  private sira = 0;
  private tasinan = new Set<string>();
  private arac = false;
  private ok: THREE.InstancedMesh;
  constructor(private b: Baglam) {
    this.ok = new THREE.InstancedMesh(
      okGeo(),
      new THREE.MeshBasicMaterial({
        color: 0x2f6fe0,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }),
      OK,
    );
    this.ok.name = "rota-ok";
    this.ok.count = 0;
    this.ok.frustumCulled = false;
    this.ok.renderOrder = 6;
    b.s.add(this.ok);
    b.kapatilacak.push(() => {
      this.ok.removeFromParent();
      this.ok.geometry.dispose();
      (this.ok.material as THREE.Material).dispose();
      this.ok.dispose();
    });
  }
  /** Onunde durulan yerin adi. */
  get burasi() {
    return this.yer?.[0];
  }
  get rota(): Rota | undefined {
    return this.iz?.r;
  }
  /** Rotada gidilen yol, m. */
  get gidilen() {
    return this.iz?.s ?? 0;
  }
  /** Yol tarifi baslar; yol yoksa false. */
  sec(x: number, z: number, ad: string): boolean {
    this.hedef = { x, z, ad };
    if (this.hesapla()) return true;
    this.birak();
    return false;
  }
  birak() {
    this.hedef = this.iz = undefined;
    this.ok.count = 0;
    this.yazi = "";
    this.b.bildir({ yol: undefined });
  }
  private hesapla() {
    const { oy } = this.b,
      h = this.hedef;
    if (!h || !this.ag) return false;
    this.arac = !!oy.arac;
    this.sapan = 0;
    const r = rotaBul(
      oy.arac ? this.ag : yayaAgi(this.ag),
      { x: oy.konum.x, z: oy.konum.z, ...(oy.arac && { yon: oy.yon }) },
      h,
      this.sokak,
    );
    this.iz = r && new RotaIzi(r);
    return !!r;
  }
  private kapilar() {
    for (const [parca, l] of this.b.cevre.kapilar()) {
      if (this.tasinan.has(parca)) continue;
      this.tasinan.add(parca);
      for (const [ad, x, z] of l) {
        const h = this.hedef,
          ayni = h?.ad === ad && Math.hypot(h.x - x, h.z - z) < 45;
        if (kapiyaTasi(this.dizin, ad, x, z) && ayni) {
          Object.assign(h!, { x, z });
          this.hesapla();
        }
      }
    }
  }
  /** Vardiysa varilan yerin adi doner. */
  guncelle(dt: number): string | undefined {
    const { oy, bildir } = this.b,
      { x, z } = oy.konum;
    if (this.dizin.length && this.sira % 60 === 5) this.kapilar();
    if (this.sira++ % 12 === 0) {
      const v = oy.arac?.hizKmh ?? 0,
        y = v < 25 ? yerTani(this.dizin, x, z, oy.arac ? 18 : 11) : undefined;
      if (y !== this.yer) {
        this.yer = y;
        bildir({ yer: y && { ad: y[0], tur: DIZIN_TUR[y[1]], yeni: this.b.defter.yerGor(y) } });
      }
    }
    if (!this.hedef || !this.iz) return;
    // Inince yol iki yone acilir, binince kapanir: rota degisir
    if (this.arac !== !!oy.arac && !this.hesapla()) return void this.birak();
    const d = this.iz.guncelle(x, z);
    if (d.vardi) {
      const { ad } = this.hedef,
        y = this.dizin.find((k) => k[0] === ad && Math.hypot(k[2] - this.hedef!.x, k[3] - this.hedef!.z) < 2);
      if (y) this.b.defter.yerGor(y);
      this.birak();
      return ad;
    }
    this.sapan = d.sapma > SAPMA ? this.sapan + dt : 0;
    if (this.sapan > SAPMA_SURESI && !this.hesapla()) return void this.birak();
    const yazi = `${tarif(d)}|${d.siradaki?.ad ?? ""}|${d.siradaki?.tur ?? ""}|${Math.round(d.kalan / 10)}`;
    if (yazi !== this.yazi) {
      this.yazi = yazi;
      bildir({
        yol: { metin: tarif(d), sokak: d.siradaki?.ad, tur: d.siradaki?.tur ?? "duz", hedef: this.hedef.ad, kalan: d.kalan },
      });
    }
    if (this.sira % 4 === 0) this.okKoy();
  }
  private okKoy() {
    const { cevre } = this.b,
      l = this.iz!.oklar(ARA, OK),
      M = new THREE.Matrix4(),
      [X, Y, Z] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    let n = 0;
    for (const [x, z, y, yon] of l) {
      if (!cevre.hazir(x, z)) continue;
      const [s, c] = [Math.sin(yon), Math.cos(yon)],
        kot = (u: number, v: number) => cevre.katta(x + s * u + c * v, z + c * u - s * v, y),
        k = kot(0, 0),
        on = (kot(1.5, 0) - kot(-1.5, 0)) / 3,
        yan = (kot(0, 0.7) - kot(0, -0.7)) / 1.4;
      if (Math.abs(on) > 0.5 || Math.abs(yan) > 0.5) continue;
      Z.set(s, on, c).normalize();
      X.set(c, yan, -s).normalize();
      Y.crossVectors(Z, X);
      this.ok.setMatrixAt(n++, M.makeBasis(X, Y, Z).setPosition(x, k + 0.05, z));
    }
    this.ok.count = n;
    this.ok.instanceMatrix.needsUpdate = true;
  }
}
