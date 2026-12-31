// Oyuncunun cevresinin yansima haritasi: her karede tek yuz cizilir, arac boyasi buradan parlar.
import * as THREE from "three";
import { ISLAK, YANSIMA_KATMANI } from "./islak";

const BOY = 128;
export class KupYansima {
  /** Son cizilen yuz. */ yuz = -1;
  private tur = 0;
  private hedef = new THREE.WebGLCubeRenderTarget(BOY, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  });
  private k = new THREE.CubeCamera(0.4, 420, this.hedef);
  private yer = new THREE.Vector3();
  constructor(private s: THREE.Scene) {
    this.k.coordinateSystem = THREE.WebGLCoordinateSystem;
    this.k.updateCoordinateSystem();
    this.k.children.forEach((c) => c.layers.set(YANSIMA_KATMANI));
  }
  get doku() {
    return this.hedef.texture;
  }
  guncelle(r: THREE.WebGLRenderer, konum: THREE.Vector3) {
    this.yuz = (this.yuz + 1) % 6;
    if (!this.yuz) this.yer.copy(konum).setY(konum.y + 0.9);
    this.k.position.copy(this.yer);
    this.k.updateMatrixWorld();
    const eski = r.getRenderTarget(),
      g = r.shadowMap.autoUpdate,
      a = r.autoClear;
    r.shadowMap.autoUpdate = false;
    r.autoClear = true;
    // Bulanik kademeler alti yuz bitince uretilir
    this.hedef.texture.generateMipmaps = this.yuz === 5;
    r.setRenderTarget(this.hedef, this.yuz);
    r.render(this.s, this.k.children[this.yuz] as THREE.PerspectiveCamera);
    r.setRenderTarget(eski);
    r.shadowMap.autoUpdate = g;
    r.autoClear = a;
    if (this.yuz === 5) {
      this.tur++;
      ISLAK.kupDoku.value = this.hedef.texture;
      ISLAK.kupYer.value.set(this.yer.x, this.yer.y, this.yer.z, 1);
    }
  }
  kapat() {
    if (ISLAK.kupDoku.value === this.hedef.texture) {
      ISLAK.kupDoku.value = null;
      ISLAK.kupYer.value.w = 0;
    }
    this.hedef.dispose();
  }
}
