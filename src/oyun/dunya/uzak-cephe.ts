// Uzaktan gorulen cepheler: alti ust kat cesidi, dukkanli ve evli zemin kat. Her katman 4 bolme x 4 kat cizer ve yinelenir.
import * as THREE from "three";
import { sabitRastgele } from "../../ortak/geo";
import { tohum, type Sinif } from "../../ortak/sinif";
import { KURALLAR } from "./cephe/kural";

const KARE = 128,
  BOY = KARE * 4;
export const CEPHE_SAYISI = 8;
/** Zemin katin, ust kat boyuna orani: duvar resminde v = 0 cizgisinin alti. */
const ZEMIN = 1.17;
/** Binanin uzak cephe cesidi sinifin kuralindan: alcak, orta, yuksek. Ayni sitenin bloklari ayni resmi alir. */
export const cepheTuru = (no: number, kat: number, sinif: Sinif = "eskiApartman", grup = 0) => {
  const l = KURALLAR[sinif].uzak[kat > 7 ? 2 : kat > 4 ? 1 : 0];
  return l[Math.floor(sabitRastgele(tohum(no, grup), 41) * l.length)];
};
/** Duvarin u baslangici cesidi ve dukkani tasir; 4'ten kucuk u penceresiz duvardir. */
export const cepheKodu = (no: number, kat: number, dukkan: boolean, sinif?: Sinif, grup?: number) =>
  8 + 64 * cepheTuru(no, kat, sinif, grup) + (dukkan ? 1024 : 0);

type C = CanvasRenderingContext2D;
const CAM = ["#2b3238", "#323b42", "#2a3436", "#39434b"],
  PERDE = ["#c9c4b6", "#b9a98c", "#d8d6cf", "#8fa0a6"],
  BEZ = ["#b8413a", "#3f6ea5", "#e8e4da", "#d9a441", "#5d8a5c", "#e8e4da"];
