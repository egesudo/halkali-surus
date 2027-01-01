// Dukkan icleri: on alti hazir ic mekan tek dokuda; vitrin camindan arka ve yan duvarda gorunur.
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

const daire = (c: CanvasRenderingContext2D, renk: string, x: number, y: number, r: number, r2 = r) => {
  c.fillStyle = renk;
  c.beginPath();
  c.ellipse(x, y, r, r2, 0, 0, 7);
  c.fill();
};
const raflar = (
  c: CanvasRenderingContext2D,
  n: number,
  ust: number,
  ara: number,
  renk: string,
  f: (y: number, k: number) => void,
) => {
  for (let k = 0; k < n; k++) {
    const y = ust + k * ara;
    f(y, k);
    kutu(c, renk, 6, y, 500, 7);
    kutu(c, "rgba(0,0,0,.3)", 6, y + 7, 500, 5);
  }
};
/** Cam tezgah: ustte urunler, altta govde. */
const tezgah = (c: CanvasRenderingContext2D, govde: string, icerik: (x: number, n: number) => void) => {
  kutu(c, "#cfd8d9", 0, 362, G, 8);
  kutu(c, "#dfe7e6", 0, 370, G, 62);
  for (let x = 24, n = 0; x < G; x += 40, n++) icerik(x, n);
  kutu(c, "rgba(255,255,255,.35)", 0, 372, G, 10);
  kutu(c, govde, 0, 432, G, 80);
};
const karo = (c: CanvasRenderingContext2D, a: string, b: string) => {
  kutu(c, a, 0, 0, G, G);
  c.strokeStyle = b;
  c.lineWidth = 2;
  c.beginPath();
  for (let i = 0; i <= G; i += 32) {
    c.moveTo(i, 0);
    c.lineTo(i, G);
    c.moveTo(0, i);
    c.lineTo(G, i);
  }
  c.stroke();
};
/** Kasap: beyaz karo, cengelde et, cam dolap. */
const kasap: Cizim = (c, r) => {
  karo(c, "#e9ecea", "#c9cfcc");
  kutu(c, "#8b9092", 0, 96, G, 9);
  for (let i = 0; i < 9; i++) {
    const x = 32 + i * 56,
      h = 84 + r(i) * 60;
    kutu(c, "#777c7e", x - 1, 100, 3, 24);
    daire(c, ["#9c2f2c", "#b54a3c", "#8a2226"][i % 3], x, 124 + h / 2, 17 + r(i + 20) * 7, h / 2);
    daire(c, "#ecd8c2", x - 6, 120 + h * 0.4, 5, h * 0.3);
  }
  tezgah(c, "#a01c1c", (x, n) => {
    daire(c, ["#a8322b", "#c76a55", "#8a2226", "#d59a7c"][n % 4], x, 410, 17, 11);
    kutu(c, "#3f7a4a", x - 18, 420, 36, 4);
  });
};
/** Manav: egik kasalarda sebze ve meyve. */
const manav: Cizim = (c, r) => {
  duvar(c, "#dfe6cf", "#8f9a72");
  kutu(c, "#3d6b34", 0, 30, G, 60);
  raflar(c, 4, 200, 92, "#7b5a34", (y, k) => {
    for (let i = 0; i < 5; i++) {
      const renk = ["#c8321f", "#e08a1e", "#5f9a35", "#e3c330", "#7a2f55", "#a8c04a", "#d9562b", "#3f7a33"][
        Math.floor(r(k * 9 + i) * 8)
      ];
      kutu(c, "#9a7444", 10 + i * 100, y - 34, 92, 34);
      for (let j = 0; j < 21; j++) {
        const x = 22 + i * 100 + (j % 7) * 12,
          b = y - 36 - Math.floor(j / 7) * 9;
        daire(c, renk, x, b, 8);
        daire(c, "rgba(255,255,255,.25)", x - 2, b - 3, 2.5);
      }
    }
  });
};
/** Eczane: beyaz dolap, duzenli kutular, kirmizi bant. */
const eczane: Cizim = (c, r) => {
  duvar(c, "#f4f6f6", "#cfd6d6");
  kutu(c, "#c4121d", 0, 24, G, 44);
  raflar(c, 5, 134, 54, "#f7f8f8", (y, k) => {
    kutu(c, "#dde4e4", 6, y - 46, 500, 46);
    for (let x = 12, n = 0; x < 486; n++) {
      const w = 13 + r(k * 30 + n) * 14,
        h = 20 + r(k * 30 + n + 9) * 18;
      kutu(c, ["#ffffff", "#e8f1f4", "#fdf3e3"][n % 3], x, y - h, w, h);
      kutu(
        c,
        ["#2f7fb5", "#c4121d", "#3a9a6a", "#e0a126", "#7a5aa8"][Math.floor(r(k * 30 + n + 4) * 5)],
        x,
        y - h * 0.55,
        w,
        h * 0.25,
      );
      x += w + 2;
    }
  });
  kutu(c, "#eef1f1", 0, 400, G, 12);
  kutu(c, "#dfe4e4", 0, 412, G, 100);
  kutu(c, "#c4121d", 0, 446, G, 10);
};
/** Berber ve kuafor: aynalar, koltuklar. */
const berber: Cizim = (c) => {
  duvar(c, "#d8dcdc", "#9aa3a4");
  for (let i = 0; i < 3; i++) {
    const x = 26 + i * 164;
    kutu(c, "#3a2d24", x, 90, 132, 190);
    const g = c.createLinearGradient(x, 96, x + 120, 270);
    g.addColorStop(0, "#eaf2f4");
    g.addColorStop(1, "#8fa6ae");
    c.fillStyle = g;
    c.fillRect(x + 7, 97, 118, 176);
    kutu(c, "#fff6dc", x + 7, 84, 118, 7);
    kutu(c, "#4b3a2e", x - 8, 292, 148, 12);
    for (let j = 0; j < 6; j++) kutu(c, RENK[(i * 3 + j) % RENK.length], x + 6 + j * 20, 270, 9, 22);
    // Koltuk
    kutu(c, "#1d2022", x + 30, 318, 72, 86);
    kutu(c, "#8c1f24", x + 36, 324, 60, 74);
    kutu(c, "#1d2022", x + 18, 400, 96, 26);
    kutu(c, "#9da3a5", x + 58, 426, 16, 46);
    daire(c, "#7f8688", x + 66, 478, 40, 9);
  }
};
/** Lokanta: duvarda tabak ve fotograf, sicak yemek tezgahi. */
const lokanta: Cizim = (c, r) => {
  karo(c, "#e7dcc6", "#cdbf9f");
  kutu(c, "#7a2f1e", 0, 0, G, 70);
  kutu(c, "#f6e7c4", 30, 92, 200, 150);
  for (let i = 0; i < 7; i++) {
    kutu(c, "#4a3a2c", 44, 106 + i * 19, 90 + r(i) * 40, 7);
    kutu(c, "#a01c1c", 190, 106 + i * 19, 26, 7);
  }
  for (let i = 0; i < 6; i++) {
    const x = 262 + (i % 3) * 82,
      y = 94 + Math.floor(i / 3) * 78;
    kutu(c, "#3a2a1e", x, y, 72, 66);
    daire(c, "#f4f1e8", x + 36, y + 33, 27);
    daire(c, ["#b5622b", "#7c8a3e", "#c9a04a", "#8a2f1e"][Math.floor(r(i + 30) * 4)], x + 36, y + 33, 17);
  }
  // Doner ve bacasi
  kutu(c, "#aeb4b5", 20, 256, 96, 106);
  kutu(c, "#7b3f1f", 48, 270, 40, 88);
  tezgah(c, "#8a8f90", (x, n) => {
    kutu(c, "#b9bfc0", x - 18, 398, 36, 30);
    kutu(c, ["#b5622b", "#d9a441", "#7c8a3e", "#a8322b", "#e8dcb8"][n % 5], x - 15, 401, 30, 20);
  });
};
/** Kafe: kara tahta menu, kahve makinesi, sarkit lambalar. */
const kafe: Cizim = (c, r) => {
  duvar(c, "#6a5443", "#3f3027");
  kutu(c, "#22282a", 40, 70, 300, 150);
  for (let i = 0; i < 12; i++)
    kutu(c, i % 5 ? "#d9d5c6" : "#ffd66b", 60 + (i % 2) * 146, 90 + Math.floor(i / 2) * 21, 60 + r(i) * 56, 6);
  raflar(c, 3, 250, 44, "#a8794a", (y, k) => {
    for (let i = 0; i < 16; i++)
      kutu(c, ["#f1ece0", "#c9a37a", "#58727c", "#e7dfcf"][(i + k) % 4], 360 + (i % 8) * 18, y - 22, 13, 22);
  });
  for (let i = 0; i < 4; i++) {
    kutu(c, "#1b1b1b", 78 + i * 118, 0, 3, 46);
    daire(c, "#ffdf9a", 80 + i * 118, 56, 20, 13);
  }
  kutu(c, "#b9bec0", 210, 290, 120, 72);
  kutu(c, "#2a2d2e", 222, 318, 96, 20);
  tezgah(c, "#5d3b24", (x, n) => {
    kutu(c, ["#7c3f26", "#f0e2c0", "#d98c9a", "#c99a5a"][n % 4], x - 15, 402, 30, 24);
  });
};
/** Kirtasiye: kitap sirtlari, defter, oyuncak. */
const kirtasiye: Cizim = (c, r) => {
  duvar(c, "#e9e4d6", "#b7ad98");
  raflar(c, 6, 110, 74, "#c49a66", (y, k) => {
    for (let x = 10, n = 0; x < 494; n++) {
      const w = 6 + r(k * 70 + n) * 11,
        h = 40 + r(k * 70 + n + 5) * 22;
      kutu(c, RENK[Math.floor(r(k * 70 + n + 11) * RENK.length)], x, y - h, w, h);
      kutu(c, "rgba(255,255,255,.5)", x + 1, y - h * 0.8, w - 2, 5);
      x += w + 1;
    }
  });
};
/** Telefoncu: koyu duvar, isikli goz, kilif askilari. */
const telefon: Cizim = (c, r) => {
  duvar(c, "#24303c", "#141b22");
  kutu(c, "#2f9fd6", 0, 60, G, 6);
  for (let i = 0; i < 48; i++) {
    const x = 20 + (i % 12) * 40,
      y = 86 + Math.floor(i / 12) * 66;
    kutu(c, RENK[Math.floor(r(i) * RENK.length)], x, y, 24, 48);
    daire(c, "#0d1114", x + 6, y + 8, 3.5);
  }
  tezgah(c, "#e6eaec", (x, n) => {
    kutu(c, "#0f1215", x - 10, 392, 20, 34);
    kutu(c, ["#3d8fd0", "#d06a9a", "#58b08a"][n % 3], x - 8, 395, 16, 28);
  });
};
/** Nalbur ve servis: askida alet, lastik, boya tenekesi. */
const nalbur: Cizim = (c, r) => {
  duvar(c, "#8a8f92", "#4d5154");
  for (let i = 0; i < 26; i++) {
    const x = 20 + (i % 13) * 38,
      y = 60 + Math.floor(i / 13) * 84;
    kutu(c, ["#b3202a", "#d9a026", "#2f5d8c", "#2d2f31"][Math.floor(r(i) * 4)], x, y, 9, 34);
    kutu(c, "#c9cdcf", x + 1, y + 34, 7, 26 + r(i + 40) * 12);
  }
  raflar(c, 2, 300, 70, "#5f6467", (y, k) => {
    for (let i = 0; i < 12; i++) {
      kutu(c, RENK[Math.floor(r(k * 20 + i + 60) * RENK.length)], 12 + i * 41, y - 42, 34, 42);
      kutu(c, "#e8e8e4", 12 + i * 41, y - 32, 34, 14);
    }
  });
  for (let i = 0; i < 6; i++) {
    daire(c, "#1b1c1d", 48 + i * 84, 456, 40);
    daire(c, "#7c8285", 48 + i * 84, 456, 20);
  }
};
/** Pastane: pembe duvar, kat kat pasta dolabi. */
const pastane: Cizim = (c, r) => {
  duvar(c, "#f3dfe0", "#cfa9ab");
  raflar(c, 3, 150, 70, "#ffffff", (y, k) => {
    for (let i = 0; i < 6; i++) {
      const x = 48 + i * 84,
        renk = ["#fbf4e6", "#7c3f26", "#e39bb0", "#f2d27a", "#b8d3a0"][Math.floor(r(k * 8 + i) * 5)];
      kutu(c, renk, x - 27, y - 32, 54, 32);
      kutu(c, "rgba(255,255,255,.65)", x - 27, y - 32, 54, 7);
      for (let j = 0; j < 4; j++) daire(c, "#c4121d", x - 20 + j * 13, y - 35, 4);
      kutu(c, "#d8d8d8", x - 32, y - 3, 64, 4);
    }
  });
  tezgah(c, "#9a4a5c", (x, n) => {
    daire(c, ["#d9a441", "#8a5a2a", "#f0dcb0", "#c98a8f"][n % 4], x, 410, 15, 10);
    daire(c, "#5f8a35", x, 403, 4);
  });
};
/** Kuruyemis: cam kavanozlar ve acik cuvallar. */
const kuruyemis: Cizim = (c, r) => {
  duvar(c, "#d9c39a", "#94754a");
  raflar(c, 4, 138, 76, "#6b4626", (y, k) => {
    for (let i = 0; i < 11; i++) {
      const x = 12 + i * 45;
      kutu(
        c,
        ["#c98a4a", "#8a5a2a", "#e3c98a", "#6a7a35", "#a8432e", "#d9b25a"][Math.floor(r(k * 12 + i) * 6)],
        x,
        y - 44,
        36,
        44,
      );
      kutu(c, "rgba(255,255,255,.35)", x + 4, y - 42, 5, 38);
      kutu(c, "#b3202a", x - 1, y - 52, 38, 9);
    }
  });
  for (let i = 0; i < 6; i++) {
    kutu(c, "#b99a68", 12 + i * 84, 440, 74, 72);
    daire(c, ["#c98a4a", "#e3c98a", "#8a5a2a"][i % 3], 49 + i * 84, 440, 37, 15);
  }
};
/** Pet shop: kafesler, mama torbalari, akvaryum. */
const petshop: Cizim = (c, r) => {
  duvar(c, "#d9e8e0", "#93aea4");
  for (let i = 0; i < 4; i++) {
    const x = 20 + i * 122;
    kutu(c, "#2f7fa6", x, 80, 106, 74);
    kutu(c, "#57a9c9", x + 4, 84, 98, 20);
    for (let j = 0; j < 4; j++)
      daire(c, ["#f08a2e", "#f4d34a", "#e04a3a"][j % 3], x + 18 + j * 22, 118 + r(i * 4 + j) * 24, 6, 3.5);
    kutu(c, "#c7b78a", x, 148, 106, 10);
  }
  raflar(c, 3, 260, 84, "#e6ede9", (y, k) => {
    for (let i = 0; i < 8; i++) {
      kutu(c, RENK[Math.floor(r(k * 9 + i + 40) * RENK.length)], 12 + i * 62, y - 62, 50, 62);
      daire(c, "#f6f1e2", 37 + i * 62, y - 34, 15);
      daire(c, "#6a4a2e", 37 + i * 62, y - 31, 7);
    }
  });
};

