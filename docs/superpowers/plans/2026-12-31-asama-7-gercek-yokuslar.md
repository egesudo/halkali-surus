# Aşama 7 Gerçek Yokuşlar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Yolu, binaları, sürüşü, trafiği ve yayaları Halkalı'nın gerçek yükseltilerine oturtmak.

**Architecture:** Harita aracı yola uydurulmuş bir yükseklik alanı üretir. Oyun bunu tek işlevden (`arazi`) okur; bugünkü kotlar araziye göreli kalır, mutlak yükseklik ikisinin toplamıdır. Zemin üçgenleri yalnız arazi eğrildikçe bölünür.

**Tech Stack:** Next.js 16, TypeScript, Three.js 0.180, Rapier 0.21, vitest, Playwright, Python (yalnız DEM çekimi).

**Spec:** docs/superpowers/specs/2026-12-31-gercek-yokuslar-design.md

## Global Constraints

- Aşama 6 planının genel sınırları geçerlidir (dış istek yok, OSM bağlantısı görünür, Türkçe arayüz, gerçek marka yok, kan ve ölüm yok).
- Telefon ≤ 330 çağrı, ≤ 900 bin üçgen; ilk yükleme ≤ 15 MB / ≤ 30 MB; ana iş dilimi ≤ 25 ms; parça yüksekliği ≤ 12 KB gzip.
- Yükseklik 1:1; süzgeç dışında ölçek yok.
- `kot` = araziye göreli, `yukseklik` = mutlak. Yeni kodda da bu iki ad karışmaz.
- Her görevin sonunda `npx vitest run`, `npx tsc --noEmit`, `npx eslint` temiz; ekran resmine bakılır.

## Review Focus

- Parça sınırında yokuş: iki parçanın kenarında çatlak ya da basamak olmamalı (Görev 1 ve 2 sınar).
- Köprü altından geçerken yükseklik sorgusu köprü üstünü vermemeli (Görev 2).
- %20 yokuşta araçtan inip binmek: araç kaymamalı, kişi yere gömülmemeli (Görev 5).
- Yokuş aşağı hızlı giderken henüz yüklenmemiş parçaya girilirse araç boşluğa düşmemeli (Görev 5).
- 119 m'deki Meydan'dan 5 m'deki istasyona ışınlanma: kamera, gölge ve "düştü" denetimi doğru kotla başlamalı (Görev 4).

---

### Task 1: Yükseklik alanı

**Files:** Create `araclar/dem.py`, `veri/arazi.json`, `araclar/arazi.ts`, `src/ortak/arazi.ts`, `test/arazi.test.ts`; Modify `araclar/{yollar,parcala,isle,girdi}.ts`, `src/ortak/bicim.ts`, `README.md`, emeği geçenler (`src/bilesen/OyunEkrani.tsx`).

**Interfaces — Produces:**
- `src/ortak/arazi.ts`: `ARALIK = 2.5`, `KENAR = 101`; `class Arazi { ekle(ad: string, e: number[]): void; cikar(ad: string): void; oku(x: number, z: number): number; egim(x: number, z: number): [dx: number, dz: number] }` (çift doğrusal; parça yoksa kaba alan).
- `Parca.e?: number[]`: ilk değer cm, sonrakiler fark; satır satır, batıdan doğuya. `Temel.kaba: { x0; z0; adim: 50; en: number; h: number[] }` haritayı 700 m aşar.
- `araclar/arazi.ts`: `demOku(): (x, z) => number`, `kesitCoz(yollar: Yol[], dem): Map<number, number>` (düğüm → mutlak kot), `alanKur(yollar, kot, dem, duzlukler): (x, z) => number`.

