# Aşama 1: Gerçekçi Örnek Bölge Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Halkalı İstasyon Caddesi çevresindeki gerçek 300 × 300 m'yi, gerçekçi yol, bina, ışık, yürüyen yayalar ve gerçek fizikle sürülen bir otomobille tarayıcıda oynanır yapmak.

**Architecture:** Harita aracı bütün alanın verisini üretir; oyun bu aşamada yalnızca örnek bölgenin parçalarını kurar. Next.js sayfayı ve arayüzü taşır, 3D ve fizik React dışındaki `src/oyun/` modüllerindedir. Fizik 120 Hz sabit adımla, görüntüden bağımsız çalışır.

**Tech Stack:** Next.js 16.5.3 (statik çıktı), React 19, TypeScript, Three.js 0.180.0, Rapier 0.21.0, postprocessing 6.39.6, n8ao 2.1.2, Vitest 5.1.2, Playwright (ortamda kurulu sürüm).

**Spec:** `docs/superpowers/specs/2026-12-30-halkali-serbest-surus-design.md`

Next.js 16 eğitim verisinden farklıdır: sayfa kodundan önce `node_modules/next/dist/docs/` içindeki ilgili rehber okunur. `onizleme/` yalnızca harita mantığı ve yerel ayrıntı listesi için örnektir; görünümü hedef değildir.

## Global Constraints

- Veri alanı: enlem 41.0145–41.0385, boylam 28.7625–28.7985. Birim metre; x doğu, z güney, y yukarı; başlangıç kutunun ortası.
- Parça 250 × 250 m. Sınırı aşan bina ve yol kesilmez.
- Aynı girdi bayt bayt aynı çıktıyı verir; harita aracında `Math.random` ve tarih kullanılmaz.
- Oyun çalışırken dış adrese istek gitmez. Kullanıcı takibi yok.
- "© OpenStreetMap katkıcıları" yazısı ve `https://www.openstreetmap.org/copyright` bağlantısı her zaman görünür.
- Yol genişliği (m): primary 10,5; secondary 9; tertiary 8; residential ve unclassified 6; living_street, *_link 5; service 4. `lanes` varsa en az 3,5 olmak üzere şerit × 3,25.
- Köprü katman başına +6 m, alt geçit −6 m; rampa en çok %8, yer yetmezse %12; açıklık en az 4,5 m.
- Her dış varlığın kaynağı ve lisansı `varliklar.json`dadır; yalnızca CC0, MIT veya CC-BY. CC-BY olan oyundaki "Emeği geçenler"de görünür.
- İlk açılış: telefon ≤ 15 MB, bilgisayar ≤ 30 MB. Doku belleği telefonda ≤ 150 MB.
- Orta sınıf telefonda ≥ 30, bilgisayarda 60 kare/s.
- Arayüz Türkçe. Gerçek marka yok. Her görev testten başlar, commit ile biter.

## Review Focus

1. Araçla bordüre, köşeye veya durağan araca hızla çarpmak: araç içine girmez, fırlayıp kaybolmaz (Görev 8).
2. Yavaş telefonda kare hızı düşünce sürüşün ağırlaşması: araç aynı sürede aynı yere varır (Görev 8).
3. Aracı yayaya sürmek: yaya kaçar; kaçamazsa araç durdurulur, yaya çiğnenmez (Görev 9).
4. Bir doku veya modelin inmemesi: oyun açılır, o parça düz renkle görünür ve yeniden denenir (Görev 7).
5. Bozuk OSM öğesi: atlanır, raporda sayılır, işlem durmaz (Görev 1).

## Dosya Yapısı

| Dosya | Sorumluluk |
|---|---|
| `src/ortak/bicim.ts`, `src/ortak/geo.ts` | veri türleri; izdüşüm ve geometri hesapları |
| `araclar/indir.ts`, `oku.ts`, `binalar.ts`, `yollar.ts`, `parcala.ts`, `isle.ts` | harita aracı |
| `araclar/varlik.ts`, `varliklar.json` | doku ve modelleri indirir, küçültür, dönüştürür |
| `src/app/page.tsx`, `src/bilesen/OyunEkrani.tsx` | sayfa; tuval, göstergeler, düğmeler |
| `src/oyun/oyun.ts` | kurulum, döngü, kapatma |
| `src/oyun/dunya/serit.ts`, `yol.ts`, `bina.ts`, `malzeme.ts` | gerçekçi yol ve bina |
| `src/oyun/isik.ts`, `src/oyun/kalite.ts` | gökyüzü, güneş, efektler; kalite basamakları |
| `src/oyun/fizik/dunya.ts`, `lastik.ts`, `motor.ts`, `arac.ts` | çarpışma ve taşıt fiziği |
| `src/oyun/yaya/insan.ts`, `yuruyus.ts` | insan modeli; rota ve kaçınma |
| `src/oyun/kamera.ts`, `src/oyun/girdi.ts` | takip kamerası; klavye ve dokunma |

