import { expect, test, type Page } from "@playwright/test";
// Yalniz ilk test surekli cizer; digerleri donguyu durdurup kareyi elle cizer (yazilimla cizim yavas).
const ac = async (p: Page, q = "?debug&kalite=dusuk", dongu = false) => {
  await p.goto("/" + q);
  await expect(p.getByText("km/s")).toBeVisible({ timeout: 80_000 });
  if (!dongu)
    await p.evaluate(() =>
      (window as unknown as { __oyun: { r: import("three").WebGLRenderer } }).__oyun.r.setAnimationLoop(null),
    );
};
test("sayfa hatasiz acilir, dis istek yok, indirme siniri tutulur", async ({ page }, bilgi) => {
  // Yuksek kalite burada islemciyle cizilir: acilis tek basina bir dakikayi bulur
  test.setTimeout(150_000);
  const hata: string[] = [],
    dis: string[] = [];
  let boyut = 0;
  const isler: Promise<void>[] = [];
  page.on("pageerror", (e) => hata.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") hata.push(m.text());
  });
  page.on("request", (r) => {
    if (!/^(http:\/\/localhost:4173|blob:|data:)/.test(r.url())) dis.push(r.url());
  });
  page.on("requestfinished", (r) => {
    isler.push(
      r
        .sizes()
        .then((s) => {
          boyut += s.responseBodySize;
        })
        .catch(() => {}),
    );
  });
  await ac(page, bilgi.project.name === "telefon" ? "?debug" : "?debug&kalite=yuksek", true);
  await Promise.all(isler);
  expect(await page.evaluate(() => (window as unknown as { __oyun: { dongu(): number } }).__oyun.dongu())).toBe(1);
  expect(hata).toEqual([]);
  expect(dis).toEqual([]);
  console.log(bilgi.project.name, (boyut / 1e6).toFixed(1), "MB", await page.getByText("kare/sn").textContent());
  const [cagri, ucgen] = await page.evaluate(() => {
    const r = (window as unknown as { __oyun: { r: { info: { render: { calls: number; triangles: number } } } } }).__oyun.r.info
      .render;
    return [r.calls, r.triangles];
  });
  if (bilgi.project.name === "telefon") {
    expect(cagri).toBeLessThan(330);
    expect(ucgen).toBeLessThan(900_000);
  }
  expect(boyut).toBeLessThan(bilgi.project.name === "telefon" ? 15e6 : 30e6);
  expect(boyut).toBeGreaterThan(1e6);
  await expect(page.getByRole("link", { name: "© OpenStreetMap katkıcıları" })).toHaveAttribute(
    "href",
    "https://www.openstreetmap.org/copyright",
  );
  await page.getByRole("button", { name: "Emeği geçenler" }).click();
  await expect(page.getByText("Microsoft Rocketbox (MIT)")).toBeVisible();
  const yer = page.getByRole("listitem").filter({ hasText: "İşletme türleri ve yerleri" });
  await expect(yer.getByRole("link")).toHaveAttribute("href", "https://docs.overturemaps.org/attribution/");
});
test("inmeyen doku oyunu durdurmaz, sonradan gelir", async ({ page }, bilgi) => {
  test.skip(bilgi.project.name === "masaustu");
  let n = 0;
  // Once sikisik doku, sonra yedegi webp inmez
  await page.route("**/doku/*/asfalt/renk.ktx2", (r) => r.fulfill({ status: 503 }));
  await page.route("**/doku/*/asfalt/renk.webp", (r) => (n++ < 2 ? r.fulfill({ status: 503 }) : r.continue()));
  await ac(page);
  await expect.poll(() => n, { timeout: 30_000 }).toBeGreaterThanOrEqual(3);
});
test("harita gelmezse aciklama yazar", async ({ page }) => {
  await page.route("**/harita/temel.json", (r) => r.fulfill({ status: 503 }));
  await page.goto("/");
  await expect(page.getByText("Harita açılamadı. Bağlantını kontrol edip sayfayı yenile.")).toBeVisible();
});
test("camdaki gunes parlamasi ekrani karartmaz", async ({ page }, bilgi) => {
  test.skip(bilgi.project.name === "telefon");
  await ac(page, "?debug&kalite=yuksek");
  await page.waitForFunction(() => {
    const o = (window as unknown as { __oyun: { trafik(): unknown; insanlar(): unknown } }).__oyun;
    return !!o.trafik() && !!o.insanlar();
  });
  const orta = await page.evaluate(async () => {
    const o = (
      window as unknown as {
        __oyun: {
          k: import("three").PerspectiveCamera;
          r: import("three").WebGLRenderer;
          ciz(): void;
          serbest(a: boolean): void;
          cevre: { arazi: { oku(x: number, z: number): number } };
        };
      }
    ).__oyun;
    o.serbest(true);
    const y = o.cevre.arazi.oku(-450, -500);
    o.k.position.set(-430, y + 28, -430);
    o.k.lookAt(-450, y + 5, -500);
    o.k.updateMatrixWorld();
    o.ciz();
    const g = o.r.getContext(),
      p = new Uint8Array(4 * 400),
      w = g.drawingBufferWidth,
      h = g.drawingBufferHeight;
    // Isik olceri ayni karede okuma tamponunu bagli birakmis olabilir: bagliyken readPixels bos doner
    (g as WebGL2RenderingContext).bindBuffer((g as WebGL2RenderingContext).PIXEL_PACK_BUFFER, null);
    let t = 0;
    for (const y of [0.3, 0.5, 0.7]) {
      g.readPixels((w - 400) >> 1, Math.floor(h * y), 400, 1, g.RGBA, g.UNSIGNED_BYTE, p);
      t += p.reduce((a, b) => a + b, 0) / p.length;
    }
    return t / 3;
  });
  expect(orta).toBeGreaterThan(90);
});
type Deney = {
  cevre: { arazi: { oku(x: number, z: number): number } };
  arac: { konum: { x: number; y: number; z: number }; hizKmh: number };
  ilerlet(sn: number): void;
};
const olc = (p: Page) =>
  p.evaluate(() => {
    const { arac: a, cevre } = (window as unknown as { __oyun: Deney }).__oyun;
    // y: yolun ustunde kalan pay
    return { x: a.konum.x, y: a.konum.y - cevre.arazi.oku(a.konum.x, a.konum.z), z: a.konum.z, hiz: a.hizKmh };
  });
