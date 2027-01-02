# Tasit govdesi kurucusu: enine kesitlerden orulen yuzey, uzerinde acilan cam, far, derz ve camurluk.
# Oyun koordinatlari: x sol, y yukari, z on. Blender'a (x, -z, y) olarak yazilir.
import contextlib
import bpy, bmesh, math
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

B = lambda x, y, z: Vector((x, -z, y))
O = lambda v: (v.x, v.z, -v.y)

def pchip(p):
    x = np.array([a for a, _ in p], float); y = np.array([b for _, b in p], float); h = np.diff(x); d = np.diff(y) / h; m = np.zeros(len(x))
    for i in range(1, len(x) - 1):
        if d[i - 1] * d[i] > 0: w1 = 2 * h[i] + h[i - 1]; w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
    m[0], m[-1] = d[0], d[-1]
    def f(t):
        t = min(max(t, x[0]), x[-1]); i = min(max(int(np.searchsorted(x, t)) - 1, 0), len(h) - 1); s = (t - x[i]) / h[i]
        return float((2 * s**3 - 3 * s**2 + 1) * y[i] + (s**3 - 2 * s**2 + s) * h[i] * m[i] + (-2 * s**3 + 3 * s**2) * y[i + 1] + (s**3 - s**2) * h[i] * m[i + 1])
    return f

# --- malzemeler
MAL = {
    'boya': ((0.62, 0.63, 0.64), 0.25, 0.0), 'cam': ((0.02, 0.03, 0.03), 0.05, 0.0), 'plastik': ((0.018, 0.018, 0.019), 0.55, 0.0), 'fitil': ((0.008, 0.008, 0.009), 0.4, 0.0), 'krom': ((0.72, 0.73, 0.74), 0.12, 1.0), 'jant': ((0.46, 0.47, 0.49), 0.28, 0.9), 'lastik': ((0.014, 0.014, 0.015), 0.85, 0.0),
    'far': ((0.10, 0.105, 0.115), 0.08, 0.3), 'stop': ((0.32, 0.006, 0.01), 0.12, 0.0), 'sinyal': ((0.75, 0.24, 0.02), 0.2, 0.0), 'ic': ((0.035, 0.035, 0.038), 0.8, 0.0), 'koltuk': ((0.06, 0.06, 0.068), 0.9, 0.0), 'led': ((0.9, 0.92, 0.95), 0.15, 0.0), 'metal': ((0.2, 0.2, 0.21), 0.4, 0.9), 'beyaz': ((0.7, 0.7, 0.68), 0.4, 0.0), 'sari': ((0.85, 0.5, 0.01), 0.4, 0.0), 'mavi': ((0.02, 0.1, 0.34), 0.4, 0.0), 'taksi': ((0.95, 0.72, 0.15), 0.4, 0.0), 'ahsap': ((0.24, 0.13, 0.06), 0.7, 0.0), 'levha': ((0.8, 0.8, 0.78), 0.45, 0.0),
    # Ustu acik klasik: far camini andiran parlak mercek, petrol mavisi deri, tente bezi, sari gobek
    'mercek': ((0.62, 0.65, 0.67), 0.06, 0.55), 'deri': ((0.045, 0.105, 0.115), 0.55, 0.0), 'tente': ((0.022, 0.021, 0.02), 0.9, 0.0), 'altin': ((0.75, 0.52, 0.16), 0.2, 1.0),
    # Yalniz takside gorunur
    'taksi_kutu': ((0.95, 0.72, 0.15), 0.4, 0.0), 'taksi_yazi': ((0.95, 0.72, 0.15), 0.4, 0.0),
    # Yalniz surucu varken gorunur
    'ten': ((0.52, 0.32, 0.22), 0.6, 0.0), 'sac_': ((0.02, 0.015, 0.012), 0.8, 0.0), 'giysi': ((0.05, 0.065, 0.09), 0.85, 0.0), 'pantolon': ((0.045, 0.05, 0.065), 0.9, 0.0), 'kask': ((0.72, 0.72, 0.7), 0.25, 0.0), 'vizor': ((0.01, 0.012, 0.015), 0.05, 0.0), 'bot': ((0.015, 0.014, 0.013), 0.6, 0.0),
}
def mal(ad):
    m = bpy.data.materials.get(ad)
    if m: return m
    r, p, k = MAL[ad]; m = bpy.data.materials.new(ad); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*r, 1); b.inputs['Roughness'].default_value = p; b.inputs['Metallic'].default_value = k
    if ad == 'boya': b.inputs['Coat Weight'].default_value = 1.0
    if ad == 'cam': b.inputs['Alpha'].default_value = 0.55
    return m
