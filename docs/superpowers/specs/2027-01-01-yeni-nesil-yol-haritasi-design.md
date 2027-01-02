# Yeni nesil yol haritası

Durum: **onay bekliyor.** Oyunun koduna dokunulmadı. Bu belge, çalışan oyunu bozmadan yenilemenin sırasını, mimarisini ve örnek kodunu verir.

Örnek kod: [`docs/ornek/kar-izi.ts`](../../ornek/kar-izi.ts), [`docs/ornek/surucu-ik.ts`](../../ornek/surucu-ik.ts). İkisi de çalışan oyunun içine geçici olarak takılıp denendi:

![Üstte kar izi kapalı ve açık, altta direksiyonu tutan sürücü](../../yol-haritasi.webp)

## 0. Başlangıç noktası

Motor: TypeScript, Three.js 0.180 (WebGL2), Rapier 0.21 (120 Hz), postprocessing + n8ao. Yaklaşık 36 300 satır.

### İstenenlerin ne kadarı zaten var

| İstenen | Durum | Yeri | Eksik olan |
| --- | --- | --- | --- |
| PBR doku setleri | var | `dunya/malzeme.ts` (≈35 ortak malzeme) | sıkıştırılmış doku, çatlak ve yama çeşidi |
| Parallax Interior Mapping | var | `malzeme.ts` `oda()`, vitrin atlası | – |
| Dünya eksenine göre kar birikimi | var | `goruntu/yansima/islak.ts` `karOrtu()` | iz, ezilme, kalınlık |
| Kinematik süspansiyon | var | `fizik/arac.ts` (teker başına 3 ışın, yay, amortisör, viraj demiri) | hasardan etkilenmiyor |
| Gövde ezilmesi | var, yalnız görüntü | `arac/hasar.ts` (araç başına en çok 6 göçük) | sürüşe etkisi, kopan parça |
| Aktif bez bebek (ragdoll) | var | `yaya/dusus.ts` | – |
| Yaya davranışı | var | `yaya/niyet.ts`, `dunya/yasam.ts` | eğime ve basamağa basan ayak |
| Instancing, LOD, uzak siluet | var | `arac/tasit.ts`, `dunya/katman.ts`, `silusya.ts` | parça eleme, örtme elemesi |
| Direksiyon, vites, pedal IK | yok | sürücü, gövdeye kaynaşmış hareketsiz parça | tamamı |
| Kokpit kamerası | yok | `kamera.ts` (yakın, uzak, kaput) | tamamı |
| Kasis | yok | – | tamamı |
| Spline yol | kısmen | `trafik/serit.ts` `Hat` (yay uzunluğuna göre şerit) | yol yüzeyi çokgen |

### Ölçülen yük

Yüksek kalite, yerel derleme. Sınır: en ağır karede 700 çizim, 4 milyon üçgen.

| Yer | Çizim | Üçgen | Dağılım (çizim) |
| --- | --- | --- | --- |
| 1. Karadut ortası, yaz | 510 | 2,40 M | ana 395, gölge 89, son işlem 26 |
| Halkalı Meydan, kış akşamı | 455 | 2,53 M | ana 291, gölge 137, son işlem 27 |

- Dokular ekran kartında sıkıştırılmamış, yaklaşık **541 MB** (204 doku).
- 1. Karadut'ta zemin ve duvar ağları 145 çizim. Tabelalar 48 çizim, ama yalnız 6 bin üçgen.
- **Çizilip ekrana tek piksel yazmayanlar:** 1. Karadut'ta opak çizimlerin %70–77'si, üçgenlerin %52–59'u. Kent Hastanesi'nde %82 ve %80.

Son ölçüm donanım örtme sorgusuyla (`ANY_SAMPLES_PASSED`), 640×360'ta ve her yerde bir iki bakış yönünde yapıldı. Hem kadraj dışını hem arkada kalanı sayar. Bu oran üst sınırdır, kazancın kendisi değildir.

**Ölçülmeyen:** gerçek ekran kartında kare hızı. Bu ortamda ekran kartı yok. Aşağıdaki kazançlar çizim ve bellek cinsindendir, kare/sn sözü değildir.

### Tarayıcıda olmayacaklar

