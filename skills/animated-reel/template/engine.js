import * as T from './assets/three.module.min.js';
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,pr=(t,a,d)=>cl((t-a)/d),io=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,out=k=>1-Math.pow(1-k,3),back=k=>k<=0?0:k>=1?1:1+2.7*Math.pow(k-1,3)+1.7*Math.pow(k-1,2);
const L=Object.fromEntries(D.lines.map(l=>[l.id,l])),wt=(l,i)=>L[l].words[i][1],S=id=>L[id].start,V=(x,y,z)=>new T.Vector3(x,y,z);
const SHOW=D.show,ACC=SHOW=='accym',CLW=SHOW=='cloudwink',AFT=id=>L[id].end;
// a plain white cloud, w wide, drawn from 0,0 (its height is .82 w)
const cloud=(c,w)=>{const k=w/100;c.save();c.scale(k,k);c.fillStyle='#fff';[[24,58,22],[52,38,32],[78,56,22]].forEach(q=>{c.beginPath();c.arc(...q,0,7);c.fill()});c.beginPath();c.roundRect(4,50,92,30,15);c.fill();c.restore()};
const EP=(()=>{/*EPISODE*/
return{HUMAN,FACE,ARMS,HOPS,PROP,SCREENS,CARD,ICONS}})();
const holds=t=>EP.PROP.find(p=>t>=p[0]&&t<p[1]);
let seed=7;const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const hash=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)};
const r=new T.WebGLRenderer({canvas:document.getElementById('gl'),antialias:true,preserveDrawingBuffer:true});
r.setPixelRatio(1);r.setSize(1080,1920,false);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.toneMapping=T.NoToneMapping;
const sc=new T.Scene();sc.background=new T.Color('#070a18');
// ---- low-poly helper: shared vertices jitter together, every facet gets its own slight shade ----
function lp(g,col,{j=.04,v=.08,rough=.85,em=0,grad=null}={}){
  g=g.index?g.toNonIndexed():g;const p=g.attributes.position,c=new Float32Array(p.count*3),base=new T.Color(col),q=x=>Math.round(x*400)/400;
  for(let i=0;i<p.count;i++){const x=q(p.getX(i)),y=q(p.getY(i)),z=q(p.getZ(i));p.setXYZ(i,x+(hash(x,y,z)-.5)*j*2,y+(hash(y,z,x)-.5)*j*2,z+(hash(z,x,y)-.5)*j*2)}
  for(let i=0;i<p.count;i+=3){const s=1+(R()-.5)*2*v,k=grad?grad((p.getY(i)+p.getY(i+1)+p.getY(i+2))/3):base;for(let n=0;n<3;n++){c[(i+n)*3]=k.r*s;c[(i+n)*3+1]=k.g*s;c[(i+n)*3+2]=k.b*s}}
  g.setAttribute('color',new T.BufferAttribute(c,3));g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:rough,metalness:0}));if(em){m.material.emissive=new T.Color(col);m.material.emissiveIntensity=em}
  m.castShadow=m.receiveShadow=true;return m}
