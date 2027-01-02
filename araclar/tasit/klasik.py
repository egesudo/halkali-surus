# Oyuncunun ana araci: 1964 model, ustu acik, iki kapili buyuk Amerikan arabasi. Gercek olculer: 5,68 x 2,02 m, dingil 3,29 m.
# Govde, kose yaricapli enine kesitlerden orulur; izgara, tampon ve citalar yol boyunca supurulen kesitlerdir.
from kaporta import *

def koseli(p, n=3):
    """(x, y, yaricap) kirik cizgisinin koselerini yuvarlar; nokta sayisi hep ayni kalir."""
    c = []
    for i, (x, y, r) in enumerate(p):
        if i in (0, len(p) - 1) or r <= 0: c.append((x, y)); continue
        a, b = np.array(p[i - 1][:2]), np.array(p[i + 1][:2]); o = np.array((x, y)); u, v = a - o, b - o; lu, lv = np.linalg.norm(u), np.linalg.norm(v); d = min(r, lu * 0.48, lv * 0.48)
        q, w = o + u / max(lu, 1e-6) * d, o + v / max(lv, 1e-6) * d
        for k in range(n + 1): t = k / n; c.append(tuple((1 - t) ** 2 * q + 2 * t * (1 - t) * o + t * t * w))
    return c

ON, ARKA, TY = 1.95, -1.34, 0.345
class Acik(Govde):
    """f: taban, m: yan cita hizasi (en genis yer), e: camurluk sirti, ew: sirtin ic kenari (en orani), v: sirtin dibi, h: kaput/bagaj ortasi, hw: kaputun omzu."""
    def __init__(s, z0, z1, **k):
        for a, l in k.items(): setattr(s, a, pchip(l))
        s.z0, s.z1, s.ty = z0, z1, TY; zs = [z0, z0 + 0.012, z0 + 0.03]; z = z0 + 0.06
        while z < z1 - 0.05: zs.append(z); z += 0.045
        zs += [z1 - 0.03, z1 - 0.012, z1]; bm = bmesh.new(); sira = []
        for z in zs:
            W, f, m, e, ew, v, h, hw = (q(z) for q in (s.W, s.f, s.m, s.e, s.ew, s.v, s.h, s.hw)); g = W * ew
            p = koseli([(0, f, 0), (W * 0.80, f, 0.04), (W * 0.945, f + 0.045, 0.05), (W * 0.985, m - 0.07, 0.10), (W, m, 0.012), (W * 0.978, m + 0.035, 0.03), (W * 0.958, (m + e) / 2 + 0.03, 0.12), (W * 0.972, e - 0.035, 0.03), (W * 0.955, e, 0.014), (g, e - 0.008, 0.02), (g - 0.045, v, 0.04), (W * hw, h - 0.022, 0.06), (W * hw * 0.5, h - 0.004, 0.12), (0, h, 0)])
            sira.append([bm.verts.new(B(x, y, z)) for x, y in p + [(-x, y) for x, y in p[-2:0:-1]]])
        n = len(sira[0]); k2 = n // 2
        for a, b in zip(sira, sira[1:]):
            for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
        for l, ters in ((sira[0], True), (sira[-1], False)):
            for i in range(k2):
                q = [l[i], l[i + 1], l[(n - i - 1) % n], l[(n - i) % n]]; q = [v for j, v in enumerate(q) if v not in q[:j]]
                if len(q) > 2: bm.faces.new(q if ters else q[::-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); s.o = nesne('govde', bm); s.bm = bmesh.new(); s.bm.from_mesh(s.o.data); s.bm.normal_update()
    def sekil(s, f):
        for v in s.bm.verts: v.co = B(*f(*O(v.co)))
        s.bm.normal_update()
    def kes(s, *nesneler):
        """Kati nesneleri govdeden cikarir; acilan yuzler kesicinin malzemesini alir."""
        s.bm.to_mesh(s.o.data); s.bm.free()
        for c in nesneler:
            m = s.o.modifiers.new('b', 'BOOLEAN'); m.object = c; m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; uygula(s.o); bpy.data.objects.remove(c)
        s.bm = bmesh.new(); s.bm.from_mesh(s.o.data); s.bm.normal_update()

def kati(ad, yap):
    p = Parcalar(); yap(p); bmesh.ops.remove_doubles(p.bm, verts=p.bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(p.bm, faces=p.bm.faces); return nesne(ad, p.bm)
def prizma(p, cok, y0, y1, ad, ic=1.0, n=4):
    """(x, z) cokgeni y0'dan y1'e uzatir; ic: tabandaki daralma."""
    c = [v for v in koseli([(a, b, 0.12) for a, b in cok[-1:] + cok + cok[:1]], n)][1:-1]; A = [p.bm.verts.new(B(x * ic, y0, z * ic)) for x, z in c]; U = [p.bm.verts.new(B(x, y1, z)) for x, z in c]; k = len(c)
    for i in range(k): p.bm.faces.new((A[i], A[(i + 1) % k], U[(i + 1) % k], U[i])).material_index = M(ad)
    p.bm.faces.new(A[::-1]).material_index = M(ad); p.bm.faces.new(U).material_index = M(ad)

def supur(p, yol, kesit, ad, olcek=None):
    """Kesiti (disa, yukari) yatay izdusumde yola dik tutarak supurur; iki ucu kapali kati."""
    h = []; n = len(kesit)
    for i, (x, y, z) in enumerate(yol):
        a, b = yol[max(0, i - 1)], yol[min(len(yol) - 1, i + 1)]; tx, tz = b[0] - a[0], b[2] - a[2]; L = math.hypot(tx, tz) or 1; nx, nz = tz / L, -tx / L; k = olcek[i] if olcek else 1
        h.append([p.bm.verts.new(B(x + nx * d * k, y + u * k, z + nz * d * k)) for d, u in kesit])
    for a, b in zip(h, h[1:]):
        for k in range(n): p.bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k])).material_index = M(ad)
    p.bm.faces.new(h[0][::-1]).material_index = M(ad); p.bm.faces.new(h[-1]).material_index = M(ad)