| İstenen | Neden | Yerine |
| --- | --- | --- |
| Lumen / donanım RTGI | WebGL2'de yok | Karo başına önceden hesaplanmış ışık probları (3. dereceye kadar küresel harmonik) + var olan n8ao |
| Donanım tessellation | WebGL2'de hull/domain aşaması yok | Haritadan türeyen normal. Yakında ayrı, yoğun kar kabuğu |
| Motion Matching | Saatlerce hareket yakalama verisi ister; elde 20 kadar klip var | Ataletli geçiş + ayak IK |
| C++ / C# | Oyun tarayıcıda çalışıyor, çalışma dili TypeScript | Kod TypeScript. IK yalnız vektör ve kuaterniyon kullanır, başka dile bire bir taşınır |
| WebGPU'ya geçiş | ≈18 gölgelendirici kancası TSL ile, son işlem katı baştan yazılır | Ayrı karar. Bu yol haritası ona bağlı değil |

## 1. Restorasyon ve geçiş stratejisi

### Dört kural

1. **Yeni, eskinin yanında doğar.** Her sistem bir anahtarın arkasına girer (`?yeni=kar-izi,ik`). Anahtar kapalıyken çizilen kare eskisiyle aynı kalır. Anahtar, sistem canlıda bir sürüm sorunsuz geçince kaldırılır.
2. **Arayüz sabit, üretici değişir.** Karo biçimi (`public/harita/<x>_<z>.json`), `Arac` ve `Insan` arayüzleri korunur. Yeni alanlar isteğe bağlıdır, eski dosya da okunur.
3. **Gölge çalıştırma.** Dönüştürücü bir süre hem eski hem yeni çıktıyı üretir, sınama ikisini sayıyla karşılaştırır.
4. **Her adım tek başına geri alınır.** Bir adım, bir dal, bir birleştirme isteği.

### Varlık geçiş tablosu

| Varlık | Bugün | Hedef | Dönüştürücü | Kabul sınaması |
| --- | --- | --- | --- | --- |
| Dokular | webp, açılınca RGBA8 | KTX2: renk ve ORM için ETC1S, kabartma için UASTC; webp yedek | `araclar/varlik/` yeni adım, sürüm kilitli `toktx` | Aynı sahne resminde ortalama ΔE < 2; bellek ≤ 180 MB; ilk yük ≤ 30 MB |
| Malzemeler | `ekle()` ile 35 ortak malzeme | Aynı malzeme + katman kancaları (iz, yama, kir) | elle, `islakEkle` deseniyle | Kanca kapalıyken aynı program anahtarı, aynı resim |
| Yol yüzeyi | clipper çokgeni | Orta çizgi eğrisi + kesit → aynı karo biçimi | `araclar/yollar.ts` | Alan farkı < %1; şerit kayması ≤ 5 cm; eğim kırığı eskisinden büyük değil |
| Araçlar | Tek gövde, paletli malzeme | Aynı gövde + ayrı direksiyon, kapı, kaput, tampon + `kokpit` noktaları | `araclar/tasit/*.py` | Parçalar yerindeyken siluet farkı ≤ 1 piksel; üçgen artışı ≤ %3 |
| İnsanlar | Rocketbox, 20 kadar klip | Aynı iskelet + ayak ve el IK | yok, çalışma anında | Düz zeminde kemik farkı 0 |
| Cepheler | u değerine gizlenmiş kaplama ve yaşlanma kodu | Aynı + öncelikli hatta çıkartma (decal) katmanı | `araclar/` yer verisi | Çizim artışı karo başına ≤ 2 |

### Yolun eğriye geçişi

`Hat` zaten yay uzunluğuyla örneklenen bir çizgi. Eksik olan, yüzeyin ondan üretilmesi.

