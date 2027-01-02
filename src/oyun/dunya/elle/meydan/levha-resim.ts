// Meydan hattinin tabela, perde ve levha resimleri: fotograftaki duzene bakarak kodla cizilir.
import { MEYDAN_YERI, type MeydanLevha } from "../levha";

type C = CanvasRenderingContext2D;
type Cizim = (c: C, w: number, h: number) => void;
const DAR = '"Arial Narrow", Arial, sans-serif',
  KALIN = '"Arial Black", Impact, Arial, sans-serif',
  EL = '"Brush Script MT", "Segoe Script", "Snell Roundhand", Georgia, cursive';
const yaz = (
  c: C,
  s: string,
  x: number,
  y: number,
  en: number,
  boy: number,
  renk: string,
  tip = "700",
  aile = DAR,
  hiza: CanvasTextAlign = "center",
) => {
  let p = Math.floor(boy);
  do c.font = `${tip} ${p}px ${aile}`;
  while (c.measureText(s).width > en && --p > 6);
  c.fillStyle = renk;
  c.textAlign = hiza;
  c.textBaseline = "middle";
  c.fillText(s, x, y);
};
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
const yol = (c: C, p: [number, number][], renk: string) => {
  c.fillStyle = renk;
  c.beginPath();
  p.forEach(([x, y]) => c.lineTo(x, y));
  c.closePath();
  c.fill();
};
const cizgi = (c: C, p: [number, number][], renk: string, en: number) => {
  c.strokeStyle = renk;
  c.lineWidth = en;
  c.beginPath();
  p.forEach(([x, y]) => c.lineTo(x, y));
  c.stroke();
};
/** Kemer bicimli yol: alti duz, ustu yarim daire. */
const kemer = (c: C, x: number, y: number, w: number, h: number) => {
  c.beginPath();
  c.moveTo(x, y + h);
  c.lineTo(x, y + w / 2);
  c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
  c.lineTo(x + w, y + h);
  c.closePath();
};
/** Gunes ve tozla solan yuzey: dikey akintilar. */
const eskit = (c: C, w: number, h: number, t: number) => {
  for (let i = 0; i < 26; i++) {
    t = (t * 16807) % 2147483647;
    const x = (t % 1000) / 1000;
    c.globalAlpha = 0.03 + 0.05 * ((t >> 10) % 10) * 0.1;
    kutu(c, x * w, 0, 3 + ((t >> 5) % 20), h, i % 2 ? "#2b2520" : "#ffffff");
  }
  c.globalAlpha = 1;
};
const yildiz = (c: C, x: number, y: number, r: number, don: number, renk: string) =>
  yol(
    c,
    Array.from({ length: 10 }, (_, i): [number, number] => {
      const a = don + (i * Math.PI) / 5,
        q = i % 2 ? r * 0.382 : r;
      return [x + Math.cos(a) * q, y + Math.sin(a) * q];
    }),
    renk,
  );
