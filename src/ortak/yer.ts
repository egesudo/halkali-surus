// Gercek isletmelerin kaydi: nereden bilindigi ve adlarin karsilastirilmasi.

/** Oncelik sirasiyla: yerinde dogrulanan, OpenStreetMap, acik isletme verisi, kuralla uretilen. */
export const KAYNAKLAR = ["gozlem", "osm", "acik", "tahmin"] as const;
export type Kaynak = (typeof KAYNAKLAR)[number];
/** t: ortak/dukkan.ts'teki tur, b: bina, k: KAYNAKLAR sirasi. Zincir markanin adi yazilmaz. */
export interface YerKaydi {
  t: number;
  b: number;
  k: number;
  ad?: string;
}

/** Kucuk ve sade harf: "ÇAĞRI Market" -> "cagri market". */
export const sadeHarf = (s: string) =>
  s
    .toLocaleLowerCase("tr")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
/** Ayirt etmeyen sozcukler: tur, semt, sirket eki. */
const BOS = new Set(
  (
    "eczane eczanesi pharmacy market marketi gida bakkal firin firini unlu mamulleri pastane pastanesi pastahanesi kasap kasabi manav " +
    "kuafor kuaforu berber salon salonu erkek bayan guzellik cafe kafe kahve coffee restaurant restoran lokanta lokantasi doner kebap " +
    "emlak gayrimenkul giyim telefon iletisim kirtasiye tekel bayi bayii bufe oto servis yikama tamir petshop pet shop veteriner " +
    "halkali atakent kucukcekmece istanbul merkez subesi sube ve the"
  ).split(" "),
);
/** Adin ayirt eden sozcukleri; hicbiri kalmazsa bos. */
export const ozAd = (s: string) =>
  sadeHarf(s)
    .split(" ")
    .filter((w) => w && !BOS.has(w));
