# Yaşayan Halkalı, Faz 1: Zemin — Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (Native). Adımlar `- [ ]` ile izlenir.

**Goal:** Oyunun dayandığı bilgiyi sağlamlaştırmak: binaların türü doğru olsun, dükkânların türü gerçek veriden gelsin, her bilginin kaynağı belli olsun, gerçek ekran kartındaki hız ölçülebilsin.

**Architecture:** Yeni veri çevrimdışı indirilir ve `veri/` altında saklanır. Harita aracı (`araclar/`) OSM, açık işletme verisi ve gözlemi tek yer listesinde birleştirip binalara bağlar. Oyun tarafında iki değişiklik var: bir binada birden çok bilinen dükkân türü ve ayarlarda hız ölçümü.

**Tech Stack:** TypeScript, Three.js, vitest, Playwright, sharp; veri indirmek için Python ve pyarrow. Hepsi bugün kullanılıyor.

**Spec:** `docs/superpowers/specs/2027-01-01-yasayan-halkali-design.md` (A, E, F, L, O bölümleri ve verilen kararlar).

## Ölçülen başlangıç ve beklenen kazanç

| Konu | Bugün | Faz 1 sonu |
| --- | --- | --- |
| Türü gerçek veriden gelen dükkânlı bina | 169 | yaklaşık 519 (ön ölçüm) |
| Karadut çevresinde dükkânlı 37 binadan türü bilinen | 3 | yaklaşık 17 |
| Yanlışlıkla fabrika çizilen kamu binası, yurt, konut | en az 7 adlı bina: kütüphane, belediye, iki yurt, yemekhane, gösteri merkezi, Capital Tower | 0 |
| Gerçek kartta kare hızı | bilinmiyor | tek düğmeyle ölçülür |

**Konum doğruluğu:** Açık işletme verisi, OSM'de aynı adla bulunan yerlerle karşılaştırıldı. Gerçek eşleşmelerin çoğu 30 metrenin içinde; aynı adı taşıyan uzak kayıtlar da var. Veri doğru sokağı gösteriyor, her zaman doğru kapıyı göstermiyor. Bu yüzden yalnız bina içinde ya da 9 metre yakınında olan kayıt bağlanır, kalanı kullanılmaz.

**Faz 1'de olmayanlar:** gerçek adların tabelaya yazılması (Faz 3), yeni bina sınıfları ve simge yapılar (Faz 2). Adlar bu fazda veriye girer, ekrana çıkmaz.

**Öneriden bir sapma:** Kaynak damgası oyun içi görünüm yerine tek sayfalık renkli bir harita resmi olur (Görev 6). Aynı bilgiyi verir, oyuna kod eklemez ve hangi sokakta fotoğraf gerektiğini bir bakışta gösterir.

## Global Constraints

- Yeni paket, araç ya da fizik kütüphanesi kurulmaz.
- Çalışırken dış istek yok; OpenStreetMap yazısı hep görünür; ilk yük ≤ 30 MB.
- Masaüstü bütçesi: en ağır karede 700 çağrı, 4 milyon üçgen.
- Arayüz Türkçe; logo yok; zincir markaların adı oyunun indirdiği hiçbir dosyaya yazılmaz.
- Telefon, e-posta, web adresi ve kişi alanları indirilmez.
- Kaynak önceliği: `gozlem` > `osm` > `acik` > `tahmin`.
- Her görev: önce başarısız test, sonra kod. Commit mesajları Türkçe.

## Review Focus

- Bir binada altı işletme, cephede iki vitrin varsa: önce güvenilir kaynak yazılır, kalanlar sessizce atlanır, hata çıkmaz (Görev 5).
- Aynı dükkân hem OSM'de hem açık veride, yazımı farklı ("Karakaş Eczanesi" / "Karakas Pharmacy"): tek dükkân sayılır (Görev 4).
- İki bina arasındaki nokta ya da yolun karşısı: 9 metreden uzaksa bağlanmaz (Görev 5).
- Hız ölçümü sırasında pencere kapanır ya da sekme arkada kalırsa: ölçüm iptal olur, oyuncu eski yerine, saatine ve havasına döner (Görev 7).
- Fabrika kuralı daralınca gerçek fabrikalar konuta dönmemeli (Görev 1).