test("surus: gaz verince arac yolda ilerler, birakinca durur", async ({ page }, bilgi) => {
  await ac(page, "?debug&trafiksiz&kalite=dusuk");
  await page.evaluate(() => (window as unknown as { __oyun: Deney }).__oyun.ilerlet(1));
  const a = await olc(page);
  expect(Math.abs(a.y)).toBeLessThan(0.25);
  if (bilgi.project.name === "telefon")
    await page
      .getByRole("button", { name: "Gaz" })
      .dispatchEvent("pointerdown", { pointerId: 1, isPrimary: true, button: 0 })
      .catch(() => {});
  else await page.keyboard.down("KeyW");
  await page.evaluate(() => (window as unknown as { __oyun: Deney }).__oyun.ilerlet(4));
  const b = await olc(page);
  expect(b.hiz).toBeGreaterThan(25);
  expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeGreaterThan(12);
  expect(Math.abs(b.y)).toBeLessThan(0.3);
});
test("yayalar gelir ve yurur", async ({ page }, bilgi) => {
  test.skip(bilgi.project.name === "telefon");
  await ac(page, "?debug&kalite=orta&saat=13&hava=acik");
  type Y = {
    insanlar(): { yuruyus: { liste: { x: number; z: number; uyku?: boolean }[] } } | undefined;
    ilerlet(sn: number): void;
  };
  await page.waitForFunction(() => !!(window as unknown as { __oyun: { insanlar(): unknown } }).__oyun.insanlar());
  const yol = await page.evaluate(() => {
    const o = (window as unknown as { __oyun: Y }).__oyun,
      l = (o.ilerlet(1), o.insanlar()!.yuruyus.liste.filter((y) => !y.uyku)),
      a = l.map((y) => [y.x, y.z]);
    o.ilerlet(3);
    return l.map((y, i) => Math.hypot(y.x - a[i][0], y.z - a[i][1]));
  });
  expect(yol.length).toBeGreaterThanOrEqual(8);
  expect(yol.filter((u) => u > 1.5).length).toBeGreaterThan(yol.length / 2);
});
test("sehir surdukce akar: zemin kaybolmaz, uzak parca silinir", async ({ page }, bilgi) => {
  test.skip(bilgi.project.name === "telefon");
  await ac(page, "?debug&kalite=orta");
  type A = {
    arac: {
      konum: { x: number; y: number; z: number };
      hizVer(h: number): void;
      yerlestir(k: { x: number; y: number; z: number }, yon: number): void;
    };
    ilerlet(sn: number): void;
    cevre: {
      parcalar: Map<string, unknown>;
      seritYeri(x: number, z: number, y: number): { x: number; z: number; yon: number };
      hazir(x: number, z: number): boolean;
      yukseklik(x: number, z: number, ust: number): number;
      akit(x: number, z: number): void;
    };
  };
  const son = await page.evaluate(async () => {
    const o = (window as unknown as { __oyun: A }).__oyun;
    let enAlt = 9,
      enCok = 0;
    const ilk = [...o.cevre.parcalar.keys()];
    for (const [x, z] of [
      [-300, -430],
      [-60, -420],
      [200, -380],
      [420, -330],
      [640, -300],
    ]) {
      for (let i = 0; i < 1500 && !o.cevre.hazir(x, z); i++) {
        o.cevre.akit(x, z);
        await new Promise((r) => setTimeout(r, 5));
      }
      const y = o.cevre.seritYeri(x, z, 1.57),
        yer = (q: { x: number; z: number }) => o.cevre.yukseklik(q.x, q.z, Infinity);
      o.arac.yerlestir({ x: y.x, y: yer(y) + 0.1, z: y.z }, y.yon);
      o.ilerlet(0.7);
      enAlt = Math.min(enAlt, o.arac.konum.y - yer(o.arac.konum));
      enCok = Math.max(enCok, o.cevre.parcalar.size);
    }
    return { enAlt, enCok, kalan: ilk.filter((k) => o.cevre.parcalar.has(k)).length, ilk: ilk.length };
  });
  console.log(JSON.stringify(son));
  expect(son.enAlt).toBeGreaterThan(-0.3);
  expect(son.enCok).toBeLessThan(26);
  expect(son.kalan).toBeLessThan(son.ilk);
});
test("trafik akar, kare butcesi trafikle de tutar", async ({ page }, bilgi) => {
  // Kalite sabit: kendi secimi karta bakar, yazilimla cizen sunucuda "dusuk" ve az trafikle baslar
  await ac(page, `?debug&kalite=${bilgi.project.name === "telefon" ? "orta" : "yuksek"}`);
  type O = {
    trafik(): { t: { liste: { v: number }[] } } | undefined;
    cizer(): { cizilen: number } | undefined;
    ilerlet(sn: number): void;
    kare(): void;
    r: { info: { render: { calls: number; triangles: number } } };
  };
  await page.waitForFunction(
    () => {
      const o = (window as unknown as { __oyun: O }).__oyun;
      return !!o.trafik() && !!o.cizer();
    },
    null,
    { timeout: 60_000 },
  );
  const [n, giden, cizilen, cagri, ucgen] = await page.evaluate(() => {
    const o = (window as unknown as { __oyun: O }).__oyun;
    o.ilerlet(6);
    o.kare();
    const l = o.trafik()!.t.liste,
      i = o.r.info.render;
    return [l.length, l.filter((a) => a.v > 2).length, o.cizer()!.cizilen, i.calls, i.triangles];
  });
  console.log(bilgi.project.name, { n, giden, cizilen, cagri, ucgen });
  expect(n).toBeGreaterThan(15);
  expect(giden).toBeGreaterThan(n / 3);
  expect(cizilen).toBeGreaterThan(2);
  if (bilgi.project.name === "telefon") {
    expect(cagri).toBeLessThan(330);
    expect(ucgen).toBeLessThan(900_000);
  }
});
test("inilir, yurunur, yeniden binilir; ses acilir ve kapanir", async ({ page }, bilgi) => {
  await ac(page, "?debug&trafiksiz&kalite=dusuk");
  type O = {
    oy: { arac: object | null; konum: { x: number; z: number } };
    ilerlet(sn: number): void;
    kare(): void;
    ses: { sessiz: boolean; c?: AudioContext };
  };
  const o = <T>(f: (o: O) => T) => page.evaluate(`(${f.toString()})(window.__oyun)`) as Promise<T>,
    telefon = bilgi.project.name === "telefon";
  await o((q) => q.ilerlet(1));
  const bas = async (ad: RegExp) => {
    if (telefon) await page.getByRole("button", { name: ad }).first().click();
    else await page.keyboard.press("KeyE");
  };
  await bas(/İn$/);
  await expect.poll(() => o((q) => !q.oy.arac)).toBe(true);
  const a = await o((q) => ({ x: q.oy.konum.x, z: q.oy.konum.z }));
  await expect(page.getByRole("button", { name: /Bin: 1964 Cadillac DeVille/ })).toBeVisible();
  if (!telefon) {
    await page.keyboard.down("KeyA");
    await o((q) => q.ilerlet(1.5));
    await page.keyboard.up("KeyA");
    const b = await o((q) => ({ x: q.oy.konum.x, z: q.oy.konum.z }));
    expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeGreaterThan(0.8);
    await page.keyboard.down("KeyD");
    await o((q) => q.ilerlet(1.3));
    await page.keyboard.up("KeyD");
  }
  await expect.poll(() => o((q) => q.ses.c?.state)).toBe("running");
  await bas(/Bin/);
  await expect.poll(() => o((q) => !!q.oy.arac)).toBe(true);
  await page.keyboard.press("KeyM");
  expect(await o((q) => q.ses.sessiz)).toBe(true);
});

