# Paket D: yol ve dokular

Tasarım: `docs/superpowers/specs/2027-01-01-yeni-nesil-yol-haritasi-design.md` (bölüm 1 "Yolun eğriye geçişi", bölüm 4 satır 7, Riskler).

**Amaç:** Köşeli yollar eğriye döner, yol yaşanmış görünür, kayıtlı kasisler sarsar, dokular ekran kartında üçte birine iner, gölgede kalan yer doğru kararır.

**Değişmeyen sınırlar:** karo biçimi geriye uyumlu (yeni alanlar isteğe bağlı); çizim ≤ 700, üçgen ≤ 4 M; ilk yük ≤ 30 MB; doku belleği ≤ 180 MB; ortalama ΔE < 2; alan farkı < %1; eğim kırığı eskisinden büyük değil; gerçekmiş gibi uydurulan kasis yok.

- [x] 1. `araclar/egri.ts`: araç yollarının kırıkları eğriye döner. 45 dereceden yumuşak kırıkta düğümden geçen eğri, sert köşede yay. Kavşak düğümü oynamaz. Kotlardan önce uygulanır; zemin, arazi, trafik ve bina geri çekme aynı eğriden çıkar. Sınama: düğüme uzaklık, kırık açısı, alan farkı, kavşak düğümleri, eğim kırığı.
- [x] 2. Kasis: OSM `traffic_calming` (bump, hump, table, rumble_strip) karo dosyasına `h` alanıyla girer. Oyunda yolun üstünde 5 cm profilli, çarpışmalı ağ. Trafik yavaşlar. Sınama: kayıt sayısı, yükseklik profili, arabanın sarsılması.
- [x] 3. Kesit: `surface=paving_stones|sett|cobblestone` araç yolu parke kaplanır (tutuş sınıfı 0). Yaşa göre yama, boydan boya kazı izi, çatlak. Yeni çizim yok, karo başına bir malzeme.
- [x] 4. KTX2: sürümü kilitli `toktx` ile renk/ORM ETC1S, kabartma UASTC; webp yedek kalır. Büyük tuval atlasları ölçülür. Sınama: bellek, ΔE, indirme.
- [x] 5. Işık probları: şehir ızgarasında gök görünürlüğü (küresel harmonik 1. derece) ve zeminden seken güneş; tüm dış malzemeler okur. Sınama: açık alanda fark yok, dar sokakta karanlık yön doğru.
- [x] 6. Ölçüm, resimler, tam sınama, rapor, kararlar, istek.

## Gözden geçirilecekler

- Köprü, alt geçit ve İkitelli rampaları: kotlar ve açıklık eskisi gibi kalır.
- Eğri, binanın içine girmez; kaldırım daralmaz.
- Trafik şeridi yolun ortasından ayrılmaz, kavşağa giren araç sıçramaz.
- KTX2 açılmazsa webp ile oynanır.
- Gece ve kar altında problar görüntüyü bozmaz.
