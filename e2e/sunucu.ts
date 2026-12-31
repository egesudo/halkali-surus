// out/ klasorunu gzip ile sunar; yayin sunucusuna benzer.
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { gzipSync } from "node:zlib";
const TUR: Record<string, string> = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript",
    ".css": "text/css",
    ".json": "application/json",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
  },
  bellek = new Map<string, Buffer>();
createServer((q, r) => {
  const u = decodeURIComponent((q.url ?? "/").split("?")[0]),
    y = join("out", normalize(u === "/" ? "/index.html" : u));
  if (!existsSync(y) || !statSync(y).isFile()) {
    r.statusCode = 404;
    return r.end();
  }
  const e = extname(y);
  r.setHeader("content-type", TUR[e] ?? "application/octet-stream");
  if ([".html", ".js", ".css", ".json"].includes(e)) {
    if (!bellek.has(y)) bellek.set(y, gzipSync(readFileSync(y)));
    r.setHeader("content-encoding", "gzip");
    return r.end(bellek.get(y));
  }
  createReadStream(y).pipe(r);
}).listen(Number(process.env.PORT ?? 4173));
