import * as THREE from "three";
import { VITRIN_OLCU, vitrinCiz } from "./vitrin";
import { SayacliDepo } from "./depo";
import { REKLAMLAR } from "../../ortak/dukkan";
import { ikili } from "../yukle";
import { sabitRastgele } from "../../ortak/geo";

/** Yazi atlaslari: sutun, hucre eni ve boyu (piksel). */
const ATLAS = { dukkan: [3, 1024, 136], yan: [6, 256, 178], apartman: [4, 384, 72] } as const;
export type LevhaTuru =
  "dur" | "gecit" | "sokak" | "dukkan" | "yan" | "apartman" | "durak" | "gar" | "kapali" | "hiz" | "park" | "pano";
export interface Malzemeler {
  asfalt: THREE.Material;
  bordur: THREE.Material;
  kaldirim: THREE.Material;
  yaya: THREE.Material;
  avlu: THREE.Material;
  cim: THREE.Material;
  toprak: THREE.Material;
  saha: THREE.Material;
  su: THREE.Material;
  boya: THREE.Material;
  iz: THREE.Material;
  yama: THREE.Material;
  catlak: THREE.Material;
  rogar: THREE.Material;
  metal: THREE.Material;
  hissedilir: THREE.Material;
  siva: THREE.Material;
  beton: THREE.Material;
  kiremit: THREE.Material;
  parca: THREE.Material;
  parcaSiva: THREE.Material;
  cam: THREE.Material;
  camDukkan: THREE.Material;
  uzakCephe: THREE.Material;
  saydam: THREE.Material;
  levha(tur: LevhaTuru, metin?: string, renk?: number): THREE.Material;
  /** Levhayi kullanan ag silinince cagrilir. */ levhaBirak(l: THREE.Material): void;
}

/** Dokusuz, duz renkli malzemeler: testte ve doku inene kadar kullanilir. */
export function bosMalzemeler(): Malzemeler {
  const d = (color: number, roughness = 0.9, ek: THREE.MeshStandardMaterialParameters = {}) =>
      new THREE.MeshStandardMaterial({ color, roughness, ...ek }),
    cik = { transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, depthWrite: false };
  const levha = d(0xffffff, 0.45);
  return {
    asfalt: d(0x55565a),
    bordur: d(0xa8a59c),
    kaldirim: d(0x98948b),
    yaya: d(0x9c9488),
    avlu: d(0x8f8c85),
    cim: d(0x6d7348),
    toprak: d(0x8d7a5f),
    saha: d(0x4f7f56),
    su: d(0x35525a, 0.1),
    boya: d(0xe4e2d8, 0.7, cik),
    iz: d(0x1b1b1d, 0.8, { ...cik, opacity: 0.25 }),
    yama: d(0x3f4043, 0.95, { ...cik, transparent: false, depthWrite: true }),
    catlak: d(0x1c1c1c, 1, { ...cik, opacity: 0.6 }),
    rogar: d(0x4b4a48, 0.55, { ...cik, metalness: 0.6 }),
    metal: d(0x9a9da0, 0.42, { metalness: 0.85 }),
    hissedilir: d(0xc9a63a, 0.8),
    siva: d(0xffffff, 0.92, { vertexColors: true }),
    beton: d(0xa3a19b),
    kiremit: d(0xa4553a, 0.9, { vertexColors: true }),
    parca: d(0xffffff, 0.55, { vertexColors: true, side: THREE.DoubleSide }),
    parcaSiva: d(0xffffff, 0.9, { vertexColors: true }),
    cam: new THREE.MeshPhysicalMaterial({ color: 0x8b9aa2, roughness: 0.06, ior: 2.2 }),
    camDukkan: new THREE.MeshPhysicalMaterial({ color: 0x8b9aa2, roughness: 0.05, ior: 1.9 }),
    uzakCephe: d(0xffffff, 0.85, { vertexColors: true }),
    saydam: d(0xa9c4c9, 0.08, { transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }),
    levha: () => levha,
    levhaBirak() {},
  };
}

const GURULTU = /* glsl */ `
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gr(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return gr(p)*.5+gr(p*2.13+7.)*.3+gr(p*4.7+19.)*.2;}`;

