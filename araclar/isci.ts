import { copyFileSync, mkdirSync } from "node:fs";
import { build } from "esbuild";
await build({
  entryPoints: ["src/isci/parca.ts"],
  outfile: "public/isci/parca.js",
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2022",
  define: { "process.env.NEXT_PUBLIC_PAKET": JSON.stringify(process.env.NEXT_PUBLIC_PAKET ?? "") },
  logLevel: "warning",
});
// Sikisik dokulari karta uygun bicime ceviren kod, three.js ile ayni surumden
mkdirSync("public/varlik/basis", { recursive: true });
for (const f of ["basis_transcoder.js", "basis_transcoder.wasm"])
  copyFileSync(`node_modules/three/examples/jsm/libs/basis/${f}`, `public/varlik/basis/${f}`);
