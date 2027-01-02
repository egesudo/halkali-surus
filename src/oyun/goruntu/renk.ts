// Renk ayari: karsitlik ve doygunluk tek adimda, hicbir kanal sifirin altina inmeden. Eksi bir kanalin kuvveti ekran kartinda
// "sayi degil" olur ve o nokta bembeyaz cizilir; karanlik uc bu yuzden kesilmez, sifira yaklasarak soner.
import { Effect } from "postprocessing";

export const PARLAKLIK = 0.035,
  KARSITLIK = 0.2,
  DOYGUNLUK = 0.1,
  /** Bu parlakligin (sRGB) altinda egri sifira dogru yumusar. */ DIP = 0.07;
/** Bir kanalin (sRGB, 0..1) karsitliktan sonraki degeri. */
export function karsitlik(c: number): number {
  const y = (Math.max(0, c) + PARLAKLIK - 0.5) / (1 - KARSITLIK) + 0.5;
  return Math.min(1, y < DIP ? DIP * Math.exp(y / DIP - 1) : y);
}
const s = (v: number) => v.toFixed(5);
const GOVDE = /* glsl */ `
void mainImage(const in vec4 g,const in vec2 uv,out vec4 o){
  vec3 c=g.rgb;
  if(any(isnan(c))||any(isinf(c)))c=vec3(0.);
  c=sRGBTransferOETF(vec4(clamp(c,0.,1.),1.)).rgb;
  vec3 y=(c+${s(PARLAKLIK - 0.5)})*${s(1 / (1 - KARSITLIK))}+.5;
  y=mix(y,${s(DIP)}*exp(min(y,${s(DIP)})*${s(1 / DIP)}-1.),vec3(lessThan(y,vec3(${s(DIP)}))));
  c=sRGBTransferEOTF(vec4(clamp(y,0.,1.),1.)).rgb;
  float ort=(c.r+c.g+c.b)/3.;
  o=vec4(clamp(c+(ort-c)*${s(1 - 1 / (1.001 - DOYGUNLUK))},0.,1.),g.a);
}`;
export class RenkAyari extends Effect {
  constructor() {
    super("RenkAyari", GOVDE);
  }
}
