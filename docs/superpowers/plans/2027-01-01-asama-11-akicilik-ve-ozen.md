# Aşama 11: akıcılık ve özen

**Amaç:** Oyun, işlemcinin içindeki grafik birimiyle (Intel Graphics) de akıcı olsun; bina, dükkân, yol, levha ve araç ayrıntıları özenli dursun.
**Yöntem:** Önce ölçüm, sonra hız, en son ayrıntı. Her adım ölçülür, test edilir, kaydedilir.

## Ölçülen durum
Kullanıcının karesi: Turgut Özal Bulvarı, 1916×892, Intel Graphics, Yüksek, çözünürlük %100, 8 kare/sn.
Aynı yerde yazılım çizicide (958×446) bir karenin payları:

| Parça | ms | Pay |
|---|---|---|
| Hepsi (Yüksek) | 1085 | %100 |
| Köşe gölgesi (AO) | 152 | %14 |
| 4 kat kenar yumuşatma (MSAA) | 205 | %19 |
| Son işlemler ve yansıma küpü | 130 | %12 |
| Orta kalite, hepsi | 497 | %46 |
| Düşük kalite, hepsi | 292 | %27 |

Bulgular (kod okuması):
1. Kart türü okunuyor ama kaliteyi etkilemiyor: her PC "Yüksek" başlıyor.
2. Kalite elle seçiliyse hiçbir şey kendiliğinden hafiflemiyor; kare 8'e inse de uyarı yok.
3. Otomatik ayar 2 saniyede bir küçük basamak iniyor, 0,7'nin altına inmiyor; 500 ms'den uzun kareler hiç sayılmıyor.
4. Yüzey gölgelendiricileri piksel başına 30–100 karma (hash) hesabı yapıyor: gürültü her pikselde yeniden üretiliyor ve uzakta titriyor.
5. Orta ve düşükte gölge 17 örnekle okunuyor; 4 örnek yeter.
6. `src/oyun` kökünde 30 dağınık dosya; `malzeme.ts` hem gölgelendirici hem levha çizimi taşıyor.

## Sınırlar
Çalışırken dışarı istek yok; OSM yazısı hep görünür; ilk yük ≤30 MB; en ağır kare <4 M üçgen, ≤700 çizim; gerçek marka yok (DeVille dışında); Türkçe arayüz; yalnız PC.

## İşler
- [x] **1. Klasör düzeni.** `goruntu/`, `arac/`, `girdi/` grupları; levha çizimi `dunya/levha-ciz.ts`. Davranış değişmez, testler geçer.
- [x] **2. Kalite seçimi.** Kart türüne göre başlangıç; ölçülen kareden doğrudan hedef çözünürlük (en az 0,5); arka arkaya uzun kareler sayılır; elle seçimde basamak değişmez ama çok yavaşta çözünürlük iner ve "Otomatiğe geç" düğmeli uyarı çıkar; Ayarlar'da ekran kartı satırı.
- [x] **3. Ucuz gölgelendirme.** Gürültü tek dokudan okunur; orta/düşükte 4 örnekli gölge; ortada MSAA yerine SMAA; düşük çözünürlükte keskinleştirme. Sonuç aynı yerde yeniden ölçülür.
- [x] **4. Uzak binalar.** Düz beyaz kutu yerine cephe çeşitleri: renk bantları, balkon dizileri, zemin kat dükkânları, kat çizgisi, çatı kulesi.
- [x] **5. Bulvar.** Baş üstü yön levhaları, köprü lambaları, duvar başları (yol butonları yapılmadı); asfaltta lastik izi ve tarafsız renk.
- [x] **6. Dükkân giydirme.** Simgeli ve çeşitli tabela, cam yazıları, kaldırım tabelası, sade büyük duvarlarda düzen.
- [x] **7. DeVille'in arkası.** Bagaj altı panel, tampon ve lambalar yeniden.
- [ ] **8. Doğrulama.** Birim + tarayıcı testleri, önce/sonra ölçüm ve kareler, rapor, istek.
