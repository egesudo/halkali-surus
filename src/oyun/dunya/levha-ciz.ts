// Levha ve tabelalarin yazili yuzleri: her tur kendi tuvaline cizilir; dukkan tabelalari tek atlasta toplanir.
import * as THREE from "three";
import { REKLAMLAR } from "../../ortak/dukkan";
import { tuval } from "./tuval";

/** Yazi atlaslari: sutun, hucre eni ve boyu (piksel). */
const ATLAS = { dukkan: [3, 1024, 136], yan: [6, 256, 178], apartman: [4, 384, 72] } as const;
export type LevhaTuru =
  "dur" | "gecit" | "sokak" | "dukkan" | "yan" | "apartman" | "durak" | "gar" | "kapali" | "hiz" | "park" | "pano" | "yon";

// Butun dukkan tabelalari tek dokuda: ornegin renk alani tabela numarasini tasir, yan yuzler duz renktir.
type Yazi = (c: CanvasRenderingContext2D, s: string, x: number, y: number, en: number, b: number, f: string) => void;
const tabelaAtlasi = (l: string[], tur: "dukkan" | "yan" | "apartman", yazi: Yazi) => {
  const [sutun, w, h] = ATLAS[tur];
  return tuval(sutun * w, h * Math.ceil(l.length / sutun), (c) =>
    l.forEach((q, i) => {
      const [a, b, rk] = q.split("|"),
        r = new THREE.Color(Number(rk)),
        acikRenk = r.getHSL({ h: 0, s: 0, l: 0 }).l > 0.6;
      c.save();
      c.translate((i % sutun) * w, Math.floor(i / sutun) * h);
      if (tur === "yan") {
        // Eczanenin kirmizi E'si beyaz zeminde, otekiler beyaz cerceveli
        const e = a === "E";
        c.fillStyle = e ? "#f6f6f4" : `#${r.getHexString()}`;
        c.fillRect(0, 0, w, h);
        c.strokeStyle = e ? "#c4121d" : "#f3efe2";
        c.lineWidth = e ? 14 : 7;
        c.strokeRect(9, 9, w - 18, h - 18);
        yazi(c, a, w / 2, h / 2 + 4, w - 44, e ? 150 : 74, e ? "#c4121d" : "#fbfaf5");
      } else if (tur === "apartman") {
        c.fillStyle = `#${r.getHexString()}`;
        c.fillRect(0, 0, w, h);
        c.strokeStyle = "#e9ecf2";
        c.lineWidth = 3;
        c.strokeRect(5, 5, w - 10, h - 10);
        yazi(c, a, w * 0.38, h / 2 + 2, w * 0.66, 46, "#ffffff");
        yazi(c, b, w * 0.86, h / 2 + 2, w * 0.22, 36, "#ffffff");
      } else {
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, `#${r.getHexString()}`);
        g.addColorStop(1, `#${r.clone().multiplyScalar(0.72).getHexString()}`);
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        c.fillStyle = "rgba(0,0,0,.25)";
        c.fillRect(0, 0, w, 4);
        c.fillRect(0, h - 5, w, 5);
        yazi(c, a, w / 2, b ? h * 0.4 : h / 2, w - 66, h * 0.57, acikRenk ? "#1c1c1c" : "#fbfaf5");
        if (b) yazi(c, b, w / 2, h * 0.81, w - 110, h * 0.2, acikRenk ? "#333" : "#f3e9c8");
      }
      c.restore();
    }),
  );
};
const tabelaSec = (l: THREE.Material, n: number, tur: "dukkan" | "yan" | "apartman") => {
  const [sutun] = ATLAS[tur],
    isik = { dukkan: 0.75, yan: 0.9, apartman: 0.12 }[tur];
  l.customProgramCacheKey = () => `levha-${tur}-${n}`;
  l.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float vYan;").replace(
      "#include <uv_vertex>",
      `#include <uv_vertex>
  float sira = 0.0;\n#ifdef USE_INSTANCING_COLOR\nsira = floor(instanceColor.r * 255.0 + 0.5);\n#endif\nvYan = ${tur === "yan" ? "abs(normal.x)" : "normal.z"} > 0.5 ? 0.0 : 1.0; vMapUv = vec2((mod(sira, ${sutun}.0) + 0.004 + uv.x * 0.992) / ${sutun}.0, 1.0 - (floor(sira / ${sutun}.0 + 0.001) + 0.02 + (1.0 - uv.y) * 0.96) / ${Math.ceil(n / sutun)}.0);`,
    );
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vYan;")
      .replace(
        "#include <color_fragment>",
        `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.43, 0.44), step(0.5, vYan)); totalEmissiveRadiance += diffuseColor.rgb * (1.0 - step(0.5, vYan)) * geceIsik * ${isik};`,
      );
  };
};
export const levhaCiz = (tur: LevhaTuru, metin: string): THREE.Material => {
  const yazi = (c: CanvasRenderingContext2D, s: string, x: number, y: number, en: number, b: number, f: string) => {
    let p = b;
    do c.font = `700 ${p}px "Arial Narrow", Arial, sans-serif`;
    while (c.measureText(s).width > en && --p > 8);
    c.fillStyle = f;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(s, x, y);
  };
  const d =
    tur === "sokak"
      ? tuval(512, 176, (c, w, h) => {
          c.fillStyle = "#f2f2f0";
          c.fillRect(0, 0, w, h);
          c.fillStyle = "#1b3f8f";
          c.fillRect(7, 7, w - 14, h - 14);
          c.fillStyle = "#b8232c";
          c.fillRect(7, h - 46, w - 14, 39);
          yazi(c, metin.toLocaleUpperCase("tr"), w / 2, 68, w - 40, 62, "#fff");
          yazi(c, "HALKALI", w / 2, h - 26, w - 60, 28, "#fff");
        })
      : tur === "dur"
        ? tuval(256, 256, (c, w) => {
            const s8 = (r: number, f: string) => {
              c.fillStyle = f;
              c.beginPath();
              for (let i = 0; i < 8; i++)
                c.lineTo(w / 2 + r * Math.cos((i + 0.5) * (Math.PI / 4)), w / 2 + r * Math.sin((i + 0.5) * (Math.PI / 4)));
              c.fill();
            };
            c.fillStyle = "#c21722";
            c.fillRect(0, 0, w, w);
            s8(w * 0.54, "#f4f4f2");
            s8(w * 0.505, "#c21722");
            yazi(c, "DUR", w / 2, w / 2 + 6, w * 0.8, 104, "#f4f4f2");
          })
        : tur === "gecit"
          ? tuval(256, 256, (c, w) => {
              c.fillStyle = "#1c4fa8";
              c.fillRect(0, 0, w, w);
              c.strokeStyle = "#f4f4f2";
              c.lineWidth = 6;
              c.strokeRect(8, 8, w - 16, w - 16);
              c.fillStyle = "#f4f4f2";
              c.beginPath();
              c.moveTo(w / 2, 34);
              c.lineTo(w - 32, w - 44);
              c.lineTo(32, w - 44);
              c.fill();
              c.strokeStyle = c.fillStyle = "#111";
              c.beginPath();
              c.arc(w / 2 + 2, 92, 11, 0, 7);
              c.fill();
              c.lineWidth = 13;
              c.lineCap = "round";
              const f = (...p: number[]) => {
                c.beginPath();
                c.moveTo(p[0], p[1]);
                for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
                c.stroke();
              };
              f(128, 112, 126, 146);
              f(126, 146, 144, 168, 148, 194);
              f(126, 146, 116, 170, 100, 194);
              c.lineWidth = 8;
              f(128, 118, 150, 138);
              f(128, 118, 108, 138);
            })
          : tur === "yon"
            ? tuval(1024, 408, (c, w, h) => {
                // Mavi devlet yolu levhasi: beyaz cerceve, yerler ve ileri oku
                c.fillStyle = "#f4f5f3";
                c.fillRect(0, 0, w, h);
                c.fillStyle = "#14489a";
                c.beginPath();
                c.roundRect(9, 9, w - 18, h - 18, 26);
                c.fill();
                const l = metin.split("/");
                l.forEach((s, i) => yazi(c, s, 600, (h * (i + 0.5)) / l.length + 6, 760, l.length > 1 ? 116 : 136, "#f6f7f5"));
                c.fillStyle = "#f6f7f5";
                c.beginPath();
                for (const [x, y] of [
                  [118, 66],
                  [190, 168],
                  [144, 168],
                  [144, h - 62],
                  [92, h - 62],
                  [92, 168],
                  [46, 168],
                ])
                  c.lineTo(x, y);
                c.fill();
              })
            : tur === "durak"
              ? tuval(512, 256, (c, w, h) => {
                  c.fillStyle = "#17478c";
                  c.fillRect(0, 0, w, h);
                  c.fillStyle = "#f3f4f2";
                  c.fillRect(0, 0, 128, h);
                  yazi(c, "D", 64, h / 2 + 8, 120, 170, "#17478c");
                  yazi(c, "OTOBÜS DURAĞI", 320, 62, 350, 40, "#cfe0f5");
                  yazi(c, metin.toLocaleUpperCase("tr"), 320, 150, 350, 62, "#ffffff");
                })
              : tur === "gar"
                ? tuval(1024, 192, (c, w, h) => {
                    c.fillStyle = "#f4f5f4";
                    c.fillRect(0, 0, w, h);
                    c.fillStyle = "#1d3f86";
                    c.fillRect(0, 0, w, 26);
                    c.fillRect(0, h - 26, w, 26);
                    yazi(c, metin.toLocaleUpperCase("tr"), w / 2, h / 2 + 4, w - 80, 118, "#1d3f86");
                  })
                : tur === "kapali"
                  ? tuval(1024, 192, (c, w, h) => {
                      for (let i = -2; i < 12; i++) {
                        c.fillStyle = i % 2 ? "#c21f26" : "#f3f2ee";
                        c.beginPath();
                        c.moveTo(i * 100, h);
                        c.lineTo(i * 100 + 100, h);
                        c.lineTo(i * 100 + 200, 0);
                        c.lineTo(i * 100 + 100, 0);
                        c.fill();
                      }
                      c.fillStyle = "#f3f2ee";
                      c.fillRect(262, 40, 500, h - 80);
                      yazi(c, "YOL KAPALI", w / 2, h / 2 + 4, 460, 88, "#1b1b1b");
                    })
                  : tur === "hiz" || tur === "park"
                    ? tuval(256, 256, (c, w) => {
                        const daire = (r: number, f: string) => {
                          c.fillStyle = f;
                          c.beginPath();
                          c.arc(w / 2, w / 2, r, 0, 7);
                          c.fill();
                        };
                        c.fillStyle = "#c21722";
                        c.fillRect(0, 0, w, w);
                        daire(127, "#c21722");
                        daire(98, tur === "hiz" ? "#f6f6f3" : "#1c4fa8");
                        if (tur === "hiz") yazi(c, metin, w / 2, w / 2 + 8, 170, 138, "#111");
                        else {
                          c.strokeStyle = "#c21722";
                          c.lineWidth = 26;
                          c.beginPath();
                          c.moveTo(58, 58);
                          c.lineTo(w - 58, w - 58);
                          c.stroke();
                        }
                      })
                    : tur === "pano"
                      ? tuval(1024, 536, (c, w, h) => {
                          const [ad, alt, zemin, vurgu] = REKLAMLAR[Number(metin)].split("|"),
                            g = c.createLinearGradient(0, 0, w, h);
                          g.addColorStop(0, zemin);
                          g.addColorStop(1, `#${new THREE.Color(zemin).multiplyScalar(0.55).getHexString()}`);
                          c.fillStyle = g;
                          c.fillRect(0, 0, w, h);
                          // Kosede iri daireler ve altta vurgu seridi
                          c.globalAlpha = 0.16;
                          c.fillStyle = vurgu;
                          for (const [x, y, r] of [
                            [w * 0.94, h * 0.12, 210],
                            [w * 0.8, h * 0.02, 130],
                            [w * 0.04, h * 0.98, 170],
                          ]) {
                            c.beginPath();
                            c.arc(x, y, r, 0, 7);
                            c.fill();
                          }
                          c.globalAlpha = 1;
                          c.fillStyle = vurgu;
                          c.fillRect(0, h - 96, w, 96);
                          yazi(c, ad, w / 2, h * 0.38, w - 90, 150, "#ffffff");
                          yazi(c, alt, w / 2, h - 46, w - 70, 56, zemin);
                        })
                      : tabelaAtlasi(metin.split("\n"), tur as "dukkan", yazi);
  const l = new THREE.MeshStandardMaterial({
    map: d,
    roughness: tur === "dukkan" ? 0.5 : 0.35,
    metalness: 0.05,
    side: THREE.FrontSide,
  });
  if (tur === "dukkan" || tur === "yan" || tur === "apartman") tabelaSec(l, metin.split("\n").length, tur);
  return l;
};
