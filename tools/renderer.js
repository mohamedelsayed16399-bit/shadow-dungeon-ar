/* ===== Visual upgrade renderer (procedural, offline, zero external assets) =====
   Articulated drawn characters (segmented limbs, weapons, capes, faces),
   pre-rendered stone/brick tile atlas, torches/pillars/props, dynamic light.
   Game logic, balance and save key are untouched; animation state is visual only. */
let DPR=1,ATLAS=null,lastT=0;
const TAU=Math.PI*2;
function hash(x,y,s){let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(s||0,974634211);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
function cnv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function ell(c,x,y,rx,ry,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill()}
function limb(c,x1,y1,x2,y2,w,col){c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()}
function rr(c,x,y,w,h,r,col){c.fillStyle=col;c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();c.fill()}
function poly(c,pts,col){c.fillStyle=col;c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.closePath();c.fill()}

/* ---------- tile atlas (drawn once per resize) ---------- */
function buildAtlas(){
 const S=Math.max(24,Math.round(TS*DPR)),u=S;
 function floorTile(v){const c=cnv(S,S),x=c.getContext('2d');
  const base=['#3a2c33','#362a31','#3e3036','#33272e'][v];x.fillStyle=base;x.fillRect(0,0,S,S);
  // stone slabs: 2x2 with bevels
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){const px=i*S/2,py=j*S/2,h=hash(i+v*7,j+v*3,11);
   x.fillStyle='rgba(255,235,220,'+(0.03+h*0.05)+')';x.fillRect(px+1,py+1,S/2-2,S/2-2);
   x.fillStyle='rgba(0,0,0,.28)';x.fillRect(px,py+S/2-2,S/2,2);x.fillRect(px+S/2-2,py,2,S/2);
   x.fillStyle='rgba(255,240,225,.10)';x.fillRect(px,py,S/2,2);x.fillRect(px,py,2,S/2);}
  // speckles + stains
  for(let i=0;i<46;i++){const a=hash(i,v,21),b=hash(v,i,22);x.fillStyle=a<.5?'rgba(0,0,0,.20)':'rgba(255,230,210,.07)';x.fillRect(a*S,b*S,Math.max(1,S*.02),Math.max(1,S*.02))}
  const gx=hash(v,9,23)*S,gy=hash(9,v,24)*S,gr=x.createRadialGradient(gx,gy,1,gx,gy,S*.4);
  gr.addColorStop(0,'rgba(0,0,0,.20)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,S,S);
  if(v===1){x.strokeStyle='rgba(0,0,0,.26)';x.lineWidth=Math.max(1,S*.014);x.beginPath();let px=S*.2,py=S*.1;x.moveTo(px,py);
   for(let i=0;i<5;i++){px+=S*(.08+hash(i,v,25)*.1);py+=S*(.1+hash(v,i,26)*.08);x.lineTo(px,py)}x.stroke()}
  if(v===3){for(let i=0;i<7;i++){ell(x,hash(i,v,27)*S,S*.85+hash(v,i,28)*S*.12,S*.06,S*.025,'rgba(70,110,60,.35)')}}
  x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=Math.max(1,S*.02);x.strokeRect(0,0,S,S);return c}
 function wallTile(front){const c=cnv(S,S),x=c.getContext('2d');
  x.fillStyle=front?'#241a20':'#2c2129';x.fillRect(0,0,S,S);
  const rows=4,rh=S/rows;
  for(let rI=0;rI<rows;rI++){const off=(rI%2)*S/4;
   for(let i=-1;i<3;i++){const px=i*S/2+off,py=rI*rh,h=hash(i+9,rI,31);
    x.fillStyle='rgba('+(86+h*36|0)+','+(62+h*24|0)+','+(72+h*26|0)+','+(front?.92:.8)+')';
    x.fillRect(px+1.5,py+1.5,S/2-3,rh-3);
    x.fillStyle='rgba(255,235,220,.10)';x.fillRect(px+1.5,py+1.5,S/2-3,2);
    x.fillStyle='rgba(0,0,0,.32)';x.fillRect(px+1.5,py+rh-3.5,S/2-3,2);}}
  for(let i=0;i<30;i++){const a=hash(i,front?1:2,32),b=hash(front?3:4,i,33);x.fillStyle='rgba(0,0,0,.22)';x.fillRect(a*S,b*S,Math.max(1,S*.02),Math.max(1,S*.02))}
  if(!front){const gr=x.createLinearGradient(0,0,0,S);gr.addColorStop(0,'rgba(255,230,205,.10)');gr.addColorStop(1,'rgba(0,0,0,.30)');x.fillStyle=gr;x.fillRect(0,0,S,S)}
  else{x.fillStyle='rgba(255,220,180,.16)';x.fillRect(0,0,S,Math.max(2,S*.05));
   const gr=x.createLinearGradient(0,S*.55,0,S);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.5)');x.fillStyle=gr;x.fillRect(0,0,S,S)}
  x.strokeStyle='rgba(0,0,0,.5)';x.lineWidth=Math.max(1,S*.02);x.strokeRect(0,0,S,S);return c}
 ATLAS={floor:[floorTile(0),floorTile(1),floorTile(2),floorTile(3)],wall:wallTile(false),wallFront:wallTile(true)};
}

/* ---------- characters ---------- */
const CONF={
 warrior:{skin:'#e8b08a',cloth:'#7a2430',armor:'#9fb2c4',armorD:'#5d7186',hair:'#3a2418',helm:'helm',weapon:'sword',cape:'#5c1622',bulk:1.08,trim:'#e8b84b'},
 thief:{skin:'#d99e72',cloth:'#2c3040',armor:'#454c5e',armorD:'#2a2f3c',hair:'#14161e',helm:'hood',weapon:'dagger',cape:'#1d2029',bulk:.92,trim:'#8fd0c8'},
 mage:{skin:'#f0c49c',cloth:'#3c2a6e',armor:'#5a439e',armorD:'#38265f',hair:'#d8d4e8',helm:'hat',weapon:'staff',cape:'#2a1c52',bulk:.95,trim:'#c9a6ff'},
 merchant:{skin:'#c98d5f',cloth:'#6e4a1e',armor:'#8a6228',armorD:'#5f3f16',hair:'#2a1a10',helm:'turban',weapon:'none',cape:'#4c3312',bulk:1.05,trim:'#ffd97a'},
 skeleton:{skin:'#e6e0cc',cloth:'#4a4238',armor:'#c9c2a8',armorD:'#8f8872',hair:'#e6e0cc',helm:'skull',weapon:'sword',cape:'#33291f',bulk:.88,trim:'#7a2020',bone:true},
 zombie:{skin:'#7fae5a',cloth:'#4c4436',armor:'#5d6e42',armorD:'#3d4a2c',hair:'#2c3418',helm:'hair',weapon:'claws',cape:null,bulk:1.02,trim:'#5a1e1e',hunch:.22,zombie:true},
 archer:{skin:'#dda276',cloth:'#2e4a34',armor:'#46684a',armorD:'#2c4630',hair:'#241812',helm:'hood',weapon:'bow',cape:'#1f3624',bulk:.94,trim:'#c8a24b'},
 thiefE:{skin:'#d99e72',cloth:'#23202e',armor:'#38334a',armorD:'#211d2e',hair:'#100e16',helm:'mask',weapon:'dagger',cape:'#17141f',bulk:.92,trim:'#ffd97a'},
 guardian:{skin:'#c05244',cloth:'#3a1420',armor:'#6e2430',armorD:'#47141e',hair:'#1c0c10',helm:'horns',weapon:'bigsword',cape:'#26090f',bulk:1.3,trim:'#ff9a3c',demon:true},
};
function drawWeapon(c,kind,hx,hy,ang,u,trim,t){
 c.save();c.translate(hx,hy);c.rotate(ang);
 if(kind==='sword'||kind==='bigsword'){const L=(kind==='bigsword'?.62:.48)*u,W=(kind==='bigsword'?.075:.055)*u;
  poly(c,[[-W/2,0],[W/2,0],[W*.32,-L],[0,-L-.09*u],[-W*.32,-L]],'#dfe9f4');
  poly(c,[[0,0],[W/2,0],[W*.32,-L],[0,-L-.09*u]],'#a9bccd');
  rr(c,-.11*u,-.015*u,.22*u,.035*u,.015*u,trim);rr(c,-.022*u,0,.044*u,.11*u,.015*u,'#4a2e1a');ell(c,0,.12*u,.035*u,.035*u,trim)}
 else if(kind==='dagger'){const L=.3*u;poly(c,[[-.028*u,0],[.028*u,0],[.016*u,-L],[0,-L-.06*u],[-.016*u,-L]],'#e6eef6');
  rr(c,-.07*u,-.01*u,.14*u,.028*u,.012*u,'#3a3f4c');rr(c,-.018*u,0,.036*u,.08*u,.012*u,'#2a1c12')}
 else if(kind==='staff'){limb(c,0,.16*u,0,-.62*u,.045*u,'#5a3d22');limb(c,0,.16*u,0,-.62*u,.02*u,'#7d5833');
  const pu=.5+.5*Math.sin(t*4);const gr=c.createRadialGradient(0,-.68*u,1,0,-.68*u,.17*u);
  gr.addColorStop(0,'rgba(220,190,255,'+(.75+.25*pu)+')');gr.addColorStop(.4,'rgba(160,110,255,.55)');gr.addColorStop(1,'rgba(140,90,255,0)');
  c.fillStyle=gr;c.beginPath();c.arc(0,-.68*u,.17*u,0,TAU);c.fill();ell(c,0,-.68*u,.062*u,.062*u,'#d9c2ff');ell(c,-.02*u,-.7*u,.02*u,.02*u,'#fff')}
 else if(kind==='bow'){c.strokeStyle='#6e4a26';c.lineWidth=.04*u;c.lineCap='round';c.beginPath();c.arc(.06*u,-.05*u,.34*u,-1.25,1.25);c.stroke();
  c.strokeStyle='rgba(240,240,230,.85)';c.lineWidth=.014*u;const bx=.06*u+Math.cos(1.25)*.34*u,by=Math.sin(1.25)*.34*u;
  c.beginPath();c.moveTo(bx,-.05*u-by);c.lineTo(bx,-.05*u+by);c.stroke();
  limb(c,bx-.02*u,-.05*u,bx+.3*u,-.05*u,.016*u,'#c8b088');poly(c,[[bx+.3*u,-.05*u],[bx+.22*u,-.085*u],[bx+.22*u,-.015*u]],'#dfe9f4')}
 c.restore();
}
function drawHumanoid(c,cfg,cx,gy,u,o){
 const ph=o.phase,sw=Math.sin(ph),moving=o.moving,bulk=cfg.bulk||1,hunch=cfg.hunch||0;
 const bob=moving?Math.abs(Math.cos(ph))*.045*u:Math.sin(o.t*2.2+o.seed)*.012*u;
 const atk=o.atk; // 0..1 progress or -1
 const lunge=atk>=0?Math.sin(Math.min(1,atk)*Math.PI)*.16*u:0;
 c.save();c.translate(cx+lunge*o.fx,gy);c.scale(o.fx,1);
 const hipY=-.5*u-bob,shY=(-.9+hunch*.5)*u-bob,shX=hunch*.34*u;
 // cape (behind)
 if(cfg.cape){const fl=Math.sin(o.t*3+o.seed)*.03*u+(moving?.07*u:0);
  poly(c,[[shX-.13*u*bulk,shY+.02*u],[shX+.1*u*bulk,shY+.02*u],[shX-.2*u-fl,-.06*u-bob],[shX-.3*u-fl,-.1*u-bob]],cfg.cape);
  poly(c,[[shX-.13*u*bulk,shY+.02*u],[shX-.2*u-fl,-.06*u-bob],[shX-.26*u-fl,-.08*u-bob]],'rgba(0,0,0,.25)')}
 // legs: thigh+shin+boot, opposite phase
 for(const s of[-1,1]){const a=moving?sw*s*.62:(s*.09),lift=moving?Math.max(0,Math.cos(ph*s>0?ph:ph+Math.PI))*.1*u:0;
  const kx=Math.sin(a)*.26*u,ky=hipY+Math.cos(a)*.26*u-lift*.4;
  const bend=moving?Math.max(0,-Math.cos(ph+(s>0?0:Math.PI)))*.5:.06;
  const fx2=kx+Math.sin(a-bend)*.24*u,fy2=Math.min(0,ky+Math.cos(a-bend)*.24*u-lift);
  const legCol=cfg.bone?cfg.skin:(s<0?shade(cfg.cloth,-18):cfg.cloth);
  limb(c,s*.07*u,hipY,kx,ky,.105*u*bulk,legCol);limb(c,kx,ky,fx2,fy2-.03*u,.085*u*bulk,cfg.bone?cfg.skin:shade(cfg.cloth,s<0?-26:-8));
  ell(c,kx,ky,.05*u,.05*u,cfg.bone?cfg.skin:shade(cfg.cloth,-30));
  poly(c,[[fx2-.045*u,fy2-.055*u],[fx2+.1*u,fy2-.05*u],[fx2+.11*u,fy2],[fx2-.05*u,fy2]],cfg.bone?cfg.skin:'#33241a')}
 // torso (ellipsoid) + armor detail
 const tw=.185*u*bulk,th=.27*u;
 ell(c,shX,(shY+hipY)/2+.02*u,tw,th,cfg.cloth);
 ell(c,shX+.02*u,(shY+hipY)/2,tw*.86,th*.88,cfg.armor);
 ell(c,shX+.07*u,(shY+hipY)/2-.06*u,tw*.5,th*.55,'rgba(255,255,255,.16)');
 if(cfg.bone){c.strokeStyle=cfg.armorD;c.lineWidth=.028*u;for(let i=0;i<3;i++){c.beginPath();c.ellipse(shX+.02*u,shY+.13*u+i*.1*u,tw*.72,.055*u,0,.15,Math.PI-.15);c.stroke()}}
 else{c.strokeStyle=cfg.armorD;c.lineWidth=.022*u;c.beginPath();c.moveTo(shX+.02*u,shY+.05*u);c.lineTo(shX+.02*u,hipY-.02*u);c.stroke();
  c.beginPath();c.ellipse(shX+.02*u,(shY+hipY)/2+.03*u,tw*.8,.09*u,0,.2,Math.PI-.2);c.stroke();
  ell(c,shX+.02*u,shY+.14*u,.045*u,.045*u,cfg.trim)}
 rr(c,shX-tw*.92,hipY-.055*u,tw*1.84,.075*u,.02*u,'#3a2818');rr(c,shX-.04*u,hipY-.05*u,.08*u,.065*u,.012*u,cfg.trim);
 // far arm
 drawArm(c,cfg,shX-.1*u*bulk,shY+.06*u,u,o,-1);
 // head
 const hx=shX+hunch*.12*u,hy=shY-.17*u,hr=.155*u;
 if(cfg.helm==='hat'){ell(c,hx,hy,hr,hr*1.05,cfg.skin)}
 else ell(c,hx,hy,hr,hr*1.06,cfg.skin);
 drawHead(c,cfg,hx,hy,hr,u,o);
 // near arm + weapon
 drawArm(c,cfg,shX+.11*u*bulk,shY+.06*u,u,o,1);
 c.restore();
}
function shade(hex,amt){const n=parseInt(hex.slice(1),16);let r=(n>>16)+amt,gg=((n>>8)&255)+amt,b=(n&255)+amt;
 r=Math.max(0,Math.min(255,r));gg=Math.max(0,Math.min(255,gg));b=Math.max(0,Math.min(255,b));
 return '#'+((r<<16)|(gg<<8)|b).toString(16).padStart(6,'0')}
function drawArm(c,cfg,sx,sy,u,o,side){
 const ph=o.phase,atk=o.atk,weaponSide=side>0;
 let a; // shoulder angle from straight-down, + forward
 if(cfg.zombie)a=1.25+Math.sin(o.t*2.4+o.seed+side)*.12;
 else if(weaponSide&&atk>=0){const p=Math.min(1,atk);a=p<.3?-2.3+p/.3*.5:-1.8+((p-.3)/.7)*3.1} // windup back, swing through
 else if(o.moving)a=Math.sin(ph+(side>0?Math.PI:0))*.55;
 else a=.14+Math.sin(o.t*2.2+o.seed+side*2)*.05;
 if(!weaponSide&&cfg.weapon==='bow')a=1.35;
 const ex=sx+Math.sin(a)*.23*u,ey=sy+Math.cos(a)*.23*u;
 let bend=cfg.zombie?.18:(weaponSide&&atk>=0?.25:.42);
 if(!weaponSide&&cfg.weapon==='bow')bend=.05;
 const fa=a+bend,hx=ex+Math.sin(fa)*.21*u,hy=ey+Math.cos(fa)*.21*u;
 const col=side<0?shade(cfg.armor,-22):cfg.armor;
 ell(c,sx,sy,.085*u*(cfg.bulk||1),.085*u*(cfg.bulk||1),cfg.armorD); // pauldron
 limb(c,sx,sy,ex,ey,.09*u,col);limb(c,ex,ey,hx,hy,.072*u,cfg.bone?cfg.skin:shade(cfg.cloth,side<0?-14:0));
 ell(c,ex,ey,.042*u,.042*u,cfg.armorD);ell(c,hx,hy,.048*u,.048*u,cfg.skin);
 if(cfg.zombie){for(let i=-1;i<=1;i++)limb(c,hx,hy,hx+.09*u,hy+i*.045*u,.02*u,cfg.skin)}
 if(weaponSide&&cfg.weapon!=='none'&&cfg.weapon!=='claws'){
  const wa=cfg.weapon==='bow'?0:(atk>=0?fa+2.6:fa+2.9+Math.sin(o.t*2.2+o.seed)*.06);
  drawWeapon(c,cfg.weapon,hx,hy,wa,u,cfg.trim,o.t)}
 if(!weaponSide&&cfg.weapon==='sword'){ // shield on far arm
  poly(c,[[ex-.13*u,ey-.1*u],[ex+.05*u,ey-.14*u],[ex+.07*u,ey+.12*u],[ex-.03*u,ey+.24*u],[ex-.13*u,ey+.1*u]],cfg.armorD);
  poly(c,[[ex-.1*u,ey-.07*u],[ex+.02*u,ey-.1*u],[ex+.04*u,ey+.1*u],[ex-.03*u,ey+.19*u],[ex-.1*u,ey+.08*u]],cfg.armor);
  ell(c,ex-.03*u,ey+.02*u,.035*u,.045*u,cfg.trim)}
}
function drawHead(c,cfg,hx,hy,hr,u,o){
 const back=o.faceY<0&&Math.abs(o.faceY)>Math.abs(o.faceX);
 if(cfg.helm==='skull'){
  ell(c,hx,hy,hr*1.02,hr*1.08,cfg.skin);rr(c,hx-hr*.55,hy+hr*.55,hr*1.1,hr*.55,hr*.2,cfg.skin);
  if(!back){ell(c,hx+hr*.34,hy,hr*.3,hr*.36,'#14100c');ell(c,hx-hr*.34,hy,hr*.3,hr*.36,'#14100c');
   ell(c,hx+hr*.34,hy,hr*.11,hr*.13,'#ff5a3c');ell(c,hx-hr*.34,hy,hr*.11,hr*.13,'#ff5a3c');
   poly(c,[[hx,hy+hr*.28],[hx-hr*.14,hy+hr*.58],[hx+hr*.14,hy+hr*.58]],'#14100c');
   c.strokeStyle='#8f8872';c.lineWidth=.016*u;for(let i=-2;i<=2;i++){c.beginPath();c.moveTo(hx+i*hr*.24,hy+hr*.72);c.lineTo(hx+i*hr*.24,hy+hr*1.02);c.stroke()}}
  return}
 if(!back){ // face: eyes look toward facing, brows, mouth
  const ex=hr*.36,ey=hy-hr*.05;
  ell(c,hx+ex,ey,hr*.15,hr*.19,'#fff');ell(c,hx-ex,ey,hr*.15,hr*.19,'#fff');
  const pc=cfg.demon?'#ffcf4d':'#241a14';
  ell(c,hx+ex+hr*.05,ey,hr*.085,hr*.11,pc);ell(c,hx-ex+hr*.05,ey,hr*.085,hr*.11,pc);
  c.strokeStyle='rgba(40,24,16,.85)';c.lineWidth=.028*u;c.lineCap='round';
  c.beginPath();c.moveTo(hx+ex-hr*.16,ey-hr*.34);c.lineTo(hx+ex+hr*.16,ey-hr*.28);c.stroke();
  c.beginPath();c.moveTo(hx-ex-hr*.16,ey-hr*.28);c.lineTo(hx-ex+hr*.16,ey-hr*.34);c.stroke();
  if(cfg.demon){poly(c,[[hx-hr*.3,hy+hr*.62],[hx-hr*.16,hy+hr*.62],[hx-hr*.23,hy+hr*.34]],'#fff');
   poly(c,[[hx+hr*.16,hy+hr*.62],[hx+hr*.3,hy+hr*.62],[hx+hr*.23,hy+hr*.34]],'#fff');
   c.strokeStyle='#4c1410';c.lineWidth=.03*u;c.beginPath();c.moveTo(hx-hr*.34,hy+hr*.62);c.lineTo(hx+hr*.34,hy+hr*.62);c.stroke()}
  else if(cfg.zombie){ell(c,hx+hr*.1,hy+hr*.55,hr*.2,hr*.14,'#33401e')}
  else{c.strokeStyle='rgba(90,45,35,.9)';c.lineWidth=.026*u;c.beginPath();c.arc(hx,hy+hr*.42,hr*.3,.25,Math.PI-.25);c.stroke()}
  ell(c,hx+hr*.62,hy+hr*.34,hr*.16,hr*.1,'rgba(240,130,110,.35)');ell(c,hx-hr*.62,hy+hr*.34,hr*.16,hr*.1,'rgba(240,130,110,.35)');
 }
 if(cfg.helm==='helm'){c.fillStyle=cfg.armor;c.beginPath();c.ellipse(hx,hy-hr*.18,hr*1.08,hr*.92,0,Math.PI,TAU);c.fill();
  rr(c,hx-hr*1.08,hy-hr*.3,hr*2.16,hr*.24,hr*.1,cfg.armorD);
  poly(c,[[hx-hr*.16,hy-hr*1.05],[hx+hr*.3,hy-hr*1.5],[hx+hr*.55,hy-hr*.95],[hx+hr*.1,hy-hr*.8]],'#c23b4a'); // plume
  ell(c,hx-hr*.5,hy-hr*.62,hr*.34,hr*.2,'rgba(255,255,255,.35)')}
 else if(cfg.helm==='hood'||cfg.helm==='mask'){
  c.strokeStyle=cfg.cloth;c.lineWidth=hr*.66;c.beginPath();c.ellipse(hx,hy-hr*.06,hr*.94,hr*1.02,0,Math.PI*.88,Math.PI*2.12);c.stroke();
  poly(c,[[hx-hr*.5,hy-hr*1.28],[hx+hr*.55,hy-hr*1.3],[hx+hr*.05,hy-hr*1.72]],cfg.cloth);
    if(cfg.helm==='mask'&&!back){rr(c,hx-hr*.78,hy+hr*.18,hr*1.56,hr*.72,hr*.3,shade(cfg.cloth,-16));
   c.strokeStyle='rgba(255,255,255,.14)';c.lineWidth=.02*u;for(let i=0;i<3;i++){c.beginPath();c.moveTo(hx-hr*.6,hy+hr*(.36+i*.2));c.lineTo(hx+hr*.6,hy+hr*(.36+i*.2));c.stroke()}}
  ell(c,hx,hy-hr*1.02,hr*.3,hr*.18,shade(cfg.cloth,14))}
 else if(cfg.helm==='hat'){ell(c,hx,hy-hr*.42,hr*1.5,hr*.34,'#4a3486');
  poly(c,[[hx-hr*.92,hy-hr*.5],[hx+hr*.7,hy-hr*.55],[hx+hr*1.15,hy-hr*1.9],[hx+hr*.28,hy-hr*2.05],[hx-hr*.35,hy-hr*1.15]],'#5a439e');
  poly(c,[[hx-hr*.92,hy-hr*.5],[hx+hr*.7,hy-hr*.55],[hx+hr*.62,hy-hr*.86],[hx-hr*.7,hy-hr*.8]],cfg.trim);
  ell(c,hx+hr*1.02,hy-hr*1.92,hr*.17,hr*.17,'#ffe9a8');
  if(!back){c.fillStyle='#e8e4f4';c.beginPath();c.ellipse(hx,hy+hr*.78,hr*.62,hr*.72,0,0,Math.PI);c.fill()}} // beard
 else if(cfg.helm==='turban'){ell(c,hx,hy-hr*.55,hr*1.12,hr*.72,'#e8dcc2');ell(c,hx-hr*.3,hy-hr*.85,hr*.62,hr*.45,'#f4ecd8');
  ell(c,hx+hr*.25,hy-hr*.6,hr*.2,hr*.2,'#c23b4a');rr(c,hx-hr*1.05,hy-hr*.42,hr*2.1,hr*.26,hr*.12,'#c9b18c');
  if(!back){c.fillStyle='#3a2a1c';c.beginPath();c.ellipse(hx,hy+hr*.8,hr*.58,hr*.66,0,0,Math.PI);c.fill()}}
 else if(cfg.helm==='horns'){
  for(const s of[-1,1]){c.strokeStyle='#e8dcc2';c.lineWidth=hr*.34;c.lineCap='round';c.beginPath();
   c.moveTo(hx+s*hr*.72,hy-hr*.62);c.quadraticCurveTo(hx+s*hr*1.5,hy-hr*1.05,hx+s*hr*1.34,hy-hr*1.75);c.stroke();
   c.strokeStyle='#b8a888';c.lineWidth=hr*.16;c.beginPath();c.moveTo(hx+s*hr*.8,hy-hr*.72);
   c.quadraticCurveTo(hx+s*hr*1.42,hy-hr*1.1,hx+s*hr*1.3,hy-hr*1.68);c.stroke()}
  c.fillStyle='#241016';c.beginPath();c.ellipse(hx,hy-hr*.34,hr*1.04,hr*.8,0,Math.PI,TAU);c.fill()}
 else{ // hair
  c.fillStyle=cfg.hair;c.beginPath();c.ellipse(hx,hy-hr*.3,hr*1.04,hr*.86,0,Math.PI*.92,Math.PI*2.08);c.fill();
  if(back){ell(c,hx,hy+hr*.25,hr*.92,hr*.95,cfg.hair)}
  else{poly(c,[[hx-hr,hy-hr*.5],[hx-hr*.3,hy-hr*1.05],[hx-hr*.1,hy-hr*.45]],cfg.hair);
   poly(c,[[hx+hr*.15,hy-hr*1.02],[hx+hr*.85,hy-hr*.72],[hx+hr*.5,hy-hr*.35]],cfg.hair)}}
}
function drawRat(c,cx,gy,u,o){c.save();c.translate(cx,gy);c.scale(o.fx,1);
 const sc=o.moving?Math.sin(o.phase*2.4):Math.sin(o.t*3+o.seed)*.3;
 c.strokeStyle='#c99a92';c.lineWidth=.045*u;c.lineCap='round';c.beginPath();
 c.moveTo(-.3*u,-.16*u);c.quadraticCurveTo(-.62*u,-.1*u+sc*.05*u,-.78*u,-.24*u+sc*.09*u);c.stroke();
 for(const s of[-1,1]){limb(c,s*.18*u,-.12*u,s*.18*u+Math.sin(o.phase*2.4+s)*.09*u,0,.055*u,'#8d7d84');
  limb(c,s*.05*u,-.12*u,s*.05*u-Math.sin(o.phase*2.4+s)*.09*u,0,.055*u,'#77676f')}
 ell(c,-.02*u,-.26*u,.36*u,.24*u,'#8d7d84');ell(c,-.06*u,-.32*u,.3*u,.18*u,'#a08d94');
 ell(c,.3*u,-.3*u,.17*u,.14*u,'#9a878e');poly(c,[[.4*u,-.36*u],[.62*u,-.26*u],[.4*u,-.18*u]],'#a8949a');
 ell(c,.6*u,-.26*u,.035*u,.03*u,'#e88a9a');
 ell(c,.16*u,-.46*u,.085*u,.1*u,'#8d7d84');ell(c,.16*u,-.46*u,.05*u,.062*u,'#e8a8b2');
 ell(c,.34*u,-.36*u,.04*u,.045*u,'#c22e3a');ell(c,.35*u,-.37*u,.014*u,.014*u,'#fff');
 c.strokeStyle='rgba(240,240,240,.7)';c.lineWidth=.012*u;
 for(let i=-1;i<=1;i++){c.beginPath();c.moveTo(.52*u,-.27*u);c.lineTo(.78*u,(-.27+i*.07)*u);c.stroke()}
 c.restore()}
function drawBat(c,cx,gy,u,o){const hov=.62*u+Math.sin(o.t*5+o.seed)*.05*u;
 c.save();c.translate(cx,gy-hov);
 const flap=Math.sin(o.t*16+o.seed)*(o.moving?.75:.55);
 for(const s of[-1,1]){const wy=-Math.sin(flap)*.3*u;
  poly(c,[[s*.06*u,-.05*u],[s*.42*u,-.3*u+wy],[s*.72*u,-.12*u+wy*1.3],[s*.52*u,.1*u+wy*.7],[s*.34*u,-.02*u+wy*.5],[s*.2*u,.14*u]],'#4a3560');
  poly(c,[[s*.06*u,-.05*u],[s*.42*u,-.3*u+wy],[s*.4*u,.02*u+wy*.5]],'#5f4780');
  limb(c,s*.06*u,-.05*u,s*.42*u,-.3*u+wy,.04*u,'#37264a');limb(c,s*.42*u,-.3*u+wy,s*.72*u,-.12*u+wy*1.3,.03*u,'#37264a')}
 ell(c,0,0,.19*u,.23*u,'#5a4272');ell(c,0,.06*u,.13*u,.15*u,'#6e5488');
 ell(c,0,-.26*u,.15*u,.14*u,'#5a4272');
 poly(c,[[-.12*u,-.36*u],[-.16*u,-.58*u],[-.02*u,-.42*u]],'#4a3560');
 poly(c,[[.12*u,-.36*u],[.16*u,-.58*u],[.02*u,-.42*u]],'#4a3560');
 ell(c,-.06*u,-.28*u,.032*u,.038*u,'#ffcf4d');ell(c,.06*u,-.28*u,.032*u,.038*u,'#ffcf4d');
 poly(c,[[-.07*u,-.16*u],[-.03*u,-.16*u],[-.05*u,-.07*u]],'#fff');
 poly(c,[[.03*u,-.16*u],[.07*u,-.16*u],[.05*u,-.07*u]],'#fff');
 limb(c,-.07*u,.2*u,-.09*u,.3*u,.03*u,'#37264a');limb(c,.07*u,.2*u,.09*u,.3*u,.03*u,'#37264a');
 c.restore()}
function drawSlime(c,cx,gy,u,o){const sq=1+Math.sin(o.t*6+o.seed)*(o.moving?.16:.08);
 c.save();c.translate(cx,gy);c.scale(2-sq>0?1/Math.sqrt(sq):1,sq);
 const gr=c.createRadialGradient(-.12*u,-.42*u,.05*u,0,-.25*u,.5*u);
 gr.addColorStop(0,'rgba(190,255,170,.95)');gr.addColorStop(.55,'rgba(90,210,90,.88)');gr.addColorStop(1,'rgba(40,140,60,.92)');
 c.fillStyle=gr;c.beginPath();c.moveTo(-.34*u,0);
 c.bezierCurveTo(-.38*u,-.42*u,-.18*u,-.62*u,0,-.62*u);
 c.bezierCurveTo(.2*u,-.62*u,.38*u,-.4*u,.34*u,0);c.closePath();c.fill();
 ell(c,0,-.2*u,.15*u,.13*u,'rgba(220,255,190,.55)');ell(c,-.14*u,-.46*u,.09*u,.05*u,'rgba(255,255,255,.75)');
 ell(c,-.11*u,-.34*u,.045*u,.06*u,'#173d1e');ell(c,.13*u,-.34*u,.045*u,.06*u,'#173d1e');
 ell(c,-.1*u,-.36*u,.016*u,.02*u,'#fff');ell(c,.14*u,-.36*u,.016*u,.02*u,'#fff');
 c.strokeStyle='#173d1e';c.lineWidth=.025*u;c.beginPath();c.arc(.01*u,-.22*u,.08*u,.3,Math.PI-.3);c.stroke();
 ell(c,-.24*u,-.22*u,.06*u,.04*u,'rgba(255,150,150,.5)');ell(c,.26*u,-.22*u,.06*u,.04*u,'rgba(255,150,150,.5)');
 c.restore()}
function drawDragon(c,cx,gy,u,o){c.save();c.translate(cx,gy);c.scale(o.fx,1);
 const bob=Math.sin(o.t*2.4+o.seed)*.02*u,atk=o.atk,lunge=atk>=0?Math.sin(Math.min(1,atk)*Math.PI)*.14*u:0;
 c.translate(lunge,-bob);
 const flap=Math.sin(o.t*3.2+o.seed)*.14*u;
 for(const s of[-1,1]){poly(c,[[s*.1*u,-1.05*u],[s*.85*u,-1.62*u+flap],[s*.95*u,-1.05*u+flap*.6],[s*.55*u,-1.18*u],[s*.42*u,-.82*u]],s<0?'#3d1a3a':'#55244e');
  limb(c,s*.1*u,-1.05*u,s*.85*u,-1.62*u+flap,.05*u,'#2a1028')}
 c.strokeStyle='#6e2a4e';c.lineWidth=.13*u;c.lineCap='round';c.beginPath();
 c.moveTo(-.24*u,-.34*u);c.quadraticCurveTo(-.8*u,-.2*u,-1.0*u,-.52*u+Math.sin(o.t*3+o.seed)*.06*u);c.stroke();
 poly(c,[[-1.0*u,-.52*u],[-1.18*u,-.72*u],[-.88*u,-.66*u]],'#c23b6e');
 for(const s of[-1,1]){const a=o.moving?Math.sin(o.phase+s*Math.PI)*.4:s*.1;
  const kx=s*.17*u+Math.sin(a)*.3*u,ky=-.34*u+Math.cos(a)*.3*u;
  limb(c,s*.17*u,-.62*u,kx,ky,.15*u,'#7d3054');limb(c,kx,ky,kx+.04*u,0,.12*u,'#662644');
  for(let i=0;i<3;i++)poly(c,[[kx-.02*u+i*.07*u,-.02*u],[kx+.05*u+i*.07*u,-.02*u],[kx+.1*u+i*.07*u,.015*u]],'#e8dcc2')}
 ell(c,0,-.78*u,.34*u,.46*u,'#8a3560');ell(c,.05*u,-.72*u,.22*u,.38*u,'#d9b48a');
 c.strokeStyle='rgba(120,80,50,.6)';c.lineWidth=.025*u;
 for(let i=0;i<4;i++){c.beginPath();c.ellipse(.05*u,-.98*u+i*.17*u,.19*u,.07*u,0,.2,Math.PI-.2);c.stroke()}
 for(const s of[-1,1]){const a=s>0&&atk>=0?-1.6+Math.min(1,atk)*2.4:.7+Math.sin(o.t*2.4+s)*.1;
  const ex=s*.3*u+Math.sin(a)*.3*u,ey=-1.02*u+Math.cos(a)*.3*u;
  limb(c,s*.28*u,-1.05*u,ex,ey,.11*u,'#7d3054');
  for(let i=-1;i<=1;i++)limb(c,ex,ey,ex+.13*u,ey+i*.06*u,.028*u,'#e8dcc2')}
 const hx=.14*u,hy=-1.42*u;
 ell(c,hx,hy,.24*u,.21*u,'#8a3560');
 poly(c,[[hx+.14*u,hy-.08*u],[hx+.52*u,hy+.02*u],[hx+.5*u,hy+.14*u],[hx+.14*u,hy+.16*u]],'#7d3054');
 ell(c,hx+.46*u,hy+.02*u,.035*u,.028*u,'#3d1428');
 for(let i=0;i<4;i++)poly(c,[[hx+(.2+i*.08)*u,hy+.14*u],[hx+(.25+i*.08)*u,hy+.14*u],[hx+(.22+i*.08)*u,hy+.24*u]],'#fff');
 for(const s of[-1,1]){c.strokeStyle='#e8dcc2';c.lineWidth=.07*u;c.beginPath();
  c.moveTo(hx+s*.14*u,hy-.16*u);c.quadraticCurveTo(hx+s*.34*u,hy-.42*u,hx+s*.2*u,hy-.62*u);c.stroke()}
 ell(c,hx+.1*u,hy-.06*u,.05*u,.06*u,'#ffcf4d');ell(c,hx+.11*u,hy-.06*u,.022*u,.04*u,'#241016');
 // crown
 poly(c,[[hx-.2*u,hy-.34*u],[hx-.2*u,hy-.52*u],[hx-.08*u,hy-.4*u],[hx+.02*u,hy-.56*u],[hx+.12*u,hy-.4*u],[hx+.22*u,hy-.52*u],[hx+.22*u,hy-.34*u]],'#f2c14e');
 ell(c,hx+.01*u,hy-.4*u,.04*u,.04*u,'#c23b4a');
 if(atk>=0){const p=Math.min(1,atk),fl=Math.sin(p*Math.PI);
  const gr=c.createRadialGradient(hx+.55*u,hy+.08*u,1,hx+.55*u,hy+.08*u,.55*u*fl+.01);
  gr.addColorStop(0,'rgba(255,220,140,'+(.9*fl)+')');gr.addColorStop(.5,'rgba(255,120,40,'+(.65*fl)+')');gr.addColorStop(1,'rgba(255,80,20,0)');
  c.fillStyle=gr;c.beginPath();c.ellipse(hx+.8*u,hy+.08*u,.55*u*fl+.01,.2*u*fl+.01,0,0,TAU);c.fill()}
 c.restore()}
function drawFigure(c,kind,cx,gy,u,o){
 if(kind==='r')return drawRat(c,cx,gy,u,o);
 if(kind==='b')return drawBat(c,cx,gy,u,o);
 if(kind==='m')return drawSlime(c,cx,gy,u,o);
 if(kind==='K')return drawDragon(c,cx,gy,u*1.18,o);
 const cfg=CONF[{s:'skeleton',z:'zombie',a:'archer',k:'guardian',v:'thiefE'}[kind]||kind]||CONF.warrior;
 drawHumanoid(c,cfg,cx,gy,u*(kind==='k'?1.32:1),o);
}
function drawPortrait(cv,clsIdx){const c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);
 const gr=c.createRadialGradient(48,44,6,48,48,52);gr.addColorStop(0,'rgba(255,170,80,.28)');gr.addColorStop(1,'rgba(0,0,0,0)');
 c.fillStyle=gr;c.fillRect(0,0,96,96);
 ell(c,48,88,22,5,'rgba(0,0,0,.45)');
 drawFigure(c,['warrior','thief','mage'][clsIdx],48,90,62,{phase:0,moving:false,atk:-1,fx:1,faceX:1,faceY:1,t:1.2,seed:clsIdx*3})}