/** Metro hatti: durak noktalari ve kisa egik adlar. */
const hat = (c: C, x: number, y: number, w: number, ad: string[], renk: string) => {
  cizgi(
    c,
    [
      [x, y],
      [x + w, y],
    ],
    renk,
    12,
  );
  ad.forEach((s, i) => {
    const a = x + (w * i) / (ad.length - 1),
      son = i === ad.length - 1;
    daire(c, a, y, son ? 20 : 14, "#ffffff");
    daire(c, a, y, son ? 12 : 8, son ? "#c8102e" : "#26306a");
    c.save();
    c.translate(a + 2, y - 26);
    c.rotate(-0.62);
    yaz(c, s, 0, 0, 190, son ? 27 : 20, "#ffffff", "700", DAR, "left");
    c.restore();
  });
};
const levha = (c: C, w: number, h: number, zemin: string, ic: Cizim) => {
  c.fillStyle = "#f4f4f2";
  c.beginPath();
  c.roundRect(2, 2, w - 4, h - 4, 18);
  c.fill();
  c.fillStyle = zemin;
  c.beginPath();
  c.roundRect(10, 10, w - 20, h - 20, 14);
  c.fill();
  ic(c, w, h);
};
const sokakAdi = (c: C, w: number, h: number, ad: string) => {
  kutu(c, 0, 0, w, h, "#14397f");
  c.strokeStyle = "#eef1f6";
  c.lineWidth = 4;
  c.strokeRect(7, 7, w - 14, h - 14);
  yaz(c, ad, w / 2, h * 0.42, w - 40, 46, "#ffffff");
  kutu(c, 14, h * 0.7, w - 28, h * 0.2, "#c8102e");
  yaz(c, "HALKALI MERKEZ MAH. · KÜÇÜKÇEKMECE", w / 2, h * 0.8, w - 44, 18, "#ffffff");
};
const CIZIMLER: Record<MeydanLevha, Cizim> = {
  tadim(c, w, h) {
    c.save();
    c.shadowColor = "#5a0508";
    c.shadowOffsetX = c.shadowOffsetY = 5;
    yaz(c, "Tadım Durağı", w / 2, h * 0.54, w - 40, 205, "#d3141c", "italic 700", EL);
    c.restore();
  },
  fit(c, w, h) {
    kutu(c, 0, 0, w, h, "#15130f");
    yaz(c, "Fit Station", w / 2, h * 0.52, w - 60, 104, "#e0b24a", "700", "Georgia, serif");
  },
  dis(c, w, h) {
    kutu(c, 0, 0, w, h, "#eef3f8");
    c.fillStyle = "#1e4fae";
    c.beginPath();
    c.moveTo(60, 40);
    c.bezierCurveTo(20, 20, 20, 80, 42, 100);
    c.bezierCurveTo(50, 150, 62, 150, 70, 108);
    c.bezierCurveTo(78, 150, 92, 150, 98, 100);
    c.bezierCurveTo(122, 80, 120, 20, 80, 40);
    c.closePath();
    c.fill();
    yaz(c, "AĞIZ VE DİŞ", 335, h * 0.33, 390, 66, "#1e4fae", "700", KALIN);
    yaz(c, "SAĞLIĞI POLİKLİNİĞİ", 335, h * 0.72, 390, 48, "#1e4fae");
  },
  led(c, w, h) {
    kutu(c, 0, 0, w, h, "#0a0b0c");
    yaz(c, "HOŞ GELDİNİZ  12:57  26°", w / 2, h / 2 + 3, w - 50, 62, "#ff5a2a", "700", '"Courier New", monospace');
  },
  halkEkmek(c, w, h) {
    kutu(c, 0, 0, w, h, "#b8131f");
    yaz(c, "HALK EKMEK", w / 2, h / 2 + 3, w - 40, 64, "#ffffff", "700", KALIN);
  },
  bufe(c, w, h) {
    kutu(c, 0, 0, w, h, "#6d1410");
    yaz(c, "MEYDAN", w / 2, h * 0.3, w - 40, 58, "#f6e7c4", "700", KALIN);
    yaz(c, "SİMİT · ÇAY · SU", w / 2, h * 0.72, w - 40, 44, "#ffffff");
  },
  metroAd(c, w, h) {
    kutu(c, 0, 0, w, h, "#1d2a63");
    daire(c, 96, h / 2, 70, "#ffffff");
    yaz(c, "M", 96, h / 2 + 6, 120, 110, "#c8102e", "700", KALIN);
    yaz(c, "HALKALI – ÜNİVERSİTE", 630, h * 0.34, 840, 78, "#ffffff", "700", KALIN);
    yaz(c, "M1B METRO İSTASYONU ŞANTİYESİ", 630, h * 0.73, 840, 46, "#cfd6f2");
  },
  perde1(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#c5342f");
    g.addColorStop(1, "#a32724");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    hat(c, 60, 170, w - 190, ["Yenikapı", "Otogar", "Kirazlı", "Fatih Mah.", "Mehmet Akif", "Tema Park", "Halkalı"], "#f0d7d3");
    yaz(c, "YENİKAPI – HALKALI METRO HATTI", 40, 250, w - 80, 42, "#ffffff", "700", KALIN, "left");
    yaz(c, "Halkalı Meydan'a metro geliyor", 40, 312, w - 80, 34, "#ffe3dc", "700", DAR, "left");
    kutu(c, 40, 350, 420, 5, "#f0b7ae");
    eskit(c, w, h, 17);
  },
  perde2(c, w, h) {
    kutu(c, 0, 0, w, h, "#2b4a93");
    c.fillStyle = "#d8443c";
    c.beginPath();
    c.moveTo(w / 2, 330);
    c.bezierCurveTo(60, 210, 130, 90, w / 2, 170);
    c.bezierCurveTo(w - 130, 90, w - 60, 210, w / 2, 330);
    c.fill();
    yaz(c, "HALKALI", w / 2, 205, 250, 52, "#ffffff", "700", KALIN);
    yaz(c, "için çalışıyoruz", w / 2, 250, 230, 34, "#ffffff", "italic 700", EL);
    yaz(c, "İSTANBUL", w / 2, 60, w - 80, 50, "#dfe7fb", "700", KALIN);
    eskit(c, w, h, 31);
  },
  perde3(c, w, h) {
    kutu(c, 0, 0, w, h, "#22242b");
    for (let i = 0; i < 12; i++) {
      c.globalAlpha = 0.08 + i * 0.012;
      yol(
        c,
        [
          [w, 30 + i * 30],
          [w * 0.62, 210],
          [w, 44 + i * 30],
        ],
        "#9fb4d8",
      );
    }
    c.globalAlpha = 1;
    c.lineWidth = 9;
    for (const [r, a] of [
      [150, "#59647a"],
      [118, "#434b5c"],
      [84, "#333a47"],
    ] as const) {
      c.strokeStyle = a;
      c.beginPath();
      c.arc(w * 0.76, 210, r, Math.PI, 0);
      c.stroke();
    }
    yaz(c, "HALKALI", 40, 92, 360, 70, "#ffffff", "700", KALIN, "left");
    yaz(c, "ÜNİVERSİTE", 40, 168, 360, 62, "#ff6a4d", "700", KALIN, "left");
    yaz(c, "İSTASYONU", 40, 240, 360, 62, "#ffffff", "700", KALIN, "left");
    yaz(c, "Tünel ve istasyon yapım işi", 40, 320, 380, 30, "#b9c1d1", "700", DAR, "left");
    eskit(c, w, h, 53);
  },
  perde4(c, w, h) {
    kutu(c, 0, 0, w, h, "#7d2c5f");
    yol(
      c,
      [
        [0, h],
        [0, 250],
        [w, 120],
        [w, h],
      ],
      "#2f6fb0",
    );
    yaz(c, "RAYLARDA", 44, 90, w - 90, 74, "#ffffff", "700", KALIN, "left");
    yaz(c, "YENİ DURAK", 44, 168, w - 90, 74, "#ffd34d", "700", KALIN, "left");
    for (let i = 0; i < 5; i++) {
      c.fillStyle = "#eef2f7";
      c.beginPath();
      c.roundRect(300 + i * 88, 262, 80, 70, 12);
      c.fill();
      kutu(c, 312 + i * 88, 274, 56, 28, "#27405f");
      kutu(c, 300 + i * 88, 312, 80, 8, "#c8102e");
    }
    kutu(c, 280, 340, w - 280, 6, "#1b2c44");
    eskit(c, w, h, 71);
  },
  perde5(c, w, h) {
    kutu(c, 0, 0, w, h, "#f0c419");
    for (let i = -2; i < 14; i++)
      yol(
        c,
        [
          [i * 50, 0],
          [i * 50 + 25, 0],
          [i * 50 - 15, 44],
          [i * 50 - 40, 44],
        ],
        "#1b1b1b",
      );
    yaz(c, "ŞANTİYE ALANI", w / 2, 130, w - 60, 62, "#1b1b1b", "700", KALIN);
    yaz(c, "İZİNSİZ GİRİLMEZ", w / 2, 210, w - 60, 52, "#c8102e", "700", KALIN);
    yaz(c, "Baret, yelek ve iş ayakkabısı zorunludur", w / 2, 290, w - 60, 30, "#1b1b1b");
    eskit(c, w, h, 97);
  },
  bayrak(c, w, h) {
    kutu(c, 0, 0, w, h, "#d3121f");
    // Dikey asilan bayrak: ay ustte, yildiz altinda
    daire(c, w / 2, h * 0.4, w * 0.27, "#ffffff");
    daire(c, w / 2, h * 0.4 + w * 0.068, w * 0.216, "#d3121f");
    yildiz(c, w / 2, h * 0.4 + w * 0.3, w * 0.13, Math.PI / 2, "#ffffff");
    for (let i = 0; i < 9; i++) {
      const g = c.createLinearGradient((i * w) / 9, 0, ((i + 1) * w) / 9, 0);
      g.addColorStop(0, "rgba(70,0,6,.34)");
      g.addColorStop(0.45, "rgba(255,120,110,.16)");
      g.addColorStop(1, "rgba(70,0,6,.30)");
      c.fillStyle = g;
      c.fillRect((i * w) / 9, 0, w / 9 + 1, h);
    }
  },
  flama(c, w, h) {
    kutu(c, 0, 0, w, h, "#8c2048");
    kutu(c, 0, h * 0.72, w, h * 0.28, "#e9c53a");
    daire(c, w / 2, 70, 46, "#ffffff");
    yaz(c, "M", w / 2, 75, 80, 66, "#8c2048", "700", KALIN);
    c.save();
    c.translate(w / 2, h * 0.47);
    c.rotate(-Math.PI / 2);
    yaz(c, "HALKALI", 0, 0, h * 0.42, 56, "#ffffff", "700", KALIN);
    c.restore();
    yaz(c, "MEYDAN", w / 2, h * 0.86, w - 16, 34, "#2b1420", "700", KALIN);
  },
  demir(c, w, h) {
    c.fillStyle = "#1d1f21";
    for (let i = 0; i < 8; i++) {
      c.fillRect((i + 0.5) * (w / 8) - 4, 26, 8, h - 40);
      yol(
        c,
        [
          [(i + 0.5) * (w / 8) - 8, 28],
          [(i + 0.5) * (w / 8), 4],
          [(i + 0.5) * (w / 8) + 8, 28],
        ],
        "#1d1f21",
      );
    }
    for (const y of [44, h - 30]) c.fillRect(0, y, w, 9);
  },
  yesilCit(c, w, h) {
    c.fillStyle = "#1f6b45";
    for (let i = 0; i < 9; i++) c.fillRect((i + 0.5) * (w / 9) - 2.5, 0, 5, h);
    for (let i = 0; i < 6; i++) c.fillRect(0, (i + 0.5) * (h / 6) - 2.5, w, 5);
  },
  camiAd(c, w, h) {
    kutu(c, 0, 0, w, h, "#e7ebee");
    c.strokeStyle = "#2e6a86";
    c.lineWidth = 8;
    c.strokeRect(8, 8, w - 16, h - 16);
    yaz(c, "HALKALI ÇAMLIK", w / 2, h * 0.3, w - 60, 50, "#1d4e68");
    yaz(c, "MEHMET AKİF CAMİİ", w / 2, h * 0.68, w - 60, 76, "#1d4e68", "700", KALIN);
  },
  okulAd(c, w, h) {
    kutu(c, 0, 0, w, h, "#f2f4f5");
    kutu(c, 0, 0, w, 14, "#1f6ea8");
    kutu(c, 0, h - 14, w, 14, "#1f6ea8");
    daire(c, 92, h / 2, 56, "#bcd6e6");
    daire(c, 92, h / 2, 44, "#f2f4f5");
    yildiz(c, 92, h / 2, 30, -Math.PI / 2, "#1f6ea8");
    yaz(c, "İSTANBUL - KÜÇÜKÇEKMECE", 450, 46, 560, 32, "#24485f");
    yaz(c, "BÜYÜK HALKALI", 450, 88, 560, 54, "#123650", "700", KALIN);
    yaz(c, "İLKOKULU", 450, 134, 560, 40, "#123650", "700", KALIN);
  },
  resmi(c, w, h) {
    kutu(c, 0, 0, w, h, "#f1efe9");
    kutu(c, 0, h * 0.34, w, h * 0.32, "#c5202a");
    yaz(c, "RESMİ KURUMDUR", w / 2, h * 0.18, w - 30, 46, "#a5161f", "700", KALIN);
    yaz(c, "ARAÇ PARK EDİLMEZ", w / 2, h * 0.51, w - 30, 46, "#ffffff", "700", KALIN);
    yaz(c, "ARAÇ ÇEKİLİR", w / 2, h * 0.84, w - 30, 46, "#a5161f", "700", KALIN);
  },
  cop(c, w, h) {
    kutu(c, 0, 0, w, h, "#e9f0ea");
    daire(c, w / 2, h * 0.62, 44, "#3f9a4d");
    c.strokeStyle = "#e9f0ea";
    c.lineWidth = 9;
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.arc(w / 2, h * 0.62, 24, i * 2.09, i * 2.09 + 1.5);
      c.stroke();
    }
    yaz(c, "ÇÖPLER BURAYA", w / 2, 26, w - 16, 30, "#2d6f3a", "700", KALIN);
  },
  karo(c, w, h) {
    kutu(c, 0, 0, w, h, "#7d8f7c");
    kutu(c, 22, 22, w - 44, h - 44, "#e9e7df");
    c.strokeStyle = "#b4b9ae";
    c.lineWidth = 4;
    c.strokeRect(34, 34, w - 68, h - 68);
    for (const x of [0.35, 0.65])
      for (let i = 0; i < 4; i++) {
        const y = h * (0.2 + i * 0.2),
          a = w * 0.115,
          b = h * 0.066;
        yol(
          c,
          [
            [w * x - a, y],
            [w * x, y - b],
            [w * x + a, y],
            [w * x, y + b],
          ],
          (i + (x > 0.5 ? 1 : 0)) % 2 ? "#a8b48f" : "#c4463c",
        );
      }
  },
  petek(c, w, h) {
    kemer(c, 2, 2, w - 4, h - 4);
    c.fillStyle = "#f2f0ea";
    c.fill();
    c.save();
    kemer(c, 22, 22, w - 44, h - 44);
    c.clip();
    kutu(c, 0, 0, w, h, "#e6e4dd");
    for (let j = 0; j < 15; j++) for (let i = 0; i < 9; i++) daire(c, 20 + i * 27 + (j % 2) * 13.5, 20 + j * 24, 9.5, "#2a333a");
    c.restore();
  },
  hat1(c, w) {
    daire(c, w / 2, w / 2, w / 2 - 2, "#c9a24a");
    daire(c, w / 2, w / 2, w / 2 - 14, "#17251d");
    yaz(c, "الله", w / 2, w / 2, w * 0.62, 92, "#e2c170", "700", 'Amiri, "Times New Roman", serif');
  },
  hat2(c, w) {
    daire(c, w / 2, w / 2, w / 2 - 2, "#c9a24a");
    daire(c, w / 2, w / 2, w / 2 - 14, "#17251d");
    yaz(c, "محمد", w / 2, w / 2, w * 0.62, 80, "#e2c170", "700", 'Amiri, "Times New Roman", serif');
  },
  parkYasak(c, w, h) {
    kutu(c, 0, 0, w, h, "#eef0f1");
    daire(c, w / 2, h * 0.5, 84, "#c8202c");
    daire(c, w / 2, h * 0.5, 66, "#1b4fa3");
    cizgi(
      c,
      [
        [w / 2 - 50, h / 2 - 50],
        [w / 2 + 50, h / 2 + 50],
      ],
      "#c8202c",
      18,
    );
  },
  durYasak(c, w, h) {
    daire(c, w / 2, h / 2, w / 2 - 2, "#c8202c");
    daire(c, w / 2, h / 2, w / 2 - 22, "#1b4fa3");
    for (const k of [1, -1])
      cizgi(
        c,
        [
          [w / 2 - 56, h / 2 - 56 * k],
          [w / 2 + 56, h / 2 + 56 * k],
        ],
        "#c8202c",
        19,
      );
  },
  hiz30(c, w, h) {
    daire(c, w / 2, h / 2, w / 2 - 2, "#c8202c");
    daire(c, w / 2, h / 2, w / 2 - 24, "#f6f6f4");
    yaz(c, "30", w / 2, h / 2 + 6, w - 70, 104, "#17181a", "700", "Arial, sans-serif");
  },
  sirt(c, w, h) {
    kutu(c, 0, 0, w, h, "#a9aeb1");
    for (let i = 0; i < 10; i++) {
      kutu(c, 0, i * 20, w, 3, "#7f8588");
      kutu(c, 0, i * 20 + 3, w, 3, "#c6cacc");
    }
  },
  yon1(c, w, h) {
    levha(c, w, h, "#14397f", () => {
      yaz(c, "Halkalı Merkez", 30, 74, w - 110, 48, "#ffffff", "700", DAR, "left");
      yaz(c, "Başakşehir", 30, 150, w - 110, 48, "#ffffff", "700", DAR, "left");
      yaz(c, "İkitelli", 30, 226, w - 110, 48, "#ffffff", "700", DAR, "left");
      yaz(c, "↑", w - 50, 150, 60, 120, "#ffffff");
    });
  },
  yon2(c, w, h) {
    levha(c, w, h, "#14397f", () => {
      yaz(c, "Atakent", 30, 74, w - 110, 48, "#ffffff", "700", DAR, "left");
      yaz(c, "Küçükçekmece", 30, 150, w - 110, 48, "#ffffff", "700", DAR, "left");
      yaz(c, "Sefaköy", 30, 226, w - 110, 48, "#ffffff", "700", DAR, "left");
      yaz(c, "→", w - 54, 150, 70, 84, "#ffffff");
    });
  },
  kafes(c, w, h) {
    kutu(c, 0, 0, w, h, "#20272c");
    for (let i = 0; i <= 4; i++) {
      kutu(c, (i * w) / 4 - 5, 0, 10, h, "#6a3f22");
      kutu(c, 0, (i * h) / 4 - 5, w, 10, "#6a3f22");
      for (let j = 0; j <= 4; j++) daire(c, (i * w) / 4, (j * h) / 4, 9, "#7d4d2b");
    }
  },
  adHalkali: (c, w, h) => sokakAdi(c, w, h, "Halkalı Caddesi"),
  camlik(c, w, h) {
    kutu(c, 0, 0, w, h, "#1f6b3a");
    kutu(c, 6, 6, w - 12, 3, "#e9efe6");
    kutu(c, 6, h - 9, w - 12, 3, "#e9efe6");
    yaz(c, "HALKALI ÇAMLIK PARKI", w / 2, 46, w - 40, 40, "#ffffff", "700", DAR);
    yaz(c, "Küçükçekmece", w / 2, 86, w - 120, 26, "#dbe8d6", "600", DAR);
  },
  adOkul: (c, w, h) => sokakAdi(c, w, h, "2. Okul Sokağı"),
};
/** Butun hucreler kendi yerine; tasan cizim kirpilir. */
export function meydanLevhaCiz(c: C) {
  for (const [ad, [x, y, w, h]] of Object.entries(MEYDAN_YERI)) {
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.translate(x, y);
    CIZIMLER[ad as MeydanLevha](c, w, h);
    c.restore();
  }
}
