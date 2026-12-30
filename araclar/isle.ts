// Ham veriden oyunun harita dosyalarini uretir: npm run harita
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { uzaklik } from "../src/ortak/geo";
import { binaKur, bosDuzeltme } from "./binalar";
import { kutuda, oku } from "./oku";
import { parcala } from "./parcala";
import { SURULEBILIR, yolKur } from "./yollar";

const CIKTI = "public/harita";
const h = oku("veri/ham"), d = { ...bosDuzeltme, ...JSON.parse(readFileSync("veri/duzeltmeler.json", "utf8")) };
const b = binaKur(h, d), y = yolKur(h, d), { temel, parcalar } = parcala(b, y, h);
rmSync(CIKTI, { recursive: true, force: true });
mkdirSync(CIKTI, { recursive: true });
let boyut = 0;
const yaz = (ad: string, v: unknown) => { const s = JSON.stringify(v); boyut += gzipSync(s).length; writeFileSync(`${CIKTI}/${ad}.json`, s); };
yaz("temel", temel);
for (const [ad, p] of parcalar) yaz(ad, p);

let km = 0, dik = 0;
for (const q of y) if (q.sinif <= SURULEBILIR) for (let i = 1; i < q.p.length; i++) {
  const u = uzaklik(q.p[i - 1], q.p[i]);
  if (kutuda(q.p[i])) km += u / 1000;
  if (u > 0.5) dik = Math.max(dik, Math.abs(q.y[i] - q.y[i - 1]) / u);
}
console.log(`bina ${b.length} (gercek yukseklik ${b.filter((q) => q.gercek).length}) | yol ${km.toFixed(1)} km | en dik %${(dik * 100).toFixed(1)} | parca ${parcalar.size} | ${(boyut / 1e6).toFixed(2)} MB gzip | atlanan ${JSON.stringify(h.atlanan)}`);
