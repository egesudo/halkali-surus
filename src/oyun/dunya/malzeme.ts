import * as THREE from "three";
import { sabitRastgele } from "../../ortak/geo";

export type LevhaTuru = "dur" | "gecit" | "sokak" | "dukkan";
export interface Malzemeler {
  asfalt: THREE.Material; bordur: THREE.Material; kaldirim: THREE.Material; yaya: THREE.Material; avlu: THREE.Material; cim: THREE.Material; toprak: THREE.Material; saha: THREE.Material; su: THREE.Material;
  boya: THREE.Material; iz: THREE.Material; yama: THREE.Material; catlak: THREE.Material; rogar: THREE.Material; metal: THREE.Material; hissedilir: THREE.Material;
  siva: THREE.Material; beton: THREE.Material; kiremit: THREE.Material;
  levha(tur: LevhaTuru, metin?: string, renk?: number): THREE.Material;
}

/** Dokusuz, duz renkli malzemeler: testte ve doku inene kadar kullanilir. */
export function bosMalzemeler(): Malzemeler {
  const d = (color: number, roughness = 0.9, ek: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...ek }), cik = { transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, depthWrite: false };
  const levha = d(0xffffff, 0.45);
  return {
    asfalt: d(0x55565a), bordur: d(0xa8a59c), kaldirim: d(0x98948b), yaya: d(0x9c9488), avlu: d(0x8f8c85), cim: d(0x6d7348), toprak: d(0x8d7a5f), saha: d(0x4f7f56), su: d(0x35525a, 0.1),
    boya: d(0xe4e2d8, 0.7, cik), iz: d(0x1b1b1d, 0.8, { ...cik, opacity: 0.25 }), yama: d(0x3f4043, 0.95, { ...cik, transparent: false, depthWrite: true }), catlak: d(0x1c1c1c, 1, { ...cik, opacity: 0.6 }), rogar: d(0x4b4a48, 0.55, { ...cik, metalness: 0.6 }),
    metal: d(0x9a9da0, 0.42, { metalness: 0.85 }), hissedilir: d(0xc9a63a, 0.8), siva: d(0xd9cfbd), beton: d(0xa3a19b), kiremit: d(0xa4553a),
    levha: () => levha,
  };
}

const GURULTU = /* glsl */ `
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gr(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return gr(p)*.5+gr(p*2.13+7.)*.3+gr(p*4.7+19.)*.2;}`;

/** Malzemeye dunya konumlu gurultu ekler; govde diffuseColor'u degistirir. */
function ekle(m: THREE.MeshStandardMaterial, ad: string, govde: string, bas = "", tekduze: Record<string, THREE.IUniform> = {}, kose = "", koseBas = "") {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, tekduze);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vDunya;${koseBas}`).replace("#include <begin_vertex>", `#include <begin_vertex>\n#ifdef USE_INSTANCING\nvDunya=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;\n#else\nvDunya=(modelMatrix*vec4(position,1.)).xyz;\n#endif\n${kose}`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vDunya;${GURULTU}${bas}`).replace("#include <map_fragment>", `#include <map_fragment>\n${govde}`);
  };
  m.customProgramCacheKey = () => ad;
}

type Ciz = (c: CanvasRenderingContext2D, w: number, h: number) => void;
function tuval(w: number, h: number, ciz: Ciz, renk = true): THREE.CanvasTexture {
  const t = document.createElement("canvas"); t.width = w; t.height = h; ciz(t.getContext("2d")!, w, h);
  const d = new THREE.CanvasTexture(t); d.anisotropy = 8; if (renk) d.colorSpace = THREE.SRGBColorSpace; return d;
}

export interface MalzemeAyari { kalite: "yuksek" | "dusuk"; kok: string; keskinlik: number; bitti?: (inen: number, hepsi: number) => void }

