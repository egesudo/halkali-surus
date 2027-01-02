// Golgenin iki eki: uzaktaki binalarin seyrek yenilenen golge haritasi ve uzakligiyla yumusayan yakin golge.
import * as THREE from "three";
import { GURULTU, GURULTU_GLSL } from "./gurultu";

/** Uzak golgeye dusen nesnelerin katmani. */
export const UZAK_KATMAN = 3;
/** Bina parcasi eklenip cikinca artar; uzak golge yeniden cizilir. */
export const DEGISIM = { bina: 0 };
/** Uzak golge yokken de golge ornekleyicisine uygun bir doku bagli olmali: bossa butun yuzeyler cizilmez. */
const BOS = new THREE.DepthTexture(1, 1);
BOS.compareFunction = THREE.LessEqualCompare;
BOS.needsUpdate = true;
/** x: uzak golge acik, y: bir doku karesi (metre), z: yakin golge yumusak, w: 1/doku boyu. */
export const GOLGE = {
  uzakGolgeDoku: { value: BOS as THREE.Texture },
  uzakGolgeM: { value: new THREE.Matrix4() },
  golgeAyar: { value: new THREE.Vector4(0, 0, 0, 0) },
  /** xy: bulutlarin kaymasi (metre), z: bulut golgesinin koyulugu. */ bulutGolge: { value: new THREE.Vector3() },
  gurDoku: GURULTU as { value: THREE.Texture },
  /** Gunese bakan pusun rengi (siddeti icinde) ve gunesin yonu. */ pusRenk: { value: new THREE.Color(0, 0, 0) },
  pusYon: { value: new THREE.Vector3(0, 1, 0) },
};

const PARS = /* glsl */ `
#ifdef USE_SHADOWMAP
#if NUM_DIR_LIGHT_SHADOWS > 0
uniform highp sampler2DShadow uzakGolgeDoku;uniform mat4 uzakGolgeM;uniform vec4 golgeAyar;uniform vec3 bulutGolge;
${GURULTU_GLSL}
float bulutIsik(vec3 gp) { vec2 p = ((vec4(gp, 0.0) * viewMatrix).xyz + cameraPosition).xz - bulutGolge.xy; return 1.0 - bulutGolge.z * smoothstep(0.5, 0.68, gr(p * 0.0052) * 0.68 + gr(p * 0.017 + 9.0) * 0.32); }
float uzakGolge(vec3 gp, vec3 gn) {
  vec3 w = (vec4(gp, 0.0) * viewMatrix).xyz + cameraPosition, n = (vec4(gn, 0.0) * viewMatrix).xyz;
  vec3 c = (uzakGolgeM * vec4(w + n * golgeAyar.y * 1.6, 1.0)).xyz;
  vec2 e = abs(c.xy - 0.5);
  float k = smoothstep(0.5, 0.44, max(e.x, e.y));
  if (k <= 0.0 || c.z > 1.0) return 1.0;
  c.z -= 0.0006;
  float t = golgeAyar.w * 0.8;
  float s = texture(uzakGolgeDoku, c + vec3(-t, -t, 0.0)) + texture(uzakGolgeDoku, c + vec3(t, -t, 0.0)) + texture(uzakGolgeDoku, c + vec3(-t, t, 0.0)) + texture(uzakGolgeDoku, c + vec3(t, t, 0.0));
  return mix(1.0, s * 0.25, k);
}
/** Dort ornek, iki yonde karisim: ekran karti zayifken yeten, kenari duzgun golge. */
float hafifGolge(sampler2D m, vec2 boy, float bias, vec4 sc) {
  sc.xyz /= sc.w; sc.z += bias;
  vec2 e = abs(sc.xy - 0.5);
  if (max(e.x, e.y) > 0.5 || sc.z > 1.0) return 1.0;
  vec2 u = sc.xy * boy - 0.5, f = fract(u), d = 1.0 / boy, t = (floor(u) + 0.5) * d;
  vec4 s = step(vec4(sc.z), vec4(unpackRGBAToDepth(texture2D(m, t)), unpackRGBAToDepth(texture2D(m, t + vec2(d.x, 0.0))), unpackRGBAToDepth(texture2D(m, t + vec2(0.0, d.y))), unpackRGBAToDepth(texture2D(m, t + d))));
  return mix(mix(s.x, s.y, f.x), mix(s.z, s.w, f.x), f.y);
}
vec2 vogel(float i, float n, float a) { float t = i * 2.39996 + a; return sqrt((i + 0.5) / n) * vec2(cos(t), sin(t)); }
float yumusakGolge(sampler2D m, vec2 boy, float bias, vec4 sc) {
  sc.xyz /= sc.w; sc.z += bias;
  vec2 e = abs(sc.xy - 0.5);
  if (max(e.x, e.y) > 0.5 || sc.z > 1.0) return 1.0;
  float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853, b = 0.0, k = 0.0;
  for (int i = 0; i < 8; i++) {
    float z = unpackRGBAToDepth(texture2D(m, sc.xy + vogel(float(i), 8.0, a) * 7.0 / boy));
    if (z < sc.z) { b += z; k += 1.0; }
  }
  if (k < 0.5) return 1.0;
  float r = clamp((sc.z - b / k) * 90.0, 1.1, 7.0), s = 0.0;
  for (int i = 0; i < 16; i++) s += step(sc.z, unpackRGBAToDepth(texture2D(m, sc.xy + vogel(float(i), 16.0, a) * r / boy)));
  return s / 16.0;
}
#endif
#endif`;