1. OSM orta çizgisinden eğri kurulur: düz + klotoid + yay. Yükseklik ayrı bir kübik eğridir, kaynağı bugünkü yükseklik verisi.
2. Her `s` için kesit verilir: şerit genişliği, dever, bordür, kaldırım, **kaplama yaşı**, **yama listesi**, **kasis**.
3. Kavşaklar çokgen kalır. Eğri yalnız kavşak ağzına kadar yüzey üretir. Son düzeltilen dik kavşak köşeleri böylece korunur.
4. Yama, rögar, çatlak ve silinmiş çizgi, yolun `(s, yanal)` koordinatında çıkartma olur; var olan `yama` malzeme grubuna katılır, yeni çizim eklemez.
5. Kasis, yükseklik eğrisine eklenen 5 cm'lik bir profildir. Süspansiyon ışınları onu kendiliğinden hisseder, ayrı fizik kodu gerekmez. Yer verisi zayıf: elimizdeki OSM dosyasında yalnız birkaç `traffic_calming=table` (yükseltilmiş geçit) kaydı var, kasis kaydı yok. Kayıtlılar doğrudan girer, ötekilerin yerini sen söylersen eklenir; gerçekmiş gibi uydurulmaz.

Parke taş sokaklar aynı yoldan geçer: kesitteki kaplama türü `parke` olur, tutuş sınıfı 0 zaten onu karşılar.

## 2. Sistemler arası etkileşim

### Karar: her şey olay değil

Bugün sistemler ortak `Baglam` durumunu okuyor, olay yolu yok. İki tür bilgi birbirinden ayrılır:

- **Sürekli değer** (ıslaklık, kar, tutuş, süspansiyon yükü, direksiyon açısı): 120 Hz adımda doğrudan okunur. Bunları olaya çevirmek saniyede binlerce nesne üretir, sıra hatası doğurur ve hiçbir şey kazandırmaz.
- **Ani olay** (çarpma, vites değişimi, zemin değişimi, parça kopması, kasise giriş): türü belli bir olay yolundan geçer.

```mermaid
flowchart LR
  H[Hava: kar, yağmur, buz] -- sürekli --> Z[Zemin: tutuş, direnç]
  K[KarIzi: ezilme] -- sürekli --> Z
  Z -- teker başına --> S[Lastik ve süspansiyon]
  S -- teker izi --> K
  S -- teker yükü --> G[Gövde hareketi]
  G -- olay: carpma --> D[Hasar]
  D -- teker bozukluğu --> S
  D -- olay: parcaKoptu --> P[Savrulan parça]
  G -- ivme --> I[Sürücü IK]
  S -- direksiyon, pedal, vites --> I
  G -- olay: carpma --> I
```

Döngü (süspansiyon → hasar → süspansiyon) bir adım gecikmeyle kapanır: hasar bu adımda yazar, teker sonraki adımda okur. Sonuç kare hızından bağımsız kalır.

### Olay yolu

```ts
// src/oyun/sistem/olaylar.ts
export interface OlayTuru {
  carpma: { arac: Arac; p: Vector3; itme: Vector3; guc: number };
  vitesDegisti: { arac: Arac; once: number; yeni: number; sure: number };
  zeminDegisti: { arac: Arac; teker: number; sinif: ZeminSinifi };
  tekerDarbesi: { arac: Arac; teker: number; yuk: number };
  parcaKoptu: { arac: Arac; parca: Parca; hiz: Vector3 };
}
export class Olaylar {
  private kuyruk: [keyof OlayTuru, unknown][] = [];
  private dinleyen = new Map<keyof OlayTuru, Set<(v: never) => void>>();
  dinle<K extends keyof OlayTuru>(ad: K, f: (v: OlayTuru[K]) => void) {
    const l = this.dinleyen.get(ad) ?? new Set();
    this.dinleyen.set(ad, l.add(f as (v: never) => void));
    return () => void l.delete(f as (v: never) => void);
  }
  /** Fizik adımında yalnız yazılır; dinleyiciler o sırada çalışmaz. */
  yay<K extends keyof OlayTuru>(ad: K, v: OlayTuru[K]) {
    this.kuyruk.push([ad, v]);
  }
  /** Fizik adımları bitince, karede bir kez. Dağıtırken doğan olay sonraki kareye kalır. */
  dagit() {
    const l = this.kuyruk;
    this.kuyruk = [];
    for (const [ad, v] of l) this.dinleyen.get(ad)?.forEach((f) => f(v as never));
  }
}
```

