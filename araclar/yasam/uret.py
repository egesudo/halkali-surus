# Sokak yasaminin modelleri: hayvanlar, simit arabasi, pazar tezgahlari, semaver. Hepsi bu proje icin yazildi.
# Kullanim: python uret.py <cikti klasoru> [resim klasoru] [ad ...]
# Koordinat: x sol, y yukari, z on. Kose rengi modelin rengidir; uv = (hareket turu / 8, miktar), golgelendirici oynatir.
import sys, os, math, random; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tasit'))
import bpy, bmesh
from mathutils import Vector, Matrix, noise
from kaporta import B, O, goruntu
_O = O
O = lambda v: Vector(_O(v))
KUYRUK, BAS, KANAT, KUMAS = 1, 2, 3, 4

def baglan(ad, me): o = bpy.data.objects.new(ad, me); bpy.context.scene.collection.objects.link(o); return o
def boya(me, renk, sal=None):
    """renk(p, n) -> (r, g, b); sal(p) -> (tur, miktar). Nokta oyun koordinatinda."""
    c = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); u = me.uv_layers.new(name='UVMap') if not me.uv_layers else me.uv_layers[0]
    for v in me.vertices: p, n = O(v.co), O(v.normal); c.data[v.index].color = (*(renk(p, n) if callable(renk) else renk), 1)
    for l in me.loops: t, m = sal(O(me.vertices[l.vertex_index].co)) if sal else (0, 0); u.data[l.index].uv = ((t + 0.5) / 8, 1 - m)
def orgu(damla, voksel, hedef, renk, sal=None, sis=1):
    """Kure zincirlerinden tek parca govde: birlestir, yumusat, sadelestir."""
    bm = bmesh.new()
    for d in damla:
        a, b, r1, r2 = d[:4]; r1 *= sis; r2 *= sis; e = d[4] if len(d) > 4 else (1, 1, 1); A, C = Vector(a), Vector(b); n = max(1, int((C - A).length / (min(r1, r2) * 0.45)) + 1)
        for i in range(n + 1): t = i / n; r = r1 + (r2 - r1) * t; p = A.lerp(C, t); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r, matrix=Matrix.Translation(B(*p)) @ Matrix.Diagonal((e[0], e[2], e[1], 1)))
        if (C - A).length < 1e-6: continue
    me = bpy.data.meshes.new('g'); bm.to_mesh(me); bm.free(); o = baglan('g', me); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voksel; m = o.modifiers.new('s', 'SMOOTH'); m.factor = 0.5; m.iterations = 5
    d = bpy.context.evaluated_depsgraph_get(); y = bpy.data.meshes.new_from_object(o.evaluated_get(d)); o.modifiers.clear(); o.data = y; k = o.modifiers.new('d', 'DECIMATE'); k.ratio = min(1, hedef / max(1, len(y.polygons) * 2)); d = bpy.context.evaluated_depsgraph_get(); z = bpy.data.meshes.new_from_object(o.evaluated_get(d)); o.modifiers.clear(); o.data = z
    for f in z.polygons: f.use_smooth = True
    boya(z, renk, sal); return o
