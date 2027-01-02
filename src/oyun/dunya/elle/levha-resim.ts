// Kavsaktaki tabela ve afislerin resimleri: fotograftaki duzene bakarak kodla cizilir.
import { LEVHA_YERI, type LevhaAdi } from "./levha";

type C = CanvasRenderingContext2D;
type Cizim = (c: C, w: number, h: number) => void;
const yaz = (
  c: C,
  s: string,
  x: number,
  y: number,
  en: number,
  boy: number,
  renk: string,
  tip = "700",
  aile = '"Arial Narrow", Arial, sans-serif',
) => {
  let p = Math.floor(boy);
  do c.font = `${tip} ${p}px ${aile}`;
  while (c.measureText(s).width > en && --p > 6);
  c.fillStyle = renk;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(s, x, y);
};
const SERIF = 'Georgia, "Times New Roman", serif',
  EL = '"Brush Script MT", "Segoe Script", "Snell Roundhand", Georgia, cursive';
const kutu = (c: C, x: number, y: number, w: number, h: number, r: string) => {
  c.fillStyle = r;
  c.fillRect(x, y, w, h);
};
const daire = (c: C, x: number, y: number, r: number, renk: string) => {
  c.fillStyle = renk;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
};
const elips = (c: C, x: number, y: number, a: number, b: number, don: number, renk: string) => {
  c.fillStyle = renk;
  c.beginPath();
  c.ellipse(x, y, a, b, don, 0, 7);
  c.fill();
};
const yol = (c: C, p: [number, number][], renk: string) => {
  c.fillStyle = renk;
  c.beginPath();
  p.forEach(([x, y]) => c.lineTo(x, y));
  c.closePath();
  c.fill();
};
/** Tohumlu sayi: resim her acilista ayni. */
const zar = (t: number) => () => {
  t = (t * 16807) % 2147483647;
  return t / 2147483647;
};
/** Yukaridan asagi dizilen tek tek harfler. */
const dikey = (c: C, w: number, h: number, s: string, renk: (i: number) => string, kenar: string) => {
  const l = [...s],
    a = h / l.length;
  l.forEach((q, i) => {
    if (q === " ") return;
    c.lineJoin = "round";
    c.font = `900 ${Math.min(a * 1.05, w * 1.05)}px Arial, sans-serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.strokeStyle = kenar;
    c.lineWidth = 7;
    c.strokeText(q, w / 2, a * (i + 0.53));
    c.fillStyle = renk(i);
    c.fillText(q, w / 2, a * (i + 0.53));
  });
};
/** Etrafi yaldizli, ustten isik alan kabartma harf. */
const altin = (c: C, s: string, w: number, h: number, aile = SERIF) => {
  const g = c.createLinearGradient(0, h * 0.15, 0, h * 0.85);
  g.addColorStop(0, "#f6dc92");
  g.addColorStop(0.5, "#d9a94a");
  g.addColorStop(1, "#a8742a");
  let p = Math.floor(h * 0.92);
  do c.font = `700 ${p}px ${aile}`;
  while (c.measureText(s).width > w * 0.96 && --p > 6);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = "#3a2410";
  c.fillText(s, w / 2 + 3, h * 0.54 + 3);
  c.fillStyle = g;
  c.fillText(s, w / 2, h * 0.54);
};
/** Yuvarlak yildiz: marketin O harfinin arkasi. */
const yildiz = (c: C, x: number, y: number, r: number, renk: string, n = 12, ic = 0.78) => {
  c.fillStyle = renk;
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (i * Math.PI) / n,
      q = i % 2 ? r * ic : r;
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  c.closePath();
  c.fill();
};
const sokYazi = (c: C, x: number, y: number, b: number) => {
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  // Kirmizi patlama, ortasinda beyaz O; lacivert harfler ustune biner
  yildiz(c, x, y, b * 0.74, "#e0231c", 11, 0.6);
  const harf = (s: string, dx: number, dy: number, don: number, r: string) => {
    c.save();
    c.translate(x + dx, y + dy);
    c.rotate(don);
    c.font = `900 ${b}px "Arial Black", Arial, sans-serif`;
    c.fillStyle = r;
    c.strokeStyle = r;
    c.lineWidth = b * 0.05;
    c.strokeText(s, 0, 0);
    c.fillText(s, 0, 0);
    c.restore();
  };
  harf("Ş", -b * 0.76, b * 0.04, -0.12, "#173a9a");
  harf("K", b * 0.78, b * 0.02, 0.1, "#173a9a");
  daire(c, x, y, b * 0.36, "#ffffff");
  daire(c, x, y, b * 0.17, "#e0231c");
};
/** Tabakta yemek: koyu et, pilav, yesillik. */
const tabak = (c: C, x: number, y: number, r: number, t: number, halka = "#e9e4d8") => {
  const z = zar(t * 977 + 13),
    ana = ["#8a3b1c", "#a5542a", "#c98a3c", "#b5301c", "#d9b46a"][t % 5];
  daire(c, x, y, r, halka);
  daire(c, x, y, r * 0.87, "#f4f0e6");
  daire(c, x, y, r * 0.74, ["#e6d3a8", "#d8b680", "#efe2c2"][t % 3]);
  for (let i = 0; i < 16; i++) {
    const a = z() * 6.3,
      q = z() * r * 0.5;
    c.globalAlpha = 0.9;
    elips(
      c,
      x + Math.cos(a) * q,
      y + Math.sin(a) * q,
      r * (0.1 + z() * 0.13),
      r * (0.05 + z() * 0.07),
      z() * 3,
      i % 4 ? ana : "#5c2411",
    );
  }
  for (let i = 0; i < 7; i++) {
    const a = z() * 6.3,
      q = r * (0.3 + z() * 0.35);
    elips(c, x + Math.cos(a) * q, y + Math.sin(a) * q, r * 0.1, r * 0.05, z() * 3, i % 3 ? "#4f8a2c" : "#d43a22");
  }
  c.globalAlpha = 1;
};
/** Market camindaki acik gri pano: koyu gri kesme resimler. */
const MGRI = "#7f8183",
  MACIK = "#c9c8c5";
const marketPano = (c: C, w: number, h: number, ic: Cizim) => {
  kutu(c, 0, 0, w, h, MACIK);
  c.save();
  ic(c, w, h);
  c.restore();
  c.strokeStyle = "#c2202a";
  c.lineWidth = 9;
  c.strokeRect(4, 4, w - 8, h - 8);
};
const elma = (c: C, x: number, y: number, r: number) => {
  daire(c, x - r * 0.35, y, r * 0.72, MGRI);
  daire(c, x + r * 0.35, y, r * 0.72, MGRI);
  c.strokeStyle = MACIK;
  c.lineWidth = r * 0.12;
  c.beginPath();
  c.arc(x - r * 0.3, y, r * 0.48, 2.4, 4.2);
  c.stroke();
  kutu(c, x - 2, y - r * 1.1, 5, r * 0.45, MGRI);
  elips(c, x + r * 0.35, y - r * 0.95, r * 0.34, r * 0.14, -0.5, MGRI);
};
const kiraz = (c: C, x: number, y: number, r: number) => {
  c.strokeStyle = MGRI;
  c.lineWidth = r * 0.2;
  for (const [dx, dy] of [
    [-1.9, 0],
    [0, 0.5],
    [1.9, 0],
  ]) {
    c.beginPath();
    c.moveTo(x, y - r * 2.4);
    c.quadraticCurveTo(x + dx * r * 0.9, y - r * 2, x + dx * r, y + dy * r);
    c.stroke();
    daire(c, x + dx * r, y + dy * r, r, MGRI);
    daire(c, x + dx * r - r * 0.3, y + dy * r - r * 0.3, r * 0.24, MACIK);
  }
};
const somun = (c: C, x: number, y: number, a: number, b: number) => {
  elips(c, x, y, a, b, -0.12, MGRI);
  c.strokeStyle = MACIK;
  c.lineWidth = b * 0.16;
  for (let i = -1; i <= 1; i++) {
    c.beginPath();
    c.moveTo(x + i * a * 0.45 - b * 0.15, y - b * 0.6);
    c.lineTo(x + i * a * 0.45 + b * 0.25, y + b * 0.1);
    c.stroke();
  }
};
/** Mor bez uzerinde birbirine dolanan ince acik kivrimlar. */
const semsiyeBez = (c: C, w: number, h: number, n: number) => {
  const z = zar(n * 31 + 5);
  kutu(c, 0, 0, w, h, "#43285e");
  c.strokeStyle = "#a88fc4";
  c.lineWidth = 2.6;
  for (let i = 0; i < n; i++) {
    const x = z() * w,
      y = z() * h,
      r = 22 + z() * 34,
      a = z() * 6.3;
    c.beginPath();
    c.ellipse(x, y, r, r * (0.45 + z() * 0.4), a, 0, 4.4 + z() * 1.6);
    c.stroke();
  }
};
/** Belediyenin sokak adi levhasi: kirmizi ust, beyaz alt. */
const sokakAdi = (c: C, w: number, h: number, ad: string) => {
  kutu(c, 0, 0, w, h, "#f4f4f2");
  kutu(c, 5, 5, w - 10, h * 0.62, "#c21722");
  yaz(c, ad, w / 2, h * 0.35, w * 0.9, h * 0.36, "#ffffff", "700");
  yaz(c, "HALKALI MERKEZ MAH.", w / 2, h * 0.81, w * 0.84, h * 0.19, "#1d2f6b", "700");
};
const CIZIMLER: Record<LevhaAdi, Cizim> = {
  cavus: (c, w, h) => altin(c, "ÇAVUŞOĞULLARI", w, h),
  can: (c, w, h) => altin(c, "CAN APARTMANI", w, h),
  canIns: (c, w, h) => dikey(c, w, h, "CAN İNŞ", () => "#d7a23a", "#8a5c17"),
  asgun: (c, w, h) => dikey(c, w, h, "ASGÜN YAPI", (i) => (i < 5 ? "#f4f5f6" : "#2d63b4"), "#3c4550"),
  sok: (c, w, h) => sokYazi(c, w / 2, h / 2, h * 0.64),
  sokPano(c, w, h) {
    kutu(c, 0, 0, w, h, "#f6d51c");
    sokYazi(c, w / 2, h * 0.5, h * 0.46);
    c.strokeStyle = "#c2202a";
    c.lineWidth = 9;
    c.strokeRect(4, 4, w - 8, h - 8);
  },
  taze: (c, w, h) =>
    marketPano(c, w, h, (c, w, h) => {
      c.save();
      c.translate(w * 0.11, h * 0.28);
      c.rotate(-Math.PI / 2);
      yaz(c, "TAZE", 0, 0, h * 0.42, h * 0.14, MGRI, "700");
      c.restore();
      elma(c, w * 0.42, h * 0.32, w * 0.11);
      kiraz(c, w * 0.28, h * 0.72, w * 0.062);
      // Sut kutusu
      c.save();
      c.translate(w * 0.74, h * 0.25);
      c.rotate(-0.16);
      kutu(c, -w * 0.12, -h * 0.08, w * 0.24, h * 0.2, MGRI);
      yol(
        c,
        [
          [-w * 0.12, -h * 0.095],
          [w * 0.12, -h * 0.095],
          [w * 0.07, -h * 0.17],
          [-w * 0.07, -h * 0.17],
        ],
        MGRI,
      );
      daire(c, 0, h * 0.02, w * 0.055, MACIK);
      c.restore();
      // Sut sisesi
      c.save();
      c.translate(w * 0.74, h * 0.72);
      c.rotate(0.22);
      c.fillStyle = MGRI;
      c.beginPath();
      c.roundRect(-w * 0.12, -h * 0.1, w * 0.24, h * 0.36, 20);
      c.fill();
      yol(
        c,
        [
          [-w * 0.12, -h * 0.07],
          [w * 0.12, -h * 0.07],
          [w * 0.055, -h * 0.2],
          [-w * 0.055, -h * 0.2],
        ],
        MGRI,
      );
      kutu(c, -w * 0.065, -h * 0.25, w * 0.13, h * 0.04, MGRI);
      kutu(c, -w * 0.09, h * 0.01, w * 0.05, h * 0.18, MACIK);
      c.restore();
    }),
  hesapli: (c, w, h) =>
    marketPano(c, w, h, (c, w, h) => {
      yaz(c, "HESAPLI", w * 0.52, h * 0.17, w * 0.8, h * 0.16, MGRI, "700");
      // Yogurt kasesi, ekmek, peynir
      yol(
        c,
        [
          [w * 0.08, h * 0.42],
          [w * 0.32, h * 0.42],
          [w * 0.27, h * 0.58],
          [w * 0.13, h * 0.58],
        ],
        MGRI,
      );
      c.strokeStyle = MGRI;
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(w * 0.22, h * 0.42);
      c.lineTo(w * 0.34, h * 0.3);
      c.stroke();
      somun(c, w * 0.68, h * 0.44, w * 0.21, h * 0.1);
      yol(
        c,
        [
          [w * 0.14, h * 0.7],
          [w * 0.62, h * 0.6],
          [w * 0.86, h * 0.72],
          [w * 0.86, h * 0.92],
          [w * 0.18, h * 0.92],
        ],
        MGRI,
      );
      kutu(c, w * 0.15, h * 0.735, w * 0.71, 5, MACIK);
      for (const [x, y, r] of [
        [0.32, 0.83, 0.035],
        [0.52, 0.8, 0.026],
        [0.66, 0.86, 0.04],
        [0.44, 0.88, 0.02],
      ])
        daire(c, w * x, h * y, w * r, MACIK);
    }),
  guvenilir: (c, w, h) =>
    marketPano(c, w, h, (c, w, h) => {
      yaz(c, "GÜVENİLİR", w / 2, h * 0.16, w * 0.88, h * 0.14, MGRI, "700");
      kiraz(c, w * 0.3, h * 0.47, w * 0.068);
      elma(c, w * 0.76, h * 0.42, w * 0.11);
      somun(c, w * 0.72, h * 0.74, w * 0.22, h * 0.1);
      elma(c, w * 0.2, h * 0.8, w * 0.1);
      elma(c, w * 0.4, h * 0.84, w * 0.085);
    }),
  doner(c, w, h) {
    kutu(c, 0, 0, w, h, "#14233c");
    c.strokeStyle = "#c9973c";
    c.lineWidth = 5;
    c.strokeRect(12, 12, w - 24, h - 24);
    yaz(c, "Meşhur", w * 0.4, h * 0.34, w * 0.6, h * 0.34, "#e6bb5c", "italic 700", EL);
    yaz(c, "Döner", w * 0.56, h * 0.68, w * 0.7, h * 0.46, "#e6bb5c", "italic 700", EL);
  },
  yemek(c, w, h) {
    kutu(c, 0, 0, w, h, "#17110f");
    for (let i = 0; i < 10; i++) tabak(c, w * (0.1 + (i % 5) * 0.2), h * (0.26 + Math.floor(i / 5) * 0.48), h * 0.215, i + 1);
  },
  yemekDik(c, w, h) {
    kutu(c, 0, 0, w, h, "#17110f");
    const halka = ["#d43a22", "#e9a51c", "#4f8a2c", "#d43a22", "#e9a51c", "#4f8a2c"];
    for (let i = 0; i < 6; i++) tabak(c, w / 2, h * ((i + 0.5) / 6), w * 0.46, i + 20, halka[i]);
  },
  kart(c, w, h) {
    // Yemek karti cikartmalari
    for (const [s, y, a, b] of [
      ["MULTINET", 0.18, "#f4f6f8", "#26387c"],
      ["SETCARD", 0.5, "#f4f6f8", "#1d57a5"],
      ["PAKET SERVİS", 0.82, "#c2202a", "#ffffff"],
    ] as const) {
      c.fillStyle = a;
      c.beginPath();
      c.roundRect(w * 0.06, h * (y - 0.13), w * 0.88, h * 0.26, 14);
      c.fill();
      yaz(c, s, w / 2, h * y, w * 0.76, h * 0.17, b, "900");
    }
  },
  hediyelik(c, w, h) {
    kutu(c, 0, 0, w, h, "#efe3c8");
    c.strokeStyle = "#7c4a24";
    c.lineWidth = 6;
    c.strokeRect(8, 8, w - 16, h - 16);
    yaz(c, "HEDİYELİK", w / 2, h * 0.33, w * 0.84, h * 0.34, "#6b3a1c", "700", SERIF);
    yaz(c, "ÇİKOLATA", w / 2, h * 0.7, w * 0.84, h * 0.38, "#6b3a1c", "700", SERIF);
  },
  afis(c, w, h) {
    // Iki sutun, dort sira cerceveli et ve yemek resmi; en altta pembe pano
    kutu(c, 0, 0, w, h, "#3a1d18");
    for (let i = 0; i < 8; i++) {
      const x = w * (0.03 + (i % 2) * 0.48),
        y = h * (0.015 + Math.floor(i / 2) * 0.215),
        a = w * 0.46,
        b = h * 0.2;
      kutu(c, x, y, a, b, "#d8c9a8");
      kutu(c, x + 6, y + 6, a - 12, b - 12, ["#7c1f1a", "#9c3420", "#5d1713", "#a84a26"][i % 4]);
      c.save();
      c.beginPath();
      c.rect(x + 6, y + 6, a - 12, b - 12);
      c.clip();
      if (i % 3 === 1) tabak(c, x + a / 2, y + b / 2, b * 0.4, i + 40);
      else {
        const z = zar(i * 331 + 7);
        for (let j = 0; j < 9; j++) {
          const px = x + z() * a,
            py = y + z() * b;
          elips(c, px, py, 30 + z() * 24, 16 + z() * 12, z() * 3, ["#b23a30", "#c65a48", "#8c241e"][j % 3]);
          elips(c, px + 5, py - 3, 14, 4, z() * 3, "#ecc9b4");
        }
      }
      c.restore();
    }
    kutu(c, 0, h * 0.885, w, h * 0.115, "#c9788a");
    yaz(c, "ET ve TAVUK", w / 2, h * 0.945, w * 0.8, h * 0.06, "#ffffff", "900");
  },
  dilim(c, w) {
    const r = w / 2;
    daire(c, r, r, r - 2, "#e8741a");
    daire(c, r, r, r * 0.86, "#fbf4e4");
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2,
        b = ((i + 0.84) / 9) * Math.PI * 2;
      c.fillStyle = i % 2 ? "#f0902a" : "#ea7d1c";
      c.beginPath();
      c.moveTo(r + Math.cos((a + b) / 2) * r * 0.12, r + Math.sin((a + b) / 2) * r * 0.12);
      c.arc(r, r, r * 0.78, a, b);
      c.fill();
    }
  },
  saglikli(c, w, h) {
    kutu(c, 0, 0, w, h, "#f5f6f3");
    elips(c, w * 0.1, h * 0.5, w * 0.055, h * 0.24, 0.5, "#6aa632");
    elips(c, w * 0.145, h * 0.42, w * 0.04, h * 0.2, -0.5, "#8fc44a");
    yaz(c, "Sağlıklı Beslenme", w * 0.59, h * 0.32, w * 0.74, h * 0.34, "#3c7a2a", "700");
    yaz(c, "ve Yaşam Merkezi", w * 0.59, h * 0.7, w * 0.74, h * 0.32, "#d0702a", "700");
  },
  mez(c, w, h) {
    // Cam ustune kesme folyo: zemin saydam
    yaz(c, "MEZ DEKORASYON", w / 2, h * 0.2, w * 0.92, h * 0.26, "#f4f6f8", "900");
    yaz(c, "mutfak ve banyo dolapları", w / 2, h * 0.5, w * 0.92, h * 0.17, "#2c6fc2", "700");
    yaz(c, "vestiyer • gardırop • kapı", w / 2, h * 0.7, w * 0.92, h * 0.15, "#2c6fc2", "700");
    kutu(c, w * 0.04, h * 0.84, w * 0.92, h * 0.05, "#2c6fc2");
  },
  dekor(c, w, h) {
    const z = zar(91);
    kutu(c, 0, 0, w, h, "#a9783f");
    for (let i = 0; i < 46; i++) {
      c.globalAlpha = 0.25;
      kutu(c, 0, z() * h, w, 1 + z() * 2.5, z() > 0.5 ? "#7c5226" : "#c9985a");
    }
    c.globalAlpha = 1;
    for (let i = 1; i < 4; i++) kutu(c, 0, (h * i) / 4, w, 2, "#6b451f");
    yaz(c, "DEKORASYON", w / 2, h * 0.52, w * 0.9, h * 0.62, "#3a2210", "900");
  },
  girilmez(c, w) {
    daire(c, w / 2, w / 2, w / 2 - 1, "#f4f4f2");
    daire(c, w / 2, w / 2, w * 0.475, "#c21722");
    kutu(c, w * 0.17, w * 0.41, w * 0.66, w * 0.18, "#f4f4f2");
  },
  sagaDonulmez(c, w) {
    daire(c, w / 2, w / 2, w / 2 - 1, "#c21722");
    daire(c, w / 2, w / 2, w * 0.4, "#f6f6f3");
    c.strokeStyle = "#151515";
    c.lineWidth = w * 0.085;
    c.beginPath();
    c.moveTo(w * 0.4, w * 0.74);
    c.lineTo(w * 0.4, w * 0.46);
    c.quadraticCurveTo(w * 0.4, w * 0.38, w * 0.48, w * 0.38);
    c.lineTo(w * 0.58, w * 0.38);
    c.stroke();
    yol(
      c,
      [
        [w * 0.57, w * 0.26],
        [w * 0.57, w * 0.5],
        [w * 0.74, w * 0.38],
      ],
      "#151515",
    );
    c.strokeStyle = "#c21722";
    c.lineWidth = w * 0.08;
    c.beginPath();
    c.moveTo(w * 0.22, w * 0.22);
    c.lineTo(w * 0.78, w * 0.78);
    c.stroke();
  },
  tekYon(c, w, h) {
    kutu(c, 0, 0, w, h, "#f4f4f2");
    kutu(c, 5, 5, w - 10, h - 10, "#1c4fa8");
    yol(
      c,
      [
        [0.1, 0.42],
        [0.66, 0.42],
        [0.66, 0.2],
        [0.92, 0.5],
        [0.66, 0.8],
        [0.66, 0.58],
        [0.1, 0.58],
      ].map(([x, y]): [number, number] => [x * w, y * h]),
      "#f4f4f2",
    );
  },
  okulYazi(c, w, h) {
    kutu(c, 0, 0, w, h, "#f2c21c");
    yaz(c, "OKUL TAŞITI", w / 2, h / 2 + 2, w * 0.9, h * 0.8, "#161616", "900");
  },
  kirmiziP(c, w, h) {
    kutu(c, 0, 0, w, h, "#f4f4f2");
    yaz(c, "P", w / 2, h * 0.53, w, h * 0.95, "#c21722", "900");
  },
  semsiye(c, w, h) {
    semsiyeBez(c, w, h, 46);
  },
  semsiyeEtek(c, w, h) {
    semsiyeBez(c, w, h, 9);
    elips(c, w * 0.5, h * 0.5, w * 0.1, h * 0.4, 0, "#2a1a3c");
    yaz(c, "Meşhur Döner", w * 0.5, h * 0.52, w * 0.17, h * 0.42, "#e6bb5c", "italic 700", EL);
  },
  ibre(c, w, h) {
    // Ibreli dal: orta sap, iki yana kisa dallar, ustunde sik igneler
    const z = zar(4711),
      igne = (x: number, y: number, a: number, L: number) => {
        c.strokeStyle = ["#26382a", "#314735", "#3d533e", "#4d6049", "#2b3e2c"][Math.floor(z() * 5)];
        c.lineWidth = 2.6;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L);
        c.stroke();
      },
      dal = (x: number, y: number, a: number, L: number, q: number) => {
        c.strokeStyle = "#5c4a3b";
        c.lineWidth = q;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L);
        c.stroke();
        for (let t = 0.08; t <= 1; t += 2.1 / L)
          for (const yn of [-1, 1])
            igne(x + Math.cos(a) * L * t, y + Math.sin(a) * L * t, a + yn * (0.5 + z() * 0.7), 13 + z() * 9);
      };
    dal(w / 2, h, -Math.PI / 2, h * 0.9, 5);
    for (let i = 0; i < 9; i++)
      for (const yn of [-1, 1])
        dal(w / 2, h * (0.94 - i * 0.088), -Math.PI / 2 + yn * (0.95 - i * 0.03), w * (0.47 - i * 0.034) * (0.8 + z() * 0.3), 3);
  },
  yaprak(c, w, h) {
    const z = zar(77);
    for (let i = 0; i < 150; i++) {
      const a = z() * 6.3,
        q = Math.sqrt(z());
      elips(
        c,
        w / 2 + Math.cos(a) * q * w * 0.45,
        h / 2 + Math.sin(a) * q * h * 0.42,
        7 + z() * 4,
        3.4 + z() * 2,
        z() * 3,
        ["#4b6b2a", "#5d8034", "#3c5a24", "#6f8f3e", "#82a04c"][i % 5],
      );
    }
  },
  adArifbey: (c, w, h) => sokakAdi(c, w, h, "ARİFBEY CADDESİ"),
  adKaradut: (c, w, h) => sokakAdi(c, w, h, "1. KARADUT SOKAĞI"),
  bilgi(c, w, h) {
    kutu(c, 0, 0, w, h, "#a9c6d8");
    kutu(c, 10, 10, w - 20, h * 0.2, "#2f6f9e");
    yaz(c, "DUYURU", w / 2, h * 0.125, w * 0.8, h * 0.13, "#ffffff", "900");
    for (let i = 0; i < 6; i++) {
      const x = w * (0.08 + (i % 2) * 0.45),
        y = h * (0.27 + Math.floor(i / 2) * 0.235);
      kutu(c, x, y, w * 0.39, h * 0.2, ["#f4f2ea", "#f0dc8c", "#f6f6f4"][i % 3]);
      for (let j = 0; j < 4; j++) kutu(c, x + 8, y + 10 + j * 12, w * (0.3 - (j % 2) * 0.08), 4, "#6c7278");
    }
  },
  tadilat(c, w, h) {
    kutu(c, 0, 0, w, h, "#f4f4f0");
    kutu(c, 0, 0, w, h * 0.3, "#c21722");
    yaz(c, "DİKKAT", w / 2, h * 0.16, w * 0.8, h * 0.24, "#ffffff", "900");
    yaz(c, "İNŞAAT ALANI", w / 2, h * 0.5, w * 0.88, h * 0.24, "#1b1b1b", "900");
    yaz(c, "GİRMEK YASAKTIR", w / 2, h * 0.78, w * 0.88, h * 0.18, "#1b1b1b", "900");
  },
  perde(c, w, h) {
    for (let i = 0; i < 16; i++) kutu(c, (i * w) / 16, 0, w / 16 + 1, h, ["#8a5a4a", "#d9a7a4", "#6d4034", "#e6c9bf"][i % 4]);
    for (let i = 0; i < 16; i++) {
      c.globalAlpha = 0.18;
      kutu(c, (i * w) / 16, 0, w / 40, h, "#1d0f0a");
    }
    c.globalAlpha = 1;
  },
};
/** Butun hucreler kendi yerine; tasan cizim kirpilir. */
export function elleLevhaCiz(c: C) {
  for (const [ad, [x, y, w, h]] of Object.entries(LEVHA_YERI)) {
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.translate(x, y);
    CIZIMLER[ad as LevhaAdi](c, w, h);
    c.restore();
  }
}
