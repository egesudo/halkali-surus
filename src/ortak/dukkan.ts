// Dukkan turleri, uydurma adlari ve apartman adlari. Hicbiri gercek bir isletme ya da marka degildir.

export interface DukkanTuru {
  ad: string;
  /** Yana cikan kucuk tabelanin yazisi. */ yan: string;
  /** Turu bilinmeyen dukkanda cikma payi. */ pay: number;
  /** [ad | alt yazi, renk] */ tabela: [string, number][];
}
export const TURLER: DukkanTuru[] = [
  {
    ad: "market",
    yan: "MARKET",
    pay: 8,
    tabela: [
      ["BEREKET MARKET|Şarküteri • Kuruyemiş", 0xb3202a],
      ["YENİ GÜN MARKET|Her Gün Taze", 0x1f6b3a],
      ["ÇINAR GIDA PAZARI|Toptan • Perakende", 0x1b4f8f],
    ],
  },
  {
    ad: "bakkal",
    yan: "BAKKAL",
    pay: 8,
    tabela: [
      ["UMUT BAKKAL|Gazete • Ekmek • Süt", 0xa62a1f],
      ["MAHALLE BAKKALI|1986'dan Beri", 0x27506e],
      ["HACI AMCA BAKKALİYESİ|Köy Ürünleri", 0x5a6b2a],
    ],
  },
  {
    ad: "firin",
    yan: "FIRIN",
    pay: 6,
    tabela: [
      ["HALKALI FIRINI|Taş Fırın • Simit • Pide", 0xe0a126],
      ["KARADENİZ EKMEK FIRINI|Mısır Ekmeği • Pide", 0x7a4a1c],
      ["SICAK SOMUN UNLU MAMULLER|Poğaça • Açma • Börek", 0xc26a1b],
    ],
  },
  {
    ad: "kasap",
    yan: "KASAP",
    pay: 5,
    tabela: [
      ["YILDIZ KASAP|Dana • Kuzu • Tavuk", 0x86131e],
      ["GÜVEN ET|Köfte • Sucuk • Kavurma", 0xa01c1c],
      ["ÖZ YAYLA KASABI|Günlük Kesim", 0x5e1a22],
    ],
  },
  {
    ad: "manav",
    yan: "MANAV",
    pay: 5,
    tabela: [
      ["BEREKET MANAV|Sebze • Meyve", 0x2c7430],
      ["YEŞİL BAHÇE MANAV|Halden Taze", 0x3d8b2f],
      ["TAZE DALINDAN|Meyve • Sebze • Yeşillik", 0x1f5f35],
    ],
  },
  {
    ad: "eczane",
    yan: "E",
    pay: 4,
    tabela: [
      ["GÜNEŞ ECZANESİ|", 0xc4121d],
      ["MERKEZ ECZANESİ|", 0xb80f1a],
      ["ŞİFA ECZANESİ|", 0xc4121d],
      ["DEFNE ECZANESİ|", 0xb80f1a],
    ],
  },
  {
    ad: "berber",
    yan: "BERBER",
    pay: 6,
    tabela: [
      ["KARDEŞLER ERKEK KUAFÖRÜ|Saç • Sakal • Damat Tıraşı", 0x123f7d],
      ["USTA MAKAS BERBER|Saç • Sakal", 0x2b2b30],
      ["SALON EMRE|Erkek Kuaförü", 0x39424e],
    ],
  },
  {
    ad: "kuafor",
    yan: "KUAFÖR",
    pay: 5,
    tabela: [
      ["SALON GÜLŞEN|Bayan Kuaförü • Gelin Başı", 0x8a2a5c],
      ["PIRILTI KUAFÖR|Saç • Makyaj • Manikür", 0x5d2a72],
      ["ELA GÜZELLİK SALONU|Cilt Bakımı", 0xa8567c],
    ],
  },
  {
    ad: "cay",
    yan: "ÇAY",
    pay: 5,
    tabela: [
      ["DOSTLAR ÇAY OCAĞI|Çay • Oralet • Tost", 0x0b5a33],
      ["ÇINARALTI KIRAATHANESİ|Oyun Salonu", 0x3b4a2a],
      ["DEMLİK ÇAY EVİ|Semaver Çay", 0x7d2318],
    ],
  },
  {
    ad: "lokanta",
    yan: "LOKANTA",
    pay: 6,
    tabela: [
      ["DOSTLAR LOKANTASI|Ev Yemekleri • Çorba", 0x9a3014],
      ["ANADOLU SOFRASI|Sulu Yemek • Izgara", 0x7c2614],
      ["HANIMELİ EV YEMEKLERİ|Mantı • Gözleme", 0xb35a2a],
    ],
  },
  {
    ad: "doner",
    yan: "DÖNER",
    pay: 5,
    tabela: [
      ["USTA DÖNERCİ|Et Döner • İskender • Ayran", 0xc2341a],
      ["LEZZET DÖNER DÜRÜM|Paket Servis", 0xd98a1e],
      ["MEŞHUR KÖŞE DÖNER|Odun Ateşinde", 0x8f1f16],
    ],
  },
  {
    ad: "pastane",
    yan: "PASTANE",
    pay: 4,
    tabela: [
      ["GÜLÜM PASTANESİ|Yaş Pasta • Baklava", 0xa23b62],
      ["ŞEKER PASTANESİ|Kuru Pasta • Dondurma", 0xc07a94],
      ["SARAY TATLISI|Baklava • Künefe", 0x7a5a12],
    ],
  },
  {
    ad: "kafe",
    yan: "CAFE",
    pay: 4,
    tabela: [
      ["KÖŞE KAHVE|Türk Kahvesi • Tatlı", 0x3a2a20],
      ["AVLU CAFE|Kahvaltı • Nargile", 0x2f4a48],
      ["FİNCAN|Kahve • Kitap", 0x5b3a26],
    ],
  },
  {
    ad: "kirtasiye",
    yan: "KIRTASİYE",
    pay: 4,
    tabela: [
      ["ÖZLEM KIRTASİYE|Fotokopi • Oyuncak", 0x0d6e73],
      ["KALEM KIRTASİYE|Okul • Büro", 0x1d4e9a],
      ["DEFTERDAR KIRTASİYE|Baskı • Cilt", 0x8a4a12],
    ],
  },
  {
    ad: "telefon",
    yan: "TELEFON",
    pay: 5,
    tabela: [
      ["CAN TELEFON|Tamir • Aksesuar", 0x2a2a2e],
      ["HAT İLETİŞİM|Kontör • Fatura • Tamir", 0x13508f],
      ["EKRAN TEKNİK SERVİS|Cep Telefonu Tamiri", 0x0f3a5c],
    ],
  },
  {
    ad: "tekel",
    yan: "TEKEL",
    pay: 3,
    tabela: [
      ["SAHİL TEKEL BAYİİ|Kuruyemiş • Meşrubat", 0x1a2f66],
      ["GECE TEKEL|Soğuk İçecek • Çerez", 0x3a1b52],
      ["KÖŞE BÜFE|Tost • Sigara • Kontör", 0xb0421a],
    ],
  },
  {
    ad: "petshop",
    yan: "PET SHOP",
    pay: 2,
    tabela: [
      ["PATİ PET SHOP|Mama • Kuaför", 0x2a7f86],
      ["CAN DOST PET|Yem • Akvaryum", 0x4c7a2a],
      ["MİNİK PATİLER|Veteriner Ürünleri", 0x9a5a1e],
    ],
  },
  {
    ad: "emlak",
    yan: "EMLAK",
    pay: 6,
    tabela: [
      ["YILDIZ EMLAK|Kiralık • Satılık", 0x1c2d4f],
      ["HALKALI GAYRİMENKUL|Konut • İşyeri", 0x7a1c22],
      ["ANAHTAR EMLAK|Ekspertiz • Kiralama", 0x2f5a3c],
    ],
  },
  {
    ad: "terzi",
    yan: "TERZİ",
    pay: 4,
    tabela: [
      ["USTA TERZİ|Tadilat Yapılır", 0x5d2a52],
      ["ALTIN İĞNE TERZİ|Dikiş • Paça • Fermuar", 0x34406a],
      ["PAK KURU TEMİZLEME|Lostra • Halı Yıkama", 0x1a6f9a],
    ],
  },
  {
    ad: "giyim",
    yan: "GİYİM",
    pay: 5,
    tabela: [
      ["MODA GÜL GİYİM|Tesettür • Abiye", 0x5a2346],
      ["ÇOCUK DÜNYASI|0-14 Yaş Giyim", 0xc9671e],
      ["TOPUK AYAKKABI|Kundura • Spor", 0x3d2c22],
    ],
  },
  {
    ad: "nalbur",
    yan: "NALBUR",
    pay: 4,
    tabela: [
      ["ÇEKİÇ NALBURİYE|Boya • Hırdavat • Elektrik", 0xc24a14],
      ["DEMİR HIRDAVAT|Anahtar Yapılır", 0x3c4a55],
      ["ÖZEN YAPI MARKET|Su Tesisatı • Boya", 0x1b5c8a],
    ],
  },
  {
    ad: "kuruyemis",
    yan: "ÇEREZ",
    pay: 3,
    tabela: [
      ["ÇITIR KURUYEMİŞ|Leblebi • Fındık • Kahve", 0x8a5a14],
      ["AKTAR ŞİFALI OTLAR|Baharat • Bitki Çayı", 0x3f6a2a],
      ["ANTEP DÜNYASI|Fıstık • Lokum", 0x5a7a1c],
    ],
  },
  {
    ad: "tamir",
    yan: "OTO SERVİS",
    pay: 0,
    tabela: [
      ["MERKEZ OTO SERVİS|Motor • Fren • Balata", 0x1f3a5c],
      ["USTA OTO TAMİR|Rot • Balans • Lastik", 0x8c1c1c],
      ["KARDEŞLER OTO ELEKTRİK|Akü • Klima", 0xb5821a],
    ],
  },
  {
    ad: "yikama",
    yan: "OTO YIKAMA",
    pay: 0,
    tabela: [
      ["PIRIL OTO YIKAMA|İç • Dış • Motor", 0x1d6fa8],
      ["KÖPÜK OTO KUAFÖR|Pasta • Cila", 0x2a8a9a],
      ["DAMLA OTO YIKAMA|Halı Yıkama", 0x255a9a],
    ],
  },
];
/** Tabela numarasina gore butun tabelalar: [ad|alt, renk, tur]. */
export const TABELALAR: [string, number, number][] = TURLER.flatMap((t, i) =>
  t.tabela.map(([ad, r]): [string, number, number] => [ad, r, i]),
);
const ILK = TURLER.map((_, i) => TABELALAR.findIndex((q) => q[2] === i)),
  TOPLAM = TURLER.reduce((t, q) => t + q.pay, 0);

