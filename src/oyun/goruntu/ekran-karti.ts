// Tarayicinin oyunu hangi islemciyle cizdigi: kare hizi dusukse ilk bakilacak yer.
export type KartTuru = "harici" | "tumlesik" | "yazilim" | "bilinmiyor";
export interface EkranKarti {
  ad: string;
  tur: KartTuru;
}
/** ANGLE satirindan okunur ad: "ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x2504) Direct3D11 vs_5_0 ps_5_0, D3D11)" -> "NVIDIA GeForce RTX 3060". */
export function kartCoz(ham: string): EkranKarti {
  const ic = /^ANGLE \((.*)\)$/.exec(ham.trim())?.[1],
    ad = (ic ? (ic.split(/,\s*/)[1] ?? ic) : ham)
      .replace(/ANGLE Metal Renderer:\s*/i, "")
      .replace(/\s*\(0x[0-9a-f]+\)/gi, "")
      .replace(/\s*(Direct3D|OpenGL|Vulkan|D3D)\s?[\d.]*.*$/i, "")
      .replace(/\((R|TM)\)/gi, "")
      .replace(/\/PCIe.*$/i, "")
      .replace(/\s+/g, " ")
      .trim();
  if (/swiftshader|llvmpipe|softpipe|basic render|software/i.test(ham)) return { ad: ad || "Yazılım", tur: "yazilim" };
  if (!ad) return { ad: "", tur: "bilinmiyor" };
  if (/nvidia|geforce|quadro|\brtx\b|\bgtx\b|radeon (rx|pro|hd|r[579])|\brx ?\d{3,4}|intel arc|arc a\d|arc b\d|apple m/i.test(ad))
    return { ad, tur: "harici" };
  if (/intel|uhd|iris|radeon|vega/i.test(ad)) return { ad, tur: "tumlesik" };
  return { ad, tur: "bilinmiyor" };
}
export function kartOku(gl: WebGLRenderingContext | WebGL2RenderingContext): EkranKarti {
  const e = gl.getExtension("WEBGL_debug_renderer_info");
  return kartCoz(String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? ""));
}
/** Kullanicinin yapabilecegi is varsa uyari; yoksa bos. */
export function kartUyarisi(k: EkranKarti): string | undefined {
  if (k.tur === "yazilim")
    return "Tarayıcın oyunu ekran kartıyla değil işlemciyle çiziyor, bu yüzden çok yavaş çalışır. Tarayıcı ayarlarında Sistem bölümünü aç, “Kullanılabilir olduğunda grafik hızlandırma özelliğini kullan” seçeneğini işaretle ve tarayıcıyı yeniden başlat.";
  if (k.tur === "tumlesik")
    return `Oyunu işlemcinin içindeki grafik birimi çiziyor (${k.ad}). Bilgisayarında ayrı ekran kartı varsa oyun onunla çok daha akıcı olur: Windows’ta Ayarlar, Sistem, Ekran, Grafik yolunu aç, tarayıcını ekle, Seçenekler’den “Yüksek performans”ı seç ve tarayıcıyı tamamen kapatıp aç (Chrome’da adres çubuğuna chrome://restart yazmak yeter).`;
}
