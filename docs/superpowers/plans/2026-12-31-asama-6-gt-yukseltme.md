# Aşama 6 GT Yükseltmesi Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Halkalı Meydan ve 1. Karadut Sokak'ı tamamlayıp oyunu gölge, ışık, yansıma, hava, araç, çarpışma ve insan fiziğinde GT oyunlarına yaklaştırmak.

**Architecture:** Önce kod düzenlenir ve `oyun.ts` sistemlere bölünür; sonraki her görev kendi dosyasında bir sistem ekler. Malzemelere ortak ekler `gece.ts`'teki tek kancadan girer. Fizik ve kararlar görüntüden bağımsız işlevlerdir, birim sınamayla sınanır; görüntü ekran resmiyle denetlenir.

**Tech Stack:** Next.js 16, TypeScript, Three.js 0.180, Rapier 0.21, postprocessing 6.39, vitest, Playwright, Python (yalnız ek bina çekimi).

**Spec:** docs/superpowers/specs/2026-12-31-gt-yukseltme-design.md

## Global Constraints

- Çalışırken dış istek ve izleme yok; "© OpenStreetMap katkıcıları" bağlantısı hep görünür.
- İlk yükleme telefonda ≤ 15 MB, bilgisayarda ≤ 30 MB; telefon ≤ 330 çağrı, ≤ 900 bin üçgen.
- Ana iş parçacığı akış sırasında dilim başına ≤ 25 ms.
- Arayüz Türkçe; gerçek marka, plaka, işletme adı yok; kan, yara, ölüm yok.
- Yüksek kalitenin ekleri (küp yansıma, ekran uzayı yansıması, far gölgesi, yumuşak gölge) orta ve düşükte çalışmaz.
- Her görevin sonunda `npx vitest run`, `npx tsc --noEmit`, `npx eslint` temiz.

## Review Focus

- Oyun kolu oyun sırasında sökülür: basılı kalan gaz bırakılmalı.
- Ekran kartı bağlamı kopup oyun yeniden kurulunca hava, saat ve hasar durumu hata vermemeli.
- Araç hasarlıyken inip başka araca binince hasar eski araçta kalmalı, yenisine geçmemeli.
- Yaya düşmüşken oyuncu 300 m uzağa ışınlanırsa bez bebek gövdeleri silinmeli.
- Yağmurda köprü altı ve gece birlikteyken görüntü kararmamalı, NaN çıkmamalı.

---

### Task 1: Kod düzeni ve sistemler

**Files:** Create `.prettierrc.json`, `src/oyun/sistem/{sahne,denetim,trafik,yasam,isik,ses,hata}.ts`; Modify `src/oyun/oyun.ts`, `package.json` (`bicim` komutu), bütün `src`, `araclar`, `test`, `e2e` (yalnız biçim).

**Interfaces — Produces:** `interface Baglam` (`sistem/baglam.ts`): `{ r, s, k, f, cevre, oy, park, yasam, gece, zaman, takip, ses, girdi, secici, isik, bildir, kok, kapatilacak }`; her sistem `guncelle(dt: number): void` taşıyan bir sınıf ya da işlevdir. `oyunBaslat` imzası ve `window.__oyun` alanları değişmez.

- [ ] Prettier (`printWidth: 130`) bütün koda uygulanır; tek başına bir kayıt olur. Beklenen: 115/115.
- [ ] `oyun.ts` sistemlere bölünür. Beklenen: `oyun.ts` ≤ 200 satır, 115/115, e2e `kontrol` geçer.

### Task 2: Sınır ve eksik binalar

**Files:** Create `araclar/ek-bina.py`, `veri/ek-binalar.json`; Modify `src/ortak/geo.ts`, `araclar/{indir,oku,binalar,girdi,yollar,zemin,silusya,parcala,trafik,kroki}.ts`, `src/oyun/kroki.ts`, `src/bilesen/KucukHarita.tsx`, `varliklar.json`; Test `test/{geo,binalar}.test.ts`.

**Interfaces — Produces:** `SINIR: { x0, x1, z0, z1 }`, `sinirda(p: Nokta, pay = 0): boolean`; `ekBinalar(ek: Nokta[][], osm: Bina[], yollar: Yol[]): Nokta[][]`.