/** Tur biliniyorsa o turden, bilinmiyorsa paylara gore bir tabela; `once` verilirse ayni tur yan yana gelmez. */
export function tabelaSec(r: number, r2: number, tur?: number, once?: number): number {
  let t = tur ?? -1;
  if (t < 0) {
    let x = r * TOPLAM;
    t = TURLER.findIndex((q) => (x -= q.pay) < 0);
    if (t === once) t = (t + 1) % (TURLER.length - 2);
  }
  return ILK[t] + Math.min(TURLER[t].tabela.length - 1, Math.floor(r2 * TURLER[t].tabela.length));
}

const OSM: Record<string, string> = {
  "shop=supermarket": "market",
  "shop=department_store": "giyim",
  "shop=variety_store": "market",
  "shop=convenience": "bakkal",
  "shop=kiosk": "tekel",
  "shop=alcohol": "tekel",
  "shop=bakery": "firin",
  "shop=pastry": "pastane",
  "shop=confectionery": "pastane",
  "shop=butcher": "kasap",
  "shop=greengrocer": "manav",
  "shop=hairdresser": "berber",
  "shop=beauty": "kuafor",
  "shop=stationery": "kirtasiye",
  "shop=books": "kirtasiye",
  "shop=mobile_phone": "telefon",
  "shop=telecommunication": "telefon",
  "shop=electronics": "telefon",
  "shop=pet": "petshop",
  "shop=tailor": "terzi",
  "shop=dry_cleaning": "terzi",
  "shop=laundry": "terzi",
  "shop=clothes": "giyim",
  "shop=shoes": "giyim",
  "shop=doityourself": "nalbur",
  "shop=hardware": "nalbur",
  "shop=nuts": "kuruyemis",
  "shop=herbalist": "kuruyemis",
  "shop=car_repair": "tamir",
  "shop=tyres": "tamir",
  "shop=car_parts": "tamir",
  "amenity=pharmacy": "eczane",
  "amenity=cafe": "kafe",
  "amenity=restaurant": "lokanta",
  "amenity=fast_food": "doner",
  "amenity=car_wash": "yikama",
  "office=estate_agent": "emlak",
};
/** OSM etiketinden dukkan turunun sirasi; karsiligi yoksa undefined. */
export function osmTuru(e: Record<string, string>): number | undefined {
  for (const k of ["shop", "amenity", "office"]) {
    const t = OSM[`${k}=${e[k]}`];
    if (t) return TURLER.findIndex((q) => q.ad === t);
  }
}