const at=(m,x,y,z,p=sc)=>{m.position.set(x,y,z);p.add(m);return m},box=(w,h,d,n=2)=>new T.BoxGeometry(w,h,d,n,n,n),basic=(g,c)=>new T.Mesh(g,new T.MeshBasicMaterial({color:c}));
// ---- room ----
at(lp(box(14,.35,4.6,8),'#8a5c3c',{j:.012,v:.12}),0,-.18,.1);at(lp(box(13.4,3.2,.25,5),'#33211d',{j:.02}),0,-2,1.9);
[-2.1,0,2.1].forEach(x=>{at(lp(box(1.8,1.05,.12,2),'#46302a',{j:.015}),x,-1.05,2.06);at(lp(new T.IcosahedronGeometry(.1,0),'#e0a84e',{j:.01}),x,-1.05,2.2)});
at(lp(box(20,24,.3,12),'#232a4e',{j:.05,v:.14}),0,3,-5.4);
const wx=-1.7,wy=3.75;at(basic(new T.PlaneGeometry(4.3,3.9),'#0b1a45'),wx,wy,-5.2);
[[0,2.05,4.7,.22],[0,-2.05,4.9,.28],[-2.25,0,.22,4.2],[2.25,0,.22,4.2],[0,0,.13,4.1],[0,.2,4.4,.13]].forEach(b=>at(lp(box(b[2],b[3],.3,2),'#383255',{j:.015}),wx+b[0],wy+b[1],-5.05));
for(let i=0;i<9;i++){const bw=.35+R()*.3,bh=.4+R()*.9;at(basic(box(bw,bh,.02,1),i%2?'#0a1740':'#0d1c4c'),wx-1.9+i*.475,wy-1.94+bh/2,-5.18+i*.001)}
for(let i=0;i<16;i++)at(basic(new T.PlaneGeometry(.07,.09),'#ffc766'),wx-1.95+R()*3.9,wy-1.75+R()*.7,-5.14);
at(basic(new T.CircleGeometry(.34,18),'#aebbe6'),wx+1.25,wy+1.2,-5.17);
const rain=[];for(let i=0;i<46;i++){const m=basic(new T.PlaneGeometry(.018,.3),'#8fb4ff');m.material.transparent=true;m.material.opacity=.55;m.rotation.z=-.12;at(m,0,0,-5.1);rain.push([m,R()*4,R(),1.4+R()])}
// framed map on the wall
const mc=document.createElement('canvas');mc.width=512;mc.height=640;if(ACC){const g=mc.getContext('2d');g.fillStyle='#1f5f86';g.fillRect(0,0,512,640);g.strokeStyle='rgba(255,255,255,.16)';g.lineWidth=2;for(let i=0;i<17;i++){g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32,640);g.stroke()}for(let i=0;i<21;i++){g.beginPath();g.moveTo(0,i*32);g.lineTo(512,i*32);g.stroke()}g.strokeStyle='#eaf6ff';g.lineWidth=9;g.lineJoin='round';g.strokeRect(166,210,180,200);[[166,250,60,250,60,90],[166,310,40,310],[166,370,90,370,90,560],[346,250,450,250,450,110],[346,310,470,310],[346,370,420,370,420,540]].forEach(q=>{g.beginPath();g.moveTo(q[0],q[1]);for(let i=2;i<q.length;i+=2)g.lineTo(q[i],q[i+1]);g.stroke();g.beginPath();g.arc(q[q.length-2],q[q.length-1],15,0,7);g.stroke()})}
else if(CLW){const g=mc.getContext('2d');g.fillStyle='#e2571f';g.fillRect(0,0,512,640);g.fillStyle='rgba(255,255,255,.1)';[[90,120,70],[430,90,46],[400,560,90],[70,520,50]].forEach(q=>{g.beginPath();g.arc(q[0],q[1],q[2],0,7);g.fill()});g.translate(66,180);cloud(g,380)}
else{const g=mc.getContext('2d');g.fillStyle='#e9d9b0';g.fillRect(0,0,512,640);g.strokeStyle='#5fa8c8';g.lineWidth=46;g.beginPath();g.moveTo(-10,480);g.bezierCurveTo(200,420,230,640,540,540);g.stroke();g.fillStyle='#8fbf7f';g.fillRect(60,70,130,150);g.strokeStyle='#b98a55';g.lineWidth=9;for(let i=0;i<6;i++){g.beginPath();g.moveTo(30+i*95,0);g.lineTo(10+i*102,640);g.stroke();g.beginPath();g.moveTo(0,40+i*110);g.lineTo(512,60+i*100);g.stroke()}g.strokeStyle='#e4552d';g.lineWidth=15;g.setLineDash([26,18]);g.beginPath();g.moveTo(110,540);g.lineTo(120,360);g.lineTo(320,350);g.lineTo(400,130);g.stroke()}
const mt=new T.CanvasTexture(mc);mt.colorSpace=T.SRGBColorSpace;at(lp(box(2.5,3.1,.16,2),'#3a3048',{j:.012}),2.95,4.3,-5.15);const mp=new T.Mesh(new T.PlaneGeometry(2.2,2.8),new T.MeshStandardMaterial({map:mt,color:'#7f84b4',roughness:.9}));at(mp,2.95,4.3,-5.05);
// shelf, books, plant, globe, rolled maps, mug, lantern
at(lp(box(3.2,.16,.9,3),'#3f3142',{j:.01}),3,1.75,-4.7);['#5a3f63','#8a7550','#2f6066','#3f4c86','#6b4a58','#47695a'].forEach((c,i)=>at(lp(box(.24,.8+(i%3)*.14,.6,1),c,{j:.01}),1.85+i*.29,2.25+(i%3)*.07,-4.65));
const plant=at(new T.Group(),4,1.85,-4.6);at(lp(new T.CylinderGeometry(.26,.2,.4,7),'#6b4a4a',{j:.01}),0,.2,0,plant);for(let i=0;i<8;i++){const l=lp(new T.ConeGeometry(.13,.85,4),'#3f8f5c',{j:.02});l.rotation.set(Math.cos(i*.8)*.6,0,Math.sin(i*.8)*.6);at(l,Math.sin(i*.8)*-.25,.75,Math.cos(i*.8)*.25,plant)}
let roomTick=()=>{};
if(ACC){roomTick=t=>{const b_=((t+1.1)%3.4)<.12?.12:1;bey.forEach((e,i)=>{e.scale.y=b_;e.position.x=(i?.2:-.2)+Math.sin(t*.9)*.07});bh_.rotation.z=Math.sin(t*1.1)*.03;};const bot=at(new T.Group(),2.42,0,-.2);bot.rotation.y=-.38;at(lp(box(.72,.3,.6,2),'#2b3350',{j:.01}),0,.15,0,bot);const bh_=at(new T.Group(),0,.78,0,bot);at(lp(box(1.12,.86,.66,2),'#39446b',{j:.012}),0,0,0,bh_);at(basic(box(.9,.62,.03,1),'#050a14'),0,0,.34,bh_);const bey=[-.2,.2].map(x=>at(basic(box(.15,.24,.02,1),'#6fe3ff'),x,.03,.365,bh_));at(lp(new T.CylinderGeometry(.02,.02,.3,5),'#8a93b5',{j:0}),.3,.56,0,bh_);at(basic(new T.SphereGeometry(.055,8,8),'#ff5a4a'),.3,.73,0,bh_);
{const bb=at(new T.Group(),2.0,.07,1.0);bb.rotation.y=.22;at(lp(box(1.5,.12,.72,2),'#d9d6cb',{j:.006}),0,0,0,bb);at(lp(box(.42,.07,.3,1),'#151a2c',{j:0}),-.3,.09,0,bb);at(lp(box(.5,.05,.42,1),'#0f7a63',{j:0}),.38,.085,0,bb);[['#ff5a4a',-.1,.18],['#ffc24a',0,0],['#4fa3ff',.1,-.18]].forEach(q=>{const c=lp(new T.TorusGeometry(.2,.022,5,12,Math.PI),q[0],{j:0});at(c,q[1],.09,q[2],bb)})}}
else if(CLW){const pic=(n)=>{const c=document.createElement('canvas');c.width=300;c.height=340;const x=c.getContext('2d'),s=[['#ffb46b','#ff7a5a','#6a4a86','#3d2f63'],['#8fd3ff','#d8f1ff','#4f9a6b','#2f6d58'],['#ffd98a','#ffeec4','#3f8fb5','#276a92']][n],q=x.createLinearGradient(0,0,0,220);q.addColorStop(0,s[0]);q.addColorStop(1,s[1]);x.fillStyle=q;x.fillRect(0,0,300,340);x.fillStyle='#fff6d8';x.beginPath();x.arc(205-n*50,95,34,0,7);x.fill();x.fillStyle=s[2];x.beginPath();x.moveTo(0,230);x.lineTo(90,120);x.lineTo(170,215);x.lineTo(235,150);x.lineTo(300,220);x.lineTo(300,340);x.lineTo(0,340);x.fill();x.fillStyle=s[3];x.beginPath();x.moveTo(0,275);x.quadraticCurveTo(150,215,300,285);x.lineTo(300,340);x.lineTo(0,340);x.fill();const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return new T.MeshStandardMaterial({map:t,color:'#c9c9d6',roughness:.7})};
const fr=at(new T.Group(),2.5,.86,-.35);fr.rotation.set(-.12,-.34,0);at(lp(box(1.4,1.62,.12,2),'#7a4a28',{j:.01}),0,0,0,fr);at(lp(box(1.2,1.42,.04,1),'#efe8d8',{j:0}),0,0,.06,fr);at(new T.Mesh(new T.PlaneGeometry(1.0,1.2),pic(0)),0,0,.09,fr);
[[1.95,.02,1.1,.3,1],[2.55,.035,.95,-.25,2]].forEach(b=>{const p=at(new T.Group(),b[0],b[1],b[2]);p.rotation.y=b[3];at(lp(box(.62,.03,.76,1),'#f1ecdf',{j:0}),0,0,0,p);const m=new T.Mesh(new T.PlaneGeometry(.52,.54),pic(b[4]));m.rotation.x=-Math.PI/2;at(m,0,.02,-.06,p)})}
else{const globe=at(new T.Group(),2.55,0,-.35);at(lp(new T.CylinderGeometry(.32,.42,.12,8),'#7a4a28',{j:.01}),0,.06,0,globe);const ball=lp(new T.IcosahedronGeometry(.56,3),'#3a86c8',{j:.012,v:.06});{const p=ball.geometry.attributes,c=p.color;for(let i=0;i<c.count;i+=3){const x=p.position.getX(i),y=p.position.getY(i),z=p.position.getZ(i);if(Math.sin(x*5+1)+Math.sin(y*6+z*4)+Math.cos(z*5)>.75)for(let n=0;n<3;n++)c.setXYZ(i+n,.2,.42,.18)}}at(ball,0,.92,0,globe);const ring=lp(new T.TorusGeometry(.66,.035,5,18,3.4),'#e0a84e',{j:0});ring.rotation.z=-1.9;at(ring,0,.92,0,globe);at(lp(new T.CylinderGeometry(.05,.05,.3,6),'#e0a84e',{j:0}),0,.22,0,globe);
[[2.0,.13,1.15,.35,'#b9ad93'],[2.15,.13,.8,.12,'#a99c82'],[2.08,.36,.98,.24,'#c6bba2']].forEach(b=>{const m=lp(new T.CylinderGeometry(.13,.13,1.5,8),b[4],{j:.008});m.rotation.set(0,b[3],Math.PI/2);at(m,b[0],b[1],b[2])});}
const mug=at(new T.Group(),.55,0,1.25);at(lp(new T.CylinderGeometry(.2,.17,.42,9),'#e8e2d2',{j:.008}),0,.21,0,mug);const hd=lp(new T.TorusGeometry(.12,.035,5,9),'#e8e2d2',{j:0});at(hd,.24,.22,0,mug);
const glow=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),q=g.createRadialGradient(64,64,2,64,64,64);q.addColorStop(0,'rgba(255,205,120,1)');q.addColorStop(.25,'rgba(255,160,70,.42)');q.addColorStop(1,'rgba(255,120,40,0)');g.fillStyle=q;g.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
const spr=(x,y,z,s,o,p=sc)=>{const m=new T.Sprite(new T.SpriteMaterial({map:glow,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:o}));m.scale.set(s,s,1);return at(m,x,y,z,p)};
// string lights across the top of the wide shot
{const gy=x=>8.42+.075*x*x,pts=[];for(let i=0;i<=24;i++){const x=-4.4+i*8.8/24;pts.push(new T.Vector3(x,gy(x),-.6))}
const w=lp(new T.TubeGeometry(new T.CatmullRomCurve3(pts),48,.022,4),'#4a3020',{j:0});w.castShadow=false;at(w,0,0,0,sc);
for(let i=0;i<9;i++){const x=-3.6+i*.9,b=lp(new T.IcosahedronGeometry(.14,1),'#ffc878',{j:.01,em:.8});b.scale.y=1.2;b.castShadow=false;at(b,x,gy(x)-.2,-.6,sc);spr(x,gy(x)-.2,-.5,1.1,.28,sc)}}
const lamps=[];[[-3.1,6.6,-3.6],[-.9,6.15,-3.4],[1.35,6.45,-3.6],[3.3,6.1,-3.4]].forEach((p,i)=>{const G=at(new T.Group(),p[0],p[1]+3,p[2]);at(lp(new T.CylinderGeometry(.015,.015,2.6,4),'#20242e',{j:0}),0,-1.4,0,G);const c='#ffb765';const s=lp(new T.IcosahedronGeometry(.27,1),c,{j:.02,em:.75});s.scale.y=1.15;s.castShadow=false;at(s,0,-3,0,G);spr(0,-3,.3,1.7,.42,G);lamps.push(G)});
// ---- human ----
const HZ=-2.75,H=at(new T.Group(),.95,0,HZ),skin='#b3917f',jac='#4a4aa6',jacD='#33337c';
const bp=[[.98,-.8],[1.0,-.2],[.98,.4],[.95,.9],[.92,1.3],[.82,1.62],[.62,1.86],[.4,2.02],[.27,2.1]].map(p=>new T.Vector2(...p));
const lathe=(k,a,l,n)=>{const g=new T.LatheGeometry(bp.map(p=>new T.Vector2(p.x*k,p.y)),n,a,l);g.scale(1.1,1,.72);return g};
H.add(lp(lathe(1,.24,Math.PI*2-.48,18),jac,{j:.028,v:.09}));const shm=lp(lathe(.965,-.34,.68,5),'#ddd8cc',{j:.008,v:.05});shm.material.side=T.DoubleSide;H.add(shm);
[-1,1].forEach(q=>{const pts=bp.slice(0,7).map(p=>V(Math.sin(q*.26)*p.x*1.12,p.y,Math.cos(.26)*p.x*.735));H.add(lp(new T.TubeGeometry(new T.CatmullRomCurve3(pts),14,.045,5),jacD,{j:.004}))});
const hood=lp(new T.SphereGeometry(.74,12,7),jacD,{j:.035});hood.scale.set(1.08,.56,.62);at(hood,0,1.98,-.36,H);const col=lp(new T.TorusGeometry(.5,.17,7,15,Math.PI*1.72),jac,{j:.022});col.rotation.set(Math.PI/2-.3,0,-Math.PI*1.36);at(col,0,1.99,.03,H);
at(lp(new T.CylinderGeometry(.27,.33,.6,9),skin,{j:.012}),0,2.12,0,H);
[-.17,.17].forEach(x=>{const c=lp(new T.CylinderGeometry(.018,.018,.5,5),'#e9e4d8',{j:0});c.rotation.x=-.12;at(c,x*1.5,1.42,.71,H)});
const head=at(new T.Group(),0,2.2,.05,H),HD=at(new T.Group(),0,.92,0,head);
const sk=lp(new T.IcosahedronGeometry(1,3),skin,{j:.022,v:.055});sk.scale.set(.98,.98,.92);HD.add(sk);[-1,1].forEach(s=>at(lp(new T.IcosahedronGeometry(.2,1),skin,{j:.02}),s*.98,-.08,0,HD));
const nose=lp(new T.IcosahedronGeometry(.12,0),'#a3806f',{j:.01});at(nose,0,-.1,.95,HD);
const cap=lp(new T.SphereGeometry(1.08,13,7,0,7,0,1.42),'#cfc7b8',{j:.035,v:.1});cap.rotation.x=-.16;at(cap,0,.22,-.05,HD);const rim=lp(new T.TorusGeometry(1.0,.15,6,16),'#b3a997',{j:.02});rim.rotation.x=Math.PI/2-.16;at(rim,0,.42,-.02,HD);at(lp(new T.IcosahedronGeometry(.23,1),'#efe8da',{j:.03}),0,1.3,-.2,HD);
for(let i=0;i<9;i++){const a=2.0+i*.29+(i>4?0:0);const m=lp(new T.IcosahedronGeometry(.24,0),'#3a2218',{j:.05});at(m,Math.cos(a+.4)*-.95,.02-(i%2)*.16,-Math.abs(Math.sin(a+.4))*.75-.12,HD)}
[-1,1].forEach(s=>at(lp(box(.12,.42,.2,1),'#3a2218',{j:.03}),s*.93,.05,.22,HD));
const dark='#1b1210',eye=(p,x,y,z,w,h)=>{const G=at(new T.Group(),x,y,z,p),b=basic(new T.SphereGeometry(1,16,12),dark);b.scale.set(w,h,.035);G.add(b);const s=basic(new T.SphereGeometry(1,10,8),'#fff');s.scale.set(w*.28,w*.28,.02);at(s,w*.35,h*.36,.035,G);return G};
const he=[-1,1].map(s=>eye(HD,s*.34,.03,.885,.085,.115)),hb=[-1,1].map(s=>{const m=basic(box(.27,.05,.05,1),'#2a1810');return at(m,s*.35,.28,.94,HD)});
[-1,1].forEach(s=>{const g=lp(new T.TorusGeometry(.225,.024,6,20),'#262233',{j:0});at(g,s*.34,.02,.955,HD);const a=lp(box(.42,.03,.03,1),'#262233',{j:0});a.rotation.y=s*1.0;at(a,s*.69,.04,.78,HD)});at(lp(box(.24,.03,.03,1),'#262233',{j:0}),0,.05,.985,HD);
const arc=(R_,w,len)=>new T.TorusGeometry(R_,w,6,14,len),mo={};
const mk=(n,o)=>{const G=at(new T.Group(),0,-.4,.86,HD);G.rotation.x=.28;G.add(o);mo[n]=G;return G};
mk('flat',basic(box(.26,.035,.03,1),dark));{const a=basic(arc(.19,.02,2.0),dark);a.rotation.z=Math.PI+.57;a.position.y=.12;mk('smile',a);const b=basic(arc(.19,.02,2.0),dark);b.rotation.z=.57;b.position.y=-.14;mk('frown',b)}
{const G=new T.Group(),b=basic(new T.SphereGeometry(1,16,10),'#4a1512');b.scale.set(.15,.1,.03);G.add(b);const u=basic(new T.SphereGeometry(1,12,8),'#d8695c');u.scale.set(.09,.04,.02);at(u,0,-.055,.02,G);mk('open',G)}
{const G=new T.Group();G.add(basic(box(.4,.19,.03,1),dark));for(let i=0;i<5;i++)for(let k=0;k<2;k++)at(basic(box(.064,.072,.03,1),'#f6f1e6'),(i-2)*.072,(k-.5)*.082,.01,G);mk('teeth',G)}
const sweat=basic(new T.SphereGeometry(.05,8,8),'#8fd0ff');sweat.scale.y=1.6;at(sweat,-.72,.1,.62,HD);
// two-bone arms, posed by elbow and hand points
const NR=11,NS=9;function sleeve(){const n=NR*NS*6,g=new T.BufferGeometry(),c=new Float32Array(n*3),J=new T.Color(jac),C=new T.Color(jacD);for(let i=0;i<n;i+=3){const ring=Math.floor(i/6/NS),b=(ring>=NR-2?C:J),k=1+(R()-.5)*.17;for(let m=0;m<3;m++){c[(i+m)*3]=b.r*k;c[(i+m)*3+1]=b.g*k;c[(i+m)*3+2]=b.b*k}}
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*3).fill(.577),3));g.setAttribute('color',new T.BufferAttribute(c,3));const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.88,side:T.DoubleSide}));m.castShadow=m.receiveShadow=true;m.frustumCulled=false;H.add(m);return m}
// one soft sleeve swept from shoulder through elbow to wrist
function sweep(m,a,e,h){const q=e.clone().multiplyScalar(2).addScaledVector(a,-.5).addScaledVector(h,-.5).lerp(e,.45),rings=[];let N=null;for(let i=0;i<=NR;i++){const u=i/NR,v=1-u,p=V(0,0,0).addScaledVector(a,v*v).addScaledVector(q,2*u*v).addScaledVector(h,u*u),d=q.clone().sub(a).multiplyScalar(v).addScaledVector(h.clone().sub(q),u).normalize();
  if(!N)N=V(0,0,1).cross(d).normalize();else N.addScaledVector(d,-N.dot(d)).normalize();const B=d.clone().cross(N),w=mix(.37,.215,Math.pow(u,.8))+(i>=NR-1?.03:0)+.018*Math.sin(i*2.6),ring=[];for(let k=0;k<NS;k++){const an=k/NS*6.28318+(i%2)*.35,j=w*(1+(hash(i,k,3)-.5)*.13);ring.push([p.x+(N.x*Math.cos(an)+B.x*Math.sin(an))*j,p.y+(N.y*Math.cos(an)+B.y*Math.sin(an))*j,p.z+(N.z*Math.cos(an)+B.z*Math.sin(an))*j])}rings.push(ring)}
  const P=m.geometry.attributes.position;let o=0;for(let i=0;i<NR;i++)for(let k=0;k<NS;k++){const k2=(k+1)%NS,A=rings[i][k],Bb=rings[i+1][k],C=rings[i+1][k2],Dd=rings[i][k2];[A,Bb,C,A,C,Dd].forEach(v=>P.setXYZ(o++,v[0],v[1],v[2]))}P.needsUpdate=true}