/* ---------- props & items ---------- */
function drawTorch(c,px,py,u,t,seed){const fx=px+u/2,fy=py+u*.34;
 limb(c,fx,py+u*.78,fx,fy+u*.14,u*.07,'#4a3220');rr(c,fx-u*.09,fy+u*.02,u*.18,u*.16,u*.03,'#6e6e78');
 const fl=1+Math.sin(t*11+seed*9)*.14+Math.sin(t*23+seed*5)*.07;
 const gr=c.createRadialGradient(fx,fy,1,fx,fy,u*.55*fl);
 gr.addColorStop(0,'rgba(255,225,160,.95)');gr.addColorStop(.35,'rgba(255,150,50,.75)');gr.addColorStop(1,'rgba(255,90,20,0)');
 c.fillStyle=gr;c.beginPath();c.arc(fx,fy,u*.55*fl,0,TAU);c.fill();
 poly(c,[[fx-u*.11,fy+u*.06],[fx,fy-u*.34*fl],[fx+u*.11,fy+u*.06]],'#ff9a3c');
 poly(c,[[fx-u*.06,fy+u*.05],[fx+u*.015,fy-u*.2*fl],[fx+u*.06,fy+u*.05]],'#ffe9a8');
 for(let i=0;i<3;i++){const p=((t*.7+seed+i/3)%1);ell(c,fx+Math.sin(seed*20+i*7+p*9)*u*.09,fy-p*u*.4,u*.018,u*.018,'rgba(255,190,90,'+(1-p)+')')}}
