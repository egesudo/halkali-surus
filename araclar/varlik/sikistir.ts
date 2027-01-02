// Yuzey ve model dokularini ekran kartinin acmadan okudugu KTX2 bicimine cevirir: kartta sekizde bir yer tutar.
// npm run sikistir  (npm run varlik'tan sonra; yazi ve tabela dokulari tuvalde cizildigi icin burada degil)
import { spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTTextureWebP, KHRTextureBasisu } from "@gltf-transform/extensions";
import { encodeToKTX2 } from "ktx2-encoder";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";

const KOK = "public/varlik",
  ISCI = 3;
type Tur = "renk" | "kabartma" | "veri";
/** cevir: three.js resmi yukari dogru acar, sikisik doku kartta cevrilemez: dosyada cevrilmis durur. */
async function sikistir(resim: Uint8Array, tur: Tur, cevir: boolean, dusuk: boolean): Promise<Uint8Array> {
  let s = sharp(resim).ensureAlpha();
  if (cevir) s = s.flip();
  const { data, info } = await s.raw().toBuffer({ resolveWithObject: true }),
    yaz = console.log;
  console.log = () => {};
  try {
    return await encodeToKTX2(resim, {
      isUASTC: false,
      // Dusuk ayrintida once indirme boyu gelir
      qualityLevel: Math.round((tur === "kabartma" ? 255 : tur === "renk" ? 200 : 160) * (dusuk ? 0.55 : 1)),
      compressionLevel: 2,
      isNormalMap: tur === "kabartma",
      isPerceptual: tur === "renk",
      isSetKTX2SRGBTransferFunc: tur === "renk",
      generateMipmap: true,
      imageDecoder: async () => ({ width: info.width, height: info.height, data: new Uint8Array(data) }),
    });
  } finally {
    console.log = yaz;
  }
}
async function model(yol: string) {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
  const io = new NodeIO()
      .registerExtensions(ALL_EXTENSIONS)
      .registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder }),
    d = await io.read(yol);
  let n = 0;
  for (const t of d.getRoot().listTextures()) {
    if (t.getMimeType() === "image/ktx2") continue;
    t.setImage(await sikistir(t.getImage()!, "renk", false, /-(dusuk|uzak)/.test(yol))).setMimeType("image/ktx2");
    n++;
  }
  if (!n) return;
  d.getRoot()
    .listExtensionsUsed()
    .forEach((e) => e.extensionName === EXTTextureWebP.EXTENSION_NAME && e.dispose());
  d.createExtension(KHRTextureBasisu).setRequired(true);
  await io.write(yol, d);
}
const isler: string[] = [
  join(KOK, "doku/yaprak.webp"),
  ...["yuksek", "dusuk"].flatMap((k) =>
    readdirSync(join(KOK, "doku", k)).flatMap((ad) =>
      readdirSync(join(KOK, "doku", k, ad)).map((f) => join(KOK, "doku", k, ad, f)),
    ),
  ),
  ...readdirSync(join(KOK, "model")).map((f) => join(KOK, "model", f)),
]
  .filter((f) => /\.(webp|glb)$/.test(f))
  .sort((a, b) => statSync(b).size - statSync(a).size);
const no = process.argv[2];
if (no === undefined) {
  const boy = () => isler.reduce((t, f) => t + statSync(f.endsWith(".glb") || !existsSync(ktx(f)) ? f : ktx(f)).size, 0) / 1e6,
    once = boy();
  const k = await Promise.all(
    Array.from(
      { length: ISCI },
      (_, i) =>
        new Promise<number>((r) =>
          spawn("npx", ["tsx", process.argv[1], String(i)], { stdio: "inherit" }).on("exit", (c) => r(c ?? 1)),
        ),
    ),
  );
  if (k.some(Boolean)) process.exit(1);
  console.log(`${isler.length} dosya, ${once.toFixed(1)} -> ${boy().toFixed(1)} MB`);
} else
  for (const f of isler.filter((_, i) => i % ISCI === Number(no))) {
    if (f.endsWith(".glb")) await model(f);
    else {
      const tur: Tur = /kabartma/.test(f) ? "kabartma" : /orm/.test(f) ? "veri" : "renk";
      writeFileSync(ktx(f), await sikistir(readFileSync(f), tur, true, /doku.dusuk/.test(f)));
    }
  }
function ktx(f: string) {
  return f.replace(/\.webp$/, ".ktx2");
}