const arms=[-1,1].map(q=>{const G=at(new T.Group(),0,0,0,H);const pm_=lp(new T.IcosahedronGeometry(.2,2),skin,{j:.01,v:.04});pm_.scale.set(1.02,1.1,.62);at(pm_,0,.1,0,G);[[-.135,.24,.12],[-.045,.3,.03],[.05,.29,-.05],[.135,.22,-.15]].forEach(f=>{const m=lp(new T.CapsuleGeometry(.05,.15,3,7),skin,{j:.004,v:.04});m.rotation.z=f[2];at(m,f[0],f[1],.02,G)});const th=lp(new T.CapsuleGeometry(.052,.12,3,7),skin,{j:.004,v:.04});th.rotation.z=q*-.85;at(th,-q*-.2,.1,.05,G);return{s:q,m:sleeve(),h:G}});
// pose: [elbow, hand, hand roll] for left(-1) and right(+1)
const PO={phone:[[-1.2,.95,.75],[-1.02,1.62,1.62,.06],[1.15,.75,.35],[.7,.28,1.15,.9]],rest:[[-1.15,.75,.35],[-.75,.28,1.15,-.9],[1.15,.75,.35],[.7,.28,1.15,.9]],ask:[[-1.15,.95,.55],[-1.2,1.75,1.2,.35],[1.15,.75,.35],[.7,.28,1.15,.9]],cross:[[-1.08,.72,.72],[.38,.98,1.38,1.35],[1.05,.8,.5],[-.3,1.24,.86,-1.35]],stop:[[-1.2,1.0,.6],[-1.15,2.0,1.5,.05],[1.05,.75,.5],[.5,.35,1.1,.9]],both:[[-1.2,.95,.55],[-1.3,1.7,1.1,.5],[1.2,.95,.55],[1.3,1.7,1.1,-.5]],panic:[[-1.38,1.55,.75],[-.98,2.72,.88,-.25],[1.38,1.55,.75],[.98,2.72,.88,.25]],heart:[[-1.0,.85,.8],[-.12,1.3,1.12,.75],[1.0,.85,.8],[.16,1.12,1.22,-.75]],chin:[[-.8,1.0,1.0],[-.3,2.12,1.22,-.35],[1.05,.75,.6],[-.3,.75,1.05,-1.4]]};
// mood: pose, mouth, brow angle, brow height, head turn, head tilt, head droop
const MOOD={listen:['chin','flat',.08,.04,-.42,.05,0],think:['chin','flat',.05,.1,-.42,.12,0],gotit:['chin','smile',.1,.07,-.42,.05,0],curious:['ask','flat',.15,.1,-.36,.11,0],deadpan:['rest','flat',-.05,-.02,-.24,-.03,0],amazed:['both','smile',.3,.17,-.36,-.1,0],happy:['heart','smile',.15,.14,-.3,.13,0],confused:['both','flat',.42,.08,-.2,-.12,0],worried:['ask','frown',.5,.08,-.22,.06,0],panic:['panic','teeth',.55,.1,-.14,0,0],sad:['rest','frown',.55,.06,-.22,-.15,.1],proud:['cross','smile',-.06,.05,-.3,.05,0],stop:['stop','flat',-.26,-.03,-.28,.07,0]};
const HU=EP.HUMAN.slice().sort((a,b)=>a[0]-b[0]).map(([t,m,o])=>{if(!MOOD[m])throw Error('unknown human mood '+m);const q=MOOD[m];return{t,p:(o&&o.pose)||(holds(t+.12)?'phone':q[0]),q}}),trk=f=>HU.map(h=>[h.t,f(h)]);
const HP=trk(h=>h.p);EP.PROP.forEach(p=>{HP.push([Math.max(0,p[0]-.02),'phone'])});HP.sort((a,b)=>a[0]-b[0]);
const seq=(t,ks,d=.38)=>{let i=0;while(i<ks.length-1&&t>=ks[i+1][0])i++;return i?[ks[i-1][1],ks[i][1],back(pr(t,ks[i][0],d))]:[ks[0][1],ks[0][1],1]},key=(t,ks,d)=>{const q=seq(t,ks,d);return mix(q[0],q[1],q[2])};
const HM=trk(h=>h.q[1]);
const BR=trk(h=>h.q[2]),BY=trk(h=>h.q[3]);
const HY=trk(h=>h.q[4]),HT=trk(h=>h.q[5]),HX=trk(h=>h.q[6]);
const blinks=(a,k)=>{const o=[];let t=a,i=0;while(t<D.dur-.4){o.push(t);t+=2.1+1.5*hash(i++,k,1)}return o},HB=blinks(1.7,3),fear=t=>0;
// hand prop: a phone (360x660) on fyremaps, a circuit board with a screen (720x576, inner screen 70,68 580x326) on accym
const PHN=(()=>{const scr=f=>{const c=document.createElement('canvas');c.width=ACC?720:360;c.height=ACC?576:660;const x=c.getContext('2d');if(ACC){x.fillStyle='#0d7561';x.fillRect(0,0,720,576);x.strokeStyle='#2ba88b';x.lineWidth=7;for(let i=0;i<9;i++){x.beginPath();x.moveTo(60+i*75,576);x.lineTo(60+i*75,470);x.lineTo(110+i*62,430);x.stroke()}
  x.fillStyle='#f0c25a';for(let i=0;i<9;i++){x.beginPath();x.arc(60+i*75,532,19,0,7);x.fill()}x.fillStyle='#0d7561';for(let i=0;i<9;i++){x.beginPath();x.arc(60+i*75,532,8,0,7);x.fill()}
  x.fillStyle='#e9e6da';x.beginPath();x.roundRect(48,46,624,370,26);x.fill();x.fillStyle='#050a14';x.beginPath();x.roundRect(70,68,580,326,16);x.fill();}
  x.save();f(x);x.restore();const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;return tx};
  if(ACC){const G=new T.Group();G.add(lp(box(1.06,.86,.07,1),'#0a4c40',{j:0}));const m=new T.Mesh(new T.PlaneGeometry(1.02,.816),new T.MeshBasicMaterial({color:'#dcdcdc'}));at(m,0,0,.04,G);at(G,-.1,.42,.2,arms[0].h);G.rotation.set(.02,.12,.04);G.userData={m,set(){this.s=EP.SCREENS.map(scr)}};return G}
  const G=new T.Group(),b=lp(box(.72,1.26,.07,1),'#171c30',{j:0});G.add(b);const m=new T.Mesh(new T.PlaneGeometry(.64,1.174),new T.MeshBasicMaterial({color:'#d8d8d8'}));at(m,0,0,.04,G);at(G,.02,.5,.2,arms[0].h);G.rotation.set(.02,.12,.04);G.userData={m,set(){this.s=EP.SCREENS.map(scr)}};return G})();