function drawPillar(c,px,py,u){const x0=px+u*.16,w=u*.68;
 rr(c,x0,py+u*.06,w,u*.16,u*.03,'#5a4652');rr(c,x0+u*.05,py+u*.2,w-u*.1,u*.6,u*.02,'#4a3a44');
 c.fillStyle='rgba(255,235,220,.13)';c.fillRect(x0+u*.1,py+u*.2,u*.09,u*.6);
 c.fillStyle='rgba(0,0,0,.3)';c.fillRect(x0+w-u*.18,py+u*.2,u*.08,u*.6);
 c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=Math.max(1,u*.02);
 for(let i=1;i<4;i++){c.beginPath();c.moveTo(x0+u*.05,py+u*(.2+i*.15));c.lineTo(x0+w-u*.05,py+u*(.2+i*.15));c.stroke()}
 rr(c,x0,py+u*.8,w,u*.15,u*.03,'#5a4652');ell(c,px+u/2,py+u*.13,u*.13,u*.05,'rgba(255,235,220,.2)')}
function drawBarrel(c,cx,gy,u){ell(c,cx,gy-u*.02,u*.2,u*.05,'rgba(0,0,0,.4)');
 rr(c,cx-u*.17,gy-u*.42,u*.34,u*.42,u*.07,'#6e4a2c');
 ell(c,cx,gy-u*.42,u*.17,u*.055,'#8a6228');
 c.fillStyle='rgba(0,0,0,.28)';c.fillRect(cx-u*.17,gy-u*.3,u*.34,u*.045);c.fillRect(cx-u*.17,gy-u*.13,u*.34,u*.045);
 c.fillStyle='rgba(255,230,200,.16)';c.fillRect(cx-u*.1,gy-u*.4,u*.06,u*.38)}
