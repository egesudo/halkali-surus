# Aşama 2–5: Açık Dünya Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Örnek bölgenin kalitesini bütün Halkalı'ya yaymak; farklı taşıtlar, trafik ışıkları, trafik, sokak yaşamı, gece ve küçük harita eklemek.

**Architecture:** Şehir 250 m'lik parçalarla akar: ağır hesap bir işçide (Web Worker) yapılır, ana iş parçacığı yalnızca geometriyi ve çarpışmayı ekler, uzaktakini siler. Taşıtlar Blender (bpy) betikleriyle modellenir; görünüm ve fizik farkı tek ayar tablosundadır. Trafik, ışıklar ve yayalar görüntüden bağımsız, ekransız sınanabilen sınıflardır.

**Tech Stack:** Next.js 16 (static export), TypeScript, Three.js, Rapier, postprocessing, esbuild (işçi paketi), bpy (yalnız varlık üretimi).

**Spec:** `docs/superpowers/specs/2026-12-30-halkali-serbest-surus-design.md`

**Yetki:** Kullanıcı 2026-12-31'de aşama onaylarını, tasarım kararlarını ve paket kurulumlarını önceden onayladı ve uyanana kadar durmadan ilerlenmesini istedi.

## Global Constraints

Aşama 1 planındaki kısıtların hepsi geçerlidir. Ek olarak:
- Telefon: en çok 330 çizim çağrısı, 900 bin üçgen; ilk açılış ≤ 15 MB (bilgisayar ≤ 30 MB); sonradan akan parçalar sayılmaz.
- Parça yüklenirken ana iş parçacığı tek seferde 25 ms'den uzun tutulmaz (bu makinede ölçülür).
- Hiçbir taşıt, tabela veya levhada gerçek marka yok. Plakalar uydurmadır.
- Türkiye trafiği: sağdan akış, kent içi 50 km/s, ışık sırası kırmızı → kırmızı+sarı → yeşil → sarı.
- Kimse karikatürleştirilmez.

## Review Focus

- Hızlı araç, henüz yüklenmemiş parçaya girer: yavaşlatılır, boşluğa düşmez.
- Aynı parçaya ileri geri gidilir: bellek ve çarpışma sayısı büyümez.
- Oyuncu kavşağı kapatır: trafik kilitlenir ama birbirinin içine girmez, yol açılınca çözülür.
- Köprü altından ve üstünden geçiş: araç doğru katta kalır, yere ışınlanmaz.
- Sekme arka plana alınıp dönülür: zaman atlaması araçları uçurmaz.

---

### Task 1: Bütün şehrin akışı
**Files:** Create `src/oyun/dunya/parca-kur.ts`, `src/isci/parca.ts`, `src/oyun/dunya/akis.ts`, `araclar/isci.ts`; Modify `cevre.ts`, `katman.ts`, `esya.ts`, `oyun.ts`, `fizik/dunya.ts`; Test `test/akis.test.ts`
**Interfaces:** Produces `parcaKur(ad, komsular): ParcaVerisi` (aktarılabilir diziler), `Akis.guncelle(x, z)`, `Akis.hazir(x, z): boolean`, `Akis.parcalar: Map<string, YukluParca>`; `Cevre` arayüzü aynı kalır (`yukseklik`, `asfaltta`, `sokakAdi`, `seritYeri`, `yayaAgi`).
- [ ] Sınama: her parça ekransız kurulur; komşu parçaların ortak kenarında asfalt kotu ≤ 1 cm ayrılır; 40 parçalık gidiş gelişte yüklü parça ≤ 25, çarpışma sayısı başladığı değere döner.
- [ ] Uygula, 1,5 km'lik sürüşte zemin kaybı olmadığını sına. Commit.

### Task 2: Katlar, sınır, uzak görünüm ve simge yapılar
**Files:** Modify `araclar/zemin.ts`, `yol.ts`; Create `src/oyun/dunya/{simge,silusya}.ts`; Test `test/kat.test.ts`
- [ ] Alt geçit: zemin açılır, istinat duvarı, tavan; köprü: ayaklar, korkuluk. Sınama: 13 katlı bağlantının her birinde araç bir uçtan ötekine düşmeden gider.
- [ ] Harita sınırında beton bariyer; yüklenmemiş alanda bütün binaların sade silueti.
- [ ] Camiler: kubbe, minare, alem; gar: peron, saçak, ray ve travers; otobüs durakları. Commit.

### Task 3: Taşıt modelleri ve ayarları
**Files:** Create `araclar/tasit/*.py`, `src/oyun/tasitlar.ts`; Modify `tasit.ts`, `fizik/arac.ts`; Test `test/tasitlar.test.ts`
- [ ] Sedan (özel ve sarı taksi), hatchback, açık mavi minibüs, belediye otobüsü, kamyonet, motosiklet ve sürücüsü. İki ayrıntı: yüksek ≤ 60 bin, düşük ≤ 12 bin üçgen.
- [ ] Ayar tablosu ve ölçüm: her taşıt 0–50 km/s, 50–0 fren, dönüş çapı ve yana yatma açısı gerçek sınıfının aralığında; motosiklet virajda içe yatar, devrilmez. Commit.

### Task 4: Trafik ışıkları ve trafik
**Files:** Create `src/oyun/trafik/{serit,isik,trafik}.ts`, `trafik/gorsel.ts`; Modify `yaya/yuruyus.ts`; Test `test/trafik.test.ts`
- [ ] Şerit ağı bütün haritadan önceden üretilir. Işık evreleri: çakışan yönler asla aynı anda yeşil değil.
- [ ] Araçlar takip mesafesi, viraj hızı, kırmızı ışık, yaya geçidi ve oyuncuya uyar. 5 dakikalık koşuda çarpışma 0, kırmızıda geçen 0. Commit.

### Task 5: İnip binme, park etmiş taşıtlar, ses
**Files:** Create `src/oyun/{oyuncu,park,ses}.ts`; Modify `oyun.ts`, `girdi.ts`, `bilesen/*`; Test `test/oyuncu.test.ts`
- [ ] Neredeyse durunca E / düğme ile inilir; yürünür ve koşulur; yakındaki boş taşıta binilir; bırakılan yerinde kalır. Motor, lastik, korna ve sokak sesi WebAudio ile üretilir. Commit.

### Task 6: Sokak yaşamı
**Files:** Create `src/oyun/dunya/yasam.ts`; Test `test/yasam.test.ts`
- [ ] Simit arabası, çay ocağı ve oturanlar, manav, kedi ve küpeli köpek, güvercin, bayrak, pazar, DUR ve yaya levhaları, elektrik direkleri. Hiçbiri yolda ya da bina içinde değil. Commit.

### Task 7: Gece ve gündüz, küçük harita, ayarlar
**Files:** Create `src/oyun/zaman.ts`, `src/bilesen/{KucukHarita,Ayarlar}.tsx`; Test `test/zaman.test.ts`, e2e
- [ ] Gün döngüsü; sokak lambası, pencere ve far ışıkları; küçük harita; kalite, ses ve saat ayarı cihazda saklanır. Commit.

### Task 8: Ölçüm, inceleme, yayın
- [ ] Bütün testler, bütçeler ve kaynak listesi; taze gözle bütün dal incelemesi; düzeltme; özel sayfa güncellemesi.