export const APARTMANLAR = [
  "GÜNEŞ",
  "ÇINAR",
  "HUZUR",
  "YILDIZ",
  "DEFNE",
  "ERGUVAN",
  "PAPATYA",
  "KARDEŞLER",
  "ÖZGÜR",
  "MANOLYA",
  "SEDİR",
  "BAHAR",
  "GÖKKUŞAĞI",
  "LALE",
  "ŞAFAK",
  "MENEKŞE",
  "UMUT",
  "BARIŞ",
  "ZÜMRÜT",
  "AKASYA",
  "YAKAMOZ",
  "İNCİ",
  "GÜLİSTAN",
  "ÇAĞDAŞ",
  "DOSTLUK",
  "PINAR",
  "SÜMBÜL",
  "TURKUAZ",
  "ZAMBAK",
  "IHLAMUR",
  "ŞELALE",
  "GÜVEN",
].map((ad, i) => `${ad} APT.|No: ${((i * 37) % 118) + 1}`);

/** baslik | alt yazi | zemin | vurgu. Isletmelerin hepsi uydurmadir. */
export const REKLAMLAR = [
  "BEREKET MARKET|Haftanın indirimi: Domates 24,90 TL|#b3202a|#ffd54a",
  "ÇINARLI BAHÇE EVLERİ|2+1 ve 3+1 daireler, hemen teslim|#1d4b3a|#f0d9a0",
  "DEMLİK ÇAY|Tavşan kanı, her demde|#7d2318|#ffffff",
  "YILDIZ SÜRÜCÜ KURSU|B sınıfı kayıtlar başladı|#16356b|#ffcf3f",
  "KÖŞE KAHVE|Kahvenin yanına sıcak künefe|#3a2a20|#f2c98a",
  "ÖZLEM KIRTASİYE|Okula hazır mıyız?|#0d6e73|#ffe27a",
  "MERKEZ OTO SERVİS|Kış bakımı: antifriz, balata, lastik|#22272e|#ff9d2e",
  "LEZZET DÖNER|İkinci dürüm yarı fiyatına|#c2341a|#fff1c9",
];