---

### Görev 1: Proje, ham veri ve okuma

**Files:** Create: `src/ortak/bicim.ts`, `src/ortak/geo.ts`, `araclar/indir.ts`, `araclar/oku.ts`, `veri/ham/*.json.gz`. Test: `test/geo.test.ts`, `test/oku.test.ts`

**Interfaces — Produces:**
```ts
// geo.ts
type Nokta = [x: number, z: number];
izdusur(enlem: number, boylam: number): Nokta;
alan(p: Nokta[]): number;                 // işaretli, m²
icinde(q: Nokta, p: Nokta[]): boolean;
kendiniKeser(p: Nokta[]): boolean;
sabitRastgele(kimlik: number, tuz?: number): number; // 0 ≤ r < 1
// oku.ts
interface Oge { kimlik: number; etiket: Record<string, string>; dugum: number[]; p: Nokta[]; delik?: Nokta[][] }
interface Ham { binalar: Oge[]; yollar: Oge[]; raylar: Oge[]; alanlar: Oge[]; noktalar: Oge[]; sinirlar: Oge[]; atlanan: Record<string, number> }
oku(klasor: string): Ham;
```

- [ ] Next.js, bağımlılıklar, `npm test` ve `npm run harita` hazırdır. `.gitignore`a `public/harita`, `public/varlik` ekle; eslint `onizleme/`yi atlasın.
- [ ] Ham veriyi `veri/ham/` altına gzip ile koy: 9 parça ve 4 sınır (7786492, 7786493, 7786494, 7786495). `indir.ts` aynı dosyaları `api.openstreetmap.org/api/0.6` adresinden 3 × 3 parça (28.755, 41.011, 28.803, 41.044), en çok 2 eşzamanlı istekle yeniden üretir.
- [ ] Başarısız testler:
```ts
expect(izdusur(41.0265, 28.7805)).toEqual([0, 0]);
expect(izdusur(41.0385, 28.7805)[1]).toBeCloseTo(-1332.6, 0);      // kuzey = −z
expect(sabitRastgele(42)).toBe(sabitRastgele(42));
// oku: elle yazılmış küçük ham dosyalarla
expect(h.atlanan).toEqual({ 'az-nokta': 1, 'kendini-kesen': 1, 'eksik-dugum': 1 });
expect(h.binalar.map(b => b.kimlik)).toEqual([10, 11]);            // iki parçada geçen bina bir kez
expect(h.binalar[1].delik).toHaveLength(1);                       // multipolygon
```
  Gerçek veri testi: `binalar.length + atlanan bina` = 5974 (merkezi kutuda olanlar).
- [ ] Çalıştır, başarısız olduğunu gör; `geo.ts` ve `oku.ts`'yi yaz; `npm test` geçsin. Eksik düğümlü yol, elde olan ardışık düğümlerle tutulur; yalnızca eksik düğümlü bina atlanır.
- [ ] Commit: `harita: proje, ham veri ve okuma`

### Görev 2: Bina yüksekliği, yol genişliği ve kotlar

**Files:** Create: `araclar/binalar.ts`, `araclar/yollar.ts`, `veri/duzeltmeler.json`. Test: `test/binalar.test.ts`, `test/yollar.test.ts`

**Interfaces — Consumes:** `Ham`, `Oge`. **Produces:**
```ts
type BinaTuru = 'konut' | 'cami' | 'sanayi' | 'kamu';
interface Bina { kimlik: number; tur: BinaTuru; p: Nokta[]; delik: Nokta[][]; taban: number; h: number; gercek: boolean; dukkan: boolean }
binaKur(h: Ham, d: Duzeltmeler): Bina[];
interface Yol { kimlik: number; sinif: number; g: number; kot: -1 | 0 | 1; tekYon: boolean; serit: number; ad: string; dugum: number[]; p: Nokta[]; y: number[] }
yolKur(h: Ham, d: Duzeltmeler): Yol[];
interface Duzeltmeler { ustGecit: number[]; silBina: number[]; yolGenislik: Record<string, number> } // ustGecit: tabanı 4,5 m'ye kalkan bina
```

