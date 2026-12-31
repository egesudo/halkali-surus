// Fizikteki aracin goruntusu: govde parcalari malzemeye gore birlesir, tekerler ayri doner.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Arac } from "./fizik/arac";

const TEKER = ["WheelFrontL", "WheelFrontR", "WheelRearL", "WheelRearR"], NITELIK = { position: 3, normal: 3, uv: 2 } as const;
/** Sikistirilmis tam sayi koseleri ondaliga cevirir. */
function ac(g: THREE.BufferGeometry, m: THREE.Matrix4): THREE.BufferGeometry {
  const r = new THREE.BufferGeometry(), n = g.attributes.position.count; r.setIndex(g.index ? Array.from(g.index.array) : [...Array(n).keys()]);
  for (const [ad, b] of Object.entries(NITELIK)) { const a = g.attributes[ad], d = new Float32Array(n * b); if (a) for (let i = 0; i < n; i++) for (let j = 0; j < b; j++) d[i * b + j] = a.getComponent(i, j); r.setAttribute(ad, new THREE.BufferAttribute(d, b)); } return r.applyMatrix4(m);
}
/** Turk plakasi: beyaz zemin, solda mavi TR seridi. Numara gercek degildir. */
function plaka(): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = 512; c.height = 114; const x = c.getContext("2d")!; x.fillStyle = "#f3f3ef"; x.fillRect(0, 0, 512, 114); x.fillStyle = "#12389c"; x.fillRect(0, 0, 50, 114); x.fillStyle = "#fff"; x.font = "700 28px Arial"; x.textAlign = "center"; x.fillText("TR", 25, 100);
  x.fillStyle = "#111"; x.font = "700 88px 'Arial Narrow', Arial"; x.fillText("34 HLK 000", 281, 89, 430); x.lineWidth = 6; x.strokeStyle = "#111"; x.strokeRect(3, 3, 506, 108); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export class TasitGorseli {
  readonly grup = new THREE.Group(); private teker: THREE.Group[] = []; private donen: THREE.Group[] = []; private tek = new THREE.MeshStandardMaterial({ name: "Mechanical", vertexColors: true, roughness: 0.45, metalness: 0.25 }); private stop: THREE.MeshStandardMaterial[] = []; private atik: { dispose(): void }[] = [];
  constructor(sahne: THREE.Object3D, sade: boolean) {
    sahne.updateMatrixWorld(true); const cevrilen = new Map<THREE.Material, THREE.Material>(), kok = sahne.getObjectByName("BodyUnderside") ?? sahne, tekerler = TEKER.map((a) => sahne.getObjectByName(a));
    const malzeme = (m: THREE.Material) => { let y = cevrilen.get(m); if (!y) { y = this.cevir(m as THREE.MeshPhysicalMaterial, sade); cevrilen.set(m, y); this.atik.push(y); } return y; };
    const topla = (o: THREE.Object3D, ters: THREE.Matrix4, hedef: THREE.Object3D, atla: (THREE.Object3D | undefined)[]) => {
      const tek = sade ? this.tek : null, l = new Map<THREE.Material, THREE.BufferGeometry[]>(), gez = (n: THREE.Object3D) => { if (atla.includes(n)) return; const q = n as THREE.Mesh; if (q.isMesh) { let m = malzeme(q.material as THREE.Material); const g = ac(q.geometry, new THREE.Matrix4().multiplyMatrices(ters, n.matrixWorld)); if (tek && !/Paint 1|cam|brakelight/i.test(m.name)) { const c = /tire/i.test(m.name) ? new THREE.Color(0x0b0b0b) : (m as THREE.MeshStandardMaterial).color, k = g.attributes.position.count, d = new Float32Array(k * 3); for (let i = 0; i < k; i++) c.toArray(d, i * 3); g.setAttribute("color", new THREE.BufferAttribute(d, 3)); m = tek; } const v = l.get(m); if (v) v.push(g); else l.set(m, [g]); } n.children.forEach(gez); }; gez(o);
      for (const [m, g] of l) { const t = mergeGeometries(g)!; g.forEach((x) => x.dispose()); this.atik.push(t); const q = new THREE.Mesh(t, m); q.castShadow = /Paint|Tireside|Mechanical/.test(m.name); q.receiveShadow = true; hedef.add(q); }
    };
    topla(kok, new THREE.Matrix4(), this.grup, tekerler);
    // Modelin on tekerleri donuk cizilmis: duz duran arka tekerler one de konur
    tekerler.forEach((_, no) => { const t = tekerler[no] && tekerler[no < 2 ? no + 2 : no]; const d = new THREE.Group(), i = new THREE.Group(); if (t) { const p = new THREE.Vector3().setFromMatrixPosition(t.matrixWorld); topla(t, new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z), i, []); } d.add(i); d.rotation.order = "YXZ"; this.grup.add(d); this.teker.push(d); this.donen.push(i); }); this.donat();
  }
  /** Stop lambasi seridi ve plaka: govde yuzeyi isinla bulunur, uzerine oturtulur. */
  private donat() {
    const yol = new THREE.Raycaster(), bul = (x: number, y: number, arka: boolean) => { yol.set(new THREE.Vector3(x, y, arka ? -4 : 4), new THREE.Vector3(0, 0, arka ? 1 : -1)); return yol.intersectObjects(this.grup.children.filter((c) => (c as THREE.Mesh).isMesh), false)[0]; };
    const lamba = new THREE.MeshStandardMaterial({ name: "stop", color: 0x1c0204, roughness: 0.16, emissive: 0xff1408, emissiveIntensity: 0.05 }); this.stop.push(lamba); this.atik.push(lamba);
    // Serit: genislik boyunca yuzeye oturan sekiz parca
    const k: number[] = [], s: number[] = []; for (const yan of [-1, 1]) for (let i = 0; i <= 8; i++) { const x = yan * (0.3 + i * 0.058); for (const y of [0.715, 0.775]) { const h = bul(x, y, true); k.push(x, y, (h ? h.point.z : -1.8) - 0.012); } if (i) { const o = k.length / 3 - 4; s.push(...(yan > 0 ? [o, o + 1, o + 2, o + 1, o + 3, o + 2] : [o, o + 2, o + 1, o + 1, o + 2, o + 3])); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(k, 3)); g.setIndex(s); g.computeVertexNormals(); this.atik.push(g); this.grup.add(new THREE.Mesh(g, lamba));
    const t = plaka(), pm = new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 }), pg = new THREE.BoxGeometry(0.52, 0.115, 0.012); this.atik.push(t, pm, pg);
    for (const [arka, y] of [[true, 0.56], [false, 0.36]] as const) { const h = [-0.24, 0, 0.24].map((x) => bul(x, y, arka)?.point.z).filter((z) => z !== undefined); if (!h.length) continue; const o = new THREE.Mesh(pg, pm); o.position.set(0, y, arka ? Math.min(...h) - 0.012 : Math.max(...h) + 0.012); o.rotation.y = arka ? Math.PI : 0; this.grup.add(o); }
  }
  private cevir(m: THREE.MeshPhysicalMaterial, sade: boolean): THREE.Material {
    if (/glass/i.test(m.name)) return new THREE.MeshStandardMaterial({ name: "cam", color: 0x0c1412, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.52, envMapIntensity: 1.5, depthWrite: false });
    const o = { name: m.name, color: m.color, map: m.map, roughness: m.roughness, metalness: m.metalness, roughnessMap: m.roughnessMap, metalnessMap: m.metalnessMap, normalMap: m.clearcoat > 0 ? null : m.normalMap, emissive: m.emissive, emissiveMap: m.emissiveMap, side: m.side }, boya = m.clearcoat > 0;
    const y = boya && !sade ? new THREE.MeshPhysicalMaterial({ ...o, clearcoat: 1, clearcoatRoughness: 0.06 }) : new THREE.MeshStandardMaterial(boya ? { ...o, roughness: 0.22 } : o); if (/brakelight/i.test(m.name)) { y.emissive.setRGB(1, 0.02, 0.01); y.emissiveIntensity = 0.05; this.stop.push(y); } return y;
  }
  /** o: son iki fizik adimi arasindaki oran. */
  guncelle(a: Arac, o: number) {
    this.grup.position.copy(a.araKonum(o)); this.grup.quaternion.copy(a.araDonus(o)); for (const m of this.stop) m.emissiveIntensity = a.frende ? 3.2 : 0.05;
    a.a.tekerler.forEach((t, i) => { const d = this.teker[i], s = a.tekerler[i]; d.position.set(t.x, a.tekerY(i), t.z); d.rotation.y = s.aci; this.donen[i].rotation.x = s.donus % (Math.PI * 2); });
  }
  kapat() { this.grup.removeFromParent(); this.tek.dispose(); this.atik.forEach((q) => q.dispose()); }
}