---

### Task 1: Bina türleri

**Files:** Modify `araclar/binalar.ts`, `araclar/oku.ts`; Test `test/binalar.test.ts`, `test/bina-turu.test.ts` (yeni, üretilen harita üstünde).

**Interfaces:** Produces: `binaTuru(b: Oge, alan: number, cevre: { sanayi: boolean; kamu: boolean }): BinaTuru`. `cevre`, binanın ortasının `landuse=industrial` ve okul/üniversite/hastane/anaokulu alanında olup olmadığıdır. `oku()` bu dört `amenity` alanını da `alanlar`a koyar.

Kural sırası: cami → açık konut etiketi (`apartments`, `residential`, `house`, `detached`, `dormitory`) → kamu etiketi → sanayi etiketi → kamu alanının içi → 2.500 m² üstü: sanayi alanındaysa `sanayi`, değilse `kamu` → `konut`. Kamu etiketi, bugünkü `building` listesine ek olarak `amenity` değeri `library, kindergarten, school, university, hospital, clinic, townhall, police, theatre, community_centre` olan ya da `office`, `public`, `civic`, `government` yapılardır.

- [ ] Test (birim): `{amenity:"library"}` 3.000 m² → `kamu`; `{building:"dormitory"}` 3.000 m² → `konut`; `{building:"apartments"}` 3.000 m² → `konut`; `{}` 3.000 m² sanayi alanında → `sanayi`, dışında → `kamu`; `{building:"industrial"}` her yerde → `sanayi`; `{}` 200 m² okul alanında → `kamu`.
- [ ] Test (harita): kimliği 489569431 (kütüphane) ve 277133443 (Halkalı Kent Hastanesi) `kamu`; adı `/okul|lise|hastane|kütüphane|belediye|yurdu/i` ile eşleşen hiçbir bina `sanayi` değil; `building=industrial|warehouse` olan her bina hâlâ `sanayi`. Çalıştır, başarısız gör.
- [ ] Uygula, `npm run harita`, `npx vitest run test/binalar.test.ts test/bina-turu.test.ts` geçer. Kütüphanenin önce/sonra görüntüsünü al. Commit.

### Task 2: Açık işletme verisi

**Files:** Create `veri/yer-turleri.json`, `araclar/yerler.py`, `veri/yerler.json` (üretilen, depoda tutulur); Test `test/yerler.test.ts`.

**Interfaces:** Produces: `veri/yerler.json` = `{ kaynak: string, yerler: [id, ad, tur, enlem, boylam, guven, verikumesi, zincir][] }`. `tur`, `TURLER`deki `ad`; `zincir` 0 ya da 1. Satırlar `id`ye göre sıralı, her kayıt bir satır.

Süzgeç: oyun kutusunun içi; `confidence > 0.7`; `operating_status` boş ya da `open`; `taxonomy.primary` `yer-turleri.json`da var. Zincir: `brand.names.primary` dolu ya da ad `yer-turleri.json`daki `zincir` listesinden biriyle başlıyor (A101, BİM, ŞOK, Migros, CarrefourSA, Starbucks, Domino's, Burger King, McDonald's, LC Waikiki, Gratis, Watsons, Simit Sarayı). `yer-turleri.json` ön ölçümde kullanılan eşlemeyle başlar: 23 tür, yaklaşık 70 kategori; `supermarket`, `grocery_store` → `market`, `bakery` → `firin`, `cafe`, `coffee_shop` → `kafe` gibi. Ayrıca adında "pasta", "baklava" ya da "börek" geçen `bakery` kaydı → `pastane`. İndirme düzeni `araclar/ek-bina.py`dekiyle aynıdır.