- [ ] Başarısız testler. Yükseklik: `height=14` → 14; `building:levels=5` → 15,8 (kat × 3 + 0,8 çatı payı); 150 m içinde benzer boyda (0,4–2,5 kat alan) en az 3 bilinen kat 4, 5, 9 → 5 kat; bilgisiz konut 4–6 kat ve iki çalıştırmada aynı. Diğer varsayılanlar `harita_isle.py` içindeki `kat()` ile aynıdır.
```ts
expect(genislik({ highway: 'residential' })).toBe(6);
expect(genislik({ highway: 'primary', lanes: '3' })).toBe(9.75);
expect(genislik({ highway: 'service', lanes: '1' })).toBe(3.5);
// köprü ve 200 m düz devamı: uçta 6, 75 m sonra 0
expect(enDik(yollar)).toBeLessThanOrEqual(0.08 + 1e-6);
```
  Kısa yer: 50 m sonra başka köprünün altına giren yol %12'ye çıkar; yine yetmezse kot, açıklık 4,5 m olana dek iner.
- [ ] Gerçek veri testleri: planda kesişen, ortak düğümü olmayan ve kotları farklı her yol çiftinde düşey fark ≥ 4,5 m; hiçbir rampa %12'yi aşmaz; aynı düğümü paylaşan yolların kotu aynıdır; yol ekseninden 5 m aralıkla alınan noktalardan binanın içine düşen **0** (üst geçit binaları ve tüneller hariç).
- [ ] Uygula. Kot yayılımı, köprü ve tünel düğümlerinden yol ağı üzerinde en kısa mesafeyle iner (örnek: `yay()`). Son test için 16 binayı tek tek incele: içinden servis yolu geçen bina `ustGecit`, yolun yanlış genişliği `yolGenislik`, çakışan mükerrer bina `silBina`. Her kararın nedenini dosyada `not` alanına yaz.
- [ ] `npm test` geçsin; commit: `harita: yukseklik, genislik ve kotlar`

### Görev 3: Parçalara bölme ve çıktı

**Files:** Create: `araclar/parcala.ts`, `araclar/isle.ts`. Modify: `src/ortak/bicim.ts`. Test: `test/parcala.test.ts`

**Interfaces — Produces:**
```ts
// bicim.ts — koordinatlar desimetre tam sayı, düz dizi [x,z,x,z…]
interface YolParcasi { s: number; g: number; k: -1|0|1; t: 0|1; n: number; ad?: number; p: number[]; y?: number[]; once?: [number, number]; sonra?: [number, number]; m0: number }
interface Parca { b: BinaKaydi[]; y: YolParcasi[]; d: Kavsak[]; n: NoktaKaydi[] }
interface Temel { surum: number; parcalar: string[]; adlar: string[]; alanlar: AlanKaydi[]; raylar: number[][]; bariyer: [number, number, number][] }
parcaAdi(x: number, z: number): string;   // "3_-2"
parcala(b: Bina[], y: Yol[], h: Ham): { temel: Temel; parcalar: Map<string, Parca> };
```
`bicim.ts` kalan kayıt türlerini de burada tanımlar. Bina, merkezinin parçasına yazılır. Yol, kenarının orta noktasına göre parçalara ayrılır; ek yerinde düğüm iki parçada da bulunur. `once`/`sonra` komşu düğümdür (köşe açısı aynı çıksın diye), `m0` yolun başından uzaklıktır (şerit çizgisi kaymasın diye). Alanlar ve raylar temel dosyadadır. `bariyer` = kutudan çıkan her sürülebilir yolun sınır noktası ve açısı.

- [ ] Başarısız testler: üç parçadan geçen yolun parçaları birleşince özgün noktaları verir; komşu parçaların ek düğümü ve kotu eşittir; `once`/`sonra` doğrudur; `m0` önceki parçanın bitiş uzunluğudur; her bina tam bir parçadadır; iki çalıştırmanın SHA-256 özeti aynıdır; `public/harita` gzip toplamı < 3 MB.
- [ ] Uygula; `npm run harita` raporu bina, gerçek yükseklik, km, atlanan öğe ve en dik rampayı yazar.
- [ ] `npm test` geçsin; commit: `harita: parcalar ve rapor`

