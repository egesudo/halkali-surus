// Her 5 metrede bir: yandaki yapilar gogun ne kadarini kapatiyor ve acik taraf ne yonde. Oyun bunu tek dokudan okur.
import { icinde, SINIR } from "../src/ortak/geo";
import type { GokYeri } from "../src/ortak/bicim";
import type { Yukselti } from "./arazi";
import type { Bina } from "./binalar";

const ADIM = 5,
  PAY = 60,
  YON = 16,
  GOZ = 1.5,
  /** Cati bu kadar yukarida iken yer tam golgelenir; golgelendirici ayni sayiyi kullanir. */ SONUM = 15,
  UZAKLIK = [3.5, 7, 10.5, 14.5, 19, 25, 32, 40, 50, 62, 78, 98, 122, 150];
/** Ufku h acisina kadar kapali yonde dik duvarin gorebildigi gok payi. */
export const dikPay = (h: number) => 1 - (h + Math.sin(h) * Math.cos(h)) / (Math.PI / 2);

export interface GokPayi {
  yer: GokYeri;
  en: number;
  boy: number;
  /** Kare basina: kapali pay, acik yon x ve z (128 = yok), kapatan catinin kotu. */ v: Uint8Array;
}
export function gokPayi(binalar: Bina[], alan: Yukselti, s: Pick<typeof SINIR, "x0" | "x1" | "z0" | "z1"> = SINIR): GokPayi {
  const x0 = s.x0 - PAY,
    z0 = s.z0 - PAY,
    en = Math.ceil((s.x1 + PAY - x0) / ADIM),
    boy = Math.ceil((s.z1 + PAY - z0) / ADIM),
    yer = new Float32Array(en * boy),
    ust = new Float32Array(en * boy),
    ic = new Uint8Array(en * boy);
  let alt = Infinity;
  for (let j = 0; j < boy; j++)
    for (let i = 0; i < en; i++) {
      const y = alan(x0 + (i + 0.5) * ADIM, z0 + (j + 0.5) * ADIM);
      yer[j * en + i] = ust[j * en + i] = y;
      alt = Math.min(alt, y);
    }
  alt = Math.floor(alt);
  for (const b of binalar) {
    // Altindan yol gecen bina gogu tam kapatmaz
    if (b.taban) continue;
    const X = b.p.map((q) => q[0]),
      Z = b.p.map((q) => q[1]),
      cx = (Math.min(...X) + Math.max(...X)) / 2,
      cz = (Math.min(...Z) + Math.max(...Z)) / 2,
      cati = alan(cx, cz) + b.h;
    for (let j = Math.max(0, Math.floor((Math.min(...Z) - z0) / ADIM)); j < Math.min(boy, (Math.max(...Z) - z0) / ADIM); j++)
      for (let i = Math.max(0, Math.floor((Math.min(...X) - x0) / ADIM)); i < Math.min(en, (Math.max(...X) - x0) / ADIM); i++) {
        const q: [number, number] = [x0 + (i + 0.5) * ADIM, z0 + (j + 0.5) * ADIM];
        if (!icinde(q, b.p) || b.delik.some((d) => icinde(q, d))) continue;
        ust[j * en + i] = Math.max(ust[j * en + i], cati);
        ic[j * en + i] = 1;
      }
  }
  const v = new Uint8Array(en * boy * 4),
    yonler = Array.from({ length: YON }, (_, k) => {
      const a = ((k + 0.5) / YON) * 2 * Math.PI,
        c = Math.cos(a),
        z = Math.sin(a);
      return { c, z, d: UZAKLIK.map((u) => [Math.round((c * u) / ADIM), Math.round((z * u) / ADIM), u] as const) };
    }),
    yaz = (q: number, kapali: number, cx: number, cz: number, kot: number) => {
      const s8 = (t: number) => Math.max(0, Math.min(255, Math.round(t)));
      // Sekizli basamak (%3) goze gorunmez, dosyayi yariya indirir
      const s5 = (t: number) => Math.min(248, s8(t / 8) * 8);
      v[q * 4] = s5(kapali * 255);
      v[q * 4 + 1] = s5(128 + cx * 127);
      v[q * 4 + 2] = s5(128 + cz * 127);
      v[q * 4 + 3] = Math.max(1, s8((kot - alt) / 2) * 2);
    };
  for (let j = 0; j < boy; j++)
    for (let i = 0; i < en; i++) {
      const q = j * en + i;
      if (ic[q]) continue;
      const y = yer[q] + GOZ;
      let t = 0,
        cx = 0,
        cz = 0,
        kot = 0,
        ag = 0;
      for (const { c, z, d } of yonler) {
        let en1 = 0,
          cati = 0;
        for (const [di, dj, u] of d) {
          const a = i + di,
            b = j + dj;
          if (a < 0 || b < 0 || a >= en || b >= boy) break;
          const o = (ust[b * en + a] - y) / u;
          if (o > en1) {
            en1 = o;
            cati = ust[b * en + a];
          }
        }
        const g = dikPay(Math.atan(en1));
        t += g;
        cx += g * c;
        cz += g * z;
        kot += cati * (1 - g);
        ag += 1 - g;
      }
      const tepe = ag > 0.01 ? kot / ag : y + SONUM,
        // Alcak yapida da yer seviyesinde olculen pay cikar
        k = Math.max(0.25, Math.min(1, (tepe - y) / SONUM));
      // Dik duvarin gordugu: yonlerin kosinusle toplami, birinci derece
      yaz(q, Math.min(1, (1 - t / YON) / k), (cx * (2 / YON) * (Math.PI / 4)) / k, (cz * (2 / YON) * (Math.PI / 4)) / k, tepe);
    }
  // Bina ici en yakin dis kareden dolar: duvar dibinde ici okunmaz
  let acik = ic;
  for (let tur = 0; tur < 4; tur++) {
    const sonra = acik.slice();
    for (let j = 1; j < boy - 1; j++)
      for (let i = 1; i < en - 1; i++) {
        const q = j * en + i;
        if (!acik[q]) continue;
        const k = [q - 1, q + 1, q - en, q + en, q - en - 1, q - en + 1, q + en - 1, q + en + 1].filter((r) => !acik[r]);
        if (!k.length) continue;
        for (let n = 0; n < 4; n++) v[q * 4 + n] = v[k[0] * 4 + n];
        sonra[q] = 0;
      }
    acik = sonra;
  }
  for (let q = 0; q < en * boy; q++) if (acik[q]) yaz(q, 0, 0, 0, ust[q]);
  return { yer: [x0, z0, en * ADIM, boy * ADIM, alt], en, boy, v };
}
