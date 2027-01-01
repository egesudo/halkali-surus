// Dukkan yuzleri: ture gore simge, dort tabela bicimi, vitrin cami yazilari, afis ve kaldirim tahtasi cizimleri.
import { TABELALAR, TURLER } from "../../ortak/dukkan";
import { sadeHarf } from "../../ortak/yer";
import { ACIL } from "./dukkanlar";

type C = CanvasRenderingContext2D;
export type Yazi = (c: C, s: string, x: number, y: number, en: number, b: number, f: string) => void;
/** Tabela hucresi: piksel. En-boy orani golgelendiricide korunur. */
export const TABELA_HUCRE = [768, 142] as const;

const hex = (r: number) => `#${r.toString(16).padStart(6, "0")}`,
  koyult = (r: number, k: number) =>
    `rgb(${[16, 8, 0].map((b) => Math.max(0, Math.min(255, Math.round(((r >> b) & 255) * k)))).join(",")})`,
  parlak = (r: number) => (0.3 * (r >> 16) + 0.6 * ((r >> 8) & 255) + 0.1 * (r & 255)) / 255;

/** Birim karede (-1..1) cokgen, daire ve cizgi: simgeler bunlardan kurulur. */
const kalem = (c: C) => ({
  p: (...n: number[]) => {
    c.beginPath();
    for (let i = 0; i < n.length; i += 2) c.lineTo(n[i], n[i + 1]);
    c.closePath();
    c.fill();
  },
  d: (x: number, y: number, r: number, r2 = r) => {
    c.beginPath();
    c.ellipse(x, y, r, r2, 0, 0, 7);
    c.fill();
  },
  c: (k: number, ...n: number[]) => {
    c.lineWidth = k;
    c.beginPath();
    for (let i = 0; i < n.length; i += 2) c.lineTo(n[i], n[i + 1]);
    c.stroke();
  },
  y: (k: number, x: number, y: number, r: number, a = 0, b = 7) => {
    c.lineWidth = k;
    c.beginPath();
    c.arc(x, y, r, a, b);
    c.stroke();
  },
  k: (x: number, y: number, w: number, h: number) => c.fillRect(x, y, w, h),
});
type K = ReturnType<typeof kalem>;
const sepet = (k: K) => {
  k.c(0.14, -0.95, -0.6, -0.65, -0.6, -0.35, 0.35, 0.65, 0.35);
  k.p(-0.58, -0.4, 0.9, -0.4, 0.7, 0.15, -0.42, 0.15);
  k.d(-0.2, 0.68, 0.15);
  k.d(0.5, 0.68, 0.15);
};
const bardak = (k: K) => {
  k.p(-0.6, -0.25, 0.45, -0.25, 0.3, 0.6, -0.45, 0.6);
  k.y(0.12, 0.5, 0.08, 0.22, -1.6, 1.6);
  k.c(0.1, -0.35, -0.45, -0.25, -0.65, -0.35, -0.85);
  k.c(0.1, 0.1, -0.45, 0.2, -0.65, 0.1, -0.85);
  k.k(-0.75, 0.68, 1.4, 0.12);
};
const SIMGE: Record<string, (k: K) => void> = {
  market: sepet,
  bakkal: sepet,
  firin: (k) => {
    // Simit: susam delikli halka
    k.y(0.38, 0, 0, 0.62);
  },
  kasap: (k) => {
    k.p(-0.9, -0.5, 0.35, -0.5, 0.35, 0.25, -0.75, 0.25);
    k.k(0.35, -0.42, 0.6, 0.2);
  },
  manav: (k) => {
    k.d(0, 0.18, 0.62, 0.6);
    k.c(0.12, 0, -0.35, 0.08, -0.8);
    k.p(0.1, -0.5, 0.6, -0.85, 0.5, -0.4);
  },
  eczane: (k) => {
    k.k(-0.55, -0.85, 0.26, 1.7);
    for (const y of [-0.85, -0.13, 0.59]) k.k(-0.55, y, 1.15, 0.26);
  },
  berber: (k) => {
    k.y(0.13, -0.5, 0.55, 0.25);
    k.y(0.13, 0.5, 0.55, 0.25);
    k.c(0.16, -0.38, 0.35, 0.5, -0.85);
    k.c(0.16, 0.38, 0.35, -0.5, -0.85);
  },
  cay: (k) => {
    // Ince belli
    k.p(-0.4, -0.8, 0.4, -0.8, 0.22, -0.1, 0.42, 0.45, 0.28, 0.65, -0.28, 0.65, -0.42, 0.45, -0.22, -0.1);
    k.d(0, 0.78, 0.75, 0.12);
  },
  lokanta: (k) => {
    k.c(0.16, -0.4, 0.85, -0.4, -0.2);
    for (const x of [-0.62, -0.4, -0.18]) k.c(0.1, x, -0.85, x, -0.2);
    k.c(0.1, -0.67, -0.2, -0.13, -0.2);
    k.c(0.16, 0.45, 0.85, 0.45, -0.1);
    k.d(0.45, -0.42, 0.24, 0.42);
  },
  doner: (k) => {
    k.p(-0.55, -0.6, 0.55, -0.6, 0.28, 0.6, -0.28, 0.6);
    k.c(0.1, 0, -0.95, 0, 0.95);
    k.k(-0.5, 0.75, 1, 0.12);
  },
  pastane: (k) => {
    k.p(-0.8, 0.1, 0.8, -0.35, 0.8, 0.7, -0.8, 0.7);
    k.d(0.35, -0.5, 0.2);
  },
  kafe: bardak,
  kirtasiye: (k) => {
    k.p(-0.85, 0.85, -0.7, 0.35, 0.5, -0.85, 0.85, -0.5, -0.35, 0.7);
  },
  telefon: (k) => {
    k.k(-0.45, -0.9, 0.9, 1.8);
  },
  tekel: (k) => {
    k.p(-0.16, -0.9, 0.16, -0.9, 0.16, -0.4, 0.36, -0.05, 0.36, 0.9, -0.36, 0.9, -0.36, -0.05, -0.16, -0.4);
  },
  petshop: (k) => {
    k.d(0, 0.35, 0.45, 0.38);
    for (const [x, y] of [
      [-0.62, -0.1],
      [-0.25, -0.5],
      [0.25, -0.5],
      [0.62, -0.1],
    ])
      k.d(x, y, 0.18, 0.24);
  },
  emlak: (k) => {
    k.p(0, -0.85, 0.95, 0, 0.65, 0, 0.65, 0.8, 0.18, 0.8, 0.18, 0.25, -0.18, 0.25, -0.18, 0.8, -0.65, 0.8, -0.65, 0, -0.95, 0);
  },
  terzi: (k) => {
    k.k(-0.45, -0.85, 0.9, 0.24);
    k.k(-0.45, 0.6, 0.9, 0.24);
    k.k(-0.28, -0.55, 0.56, 1.1);
    k.c(0.08, 0.28, 0.3, 0.85, 0.05, 0.6, -0.6);
  },
  giyim: (k) => {
    k.p(
      -0.35,
      -0.75,
      0.35,
      -0.75,
      0.95,
      -0.3,
      0.68,
      0.08,
      0.45,
      -0.08,
      0.45,
      0.8,
      -0.45,
      0.8,
      -0.45,
      -0.08,
      -0.68,
      0.08,
      -0.95,
      -0.3,
    );
  },
  nalbur: (k) => {
    k.p(-0.75, -0.8, 0.45, -0.8, 0.75, -0.45, 0.45, -0.35, -0.75, -0.35);
    k.k(-0.28, -0.35, 0.26, 1.2);
  },
  kuruyemis: (k) => {
    for (const [x, y] of [
      [-0.4, 0.35],
      [0.4, 0.35],
      [0, -0.35],
    ])
      k.d(x, y, 0.3, 0.44);
  },
  yikama: (k) => {
    k.p(0, -0.9, 0.5, 0, 0.52, 0.3, 0.3, 0.68, 0, 0.8, -0.3, 0.68, -0.52, 0.3, -0.5, 0);
  },
};
SIMGE.kuafor = SIMGE.berber;
SIMGE.tamir = (k) => {
  k.y(0.3, 0, 0, 0.5);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    k.c(0.24, Math.cos(a) * 0.6, Math.sin(a) * 0.6, Math.cos(a) * 0.92, Math.sin(a) * 0.92);
  }
};
export const simgeVar = (ad: string) => ad in SIMGE;
function simge(c: C, ad: string, x: number, y: number, s: number, renk: string) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = c.strokeStyle = renk;
  SIMGE[ad]?.(kalem(c));
  c.restore();
}