def ara(yol, adim=0.04):
    """Yolu esit araliklarla ornekler ve koselerini yumusatir."""
    q = []
    for a, b in zip(yol, yol[1:]):
        n = max(1, round(math.dist(a, b) / adim)); q += [tuple(a[j] + (b[j] - a[j]) * i / n for j in range(3)) for i in range(n)]
    q.append(yol[-1])
    for _ in range(3): q = [q[0]] + [tuple((q[i - 1][j] + 2 * q[i][j] + q[i + 1][j]) / 4 for j in range(3)) for i in range(1, len(q) - 1)] + [q[-1]]
    return q
def iki(yol): return [(-x, y, z) for x, y, z in yol[:0:-1]] + list(yol) if abs(yol[0][0]) < 1e-6 else yol
def dikdortgen(w, h, r=0.01, n=3):
    a, b = w / 2, h / 2; return [(sx * (a - r) + r * math.cos(t), sy * (b - r) + r * math.sin(t)) for sx, sy, t0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for t in [math.radians(t0 + 90 * i / n) for i in range(n + 1)]]
BURUN = lambda x: 2.80 - 0.10 * abs(x) ** 1.3 - 0.30 * max(0, abs(x) - 0.93) * 3
IZGARA = lambda x: 2.850 - 0.18 * abs(x)
def jant(ad, r, en, jr):
    """Beyaz yanakli lastik, derin krom jant, ince teller ve gobek. Dis yuz +x."""
    p = Parcalar(); h = en / 2; o = r - 0.012
    p.torna([(jr, -h * 0.86), (r * 0.6 + jr * 0.4, -h * 1.02), (o - 0.01, -h * 0.9), (r, -h * 0.68), (r, -h * 0.2), (r - 0.007, -h * 0.18), (r - 0.007, -h * 0.1), (r, -h * 0.08), (r, h * 0.08), (r - 0.007, h * 0.1), (r - 0.007, h * 0.18), (r, h * 0.2), (r, h * 0.68), (o - 0.008, h * 0.88), (o - 0.030, h * 0.985), (jr + 0.052, h * 1.03), (jr + 0.0515, h * 1.045), (jr + 0.030, h * 1.05), (jr + 0.0295, h * 1.03), (jr + 0.010, h * 0.98), (jr, h * 0.86)], (0, 0, 0), 'x', ['lastik'] * 16 + ['beyaz'] + ['lastik'] * 3, 56)
    p.torna([(jr + 0.006, h * 0.84), (jr + 0.007, h * 0.97), (jr - 0.004, h * 0.99), (jr - 0.012, h * 0.90), (jr - 0.020, h * 0.3), (jr - 0.030, -h * 0.05), (jr - 0.040, -h * 0.15), (0.06, -h * 0.10)], (0, 0, 0), 'x', ['krom'] * 6 + ['metal'], 56)
    for i in range(40):
        a = i * 2 * math.pi / 40; s = 0.16 if i % 2 else -0.16; u = (h * 0.52 if i % 4 < 2 else h * 0.2)
        p.boru([(u, 0.040 * math.cos(a), 0.040 * math.sin(a)), (h * 0.16, (jr - 0.022) * math.cos(a + s), (jr - 0.022) * math.sin(a + s))], 0.0028, 'krom', 4, False)
    p.torna([(0.055, -h * 0.1), (0.050, h * 0.25), (0.048, h * 0.60), (0.040, h * 0.70), (0.034, h * 0.72), (0.030, h * 0.82), (0.018, h * 0.90), (0, h * 0.91)], (0, 0, 0), 'x', ['krom'] * 4 + ['altin'] * 3, 28)
    for i in range(3): a = i * 2 * math.pi / 3; p.kutu(0.012, 0.05, 0.018, h * 0.74, 0.042 * math.cos(a), 0.042 * math.sin(a), 'krom', 0.004, don=(a, 0, 0), seg=1)
    return p.tek(ad)

