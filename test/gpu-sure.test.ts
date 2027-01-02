import { expect, test } from "vitest";
import { GpuSure } from "../src/oyun/goruntu/gpu-sure";

const sahte = (uzanti = true) => {
  const h = { kopuk: false, hazir: 0, acik: 0, n: 0, silinen: 0 };
  const gl = {
    QUERY_RESULT_AVAILABLE: 1,
    QUERY_RESULT: 2,
    getExtension: () => (uzanti ? {} : null),
    createQuery: () => ({ no: h.n++ }),
    beginQuery: () => void h.acik++,
    endQuery: () => void h.acik--,
    getParameter: () => h.kopuk,
    getQueryParameter: (q: { no: number }, ne: number) => (ne === 1 ? q.no < h.hazir : (q.no + 1) * 2e6),
    deleteQuery: () => void h.silinen++,
  } as unknown as WebGL2RenderingContext;
  return { h, g: new GpuSure(gl) };
};
test("cevaplar sirayla ve gecikmeyle okunur, sorgu birikmez", () => {
  const { h, g } = sahte();
  for (let i = 0; i < 20; i++) {
    g.basla("dünya");
    g.basla("son");
    g.bitir();
  }
  expect(h.acik).toBe(0);
  expect(h.n).toBe(30);
  h.hazir = 2;
  g.bitir();
  expect(g.ms).toEqual([
    ["dünya", 2],
    ["son", 4],
  ]);
  g.kapat();
  expect(h.silinen).toBe(30);
});
test("kopuk olcum atilir; uzanti yoksa hic sorgu acilmaz", () => {
  const { h, g } = sahte();
  g.basla("dünya");
  h.hazir = 1;
  h.kopuk = true;
  g.bitir();
  expect(g.ms).toEqual([]);
  const y = sahte(false);
  y.g.basla("dünya");
  y.g.bitir();
  expect(y.h.n).toBe(0);
});