/** i. tabela: ture gore simge, sirasina gore dort bicimden biri. Ilk ve son sutun duz kalir: genis dukkanda kenar oradan uzar. */
export function tabelaCiz(c: C, i: number, w: number, h: number, yazi: Yazi) {
  const [metin, r, tur] = TABELALAR[i],
    [ad, alt] = metin.split("|");
  yuzCiz(c, ad, alt, r, tur, i * 5 + tur * 3, w, h, yazi);
}
/** Gercek adli tabela ya da kamu levhasi. Turu addan anlasilmiyorsa altina turu yazilir; rengi ve bicimi addan gelir. */
export function adLevhasiCiz(c: C, ad: string, tur: number, w: number, h: number, yazi: Yazi) {
  const buyuk = ad.toLocaleUpperCase("tr");
  if (tur < 0) {
    const acil = tur === ACIL;
    c.fillStyle = acil ? "#c4121d" : "#f4f3ee";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = acil ? "#fbfaf5" : "#1b3f7a";
    c.lineWidth = 3;
    c.strokeRect(6, 6, w - 12, h - 12);
    return satirla(c, buyuk, w, h, yazi, acil ? "#fbfaf5" : "#1b3f7a");
  }
  const t = TURLER[tur],
    z = [...ad].reduce((a, k) => (a * 31 + k.charCodeAt(0)) >>> 0, 7),
    tr = TUR_ADI[t.ad] ?? t.yan,
    kok = sadeHarf(tr).slice(0, 5);
  yuzCiz(c, buyuk, sadeHarf(ad).includes(kok) ? "" : tr, t.tabela[z % t.tabela.length][1], tur, z >>> 4, w, h, yazi);
}
/** Yan tabeladaki kisaltma yerine yazilan tur adi. */
const TUR_ADI: Record<string, string> = { eczane: "ECZANE", telefon: "TELEFON" };
/** Uzun adi iki satira boler. */
function satirla(c: C, s: string, w: number, h: number, yazi: Yazi, renk: string) {
  const k = s.split(" ");
  if (s.length < 24 || k.length < 2) return yazi(c, s, w / 2, h / 2 + 2, w - 36, h * 0.5, renk);
  let en = 1;
  for (let i = 1; i < k.length; i++) {
    const fark = (n: number) => Math.abs(k.slice(0, n).join(" ").length - s.length / 2);
    if (fark(i) < fark(en)) en = i;
  }
  yazi(c, k.slice(0, en).join(" "), w / 2, h * 0.31, w - 30, h * 0.36, renk);
  yazi(c, k.slice(en).join(" "), w / 2, h * 0.71, w - 30, h * 0.36, renk);
}
function yuzCiz(c: C, ad: string, alt: string, r: number, tur: number, sira: number, w: number, h: number, yazi: Yazi) {
  const t = TURLER[tur].ad,
    acik = parlak(r) > 0.62,
    bicim = t === "eczane" ? 1 : sira % 4,
    sx = h * 0.62,
    ox = (w + sx * 1.5) / 2,
    en = w - sx * 2.3;
  let ana = acik ? "#1d1d1d" : "#fbfaf5",
    ikinci = acik ? "#333333" : "#f3e9c8",
    im = ana;
  if (bicim === 1) {
    c.fillStyle = "#f3f0e6";
    c.fillRect(0, 0, w, h);
    c.fillStyle = acik ? koyult(r, 0.7) : hex(r);
    c.fillRect(0, h - 16, w, 16);
    ana = im = acik ? koyult(r, 0.55) : hex(r);
    ikinci = "#4a4a48";
  } else if (bicim === 2) {
    c.fillStyle = "#1f2226";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#2b2f34";
    for (let y = 10; y < h; y += 22) c.fillRect(0, y, w, 2);
    c.fillStyle = acik ? hex(r) : koyult(r, 1.7);
    c.fillRect(0, h - 9, w, 5);
    im = acik ? hex(r) : koyult(r, 2.1);
    ana = "#fff6e2";
    ikinci = "#cfc8b6";
  } else {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, hex(r));
    g.addColorStop(1, koyult(r, 0.74));
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    if (bicim === 3) {
      // Capraz bantlar ve acik renk serit
      c.fillStyle = "rgba(255,255,255,.10)";
      for (const x of [0.66, 0.78, 0.9]) {
        c.beginPath();
        for (const [a, b] of [
          [x * w, h],
          [x * w + 40, h],
          [x * w + 40 + h * 0.5, 0],
          [x * w + h * 0.5, 0],
        ])
          c.lineTo(Math.min(w - 4, a), b);
        c.fill();
      }
      c.fillStyle = acik ? "#1d1d1d" : "#ffd23e";
      c.fillRect(0, 0, w, 9);
      if (!acik) im = "#ffd23e";
    }
  }
  const sy = h * (bicim === 1 ? 0.45 : 0.5);
  if (bicim === 0) {
    c.fillStyle = acik ? "#1d1d1d" : "#fbfaf5";
    c.beginPath();
    c.arc(sx * 0.95, sy, sx * 0.64, 0, 7);
    c.fill();
    im = hex(r);
  }
  simge(c, t, sx * 0.95, sy, sx * (bicim === 0 ? 0.4 : 0.52), im);
  const y1 = sy - (alt ? h * 0.12 : 0) + 3,
    B = h * (alt ? 0.5 : 0.62);
  if (bicim !== 1) {
    // Kabartma harf: arkada koyu golge
    c.globalAlpha = 0.45;
    yazi(c, ad, ox + 4, y1 + 4, en, B, acik ? "#ffffff" : "#000000");
    c.globalAlpha = 1;
  }
  yazi(c, ad, ox, y1, en, B, ana);
  if (alt) yazi(c, alt, ox, sy + h * 0.29, en * 0.92, h * 0.2, ikinci);
}