- [ ] Test: `yer-turleri.json`daki her değer `TURLER`de var; `yerler.json`da en az 700 kayıt, hepsi `sinirda`; hiçbir satırda `@`, `http`, `+90` yok; A101 ve Migros kayıtlarının hepsinde `zincir = 1`. Çalıştır, başarısız gör.
- [ ] Betiği yaz, çalıştır, test geçer. Commit.

### Task 3: Gözlem dosyası ve simge yerler

**Files:** Create `veri/gozlem.json`, `araclar/gozlem.ts`; Modify `araclar/binalar.ts`, `araclar/girdi.ts`; Test `test/gozlem.test.ts`.

**Interfaces:** Produces:

```ts
export interface Gozlem {
  /** OSM kimliği → yerinde doğrulanan değerler. */
  binalar: Record<string, { kat?: number; tur?: BinaTuru; renk?: string; not?: string }>;
  yerler: { ad: string; tur: string; bina: number; adres?: string }[];
  /** Faz 2'de elle modellenecek yapılar. */
  simgeler: { ad: string; osm: number; enlem: number; boylam: number }[];
}
export function gozlemOku(dosya?: string): Gozlem;
```

`binaKur` dördüncü parametre alır: `gozlem?: Gozlem["binalar"]`; `kat` ve `tur` bütün tahminlerin ve OSM'nin önüne geçer. İlk içerik: Çavuşoğlu Pastanesi (`pastane`, bina 1177566516, "1. Karadut Sokağı No: 14"); simgeler: Kent Hastanesi 277133443, üniversite kütüphanesi 489569431, rektörlük 405879397, üniversite camisi 489569433, Halkalı Merkez Camii 316650288, İbadullah Camii 36918989.

- [ ] Test: `kat: 7` verilen bina, OSM'de 5 yazsa da `h = 21.8` ve `gercek = true`; bilinmeyen tür ya da haritada olmayan bina kimliği açık bir hata verir (kimliği yazar); her simgenin haritadaki ortası, ham OSM enlem/boylamından bağımsız haversine hesabıyla en çok 15 m uzakta. Çalıştır, başarısız gör.
- [ ] Uygula, test geçer. Commit.

### Task 4: Yerlerin birleştirilmesi

**Files:** Create `src/ortak/yer.ts`, `araclar/yerler.ts`; Test `test/yer-birlestir.test.ts`.

**Interfaces:**

- Consumes: `osmTuru` (`src/ortak/dukkan.ts`), `Gozlem["yerler"]`, `veri/yerler.json`.
- Produces:

```ts
// src/ortak/yer.ts
export type Kaynak = "gozlem" | "osm" | "acik" | "tahmin";
export const KAYNAKLAR: readonly Kaynak[]; // öncelik sırasıyla
/** Türkçe harfler sadeleşir, tür sözcükleri (eczane, pharmacy, market, kuaför...) düşer. */
export function sadeAd(s: string): string;
// araclar/yerler.ts
export interface Yer { ad?: string; tur: number; p: Nokta; kaynak: Kaynak; guven: number; bina?: number }
export function yerleriOku(h: Ham, g: Gozlem): Yer[];
export function birlestir(l: Yer[]): Yer[];
```

`birlestir`: aynı türde ve sade adı eşit ya da biri boş olan iki kayıt 40 m içindeyse aynı yerdir; önceliği yüksek olan kalır. OSM'de `brand` etiketi olan ya da açık veride `zincir = 1` olan yerin `ad`ı boş bırakılır.

- [ ] Test: "Karakaş Eczanesi" (osm) + "Karakas Pharmacy" (acik, 8 m) → tek kayıt, `osm`; aynı adlı iki eczane 300 m arayla → iki kayıt; 10 m arayla "Yıldız Kasap" ve "Güven Kasap" → iki kayıt; gözlem + açık veri aynı pastane → `gozlem`; `zincir` kaydının `ad`ı `undefined`. Çalıştır, başarısız gör.
- [ ] Uygula, test geçer. Commit.

### Task 5: Yerlerin binaya bağlanması

