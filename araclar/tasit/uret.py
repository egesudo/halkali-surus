# Kullanim: python uret.py <cikti klasoru> [resim klasoru] [ad ...]
import sys, os, json, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kaporta import *
import otomobiller
HEPSI = {'sedan': otomobiller.sedan, 'hatchback': otomobiller.hatchback}
try: import buyukler; HEPSI.update(buyukler.HEPSI)
except ImportError: pass
cikti, resim = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] != '-' else None
for ad in sys.argv[3:] or HEPSI:
    t = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); g, p, k = HEPSI[ad](); b = bpy.context.scene.collection.objects
    if k.get('r'):
        for ad2, yer, yn in (('WheelFrontL', 'on', 1), ('WheelFrontR', 'on', -1), ('WheelRearL', 'arka', 1), ('WheelRearR', 'arka', -1)):
            if k.get('cift') and yer == 'arka': ts = [teker(ad2, k['r'], k['en'], k['jr'], k['jant'], k.get('kol', 5))]
            else: ts = [teker(ad2, k['r'], k['en'], k['jr'], k['jant'], k.get('kol', 5))]
            x, y, z = k[yer]; ts[0].location = B(yn * x, y, z); ts[0].rotation_euler = (0, 0, 0 if yn > 0 else math.pi)
    if resim:
        u = k.get('uzak', 6.6)
        for i, (a, y) in enumerate(((38, 1.5), (90, 1.2), (205, 1.7))): goruntu(f'{resim}/{ad}-{i}.png', uzak=u, aci=a, yuk=y * k.get('yuk', 1), bak=(0, k.get('bak', 0.62), 0), en=720, boy=405, ornek=8)
        for a in ('yer', 'kam'): bpy.data.objects.remove(bpy.data.objects[a])
    bpy.ops.export_scene.gltf(filepath=f'{cikti}/{ad}.glb', export_format='GLB', export_yup=True, export_apply=True, export_texcoords=False, export_animations=False)
    json.dump(dict(palet=[dict(ad=a, renk=MAL[a][0], puruz=MAL[a][1], metal=MAL[a][2]) for a in SIRA], levhalar=k.get('lev', [])), open(f'{cikti}/{ad}.json', 'w')); print('BITTI', ad, 'ucgen', sum(sum(len(f.vertices) - 2 for f in o.data.polygons) for o in b if o.type == 'MESH'), f'{time.time() - t:.0f} sn', flush=True)
