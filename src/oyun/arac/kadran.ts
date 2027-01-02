// Gogusteki serit hiz gostergesi: yuzu bir kez cizilir, ibre hizla kayar. Yalniz iceriden gorunumde cizilir.
import * as THREE from "three";
import type { Kokpit } from "./surucu";

const EN_COK = 200,
  EN = 1024,
  BOY = 154,
  /** Yazinin kenar payi, yuzun eni 1 iken. */ PAY = 0.06;
/** Hizin yuzdeki yeri: -0,5 solda, 0,5 sagda. */
export const ibreYeri = (kmh: number) => PAY - 0.5 + (Math.min(EN_COK, Math.max(0, kmh)) / EN_COK) * (1 - 2 * PAY);

function yuz() {
  const c = document.createElement("canvas");
  c.width = EN;
  c.height = BOY;
  const x = c.getContext("2d")!;
  x.fillStyle = "#0a1113";
  x.fillRect(0, 0, EN, BOY);
  x.strokeStyle = x.fillStyle = "#dfeee6";
  x.textAlign = "center";
  x.font = "600 44px Arial";
  for (let v = 0; v <= EN_COK; v += 5) {
    const u = (ibreYeri(v) + 0.5) * EN,
      b = v % 20 === 0 ? 40 : v % 10 === 0 ? 28 : 16;
    x.lineWidth = v % 20 === 0 ? 5 : 3;
    x.beginPath();
    x.moveTo(u, BOY - 14);
    x.lineTo(u, BOY - 14 - b);
    x.stroke();
    if (v % 20 === 0) x.fillText(String(v), u, 72);
  }
  x.font = "500 22px Arial";
  x.fillText("km/sa", EN / 2, 26);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export class Kadran {
  readonly grup = new THREE.Group();
  private doku = yuz();
  private yuzey = new THREE.MeshStandardMaterial({
    name: "kadran",
    map: this.doku,
    roughness: 0.35,
    emissive: 0xffffff,
    emissiveMap: this.doku,
  });
  private ibreMalzemesi = new THREE.MeshStandardMaterial({ name: "ibre", color: 0xff3b1f, emissive: 0xff3b1f, roughness: 0.6 });
  private duzlem = new THREE.PlaneGeometry(1, 1);
  private ibre = new THREE.Mesh(this.duzlem, this.ibreMalzemesi);
  private M = new THREE.Matrix4();
  private gorunen = 0;
  constructor() {
    this.grup.add(new THREE.Mesh(this.duzlem, this.yuzey), this.ibre);
    this.grup.matrixAutoUpdate = false;
    this.ibre.scale.set(0.007, 0.8, 1);
  }
  /** gece: 0 gunduz, 1 gece; yuzun kendi isigi geceye gore acilir. */
  guncelle({ yer, egim, en, boy }: NonNullable<Kokpit["kadran"]>, arac: THREE.Matrix4, kmh: number, gece: number) {
    // Ibre igne gibi biraz gecikir
    this.gorunen += (kmh - this.gorunen) * 0.18;
    this.ibre.position.set(ibreYeri(this.gorunen), -0.05, 0.03);
    this.yuzey.emissiveIntensity = 0.12 + 0.5 * gece;
    this.ibreMalzemesi.emissiveIntensity = 0.3 + 0.5 * gece;
    // Yuz surucuye (-z) bakar, ustu one yatar
    this.grup.matrix
      .copy(arac)
      .multiply(this.M.makeTranslation(...yer))
      .multiply(this.M.makeRotationX(egim))
      .multiply(this.M.makeRotationY(Math.PI))
      .multiply(this.M.makeScale(en, boy, 0.1));
    this.grup.matrixWorldNeedsUpdate = true;
  }
  kapat() {
    this.grup.removeFromParent();
    this.duzlem.dispose();
    this.doku.dispose();
    this.yuzey.dispose();
    this.ibreMalzemesi.dispose();
  }
}
