import { expect, test, type Page } from "@playwright/test";
type Kapi = {
  zaman: { saat: number; akis: boolean };
  hava: { hal(): object };
  oy: { konum: { x: number; y: number; z: number }; yon: number };
  s: object;
};
const hal = (p: Page) =>
    p.evaluate(() => {
      const o = (window as unknown as { __oyun: Kapi }).__oyun;
      return { saat: o.zaman.saat, tur: (o.hava.hal() as { tur: string; yagmur: number }), ...{ x: o.oy.konum.x, y: o.oy.konum.y, z: o.oy.konum.z, yon: o.oy.yon } }; // prettier-ignore
    }),
  basla = async (p: Page) => {
    await p.keyboard.press("KeyO");
    await p.getByRole("button", { name: "Hız ölçümü yap" }).click();
    await expect(p.getByText("Hız ölçülüyor, 1 / 5")).toBeVisible();
  };
test("hiz olcumu: iptalde ve sekme gizlenince yer, saat ve hava eski halinde", async ({ page }, bilgi) => {
  test.skip(bilgi.project.name === "telefon");
  test.setTimeout(200_000);
  await page.goto("/?debug&kalite=dusuk&saat=9&hava=sisli");
  await expect(page.getByText("km/s")).toBeVisible({ timeout: 80_000 });
  // Yazilimla cizim yavas: yalniz kareler seyrek, olcum suresi ayni
  await page.evaluate(() => ((window as unknown as { __oyun: Kapi }).__oyun.zaman.akis = false));
  await page.waitForTimeout(1500);
  const once = await hal(page);
  await basla(page);
  await expect(page.getByText("Hız ölçülüyor, 2 / 5")).toBeVisible({ timeout: 90_000 });
  expect((await hal(page)).saat).toBe(22);
  await page.getByRole("button", { name: "İptal" }).click();
  const ayni = async () => {
    const s = await hal(page);
    expect(s.saat).toBe(once.saat);
    expect(s.tur).toEqual(once.tur);
    expect(Math.hypot(s.x - once.x, s.z - once.z)).toBeLessThan(0.5);
    expect(Math.abs(s.yon - once.yon)).toBeLessThan(0.05);
  };
  await expect(page.getByText("Hız ölçülüyor")).toBeHidden();
  await ayni();
  await page.waitForTimeout(4000);
  await ayni();
  expect(Math.abs((await hal(page)).y - once.y)).toBeLessThan(0.3);

  await basla(page);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { value: true, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.getByText("Hız ölçülüyor")).toBeHidden();
  await ayni();
});
