import { expect, test } from "@playwright/test";
// Gercek ekran kartinda eksi kanal "sayi degil" olur ve bembeyaz cizilir; yazilimla cizimde gorunmez. Bu yuzden degerin kendisi okunur.
type Uc = typeof import("three");
interface O {
  THREE: Uc;
  r: import("three").WebGLRenderer;
  b: { isik: unknown };
}
test("son islem karanlik ve doygun renklerde sifirin altina inmez", async ({ page }, bilgi) => {
  test.skip(bilgi.project.name === "telefon");
  await page.goto("/?debug&kalite=orta&saat=22&hava=acik");
  await page.waitForFunction(() => !!(window as unknown as { __oyun?: O }).__oyun?.b.isik, null, { timeout: 60000 });
  const [az, cok, bozuk] = await page.evaluate(() => {
    const { THREE, r, b } = (window as unknown as { __oyun: O }).__oyun,
      N = 64,
      birlesim = (b.isik as { birlesim: { passes: import("postprocessing").Pass[] } }).birlesim,
      son = birlesim.passes[birlesim.passes.length - 1],
      hedef = () => new THREE.WebGLRenderTarget(N, N, { type: THREE.FloatType, depthBuffer: false }),
      [giris, cikis] = [hedef(), hedef()],
      sahne = new THREE.Scene(),
      goz = new THREE.Camera(),
      eski = r.getRenderTarget();
    // Soldan saga koyudan aydinliga, alttan uste gri, kirmizi, yesil, mavi
    sahne.add(
      new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.ShaderMaterial({
          vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}",
          fragmentShader:
            "varying vec2 u;void main(){float a=u.x*u.x*u.x*4.;float k=floor(u.y*4.);gl_FragColor=vec4(k<1.?vec3(a):k<2.?vec3(a,0.,0.):k<3.?vec3(0.,a,0.):vec3(0.,0.,a),1.);}",
        }),
      ),
    );
    r.setRenderTarget(giris);
    r.render(sahne, goz);
    const ekrana = son.renderToScreen;
    son.renderToScreen = false;
    son.render(r, giris, cikis, 0);
    son.renderToScreen = ekrana;
    const v = new Float32Array(N * N * 4);
    r.readRenderTargetPixels(cikis, 0, 0, N, N, v);
    r.setRenderTarget(eski);
    giris.dispose();
    cikis.dispose();
    const k = [...v].filter((_, i) => i % 4 < 3);
    return [Math.min(...k), Math.max(...k), k.filter((x) => !Number.isFinite(x)).length];
  });
  console.log("son islem", az, cok, bozuk);
  expect(bozuk).toBe(0);
  expect(az).toBeGreaterThanOrEqual(0);
  expect(cok).toBeGreaterThan(0.5);
});