test("haritadan gidilir; saat, ses ve kalite secimi saklanir", async ({ page }, bilgi) => {
  await ac(page, "?debug&trafiksiz&kalite=dusuk");
  type O = {
    oy: { konum: { x: number; z: number } };
    zaman: { saat: number };
    ilerlet(sn: number): void;
    cevre: { hazir(x: number, z: number): boolean; akit(x: number, z: number, ms?: number): void };
  };
  const o = <T>(f: (o: O) => T) => page.evaluate(`(${f.toString()})(window.__oyun)`) as Promise<T>;
  await page.getByRole("button", { name: "Haritayı aç" }).click();
  const h = page.getByLabel("Halkalı haritası");
  await expect(h).toBeVisible();
  const k = (await h.boundingBox())!;
  expect(k.height).toBeGreaterThan(240);
  expect(k.y + k.height).toBeLessThan(page.viewportSize()!.height);
  await h.click({ position: { x: k.width * 0.6, y: k.height * 0.7 } });
  await page.screenshot({ path: `test-results/harita-${bilgi.project.name}.png` });
  await page.getByRole("button", { name: "Buraya git" }).click();
  await expect(h).toBeHidden();
  const y = await o((q) => ({ x: q.oy.konum.x, z: q.oy.konum.z }));
  expect(Math.hypot(y.x + 447, y.z + 452)).toBeGreaterThan(400);
  await expect
    .poll(
      () =>
        o((q) => {
          for (let i = 0; i < 12; i++) q.cevre.akit(q.oy.konum.x, q.oy.konum.z, 5);
          return q.cevre.hazir(q.oy.konum.x, q.oy.konum.z);
        }),
      { timeout: 20000 },
    )
    .toBe(true);
  await o((q) => q.ilerlet(1));
  const b = await o((q) => ({ x: q.oy.konum.x, z: q.oy.konum.z, y: (q.oy.konum as unknown as { y: number }).y }));
  expect(b.y).toBeGreaterThan(-1);
  expect(Math.hypot(b.x - y.x, b.z - y.z)).toBeLessThan(12);
  await page.getByRole("button", { name: "Ayarlar" }).first().click();
  await page.getByRole("button", { name: "Gece", exact: true }).click();
  await page.getByLabel(/Ses düzeyi/).fill("35");
  await page.screenshot({ path: `test-results/ayar-${bilgi.project.name}.png` });
  expect(await o((q) => q.zaman.saat)).toBeGreaterThan(21.9);
  await page.getByRole("button", { name: "Kapat", exact: true }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("halkali-ayar")!))).toMatchObject({
    ses: 0.35,
    kalite: "oto",
  });
  await page.reload();
  await expect(page.getByRole("button", { name: "Haritayı aç" })).toBeVisible({ timeout: 60000 });
  expect(await o((q) => q.zaman.saat)).toBeGreaterThan(21.9);
});