**Files:** Modify `araclar/yerler.ts`, `araclar/binalar.ts`, `araclar/parcala.ts`, `araclar/isle.ts`, `src/ortak/bicim.ts`, `src/oyun/dunya/plan.ts`, `src/oyun/dunya/bina.ts`; Test `test/dukkan.test.ts`, `test/yer-bagla.test.ts`.

**Interfaces:**

- Consumes: `Yer`, `birlestir` (Görev 4).
- Produces: `yerBagla(yerler: Yer[], binalar: { kimlik: number; p: Nokta[]; tur: BinaTuru }[]): Map<number, Yer[]>`.
- Biçim değişikliği: `BinaKaydi.s?: number[]` — alan yoksa dükkân yok, `[]` türü bilinmeyen dükkân, doluysa `TURLER` sıraları. `Bina.dukkanTurleri: number[]` ve `BinaPlani.dukkanTurleri?: number[]`, bugünkü `dukkanTuru` alanlarının yerini alır. `bina.ts`deki `turKondu` bayrağı yerine sıradaki tür sayacı kullanılır.
- `public/harita/yerler.json` = `{ t: number; b: number; k: 0 | 1 | 2; ad?: string }[]`; `k`, `KAYNAKLAR` sırası. Oyun bu fazda yüklemez; Faz 3 ve 4 kullanır.

Bağlama: `bina` verilmişse o bina; değilse noktayı içeren bina; yoksa en çok 9 m uzaktaki en yakın duvar; yoksa bağlanmaz. `sanayi` ve `cami` binasına yalnız `tamir` ve `yikama` bağlanır. Bir binada aynı tür bir kez, en çok 6 tür; sıra önce kaynak, sonra güven.

- [ ] Test: bina içi, 8 m, 10 m ve yol karşısı noktaları → bağlı, bağlı, bağlanmaz, bağlanmaz; aynı binaya 8 tür → öncelik sırasıyla 6; camiye kafe → bağlanmaz. Cephe: `s: [eczane, fırın]` olan binanın sokak cephesindeki ilk iki dükkân sırasıyla eczane ve fırın; altı tür ve iki vitrin hatasız kurulur.
- [ ] Test (harita): türü bilinen dükkânlı bina ≥ 450; 1177566516'nın `s` listesi `pastane` ile başlar; `yerler.json`da zincir adı yok. Çalıştır, başarısız gör.
- [ ] Uygula, `npm run harita`, testler geçer. 1. Karadut Sokağı'nın önce/sonra görüntüsünü al. Commit.

### Task 6: Kaynak haritası

**Files:** Create `araclar/kaynak-haritasi.ts`, `docs/kaynak-haritasi.webp` (üretilen); Modify `src/ortak/bicim.ts`, `araclar/binalar.ts`, `araclar/parcala.ts`, `package.json` (betik: `kaynak`); Test `test/kaynak.test.ts`.

**Interfaces:** Produces: `BinaKaydi.k?: 0 | 1` — yüksekliğin kaynağı; alan yoksa tahmin. `kaynakSvg(parcalar: Parca[], yerler, secim?: { orta: Nokta; r: number }): string`.

Renkler: kat sayısı gözlem yeşil, OSM mavi, tahmin gri; dükkân türü bilinen binanın çevresi dolu, tahmin edilen kesikli turuncu. Köşede sayılarla açıklama ve OSM künyesi. İki resim: bütün harita ve öncelikli hat (orta 1020, −1020; r 520 m).

- [ ] Test: üç binalık örnek girdide renk sınıfları ve açıklamadaki sayılar doğru; haritada `k` alanlı bina sayısı, `gercek` bina sayısına eşit. Çalıştır, başarısız gör.
- [ ] Uygula, `npm run kaynak`, resme gözle bak. Commit.

### Task 7: Hız ölçümü

