// Kavsaktaki butun tabela, afis ve trafik levhalarinin tek dokudaki yeri. Hepsi kodla cizilir, fotograf kullanilmaz.
/** Dokunun boyu, piksel. */
export const LEVHA_BOY = [2048, 2048] as const;
/** Ad -> x, y, en, boy (piksel). */
export const LEVHA_YERI = {
  cavus: [0, 0, 1280, 112],
  can: [1288, 0, 640, 104],
  canIns: [1960, 0, 88, 720],
  asgun: [1864, 112, 88, 720],
  sok: [0, 120, 560, 300],
  sokPano: [568, 120, 480, 400],
  taze: [1056, 120, 400, 400],
  hesapli: [1464, 120, 392, 400],
  guvenilir: [0, 528, 392, 400],
  doner: [400, 528, 512, 300],
  yemek: [920, 528, 660, 260],
  yemekDik: [1588, 528, 130, 800],
  kart: [1728, 840, 320, 300],
  hediyelik: [400, 836, 512, 160],
  afis: [0, 936, 360, 800],
  dilim: [1188, 796, 320, 320],
  saglikli: [368, 1004, 600, 232],
  mez: [976, 1124, 604, 300],
  dekor: [368, 1244, 600, 180],
  girilmez: [368, 1432, 256, 256],
  sagaDonulmez: [632, 1432, 256, 256],
  tekYon: [896, 1432, 320, 128],
  okulYazi: [1224, 1432, 300, 60],
  kirmiziP: [1224, 1500, 96, 130],
  semsiye: [1536, 1432, 512, 512],
  bilgi: [0, 1744, 220, 304],
  tadilat: [228, 1744, 420, 200],
  perde: [656, 1696, 320, 300],
  semsiyeEtek: [984, 1620, 512, 80],
  adArifbey: [984, 1710, 320, 128],
  adKaradut: [984, 1846, 320, 128],
} as const satisfies Record<string, readonly [number, number, number, number]>;
export type LevhaAdi = keyof typeof LEVHA_YERI;
