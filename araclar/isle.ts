// Ham veriden oyunun harita dosyalarini uretir: npm run harita
import { execFile } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { promisify } from "node:util";
import { gzipSync } from "node:zlib";
import { uzaklik } from "../src/ortak/geo";
import { zeminGirdisi } from "./girdi";
import { kutuda } from "./oku";
import { parcala } from "./parcala";
import { silusya, zeminResmi } from "./silusya";
import { SURULEBILIR } from "./yollar";
import type { ZeminParcasi } from "./zemin";

const kos = promisify(execFile), CIKTI = "public/harita";
const { h, binalar: b, yollar: y, yuzey } = zeminGirdisi();
const { temel, parcalar } = parcala(b, y, h);
const n = Math.min(8, availableParallelism());
const zemin = new Map((await Promise.all(Array.from({ length: n }, (_, i) => kos(process.execPath, [...process.execArgv, "araclar/zemin-isci.ts", `${i}`, `${n}`], { maxBuffer: 2 ** 30 })))).flatMap((s) => JSON.parse(s.stdout) as [string, ZeminParcasi][]));
for (const [ad, z] of zemin) { const p = parcalar.get(ad) ?? { b: [], y: [], d: [], n: [] }; parcalar.set(ad, { ...p, ...z }); }
temel.parcalar = [...parcalar.keys()].sort();
rmSync(CIKTI, { recursive: true, force: true });
mkdirSync(CIKTI, { recursive: true });
let boyut = 0;
const yaz = (ad: string, v: unknown) => { const s = JSON.stringify(v); boyut += gzipSync(s).length; writeFileSync(`${CIKTI}/${ad}.json`, s); };
yaz("temel", temel);
for (const [ad, p] of parcalar) yaz(ad, p);
const sil = silusya(b, y); yaz("silusya", sil); const resim = await zeminResmi(y, yuzey, sil); writeFileSync(`${CIKTI}/zemin.webp`, resim); console.log(`siluet ${Object.values(sil.ic).flat().length} + ${Object.values(sil.dis).flat().length}, zemin resmi ${(resim.length / 1024) | 0} KB`);

let km = 0, dik = 0;
for (const q of y) if (q.sinif <= SURULEBILIR) for (let i = 1; i < q.p.length; i++) {
  const u = uzaklik(q.p[i - 1], q.p[i]);
  if (kutuda(q.p[i])) km += u / 1000;
  if (u > 0.5) dik = Math.max(dik, Math.abs(q.y[i] - q.y[i - 1]) / u);
}
console.log(`bina ${b.length} (gercek yukseklik ${b.filter((q) => q.gercek).length}) | yol ${km.toFixed(1)} km | en dik %${(dik * 100).toFixed(1)} | gecit ${[...zemin.values()].reduce((t, z) => t + z.c.length, 0)} | parca ${parcalar.size} | ${(boyut / 1e6).toFixed(2)} MB gzip | atlanan ${JSON.stringify(h.atlanan)}`);
