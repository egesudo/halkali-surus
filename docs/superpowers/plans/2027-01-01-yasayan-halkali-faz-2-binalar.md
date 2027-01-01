# Yaşayan Halkalı, Faz 2: Binalar ve çevresi

**Amaç:** Her bina, haritadaki bilgisinden çıkan bir sınıfın kuralına göre kurulsun; okul okula, fabrika fabrikaya, eski apartman eski apartmana benzesin. Binaların arası da çimle dolu kalmasın.

**Yapı:** Harita aracı her binaya sınıf ve (site, kampüs gibi) grup numarası yazar. Oyunda `cephe/kural.ts` sınıf başına bir kural tutar; `plan.ts` ölçüleri, `bina.ts` ve `cephe/ek.ts` çizimi bu kuraldan alır. Aynı parça kütüphanesi kullanılır.

**Kaynak:** `docs/superpowers/specs/2027-01-01-yasayan-halkali-design.md` bölüm F (7, 8, 9), G, J, N.

## Değişmez koşullar
- Yeni paket yok. En ağır kare 700 çağrı ve 4 milyon üçgeni aşmaz; ilk indirme 30 MB'ı aşmaz.
- Aynı bina her açılışta aynı görünür (tohum: bina ya da grup numarası).
- Gerçek kat bilgisi olan binanın kat sayısı değişmez.
- Fotoğraf yok: simge yapılar sınıf kuralıyla kurulur; logo ve arma çizilmez.

## Görevler
- [x] **1. Sınıf ve grup.** `src/ortak/sinif.ts` (`SINIFLAR`, 12 ad; `tohum(i, g)`), `araclar/sinif.ts` (`sinifBul`, `gruplar`), `BinaKaydi.c`, `BinaKaydi.g`. Sınama: cami, okul, hastane, üniversite, sanayi, TOKİ alanı, müstakil ev doğru sınıfa düşer; üretilen haritada adı okul olan bina okul sınıfındadır; 12 sınıfın hepsi haritada vardır.
- [x] **2. Ölçü kuralı.** `src/oyun/dunya/cephe/kural.ts` (`KURALLAR`), `plan.ts` bunu okur: bölme, pencere, balkon düzeni ve türü, çıkma, çatı, renk ailesi, kaplama. Sınama: aynı gruptaki bloklar aynı renk ve düzende; sanayi binası tek hacim; okulda balkon yok; açıklık her sınıfta bölmenin ve katın içinde.
- [x] **3. Çizim.** Yeni parçalar (cam korkuluk, cam, söve, fabrika kapısı), `cephe/ek.ts` sınıfa özgü ekler (saçak, kat bandı, düşey bant, giriş saçağı), kaplama kodu duvarın kendi kaydından okunur. Uzak görünüm aynı sınıfa uyar.
- [x] **4. Eskime.** Boyasız yan ve arka yüz, yama sıva, farklı renk balkon kapatması, dış boru ve kablo; sınıfa ve yaşa bağlı. Sınama: yeni binada yama yok, eskide oran ölçülür.
- [x] **5. Ara zemin.** Okul, çarşı, sanayi alanı beton; site içi bakımlı çim; kalan boşluk boş arsa. Okul, hastane ve site çevresinde duvar üstü parmaklık; yol ve kapı açıklıkları boş. Sınama: parmaklık yolda ve bina içinde değil; zemin türleri çakışmaz.
- [x] **6. Ölçüm, resimle denetim, tam sınama, rapor.** `docs/rapor-faz-2.md`, `kararlar.md`.

## Gözden geçirmede bakılacaklar
1. Sınıfı bilinmeyen eski kayıt (`c` yok) hata vermeden eski görünümle çizilir.
2. Çok alçak (2,5 m) ve çok yüksek (100 m) bina.
3. Dar cephe (3 m altı) ve eğik köşeli bina.
4. Parmaklığın okul kapısını ve yaya yolunu kapatması.
5. Yakın ve uzak görünüm arasında renk sıçraması.
