# Yaşayan Halkalı, Faz 7: mevsim ve hava

**Amaç:** dört mevsim görünsün ve hissedilsin: yaprak, ot, güneşin yolu, kıyafet, kar ve buz.

**Tasarım:** `docs/superpowers/specs/2027-01-01-yasayan-halkali-design.md`, J bölümü. Yeni paket yok; fizik motoru değişmez, yalnız zeminin tutunma değeri mevsimi bilir.

**Sınırlar:** en ağır kare 700 çağrı ve 4 milyon üçgen; bütün mevsimler aynı modellerden, gölgelendirici değerleriyle çıkar.

## Dosyalar

| Dosya | İş |
| --- | --- |
| `src/oyun/mevsim.ts` (yeni) | yılın gününden yaprak, ot, sıcaklık, kar payı, güneşin boylamı; yalnız hesap |
| `src/oyun/zaman.ts` | güneş ve ay yılın gününe göre dolanır |
| `src/oyun/hava.ts` | kar yağışı, kar örtüsü, buz, yağmur sonrası buğu |
| `src/oyun/goruntu/yansima/islak.ts` | dış yüzeylerde kar örtüsü |
| `src/oyun/goruntu/yagmur.ts` | kar taneleri |
| `src/oyun/dunya/tac.ts`, `esya.ts`, `ot.ts`, `malzeme.ts` | yaprak seyrelmesi ve rengi, ot rengi ve boyu |
| `src/oyun/fizik/zemin.ts` | karda ve buzda tutunma |
| `src/oyun/yaya/` | bere, atkı, yaz şapkası; mevsime uyan kişi dağılımı |
| `src/oyun/ayarlar.ts`, `src/bilesen/Ayarlar.tsx` | mevsim satırı |

## Adımlar

- [x] **1. Takvim.** Yılın günü → mevsim değerleri; güneş yolu. Sınama: 21 Haziran ve 21 Aralık'ta gündüz süresi İstanbul'un gerçek değerine 10 dakikadan yakın.
- [x] **2. Kar, buz, buğu.** Sınama: kar yalnız kışın yağar, örtü birikir ve erir; gece buz tutar; tutunma kuru > ıslak > kar > buz.
- [x] **3. Görüntü.** Kar örtüsü, kar taneleri, yaprak, ot. Dört mevsimin aynı yerden resmi.
- [x] **4. Kıyafet.** Kışın bere ve atkı, yazın şapka; ince giyimli kışın azalır.
- [x] **5. Ayar.** Mevsim satırı, otomatikte gerçek takvim. Karlı hava seçilince mevsim kışa geçer.
- [x] **6. Trafik.** Karda yavaşlar; araçların üstünde kar kalır.
- [x] **7. Ölçüm, rapor.**
