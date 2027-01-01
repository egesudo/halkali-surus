import { expect, test } from "@playwright/test";
// Kesif defteri: onunden gecilen yer yazilir, P fotograf ceker, K acar; sayfa yenilenince kayit durur.
/* eslint-disable @typescript-eslint/no-explicit-any */
// Yazilimla cizen sunucuda kucuk ekran yeter
test.use({ viewport: { width: 960, height: 600 } });
test("yer, an ve fotograf deftere girer", async ({ page }) => {
  test.skip(test.info().project.name === "telefon");
  test.setTimeout(240_000);
  const hata: string[] = [];
  page.on("pageerror", (e) => hata.push(e.message));
  page.on("console", (m) => m.type() === "error" && hata.push(m.text()));
  const ac = async () => {
    await page.goto("/?debug&kalite=dusuk&mevsim=ilkbahar&hava=acik&saat=11&trafiksiz");
    await page.waitForFunction(() => (window as any).__oyun?.b.rehber.dizin.length > 0, null, { timeout: 120_000 });
    // Yazilimla cizen sunucuda dongu tuslari bekletir; kareler elle cizilir
    await page.evaluate(() => (window as any).__oyun.r.setAnimationLoop(null));
  };
  await ac();
  // Once sokakta, sonra pastanenin onunde durulur
  const ad = await page.evaluate(async () => {
    const o = (window as any).__oyun,
      k = o.b.rehber.dizin.find((q: any) => q[0].startsWith("Çavuşoğulları"));
    if (o.oy.arac) o.girdi.olay("bin");
    const s = o.b.rehber.dizin.find((q: any) => q[0] === "1. Karadut Sokağı");
    for (const q of [s, k]) {
      o.git(q[2], q[3]);
      for (let i = 0; i < 160; i++) {
        o.cevre.akit(q[2], q[3], 30);
        await new Promise((r) => setTimeout(r, 5));
      }
      o.ilerlet(2.5);
    }
    o.oy.yuruyen.yerlestir(new o.THREE.Vector3(k[2], o.cevre.yukseklik(k[2], k[3]) + 0.1, k[3]));
    o.ilerlet(1);
    return k[0];
  });
  await page.keyboard.press("KeyP");
  await page.evaluate(() => (window as any).__oyun.kare());
  await page.keyboard.press("KeyK");
  const defter = page.getByRole("dialog").filter({ hasText: "Keşif defteri" });
  await expect(defter).toBeVisible();
  await defter.getByRole("button", { name: /Yeme içme/ }).click();
  await expect(defter.getByRole("region", { name: "Yeme içme" }).getByText(ad)).toBeVisible();
  await defter.getByRole("button", { name: /Sokaklar/ }).click();
  await expect(defter.getByText("1. Karadut Sokağı", { exact: true })).toBeVisible();
  await defter.getByRole("tab", { name: "Anlar" }).click();
  await expect(defter.getByText("Halkalı'da ilkbahar")).toBeVisible();
  // Fotograf gercekten goruntu tasir: tek renk degildir
  await defter.getByRole("tab", { name: "Fotoğraflar" }).click();
  const renk = await defter.locator("img").evaluate(async (i: HTMLImageElement) => {
    await i.decode();
    const c = document.createElement("canvas").getContext("2d")!;
    c.drawImage(i, 0, 0, 32, 18);
    return new Set(Array.from(new Uint32Array(c.getImageData(0, 0, 32, 18).data.buffer))).size;
  });
  expect(renk).toBeGreaterThan(50);
  await ac();
  await page.keyboard.press("KeyK");
  await defter.getByRole("tab", { name: "Fotoğraflar" }).click();
  await expect(defter.locator("img")).toHaveCount(1);
  await defter.getByRole("button", { name: /sil/ }).click();
  await expect(defter.locator("img")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(defter).toBeHidden();
  expect(hata).toEqual([]);
});