/** Yaprak ve ot yatik bakista ayna gibi agarmaz: kenar parlamasi kisilir. */
export const matYap = (s: { fragmentShader: string }) => {
  s.fragmentShader = s.fragmentShader.replace(
    "#include <lights_fragment_begin>",
    "material.specularF90 *= 0.12; material.specularColor *= 0.6;\n#include <lights_fragment_begin>",
  );
};
/** Cim rengi: yer ve uzerindeki ot kumeleri ayni yerde ayni rengi alir. */
export const CIM_GLSL = /* glsl */ `
vec3 cimRengi(vec2 p){float a=fb(p*.085),b=fb(p*.43+31.),c=gr(p*2.1+5.);vec3 r=mix(vec3(.052,.092,.020),vec3(.105,.150,.034),b*.75+c*.25);return mix(r,vec3(.215,.185,.082),smoothstep(.50,.72,a*.7+b*.3)*.7);}`;
/** Malzemeye dunya konumlu gurultu ekler; govde diffuseColor'u degistirir. */
export function ekle(
  m: THREE.MeshStandardMaterial,
  ad: string,
  govde: string,
  bas = "",
  tekduze: Record<string, THREE.IUniform> = {},
  kose = "",
  koseBas = "",
) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, tekduze);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vDunya;${koseBas}`)
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>\n#ifdef USE_INSTANCING\nvDunya=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;\n#else\nvDunya=(modelMatrix*vec4(position,1.)).xyz;\n#endif\n${kose}`,
      );
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vDunya;${GURULTU}${bas}`)
      .replace("#include <map_fragment>", `#include <map_fragment>\n${govde}`);
  };
  m.customProgramCacheKey = () => ad;
}

/** Bir siva dokusu karesinin boyu, metre (bina.ts ile ayni). */
const SIVA = 2.4;
/** Siva dokusunun ortalamasi koyudur; bina rengi asil rengine yakin ciksin. */
const SIVA_ISIK = 1.75;
type Ciz = (c: CanvasRenderingContext2D, w: number, h: number) => void;
function tuval(w: number, h: number, ciz: Ciz, renk = true): THREE.CanvasTexture {
  const t = document.createElement("canvas");
  t.width = w;
  t.height = h;
  ciz(t.getContext("2d")!, w, h);
  const d = new THREE.CanvasTexture(t);
  d.anisotropy = 8;
  if (renk) d.colorSpace = THREE.SRGBColorSpace;
  return d;
}

export interface MalzemeAyari {
  kalite: "yuksek" | "dusuk";
  kok: string;
  keskinlik: number;
  bitti?: (inen: number, hepsi: number) => void;
}