KAPI_Z = (-0.80, 0.68)
def kapiSiniri(): return ((0, 0, KAPI_Z[0]), (0, 0, 1)), ((0, 0, KAPI_Z[1]), (0, 0, 1)), ((0, 0.24, 0), (0, 1, 0))
def motor(p):
    """Kaput kopunca gorunen motor bolmesi: koyu tekne, V8 blok, kapak, hava suzgeci, aku, radyator."""
    p.kutu(1.22, 0.02, 1.62, 0, 0.48, 1.87, 'plastik')
    for yn in (1, -1): p.kutu(0.02, 0.40, 1.62, yn * 0.605, 0.68, 1.87, 'plastik')
    p.kutu(1.22, 0.42, 0.02, 0, 0.69, 1.06, 'plastik'); p.kutu(1.00, 0.34, 0.05, 0, 0.68, 2.62, 'metal', 0.01)
    p.kutu(0.36, 0.26, 0.72, 0, 0.62, 1.80, 'metal', 0.03)
    for yn in (1, -1): p.kutu(0.16, 0.09, 0.66, yn * 0.225, 0.775, 1.80, 'krom', 0.025, don=(0, 0, yn * 0.5)); p.boru([(yn * 0.33, 0.68, 2.05), (yn * 0.37, 0.60, 1.75), (yn * 0.36, 0.52, 1.35)], 0.035, 'metal', 8)
    p.torna([(0, 0.075), (0.16, 0.075), (0.175, 0.06), (0.175, 0), (0, 0)], (0, 0.805, 1.82), 'y', 'plastik', 28); p.torna([(0.02, 0), (0.014, 0.015), (0, 0.016)], (0, 0.88, 1.82), 'y', 'krom', 10)
    p.torna([(0, 0.02), (0.17, 0.02), (0.17, 0), (0, 0)], (0, 0.68, 2.44), 'z', 'metal', 24); p.boru([(0.10, 0.80, 2.14), (0.16, 0.83, 2.38), (0.18, 0.80, 2.58)], 0.026, 'plastik', 8)
    p.kutu(0.18, 0.20, 0.26, -0.46, 0.62, 2.36, 'plastik', 0.012); p.kutu(0.14, 0.14, 0.14, 0.48, 0.70, 1.18, 'metal', 0.02)