/** Dokulu malzemeler hemen kullanilabilir; dokular indikce takilir, inmeyen yeniden denenir. */
export function malzemeleriKur(a: MalzemeAyari): Malzemeler & { hazir: Promise<void>; kapat(): void } {
  const m = bosMalzemeler(), S = (k: keyof Malzemeler) => m[k] as THREE.MeshStandardMaterial, dokular: THREE.Texture[] = [], bekleyen: Promise<void>[] = [];
  let inen = 0, hepsi = 0, kapali = false;
  const yukleyici = new THREE.TextureLoader();
  const yukle = (yol: string, renk: boolean, tak: (t: THREE.Texture) => void) => {
    hepsi++;
    const t = async (deneme: number): Promise<void> => {
      try {
        const d = await yukleyici.loadAsync(a.kok + yol); if (kapali) return d.dispose();
        d.wrapS = d.wrapT = THREE.RepeatWrapping; d.anisotropy = a.keskinlik; if (renk) d.colorSpace = THREE.SRGBColorSpace;
        dokular.push(d); tak(d);
      } catch { if (deneme < 6 && !kapali) { setTimeout(() => void t(deneme + 1), 1000 * 2 ** deneme); } }
    };
    bekleyen.push(t(0).then(() => a.bitti?.(++inen, hepsi)));
  };
  const doku = (k: keyof Malzemeler, ad: string, renk = 0xffffff, kabartma = 1) => {
    const y = S(k), kok = `doku/${a.kalite}/${ad}/`; y.normalScale.set(kabartma, kabartma);
    yukle(kok + "renk.webp", true, (t) => { y.map = t; y.color.set(renk); y.needsUpdate = true; });
    yukle(kok + "kabartma.webp", false, (t) => { y.normalMap = t; y.needsUpdate = true; });
    yukle(kok + "orm.webp", false, (t) => { y.roughnessMap = y.aoMap = t; y.roughness = 1; y.needsUpdate = true; });
  };
  const eski: THREE.IUniform = { value: null }, eskiVar: THREE.IUniform = { value: 0 };
  yukle(`doku/${a.kalite}/asfalt_eski/renk.webp`, true, (t) => { eski.value = t; eskiVar.value = 1; });
  doku("asfalt", "asfalt", 0xb9b7b4, 1.1); doku("kaldirim", "parke", 0xc3c4bd); doku("yaya", "kilit_tas", 0xcfc8be); doku("avlu", "beton", 0xc4bfb5, 0.7); doku("bordur", "beton", 0xe2ddd2, 0.8); doku("cim", "toprak", 0x9db37a); doku("siva", "siva", 0xffffff, 0.8); doku("beton", "beton", 0xffffff, 0.8); doku("kiremit", "kiremit", 0xe8d8cc);
  S("yama").onBeforeCompile = S("asfalt").onBeforeCompile;
  // Asfalt: iki doku, lekeler, kenarda toz; kenar = bombeden gelen kenara uzaklik (0..1)
  const asfalt = /* glsl */ `
vec2 q=vDunya.xz; float b=fb(q*.045), o=fb(q*.31+40.), i=fb(q*1.7);
vec3 e=mix(diffuseColor.rgb,texture2D(uEski,vec2(q.x*.8-q.y*.6,q.x*.6+q.y*.8)/3.7).rgb*vec3(.30,.295,.285),uEskiVar*.85*smoothstep(.46,.60,b*.6+o*.4));
diffuseColor.rgb=e*(.78+.34*b)*(.88+.22*o);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.30,.26),(1.-smoothstep(0.,.55,vKenar))*(.25+.5*i)*.75);`;
  ekle(S("asfalt"), "asfalt", asfalt, "\nvarying float vKenar;uniform sampler2D uEski;uniform float uEskiVar;", { uEski: eski, uEskiVar: eskiVar }, "vKenar=kenar;", "\nattribute float kenar;varying float vKenar;");
  const leke = (k: keyof Malzemeler, olcu = 1, guc = 0.35) => ekle(S(k), `leke${k}`, `{float b=fb(vDunya.xz*${(0.12 * olcu).toFixed(3)}),o=fb(vDunya.xz*${(1.3 * olcu).toFixed(3)});diffuseColor.rgb*=${(1 - guc).toFixed(2)}+${guc.toFixed(2)}*(b*1.1+o*.7);}`);
  leke("kaldirim"); leke("yaya"); leke("avlu", 1.4, 0.45); leke("cim", 0.6, 0.6); leke("toprak");
  // Bordur: renk ozniteligi sari-siyah boyayi tasir, asinma beton gosterir
  ekle(S("bordur"), "bordur", `{float s=step(.5,fract(vBoy/1.)),a=smoothstep(.35,.55,fb(vDunya.xz*5.+vDunya.y*9.)+.12);float d=min(fract(vBoy/.5),1.-fract(vBoy/.5));diffuseColor.rgb*=mix(.45,1.,smoothstep(0.,.03,d));vec3 bo=mix(vec3(.035),vec3(.72,.47,.03),s);diffuseColor.rgb=mix(diffuseColor.rgb*(.75+.4*fb(vDunya.xz*1.1)),bo,vBoya*a*.88);diffuseColor.rgb*=mix(.62,1.,smoothstep(0.,.12,vDunya.y));}`, "\nvarying float vBoy;varying float vBoya;", {}, "vBoy=boy.x;vBoya=boy.y;", "\nattribute vec2 boy;varying float vBoy;varying float vBoya;");
  S("boya").alphaTest = 0.02;
  ekle(S("boya"), "boya", `{float a=fb(vDunya.xz*3.1),b=gr(vDunya.xz*38.),k=fb(vDunya.xz*.22+9.);float w=smoothstep(.16,.42,a*.55+b*.3+k*.3);diffuseColor.a*=w*.93;diffuseColor.rgb*=.62+.4*k;}`);
  if (typeof document === "undefined") return { ...m, hazir: Promise.all(bekleyen).then(() => {}), kapat() {} };

  const rast = (i: number, t: number) => sabitRastgele(i, t);
  const izD = tuval(256, 64, (c, w, h) => { for (let x = 0; x < w; x++) { const u = x / w, yag = Math.exp(-(((u - 0.5) / 0.09) ** 2)) * 0.5, tek = Math.exp(-(((u - 0.24) / 0.07) ** 2)) + Math.exp(-(((u - 0.76) / 0.07) ** 2)); c.fillStyle = `rgba(20,20,22,${yag + tek * 0.42})`; c.fillRect(x, 0, 1, h); } });
  izD.wrapT = THREE.RepeatWrapping; Object.assign(S("iz"), { map: izD, opacity: 0.55 }); S("iz").color.set(0xffffff);
  ekle(S("iz"), "iz", "diffuseColor.a*=.6+.5*fb(vDunya.xz*.5);");
  const catD = tuval(512, 512, (c, w) => { c.lineCap = "round"; for (let i = 0; i < 9; i++) { let x = w * (0.2 + 0.6 * rast(i, 1)), y = w * (0.2 + 0.6 * rast(i, 2)), a = rast(i, 3) * 6.28; for (let j = 0; j < 60; j++) { const g = Math.max(0, 1 - Math.hypot(x - w / 2, y - w / 2) / (w * 0.47)); c.strokeStyle = `rgba(16,15,15,${0.85 * g})`; c.lineWidth = 1 + 2.6 * rast(i * 70 + j, 4) * g; c.beginPath(); c.moveTo(x, y); a += (rast(i * 70 + j, 5) - 0.5) * 1.5; x += Math.cos(a) * 9; y += Math.sin(a) * 9; c.lineTo(x, y); c.stroke(); } } });
  Object.assign(S("catlak"), { map: catD, opacity: 0.9 }); S("catlak").color.set(0xffffff);
  const rogar = (yuk: boolean): Ciz => (c, w) => {
    const r = w / 2; c.fillStyle = yuk ? "#000" : "rgba(0,0,0,0)"; c.fillRect(0, 0, w, w); const d = (q: number, f: string) => { c.fillStyle = f; c.beginPath(); c.arc(r, r, r * q, 0, 7); c.fill(); };
    d(0.99, yuk ? "#777" : "#2a2927"); d(0.92, yuk ? "#000" : "#0c0c0c"); d(0.89, yuk ? "#888" : "#4a4845"); c.fillStyle = yuk ? "#fff" : "#5d5a55";
    for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { const x = i * r * 0.105, y = j * r * 0.105, u = Math.hypot(x, y); if (u < r * 0.82 && Math.abs(y) > r * 0.17) c.fillRect(r + x - r * 0.036, r + y - r * 0.036, r * 0.072, r * 0.072); }
    c.font = `700 ${r * 0.2}px sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("ATIK SU", r, r);
  };
  Object.assign(S("rogar"), { map: tuval(256, 256, rogar(false)), bumpMap: tuval(256, 256, rogar(true), false), bumpScale: 2, alphaTest: 0.4 }); S("rogar").color.set(0xffffff);

  const levhalar = new Map<string, THREE.Material>();
  m.levha = (tur, metin = "", renk = 0) => {
    const k = `${tur}|${metin}|${renk}`; let l = levhalar.get(k); if (l) return l;
    const yazi = (c: CanvasRenderingContext2D, s: string, x: number, y: number, en: number, b: number, f: string) => { let p = b; do c.font = `700 ${p}px "Arial Narrow", Arial, sans-serif`; while (c.measureText(s).width > en && --p > 8); c.fillStyle = f; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(s, x, y); };
    const d = tur === "sokak" ? tuval(512, 176, (c, w, h) => { c.fillStyle = "#f2f2f0"; c.fillRect(0, 0, w, h); c.fillStyle = "#1b3f8f"; c.fillRect(7, 7, w - 14, h - 14); c.fillStyle = "#b8232c"; c.fillRect(7, h - 46, w - 14, 39); yazi(c, metin.toLocaleUpperCase("tr"), w / 2, 68, w - 40, 62, "#fff"); yazi(c, "HALKALI", w / 2, h - 26, w - 60, 28, "#fff"); })
      : tur === "dur" ? tuval(256, 256, (c, w) => { const s8 = (r: number, f: string) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < 8; i++) c.lineTo(w / 2 + r * Math.cos((i + 0.5) * (Math.PI / 4)), w / 2 + r * Math.sin((i + 0.5) * (Math.PI / 4))); c.fill(); }; c.fillStyle = "#c21722"; c.fillRect(0, 0, w, w); s8(w * 0.54, "#f4f4f2"); s8(w * 0.505, "#c21722"); yazi(c, "DUR", w / 2, w / 2 + 6, w * 0.8, 104, "#f4f4f2"); })
      : tur === "gecit" ? tuval(256, 256, (c, w) => { c.fillStyle = "#1c4fa8"; c.fillRect(0, 0, w, w); c.strokeStyle = "#f4f4f2"; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, w - 16); c.fillStyle = "#f4f4f2"; c.beginPath(); c.moveTo(w / 2, 34); c.lineTo(w - 32, w - 44); c.lineTo(32, w - 44); c.fill(); c.strokeStyle = c.fillStyle = "#111"; c.beginPath(); c.arc(w / 2 + 2, 92, 11, 0, 7); c.fill(); c.lineWidth = 13; c.lineCap = "round"; const f = (...p: number[]) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); }; f(128, 112, 126, 146); f(126, 146, 144, 168, 148, 194); f(126, 146, 116, 170, 100, 194); c.lineWidth = 8; f(128, 118, 150, 138); f(128, 118, 108, 138); })
      : tuval(1024, 160, (c, w, h) => { const r = new THREE.Color(renk), g = c.createLinearGradient(0, 0, 0, h), koyu = r.clone().multiplyScalar(0.72); g.addColorStop(0, `#${r.getHexString()}`); g.addColorStop(1, `#${koyu.getHexString()}`); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = "rgba(0,0,0,.25)"; c.fillRect(0, 0, w, 5); c.fillRect(0, h - 6, w, 6); const [a, b] = metin.split("|"); yazi(c, a, w / 2, b ? 64 : h / 2, w - 90, 92, r.getHSL({ h: 0, s: 0, l: 0 }).l > 0.6 ? "#1c1c1c" : "#fbfaf5"); if (b) yazi(c, b, w / 2, 130, w - 160, 30, r.getHSL({ h: 0, s: 0, l: 0 }).l > 0.6 ? "#333" : "#f3e9c8"); });
    l = new THREE.MeshStandardMaterial({ map: d, roughness: tur === "dukkan" ? 0.5 : 0.35, metalness: 0.05, side: THREE.FrontSide }); dokular.push(d); levhalar.set(k, l); return l;
  };
  return { ...m, hazir: Promise.all(bekleyen).then(() => {}), kapat() { kapali = true; dokular.forEach((d) => d.dispose()); for (const x of [...Object.values(m), ...levhalar.values()]) if (x instanceof THREE.Material) x.dispose(); } };
}