- [ ] Sınama (`arazi.test.ts`), önce başarısız: Meydan (672, −1000) 119 ± 4 m; Karadut (1392, −1027) 96 ± 4 m; komşu iki parçanın ortak kenarında 101 değer aynı; hiçbir kesitte eğim > %25, sınıf 0–1'de köprü rampası dışında > %8 yok; her farklı katlı kesişmede açıklık ≥ 4,5 m; yol ekseninin 3 m iki yanında kot farkı ≤ 6 cm (rastgele 2.000 yer).
- [ ] `dem.py` 28,745–28,822 D, 41,000–41,055 K kutusunu çeker, 3 × 3 en küçük + σ 1,5 süzer, `veri/arazi.json`'a dm tam sayı yazar.
- [ ] `kesitCoz`: hedefe uzaklığın karesi + eğrilik cezası; eğim ve açıklık sınırına yinelemeli izdüşüm (en çok 400 tur), açıklık son sözü söyler. `Yol.y` = kesit − alan (yalnız köprü ve alt geçitte sıfırdan farklı).
- [ ] `npm run harita`; çıktıya en dik yol ve parça başına en büyük `e` boyu eklenir. Beklenen: sınamalar geçer, ≤ 12 KB. Kayıt.

### Task 2: Zemin, yol ve köprüler

**Files:** Create `src/oyun/dunya/bol.ts`, `test/bol.test.ts`; Modify `src/oyun/dunya/{yol,kat,serit,parca-kur,cevre}.ts`, `test/{yol,kat}.test.ts`.

**Interfaces — Consumes:** `Arazi`. **Produces:** `bol(kose: number[], sira: number[], arazi: (x, z) => number, pay: number): { kose: number[]; sira: number[] }`; `Cevre.kot(x, z, ust?)` göreli, `Cevre.yukseklik(x, z, ust?)` mutlak; `YolSonucu` da ikisini verir.

- [ ] Sınama: bölünen ağın köşe ve kenar ortalarında araziden sapma ≤ 5 cm; açık iç kenar 0 (T birleşimi yok); iki komşu parçanın sınır köşeleri aynı; düz arazide üçgen sayısı değişmez; çizgi ile zemin arası 0–4 cm; köprü altında `ust` verilince alt kot döner.
- [ ] `bol` uygulanır (kenar en az 4 m; 1, 2 ya da 3 kenar bölünür), normaller araziden gelir; çizgi ve bordür ≤ 3 m adımla örneklenir, gerekirse `polygonOffset`.
- [ ] Meydan, Karadut, köprü ve en dik sokakta resim; telefon katmanında üçgen ölçümü. Beklenen: çatlak yok, zemin üçgeni ≤ × 1,5. Kayıt.

### Task 3: Yokuştaki binalar

**Files:** Modify `src/oyun/dunya/{plan,bina,simge,cizgi}.ts`, `araclar/{arazi,zemin}.ts`, `src/ortak/bicim.ts` (yer çizgisi türü 2: istinat duvarı); Test `test/{bina,cizgi}.test.ts`.

**Interfaces — Produces:** `BinaPlani.kot0: number` (giriş, mutlak); `Cephe.alt: { bosluk: number; bodrum: number }`; `AciklikTuru`'na `"bodrum"`; `bodrumSayisi(bosluk: number): number`.

- [ ] Sınama: `bodrumSayisi` 2,3 → 0; 2,4 → 1; 5,4 → 2; 15 → 4; gerçek verideki bütün binalarda en çok gömülme ≤ 1,2 m ve taban altında boşluk 0; kapı önü farkı > 0,2 m ise basamak sayısı = ⌈fark / 0,17⌉; düz arazide plan bugünküyle aynı.
- [ ] Giriş kotu, subasman, bodrum pencereleri, basamak, istinat duvarı; cami, istasyon ve meydan öğeleri düzlüğe oturur.
- [ ] Resim: Karadut iki uçtan, en dik sokak, Meydan, bir sanayi yapısı. Beklenen: havada kapı, gömük vitrin yok. Kayıt.

### Task 4: Sokaktaki eşya ve denetimler

**Files:** Modify `src/oyun/dunya/{esya,yasam,yasam-plani}.ts`, `src/oyun/{gece,park-araclari,savrulan,lastik-izi,yer,oyun}.ts`, `src/oyun/sistem/{denetim,etki}.ts`; Test `test/{yasam,yer,etki}.test.ts`.

