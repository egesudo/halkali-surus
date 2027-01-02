import * as THREE from "three";
import { levhaCiz, type LevhaTuru } from "./levha-ciz";
import { TabelaBellegi } from "./tabela-bellegi";
import { uzakCepheKur } from "./uzak-cephe";
import { tuval, type Ciz } from "./tuval";
import { TURLER } from "../../ortak/dukkan";
import { CAM_HUCRE, camYazisi } from "./dukkan-yuzu";
import { sigdir } from "./levha-ciz";
import { VITRIN_OLCU, vitrinCiz } from "./vitrin";
import { GURULTU, GURULTU_GLSL } from "../goruntu/gurultu";
import { ISLAK, KAR_GLSL, SU_GLSL } from "../goruntu/yansima/islak";
import { butonMalzemesi } from "./buton";
import { SayacliDepo } from "./depo";
import { ikili, sikisik } from "../yukle";
import { sabitRastgele } from "../../ortak/geo";

export type { LevhaTuru };
export interface Malzemeler {
  /** Gercek adli tabelalar. */ adTabela: Pick<TabelaBellegi, "malzeme" | "iste">;
  asfalt: THREE.Material;
  /** Kilit tasi kapli sokak. */ tas: THREE.Material;
  bordur: THREE.Material;
  kaldirim: THREE.Material;
  yaya: THREE.Material;
  /** Meydan hattinin acik renk buyuk dosemesi. */ plaka: THREE.Material;
  avlu: THREE.Material;
  cim: THREE.Material;
  arsa: THREE.Material;
  dokme: THREE.Material;
  /** Oyun parki zemini. */ kaucuk: THREE.Material;
  /** Duvar ustu demir parmaklik. */ citle: THREE.Material;
  toprak: THREE.Material;
  saha: THREE.Material;
  su: THREE.Material;
  boya: THREE.Material;
  iz: THREE.Material;
  /** Yol butonu: renk ornek basina gelir. */ buton: THREE.Material;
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
  /** Renkli, aynali cam cephe; bazi goz geceleri isikli. */ camCephe: THREE.Material;
  /** Girilebilen dukkanin ici: isigi koselere pismis. */ icMekan: THREE.Material;
  levha(tur: LevhaTuru, metin?: string, renk?: number): THREE.Material;
  /** Levhayi kullanan ag silinince cagrilir. */ levhaBirak(l: THREE.Material): void;
}