SIRA = list(MAL)
def nesne(ad, bm, mats=None):
    me = bpy.data.meshes.new(ad); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(ad, me); bpy.context.scene.collection.objects.link(o)
    for a in SIRA if mats is None else mats: me.materials.append(mal(a))
    return o
def puruzsuz(o, aci=38):
    me = o.data; me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(aci)); return o
def uygula(o):
    d = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(d)); o.modifiers.clear(); eski = o.data; o.data = me; bpy.data.meshes.remove(eski); return o
M = lambda ad: SIRA.index(ad)

class Govde:
    """t: tavan orta cizgisi, b: bel cizgisi, w: yari genislik, r: tavan kenari yari genisligi, c: tavan bombesi; hepsi (z, deger) listesi."""
    def __init__(s, t, b, w, r, c, taban=0.17, orta=0.52, uclar=((0, 0), (0, 0)), seviye=2, kose=0.0, ek=(), omuz=0.965):
        s.T, s.Bl, s.W, s.R, s.C = map(pchip, (t, b, w, r, c)); s.z0, s.z1 = t[0][0], t[-1][0]; s.taban = taban if callable(taban) else (lambda z: taban)
        n = 30; zs = sorted(set([round(s.z0 + (s.z1 - s.z0) * i / n, 4) for i in range(n + 1)] + [round(q, 4) for q in ek] + [s.z0 + 0.03, s.z0 + 0.1, s.z1 - 0.03, s.z1 - 0.1])); zs = [z for i, z in enumerate(zs) if i == 0 or z - zs[i - 1] > 0.012]
        bm = bmesh.new(); sira = []
        for z in zs:
            W, Bz, T, R, C, f = s.W(z), s.Bl(z), s.T(z), s.R(z), s.C(z), s.taban(z); e = T - C; R = min(R, W * 0.97); g = W * (omuz - 0.03)
            p = [(0, f), (W * 0.45, f), (W * 0.84, f), (W * 0.95, f + 0.04), (W * 0.985, f + 0.14), (W, orta), (W * 0.992, (orta + Bz) / 2 + 0.02), (W * (omuz + 0.008), Bz - 0.07), (W * omuz, Bz - 0.02)]
            p += [(g + (R - g) * u, Bz + (e - Bz) * v) for u, v in ((0.02, 0.05), (0.28, 0.33), (0.62, 0.70), (0.9, 0.95))]
            p += [(R * (0.93 - kose * 0.02), e + C * 0.32), (R * 0.7, e + C * 0.62), (R * 0.36, e + C * 0.92), (0, T)]
            q = []
            for i, (x, y) in enumerate(p): q.append((x, y))
            q += [(-x, y) for x, y in reversed(p[1:-1])]; sira.append([bm.verts.new(B(x, y, z + s.uc(x, y, z, W, uclar))) for x, y in q])
        k = len(sira[0])
        for a, c in zip(sira, sira[1:]):
            for i in range(k): bm.faces.new((a[i], a[(i + 1) % k], c[(i + 1) % k], c[i]))
        h = k // 2
        for l, ters in ((sira[0], True), (sira[-1], False)):
            for i in range(h):
                a, c, d, e2 = l[i], l[i + 1], l[(k - i - 1) % k], l[(k - i) % k]; f = [v for j, v in enumerate((a, c, d, e2)) if v not in (a, c, d, e2)[:j]]
                if len(f) > 2: bm.faces.new(f if ters else f[::-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); s.o = nesne('govde', bm); s.o.modifiers.new('s', 'SUBSURF').levels = seviye; uygula(s.o); s.bm = bmesh.new(); s.bm.from_mesh(s.o.data); s.bm.normal_update()
        for f in s.bm.faces: f.material_index = 0
    @staticmethod
    def uc(x, y, z, W, uclar): return 0
    def ucSekli(s, on, arka, boy=0.55):
        """Burun ve kuyruk: plan egrisi ve dusey profil. on/arka: (plan, f(y) -> geri cekilme)."""
        for v in s.bm.verts:
            x, y, z = O(v.co)
            for (plan, dik), son, yn in ((on, s.z1, 1), (arka, s.z0, -1)):
                a = 1 - (son - z) * yn / boy
                if a > 0: a = a * a * (3 - 2 * a); z -= yn * a * (plan * (abs(x) / max(0.01, s.W(son - yn * 0.35))) ** 2.6 + dik(y))
            v.co = B(x, y, z)
        s.bm.normal_update()
    def bolge(s, cok, eksen, ad, kosul, ice=0.0, cerceve=0.0, cmal='fitil', ayna=False):
        """cok: iz dusumde disbukey cokgen. eksen 'yan' (z,y) | 'ust' (x,z) | 'on' (x,y)."""
        for yn in ((1, -1) if ayna else (1,)):
            p = [(a * (yn if eksen != 'yan' else 1), b) for a, b in cok]; al = sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p)))
            if al < 0: p = p[::-1]
            iz = {'yan': lambda x, y, z: (z, y), 'ust': lambda x, y, z: (x, z), 'on': lambda x, y, z: (x, y)}[eksen]; geri = {'yan': lambda a, b: (0, b, a), 'ust': lambda a, b: (a, 0, b), 'on': lambda a, b: (a, b, 0)}[eksen]
            uy = lambda f: kosul(*O(f.normal), *O(f.calc_center_median())) and (eksen != 'yan' or not ayna or O(f.calc_center_median())[0] * yn > 0)
            x0, x1, y0, y1 = min(a for a, _ in p), max(a for a, _ in p), min(b for _, b in p), max(b for _, b in p)
            def aday():
                r = []
                for f in s.bm.faces:
                    if not uy(f): continue
                    q = [iz(*O(v.co)) for v in f.verts]
                    if max(a for a, _ in q) > x0 - 1e-4 and min(a for a, _ in q) < x1 + 1e-4 and max(b for _, b in q) > y0 - 1e-4 and min(b for _, b in q) < y1 + 1e-4: r.append(f)
                return r
            for i in range(len(p)):
                a, c = p[i - 1], p[i]; n = (c[1] - a[1], -(c[0] - a[0])); L = math.hypot(*n)
                if L < 1e-6: continue
                fs = aday(); g = list({v for f in fs for v in f.verts} | {e for f in fs for e in f.edges} | set(fs)); bmesh.ops.bisect_plane(s.bm, geom=g, plane_co=B(*geri(*a)), plane_no=B(*geri(n[0] / L, n[1] / L)), dist=1e-5)
            s.bm.normal_update(); ic = []
            for f in aday():
                a, b = iz(*O(f.calc_center_median()))
                if all((p[i][0] - p[i - 1][0]) * (b - p[i - 1][1]) - (p[i][1] - p[i - 1][1]) * (a - p[i - 1][0]) >= -1e-6 for i in range(len(p))): ic.append(f)
            if not ic: print('BOS BOLGE', ad, cok[:2]); continue
            for f in ic: f.material_index = M(ad)
            if cerceve or ice:
                r = bmesh.ops.inset_region(s.bm, faces=ic, thickness=max(cerceve, 1e-4), depth=-ice, use_even_offset=False, use_boundary=True)
                for f in r['faces']: f.material_index = M(cmal)
            s.bm.normal_update()
    def davlumbaz(s, tekerler, r, ic=0.36, lip='boya'):
        s.bm.to_mesh(s.o.data); s.bm.free()
        for z in tekerler:
            for yn in (1, -1):
                bpy.ops.mesh.primitive_cylinder_add(vertices=56, radius=r, depth=ic * 2, location=B(yn * (s.W(z) + ic * 0.12), 0.0, z) + Vector((0, 0, s.ty)), rotation=(0, math.pi / 2, 0)); c = bpy.context.object; c.data.materials.clear()
                for a in SIRA: c.data.materials.append(mal(a))
                for f in c.data.polygons: f.material_index = M('plastik')
                m = s.o.modifiers.new('b', 'BOOLEAN'); m.object = c; m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; uygula(s.o); bpy.data.objects.remove(c)
        s.bm = bmesh.new(); s.bm.from_mesh(s.o.data); s.bm.normal_update()
    def agac(s): return BVHTree.FromBMesh(s.bm)
    def bitir(s): s.bm.to_mesh(s.o.data); s.bm.free(); return puruzsuz(s.o)