const sec = <T>(l: T[], i: number, t: number) => l[Math.floor(sabitRastgele(i, t) * l.length)];
/** Cercevesi, perdesi ve denizligi olan pencere. */
function pencere(c: C, x: number, y: number, w: number, h: number, no: number, kanat = 2, cerceve = "#e6e7e5") {
  c.fillStyle = "rgba(40,38,34,.35)";
  c.fillRect(x - 2, y + h, w + 6, 8);
  c.fillStyle = cerceve;
  c.fillRect(x, y, w, h);
  const g = (w - 4 * (kanat + 1)) / kanat;
  for (let i = 0; i < kanat; i++) {
    const X = x + 4 + i * (g + 4);
    c.fillStyle = sec(CAM, no + i, 1);
    c.fillRect(X, y + 4, g, h - 8);
    const r = sabitRastgele(no, 2);
    c.fillStyle = sec(PERDE, no, 3);
    if (r < 0.34) c.fillRect(i ? X + g * 0.55 : X, y + 4, g * 0.45, h - 8);
    else if (r < 0.56) c.fillRect(X, y + 4, g, (h - 8) * (0.25 + 0.5 * sabitRastgele(no, 4)));
  }
  c.fillStyle = "#bdb8ab";
  c.fillRect(x - 4, y + h, w + 8, 4);
}
/** Cikmali balkon: dosemenin golgesi, kapi, korkuluk. */
function balkon(c: C, x: number, y: number, tur: "demir" | "cam" | "duvar" | "kapali", no: number) {
  c.fillStyle = "rgba(30,29,27,.55)";
  c.fillRect(x + 4, y, 120, 20);
  if (tur === "kapali") {
    c.fillStyle = "#dfe1df";
    c.fillRect(x + 6, y + 16, 116, 106);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = sec(CAM, no + i, 5);
      c.fillRect(x + 11 + i * 28, y + 21, 23, 58);
      if (sabitRastgele(no + i, 6) < 0.3) {
        c.fillStyle = sec(PERDE, no, 7);
        c.fillRect(x + 11 + i * 28, y + 21, 23, 40);
      }
    }
    return;
  }
  c.fillStyle = "rgba(60,57,52,.35)";
  c.fillRect(x + 6, y + 14, 116, 108);
  pencere(c, x + 26, y + 24, 76, 96, no, 3);
  if (sabitRastgele(no, 8) < 0.4)
    for (let i = 0; i < 6; i++) {
      c.fillStyle = sec(BEZ, no * 7 + i, 9);
      c.fillRect(x + 12 + i * 17, y + 58, 13, 18 + 12 * sabitRastgele(no + i, 10));
    }
  if (tur === "demir") {
    c.fillStyle = "#33373a";
    c.fillRect(x + 4, y + 78, 120, 4);
    for (let i = 0; i < 20; i++) c.fillRect(x + 5 + i * 6.2, y + 80, 2, 42);
  } else if (tur === "cam") {
    c.fillStyle = "rgba(120,148,158,.82)";
    c.fillRect(x + 4, y + 80, 120, 42);
    c.fillStyle = "#c9ced0";
    c.fillRect(x + 4, y + 77, 120, 4);
  } else {
    c.fillStyle = "#d9d3c5";
    c.fillRect(x + 4, y + 80, 120, 44);
    c.fillStyle = "#4a4d4f";
    c.fillRect(x + 4, y + 74, 120, 4);
  }
  c.fillStyle = "#b3aea2";
  c.fillRect(x + 2, y + 121, 124, 7);
}
const klima = (c: C, x: number, y: number) => {
  c.fillStyle = "#e9eae8";
  c.fillRect(x, y, 30, 20);
  c.fillStyle = "#8b9094";
  c.beginPath();
  c.arc(x + 11, y + 10, 7, 0, 7);
  c.fill();
};
/** Kat dosemesi cizgisi: butun cephe boyunca ince golge. */
const katCizgisi = (c: C, y: number, kalin: number, renk: string) => {
  c.fillStyle = renk;
  c.fillRect(0, y + KARE - kalin, BOY, kalin);
};
const CIZ: ((c: C, x: number, y: number, i: number, no: number) => void)[] = [
  // 0: site blogu
  (c, x, y, i, no) => {
    if (i === 1) return balkon(c, x, y, "duvar", no);
    if (i === 3) return pencere(c, x + 44, y + 36, 40, 40, no, 1);
    pencere(c, x + 22, y + 30, 84, 62, no, 3);
  },
  // 1: apartman, demir korkuluk
  (c, x, y, i, no) => {
    if (i % 2) return balkon(c, x, y, "demir", no);
    pencere(c, x + 30, y + 28, 68, 64, no);
    if (sabitRastgele(no, 11) < 0.4) klima(c, x + 96, y + 92);
  },
  // 2: rezidans, boydan cam
  (c, x, y, i, no) => {
    c.fillStyle = "#3a4046";
    c.fillRect(x, y + 12, KARE, 106);
    for (let k = 0; k < 3; k++) {
      c.fillStyle = sec(["#34444f", "#3b4d59", "#2c3a44"], no + k, 12);
      c.fillRect(x + 3 + k * 42, y + 15, 38, 100);
    }
    if (i % 2) {
      c.fillStyle = "rgba(150,178,188,.7)";
      c.fillRect(x, y + 78, KARE, 40);
    }
  },
  // 3: PVC ile kapatilmis balkonlar
  (c, x, y, i, no) => {
    if (i % 2 === 0) return balkon(c, x, y, sabitRastgele(no, 13) < 0.75 ? "kapali" : "demir", no);
    pencere(c, x + 28, y + 28, 72, 62, no);
  },
  // 4: serit pencereli is yeri
  (c, x, y, _i, no) => {
    c.fillStyle = "#cdd1d2";
    c.fillRect(x, y + 30, KARE, 66);
    for (let k = 0; k < 2; k++) {
      c.fillStyle = sec(CAM, no + k, 14);
      c.fillRect(x + 3 + k * 64, y + 34, 58, 58);
    }
  },
  // 5: eski apartman, iki dar pencere
  (c, x, y, i, no) => {
    if (i === 2) return balkon(c, x, y, "duvar", no);
    pencere(c, x + 16, y + 30, 36, 62, no, 1);
    pencere(c, x + 76, y + 30, 36, 62, no + 3, 1);
    if (sabitRastgele(no, 15) < 0.45) klima(c, x + 52, y + 98);
  },
  // 6: okul ve kampus, genis pencere dizisi, altinda renkli bant
  (c, x, y, _i, no) => {
    c.fillStyle = "rgba(122,66,44,.5)";
    c.fillRect(x, y + 98, KARE, 24);
    pencere(c, x + 14, y + 26, 100, 64, no, 4);
  },
  // 7: fabrika, ustte serit pencere, arada genis kapi
  (c, x, y, i, no) => {
    for (let k = 0; k < 16; k++) {
      c.fillStyle = k % 2 ? "rgba(40,46,50,.16)" : "rgba(255,255,255,.1)";
      c.fillRect(x + k * 8, y, 4, KARE);
    }
    c.fillStyle = "#4a5257";
    c.fillRect(x, y + 2, KARE, 7);
    if (i === 1) {
      c.fillStyle = "#8d9497";
      c.fillRect(x + 16, y + 44, 96, 84);
      c.fillStyle = "rgba(40,44,46,.5)";
      for (let k = 0; k < 8; k++) c.fillRect(x + 16, y + 50 + k * 10, 96, 2);
      return;
    }
    c.fillStyle = "#cfd3d3";
    c.fillRect(x + 12, y + 18, 104, 24);
    for (let k = 0; k < 4; k++) {
      c.fillStyle = sec(CAM, no + k, 22);
      c.fillRect(x + 15 + k * 25.5, y + 21, 22, 18);
    }
  },
];
const TABELA = ["#b3202a", "#16356b", "#1f6b43", "#d8a01d", "#22272e", "#0d6e73", "#7d2318", "#e7e3d8", "#5b2d6e", "#c2541a"];
function dukkanKati(c: C, x: number, y: number, no: number) {
  const r = sec(TABELA, no, 16);
  c.fillStyle = "#3a3d40";
  c.fillRect(x + 3, y + 30, 122, 98);
  // Vitrin: raflar ve sicak ic isik
  c.fillStyle = "#56504a";
  c.fillRect(x + 7, y + 40, 82, 74);
  for (let k = 0; k < 24; k++) {
    c.fillStyle = sec(["#c8553d", "#e0b04a", "#5f8f6a", "#d9d2c0", "#4d78a0", "#8d6b4e"], no * 31 + k, 17);
    c.fillRect(x + 10 + (k % 8) * 9.6, y + 50 + Math.floor(k / 8) * 20, 7, 12);
  }
  c.fillStyle = "#2b3238";
  c.fillRect(x + 94, y + 40, 27, 84);
  c.fillStyle = "#d7d9d8";
  c.fillRect(x + 90, y + 36, 3, 90);
  c.fillRect(x + 48, y + 40, 2, 74);
  // Tabela ve yazi
  c.fillStyle = r;
  c.fillRect(x + 2, y + 2, 124, 27);
  c.fillStyle = r === "#e7e3d8" ? "#2b2b2b" : "#f6f3ea";
  let X = x + 14 + 14 * sabitRastgele(no, 18);
  for (let k = 0; k < 7 && X < x + 108; k++) {
    const w = 6 + 7 * sabitRastgele(no + k, 19);
    c.fillRect(X, y + 9, w, 12);
    X += w + (k === 3 ? 9 : 3);
  }
  if (sabitRastgele(no, 20) < 0.5) {
    const b = sec(["#c43b35", "#2f6f4f", "#2d5f96", "#d48b2a"], no, 21);
    for (let k = 0; k < 10; k++) {
      c.fillStyle = k % 2 ? "#efece2" : b;
      c.fillRect(x + 3 + k * 12.2, y + 30, 12.2, 15);
    }
  }
}
function evKati(c: C, x: number, y: number, i: number, no: number) {
  c.fillStyle = "rgba(70,66,60,.55)";
  c.fillRect(x, y + 108, KARE, 20);
  if (i === 1) {
    c.fillStyle = "#8d887c";
    c.fillRect(x + 30, y + 22, 68, 8);
    c.fillStyle = "#4b3a2f";
    c.fillRect(x + 38, y + 30, 52, 98);
    c.fillStyle = "#2b3238";
    c.fillRect(x + 44, y + 36, 18, 62);
    c.fillRect(x + 66, y + 36, 18, 62);
    c.fillStyle = "#1b3f8f";
    c.fillRect(x + 42, y + 8, 44, 11);
    return;
  }
  pencere(c, x + 30, y + 30, 68, 58, no);
  c.fillStyle = "#e9eae6";
  for (let k = 0; k < 8; k++) c.fillRect(x + 32 + k * 8.8, y + 30, 2, 58);
  c.fillRect(x + 30, y + 48, 68, 2);
  c.fillRect(x + 30, y + 70, 68, 2);
}
function katmanCiz(c: C, k: number) {
  for (let s = 0; s < 4; s++) {
    for (let i = 0; i < 4; i++) {
      const x = i * KARE,
        y = s * KARE,
        no = k * 1009 + s * 53 + i * 7;
      if (k < CEPHE_SAYISI) CIZ[k](c, x, y, i, no);
      else if (k === CEPHE_SAYISI) dukkanKati(c, x, y, no);
      else evKati(c, x, y, i, no);
    }
    if (k === 2) katCizgisi(c, s * KARE, 10, "#dcdcd6");
    else if (k === 4) katCizgisi(c, s * KARE, 6, "rgba(70,72,74,.5)");
    else if (k < CEPHE_SAYISI) katCizgisi(c, s * KARE, 4, "rgba(80,74,66,.38)");
  }
}
function cepheDokusu() {
  const n = CEPHE_SAYISI + 2,
    d = new Uint8Array(BOY * BOY * 4 * n),
    t = document.createElement("canvas");
  t.width = t.height = BOY;
  const c = t.getContext("2d", { willReadFrequently: true })!;
  for (let k = 0; k < n; k++) {
    c.clearRect(0, 0, BOY, BOY);
    katmanCiz(c, k);
    const r = c.getImageData(0, 0, BOY, BOY).data;
    // Dizi dokusu ters cevrilmez: satirlar burada doner. Bos yerin rengi acik kalsin ki kuculunce kenar kararmasin
    for (let y = 0; y < BOY; y++) d.set(r.subarray(y * BOY * 4, (y + 1) * BOY * 4), (k * BOY + BOY - 1 - y) * BOY * 4);
  }
  for (let i = 0; i < d.length; i += 4) if (!d[i + 3]) d[i] = d[i + 1] = d[i + 2] = 190;
  const o = new THREE.DataArrayTexture(d, BOY, BOY, n);
  o.format = THREE.RGBAFormat;
  o.colorSpace = THREE.SRGBColorSpace;
  o.wrapS = o.wrapT = THREE.RepeatWrapping;
  o.magFilter = THREE.LinearFilter;
  o.minFilter = THREE.LinearMipmapLinearFilter;
  o.generateMipmaps = true;
  o.anisotropy = 4;
  o.needsUpdate = true;
  return o;
}
const RESIM = /* glsl */ `
vec4 ck=vec4(0.);float camK=0.;
{vec2 uu=vMapUv,dx=dFdx(uu)*vec2(.5,.25),dy=dFdy(uu)*vec2(.5,.25);
float kod=floor(uu.x/64.),st=mod(kod,16.),kt=st;vec2 q=uu*vec2(.5,.25);
if(uu.y<0.){q.y=(floor(hs(vec2(floor(q.x),kod+vColor.r*91.))*4.)+clamp(1.+uu.y/${ZEMIN},.012,.988))*.25;kt=kod>15.?${CEPHE_SAYISI}.:st>5.5||abs(st-4.)<.5?st:${CEPHE_SAYISI + 1}.;}
if(uu.x>4.)ck=textureGrad(uCephe,vec3(q,kt),dx,dy);}`;
const RENK = /* glsl */ `
{vec2 uu=vMapUv;float kod=floor(uu.x/64.),st=mod(kod,16.),th=hs(floor(vColor.rg*97.)+kod*.37);vec3 du=vColor.rgb;
// Site bloklarinda renkli dikey bant, apartmanda koyu alt kat ya da ust kat
if(uu.x>4.){float bol=mod(floor(uu.x*2.),4.),a=0.;vec3 vu=th<.2?vec3(.40,.17,.10):th<.4?vec3(.16,.21,.27):th<.6?vec3(.50,.31,.12):th<.8?vec3(.22,.28,.19):vec3(.30,.27,.24);
if(st<.5)a=step(.5,bol)*step(bol,1.5)*.8;else if(st>2.5&&st<3.5)a=(1.-step(.5,mod(bol,2.)))*.7;else if(st<1.5)a=step(uu.y,0.)*.75;
du=mix(du,vu,a*step(.18,fract(th*7.3)));}
diffuseColor.rgb=mix(du,ck.rgb,ck.a);
camK=step(.5,ck.a)*(1.-smoothstep(.06,.14,dot(ck.rgb,vec3(.33))));
float hr=hs(floor(vec2(uu.x*2.,uu.y))+floor(vColor.rg*97.));
totalEmissiveRadiance+=mix(vec3(1.,.66,.34),vec3(.8,.9,1.),step(.8,fract(hr*37.)))*camK*step(hr,gecePay.x)*geceIsik*(.35+.5*fract(hr*91.));
if(uu.y<0.&&kod>15.)totalEmissiveRadiance+=ck.rgb*ck.a*geceIsik*.5;}`;
/** Ortak uzak cephe malzemesine resimleri takar. Dondurulen doku malzemeyle birlikte birakilir. */
export function uzakCepheKur(m: THREE.MeshStandardMaterial): THREE.Texture {
  const doku = cepheDokusu(),
    bir = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1),
    once = m.onBeforeCompile;
  bir.needsUpdate = true;
  m.map = bir;
  m.onBeforeCompile = (s, r) => {
    once.call(m, s, r);
    s.uniforms.uCephe = { value: doku };
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform highp sampler2DArray uCephe;")
      .replace("#include <map_fragment>", RESIM)
      .replace("#include <color_fragment>", RENK)
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.22,camK);",
      );
  };
  return doku;
}