### Görev 4: Doku ve model hattı

**Files:** Create: `araclar/varlik.ts`, `varliklar.json`. Test: `test/varlik.test.ts`

**Interfaces — Produces:** `npm run varlik` → `public/varlik/{doku,model,gok}/` ve
```ts
interface Varlik { ad: string; kaynak: string; lisans: 'CC0' | 'MIT' | 'CC-BY'; yazar: string; dosyalar: { yuksek: string[]; dusuk: string[] } }
```

- [ ] Başarısız testler: lisansı veya kaynağı eksik kayıt reddedilir; her dosya vardır; her dokunun renk, kabartma ve birleşik (ışık kapanması, pürüz, metal) haritası bulunur; `dusuk` toplamı ≤ 11 MB, `yuksek` ≤ 24 MB; her insan ≤ 9.000 üçgen ve yürüyüş kaydı içerir.
- [ ] Uygula. Poly Haven API'sinden 2K al, `sharp` ile yüksek 2048, düşük 1024 WebP üret. Dokular: `asphalt_02`, `asphalt_06`, `clean_asphalt`, `concrete_pavers_02`, `interlocking_concrete_pavers`, `painted_plaster_wall`, `grey_plaster_02`, `damaged_plaster`, `clay_roof_tiles_02`, `concrete_wall_004`. Gök: `kloofendal_48d_partly_cloudy_puresky`. Ağaç ve sokak: `island_tree_01`, `street_lamp_01`, `concrete_road_barrier`.
- [ ] İnsanlar: Rocketbox'tan 8 yetişkin ve 2 çocuk, FBX → GLB; yürüme, bekleme ve kaçma hareketleri. Otomobil: Khronos `CarConcept` (CC-BY 4.0, 11,8 MB; en çok 3 MB'a küçültülür). Lisans logoları kapsamaz: Khronos logoları modelden çıkarılır, yapanlar "Emeği geçenler"e yazılır.
- [ ] `npm test` geçsin; commit: `varlik: doku, insan ve arac hatti`

### Görev 5: Gerçekçi yol

**Files:** Create: `src/oyun/dunya/serit.ts`, `yol.ts`, `malzeme.ts`. Test: `test/serit.test.ts`, `test/yol.test.ts`

**Interfaces — Produces:**
```ts
kenar(p: Nokta[], g: number, once?: Nokta, sonra?: Nokta): [sol: Nokta[], sag: Nokta[]];
yolKur(parcalar: Parca[], m: Malzemeler): { gorsel: THREE.Group; carpisma: { kose: Float32Array; sira: Uint32Array } };
yukseklik(x: number, z: number): number; // yol, kaldırım veya zemin kotu
```
- [ ] Başarısız testler: düz yolda kenar g/2 uzakta; parça ek yerinde noktalar birebir aynı; sivri dönüş g/2 × 1,8'i aşmaz; bordür 15 cm, yaya geçidinde 2 cm; bombe %2; görsel ile çarpışma yüzeyi arasındaki fark ≤ 1 cm; kavşakta kaldırım yolun üstüne taşmaz.
- [ ] Uygula. Asfaltta iki doku ve büyük ölçekli leke karışımı tekrarı gizler; yama, çatlak ve rögar yüzeye çıkartma olarak biner; şerit boyası aşınma maskelidir; bordürler sarı siyah boyalı, kılavuz şerit kabartmalıdır. DUR, yaya geçidi ve mavi sokak adı levhaları gerçek ölçülerindedir (0,60 m taban).
- [ ] `npm test` geçsin; commit: `yol: gercekci yuzey ve carpisma`

### Görev 6: Gerçekçi bina

**Files:** Create: `src/oyun/dunya/bina.ts`. Test: `test/bina.test.ts`

**Interfaces — Produces:** `binaKurGorsel(b: Bina[], m: Malzemeler, a: 'yakin' | 'uzak'): THREE.Group; binaCarpisma(b: Bina[]): { kose: Float32Array; sira: Uint32Array }`

