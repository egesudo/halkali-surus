// Gercek harita: harita.json -> 3D sahne. Metre; x dogu, z guney.
import * as T from 'three';
export const rnd=(i,k=0)=>{const s=Math.sin(i*12.9898+k*78.233)*43758.5453;return s-Math.floor(s)};
const doku=(w,h,ciz)=>{const c=document.createElement('canvas');c.width=w;c.height=h;ciz(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
const cift=a=>{const r=[];for(let i=0;i<a.length;i+=2)r.push([a[i]/10,a[i+1]/10]);return r};
// Kose biriktirici
class G{constructor(){this.p=[];this.c=[];this.u=[];this.i=[]}
 v(x,y,z,r,u=0,w=0){this.p.push(x,y,z);this.c.push(r.r,r.g,r.b);this.u.push(u,w);return this.p.length/3-1}
 dort(a,b,c,d){this.i.push(a,b,c,a,c,d)}
 mesh(m){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.setIndex(this.i);g.computeVertexNormals();const o=new T.Mesh(g,m);o.matrixAutoUpdate=false;return o}}
const BEYAZ=new T.Color(1,1,1);
function kenar(p,w){ // seridin sol ve sag kenari, koselerde gonyeli
 const n=p.length,L=[],R=[];
 for(let i=0;i<n;i++){const a=p[Math.max(0,i-1)],b=p[i],c=p[Math.min(n-1,i+1)];
  let x1=b[0]-a[0],z1=b[1]-a[1],x2=c[0]-b[0],z2=c[1]-b[1];const l1=Math.hypot(x1,z1)||1,l2=Math.hypot(x2,z2)||1;x1/=l1;z1/=l1;x2/=l2;z2/=l2;
  if(i===0){x1=x2;z1=z2}if(i===n-1){x2=x1;z2=z1}
  let nx=-(z1+z2),nz=x1+x2;const l=Math.hypot(nx,nz)||1;nx/=l;nz/=l;const k=w/2*Math.min(1.8,1/Math.max(.3,nx*-z1+nz*x1));
  L.push([b[0]-nx*k,b[1]-nz*k]);R.push([b[0]+nx*k,b[1]+nz*k])}
 return[L,R]}
function serit(g,p,y,w,dy,renk,vb=12){const[L,R]=kenar(p,w);let s=0,q=null;
 p.forEach((a,i)=>{if(i)s+=Math.hypot(a[0]-p[i-1][0],a[1]-p[i-1][1]);const h=(y?y[i]:0)+dy;const l=g.v(L[i][0],h,L[i][1],renk,0,s/vb),r=g.v(R[i][0],h,R[i][1],renk,1,s/vb);if(q)g.i.push(q[0],q[1],l,q[1],r,l);q=[l,r]})}
function duvar(g,p,ust,alt,renk){let q=null;p.forEach((a,i)=>{const b=[g.v(a[0],ust(i),a[1],renk),g.v(a[0],alt(i),a[1],renk)];if(q)g.dort(q[0],q[1],b[1],b[0]);q=b})}
function yuzey(g,p,y,renk,delik=[]){const V=a=>a.map(q=>new T.Vector2(q[0],q[1])),D=delik.map(V),k=V(p);
 let f;try{f=T.ShapeUtils.triangulateShape(k,D)}catch{return}const hep=k.concat(...D),b=hep.map(q=>g.v(q.x,y,q.y,renk));
 for(const[i,j,m]of f){const A=hep[i],B=hep[j],C=hep[m],s=(B.x-A.x)*(C.y-A.y)-(C.x-A.x)*(B.y-A.y);s>0?g.i.push(b[i],b[m],b[j]):g.i.push(b[i],b[j],b[m])}}
const cepheDoku=k=>doku(256,224,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);
 for(let x=0;x<2;x++)for(let y=0;y<2;y++){const X=x*128,Y=y*112;c.fillStyle='rgba(60,50,40,.16)';c.fillRect(X,Y+108,128,4);
  const cam=(a,b,g,e)=>{c.fillStyle='#f4f4f1';c.fillRect(X+a-4,Y+b-4,g+8,e+8);c.fillStyle=(x+y)%2?'#4d6272':'#5d7484';c.fillRect(X+a,Y+b,g,e);c.fillStyle='rgba(255,255,255,.55)';c.fillRect(X+a,Y+b,g*.4,e*((x*2+y)%3?.5:.95));c.fillStyle='#f4f4f1';c.fillRect(X+a+g/2-1.5,Y+b,3,e)};
  if(k===4){c.fillStyle='rgba(0,0,0,.08)';for(let i=0;i<8;i++)c.fillRect(X+i*16,Y,3,112);if(y===0)cam(20,20,88,26);continue}
  if(k===5){cam(14,24,100,56);continue}
  if(k===6){if(y){c.fillStyle='#5d7484';c.beginPath();c.arc(X+64,Y+44,18,Math.PI,0);c.lineTo(X+82,Y+88);c.lineTo(X+46,Y+88);c.fill()}continue}
  const balkon=k===0?x===1:k===1?false:k===2?x===0:true;
  if(balkon&&k===2){cam(8,18,112,54);c.fillStyle='rgba(90,80,70,.35)';c.fillRect(X+4,Y+78,120,26)}
  else if(balkon){c.fillStyle='rgba(40,40,50,.45)';c.fillRect(X+8,Y+12,112,92);cam(36,24,50,64);c.fillStyle='#e9e6df';c.fillRect(X+4,Y+66,120,5);for(let i=0;i<12;i++)c.fillRect(X+6+i*10.4,Y+66,3,38);c.fillRect(X+4,Y+102,120,6)}
  else{cam(38,26,52,56);if(k===1){c.fillStyle='#e8e8e6';c.fillRect(X+98,Y+70,22,16);c.fillStyle='#999';c.beginPath();c.arc(X+109,Y+78,6,0,7);c.fill()}}}});
