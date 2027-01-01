// Hangi bina gercek veriden, hangisi tahmin: npm run kaynak -> docs/kaynak-haritasi.webp
import { readdirSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { noktalar, type BinaKaydi, type Parca } from "../src/ortak/bicim";
import { KUTU, izdusur, type Nokta } from "../src/ortak/geo";

const RENK = { k0: "#3f9a4f", k1: "#3a6ea8", tahmin: "#cfcac0", dukkan: "#d2691e" };
type Secim = { orta: Nokta; r: number };
const sinif = (b: BinaKaydi) =>
  `${b.k === undefined ? "tahmin" : `k${b.k}`}${b.s ? (b.s.length ? " bilinen" : " bilinmeyen") : ""}`;

export function kaynakSvg(parcalar: Pick<Parca, "b" | "y">[], secim?: Secim, en = 1600): string {
  const [x0, z0] = secim ? [secim.orta[0] - secim.r, secim.orta[1] - secim.r] : izdusur(KUTU.kuzey, KUTU.bati),
    [x1, z1] = secim ? [secim.orta[0] + secim.r, secim.orta[1] + secim.r] : izdusur(KUTU.guney, KUTU.dogu),
    o = en / (x1 - x0),
    boy = (z1 - z0) * o,
    yol = (p: number[], son = "") =>
      `M${noktalar(p)
        .map(([x, z]) => `${((x - x0) * o).toFixed(1)} ${((z - z0) * o).toFixed(1)}`)
        .join("L")}${son}`,
    icte = (p: number[]) => noktalar(p).some(([x, z]) => x > x0 && x < x1 && z > z0 && z < z1),
    bina = parcalar.flatMap((p) => p.b).filter((b) => icte(b.p)),
    say = (f: (b: BinaKaydi) => boolean) => bina.filter(f).length.toLocaleString("tr"),
    yazi = Math.round(en / 70),
    acik: [string, string][] = [
      ["k0", `Kat sayısı yerinde doğrulandı: ${say((b) => b.k === 0)}`],
      ["k1", `Kat sayısı OpenStreetMap'te yazıyor: ${say((b) => b.k === 1)}`],
      ["tahmin", `Kat sayısı tahmin: ${say((b) => b.k === undefined)}`],
      ["tahmin bilinen", `Dükkân türü gerçek veriden: ${say((b) => !!b.s?.length)}`],
      ["tahmin bilinmeyen", `Dükkân var, türü tahmin: ${say((b) => b.s?.length === 0)}`],
    ];
  const sira = (b: BinaKaydi) => (b.s ? 1 : 0);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${en}" height="${boy.toFixed(0)}" font-family="DejaVu Sans, sans-serif" font-size="${yazi}">
<style>.k0{fill:${RENK.k0}}.k1{fill:${RENK.k1}}.tahmin{fill:${RENK.tahmin}}.bilinen,.bilinmeyen{stroke:${RENK.dukkan};stroke-width:${secim ? 4 : 2.4}}.bilinmeyen{stroke-dasharray:${secim ? "5 4" : "2 2"};stroke-width:${secim ? 2 : 1}}</style>
<rect width="100%" height="100%" fill="#f4f1ea"/>
<g fill="none" stroke="#fff" stroke-linejoin="round">${parcalar
    .flatMap((p) => p.y)
    .filter((y) => y.s <= 5 && icte(y.p))
    .map((y) => `<path d="${yol(y.p)}" stroke-width="${(Math.max(4, y.g / 10) * o).toFixed(1)}"/>`)
    .join("")}</g>
${[...bina]
  .sort((a, b) => sira(a) - sira(b))
  .map((b) => `<path class="${sinif(b)}" d="${yol(b.p, "Z")}"/>`)
  .join("")}
<g><rect x="${yazi}" y="${yazi}" width="${yazi * 27}" height="${yazi * 10.6}" fill="#fff"/>${acik
    .map(
      ([s, t], i) =>
        `<rect class="${s}" x="${yazi * 2}" y="${yazi * (2.1 + i * 1.6)}" width="${yazi}" height="${yazi}"/><text x="${yazi * 3.8}" y="${yazi * (3 + i * 1.6)}">${t}</text>`,
    )
    .join(
      "",
    )}<text x="${yazi * 2}" y="${yazi * 10.9}" font-size="${yazi * 0.75}" fill="#555">© OpenStreetMap katkıda bulunanlar, Overture Maps Foundation</text></g>
</svg>`;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const K = "public/harita/",
    parcalar = readdirSync(K)
      .filter((f) => /^-?\d+_-?\d+\.json$/.test(f))
      .map((f) => JSON.parse(readFileSync(K + f, "utf8")) as Parca),
    resim = (s: string) => sharp(Buffer.from(s), { limitInputPixels: false });
  await resim(kaynakSvg(parcalar)).webp({ quality: 78 }).toFile("docs/kaynak-haritasi.webp");
  await resim(kaynakSvg(parcalar, { orta: [1020, -1020], r: 520 }, 1400))
    .webp({ quality: 78 })
    .toFile("docs/kaynak-haritasi-hat.webp");
}
