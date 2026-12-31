// out/ klasorunu tek bir alt klasorde calisacak hale getirir: yollar goreli, yalniz oyunun actigi dosyalar.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { PARCALAR } from "../src/oyun/dunya/bolum";
const H = "yayin"; rmSync(H, { recursive: true, force: true });
const gez = (k: string): string[] => readdirSync(join("out", k), { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? gez(join(k, d.name)) : [join(k, d.name)]));
const parca = (ad: string) => { const [u, v] = ad.split("_").map(Number); return u >= PARCALAR.u[0] && u <= PARCALAR.u[1] && v >= PARCALAR.v[0] && v <= PARCALAR.v[1]; };
const TANIM = "Halkalı sokaklarında tarayıcıda oynanan üç boyutlu serbest sürüş oyunu. Oyuncu gerçek sokak haritasından kurulan caddelerde kırmızı bir otomobil sürer; apartmanlar, dükkânlar, ağaçlar ve kaldırımda yürüyen insanlar vardır. Klavye veya dokunmatik direksiyon ve pedallarla oynanır. Araba oyunu, açık dünya sürüş, driving game.";
let n = 0, b = 0;
for (const f of gez("")) {
  if (/(^|\/)(__next|_not-found|404|index\.txt|[^/]*_buildManifest|_ssgManifest|_clientMiddleware)|\.ico$/.test(f) || (f.startsWith("harita/") && !/temel\.json$/.test(f) && !parca(f.slice(7, -5)))) continue;
  const h = join(H, f.replace(/^_next\//, "kod/")); // "_" ile baslayan klasor adi yayinda yasak
  mkdirSync(dirname(h), { recursive: true }); n++;
  if ([".html", ".js", ".css"].includes(extname(f))) { let m = readFileSync(join("out", f), "utf8"); if (extname(f) !== ".css") m = m.replaceAll("/_next/", "./kod/"); if (f === "index.html") m = m.replace("</title>", `</title><meta name="claude:search" content="${TANIM}">`).replace(/<link rel="icon"[^>]*>/, ""); writeFileSync(h, m); b += m.length; } else { if (/\.(glb|hdr)$/.test(f)) { const m = JSON.stringify({ veri: readFileSync(join("out", f)).toString("base64") }); writeFileSync(`${h}.json`, m); b += m.length; } else { cpSync(join("out", f), h); b += readFileSync(h).length; } }
}
if (!existsSync(join(H, "index.html"))) throw new Error("once npm run build"); console.log(`${n} dosya, ${(b / 1e6).toFixed(1)} MB`);
