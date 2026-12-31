# Aşama 8: Oynanış testi ve düzeltmeler — Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (Native). Adımlar `- [ ]` ile izlenir.

**Goal:** Oyunu oynayarak doğrulanan yedi eksiği gidermek; ilk ikisi istekte adı geçen savrulan konteyner ve İkitelli kavşağı.

**Architecture:** Her düzeltme kendi katmanında kalır: kot verisi harita aracında (`araclar/yollar.ts`), eşya yeri parça işçisinde (`src/oyun/dunya`), trafik davranışı `Trafik` sınıfında, bağlama `src/oyun/sistem` içinde. Yeni paket yok.

**Tech Stack:** TypeScript, Three.js, Rapier, vitest, Playwright.

**Spec:** Aşağıdaki "Doğrulanan eksikler" bölümü ve `docs/superpowers/specs/` içindeki tasarımlar.

## Doğrulanan eksikler

Yöntem: yedi taşıtı gerçek tuşlarla süren bir bot (açık, yağmurlu, sisli; gündüz, akşam, gece), yürüme ve inip binme denemesi, üç yerde dörder dakikalık trafik gözlemi, bütün yol ve şeritlerde ölçüm. Her satır ayrı bir denemeyle yeniden üretildi.

| # | Eksik | Kanıt | Önem |
|---|---|---|---|
| 1 | Yayalar savrulan konteynerin içinden geçiyor | 115 yakın karenin 27'sinde yaya konteynerin içinde | orta |
| 2 | Trafik savrulan eşyayı görmüyor | `ekEngel` yalnız park araçlarından doluyor | orta |
| 3 | İkitelli'de katılma kolu ana yolun kenarının altında kalıyor, ayrılan kol erken iniyor | (−795,−761) kolda kot 28,0 m, ana yolda 30,0 m; taksi burada duvara takıldı | yüksek |
| 4 | Duran bir aracın arkasındaki trafik sonsuza dek bekliyor | (606,913) kaldırım kenarında duran araç yüzünden 4 dakikada 21 araç 60 sn'den uzun durdu | yüksek |
| 5 | Direk, ağaç, konteyner, masa ve tezgâh şeridin ya da dönüşün içinde | araç yoluna 1,05 m'den yakın 257 eşya; trafik içinden geçiyor, oyuncu çarpıyor | yüksek |
| 6 | Önündeki harita parçası geç yüklenirse kenarda bekleyen araç devrilebiliyor | 4 denemenin 1'inde araç ters döndü | orta |
| 7 | Arkası kapalı uzun taşıtta kamera taşıtın içine giriyor | otobüs (−678,−1008): görüntüde koltuklar | orta |

Elenenler (oyun hatası değil): haritadan düşme ve metrelerce sapma (bot, parça yüklenmeden ilerlemişti), değişmeyen sokak levhası (test makinesi 30 kareyi çizemeden okunmuştu).

## Global Constraints

- Çalışırken dış istek yok; OpenStreetMap yazısı hep görünür; ilk yük ≤ 30 MB; ana iş parçacığı dilimi ≤ 25 ms; parça kot verisi ≤ 12 KB gzip.
- Masaüstü bütçesi: 700 çağrı, 4 milyon üçgen (şu an en çok 3,95).
- Kotlar 1:1 gerçek; arayüz Türkçe; gerçek marka, kan, yaralanma yok. Yalnız PC.
- Her görev: önce başarısız test, sonra düzeltme.

## Review Focus

- Kör noktada solama: karşıdan araç gelirken trafik yana çıkmamalı (Görev 3 testi).
- Oyuncu ışıkta kısa süre durduğunda trafik onu engel sanıp solamamalı (Görev 3 testi).
- Geçecek yer yoksa trafik beklemeli, kaldırıma ya da binaya çıkmamalı (Görev 3 testi).
- Parça hiç gelmezse oyuncu geri geri çıkabilmeli (Görev 5 testi).
- Kot değişimi başka kavşakları bozmamalı (`test/kat.test.ts`, `test/arazi.test.ts`, `test/yollar.test.ts` tümü).

### Task 1: İkitelli kavşağı

**Files:** Modify `araclar/yollar.ts`; Test `test/yollar.test.ts`, `test/kat.test.ts`.

**Interfaces:** Produces: `binenKotlar(yollar: Yol[]): Map<number, number>` — düğüm → kot; üstüne binen büyük yolun, o düğümün izdüşümündeki kotu. `kotla` bu düğümleri de kaynak sayar, küçük kol ve ona bağlı ara yol oradan sabit eğimle iner.