/** Vitrin camindaki folyo: altta renkli bant, ortada simge, ustte acik saatleri. Saydam zemin. */
export const CAM_HUCRE = [6, 320, 288] as const;
export function camYazisi(c: C, t: number, w: number, h: number, yazi: Yazi) {
  const q = TURLER[t],
    r = q.tabela[0][1],
    acik = parlak(r) > 0.62,
    alt = (q.tabela.find((a) => a[0].split("|")[1])?.[0].split("|")[1] ?? "").split(" • ");
  c.fillStyle = hex(r);
  c.globalAlpha = 0.92;
  c.fillRect(0, h * 0.82, w, h * 0.18);
  c.fillStyle = "#fbfaf5";
  c.fillRect(0, h * 0.8, w, 4);
  yazi(c, q.ad === "eczane" ? "REÇETE KARŞILANIR" : alt.join("  "), w / 2, h * 0.915, w - 26, 30, acik ? "#1d1d1d" : "#fbfaf5");
  c.globalAlpha = 0.88;
  if (t % 2) {
    c.fillStyle = hex(r);
    c.beginPath();
    c.arc(w * 0.2, h * 0.34, 34, 0, 7);
    c.fill();
    simge(c, q.ad, w * 0.2, h * 0.34, 20, acik ? "#1d1d1d" : "#fbfaf5");
  } else {
    alt.slice(0, 3).forEach((s, i) => yazi(c, s.toLocaleUpperCase("tr"), w * 0.5, h * (0.2 + i * 0.14), w * 0.8, 32, "#fbfaf5"));
  }
  c.fillStyle = "#f4f2ea";
  c.fillRect(w * 0.72, h * 0.55, 74, 44);
  yazi(c, "AÇIK", w * 0.72 + 37, h * 0.55 + 14, 66, 22, "#1b6b35");
  yazi(c, ["08.00 - 22.00", "07.00 - 21.00", "09.00 - 20.00"][t % 3], w * 0.72 + 37, h * 0.55 + 33, 66, 13, "#333333");
  c.globalAlpha = 1;
}

