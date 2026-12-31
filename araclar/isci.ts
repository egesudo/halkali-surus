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