// Tek gunes isigi: yakin golge kutusunun kenarinda uzak golgeye gecilir, isik hesabi bir kez yapilir.
{
  const C = THREE.ShaderChunk as Record<string, string>,
    eski =
      "getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] )";
  if (!C.shadowmap_pars_fragment.includes("uzakGolgeDoku")) {
    if (!C.lights_fragment_begin.includes(eski)) throw new Error("golge parcasi bulunamadi");
    C.shadowmap_pars_fragment += PARS;
    C.lights_fragment_begin = C.lights_fragment_begin.replace(
      `directLight.color *= ( directLight.visible && receiveShadow ) ? ${eski} : 1.0;`,
      /* glsl */ `if ( directLight.visible && receiveShadow ) {
			vec2 gk = abs( vDirectionalShadowCoord[ i ].xy / vDirectionalShadowCoord[ i ].w - 0.5 );
			float gw = golgeAyar.x * smoothstep( 0.4, 0.49, max( gk.x, gk.y ) ), gs = 1.0;
			if ( gw < 1.0 ) gs = golgeAyar.z > 0.5 ? yumusakGolge( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, vDirectionalShadowCoord[ i ] ) : hafifGolge( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, vDirectionalShadowCoord[ i ] );
			if ( gw > 0.0 ) gs = mix( gs, uzakGolge( geometryPosition, geometryNormal ), gw );
			if ( bulutGolge.z > 0.0 ) gs *= bulutIsik( geometryPosition );
			directLight.color *= gs;
		}`,
    );
  }
}

// Pus gunese dogru aydinlanir: uzaktaki sokak gunese karsi bakinca yaldizlanir
{
  const C = THREE.ShaderChunk as Record<string, string>,
    eski = "gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );";
  if (!C.fog_pars_fragment.includes("pusRenk")) {
    if (!C.fog_fragment.includes(eski)) throw new Error("sis parcasi bulunamadi");
    C.fog_pars_fragment += "\n#if defined( USE_FOG ) && defined( STANDARD )\nuniform vec3 pusRenk;uniform vec3 pusYon;\n#endif";
    C.fog_fragment = C.fog_fragment.replace(
      eski,
      /* glsl */ `vec3 pus = fogColor;
#ifdef STANDARD
	pus += pusRenk * pow( max( dot( normalize( - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz ), pusYon ), 0.0 ), 5.0 );
#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, pus, fogFactor );`,
    );
  }
}

const UST = 420;
export class UzakGolge {
  readonly matris = new THREE.Matrix4();
  kirli = true;
  private k: THREE.OrthographicCamera;
  private yon = new THREE.Vector3();
  private goz = new THREE.Vector3();
  private surum = -1;
  private hedef?: THREE.WebGLRenderTarget;
  private mt = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  constructor(
    private boyut: number,
    private alan: number,
  ) {
    const y = alan / 2;
    this.k = new THREE.OrthographicCamera(-y, y, y, -y, 1, UST * 2);
    this.k.layers.set(UZAK_KATMAN);
  }
  /** Gunes 0,4 dereceden ya da goz 60 metreden cok oynadiysa haritayi yeni yere tasir ve dogru doner. */
  guncelle(yon: THREE.Vector3, goz: THREE.Vector3): boolean {
    if (
      !this.kirli &&
      this.surum === DEGISIM.bina &&
      this.yon.dot(yon) > Math.cos((0.4 * Math.PI) / 180) &&
      Math.hypot(goz.x - this.goz.x, goz.z - this.goz.z) < 60
    )
      return false;
    this.kirli = false;
    this.surum = DEGISIM.bina;
    this.yon.copy(yon);
    this.goz.copy(goz);
    const kare = this.alan / this.boyut,
      sag = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), yon).normalize(),
      ust = new THREE.Vector3().crossVectors(yon, sag),
      o = goz,
      h = new THREE.Vector3()
        .addScaledVector(sag, Math.round(o.dot(sag) / kare) * kare)
        .addScaledVector(ust, Math.round(o.dot(ust) / kare) * kare)
        .addScaledVector(yon, o.dot(yon));
    this.k.position.copy(h).addScaledVector(yon, UST);
    this.k.up.copy(ust);
    this.k.lookAt(h);
    this.k.updateMatrixWorld();
    this.matris
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(this.k.projectionMatrix)
      .multiply(this.k.matrixWorldInverse);
    return true;
  }
  ciz(r: THREE.WebGLRenderer, s: THREE.Scene) {
    if (!this.hedef) {
      const d = new THREE.DepthTexture(this.boyut, this.boyut, THREE.UnsignedIntType);
      d.compareFunction = THREE.LessEqualCompare;
      d.minFilter = d.magFilter = THREE.LinearFilter;
      this.hedef = new THREE.WebGLRenderTarget(this.boyut, this.boyut, {
        depthTexture: d,
        generateMipmaps: false,
        format: THREE.RedFormat,
      });
    }
    const eski = { h: r.getRenderTarget(), m: s.overrideMaterial, g: r.shadowMap.autoUpdate, a: r.autoClear };
    s.overrideMaterial = this.mt;
    r.shadowMap.autoUpdate = false;
    r.autoClear = true;
    r.setRenderTarget(this.hedef);
    r.render(s, this.k);
    r.setRenderTarget(eski.h);
    s.overrideMaterial = eski.m;
    r.shadowMap.autoUpdate = eski.g;
    r.autoClear = eski.a;
    GOLGE.uzakGolgeDoku.value = this.hedef.depthTexture!;
    GOLGE.uzakGolgeM.value.copy(this.matris);
  }
  kapat() {
    if (this.hedef && GOLGE.uzakGolgeDoku.value === this.hedef.depthTexture) GOLGE.uzakGolgeDoku.value = BOS;
    this.hedef?.depthTexture?.dispose();
    this.hedef?.dispose();
    this.mt.dispose();
  }
}