def kati(f, renk, sal=None, duz=True, yer=None):
    bm = bmesh.new(); f(bm); 
    if yer is not None: bmesh.ops.transform(bm, matrix=yer, verts=bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('k'); bm.to_mesh(me); bm.free(); o = baglan('k', me)
    for p in me.polygons: p.use_smooth = not duz
    boya(me, renk, sal); return o
T = lambda x, y, z: Matrix.Translation(B(x, y, z))
def kutu(x, y, z, w, h, d, renk, ry=0, pah=0.006, rx=0):
    def f(bm):
        bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Diagonal((w, d, h, 1)))
        if pah: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=pah, segments=1, affect='EDGES')
    return kati(f, renk, yer=T(x, y, z) @ Matrix.Rotation(ry, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X'))
def boru(a, b, r, renk, n=8, r2=None):
    A, C = B(*a), B(*b); d = C - A; return kati(lambda bm: bmesh.ops.create_cone(bm, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=d.length, cap_ends=True), renk, duz=False, yer=Matrix.Translation((A + C) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4())
def kure(x, y, z, r, renk, bol=1, e=(1, 1, 1), sal=None): return kati(lambda bm: bmesh.ops.create_icosphere(bm, subdivisions=bol, radius=r, matrix=Matrix.Diagonal((e[0], e[2], e[1], 1))), renk, sal, False, T(x, y, z))
def halka(yer, R, r, renk, n=14, m=6):
    def f(bm):
        v = [[bm.verts.new(((R + r * math.cos(j / m * 6.2832)) * math.cos(i / n * 6.2832), (R + r * math.cos(j / m * 6.2832)) * math.sin(i / n * 6.2832), r * math.sin(j / m * 6.2832))) for j in range(m)] for i in range(n)]
        for i in range(n):
            for j in range(m): bm.faces.new((v[i][j], v[(i + 1) % n][j], v[(i + 1) % n][(j + 1) % m], v[i][(j + 1) % m]))
    return kati(f, renk, duz=False, yer=yer)
def levha(P, renk, sal=None, kalin=0):
    """Dortgen izgarasi: P[i][j] oyun koordinatinda nokta."""
    def f(bm):
        v = [[bm.verts.new(B(*q)) for q in s] for s in P]
        for i in range(len(P) - 1):
            for j in range(len(P[0]) - 1): bm.faces.new((v[i][j], v[i + 1][j], v[i + 1][j + 1], v[i][j + 1]))
    return kati(f, renk, sal, False)
def yazi(s, x, y, z, boyu, renk, ry=0):
    c = bpy.data.curves.new('y', 'FONT'); c.body = s; c.size = boyu; c.extrude = 0.004; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.resolution_u = 2; c.font = bpy.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', check_existing=True)
    t = baglan('y', c); d = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(t.evaluated_get(d)); bpy.data.objects.remove(t); me.transform(T(x, y, z) @ Matrix.Rotation(ry, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X')); o = baglan('y', me); me.update(); 
    while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
    boya(me, renk); return o

# --- Kedi: govde rengi ornekten gelir, desen acik-koyu carpanidir
def kedi_renk(p, n):
    s = 0.5 + 0.5 * math.sin(p.z * 78 + noise.noise(p * 14) * 2.6 + abs(p.x) * 20); k = 1 - 0.42 * max(0, min(1, (s - 0.5) * 4)) * max(0, min(1, (n.y + 0.5) * 1.6)); k *= 0.94 + 0.12 * noise.noise(p * 60)
    if n.y < -0.35: k = 1.35
    return (k, k * 0.985, k * 0.96)
def kedi_yuz(b, s=1, egim=0):
    x, y, z = b; k = []
    for i in (1, -1):
        k.append(kure(x + i * 0.0215 * s, y + 0.011 * s, z + 0.0365 * s, 0.0092 * s, (0.55, 0.62, 0.12), 1)); k.append(kure(x + i * 0.0222 * s, y + 0.011 * s, z + 0.0432 * s, 0.0044 * s, (0.01, 0.01, 0.01), 1, (0.55, 1.2, 1)))
        k.append(kati(lambda bm: bmesh.ops.create_cone(bm, segments=7, radius1=0.0245 * s, radius2=0.003, depth=0.040 * s, cap_ends=False), lambda p, n: (0.78, 0.74, 0.7), duz=False, yer=T(x + i * 0.030 * s, y + 0.050 * s, z - 0.006 * s) @ Matrix.Rotation(i * 0.26, 4, 'Y') @ Matrix.Diagonal((1, 0.42, 1, 1))))
    k.append(kure(x, y - 0.0075 * s, z + 0.0635 * s, 0.0055 * s, (0.75, 0.32, 0.3), 1)); return k
kedi_bas = lambda x, y, z: [((x, y, z - 0.008), (x, y, z + 0.006), 0.041, 0.040, (1.14, 0.95, 0.98)), ((x, y - 0.014, z + 0.026), (x, y - 0.015, z + 0.041), 0.025, 0.0195, (1.28, 0.86, 1)), ((x - .02, y - .014, z + .014), (x + .02, y - .014, z + .014), .025, .025)]
kuyruk = lambda k: lambda p: (KUYRUK, k(p))
def kedi_dur():
    d = [((0, .205, -.13), (0, .20, .09), .058, .052, (.92, 1.05, 1)), ((0, .205, .09), (0, .262, .155), .046, .033), *kedi_bas(0, .285, .182), ((0, .222, -.165), (0, .265, -.25), .016, .014), ((0, .265, -.25), (0, .37, -.285), .014, .013), ((0, .37, -.285), (0, .43, -.265), .013, .010)]
    for i, (s, k) in enumerate(((1, .012), (-1, -.022))): d += [((s * .032, .185, .085), (s * .031, .10, .088 + k), .026, .0145), ((s * .031, .10, .088 + k), (s * .030, .016, .092 + k * 2), .0135, .0115), ((s * .030, .013, .098 + k * 2), (s * .030, .013, .108 + k * 2), .0145, .0135), ((s * .036, .185, -.115), (s * .038, .115, -.085 - k), .042, .024), ((s * .038, .115, -.085 - k), (s * .036, .07, -.142 - k), .020, .0125), ((s * .036, .07, -.142 - k), (s * .035, .016, -.128 - k), .0115, .0115), ((s * .035, .013, -.118 - k), (s * .035, .013, -.108 - k), .0145, .0135)]
    return [orgu(d, .0062, 1700, kedi_renk, lambda p: (KUYRUK, max(0, -p.z - .17) * 1.0), 1.13), *kedi_yuz((0, .285, .182))]
def kedi_otur():
    d = [((0, .082, -.055), (0, .21, .038), .078, .053, (.95, 1, 1)), ((0, .21, .038), (0, .285, .062), .045, .033), *kedi_bas(0, .318, .080), ((0, .025, -.115), (.075, .02, -.095), .016, .016), ((.075, .02, -.095), (.115, .018, -.02), .016, .014), ((.115, .018, -.02), (.09, .017, .055), .014, .011)]
    for s in (1, -1): d += [((s * .030, .185, .055), (s * .028, .08, .082), .025, .0145), ((s * .028, .08, .082), (s * .027, .016, .088), .0135, .0125), ((s * .027, .013, .094), (s * .027, .013, .104), .015, .0135), ((s * .058, .070, -.035), (s * .062, .055, .015), .050, .034), ((s * .058, .015, .02), (s * .056, .014, .052), .018, .0145)]
    return [orgu(d, .0062, 1500, kedi_renk, lambda p: (KUYRUK, max(0, p.x - .07) * .8 if p.y < .05 else 0), 1.12), *kedi_yuz((0, .318, .080))]
def kedi_yat():
    d = [((0, .075, -.10), (0, .078, .055), .074, .066, (1.05, .95, 1)), ((0, .10, .06), (0, .142, .115), .046, .033), *kedi_bas(0, .160, .138), ((0, .03, -.165), (.09, .022, -.13), .017, .016), ((.09, .022, -.13), (.115, .019, -.03), .016, .011)]
    for s in (1, -1): d += [((s * .034, .020, .06), (s * .030, .018, .135), .020, .0155), ((s * .058, .05, -.09), (s * .064, .038, -.03), .046, .028)]
    return [orgu(d, .0062, 1300, kedi_renk, lambda p: (KUYRUK, max(0, p.x - .08) * .7 if p.y < .04 else 0), 1.1), *kedi_yuz((0, .160, .138))]

# --- Sokak kopegi: kulaginda belediyenin asi kupesi
def kopek_renk(bz, by):
    def f(p, n):
        k = 0.94 + 0.13 * noise.noise(p * 22) + (0.12 if n.y < -0.3 else 0) - 0.16 * max(0, min(1, n.y * 1.3)) * (0.6 + 0.4 * noise.noise(p * 7)); u = max(0, min(1, (p.z - bz - .035) / .045)) * (1 if abs(p.y - by) < .11 else 0); return tuple((1 - u) * k * c + u * m for c, m in zip((1, .985, .96), (.17, .14, .12)))
    return f
def kopek_yuz(x, y, z, yatik=False):
    k = [kure(x, y - .018, z + .163, .0165, (.012, .012, .013), 1, (1.2, .85, .9))]
    for s in (1, -1):
        k += [kure(x + s * .046, y + .020, z + .070, .0120, (.035, .018, .008), 1), kure(x + s * .0495, y + .0240, z + .0790, .0028, (.8, .8, .8), 1)]
        P = [[(x + s * (.062 + .026 * a - .006 * abs(b)), y + .066 - .104 * a ** 1.25, z + .006 + b * .036 * (1 - .55 * a ** 1.6) + .012 * a) for b in (-1, -.4, .4, 1)] for a in (0, .3, .6, .85, 1)]; k.append(levha(P, (.50, .42, .35)))
    k.append(kati(lambda bm: bmesh.ops.create_cone(bm, segments=10, radius1=.0165, radius2=.0165, depth=.006, cap_ends=True), (1.35, .92, .08), duz=True, yer=T(x + .094, y + .004, z + .016) @ Matrix.Rotation(math.pi / 2, 4, 'Y'))); return k
kopek_bas = lambda x, y, z: [((x, y, z), (x, y + .004, z + .035), 0.076, .066, (1.02, .92, 1)), ((x, y - .022, z + .070), (x, y - .030, z + .132), .046, .034, (1, .92, 1))]
def kopek_dur():
    d = [((0, .50, -.26), (0, .49, .16), .108, .140, (.86, 1.02, 1)), ((0, .53, .20), (0, .68, .345), .098, .070), *kopek_bas(0, .725, .385), ((0, .54, -.35), (0, .52, -.47), .034, .032), ((0, .52, -.47), (0, .41, -.545), .032, .019)]
    for s, k in ((1, .03), (-1, -.045)): d += [((s * .082, .45, .17), (s * .084, .25, .165 + k), .062, .034), ((s * .084, .25, .165 + k), (s * .084, .035, .175 + k), .031, .026), ((s * .084, .027, .19 + k), (s * .084, .026, .215 + k), .034, .030), ((s * .082, .47, -.27), (s * .092, .31, -.215 - k), .092, .048), ((s * .092, .31, -.215 - k), (s * .092, .18, -.335 - k), .042, .027), ((s * .092, .18, -.335 - k), (s * .092, .035, -.305 - k), .025, .025), ((s * .092, .027, -.285 - k), (s * .092, .026, -.262 - k), .034, .029)]
    return [orgu(d, .0125, 2200, kopek_renk(.385, .725), lambda p: (KUYRUK, max(0, -p.z - .37) * 1.5), 1.17), *kopek_yuz(0, .725, .385)]
def kopek_otur():
    d = [((0, .165, -.17), (0, .42, .02), .145, .122, (.88, 1, 1)), ((0, .46, .04), (0, .60, .115), .100, .070), *kopek_bas(0, .645, .150), ((0, .06, -.29), (.03, .035, -.43), .034, .032), ((.03, .035, -.43), (.12, .028, -.52), .032, .019)]
    for s in (1, -1): d += [((s * .080, .37, .06), (s * .082, .20, .105), .058, .034), ((s * .082, .20, .105), (s * .082, .035, .115), .031, .027), ((s * .082, .027, .13), (s * .082, .026, .155), .034, .030), ((s * .118, .15, -.13), (s * .135, .12, -.02), .105, .066), ((s * .135, .032, -.05), (s * .13, .030, .055), .036, .031)]
    return [orgu(d, .0125, 2100, kopek_renk(.150, .645), lambda p: (KUYRUK, max(0, -p.z - .30) * 1.2 if p.y < .1 else 0), 1.15), *kopek_yuz(0, .645, .150)]
def kopek_yat():
    d = [((0, .135, -.30), (0, .150, .10), .132, .138, (1.02, .95, 1)), ((0, .17, .16), (0, .145, .33), .100, .070), *kopek_bas(0, .118, .375), ((0, .06, -.42), (-.10, .035, -.50), .034, .032), ((-.10, .035, -.50), (-.22, .028, -.44), .032, .018)]
    for s in (1, -1): d += [((s * .105, .10, .12), (s * .125, .045, .28), .058, .036), ((s * .125, .045, .28), (s * .105, .032, .47), .034, .031), ((s * .125, .115, -.27), (s * .155, .085, -.13), .098, .060), ((s * .165, .038, -.20), (s * .165, .032, -.06), .036, .032)]
    return [orgu(d, .0125, 2100, kopek_renk(.375, .118), lambda p: (KUYRUK, max(0, -p.x - .10) * .8 if p.z < -.38 else 0), 1.12), *kopek_yuz(0, .118, .375)]

# --- Guvercin
def gu_renk(p, n):
    if p.z > .055 and p.y > .135: a = .5 + .5 * math.sin(p.y * 160 + p.x * 90); return (.10 + .10 * (1 - a), .17 + .10 * a, .17) if p.y < .19 else (.20, .22, .26)
    k = .42 + .08 * noise.noise(p * 40); b = 1 if n.y > -.2 and (-.075 < p.z < -.058 or -.115 < p.z < -.10) and abs(p.x) > .018 else 0; return (.07, .07, .08) if b or p.z < -.175 else (k, k * 1.05, k * 1.13)
def gu_bas(y, z): return [kure(s * .0165, y + .004, z + .012, .0048, (.75, .22, .03), 1) for s in (1, -1)] + [boru((0, y - .003, z + .018), (0, y - .008, z + .047), .0055, (.12, .11, .11), 6, .0015), kure(0, y + .003, z + .022, .006, (.85, .83, .8), 1, (1, .8, 1))]
def guvercin_yer():
    sb = lambda p: (BAS, max(0, min(1, (p.y - .15) * 14)) * .035 if p.z > .04 else 0); d = [((0, .100, -.07), (0, .122, .035), .038, .052, (.95, .95, 1)), ((0, .135, .06), (0, .19, .080), .038, .023), ((0, .205, .086), (0, .206, .090), .0235, .022), ((0, .088, -.12), (0, .076, -.205), .024, .010, (1.6, .55, 1))]
    k = [orgu(d, .0052, 620, gu_renk, sb), *gu_bas(.206, .088)]
    for s in (1, -1): k += [boru((s * .022, .065, .0), (s * .022, .006, .006), .0045, (.62, .12, .10), 5), kutu(s * .022, .004, .016, .020, .006, .040, (.62, .12, .10), pah=0)]
    return k
def guvercin_uc():
    d = [((0, 0, -.08), (0, .006, .06), .034, .046, (.95, .9, 1)), ((0, .01, .08), (0, .024, .12), .032, .022), ((0, .026, .13), (0, .026, .134), .0225, .021), ((0, -.002, -.12), (0, -.004, -.21), .024, .010, (2.6, .4, 1))]; k = [orgu(d, .0052, 480, lambda p, n: (.20, .22, .26) if p.z > .10 else (.07, .07, .08) if p.z < -.19 else (.42, .44, .48))]
    for s in (1, -1): P = [[(s * (.03 + .30 * a), .012 + .02 * math.sin(a * 3.1), (.055 if b == 0 else -.075 + .045 * a) * (1 - b * .0) - .10 * a ** 2 + (-.03 * b)) for b in (0, .5, 1)] for a in (0, .25, .5, .75, 1)]; P = [[(p[0][0], p[0][1], p[0][2]), (p[0][0], p[0][1] - .002, (p[0][2] + p[2][2]) / 2), p[2]] for p in P]; k.append(levha(P, lambda p, n: (.10, .10, .11) if abs(p.x) > .25 else (.50, .52, .57), lambda p: (KANAT, max(0, abs(p.x) - .03))))
    return k + gu_bas(.026, .132)

# --- Simit arabasi
AHSAP, KIRMIZI, SARI, KREM, DEMIR = (.36, .19, .08), (.62, .045, .035), (.86, .55, .08), (.88, .83, .72), (.10, .10, .11)
def simit(x, y, z, a, e): return halka(T(x, y, z) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(e, 4, 'X'), .062, .0165, lambda p, n: tuple(c * (1.35 if noise.noise(p * 210) > .22 else 1) for c in (.50, .245, .075)), 14, 6)
def simit_arabasi():
    r = random.Random(5); k = [kutu(0, .72, 0, 1.25, .34, .62, KIRMIZI, pah=.012), kutu(0, .905, 0, 1.31, .035, .68, AHSAP), kutu(0, .55, 0, 1.31, .03, .68, AHSAP)]
    for s in (1, -1):
        for i in range(9): k.append(kutu(-.52 + i * .13, .72, s * .313, .065, .27, .008, SARI if i % 2 else KREM, pah=0))
        for z in (.30, -.30): k.append(kutu(s * .60, 1.24, z, .035, .66, .035, AHSAP))
        k += [kutu(s * .60, 1.18, 0, .02, .02, .60, AHSAP), boru((s * .16 - .62 - .16 * s, .66, s * .24), (-1.06, .86, s * .24), .017, AHSAP), kutu(s * .60, 1.56, 0, .035, .035, .64, AHSAP)]
        W = (.10, .36, s * .39); k.append(halka(T(*W) @ Matrix.Rotation(math.pi / 2, 4, 'X'), .335, .022, DEMIR, 26, 6)); k.append(boru((W[0], W[1], s * .33), (W[0], W[1], s * .43), .035, KIRMIZI, 10))
        for i in range(10): a = i / 10 * 6.2832; k.append(boru(W, (W[0] + .32 * math.cos(a), W[1] + .32 * math.sin(a), W[2]), .0095, KIRMIZI, 5))
        k += [kutu(0, 1.56, s * .30, 1.2, .035, .035, AHSAP), yazi('SİMİT', 0, 1.655, s * .325, .15, KREM, 0 if s > 0 else math.pi), kutu(0, 1.655, s * .30, 1.2, .16, .03, KIRMIZI, pah=.004)]
    k += [boru((-1.06, .86, -.27), (-1.06, .86, .27), .019, AHSAP), kutu(-.52, .28, 0, .04, .52, .04, AHSAP), boru((.10, .36, -.4), (.10, .36, .4), .016, DEMIR)]
    P = [[(x, 1.75 + .20 * math.cos(b * 1.45) - .20 * math.cos(1.45), b * .40) for b in (-1, -.6, -.2, .2, .6, 1)] for x in [-.70 + i * .14 for i in range(11)]]
    for i in range(10): k.append(levha([P[i], P[i + 1]], KIRMIZI if i % 2 else KREM))
    for kat, y in enumerate((.945, 1.18, 1.38)):
        if kat: k.append(kutu(0, y - .02, 0, 1.16, .014, .54, (.55, .60, .60), pah=0))
        for i in range(8):
            for j in range(3 if kat < 2 else 2):
                if r.random() < .9:
                    for u in range(r.choice((1, 2, 2, 3)) if kat < 2 else 1): k.append(simit(-.50 + i * .143 + r.uniform(-.008, .008), y + .012 + u * .030, -.17 + j * .17, r.random() * 3, r.uniform(-.12, .12)))
    return k

# --- Pazar tezgahi
def tente(renk, renk2, w=2.7, d=2.5, h=2.35):
    k = []; N = 12
    def y(a, b): return h + .30 * (1 - abs(b)) - .07 * math.sin((a * .5 + .5) * math.pi) * (1 - b * b * .4) - .03 * math.sin(a * 9) * abs(b)
    X = [-1 + 2 * i / N for i in range(N + 1)]; Z = [-1, -.66, -.33, 0, .33, .66, 1]
    for i in range(N): k.append(levha([[(a * w / 2, y(a, b), b * d / 2) for b in Z] for a in X[i:i + 2]], renk if i % 2 else renk2, lambda p: (KUMAS, .018)))
    for s in (1, -1): k.append(levha([[(a * w / 2, y(a, s) - v, s * (d / 2 + .02 * (v > 0))) for v in (0, .11, .2 - .05 * (i % 2))] for i, a in enumerate(X)], renk, lambda p: (KUMAS, .03 if p.y < h - .05 else .018)))
    for sx in (1, -1):
        for sz in (1, -1): k.append(boru((sx * (w / 2 - .05), 0, sz * (d / 2 - .06)), (sx * (w / 2 - .05), h - .02, sz * (d / 2 - .06)), .021, (.45, .46, .47)))
        k.append(boru((sx * (w / 2 - .05), h - .06, -d / 2), (sx * (w / 2 - .05), h - .06, d / 2), .017, (.45, .46, .47)))
    return k
def tabla(): return [kutu(0, .70, .28, 2.45, .05, 1.35, (.42, .29, .17), rx=0), levha([[(x, .72 - v, .965 + .02 * math.sin(x * 14) * v) for v in (0, .3, .62)] for x in [-1.22 + i * .1525 for i in range(17)]], (.10, .26, .12)), *[levha([[(s * 1.225, .72 - v, z) for v in (0, .62)] for z in (.95, .3, -.38)], (.10, .26, .12)) for s in (1, -1)]]
def kasa(x, z, w, d, renk, r, R, boyu=.055, ez=(1, 1, 1), yigin=1.0):
    k = [kutu(x, .775, z + s * d / 2, w, .10, .012, (.62, .46, .27), pah=0) for s in (1, -1)] + [kutu(x + s * w / 2, .775, z, .012, .10, d, (.62, .46, .27), pah=0) for s in (1, -1)]; k.append(kutu(x, .79, z, w - .02, .03, d - .02, tuple(c * .45 for c in renk), pah=0)); nx, nz = int((w - .02) / (boyu * 1.9)), int((d - .02) / (boyu * 1.9))
    for i in range(nx):
        for j in range(nz):
            a, b = (i + .5) / nx - .5, (j + .5) / nz - .5; t = r.uniform(.82, 1.14); k.append(kure(x + a * (w - .03) + r.uniform(-.006, .006), .825 + yigin * .075 * (1 - 3.2 * (a * a + b * b)) + r.uniform(-.008, .008), z + b * (d - .03) + r.uniform(-.006, .006), boyu * r.uniform(.92, 1.08), tuple(min(1, c * t) for c in renk), 1, ez))
    return k
def fiyat(x, z, s): return [boru((x, .82, z), (x, 1.03, z), .004, (.6, .45, .25), 5), kutu(x, 1.07, z, .15, .10, .004, (.93, .90, .80), pah=0), yazi(s, x, 1.07, z + .004, .062, (.55, .03, .03), 0), yazi(s, x, 1.07, z - .004, .062, (.55, .03, .03), math.pi)]
def meyve():
    r = random.Random(3); k = tente(KIRMIZI, (.90, .88, .82)) + tabla(); A = [((.72, .06, .03), .052, 1.0, '35'), ((.90, .38, .03), .056, 1.1, '30'), ((.88, .70, .10), .055, 1.0, '45'), ((.42, .58, .10), .050, 1.0, '40'), ((.45, .035, .10), .050, .9, '50'), ((.80, .52, .20), .058, .9, '55')]
    for i, (c, b, y, f) in enumerate(A): x, z = -.80 + (i % 3) * .80, .02 + (i // 3) * .60; k += kasa(x, z, .74, .54, c, r, 1, b, (1, .94, 1), y); k += fiyat(x, z + .29, f)
    for i in range(5): k.append(kure(-1.0 + i * .30 + r.uniform(-.03, .03), .13, 1.22 + r.uniform(-.04, .04), .145, lambda p, n: (.05, .17, .05) if math.sin(math.atan2(p.z - 1.22, p.x) * 9 + p.y * 8) > .1 else (.20, .40, .14), 2, (1, .92, 1.15)))
    return k
def sebze():
    r = random.Random(8); k = tente((.05, .18, .46), (.07, .24, .56)) + tabla(); A = [((.70, .05, .03), .045, (1, .9, 1), '25'), ((.10, .28, .06), .030, (.9, .9, 2.6), '30'), ((.16, .045, .16), .042, (.95, .95, 2.1), '35'), ((.30, .50, .10), .028, (.8, .8, 2.7), '60'), ((.62, .42, .20), .046, (1.05, .85, 1.2), '15'), ((.88, .42, .06), .030, (.85, .85, 2.7), '20')]
    for i, (c, b, e, f) in enumerate(A): x, z = -.80 + (i % 3) * .80, .02 + (i // 3) * .60; k += kasa(x, z, .74, .54, c, r, 1, b, e, 1.0); k += fiyat(x, z + .29, f)
    for i in range(6): k.append(orgu([((-1.05 + i * .24, .10 + .02 * (i % 2), 1.20), (-1.05 + i * .24, .13, 1.21), .095, .085)], .016, 240, lambda p, n: tuple(c * (1 + .5 * noise.noise(p * 26)) for c in (.34, .50, .20))))
    return k
def giysi():
    r = random.Random(11); k = tente((.07, .30, .16), (.88, .87, .82)) + tabla(); R = [(.05, .09, .20), (.45, .05, .07), (.78, .74, .66), (.10, .10, .11), (.20, .34, .42), (.60, .42, .10), (.36, .12, .26), (.30, .33, .30)]
    k.append(boru((-1.25, 1.95, .95), (1.25, 1.95, .95), .012, (.5, .5, .52)))
    for i in range(9): x = -1.08 + i * .27; c = R[r.randrange(8)]; w = .17; P = [[(x + (a - .5) * .05, y, .95 + s) for y, s in ((1.88, -.04), (1.84, -w), (1.62, -w - .02), (1.60, -w * .66), (1.25, -w * .70))] for a in (0, 1)]; Q = [[(x + (a - .5) * .05, y, .95 + s) for y, s in ((1.88, .04), (1.84, w), (1.62, w + .02), (1.60, w * .66), (1.25, w * .70))] for a in (0, 1)]; al = lambda p: (KUMAS, max(0, 1.88 - p.y) * .05); [k.append(levha([[P[a][j], Q[a][j]] for j in range(5)], c, al)) for a in (0, 1)]; k.append(boru((x, 1.95, .95), (x, 1.88, .95), .004, (.6, .6, .6), 4))
    for i in range(7):
        for j in range(3):
            for u in range(r.randrange(2, 6)): k.append(kutu(-1.02 + i * .34 + r.uniform(-.01, .01), .745 + u * .035, -.18 + j * .42, .29, .032, .34, R[r.randrange(8)], r.uniform(-.06, .06), .008))
    return k
def semaver():
    PIR, IN = (.72, .70, .68), (.55, .56, .58); k = [kutu(0, .74, 0, .95, .035, .55, (.40, .25, .13)), *[kutu(sx * .42, .37, sz * .22, .05, .72, .05, (.30, .18, .09)) for sx in (1, -1) for sz in (1, -1)]]
    prof = [(.0, .775), (.10, .78), (.095, .82), (.055, .845), (.075, .88), (.135, .95), (.145, 1.06), (.135, 1.16), (.11, 1.20), (.115, 1.215), (.07, 1.23), (.065, 1.29), (.0, 1.295)]
    def f(bm):
        n = 20; v = [[bm.verts.new(B(.18 + r * math.cos(i / n * 6.2832), y, r * math.sin(i / n * 6.2832))) for i in range(n)] for r, y in prof]
        for a in range(len(prof) - 1):
            for i in range(n): bm.faces.new((v[a][i], v[a][(i + 1) % n], v[a + 1][(i + 1) % n], v[a + 1][i]))
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    k += [kati(f, PIR, duz=False), kure(.18, 1.35, 0, .075, (.86, .85, .83), 2, (1, .82, 1)), boru((.18, 1.40, 0), (.18, 1.435, 0), .012, DEMIR, 6), boru((.25, 1.36, 0), (.315, 1.41, 0), .013, (.86, .85, .83), 6, .008), boru((.18, .90, .135), (.18, .90, .20), .010, IN, 6)]
    for s in (1, -1): k.append(halka(T(.18 + s * .165, 1.06, 0) @ Matrix.Rotation(math.pi / 2, 4, 'X'), .035, .007, DEMIR, 10, 5))
    for i in range(8): x, z = -.34 + (i % 4) * .095, -.08 + (i // 4) * .15; k += [boru((x, .762, z), (x, .768, z), .040, (.92, .91, .88), 12), boru((x, .772, z), (x, .845, z), .020, (.50, .13, .035) if i < 5 else (.80, .84, .84), 10, .026)]
    return k
def elektrik(): return [kutu(0, 7.35, 0, 1.5, .09, .09, (.36, .37, .38)), kutu(0, 6.75, 0, 1.1, .09, .09, (.36, .37, .38)), *[boru((x, y + .04, 0), (x, y + .17, 0), .035, (.42, .20, .12), 8, .025) for x, y in ((-.68, 7.35), (0, 7.35), (.68, 7.35), (-.48, 6.75), (.48, 6.75))], kutu(.17, 5.2, 0, .22, .46, .30, (.48, .50, .50)), boru((.17, 5.4, 0), (.05, 6.7, 0), .012, DEMIR, 5)]

HEPSI = dict(kedi_dur=kedi_dur, kedi_otur=kedi_otur, kedi_yat=kedi_yat, kopek_dur=kopek_dur, kopek_otur=kopek_otur, kopek_yat=kopek_yat, guvercin_yer=guvercin_yer, guvercin_uc=guvercin_uc, simit_arabasi=simit_arabasi, tezgah_meyve=meyve, tezgah_sebze=sebze, tezgah_giysi=giysi, semaver=semaver, elektrik=elektrik)
UZAK = dict(kedi=.95, guvercin=.62, kopek=1.75, simit=3.3, tezgah=5.6, semaver=2.2, elektrik=4); TON = dict(kedi=(.55, .42, .30), kopek=(.62, .46, .30))
if __name__ == '__main__':
    cikti, resim = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] != '-' else None
    for ad in sys.argv[3:] or HEPSI:
        bpy.ops.wm.read_factory_settings(use_empty=True); l = HEPSI[ad](); c = bpy.context
        for o in bpy.data.objects: o.select_set(o in l)
        c.view_layer.objects.active = l[0]; bpy.ops.object.join(); o = c.view_layer.objects.active; o.name = o.data.name = ad; print('BITTI', ad, sum(len(f.vertices) - 2 for f in o.data.polygons)); m = bpy.data.materials.new('m'); m.use_nodes = True; o.data.materials.clear(); o.data.materials.append(m); n = m.node_tree; a = n.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; b = n.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .75; kok = ad.split('_')[0]
        o.data.color_attributes.active_color_name = 'Col'; o.data.attributes.render_color_index = 0; n.links.new(a.outputs[0], b.inputs['Base Color'])
        bpy.ops.export_scene.gltf(filepath=f'{cikti}/{ad}.glb', export_format='GLB', export_yup=True, export_apply=True, export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
        if resim:
            mix = n.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs[0].default_value = 1; n.links.new(a.outputs[0], mix.inputs[6]); mix.inputs[7].default_value = (*TON.get(kok, (1, 1, 1)), 1); n.links.new(mix.outputs[2], b.inputs['Base Color']); y = max((O(v.co).y for v in o.data.vertices)) * .52; goruntu(f'{resim}/{ad}.png', uzak=UZAK[kok], aci=35, yuk=y + UZAK[kok] * .28, bak=(0, y, 0), en=480, boy=400, ornek=12)
