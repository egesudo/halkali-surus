// Dukkan icleri: dort hazir ic mekan tek dokuda; vitrin camindan arka ve yan duvarda gorunur.
import { sabitRastgele } from "../../ortak/geo";

/** Bir gozun metre karsiligi: en ve boy. */
export const VITRIN_OLCU = 3.2;
const G = 512,
  RENK = ["#a8322b", "#d8a53a", "#3f7a4a", "#e6e1d3", "#2f5d8c", "#c8683a", "#7c8a3e", "#8c3b5c", "#d9d3b8", "#50606b"];

type Cizim = (c: CanvasRenderingContext2D, r: (n: number) => number) => void;
const kutu = (c: CanvasRenderingContext2D, renk: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = renk;
  c.fillRect(x, y, w, h);
};
const duvar = (c: CanvasRenderingContext2D, ust: string, alt: string) => {
  const g = c.createLinearGradient(0, 0, 0, G);
  g.addColorStop(0, ust);
  g.addColorStop(1, alt);
  c.fillStyle = g;
  c.fillRect(0, 0, G, G);
};
/** Bakkal: bes rafli dolap, yan yana ayni urunler. */
const bakkal: Cizim = (c, r) => {
  duvar(c, "#cfc8b8", "#8d8474");
  for (let k = 0; k < 5; k++) {
    const y = 150 + k * 70;
    kutu(c, "#5b5348", 6, y - 58, 500, 58);
    for (let x = 10, n = 0; x < 496; n++) {
      const t = r(k * 40 + n),
        w = 9 + t * 15,
        h = 26 + r(k * 40 + n + 7) * 26,
        renk = RENK[Math.floor(r(k * 40 + n + 13) * RENK.length)];
      for (let a = 0; a < 2 + Math.floor(t * 4) && x < 496; a++, x += w + 2) {
        kutu(c, renk, x, y - h, w, h);
        kutu(c, "rgba(255,255,255,.55)", x + 1, y - h * 0.68, w - 2, h * 0.26);
        kutu(c, "rgba(0,0,0,.28)", x + w - 2, y - h, 2, h);
      }
      x += 4;
    }
    kutu(c, "#e9e5da", 4, y, 504, 7);
    kutu(c, "rgba(0,0,0,.35)", 4, y + 7, 504, 5);
  }
};
/** Giyim: iki sira aski ve katli kazaklar. */
const giyim: Cizim = (c, r) => {
  duvar(c, "#e2ddd2", "#b3a895");
  for (let k = 0; k < 2; k++) {
    const y = 118 + k * 190;
    for (let x = 16, n = 0; x < 490; n++) {
      const w = 15 + r(k * 60 + n) * 9,
        h = 96 + r(k * 60 + n + 3) * 46;
      kutu(c, RENK[Math.floor(r(k * 60 + n + 9) * RENK.length)], x, y + 8, w, h);
      kutu(c, "rgba(0,0,0,.3)", x + w - 4, y + 10, 4, h - 2);
      kutu(c, "rgba(255,255,255,.14)", x + 2, y + 10, 3, h - 6);
      x += w + 1;
    }
    kutu(c, "#6d6f72", 8, y, 496, 5);
  }
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 4; j++) kutu(c, RENK[Math.floor(r(i * 5 + j + 300) * RENK.length)], 14 + i * 55, 500 - j * 11, 46, 9);
};
/** Firin ve pastane: ahsap raf, yuvarlak ekmekler, cam tezgah. */
const firin: Cizim = (c, r) => {
  duvar(c, "#e8d9b9", "#a98a5c");
  for (let k = 0; k < 4; k++) {
    const y = 160 + k * 64;
    kutu(c, "#7b5330", 10, y - 52, 492, 52);
    for (let x = 30, n = 0; x < 490; x += 31, n++) {
      const t = r(k * 20 + n);
      c.fillStyle = `hsl(${28 + t * 10} ${55 + t * 15}% ${44 + t * 16}%)`;
      c.beginPath();
      c.ellipse(x, y - 12, 14, k % 2 ? 11 : 15, 0, 0, 7);
      c.fill();
      c.fillStyle = "rgba(255,235,190,.35)";
      c.fillRect(x - 7, y - 19, 11, 3);
    }
    kutu(c, "#b98750", 8, y, 496, 8);
  }
  kutu(c, "#d9dcdc", 0, 400, G, 10);
  kutu(c, "#8fa3a6", 0, 410, G, 44);
  for (let i = 0; i < 20; i++) kutu(c, ["#f0e2c0", "#7c3f26", "#d98c9a", "#e9c46a"][i % 4], 12 + i * 25, 430, 19, 18);
  kutu(c, "#6a4a2e", 0, 454, G, 58);
};
/** Buro, kuafor, emlak: pano, cerceveler, banko. */
const buro: Cizim = (c, r) => {
  duvar(c, "#dfe3e2", "#a9afae");
  kutu(c, "#3f6b86", 0, 0, G, 96);
  kutu(c, "#f3f1ea", 40, 34, 250, 30);
  for (let i = 0; i < 10; i++) {
    const x = 26 + (i % 5) * 96,
      y = 124 + Math.floor(i / 5) * 92;
    kutu(c, "#5b4a3b", x, y, 78, 74);
    kutu(c, ["#e8e3d5", "#b7c9d0", "#d6c3a1", "#c5d2b4"][Math.floor(r(i) * 4)], x + 5, y + 5, 68, 64);
    kutu(c, RENK[Math.floor(r(i + 20) * RENK.length)], x + 12, y + 14, 54, 26);
    for (let j = 0; j < 3; j++) kutu(c, "#767a7c", x + 12, y + 47 + j * 7, 30 + r(i * 3 + j) * 24, 3);
  }
  kutu(c, "#8a6844", 60, 380, 392, 12);
  kutu(c, "#a98358", 70, 392, 372, 120);
  kutu(c, "#23272a", 190, 330, 84, 50);
};

/** 2 x 2 goz: bakkal, giyim / firin, buro. */
export function vitrinCiz(c: CanvasRenderingContext2D) {
  [bakkal, giyim, firin, buro].forEach((f, i) => {
    c.save();
    c.beginPath();
    c.rect((i % 2) * G, Math.floor(i / 2) * G, G, G);
    c.clip();
    c.translate((i % 2) * G, Math.floor(i / 2) * G);
    f(c, (n) => sabitRastgele(n + 1, i + 60));
    c.restore();
  });
}
