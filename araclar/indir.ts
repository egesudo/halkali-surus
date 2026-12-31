// Ham OSM verisini veri/ham altina indirir: npx tsx araclar/indir.ts
import { mkdirSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
const [B, G, D, K] = [28.755, 41.011, 28.803, 41.044],
  API = "https://api.openstreetmap.org/api/0.6";
const isler: [string, string][] = [7786492, 7786493, 7786494, 7786495].map((r) => [
  `sinir-${r}`,
  `${API}/relation/${r}/full.json`,
]);
for (let i = 0; i < 3; i++)
  for (let j = 0; j < 3; j++) {
    const k = [B + ((D - B) * i) / 3, G + ((K - G) * j) / 3, B + ((D - B) * (i + 1)) / 3, G + ((K - G) * (j + 1)) / 3];
    isler.push([`parca-t${i}${j}`, `${API}/map.json?bbox=${k.map((v) => v.toFixed(4)).join(",")}`]);
  }
async function isci() {
  for (let is; (is = isler.shift());) {
    const y = await fetch(is[1], { headers: { "User-Agent": "osm-game-builder/1.0" } });
    if (!y.ok) throw new Error(`${is[0]}: ${y.status}`);
    writeFileSync(`veri/ham/${is[0]}.json.gz`, gzipSync(Buffer.from(await y.arrayBuffer()), { level: 9 }));
    console.log(is[0]);
  }
}
mkdirSync("veri/ham", { recursive: true });
Promise.all([isci(), isci()]).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