const TENTE=['#b3202a','#0b6b3a','#0b4a9e','#d9811e','#6b2d5c'];
const dukkanDoku=()=>doku(640,96,(c)=>{TENTE.forEach((r,i)=>{const x=i*128;c.fillStyle='#7d8287';c.fillRect(x,0,128,96);c.fillStyle=r;c.fillRect(x+2,4,124,22);c.fillStyle='#fff';for(let j=0;j<6;j++)c.fillRect(x+20+j*15,11,10,8);c.fillStyle='#37505e';c.fillRect(x+6,34,82,58);c.fillRect(x+94,34,28,62);c.fillStyle='rgba(255,220,140,.5)';c.fillRect(x+10,62,74,26);for(let j=0;j<8;j++){c.fillStyle=j%2?r:'#fff';c.fillRect(x+j*16,26,16,10)}})});
const yolDoku=(n,tek)=>doku(32*Math.max(4,n*2),256,(c,w,h)=>{c.fillStyle='#53565a';c.fillRect(0,0,w,h);c.fillStyle='#f1f1ec';c.fillRect(w*.02,0,3,h);c.fillRect(w*.98-3,0,3,h);for(let i=1;i<n;i++){const x=w*i/n-1.5;if(!tek&&n%2===0&&i===n/2)c.fillRect(x,0,4,h);else c.fillRect(x,0,3,h*.4)}});
export const CEPHE=['#f0dcb8','#e8c7a0','#d9a988','#f3ece0','#c9d6cf','#e6b8a2','#cfd4da','#efe0a8','#d8c3b0','#b9cbd6'].map(c=>new T.Color(c));
export function dunyaKur(veri){
 const sahne=new T.Scene();sahne.background=new T.Color('#bcdbe6');
 const[,hx,hz]=veri[0],HX=hx/10,HZ=hz/10;
 sahne.add(new T.HemisphereLight('#eaf4ff','#8b8574',2.1));const gun=new T.DirectionalLight('#fff0d2',2.6);gun.position.set(-600,900,500);sahne.add(gun);
 const binalar=new T.Group(),sinirlar=new T.Group();sahne.add(binalar,sinirlar);
 const mat=(o={})=>new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,...o});
 // Alt gecit cukuru: ayak izi stencil=1 yazar, zemin katmanlari orada cizilmez
 const zemin=o=>mat({stencilWrite:true,stencilRef:1,stencilFunc:T.NotEqualStencilFunc,...o});
 const ekle=(g,m,s,u=sahne)=>{if(!g.i.length)return;const o=g.mesh(m);o.renderOrder=s;u.add(o);return o};
 // zemin ve alanlar
 const z=new G(),r=c=>new T.Color(c);z.dort(z.v(-HX,0,-HZ,r('#cfccba')),z.v(-HX,0,HZ,r('#cfccba')),z.v(HX,0,HZ,r('#cfccba')),z.v(HX,0,-HZ,r('#cfccba')));
 const A={toprak:['#bfa27c',.1],yesil:['#8fb56a',.2],otopark:['#a9abad',.3],su:['#5ba3c4',.4],saha:['#5f9c58',.45],peron:['#dcd6c8',.8]};
 const K=[-HX,HX,-HZ,HZ];
 for(const o of veri)if(o[0]==='a'){const[c,y]=A[o[1]];yuzey(z,cift(o[2]),y,r(c))}
 // yollar
 const RENK=['#5a5d61','#5a5d61','#5a5d61','#5a5d61','#6a6c6f','#7a7b7d','#c9b9a4','#d9cdb9','#b5604f'].map(r);
 const DY=[.86,.84,.82,.8,.76,.72,.64,.62,.66];
 const kal=new G(),duz=new G(),kap=new G(),beton=new G(),iz=new G(),ray=new G(),cizgi={},dugum=new Map(),adlar=new Map();
 for(const o of veri)if(o[0]==='y'){const[,c,g10,kot,tek,ad,d,yy]=o,p=cift(d),w=g10/10,y=yy&&yy.map(v=>v/10);
  if(c<=4&&kot>=0&&!(y&&Math.min(...y)<0))serit(kal,p,y,w+(c<4?4:3),.55,r('#c8c1b4'));
  const n=Math.round(w/3.25);
  if(c<=3&&n>=2){const k=n+(tek?'t':'c');serit(cizgi[k]??=new G(),p,y,w,DY[c],BEYAZ)}else serit(c>=6?kap:duz,p,y,w,DY[c],RENK[c]);
  if(c<=5)p.forEach((q,i)=>{const a=d[2*i]+','+d[2*i+1],e=dugum.get(a)||{q,y:0,n:0,w:0,c:9};e.n+=(i&&i<p.length-1)?2:1;e.y=y?y[i]:0;e.w=e.w?Math.max(e.w,w):w;e.c=Math.min(e.c,c);dugum.set(a,e)});
  if(y){const[L,R]=kenar(p,w+.6);
   if(kot===1){for(const s of[L,R])duvar(beton,s,i=>y[i]+1.5,i=>y[i]-1,r('#d5d1c8'));serit(beton,p,y,w+.6,-.9,r('#aaa69d'));
    for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let s=15;s<l;s+=30){const t=s/l,x=a[0]+(b[0]-a[0])*t,Z=a[1]+(b[1]-a[1])*t,h=y[i-1]+(y[i]-y[i-1])*t;const q=[[x-1,Z-1],[x+1,Z-1],[x+1,Z+1],[x-1,Z+1],[x-1,Z-1]];duvar(beton,q,()=>h-1,()=>0,r('#bdb9b0'))}}}
   else if(kot===0){for(const s of[L,R])duvar(beton,s,i=>Math.max(y[i],0)+(y[i]>1?1:.02),i=>Math.min(y[i],0),r('#c4bfb4'));if(Math.min(...y)<-.05)serit(iz,p,null,w+.6,.9,BEYAZ)}}
  if(ad&&c<=3){const l=p.reduce((s,q,i)=>i?s+Math.hypot(q[0]-p[i-1][0],q[1]-p[i-1][1]):0,0),m=p[p.length>>1],e=adlar.get(ad)||{l:0,m:0};e.l+=l;if(l>e.m&&Math.abs(m[0])<HX*.92&&Math.abs(m[1])<HZ*.92){e.m=l;e.q=m}adlar.set(ad,e)}
 }
 for(const e of dugum.values())if(e.n!==2||e.n>2){const R=e.w/2,m=duz.v(e.q[0],e.y+.9,e.q[1],RENK[e.c]);if(e.n<3)continue;let o;for(let k=0;k<=14;k++){const a=k/14*6.2832,v=duz.v(e.q[0]+Math.cos(a)*R,e.y+.9,e.q[1]+Math.sin(a)*R,RENK[e.c]);if(k)duz.i.push(m,v,o);o=v}}
 for(const o of veri)if(o[0]==='r')serit(ray,cift(o[1]),null,2.8,.7,BEYAZ,1.4);
 const izM=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide,stencilWrite:true,stencilRef:1,stencilZPass:T.ReplaceStencilOp});
 // yapilar once cizilir ki cukur izi yalnizca gorunen yere yazilsin
 // binalar
 const D=Array.from({length:7},()=>new G()),cati=new G(),dk=new G(),S=new Map(),kubbe=[],minare=[],enerji=[];
 let nb=0;
 for(const o of veri)if(o[0]==='b'){nb++;const[,id,tur,h10,dkn,d,del]=o,p=cift(d),h=h10/10,b=tur===1?6:tur===2?4:tur===3?5:Math.floor(rnd(id,1)*4),g=D[b];
  const renk=tur===1?r('#e9e4d6'):tur===2?r('#c3c6c4'):CEPHE[Math.floor(rnd(id,2)*CEPHE.length)].clone().multiplyScalar(.9+rnd(id,3)*.12);
  const halka=(p,ters)=>p.forEach((a,i)=>{let e=p[(i+1)%p.length];if(ters)[a,e]=[e,a];const l=Math.hypot(e[0]-a[0],e[1]-a[1]);if(l<.05)return;const u=l<1.8?.02:Math.max(1,Math.round(l/3.4))/2,v=Math.max(1,Math.round(h/3))/2;
   g.dort(g.v(a[0],0,a[1],renk,0,0),g.v(a[0],h,a[1],renk,0,v),g.v(e[0],h,e[1],renk,u,v),g.v(e[0],0,e[1],renk,u,0));
   if(dkn&&l>3&&!ters){const nx=(e[1]-a[1])/l*.15,nz=-(e[0]-a[0])/l*.15,n=Math.max(1,Math.round(l/5)),f=Math.floor(rnd(id,i)*5)/5;dk.dort(dk.v(a[0]+nx,0,a[1]+nz,BEYAZ,f,0),dk.v(a[0]+nx,3.1,a[1]+nz,BEYAZ,f,1),dk.v(e[0]+nx,3.1,e[1]+nz,BEYAZ,f+n/5,1),dk.v(e[0]+nx,0,e[1]+nz,BEYAZ,f+n/5,0))}});
  halka(p);(del||[]).forEach(q=>halka(cift(q),true));
  let x=0,Z=0;p.forEach(q=>{x+=q[0]/p.length;Z+=q[1]/p.length});
  const ken=p.map((a,i)=>{const e=p[(i+1)%p.length];return Math.hypot(e[0]-a[0],e[1]-a[1])}),kis=Math.min(...ken);
  if(tur===1){let m=1e9;p.forEach((a,i)=>{const e=p[(i+1)%p.length],l=ken[i]||1;m=Math.min(m,Math.abs((e[0]-a[0])*(a[1]-Z)-(a[0]-x)*(e[1]-a[1]))/l)});yuzey(cati,p,h,r('#d8d3c5'));kubbe.push([x,h,Z,Math.min(16,Math.max(2.5,m*.8))]);minare.push([p[0][0],p[0][1],Math.max(26,h*2.4)])}
  else if(tur===0&&p.length===4&&Math.max(...ken)<34&&rnd(id,4)<.62){ // kiremit kirma cati
   const k=ken[0]>=ken[1]?0:1,q=[0,1,2,3].map(i=>p[(i+k)%4]),y=h+Math.min(2.6,kis*.22),c=r('#b5573a').multiplyScalar(.85+rnd(id,5)*.3),or=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],m1=or(q[1],q[2]),m2=or(q[3],q[0]),t=Math.min(.42,kis/2/Math.max(ken[k],1)),e1=[m1[0]+(m2[0]-m1[0])*t,m1[1]+(m2[1]-m1[1])*t],e2=[m2[0]+(m1[0]-m2[0])*t,m2[1]+(m1[1]-m2[1])*t];
   const V=(a,y)=>cati.v(a[0],y,a[1],c);cati.dort(V(q[0],h),V(e2,y),V(e1,y),V(q[1],h));cati.i.push(V(q[1],h),V(e1,y),V(q[2],h));cati.dort(V(q[2],h),V(e1,y),V(e2,y),V(q[3],h));cati.i.push(V(q[3],h),V(e2,y),V(q[0],h))}
  else if(tur===0&&p.length>4&&p.length<11&&Math.max(...ken)<34&&rnd(id,4)<.55&&(()=>{let q=0;return p.every((a,i)=>{const e=p[(i+1)%p.length],k=(a[0]-x)*(e[1]-Z)-(e[0]-x)*(a[1]-Z);q||=Math.sign(k);return k*q>=0})})()){ // cok koseli: ortadan yukselen kiremit cati
   const c=r('#b5573a').multiplyScalar(.85+rnd(id,5)*.3),t=cati.v(x,h+2.2,Z,c);p.forEach((a,i)=>{const e=p[(i+1)%p.length];cati.i.push(cati.v(a[0],h,a[1],c),t,cati.v(e[0],h,e[1],c))})}
  else{yuzey(cati,p,h,r(tur===2?'#8f9699':'#978f84').multiplyScalar(.9+rnd(id,6)*.2),(del||[]).map(cift));if(tur===0&&h>9&&rnd(id,7)<.7)enerji.push([x,h,Z])}
 }
 const cm=D.map((_,i)=>mat({map:cepheDoku(i)}));D.forEach((g,i)=>ekle(g,cm[i],1,binalar));ekle(dk,mat({map:dukkanDoku()}),1,binalar);ekle(cati,mat(),1,binalar);
 const cok=(geo,renk,l,f,u=binalar)=>{const m=new T.InstancedMesh(geo,new T.MeshLambertMaterial({color:renk}),l.length),o=new T.Object3D();l.forEach((q,i)=>{o.position.set(0,0,0);o.scale.set(1,1,1);o.rotation.set(0,0,0);f(o,q,i);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.frustumCulled=false;m.renderOrder=1;u.add(m)};
 cok(new T.SphereGeometry(1,20,10,0,6.2832,0,1.5708),'#8d9aa0',kubbe,(o,q)=>{o.position.set(q[0],q[1],q[2]);o.scale.setScalar(q[3])});
 cok(new T.CylinderGeometry(.9,1.2,1,10).translate(0,.5,0),'#efeadd',minare,(o,q)=>{o.position.set(q[0],0,q[1]);o.scale.y=q[2]});
 cok(new T.CylinderGeometry(1.9,1.3,1.2,12),'#e2dccb',minare,(o,q)=>o.position.set(q[0],q[2]*.76,q[1]));
 cok(new T.ConeGeometry(1.2,7,10).translate(0,3.5,0),'#6f7f86',minare,(o,q)=>o.position.set(q[0],q[2],q[1]));
 cok(new T.BoxGeometry(2.2,.15,1.6).rotateX(.7),'#26415e',enerji,(o,q)=>o.position.set(q[0],q[1]+.9,q[2]));
 cok(new T.CylinderGeometry(.35,.35,2,8).rotateZ(1.5708),'#e9edf0',enerji,(o,q)=>o.position.set(q[0],q[1]+1.7,q[2]-.7));
 const nok=k=>veri.filter(o=>o[0]==='n'&&o[1]===k).map(o=>[o[3][0]/10,o[3][1]/10,o[2]]);
 const ag=nok('agac');cok(new T.CylinderGeometry(.25,.35,3,6).translate(0,1.5,0),'#75543a',ag,(o,q)=>o.position.set(q[0],0,q[1]));
 cok(new T.IcosahedronGeometry(2.6,1),'#5d8f4a',ag,(o,q,i)=>{o.position.set(q[0],4.8,q[1]);o.scale.setScalar(.8+rnd(i)*.5)});
 const isk=nok('isik');cok(new T.CylinderGeometry(.12,.12,5,6).translate(0,2.5,0),'#3a3d40',isk,(o,q)=>o.position.set(q[0]+4,0,q[1]+4));cok(new T.BoxGeometry(.6,1.6,.6),'#ffd21f',isk,(o,q)=>o.position.set(q[0]+4,5.3,q[1]+4));
 const du=nok('durak');cok(new T.BoxGeometry(3.6,.2,1.6),'#0b4a9e',du,(o,q)=>o.position.set(q[0],2.7,q[1]));cok(new T.BoxGeometry(3.4,2.6,.1).translate(0,1.3,-.7),'#a9c8d4',du,(o,q)=>o.position.set(q[0],0,q[1]));
 ekle(beton,mat(),1);ekle(iz,izM,2);
 ekle(z,zemin(),3);ekle(kal,zemin(),4);ekle(kap,zemin(),4);
 ekle(ray,mat({map:doku(64,32,(c)=>{c.fillStyle='#a39a8c';c.fillRect(0,0,64,32);c.fillStyle='#6b5d50';c.fillRect(8,6,48,12);c.fillStyle='#4b4f55';c.fillRect(15,0,4,32);c.fillRect(45,0,4,32)}),stencilWrite:true,stencilRef:1,stencilFunc:T.NotEqualStencilFunc}),4);
 ekle(duz,mat(),5);for(const k in cizgi)ekle(cizgi[k],mat({map:yolDoku(parseInt(k),k.endsWith('t'))}),5);
 // kenar tablasi
 const tb=new G(),q=[[-HX,-HZ],[HX,-HZ],[HX,HZ],[-HX,HZ],[-HX,-HZ]];duvar(tb,q,()=>0,()=>-25,r('#8f7a62'));ekle(tb,mat({clippingPlanes:[]}),1);
 const mah=[];const sg=new G();for(const o of veri)if(o[0]==='m'){const p=cift(o[2]);serit(sg,p,null,14,1.6,r('#b3202a'));const ic=p.filter(q=>Math.abs(q[0])<HX&&Math.abs(q[1])<HZ);if(ic.length>3){let a=[1e9,-1e9,1e9,-1e9];for(const q of p){const x=Math.max(K[0],Math.min(K[1],q[0])),Z=Math.max(K[2],Math.min(K[3],q[1]));a=[Math.min(a[0],x),Math.max(a[1],x),Math.min(a[2],Z),Math.max(a[3],Z)]}mah.push({ad:o[1],q:[(a[0]+a[1])/2,(a[2]+a[3])/2],s:'mah'})}}
 {const m=sg.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.75}));m.renderOrder=8;sinirlar.add(m)}
 const gar=nok('gar').slice(0,1).map(q=>({ad:'Halkalı Garı',q,s:'gar'}));
 const yolad=[...adlar].filter(e=>e[1].q).sort((a,b)=>b[1].l-a[1].l).slice(0,9).map(([ad,e])=>({ad,q:e.q,s:''}));
 const kes=[new T.Plane(new T.Vector3(1,0,0),HX+.2),new T.Plane(new T.Vector3(-1,0,0),HX+.2),new T.Plane(new T.Vector3(0,0,1),HZ+.2),new T.Plane(new T.Vector3(0,0,-1),HZ+.2)];
 return{sahne,binalar,sinirlar,kes,etiket:[...gar,...mah,...yolad],HX,HZ,nb}}
