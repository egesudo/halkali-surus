// Uzaktaki sehir: yuklenmemis parcalarin sade binalari, harita disi mahalle, kusbakisi resimli zemin.
import * as THREE from "three";
import { Arazi } from "../../ortak/arazi";
import { PARCA, type KabaArazi } from "../../ortak/bicim";
import { sabitRastgele, type Nokta } from "../../ortak/geo";
import { catiKulesi } from "./bina";
import { cepheKodu } from "./uzak-cephe";
import { SINIFLAR } from "../../ortak/sinif";
import { camiOlcu } from "./simge";
import { binaRengi, CAMI_RENGI, KAT } from "./plan";

export interface SilusyaVerisi {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  ic: Record<string, number[][]>;
  dis: Record<string, number[][]>;
}
/** Uzak zemin yakin zeminin bu kadar altinda durur; yapilar bu kadar gomulur. */
const ALT = 0.35,
  GOMME = 3;
/** Kaba arazinin karelerine oturan zemin parcasi; kenarindaki etek, komsu parcayla aradaki farki kapatir. */
function zeminParcasi() {
  const N = 5,
    g = new THREE.PlaneGeometry(1, 1, N + 2, N + 2).rotateX(-Math.PI / 2),
    p = g.getAttribute("position") as THREE.BufferAttribute,
    kenar = (i: number) => Math.max(0, Math.min(N, i - 1)) / N - 0.5;
  for (let j = 0, o = 0; j <= N + 2; j++)
    for (let i = 0; i <= N + 2; i++, o++) {
      const dis = i === 0 || j === 0 || i === N + 2 || j === N + 2;
      p.setXYZ(o, kenar(i), dis ? -8 : 0, kenar(j));
    }
  return g;
}
/** Butun sehir tek geometri; goruneni sira dizisi secer. */
export class Silusya {
  readonly grup = new THREE.Group();
  private bina: THREE.Mesh;
  private zemin: THREE.Mesh;
  private bolum = new Map<string, [bas: number, son: number, ic: boolean, x: number, z: number]>();
  private kaynak: Uint32Array;
  private imza = "";
  private kot: THREE.Texture;
  constructor(
    v: SilusyaVerisi,
    cephe: THREE.Material,
    resim: THREE.Texture | null,
    private uzak: number,
    kaba?: KabaArazi,
  ) {
    const arazi = new Arazi(kaba);
    const k: number[] = [],
      n: number[] = [],
      c: number[] = [],
      uv: number[] = [],
      s: number[] = [],
      r = new THREE.Color();
    const nokta = (x: number, y: number, z: number, a: number, b: number, d: number, U: number, V: number) => {
      k.push(x, y, z);
      n.push(a, b, d);
      c.push(r.r, r.g, r.b);
      uv.push(U, V);
      return k.length / 3 - 1;
    };
    const govde = (p: Nokta[], y0: number, h: number, kod: number, cati = 0x8d8a83, zemin = y0) => {
      const pencere = kod > 0;
      let A = 0;
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length];
        A += a[0] * b[1] - b[0] * a[1];
      });
      const q = A > 0 ? [...p].reverse() : p;
      const renk = r.clone();
      q.forEach((a, i) => {
        const b = q[(i + 1) % q.length],
          L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
          dx = -(b[1] - a[1]) / L,
          dz = (b[0] - a[0]) / L,
          m = pencere ? Math.max(1, Math.round(L / 3.2)) * 0.5 : 0,
          V = (y: number) => (pencere ? (y - zemin - 3.4) / 2.9 : 0.5),
          U = pencere ? kod : 0.02,
          e = nokta(a[0], y0, a[1], dx, 0, dz, U, V(y0));
        nokta(b[0], y0, b[1], dx, 0, dz, U + m, V(y0));
        nokta(b[0], h, b[1], dx, 0, dz, U + m, V(h));
        nokta(a[0], h, a[1], dx, 0, dz, U, V(h));
        const ters = (b[0] - a[0]) * dz - (b[1] - a[1]) * dx > 0;
        if (ters) s.push(e, e + 1, e + 2, e, e + 2, e + 3);
        else s.push(e, e + 2, e + 1, e, e + 3, e + 2);
      });
      r.set(cati);
      const o = k.length / 3;
      for (const a of q) nokta(a[0], h, a[1], 0, 1, 0, 0.02, 0.5);
      for (const f of q.length === 4
        ? [
            [0, 1, 2],
            [0, 2, 3],
          ]
        : THREE.ShapeUtils.triangulateShape(
            q.map((a) => new THREE.Vector2(a[0], a[1])),
            [],
          )) {
        const [a, b, d] = f.map((i) => q[i]),
          t = (b[1] - a[1]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[1] - a[1]) > 0;
        s.push(o + f[0], o + f[t ? 1 : 2], o + f[t ? 2 : 1]);
      }
      r.copy(renk);
    };
    const cokgen = (x: number, z: number, R: number, m = 6): Nokta[] =>
      Array.from({ length: m }, (_, i) => [x + R * Math.cos((i / m) * Math.PI * 2), z + R * Math.sin((i / m) * Math.PI * 2)]);
    const koni = (x: number, z: number, R: number, y0: number, y1: number, renk: number, m = 6) => {
      r.set(renk);
      const t = nokta(x, y1, z, 0, 1, 0, 0.02, 0.5);
      cokgen(x, z, R, m).forEach((a, i, l) => {
        const b = l[(i + 1) % m],
          nx = (a[0] - x) / R,
          nz = (a[1] - z) / R,
          e = nokta(a[0], y0, a[1], nx, 0.3, nz, 0.02, 0.5);
        nokta(b[0], y0, b[1], nx, 0.3, nz, 0.02, 0.5);
        s.push(e, t, e + 1);
      });
    };
    for (const [ic, l] of [
      [true, v.ic],
      [false, v.dis],
    ] as const)
      for (const [ad, bl] of Object.entries(l)) {
        const bas = s.length;
        for (const b of bl) {
          const [no, kod, h] = b,
            sinif = SINIFLAR[kod % 16],
            grup = kod >> 4,
            tur = sinif === "cami";
          let p: Nokta[] = [];
          if (ic) for (let i = 3; i < b.length; i += 2) p.push([b[i] / 10, b[i + 1] / 10]);
          else {
            const [, , , x, z, w, d, a] = b,
              C = Math.cos(a / 100),
              S = Math.sin(a / 100);
            p = (
              [
                [-w, -d],
                [w, -d],
                [w, d],
                [-w, d],
              ] as Nokta[]
            ).map(([i, j]) => [(x + i * C - j * S) / 10, (z + i * S + j * C) / 10]);
          }
          r.set(tur ? CAMI_RENGI : binaRengi(no, sinif, grup));
          const kot = p.map((q) => arazi.oku(...q)),
            y0 = Math.min(...kot) - GOMME,
            // Yamactaki genis ve alcak yapinin catisi da en yuksek kosede yerin ustunde kalir
            yo = Math.max(kot.reduce((t, v) => t + v, 0) / kot.length, Math.max(...kot) + 2 - h / 10);
          const H = h / 10;
          govde(
            p,
            y0,
            yo + H,
            tur
              ? 0
              : cepheKodu(no, Math.round((H - 3.4) / KAT) + 1, grup === 0 && kod < 2 && sabitRastgele(no, 9) < 0.45, sinif, grup),
            p.length === 4 && !tur && H < 20 && sabitRastgele(no, 7) < 0.6 ? 0x8f5a45 : 0x8d8a83,
            yo,
          );
          const kule = !tur && catiKulesi(p, H);
          if (kule) {
            const [x, z, R, b] = kule;
            govde(
              [
                [x - R, z - R],
                [x + R, z - R],
                [x + R, z + R],
                [x - R, z + R],
              ],
              yo + H,
              yo + H + b,
              0,
            );
          }
          if (tur && p.length > 2) {
            const o = camiOlcu(p, h / 10),
              y = yo + h / 10;
            if (o.R > 2.5) {
              r.set(CAMI_RENGI);
              govde(cokgen(o.x, o.z, o.R, 10), y, y + 2.4, 0);
              koni(o.x, o.z, o.R, y + 2.4, y + 2.4 + o.R * 0.86, 0x7d888c, 10);
              const mx = o.x + (o.U + 1.5) * Math.cos(o.a) - o.V * Math.sin(o.a),
                mz = o.z + (o.U + 1.5) * Math.sin(o.a) + o.V * Math.cos(o.a);
              r.set(0xeae4d6);
              govde(cokgen(mx, mz, 1.05), y0, yo + o.H * 0.84, 0);
              govde(cokgen(mx, mz, 1.7), yo + o.H * 0.64, yo + o.H * 0.64 + 2, 0);
              koni(mx, mz, 1, yo + o.H * 0.84, yo + o.H, 0x7d888c);
            }
          }
        }
        const [u, w] = ad.split("_").map(Number);
        this.bolum.set((ic ? "i" : "d") + ad, [bas, s.length, ic, (u + 0.5) * PARCA, (w + 0.5) * PARCA]);
      }
    this.kaynak = Uint32Array.from(s);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(k, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(s.length), 1).setUsage(THREE.DynamicDrawUsage));
    g.setDrawRange(0, 0);
    this.bina = new THREE.Mesh(g, cephe);
    this.bina.frustumCulled = false;
    this.bina.name = "silusya";
    const zg = zeminParcasi(),
      zm = new THREE.MeshStandardMaterial({ map: resim, color: resim ? 0xffffff : 0x7d786c, roughness: 0.95 });
    this.zemin = new THREE.InstancedMesh(zg, zm, 600);
    // Zemin parcalari kendi resim bolumunu dunya koordinatindan okur
    const K = kaba ?? { x0: 0, z0: 0, adim: 50, en: 1, h: [0] },
      boy = K.h.length / K.en,
      kot = new THREE.DataTexture(
        Float32Array.from(K.h, (q) => q / 10),
        K.en,
        boy,
        THREE.RedFormat,
        THREE.FloatType,
      );
    kot.needsUpdate = true;
    this.kot = kot;
    zm.onBeforeCompile = (q) => {
      q.uniforms.kotDoku = { value: kot };
      q.vertexShader = q.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
uniform highp sampler2D kotDoku;
float kotOku(ivec2 i){return texelFetch(kotDoku,clamp(i,ivec2(0),ivec2(${K.en - 1},${boy - 1})),0).r;}
ivec2 kotKare(){vec4 w=instanceMatrix*vec4(position,1.);return ivec2(floor((w.xz-vec2(${K.x0.toFixed(1)},${K.z0.toFixed(1)}))/${K.adim.toFixed(1)}+.5));}`,
        )
        .replace(
          "#include <beginnormal_vertex>",
          `ivec2 kk=kotKare();vec3 objectNormal=normalize(vec3(kotOku(kk-ivec2(1,0))-kotOku(kk+ivec2(1,0)),${(K.adim * 2).toFixed(1)},kotOku(kk-ivec2(0,1))-kotOku(kk+ivec2(0,1))));
// Ornek matrisi yatayda buyutur; normal bunu geri almali
objectNormal.xz*=${PARCA.toFixed(1)};objectNormal=normalize(objectNormal);`,
        )
        .replace("#include <begin_vertex>", "vec3 transformed=position;transformed.y+=kotOku(kotKare());")
        .replace(
          "#include <uv_vertex>",
          `#include <uv_vertex>\n#ifdef USE_MAP\n{vec4 w=instanceMatrix*vec4(position,1.);vMapUv=vec2((w.x-(${v.x0.toFixed(1)}))/${(v.x1 - v.x0).toFixed(1)},1.-(w.z-(${v.z0.toFixed(1)}))/${(v.z1 - v.z0).toFixed(1)});}\n#endif`,
        );
    };
    this.zemin.frustumCulled = false;
    this.zemin.receiveShadow = false;
    this.zemin.name = "uzak-zemin";
    this.grup.add(this.bina, this.zemin);
  }
  /** Yuklu olmayan ve yeterince yakin parcalari gosterir. */
  guncelle(x: number, z: number, yuklu: (ad: string) => boolean, haritada: (ad: string) => boolean) {
    const kare = `${Math.round(x / 60)},${Math.round(z / 60)}`,
      acik: string[] = [];
    for (const [ad, [, , ic, bx, bz]] of this.bolum)
      if (Math.hypot(bx - x, bz - z) < this.uzak + 180 && !(ic && yuklu(ad.slice(1)))) acik.push(ad);
    const im = kare + acik.join();
    if (im === this.imza) return;
    this.imza = im;
    const h = this.bina.geometry.index!,
      d = h.array as Uint32Array;
    let n = 0;
    for (const ad of acik) {
      const [a, b] = this.bolum.get(ad)!;
      d.set(this.kaynak.subarray(a, b), n);
      n += b - a;
    }
    h.clearUpdateRanges();
    h.addUpdateRange(0, n);
    h.needsUpdate = true;
    this.bina.geometry.setDrawRange(0, n);
    const o = this.zemin as THREE.InstancedMesh,
      m = new THREE.Matrix4(),
      U = Math.floor(x / PARCA),
      V = Math.floor(z / PARCA),
      K = Math.ceil(this.uzak / PARCA) + 1;
    let t = 0;
    for (let u = U - K; u <= U + K; u++)
      for (let w = V - K; w <= V + K; w++) {
        const ad = `${u}_${w}`;
        if (t >= 598 || (haritada(ad) && yuklu(ad))) continue;
        o.setMatrixAt(t++, m.makeScale(PARCA, 1, PARCA).setPosition((u + 0.5) * PARCA, -ALT, (w + 0.5) * PARCA));
      }
    o.count = t;
    o.instanceMatrix.needsUpdate = true;
  }
  kapat() {
    this.bina.geometry.dispose();
    this.zemin.geometry.dispose();
    const m = this.zemin.material as THREE.MeshStandardMaterial;
    m.map?.dispose();
    this.kot.dispose();
    m.dispose();
    (this.zemin as THREE.InstancedMesh).dispose();
    this.grup.removeFromParent();
  }
}
