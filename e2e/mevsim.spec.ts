import { expect, test } from "@playwright/test";
// Karli gun butceye sigar; ayardan secilen kar mevsimi kisa cevirir, mevsim oyunu yeniden kurmadan degisir.
/* eslint-disable @typescript-eslint/no-explicit-any */
test("kar ve mevsim ayari", async ({ page }) => {
  test.skip(test.info().project.name === "telefon");
  test.setTimeout(240_000);
  const hata: string[] = [];
  page.on("pageerror", (e) => hata.push(e.message));
  page.on("console", (m) => m.type() === "error" && hata.push(m.text()));
  await page.goto("/?debug&kalite=yuksek&mevsim=kis&hava=karli&saat=12");
  await page.waitForFunction(() => ((b) => b?.trafik && b.insanlar)((window as any).__oyun?.b), null, { timeout: 120_000 });
  for (const [x, z] of [
    [672, -1000],
    [1392, -1027],
  ]) {
    const [cagri, ucgen, ortu] = await page.evaluate(
      async ([x, z]) => {
        const o = (window as any).__oyun;
        o.r.setAnimationLoop(null);
        o.git(x, z);
        for (let i = 0; i < 220; i++) {
          o.cevre.akit(x, z, 30);
          await new Promise((r) => setTimeout(r, 5));
        }
        o.ilerlet(1.5);
        for (let i = 0; i < 3; i++) o.kare();
        return [o.r.info.render.calls, o.r.info.render.triangles, o.b.hava.ortu];
      },
      [x, z],
    );
    console.log("kar", x, cagri, ucgen);
    expect(ortu).toBe(1);
    expect(cagri).toBeLessThan(700);
    expect(ucgen).toBeLessThan(4_000_000);
  }
  // Ayar penceresinden
  await page.getByRole("button", { name: "Ayarlar" }).first().click();
  const sec = (ad: string, grup: string) => page.locator(`input[name=${grup}]`).and(page.getByLabel(ad, { exact: true }));
  await sec("Yaz", "mevsim").check({ force: true });
  expect(await page.evaluate(() => ((b) => [b.mevsim.mevsim, b.hava.ortu])((window as any).__oyun.b))).toEqual(["yaz", 0]);
  await sec("Karlı", "hava").check({ force: true });
  await expect(sec("Kış", "mevsim")).toBeChecked();
  expect(await page.evaluate(() => ((b) => [b.mevsim.mevsim, b.hava.tur])((window as any).__oyun.b))).toEqual(["kis", "karli"]);
  await sec("Sonbahar", "mevsim").check({ force: true });
  await expect(sec("Otomatik", "hava")).toBeChecked();
  expect(hata).toEqual([]);
});
