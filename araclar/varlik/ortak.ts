import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ONBELLEK = "veri/onbellek";
export const CIKTI = "public/varlik";

/** Dosyayi bir kez indirir, sonraki calistirmalarda onbellekten okur. */
export async function indir(url: string): Promise<Buffer> {
  const yol = path.join(
    ONBELLEK,
    url
      .split("/")
      .at(-1)!
      .replace(/[^\w.-]/g, "_"),
  );
  if (existsSync(yol)) return readFileSync(yol);
  for (let d = 0; ; d++) {
    try {
      const y = await fetch(url, { headers: { "User-Agent": "halkali-surus-build/1.0" } });
      if (!y.ok) throw new Error(`${y.status} ${url}`);
      const b = Buffer.from(await y.arrayBuffer());
      mkdirSync(ONBELLEK, { recursive: true });
      writeFileSync(yol, b);
      return b;
    } catch (e) {
      if (d === 3) throw e;
      await new Promise((r) => setTimeout(r, 1000 * 2 ** d));
    }
  }
}

export function yaz(ad: string, b: Uint8Array | string): string {
  const y = path.join(CIKTI, ad);
  mkdirSync(path.dirname(y), { recursive: true });
  writeFileSync(y, b);
  return ad;
}

interface PhDosya {
  url: string;
}
export type PhBilgi = Record<string, Record<string, Record<string, PhDosya & { include?: Record<string, PhDosya> }>>>;
export const phDosya = async (id: string): Promise<PhBilgi> => {
  const y = `${ONBELLEK}/ph-${id}.json`;
  if (!existsSync(y)) {
    mkdirSync(ONBELLEK, { recursive: true });
    const c = await fetch(`https://api.polyhaven.com/files/${id}`, { headers: { "User-Agent": "halkali-surus-build/1.0" } });
    if (!c.ok) throw new Error(`${c.status} ${id}`);
    writeFileSync(y, await c.text());
  }
  return JSON.parse(readFileSync(y, "utf8"));
};

/** Isleri en cok n tanesi ayni anda olacak sekilde yurutur, sirayi korur. */
export async function sirala<T, R>(l: T[], n: number, f: (t: T) => Promise<R>): Promise<R[]> {
  const s: R[] = [];
  let i = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < l.length) {
        const k = i++;
        s[k] = await f(l[k]);
      }
    }),
  );
  return s;
}
