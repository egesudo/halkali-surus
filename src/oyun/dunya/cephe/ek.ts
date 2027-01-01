// Sinifa ozgu cephe ekleri: bant, dikey serit, sacak, soyulan boru ve kablo. Hepsi kutudur, yeni cizim cagrisi getirmez.
import * as THREE from "three";
import { sabitRastgele } from "../../../ortak/geo";
import { tohum } from "../../../ortak/sinif";
import type { BinaPlani, Cephe } from "../plan";

/** Cephe duzleminde kutu: orta x, orta y, yuzden disari orta, en, boy, derinlik. */
export type KutuKoy = (x: number, y: number, o: number, w: number, h: number, d: number, renk: THREE.Color) => void;
const SIYAH = new THREE.Color(0x26282a),
  BEYAZ = new THREE.Color(0xe9e7e1),
  GRI = new THREE.Color(0x85888a),
  PIS_SU = new THREE.Color(0x6f6d68);

/** Bolme sinirlari: iki yaninda da balkon olmayanlar. */
function araliklar(c: Cephe): number[] {
  return Array.from({ length: c.n + 1 }, (_, j) => c.bosluk + j * c.bolme).filter(
    (x) => x > 0.3 && x < c.L - 0.3 && !c.balkonlar.some((b) => b.x0 < x + 0.3 && b.x1 > x - 0.3),
  );
}
/** Boyu `bolumler` disinda kalan yatay parcalar. */
function yatay(L: number, kes: [number, number][]): [number, number][] {
  const s: [number, number][] = [];
  let x = 0;
  for (const [a, b] of [...kes].sort((p, q) => p[0] - q[0])) {
    if (a > x + 0.2) s.push([x, a]);
    x = Math.max(x, b);
  }
  if (L > x + 0.2) s.push([x, L]);
  return s;
}

