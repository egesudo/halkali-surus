// Harita parcasi iscisi: agir hesap ana is parcacigini durdurmasin. esbuild ile public/isci/parca.js olur.
import type { Parca, Temel } from "../ortak/bicim";
import { aktarilan, ParcaKurucu } from "../oyun/dunya/parca-kur";
import { dene, json } from "../oyun/yukle";
type Gelen = { kok: string; temel: Temel } | { ad: string };
const dur = new AbortController().signal,
  is = self as unknown as { onmessage: (e: MessageEvent<Gelen>) => void; postMessage(v: unknown, t?: Transferable[]): void };
let k: ParcaKurucu | undefined,
  sira: Promise<void> = Promise.resolve();
is.onmessage = ({ data: d }) => {
  if ("kok" in d) {
    k = new ParcaKurucu(d.temel, (ad) => dene(() => json<Parca>(`${d.kok}harita/${ad}.json`, dur), dur, 5));
    return;
  }
  sira = sira.then(async () => {
    try {
      const v = await k!.kur(d.ad);
      is.postMessage({ ad: d.ad, veri: v }, aktarilan(v));
    } catch (e) {
      is.postMessage({ ad: d.ad, hata: String(e) });
    }
  });
};
