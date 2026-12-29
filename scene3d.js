/* زنزانة الظلال — 3D حقيقي Three.js + أصول CC0 (../shared3d) يعكس خريطة/بطل/أعداء اللعبة الحقيقيين.
   جدران منخفضة وكاميرا عالية: لا شخصية تحت مبنى/جدار أبدًا. */
(function(){'use strict';if(!window.THREE)return;
var KEY='shadowDungeon3D',on=localStorage.getItem(KEY)!=='0';
var cv2=document.getElementById('c');
var btn=document.createElement('button');btn.id='btn3d';btn.textContent='🧊 3D';
btn.style.cssText='position:fixed;z-index:99990;top:calc(64px + env(safe-area-inset-top));inset-inline-start:10px;min-width:56px;min-height:44px;border-radius:14px;border:2px solid rgba(255,255,255,.5);background:rgba(20,8,24,.85);color:#fff;font-weight:900;font-size:15px;padding:6px 10px';
document.body.appendChild(btn);
var renderer,scene,camera,hero,enemyPool=[],itemPool=[],world=null,worldKey='',frames=0,t0=performance.now();
function mat(c,r){return new THREE.MeshStandardMaterial({color:c,roughness:r==null?.8:r,metalness:.08})}
function box(w,h,d,c,x,y,z,p){var o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof c==='object'?c:mat(c));o.position.set(x||0,y||0,z||0);o.castShadow=true;o.receiveShadow=true;(p||scene).add(o);return o}
function figure(body,accent,scale,hood){
 var g=new THREE.Group();
 [-0.15,0.15].forEach(function(dx){var l=box(.22,.55,.26,0x1c1426,dx,.28,0,g);l.geometry.translate(0,-.14,0);l.position.y=.55});
 box(.58,.68,.38,body,0,.92,0,g);box(.5,.14,.42,accent,0,1.18,0,g);
 [-0.4,0.4].forEach(function(dx){var a=box(.18,.6,.22,body,dx,.95,0,g);a.geometry.translate(0,-.18,0);a.position.y=1.18});
 var head=new THREE.Mesh(new THREE.SphereGeometry(.27,14,12),mat(hood?body:0xe8b48c,.6));head.position.y=1.52;head.castShadow=true;g.add(head);
 var hat=new THREE.Mesh(new THREE.ConeGeometry(.34,.62,12),mat(accent,.7));hat.position.y=1.88;hat.castShadow=true;g.add(hat);
 var eye=new THREE.Mesh(new THREE.BoxGeometry(.3,.06,.03),new THREE.MeshBasicMaterial({color:0xffd166}));eye.position.set(0,1.54,.26);g.add(eye);
 var sword=box(.07,.85,.07,0xdfe8ff,.48,1.0,.18,g);sword.rotation.z=-.5;
 g.scale.setScalar(scale||1);g.userData={legs:g.children.slice(0,2),arms:g.children.slice(4,6)};
 return g}
function buildWorld(st){
 if(world){scene.remove(world)} world=new THREE.Group();scene.add(world);
 var M=st&&st.M;
 var floorM=window.Shared3D?Shared3D.mat('cobble',0xcabfe8,18,18):mat(0x2a2138);
 var wallM=window.Shared3D?Shared3D.mat('plaster',0xe2d4f5,1,1):mat(0x3a2f4d);
 var ground=new THREE.Mesh(new THREE.PlaneGeometry(60,60),floorM);ground.rotation.x=-Math.PI/2;ground.position.set(17.5,-.02,17.5);ground.receiveShadow=true;world.add(ground);
 if(M){for(var y=0;y<M.length;y++)for(var x=0;x<M[y].length;x++){
   if(M[y][x]===0){ // جدار منخفض فقط حول الأرضية المكشوفة حتى لا يحجب الشخصيات
     var near=false;for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++){var r=M[y+dy];if(r&&r[x+dx])near=true}
     if(near)box(1,.55,1,wallM,x,.27,y,world);
   } else if(M[y][x]===2){ // سلالم النزول: قوس مضيء
     box(.16,1.7,.16,0xffd166,x-.42,.85,y,world);box(.16,1.7,.16,0xffd166,x+.42,.85,y,world);box(1,.18,.2,0xffd166,x,1.78,y,world);
     var glow=new THREE.PointLight(0xffc266,14,7);glow.position.set(x,1.6,y);world.add(glow);
   }}}
 // مشاعل على أطراف العالم (خارج مسار الشخصيات)
 for(var i=0;i<10;i++){var a=i/10*Math.PI*2,tx=17.5+Math.cos(a)*15,tz=17.5+Math.sin(a)*15;
   box(.14,1.5,.14,0x5a3a1e,tx,.75,tz,world);
   var fl=new THREE.Mesh(new THREE.ConeGeometry(.22,.55,8),new THREE.MeshBasicMaterial({color:0xff9a3c}));fl.position.set(tx,1.8,tz);fl.userData.flame=true;world.add(fl);
   if(i%3===0){var pl=new THREE.PointLight(0xff8c3a,10,11);pl.position.set(tx,2,tz);world.add(pl)}}
 if(window.Shared3D){Shared3D.model('campfire',function(g){g.position.set(17.5,0,17.5);g.scale.setScalar(5);world.add(g)});
  Shared3D.model('mushroom',function(g){g.position.set(4,0,30);g.scale.setScalar(4);world.add(g)});
  Shared3D.model('cliff',function(g){g.position.set(33,0,3);g.scale.setScalar(4);world.add(g)});}
}
function init(){
 renderer=new THREE.WebGLRenderer({antialias:true});renderer.domElement.id='gl3d';
 renderer.domElement.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none';
 document.body.appendChild(renderer.domElement);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.55;
 scene=new THREE.Scene();scene.background=new THREE.Color(0x120a1e);scene.fog=new THREE.Fog(0x120a1e,26,58);
 camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.1,120);
 scene.add(new THREE.HemisphereLight(0xbfa8ff,0x2a1838,1.7));
 var moon=new THREE.DirectionalLight(0xcdbfff,2.0);moon.position.set(14,26,8);moon.castShadow=true;
 moon.shadow.mapSize.set(1024,1024);moon.shadow.camera.left=-22;moon.shadow.camera.right=22;moon.shadow.camera.top=22;moon.shadow.camera.bottom=-22;scene.add(moon);
 // نجوم
 var sg=new THREE.BufferGeometry(),sp=[];for(var i=0;i<500;i++)sp.push((Math.random()-.5)*110,14+Math.random()*30,(Math.random()-.5)*110);
 sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));
 scene.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xcfc4ff,size:.14})));
 hero=figure(0x7a2ea0,0xffd166,1.0,false);scene.add(hero);
 var ring=new THREE.Mesh(new THREE.RingGeometry(.55,.72,28),new THREE.MeshBasicMaterial({color:0xffd166,side:THREE.DoubleSide}));
 ring.rotation.x=-Math.PI/2;ring.position.y=.03;hero.add(ring);
 if(window.Shared3D){Shared3D.env(scene,renderer,'night',.5,false);Shared3D.credits();Shared3D.adaptive(renderer)}
 resize();addEventListener('resize',resize);apply();requestAnimationFrame(loop);
}
function resize(){if(!renderer)return;renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
function apply(){btn.textContent=on?'🧊 3D':'🖼 2D';if(renderer)renderer.domElement.style.display=on?'block':'none';
 if(cv2)cv2.style.visibility=on?'hidden':'visible';localStorage.setItem(KEY,on?'1':'0');
 document.querySelectorAll('.ov').forEach(function(o){o.style.background=on?'rgba(10,7,16,.52)':''})}
btn.addEventListener('click',function(){on=!on;apply()});
var ENCOL={r:0x8a8f98,b:0x5a3a8a,m:0x3fae5a,z:0x4a7a4a,a:0xb03a5a,s:0xd8d3c3,v:0x2a2a3a,k:0xff5a3c,K:0xff2a6a};
function loop(now){requestAnimationFrame(loop);if(!on||!renderer)return;frames++;
 var t=(now-t0)/1000,st=null;try{st=window.__t&&window.__t.state()}catch(e){}
 var key=st&&st.M?('f'+st.floor+'-'+st.M.flat().join('').length+'-'+(st.P?st.P.x+','+st.P.y:'')):'menu';
 // إعادة بناء عند تغيّر الطابق فقط (بصمة الخريطة)
 var mapKey=st&&st.M?('f'+st.floor+'-'+st.M.map(function(r){return r.join('')}).join('/').length+'-'+st.M[17].join('')):'menu';
 if(mapKey!==worldKey){worldKey=mapKey;buildWorld(st)}
 var px=17.5,pz=17.5;
 if(st&&st.P){px=st.P.x;pz=st.P.y;hero.visible=true;
   hero.position.lerp(new THREE.Vector3(px,Math.abs(Math.sin(t*7))*.07,pz),.35);
   hero.rotation.y=Math.sin(t*1.4)*.25;
 } else { // قائمة: بطل يعرض في ساحة مفتوحة، الكاميرا تدور حوله
   hero.visible=true;hero.position.set(13.2,Math.abs(Math.sin(t*3))*.09,20.5);hero.rotation.y=t*.7}
 // أعداء حقيقيون
 var ens=(st&&st.ens)||[];
 while(enemyPool.length<ens.length){var f=figure(0x5a3a8a,0xff5a6a,1,true);scene.add(f);enemyPool.push(f)}
 enemyPool.forEach(function(f,i){if(i>=ens.length){f.visible=false;return}var e=ens[i];f.visible=true;
   f.position.lerp(new THREE.Vector3(e.x,Math.abs(Math.sin(t*6+i))*.06,e.y),.3);
   f.rotation.y=Math.atan2(px-e.x,pz-e.y);
   var c=ENCOL[e.t]||0x8a5aa0;f.children[2].material=mat(c);
   var s=(e.t==='K'||e.t==='k')?1.7:.95;f.scale.setScalar(s)});
 var its=(st&&st.its)||[];
 while(itemPool.length<its.length){var m=new THREE.Mesh(new THREE.OctahedronGeometry(.3),new THREE.MeshBasicMaterial({color:0xffd166}));scene.add(m);itemPool.push(m)}
 itemPool.forEach(function(m,i){if(i>=its.length){m.visible=false;return}m.visible=true;m.position.set(its[i].x,.7+Math.sin(t*3+i)*.15,its[i].y);m.rotation.y=t*2.4});
 if(world)world.traverse(function(o){if(o.userData.flame)o.scale.set(1,1+Math.sin(t*11+o.position.x)*.25,1)});
 // كاميرا عالية مائلة تملأ الشاشة وتتبع البطل — الجدران المنخفضة لا تحجبه
 var cx,cyy,cz;
 if(st&&st.P){cx=px;cyy=19;cz=pz+12.5}else{var a=t*.22;cx=17.5+Math.sin(a)*13;cyy=9.5;cz=17.5+Math.cos(a)*13}
 camera.position.lerp(new THREE.Vector3(cx,cyy,cz),.06);
 camera.lookAt(px,0.6,pz-1.2);
 renderer.render(scene,camera);
}
window.__scene3d={get frames(){return frames},get on(){return on}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
