import * as THREE from "three";
import { expect, test } from "vitest";
import { anaKatman, bloklar, Orten, ortenKur } from "../src/oyun/dunya/orten";

type B = { zemin: [number, number][]; taban: number; kot0: number; h: number };
const kutu = (x0: number, z0: number, x1: number, z1: number, h: number, kot0 = 0, taban = 0): B => ({
  zemin: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], // prettier-ignore
  taban,
  kot0,
  h,
});
const kur = (l: B[], ad = "0_0", tavan = 60) => {
  const o = new Orten(),
    [u, v] = ad.split("_").map(Number);
  o.ekle(ad, ortenKur(l, u, v), tavan);
  return o;
};
test("binanin arkasi gizli, onu ve ustunden gorunen yuksek nesne acik", () => {
  const o = kur([kutu(60, 100, 190, 112, 15)]);
  expect(o.hesapla({ x: 125, y: 2, z: 80 })).toBe(true);
  expect(o.nokta(125, 90, 1)).toBe(true);
  expect(o.nokta(125, 130, 2)).toBe(false);
  expect(o.nokta(125, 130, 40)).toBe(true);
  expect(o.nokta(245, 104, 2)).toBe(true);
  // Golgesi gorunen yere dusebilecek nesne gizli sayilmaz
  expect(o.nokta(205, 118, 2)).toBe(false);
  expect(o.nesne(205, 118, 2)).toBe(true);
  // Ayni karede yeniden hesap yok
  expect(o.hesapla({ x: 125.4, y: 2, z: 80.2 })).toBe(false);
  expect(o.hesapla({ x: 128, y: 2, z: 80 })).toBe(true);
});
test("bitisik binalar tek duvar gibi kapatir, aralarindan gecilen sokak acik kalir", () => {
  const l = [0, 1, 2, 3, 4].map((i) => kutu(20.3 + i * 9.1, 100, 20.3 + (i + 1) * 9.1, 112, 15));
  let o = kur([...l, kutu(65.8, 100, 200, 112, 15)]);
  o.hesapla({ x: 65, y: 2, z: 90 });
  expect(o.nokta(65, 140, 2)).toBe(false);
  o = kur([...l, kutu(71, 100, 200, 112, 15)]);
  o.hesapla({ x: 68, y: 2, z: 90 });
  expect(o.nokta(68, 200, 2)).toBe(true);
});
test("bina icinde, kapaliyken ve ust gecit altinda eleme yok; parca gidince duvar da gider", () => {
  const l = [kutu(60, 100, 190, 112, 15)],
    o = kur(l);
  o.hesapla({ x: 125, y: 2, z: 106 });
  expect(o.nokta(125, 200, 2)).toBe(true);
  o.sec(false);
  o.hesapla({ x: 125, y: 2, z: 80 });
  expect(o.nokta(125, 130, 2)).toBe(true);
  const k = kur([{ ...l[0], taban: 5 }]);
  k.hesapla({ x: 125, y: 2, z: 80 });
  expect(k.nokta(125, 130, 2)).toBe(true);
  const s = kur(l);
  s.cikar("0_0");
  s.hesapla({ x: 125, y: 2, z: 80 });
  expect(s.nokta(125, 130, 2)).toBe(true);
});
test("parca sinirini asan bina iki parcada da kapatir", () => {
  const o = kur([kutu(230, 100, 275, 130, 20)]);
  o.ekle("1_0", ortenKur([kutu(275, 100, 300, 130, 20)], 1, 0), 60);
  o.hesapla({ x: 262, y: 2, z: 85 });
  expect(o.nokta(262, 160, 2)).toBe(false);
});
/** Iki nokta arasinda prizma var mi; 0,2 m adimla. */
const engelli = (l: B[], a: number[], b: number[]) => {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) * 5);
  for (let i = 1; i < n; i++) {
    const t = i / n,
      x = a[0] + (b[0] - a[0]) * t,
      y = a[1] + (b[1] - a[1]) * t,
      z = a[2] + (b[2] - a[2]) * t;
    for (const q of l) {
      const [[x0, z0], , [x1, z1]] = q.zemin;
      if (x > x0 && x < x1 && z > z0 && z < z1 && y < q.kot0 + q.h) return true;
    }
  }
  return false;
};
test("rastgele sehirde gorunen hicbir nokta gizlenmez, gizlilerin cogu yakalanir", () => {
  let t = 7;
  const r = () => (t = (t * 16807) % 2147483647) / 2147483647;
  let gizli = 0,
    yakalanan = 0,
    gorunen = 0;
  for (let s = 0; s < 12; s++) {
    const l: B[] = [];
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 7; j++) {
        if (r() < 0.12) continue;
        const x = 6 + i * 34 + r() * 5,
          z = 6 + j * 34 + r() * 5;
        l.push(kutu(x, z, x + 14 + r() * 14, z + 12 + r() * 14, 5 + r() * 22, r() * 6));
      }
    const o = kur(l);
    for (let g = 0; g < 6; g++) {
      let e = [0, 0, 0];
      do e = [r() * 250, 1.2 + r() * 12, r() * 250];
      while (l.some((q) => e[0] > q.zemin[0][0] && e[0] < q.zemin[2][0] && e[2] > q.zemin[0][1] && e[2] < q.zemin[2][1]));
      o.hesapla({ x: e[0], y: e[1], z: e[2] });
      for (let n = 0; n < 160; n++) {
        const q = [r() * 250, r() * 9, r() * 250];
        if (engelli(l, e, q)) {
          gizli++;
          if (!o.nokta(q[0], q[2], q[1])) yakalanan++;
        } else {
          gorunen++;
          expect(o.nokta(q[0], q[2], q[1]), `${e} -> ${q}`).toBe(true);
        }
      }
    }
  }
  console.log("gorunen", gorunen, "gizli", gizli, "yakalanan", yakalanan);
  expect(gorunen).toBeGreaterThan(500);
  expect(yakalanan / gizli).toBeGreaterThan(0.5);
}, 30_000);
test("agin kareleri: ucgenin kutusu ve donmus ornek tam sarilir, tepe dogru", () => {
  const l = bloklar([1, 5, 1, 25, 3, 1, 1, 4, 9], [0, 1, 2]);
  expect([...l].sort()).toEqual([0, 0, 5, 1, 0, 5, 2, 0, 5].sort());
  const g = new THREE.BoxGeometry(1, 4, 1).translate(0, 2, 0).attributes.position.array,
    m = new THREE.Matrix4().makeRotationY(0.7).setPosition(-15, 100, 44),
    o = bloklar(g, undefined, m.elements);
  expect([o[0], o[1]]).toEqual([-2, 4]);
  expect(o[2]).toBeCloseTo(104, 4);
  expect(o.length).toBe(3);
});
test("gizlenen nesne yansima katmaninda kalir; hesap hizlidir", () => {
  const n = new THREE.Mesh();
  n.layers.enable(2);
  anaKatman(n, false);
  expect(n.layers.mask).toBe(4);
  anaKatman(n, true);
  expect(n.layers.mask).toBe(5);
  const o = kur([kutu(60, 100, 190, 112, 15)]),
    t = performance.now();
  for (let i = 0; i < 20; i++) o.hesapla({ x: 10 + i * 5, y: 2, z: 40 });
  const ms = (performance.now() - t) / 20;
  console.log("hesap", ms.toFixed(2), "ms");
  expect(ms).toBeLessThan(25);
});
test("agin gorunen karelerinin yonu: bakilmayan yondeki ag elenir, dibindeki ve asagi bakarken hepsi kalir", () => {
  const o = kur([kutu(60, 100, 190, 112, 15)]),
    k = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 1000),
    bak = new Uint32Array(2),
    yon = new Uint32Array(2),
    kesisir = (x: number, z: number, aci: number, egim = 0) => {
      k.position.set(125, 2, 80);
      k.rotation.set(egim, aci, 0, "YXZ");
      k.updateMatrixWorld();
      o.hesapla(k.position);
      o.bakis(k, bak);
      o.yonler(Float32Array.from([Math.floor(x / 10), Math.floor(z / 10), 1]), yon);
      return ((yon[0] & bak[0]) | (yon[1] & bak[1])) !== 0;
    };
  // Aci 0: kamera -z yonune bakar
  expect(kesisir(125, 20, 0)).toBe(true);
  expect(kesisir(125, 20, Math.PI)).toBe(false);
  expect(kesisir(40, 80, Math.PI / 2)).toBe(true);
  expect(kesisir(40, 80, -Math.PI / 2)).toBe(false);
  expect(kesisir(125, 20, Math.PI, -1.3)).toBe(true);
  expect(kesisir(125, 75, Math.PI)).toBe(true);
  expect(kesisir(125, 140, Math.PI)).toBe(false);
  // Kadrajdaki her nokta bakis yonlerinin icindedir
  const f = new THREE.Frustum();
  let n = 0;
  for (let i = 0; i < 4000; i++) {
    const r = (t: number) => Math.abs(Math.sin(i * t * 12.9898) * 43758.5453) % 1,
      x = r(1) * 250,
      z = r(2) * 90;
    const g = kesisir(x, z, r(3) * 6.28, (r(4) - 0.5) * 2.6);
    f.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse));
    if (!f.containsPoint(new THREE.Vector3(x, 0.5, z))) continue;
    n++;
    expect(g, `${x} ${z}`).toBe(true);
  }
  expect(n).toBeGreaterThan(300);
});
test("tepenin ardi gizli, alt gecitten bakan tuneli ve ote agzini gorur", () => {
  // 20 m'lik serit, 100-140 arasinda 8 m yuksek tumsek; x 60-80 arasinda altindan gecen duz yol
  const kose: number[] = [],
    sira: number[] = [],
    dort = (x0: number, x1: number, z0: number, z1: number, a: number, b: number) => {
      const n = kose.length / 3;
      kose.push(x0, a, z0, x1, a, z0, x1, b, z1, x0, b, z1);
      sira.push(n, n + 1, n + 2, n, n + 2, n + 3);
    };
  dort(0, 250, 0, 80, 0, 0);
  dort(0, 250, 80, 110, 0, 8);
  dort(0, 250, 110, 130, 8, 8);
  dort(0, 250, 130, 160, 8, 0);
  dort(0, 250, 160, 250, 0, 0);
  dort(60, 80, 80, 160, 0, 0);
  const o = new Orten();
  o.ekle("0_0", ortenKur([], 0, 0, { kose, sira }), 0);
  o.hesapla({ x: 170, y: 1.8, z: 60 });
  expect(o.nokta(170, 105, 7)).toBe(true);
  expect(o.nokta(170, 180, 2)).toBe(false);
  expect(o.nokta(170, 180, 20)).toBe(true);
  // Tumsegin tepesindeki nesne gorunur
  expect(o.nokta(170, 112, 9)).toBe(true);
  o.hesapla({ x: 70, y: 1.8, z: 60 });
  expect(o.nokta(70, 120, 1)).toBe(true);
  expect(o.nokta(70, 200, 1)).toBe(true);
});
