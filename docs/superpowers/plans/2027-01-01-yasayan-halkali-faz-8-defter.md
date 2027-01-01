# Yaşayan Halkalı, Faz 8: keşif defteri

**Amaç:** gezmenin izi kalsın: görülen yerler, yaşanan anlar, çekilen fotoğraflar. Görev, puan ve ödül yok.

**Tasarım:** `docs/superpowers/specs/2027-01-01-yasayan-halkali-design.md`, K bölümü. Yeni paket yok.

**Sınırlar:** defter yalnız bu tarayıcıda durur, hiçbir yere gönderilmez; yalnız gerçek kayıtlar sayılır; kurmaca dükkân adı deftere girmez.

## Dosyalar

| Dosya | İş |
| --- | --- |
| `src/oyun/defter.ts` (yeni) | kayıt, bölümler, en yakın görülmemiş yer, fotoğraf; ekrandan bağımsız |
| `src/oyun/sistem/rehber.ts` | tanınan ve varılan yeri deftere yazar; büyük yerler (park, meydan, kampüs) daha uzaktan tanınır |
| `src/oyun/sistem/etkilesim.ts`, `yolculuk.ts` | çay, simit, bank, berber, otobüs, minibüs, taksi |
| `src/oyun/oyun.ts` | sokak, hava, mevsim, gün doğumu ve batımı; P ile fotoğraf |
| `src/bilesen/Defter.tsx` (yeni) | kareli defter: Yerler, Anlar, Fotoğraflar |

## Adımlar

- [ ] **1. Kayıt.** Aynı yer iki kez yazılmaz; harita yeniden üretilip yer birkaç metre kayınca kayıt kaybolmaz; bozuk ya da kapalı depoda oyun sürer.
- [ ] **2. Bağlantılar.** Yürüyerek, araçla ve yol tarifiyle varılan yer deftere girer; her an oyunda gerçekten yaşanınca yazılır.
- [ ] **3. Fotoğraf.** P o anki görüntüyü yer, tarih ve saatle kaydeder; en çok 40; silinebilir.
- [ ] **4. Ekran.** K ile açılır; bölüm sayıları, gezilenlerin haritası, yakında görülmemiş yere yol tarifi.
- [ ] **5. Sınama, resim, rapor.**
