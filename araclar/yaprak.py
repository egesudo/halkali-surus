"""Agac tacinin yaprak obegi dokusu: Poly Haven tree_small_02 yaprak fotografindan (CC0) kesilen yapraklar dallara dizilir.
Kullanim: python3 araclar/yaprak.py veri/onbellek/tree_small_02_leaves_diff_1k.jpg public/varlik/doku/yaprak.webp
2 x 2 goz: uc genis yaprakli obek ve bir cam ignesi obegi."""
import math, random, sys
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

K = 512
kaynak = Image.open(sys.argv[1]).convert("RGB")
o = kaynak.size[0] / 1024
# Fotograftaki yapraklar: merkez, uzunluk, genislik, sap yonunun acisi (derece)
YAPRAK = [
    (128, 99, 118, 66, 18), (107, 240, 136, 76, -22), (137, 374, 134, 76, -18), (119, 510, 102, 60, -10),
    (121, 656, 136, 76, -22), (150, 792, 136, 72, -16), (139, 928, 112, 62, -8), (302, 326, 92, 62, 14),
    (328, 468, 146, 78, 8), (345, 594, 138, 78, -10), (340, 822, 138, 74, 6), (362, 950, 134, 80, -8),
    (314, 218, 100, 56, 2), (642, 482, 112, 70, 4), (802, 402, 120, 66, 172), (792, 534, 108, 62, 176),
]


def kes(x, z, u, g, a):
    """Yapragi sapi saga gelecek bicimde, fotograftan yaprak bicimli maskeyle alir."""
    r = u * 0.75
    p = kaynak.crop([int(v * o) for v in (x - r, z - r, x + r, z + r)]).resize((300, 300), Image.LANCZOS).rotate(a, Image.BICUBIC)
    m, q = Image.new("L", (600, 600), 0), []
    L, G = 0.93 * u / (2 * r) * 600, 0.86 * g / (2 * r) * 600
    for i in range(41):
        t = i / 40
        q.append((300 - L / 2 + L * t, 300 - G / 2 * math.sin(math.pi * t ** 0.92) ** 0.8))
    q += [(px, 600 - py) for px, py in reversed(q)]
    ImageDraw.Draw(m).polygon(q, fill=255)
    p.putalpha(m.resize((300, 300), Image.LANCZOS))
    return p


sprite = [kes(*y) for y in YAPRAK]


def obek(tohum):
    r = random.Random(tohum)
    c = Image.new("RGBA", (K, K), (0, 0, 0, 0))
    ciz = ImageDraw.Draw(c)
    uc = []
    for d in range(9):
        a = math.pi / 2 + (d - 4) * 0.36 + r.uniform(-0.1, 0.1)
        L = K * (0.42 if 2 <= d <= 6 else 0.36) * r.uniform(0.85, 1.1)
        x0, z0, son = K / 2, K * 0.56, None
        for i in range(1, 9):
            t = i / 8
            x, z = x0 + math.cos(a + (t - 0.5) * 0.3) * L * t, z0 - math.sin(a) * L * t * 0.98
            if son:
                ciz.line([son, (x, z)], fill=(74, 62, 44, 255), width=max(2, int(6 * (1 - t))))
            son = (x, z)
            for w in (-1, 1):
                uc.append((x, z, a + w * r.uniform(0.5, 1.15), t))
    # Asagi sarkan kisa dallar: obek daire bicimine yaklasir
    for d in range(150):
        a = r.uniform(0, math.tau)
        L = K * 0.36 * math.sqrt(r.random())
        uc.append((K / 2 + math.cos(a) * L, K * 0.52 - math.sin(a) * L, a + r.uniform(-0.6, 0.6), 0.4))
    r.shuffle(uc)
    n = len(uc)
    for i, (x, z, a, t) in enumerate(uc):
        y = r.choice(sprite)
        b = int(r.uniform(62, 90))
        f = i / n
        y = ImageEnhance.Brightness(y).enhance(0.62 + 0.62 * f + r.uniform(-0.06, 0.06))
        y = y.resize((b, int(b * r.uniform(0.75, 1.0))), Image.LANCZOS)
        # Sap daldadir: yaprak disari uzanir
        y = y.rotate(math.degrees(a) + 180, Image.BICUBIC, expand=True)
        px, pz = x + math.cos(a) * b * 0.36, z - math.sin(a) * b * 0.36
        px, pz = min(K - b * 0.55, max(b * 0.55, px)), min(K - b * 0.55, max(b * 0.55, pz))
        c.alpha_composite(y, (max(0, int(px - y.width / 2)), max(0, int(pz - y.height / 2))))
    return c


def igne(tohum):
    r = random.Random(tohum)
    B = 2
    c = Image.new("RGBA", (K * B, K * B), (0, 0, 0, 0))
    ciz = ImageDraw.Draw(c)
    demet = []
    for d in range(64):
        a, L = d * 2.4 + r.uniform(-0.3, 0.3), K * B * 0.33 * (d / 64) ** 0.5
        demet.append((K * B / 2 + math.cos(a) * L, K * B * 0.5 - math.sin(a) * L, a))
    demet.sort(key=lambda q: -math.hypot(q[0] - K * B / 2, q[1] - K * B / 2) + r.uniform(-120, 120))
    for i, (x, z, a) in enumerate(demet):
        f = i / len(demet)
        for j in range(74):
            b = a + r.gauss(0, 0.85)
            L = K * B * r.uniform(0.09, 0.165)
            k = 0.5 + 0.6 * f + r.uniform(-0.12, 0.12)
            ciz.line(
                [(x, z), (x + math.cos(b) * L, z - math.sin(b) * L)],
                fill=(int(66 * k), int(92 * k), int(48 * k), 255),
                width=r.choice((4, 5, 6)),
            )
    return c.resize((K, K), Image.LANCZOS)


atlas = Image.new("RGBA", (2 * K, 2 * K), (0, 0, 0, 0))
for i, g in enumerate([obek(3), obek(11), obek(29), igne(5)]):
    atlas.paste(g, (i % 2 * K, i // 2 * K))
# Saydam yerlerin rengi komsu yapraktan yayilir: kuculunce kenar kararmaz
rgb, a = atlas.convert("RGB"), atlas.getchannel("A")
dolgu = Image.composite(rgb, Image.new("RGB", atlas.size), a)
top, agir = dolgu, a
for s in (3, 8, 20, 48):
    b, w = dolgu.filter(ImageFilter.GaussianBlur(s)), a.filter(ImageFilter.GaussianBlur(s))
    pb, pw, pt = b.load(), w.load(), top.load()
    if s == 3:
        top = dolgu.copy()
        pt = top.load()
        dolu = a.copy()
        pd = dolu.load()
    for y in range(atlas.height):
        for x in range(atlas.width):
            if pd[x, y] < 200 and pw[x, y] > 10:
                k = 255 / pw[x, y]
                pt[x, y] = tuple(min(255, int(v * k)) for v in pb[x, y])
                pd[x, y] = 255
kalan = Image.new("RGB", atlas.size, (62, 80, 44))
top = Image.composite(top, kalan, dolu)
top.putalpha(a)
top.save(sys.argv[2], "WEBP", quality=82, alpha_quality=90, exact=True, method=6)
n = sum(1 for v in a.get_flattened_data() if v > 100) / (4 * K * K)
print(f"yaprak: doluluk %{n * 100:.0f}")
