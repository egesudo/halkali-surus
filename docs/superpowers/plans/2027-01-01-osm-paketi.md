# OSM paketi entegrasyonu – plan

**Amaç:** Kullanıcının verdiği paketi (Overpass sorgusu, iğne noktası, entegrasyon istemi) bugünkü oyuna, çalışan hiçbir sistemi yeniden yazmadan bağlamak.

**Yaklaşım:** Oyunun zaten gerçek OSM verisinden çalışan bir harita hattı var (`araclar/`): metre tabanlı yerel izdüşüm, 250 m parçalar, kavşak düğümlerinden yol ağı, bina–yol çakışma düzeltmesi. Paketin kutusu oyunun haritasının tamamen içinde. Bu yüzden ikinci bir harita kurulmaz; paketin verisi ayrı ve ham olarak saklanır, GeoJSON'a çevrilir, oyunun hattıyla OSM kimliği üzerinden karşılaştırılır ve yalnız eksik çıkan eklenir.

**Değerlendirilip bırakılan yol:** GeoJSON'u çalışma sırasında ikinci katman olarak çizmek. Aynı yol ve binalar iki kez çizilir, ilk yükleme büyür, yükseklik ve çakışma düzeltmeleri kaybolur.

**Sınırlar:** Yeni paket yok. Çalışma sırasında dış istek yok. İzdüşümün sıfır noktası (41.0265, 28.7805) değişmez; iğne bu düzende x = 1380,3, z = −999,8'dir. Uydurma veri yok; tahmin edilen değer işaretlenir.

- [x] 1. `araclar/osm-paket.ts` (`npm run osm`): sorguyu Overpass'a gönderir; ulaşamazsa aynı veriyi OpenStreetMap'in kendi sunucusundan alıp aynı biçimde `veri/osm/osm_raw.json`'a yazar ve bunu söyler.
- [x] 2. `araclar/osm-geojson.ts`: ham veriden `veri/osm/halkali_map.geojson`. Kimlik, etiket, tür, POI noktası korunur; bozuk geometri nedeniyle birlikte atlanır; tekrar yok.
- [x] 3. Hattın eksikleri: birkaç çizgiden oluşan çok halkalı alan ve bina (`araclar/halka.ts`), alan olarak çizilmiş yaya meydanları.
- [x] 4. POI'ler: arama ve keşif defteri dizinine OSM kimliği; binaya bağlanamadığı için görünmeyen adlı yerler.
- [x] 5. Oyunun başlangıcı iğnede, 1. Karadut Sokağı'nda.
- [x] 6. `test/osm-paket.test.ts`, görsel kontrol, tüm sınamalar, rapor.