- [ ] Başarısız testler: cephe kat ve pencere aralığına tam bölünür (kat 2,9 m, giriş 3,4 m, bölme 2,8–3,8 m); pencere girintisi 12 cm; balkon komşu binaya girmez ve kaldırımın 2,5 m altına inmez; bitişik duvarda pencere yoktur; `uzak` üçgen sayısı `yakin`ın en çok %10'u; örnek bölge ≤ 250 çizim çağrısı ve telefonda ≤ 600 bin üçgen.
- [ ] Uygula. Tekrarlanan parçalar (pencere, korkuluk, klima, çanak, saksı, çamaşır, tente) örneklemeyle çizilir. Camın arkasında derinlik yanılsamalı oda ve perde vardır. Sıva rengi bina başına değişir; dipte ve denizlik altında kir artar. Dükkân adları spec'teki gibi geneldir.
- [ ] `npm test` geçsin; commit: `bina: gercekci cephe`

### Görev 7: Next.js ekranı, ışık ve kalite

**Files:** Create: `src/bilesen/OyunEkrani.tsx`, `src/oyun/oyun.ts`, `isik.ts`, `kalite.ts`, `playwright.config.ts`. Modify: `src/app/page.tsx`. Test: `test/kalite.test.ts`, `e2e/ekran.spec.ts`

**Interfaces — Produces:**
```ts
oyunBaslat(tuval: HTMLCanvasElement, bildir: (d: Durum) => void): Promise<{ kapat(): void }>;
interface Durum { yukleme: number; hiz: number; sokak: string; hata?: string }
type Basamak = 'yuksek' | 'orta' | 'dusuk';
```
Yüksek: 3 kademeli 2048 gölge, N8AO, SMAA, hafif ışıma. Orta (telefon başlangıcı): 1 kademeli 1024 gölge, köşe karartması geometride, SMAA. Düşük: orta + piksel oranı 1. Ton: AgX.

- [ ] Başarısız testler: 2 saniye 33 ms'den yavaş kare bir basamak indirir, 10 saniye 14 ms'den hızlı kare çıkarır, arka plandan dönen uzun kare sayılmaz. Tarayıcıda (1280 × 800 ve 844 × 390): sayfa hatasız açılır; OSM bağlantısı görünür; dış istek yok; indirme sınırları tutulur; bir doku 503 verirse oyun açılır ve doku sonradan gelir; harita gelmezse "Harita açılamadı. Bağlantını kontrol edip sayfayı yenile." yazar; bileşen iki kez açılıp kapanınca tek tuval döngüsü kalır.
- [ ] Uygula. `OyunEkrani` yalnızca istemcide yüklenir. Dikey telefonda "Telefonu yan çevir" yazar.
- [ ] `npm test && npm run e2e && npm run build` geçsin; commit: `ekran: isik, efekt ve kalite`

### Görev 8: Otomobil fiziği ve sürüş

**Files:** Create: `src/oyun/fizik/dunya.ts`, `lastik.ts`, `motor.ts`, `arac.ts`, `src/oyun/kamera.ts`, `girdi.ts`. Test: `test/lastik.test.ts`, `test/arac.test.ts`

**Interfaces — Produces:**
```ts
interface TasitAyari { kutle: number; agirlikMerkezi: [number, number, number]; tekerler: TekerAyari[]; tork: [devir: number, nm: number][]; vitesler: number[]; sonOran: number; fren: number; havaDirenci: number; maksAci: number; tutunma: number }
interface Girdi { gaz: number; fren: number; direksiyon: number; elFreni: boolean } // 0..1, direksiyon −1..1
lastikKuvveti(yuk: number, kaymaAcisi: number, kaymaOrani: number, tutunma: number): [boyuna: number, yanal: number];
class Arac { constructor(d: FizikDunya, a: TasitAyari, konum: THREE.Vector3, yon: number); adim(g: Girdi, dt: number): void; get hizKmh(): number }
```
Gövde Rapier katı cismidir; her tekerde ışın, yay ve sönümleyici, sadeleştirilmiş Pacejka lastik eğrisi ve sürtünme çemberi vardır. Rapier'in hazır araç denetleyicisi kullanılmaz: lastik kaymasını göstermez. Otomobil: 1.350 kg, 160 Nm, 5 ileri otomatik vites, önden çekiş, tutunma 0,95.