/** Dokulu malzemeler hemen kullanilabilir; dokular indikce takilir, inmeyen yeniden denenir. */
export function malzemeleriKur(a: MalzemeAyari): Malzemeler & { hazir: Promise<void>; kapat(): void } {
  const m = bosMalzemeler(),
    S = (k: keyof Malzemeler) => m[k] as THREE.MeshStandardMaterial,
    dokular: THREE.Texture[] = [],
    bekleyen: Promise<void>[] = [];
  let inen = 0,
    hepsi = 0,
    kapali = false;
  const yukleyici = new THREE.TextureLoader();
  const yukle = (yol: string, renk: boolean, tak: (t: THREE.Texture) => void) => {
    hepsi++;
    const t = async (deneme: number): Promise<void> => {
      try {
        const d = await ikili(a.kok + yol, (adres) => yukleyici.loadAsync(adres));
        if (kapali) return d.dispose();
        d.wrapS = d.wrapT = THREE.RepeatWrapping;
        d.anisotropy = a.keskinlik;
        if (renk) d.colorSpace = THREE.SRGBColorSpace;
        dokular.push(d);
        tak(d);
      } catch {
        if (deneme < 6 && !kapali) {
          setTimeout(() => void t(deneme + 1), 1000 * 2 ** deneme);
        }
      }
    };
    bekleyen.push(t(0).then(() => a.bitti?.(++inen, hepsi)));
  };
  const doku = (k: keyof Malzemeler, ad: string, renk = 0xffffff, kabartma = 1, aydinlat = 1) => {
    const y = S(k),
      kok = `doku/${a.kalite}/${ad}/`;
    y.normalScale.set(kabartma, kabartma);
    yukle(kok + "renk.webp", true, (t) => {
      y.map = t;
      y.color.set(renk).multiplyScalar(aydinlat);
      y.needsUpdate = true;
    });
    yukle(kok + "kabartma.webp", false, (t) => {
      y.normalMap = t;
      y.needsUpdate = true;
    });
    yukle(kok + "orm.webp", false, (t) => {
      y.roughnessMap = y.aoMap = t;
      y.roughness = 1;
      y.needsUpdate = true;
    });
  };
  const eski: THREE.IUniform = { value: null },
    eskiVar: THREE.IUniform = { value: 0 };
  yukle(`doku/${a.kalite}/asfalt_eski/renk.webp`, true, (t) => {
    eski.value = t;
    eskiVar.value = 1;
  });
  doku("asfalt", "asfalt", 0xb9b7b4, 1.1);
  doku("kaldirim", "parke", 0xc3c4bd);
  doku("yaya", "kilit_tas", 0xcfc8be);
  doku("avlu", "kilit_tas", 0xbdbbb5, 0.9);
  doku("bordur", "beton", 0xe2ddd2, 0.8);
  // Su birikintisi yalniz sert zeminde olusur
  for (const k of ["asfalt", "kaldirim", "yaya", "avlu", "yama"] as const) S(k).userData.suTutar = true;
  doku("cim", "toprak", 0x8fb26a, 1, 1.35);
  doku("siva", "siva", 0xf2f6ff, 0.8, SIVA_ISIK);
  doku("beton", "beton", 0xffffff, 0.8);
  doku("kiremit", "kiremit", 0xe8d8cc);
  // Asfalt: iki doku, lekeler, kenarda toz; kenar = bombeden gelen kenara uzaklik (0..1)
  const asfalt = /* glsl */ `
vec2 q=vDunya.xz; float b=fb(q*.045), o=fb(q*.31+40.), i=fb(q*1.7);
vec3 dz=vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1)));diffuseColor.rgb=mix(diffuseColor.rgb,dz*vec3(.97,1.,1.04),.7);
vec3 e=mix(diffuseColor.rgb,texture2D(uEski,vec2(q.x*.8-q.y*.6,q.x*.6+q.y*.8)/3.7).rgb*vec3(.30,.295,.285),uEskiVar*.85*smoothstep(.46,.60,b*.6+o*.4));
diffuseColor.rgb=e*(.78+.34*b)*(.88+.22*o);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.30,.26),(1.-smoothstep(0.,.55,vKenar))*(.25+.5*i)*.75);`;
  ekle(
    S("asfalt"),
    "asfalt",
    asfalt,
    "\nvarying float vKenar;uniform sampler2D uEski;uniform float uEskiVar;",
    { uEski: eski, uEskiVar: eskiVar },
    "vKenar=kenar;",
    "\nattribute float kenar;varying float vKenar;",
  );
  ekle(
    S("yama"),
    "yama",
    "{vec2 q=vDunya.xz;vec3 t=texture2D(uEski,q/2.1).rgb;diffuseColor.rgb=mix(vec3(.05),t*.17,uEskiVar)*(.8+.4*fb(q*1.3));vec2 k=min(vYama,1.-vYama);diffuseColor.rgb*=smoothstep(0.,.03,min(k.x,k.y)+.006*gr(q*30.));}",
    "\nuniform sampler2D uEski;uniform float uEskiVar;varying vec2 vYama;",
    { uEski: eski, uEskiVar: eskiVar },
    "vYama=uv;",
    "\nvarying vec2 vYama;",
  );
  const leke = (k: keyof Malzemeler, olcu = 1, guc = 0.35) =>
    ekle(
      S(k),
      `leke${k}`,
      `{float b=fb(vDunya.xz*${(0.12 * olcu).toFixed(3)}),o=fb(vDunya.xz*${(1.3 * olcu).toFixed(3)});diffuseColor.rgb*=${(1 - guc).toFixed(2)}+${guc.toFixed(2)}*(b*1.1+o*.7);}`,
    );
  // Kilit parke: sokaga gore gri ya da kirmiziya calar, sik basilan yerde solar
  ekle(
    S("kaldirim"),
    "parke",
    "{vec2 p=vDunya.xz;float b=fb(p*.12),o=fb(p*1.3),s=smoothstep(.42,.62,gr(p*.011+3.));float l=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(vec3(l)*vec3(1.02,1.,.96)*1.12,diffuseColor.rgb,.12+.6*s);diffuseColor.rgb*=.62+.38*(b*1.1+o*.7);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(l)*.55,smoothstep(.62,.78,fb(p*.7+12.))*.45);}",
  );
  leke("yaya");
  ekle(
    S("avlu"),
    "avlu",
    "{vec2 p=vDunya.xz;float b=fb(p*.16),o=fb(p*1.1);float l=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(vec3(l)*vec3(1.,.99,.96),diffuseColor.rgb,.25+.5*smoothstep(.4,.6,gr(p*.02)));diffuseColor.rgb*=.5+.5*(b*1.1+o*.7);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.085,.03),smoothstep(.66,.8,o*.5+b*.5)*.5);}",
  );
  ekle(
    S("cim"),
    "cim",
    "{vec2 p=vDunya.xz;float l=dot(diffuseColor.rgb,vec3(.3,.6,.1)),t=gr(p*vec2(31.,27.))*.6+gr(p*vec2(83.,71.))*.4;vec3 c=cimRengi(p);diffuseColor.rgb=mix(c*(.50+1.6*l+.55*t),diffuseColor.rgb*.8,smoothstep(.66,.80,fb(p*.31+70.))*.55);}",
    CIM_GLSL,
  );
  leke("toprak");
  {
    const c = S("cim"),
      once = c.onBeforeCompile;
    c.onBeforeCompile = (s, r) => {
      once.call(c, s, r);
      matYap(s);
    };
  }
  // Bordur: renk ozniteligi sari-siyah boyayi tasir, asinma beton gosterir
  ekle(
    S("bordur"),
    "bordur",
    `{float s=step(.5,fract(vBoy/1.)),a=smoothstep(.35,.55,fb(vDunya.xz*5.+vDunya.y*9.)+.12);float d=min(fract(vBoy/.5),1.-fract(vBoy/.5));diffuseColor.rgb*=mix(.45,1.,smoothstep(0.,.03,d));vec3 bo=mix(vec3(.035),vec3(.72,.47,.03),s);diffuseColor.rgb=mix(diffuseColor.rgb*(.75+.4*fb(vDunya.xz*1.1)),bo,vBoya*a*.88);diffuseColor.rgb*=mix(.62,1.,smoothstep(0.,.12,vDunya.y));}`,
    "\nvarying float vBoy;varying float vBoya;",
    {},
    "vBoy=boy.x;vBoya=boy.y;",
    "\nattribute vec2 boy;varying float vBoy;varying float vBoya;",
  );
  // Siva: dipte ve sacak altinda kir, dikey su izleri
  const kir =
    "{vec2 q=vec2(vDunya.x+vDunya.z,vDunya.y);float iz=fb(vec2(q.x*2.3,q.y*.16)),b=fb(vDunya.xz*.35+vDunya.y*.2);diffuseColor.rgb*=.80+.16*b+.14*iz;float dip=1.-smoothstep(0.,1.3,vDunya.y-.15+(iz-.5)*.9);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.60,.57,.52),dip*.75);diffuseColor.rgb*=mix(1.,.80,smoothstep(.60,.80,iz)*.8);}";
  // Cephe kaplamasi binanin renginden secilir: duz boya, derzli siva, BTB mozaik, tas kaplama, dokulen boya
  const kaplama = /* glsl */ `{vec3 kc=floor(vColor.rgb*255.+.5);float h=hs(kc.rg*.137+kc.b*.71),t=1.;vec2 m=vMapUv*${SIVA.toFixed(1)};
if(h<.22){float y=m.y/.52,f=fwidth(y);t=1.-.42*smoothstep(.022+f,.016,abs(fract(y)-.5))*(1.-smoothstep(.15,.5,f));}
else if(h<.44){vec2 c=m/.055,f=fwidth(c),e=abs(fract(c)-.5);float s=1.-smoothstep(.25,.7,max(f.x,f.y));t=mix(.97,(.80+.34*hs(floor(c)))*mix(.66,1.,smoothstep(.47,.40,max(e.x,e.y))),s)*(.94+.12*hs(floor(c/9.)));}
else if(h<.60){float r=floor(m.y/.3);vec2 c=vec2(m.x/.6+.5*mod(r,2.),m.y/.3),f=fwidth(c),e=abs(fract(c)-.5);float s=1.-smoothstep(.2,.6,max(f.x,f.y));t=mix(1.,(.84+.28*hs(floor(c)+r))*mix(.62,1.,smoothstep(.492,.472,max(e.x,e.y*.97))),s);}
else if(h>.86){float q=fb(m*1.9+h*60.)-.16*smoothstep(.2,3.2,m.y+.8*gr(m*.5)),d=smoothstep(.60,.615,q);t=1.-.17*d-.22*smoothstep(.014,.0,abs(q-.605))*(1.-d);}
diffuseColor.rgb*=t;}`;
  ekle(S("siva"), "siva", kaplama + kir);
  ekle(S("parcaSiva"), "psiva", kir);
  ekle(S("kiremit"), "kiremit", "diffuseColor.rgb*=.62+.6*fb(vDunya.xz*.9+vDunya.y);");
  // Cam: arkasinda perspektifi dogru bir oda ve perde
  const oda = (dukkan: boolean) => `{
vec3 d=normalize(vYon);d.z=min(d.z,-.04);vec2 yari=vBoyut*.5+vec2(${dukkan ? ".3,.0" : ".7,.35"});float D=${dukkan ? "4.5" : "3.4"};
float tz=D/-d.z,tx=((d.x>0.?yari.x:-yari.x)-vYer.x)/(abs(d.x)<1e-4?1e-4:d.x),ty=((d.y>0.?yari.y:-yari.y)-vYer.y)/(abs(d.y)<1e-4?1e-4:d.y),t=min(tz,min(tx,ty));vec3 p=vec3(vYer,0.)+d*t;
vec3 du=mix(vec3(.42,.37,.31),vec3(.36,.39,.40),vTohum);vec3 r=t==tz?du*.8:t==ty?(d.y>0.?vec3(.5):vec3(.24,.17,.12)):du*.6;float f=exp(p.z*${dukkan ? ".22" : ".55"});r*=${dukkan ? "1.25" : ".42"}*f+${dukkan ? ".10" : ".05"};${dukkan ? "if(t==ty&&d.y>0.){vec2 l=abs(fract(vec2(p.x*.55,p.z*.7))-.5);r=mix(r,vec3(2.1,2.05,1.9),step(max(l.x*.55,l.y*2.2),.2));}" : ""}
${dukkan ? `vec2 q=vec2(t==tz?p.x+(fract(vTohum*23.)-.5)*3.:p.z,p.y+yari.y)/${VITRIN_OLCU.toFixed(1)},k=vec2(abs(2.*fract(q.x*.5)-1.),min(q.y,1.));float g=floor(vDukkan*3.999);vec2 o=vec2(mod(g,2.),1.-floor(g*.5));if(t!=ty)r=textureGrad(uVitrin,(clamp(k,.006,.994)+o)*.5,dFdx(q)*.5,dFdy(q)*.5).rgb*(1.15*f+.14);` : `float tp=.14/-d.z;vec2 c=vYer+d.xy*tp;float ac=vTohum<.28?0.:vTohum<.75?vBoyut.x*(.12+.2*fract(vTohum*7.)):vBoyut.x;float ka=step(ac,abs(c.x+(fract(vTohum*13.)-.5)*.2));float kv=.80+.20*sin(c.x*46.+3.*sin(c.x*7.+vTohum*40.));vec3 pr=mix(vec3(.78,.77,.73),mix(vec3(.60,.50,.38),vec3(.50,.55,.58),fract(vTohum*5.)),step(.62,fract(vTohum*3.)));r=mix(r,pr*kv*.8,ka*.93);if(fract(vTohum*11.)>.7&&c.y>vBoyut.y*(.5-.55*fract(vTohum*17.)))r=vec3(.68,.67,.62)*(.88+.12*step(.12,fract(c.y*18.)));`}
float yan=step(fract(vTohum*91.7+.13),${dukkan ? "gecePay.y" : "gecePay.x"})*geceIsik;totalEmissiveRadiance+=r*mix(vec3(1.,.70,.38),vec3(.86,.93,1.),step(${dukkan ? ".35" : ".78"},fract(vTohum*57.3)))*yan*${dukkan ? "2.6" : "2.1"};
diffuseColor.rgb=r;}`;
  const camK =
      "{vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);mat3 R=mat3(normalize(instanceMatrix[0].xyz),normalize(instanceMatrix[1].xyz),normalize(instanceMatrix[2].xyz));vBoyut=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));vYer=position.xy*vBoyut;vYon=(w.xyz-cameraPosition)*R;vTohum=fract(sin(dot(instanceMatrix[3].xyz,vec3(12.99,78.23,37.72)))*4375.5);vDukkan=fract(sin(dot(floor(instanceMatrix[3].xz/9.),vec2(12.99,78.23)))*4375.5);}",
    camB = "\nvarying vec2 vYer;varying vec2 vBoyut;varying vec3 vYon;varying float vTohum;varying float vDukkan;";
  ekle(S("cam"), "cam", oda(false), camB, {}, camK, camB);
  ekle(
    S("camDukkan"),
    "camd",
    oda(true),
    `${camB}uniform sampler2D uVitrin;`,
    { uVitrin: { value: tuval(1024, 1024, vitrinCiz) } },
    camK,
    camB,
  );
  // Hissedilir yuzey: kabartma noktalar
  ekle(
    S("hissedilir"),
    "hissedilir",
    "{vec2 q=vDunya.xz*14.;float s=1.-smoothstep(.25,.7,max(fwidth(q.x),fwidth(q.y))),n=smoothstep(.36,.28,length(fract(q)-.5));diffuseColor.rgb*=mix(.9,.72+.42*n,s)*(.7+.4*fb(vDunya.xz*1.3));}",
  );
  S("boya").alphaTest = 0.02;
  ekle(
    S("boya"),
    "boya",
    `{float a=fb(vDunya.xz*3.1),b=gr(vDunya.xz*38.),k=fb(vDunya.xz*.22+9.);float w=smoothstep(.16,.42,a*.55+b*.3+k*.3);diffuseColor.a*=w*.93;diffuseColor.rgb*=.62+.4*k;}`,
  );
  if (typeof document === "undefined") return { ...m, hazir: Promise.all(bekleyen).then(() => {}), kapat() {} };

  const rast = (i: number, t: number) => sabitRastgele(i, t);
  const izD = tuval(256, 64, (c, w, h) => {
    for (let x = 0; x < w; x++) {
      const u = x / w,
        yag = Math.exp(-(((u - 0.5) / 0.09) ** 2)) * 0.5,
        tek = Math.exp(-(((u - 0.24) / 0.07) ** 2)) + Math.exp(-(((u - 0.76) / 0.07) ** 2));
      c.fillStyle = `rgba(20,20,22,${yag + tek * 0.42})`;
      c.fillRect(x, 0, 1, h);
    }
  });
  izD.wrapT = THREE.RepeatWrapping;
  Object.assign(S("iz"), { map: izD, opacity: 0.55 });
  S("iz").color.set(0xffffff);
  ekle(S("iz"), "iz", "diffuseColor.a*=.6+.5*fb(vDunya.xz*.5);");
  const catD = tuval(512, 512, (c, w) => {
    c.lineCap = "round";
    for (let i = 0; i < 9; i++) {
      let x = w * (0.2 + 0.6 * rast(i, 1)),
        y = w * (0.2 + 0.6 * rast(i, 2)),
        a = rast(i, 3) * 6.28;
      for (let j = 0; j < 60; j++) {
        const g = Math.max(0, 1 - Math.hypot(x - w / 2, y - w / 2) / (w * 0.47));
        c.strokeStyle = `rgba(16,15,15,${0.85 * g})`;
        c.lineWidth = 1 + 2.6 * rast(i * 70 + j, 4) * g;
        c.beginPath();
        c.moveTo(x, y);
        a += (rast(i * 70 + j, 5) - 0.5) * 1.5;
        x += Math.cos(a) * 9;
        y += Math.sin(a) * 9;
        c.lineTo(x, y);
        c.stroke();
      }
    }
  });
  Object.assign(S("catlak"), { map: catD, opacity: 0.9 });
  S("catlak").color.set(0xffffff);
  const rogar =
    (yuk: boolean): Ciz =>
    (c, w) => {
      const r = w / 2;
      c.fillStyle = yuk ? "#000" : "rgba(0,0,0,0)";
      c.fillRect(0, 0, w, w);
      const d = (q: number, f: string) => {
        c.fillStyle = f;
        c.beginPath();
        c.arc(r, r, r * q, 0, 7);
        c.fill();
      };
      d(0.99, yuk ? "#777" : "#2a2927");
      d(0.92, yuk ? "#000" : "#0c0c0c");
      d(0.89, yuk ? "#888" : "#4a4845");
      c.fillStyle = yuk ? "#fff" : "#5d5a55";
      for (let i = -8; i <= 8; i++)
        for (let j = -8; j <= 8; j++) {
          const x = i * r * 0.105,
            y = j * r * 0.105,
            u = Math.hypot(x, y);
          if (u < r * 0.82 && Math.abs(y) > r * 0.17) c.fillRect(r + x - r * 0.036, r + y - r * 0.036, r * 0.072, r * 0.072);
        }
      c.font = `700 ${r * 0.2}px sans-serif`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("ATIK SU", r, r);
    };
  Object.assign(S("rogar"), {
    map: tuval(256, 256, rogar(false)),
    bumpMap: tuval(256, 256, rogar(true), false),
    bumpScale: 2,
    alphaTest: 0.4,
  });
  S("rogar").color.set(0xffffff);

  // Uzak cephe: bir bolme x bir kat; alfa 1 olan yerde kendi rengi, 0 olan yerde siva rengi
  const uz = tuval(256, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) {
      const x = i * 128;
      if (i) {
        c.fillStyle = "#6d6a64";
        c.fillRect(x + 8, 8, 112, 6);
        c.fillStyle = "#2b3238";
        c.fillRect(x + 24, 26, 80, 94);
        c.fillStyle = "#e3e4e2";
        for (const k of [24, 62, 100]) c.fillRect(x + k, 26, 4, 94);
        c.fillStyle = "rgba(60,62,64,.75)";
        c.fillRect(x + 6, 74, 116, 4);
        for (let k = 0; k < 18; k++) c.fillRect(x + 8 + k * 6.4, 76, 2, 44);
        c.fillStyle = "#a9a498";
        c.fillRect(x + 4, 119, 120, 7);
      } else {
        c.fillStyle = "#e6e7e5";
        c.fillRect(x + 34, 28, 60, 60);
        c.fillStyle = "#39434b";
        c.fillRect(x + 38, 32, 25, 52);
        c.fillStyle = "#4b555c";
        c.fillRect(x + 66, 32, 24, 52);
        c.fillStyle = "#b5b1a6";
        c.fillRect(x + 31, 88, 66, 4);
      }
    }
  });
  uz.wrapS = uz.wrapT = THREE.RepeatWrapping;
  S("uzakCephe").map = uz;
  ekle(S("uzakCephe"), "uzak", "diffuseColor.rgb*=.80+.25*fb(vec2((vDunya.x+vDunya.z)*.8,vDunya.y*.2));");
  S("uzakCephe").onBeforeCompile = ((once) => (s: THREE.WebGLProgramParametersWithUniforms, rr: THREE.WebGLRenderer) => {
    once.call(S("uzakCephe"), s, rr);
    s.fragmentShader = s.fragmentShader
      .replace("#include <map_fragment>", "vec4 sampledDiffuseColor=texture2D(map,vMapUv);")
      .replace(
        "#include <color_fragment>",
        "diffuseColor.rgb=mix(vColor.rgb,sampledDiffuseColor.rgb,sampledDiffuseColor.a);{vec2 hc=floor(vec2(vMapUv.x*2.,vMapUv.y));float cm=step(.5,sampledDiffuseColor.a)*(1.-smoothstep(.06,.14,dot(sampledDiffuseColor.rgb,vec3(.33))));float hr=hs(hc+floor(vColor.rg*97.));totalEmissiveRadiance+=mix(vec3(1.,.66,.34),vec3(.8,.9,1.),step(.8,fract(hr*37.)))*cm*step(hr,gecePay.x)*geceIsik*(.35+.5*fract(hr*91.));}",
      );
  })(S("uzakCephe").onBeforeCompile);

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
  const levhalar = new SayacliDepo<THREE.Material>((l) => {
    (l as THREE.MeshStandardMaterial).map?.dispose();
    l.dispose();
  });
  m.levhaBirak = (l) => levhalar.birak(l);
  m.levha = (tur, metin = "", renk = 0) => levhalar.al(`${tur}|${metin}|${renk}`, () => levhaCiz(tur, metin));
  const levhaCiz = (tur: LevhaTuru, metin: string): THREE.Material => {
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
  return {
    ...m,
    hazir: Promise.all(bekleyen).then(() => {}),
    kapat() {
      kapali = true;
      dokular.forEach((d) => d.dispose());
      for (const x of Object.values(m)) if (x instanceof THREE.Material) x.dispose();
      levhalar.kapat();
    },
  };
}
