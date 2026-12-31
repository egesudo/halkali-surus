/** Yayin paketinde bir dosyanin bulundugu paket; undefined: tek basina durur. */
export function paketAdi(yol: string): string | undefined {
  const [ust, ...k] = yol.split("/"),
    son = k.at(-1) ?? "";
  if (ust === "harita") {
    const m = /^(-?\d+)_(-?\d+)\.json$/.exec(son);
    return m ? `harita_${Math.floor(Number(m[1]) / 3)}_${Math.floor(Number(m[2]) / 3)}` : undefined;
  }
  if (ust !== "varlik") return undefined;
  if (k[0] === "doku") return `doku_${k[1]}`;
  if (k[0] === "model")
    return /-yuksek\./.test(son) ? "model_yuksek" : /-(dusuk|uzak)\./.test(son) ? "model_dusuk" : "model_ortak";
  return k.length > 1 ? k[0] : undefined;
}