`oyun.ts` sırası: fizik adımları → **`olaylar.dagit()`** → sokak → rehber → etki → görünüm → ses → çizim. `EtkiSistemi` bugünkü `Darbe` toplamasını (0,06 sn sakinleşme) korur, sonucu `carpma` olarak yayar. Bugün `b.carpma` değerini yoklayan ses ve oyun kolu bu olaya bağlanır, yoklama kalkar.

### Hava → tutuş

Bugün `zeminTutusu(sinif, islak, kar, buz)` bütün tekerlere aynı karı verir. Yeni parametre: o tekerin altındaki ezilme `e` (0–1).

- Kar etkisi `kar·(1 − 0,6e)`: tekerin oturduğu izde ıslak asfalta yaklaşır.
- Yuvarlanma direnci `0,014·kar·(1 − 0,8e)`: izden çıkınca araç ağırlaşır.
- Gece dondurunca ezilmiş iz buza döner: `buz' = max(buz, e·donma)`. Aynı iz gündüz yardımcı, gece tuzak olur.

Böylece bir teker izde, öteki karda kalınca sağ sol tutuş farkı doğar; var olan ABS ve ESC bunu kendiliğinden karşılar.

**Tuzak:** `zemin.ts` içindeki `HAVUZ` sınıf başına tek nesne tutuyor. Teker başına ayrı değer gelince aynı sınıftaki iki teker birbirinin değerini ezer. Havuz teker başına ayrılacak. Önce bunun sınaması yazılır: bir teker izde, biri karda, iki ayrı tutuş.

### Darbe → süspansiyon ve sürüş

`Hasar.ekle` göçüğü yazarken en yakın tekerin bozukluğunu da artırır:

```ts
interface TekerBozuklugu {
  /** rad, en çok 0,06 */ toe: number;
  /** rad, en çok 0,08 */ kamber: number;
  /** yay çarpanı, 1 → 0,7 */ yay: number;
  /** amortisör çarpanı, 1 → 0,4 */ sonum: number;
}
```

- `arac.ts` içinde `t.yay`, `t.sikisma`, `t.acilma` ve teker açısı bu değerlerle çarpılır. Fizik kitaplığı ve çözüm değişmez.
- Oyuncunun hissettiği: araç bir yana çeker, direksiyon düz gitmek için hafif kırık durur, kasiste gövde uzun salınır.
- Sınır: bozuk araç her zaman sürülebilir kalır. R (yola dön) tamir eder.
- Kopan parçalar: tampon, kaput, ayna, kapı. `aDurum` içine bir bit maskesi girer, gölgelendirici o parçanın köşelerini çökertir. Aynı anda `savrulan.ts` içinde bağımsız bir gövde doğar. En çok 6 parça, 20 sn sonra silinir.

### Gövde → sürücü

- Gövdenin yerel ivmesi 2 Hz'lik sönümlü bir yaydan geçer, omurga ve başa en çok 6° ve 4° yatma verir. Eller direksiyonda kaldığı için kollar farkı kendiliğinden alır.
- `tekerDarbesi` (kasis, çukur): kalçaya en çok 3 cm düşey hareket.
- `carpma`: güç eşiği aşınca 0,4 sn boyunca baş öne gider, eller simitte kalır.
- `vitesDegisti`: sağ el vites koluna gider, sol ayak debriyaja basar. Otomatik araçta ikisi de olmaz.

## 3. Kritik sistemlerin kodu

### 3a. Modüler kar ezilmesi

Kar birikimi zaten `islakEkle` ile her standart malzemeye giriyor. Ek, aynı gövdeye üç küçük satır takar; asfalt, kaldırım ve çim malzemelerinin hiçbiri yeniden yazılmaz.

**Harita.** 48 m'lik pencere, 1024² piksel, iki kanallı (RG8, 2 MB), 4,7 cm çözünürlük. R ezilme, G kenara itilen kar. Doku kenarı başa sarılır: araç ilerleyince içerik kopyalanmaz, yalnız yeni giren şerit temizlenir.

**Damga.** Her teker ve ayak, önceki yerinden şimdiki yerine bir kapsül basar. `MaxEquation` ile karışır, yani üst üste geçiş toplanmaz, en derini kalır. Kaç teker olursa olsun **karede 1 çizim**.

