import { expect, test } from "vitest";
import { GirdiOkuyucu, type Olay } from "../src/oyun/girdi/girdi";
import { kolOku, OyunKolu } from "../src/oyun/girdi/oyun-kolu";

const kol = (axes = [0, 0, 0, 0], bas: Record<number, number> = {}) =>
  ({
    connected: true,
    mapping: "standard",
    axes,
    buttons: Array.from({ length: 17 }, (_, i) => ({ value: bas[i] ?? 0, pressed: (bas[i] ?? 0) > 0.5 })),
  }) as unknown as Gamepad;
test("tetikler gaz ve fren, sol cubuk direksiyon; orta bosluk sifir", () => {
  const g = kolOku(kol([1, 0, 0, 0], { 7: 0.6, 6: 0.2 }));
  expect([g.gaz, g.fren, g.direksiyon]).toEqual([0.6, 0.2, -1]);
  expect(kolOku(kol([0.1, 0.05])).direksiyon).toBe(0);
  const y = kolOku(kol([0, -1], { 0: 1 }), true);
  expect([y.gaz, y.kos, y.elFreni]).toEqual([1, true, false]);
});
test("kol cikarilinca gaz birakilir; dugme basili kaldikca olay bir kez gelir", () => {
  const g = new GirdiOkuyucu(),
    olay: Olay[] = [];
  g.olay = (o) => olay.push(o);
  let p: Gamepad | null = kol([0, 0], { 7: 1, 5: 1 });
  const k = new OyunKolu(
    g,
    () => [null, p],
    () => null,
  );
  k.guncelle(0.016, false);
  k.guncelle(0.016, false);
  expect(g.oku().gaz).toBe(1);
  expect(olay).toEqual(["vitesArti"]);
  p = null;
  k.guncelle(0.016, false);
  expect(g.oku()).toMatchObject({ gaz: 0, fren: 0, direksiyon: 0, elFreni: false });
});
test("pencere acikken kol sucsuz: arac gitmez, B pencereyi kapatir", () => {
  const g = new GirdiOkuyucu();
  let kapandi = 0;
  const k = new OyunKolu(
    g,
    () => [kol([0, 0], { 7: 1, 1: 1 })],
    () => ({ close: () => void kapandi++ }),
  );
  k.guncelle(0.016, false);
  expect(g.oku().gaz).toBe(0);
  expect(kapandi).toBe(1);
});
test("carpma titresimi, suren hafif yol titresimine takilmaz", () => {
  const guc: number[] = [],
    p = Object.assign(kol(), {
      vibrationActuator: {
        playEffect: (_: string, o: { strongMagnitude: number }) => (guc.push(o.strongMagnitude), Promise.resolve()),
      },
    }),
    k = new OyunKolu(
      new GirdiOkuyucu(),
      () => [p as unknown as Gamepad],
      () => null,
    );
  k.guncelle(0.016, false);
  k.titret(0.15, 90);
  k.titret(0.1, 90);
  expect(guc).toHaveLength(1);
  k.titret(0.9, 200);
  expect(guc).toHaveLength(2);
});