function human(t){const hp_=holds(t);PHN.visible=!!hp_;{const U=PHN.userData;if(U.s&&hp_){const n=U.s[hp_[2]||0];if(U.m.material.map!==n){const f=!U.m.material.map;U.m.material.map=n;if(f)U.m.material.needsUpdate=true}}};const m=D.hum[Math.min(D.hum.length-1,Math.round(t*30))]||0,br=Math.sin(t*1.9);H.position.y=br*.018;H.rotation.z=Math.sin(t*.9)*.012;H.rotation.y=-.12+Math.sin(t*.7)*.03;
  HD.rotation.set(.05+Math.sin(t*1.3)*.02-m*.05,key(t,HY,.45),key(t,HT,.45));HD.position.y=.92+m*.02;const fr=0;H.position.x=.95+fr*Math.sin(t*47)*.012;HD.rotation.z+=fr*Math.sin(t*39)*.012;HD.rotation.x+=key(t,HX,.5);sweat.visible=false;sweat.position.y=.12-.3*((t*.55)%1);
  const q=seq(t,HP,.42),A=PO[q[0]],B=PO[q[1]],k=q[2];arms.forEach((a,n)=>{const g=(i,j)=>mix(A[i][j],B[i][j],k),arcY=.25*Math.sin(Math.PI*cl(k))*(q[0]!=q[1]),e=V(g(n*2,0),g(n*2,1),g(n*2,2)),h=V(g(n*2+1,0),g(n*2+1,1)+(m*.09+Math.sin(t*2.2+n)*.02),g(n*2+1,2)+arcY);sweep(a.m,V(a.s*.66,1.5,0),e,h);const dr=h.clone().sub(e).normalize();a.h.position.copy(h).addScaledVector(dr,.02);a.h.rotation.set(-.1,0,-g(n*2+1,3)*1)});
  const mood=seq(t,HM)[1],talk=m>.14;for(const n in mo)mo[n].visible=talk?n=='open':n==mood;mo.open.scale.set(.75+m*.2,.4+m*.8,1);
  const sq=1+.16*fear(t);let b=1;HB.forEach(x=>b=Math.min(b,Math.abs(t-x)<.08?Math.abs(t-x)/.08:1));he.forEach(e=>e.scale.y=Math.max(.1,b)*sq);const lx=PHN.visible?-.06:-.01;he.forEach((e,i)=>e.position.x=(i?1:-1)*.34+lx);
  const a=key(t,BR,.25),y=key(t,BY,.25);hb.forEach((e,i)=>{e.rotation.z=(i?-1:1)*a;e.position.y=.265+y*.75+m*.015})}