function drawItem(c,k,cx,cy,u,t,seed){const bobY=Math.sin(t*3+seed*7)*u*.03;
 ell(c,cx,cy+u*.3,u*.24,u*.07,'rgba(0,0,0,.4)');
 if(k==='c'){rr(c,cx-u*.3,cy-u*.16,u*.6,u*.44,u*.05,'#6e4423');
  c.fillStyle='#8a5a30';c.beginPath();c.ellipse(cx,cy-u*.16,u*.3,u*.17,0,Math.PI,TAU);c.fill();
  c.fillStyle='rgba(0,0,0,.25)';c.fillRect(cx-u*.3,cy-u*.05,u*.6,u*.05);
  rr(c,cx-u*.3,cy-u*.3,u*.09,u*.58,u*.02,'#8f96a4');rr(c,cx+u*.21,cy-u*.3,u*.09,u*.58,u*.02,'#8f96a4');
  rr(c,cx-u*.085,cy-u*.18,u*.17,u*.22,u*.03,'#f2c14e');ell(c,cx,cy-u*.08,u*.035,u*.045,'#6e4a10');
  const sp=.5+.5*Math.sin(t*4+seed*9);ell(c,cx+u*.24,cy-u*.34,u*.03*sp+u*.008,u*.03*sp+u*.008,'rgba(255,240,180,.95)')}
 else if(k==='g'){for(let i=0;i<7;i++){const a=hash(i,seed*10|0,41),b=hash(seed*10|0,i,42);
   ell(c,cx+(a-.5)*u*.52,cy+u*.2-b*u*.26,u*.14,u*.055,'#c9932e');ell(c,cx+(a-.5)*u*.52,cy+u*.175-b*u*.26,u*.115,u*.045,'#f2c14e')}
  const sp=.5+.5*Math.sin(t*5+seed*11);ell(c,cx+u*.14,cy-u*.02,u*.025*sp+u*.006,u*.025*sp+u*.006,'rgba(255,250,210,.95)')}
 else if(k==='p'){const y=cy+bobY;ell(c,cx,y+u*.1,u*.19,u*.21,'rgba(190,230,255,.35)');
  ell(c,cx,y+u*.14,u*.155,u*.16,'#e33b5e');ell(c,cx-u*.06,y+u*.02,u*.05,u*.09,'rgba(255,255,255,.55)');
  rr(c,cx-u*.055,y-u*.24,u*.11,u*.18,u*.02,'rgba(190,230,255,.5)');rr(c,cx-u*.07,y-u*.31,u*.14,u*.09,u*.02,'#a87c4f');
  ell(c,cx+u*.05,y+u*.18,u*.03,u*.03,'rgba(255,255,255,.7)')}
 else if(k==='w'){c.save();c.translate(cx,cy+bobY);c.rotate(.7);drawWeapon(c,'sword',0,u*.22,0,u,'#f2c14e',t);c.restore()}
 else if(k==='a'){poly(c,[[cx-u*.24,cy-u*.26],[cx+u*.24,cy-u*.26],[cx+u*.22,cy+u*.1],[cx,cy+u*.34],[cx-u*.22,cy+u*.1]],'#5d7186');
  poly(c,[[cx-u*.17,cy-u*.19],[cx+u*.17,cy-u*.19],[cx+u*.15,cy+u*.08],[cx,cy+u*.26],[cx-u*.15,cy+u*.08]],'#9fb2c4');
  ell(c,cx,cy-u*.02,u*.06,u*.08,'#f2c14e')}
 else if(k==='h'){c.save();c.translate(cx,cy+bobY);c.rotate(-.5);
  ell(c,-u*.05,-u*.08,u*.2,u*.16,'#b8552e');ell(c,-u*.12,-u*.14,u*.11,u*.08,'#d97a4a');
  limb(c,u*.08,u*.02,u*.26,u*.2,u*.07,'#f0e6d2');ell(c,u*.28,u*.16,u*.07,u*.07,'#f0e6d2');ell(c,u*.24,u*.26,u*.07,u*.07,'#f0e6d2');c.restore()}
 else if(k==='T'){rr(c,cx-u*.34,cy+u*.08,u*.68,u*.2,u*.03,'#171017');
  for(let i=0;i<4;i++){const sx=cx-u*.26+i*u*.17;poly(c,[[sx,cy+u*.12],[sx+u*.07,cy-u*.3],[sx+u*.14,cy+u*.12]],'#c8d2de');
   poly(c,[[sx+u*.07,cy-u*.3],[sx+u*.14,cy+u*.12],[sx+u*.07,cy+u*.12]],'#8f9aac')}}
}
function drawStairs(c,px,py,u,t){rr(c,px+u*.08,py+u*.04,u*.84,u*.92,u*.06,'#1c1218');
 const gr=c.createRadialGradient(px+u/2,py+u*.45,2,px+u/2,py+u*.45,u*.55);
 gr.addColorStop(0,'rgba(255,180,90,.5)');gr.addColorStop(1,'rgba(255,140,60,0)');c.fillStyle=gr;c.fillRect(px,py,u,u);
 for(let i=0;i<5;i++){const w=u*(.78-i*.11),y=py+u*(.16+i*.16);
  rr(c,px+(u-w)/2,y,w,u*.13,u*.02,shade('#6a5560',-i*9));
  c.fillStyle='rgba(255,235,220,.16)';c.fillRect(px+(u-w)/2,y,w,Math.max(1,u*.025))}
 c.strokeStyle='rgba(255,205,120,.85)';c.lineWidth=Math.max(1.5,u*.035);c.lineCap='round';
 const ay=py+u*(.3+.05*Math.sin(t*3));c.beginPath();c.moveTo(px+u*.38,ay);c.lineTo(px+u*.5,ay+u*.12);c.lineTo(px+u*.62,ay);c.stroke()}

