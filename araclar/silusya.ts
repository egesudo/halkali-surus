// Uzak gorunum: butun binalarin sade govdesi, harita disindaki uydurma mahalle ve kusbakisi zemin resmi.
import sharp from "sharp";
import { parcaAdi } from "../src/ortak/bicim";
import { ortalama, sabitRastgele, uzaklik, SINIR, sinirda, type Nokta } from "../src/ortak/geo";
import { sinifNo } from "../src/ortak/sinif";
import type { Bina } from "./binalar";
import { SURULEBILIR, type Yol } from "./yollar";
import type { Yuzey } from "./zemin";

/** Her bina: [kimlik, sinif + 16 x grup, yukseklik dm, x, z, ...] dm. ic: haritadaki; dis: sinirin otesi, [no, tur, yukseklik, x, z, yarim en, yarim boy, aci x100]. */
export interface Silusya {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  ic: Record<string, number[][]>;
  dis: Record<string, number[][]>;
}
const dm = (v: number) => Math.round(v * 10);
export const DIS_PAY = 650;
export function silusya(binalar: Bina[], yollar: Yol[]): Silusya {
  const s: Silusya = {
    x0: SINIR.x0 - DIS_PAY,
    z0: SINIR.z0 - DIS_PAY,
    x1: SINIR.x1 + DIS_PAY,
    z1: SINIR.z1 + DIS_PAY,
    ic: {},
    dis: {},
  };
  for (const b of binalar)
    (s.ic[parcaAdi(...ortalama(b.p))] ??= []).push([
      b.kimlik,
      sinifNo(b.sinif) + 16 * b.grup,
      dm(b.h),
      ...b.p.flatMap((q) => [dm(q[0]), dm(q[1])]),
    ]);
  // Sinirin disindaki yollar: 9 metrelik izgarada isaret
  const yol = new Map<string, number>();
  for (const y of yollar)
    if (y.sinif <= SURULEBILIR)
      for (let i = 1; i < y.p.length; i++) {
        const a = y.p[i - 1],
          b = y.p[i],
          n = Math.ceil(uzaklik(a, b) / 6),
          aci = Math.atan2(b[1] - a[1], b[0] - a[0]);
        for (let j = 0; j <= n; j++) {
          const x = a[0] + ((b[0] - a[0]) * j) / n,
            z = a[1] + ((b[1] - a[1]) * j) / n;
          if (!sinirda([x, z], -60))
            for (let u = -2; u <= 2; u++)
              for (let v = -2; v <= 2; v++) yol.set(`${Math.floor(x / 9) + u},${Math.floor(z / 9) + v}`, aci);
        }
      }
  const ADIM = 25;
  for (let x = s.x0; x < s.x1; x += ADIM)
    for (let z = s.z0; z < s.z1; z += ADIM) {
      if (sinirda([x, z], 22)) continue;
      const no = Math.round(x * 31 + z * 7919),
        r = (t: number) => sabitRastgele(no, t),
        blok = sabitRastgele(Math.floor(x / 130) * 977 + Math.floor(z / 130), 3);
      if (r(1) > 0.35 + blok * 0.45) continue;
      const q: Nokta = [x + r(2) * 7, z + r(3) * 7];
      if (yol.has(`${Math.floor(q[0] / 9)},${Math.floor(q[1] / 9)}`)) continue;
      const a = blok * 3.1 + (r(4) - 0.5) * 0.12,
        w = 5 + r(5) * 3.2,
        d = 5 + r(6) * 3,
        k = 3 + Math.floor(r(7) * 4 + (blok > 0.8 ? 5 : 0));
      (s.dis[parcaAdi(q[0], q[1])] ??= []).push([
        no,
        0,
        dm(3.2 + k * 2.9),
        dm(q[0]),
        dm(q[1]),
        dm(w),
        dm(d),
        Math.round(a * 100),
      ]);
    }
  return s;
}
const RENK = {
  meydan: "#a39d90",
  su: "#4a5f63",
  yesil: "#6d7a4d",
  orman: "#4a5638",
  saha: "#5c7f57",
  otopark: "#6f6e6b",
  toprak: "#8d7f66",
  peron: "#a5a199",
  sert: "#8b8982",
  bakimli: "#76805a",
  kaldirim: "#98948b",
  plaka: "#b8b2a6",
  ada: "#98948b",
  cizgisiz: "none",
  asfalt: "#5f5e5d",
  arsa: "#857a58",
};
export async function zeminResmi(yollar: Yol[], yuzey: Yuzey[], s: Silusya, en = 2048): Promise<Buffer> {
  const w = s.x1 - s.x0,
    h = s.z1 - s.z0,
    d = (p: Nokta[]) => p.map((q, i) => `${i ? "L" : "M"}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("");
  const yol = [...yollar].sort((a, b) => b.sinif - a.sinif),
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${s.x0} ${s.z0} ${w} ${h}" width="${en}" height="${Math.round((en * h) / w)}"><rect x="${s.x0}" y="${s.z0}" width="${w}" height="${h}" fill="#7d786c"/>${yuzey.map((y) => `<path d="${d(y.p)}Z" fill="${RENK[y.t]}"/>`).join("")}<g fill="none" stroke-linejoin="round" stroke-linecap="round">${yol
      .filter((y) => y.sinif <= 4 && y.kot >= 0)
      .map((y) => `<path d="${d(y.p)}" stroke="#8f8b83" stroke-width="${y.g + 4}"/>`)
      .join("")}${yol
      .filter((y) => y.kot >= 0)
      .map((y) => `<path d="${d(y.p)}" stroke="${y.sinif <= SURULEBILIR ? "#5f5e5d" : "#8f897d"}" stroke-width="${y.g}"/>`)
      .join("")}</g></svg>`;
  return sharp(Buffer.from(svg), { limitInputPixels: false }).blur(0.5).webp({ quality: 62 }).toBuffer();
}