/** 4 x 4 goz. */
const ICLER = [
    bakkal,
    giyim,
    firin,
    buro,
    kasap,
    manav,
    eczane,
    berber,
    lokanta,
    kafe,
    kirtasiye,
    telefon,
    nalbur,
    pastane,
    kuruyemis,
    petshop,
  ],
  IC: Record<string, Cizim> = {
    market: bakkal,
    bakkal,
    tekel: bakkal,
    firin,
    kasap,
    manav,
    eczane,
    berber,
    kuafor: berber,
    cay: kafe,
    lokanta,
    doner: lokanta,
    pastane,
    kafe,
    kirtasiye,
    telefon,
    petshop,
    emlak: buro,
    terzi: giyim,
    giyim,
    nalbur,
    kuruyemis,
    tamir: nalbur,
    yikama: nalbur,
  };
/** Dukkan turunun ic mekan gozu: tabela ne diyorsa iceride o gorunur. */
export const icMekan = (tur: string) => (IC[tur] ? ICLER.indexOf(IC[tur]) : -1);
export const IC_SUTUN = 4;
export function vitrinCiz(c: CanvasRenderingContext2D) {
  ICLER.forEach((f, i) => {
    const x = (i % IC_SUTUN) * G,
      y = Math.floor(i / IC_SUTUN) * G;
    c.save();
    c.beginPath();
    c.rect(x, y, G, G);
    c.clip();
    c.translate(x, y);
    f(c, (n) => sabitRastgele(n + 1, i + 60));
    c.restore();
  });
}
