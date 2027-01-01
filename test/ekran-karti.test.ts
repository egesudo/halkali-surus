import { expect, test } from "vitest";
import { kartCoz, kartUyarisi } from "../src/oyun/goruntu/ekran-karti";
test("tarayicinin verdigi satirdan kart adi ve turu cikar", () => {
  for (const [ham, ad, tur] of [
    ["ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11 vs_5_0 ps_5_0, D3D11)", "NVIDIA GeForce RTX 3060", "harici"],
    ["ANGLE (AMD, AMD Radeon RX 6600 (0x000073FF) Direct3D11 vs_5_0 ps_5_0, D3D11)", "AMD Radeon RX 6600", "harici"],
    [
      "ANGLE (Intel, Intel(R) Arc(TM) A750 Graphics (0x000056A1) Direct3D11 vs_5_0 ps_5_0, D3D11)",
      "Intel Arc A750 Graphics",
      "harici",
    ],
    [
      "ANGLE (Intel, Intel(R) UHD Graphics 630 (0x00003E9B) Direct3D11 vs_5_0 ps_5_0, D3D11)",
      "Intel UHD Graphics 630",
      "tumlesik",
    ],
    ["ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)", "AMD Radeon Graphics", "tumlesik"],
    ["ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)", undefined, "yazilim"],
    ["ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)", undefined, "yazilim"],
    ["NVIDIA GeForce GTX 1660/PCIe/SSE2", "NVIDIA GeForce GTX 1660", "harici"],
    ["", "", "bilinmiyor"],
  ] as const) {
    const k = kartCoz(ham);
    expect(k.tur, ham).toBe(tur);
    if (ad !== undefined) expect(k.ad).toBe(ad);
    expect(!!kartUyarisi(k)).toBe(tur === "yazilim" || tur === "tumlesik");
  }
});