- [ ] Başarısız testler (görüntüsüz fizik):
```ts
expect(sifirdanYuze).toBeGreaterThan(10); expect(sifirdanYuze).toBeLessThan(14);   // saniye
expect(yuzdenDurma).toBeGreaterThan(38); expect(yuzdenDurma).toBeLessThan(50);     // metre
expect(sonHiz).toBeGreaterThan(165); expect(sonHiz).toBeLessThan(195);             // km/s
expect(enBuyukYanalIvme).toBeCloseTo(0.88, 1);                                     // g
```
  Düz yolda 100 km/s'te 200 m'de yana kayma < 0,5 m; frende ön yük artar, virajda dış yük artar; toplam teker yükü ağırlığa eşit (±%2); %8 yokuşta el freniyle 10 s'de < 2 cm kayar; 60 km/s'te ani dönüşte devrilmez; 30, 60 ve 144 kare/s'te 10 saniyelik aynı girdi aynı konuma varır (< 10 cm); 50 km/s'te 15 cm bordüre ve duvara çarpınca konum sonlu, araç dünyanın içinde, en çok 1 m havalanır.
- [ ] Uygula. Direksiyon hıza göre yavaşlar ve kendine döner. Kamera arkadan yumuşak takip eder, hızla açısı genişler, duvarın içine girmez. Klavye: WASD/oklar, boşluk, C, R. Telefon: solda direksiyon, sağda gaz ve fren. Tekerler dönüş hızı ve süspansiyonla birebir hareket eder.
- [ ] `npm test` geçsin; commit: `arac: fizik ve surus`

### Görev 9: Yürüyen yayalar

**Files:** Create: `src/oyun/yaya/insan.ts`, `yuruyus.ts`. Test: `test/yuruyus.test.ts`

**Interfaces — Consumes:** `yukseklik`, `Arac`. **Produces:**
```ts
class Yayalar { constructor(parcalar: Parca[], modeller: InsanModeli[], sayi: number); adim(dt: number, araclar: AracDurumu[]): void }
interface AracDurumu { x: number; z: number; hiz: [number, number] }
```
- [ ] Başarısız testler: hız 1,1–1,5 m/s, yaşlı 0,8–1,0; adım uzunluğu hıza bağlı, basan ayak < 3 cm kayar; yayalar birbirine 0,5 m'den fazla yaklaşmaz; yola yalnızca geçitten iner; 2 saniye içinde çarpacak araçtan kaldırıma kaçar; 200 km/s'te üstüne gelen araç yaya konumundan geçemez, durur; ayak yüksekliği zeminden < 2 cm sapar.
- [ ] Uygula. Sayı: yüksek 24, orta 14, düşük 8. Kasket, eşarp ve pardösü kemiklere bağlı ek parçalardır; insanlar aynı anda aynı adımı atmaz.
- [ ] `npm test` geçsin; commit: `yaya: yuruyen insanlar`

### Görev 10: Kalite kapısı ve telefon denemesi

**Files:** Create: `e2e/kontrol.spec.ts`, `docs/asama-1-deneme.md`

- [ ] Ekran görüntüleri: sürücü arkası, kaldırım hizası, cephe yakını, yol yakını, yaya yakını, geniş görünüm; bilgisayar ve telefon basamağında. Her birine gözle bakılır; tekrar eden doku, titreme, havada duran nesne, plastik görünüm düzeltilir. Yakalanabilen kusur için önce test yazılır.
- [ ] `npm run build` çıktısını yeni bir özel sayfada yayınla.
- [ ] Kullanıcının denemesi: (a) yol, bina ve insanlar gerçekçi mi; (b) sürüş ağırlığı, fren ve viraj doğal mı; (c) `?debug` ile kare hızı ≥ 30 mu; (d) telefon kontrolleri rahat mı; (e) cadde tanınıyor mu.
- [ ] Geri bildirimle malzeme, ışık, `TasitAyari`, kalite ve yaya değerleri değişir; her değişiklikten sonra `npm test`. Kullanıcı kaliteyi onaylamadan Aşama 2'ye geçilmez. Commit: `asama 1: kalite onayi`

## Kapsam dışı

Bütün şehir ve parça yükleme (Aşama 2), diğer taşıtlar, inip binme ve ses (Aşama 3), esnaf ve hayvanlar (Aşama 4), trafik, gece ve küçük harita (Aşama 5), yokuşlar (Aşama 6).