test("ayar satirlari ust uste binmez; elle viteste vites dugmeleri gelir", async ({ page }, bilgi) => {
  await ac(page, "?debug&trafiksiz&kalite=dusuk");
  await page.evaluate(() =>
    (window as unknown as { __oyun: { r: import("three").WebGLRenderer } }).__oyun.r.setAnimationLoop(null),
  );
  await page.getByRole("button", { name: "Ayarlar" }).first().click();
  const kutular = await page.locator("dialog[open] fieldset, dialog[open] label:has(input[type=checkbox])").evaluateAll((l) =>
    l.map((q) => {
      const r = q.getBoundingClientRect();
      return [r.left, r.top, r.right, r.bottom];
    }),
  );
  expect(kutular.length).toBeGreaterThan(3);
  kutular.forEach((a, i) =>
    kutular
      .slice(i + 1)
      .forEach((b) => expect(a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1).toBe(false)),
  );
  expect(await page.locator("dialog[open]").evaluate((q) => q.scrollWidth - q.clientWidth)).toBeLessThan(2);
  await page.getByRole("radio", { name: "Elle" }).check({ force: true });
  await page.screenshot({ path: `test-results/ayar-${bilgi.project.name}.png` });
  await page.keyboard.press("Escape");
  if (bilgi.project.name === "telefon") {
    await expect(page.getByRole("button", { name: /Vites \+/ })).toBeVisible();
    await page.screenshot({ path: "test-results/vites.png" });
  }
});