/* ---------- entity visual state (inferred, logic untouched) ---------- */
function vstate(e){if(!e._v)e._v={x:e.x,y:e.y,phase:hash(e.x,e.y,51)*6,fx:1,faceX:0,faceY:1,seed:hash(e.x*3,e.y*7,52)*10,hp:e.hp};
 return e._v}
function stepVisual(e,dt){const v=vstate(e);
 if(e._face){v.faceX=e._face[0];v.faceY=e._face[1];if(e._face[0])v.fx=e._face[0];e._face=null}
 const dx=e.x-v.x,dy=e.y-v.y,d=Math.hypot(dx,dy);
 if(d>2.5){v.x=e.x;v.y=e.y} // floor change / teleport: snap
 else if(d>.001){const sp=Math.min(d,dt*7.5);v.x+=dx/d*sp;v.y+=dy/d*sp;v.phase+=sp*7.2;
  if(Math.abs(dx)>.02)v.fx=dx>0?1:-1;v.faceX=Math.sign(dx);v.faceY=Math.sign(dy);v.moving=true}
 else v.moving=false;
 if(e._atk!==undefined&&e._atk>=0){e._atk+=dt/.3;if(e._atk>=1.15)e._atk=-1}
 if(e._hurt>0)e._hurt=Math.max(0,e._hurt-dt*3.2);
 if(v.hp!==undefined&&e.hp<v.hp)e._hurt=1;v.hp=e.hp;
 return v}