**Files:** Create `src/oyun/olcum.ts`; Modify `src/oyun/oyun.ts`, `src/bilesen/Ayarlar.tsx`, `src/bilesen/OyunEkrani.tsx`; Test `test/olcum.test.ts`, `e2e/olcum.spec.ts`.

**Interfaces:** Produces:

```ts
export interface DurakSonucu { ad: string; ort: number; dusuk: number; enUzun: number; cagri: number; ucgen: number }
export interface OlcumSonucu { kart: string; kalite: string; oran: number; ekran: [number, number]; duraklar: DurakSonucu[] }
/** ort: kare/sn; dusuk: en yavaş %1 karenin kare/sn'si; enUzun: ms. */
export function ozetle(ms: number[]): Pick<DurakSonucu, "ort" | "dusuk" | "enUzun">;
export function metin(s: OlcumSonucu): string;
// Oyun arayüzüne eklenir
olc(bildir: (durak: number, toplam: number) => void, iptal: AbortSignal): Promise<OlcumSonucu | undefined>;
```

Beş durak: Meydan öğle (672, −1022), Meydan gece yağmur, 1. Karadut (1377, −1022), hastane (1148, −950), İkitelli kavşağı (−795, −761). Her durakta çevre yüklenene kadar beklenir, 2 sn durulur, 6 sn ölçülür; kamera bu sürede bir tam tur döner. Ölçüm boyunca kalite ve çözünürlük değişmez. Ayarlarda "Hız ölçümü yap" düğmesi, "3 / 5" ilerlemesi, "İptal"; sonunda metin ve "Kopyala".

- [ ] Test (birim): 99 kare 10 ms + 1 kare 100 ms → `ort` 91,7, `dusuk` 10, `enUzun` 100; boş liste `NaN` vermez; `metin` kart adını ve beş durağı içerir. Çalıştır, başarısız gör.
- [ ] Test (tarayıcı): `?debug&kalite=dusuk` ile ölçüm başlar, ikinci durakta iptal edilir; konum, saat ve hava başlangıçtakiyle aynı. Sekme gizlenince de iptal olur. Çalıştır, başarısız gör.
- [ ] Uygula, testler geçer. Commit.

### Task 8: Künye, sınama ve rapor

**Files:** Modify `src/bilesen/OyunEkrani.tsx` (`EMEK`), `README.md`, `docs/superpowers/kararlar.md`, `e2e/ekran.spec.ts`; Create `docs/rapor-faz-1.md`.

- [ ] Test: "Emeği geçenler" penceresinde "İşletme türleri ve yerleri" satırı ve `https://docs.overturemaps.org/attribution/` bağlantısı var. Çalıştır, başarısız gör.
- [ ] `EMEK` satırı: "Overture Maps Foundation: Meta, Microsoft (CDLA-Permissive 2.0), Foursquare (Apache 2.0), AllThePlaces (CC0)". README'ye veri kümelerinin lisansı, Foursquare bildirimi ve `yerler.py` komutu. Lisans metinleri yazmadan önce sitenin kendi sayfasından doğrulanır.
- [ ] Tam doğrulama: `npx tsc --noEmit`, `npx eslint`, `npx prettier --check .`, `npx vitest run` (üç parça), `npm run build`, `npm run e2e`. Hepsi geçer; üçgen, çağrı ve indirme bütçesi aşılmaz.
- [ ] Rapor: önce/sonra sayıları, görüntüler, kaynak haritası, kalan belirsizlikler. Commit, gönder, birleştirme isteği aç.

## Bitti sayılması için

1. Görev 1–8'in testleri ve eski sınamaların tümü geçer.
2. Türü gerçek veriden gelen dükkânlı bina ≥ 450; üniversite, hastane, belediye ve yurtlar fabrika görünmez.
3. Çavuşoğlu Pastanesi doğru binada, pastane türünde.
4. Kullanıcı kendi bilgisayarında hız ölçümünü çalıştırıp sonucu iletebilir. Kare hızı hedefi bu sonuçla kararlaştırılır.
5. Kaynak haritası, Faz 2 için fotoğraf gereken binaları gösterir.
