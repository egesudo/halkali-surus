// Acik cizgileri uc uca ekleyip kapali halka yapar. Yalniz ayni dugumde bulusanlar birlesir; yakin duran uclar birlestirilmez.
export function halkaKur<T>(cizgiler: T[][], kim: (t: T) => string | number): { halkalar: T[][]; acik: number } {
  const halkalar: T[][] = [],
    kalan: T[][] = [];
  for (const c of cizgiler) (c.length > 3 && kim(c[0]) === kim(c.at(-1)!) ? halkalar : kalan).push([...c]);
  let acik = 0;
  while (kalan.length) {
    const z = kalan.shift()!;
    for (;;) {
      if (z.length > 3 && kim(z[0]) === kim(z.at(-1)!)) {
        halkalar.push(z);
        break;
      }
      const son = kim(z.at(-1)!),
        i = kalan.findIndex((q) => kim(q[0]) === son || kim(q.at(-1)!) === son);
      if (i < 0) {
        acik++;
        break;
      }
      const [q] = kalan.splice(i, 1);
      z.push(...(kim(q[0]) === son ? q : q.reverse()).slice(1));
    }
  }
  return { halkalar, acik };
}