**Kapanma.** Kar yağarken iz `ReverseSubtract` ile dolar. 8 bitte en küçük adım 1/255 olduğu için kesir CPU'da biriktirilir.

**Fizik kopyası.** Ekran kartından okumak fizik adımını bekletir. Aynı damgalar 25 cm'lik bir CPU ızgarasına da yazılır, `KarIzi.oku(x, z)` oradan okur.

**Gölgelendirici:**

```glsl
uniform sampler2D karIzi; uniform vec4 karIziHal; // merkez xy, pencere m, 1 texel
vec4 karIziOku(vec2 p) {
  if (karIziHal.z <= 0.0) return vec4(0.0);
  vec2 k = abs(p - karIziHal.xy) / karIziHal.z;
  float s = 1.0 - smoothstep(0.36, 0.46, max(k.x, k.y)); // pencere kenarında söner
  if (s <= 0.0) return vec4(0.0);
  vec2 u = p / karIziHal.z; // RepeatWrapping: dünya koordinatı doğrudan uv
  vec2 a = textureLod(karIzi, u, 0.0).rg;
  vec2 b = textureLod(karIzi, u + vec2(karIziHal.w, 0.0), 0.0).rg;
  vec2 c = textureLod(karIzi, u + vec2(0.0, karIziHal.w), 0.0).rg;
  const vec2 Y = vec2(-1.0, 0.45); // ezilen çukur, itilen sırt
  return vec4(a, dot(b - a, Y), dot(c - a, Y)) * s;
}
// islak.ts içindeki kar bloğunda:
vec4 kz = karIziOku(kw.xz);
kc *= 1.0 - 0.72 * kz.x;                                            // örtü incelir
kr *= mix(vec3(1.0), vec3(0.50, 0.52, 0.56), kz.x);                 // kirli, sulu kar
normal = normalize(normal - (viewMatrix * vec4(kz.z, 0.0, kz.w, 0.0)).xyz * 0.6 * ku);
```

**Takma** (`docs/ornek/kar-izi.ts` `karIziEkle`): metin bulunamazsa hata verir, sessizce bozulmaz. Yalnız yatay malzemelere takılır; duvar ve araçların programı değişmez.

**Trafik izleri.** Pencereye giren şeritlere, `Hat` çizgileri boyunca hafif (0,62) iz önceden basılır. Böylece karlı yol, oyuncu gelmeden önce de kullanılmış görünür.