test("yer aranir, yol tarifi alinir, pastanede oturulur, kalkilir", async ({ page }, bilgi) => {
  test.skip(bilgi.project.name === "telefon");
  await ac(page, "?debug&trafiksiz&kalite=dusuk&saat=11&hava=acik");
  type Yer = { x: number; y: number; z: number; yon: number; tur: string; oda?: string };
  type O = {
    git(x: number, z: number): void;
    ilerlet(sn: number): void;
    kare(): void;
    ses: { sessiz: boolean };
    THREE: typeof import("three");
    oy: { arac?: object; konum: import("three").Vector3; yuruyen?: { yerlestir(v: import("three").Vector3): void } };
    b: { oturma?: object; cevre: { etkiYerleri(x: number, z: number, r: number): Yer[] } };
    cevre: { hazir(x: number, z: number): boolean; akit(x: number, z: number, ms?: number): void };
  };
  const o = <T>(f: (o: O) => T) => page.evaluate(`(${f.toString()})(window.__oyun)`) as Promise<T>;
  // Aramadan once sokagin oteki ucunda: tarif hemen bitmesin
  await o((q) => q.git(1330, -1100));
  await expect
    .poll(
      () =>
        o((q) => {
          for (let i = 0; i < 12; i++) q.cevre.akit(1371, -978, 5);
          return q.cevre.hazir(1371, -978) && q.b.cevre.etkiYerleri(1371, -978, 12).some((y) => y.oda === "pastane");
        }),
      { timeout: 30_000 },
    )
    .toBe(true);
  await page.keyboard.press("KeyN");
  const ara = page.getByRole("searchbox");
  // Kutuya yazilan harfler oyunun tuslarini calistirmaz: M sesi kapatmaz, N haritayi kapatmaz
  const sessiz = await o((q) => q.ses.sessiz);
  await ara.pressSequentially("mnmrh");
  await expect(ara).toHaveValue("mnmrh");
  expect(await o((q) => q.ses.sessiz)).toBe(sessiz);
  await expect(page.getByText("Bu adda bir yer yok", { exact: false })).toBeVisible();
  await ara.fill("cavusoglu");
  await expect(page.getByRole("button", { name: /Çavuşoğulları Pastanesi/ })).toBeVisible();
  await page.keyboard.press("Enter");
  await page.screenshot({ path: `test-results/arama-${bilgi.project.name}.png` });
  await page.getByRole("button", { name: "Yol tarifi" }).click();
  await o((q) => {
    for (let i = 0; i < 20; i++) q.ilerlet(0.02);
    q.kare();
  });
  await expect(page.getByRole("button", { name: "Tarifi bırak" })).toBeVisible();
  await o((q) => {
    q.git(1371, -978);
    q.ilerlet(0.5);
  });
  // Iner, iceri girer, bos sandalyeye oturur
  await page.keyboard.press("KeyE");
  await expect.poll(() => o((q) => !q.oy.arac)).toBe(true);
  await o((q) => {
    const y = q.b.cevre.etkiYerleri(1371, -978, 12).find((k) => k.oda === "pastane" && k.tur === "otur")!;
    q.oy.yuruyen!.yerlestir(new q.THREE.Vector3(y.x + Math.sin(y.yon) * 0.5, y.y + 0.05, y.z + Math.cos(y.yon) * 0.5));
    q.ilerlet(0.3);
    // Ekrandaki oneri birkac karede bir yenilenir
    for (let i = 0; i < 12; i++) q.kare();
  });
  await expect(page.getByText("Otur, çay iç")).toBeVisible();
  await page.keyboard.press("KeyE");
  await expect.poll(() => o((q) => !!q.b.oturma)).toBe(true);
  await o((q) => {
    q.ilerlet(1);
    q.kare();
  });
  await page.screenshot({ path: `test-results/pastane-${bilgi.project.name}.png` });
  await page.keyboard.press("KeyE");
  await expect.poll(() => o((q) => !q.b.oturma)).toBe(true);
});
