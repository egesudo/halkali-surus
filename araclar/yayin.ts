// out/ klasorunu tek bir alt klasorde calisacak hale getirir: yollar goreli, yalniz oyunun actigi dosyalar.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { paketAdi } from "../src/ortak/paket";
import { PARCALAR } from "../src/oyun/dunya/bolum";
const H = "yayin"; rmSync(H, { recursive: true, force: true });
const gez = (k: string): string[] => readdirSync(join("out", k), { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? gez(join(k, d.name)) : [join(k, d.name)]));
const parca = (ad: string) => { const [u, v] = ad.split("_").map(Number); return u >= PARCALAR.u[0] && u <= PARCALAR.u[1] && v >= PARCALAR.v[0] && v <= PARCALAR.v[1]; };
const TANIM = "Halkalı sokaklarında tarayıcıda oynanan üç boyutlu serbest sürüş oyunu. Oyuncu gerçek sokak haritasından kurulan caddelerde kırmızı bir otomobil sürer; apartmanlar, dükkânlar, ağaçlar ve kaldırımda yürüyen insanlar vardır. Klavye veya dokunmatik direksiyon ve pedallarla oynanır. Araba oyunu, açık dünya sürüş, driving game.";
let n = 0, b = 0; const paket = new Map<string, Record<string, string>>(), yaz = (f: string, v: string | Buffer) => { const h = join(H, f); mkdirSync(dirname(h), { recursive: true }); writeFileSync(h, v); n++; b += v.length; };
for (const f of gez("")) {
  if (/(^|\/)(__next|_not-found|404|index\.txt|[^/]*_buildManifest|_ssgManifest|_clientMiddleware)|\.ico$/.test(f) || (f.startsWith("harita/") && !/temel\.json$/.test(f) && !parca(f.slice(7, -5)))) continue;
  const p = paketAdi(f), v = readFileSync(join("out", f)); if (p) { let k = paket.get(p); if (!k) paket.set(p, (k = {})); k[f] = f.startsWith("harita/") || f.endsWith(".json") ? v.toString("utf8") : v.toString("base64"); continue; }
  // "_" ile baslayan klasor adi yayinda yasak
  const y = f.replace(/^_next\//, "kod/"); if (![".html", ".js"].includes(extname(f))) { yaz(y, v); continue; }
  let m = v.toString("utf8").replaceAll("/_next/", "./kod/"); if (f === "index.html") m = m.replace("</title>", `</title><meta name="claude:search" content="${TANIM}">`).replace(/<link rel="icon"[^>]*>/, ""); yaz(y, m);
}
for (const [ad, k] of paket) yaz(`paket/${ad}.json`, JSON.stringify(k));
if (!existsSync(join(H, "index.html"))) throw new Error("once npm run build"); console.log(`${n} dosya, ${(b / 1e6).toFixed(1)} MB`);
