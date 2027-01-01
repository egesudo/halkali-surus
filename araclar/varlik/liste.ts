export type Lisans = "CC0" | "MIT" | "CC-BY";
export interface Varlik {
  ad: string;
  tur?: "doku" | "insan" | "arac" | "gok" | "agac" | "esya";
  kaynak: string;
  lisans: Lisans;
  yazar: string;
  not?: string;
  ucgen?: number;
  dosyalar: { yuksek: string[]; dusuk: string[] };
}

/** Kaynagi, yazari veya izinli lisansi olmayan kayitlarin aciklamasi. */
export function denetle(l: Varlik[]): string[] {
  return l.flatMap((v) => [
    ...(/^https:\/\//.test(v.kaynak) ? [] : [`${v.ad}: kaynak yok`]),
    ...(v.yazar ? [] : [`${v.ad}: yazar yok`]),
    ...(["CC0", "MIT", "CC-BY"].includes(v.lisans) ? [] : [`${v.ad}: izinsiz lisans`]),
  ]);
}

/** Poly Haven yuzeyleri; boy: [yuksek, dusuk] piksel. */
export const DOKULAR: { ad: string; id: string; boy: [number, number] }[] = [
  { ad: "asfalt", id: "asphalt_02", boy: [2048, 1024] },
  { ad: "asfalt_eski", id: "asphalt_06", boy: [1024, 512] },
  { ad: "parke", id: "concrete_pavers_02", boy: [2048, 1024] },
  { ad: "kilit_tas", id: "interlocking_concrete_pavers", boy: [1024, 512] },
  { ad: "siva", id: "painted_plaster_wall", boy: [1024, 512] },
  { ad: "siva_gri", id: "grey_plaster_02", boy: [1024, 512] },
  { ad: "siva_hasarli", id: "damaged_plaster", boy: [1024, 512] },
  { ad: "kiremit", id: "clay_roof_tiles_02", boy: [1024, 512] },
  { ad: "beton", id: "concrete_wall_004", boy: [1024, 512] },
  { ad: "toprak", id: "sparse_grass", boy: [1024, 512] },
];
export const GOK = "kloofendal_48d_partly_cloudy_puresky";
export const ESYALAR: { ad: string; id: string; oran: [number, number] }[] = [
  { ad: "bariyer", id: "concrete_road_barrier", oran: [0.03, 0.01] },
];
export const INSANLAR: { ad: string; yol: string; cins: "m" | "f"; yas: "yetiskin" | "yasli" | "cocuk" }[] = [
  { ad: "esarpli", yol: "Adults/Female_Adult_06", cins: "f", yas: "yetiskin" },
  { ad: "hirkali", yol: "Adults/Female_Adult_09", cins: "f", yas: "yetiskin" },
  { ad: "ceketli", yol: "Adults/Female_Adult_14", cins: "f", yas: "yetiskin" },
  { ad: "genc_kadin", yol: "Adults/Female_Adult_05", cins: "f", yas: "yetiskin" },
  { ad: "takim_elbiseli", yol: "Adults/Male_Adult_03", cins: "m", yas: "yasli" },
  { ad: "montlu", yol: "Adults/Male_Adult_07", cins: "m", yas: "yetiskin" },
  { ad: "yelekli", yol: "Adults/Male_Adult_13", cins: "m", yas: "yasli" },
  { ad: "genc_erkek", yol: "Adults/Male_Adult_20", cins: "m", yas: "yetiskin" },
  { ad: "esarpli_genc", yol: "Children/Female_Child_02", cins: "f", yas: "cocuk" },
  { ad: "erkek_cocuk", yol: "Children/Male_Child_01", cins: "m", yas: "cocuk" },
];
export const HAREKETLER: Record<string, string> = {
  m_yuru: "xy/m_walk_neutral",
  f_yuru: "xy/f_walk_neutral",
  m_yavas: "xy/m_walk_slow_01",
  m_kos: "xy/m_run_neutral",
  f_kos: "xy/f_run_neutral",
  m_dur: "static/m_idle_neutral_01",
  f_dur: "static/f_idle_neutral_01",
  m_otur: "static/m_sit_chair_idle_neutral_01",
  f_otur: "static/f_sit_chair_idle_neutral_01",
  m_konus: "static/m_gestic_talk_neutral_02",
  f_konus: "static/f_gestic_talk_neutral_02",
  m_dinle: "static/m_gestic_listen_accept_01",
  f_dinle: "static/f_gestic_listen_accept_01",
  m_telefon: "static/m_cell_phone_textmessage",
  f_telefon: "static/f_cell_phone_textmessage",
  m_telefonda: "static/m_cell_phone_talk_01",
  f_telefonda: "xyz/f_cell_phone_talk_01",
  m_bekle: "static/m_idle_waiting_01",
  f_bekle: "static/f_idle_waiting_01",
  m_bak: "static/m_idle_look_around_01",
  f_bak: "static/f_idle_look_around_01",
};