/** Ic mekanin paylastigi degerler: lamba ve camdan giren gun isigi. */
export const IC_ISIK = { icGuc: { value: new THREE.Vector2(1, 1) } };
/** Kabuk desenleri uv'nin 64'luk katindan okunur (ic-mekan.ts DESEN). */
function icMalzemesi(): THREE.Material {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, IC_ISIK);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 ic;varying vec2 vIc;varying vec2 vDesen;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvIc=ic;vDesen=uv;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec2 vIc;varying vec2 vDesen;uniform vec2 icGuc;
float ksr(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float drz(vec2 f,float e,float k){vec2 a=min(f,1.-f);return mix(k,1.,smoothstep(0.,e,min(a.x,a.y)));}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
{float d=floor(vDesen.x/64.);vec2 p=vec2(mod(vDesen.x,64.),vDesen.y);float pr=0.;
if(d==1.){vec2 q=p/.45;diffuseColor.rgb*=(.93+.1*ksr(floor(q)))*drz(fract(q),.012+fwidth(q.x),.62);pr=.10;}
else if(d==2.){vec2 q=vec2(p.x/.14,p.y/1.1+.37*floor(p.x/.14));diffuseColor.rgb*=(.78+.34*ksr(floor(q)))*(.94+.06*sin(p.y*61.+9.*ksr(floor(q))+6.*sin(p.x*70.)))*drz(fract(q),.02+fwidth(q.x),.55);pr=.08;}
else if(d==3.){vec2 q=p/vec2(.3,.15);q.x+=.5*mod(floor(q.y),2.);diffuseColor.rgb*=(.95+.08*ksr(floor(q)))*drz(fract(q),.03+fwidth(q.x),.74);pr=.12;}
else if(d==4.){vec2 q=vec2(p.x/.12,.5);diffuseColor.rgb*=(.84+.24*ksr(vec2(floor(q.x),3.)))*drz(vec2(fract(q.x),.5),.07,.5)*(.95+.05*sin(p.y*40.+7.*sin(p.x*33.)));}
else if(d==5.){float b=p.x*.8+p.y;diffuseColor.rgb*=.55+.5*smoothstep(.25,.3,fract(b*.35))*smoothstep(.62,.5,fract(b*.35))+.25*p.y*.12;}
diffuseColor.rgb*=vIc.x*icGuc.x*vec3(1.,.90,.74)+vIc.y*icGuc.y*vec3(.86,.94,1.)+pr*0.;}`,
      );
  };
  m.customProgramCacheKey = () => "ic-mekan";
  return m;
}
/** Ustunde yurunen ve gecilen yuzeyler: karda iz kalir. */
const KAR_IZLI = [
  "asfalt",
  "tas",
  "boya",
  "yama",
  "buton",
  "rogar",
  "kaldirim",
  "hissedilir",
  "yaya",
  "plaka",
  "bordur",
  "avlu",
  "dokme",
  "cim",
  "arsa",
  "toprak",
  "saha",
] as const satisfies (keyof Malzemeler)[];
/** Kar tutma payi: 1 tam ortulur; basilan ve gecilen yer yer yer acik kalir. */
const KAR_PAYI: Partial<Record<keyof Malzemeler, number>> = {
  asfalt: 0.5,
  tas: 0.55,
  boya: 0.5,
  yama: 0.5,
  buton: 0.5,
  rogar: 0.3,
  kaldirim: 0.78,
  hissedilir: 0.78,
  yaya: 0.78,
  plaka: 0.78,
  bordur: 0.85,
  avlu: 0.9,
  dokme: 0.9,
  kaucuk: 0.95,
  cim: 1,
  arsa: 1,
  toprak: 1,
  saha: 1,
  siva: 1,
  beton: 0.95,
  kiremit: 1,
  parca: 0.9,
  parcaSiva: 0.95,
  metal: 0.9,
  uzakCephe: 1,
};
/** Dokusuz, duz renkli malzemeler: testte ve doku inene kadar kullanilir. */
export function bosMalzemeler(): Malzemeler {
  const d = (color: number, roughness = 0.9, ek: THREE.MeshStandardMaterialParameters = {}) =>
      new THREE.MeshStandardMaterial({ color, roughness, ...ek }),
    cik = { transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, depthWrite: false };
  const levha = d(0xffffff, 0.45);
  const m: Malzemeler = {
    asfalt: d(0x55565a),
    tas: d(0x85827b),
    bordur: d(0xa8a59c),
    kaldirim: d(0x98948b),
    yaya: d(0x9c9488),
    plaka: d(0xb8b2a6),
    avlu: d(0x8f8c85),
    cim: d(0x6d7348),
    arsa: d(0x857a58),
    dokme: d(0x9a9891),
    kaucuk: d(0xffffff, 0.95),
    citle: d(0x2d3133, 0.6, { side: THREE.DoubleSide }),
    toprak: d(0x66533f),
    saha: d(0x4f7f56),
    su: d(0x35525a, 0.1),
    boya: d(0xe4e2d8, 0.7, cik),
    // Siyaha yakin ortuler: isik hesabi gormeden ayni gorunur, yolu ikinci kez boyamak ucuz kalir
    iz: new THREE.MeshBasicMaterial({ ...cik, color: 0x1b1b1d, opacity: 0.25 }),
    buton: d(0xffffff, 0.38),
    yama: d(0x3f4043, 0.95, { ...cik, transparent: false, depthWrite: true }),
    catlak: new THREE.MeshBasicMaterial({ ...cik, color: 0x1c1c1c, opacity: 0.6 }),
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
    icMekan: icMalzemesi(),
    camCephe: d(0xffffff, 0.07, { vertexColors: true, metalness: 0.55 }),
    saydam: d(0xa9c4c9, 0.08, { transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }),
    adTabela: { malzeme: levha, iste() {} },
    levha: () => levha,
    levhaBirak() {},
  };
  for (const [k, pay] of Object.entries(KAR_PAYI)) (m[k as keyof Malzemeler] as THREE.Material).userData.kar = pay;
  for (const k of KAR_IZLI) (m[k] as THREE.Material).userData.karIzi = true;
  return m;
}

const TANIM = /* glsl */ `
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 cakil(vec2 q,float s,float olcu){vec2 p=q*olcu,c=mod(floor(p),251.),f=fwidth(p);float a=1.-smoothstep(.3,.9,max(f.x,f.y));if(a<=0.||s<=0.)return vec2(0.,1.);
 float h=hs(c+.5),r=.16+.26*h;vec2 d=fract(p)-.5-(vec2(hs(c+3.1),hs(c+7.7))-.5)*.5;d.x*=.75+.5*hs(c+5.3);return vec2(a*smoothstep(r,r-.1,length(d))*step(hs(c+11.),s),.68+.5*h-.45*dot(d,vec2(.6,.8))/r);}
${GURULTU_GLSL}`;

/** Yaprak ve ot yatik bakista ayna gibi agarmaz: kenar parlamasi kisilir. */
export const matYap = (s: { fragmentShader: string }) => {
  s.fragmentShader = s.fragmentShader.replace(
    "#include <lights_fragment_begin>",
    "material.specularF90 *= 0.12; material.specularColor *= 0.6;\n#include <lights_fragment_begin>",
  );
};
/** Otun hali. x: kuruma, y: taze yesil, z: boy carpani, w: kar. */
export const OT_MEVSIM = { value: new THREE.Vector4(0, 0, 1, 0) };
/** Cim rengi: yer ve uzerindeki ot kumeleri ayni yerde ayni rengi alir. */
export const CIM_GLSL = /* glsl */ `
uniform vec4 otMevsim;vec3 cimRengi(vec2 p){float a=fb(p*.085),b=fb(p*.43+31.),c=gr(p*2.1+5.);vec3 r=mix(vec3(.052,.092,.020),vec3(.105,.150,.034),b*.75+c*.25);r=mix(r,r*vec3(.95,1.35,.7),otMevsim.y*.6);float k=smoothstep(.50,.72,a*.7+b*.3)*.7;return mix(r,vec3(.235,.195,.088),max(k,otMevsim.x*(.55+.5*smoothstep(.3,.6,b))));}`;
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
    Object.assign(s.uniforms, tekduze, { gurDoku: GURULTU, otMevsim: OT_MEVSIM });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vDunya;${koseBas}`)
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>\n#ifdef USE_INSTANCING\nvDunya=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;\n#else\nvDunya=(modelMatrix*vec4(position,1.)).xyz;\n#endif\n${kose}`,
      );
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vDunya;${TANIM}${bas}`)
      .replace("#include <map_fragment>", `#include <map_fragment>\n${govde}`);
  };
  m.customProgramCacheKey = () => ad;
}

