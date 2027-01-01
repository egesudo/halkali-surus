// Agir hesaplarin sonucu veri/onbellek'te saklanir (git'e girmez). Anahtar girdinin ve hesabi yapan kodun ozetidir.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import type { Bellek } from "./arazi";

const YER = "veri/onbellek/hesap";
/** dosyalar: icerigi sonucu degistiren kod ve veri dosyalari. */
export function bellekKur(girdi: unknown, dosyalar: string[], yer = YER): Bellek {
  const o = createHash("sha256").update(JSON.stringify(girdi));
  for (const d of dosyalar) o.update(readFileSync(d));
  const anahtar = o.digest("hex").slice(0, 20);
  return (ad, hesapla) => {
    const dosya = `${yer}/${ad}-${anahtar}.bin`;
    if (existsSync(dosya)) {
      const b = readFileSync(dosya);
      return new Float64Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
    }
    const v = hesapla();
    mkdirSync(yer, { recursive: true });
    // Once gecici ada: yarim kalan yazim gecerli sonuc sanilmasin
    writeFileSync(`${dosya}.${process.pid}`, new Uint8Array(v.buffer, v.byteOffset, v.byteLength));
    renameSync(`${dosya}.${process.pid}`, dosya);
    // Son dort sonuc kalir
    const eski = readdirSync(yer).filter((f) => f.startsWith(`${ad}-`) && f.endsWith(".bin"));
    eski.sort((a, b) => statSync(`${yer}/${b}`).mtimeMs - statSync(`${yer}/${a}`).mtimeMs);
    for (const f of eski.slice(4)) rmSync(`${yer}/${f}`);
    return v;
  };
}
