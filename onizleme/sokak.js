// Ornek sokak: gorsel dil ve Turkiye'ye ozgu ayrintilar. Her sey koddan uretilir. Yol z boyunca, metre.
import * as T from 'three';import{rnd}from'./dunya.js';
const C=c=>new T.Color(c),PI=Math.PI;
class Yapi{constructor(){this.g=[]} // renkli parcalari tek geometride toplar
 ek(geo,renk,x=0,y=0,z=0,ry=0,rx=0,rz=0){geo=geo.index?geo.toNonIndexed():geo;geo.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new T.Vector3(1,1,1)));this.g.push([geo,C(renk)]);return this}
 k(x,y,z,w,h,d,r,ry=0,rx=0,rz=0){return this.ek(new T.BoxGeometry(w,h,d),r,x,y+h/2,z,ry,rx,rz)}
 s(x,y,z,a,b,h,r,n=12){return this.ek(new T.CylinderGeometry(a,b,h,n),r,x,y+h/2,z)}
 t(x,y,z,R,r,sx=1,sy=1,sz=1){return this.ek(new T.SphereGeometry(R,14,10).scale(sx,sy,sz),r,x,y,z)}
 mesh(){let n=0;for(const[g]of this.g)n+=g.attributes.position.count;const p=new Float32Array(n*3),q=new Float32Array(n*3),c=new Float32Array(n*3);let o=0;for(const[g,r]of this.g){p.set(g.attributes.position.array,o*3);q.set(g.attributes.normal.array,o*3);for(let i=0;i<g.attributes.position.count;i++)c.set([r.r,r.g,r.b],(o+i)*3);o+=g.attributes.position.count}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(q,3));g.setAttribute('color',new T.BufferAttribute(c,3));const m=new T.Mesh(g,MAT);m.castShadow=m.receiveShadow=true;return m}}
