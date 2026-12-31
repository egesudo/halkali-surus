// Ham OSM verisini veri/ham altina indirir: npx tsx araclar/indir.ts
import { mkdirSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
/** Indirilen alanlar: [ad, bati, guney, dogu, kuzey, sutun, satir]. Ilki eski alan, digerleri Halkali Merkez sinirinin tamami icin. */
const ALANLAR: [string, number, number, number, number, number, number][] = [
    ["t", 28.755, 41.011, 28.812, 41.047, 4, 3],
    ["k", 28.755, 41.047, 28.812, 41.055, 4, 1],
    ["d", 28.812, 41.011, 28.823, 41.055, 1, 4],
  ],
  API = "https://api.openstreetmap.org/api/0.6";
/** Yalniz adi verilenler indirilir: npx tsx araclar/indir.ts k d */
const secim = process.argv.slice(2);
const isler: [string, string][] = (secim.length ? [] : [7786492, 7786493, 7786494, 7786495]).map((r) => [
  `sinir-${r}`,
  `${API}/relation/${r}/full.json`,
]);
for (const [ad, B, G, D, K, en, boy] of ALANLAR)
  for (let i = 0; i < en; i++)
    for (let j = 0; j < boy; j++) {
      if (secim.length && !secim.includes(ad)) continue;
      const k = [B + ((D - B) * i) / en, G + ((K - G) * j) / boy, B + ((D - B) * (i + 1)) / en, G + ((K - G) * (j + 1)) / boy];
      isler.push([`parca-${ad}${i}${j}`, `${API}/map.json?bbox=${k.map((v) => v.toFixed(4)).join(",")}`]);
    }
/** Haritacilarin adi ve hesabi saklanmaz; oyuna gerekmez. */
const adsiz = (s: string) => s.replace(/,"(?:user|uid|changeset)":(?:"(?:[^"\\]|\\.)*"|\d+)/g, "");
async function isci() {
  for (let is; (is = isler.shift());) {
    const y = await fetch(is[1], { headers: { "User-Agent": "osm-game-builder/1.0" } });
    if (!y.ok) throw new Error(`${is[0]}: ${y.status}`);
    writeFileSync(`veri/ham/${is[0]}.json.gz`, gzipSync(adsiz(await y.text()), { level: 9 }));
    console.log(is[0]);
  }
}
mkdirSync("veri/ham", { recursive: true });
Promise.all([isci(), isci()]).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