- [ ] Sınama: başlangıç noktası `izdusur(41.0265, 28.7805)` = `[0, 0]`; `sinirda(izdusur(41.0355, 28.8025))` doğru; 1. Karadut'un bütün noktaları doğu sınırından ≥ 400 m içeride.
- [ ] Sınama: `ekBinalar` 25 m²'lik izi, OSM binasına %10'dan çok binen izi ve yol ortasına giren izi eler, 120 m²'lik boş yerdekini bırakır.
- [ ] Uygula, `npm run harita`, bina sayısını ve boyutu ölç, `trafik`/`parcala` sınamaları geçsin.

### Task 3: Meydan ve Karadut giydirmesi

**Files:** Create `veri/odak.json`, `src/oyun/dunya/odak.ts`; Modify `araclar/{zemin,binalar,parcala}.ts`, `src/oyun/dunya/{plan,esya,parca-kur}.ts`; Test `test/odak.test.ts`.

**Interfaces — Produces:** `interface Odak { ad: string; halka: Nokta[]; tur: "meydan" | "santiye" | "sokak" }`; zemin türü `avlu` sık dokuda.

- [ ] Sınama: sık dokuda (100 m'de bina oranı > %22) boş zemin `avlu`, seyrekte `cim` olur; odak alanında caddeye bakan konut `dukkan: true`.
- [ ] Uygula; dört ekran resmi (iki yer, gündüz ve gece) ile denetle.

### Task 4: İki katlı gölge

**Files:** Create `src/oyun/golge.ts`; Modify `src/oyun/isik.ts`, `src/oyun/kalite.ts`, `src/oyun/dunya/*` (uzak binalar gölge düşürür); Test `test/golge.test.ts`.

**Interfaces — Produces:** `UzakGolge { guncelle(yon: Vector3, goz: Vector3): boolean }` (çizim gerekirse doğru); `KaliteAyari.uzakGolge: number` (doku boyu, 0 = yok), `yumusakGolge: boolean`.

- [ ] Sınama: güneş 0,4°'den az ve göz 60 m'den az oynadıysa `guncelle` yanlış, aşınca doğru; doku karesine oturtma kare içi kaymada aynı merkezi verir.
- [ ] Gölge birleşimini `lights_fragment_begin` parçasında uygula; tek ışık hesabı kalır. Ekranla denetle: 75 m ötesinde bina gölgesi var, geçiş çizgisi yok.

### Task 5: Işık

**Files:** Modify `src/oyun/gece.ts`, `src/oyun/isik.ts`; Create `src/oyun/pozlama.ts`; Test `test/{zaman,pozlama}.test.ts`.

**Interfaces — Produces:** `lambaDokusu(..., dolu?: Uint8Array)`; `Pozlama { guncelle(ortalama: number, dt: number): number }` (0,75–1,35 çarpan).

- [ ] Sınama: lambayla kare arasında bina varsa ışık 0, yoksa eskisi gibi; pozlama aydınlığa 1 sn'den kısa, karanlığa 2 sn'den uzun sürede uyar, sınırları aşmaz.
- [ ] Oyuncu farı yüksekte gölge düşürür. Gece ekran resmiyle denetle.

### Task 6: Yansıma

**Files:** Create `src/oyun/yansima/{kup,yer}.ts`; Modify `src/oyun/tasit.ts`, `src/oyun/isik.ts`, `src/oyun/kalite.ts`; Test `test/yansima.test.ts`.

**Interfaces — Produces:** `KupYansima { guncelle(konum: Vector3): void; doku: CubeTexture }` karede bir yüz; `YerYansimasi extends Effect`, `uniform islak`; ortak `ISLAK = { islak: { value: 0 } }`.

- [ ] Sınama: altı güncellemede altı yüz birer kez çizilir; `kup` ve `yer` yalnız yüksekte kurulur.
- [ ] Uygula; gündüz ve gece ekran resmi.

### Task 7: Hava ve gök

**Files:** Create `src/oyun/hava.ts`, `src/oyun/yagmur.ts`; Modify `src/oyun/{zaman,gokyuzu,isik,gece,ses,ayarlar}.ts`, `src/oyun/trafik/trafik.ts` (`hizCarpani`), ayar penceresi; Test `test/hava.test.ts`.

**Interfaces — Produces:** `type HavaTuru = "acik" | "bulutlu" | "yagmurlu" | "sisli"`; `Hava { tur; kapali; yagmur; sis; islak; ilerle(dt); sec(t: HavaTuru | "oto") }`; `isikDurumu(saat, hava?)`; `ayDurumu(gun): { yon, evre }`.

- [ ] Sınama: yağmur başlayınca `islak` 60 sn'de 0,9'u geçer, durunca 4 dakikadan önce kurumaz; bütün değerler 0..1; otomatikte ardışık iki hava arası sıçramasız; ay evresi 29,5 günde döner.
- [ ] Uygula; dört hava × gündüz/gece ekran resmi.

### Task 8: Araç fiziği ve sürüş

**Files:** Modify `src/oyun/fizik/{arac,lastik,motor}.ts`, `src/oyun/girdi.ts`, `src/oyun/ayarlar.ts`; Create `src/oyun/fizik/zemin.ts`, `src/oyun/oyun-kolu.ts`; Test `test/{arac,lastik,oyun-kolu}.test.ts`.

**Interfaces — Produces:** `Arac.zemin: (x, z) => number` (tutuş çarpanı); `Arac.yardim: { abs, cekis, denge }`; `Motor.elle: boolean`, `vitesDegis(yon: 1 | -1)`; `kolOku(p: Gamepad): Partial<Girdi>`.

- [ ] Sınama: yan kuvvet, 60 km/s'te basamak direksiyonda tepe değerinin %63'üne tekerin 0,3–0,7 m yolunda ulaşır; 50 km/s'ten fren yolu ıslakta kurudakinin 1,25–1,6 katı; çimde kalkış yavaş; elle viteste devir sınırında vites kendiliğinden artmaz; kol çıkarılınca girdi sıfır.
- [ ] Uygula; var olan sürüş sınamaları geçsin.

### Task 9: Çarpışma ve hasar

**Files:** Create `src/oyun/hasar.ts`, `src/oyun/kivilcim.ts`, `src/oyun/savrulan.ts`; Modify `src/oyun/{tasit,oyuncu,park-araclari}.ts`, `src/oyun/fizik/dunya.ts`, `src/oyun/trafik/gorsel.ts`, `src/oyun/dunya/esya.ts`; Test `test/hasar.test.ts`.

**Interfaces — Produces:** `Hasar { ekle(yerel: Vector3, yon: Vector3, siddet: number): void; izler: Iz[]; onar(): void }` en çok 6 iz; `Savrulan { vur(konum, hiz): number }`.

- [ ] Sınama: 2 m/s altı iz bırakmaz; yakın iki darbe birleşir, derinlik 0,28 m'yi aşmaz; yedinci iz en küçüğün yerini alır; araçtan inince iz park hâlindeki araçla kalır; onarınca silinir; konteyner 5 m/s'te savrulur, aracı durdurmaz.
- [ ] Uygula; çarpma ekran resmi.

### Task 10: İnsan fiziği

**Files:** Create `src/oyun/yaya/dusus.ts`; Modify `src/oyun/yaya/{yuruyus,insan,insanlar}.ts`, `src/oyun/sistem/*`; Test `test/{yuruyus,dusus}.test.ts`.

**Interfaces — Produces:** `Dusus { baslat(insan, hiz: Vector3): void; adim(dt): void; bitti: boolean; kapat(): void }`; `Yayalar.kac(i, yon)`; `yayaCarp(arac, yayalar): { i, hiz }[]` (`yayaKoru`'nun yerine).

- [ ] Sınama: 40 km/s ile gelen aracın önündeki yaya 0,8 sn içinde yolundan ≥ 1 m çekilir; değen araç hızının ≥ %85'ini korur; düşen yaya 6 sn içinde ayaktadır ve yürür; gövdeler silinir; 3 m/s altı yalnız iter.
- [ ] Uygula; düşme anı ekran resmi.

### Task 11: Uyarlanır çözünürlük, ölçüm, teslim

**Files:** Modify `src/oyun/kalite.ts`, `README.md`, `docs/superpowers/kararlar.md`, `e2e/*`; Test `test/kalite.test.ts`.

**Interfaces — Produces:** `KaliteSecici.kare(ms): { basamak?: Basamak; oran?: number } | undefined`.

- [ ] Sınama: yavaş karede önce oran 1 → 0,85 → 0,7 iner, sonra basamak; hızlı karede oran geri çıkar.
- [ ] Bütün sınamalar; sekiz yerde telefon bütçesi; ilk yükleme; bağımsız son inceleme; `npm run yayin`; sayfa güncellenir; PR açılır.
