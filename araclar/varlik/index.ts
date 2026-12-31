// Doku ve modelleri hazirlar: npm run varlik
import { rmSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { tasitlar } from "./tasit";
import { insanlar } from "./insan";
import { denetle, DOKULAR, GOK, type Varlik } from "./liste";
import { modeller } from "./model";
import { CIKTI, indir, phDosya, sirala, yaz } from "./ortak";

const PH = (id: string) => ({ kaynak: `https://polyhaven.com/a/${id}`, lisans: "CC0" as const, yazar: "Poly Haven" });

async function doku({ ad, id, boy }: (typeof DOKULAR)[number]): Promise<Varlik> {
  const d = await phDosya(id),
    dosyalar: Varlik["dosyalar"] = { yuksek: [], dusuk: [] };
  for (const [cikis, harita, kalite] of [
    ["renk", "Diffuse", 78],
    ["kabartma", "nor_gl", 72],
    ["orm", "arm", 65],
  ] as const) {
    const b = await indir(d[harita]["2k"].jpg.url);
    for (const [k, i] of [
      ["yuksek", 0],
      ["dusuk", 1],
    ] as const)
      dosyalar[k].push(
        yaz(
          `doku/${k}/${ad}/${cikis}.webp`,
          await sharp(b)
            .resize(boy[i], boy[i])
            .webp({ quality: kalite - i * 6 })
            .toBuffer(),
        ),
      );
  }
  return { ad, tur: "doku", ...PH(id), dosyalar };
}

async function gok(): Promise<Varlik> {
  const d = (await phDosya(GOK)) as unknown as { hdri: Record<string, { hdr: { url: string } }>; tonemapped: { url: string } };
  const isik = yaz("gok/isik.hdr", await indir(d.hdri["1k"].hdr.url)),
    t = await indir(d.tonemapped.url);
  const dosyalar: Varlik["dosyalar"] = { yuksek: [isik], dusuk: [isik] };
  for (const [k, w] of [
    ["yuksek", 4096],
    ["dusuk", 2048],
  ] as const)
    dosyalar[k].push(
      yaz(
        `gok/gorunum-${k}.webp`,
        await sharp(t, { limitInputPixels: false })
          .resize(w, w / 2)
          .webp({ quality: 82 })
          .toBuffer(),
      ),
    );
  return { ad: "gok", tur: "gok", ...PH(GOK), dosyalar };
}

rmSync(CIKTI, { recursive: true, force: true });
const [a, b, c, d] = await Promise.all([sirala(DOKULAR, 4, doku), gok(), insanlar(), modeller()]),
  l = [...a, b, ...c, ...d],
  hata = denetle(l);
await tasitlar();
if (hata.length) throw new Error(hata.join("\n"));
writeFileSync("varliklar.json", JSON.stringify(l, null, 1) + "\n");
console.log(`${l.length} varlik`);