**Interfaces — Consumes:** `Cevre.kot`, `Cevre.yukseklik`, `Arazi.egim`.

- [ ] Sınama: her direk, ağaç, bank ve park aracının tabanı zemine ≤ 5 cm; park aracı eğime yatar; "düştü" denetimi mutlak −12 yerine yerel zemin − 12; ışınlanınca y = hedef zemin; lamba ışığı kotu zemine göre.
- [ ] Uygulanır; masa ve tezgâh düz durur, ayağı uzar. Resim ve kayıt.

### Task 5: Araç yokuşta

**Files:** Modify `src/oyun/fizik/{arac,motor}.ts`, `src/oyun/{kamera,oyuncu}.ts`, `src/bilesen` ayar açıklaması; Create `test/yokus.test.ts`.

**Interfaces — Produces:** `Yardim.yokus: boolean` ("Sürüş yardımları" ayarına bağlı); `Motor.adim(teker, gaz, geri, dt, egim?: number)`.

- [ ] Sınama (eğik düzlemde): %20'de destek açıkken frenden ayrılınca 1,5 sn'de kayma < 0,1 m, kapalıyken > 0,5 m; %25'te el freniyle 10 sn'de < 0,05 m; sedan %20'yi kalkışla çıkar; otobüs %12'yi çıkar; %10 yokuşta en yüksek hız düzdekinden az; 30 sn'lik yokuşta vites değişimi ≤ 4; tepeden inerken yüklenmemiş parçada araç yavaşlar ve düşmez; %20'de inip binince araç yerinde.
- [ ] Uygulanır; kamera yokuşta yolu kapatmaz (bakış eğimin yarısını izler, zemine ≥ 0,6 m). Kayıt.

### Task 6: Trafik ve yayalar yokuşta

**Files:** Modify `src/oyun/trafik/{trafik,gorsel}.ts`, `src/oyun/yaya/{yuruyus,insanlar,dusus}.ts`; Test `test/{trafik,yuruyus,dusus}.test.ts`.

**Interfaces — Consumes:** `Cevre.yukseklik`, `Arazi.egim`. **Produces:** `egimHizi(egim: number): number` (yaya: 0 → 1; 0,15 → 0,7; en az 0,5).

- [ ] Sınama: araç yunuslaması yol eğimiyle ± 1°; otobüs ve kamyonet %6 üstünde yavaşlar; 10 dakikalık benzetimde kilit yok; köprü üstündeki araç altındaki yayayı durdurmaz; düşen yaya yokuşta gömülmeden kalkar.
- [ ] Uygulanır, resim, kayıt.

### Task 7: Uzak şehir, gölge ve hava

**Files:** Modify `araclar/silusya.ts`, `src/oyun/dunya/silusya.ts`, `src/oyun/{golge,yagmur}.ts`, `src/oyun/yansima/*`, `src/oyun/sistem/kurulum.ts`; Test `test/{golge,yansima}.test.ts`.

**Interfaces — Consumes:** `Temel.kaba`, `Arazi.oku`.

- [ ] Sınama: siluet binanın tabanı zeminde ± 0,5 m; uzak zemin yakın zeminin üstüne çıkmaz; uzak gölge 0 ve 129 m kotunda da düşer; ıslak yol yansıması 119 m'de de çalışır.
- [ ] Uygulanır; Meydan'dan istasyona bakış, gün batımı ve yağmurlu gece resimleri. Kayıt.

### Task 8: Ölçüm, inceleme ve sayfa

**Files:** Modify `e2e/{butce,kontrol}.spec.ts`, `README.md`, `docs/superpowers/kararlar.md`.

- [ ] Bütçe sınamasına en dik sokak ve istasyon eklenir; bütün birim ve tarayıcı sınamaları. Beklenen: 0 başarısız, genel sınırların hepsi içinde. Aşılırsa spec bölüm 5'teki sıra uygulanır.
- [ ] Bağımsız son inceleme (tek), önemli bulgular başarısız sınamayla düzeltilir.
- [ ] Oynanabilir sayfa güncellenir; birleştirme isteği yapılanlarla yenilenir.
