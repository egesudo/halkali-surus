// Ham veriden oyunun harita dosyalarini uretir: npm run harita
import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { gzipSync } from "node:zlib";
import { uzaklik } from "../src/ortak/geo";
import { KAYNAKLAR, type YerKaydi } from "../src/ortak/yer";
import { kabaArazi, parcaArazi } from "./arazi";
import { parcaAdi } from "../src/ortak/bicim";
import { dizinKur, durakGar } from "./dizin";
import sharp from "sharp";
import { gokPayi } from "./gok-pay";
import { zeminGirdisi, type ZeminIsi } from "./girdi";
import { kasisler } from "./kasis";
import { kutuda } from "./oku";
import { parcala } from "./parcala";
import { krokiKur } from "./kroki";
import { silusya, zeminResmi } from "./silusya";
import { trafikKur } from "./trafik";
import { SURULEBILIR } from "./yollar";
import type { ZeminParcasi } from "./zemin";

const kos = promisify(execFile),
  CIKTI = "public/harita";
const { h, geri, binalar: b, yollar: y, yuzey, gecit, arazi } = zeminGirdisi();
console.log(
  `asfalttan geri cekilen bina ${geri.bina}, toplam ${geri.alan.toFixed(0)} m2, en cok %${(geri.enCok * 100).toFixed(0)}`,
);
const { temel, parcalar } = parcala(b, y, h);
const n = Math.min(8, availableParallelism()),
  // Yan surecler ayni hesabi yinelemesin: girdi bir kez kurulur, dosyadan okunur
  gecici = mkdtempSync(join(tmpdir(), "harita-")),
  girdi = join(gecici, "girdi.json");
writeFileSync(girdi, JSON.stringify({ yollar: y, binalar: b, yuzey, gecit } satisfies ZeminIsi));
const zemin = new Map(
  (
    await Promise.all(
      Array.from({ length: n }, (_, i) =>
        kos(process.execPath, [...process.execArgv, "araclar/zemin-isci.ts", `${i}`, `${n}`, girdi], { maxBuffer: 2 ** 30 }),
      ),
    )
  ).flatMap((s) => JSON.parse(s.stdout) as [string, ZeminParcasi][]),
);
rmSync(gecici, { recursive: true });
for (const [ad, z] of zemin) {
  const p = parcalar.get(ad) ?? { b: [], y: [], d: [], n: [] };
  parcalar.set(ad, { ...p, ...z });
}
const kasis = kasisler(h, y);
for (const k of kasis) {
  const p = parcalar.get(parcaAdi(k.p[0] / 100, k.p[1] / 100));
  if (p) (p.h ??= []).push(k);
}
temel.parcalar = [...parcalar.keys()].sort();
temel.kaba = kabaArazi(arazi.alan);
const gok = gokPayi(b, arazi.alan);
temel.gok = gok.yer;
let enBuyukE = 0;
for (const [ad, p] of parcalar) {
  p.e = parcaArazi(arazi.alan, ad);
  enBuyukE = Math.max(enBuyukE, gzipSync(JSON.stringify(p.e)).length);
}
rmSync(CIKTI, { recursive: true, force: true });
mkdirSync(CIKTI, { recursive: true });
let boyut = 0;
const yaz = (ad: string, v: unknown) => {
  const s = JSON.stringify(v);
  boyut += gzipSync(s).length;
  writeFileSync(`${CIKTI}/${ad}.json`, s);
};
yaz("temel", temel);
const yerler = b.flatMap((q) =>
  q.yerler.map((y): YerKaydi => ({ t: y.tur, b: q.kimlik, k: KAYNAKLAR.indexOf(y.kaynak), ...(y.ad && { ad: y.ad }) })),
);
yaz("yerler", yerler);
console.log(`yer ${yerler.length}, turu bilinen dukkanli bina ${new Set(yerler.map((y) => y.b)).size}`);
for (const [ad, p] of parcalar) yaz(ad, p);
const trafik = trafikKur({
  yollar: y,
  isik: new Set(h.noktalar.filter((q) => q.etiket.highway === "traffic_signals").map((q) => q.kimlik)),
  donel: new Set(h.yollar.filter((q) => /roundabout|circular/.test(q.etiket.junction ?? "")).map((q) => q.kimlik)),
  gecitler: [...zemin.values()].flatMap((z) => z.c),
  kasisler: kasis,
  duraklar: [...parcalar.values()].flatMap((p) =>
    p.n.filter((q) => q.t === "durak").map((q): [number, number] => [q.p[0] / 10, q.p[1] / 10]),
  ),
});
yaz("trafik", trafik);
const noktalar = [...parcalar.values()].flatMap((p) => p.n),
  kroki = krokiKur(
    y,
    temel.adlar,
    noktalar.filter((q) => q.t === "gar"),
  );
yaz("kroki", kroki);
yaz("dizin", dizinKur(h, b, y, durakGar(noktalar), kroki, temel));
console.log(
  `trafik: ${trafik.s.length} serit, ${trafik.k.length} kavsak, ${trafik.k.filter((k) => k.e).length} isikli, ${trafik.k.reduce((t, k) => t + k.b.length, 0)} donus, durakli serit ${trafik.s.filter((q) => q.d).length}, gecit ${trafik.c.filter((q) => q.l.length).length}/${trafik.c.length} (isikli ${trafik.c.filter((q) => q.k !== undefined).length}), ${(gzipSync(JSON.stringify(trafik)).length / 1e3).toFixed(0)} KB`,
);
const sil = silusya(b, y);
yaz("silusya", sil);
const resim = await zeminResmi(y, yuzey, sil);
writeFileSync(`${CIKTI}/zemin.webp`, resim);
writeFileSync(
  `${CIKTI}/gok.webp`,
  await sharp(gok.v, { raw: { width: gok.en, height: gok.boy, channels: 4 } })
    .webp({ lossless: true, effort: 6 })
    .toBuffer(),
);
console.log(
  `siluet ${Object.values(sil.ic).flat().length} + ${Object.values(sil.dis).flat().length}, zemin resmi ${(resim.length / 1024) | 0} KB`,
);

let km = 0,
  dik = 0;
for (const q of y)
  if (q.sinif <= SURULEBILIR)
    for (let i = 1; i < q.p.length; i++) {
      const u = uzaklik(q.p[i - 1], q.p[i]);
      if (kutuda(q.p[i])) km += u / 1000;
      if (u > 4) dik = Math.max(dik, Math.abs(q.y[i] + arazi.alan(...q.p[i]) - q.y[i - 1] - arazi.alan(...q.p[i - 1])) / u);
    }
console.log(
  `kasis ${kasis.length}, tas kapli yol ${(y.filter((q) => q.tas).reduce((t, q) => t + q.p.reduce((s, r, i) => s + (i ? uzaklik(q.p[i - 1], r) : 0), 0), 0) / 1000).toFixed(1)} km | bina ${b.length} (gercek yukseklik ${b.filter((q) => q.gercek).length}) | yol ${km.toFixed(1)} km | en dik %${(dik * 100).toFixed(1)} | yukseklik en buyuk ${(enBuyukE / 1e3).toFixed(1)} KB | gecit ${[...zemin.values()].reduce((t, z) => t + z.c.length, 0)} | parca ${parcalar.size} | ${(boyut / 1e6).toFixed(2)} MB gzip | atlanan ${JSON.stringify(h.atlanan)}`,
);
