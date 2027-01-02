import { expect, test } from "@playwright/test";
// Oyuncunun aracinda kemikli surucu oturur, iceriden gorunum calisir, inince kisi dik yurur.
/* eslint-disable @typescript-eslint/no-explicit-any */
test("surucu direksiyonu tutar, iceriden surulur, inince ayaga kalkar", async ({ page }, bilgi) => {
  test.skip(bilgi.project.name === "telefon");
  test.setTimeout(150_000);
  const hata: string[] = [];
  page.on("pageerror", (e) => hata.push(e.message));
  page.on("console", (m) => m.type() === "error" && hata.push(m.text()));
  await page.goto("/?debug&kalite=yuksek&mevsim=yaz&hava=acik&saat=11");
  await page.waitForFunction(
    () => {
      const o = (window as any).__oyun;
      return !!o?.trafik() && !!o.cizer() && !!o.insanlar() && !!o.b.kisi;
    },
    null,
    { timeout: 90_000 },
  );
  await page.evaluate(async () => {
    const o = (window as any).__oyun,
      [x, z] = [672, -1000];
    o.r.setAnimationLoop(null);
    o.git(x, z);
    const t = performance.now();
    while (performance.now() - t < 20_000 && !o.cevre.tamam(x, z)) {
      o.cevre.akit(x, z, 40);
      await new Promise((r) => setTimeout(r, 4));
    }
    o.ilerlet(0.3);
  });
  const el = () =>
    page.evaluate(() => {
      const o = (window as any).__oyun,
        a = o.oy.arac,
        V = o.THREE.Vector3,
        ters = a.araDonus(o.b.saat.oran).clone().invert(),
        K = a.araKonum(o.b.saat.oran).clone();
      const yerel = (ad: string) => o.b.kisi.kemik(ad).getWorldPosition(new V()).sub(K).applyQuaternion(ters);
      o.b.kisi.grup.updateWorldMatrix(true, true);
      // Simidin merkezi: tasitlar.ts deville
      const m = new V(0.4, 0.94, 0.37);
      o.r.info.reset();
      o.ciz();
      return {
        sol: yerel("Bip01_L_Hand").distanceTo(m),
        sag: yerel("Bip01_R_Hand").distanceTo(m),
        gorunur: o.b.kisi.grup.visible,
        bas: o.b.kisi.kemik("Bip01_Head").scale.x,
        goz: o.k.position.clone().sub(K).applyQuaternion(ters).toArray(),
        cizim: o.r.info.render.calls,
      };
    });
  const dur = await el();
  expect(dur.gorunur).toBe(true);
  for (const d of [dur.sol, dur.sag]) expect(Math.abs(d - 0.21)).toBeLessThan(0.05);
  // C: yakin, uzak, kaput, iceriden
  for (let i = 0; i < 3; i++) await page.keyboard.press("KeyC");
  await page.keyboard.down("KeyW");
  await page.keyboard.down("KeyA");
  await page.evaluate(() => (window as any).__oyun.ilerlet(1.2));
  const don = await el();
  await page.keyboard.up("KeyW");
  await page.keyboard.up("KeyA");
  expect(don.bas).toBeLessThan(0.01);
  expect(Math.abs(don.goz[0] - 0.4)).toBeLessThan(0.05);
  expect(don.goz[1]).toBeGreaterThan(1.15);
  for (const d of [don.sol, don.sag]) expect(Math.abs(d - 0.21)).toBeLessThan(0.07);
  expect(don.cizim).toBeLessThan(700);
  // Uc ayna arkadaki sahneyi gosterir; ayardan kapatilinca cizilmez
  const ayna = await page.evaluate(() => {
    const o = (window as any).__oyun,
      bul = () => {
        const l: any[] = [];
        o.b.s.traverse((q: any) => q.name === "ayna" && l.push(q));
        return l;
      };
    for (let i = 0; i < 8; i++) o.ciz();
    const acik = bul().map((q) => {
      const d = q.material.map,
        w = d.image.width,
        h = d.image.height,
        v = new Uint16Array(w * h * 4),
        hedef = q.userData.hedef;
      o.r.readRenderTargetPixels(hedef, 0, 0, w, h, v);
      let t = 0,
        az = 99,
        cok = 0;
      for (let i = 0; i < v.length; i += 4) {
        const y = o.THREE.DataUtils.fromHalfFloat(v[i + 1]);
        t += y;
        az = Math.min(az, y);
        cok = Math.max(cok, y);
      }
      return { ort: (t * 4) / v.length, fark: cok - az };
    });
    o.b.ayna = false;
    o.ilerlet(0.05);
    const kapali = bul().filter((q) => q.visible && q.parent.visible).length;
    o.b.ayna = true;
    return { acik, kapali };
  });
  expect(ayna.acik.length).toBe(3);
  for (const a of ayna.acik) {
    expect(a.ort).toBeGreaterThan(0.02);
    expect(a.fark).toBeGreaterThan(0.05);
  }
  expect(ayna.kapali).toBe(0);
  // Durup iner: kisi dik durur, basi yerindedir
  await page.keyboard.down("Space");
  await page.evaluate(() => (window as any).__oyun.ilerlet(2.5));
  await page.keyboard.up("Space");
  await page.keyboard.press("KeyE");
  const yaya = await page.evaluate(() => {
    const o = (window as any).__oyun;
    o.ilerlet(0.5);
    const g = o.b.kisi.grup,
      V = o.THREE.Vector3;
    g.updateWorldMatrix(true, true);
    return {
      arac: !!o.oy.arac,
      gorunum: o.takip.gorunum,
      bas: o.b.kisi.kemik("Bip01_Head").scale.x,
      boy: o.b.kisi.kemik("Bip01_Head").getWorldPosition(new V()).y - g.position.y,
      yatik: Math.abs(g.rotation.x) + Math.abs(g.rotation.z),
    };
  });
  expect(yaya).toMatchObject({ arac: false, gorunum: 0, bas: 1, yatik: 0 });
  expect(yaya.boy).toBeGreaterThan(1.35);
  expect(hata).toEqual([]);
});