def deville():
    F, R = 2.80, -2.86
    g = Acik(R, F, W=[(R, 0.955), (-2.5, 0.985), (-1.6, 1.0), (0, 1.005), (1.4, 1.005), (2.4, 0.995), (F, 0.975)],
             f=[(R, 0.36), (-2.3, 0.27), (-1.7, 0.185), (1.3, 0.175), (2.3, 0.25), (F, 0.40)],
             m=[(R, 0.600), (-1.34, 0.628), (0, 0.680), (1.2, 0.724), (F, 0.745)],
             e=[(R, 1.005), (-2.5, 1.018), (-1.7, 0.990), (-0.9, 0.955), (0.2, 0.945), (1.2, 0.945), (2.3, 0.940), (F, 0.928)],
             ew=[(R, 0.915), (-2.2, 0.905), (-1.5, 0.87), (-0.8, 0.84), (0.7, 0.82), (1.6, 0.76), (F, 0.72)],
             v=[(R, 0.845), (-2.3, 0.880), (-1.6, 0.910), (-0.8, 0.932), (0.8, 0.937), (1.6, 0.925), (F, 0.885)],
             h=[(R, 0.855), (-2.6, 0.900), (-1.7, 0.950), (-0.8, 0.970), (0.7, 0.995), (1.0, 1.002), (1.8, 0.994), (2.5, 0.960), (F, 0.915)],
             hw=[(R, 0.74), (-1.5, 0.74), (0.5, 0.70), (1.4, 0.62), (F, 0.58)])
    def sekil(x, y, z):
        if z > 2.2: t = (z - 2.2) / (F - 2.2); z -= t * t * (F - BURUN(x) + 0.05 * max(0, (0.80 - y) / 0.4))
        if z < -2.3: t = (-2.3 - z) / (-2.3 - R); z += t * t * (0.06 * (abs(x) / 0.96) ** 3 + 0.10 * max(0, (y - 0.55) / 0.43) + 0.05 * max(0, (0.5 - y) / 0.2))
        return x, y, z
    g.sekil(sekil)
    # Burun ve arka panel icerlek: boyali cerceve, koyu dip
    for yn in (1, -1):
        yuz = [f for f in g.bm.faces if O(f.normal)[2] * yn > 0.55 and O(f.calc_center_median())[2] * yn > 2.45]
        for f in yuz: f.material_index = M('fitil')
        bmesh.ops.inset_region(g.bm, faces=yuz, thickness=0.022, depth=0, use_even_offset=False, use_boundary=True)
        for f in {h for q in yuz for e in q.edges for h in e.link_faces} - set(yuz): f.material_index = 0
        for f in bmesh.ops.inset_region(g.bm, faces=yuz, thickness=0.001, depth=-0.055, use_even_offset=False, use_boundary=True)['faces']: f.material_index = M('fitil')
        g.bm.normal_update()
    def kabin(p): prizma(p, [(0.80, 0.62), (-0.80, 0.62), (-0.80, -1.50), (0.80, -1.50)], 0.44, 1.3, 'ic')
    kesici = [kati('k', kabin)]
    for yn in (1, -1):
        kesici.append(kati('k', lambda p: p.torna([(0, 0), (0.378, 0), (0.378, 0.6), (0, 0.6)], (yn * 0.62 if yn > 0 else -1.22, TY - 0.012, ON), 'x', 'plastik', 64)))
        # Arka camurluk tekerin ustunu orter: disarida basik kemer, icerde tam davlumbaz
        kesici.append(kati('k', lambda p: p.torna([(0, 0), (0.40, 0), (0.40, 0.34), (0, 0.34)], (yn * 0.60 if yn > 0 else -0.94, TY, ARKA), 'x', 'plastik', 64)))
        def basik(p):
            p.torna([(0, 0), (0.43, 0), (0.43, 0.5), (0, 0.5)], (yn * 0.80 if yn > 0 else -1.30, 0, 0), 'x', 'plastik', 64)
            for v in p.bm.verts: x, y, z = O(v.co); v.co = B(x, 0.25 + y * (0.76 if y > 0 else 1), ARKA + z)
        kesici.append(kati('k', basik))
    g.kes(*kesici)
    # Kapi ve kaput govdeden derz boyunca ayrilir
    g.bm.faces.layers.int.new('parca')
    for yn, ad in ((1, 'solKapi'), (-1, 'sagKapi')):
        KAPI = lambda x, y, z: x * yn > 0.70 and 0.24 < y < 1.05 and KAPI_Z[0] < z < KAPI_Z[1]
        dilimle(g.bm, lambda x, y, z: x * yn > 0.6 and -1.2 < z < 1.2, *kapiSiniri()); isaretle(g.bm, [f for f in g.bm.faces if KAPI(*O(f.calc_center_median()))], ad)
    dilimle(g.bm, lambda x, y, z: y > 0.80 and z > 0.8, ((0, 0, 1.03), (0, 0, 1)), ((0, 0, 2.70), (0, 0, 1)), ((0.655, 0, 0), (1, 0, 0)), ((-0.655, 0, 0), (1, 0, 0)))
    isaretle(g.bm, [f for f in g.bm.faces if O(f.normal)[1] > 0.3 and (lambda x, y, z: abs(x) < 0.655 and y > 0.80 and 1.03 < z < 2.70)(*O(f.calc_center_median()))], 'kaput')
    A = g.agac(); p = Parcalar(); y = lambda q, en=0.006, ad='fitil', **k: p.serit(A, q, 'yan', en, ad, **k); u = lambda q, en=0.006, ad='fitil', **k: p.serit(A, q, 'ust', en, ad, **k)
    # Derzler: kapi, kaput, bagaj, yakit kapagi
    y([(KAPI_Z[1], 0.93), (KAPI_Z[1], 0.24)], 0.007); y([(KAPI_Z[0], 0.93), (KAPI_Z[0], 0.24)], 0.007); y([(KAPI_Z[1], 0.24), (KAPI_Z[0], 0.24)], 0.006)
    u([(0.655, 1.03), (0.655, 2.70)], 0.007); u([(0.0, 1.03), (0.655, 1.03)], 0.007); u([(0.801, -1.72), (0.775, -2.2), (0.79, -2.70)], 0.006); u([(0.0, -1.76), (0.801, -1.72)], 0.006)
    # Parlak citalar: uzun yan cita, etek, kabin cevresi, kaput sirti
    y([(2.67, 0.744), (1.2, 0.724), (0.0, 0.680), (-1.34, 0.628), (-2.74, 0.603)], 0.028, 'krom', kalin=0.006); y([(1.50, 0.222), (-0.88, 0.222)], 0.034, 'krom', kalin=0.004)
    y([(2.45, 0.880), (0.55, 0.884), (-1.2, 0.886), (-2.66, 0.900)], 0.006, 'fitil')
    with p.parca('kaput'): u([(0.0, 1.30), (0.0, 2.68)], 0.016, 'krom', ayna=False, kalin=0.005)
    motor(p)
    for yn in (1, -1): p.boru([(yn * 0.805, 0.955, 0.58), (yn * 0.812, 0.952, -0.2), (yn * 0.812, 0.960, -1.0)], 0.008, 'krom', 8)
    # Izgara: V planli ince yatay kanatlar, dikey dilimler, kalin orta cita
    X = [0, 0.12, 0.25, 0.38, 0.505]; yol = lambda yy, d=0.0, xs=X: iki([(x, yy, IZGARA(x) + d) for x in xs])
    for i in range(12): yy = 0.532 + i * 0.0298; supur(p, yol(yy, -0.022), dikdortgen(0.020, 0.0065, 0.002, 1), 'krom')
    for i in range(-22, 23): x = i * 0.0228; p.kutu(0.004, 0.350, 0.014, x, 0.700, IZGARA(x) - 0.036, 'metal')
    supur(p, yol(0.708, 0.002), dikdortgen(0.050, 0.034, 0.009), 'krom'); supur(p, yol(0.886, -0.002), dikdortgen(0.030, 0.014, 0.005), 'krom'); supur(p, yol(0.517, -0.006), dikdortgen(0.030, 0.014, 0.005), 'krom')
    for yn in (1, -1):
        # Ikiz far: yuvarlatilmis krom cerceve, icinde iki mercek
        xs = [0.515, 0.60, 0.70, 0.80, 0.90, 0.945]; zf = lambda x: BURUN(x) + 0.018
        for yy, k in ((0.904, 0.018), (0.697, 0.020)): supur(p, ara([(yn * x, yy, zf(x)) for x in xs][::yn], 0.05), dikdortgen(0.060, k, 0.006), 'krom')
        for x in (0.515, 0.945): p.kutu(0.018, 0.216, 0.062, yn * x, 0.801, zf(x), 'krom', 0.006)
        p.kutu(0.42, 0.20, 0.006, yn * 0.73, 0.801, zf(0.73) - 0.052, 'metal', don=(0, 0, yn * 0.13))
        for x in (0.625, 0.832):
            z = zf(x); p.torna([(0.100, -0.050), (0.096, 0.004), (0.088, 0.012), (0.081, 0.004), (0.080, -0.012)], (yn * x, 0.801, z), 'z', 'krom', 40)
            p.torna([(0.081, -0.006), (0.066, 0.006), (0.044, 0.013), (0.022, 0.017), (0, 0.018)], (yn * x, 0.801, z), 'z', 'mercek', 36)
        # Farin altindan camurluga donen kanatcikli kose lambasi
        k = ara([(yn * 0.52, 0, BURUN(0.52) - 0.02), (yn * 0.80, 0, BURUN(0.8) - 0.004), (yn * 0.935, 0, 2.715), (yn * 0.992, 0, 2.63), (yn * 1.004, 0, 2.44)][::yn], 0.04)
        for i in range(5): supur(p, [(a, 0.560 + i * 0.0255, b) for a, _, b in k], dikdortgen(0.022, 0.009, 0.003, 1), 'krom')
        supur(p, [(a, 0.611, b) for a, _, b in k], dikdortgen(0.006, 0.115, 0.002, 1), 'mercek')
        # On camurluk tepesindeki krom ok, kanat ucu citasi
        p.boru([(yn * 0.845, 0.938, 2.44), (yn * 0.848, 0.958, 2.56), (yn * 0.852, 0.964, 2.68), (yn * 0.855, 0.934, 2.775)], [0.004, 0.009, 0.011, 0.007], 'krom', 10)
        # Arka: kanadin icinde dikey krom yuva ve ince kirmizi lamba
        p.boru([(yn * 0.905, 0.960, -2.66), (yn * 0.905, 0.86, -2.735), (yn * 0.905, 0.70, -2.80), (yn * 0.905, 0.50, -2.835), (yn * 0.905, 0.36, -2.80)], [0.030, 0.050, 0.060, 0.066, 0.055], 'krom', 16)
        p.boru([(yn * 0.905, 0.925, -2.722), (yn * 0.905, 0.82, -2.812), (yn * 0.905, 0.66, -2.858), (yn * 0.905, 0.52, -2.886)], [0.018, 0.028, 0.032, 0.028], 'stop', 12)
        with p.parca('arkaTampon'): p.kutu(0.10, 0.045, 0.02, yn * 0.62, 0.345, -2.90, 'beyaz', 0.006)
        with p.parca('onTampon'): p.kutu(0.16, 0.042, 0.016, yn * 0.66, 0.338, 2.800, 'sinyal', 0.006, don=(0, 0, yn * 0.12))
        p.torna([(0.032, 0), (0.032, 0.18), (0.026, 0.18), (0.026, 0.02)], (yn * 0.55, 0.27, -2.92), 'z', 'krom', 16)
    # On tampon: yukarida kanat gibi kivrilan iki uc, altta plaka yuvali orta cubuk
    with p.parca('onTampon'):
        kes = [(-0.03, -0.060), (0.014, -0.060), (0.036, -0.048), (0.050, -0.026), (0.056, 0.0), (0.051, 0.024), (0.036, 0.042), (0.012, 0.051), (-0.03, 0.052)]
        for yn in (1, -1): q = ara([(yn * 0.44, 0.432, 2.830), (yn * 0.56, 0.468, 2.835), (yn * 0.76, 0.486, 2.800), (yn * 0.935, 0.492, 2.715), (yn * 1.003, 0.490, 2.57), (yn * 1.008, 0.486, 2.42)][::yn]); supur(p, q, kes, 'krom')
        supur(p, iki(ara([(0, 0.372, 2.815), (0.26, 0.372, 2.81), (0.50, 0.372, 2.80), (0.72, 0.352, 2.745), (0.90, 0.342, 2.63), (0.965, 0.338, 2.50)])), [(-0.03, -0.048), (0.018, -0.048), (0.038, -0.024), (0.040, 0.016), (0.020, 0.036), (-0.03, 0.038)], 'krom')
        p.kutu(0.58, 0.16, 0.02, 0, 0.372, 2.862, 'krom', 0.008)
    # Arka tampon ve izgarali panel
    with p.parca('arkaTampon'):
        supur(p, iki(ara([(0, 0.455, -2.875), (0.45, 0.455, -2.872), (0.80, 0.452, -2.845), (0.965, 0.450, -2.76), (1.000, 0.450, -2.58), (0.998, 0.450, -2.40)]))[::-1], kes, 'krom'); supur(p, iki(ara([(0, 0.345, -2.865), (0.6, 0.345, -2.855), (0.86, 0.34, -2.79), (0.95, 0.338, -2.62)]))[::-1], [(-0.03, -0.045), (0.016, -0.045), (0.032, -0.02), (0.032, 0.02), (0.016, 0.036), (-0.03, 0.038)], 'krom')
    # Bagaj kapaginin boyali alt yuzu: kanatlarin arasini kapatir, altinda ince krom cita ve V
    supur(p, iki(ara([(0, 0.838, -2.800), (0.50, 0.838, -2.797), (0.862, 0.838, -2.782)]))[::-1], [(-0.05, -0.040), (0.000, -0.040), (0.012, -0.032), (0.022, -0.010), (0.034, 0.018), (0.030, 0.030), (0.016, 0.070), (0.002, 0.108), (-0.05, 0.116)], 'boya')
    supur(p, iki(ara([(0, 0.790, -2.812), (0.50, 0.790, -2.809), (0.865, 0.790, -2.794)]))[::-1], dikdortgen(0.030, 0.014, 0.005), 'krom')
    for yn in (1, -1): p.boru([(0, 0.826, -2.828), (yn * 0.075, 0.862, -2.824)], [0.006, 0.004], 'krom', 8)
    # Iki tampon cubugunun arasindaki golge bosluk, dikey tampon burunlari, plaka yuvasi
    with p.parca('arkaTampon'):
        supur(p, iki(ara([(0, 0.398, -2.880), (0.45, 0.398, -2.876), (0.80, 0.396, -2.846), (0.93, 0.394, -2.77)]))[::-1], dikdortgen(0.030, 0.020, 0.002, 1), 'plastik')
        for yn in (1, -1): p.boru([(yn * 0.415, 0.318, -2.900), (yn * 0.415, 0.345, -2.925), (yn * 0.415, 0.440, -2.944), (yn * 0.415, 0.498, -2.930), (yn * 0.415, 0.516, -2.900)], [0.020, 0.032, 0.036, 0.030, 0.016], 'krom', 14)
        p.kutu(0.60, 0.150, 0.016, 0, 0.452, -2.928, 'plastik', 0.006)
    for i in range(8): p.kutu(1.66, 0.007, 0.022, 0, 0.560 + i * 0.030, -2.806 + i * 0.006, 'krom')
    for i in range(-20, 21): p.kutu(0.004, 0.215, 0.012, i * 0.041, 0.665, -2.786, 'metal')
    # Kaput ucundaki V, kapi kollari, ayna, anten, silecek
    with p.parca('kaput'):
        for a, b in ((0.0, 0.085), (0.0, -0.085)): p.boru([(a, 0.926, 2.772), (b, 0.952, 2.690)], [0.006, 0.004], 'krom', 8)
    for yn in (1, -1):
        h = A.ray_cast(B(2 * yn, 0.80, -0.62), B(-yn, 0, 0))[0]; x = abs(h.x); p.boru([(yn * (x - 0.004), 0.80, -0.50), (yn * (x + 0.024), 0.803, -0.53), (yn * (x + 0.026), 0.802, -0.66), (yn * (x - 0.002), 0.80, -0.70)], [0.011, 0.013, 0.012, 0.009], 'krom', 10); p.torna([(0.016, 0), (0.014, 0.014), (0, 0.016)], (yn * x, 0.80, -0.801) if yn > 0 else (-x - 0.014, 0.80, -0.801), 'x', 'krom', 14)
        with p.parca('solAyna' if yn > 0 else 'sagAyna'):
            p.boru([(yn * 0.885, 0.94, 0.60), (yn * 0.905, 1.025, 0.585)], [0.014, 0.008], 'krom', 8); bas = len(p.bm.verts); p.kure(0.058, yn * 0.910, 1.045, 0.590, 'krom', (1.15, 0.80, 0.55), 20); p.bm.verts.ensure_lookup_table()
            # Camin yuzu duz ve oval: kurenin arkaya bakan ucu kesilir
            for v in p.bm.verts[bas:]: v.co.y = min(v.co.y, -0.574)
            p.kure(0.05, yn * 0.910, 1.045, 0.5745, 'mercek', (1.08, 0.75, 0.01), 20)
    p.boru([(-0.86, 0.94, 1.35), (-0.87, 1.62, 1.28)], [0.0035, 0.0015], 'krom', 6)
    # On cam: kavisli, yatik; krom cerceve, boyali ust cubuk ve kelebek camlari
    C = lambda a, t, d=0.0: ((0.800 - 0.105 * t) * a, 0.985 + 0.415 * t - 0.012 * a * a * t, 0.965 - 0.47 * t - (0.235 - 0.07 * t) * abs(a) ** 2.4 + d)
    N, K = 24, 8; v = [[p.bm.verts.new(B(*C(i * 2 / N - 1, j / K))) for i in range(N + 1)] for j in range(K + 1)]
    for j in range(K):
        for i in range(N): p.bm.faces.new((v[j][i], v[j][i + 1], v[j + 1][i + 1], v[j + 1][i])).material_index = M('cam')
    ust = [C(i * 2 / N - 1, 1.0) for i in range(N + 1)]; p.boru([(a, b + 0.012, c - 0.006) for a, b, c in ust], 0.020, 'boya', 10); p.boru([(a, b - 0.012, c + 0.010) for a, b, c in ust], 0.008, 'krom', 6); p.boru([(a, b + 0.006, c + 0.006) for a, b, c in (C(i * 2 / N - 1, 0) for i in range(N + 1))], 0.012, 'krom', 8)
    for yn in (1, -1):
        p.boru([C(yn * 1.0, t / 8) for t in range(9)], [0.024] * 8 + [0.020], 'boya', 10); p.boru([(a, b, c + 0.016) for a, b, c in (C(yn * 0.985, t / 8) for t in range(9))], 0.008, 'krom', 6)
        a, b, c = C(yn, 0.0), C(yn, 0.80), (yn * 0.812, 0.955, 0.335); d = (yn * 0.765, 1.292, 0.335); q = [(yn * 0.806, 0.97, a[2] - 0.03), (b[0], b[1] - 0.02, b[2] - 0.02), d, c]; r = [p.bm.verts.new(B(*w)) for w in q]; p.bm.faces.new(r if yn > 0 else r[::-1]).material_index = M('cam'); p.boru([c, d, q[1]], 0.007, 'krom', 6)
        p.boru([(yn * 0.10 - 0.02, 1.012, 1.005), (yn * 0.10 + 0.36 * yn, 1.04, 0.955)], [0.006, 0.004], 'metal', 6); p.kure(0.027, *[(a, b + 0.010, c - 0.004) for a, b, c in [C(yn, 1.0)]][0], 'boya', n=12); p.kutu(0.30, 0.10, 0.012, yn * 0.34, 1.392, 0.405, 'deri', 0.004, don=(1.42, 0, 0))
    p.kutu(0.22, 0.055, 0.02, 0, 1.312, 0.50, 'krom', 0.008); p.kutu(0.20, 0.042, 0.004, 0, 1.312, 0.488, 'mercek'); p.boru([(0, 1.335, 0.50), (0, 1.392, 0.47)], 0.006, 'krom', 6)
    # Ic: gogus, direksiyon, iki sira koltuk, kapi dosemesi, katlanmis tente
    p.kutu(1.58, 0.05, 2.06, 0, 0.455, -0.44, 'ic'); p.kutu(1.60, 0.13, 0.34, 0, 0.932, 0.72, 'deri', 0.05); p.kutu(1.58, 0.20, 0.24, 0, 0.80, 0.66, 'ic', 0.04); p.kutu(1.46, 0.030, 0.012, 0, 0.855, 0.552, 'krom', 0.004); p.kutu(0.50, 0.085, 0.012, 0.40, 0.79, 0.545, 'fitil', 0.004)
    # Hiz gostergesinin yuvasi: yuzunu oyun cizer (src/oyun/arac/kadran.ts). Cam dibindeki yumusak fitil gogsun kenarini orter
    p.kutu(0.47, 0.095, 0.02, 0.40, 0.925, 0.545, 'krom', 0.006, don=(0.35, 0, 0)); p.kutu(0.45, 0.075, 0.02, 0.40, 0.926, 0.541, 'fitil', don=(0.35, 0, 0))
    p.boru([(a * 0.985, 0.992, c - 0.045) for a, b, c in (C(i * 2 / N - 1, 0) for i in range(N + 1))], 0.030, 'deri', 10)
    s = [(p.bm.verts.new(B(a * 0.98, 1.003, 0.66)), p.bm.verts.new(B(a * 0.985, 1.006, c - 0.045))) for a, b, c in (C(i * 2 / N - 1, 0) for i in range(N + 1))]
    for (a, b), (c, d) in zip(s, s[1:]): p.bm.faces.new((a, b, d, c)).material_index = M('deri')
    for x in (0.28, 0.40, 0.52): p.torna([(0.034, 0), (0.034, -0.012), (0.029, -0.012), (0.028, -0.006), (0, -0.006)], (x, 0.79, 0.540), 'z', ['krom', 'krom', 'krom', 'beyaz'], 18)
    def koltuk(z, w, yas, yuk):
        p.kutu(w, 0.20, 0.56, 0, 0.56, z, 'deri', 0.07, seg=3); p.kutu(w, yuk, 0.17, 0, 0.60 + yuk / 2, z - 0.33, 'deri', 0.065, don=(-yas, 0, 0), seg=3); p.boru([(-w / 2 + 0.06, 0.575 + yuk, z - 0.35 - yas * 0.25), (w / 2 - 0.06, 0.575 + yuk, z - 0.35 - yas * 0.25)], 0.014, 'krom', 8)
        for i in range(-9, 10): x = i * w / 20; p.boru([(x, 0.668, z + 0.24), (x, 0.672, z - 0.16)], 0.007, 'koltuk', 5); p.boru([(x, 0.69, z - 0.235 + 0.005), (x, 0.54 + yuk, z - 0.245 - yas * 0.24)], 0.007, 'koltuk', 5)
    koltuk(0.08, 1.46, 0.20, 0.36); koltuk(-0.86, 1.40, 0.22, 0.34)
    for yn in (1, -1): p.kutu(0.025, 0.30, 1.34, yn * 0.79, 0.72, -0.10, 'deri', 0.01); p.kutu(0.07, 0.05, 0.55, yn * 0.765, 0.725, -0.05, 'deri', 0.02); p.kutu(0.012, 0.018, 1.20, yn * 0.772, 0.80, -0.10, 'krom')
    c = (0.40, 0.94, 0.37); d = math.radians(24)
    with p.parca('direksiyon'):
        bas = len(p.bm.verts); p.torna([(0.198 + 0.0105 * math.cos(t), 0.0105 * math.sin(t)) for t in [i * math.pi / 4 for i in range(9)]], (0, 0, 0), 'z', 'deri', 36); p.torna([(0.145, -0.004), (0.150, 0.004), (0.155, -0.004), (0.145, -0.004)], (0, 0, 0.012), 'z', 'krom', 30); p.boru([(-0.195, 0.0, 0), (0, 0, 0.03), (0.195, 0.0, 0)], [0.009, 0.014, 0.009], 'krom', 8); p.torna([(0.045, 0.03), (0.04, -0.004), (0, -0.012)], (0, 0, 0), 'z', 'krom', 20)
        p.bm.verts.ensure_lookup_table(); bmesh.ops.transform(p.bm, matrix=Matrix.Translation(B(*c)) @ Matrix.Rotation(d, 4, 'X'), verts=p.bm.verts[bas:])
    p.boru([(0.40, 0.93, 0.40), (0.40, 0.79, 0.66)], 0.026, 'ic', 12)
    # Vites kolu direksiyonun saginda, sinyal kolu solunda; pedallar: gaz ve genis fren
    p.boru([(0.40, 0.905, 0.45), (0.30, 0.94, 0.43), (0.205, 0.97, 0.41)], [0.007, 0.006, 0.006], 'krom', 8); p.kure(0.014, 0.20, 0.972, 0.409, 'deri', n=10)
    p.boru([(0.40, 0.905, 0.45), (0.58, 0.94, 0.43)], 0.005, 'krom', 8)
    p.kutu(0.075, 0.20, 0.018, 0.255, 0.58, 0.94, 'deri', 0.006, don=(0.75, 0, 0)); p.kutu(0.20, 0.085, 0.018, 0.42, 0.61, 0.91, 'deri', 0.006, don=(0.6, 0, 0)); p.boru([(0.42, 0.62, 0.925), (0.42, 0.76, 0.96)], 0.009, 'metal', 6)
    # Ayak boslugu: taban ve one yukselen esik
    p.kutu(1.58, 0.05, 0.36, 0, 0.455, 0.76, 'ic'); p.kutu(1.56, 0.30, 0.02, 0, 0.58, 0.985, 'ic', don=(0.35, 0, 0))
    supur(p, iki(ara([(0, 0.985, -1.46), (0.45, 0.985, -1.45), (0.69, 0.98, -1.38), (0.78, 0.970, -1.20), (0.795, 0.955, -0.95)])), [(-0.10, -0.05), (-0.085, 0.035), (-0.03, 0.075), (0.04, 0.070), (0.10, 0.025), (0.11, -0.05)], 'tente')
    for a in (-0.02, 0.05): supur(p, iki(ara([(0, 1.060 - abs(a) * 0.3, -1.50 - a), (0.45, 1.060 - abs(a) * 0.3, -1.49 - a), (0.70 + a, 1.052, -1.40 - a), (0.80 + a, 1.037, -1.20)])), dikdortgen(0.018, 0.014, 0.004, 1), 'tente')
    for x in (-0.55, -0.18, 0.18, 0.55): p.torna([(0.010, 0), (0.008, 0.006), (0, 0.007)], (x, 0.975, -1.615), 'y', 'krom', 8)
    p.kutu(1.55, 0.12, 4.0, 0, 0.27, 0.1, 'plastik'); p.boru([(0.5, 0.235, 1.2), (0.5, 0.215, -0.6), (0.55, 0.26, -1.9)], 0.03, 'metal', 8)
    with p.parca('onTampon'): p.levha(A, 'plaka', 0, 0.372, 0.52, 0.112, 1, z=2.876)
    with p.parca('arkaTampon'): p.levha(A, 'plaka', 0, 0.452, 0.52, 0.112, -1, z=-2.938)
    # Kapinin ustunden gecen cita, kol ve ic doseme kapiyla gider; altinda esik ve direk saclari kalir
    for yn, ad in ((1, 'solKapi'), (-1, 'sagKapi')):
        dilimle(p.bm, lambda x, y, z: x * yn > 0.74 and y > 0.24, *kapiSiniri()[:2]); k = p.bm.faces.layers.int['parca']
        isaretle(p.bm, [f for f in p.bm.faces if not f[k] and (lambda x, y, z: x * yn > 0.74 and 0.235 < y < 0.975 and KAPI_Z[0] < z < KAPI_Z[1])(*O(f.calc_center_median()))], ad)
        p.kutu(0.020, 0.22, 1.47, yn * 0.800, 0.345, -0.06, 'plastik'); p.kutu(0.20, 0.018, 1.47, yn * 0.885, 0.300, -0.06, 'metal')
        for z in KAPI_Z: p.kutu(0.155, 0.56, 0.012, yn * 0.880, 0.600, z + (0.008 if z > 0 else -0.008), 'metal')
    surucu(0.40, 0.535, 0.02, (1.0, 0.33))
    return bol(g.bitir()), bol(p.tek()), dict(lev=p.levhalar, on=(0.80, TY, ON), arka=(0.775, TY, ARKA), r=TY, en=0.205, jr=0.205, teker=jant, uzak=7.6)
HEPSI = {'deville': deville}
