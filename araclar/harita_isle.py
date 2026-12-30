"""OSM ham verisini (map.json parcalari + mahalle sinirlari) onizleme verisine cevirir.
Kullanim: python3 harita_isle.py <parcalar> <sinirlar> <cikti.json>
Koordinat: desimetre, x dogu, z guney; merkez kutunun ortasi."""
import json,glob,sys,math,heapq,collections as C
S,W_,N_,E=41.0145,28.7625,41.0385,28.7985
LA,LO=(S+N_)/2,(W_+E)/2; KX=111320*math.cos(math.radians(LA)); KZ=110574+560*0  # m/derece
KZ=111050
N,W,R={}, {}, {}
for f in sorted(glob.glob(sys.argv[1]+'/*.json')):
    for x in json.load(open(f))['elements']: {'node':N,'way':W,'relation':R}[x['type']][x['id']]=x
P={i:((n['lon']-LO)*KX,(LA-n['lat'])*KZ) for i,n in N.items()}
HX,HZ=(E-LO)*KX,(LA-S)*KZ
ic=lambda p:abs(p[0])<=HX and abs(p[1])<=HZ
dm=lambda ps:[round(v*10) for p in ps for v in p]
rnd=lambda i:((i*2654435761)&0xffffffff)/2**32
def alan(p): return sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(p,p[1:]+p[:1]))/2
def ort(p): return sum(a[0] for a in p)/len(p),sum(a[1] for a in p)/len(p)
def icinde(q,p):
    r=False
    for a,b in zip(p,p[1:]+p[:1]):
        if (a[1]>q[1])!=(b[1]>q[1]) and q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0]: r=not r
    return r
def halka(w):
    p=[P[i] for i in w['nodes'] if i in P]
    return p[:-1] if len(p)>3 and p[0]==p[-1] else p
def sayi(v):
    try: return float(str(v).split(';')[0].replace('m','').replace(',','.'))
    except ValueError: return None
out=[]
# --- binalar
B=[]
def bina(i,t,p,delik=()):
    if len(p)<3 or not ic(ort(p)): return
    B.append(dict(i=i,t=t,p=p,d=list(delik),c=ort(p),a=abs(alan(p)),k=sayi(t.get('building:levels')),h=sayi(t.get('height'))))
for w in W.values():
    t=w.get('tags',{})
    if 'building' in t: bina(w['id'],t,halka(w))
for r in R.values():
    t=r.get('tags',{})
    if 'building' in t and t.get('type')=='multipolygon':
        m=[(q['role'],halka(W[q['ref']])) for q in r['members'] if q['type']=='way' and q['ref'] in W and W[q['ref']]['nodes'][0]==W[q['ref']]['nodes'][-1]]
        for o in [p for role,p in m if role=='outer']: bina(r['id'],t,o,[p for role,p in m if role=='inner' and icinde(p[0],o)])