**Denemede görülen:** 13 malzemeye takıldı, hata yok, sahnedeki çizim sayısı değişmedi, programdaki en yüksek doku örnekleyici sayısı 11 (WebGL2'nin güvence verdiği alt sınır 16). Tekerin altında okunan ezilme 1, 6 m yanında 0.

**Kararsız kalan:** bugünkü kar asfaltta yer yer tutuyor (`KAR_PAYI` 0,50). İzin belirgin görünmesi için denemede 0,86 kullanıldı. Yoğun karda 0,86'ya çıkan, hafif karda 0,50'de kalan bir geçiş öneriyorum.

**İkinci adım, kalınlık.** Aracın çevresinde 24 m'lik, 10 cm gözlü ayrı bir kar kabuğu (≈115 bin üçgen) köşe gölgelendiricisinde aynı haritayı okur ve 8 cm'ye kadar yükselir. Köprü altı ve basamak çevresinde kesilmesi gerekir. Birinci adım canlıda beğenilirse yapılır.

### 3b. Direksiyon, vites ve pedal IK

**Bağlantı noktaları.** Her araç için `tasit.json` dosyasına `kokpit` alanı yazılır. Değerleri Blender betikleri zaten biliyor (`ortak_ic`, `klasik.py`, `surucu()`), yalnız dışa vermiyorlar.

```ts
interface Kokpit {
  kalca: [number, number, number];
  direksiyon: { yer: [number, number, number]; egim: number; r: number; oran: number };
  vites: [number, number, number];
  pedal: { gaz; fren; debriyaj? }; // debriyajı olmayan araç otomatiktir
}
```

**Çözücü.** İki kemikli analitik IK: kosinüs teoremi dirsek yerini verir, kutup noktası dirseğin yönünü belirler. Yineleme yok.

```ts
const c = (a * a + d * d - b * b) / (2 * a * d); // a: üst kol, b: ön kol, d: hedefe uzaklık
dirsek = A + D * (a * c) + P * (a * sqrt(max(0, 1 - c * c))); // D: hedef yönü, P: kutup yönü
```

**Davranış** (`docs/ornek/surucu-ik.ts` `SurucuIk`):

- Simit, teker açısının 5 katı döner, hızı 8 rad/sn ile sınırlı. Gerçek oran 14:1'e yakın; oyunda teker klavyeyle çok hızlı döndüğü için el yetişemez, oran bilerek düşük.
- El simitle birlikte 60° döner, sonra bırakıp yeniden kavrar. İki el aynı anda bırakmaz. Simit düzelince eller yerine döner.
- Avuç simidin merkezine bakar, parmaklar kapanır.
- Sağ ayak gaz ile fren arasında geçer, pedal basıldıkça iner. Sol ayak debriyajda.
- Vites: sağ el 0,55 sn'de kola gidip döner.

**Bugünkü sürücünün değişimi.** Yalnız oyuncunun aracında: `surucu: false` ile kaynaşmış sürücü gizlenir, yerine `b.kisi` oturtulur. Trafikteki araçlar eskisi gibi kalır, maliyetleri artmaz.

**Denemede görülen:** 4000 rastgele duruşta en büyük hedef hatası 10⁻¹⁴ m, ters dönen dirsek 0, erişilemeyen hedefte sayı bozulmuyor. Tam sürücü karede 0,13–0,23 ms. 1964 DeVille'de düz giderken iki el simitte.

**Denemede eksik kalan:** Keskin dönüşte sol el simitten ayrılıp bacağın yanına iniyor (sağ alttaki resim); el için izinli açı aralığı ve simide uzaklık sınaması gerekiyor. Parmaklar bazı açılarda simide tam değmiyor. Simit modelde gövdeye kaynaşık, dönmüyor; ayrı parça olmalı. DeVille otomatik olduğu için vites ve debriyaj denemesi yalnız yerleri sınadı. Ayakların pedala oturuşu sayıyla ve resimle doğrulanmadı.

**Kokpit kamerası** bu adımın parçası: C tuşundaki sıraya dördüncü görünüm. IK'nın asıl görüleceği yer orası.

**Ayak IK (yayalar)** aynı `ikiKemik` ile: ayak altındaki yükseklik `cevre.yukseklik` ile okunur, kalça alçak ayağa göre iner, ayak tabanı eğime döner. Yalnız 25 m içindeki yayalarda.

## 4. Optimizasyon

Sıra kazanç/risk oranına göre. Her adımın başında ve sonunda aynı ölçüm çalışır (beş durak, `olcum.ts`).

| # | Adım | Nasıl | Hedef |
| --- | --- | --- | --- |
| 1 | **Ölçüm** | Oyundaki “Hız ölçümü yap” ile gerçek bilgisayardan başlangıç değeri. `EXT_disjoint_timer_query_webgl2` ile geçiş başına ekran kartı süresi eklenir | Darboğaz CPU mu GPU mu, sayıyla belli |
| 2 | **Draw Call: tabelalar** | `levha-*` ağları tek atlas + tek `BatchedMesh` | 48 → ≤ 6 çizim |
| 3 | **Draw Call: zemin** | Aynı malzemeli zemin ve duvar parçaları karo başına tek ağda birleşir, işçide | 145 → ≤ 60 |
| 4 | **GPU Instancing + eleme** | `frustumCulled = false` olan büyük kümeler (ot, araç, direk) 32 m'lik öbeklere bölünür, öbek kutusuyla elenir. Otlar tek çizimde 230 bin üçgen | Kadraj dışı üçgen ≤ %10 |
| 5 | **Occlusion Culling** | Aşağıda | Opak üçgen −%30 ve üstü |
| 6 | **Gölge** | Durağan dünya ayrı gölge haritasında saklanır, güneş belirgin kayınca yenilenir; yalnız araç ve insan her karede çizilir | Gölge üçgeni yarıya |
| 7 | **Texture Streaming** | KTX2, sonra uzaklığa göre düşük basamakla başlama | 541 → ≤ 180 MB |
| 8 | **HLOD** | Yakın/uzak/siluet zaten var. Uzak karoda ağaç, direk ve tabela tek ağda birleşir, cephe atlası 1 dokuya iner | Uzak karo ≤ 4 çizim |

### Occlusion Culling: hangi yol

| Yol | Artı | Eksi |
| --- | --- | --- |
| **Önceden hesaplanmış görünürlük (öneri)** | Çalışma anında neredeyse bedava; sıkışık, bitişik nizam sokakta çok etkili | Derleme süresi uzar; kamera yükselince geçersiz |
| Donanım sorgusu | Veri gerekmez | Sonuç 1–3 kare geç gelir, hızlı dönüşte parçalar geç belirir |
| CPU'da küçük derinlik tamponu | Hareketli araçları da kapatır | Her karede CPU süresi; fizik zaten 3–6 ms alıyor |

Öneri: sokaklar 20 m'lik gözlere bölünür. Derlemede her gözden çevredeki öbeklere ışın atılır, yalnız bina gövdeleri kapatıcı sayılır. Sonuç göz başına bir bit dizisidir, karo dosyasına eklenir. Kamera yerden 6 m'den yüksekse ya da fotoğraf kipindeyse eleme kapanır. Yanlış gizlemeye karşı her göz komşularıyla birleştirilir. Sınama: rastgele 200 noktada elemeli ve elemesiz resim aynı olmalı.

### Kalabalık ve trafik

- Uzak yayalar (40 m üstü) iskelet yerine pişmiş hareket dokusuyla örneklenir; kişi başına çizim ve kemik hesabı kalkar.
- Trafik sayısı sınırı artmadan önce 4. ve 6. adım bitmiş olmalı: araç gölgesi tek başına 144 bin üçgen.

## Uygulama sırası

Yukarıdaki dört başlık konuya göre. İşin yapılışı aşağıdaki dört pakettir; her biri ayrı dal, ayrı birleştirme isteği, tam sınama ve rapor ile biter.

| Paket | İçerik | Oyuncu ne görür |
| --- | --- | --- |
| **A. Yer açma** | Bölüm 4, 1–6 | Görüntü aynı, yük azalır |
| **B. Kar ve darbe** | Kar izi, teker başına tutuş, olay yolu, hasarın sürüşe etkisi, kopan parçalar | Karda iz, kayma, çeken direksiyon |
| **C. Sürücü** | `kokpit` noktaları, dönen simit, IK, kokpit kamerası, yaya ayak IK | İçeriden sürüş |
| **D. Yol ve dokular** | Eğri yol, yama, kasis, parke, KTX2, ışık probları | Yaşanmış yollar, daha doğru ışık |

**Öneri: A → B → C → D.** B, C ve D yükü artırır. 1. Karadut'ta 700'lük sınırın 510'u dolu; önce yer açılmazsa sonraki her paket kaliteden keser.

Değerlendirilen öteki sıralar:

- *Önce B:* en çabuk görünen sonuç, denemesi hazır. Kar izinin kendisi 1 çizim, bu yüzden A'yı beklemeden de yapılabilir. Kopan parçalar A'dan sonraya kalır.
- *Önce D:* en büyük görsel değişim, ama en riskli geçiş (yol yüzeyi). Ölçüm ve eleme yokken yapılırsa bozulmanın kaynağı ayırt edilemez.

## Riskler

- **Gölgelendirici metnine takılma:** Three.js sürümü değişince kancalar bulunamayabilir. Karşılığı: bulunamayan metinde hata ve sürüm kilidi.
- **Görünürlük verisi** yanlışsa bina kaybolur. Karşılığı: 200 noktalı resim sınaması ve `?orten=0` anahtarı.
- **KTX2** düz renkli cephelerde blok izi bırakabilir. Karşılığı: kabartmada UASTC, yazılı atlaslar (tabela, vitrin) sıkıştırılmadan kalır.
- **Araç yeniden üretimi** modelleri değiştirebilir. Karşılığı: siluet sınaması; yalnız DeVille ile başlanır.
