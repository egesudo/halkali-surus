# Paket B: kar ve darbe

**Amaç:** Karda teker ve ayak izi kalsın, iz tutuşu değiştirsin; çarpma aracın sürüşünü bozsun, parça koparsın.
**Tasarım:** docs/superpowers/specs/2027-01-01-yeni-nesil-yol-haritasi-design.md, bölüm 2 ve 3a
**Yürütme:** aynı oturumda, sırayla. Dal: `paket-b-kar-ve-darbe` (Paket A'nın üstünde).

## Kurallar

- Fizik kitaplığı, çözüm ve çizim sırası aynı kalır. Oyuna yeni paket girmez.
- Kar yokken iz sistemi hiç çalışmaz: ne çizim ne işlemci süresi.
- Bozuk araç her zaman sürülür; R tamir eder.
- Sınır: 700 çizim, 4 M üçgen, ilk yükleme 30 MB.

## Adımlar

- [x] 1. **Olay yolu.** `sistem/olaylar.ts` `Olaylar { dinle, yay, dagit }`; `carpma` ve `parcaKoptu`. Ses ve oyun kolu `b.carpma` yoklamasından bu yola geçer. Sınama: sıra, dağıtırken doğan olay sonraya kalır, bırakılan dinleyici çalışmaz.
- [x] 2. **Teker başına tutuş.** `zeminTutusu(sinif, islak, kar, buz, ezilme, teker)`. Sınama: biri izde biri karda iki ayrı tutuş; izde direnç düşük; gece izde tutuş, dokunulmamış kardan kötü.
- [x] 3. **Kar izi.** `goruntu/kar-izi.ts` (doku ve kaba kopya), `sistem/kar-izi.ts` (kim nereye basar: oyuncu, trafik, yaya, yürüyen oyuncu, önceden geçilmiş şeritler). Kaba kopya ekran kartı olmadan sınanır: dikiş, kayma, kapanma.
- [x] 4. **Görünüm.** `islakEkle` yatay malzemelerde izi okur; yoğun karda asfaltın örtüsü 0,50'den 0,86'ya çıkar. Yansıma ve yağ izi aynı örtüyü görür.
- [x] 5. **Bozuk teker.** `Hasar.tekerler`: toe, kamber, yay, sönüm; `Arac` okur. Sınama: çarpılmış araç bir yana çeker, küçük düzeltmeyle düz gider, en ağır hasarda sürülür, onarınca düzelir.
- [x] 6. **Kopan parçalar.** Modelde parçalar işaretlenir (ön ve arka tampon, kaput, kapılar, aynalar); `Hasar.kopan` bit maskesi; gölgelendirici o parçayı gizler; `Savrulan` bağımsız gövde doğurur (en çok 6, 20 sn).
- [x] 7. Tam sınama, resimler, rapor, kararlar, birleştirme isteği.

## Gözden geçirirken bakılacaklar

- Köprü altı ve üstü aynı yatay noktadadır: izler karışır mı?
- Işınlanma, araç değiştirme, mevsim değiştirme, bağlantı kopup yeniden kurulma.
- Düşük kalitede ve yazın maliyet.
- Kopan parça trafiğin yolunu kapatır mı?
- Hasarlı araçtan inip yeniden binme.