bil=[b for b in B if b['k']]
def kat(b):
    y=b['t']['building']
    if y in('house','detached'): return 2
    if y in('warehouse','industrial','roof','garage','garages','shed','kiosk','service'): return 1.5
    if y in('school','kindergarten'): return 4
    if y=='mosque' or b['t'].get('amenity')=='place_of_worship': return 3
    if b['a']<45: return 1
    k=sorted(x['k'] for x in bil if math.dist(x['c'],b['c'])<150 and .4<x['a']/b['a']<2.5)
    if len(k)>=3: return k[len(k)//2]
    if y=='apartments': return 6+int(rnd(b['i'])*4)
    if b['a']>1500: return 3
    return 4+int(rnd(b['i'])*3)
dukkan=[n for n in N.values() if ('shop' in n.get('tags',{}) or n.get('tags',{}).get('amenity') in('pharmacy','cafe','fast_food','restaurant','bank'))and ic(P[n['id']])]
ana=[P[i] for w in W.values() if w.get('tags',{}).get('highway') in('secondary','tertiary') for i in w['nodes'] if i in P and ic(P[i])]
gercek=0
for b in B:
    y=b['t']['building']; cami=y=='mosque' or b['t'].get('amenity')=='place_of_worship'
    k=b['k'] or kat(b); gercek+=bool(b['k'] or b['h'])
    h=b['h'] or k*3+ (.8 if k>1 else 0)
    tur=1 if cami else 2 if y in('warehouse','industrial','roof','garage','garages','shed','service') or b['a']>2500 else 3 if y in('school','kindergarten','university','hospital','commercial','office','retail','train_station') else 0
    s=int(any(icinde(P[n['id']],b['p']) for n in dukkan) or (tur==0 and any(math.dist(b['c'],q)<24 for q in ana)))
    p=b['p'] if alan(b['p'])>0 else b['p'][::-1]
    o=['b',b['i']%9973,tur,round(h*10),s,dm(p)]
    if b['d']: o.append([dm(q) for q in b['d']])
    out.append(o)
# --- yollar: genislik ve yukseklik
G={'primary':10.5,'secondary':9,'tertiary':8,'residential':6,'unclassified':6,'living_street':5,'service':4,'primary_link':5,'secondary_link':5,'tertiary_link':5,'pedestrian':4,'footway':2,'path':1.6,'steps':2,'cycleway':2}
SIN={'primary':0,'secondary':1,'tertiary':2,'primary_link':3,'secondary_link':3,'tertiary_link':3,'residential':4,'unclassified':4,'living_street':4,'service':5,'pedestrian':6,'footway':7,'path':7,'steps':7,'cycleway':8}
Y=[w for w in W.values() if w.get('tags',{}).get('highway') in G and w['tags'].get('area')!='yes' and any(i in P and ic(P[i]) for i in w['nodes'])]
def sev(t):
    l=sayi(t.get('layer')) or 0
    if t.get('bridge','no')!='no': return max(l,1)*6
    if t.get('tunnel','no') not in('no','building_passage'): return min(l,-1)*6
    return 0
arac=[w for w in Y if SIN[w['tags']['highway']]<=5]
kom=C.defaultdict(list); sab={}
for w in arac:
    v=[i for i in w['nodes'] if i in P]
    for a,b in zip(v,v[1:]): d=math.dist(P[a],P[b]); kom[a].append((b,d)); kom[b].append((a,d))
    if sev(w['tags']):
        for i in v: sab[i]=sev(w['tags'])
def yay(isaret):
    H={};q=[(-abs(h),i) for i,h in sab.items() if h*isaret>0]; heapq.heapify(q)
    while q:
        h,i=heapq.heappop(q); h=-h
        if i in H: continue
        H[i]=h
        for j,d in kom[i]:
            if j not in H and h-d*.08>0: heapq.heappush(q,(-(h-d*.08),j))
    return H
U,A=yay(1),yay(-1)
yuk=lambda i:sab.get(i,U.get(i,0)-A.get(i,0))
sey=0;egim=[]
for w in Y:
    t=w['tags'];c=SIN[t['highway']];v=[i for i in w['nodes'] if i in P]
    if len(v)<2: continue
    g=G[t['highway']]; l=sayi(t.get('lanes'))
    if c<=5 and l: g=max(3.5,l*3.25)
    s=sev(t); y=[yuk(i) if c<=5 else s for i in v]
    if c>5 and t.get('tunnel','no')!='no': continue
    # sadece kutuya yakin kisim
    if c<=5:
        for a,b,ya,yb in zip(v,v[1:],y,y[1:]):
            d=math.dist(P[a],P[b]); 
            if ic(P[a]): sey+=d
            if d>3: egim.append((abs(ya-yb)/d,t.get('name'),round(d)))
    o=['y',c,round(g*10),1 if s>0 else -1 if s<0 else 0,int(t.get('oneway')=='yes'),t.get('name',''),dm([P[i] for i in v])]
    if any(y): o.append([round(q*10) for q in y])
    out.append(o)
# --- alanlar, raylar, noktalar
def tur(t):
    if t.get('natural')=='water' or t.get('leisure')=='swimming_pool': return 'su'
    if t.get('leisure') in('pitch','track'): return 'saha'
    if t.get('leisure') in('park','garden','playground') or t.get('landuse') in('grass','forest','meadow','farmland','greenfield') or t.get('natural') in('wood','scrub','grassland'): return 'yesil'
    if t.get('amenity')=='parking' and t.get('parking') not in('underground','multi-storey'): return 'otopark'
    if t.get('landuse')=='construction': return 'toprak'
for w in W.values():
    t=w.get('tags',{}); k=tur(t)
    if k and 'building' not in t and w['nodes'][0]==w['nodes'][-1]:
        p=halka(w)
        if len(p)>2 and any(map(ic,p)): out.append(['a',k,dm(p)])
    if t.get('railway') in('rail','light_rail') and t.get('tunnel','no')=='no':
        p=[P[i] for i in w['nodes'] if i in P]
        if any(map(ic,p)): out.append(['r',dm(p)])
    if t.get('railway')=='platform':
        p=halka(w)
        if len(p)>2 and any(map(ic,p)): out.append(['a','peron',dm(p)])
say=C.Counter()
for i,n in N.items():
    t=n.get('tags',{});k=None
    if not ic(P[i]): continue
    if t.get('natural')=='tree':k='agac'
    elif t.get('highway')=='traffic_signals':k='isik'
    elif t.get('highway')=='bus_stop':k='durak'
    elif t.get('railway')=='station':k='gar'
    if k: say[k]+=1; out.append(['n',k,t.get('name','') if k in('gar',) else '',dm([P[i]])])
# --- mahalle sinirlari
for f in sorted(glob.glob(sys.argv[2]+'/*.json')):
    e=json.load(open(f))['elements'];r=[x for x in e if x['type']=='relation'][0]
    n={x['id']:((x['lon']-LO)*KX,(LA-x['lat'])*KZ) for x in e if x['type']=='node'}
    w={x['id']:x['nodes'] for x in e if x['type']=='way'}
    par=[w[m['ref']] for m in r['members'] if m['type']=='way' and m['ref'] in w and m['role']!='inner']
    z=par.pop(0)[:]
    while par:
        for q in par:
            if q[0]==z[-1]: z+=q[1:];break
            if q[-1]==z[-1]: z+=q[::-1][1:];break
        else: print('UYARI sinir kapanmadi',r['tags']['name']);break
        par.remove(q)
    out.append(['m',r['tags']['name'],dm([n[i] for i in z])])
out.insert(0,['k',round(HX*10),round(HZ*10)])
open(sys.argv[3],'w').write('[\n'+',\n'.join(json.dumps(o,ensure_ascii=False,separators=(',',':')) for o in out)+'\n]')
# --- dogruluk raporu
izgara=C.defaultdict(list)
for b in B:
    xs=[p[0] for p in b['p']];zs=[p[1] for p in b['p']]
    for gx in range(int(min(xs)//50),int(max(xs)//50)+1):
        for gz in range(int(min(zs)//50),int(max(zs)//50)+1): izgara[gx,gz].append(b)
ck=set();top=0;kot=0
for w in arac:
    if w['tags'].get('tunnel') or w['tags'].get('bridge'): continue
    v=[P[i] for i in w['nodes'] if i in P]
    for a,b in zip(v,v[1:]):
        n=max(1,int(math.dist(a,b)//5))
        for j in range(n):
            q=(a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n); top+=1
            for z in izgara.get((int(q[0]//50),int(q[1]//50)),()):
                if z['t']['building']!='roof' and icinde(q,z['p']): ck.add(z['i']);kot+=1;break
print(f"kutu {2*HX/1000:.2f} x {2*HZ/1000:.2f} km | bina {len(B)} gercek kat/yukseklik {gercek} | dukkanli {sum(o[4] for o in out if o[0]=='b')} | cami {sum(o[2]==1 for o in out if o[0]=='b')} | surulebilir {sey/1000:.1f} km | {dict(say)}")
print(f"yol ortasi binaya giren nokta {kot}/{top}, bina {len(ck)}")
print('en dik',sorted(egim,key=lambda q:-q[0])[:6])