export function cepheEki(p: BinaPlani, c: Cephe, ci: number, koy: KutuKoy) {
  if (c.tur === "bitisik" || c.L < 2.6) return;
  const st = (t: number) => sabitRastgele(tohum(p.i, 0) + p.renk, 900 + t),
    r = (t: number) => sabitRastgele(p.i, 1900 + ci * 41 + t),
    vurgu = new THREE.Color(p.vurgu),
    renk = new THREE.Color(p.renk),
    acik = renk.clone().multiplyScalar(0.82),
    alt = c.iceri || p.dukkan ? p.zeminH : 0.05,
    ustKatlar = Array.from({ length: Math.max(0, p.kat - 1) }, (_, i) => p.zeminH + i * p.katH),
    giris = c.acikliklar.find((q) => q.t === "giris" && !q.kat),
    /** Giris ustunde sacak, onde iki ayak. */
    sacak = (w: number, d: number, renk: THREE.Color, ayak = true) => {
      if (!giris || p.taban) return;
      const x = (giris.x0 + giris.x1) / 2,
        y = giris.y1 + 0.32;
      if (x - w / 2 < 0.1 || x + w / 2 > c.L - 0.1) w = giris.x1 - giris.x0 + 0.5;
      koy(x, y, d / 2 - c.iceri, w, 0.2, d, renk);
      if (ayak && !p.basamak)
        for (const s of [-1, 1]) koy(x + s * (w / 2 - 0.15), y / 2, d - 0.15 - c.iceri, 0.12, y - 0.2, 0.12, GRI);
    },
    serit = (w: number, d: number, renk: THREE.Color, y0 = alt, her = 1) =>
      araliklar(c).forEach((x, i) => {
        if (i % her === 0) koy(x, (y0 + p.h) / 2, d / 2, w, p.h - y0, d, renk);
      }),
    ustBant = (h: number, d: number, renk: THREE.Color) => koy(c.L / 2, p.h - h / 2, d / 2, c.L + 2 * d, h, d, renk),
    /** Pencere dizisinin altindaki renkli bant. */
    altBant = (renk: THREE.Color, y: number, h: number) => {
      for (const f of ustKatlar) koy(c.L / 2, f + y, 0.03, c.L + 0.04, h, 0.06, renk);
    };
  switch (p.sinif) {
    case "yeniApartman":
      if (c.tur === "sokak" && st(1) < 0.6) serit(0.34, 0.07, vurgu, alt, 2);
      if (p.cati === "teras") ustBant(0.3, 0.1, BEYAZ);
      break;
    case "site":
      serit(st(1) < 0.5 ? 0.5 : 0.26, 0.12, vurgu, alt, 1 + Math.floor(st(2) * 2));
      ustBant(0.5, 0.16, st(3) < 0.5 ? vurgu : BEYAZ);
      sacak(3.4, 1.9, SIYAH);
      break;
    case "topluKonut":
      if (st(1) < 0.7) serit(0.9, 0.05, vurgu, alt, 3);
      sacak(2.4, 1.3, acik, false);
      break;
    case "okul":
      altBant(vurgu, 0.5, 0.62);
      ustBant(0.35, 0.12, BEYAZ);
      sacak(4.2, 2.2, vurgu);
      break;
    case "universite":
      serit(0.5, 0.2, acik);
      ustBant(0.7, 0.28, acik);
      for (const f of ustKatlar.slice(0, 1)) koy(c.L / 2, f, 0.1, c.L + 0.1, 0.3, 0.2, acik);
      sacak(4.6, 2.4, acik);
      break;
    case "hastane":
      altBant(BEYAZ, 0.42, 0.7);
      ustBant(0.9, 0.14, vurgu);
      if (ustKatlar.length) koy(c.L / 2, p.zeminH - 0.1, 0.06, c.L + 0.1, 0.5, 0.12, vurgu);
      sacak(5.4, 3, BEYAZ);
      break;
    case "isMerkezi":
      serit(0.12, 0.22, vurgu);
      ustBant(0.8, 0.24, vurgu);
      sacak(3.6, 1.8, SIYAH, false);
      break;
    case "carsi":
      if (c.tur === "sokak") koy(c.L / 2, p.zeminH - 0.28, 0.14 - c.iceri, c.L, 0.72, 0.28, vurgu);
      ustBant(0.45, 0.18, acik);
      break;
    case "sanayi":
      ustBant(0.34, 0.14, vurgu);
      if (p.kaplama === 6) serit(0.16, 0.05, acik, 0.05);
      break;
    default:
      break;
  }
  // Eskime: dis tesisat ve kablolar
  if (p.taban || p.kat < 2 || !["eskiApartman", "topluKonut", "tekKat"].includes(p.sinif)) return;
  if (c.tur === "arka" && r(1) < 0.3 + 0.3 * p.yas) {
    const l = araliklar(c),
      x = l[Math.floor(r(2) * l.length)];
    if (x !== undefined && !c.acikliklar.some((q) => q.x0 < x + 0.12 && q.x1 > x - 0.12)) {
      koy(x, (p.h + 0.9) / 2, 0.07, 0.11, p.h + 0.7, 0.11, PIS_SU);
      for (const f of ustKatlar) if (r(10 + Math.round(f)) < 0.7) koy(x + 0.35, f + 0.34, 0.06, 0.6, 0.07, 0.07, PIS_SU);
    }
  }
  if (c.tur === "sokak" && p.yas > 0 && r(3) < 0.5 && p.sinif === "eskiApartman") {
    // Kablo demeti zemin katin ustunden gecer, bir kolu yukari cikar; balkon dosemesine girmez
    const y = p.zeminH + 0.32,
      kes = c.balkonlar.filter((b) => b.y < y && b.y + 1.1 > y).map((b): [number, number] => [b.x0 - 0.05, b.x1 + 0.05]);
    for (const [a, b] of yatay(c.L, [
      ...kes,
      ...c.acikliklar.filter((q) => q.y0 < y && q.y1 > y).map((q): [number, number] => [q.x0, q.x1]),
    ]))
      for (const [o, d] of [
        [0, 0.022],
        [0.05, 0.014],
      ])
        koy((a + b) / 2, y + o, 0.03, b - a, d, d, SIYAH);
    const x = araliklar(c)[0];
    if (x !== undefined) koy(x + 0.12, (y + p.h) / 2, 0.025, 0.018, p.h - y - 0.3, 0.018, SIYAH);
  }
}