- [ ] Test: ana yol kotlu, ona açılı katılan bağlantı yolu; bindiği her düğümde `|kol − ana| < 0.05`, kolun hiçbir yerinde eğim 0,14'ü geçmez, uzak ucu 0.
- [ ] `test/kat.test.ts`: bilinen istisnalar silinir; `bosluk`, `engel`, `tavan` boş olmalı. Çalıştır, başarısız gör.
- [ ] Uygula, `npm run harita`, testler geçer, önce/sonra görüntüsü al. Commit.

### Task 2: Eşya araç yolunun dışında

**Files:** Create `src/oyun/dunya/koridor.ts`; Modify `src/oyun/dunya/esya.ts`, `simge.ts`, `yasam-plani.ts`, `parca-kur.ts` ve onu kuran işçi; Test `test/koridor.test.ts`.

**Interfaces:** Produces: `koridorKur(ag: TrafikAgi): Koridor`, `Koridor.yakin(x, z, r): boolean` — nokta, yer katındaki bir şerit ya da dönüş hattına `r + 1.2` m'den yakın mı. `ParcaKurucu` üçüncü parametre alır: `koridor?: Koridor`.

- [ ] Test: bütün parçalarda, araç yoluna (yüzeyden) 1,05 m'den yakın eşya sayısı 0; direk ve ağaç toplamı eskisinin en az %90'ı. Başarısız gör (257).
- [ ] Uygula: direk ve ağaç önce dışarı doğru kayar, yer yoksa konmaz. Testler geçer. Commit.

### Task 3: Trafik duran engelin yanından geçer

**Files:** Modify `src/oyun/trafik/trafik.ts`, `src/oyun/sistem/sokak.ts`; Test `test/trafik.test.ts`.

**Interfaces:** `Engel.sabit?: boolean` (duran engel). `TrafikAraci.yana: number` ve `yanaH: number` (şerit ekseninden yana kayma, m). `Trafik.asfalt?: (x, z) => boolean`.

- [ ] Testler: (a) şeritte duran engelin arkasındaki araç 25 sn içinde geçer, engele değmez, şeridine döner; (b) karşıdan araç gelirken çıkmaz; (c) asfalt dar ise bekler; (d) `sabit` olmayan engelde bekler.
- [ ] Uygula; oyuncunun taşıtı 4 sn durursa `sabit` olur. Testler geçer. Commit.

### Task 4: Savrulan eşya yaya ve trafik için engel

**Files:** Modify `src/oyun/savrulan.ts`, `src/oyun/sistem/sokak.ts`, `src/oyun/yaya/yuruyus.ts` (gerekirse); Test `test/yuruyus.test.ts`, `test/etki.test.ts`.

**Interfaces:** Consumes: Görev 3'ün `Engel.sabit` alanı. Produces: `Savrulan.engeller(): { x; z; y; yon; boy; en }[]` (y mutlak).

- [ ] Testler: savrulan konteynerin yeni yeri `engeller()` içinde; önüne konteyner gelen yaya içinden geçmez ve yoluna devam eder.
- [ ] Uygula, testler geçer. Commit.

### Task 5: Yüklenmemiş kenarda devrilme

**Files:** Modify `src/oyun/sistem/fizik.ts`; Test `test/surus.test.ts`.

**Interfaces:** Produces: `kenardaBekler(hazir, konum, yon, boy, ileriHiz, girdi): boolean`.

- [ ] Test: ön uç yüklenmemiş yerdeyken gaz → bekler; geri vites → gider; arka uç için tersi; her yer yüklüyken hiç beklemez.
- [ ] Uygula, tarayıcıda aynı dört kenar yeniden denenir. Commit.

### Task 6: Kamera taşıtın içine girmez

**Files:** Modify `src/oyun/kamera.ts`; Test `test/duyum.test.ts` ya da kamera testlerinin bulunduğu dosya.

- [ ] Test: arkası duvarla kapalı otobüste kamera, taşıtın kutusunun dışında (tavanın üstünde); arkası açıkken konum değişmez.
- [ ] Uygula: yer daralınca kamera tavanın üstüne çıkar. Commit.

### Task 7: Bütün doğrulama

- [ ] Oynanış turu yeniden: aynı bot ve aynı ölçümler; önce/sonra sayıları.
- [ ] Birim testleri, `npx tsc --noEmit`, eslint, prettier, `npm run build`, tarayıcı testleri, üçgen bütçesi, sayfa paketi.
- [ ] `docs/superpowers/kararlar.md` "Aşama 8" bölümü; PR; özel sayfa güncellemesi.