/** Ayakli kaldirim tahtasi: kara tahta, tebesir yazi. */
export const TAHTALAR = [
  "GÜNÜN MENÜSÜ|Mercimek çorbası|Kuru fasulye|Pilav, ayran",
  "SICAK SİMİT|Poğaça, açma|Taze çay|Peynirli tost",
  "KAHVALTI|Menemen|Gözleme|Sınırsız çay",
  "İNDİRİM|Seçili ürünlerde|yarı fiyat|Kaçırmayın",
];
export const AFISLER = [
  "MAHALLE KERMESİ|Ev yapımı börek, tatlı|Cami avlusu, pazar günü|#c8402e|#fff3d6",
  "HALI SAHA TURNUVASI|Takımını kur, gel|Kayıtlar başladı|#1f6b3a|#f4f7ef",
  "KAYIP KEDİ|Adı Pamuk, beyaz renkli|Görenler bakkala bildirsin|#f2efe4|#b3202a",
  "YAZ KONSERİ|Halk müziği gecesi|Parkta, giriş ücretsiz|#3b2a6b|#ffd23e",
  "ÖZEL DERS|Matematik, fen, İngilizce|Evinizde birebir|#f5d34b|#1d2a44",
  "EVDEN EVE NAKLİYAT|Asansörlü taşıma|Şehir içi, şehirler arası|#1b4f8f|#ffffff",
  "KİRALIK DAİRE|2+1, kombili|Sahibinden|#ffffff|#c4121d",
  "SAZ VE BAĞLAMA KURSU|Her yaş için|Yeni dönem kayıtları|#7a4a1c|#ffe9c2",
];
export const DUVAR_ATLASI = {
  ayak: [4, 200, 300],
  afis: [4, 256, 360],
} as const;
export function duvarCiz(c: C, tur: keyof typeof DUVAR_ATLASI, satir: string, i: number, w: number, h: number, yazi: Yazi) {
  const q = satir.split("|");
  if (tur === "ayak") {
    c.fillStyle = "#6b4526";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#23292a";
    c.fillRect(12, 12, w - 24, h - 24);
    c.fillStyle = "rgba(255,255,255,.05)";
    for (let k = 0; k < 7; k++) c.fillRect(20 + k * 23, 30 + ((k * 37) % 90), 34, 80);
    yazi(c, q[0], w / 2, 52, w - 44, 38, ["#ffd66b", "#9fe0a8", "#ffb38a", "#ff8f8f"][i % 4]);
    c.fillStyle = "#e9e6da";
    c.fillRect(34, 80, w - 68, 3);
    q.slice(1).forEach((s, k) => yazi(c, s, w / 2, 122 + k * 50, w - 44, 29, "#eceae0"));
    return;
  }
  const [ad, alt, son, zemin, renk] = q;
  c.fillStyle = zemin;
  c.fillRect(0, 0, w, h);
  c.fillStyle = renk;
  c.globalAlpha = 0.16;
  for (let k = 0; k < 5; k++) c.fillRect(0, 130 + k * 26, w, 12);
  c.globalAlpha = 1;
  c.beginPath();
  c.arc(w / 2, 186, 54, 0, 7);
  c.fill();
  simge(c, ["firin", "tamir", "petshop", "giyim", "kirtasiye", "emlak", "emlak", "kafe"][i % 8], w / 2, 186, 32, zemin);
  const k = ad.split(" "),
    b = Math.ceil(k.length / 2);
  [k.slice(0, b).join(" "), k.slice(b).join(" ")].forEach((s, j) => s && yazi(c, s, w / 2, 38 + j * 48, w - 24, 50, renk));
  yazi(c, alt, w / 2, 274, w - 26, 27, renk);
  c.fillStyle = renk;
  c.fillRect(0, h - 56, w, 56);
  yazi(c, son, w / 2, h - 27, w - 26, 25, zemin);
}
