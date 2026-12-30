import * as T from 'three';
import{OrbitControls}from'three/addons/controls/OrbitControls.js';
import{dunyaKur}from'./dunya.js';import{sokakKur}from'./sokak.js';
const $=i=>document.getElementById(i),az=matchMedia('(prefers-reduced-motion:reduce)').matches;
const R=new T.WebGLRenderer({canvas:$('c'),antialias:true,stencil:true});R.setPixelRatio(Math.min(devicePixelRatio,2));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const kam=new T.PerspectiveCamera(42,1,4,9000),kon=new OrbitControls(kam,R.domElement);kon.enableDamping=!az;kon.dampingFactor=.09;kon.addEventListener('change',()=>ciz=true);
let D,S,gor,ciz=true,uc=null,ets=[];
const V=(x,y,z)=>new T.Vector3(x,y,z);
const METIN={harita:['Seçilen alan',d=>`Halkalı Merkez ve İstasyon mahallelerinin büyük bölümünü içeren 3,0 × 2,7 km. Kırmızı çizgiler resmî mahalle sınırları. İçinde ${d.nb.toLocaleString('tr')} bina ve 196 km sürülebilir yol var.`],
 '3d':['Haritadan üretilen şehir',()=>'Bina tabanları, yollar, raylar, köprüler ve alt geçitler gerçek yerinde. Kat sayısı bilinmeyen binaların yüksekliği ve tüm cepheler tahmindir. Arazi şimdilik düz.'],
 sokak:['Örnek sokak',()=>'Şehrin giydirilince alacağı görünüm. Gerçek bir sokağın kopyası değildir; bir ayrıntı seçince yakından gösterir.']};
function git(p,h,sure=1400){const a=kam.position.clone(),b=kon.target.clone();if(az||!sure){kam.position.copy(p);kon.target.copy(h);kon.update();uc=null;ciz=true;return}uc={a,b,p,h,t:performance.now(),sure}}
const oran=()=>Math.max(1,1.15/kam.aspect);
function sec(g,ilk){const once=gor;gor=g;document.body.className=g;for(const k of['harita','3d','sokak'])$('g-'+k).setAttribute('aria-pressed',k===g);
 $('bas').textContent=METIN[g][0];$('acik').textContent=METIN[g][1](D);
 if(g==='sokak'){S??=sokakKur(R);kam.near=.15;kam.far=600;R.clippingPlanes=[];kon.enableRotate=true;kon.screenSpacePanning=true;kon.mouseButtons.LEFT=T.MOUSE.ROTATE;kon.touches.ONE=T.TOUCH.ROTATE;kon.maxPolarAngle=1.62;kon.minDistance=1.5;kon.maxDistance=90;kam.updateProjectionMatrix();listele();git(...S.bas(oran()),0);}
 else{kam.near=4;kam.far=9000;R.clippingPlanes=D.kes;kon.screenSpacePanning=false;const h=g==='harita';kon.enableRotate=!h;kon.mouseButtons.LEFT=h?T.MOUSE.PAN:T.MOUSE.ROTATE;kon.touches.ONE=h?T.TOUCH.PAN:T.TOUCH.ROTATE;kon.touches.TWO=h?T.TOUCH.DOLLY_PAN:T.TOUCH.DOLLY_ROTATE;kon.maxPolarAngle=h?.01:1.5;kon.minDistance=60;kon.maxDistance=6500;kam.updateProjectionMatrix();
  const p=h?[V(innerWidth>820?-520:0,3700*Math.max(1,1.24/kam.aspect),1),V(innerWidth>820?-520:0,0,0)]:[V(-1250,560*oran(),1250*oran()),V(-560,0,330)];kon.maxPolarAngle=1.5;git(...p,once==='sokak'||ilk?0:1600)}
 ciz=true}
function listele(){if($('liste').childElementCount)return;for(const a of S.ayrinti){const b=document.createElement('button');b.textContent=a.ad;b.setAttribute('aria-pressed',false);b.onclick=()=>{for(const e of $('liste').children)e.setAttribute('aria-pressed',e===b);$('bas').textContent=a.ad;$('acik').textContent=a.m;const h=V(...a.h),p=V(...a.k);git(h.clone().add(p.sub(h).multiplyScalar(Math.min(1.7,oran()))),h)};$('liste').append(b)}}
function boy(){R.setSize(innerWidth,innerHeight,false);kam.aspect=innerWidth/innerHeight;kam.updateProjectionMatrix();ciz=true}addEventListener('resize',boy);
function etiketle(){const kutu=[];for(const e of ets){let g=gor!=='sokak'&&(gor==='harita'||e.s!=='mah');if(g){const v=V(e.q[0],gor==='harita'?2:e.s?40:14,e.q[1]).project(kam),x=(v.x+1)/2*innerWidth,y=(1-v.y)/2*innerHeight;g=v.z<1&&(gor==='harita'||kam.position.distanceTo(V(e.q[0],0,e.q[1]))<2600);const w=e.w/2+4;if(g){const b=[x-w,y-14,x+w,y+14];g=!kutu.some(k=>b[0]<k[2]&&b[2]>k[0]&&b[1]<k[3]&&b[3]>k[1]);if(g){kutu.push(b);e.el.style.transform=`translate(${x-e.w/2}px,${y-12}px)`}}}e.el.style.visibility=g?'visible':'hidden'}}
let son=0;
function dongu(t){requestAnimationFrame(dongu);
 if(uc){const k=Math.min(1,(t-uc.t)/uc.sure),s=k<0?0:k*k*(3-2*k);kam.position.lerpVectors(uc.a,uc.p,s);kon.target.lerpVectors(uc.b,uc.h,s);ciz=true;if(k>=1)uc=null}
 const hed=gor==='harita'?.002:1,y=D.binalar.scale.y;if(gor!=='sokak'&&Math.abs(hed-y)>.0005){D.binalar.scale.y=az?hed:y+(hed-y)*.08+Math.sign(hed-y)*.0004;if(Math.abs(hed-D.binalar.scale.y)<.004)D.binalar.scale.y=hed;ciz=true}
 D.binalar.position.y=(1-D.binalar.scale.y)*1.1;D.sinirlar.visible=gor==='harita';kon.update();
 if(gor==='sokak'&&!az){S.oyna(t/1000);ciz=true}
 if(!ciz)return;ciz=false;R.render(gor==='sokak'?S.sahne:D.sahne,kam);etiketle()}
R.domElement.addEventListener('pointerdown',()=>uc=null);
try{const y=await fetch('harita.json');if(!y.ok)throw y.status;D=dunyaKur(await y.json());D.binalar.scale.y=.002;
 for(const e of D.etiket){const s=document.createElement('span');s.textContent=e.ad;s.className=e.s;$('etiket').append(s);e.el=s;e.w=s.offsetWidth;ets.push(e)}document.fonts?.ready.then(()=>{for(const e of ets)e.w=e.el.offsetWidth;ciz=true});
 boy();for(const k of['harita','3d','sokak'])$('g-'+k).onclick=()=>{sec(k);history.replaceState(null,'','#'+k)};
 const h=location.hash.slice(1);sec(METIN[h]?h:'harita',true);if(gor==='3d')D.binalar.scale.y=1;requestAnimationFrame(dongu);window.hazir=true;window.bak=(p,h)=>git(V(...p),V(...h),0)}
catch(e){console.error(e);$('bas').textContent='Harita açılamadı';$('acik').textContent='Bağlantını kontrol edip sayfayı yenile.'}