/* ---------- main draw ---------- */
function draw(){if(!P||!ATLAS)return;const now=performance.now()/1000;
 const dt=lastT?Math.min(.05,now-lastT):.016;lastT=now;
 const pv=stepVisual(P,dt);
 g.setTransform(DPR,0,0,DPR,0,0);
 g.fillStyle='#070409';g.fillRect(0,0,W,H);vis();
 const shx=shake>0?R(-3,3):0,shy=shake>0?R(-3,3):0;shake=Math.max(0,shake-dt*1.6);
 const ox=W/2-TS/2-pv.x*TS+shx,oy=H/2-TS/2-pv.y*TS+shy;
 const torches=[];
 const x0=Math.max(0,Math.floor(pv.x-VX-1)),x1=Math.min(MW-1,Math.ceil(pv.x+VX+1));
 const y0=Math.max(0,Math.floor(pv.y-VY-1)),y1=Math.min(MH-1,Math.ceil(pv.y+VY+1));
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const e=explored[y][x];if(!e)continue;
  const t=M[y][x],vv=isV(x,y),px=ox+x*TS,py=oy+y*TS;
  if(t===0){const near=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]].some(([a,b])=>M[y+b]&&M[y+b][x+a]>0&&explored[y+b][x+a]);
   if(!near)continue;
   const front=M[y+1]&&M[y+1][x]>0;
   g.drawImage(front?ATLAS.wallFront:ATLAS.wall,px,py,TS,TS);
   const h=hash(x,y,61);
   if(front&&h>.015&&h<.14&&hash(x-1,y,61)>=.14&&vv)torches.push([px,py,x*7+y*13]);
   else if(h>.875&&(front||(M[y][x-1]>0&&M[y][x+1]>0)))drawPillar(g,px,py,TS);
   if(!vv){g.fillStyle='rgba(8,6,18,.58)';g.fillRect(px,py,TS,TS)}
  }else{
   g.drawImage(ATLAS.floor[(hash(x,y,62)*4)|0],px,py,TS,TS);
   const h=hash(x,y,63);
   if(h<.022){g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=Math.max(1,TS*.02);g.beginPath();
    g.moveTo(px+TS*.2,py+TS*.3);g.lineTo(px+TS*.45,py+TS*.5);g.lineTo(px+TS*.4,py+TS*.75);g.stroke()}
   else if(h<.085&&M[y-1]&&M[y-1][x]===0)drawBarrel(g,px+TS*.82,py+TS*.94,TS*.8);
   else if(h>.965){ell(g,px+TS*.5,py+TS*.62,TS*.16,TS*.06,'rgba(230,222,200,.5)');
    ell(g,px+TS*.38,py+TS*.6,TS*.05,TS*.05,'rgba(230,222,200,.6)');ell(g,px+TS*.62,py+TS*.6,TS*.05,TS*.05,'rgba(230,222,200,.6)')}
   if(t===2||t===3)drawStairs(g,px,py,TS,now);
   if(!vv){g.fillStyle='rgba(8,6,18,.58)';g.fillRect(px,py,TS,TS)}
  }}
 // items
 for(const i of its){if(i.k==='t')continue;if(!explored[i.y][i.x]||!isV(i.x,i.y))continue;
  const cx=ox+i.x*TS+TS/2,cy=oy+i.y*TS+TS/2;
  if(i.k==='M'||i.k==='m'){const fake={x:i.x,y:i.y,hp:1};const v=vstate(i._fake||(i._fake=fake));
   ell(g,cx,oy+i.y*TS+TS*.92,TS*.3,TS*.09,'rgba(0,0,0,.45)');
   drawFigure(g,'merchant',cx,oy+i.y*TS+TS*.95,TS,{phase:0,moving:false,atk:-1,fx:-1,faceX:-1,faceY:1,t:now,seed:4});
   ell(g,cx+TS*.34,oy+i.y*TS+TS*.78,TS*.16,TS*.2,'#8a6228');rr(g,cx+TS*.26,oy+i.y*TS+TS*.52,TS*.16,TS*.1,TS*.03,'#6e4a1e');
   const pu=.5+.5*Math.sin(now*3);g.font='700 '+(TS*.34)+'px sans-serif';g.textAlign='center';
   g.fillStyle='rgba(255,215,110,'+(.7+.3*pu)+')';g.fillText('💰',cx,oy+i.y*TS-TS*.28)}
  else drawItem(g,i.k,cx,cy,TS,now,hash(i.x,i.y,71)*10)}
 // entities sorted by visual y (painter)
 const drawList=[];
 for(const e of ens){if(!isV(e.x,e.y))continue;drawList.push({e,v:stepVisual(e,dt),hero:false})}
 drawList.push({e:P,v:pv,hero:true});
 drawList.sort((a,b)=>a.v.y-b.v.y);
 for(const d of drawList){const e=d.e,v=d.v;
  const cx=ox+v.x*TS+TS/2,gy=oy+v.y*TS+TS*.95;
  const kind=d.hero?['warrior','thief','mage'][sv.cls]:(e.t==='v'?'thiefE':e.t);
  const scale=e.boss?1.15:1;
  ell(g,cx,gy-TS*.02,TS*.3*scale,TS*.09*scale,'rgba(0,0,0,.5)');
  const atk=(e._atk!==undefined&&e._atk>=0)?Math.min(1,e._atk):-1;
  drawFigure(g,kind,cx,gy,TS,{phase:v.phase,moving:!!v.moving,atk,fx:v.fx,faceX:v.faceX,faceY:v.faceY,t:now,seed:v.seed});
  if(e._hurt>0){const gr=g.createRadialGradient(cx,gy-TS*.55,2,cx,gy-TS*.55,TS*.62);
   gr.addColorStop(0,'rgba(255,90,80,'+(.5*e._hurt)+')');gr.addColorStop(1,'rgba(255,60,50,0)');
   g.fillStyle=gr;g.beginPath();g.ellipse(cx,gy-TS*.55,TS*.5,TS*.62,0,0,TAU);g.fill()}
  if(atk>=0&&atk<1&&(d.hero||e.t==='s'||e.t==='v'||e.t==='k')){ // slash swoosh
   g.save();g.translate(cx,gy-TS*.62);g.scale(v.fx,1);
   g.strokeStyle='rgba(230,245,255,'+(.75*Math.sin(atk*Math.PI))+')';g.lineWidth=TS*.07;g.lineCap='round';
   g.beginPath();g.arc(0,0,TS*.62,-1.9+atk*2.6,-1.15+atk*2.6);g.stroke();g.restore()}
  if(!d.hero){const bw=TS*(e.boss?1.1:.7),bx=cx-bw/2,bh=e.t==='K'?2.1:e.boss?1.78:e.t==='r'?.82:e.t==='m'?.9:1.36,by=gy-TS*bh;
   rr(g,bx-1.5,by-1.5,bw+3,TS*.095+3,TS*.05,'rgba(0,0,0,.65)');
   rr(g,bx,by,bw,TS*.095,TS*.04,'#3d0f14');
   const frac=Math.max(0,e.hp/e.mhp);
   if(frac>0)rr(g,bx,by,bw*frac,TS*.095,TS*.04,frac>.5?'#e8453c':frac>.25?'#f08a3c':'#ffd23c');
   if(e.sl){g.font=(TS*.3)+'px sans-serif';g.textAlign='center';g.fillText('💤',cx+TS*.34,by-TS*.08)}}
 }
 for(const[px,py,seed]of torches)drawTorch(g,px,py,TS,now,seed);
 /* lighting: one radial darkness pass (player lantern) + torch glow.
    Cheaper than an offscreen punch-out on low-end GPUs, same mood. */
 const flick=1+Math.sin(now*9)*.02+Math.sin(now*23)*.012;
 const lg2=g.createRadialGradient(W/2+shx,H/2+shy,TS*1.6*flick,W/2+shx,H/2+shy,TS*6.4*flick);
 lg2.addColorStop(0,'rgba(5,3,12,0)');lg2.addColorStop(.55,'rgba(5,3,12,.28)');
 lg2.addColorStop(.85,'rgba(5,3,12,.62)');lg2.addColorStop(1,'rgba(3,2,8,.82)');
 g.fillStyle=lg2;g.fillRect(0,0,W,H);
 g.globalCompositeOperation='lighter';
 function glow(cx,cy,r,col){const gr=g.createRadialGradient(cx,cy,1,cx,cy,r);
  gr.addColorStop(0,col);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.beginPath();g.arc(cx,cy,r,0,TAU);g.fill()}
 for(const[px,py]of torches)glow(px+TS/2,py+TS*.34,TS*1.9,'rgba(255,140,50,.20)');
 glow(W/2+shx,H/2+shy,TS*2.6,'rgba(255,160,70,.07)');
 g.globalCompositeOperation='source-over';
 // minimap (cached; redrawn only when player tile/floor/enemy layout changes)
 {const mx=W-MW*2-8,my=8;
  const key=P.x+','+P.y+','+floor+','+ens.length+','+ens.reduce((a,e)=>a+e.x*37+e.y,0);
  if(draw._mmKey!==key){draw._mmKey=key;
   if(!draw._mm)draw._mm=cnv(MW*2+6,MH*2+6);
   const mc=draw._mm.getContext('2d');mc.clearRect(0,0,MW*2+6,MH*2+6);
   rr(mc,0,0,MW*2+6,MH*2+6,5,'rgba(0,0,0,.72)');
   mc.strokeStyle='rgba(255,200,140,.35)';mc.lineWidth=1;mc.strokeRect(0,0,MW*2+6,MH*2+6);
   for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){if(!explored[y][x]||M[y][x]===0)continue;
    mc.fillStyle=M[y][x]>=2?'#ffd23c':'#7a5c6a';mc.fillRect(3+x*2,3+y*2,2,2)}
   for(const e of ens){if(!isV(e.x,e.y))continue;mc.fillStyle=e.boss?'#ff3c5e':'#ff6a5e';mc.fillRect(3+e.x*2,3+e.y*2,2.4,2.4)}}
  g.drawImage(draw._mm,mx-3,my-3);
  const pu=1+.4*Math.sin(now*5);g.fillStyle='#5eff7a';g.beginPath();g.arc(mx+P.x*2+1,my+P.y*2+1,2.4*pu,0,TAU);g.fill()}
 // floating text
 g.textAlign='center';g.textBaseline='middle';
 for(const f of FT){g.globalAlpha=Math.max(0,Math.min(1,f.l));g.font='800 '+(TS*.46)+'px sans-serif';
  const fx2=ox+f.x*TS+TS/2,fy2=oy+f.y*TS+TS*.2-(1-f.l)*TS*.65;
  g.strokeStyle='rgba(0,0,0,.85)';g.lineWidth=3.5;g.strokeText(f.t,fx2,fy2);
  g.fillStyle=f.c;g.fillText(f.t,fx2,fy2)}
 g.globalAlpha=1;
}
function frame(){requestAnimationFrame(frame);
 if(!frame._ls){frame._ls=1;const m=document.getElementById('menu');
  for(const id of['lsbox','pwa-install-btn','pwa-install-help']){const b=document.getElementById(id);if(b&&m)m.appendChild(b)}}
 const nowMs=performance.now();if(frame._ms&&nowMs-frame._ms<32)return;frame._ms=nowMs;
 if(!P)return;
 if(!document.getElementById('menu').classList.contains('hide'))return;
 const now=performance.now()/1000,dt=frame._l?Math.min(.05,now-frame._l):.016;frame._l=now;
 if(FT.length){for(const f of FT)f.l-=dt*1.35;while(FT.length&&FT[0].l<=0)FT.shift()}
 draw()}
requestAnimationFrame(frame);
