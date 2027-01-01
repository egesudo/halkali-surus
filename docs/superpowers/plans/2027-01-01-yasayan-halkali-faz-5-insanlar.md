# Yaşayan Halkalı, Faz 5 planı: insanlar

**Amaç:** Yayaların saate, güne ve kişiye göre bir işi olsun; otursun, konuşsun, telefona baksın, durakta beklesin, vitrine baksın, yük taşısın.

**Dayanak:** `docs/superpowers/specs/2027-01-01-yasayan-halkali-design.md`, bölüm H ve N-5.

**Yapı:** `niyet.ts` (saf hesap) kişi türü, saat ve güne göre hedef türü seçer. `Yayalar` hedefe kaldırım ağı üzerinden en kısa yolla gider, mevcut uğrak adımlarıyla işini yapar. `Insan` işe uyan Rocketbox hareketini (MIT) çalar. Yeni paket yok.

## Sınırlar

- Kare başına en çok bir yol araması; kare bütçesi 700 çizim, 4 milyon üçgen değişmez.
- Duran insanlar tek örnekli çizimde kalır.
- Saat verilmeyen `Yayalar` eskisi gibi gezer (önceki sınamalar değişmez).

## Gözden geçirme noktaları

- Hedefin parçası yolda silinirse yaya ortada kalmaz.
- Oyuncunun oturduğu yere yaya oturmaz, yayanın oturduğu yer oyuncuya önerilmez.
- Oturan yayaya araç yaklaşırsa kalkar.
- Gece yarısı, hafta sonu ve cuma geçişleri.
- Yağmurda şemsiyeli kişi telefon tutmaz.

## İşler

- [x] **1. Niyet.** `niyet.ts`: `rolu(i, tür)`, `niyetSec(rol, saat, gün, r)`, `kaynakPayi(...)`, `rolPayi(...)`. Sınama: sabah öğrenci okula, cuma öğle yaşlı camiye, gece çocuk yok.
- [x] **2. Uğrak türleri ve yol.** `ag.ts` `cins`, yeni türler bank, vitrin, avlu, oda; `yolBul`. Sınama: en kısa yol, kopuk ağ, dolu hedef.
- [x] **3. Davranış.** Oturma, konuşma, telefon, vitrine bakma, yük taşıma; cami ve iç mekân. Sınama: çevrimde bir gün, takılan ve duvardan geçen yaya yok.
- [x] **4. Hareketler.** 12 yeni hareket, eldeki ve sırttaki eşya; duran insanlarda soluk ve baş dönüşü. Sınama: kalça oturakta, ayak yerde.
- [x] **5. Saatlik akış.** Yoğunluk, okul çıkışı, gece boşluğu; ekranda resim denetimi.
- [x] **6. Ölçüm, sınama, rapor.**
