// Santiye: gercek insaat alanlarinda yarim kalmis betonarme iskelet, tugla, kum yigini, ofis konteyneri ve kule vinc.
import * as THREE from "three";
import { alan, icinde, sabitRastgele, type Nokta } from "../../ortak/geo";
import type { Engel } from "./esya";
import { boyali } from "./simge";

const BETON = 0xa9a69f,
  TUGLA = 0xb4623b,
  DEMIR = 0x6b3f2a,
  VINC = 0xe0a21c;
type G = THREE.BufferGeometry;
export interface SantiyeSonucu {
  tas: G[];
  celik: G[];
  engeller: Engel[];
  /** Dikey carpisma yuzleri. */ duvar: { k: number[]; s: number[] };
}
export interface SantiyeGirdisi {
  p: Nokta[];
  /** Bu parcanin sorumlu oldugu yer. */ burada(q: Nokta): boolean;
  /** Mutlak zemin. */ yukseklik(x: number, z: number): number;
  /** Bina, yol ya da baska bir engel yok. */ bos(q: Nokta): boolean;
}
const KOLON = 4.2,
  KATH = 3;
export function santiyeKur({ p, burada, yukseklik, bos }: SantiyeGirdisi): SantiyeSonucu {
  const s: SantiyeSonucu = { tas: [], celik: [], engeller: [], duvar: { k: [], s: [] } },
    A = Math.abs(alan(p));
  if (A < 900) return s;
  // Uzun kenara paralel yerlesir
  let L = 0,
    aci = 0;
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length],
      u = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (u > L) [L, aci] = [u, Math.atan2(-(b[1] - a[1]), b[0] - a[0])];
  });
  const c = Math.cos(aci),
    n = Math.sin(aci),
    yer = (o: Nokta, x: number, z: number): Nokta => [o[0] + x * c + z * n, o[1] - x * n + z * c],
    sigar = (o: Nokta, w: number, d: number) => {
      for (let x = -w / 2; x <= w / 2 + 0.01; x += w / Math.ceil(w / 2.5))
        for (let z = -d / 2; z <= d / 2 + 0.01; z += d / Math.ceil(d / 2.5)) {
          const q = yer(o, x, z);
          if (!icinde(q, p) || !bos(q)) return false;
        }
      return true;
    };
  const xs = p.map((q) => q[0]),
    zs = p.map((q) => q[1]),
    dolu: { o: Nokta; r: number }[] = [],
    ayri = (o: Nokta, r: number) => dolu.every((k) => Math.hypot(k.o[0] - o[0], k.o[1] - o[1]) > k.r + r);
  const kutu = (l: G[], M: THREE.Matrix4, w: number, h: number, d: number, x: number, y: number, z: number, r: number) =>
    l.push(boyali(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z).applyMatrix4(M), r));
  const perde = (a: Nokta, b: Nokta, y0: number, y1: number) => {
    const e = s.duvar.k.length / 3;
    s.duvar.k.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1]);
    s.duvar.s.push(e, e + 1, e + 2, e, e + 2, e + 3);
  };
  const iskelet = (o: Nokta, no: number) => {
    const r = (t: number) => sabitRastgele(Math.round(o[0] * 3 + o[1] * 11), 400 + t),
      nx = 4 + Math.floor(r(1) * 2),
      nz = 3 + Math.floor(r(2) * 2),
      kat = 2 + Math.floor(r(3) * 4),
      W = (nx - 1) * KOLON,
      D = (nz - 1) * KOLON;
    if (!ayri(o, Math.hypot(W, D) / 2 + 7) || !sigar(o, W + 4, D + 4)) return false;
    const kose = [-1, 1].flatMap((i) => [-1, 1].map((j) => yukseklik(...yer(o, (i * W) / 2, (j * D) / 2)))),
      y0 = Math.min(...kose) - 0.4,
      y1 = Math.max(...kose) + 0.15;
    if (y1 - y0 > 4) return false;
    dolu.push({ o, r: Math.hypot(W, D) / 2 });
    const M = new THREE.Matrix4().makeRotationY(aci).setPosition(o[0], y1, o[1]);
    // Temel ve dosemeler
    kutu(s.tas, M, W + 1.4, y1 - y0, D + 1.4, 0, y0 - y1, 0, 0x98958d);
    for (let f = 1; f <= kat; f++) kutu(s.tas, M, W + 1.9, 0.24, D + 1.9, 0, f * KATH - 0.24, 0, f === kat ? 0xb5b2aa : BETON);
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const x = i * KOLON - W / 2,
          z = j * KOLON - D / 2;
        // Ust katta bazi kolonlar henuz dokulmemis
        const tam = r(20 + i * 5 + j) < 0.6;
        kutu(s.tas, M, 0.42, kat * KATH + (tam ? 1.3 : 0), 0.42, x, 0, z, BETON);
        // Filiz demirleri
        for (const [a, b] of [
          [-0.14, -0.14],
          [0.14, -0.14],
          [-0.14, 0.14],
          [0.14, 0.14],
        ])
          kutu(s.celik, M, 0.03, 0.95, 0.03, x + a, kat * KATH + (tam ? 1.3 : 0), z + b, DEMIR);
        const q = yer(o, x, z);
        s.engeller.push({ x: q[0], z: q[1], r: 0.3, h: 3 });
      }
    // Alt katlardan baslayan tugla dolgu; her gozde olmaz
    for (let f = 0; f < kat - 1; f++)
      for (const [boyu, sabit, uzun] of [
        [nx, D / 2, 1],
        [nx, -D / 2, 1],
        [nz, W / 2, 0],
        [nz, -W / 2, 0],
      ] as const)
        for (let i = 0; i < boyu - 1; i++) {
          if (r(100 + f * 40 + i * 4 + (sabit > 0 ? 1 : 0) + uzun * 2) > 0.62 - f * 0.17) continue;
          const orta = i * KOLON - ((boyu - 1) * KOLON) / 2 + KOLON / 2,
            // Pencere boslugu birakilan gozler yarim boydur
            h = r(300 + f * 9 + i) < 0.45 ? 1.05 : KATH - 0.24,
            e = KOLON - 0.42;
          kutu(s.tas, M, uzun ? e : 0.2, h, uzun ? 0.2 : e, uzun ? orta : sabit, f * KATH, uzun ? sabit : orta, TUGLA);
          if (!f) {
            const [a, b] = uzun
              ? [yer(o, orta - e / 2, sabit), yer(o, orta + e / 2, sabit)]
              : [yer(o, sabit, orta - e / 2), yer(o, sabit, orta + e / 2)];
            perde(a, b, y1 - 0.3, y1 + h);
          }
        }
    // Dis cephe iskelesi: tek yuzde
    const z = D / 2 + 1.55;
    for (let x = -W / 2 - 0.6; x <= W / 2 + 0.7; x += 2.4) {
      const boyH = kat * KATH + 0.6;
      for (const k of [0, 0.8]) kutu(s.celik, M, 0.05, boyH + 0.8, 0.05, x, -0.8, z + k, 0x8b8f91);
    }
    for (let f = 1; f <= kat; f++) {
      kutu(s.tas, M, W + 1.6, 0.05, 0.7, 0, f * KATH - 1, z + 0.4, 0x9a7a4c);
      kutu(s.celik, M, W + 1.6, 0.04, 0.04, 0, f * KATH, z + 0.8, 0x8b8f91);
    }
    if (!no && A > 6000) vinc(yer(o, -W / 2 - 4.5, 0), kat * KATH + 17, r(9) * 6.28);
    return true;
  };
  const vinc = (o: Nokta, H: number, don: number) => {
    if (!icinde(o, p) || !bos(o)) return;
    const y = yukseklik(...o),
      M = new THREE.Matrix4().makeRotationY(don).setPosition(o[0], y, o[1]);
    kutu(s.tas, M, 3.4, 1.5, 3.4, 0, -0.6, 0, BETON);
    for (const a of [-0.7, 0.7]) for (const b of [-0.7, 0.7]) kutu(s.celik, M, 0.14, H, 0.14, a, 0.8, b, VINC);
    for (let h = 2.2, i = 0; h < H; h += 1.9, i++) {
      for (const a of [-0.7, 0.7]) {
        kutu(s.celik, M, 1.4, 0.07, 0.07, 0, h, a, VINC);
        kutu(s.celik, M, 0.07, 0.07, 1.4, a, h, 0, VINC);
      }
      // Capraz
      const g = new THREE.BoxGeometry(0.06, 2.3, 0.06).rotateZ(i % 2 ? 0.64 : -0.64);
      for (const a of [-0.7, 0.7])
        s.celik.push(
          boyali(
            g
              .clone()
              .translate(0, h - 0.95, a)
              .applyMatrix4(M),
            VINC,
          ),
        );
    }
    const U = 32;
    kutu(s.celik, M, 1.6, 1.9, 1.5, 0.2, H + 0.8, 1.2, 0xd8dcdd);
    for (const [a, h] of [
      [-0.5, 0],
      [0.5, 0],
      [0, 0.95],
    ]) {
      const g = new THREE.BoxGeometry(U + 10, 0.11, 0.11).translate(U / 2 - 5, H + 1.1 + h, a);
      s.celik.push(boyali(g.applyMatrix4(M), VINC));
    }
    for (let x = -9; x < U; x += 2.2)
      s.celik.push(
        boyali(
          new THREE.BoxGeometry(0.06, 1.35, 0.06)
            .rotateZ(0.8)
            .translate(x, H + 1.6, 0)
            .applyMatrix4(M),
          VINC,
        ),
      );
    kutu(s.tas, M, 2.4, 1.6, 1.4, -8.4, H - 0.4, 0, 0x8f8c85);
    kutu(s.celik, M, 0.16, 5.5, 0.16, 0, H + 1, 0, VINC);
    kutu(s.celik, M, 0.1, 9, 0.1, U * 0.62, H - 8, 0, 0x2b2d2f);
    kutu(s.celik, M, 0.7, 0.7, 0.4, U * 0.62, H - 8.4, 0, 0x2b2d2f);
    s.engeller.push({ x: o[0], z: o[1], r: 1.8, h: 6 });
    dolu.push({ o, r: 3 });
  };
  const yigin = (o: Nokta, t: number) => {
    if (!ayri(o, 3) || !sigar(o, 5, 3.4)) return false;
    const y = yukseklik(...o),
      M = new THREE.Matrix4().makeRotationY(aci).setPosition(o[0], y, o[1]);
    dolu.push({ o, r: 3 });
    if (t < 0.4) {
      s.tas.push(
        boyali(new THREE.ConeGeometry(2.3, 1.5, 11, 1).translate(0, 0.62, 0).applyMatrix4(M), t < 0.2 ? 0xc9b184 : 0x8f8b84),
      );
      s.engeller.push({ x: o[0], z: o[1], r: 1.7, h: 1.2 });
    } else if (t < 0.75) {
      // Tugla paletleri
      for (const x of [-1.3, 0, 1.3]) {
        kutu(s.tas, M, 1.05, 0.14, 0.95, x, 0, 0, 0x8d6b42);
        kutu(s.tas, M, 0.98, t < 0.6 ? 1.1 : 0.7, 0.88, x, 0.14, 0, TUGLA);
      }
      s.engeller.push({ x: o[0], z: o[1], r: 1.6, h: 1.2 });
    } else {
      // Santiye ofisi: konteyner, mavi serit, kapi ve pencere
      kutu(s.tas, M, 5, 2.5, 2.3, 0, -0.1, 0, 0xdfe2e2);
      kutu(s.tas, M, 5.04, 0.3, 2.34, 0, 2.02, 0, 0x2b5a92);
      kutu(s.tas, M, 0.85, 1.9, 0.04, -1.5, 0.05, 1.16, 0x59646b);
      kutu(s.tas, M, 1.1, 0.8, 0.04, 0.7, 1, 1.16, 0x2a3840);
      for (const x of [-1.6, 0, 1.6]) {
        const q = yer(o, x, 0);
        s.engeller.push({ x: q[0], z: q[1], r: 1.15, h: 2.4 });
      }
    }
    return true;
  };
  const adaylar: Nokta[] = [];
  for (let x = Math.min(...xs) + 8; x < Math.max(...xs); x += 9)
    for (let z = Math.min(...zs) + 8; z < Math.max(...zs); z += 9) if (burada([x, z]) && icinde([x, z], p)) adaylar.push([x, z]);
  const sira = adaylar
    .map((q) => [q, sabitRastgele(Math.round(q[0] * 5 + q[1] * 17), 3)] as const)
    .sort((a, b) => a[1] - b[1])
    .map(([q]) => q);
  let n1 = 0,
    n2 = 0;
  for (const q of sira) if (n1 < 3 && iskelet(q, n1)) n1++;
  if (n1) for (const q of sira) if (n2 < 7 && yigin(q, sabitRastgele(Math.round(q[0] + q[1] * 3), 5))) n2++;
  return s;
}
