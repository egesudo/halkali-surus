// Harita cizimi: butun sehir bir kez cizilir, kucuk harita ondan kesilir.
import { noktalar, type Kroki, type Temel } from "../ortak/bicim";
import { YARIM_X, YARIM_Z } from "../ortak/geo";

export const RENK = {
  zemin: "#e9e5da",
  yesil: "#c3d5a4",
  su: "#9cc3d8",
  toprak: "#ddd0b4",
  otopark: "#d9d6cc",
  yol: "#ffffff",
  ana: "#f6c945",
  kenar: "#b9b3a4",
  ray: "#8a8579",
  yazi: "#23272b",
};
export interface HaritaResmi {
  tuval: HTMLCanvasElement;
  /** piksel / metre */ olcek: number;
  adlar: { ad: string; x: number; z: number; aci: number; s: number }[];
  garlar: [number, number, string][];
}
const EN = [15, 13, 11, 7, 7, 4.5];
export function haritaCiz(k: Kroki, t: Temel, olcek = 0.75): HaritaResmi {
  const tuval = document.createElement("canvas"),
    c = tuval.getContext("2d")!;
  tuval.width = Math.round(YARIM_X * 2 * olcek);
  tuval.height = Math.round(YARIM_Z * 2 * olcek);
  c.fillStyle = RENK.zemin;
  c.fillRect(0, 0, tuval.width, tuval.height);
  c.setTransform(olcek, 0, 0, olcek, YARIM_X * olcek, YARIM_Z * olcek);
  const yol = (p: number[][], kapa = false) => {
    c.beginPath();
    p.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
    if (kapa) c.closePath();
  };
  for (const a of t.alanlar) {
    const r = { yesil: RENK.yesil, saha: "#a9cba0", su: RENK.su, toprak: RENK.toprak, otopark: RENK.otopark }[a.t as string];
    if (!r) continue;
    c.fillStyle = r;
    yol(noktalar(a.p), true);
    c.fill();
  }
  c.lineCap = c.lineJoin = "round";
  const l = k.y.map((y) => {
    const p: number[][] = [];
    for (let i = 2; i < y.length; i += 2) p.push([y[i], y[i + 1]]);
    return { s: y[0], ad: y[1], p };
  });
  c.strokeStyle = RENK.ray;
  c.lineWidth = 2.5;
  for (const r of t.raylar) {
    yol(noktalar(r));
    c.stroke();
  }
  for (const { s, p } of l) {
    c.strokeStyle = RENK.kenar;
    c.lineWidth = EN[s] + 3;
    yol(p);
    c.stroke();
  }
  for (const { s, p } of l) {
    c.strokeStyle = s <= 1 ? RENK.ana : s <= 3 ? "#fbe7a8" : RENK.yol;
    c.lineWidth = EN[s];
    yol(p);
    c.stroke();
  }
  // Her sokak adi en uzun parcasinin ortasinda bir kez
  const en = new Map<number, { u: number; x: number; z: number; aci: number; s: number }>();
  for (const { s, ad, p } of l) {
    if (ad < 0 || s > 4) continue;
    for (let i = 1; i < p.length; i++) {
      const u = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]),
        x = (p[i][0] + p[i - 1][0]) / 2,
        z = (p[i][1] + p[i - 1][1]) / 2;
      if (Math.abs(x) > YARIM_X - 60 || Math.abs(z) > YARIM_Z - 40 || (en.get(ad)?.u ?? 0) >= u) continue;
      let a = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]);
      if (Math.abs(a) > Math.PI / 2) a += a > 0 ? -Math.PI : Math.PI;
      en.set(ad, { u, x, z, aci: a, s });
    }
  }
  return {
    tuval,
    olcek,
    garlar: k.g,
    adlar: [...en]
      .map(([i, q]) => ({ ad: t.adlar[i], ...q }))
      .filter((q) => q.ad)
      .sort((a, b) => a.s - b.s || b.u - a.u),
  };
}
/** Oyuncu oku; ucu yukari bakar. */
export function ok(c: CanvasRenderingContext2D, b: number) {
  c.beginPath();
  c.moveTo(0, -b);
  c.lineTo(b * 0.72, b * 0.8);
  c.lineTo(0, b * 0.38);
  c.lineTo(-b * 0.72, b * 0.8);
  c.closePath();
  c.fillStyle = "#b8232c";
  c.strokeStyle = "#fff";
  c.lineWidth = b * 0.22;
  c.lineJoin = "round";
  c.stroke();
  c.fill();
}