# Carpinca kopan parcalar; sira src/oyun/arac/hasar.ts PARCALAR ile aynidir, ag adi 'parca-<ad>' olur.
# Sirasi src/oyun/arac/hasar.ts MODEL_PARCALARI ile ayni
KOPAN = ['onTampon', 'arkaTampon', 'kaput', 'solKapi', 'sagKapi', 'solAyna', 'sagAyna', 'direksiyon']
def isaretle(bm, yuzler, ad):
    k = bm.faces.layers.int['parca']
    for f in yuzler: f[k] = KOPAN.index(ad) + 1
def dilimle(bm, uygun, *duzlemler):
    """Yuzleri duzlemlerden keser; duzlem: (oyun noktasi, oyun yonu). Parca siniri testere disi olmasin diye."""
    for n, y in duzlemler:
        bm.normal_update(); fs = [f for f in bm.faces if uygun(*O(f.calc_center_median()))]
        bmesh.ops.bisect_plane(bm, geom=list({v for f in fs for v in f.verts} | {e for f in fs for e in f.edges} | set(fs)), plane_co=B(*n), plane_no=B(*y), dist=1e-5)
    bm.normal_update()
def bol(o):
    """Isaretli yuzleri kendi agina ayirir; kose normalleri bolunmeden onceki gibi kalir."""
    if 'parca' not in o.data.attributes: return o
    no = [0] * len(o.data.polygons); o.data.attributes['parca'].data.foreach_get('value', no)
    for i in sorted({q for q in no if q}):
        y = o.copy(); y.data = o.data.copy(); y.name = f'parca-{KOPAN[i - 1]}'; bpy.context.scene.collection.objects.link(y)
        sil(y, [q != i for q in no])
    sil(o, [q != 0 for q in no]); return o