// ---- Ember, the buddy: a small flame with a compass badge ----
const E=at(new T.Group(),-1.2,0,.25),EB=at(new T.Group(),0,.2,0,E),ec=['#d9421a','#f06a1e','#ff9a2c','#ffd255'].map(c=>new T.Color(c));
const fg=h=>y=>{const k=cl(y/h)*3,i=Math.min(2,Math.floor(k));return ec[i].clone().lerp(ec[i+1],k-i)};
const prof=[[.02,0],[.38,.03],[.62,.24],[.7,.55],[.62,.88],[.44,1.18],[.25,1.46],[.1,1.7],[.005,1.92]].map(p=>new T.Vector2(...p));
const flame=lp(new T.LatheGeometry(prof,11),'#ff8a2c',{j:.03,v:.07,grad:fg(1.9)});flame.material.emissive=new T.Color('#c03a08');flame.material.emissiveIntensity=.38;EB.add(flame);
const tong=(x,y,z,s,rz)=>{const m=lp(new T.ConeGeometry(.27,.86,6,3),'#ffb23c',{j:.02,grad:y=>ec[2].clone().lerp(ec[3],cl(y+.5))});m.material.emissive=new T.Color('#c84a08');m.material.emissiveIntensity=.4;m.scale.setScalar(s);m.rotation.z=rz;return at(m,x,y,z,EB)},tg=[tong(-.36,1.14,.02,1,.16),tong(.37,1.06,0,.86,-.2)];
const fp0=flame.geometry.attributes.position.array.slice();
const bz=y=>{for(let i=1;i<prof.length;i++)if(y<=prof[i].y)return mix(prof[i-1].x,prof[i].x,(y-prof[i-1].y)/(prof[i].y-prof[i-1].y));return 0};
// belly badge on fyremaps: assets/logo.png as a small solid enamel pin (stacked cut-outs give it thickness), lit by the room and casting a shadow
const badge=at(new T.Group(),0,.405,.688,EB);badge.rotation.x=.25;badge.visible=!ACC;
const setBadge=()=>{const W=CLW?510:414,H=CLW?420:522,P=12,art=c=>{if(CLW){c.save();c.translate(P,P);cloud(c,W);c.restore()}else c.drawImage(logo,270,170,690,870,P,P,W,H)},mk=()=>{const c=document.createElement('canvas');c.width=W+P*2;c.height=H+P*2;return[c,c.getContext('2d')]},tex=c=>{const x=new T.CanvasTexture(c);x.colorSpace=T.SRGBColorSpace;x.anisotropy=8;return x},[m,a]=mk(),[b,y]=mk(),[f,x]=mk();
  art(a);a.globalCompositeOperation='source-in';a.fillStyle='#b9a994';a.fillRect(0,0,m.width,m.height);for(let i=0;i<24;i++)y.drawImage(m,Math.cos(i*Math.PI/12)*9,Math.sin(i*Math.PI/12)*9);x.drawImage(b,0,0);art(x);
  const h=.205,g=new T.PlaneGeometry(h*f.width/f.height,h),mat=(t,o)=>new T.MeshStandardMaterial({map:t,alphaTest:.5,side:T.DoubleSide,...o}),side=mat(tex(b),{roughness:.45,metalness:.25}),ft=tex(f),front=mat(ft,{roughness:.4,metalness:0,color:'#8f98b8',emissive:'#fff',emissiveMap:ft,emissiveIntensity:.42});
  for(let i=0;i<=9;i++){const q=at(new T.Mesh(g,i<9?side:front),0,0,i*.0042,badge);q.castShadow=q.receiveShadow=true}};
const ea=[-1,1].map(s=>{const G=at(new T.Group(),s*.6,.62,.1,EB);const a=lp(new T.CylinderGeometry(.09,.12,.42,6),'#f06a1e',{j:.012});a.rotation.z=Math.PI/2;a.position.x=s*.18;G.add(a);at(lp(new T.IcosahedronGeometry(.14,1),'#ffb23c',{j:.01}),s*.42,0,0,G);return G});
[-1,1].forEach(s=>at(lp(box(.26,.22,.36,1),'#b8380f',{j:.02}),s*.24,.1,.06,E));
const eg=spr(0,.95,-.75,4.6,.3,E),el=new T.PointLight('#ff8a3a',12,7,1.5);at(el,0,1.3,1.5,E);
const ARM={rest:[.35,.4],open:[-.5,-.5],up:[-1.05,-1.05],high:[-1.15,-1.15],down:[.5,.5],left:[-1,.1],right:[.1,-1],shrug:[-.25,-.25],offer:[.4,-.45],hold:[-.2,-.7]};
const AM_=EP.ARMS.slice();D.lines.forEach(l=>{if(!AM_.some(a=>Math.abs(a[0]-l.start)<.3))AM_.push([l.start,l.id[0]=='h'?'rest':'open'])});AM_.sort((a,b)=>a[0]-b[0]);AM_.forEach(a=>{if(!ARM[a[1]])throw Error('unknown arm move '+a[1])});if(AM_[0][0]>0)AM_.unshift([0,'rest']);const AL=AM_.map(a=>[a[0],ARM[a[1]][0]]),AR=AM_.map(a=>[a[0]+.04,ARM[a[1]][1]]);
const HOP=EP.HOPS.map(t=>[t,.34,.12]),ET=[[0,.5]].concat(D.lines.map(l=>[Math.max(.01,l.start-.05),l.id[0]=='h'?.5:EP.CARD[l.id]?.05:.1]));

function ember(t){const m=D.env[Math.min(D.env.length-1,Math.round(t*30))]||0;let y=0,q=.014*Math.sin(t*3.1);HOP.forEach(([a,d,h])=>{const k=pr(t,a,d);if(k>0&&k<1){y+=h*4*k*(1-k);q-=.07*Math.sin(Math.PI*k)}q+=.1*Math.sin(Math.PI*pr(t,a-.14,.14))+.1*Math.sin(Math.PI*pr(t,a+d,.18))});
  const sigh=.8*0;q+=.09*sigh;E.position.y=y;EB.scale.set(1+q,1-q,1+q);E.rotation.y=key(t,ET,.35)+Math.sin(t*1.1)*.03;EB.rotation.z=Math.sin(t*1.7)*.03;EB.rotation.x=sigh*.1;
  const p=flame.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=fp0[i*3],yy=fp0[i*3+1],z=fp0[i*3+2],h=Math.pow(Math.max(0,yy-.9),1.6);p.setXYZ(i,x+h*(.16+Math.sin(t*6+yy*2.4)*.09),yy+h*.05*Math.sin(t*9+1),z+h*Math.sin(t*4.3+yy*2)*.06)}p.needsUpdate=true;
  tg.forEach((g,i)=>{g.rotation.z=(i?-.2:.16)+Math.sin(t*5.7+i*2)*.12;g.scale.y=(i?.85:1)*(1+Math.sin(t*8+i*3)*.08)});
  let b=1;EBL.forEach(x=>b=Math.min(b,Math.abs(t-x)<.085?Math.abs(t-x)/.085:1));drawFace(t,m>.1?m:0,b);const fs=face_(t);{const q2=Math.sin(Math.PI*cl(fs[1]))*.045;if(t>.3){EB.scale.x*=1+q2;EB.scale.z*=1+q2;EB.scale.y*=1-q2}}EB.position.x=fs[0].z*Math.sin(t*46)*.008;[AL,AR].forEach((K,i)=>{ea[i].rotation.z=(i?-1:1)*(key(t,K,.3)-m*.08)});
  el.intensity=12+Math.sin(t*13)*.5+Math.sin(t*7.7)*.5;eg.material.opacity=.3+Math.sin(t*9)*.03}