/** Bir siva dokusu karesinin boyu, metre (bina.ts ile ayni). */
const SIVA = 2.4;
/** Siva dokusunun ortalamasi koyudur; bina rengi asil rengine yakin ciksin. */
const SIVA_ISIK = 2.35;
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
  /** Ayni resmi kullanan malzemeler tek dokuyu paylasir. */
  const inecek = new Map<string, ((t: THREE.Texture) => void)[]>();
  const yukle = (yol: string, renk: boolean, tak: (t: THREE.Texture) => void) => {
    const l = inecek.get(yol);
    if (l) return void l.push(tak);
    const takan = [tak];
    inecek.set(yol, takan);
    hepsi++;
    const t = async (deneme: number): Promise<void> => {
      try {
        // Sikisik doku acilamazsa acik resim iner
        const d: THREE.Texture = await sikisik(a.kok + yol.replace(/webp$/, "ktx2")).catch(() =>
          ikili(a.kok + yol, (adres) => yukleyici.loadAsync(adres)),
        );
        if (kapali) return d.dispose();
        d.wrapS = d.wrapT = THREE.RepeatWrapping;
        d.anisotropy = a.keskinlik;
        if (renk) d.colorSpace = THREE.SRGBColorSpace;
        dokular.push(d);
        for (const f of takan) f(d);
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
  doku("plaka", "beton", 0xded8cb, 0.7);
  doku("yaya", "kilit_tas", 0xcfc8be);
  doku("avlu", "kilit_tas", 0xbdbcb9, 0.9);
  doku("tas", "kilit_tas", 0xaaa8a4, 1.2);
  doku("bordur", "beton", 0xe2ddd2, 0.8);
  // Su birikintisi yalniz sert zeminde olusur
  for (const k of ["asfalt", "tas", "kaldirim", "yaya", "plaka", "avlu", "dokme", "yama"] as const) S(k).userData.suTutar = true;
  doku("cim", "toprak", 0x8fb26a, 1, 1.35);
  doku("arsa", "toprak", 0xa49673, 1, 1.35);
  doku("dokme", "beton", 0xb3b8bd, 0.9);
  doku("siva", "siva", 0xf2f6ff, 0.8, SIVA_ISIK);
  doku("beton", "beton", 0xffffff, 0.8);
  doku("kiremit", "kiremit", 0xe8d8cc);
  // Asfalt: iki doku, lekeler, kenarda toz; kenar = bombeden gelen kenara uzaklik (0..1)
  const asfalt = /* glsl */ `
vec2 q=vDunya.xz; float b=fb(q*.045), o=fb(q*.31+40.), i=fb(q*1.7);
vec3 dz=vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1)));diffuseColor.rgb=mix(diffuseColor.rgb,dz*vec3(.95,1.,1.07),.88);
vec3 e=mix(diffuseColor.rgb,texture2D(uEski,vec2(q.x*.8-q.y*.6,q.x*.6+q.y*.8)/3.7).rgb*vec3(.262,.278,.300),uEskiVar*.85*smoothstep(.46,.60,b*.6+o*.4));
diffuseColor.rgb=e*(.78+.34*b)*(.88+.22*o);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.235,.228,.215),(1.-smoothstep(0.,.5,vKenar))*(.2+.45*i)*.7);
// Yol kenarinda biriken toprak ve savrulmus cakil; tekerin gectigi orta temizdir
{float y=1.-smoothstep(0.,.20,vKenar+.12*(o-.5)),t=y*smoothstep(.42,.66,o*.6+i*.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.14,.105)*(.7+.6*i),t*.6);vec2 c=cakil(q,.07+.38*t,21.)*vec2(y,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.25,.24,.22)*c.y,c.x);}`;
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
    S("camCephe"),
    "camCephe",
    "{float t=fract(sin(floor(vGoz+.5)*12.9898)*43758.5453);diffuseColor.rgb*=.72+.5*t;totalEmissiveRadiance+=mix(vec3(1.,.80,.52),vec3(.86,.93,1.),step(.5,fract(t*7.)))*step(.84,fract(t*13.))*geceIsik*.55;}",
    "\nvarying float vGoz;",
    {},
    "vGoz=uv.x;",
    "\nvarying float vGoz;",
  );
  // Buyuk doseme: yola dik koyu bantlar, 60 x 40 derzli aciklik, yer yer kirik ve kirli tas
  ekle(
    S("plaka"),
    "plaka",
    `{vec2 p=vDunya.xz,q=vec2(dot(p,vec2(-.313,-.950)),dot(p,vec2(.950,-.313)));
vec2 h=vec2(q.x/.6,q.y/.4);h.y+=.5*step(1.,mod(floor(h.x),2.));vec2 k=abs(fract(h)-.5);vec2 w=fwidth(h);
float z=gr(floor(h)*7.31+3.),d=max(smoothstep(.5-.014-w.x,.5-.005,k.x),smoothstep(.5-.02-w.y,.5-.007,k.y))*clamp(1.-max(w.x,w.y)*1.6,0.,1.);
float b=fb(p*.13),o=fb(p*1.2),s=step(mod(q.x,6.6),1.2);
float l=dot(diffuseColor.rgb,vec3(.3,.6,.1))*1.5;vec3 c=vec3(l)*mix(vec3(1.03,1.,.93),vec3(.97,1.,1.03),z);
c*=mix(1.,.62,s)*(.86+.26*z);c*=.70+.36*(b*1.1+o*.5);c=mix(c,c*.58,d);
c=mix(c,vec3(l)*.42,smoothstep(.64,.80,fb(p*.55+9.))*.5);diffuseColor.rgb=c;}`,
  );
  // Tas kapli sokak: tekerlerin gectigi orta acilir, kenarda toz ve yosun
  ekle(
    S("tas"),
    "tas",
    "{vec2 p=vDunya.xz;float b=fb(p*.10),o=fb(p*.9),k=1.-smoothstep(.1,.75,vKenar);float l=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(vec3(l)*vec3(1.01,1.,.97),diffuseColor.rgb,.25)*(.60+.42*(b*1.1+o*.6));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.125,.10),k*(.25+.4*o));diffuseColor.rgb*=1.-.35*smoothstep(.66,.8,fb(p*.5+21.));}",
    "\nvarying float vKenar;",
    {},
    "vKenar=kenar;",
    "\nattribute float kenar;varying float vKenar;",
  );
  ekle(
    S("avlu"),
    "avlu",
    "{vec2 p=vDunya.xz;float b=fb(p*.16),o=fb(p*1.1);float l=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(vec3(l)*vec3(1.,.99,.96),diffuseColor.rgb,.10+.34*smoothstep(.4,.6,gr(p*.02)));diffuseColor.rgb*=.62+.52*(b*1.1+o*.7);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.085,.03),smoothstep(.66,.8,o*.5+b*.5)*.5);}",
  );
  ekle(
    S("cim"),
    "cim",
    "{vec2 p=vDunya.xz;float l=dot(diffuseColor.rgb,vec3(.3,.6,.1)),t=gr(p*vec2(31.,27.))*.6+gr(p*vec2(83.,71.))*.4;vec3 c=cimRengi(p);diffuseColor.rgb=mix(c*(.50+1.6*l+.55*t),diffuseColor.rgb*.8,smoothstep(.66,.80,fb(p*.31+70.))*.55);float k=smoothstep(.62,.80,fb(p*.31+70.));vec2 h=cakil(p,.5*k,17.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.22,.18)*h.y,h.x);}",
    CIM_GLSL,
  );
  // Toprak: nemli koyu ve kuru acik adalar, cakil serpintisi, dokulmus kuru igne ve yaprak
  ekle(
    S("toprak"),
    "toprak",
    "{vec2 p=vDunya.xz;float b=fb(p*.12),o=fb(p*1.3),n=smoothstep(.45,.65,fb(p*.23+31.)),i=gr(p*vec2(47.,9.))*.5+gr(p*vec2(8.,53.))*.5;diffuseColor.rgb*=(.44+.30*(b*1.1+o*.7))*mix(1.05,.72,n);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.046,.028,.015)*(.5+1.*i),smoothstep(.30,.56,fb(p*.19+8.))*(.45+.4*smoothstep(.40,.62,i)));vec2 h=cakil(p,.06+.20*(1.-n),19.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.088,.072)*h.y,h.x*.7);float y=gr(p*vec2(31.,27.))*.6+gr(p*vec2(83.,71.))*.4;diffuseColor.rgb=mix(diffuseColor.rgb,cimRengi(p)*(.45+1.1*y),smoothstep(.54,.66,fb(p*.27+51.)*.8+y*.2)*.8);}",
    CIM_GLSL,
  );
  // Bos arsa: kuru ot, toprak ve moloz lekeleri
  ekle(
    S("arsa"),
    "arsa",
    "{vec2 p=vDunya.xz;float l=dot(diffuseColor.rgb,vec3(.3,.6,.1)),a=fb(p*.11+20.),b=fb(p*.6+3.),t=gr(p*vec2(31.,27.))*.6+gr(p*vec2(83.,71.))*.4;vec3 c=mix(cimRengi(p),vec3(.20,.17,.085),.45)*(.5+1.6*l+.55*t);diffuseColor.rgb=mix(vec3(l)*vec3(1.12,1.,.82),diffuseColor.rgb,.3)*(.68+.42*b);diffuseColor.rgb=mix(diffuseColor.rgb,c,smoothstep(.36,.54,a*.65+b*.35));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.19,.175)*(.5+.8*t),smoothstep(.66,.80,fb(p*.27+90.)+.1*t-.05)*.6);vec2 h=cakil(p,.12+.35*smoothstep(.58,.76,fb(p*.27+90.)),15.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.245,.215)*h.y,h.x);}",
    CIM_GLSL,
  );
  // Kaucuk: buyuk, yumusak kenarli renk adalari
  ekle(
    S("kaucuk"),
    "kaucuk",
    "{vec2 p=vDunya.xz;float a=fb(p*.13+7.),b=fb(p*.11+60.),t=gr(p*vec2(61.,57.));vec3 c=mix(vec3(.33,.075,.045),vec3(.045,.13,.27),smoothstep(.50,.51,a));c=mix(c,vec3(.08,.20,.06),smoothstep(.60,.61,b));diffuseColor.rgb=c*(.82+.3*t)*(.85+.3*fb(p*.9));}",
  );
  // Dokme beton: 4 metrelik anolar, catlak ve yag lekesi
  ekle(
    S("dokme"),
    "dokme",
    "{vec2 p=vDunya.xz,c=p/4.,f=fwidth(c),e=abs(fract(c)-.5);float b=fb(p*.14),o=fb(p*.9),s=1.-smoothstep(.1,.4,max(f.x,f.y));diffuseColor.rgb*=(.62+.42*b+.22*o)*(.93+.1*hs(floor(c)));diffuseColor.rgb*=mix(1.,mix(.55,1.,smoothstep(.499,.493,max(e.x,e.y))),s);diffuseColor.rgb*=1.-.35*smoothstep(.68,.80,fb(p*.5+55.));}",
  );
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
  // Cephe kaplamasi ve eskimesi duvarin u degerinden okunur (bina.ts duvarKodu, cephe/kural.ts KAPLAMA)
  const kaplama = /* glsl */ `{float ko=floor(vMapUv.x/128.),yas=floor(ko/16.),kp=ko-16.*yas;if(ko<.5)yas=1.;float t=1.;vec2 m=vec2(vMapUv.x-128.*ko-8.,vMapUv.y)*${SIVA.toFixed(1)};float hk=vColor.r*91.+vColor.b*57.;
if(kp>.5&&kp<1.5){float y=m.y/.97,f=fwidth(y);t=1.-.32*smoothstep(.022+f,.016,abs(fract(y)-.5))*(1.-smoothstep(.15,.5,f));}
else if(kp>1.5&&kp<2.5){vec2 c=m/.055,f=fwidth(c),e=abs(fract(c)-.5);float s=1.-smoothstep(.25,.7,max(f.x,f.y));t=mix(.97,(.80+.34*hs(floor(c)))*mix(.66,1.,smoothstep(.47,.40,max(e.x,e.y))),s)*(.94+.12*hs(floor(c/9.)));}
else if(kp>2.5&&kp<3.5){float r=floor(m.y/.3);vec2 c=vec2(m.x/.6+.5*mod(r,2.),m.y/.3),f=fwidth(c),e=abs(fract(c)-.5);float s=1.-smoothstep(.2,.6,max(f.x,f.y));t=mix(1.,(.84+.28*hs(floor(c)+r))*mix(.62,1.,smoothstep(.492,.472,max(e.x,e.y*.97))),s);}
else if(kp>3.5&&kp<4.5){float q=fb(m*1.9+hk)-.16*smoothstep(.2,3.2,m.y+.8*gr(m*.5)),d=smoothstep(.60,.615,q);t=1.-.17*d-.22*smoothstep(.014,.0,abs(q-.605))*(1.-d);}
else if(kp>4.5&&kp<5.5){float y=m.y/2.9,f=fwidth(y);t=1.-.16*smoothstep(.006+f,.003,abs(fract(y)-.5))*(1.-smoothstep(.1,.4,f));}
else if(kp>5.5&&kp<6.5){float x=m.x/.19,f=fwidth(x);t=mix(.93,.80+.26*smoothstep(-.5,.7,sin(x*6.2832)),1.-smoothstep(.2,.6,f));}
else if(kp>6.5&&kp<7.5){float r=floor(m.y/.2);vec2 c=vec2(m.x/.2+.5*mod(r,2.),m.y/.2),f=fwidth(c),e=abs(fract(c)-.5);float s=1.-smoothstep(.2,.6,max(f.x,f.y));t=mix(.92,(.80+.34*hs(floor(c)+r*3.)),s);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.38,.35),s*smoothstep(.43,.47,max(e.x,e.y)));}
else if(kp>7.5){vec2 c=vec2(m.x/1.6,m.y/1.45),f=fwidth(c),e=abs(fract(c)-.5);float s=1.-smoothstep(.15,.5,max(f.x,f.y));t=mix(.98,(.95+.09*hs(floor(c)))*mix(.5,1.,smoothstep(.4945,.489,max(e.x,e.y))),s);}
diffuseColor.rgb*=t;
// Yama siva: eski duvarda koseli, boyanmamis lekeler
if(yas>1.5&&kp!=6.){vec2 h=m/vec2(2.7,2.1)+hk,i=floor(h),e=fract(h);float v=hs(i+3.7);if(v>.80){vec2 o=.18+.22*vec2(hs(i),hs(i+9.1)),k=min(e-o,1.-o.yx-e);float d=smoothstep(-.02,.03,min(k.x,k.y)+.05*(fb(m*3.)-.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.385,.355)*(.85+.3*fb(m*4.)),d*.8);}}
vec2 q=vec2(vDunya.x+vDunya.z,vDunya.y);float iz=fb(vec2(q.x*2.3,q.y*.16)),b=fb(vDunya.xz*.35+vDunya.y*.2),g=.35+.45*yas;diffuseColor.rgb*=mix(1.,.80+.16*b+.14*iz,g);float dip=1.-smoothstep(0.,1.3,(ko<.5?9.:m.y)-.15+(iz-.5)*.9);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.60,.57,.52),dip*.75*min(1.,g));diffuseColor.rgb*=mix(1.,.80,smoothstep(.60,.80,iz)*.8*g);}`;
  ekle(S("siva"), "siva", kaplama);
  ekle(S("parcaSiva"), "psiva", kir);
  ekle(S("kiremit"), "kiremit", "diffuseColor.rgb*=.62+.6*fb(vDunya.xz*.9+vDunya.y);");
  // Vitrin folyosu camin ustundedir: odadan once gorunur, isik yaymaz
  const CAM_FOLYO = `if(fract(vTohum*37.3)<.72){vec2 hk=vec2(${CAM_HUCRE[0]}.,${Math.ceil(TURLER.length / CAM_HUCRE[0])}.),u=vYer/vBoyut;vec4 y=textureGrad(uFolyo,(vec2(mod(floor(vDukkan.y+.5),hk.x),hk.y-1.-floor((vDukkan.y+.5)/hk.x))+.5+clamp(u,-.492,.492))/hk,dFdx(u)/hk,dFdy(u)/hk);diffuseColor.rgb=mix(diffuseColor.rgb,y.rgb*.8,y.a);totalEmissiveRadiance*=1.-.8*y.a;}`;
  // Cam: arkasinda perspektifi dogru bir oda ve perde
  const oda = (dukkan: boolean) => `{
vec3 d=normalize(vYon);d.z=min(d.z,-.04);vec2 yari=vBoyut*.5+vec2(${dukkan ? ".3,.0" : ".7,.35"});float D=${dukkan ? "4.5" : "3.4"};
float tz=D/-d.z,tx=((d.x>0.?yari.x:-yari.x)-vYer.x)/(abs(d.x)<1e-4?1e-4:d.x),ty=((d.y>0.?yari.y:-yari.y)-vYer.y)/(abs(d.y)<1e-4?1e-4:d.y),t=min(tz,min(tx,ty));vec3 p=vec3(vYer,0.)+d*t;
vec3 du=mix(vec3(.42,.37,.31),vec3(.36,.39,.40),vTohum);vec3 r=t==tz?du*.8:t==ty?(d.y>0.?vec3(.5):vec3(.24,.17,.12)):du*.6;float f=exp(p.z*${dukkan ? ".22" : ".55"});r*=${dukkan ? "1.25" : ".42"}*f+${dukkan ? ".10" : ".05"};${dukkan ? "if(t==ty&&d.y>0.){vec2 l=abs(fract(vec2(p.x*.55,p.z*.7))-.5);r=mix(r,vec3(2.1,2.05,1.9),step(max(l.x*.55,l.y*2.2),.2));}" : ""}
${dukkan ? `vec2 q=vec2(t==tz?p.x+(fract(vTohum*23.)-.5)*3.:p.z,p.y+yari.y)/${VITRIN_OLCU.toFixed(1)},k=vec2(abs(2.*fract(q.x*.5)-1.),min(q.y,1.));float g=floor(vDukkan.x+.5);vec2 o=vec2(mod(g,4.),3.-floor(g*.25));if(t!=ty)r=textureGrad(uVitrin,(clamp(k,.006,.994)+o)*.25,dFdx(q)*.25,dFdy(q)*.25).rgb*(1.15*f+.14);` : `float tp=.14/-d.z;vec2 c=vYer+d.xy*tp;float ac=vTohum<.28?0.:vTohum<.75?vBoyut.x*(.12+.2*fract(vTohum*7.)):vBoyut.x;float ka=step(ac,abs(c.x+(fract(vTohum*13.)-.5)*.2));float kv=.80+.20*sin(c.x*46.+3.*sin(c.x*7.+vTohum*40.));vec3 pr=mix(vec3(.78,.77,.73),mix(vec3(.60,.50,.38),vec3(.50,.55,.58),fract(vTohum*5.)),step(.62,fract(vTohum*3.)));r=mix(r,pr*kv*.8,ka*.93);if(fract(vTohum*11.)>.7&&c.y>vBoyut.y*(.5-.55*fract(vTohum*17.)))r=vec3(.68,.67,.62)*(.88+.12*step(.12,fract(c.y*18.)));`}
float yan=step(fract(vTohum*91.7+.13),${dukkan ? "gecePay.y" : "gecePay.x"})*geceIsik;totalEmissiveRadiance+=r*mix(vec3(1.,.70,.38),vec3(.86,.93,1.),step(${dukkan ? ".35" : ".78"},fract(vTohum*57.3)))*yan*${dukkan ? "2.6" : "2.1"};
diffuseColor.rgb=r;${dukkan ? CAM_FOLYO : ""}}`;
  const camK =
      "{vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);mat3 R=mat3(normalize(instanceMatrix[0].xyz),normalize(instanceMatrix[1].xyz),normalize(instanceMatrix[2].xyz));vBoyut=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));vYer=position.xy*vBoyut;vYon=(w.xyz-cameraPosition)*R;vTohum=fract(sin(dot(instanceMatrix[3].xyz,vec3(12.99,78.23,37.72)))*4375.5);\n#ifdef USE_INSTANCING_COLOR\nvDukkan=instanceColor.rg*255.;vColor=vec3(1.);\n#endif\n}",
    camB = "\nvarying vec2 vYer;varying vec2 vBoyut;varying vec3 vYon;varying float vTohum;varying vec2 vDukkan;";
  ekle(S("cam"), "cam", oda(false), camB, {}, camK, camB);
  ekle(
    S("camDukkan"),
    "camd",
    oda(true),
    `${camB}uniform sampler2D uVitrin;uniform sampler2D uFolyo;`,
    {
      uVitrin: { value: tuval(2048, 2048, vitrinCiz) },
      uFolyo: {
        value: tuval(CAM_HUCRE[0] * CAM_HUCRE[1], CAM_HUCRE[2] * Math.ceil(TURLER.length / CAM_HUCRE[0]), (c) =>
          TURLER.forEach((_, i) => {
            c.save();
            c.translate((i % CAM_HUCRE[0]) * CAM_HUCRE[1], Math.floor(i / CAM_HUCRE[0]) * CAM_HUCRE[2]);
            camYazisi(c, i, CAM_HUCRE[1], CAM_HUCRE[2], sigdir);
            c.restore();
          }),
        ),
      },
    },
    camK,
    camB,
  );
  // Hissedilir yuzey: kabartma noktalar
  ekle(
    S("hissedilir"),
    "hissedilir",
    "{vec2 q=vDunya.xz*14.;float s=1.-smoothstep(.25,.7,max(fwidth(q.x),fwidth(q.y))),n=smoothstep(.36,.28,length(fract(q)-.5));diffuseColor.rgb*=mix(.9,.72+.42*n,s)*(.7+.4*fb(vDunya.xz*1.3));}",
  );
  butonMalzemesi(S("buton"));
  S("boya").alphaTest = 0.02;
  ekle(
    S("boya"),
    "boya",
    `{float a=fb(vDunya.xz*3.1),b=gr(vDunya.xz*38.),k=fb(vDunya.xz*.22+9.);float w=smoothstep(.16,.42,a*.55+b*.3+k*.3);diffuseColor.a*=w*.93;diffuseColor.rgb*=.62+.4*k;}`,
  );
  if (typeof document === "undefined") return { ...m, hazir: Promise.all(bekleyen).then(() => {}), kapat() {} };

  const rast = (i: number, t: number) => sabitRastgele(i, t);
  // Ustte demir parmaklik (v .67-1), altta baklava orgulu saha teli (v 0-.63); enine bir metrede yinelenir
  const citD = tuval(128, 256, (c, w, h) => {
    c.fillStyle = c.strokeStyle = "#fff";
    for (let i = 0; i < 8; i++) c.fillRect(i * 16 + 6, 5, 4, 80);
    for (const y of [8, 70]) c.fillRect(0, y, w, 6);
    c.beginPath();
    c.rect(0, 94, w, h - 94);
    c.clip();
    c.lineWidth = 1;
    for (let i = -12; i < 20; i++)
      for (const yn of [-1, 1]) {
        c.beginPath();
        c.moveTo(i * 16, 94);
        c.lineTo(i * 16 + yn * (h - 94), h);
        c.stroke();
      }
    for (const y of [94, h - 4]) c.fillRect(0, y, w, 4);
  });
  citD.wrapS = THREE.RepeatWrapping;
  Object.assign(S("citle"), { map: citD, alphaTest: 0.35 });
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
  // Karin altinda kalan iz ve catlak gorunmez
  const ORTU = "diffuseColor.a*=1.-karOrtu(vDunya.xz+vDunya.y*.37,karHali.x*karPay(.5,karHali.x));",
    ORTU_BAS = `\nuniform vec4 karHali;${SU_GLSL}${KAR_GLSL}`,
    karli = { karHali: ISLAK.karHali };
  ekle(S("iz"), "iz", `diffuseColor.a*=.6+.5*fb(vDunya.xz*.5);${ORTU}`, ORTU_BAS, karli);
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
  ekle(S("catlak"), "catlak", ORTU, ORTU_BAS, karli);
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

  ekle(S("uzakCephe"), "uzak", "diffuseColor.rgb*=.73+.24*fb(vec2((vDunya.x+vDunya.z)*.8,vDunya.y*.2));");
  dokular.push(uzakCepheKur(S("uzakCephe")));

  const levhalar = new SayacliDepo<THREE.Material>((l) => {
    (l as THREE.MeshStandardMaterial).map?.dispose();
    l.dispose();
  });
  const adTabela = new TabelaBellegi();
  m.adTabela = adTabela;
  m.levhaBirak = (l) => levhalar.birak(l);
  m.levha = (tur, metin = "", renk = 0) => levhalar.al(`${tur}|${metin}|${renk}`, () => levhaCiz(tur, metin));
  return {
    ...m,
    hazir: Promise.all(bekleyen).then(() => {}),
    kapat() {
      kapali = true;
      dokular.forEach((d) => d.dispose());
      for (const x of Object.values(m)) if (x instanceof THREE.Material) x.dispose();
      levhalar.kapat();
      adTabela.kapat();
    },
  };
}
