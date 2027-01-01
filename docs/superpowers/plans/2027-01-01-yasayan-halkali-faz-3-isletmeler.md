# Yaşayan Halkalı, Faz 3: işletmeler ve nesneler

**Amaç:** her yer, ne olduğunu kendisi anlatsın. Tabelada gerçek ad, kapının önünde o dükkâna ait eşya, okulda ve hastanede adı ve girişi, parkta oyun aletleri, sahada pota ve kale.

**Dayanak:** `docs/superpowers/specs/2027-01-01-yasayan-halkali-design.md` N bölümü, O ölçütleri. Karar: ad gerçek, logo yok; zincirler uydurma adla kalır.

**Yapı:** dükkânın yeri, türü ve adı tek yerde hesaplanır (`dukkanlar.ts`); cephe, kapı önü eşyası, sonraki fazdaki yer tanıma ve yayalar aynı listeyi okur. Eşya kuralları tek tabloda durur (`dukkan-esyasi.ts`). Yeni küçük eşyaların hepsi tek çizimde (BatchedMesh) toplanır.

## Sınırlar

- En ağır karede 700 çizim, 4 milyon üçgen; ilk açılış 30 MB.
- Yeni paket yok. Çalışırken dış istek yok.
- Kurmaca ad gerçek kayda bağlanmaz; adı bilinmeyen dükkân bugünkü kurmaca adıyla kalır.
- Hiçbir eşya yolda, kapı önünde ya da duvarın içinde olmaz.

## İşler

- [ ] **1. Gerçek adlar.** `BinaKaydi.ad?: (string | 0)[]` (`s` ile aynı sıra). `dukkanlari(p): Dukkan[]` → `{ cephe, x0, x1, tur, tabela, ad? }`, `bina.ts` bunu kullanır. `TabelaBellegi`: 512×96 gözlü katmanlı doku; yakındaki bina kurulunca göz alır, bırakılınca verir; göz kalmazsa kurmaca tabela çizilir. Sınama: liste eski yerleşimle aynı, adlar doğru dükkânda, bellek dolup boşalır, çift göz verilmez.
- [ ] **2. Kamu adları ve girişler.** `BinaKaydi.kad?: string`: okul, hastane, üniversite, kütüphane, belediye, cami; alanın adı, alandaki en büyük binaya yazılır. Özel okul ve hastane zincirinin adı yazılmaz. Girişin üstünde ad levhası, hastanede kırmızı "ACİL" levhası. Sınama: her adlı alanın tam bir binası adı taşır.
- [ ] **3. Kapı önü eşyası.** `ESYA_KURALI`: tür → eşya, uzaklık, pay. Yeni eşyalar: ekmek dolabı, damacana, çiçek/saksı, dondurma dolabı, gazetelik, giysi askısı, lastik yığını, merdiven ve kova, mama çuvalı, kırtasiye sepeti, berber direği, tabure takımı. Sınama: her türün eşyası kendi kuralından, kapının önü boş, yolda eşya yok.
- [ ] **4. Park ve saha.** `AlanKaydi.o?`: oyun, basket, futbol, tenis, voleybol. Oyun parkında kaydırak, salıncak, tahterevalli, kum rengi zemin ve banklar; büyük parkta spor aletleri ve kameriye; sahada çizgiler, pota, kale, file. Sınama: aletler alanın içinde, aralarında en az güvenli uzaklık, çizgiler sahanın sınırında.
- [ ] **5. Ölçüm, resim, sınama, rapor.**