const EBL=blinks(2.2,8);
// ===== Ember's face: drawn each frame and wrapped onto the flame, so every feature can bend =====
const FC=document.createElement('canvas');FC.width=1240;FC.height=1000;const fx=FC.getContext('2d'),FT_=new T.CanvasTexture(FC);FT_.colorSpace=T.SRGBColorSpace;FT_.anisotropy=8;
const FY0=.38,FY1=1.38,FA=.94;{const nu=28,nv=20,g=new T.PlaneGeometry(1,1,nu,nv),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)*2,y=mix(FY0,FY1,p.getY(i)+.5),h=Math.pow(Math.max(0,y-.9),1.6),q=bz(y)+.035;p.setXYZ(i,Math.sin(u*FA)*q+h*.16,y,Math.cos(u*FA)*q)}g.computeVertexNormals();
const m=new T.Mesh(g,new T.MeshStandardMaterial({map:FT_,transparent:true,depthWrite:false,roughness:.75,emissive:'#fff',emissiveMap:FT_,emissiveIntensity:.3}));m.renderOrder=5;EB.add(m)}
// o eye open, l lower lid, a brow angle (+ worried, - angry), b brow height, r right brow extra, p pupil, x/y gaze, c smile, w mouth width, m mouth open, s smirk, k teeth, g grit, u blush, d sweat, v happy arcs, z twitch
const F0={o:.86,l:0,a:0,b:0,r:0,p:1,x:0,y:0,c:.45,w:1,m:0,s:0,k:0,g:0,u:.35,d:0,v:0,z:0};
const X={calm:{},kind:{o:.9,l:.12,a:.14,b:.1,c:.9,w:1.1,u:.7},flat:{o:.52,a:-.02,b:-.14,c:-.02,w:.8,u:.1},
think:{o:.84,a:.05,b:.1,r:.75,x:.6,y:-.8,c:-.12,w:.68,s:.35,p:.95},explain:{o:1,b:.22,a:.06,c:.55,w:1.05,p:1.05},
glad:{o:1.04,l:.2,b:.35,a:.12,c:1,w:1.25,m:.45,k:1,u:.8,p:1.12},proud:{v:1,b:.3,a:.1,c:1.05,w:1.25,m:.35,k:1,u:.9},
smug:{o:.52,l:.18,a:-.14,b:-.06,r:.85,x:.45,c:.5,w:.9,s:.85,u:.3},shock:{o:1.22,b:.6,a:.22,p:.5,c:-.1,w:.5,m:.75,u:0},
side:{o:.6,a:-.1,b:-.08,r:.25,x:.95,c:-.25,w:.7,u:.1},hurt:{o:.95,l:.08,a:.62,b:.25,p:1.25,c:-.8,w:.75,u:.4},
strain:{o:1.02,l:.2,a:.12,b:.05,p:.58,c:.55,w:1.2,m:.42,g:1,u:.55,d:.8,z:.6},crack:{o:1.16,l:.26,a:-.16,b:.02,r:.3,p:.42,c:.62,w:1.32,m:.5,g:1,u:.8,d:1,z:1}};
const EX=EP.FACE.slice().sort((a,b)=>a[0]-b[0]);EX.forEach(e=>{if(!X[e[1]])throw Error('unknown buddy face '+e[1])});if(EX[0][0]>0)EX.unshift([0,'calm']);
const face_=t=>{let i=0;while(i<EX.length-1&&t>=EX[i+1][0])i++;const B={...F0,...X[EX[i][1]]};if(!i)return[B,1,EX[0][0]];const A={...F0,...X[EX[i-1][1]]},q=pr(t,EX[i][0],.26),k=back(q),o={};for(const n in F0)o[n]=mix(A[n],B[n],'gdkuvz'.includes(n)?cl(q*1.4):k);return[o,q,EX[i][0]]};
function drawFace(t,talk,blink){const[f]=face_(t),g=fx,ink='#240703';g.clearRect(0,0,1240,1000);g.save();g.translate(620,0);g.lineCap=g.lineJoin='round';const tw=f.z*(Math.sin(t*41)>.55?1:0);
  [-1,1].forEach(q=>{if(f.u>0){const e=g.createRadialGradient(q*395,585,5,q*395,585,88);e.addColorStop(0,`rgba(255,62,62,${.62*f.u})`);e.addColorStop(1,'rgba(255,62,62,0)');g.fillStyle=e;g.fillRect(q*395-95,490,190,190)}
    const cx=q*205,cy=452,rx=122,ry=142,op=Math.max(0,f.o-(q>0?tw*.3:0))*blink,happy=f.v>.5;
    if(happy){g.strokeStyle=ink;g.lineWidth=27;g.beginPath();g.moveTo(cx-98,cy+34);g.quadraticCurveTo(cx,cy-118,cx+98,cy+34);g.stroke()}
    else if(op<.1){g.strokeStyle=ink;g.lineWidth=23;g.beginPath();g.moveTo(cx-104,cy+16);g.quadraticCurveTo(cx,cy+62,cx+104,cy+16);g.stroke()}
    else{const big=Math.max(1,.94+(f.o-1)*.55),RX=rx*big,RY=ry*big;g.save();g.beginPath();g.ellipse(cx,cy,RX,RY,0,0,7);g.save();g.clip();g.fillStyle='#fffdf6';g.fillRect(cx-170,cy-190,340,380);
      const ix=cx+cl(f.x+Math.sin(t*1.7)*.03,-1,1)*52-q*10,iy=cy+f.y*56+12,ir=72*f.p;g.fillStyle='#7a2f10';g.beginPath();g.ellipse(ix,iy,ir,ir*1.12,0,0,7);g.fill();g.fillStyle='#1d0a06';g.beginPath();g.ellipse(ix,iy,ir*.74,ir*.84,0,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(ix+ir*.34,iy-ir*.42,Math.max(13,ir*.3),0,7);g.fill();g.globalAlpha=.8;g.beginPath();g.arc(ix-ir*.36,iy+ir*.42,ir*.14,0,7);g.fill();g.globalAlpha=1;
      g.fillStyle='rgba(90,30,10,.16)';g.fillRect(cx-170,cy-RY,340,44);
      const top=cy-RY+(1-cl(op,0,1))*RY*1.72,tl=-q*f.a*70;if(op<.985){g.beginPath();g.moveTo(cx-190,cy-230);g.lineTo(cx+190,cy-230);g.lineTo(cx+190,top-tl);g.quadraticCurveTo(cx,top-34,cx-190,top+tl);g.closePath();g.fillStyle='#ee7a1c';g.fill();g.strokeStyle=ink;g.lineWidth=17;g.beginPath();g.moveTo(cx+190,top-tl);g.quadraticCurveTo(cx,top-34,cx-190,top+tl);g.stroke()}
      if(f.l>.02){const lo=cy+RY-f.l*RY*1.15-tw*24;g.fillStyle='#f58a26';g.beginPath();g.moveTo(cx-190,cy+230);g.lineTo(cx+190,cy+230);g.lineTo(cx+190,lo+42);g.quadraticCurveTo(cx,lo-38,cx-190,lo+42);g.closePath();g.fill();g.strokeStyle='rgba(120,42,10,.75)';g.lineWidth=9;g.stroke()}
      g.restore();g.beginPath();g.ellipse(cx,cy,RX,RY,0,0,7);g.strokeStyle=ink;g.lineWidth=11;g.stroke();g.restore()}
    // brows: thick, tapered, bend with the mood
    const by=258-f.b*88-(q>0?f.r*78:0)-talk*10+(f.o>1?-(f.o-1)*90:0)+(1-cl(f.o,.4,1))*34,an=q*f.a*1.05;g.save();g.translate(cx+q*4,by);g.rotate(an);g.fillStyle='#2e0a04';g.beginPath();g.moveTo(-112,10);g.quadraticCurveTo(0,-66-f.b*20,112,10);g.quadraticCurveTo(118,36,98,36);g.quadraticCurveTo(0,2,-98,36);g.quadraticCurveTo(-118,36,-112,10);g.fill();g.restore()});
  // mouth: corners, lips, teeth and tongue
  const jit=f.z*Math.sin(t*37)*4,W=118*f.w*(1-talk*.1),my=712+jit,op=cl(f.m*(f.g?1:.8)+talk*(f.g>.5?.18:.72),0,1.15),co=-f.c*52,sL=-f.s*4,sR=-f.s*46,mid=f.c*34,h=op*122;g.strokeStyle=ink;
  const up=()=>{g.moveTo(-W,my+co+sL);g.quadraticCurveTo(f.s*18,my+mid-(op>.05?op*12:0),W,my+co+sR)};
  if(op<.06){g.lineWidth=19;g.beginPath();up();g.stroke()}
  else{const lip=()=>{g.beginPath();up();g.bezierCurveTo(W*.86,my+mid+h*1.02,-W*.86,my+mid+h*1.02,-W,my+co+sL);g.closePath()};lip();g.save();g.clip();g.fillStyle='#4d0f0b';g.fillRect(-300,my-150,600,420);
    if(f.g>.5){g.fillStyle='#fffaf0';g.fillRect(-300,my-150,600,420);g.strokeStyle='rgba(74,20,8,.6)';g.lineWidth=7;for(let i=-4;i<5;i++){g.beginPath();g.moveTo(i*36,my-120);g.lineTo(i*36,my+200);g.stroke()}g.beginPath();g.moveTo(-W,my+co+h*.32);g.quadraticCurveTo(0,my+mid+h*.62,W,my+co+h*.32);g.stroke()}
    else{g.fillStyle='#f0685e';g.beginPath();g.ellipse(0,my+mid+h*.86,W*.56,h*.34,0,0,7);g.fill();if(f.k>.3){g.fillStyle='#fffaf0';g.beginPath();g.moveTo(-W,my+co-40);g.lineTo(W,my+co-40);g.lineTo(W*.9,my+co+14);g.quadraticCurveTo(0,my+mid+34,-W*.9,my+co+14);g.closePath();g.fill()}}
    g.restore();lip();g.strokeStyle=ink;g.lineWidth=14;g.stroke()}
  if(f.c>.35){g.lineWidth=11;[-1,1].forEach(q=>{const yy=my+co+(q>0?sR:sL);g.beginPath();g.moveTo(q*W-13,yy-13);g.quadraticCurveTo(q*(W+9),yy-3,q*(W+12),yy+14);g.stroke()})}
  if(f.d>0){const s=(t*.62)%1,x=-392,y=255+s*230;g.globalAlpha=f.d*Math.min(1,4*s)*(1-s*s);g.fillStyle='#9adcff';g.beginPath();g.moveTo(x,y-50);g.bezierCurveTo(x+38,y,x+30,y+38,x,y+38);g.bezierCurveTo(x-30,y+38,x-38,y,x,y-50);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x-9,y+12,7,0,7);g.fill();g.globalAlpha=1}
  g.restore();FT_.needsUpdate=true}