def sil(o, cikan):
    m = o.data; n = [tuple(k.vector) for k in m.corner_normals]; kal = [n[i] for p in m.polygons if not cikan[p.index] for i in p.loop_indices]
    bm = bmesh.new(); bm.from_mesh(m); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i, c in enumerate(cikan) if c], context='FACES'); bm.to_mesh(m); bm.free(); m.normals_split_custom_set(kal)

class Parcalar:
    """Govde disi butun kati parcalar tek ag."""
    def __init__(s): s.bm = bmesh.new(); s.bm.faces.layers.int.new('parca'); s.levhalar = []
    @contextlib.contextmanager
    def parca(s, ad):
        """Icinde cizilen her sey kopan parcaya aittir."""
        once = set(s.bm.faces); yield; isaretle(s.bm, [f for f in s.bm.faces if f not in once], ad)
    def _ekle(s, r, ad):
        fs = {f for v in r for f in v.link_faces}
        for f in fs: f.material_index = M(ad)
    def kutu(s, w, h, d, x, y, z, ad, pah=0.0, don=(0, 0, 0), seg=2):
        r = bmesh.ops.create_cube(s.bm, size=1)['verts']; R = Matrix.Rotation(don[1], 4, 'Z') @ Matrix.Rotation(don[0], 4, 'X') @ Matrix.Rotation(-don[2], 4, 'Y')
        bmesh.ops.scale(s.bm, vec=(w, d, h), verts=r); s._ekle(r, ad)
        if pah:
            e = list({e for v in r for e in v.link_edges}); q = bmesh.ops.bevel(s.bm, geom=e, offset=pah, segments=seg, profile=0.5, affect='EDGES'); r = list({v for f in q['faces'] for v in f.verts} | {v for v in r if v.is_valid}); s._ekle(r, ad)
        bmesh.ops.transform(s.bm, matrix=Matrix.Translation(B(x, y, z)) @ R, verts=r)
    def boru(s, noktalar, r, ad, n=8, kapak=True):
        """Noktalar boyunca boru; r sayi ya da liste."""
        P = [B(*q) for q in noktalar]; h = []; once = None
        for i, q in enumerate(P):
            t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); u = (once - t * once.dot(t)).normalized() if once is not None and (once - t * once.dot(t)).length > 1e-3 else t.orthogonal().normalized(); once = u; w = t.cross(u); R = r[i] if hasattr(r, '__len__') else r
            h.append([s.bm.verts.new(q + (u * math.cos(k * 2 * math.pi / n) + w * math.sin(k * 2 * math.pi / n)) * R) for k in range(n)])
        for a, b in zip(h, h[1:]):
            for k in range(n): s.bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k])).material_index = M(ad)
        if kapak: s.bm.faces.new(h[0][::-1]).material_index = M(ad); s.bm.faces.new(h[-1]).material_index = M(ad)
    def torna(s, profil, merkez, eksen, ad, n=32, ac=None):
        """profil: (yaricap, eksen boyunca); eksen: 'x','y','z' (oyun)."""
        c = B(*merkez); e = {'x': B(1, 0, 0), 'y': B(0, 1, 0), 'z': B(0, 0, 1)}[eksen]; u = e.orthogonal().normalized(); w = e.cross(u); h = []
        for r, a in profil: h.append([s.bm.verts.new(c + e * a + (u * math.cos(k * 2 * math.pi / n) + w * math.sin(k * 2 * math.pi / n)) * max(r, 1e-4)) for k in range(n)])
        for j, (a, b) in enumerate(zip(h, h[1:])):
            for k in range(n): s.bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k])).material_index = M(ad if isinstance(ad, str) else ad[j])
    def kure(s, r, x, y, z, ad, olcek=(1, 1, 1), n=20):
        q = bmesh.ops.create_uvsphere(s.bm, u_segments=n, v_segments=max(6, n // 2), radius=r)['verts']; bmesh.ops.scale(s.bm, vec=(olcek[0], olcek[2], olcek[1]), verts=q); bmesh.ops.translate(s.bm, vec=B(x, y, z), verts=q); s._ekle(q, ad)
    def serit(s, agac, cizgi, eksen, en, ad, kaldir=0.0015, ayna=True, kalin=0.0, adim=0.03):
        """Govde yuzeyine yapisan ince serit: derz, cita. cizgi iz dusum duzleminde."""
        q = []
        for a, b in zip(cizgi, cizgi[1:]):
            L = math.dist(a, b); n = max(1, math.ceil(L / adim)); q += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n)]
        q.append(cizgi[-1])
        for yn in ((1, -1) if ayna else (1,)):
            if eksen == 'yan': ray = lambda a, b: (B(2.5 * yn, b, a), B(-yn, 0, 0))
            elif eksen == 'on': ray = lambda a, b: (B(a * yn, b, 9), B(0, 0, -1))
            elif eksen == 'arka': ray = lambda a, b: (B(a * yn, b, -9), B(0, 0, 1))
            else: ray = lambda a, b: (B(a * yn, 6, b), B(0, -1, 0))
            once = None
            for i, (a, b) in enumerate(q):
                c, d = q[max(0, i - 1)], q[min(len(q) - 1, i + 1)]; L = math.dist(c, d) or 1; nx, ny = -(d[1] - c[1]) / L * en / 2, (d[0] - c[0]) / L * en / 2; v = []
                for t in (1, -1):
                    h = agac.ray_cast(*ray(a + nx * t, b + ny * t))
                    if h[0] is None: v = None; break
                    v.append(h[0] + h[1] * (kaldir + kalin))
                if v is None or (once is not None and (v[0] - once[2]).length > 0.25): once = None; continue
                w = [s.bm.verts.new(v[0]), s.bm.verts.new(v[1]), v[0]]
                if once is not None:
                    f = s.bm.faces.new((once[0], once[1], w[1], w[0])); f.material_index = M(ad); f.normal_update()
                    h = agac.find_nearest(f.calc_center_median())
                    if f.normal.dot(h[1]) < 0: f.normal_flip()
                once = w
    def levha(s, agac, ad, x, y, w, h, yn, z=None, m='levha', cerceve='fitil'):
        """Yazi yuzeyi: plaka, hat tabelasi. yn: 1 on, -1 arka. Yer yuzeyden isinla bulunur."""
        if z is None: q = [agac.ray_cast(B(x + k * w / 2, y + j * h / 2, 9 * yn), B(0, 0, -yn))[0] for k in (-1, 0, 1) for j in (-1, 1)]; z = yn * max(yn * O(a)[2] for a in q if a) + yn * 0.008
        if cerceve: s.kutu(w + 0.016, h + 0.016, 0.014, x, y, z - yn * 0.004, cerceve, 0.003, seg=1)
        k = [s.bm.verts.new(B(x + a * w / 2, y + b * h / 2, z + yn * 0.0045)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; s.bm.faces.new(k if yn > 0 else k[::-1]).material_index = M(m); s.levhalar.append(dict(ad=ad, x=x, y=y, w=w, h=h, yon=yn))
    def kapali(s):
        """Kapali parcalarin yuzlerini disa cevirir; acik parcalar cizildigi gibi kalir."""
        s.bm.faces.ensure_lookup_table(); gor = set(); al = []
        for f in s.bm.faces:
            if f.index in gor: continue
            ada = [f]; gor.add(f.index); tam = True
            for g in ada:
                for e in g.edges:
                    if len(e.link_faces) != 2: tam = False
                    for h in e.link_faces:
                        if h.index not in gor: gor.add(h.index); ada.append(h)
            if tam: al += ada
        bmesh.ops.recalc_face_normals(s.bm, faces=al)
    def tek(s, ad='parcalar'): s.bm.faces.index_update(); s.kapali(); o = nesne(ad, s.bm); return puruzsuz(o, 40)

def teker(ad, r, en, jr, tur='alasim', kol=5):
    """x ekseninde doner, dis yuz +x."""
    p = Parcalar(); h = en / 2; o = r - 0.012
    p.torna([(jr, -h * 0.86), (jr + 0.018, -h * 0.98), (r * 0.5 + jr * 0.5, -h * 1.02), (o - 0.03, -h * 0.96), (o - 0.006, -h * 0.84), (r, -h * 0.68), (r, -h * 0.24), (r - 0.008, -h * 0.22), (r - 0.008, -h * 0.16), (r, -h * 0.14), (r, h * 0.14), (r - 0.008, h * 0.16), (r - 0.008, h * 0.22), (r, h * 0.24), (r, h * 0.68), (o - 0.006, h * 0.84), (o - 0.03, h * 0.96), (r * 0.5 + jr * 0.5, h * 1.02), (jr + 0.018, h * 0.98), (jr, h * 0.86)], (0, 0, 0), 'x', 'lastik', 44)
    d = h * 0.62; p.torna([(jr + 0.002, -h * 0.86), (jr - 0.03, -h * 0.7), (jr - 0.035, h * 0.2), (jr - 0.018, h * 0.74), (jr + 0.004, h * 0.9), (jr + 0.004, h * 0.84)][::-1], (0, 0, 0), 'x', 'jant', 44); p.torna([(jr * 0.62, -0.02), (jr * 0.62, 0.0), (jr * 0.2, 0.0)][::-1], (0, 0, 0), 'x', 'metal', 28); p.torna([(jr - 0.03, -h * 0.5), (0.0, -h * 0.5)][::-1], (0, 0, 0), 'x', 'fitil', 24)
    if tur == 'alasim':
        for i in range(kol):
            a = i * 2 * math.pi / kol
            for yan in (-1, 1):
                b = a + yan * 0.16; P = lambda R, aci, x: B(x, R * math.cos(aci), R * math.sin(aci)); hal = []
                for R, g, x in ((0.045, 0.20, d * 0.92), (jr * 0.45, 0.115, d * 1.0), (jr * 0.8, 0.082, d * 1.12), (jr - 0.012, 0.088, h * 0.78)):
                    w = g * jr * 0.5; t = Vector((0, 0, 0)); c = P(R, a + (b - a) * min(1, R / jr * 1.15), 0); u = P(1, b + math.pi / 2, 0); hal.append([p.bm.verts.new(c + u * k * w + B(x + q, 0, 0)) for k, q in ((-1, -0.03), (-0.86, 0), (0.86, 0), (1, -0.03))])
                for u, v in zip(hal, hal[1:]):
                    for k in range(3): p.bm.faces.new((u[k], u[k + 1], v[k + 1], v[k])).material_index = M('jant')
        p.torna([(0.075, d * 0.75), (0.07, d * 1.0), (0.034, d * 1.04), (0.03, d * 0.99), (0.0, d * 0.99)][::-1], (0, 0, 0), 'x', ['fitil', 'fitil', 'jant', 'jant'], 24)
        for i in range(5): a = (i + 0.5) * 2 * math.pi / 5; p.torna([(0.009, d * 0.9), (0.009, d * 1.06), (0.0, d * 1.06)][::-1], (0, 0.052 * math.cos(a), 0.052 * math.sin(a)), 'x', 'metal', 8)
    else:  # sac jant, delikli
        p.torna([(jr - 0.02, h * 0.55), (jr * 0.86, h * 0.3), (jr * 0.62, h * 0.62), (jr * 0.5, h * 0.66), (jr * 0.42, h * 0.5), (jr * 0.3, h * 0.5), (jr * 0.27, h * 0.9), (jr * 0.18, h * 0.98), (0, h)][::-1], (0, 0, 0), 'x', 'jant', 36)
        for i in range(10): a = i * 2 * math.pi / 10; p.torna([(jr * 0.085, h * 0.5), (0.0, h * 0.5)][::-1], (0.012, jr * 0.74 * math.cos(a), jr * 0.74 * math.sin(a)), 'x', 'fitil', 10)
        for i in range(8): a = i * 2 * math.pi / 8; p.torna([(0.014, h * 0.45), (0.014, h * 0.62), (0, h * 0.62)][::-1], (0, jr * 0.36 * math.cos(a), jr * 0.36 * math.sin(a)), 'x', 'metal', 6)
    return p.tek(ad)

def organik(ad, parcalar, voksel=0.016, oran=0.35):
    """Uzuvlari tek puruzsuz govdede kaynastirir. parcalar: [(noktalar, yaricaplar)]."""
    p = Parcalar()
    for nokta, r in parcalar:
        r = r if hasattr(r, '__len__') else [r] * len(nokta); p.boru(nokta, r, ad, 14)
        for q, k in zip(nokta, r): p.kure(k, *q, ad, n=14)
    o = p.tek('surucu'); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voksel; uygula(o); m = o.modifiers.new('s', 'SMOOTH'); m.factor = 0.6; m.iterations = 6; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = oran; uygula(o); o.data.materials.clear()
    for a in SIRA: o.data.materials.append(mal(a))
    o.data.polygons.foreach_set('material_index', [M(ad)] * len(o.data.polygons)); return puruzsuz(o, 80)

def surucu(x, y, z, el, omuz_z=-0.16):
    """Oturan surucu: kalca noktasi (x, y, z); el: direksiyondaki el yuksekligi ve z'si."""
    ey, ez = el; sy, sz = y + 0.5, z + omuz_z; a = lambda s: [(x + s * 0.17, sy, sz), (x + s * 0.24, sy - 0.24, sz + 0.12), (x + s * 0.15, ey, ez)]
    organik('giysi', [([(x, y + 0.02, z), (x, y + 0.25, z - 0.05), (x, sy - 0.05, sz)], [0.15, 0.145, 0.15]), ([(x - 0.15, sy - 0.01, sz), (x + 0.15, sy - 0.01, sz)], 0.078)] + [(a(s), [0.066, 0.052, 0.042]) for s in (1, -1)], 0.02)
    organik('pantolon', [([(x + s * 0.09, y, z), (x + s * 0.13, y + 0.06, z + 0.44)], [0.1, 0.07]) for s in (1, -1)], 0.024)
    organik('ten', [([(x, sy + 0.05, sz + 0.02), (x, sy + 0.17, sz + 0.05)], 0.055), ([(x, sy + 0.24, sz + 0.06), (x, sy + 0.18, sz + 0.095)], [0.092, 0.062])] + [([(x + s * 0.15, ey, ez), (x + s * 0.15, ey + 0.05, ez + 0.02)], 0.04) for s in (1, -1)], 0.014)
    organik('sac_', [([(x, sy + 0.275, sz + 0.035), (x, sy + 0.22, sz - 0.005)], [0.095, 0.078])], 0.014)

def goruntu(yol, uzak=6.6, aci=35, yuk=1.7, bak=(0, 0.7, 0), en=960, boy=540, ornek=28):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = ornek; sc.cycles.use_denoising = False; sc.render.resolution_x, sc.render.resolution_y = en, boy; sc.view_settings.view_transform = 'AgX'
    if not sc.world: sc.world = bpy.data.worlds.new('w')
    sc.world.use_nodes = True; n = sc.world.node_tree; bg = n.nodes['Background']
    if 'gok' not in n.nodes: k = n.nodes.new('ShaderNodeTexSky'); k.name = 'gok'; k.sun_elevation = 0.7; k.sun_rotation = 2.4; k.sun_size = 0.02; n.links.new(k.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = 0.12
    if 'yer' not in bpy.data.objects: bpy.ops.mesh.primitive_plane_add(size=80); y = bpy.context.object; y.name = 'yer'; m = bpy.data.materials.new('yer'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.2, 0.2, 0.2, 1); y.data.materials.append(m)
    c = bpy.data.objects.get('kam') or bpy.data.objects.new('kam', bpy.data.cameras.new('kam'))
    if c.name not in sc.collection.objects: sc.collection.objects.link(c)
    a = math.radians(aci); c.location = B(math.sin(a) * uzak + bak[0], yuk, math.cos(a) * uzak + bak[2]); c.rotation_euler = (B(*bak) - c.location).to_track_quat('-Z', 'Y').to_euler(); c.data.lens = 50; sc.camera = c; sc.render.filepath = yol; bpy.ops.render.render(write_still=True)
