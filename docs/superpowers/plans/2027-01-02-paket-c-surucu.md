# Paket C: sürücü ve içeriden sürüş

Tasarım: `docs/superpowers/specs/2027-01-01-yeni-nesil-yol-haritasi-design.md`, bölüm 3b. Örnek: `docs/ornek/surucu-ik.ts`.

**Hedef:** Oyuncunun aracında gerçek bir insan oturur; elleri dönen direksiyonu, ayakları pedalı izler. DeVille'de C tuşunun dördüncü görünümü sürücünün gözüdür. Yakındaki yayaların ayağı eğime ve kaldırıma basar.

## Adımlar

- [ ] 1. `yaya/ik.ts`: iki kemikli çözücü. Sınama: rastgele hedeflerde uç hatası, dirsek yönü, erişilemeyen hedef.
- [ ] 2. Model: direksiyon ayrı parça (`MODEL_PARCALARI`, kopmaz); DeVille'e pedal, vites ve sinyal kolu. Sınama: parça kutusunun ortası `kokpit.direksiyon.yer` ile aynı; siluet.
- [ ] 3. `arac/surucu.ts`: simit izleme, el açı aralığı, yeniden kavrama, pedal, vites, gövdenin savrulması. Sınama: gerçek iskeletle rastgele sürüş; bilek simitten ayrılmaz, iki el birden bırakmaz, sayı bozulmaz.
- [ ] 4. `sistem/surucu.ts`: `b.kisi` oyuncunun aracına oturur, kaynaşmış sürücü gizlenir; direksiyon ayrı çizilir.
- [ ] 5. `kamera.ts`: dördüncü görünüm; yakın düzlem yalnız orada küçülür, baş gizlenir.
- [ ] 6. Yayaların ayağı: 25 m içinde, yalnız yer düz değilse.
- [ ] 7. Tarayıcı sınaması, resimler, tam sınama, rapor, kararlar, istek.

## Gözden geçirilecekler

- Araçtan inince kişi dik durur, yürüyüşü bozulmaz; başka araca binince görünüm sırası sağlam kalır.
- Ters dönmüş ya da çok yatık araçta sürücü aracın içinde kalır.
- Direksiyon tam kırıkken, geri giderken ve ışınlanınca eller simitte kalır.
- Karda, yağmurda ve gece içeriden görüntü: kamera damla ya da far katmanının içinde kalmaz.
- Kapısı ya da kaputu kopmuş araçta içeriden görüntü.