// ---- light ----
sc.add(new T.HemisphereLight('#5468c8','#241a3c',.5));const kl=new T.SpotLight('#ffc48c',140,30,.36,1,1.7);kl.position.set(-4.6,7.4,5.6);kl.target.position.set(.15,1.35,-1.3);kl.castShadow=true;kl.shadow.mapSize.set(2048,2048);kl.shadow.bias=-.0006;kl.shadow.normalBias=.03;kl.shadow.radius=6;kl.shadow.camera.near=3;kl.shadow.camera.far=22;sc.add(kl,kl.target);
const rl=new T.DirectionalLight('#6a92ff',2.5);rl.position.set(5,5,-4.2);sc.add(rl);const wl=new T.PointLight('#ff9a4a',7,9,1.6);at(wl,.6,5.6,-2.9);
// ---- shots ----
const LAST=D.lines[D.lines.length-1].id,SH=D.lines.filter(l=>typeof EP.CARD[l.id]!='string').map((l,i)=>[l.id[0]=='h'?'H':EP.CARD[l.id]?'W':'E',i?S(l.id)-.06:0,l.id]);
const CAM={H:{p:[.3,3.0,9.2],l:[.62,2.72,-2],f:34},E:{p:[-1.45,1.45,7.9],l:[-.86,1.4,.2],f:29},W:{p:[.1,3.6,12.8],l:[.1,3.72,-1],f:47}};
const cam=new T.PerspectiveCamera(32,1080/1920,1,40);
function shot(t){let i=0;while(i<SH.length-1&&t>=SH[i+1][1])i++;const n=SH[i][0],a=SH[i][1],b=i<SH.length-1?SH[i+1][1]:D.dur,k=(t-a)/(b-a),c=CAM[n],d=t-a;cam.fov=c.f*(1-(SH[i][2]==LAST?.2:.05)*k)*(1+.02*(1-out(cl(d/.25))));cam.position.set(c.p[0]+Math.sin(t*.6)*.05,c.p[1]+Math.sin(t*.5)*.03,c.p[2]);cam.lookAt(...c.l);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  const f={H:V(.9,3.1,-1.9),E:V(-1.2,.9,.85),W:V(0,1.6,-.5)}[n];return{n,id:SH[i][2],f:-f.applyMatrix4(cam.matrixWorldInverse).z,ap:{H:92,E:96,W:26}[n]}}
// ---- depth of field, tone map, vignette, grain ----
const rt=new T.WebGLRenderTarget(1080,1920,{type:T.HalfFloatType,samples:4});rt.depthTexture=new T.DepthTexture(1080,1920,T.UnsignedIntType);
const pm=new T.ShaderMaterial({uniforms:{c:{value:rt.texture},d:{value:rt.depthTexture},F:{value:9},A:{value:60},t:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 u;uniform sampler2D c,d;uniform float F,A,t;const vec2 px=vec2(1./1080.,1./1920.);
float Z(vec2 p){float z=texture2D(d,p).x*2.-1.;return 2.*1.*40./(41.-z*39.);}
float C(float z){float x=abs(1./F-1./z)*F*A;return clamp(x-1.2,0.,34.);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){float z0=Z(u),c0=C(z0);vec3 s=texture2D(c,u).rgb;float w=1.;float a=0.,r=1.2;
for(int i=0;i<110;i++){a+=2.39996323;r+=5.4/r;if(r>34.)break;vec2 p=u+vec2(cos(a),sin(a))*px*r;vec3 q=min(texture2D(c,p).rgb,vec3(6.));float z=Z(p),k=C(z);if(z>z0)k=min(k,c0*2.);float m=smoothstep(r-1.5,r+1.5,k);s+=mix(s/w,q,m);w+=1.;}
vec3 o=s/w;o=aces(o*1.02);o=pow(o,vec3(1./2.2));vec2 v=u-.5;o*=1.-dot(v,v)*.85;o+=(fract(sin(dot(gl_FragCoord.xy+floor(t*30.)*7.,vec2(12.9898,78.233)))*43758.5453)-.5)*.018;gl_FragColor=vec4(o,1.);}`,depthTest:false});
const ps=new T.Scene(),pc=new T.OrthographicCamera(-1,1,1,-1,0,1);const pq=new T.Mesh(new T.PlaneGeometry(2,2),pm);pq.frustumCulled=false;ps.add(pq);
// ---- 2D overlay: word pills and explainer panel ----
const g=document.getElementById('ui').getContext('2d'),logo=document.getElementById('logo'),FT=(w,s)=>`${w} ${s}px OutfitV`,AM='#ffb84d';

const pages=[];D.lines.forEach(l=>{let i=0;l.pages.forEach(n=>{pages.push({w:l.words.slice(i,i+n),a:l.words[i][1]-.06,l});i+=n});if(i!=l.words.length)console.error('caption page mismatch',l.id)});pages.forEach((p,i)=>{const n=pages[i+1];p.b=Math.min(n?n.a:1e9,p.l==(n&&n.l)?1e9:p.l.end+(p.l.id==LAST?.12:.35),n&&n.l!=p.l?Math.max(p.l.end,S(n.l.id)-.06):1e9)});pages[0].a=-1;
const rr=(x,y,w,h,q)=>{g.beginPath();g.roundRect(x,y,w,h,q)};
function pill(t){const p=pages.find(p=>t>=p.a&&t<p.b);if(!p)return;const k=p.a<0?1:back(pr(t,p.a,.16));g.font=FT(700,64);const sp=17,ws=p.w.map(q=>g.measureText(q[0]).width),tw=ws.reduce((a,b)=>a+b+sp,-sp);g.save();g.translate(540,318);const z=mix(.92,1,k);g.scale(z,z);g.globalAlpha=cl(k*1.5);g.fillStyle='rgba(12,16,44,.8)';rr(-tw/2-34,-56,tw+68,112,26);g.fill();g.strokeStyle='rgba(150,175,255,.24)';g.lineWidth=2;g.stroke();g.textBaseline='middle';g.textAlign='left';let x=-tw/2;p.w.forEach((q,i)=>{const nx=p.w[i+1];const on=t>=q[1]-.04&&t<(nx?nx[1]-.04:q[2]+.15);g.fillStyle=on?AM:'#fbf6ea';g.fillText(q[0],x,4);x+=ws[i]+sp});g.restore()}
const lab=(s,x,y,c='#fbf6ea',z=26)=>{g.font=FT(700,z);g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;g.letterSpacing='2px';g.fillText(s,x,y);g.letterSpacing='0px'};
const popIn=(k,x,y,f)=>{if(k<=0)return;g.save();g.translate(x,y);g.scale(k,k);f();g.restore()};
const st=(c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round'};
const CX=48,CY=396,CW=984,CH=276,IX=[186,530,868],IY=502,LY=548,TY=618,BL='#4d9bff',RD='#ff5a5f',GN='#4fdc93',WH='#fbf6ea';
const ln=(c,...ps)=>{st(c,9);ps.forEach(p=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.stroke()})};
const ICO={
 mouth:c=>{st(c,9);g.beginPath();g.moveTo(-54,-6);g.bezierCurveTo(-34,-40,-14,-40,0,-28);g.bezierCurveTo(14,-40,34,-40,54,-6);g.bezierCurveTo(34,40,-34,40,-54,-6);g.closePath();g.stroke();g.beginPath();g.moveTo(-48,-5);g.quadraticCurveTo(0,16,48,-5);g.stroke()},
 ear:c=>{st(c,9);g.beginPath();g.moveTo(-14,44);g.bezierCurveTo(12,46,8,22,20,10);g.bezierCurveTo(44,-14,30,-50,0,-50);g.bezierCurveTo(-28,-50,-38,-28,-30,-6);g.stroke();g.beginPath();g.moveTo(-13,-10);g.bezierCurveTo(-16,-32,14,-34,12,-14);g.bezierCurveTo(10,0,-6,0,-4,16);g.stroke()},
 chip:c=>{st(c,9);rr(-34,-38,68,68,12);g.stroke();[-20,0,20].forEach(q=>ln(c,[[q-0,-38],[q,-52]],[[q,30],[q,44]],[[-34,q-4],[-48,q-4]],[[34,q-4],[48,q-4]]))},
 sat:c=>{g.save();g.rotate(-.42);ln(c,[[-18,-18],[18,-18],[18,18],[-18,18],[-18,-18]],[[-18,0],[-30,0]],[[18,0],[30,0]],[[-62,-15],[-30,-15],[-30,15],[-62,15],[-62,-15]],[[62,-15],[30,-15],[30,15],[62,15],[62,-15]],[[0,18],[0,32]]);g.restore()},
 phone:c=>{st(c,9);rr(-27,-48,54,90,13);g.stroke();ln(c,[[-6,27],[6,27]]);g.fillStyle=BL;g.beginPath();g.arc(0,-8,9,0,7);g.fill()},
 tower:c=>{ln(c,[[-34,42],[-34,-50],[34,-50],[34,42]],[[-48,42],[48,42]]);[-13,13].forEach(x=>[-27,-3,21].forEach(y=>ln(c,[[x,y],[x,y+2]])))},
 sun:c=>{st(c,9);g.beginPath();g.arc(0,-4,20,0,7);g.stroke();for(let i=0;i<8;i++){const a=i*Math.PI/4;ln(c,[[Math.cos(a)*34,-4+Math.sin(a)*34],[Math.cos(a)*46,-4+Math.sin(a)*46]])}},
 car:c=>{ln(c,[[-58,22],[-58,-4],[-34,-10],[-18,-36],[22,-36],[42,-10],[60,-3],[60,22]],[[-20,22],[20,22]],[[-34,-10],[42,-10]]);st(c,9);[-38,39].forEach(x=>{g.beginPath();g.arc(x,24,13,0,7);g.stroke()})},
 turn:c=>{st(c,9);g.beginPath();g.moveTo(-26,40);g.lineTo(-26,-2);g.quadraticCurveTo(-26,-22,-6,-22);g.lineTo(38,-22);g.stroke();ln(c,[[18,-44],[40,-22],[18,0]])},
 magnet:c=>{st(c,9);g.beginPath();g.moveTo(-44,-44);g.lineTo(-44,2);g.arc(0,2,44,Math.PI,0,true);g.lineTo(44,-44);g.lineTo(17,-44);g.lineTo(17,2);g.arc(0,2,17,0,Math.PI);g.lineTo(-17,-44);g.closePath();g.stroke();ln(c,[[-44,-22],[-17,-22]],[[17,-22],[44,-22]])},
 pizza:c=>{st(c,9);g.beginPath();g.moveTo(0,46);g.lineTo(-42,-26);g.quadraticCurveTo(0,-56,42,-26);g.closePath();g.stroke();g.beginPath();g.moveTo(-34,-12);g.quadraticCurveTo(0,-34,34,-12);g.stroke();g.fillStyle=RD;[[-9,-3],[11,2],[1,19]].forEach(q=>{g.beginPath();g.arc(q[0],q[1],6.5,0,7);g.fill()})},
 cafe:c=>{ln(c,[[-36,-16],[-36,18],[-22,36],[14,36],[26,18],[26,-16],[-36,-16]],[[-20,-34],[-16,-46]],[[2,-34],[6,-46]]);st(c,9);g.beginPath();g.arc(28,2,15,-1.5,1.5);g.stroke()},
 park:c=>{st(c,9);g.beginPath();g.arc(0,-16,31,0,7);g.stroke();ln(c,[[0,42],[0,-8]],[[0,8],[13,-5]],[[-22,42],[22,42]])},
 find:c=>{st(c,10);g.beginPath();g.arc(-7,-9,30,0,7);g.stroke();ln(c,[[16,14],[40,38]])},
 globe:c=>{st(c,8);g.beginPath();g.arc(0,-3,45,0,7);g.stroke();g.beginPath();g.ellipse(0,-3,19,45,0,0,7);g.stroke();ln(c,[[-45,-3],[45,-3]])},
 you:c=>{st(c,9);g.beginPath();g.arc(0,-24,19,0,7);g.stroke();g.beginPath();g.moveTo(-32,40);g.quadraticCurveTo(-32,6,0,6);g.quadraticCurveTo(32,6,32,40);g.stroke()},
 city:c=>{ln(c,[[-48,42],[48,42]],[[-40,42],[-40,-6],[-14,-6],[-14,42]],[[-14,-6],[-14,-46],[14,-46],[14,42]],[[14,8],[40,8],[40,42]]);ln(c,[[0,-28],[0,-26]],[[0,-8],[0,-6]],[[0,12],[0,14]],[[-27,12],[-27,14]],[[27,25],[27,26]])},
 door:c=>{ln(c,[[-40,44],[40,44]],[[-27,44],[-27,-44],[27,-44],[27,44]]);g.fillStyle=AM;g.beginPath();g.arc(13,4,6,0,7);g.fill()}};Object.assign(ICO,EP.ICONS);
function item(n,x,k,label,col,o=1){if(k<=0)return;g.save();g.globalAlpha*=cl(k)*o;g.translate(x,IY);g.save();g.scale(mix(.8,1,k),mix(.8,1,k));ICO[n](WH);g.restore();lab(label,0,TY-IY,col,34);g.restore()}
const link=(a,b,c,w)=>{st(c,w);g.beginPath();g.moveTo(a,LY+26);g.lineTo(b,LY+26);g.stroke()};
const ic=(n,x,y,z,o=1,rot=0)=>{if(o<=0||z<=0)return;g.save();g.globalAlpha*=o;g.translate(x,y);g.rotate(rot);g.scale(z,z);ICO[n](WH);g.restore()};
const LO='#6fb4ff',GR='rgba(190,200,245,.22)';
const tag=(tx,x,y,k,c=AM,z=38)=>{if(k<=0)return;g.save();g.translate(x,y);g.scale(k,k);g.font=FT(700,z);const w=g.measureText(tx).width+72;g.fillStyle=c;rr(-w/2,-z*.72,w,z*1.44,17);g.fill();lab(tx,0,2,'#0b0e30',z);g.restore()};
const pinM=(x,y,z)=>{if(z<=0)return;g.save();g.translate(x,y);g.scale(z,z);g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=14;g.fillStyle='#ff4338';g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-8,-18,-27,-27,-27,-46);g.arc(0,-46,27,Math.PI,0);g.bezierCurveTo(27,-27,8,-18,0,0);g.fill();g.shadowBlur=0;g.fillStyle='#fff';g.beginPath();g.arc(0,-46,10,0,7);g.fill();g.restore()};
const dot=(x,y,c='#ff4338')=>{g.save();g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=14;g.fillStyle=c;g.beginPath();g.arc(x,y,17,0,7);g.fill();st('#fff',6);g.stroke();g.restore()};
const cross=(x,y,k,z=1)=>{if(k<=0)return;g.save();g.translate(x,y);g.scale(k*z,k*z);st(RD,15);g.beginPath();g.moveTo(-42,-42);g.lineTo(42,42);g.moveTo(42,-42);g.lineTo(-42,42);g.stroke();g.restore()};
const tick=(x,y,k)=>{if(k<=0)return;g.save();g.translate(x,y);g.scale(k,k);g.fillStyle=GN;g.beginPath();g.arc(0,0,25,0,7);g.fill();st('#0b0e30',7);g.beginPath();g.moveTo(-10,1);g.lineTo(-3,9);g.lineTo(11,-8);g.stroke();g.restore()};
const pop=(id,i,d=.3)=>back(pr(t_,(i<0?S(id):wt(id,i))-.08,d)),fade=(id,i,d=.3)=>pr(t_,(i<0?S(id):wt(id,i))-.05,d),glide=(id,i,d=.55)=>io(pr(t_,(i<0?S(id):wt(id,i))-.08,d)),said=(id,i)=>t_>=wt(id,i)-.05;let t_=0;
const alpha=(a,f)=>{if(a<=0)return;g.save();g.globalAlpha*=cl(a);f();g.restore()};
function panel(t,sh){if(sh.n!='W')return;t_=t;const id=sh.id,k=out(pr(t,S(id)-.02,.3));g.save();g.globalAlpha=k;g.translate(0,(1-k)*18);g.fillStyle='rgba(11,14,48,.84)';rr(CX,CY,CW,CH,46);g.fill();st('rgba(160,175,235,.3)',2.5);g.stroke();g.save();rr(CX+3,CY+3,CW-6,CH-6,43);g.clip();EP.CARD[id](t,id,g);g.restore();g.restore()}
function ui(t,sh){g.clearRect(0,0,1080,1920);const q=1-pr(t,3.0,.4);if(q>0){g.globalAlpha=q;g.shadowColor='rgba(0,0,0,.7)';g.shadowBlur=14;lab((ACC?'HARDWARE':CLW?'CLOUD':'MAPS')+', EXPLAINED  •  EP '+D.ep,540,220,'#f3ead8',31);g.shadowBlur=0;g.globalAlpha=1}panel(t,sh);pill(t);
  const e=back(pr(t,L[LAST].end+.9,.35));if(e>0){g.save();g.translate(540,318);g.scale(e,e);g.fillStyle='rgba(12,16,44,.86)';rr(-300,-66,600,132,32);g.fill();g.strokeStyle='rgba(150,175,255,.3)';g.lineWidth=2;g.stroke();if(CLW){g.save();g.translate(-272,-40);cloud(g,98);g.restore()}else if(!ACC)g.drawImage(logo,270,170,690,870,-272,-49,78,98);g.font=FT(700,64);g.textAlign=ACC?'center':'left';g.textBaseline='middle';g.fillStyle='#fbf6ea';g.fillText(ACC?'@accym.pov':CLW?'cloudwink.pro':'fyremaps.com',ACC?0:CLW?-158:-172,3);g.restore()}}
function draw(t){t=Math.min(t,D.dur-.001);roomTick(t);human(t);ember(t);const s=shot(t);rain.forEach(([m,x,p,v])=>{m.position.x=wx-2.05+x*1.02;m.position.y=wy+1.85-((t*v*1.6+p*3.8)%3.8)});lamps.forEach(l=>l.visible=s.n!='W');lamps.forEach((l,i)=>l.rotation.z=Math.sin(t*.8+i*1.4)*.025);
  r.setRenderTarget(rt);r.render(sc,cam);r.setRenderTarget(null);pm.uniforms.F.value=s.f;pm.uniforms.A.value=s.ap;pm.uniforms.t.value=t;r.render(ps,pc);ui(t,s)}
const stt={t:0};window.__hf=window.__hf||{};window.__hf.buildReady=window.__hf.buildReady||{};window.__hf.buildReady.scene=Promise.all([document.fonts.load('700 64px OutfitV'),logo.decode()]).then(()=>{PHN.userData.set();setBadge();draw(stt.t)});
const tl=gsap.timeline({paused:true});tl.to(stt,{t:D.dur,duration:D.dur,ease:'none',onUpdate:()=>draw(stt.t)});window.__timelines=window.__timelines||{};window.__timelines.main=tl;draw(0);