const MAT=new T.MeshStandardMaterial({vertexColors:true,roughness:.85});
function levha(w,h,ciz,px=128){const c=document.createElement('canvas');c.width=w*px;c.height=h*px;const x=c.getContext('2d');ciz(x,c.width,c.height);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.7,side:T.DoubleSide,transparent:true,alphaTest:.3}));return m}
const yazi=(z,r,s,o=.62)=>(c,w,h)=>{if(z){c.fillStyle=z;c.fillRect(0,0,w,h)}c.fillStyle=r;c.textAlign='center';c.textBaseline='middle';let p=h*o;do c.font=`800 ${p}px Overpass,Arial,sans-serif`;while(c.measureText(s).width>w*.92&&(p-=2)>6);c.fillText(s,w/2,h*.54)};
const bayrakCiz=(c,w,h)=>{const G=h;c.fillStyle='#e30a17';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.beginPath();c.arc(G*.5,G/2,G*.25,0,7);c.fill();c.fillStyle='#e30a17';c.beginPath();c.arc(G*.5625,G/2,G*.2,0,7);c.fill();const x=G*(.3625+1/3+.125),R=G*.125;c.fillStyle='#fff';c.beginPath();for(let i=0;i<10;i++){const a=PI+i*PI/5,r=i%2?R*.382:R;c.lineTo(x+Math.cos(a)*r,G/2+Math.sin(a)*r)}c.fill()};
export function sokakKur(){
 const sahne=new T.Scene();sahne.background=C('#bfdcea');sahne.fog=new T.Fog('#bfdcea',70,190);
 sahne.add(new T.HemisphereLight('#dcecff','#b8a690',2.7));const g=new T.DirectionalLight('#ffe7bd',2.9);g.position.set(-9,40,34);g.castShadow=true;g.shadow.mapSize.set(2048,2048);Object.assign(g.shadow.camera,{left:-50,right:50,top:50,bottom:-50,far:140});g.shadow.bias=-.0004;g.shadow.normalBias=.04;sahne.add(g);
 const Y=new Yapi(),ko=(m,x,y,z,ry=0,rx=0)=>{m.position.set(x,y,z);m.rotation.set(rx,ry,0,'YXZ');sahne.add(m);return m};
 // yol, kaldirim, bordur, sari kilavuz serit, yaya gecidi
 Y.k(0,-.3,-20,120,.28,160,'#b7b29f').k(0,-.02,0,7.4,.04,96,'#55585c').k(0,-.02,-52,60,.04,8,'#55585c');
 for(const s of[-1,1]){Y.k(s*5.7,-.02,0,3.6,.17,96,'#c9bfae');
  for(let z=-48;z<48;z+=1)Y.k(s*3.82,-.02,z+.5,.22,.19,.98,Math.abs(z-9.5)<8?(z&1?'#f2c522':'#26272a'):'#d8d4ca');
  for(let z=-48;z<48;z+=.8)for(let j=0;j<4;j++)if((Math.round(z/.8)+j)%2)Y.k(s*(4.35+j*.8),.149,z+.4,.76,.012,.76,j%2?'#b5796a':'#bdb09c');
  Y.k(s*5.6,.155,0,.4,.02,96,'#e5b92c')}
 for(let i=0;i<7;i++)Y.k(-3.05+i*1.02,.02,10,.55,.012,3.4,'#f3f3ee');for(let z=-46;z<46;z+=5)if(Math.abs(z-10)>4)Y.k(0,.02,z,.13,.01,2.4,'#f3f3ee');
 // apartmanlar
 const DUK=[['UMUT BAKKAL','#b3202a','#fff'],['HALK FIRINI','#e0a126','#4a2508'],['ECZANE','#fff','#d8121f'],['KARDEŞLER BERBER','#0b4a9e','#fff'],['ÇAY OCAĞI','#0b6b3a','#fff'],['MANAV','#2f7d32','#fff'],['TERZİ','#6b2d5c','#fff'],['LOKANTA','#a63216','#fff'],['KASAP','#8f1420','#fff'],['KIRTASİYE','#0d7377','#fff']];
 const RE=['#edd3a4','#d99c7c','#f1ebdf','#c5d3cb','#e9c3ac','#d2c08f','#e4e0d6','#dca98e','#b9c9d2','#efdcb6'];
 let n=0;
 const apt=(s,z,w,kat)=>{const i=n++,x0=s*7.5,d=11,x=x0+s*d/2,H=3.4+kat*2.9,r=RE[i],K=(u,y,a,h,b,e,re)=>Y.k(x0-s*u,y,z+a,b,h,e,re); // u: cepheden disari
  Y.k(x,3.4,z,d,H-3.4,w,r);Y.k(x,0,z,d-.6,3.4,w-.05,'#8f8b84');K(-.05,3.1,0,.35,.5,w,'#e9e4d8');
  const[ad,zr,yr]=DUK[i];
  K(-.2,.5,-w*.12,2,.1,w*.62,'#34505d');K(-.18,.45,-w*.12,.1,.2,w*.64,'#ddd');for(let q=0;q<4;q++)K(-.12,.5,-w*.12-w*.31+q*w*.207,2,.12,.08,'#e8e8e4');
  K(-.2,.15,w*.27,2.4,.1,1.1,'#5a4634');K(-.2,.15,w*.41,2.6,.1,1.3,'#6f4b33');K(-.15,.15,w*.41,2.5,.08,.06,'#c9a24a');
  ko(levha(w*.74,.62,yazi(zr,yr,ad)),x0-s*.24,2.86,z-w*.08,-s*PI/2);
  const S=10,tw=w*.72;for(let q=0;q<S;q++)Y.ek(new T.BoxGeometry(1.5,.05,tw/S),q%2?'#f6f2e8':i===2?'#d8121f':zr==='#fff'?'#b3202a':zr,x0-s*.75,2.4,z-w*.08-tw/2+(q+.5)*tw/S,0,0,s*.3);
  const sut=Math.round(w/3.3);
  for(let k=0;k<kat;k++){const y=3.4+k*2.9;Y.k(x0-s*.03,y+2.75,z,.12,.15,w,'#efeade');
   for(let c=0;c<sut;c++){const a=(c+.5)*w/sut-w/2,t=(c+i)%3,cam=rnd(i*50+k*7+c)>.5?'#4d6474':'#5f7888';
    if(t===1){const kapali=rnd(i*9+k+c*3,2)<.4;K(.55,y,a,.15,1.2,2.7,'#ded8ca');
     if(kapali){K(.55,y+.15,a,.85,1.1,2.6,r);K(.55,y+1,a,1.5,1.08,2.56,'#7d99a6');for(let q=-2;q<3;q++)K(1.1,y+1,a+q*.63,1.5,.05,.07,'#f4f4f0');K(.55,y+2.5,a,.12,1.2,2.7,'#ded8ca')}
     else{K(.02,y+.15,a,2.2,.08,1.7,cam);K(.07,y+.15,a,2.2,.06,.08,'#f4f4f0');for(let q=-6;q<7;q++)K(1.1,y+.15,a+q*.21,.9,.04,.04,'#54483f');K(1.1,y+1.03,a,.07,.08,2.66,'#54483f');
      if(rnd(i+k*5+c,3)<.55)for(let q=0;q<5;q++)K(1.28,y+.45+.1*(q%2),a-1+q*.48,.62-.1*(q%2),.03,.38,['#f7f7f5','#c0392b','#3d6fb0','#f0c94a','#5b8c5a'][(q+k+i)%5]);
      else for(let q=0;q<3;q++){K(1.25,y+.75,a-.8+q*.8,.2,.22,.5,'#a4512f');Y.t(x0-s*1.25,y+1.08,z+a-.8+q*.8,.2,q%2?'#d33f49':'#4f8a3f')}}}
    else{K(.02,y+.95,a,1.4,.08,1.5,'#f4f4f0');K(.05,y+1.03,a,1.24,.08,1.34,cam);K(.08,y+1.03,a,1.24,.06,.06,'#f4f4f0');K(.075,y+1.05,a+.36,1.2,.05,.5,'#dfe5e4');K(.1,y+.86,a,.08,.3,1.6,'#e8e2d4');
     if(rnd(i*3+k*11+c,4)<.38){K(.25,y+.2,a+.2,.55,.35,.8,'#eceeed');K(.44,y+.27,a+.05,.4,.03,.4,'#8d9295')}}}}
  // cati
  if(i%2===0){const s4=new T.CylinderGeometry(.01,1,1,4,1).rotateY(PI/4).scale(d*.76,2.3,w*.76);Y.ek(s4,'#b04f33',x,H+1.15,z);Y.k(x,H-.02,z,d+.7,.16,w+.5,'#8e3f29');Y.k(x+1,H+.8,z+2,.7,1.9,.7,'#c9bca9')}
  else{Y.k(x,H,z-w/2+.1,d,.8,.2,r).k(x,H,z+w/2-.1,d,.8,.2,r).k(x0+s*.1,H,z,.2,.8,w,r);
   for(const a of[-2.5,1.5]){Y.k(x-s*2,H+.6,z+a,1.9,.08,2.3,'#22405f',0,0,s*.6);Y.ek(new T.CylinderGeometry(.33,.33,2.3,12).rotateX(PI/2),'#eef1f2',x-s*1,H+1.75,z+a);Y.k(x-s*1.1,H,z+a,.08,1.6,2,'#8a8f92')}}
  for(let q=0;q<3;q++){Y.s(x0+s*.5,H,z-w*.3+q*1.1,.03,.03,1.2,'#777',6);Y.ek(new T.SphereGeometry(.5,14,6,0,PI*2,0,.9),'#e8e8e6',x0+s*.45,H+1.05,z-w*.3+q*1.1,0,0,s*(1.1))}
  return{x0,z,w,s,H}};
 const L=[],Rr=[];let z=-41;for(const[w,k]of[[13,5],[12,4],[15,6],[12,5],[14,4]]){L.push(apt(-1,z+w/2,w,k));z+=w+.4}z=-41;for(const[w,k]of[[14,4],[13,5],[12,5],[14,6],[12,4]]){Rr.push(apt(1,z+w/2,w,k));z+=w+.4}
 // eczane E
 const e=ko(levha(.8,.8,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);c.strokeStyle='#d8121f';c.lineWidth=9;c.strokeRect(6,6,w-12,h-12);yazi(null,'#d8121f','E',.85)(c,w,h)}),L[2].x0+1.05,4.1,L[2].z+3,0);e.material.emissive=C('#fff');e.material.emissiveMap=e.material.map;e.material.emissiveIntensity=.25;
 // cami
 const cx=0,cz=-68;Y.k(cx,0,cz,20,8,18,'#e8e1cf').k(cx,8,cz,14,2.6,13,'#ded6c2');Y.ek(new T.SphereGeometry(6.6,28,14,0,PI*2,0,PI/2),'#84939a',cx,10.6,cz);Y.s(cx,17,cz,.05,.12,1.8,'#d6a93a');Y.t(cx,18.6,cz,.28,'#d6a93a');
 for(const a of[-1,1])for(const b of[-1,1])Y.ek(new T.SphereGeometry(2.3,16,8,0,PI*2,0,PI/2),'#84939a',cx+a*7.4,8,cz+b*6.4);
 for(let i=-3;i<4;i++){Y.k(cx+i*2.7,1.6,cz+9.02,1.3,3,.1,'#4d6472');Y.ek(new T.CylinderGeometry(.65,.65,.1,16).rotateX(PI/2),'#4d6472',cx+i*2.7,4.6,cz+9.02)}Y.k(cx,0,cz+9.1,2.4,4.2,.2,'#6b4a2f');
 for(const a of[-12]){Y.s(a,0,cz+7,1,1.3,24,'#ece6d6',14).s(a,18,cz+7,1.7,1.1,1.1,'#d9d1bd',14).s(a,24,cz+7,.8,.8,3,'#ece6d6',14);Y.ek(new T.ConeGeometry(1,6,14),'#6f7f87',a,30,cz+7);Y.s(a,33,cz+7,.05,.05,1.2,'#d6a93a')}
 // agaclar (cinar), aydinlatma direkleri
 const cinar=(x,z,b=1)=>{Y.s(x,.1,z,.16*b,.24*b,3*b,'#9a8a72',8);[[0,4.2,0,1.7],[.9,3.7,.5,1.2],[-.8,3.8,-.5,1.3],[.1,5.2,-.3,1.2]].forEach(([a,y,c,r],i)=>Y.ek(new T.IcosahedronGeometry(r*b,1),['#5c8d43','#6d9f4c','#517f3d','#79a955'][i],x+a*b,y*b,z+c*b))};
 cinar(4.5,-32);cinar(-4.5,-26);cinar(4.5,-4);cinar(4.5,41);cinar(-4.5,36);cinar(-15,-50,1.7);cinar(16,-54,1.8);
 for(const q of[-36,-14,6,30])for(const s of[-1]){Y.s(s*4.2,.1,q,.06,.1,7,'#59616a',8);Y.k(s*3.4,7,q,1.8,.1,.12,'#59616a');Y.k(s*2.7,6.9,q,.6,.12,.25,'#e9ecee')}
 // levhalar
 const dur=levha(.9,.9,(c,w,h)=>{const o=r=>{c.beginPath();for(let i=0;i<8;i++){const a=PI/8+i*PI/4;c.lineTo(w/2+Math.cos(a)*r,h/2+Math.sin(a)*r)}c.fill()};c.fillStyle='#fff';o(w*.53);c.fillStyle='#c8102e';o(w*.48);yazi(null,'#fff','DUR',.36)(c,w,h)});Y.s(4.2,.1,-44,.04,.04,2.6,'#8b9196',8);ko(dur,4.2,2.7,-43.94);
 const yg=levha(.8,.8,(c,w,h)=>{c.fillStyle='#0b4a9e';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.beginPath();c.moveTo(w/2,h*.1);c.lineTo(w*.9,h*.86);c.lineTo(w*.1,h*.86);c.fill();c.fillStyle='#111';c.beginPath();c.arc(w*.5,h*.35,h*.055,0,7);c.fill();c.lineWidth=h*.055;c.beginPath();c.moveTo(w*.5,h*.4);c.lineTo(w*.48,h*.6);c.lineTo(w*.38,h*.76);c.moveTo(w*.48,h*.6);c.lineTo(w*.6,h*.76);c.moveTo(w*.38,h*.54);c.lineTo(w*.5,h*.45);c.lineTo(w*.61,h*.54);c.stroke()});Y.s(4.15,.1,12.6,.04,.04,2.5,'#8b9196',8);ko(yg,4.15,2.7,12.66);
 ko(levha(1.7,.46,yazi('#0b4a9e','#fff','ÖRNEK SOKAK',.5)),Rr[4].x0-.05,3.6,Rr[4].z+5,-PI/2);
 // sokak boyunca asilan bayraklar
 for(const[q,a]of[[-19,0],[3,1]]){Y.k(0,9.6,q,15,.03,.03,'#444');for(let i=-1;i<2;i++){const b=levha(2.1,1.4,bayrakCiz,160);ko(b,i*3.6,8.88,q);b.castShadow=true}}
 // insan: govde + 4 uzuv
 const insan=o=>{const G=new T.Group(),b=new Yapi(),h=o.boy||1,te=o.ten||'#d9a07a',alt=o.alt||'#2f3b4d',u=o.ust||'#6b7a8c';
  if(o.pardesu)b.ek(new T.CylinderGeometry(.19,.31,1.02,12),u,0,.75,0);else b.k(0,.8,0,.36,.16,.23,alt);
  b.ek(new T.CylinderGeometry(.215,.18,.56,12).scale(1,1,.68),u,0,1.15,0);b.t(0,1.4,0,.215,u,1,.4,.68).s(0,1.4,0,.06,.06,.12,te).t(0,1.6,0,.125,te,.92,1.12,1);
  b.t(-.045,1.62,.117,.016,'#222').t(.045,1.62,.117,.016,'#222').t(0,1.59,.13,.02,te);
  if(o.ortu){b.t(0,1.625,-.025,.155,o.ortu,1,1.12,1).ek(new T.ConeGeometry(.2,.3,12),o.ortu,0,1.42,-.01);b.t(0,1.6,.05,.107,te,.9,1.1,1).t(-.04,1.62,.155,.016,'#222').t(.04,1.62,.155,.016,'#222')}
  else if(o.kasket){b.ek(new T.CylinderGeometry(.15,.14,.07,14),o.kasket,0,1.71,0).k(0,1.67,.14,.2,.02,.12,o.kasket);b.t(0,1.6,-.03,.127,'#c9c9c5',1.02,.9,1)}
  else{b.t(0,1.65,-.025,.135,o.sac||'#2b1f18',1,1,1);if(o.uzun)b.k(0,1.32,-.12,.24,.34,.08,o.sac||'#2b1f18')}
  if(o.biyik)b.k(0,1.545,.118,.1,.025,.03,o.biyik);if(o.canta)b.k(0,1,-.22,.3,.42,.18,o.canta);if(o.onluk)b.k(0,.7,.155,.3,.62,.02,o.onluk);if(o.kask)b.t(0,1.64,0,.175,o.kask);
  G.add(b.mesh());const uz=(x,y,l,r,r2,a)=>{const e=new Yapi();e.ek(new T.CylinderGeometry(a?.05:.075,a?.045:.06,l,8),r,0,-l/2,0);a?e.t(0,-l-.02,0,.05,te):e.k(0,-l-.06,.05,.11,.09,.25,r2);const m=e.mesh();m.position.set(x,y,0);G.add(m);return m};
  G.u=[uz(-.1,.85,.72,alt,'#26211e'),uz(.1,.85,.72,alt,'#26211e'),uz(-.265,1.37,.52,u,0,1),uz(.265,1.37,.52,u,0,1)];G.u[2].rotation.z=-.1;G.u[3].rotation.z=.1;
  if(o.otur){G.u[0].rotation.x=G.u[1].rotation.x=-1.45;G.u[2].rotation.x=-.7;G.u[3].rotation.x=-1}
  G.scale.setScalar(h);sahne.add(G);return G};
 const yur=[];const yaya=(o,x,z0,z1,v,faz)=>{const G=insan(o);yur.push({G,x,z0,z1,v,faz,o})};
 yaya({ortu:'#8a3b5e',ust:'#5a5148',pardesu:1,ten:'#e0ab86',boy:.95},4.9,-30,30,.9,.32);yaya({ust:'#c9463d',alt:'#2d3e57',uzun:1,sac:'#4a2c1a',ten:'#e6b592'},-5.1,-34,32,1.3,.55);
 yaya({ust:'#26436b',alt:'#6a6d70',canta:'#c23b3b',boy:.78},-6.1,-34,32,1.25,.6);yaya({ust:'#f0f0ee',alt:'#26436b',canta:'#2b8a6e',boy:.76,uzun:1},-6.6,-34,32,1.25,.61);
 yaya({ust:'#3b3f45',alt:'#33302c',biyik:'#241a14'},6.3,-38,36,1.15,.75);yaya({ust:'#7a6a4f',alt:'#4a4038',kasket:'#5c5346',biyik:'#d5d5d0',boy:.94},4.7,-34,28,.6,.1);yaya({ortu:'#2f6f73',ust:'#d8cbb2',alt:'#3a3a40',ten:'#e2ae8a'},6.6,-30,34,1.1,.9);yaya({ust:'#2f7a56',alt:'#202a3c',sac:'#15110e'},-4.6,-30,34,1.4,.05);
 const dur1=(o,x,z,ry)=>{const G=insan(o);G.position.set(x,.15,z);G.rotation.y=ry;return G};
 for(const[o,x,z,ry]of[[{ortu:'#8a3b5e',ust:'#6a5f52',pardesu:1,ten:'#e0ab86',boy:.95},-5.9,-13.6,.5],[{ortu:'#d8a13a',ust:'#3f6f8f',alt:'#33333b',ten:'#dca681',boy:.97},-5.1,-13.9,-.1],[{ust:'#7a6a4f',alt:'#4a4038',kasket:'#5c5346',biyik:'#d5d5d0',boy:.95},-6.9,-12.2,.9],[{ust:'#26436b',alt:'#6a6d70',canta:'#c23b3b',boy:.76},-6.2,-11.4,1.7],[{ust:'#c9463d',alt:'#2d3e57',uzun:1,sac:'#4a2c1a',ten:'#e6b592'},-4.4,-12.6,-.9]])dur1(o,x,z,ry);
 // cay ocagi masasi (sag sira 3. bina onu degil: sol 5. bina = CAY OCAGI)
 const cm=L[4],tx=cm.x0+1.7,tz=cm.z-2.6;const tabure=(x,z)=>{Y.k(x,.45,z,.38,.05,.38,'#a5552c');for(const a of[-1,1])for(const b of[-1,1])Y.k(x+a*.15,.15,z+b*.15,.04,.3,.04,'#7a3f22')};
 for(const q of[0,3]){Y.s(tx,.72,tz+q,.42,.42,.04,'#c9a06a',20).s(tx,.15,tz+q,.04,.04,.57,'#444',8).s(tx,.15,tz+q,.25,.28,.03,'#444');for(const a of[-1,1]){tabure(tx,tz+q+a*.85);const by=.76,bz=tz+q+a*.2;Y.s(tx+.12,by,bz,.09,.07,.015,'#f3efe8').s(tx+.12,by+.015,bz,.036,.03,.05,'#a8330f',10).s(tx+.12,by+.065,bz,.045,.034,.05,'#b8400f',10).s(tx+.12,by+.115,bz,.047,.045,.02,'#e9e3da',10)}Y.k(tx-.12,.76,tz+q,.3,.02,.2,'#8a5a34')}
 const ot=(o,q,a)=>{const G=dur1({...o,otur:1},tx,tz+q+a*.85,a>0?PI:0);G.position.y=-.3;return G};ot({ust:'#5b6b57',alt:'#3f3a35',kasket:'#4a4a4c',biyik:'#cfcfca'},0,1);ot({ust:'#8b5e3c',alt:'#2f2f34',biyik:'#1e1713'},0,-1);ot({ust:'#44546a',alt:'#3a3632',kasket:'#6b5a45',biyik:'#e0e0dc'},3,-1);
 // simitci
 {const x=5.1,z=14.6;Y.k(x,.75,z,1,.75,1.7,'#c4161c').k(x,.72,z,1.06,.06,1.76,'#f0c94a').k(x,1.5,z,1,.04,1.7,'#fff3d8');for(const a of[-1,1])for(const b of[-1,1])Y.k(x+a*.46,1.5,z+b*.8,.04,.95,.04,'#e9e2d0');Y.k(x,2.45,z,1.35,.08,2,'#c4161c').k(x,2.53,z,.9,.12,1.5,'#f6efe0');
  for(const a of[-1,1])Y.ek(new T.TorusGeometry(.34,.035,8,20).rotateY(PI/2),'#2b2b2b',x+a*.55,.52,z-.4);Y.k(x,.15,z+.7,.7,.6,.06,'#7b2a1a');
  for(let i=0;i<4;i++)for(let j=0;j<7;j++)Y.ek(new T.TorusGeometry(.1,.033,7,14).rotateX(PI/2),i%2?'#b8702a':'#a65d1f',x-.35+i*.23,1.58+(j%2)*.05,z-.7+j*.23);
  for(const s of[-1,1])ko(levha(1.6,.42,yazi('#c4161c','#ffe7a0','TAZE SİMİT',.66)),x+s*.515,1.1,z,s*PI/2);dur1({ust:'#e9e4d8',alt:'#38332e',onluk:'#fff',biyik:'#2a1d14',kasket:'#f4f4f0'},x+1.15,z,-PI/2)}
 // manav kasalari, ekmek dolabi
 {const m=Rr[0];for(let i=0;i<5;i++){const zz=m.z-4+i*1.15;Y.k(m.x0-.75,.55,zz,1,.28,1.05,'#b98a53',0,0,.3);const r=['#d6311f','#f08c1a','#5a9a3a','#5b2a63','#f2cf3b'][i];for(let j=0;j<20;j++)Y.t(m.x0-1.12+(j%4)*.24,.86+(j%4)*.075,zz-.4+Math.floor(j/4)*.2,.1,r)}dur1({ust:'#3f7a4a',alt:'#2f3338',onluk:'#234d2c',biyik:'#1e1713'},m.x0-1,m.z+2.4,-PI/2)}
 // hayvanlar
 const kedi=(x,y,z,ry,r,r2,yat)=>{const b=new Yapi();b.t(0,.16,0,.1,r,1,yat?.8:1,2.1).t(0,yat?.2:.29,.22,.085,r).t(0,yat?.18:.265,.29,.035,r2);for(const a of[-1,1]){b.ek(new T.ConeGeometry(.03,.07,4),r,a*.045,(yat?.2:.29)+.09,.21);b.t(a*.03,(yat?.21:.3),.295,.011,'#2d4a1e');if(!yat)for(const c of[-.13,.13])b.s(a*.05,0,c,.022,.022,.14,r2,6)}for(let i=0;i<3;i++)b.k(0,.2,-.1+i*.09,.17,.065,.03,r2);b.ek(new T.CylinderGeometry(.02,.025,.3,6),r,0,yat?.12:.3,-.27,0,yat?1.5:-.5);const m=b.mesh();m.scale.setScalar(1.25);return ko(m,x,y,z,ry)};
 kedi(-5.2,.15,12.7,.8,'#c98a4a','#8d5426');kedi(-5.9,.15,13.5,2.4,'#8c8c8a','#4a4a4a');kedi(-6.5,.15,11.9,1.2,'#f0ede6','#d39a5a',1);Y.s(-5.5,.15,13.2,.14,.1,.07,'#3f7fbf').s(-5.15,.15,13.4,.14,.1,.07,'#d6d9db').s(-5.5,.2,13.2,.11,.11,.03,'#8a5a34');
 {const b=new Yapi();b.t(0,.2,0,.2,'#cfa873',1,.8,2.3).t(0,.25,.52,.15,'#cfa873').t(0,.2,.66,.08,'#4a3728',1,.9,1.3).k(0,.12,-.6,.07,.07,.45,'#cfa873').k(-.12,.2,.5,.05,.17,.12,'#4a3728').k(.12,.2,.5,.05,.17,.12,'#4a3728').k(.1,.3,.42,.03,.09,.05,'#f0c419').k(.12,.03,.35,.1,.09,.4,'#e6d2ae').k(-.12,.03,.35,.1,.09,.4,'#e6d2ae');ko(b.mesh(),-5.1,.15,-4,.6)}
 // cocuklar ve top
 const top=new Yapi().t(0,0,0,.12,'#f5f5f2').t(.05,.05,.05,.075,'#222').mesh();sahne.add(top);dur1({ust:'#e2b21f',alt:'#2b3a5a',boy:.68},-1.6,-8,PI/2);dur1({ust:'#b5232d',alt:'#23406b',boy:.72,sac:'#5a3a1e'},1.8,-8,-PI/2);
 // araclar
 const plaka=(s,p)=>levha(.62,.14,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);c.fillStyle='#0a3fa8';c.fillRect(0,0,w*.12,h);c.fillStyle='#fff';c.font=`700 ${h*.42}px Arial`;c.textAlign='center';c.fillText('TR',w*.06,h*.9);c.fillStyle='#111';c.font=`800 ${h*.86}px Overpass,Arial`;c.textBaseline='middle';c.fillText(p,w*.56,h*.55)},256);
 const teker=(b,x,z,r=.32)=>{b.ek(new T.CylinderGeometry(r,r,.22,18).rotateZ(PI/2),'#1d1e20',x,r,z);b.ek(new T.CylinderGeometry(r*.55,r*.55,.24,12).rotateZ(PI/2),'#b9bdc0',x,r,z)};
 const yan=(prof,w,renk,bev=.06)=>{const s=new T.Shape(prof.map(p=>new T.Vector2(...p)));return new T.ExtrudeGeometry(s,{depth:w-2*bev,bevelSize:bev,bevelThickness:bev,bevelSegments:2}).translate(0,0,-w/2+bev).rotateY(-PI/2)};
 const oto=(renk,o={})=>{const G=new T.Group(),b=new Yapi();b.ek(yan([[-2.1,.3],[2.1,.3],[2.15,.6],[2.05,.78],[1.05,.92],[-1.6,.95],[-2.1,.88]],1.72),renk);b.ek(yan([[-1.7,.9],[1.05,.88],[.35,1.4],[-1,1.42]],1.5),'#2c3b46');b.k(0,1.4,-.32,1.3,.06,1.35,renk);for(const s of[-1,1]){b.k(s*.755,.95,-.2,.05,.48,.09,renk);for(const z of[-1.3,1.32])teker(b,s*.78,z);b.k(s*.6,.62,2.12,.36,.16,.1,'#f8f6e4').k(s*.62,.7,-2.1,.32,.16,.12,'#b3121d').k(s*.95,.95,.6,.16,.12,.1,renk)}b.k(0,.42,2.16,1.2,.12,.06,'#24262a');
  if(o.taksi){b.k(0,1.46,-.2,.75,.24,.26,'#ffd21f');for(const s of[-1,1]){const t=levha(.7,.2,yazi('#ffd21f','#111','TAKSİ',.9));t.position.set(0,1.58,-.2+s*.135);t.rotation.y=s>0?0:PI;G.add(t);for(let i=0;i<14;i++)b.k(s*.885,.72+(i%2)*.07,-1.4+i*.2,.012,.07,.2,'#111')}}
  G.add(b.mesh());for(const s of[-1,1]){const p=plaka(s,o.p);p.position.set(0,.5,s*2.225);p.rotation.y=s>0?0:PI;G.add(p)}sahne.add(G);return G};
 const minibus=()=>{const G=new T.Group(),b=new Yapi(),r='#58b8d6';b.ek(yan([[-2.9,.35],[2.85,.35],[2.95,.95],[2.45,1.25],[1.95,2.4],[1.7,2.5],[-2.8,2.5],[-2.9,2.3]],2),r);b.k(0,.95,0,2.02,.12,5.5,'#f4f4f0');for(const s of[-1,1]){for(let i=0;i<4;i++)b.k(s*1,1.32,-2.3+i*1.08,.03,.8,.95,'#2c3b46');for(const z of[-1.8,1.9])teker(b,s*.9,z,.37);b.k(s*.7,.75,2.92,.4,.22,.1,'#f8f6e4').k(s*1.15,1.35,2.1,.2,.32,.12,'#26282b')}b.k(0,1.3,2.24,1.7,1.02,.05,'#2c3b46',0,-.41);b.k(0,1.35,-2.92,1.6,.8,.03,'#2c3b46');G.add(b.mesh());
  const t=levha(1.6,.3,yazi('#fff','#b3121d','HALKALI  SEFAKÖY',.75));t.position.set(0,2.36,2.08);t.rotation.x=-.41;G.add(t);for(const s of[-1,1]){const p=plaka(s,'34 M 1453');p.position.set(0,.55,s>0?2.99:-2.97);p.rotation.y=s>0?0:PI;G.add(p)}sahne.add(G);return G};
 const taksi=oto('#f7c51d',{taksi:1,p:'34 TAK 34'}),mb=minibus(),oy=[oto('#f2f2f0',{p:'34 HLK 023'}),oto('#9ea4a8',{p:'34 OSM 48'}),oto('#a8212b',{p:'34 KCE 77'})];
 oy[0].position.set(2.75,0,-26);oy[1].position.set(2.75,0,-19.5);oy[2].position.set(-2.75,0,-33);oy[2].rotation.y=PI;mb.position.set(-1.9,0,17);taksi.position.set(1.9,0,3);taksi.rotation.y=PI;
 // kurye
 {const G=new T.Group(),b=new Yapi();for(const z of[-.6,.62])b.ek(new T.CylinderGeometry(.28,.28,.12,18).rotateZ(PI/2),'#1c1c1e',0,.28,z);b.k(0,.3,0,.28,.18,.8,'#c4161c').k(0,.48,-.35,.3,.3,.75,'#c4161c').k(0,.78,-.3,.28,.08,.7,'#222').k(0,.3,.42,.34,.65,.1,'#c4161c').s(0,.4,.55,.03,.03,.7,'#777').k(0,1.08,.5,.6,.04,.04,'#222').k(0,.9,-.72,.5,.5,.48,'#f08c1a').k(0,.55,-.72,.05,.35,.05,'#444');G.add(b.mesh());G.position.set(-2.9,.02,4.6);G.rotation.set(0,.12,.06);sahne.add(G);dur1({ust:'#f08c1a',alt:'#25272b',kask:'#f4f4f2'},-4.6,5,2)}
 // durak
 {const x=5.4,z=30;Y.k(x+.75,.15,z,.06,2.4,3.6,'#a9c8d4').k(x+.1,2.5,z,1.7,.12,3.9,'#0b4a9e').k(x+.4,.55,z,.45,.06,2.8,'#b88a55');for(const a of[-1.7,1.7])Y.k(x+.7,.15,z+a,.08,2.4,.08,'#59616a').k(x+.4,.15,z+a*.7,.06,.42,.3,'#59616a');ko(levha(3,.34,yazi('#0b4a9e','#fff','ÖRNEK DURAK',.75)),x-.76,2.72,z,-PI/2);const G=insan({ortu:'#c98a2b',ust:'#40566e',alt:'#2c2c33',otur:1,ten:'#dca681'});G.position.set(x+.3,-.22,z+.7);G.rotation.y=-PI/2;dur1({ust:'#7d3c98',alt:'#2c3648',uzun:1,sac:'#6b3f1f',ten:'#e6b592'},x-.4,z-1.1,-2)}
 sahne.add(Y.mesh());
 const oyna=t=>{for(const w of yur){const L=w.z1-w.z0;let d=((t*w.v/L+w.faz*2)%2+2)%2;const g=d<1;d=g?d:2-d;w.G.position.set(w.x,.15,w.z0+d*L);w.G.rotation.y=g?0:PI;const a=Math.sin(t*w.v*4.4+w.faz*9)*.5;if(w.o.pardesu){w.G.u[0].rotation.x=a*.3;w.G.u[1].rotation.x=-a*.3}else{w.G.u[0].rotation.x=a;w.G.u[1].rotation.x=-a}w.G.u[2].rotation.x=-a*.8;w.G.u[3].rotation.x=a*.8}
  const k=(t*.55)%2,f=k<1?k:2-k;top.position.set(-1.3+f*2.8,.14+Math.abs(Math.sin(f*PI*2))*.35,-7.8);top.rotation.z=-f*9};oyna(3);
 const ay=(ad,m,k,h)=>({ad,m,k,h});
 return{sahne,oyna,bas:o=>[new T.Vector3(2.2,3.6,31+6*(o-1)),new T.Vector3(-.4,4.2,0)],ayrinti:[
  ay('Yayalar','Eşarplı ve pardösülü teyzeler, kasketli dedeler, sırt çantalı öğrenciler, gençler ve esnaf bir arada yürür.',[-2,1.9,-7.6],[-5.6,1.05,-12.6]),
  ay('Apartmanlar','Açık ve camla kapatılmış balkonlar, asılı çamaşırlar, klima üniteleri ve saksılar.',[2.5,8,-10],[-7.5,9,-16]),
  ay('Esnaf','Tenteli küçük dükkânlar: bakkal, fırın, eczane, berber, manav, lokanta. İsimler genel, gerçek marka yok.',[1.2,2.4,-34],[7.5,1.6,-36.5]),
  ay('Çay ocağı','Kaldırımda tabureler, ince belli bardakta çay ve sohbet.',[-2.2,2.2,cm.z+3],[tx,.9,tz+1]),
  ay('Simitçi','Kırmızı simit arabası ve taze simitler.',[1.6,2.2,17.2],[5.2,1.25,14.6]),
  ay('Taksi','Sarı taksi, damalı şerit ve 34 plaka.',[-1.6,2,9.4],[1.9,.8,3]),
  ay('Minibüs','İstanbul’un açık mavi hat minibüsü, camında güzergâh yazısıyla.',[1.4,2.4,25],[-1.9,1.2,18]),
  ay('Yol','Sarı siyah bordür, parke kaldırım, sarı kılavuz şerit, yaya geçidi ve levhası.',[3,4,22.5],[2.2,0,10]),
  ay('Cami','Sokağın sonunda kubbeli cami ve ince minare; etrafında çınar ağaçları.',[2,6,-22],[-2,12,-66]),
  ay('Çatılar','Kiremit çatılar, çanak antenler, güneş enerjisi panelleri ve su depoları.',[-1,25,16],[-9,18,-6]),
  ay('Sokak hayvanları','Mahallenin kedileri, önlerinde mama ve su kabı; kaldırımda uyuyan küpeli köpek.',[-3.3,1.35,14.9],[-5.8,.3,12.8]),
  ay('Bayraklar','Bayram günlerindeki gibi sokağa asılmış Türk bayrakları.',[0,6.2,14],[0,8.6,3])]}}
