# Yaşayan Halkalı, Faz 4: Etkileşim ve iç mekânlar

**Amaç:** Oyuncu bir yeri tanısın, arayıp bulsun, yol tarifiyle gitsin, kapısından içeri girsin, otursun, çay içsin.

**Yapı:** Harita aracı aranabilir yer dizini yazar. Rota şerit ağından hesaplanır; harita, tabela ve yoldaki oklar aynı rotayı okur. Seçilen dükkânların içi parça kurulurken iş parçacığında kurulur, kapısı gerçekten açıktır. Etkileşim noktaları tek listede; yaya yaklaşınca E ile çalışır.

**Kaynak:** `docs/superpowers/specs/2027-01-01-yasayan-halkali-design.md` bölüm F (8), K, N.

## Değişmez koşullar
- Yeni paket yok. En ağır kare 700 çağrı, 4 milyon üçgen; ilk indirme 30 MB.
- Kurmaca dükkân adı dizinde ve yer tanımada gösterilmez.
- Görev, puan, süre yok.

## Görevler
- [ ] **1. Yer dizini ve arama.** `araclar/dizin.ts` → `dizin.json` (`[ad, tür, x, z]`), `src/ortak/dizin.ts` (`ara(dizin, metin, yer)`: Türkçe harf duyarsız, önce baştan eşleşen, sonra yakın olan). Sınama: "cavusoglu" pastaneyi bulur; zincir adı yok; her yer ham koordinatından ≤15 m.
- [ ] **2. Rota.** `src/oyun/rota.ts`: `rotaBul(ag, başlangıç, varış)` → nokta dizisi ve dönüşler; `RotaIzi.guncelle(x, z)` → kalan yol, sıradaki dönüş, yoldan çıkma. Sınama: gerçek ağda rastgele 200 çift; dönüş yönü doğru, ters yöne gitmez, kopukluk yok.
- [ ] **3. Yol tarifi arayüzü.** Büyük haritada arama kutusu, sonuç listesi, "Yol tarifi" ve "Buraya git"; iki haritada rota çizgisi; üstte sıradaki dönüş; yolda oklar. Yer tanıma: yaklaşınca ad ve tür.
- [ ] **4. İç mekân.** `ic-mekan.ts`: pastane, çay ocağı, bakkal, berber, lokanta; duvarda gerçek kapı açıklığı, içeride çarpışma, kişi, ışık. Merkez Camii'nin avlusunda şadırvan, ayakkabılık, bank. Sınama: kapıdan geçilir, tezgâha çarpılır, dışarı çıkılır.
- [ ] **5. Küçük etkileşimler.** `etkilesim.ts`: oturma (bank, sandalye, tabure), çay, simit, dükkânda alışveriş sözü; hareket edince kalkar. Otobüse binme Faz 6'da, duran otobüsle birlikte.
- [ ] **6. Ölçüm, resim, sınama, rapor.**

## Gözden geçirmede bakılacaklar
1. Rota yokken, varış haritanın kenarındayken, oyuncu yolun uzağındayken.
2. Oturan oyuncunun taşıta binmesi, haritadan gitmesi, ekranın yeniden kurulması.
3. Arama kutusuna yazarken oyun tuşlarının çalışmaması.
4. Kapıdan geçen yayanın duvarda takılmaması; kameranın içeride duvarın arkasında kalmaması.
