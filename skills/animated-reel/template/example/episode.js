// Times: S('e3') = line start, AFT('e3') = line end, wt('e3',5) = start of word 5 (counted from 0).
const HUMAN=[[0,'curious'],[S('e1'),'listen'],[S('h2')-.1,'deadpan'],[S('h3')-.1,'amazed'],[S('e3'),'listen'],[wt('e3',12),'gotit'],[S('h4')-.1,'happy'],[S('e4'),'listen'],[S('h5')-.1,'curious'],[S('e5'),'listen'],[S('h6')-.1,'confused'],[S('e6'),'listen'],[wt('e6',8),'gotit'],[S('h7')-.1,'think'],[S('e7'),'listen'],[S('h8')-.1,'sad']];
const FACE=[[0,'calm'],[S('e1')-.1,'kind'],[S('h2')+.4,'think'],[S('e2')-.05,'explain'],[wt('e2',4),'proud'],[S('h3')+.3,'smug'],[S('e3')-.05,'explain'],[wt('e3',12),'glad'],[wt('e3',14),'explain'],[wt('e3',17),'proud'],[S('e4')-.05,'glad'],[wt('e4',1),'explain'],[wt('e4',5),'proud'],[wt('e4',6),'explain'],[wt('e4',17),'glad'],[S('h5')+.2,'kind'],[S('e5')-.05,'proud'],[wt('e5',1),'explain'],[wt('e5',14),'glad'],[S('h6')+.4,'kind'],[S('e6')-.05,'explain'],[wt('e6',13),'smug'],[S('h7')+.6,'side'],[S('e7')-.05,'flat'],[S('h8')+.7,'shock'],[S('e8')-.05,'flat'],[wt('e8',5)+.3,'smug']];
const ARMS=[[wt('e2',4),'up'],[wt('e3',4),'up'],[wt('e3',8),'left'],[wt('e3',12),'right'],[wt('e3',17),'up'],[wt('e4',5),'offer'],[wt('e4',8),'high'],[wt('e4',10),'down'],[wt('e4',17),'open'],[wt('e5',3),'left'],[wt('e5',5),'right'],[wt('e5',14),'open'],[wt('e6',4),'left'],[wt('e6',9),'right'],[S('e7'),'rest'],[wt('e8',5),'shrug']];
const HOPS=[wt('e2',4),wt('e3',12),S('e4'),wt('e6',13)];
// Hand prop: [from, to, screen number]. The human holds it only in these times.
const PROP=[[0,S('h3')-.06,0],[S('h7')-.06,S('e7')-.06,0],[S('e7')-.06,99,1]];
const numbers=(x,a,b)=>{x.textAlign='center';x.textBaseline='middle';x.fillStyle='#1a2142';x.beginPath();x.roundRect(14,20,332,116,28);x.fill();x.font='700 58px OutfitV,sans-serif';x.fillStyle='#ffc24d';x.fillText(a,98,82);x.fillStyle='#8cc4ff';x.fillText(b,250,82)};
const pin=x=>{x.save();x.translate(180,400);x.scale(1.7,1.7);x.fillStyle='#ff4338';x.beginPath();x.moveTo(0,70);x.bezierCurveTo(-20,30,-52,10,-52,-22);x.arc(0,-22,52,Math.PI,0);x.bezierCurveTo(52,10,20,30,0,70);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(0,-22,20,0,7);x.fill();x.restore()};
const SCREENS=[
 x=>{x.fillStyle='#e9e3d2';x.fillRect(0,0,360,660);x.fillStyle='#bfe0a8';x.fillRect(0,170,120,140);x.fillRect(260,450,100,120);x.lineCap='round';x.strokeStyle='#fff';x.lineWidth=22;[[0,260,360,190],[0,490,360,420],[80,120,110,660],[280,120,300,660]].forEach(q=>{x.beginPath();x.moveTo(q[0],q[1]);x.lineTo(q[2],q[3]);x.stroke()});numbers(x,'40.7','-74.0');pin(x)},
 x=>{x.fillStyle='#4a90d9';x.fillRect(0,0,360,660);x.strokeStyle='rgba(255,255,255,.4)';x.lineWidth=8;for(let j=0;j<8;j++){x.beginPath();for(let q=0;q<=360;q+=10){const y=170+j*66+Math.sin(q*.05+j*1.6)*10;q?x.lineTo(q,y):x.moveTo(q,y)}x.stroke()}numbers(x,'0.0','0.0');pin(x)}];
// Extra white line icons, drawn around 0,0 in about 100x100. Use with ic('name',x,y,size).
const ICONS={};
// Little globe used by two cards
const GX=262,GY=534,GD=112,gp=(la,lo)=>{const r=Math.PI/180;return[GX+GD*Math.sin(lo*r)*Math.cos(la*r),GY-GD*Math.sin(la*r)]};
const par=(la,c,w)=>{st(c,w);g.beginPath();g.moveTo(...gp(la,-90));g.lineTo(...gp(la,90));g.stroke()};
const mer=(lo,c,w)=>{st(c,w);g.beginPath();for(let i=-90;i<=90;i+=6)g.lineTo(...gp(i,lo));g.stroke()};
const wire=()=>{[-60,-30,0,30,60].forEach(a=>{par(a,GR,4);mer(a,GR,4)});st(WH,8);g.beginPath();g.arc(GX,GY,GD,0,7);g.stroke()};
const num=v=>(Math.abs(v)<.05?0:v).toFixed(1);
// One card per buddy line that needs a picture. Card area: x 48-1032, y 396-672.
const CARD={
 e3(t,id){const d=fade(id,3,1),hit=pop(id,12);for(let j=0;j<4;j++)for(let i=0;i<15;i++)alpha(d*2.2-(i/15+j/4)*.6,()=>{g.fillStyle=i==4&&j==2&&hit>0?AM:'rgba(150,170,240,.13)';rr(93+i*60,427+j*42,54,36,8);g.fill()});pinM(360,533,hit*.95);
  const c=pop(id,17);if(c<=0)alpha(fade(id,9),()=>{lab('40.7',470,632,AM,42);lab('-74.0',620,632,LO,42)});else{tag('COORDINATES',330,632,c);lab('40.7',660,634,AM,44);lab('-74.0',820,634,LO,44)}},
 e4(t,id){const la=40.7+22*glide(id,8,.35)-100*glide(id,10)+37.3*glide(id,14),eq=said(id,17);wire();alpha(fade(id,17),()=>par(0,AM,9));par(la,AM,5);dot(...gp(la,-24));if(said(id,5))tag('LATITUDE',690,452,pop(id,5),AM,42);else lab('1ST NUMBER',690,452,WH,40);lab(num(la),690,548,AM,84);lab(eq?'EQUATOR = 0':'UP / DOWN',690,632,eq?AM:WH,34)},
 e5(t,id){const lo=-50-24*glide(id,3,.35)+130*glide(id,5)-56*glide(id,9),eq=said(id,12);wire();alpha(fade(id,12),()=>mer(0,LO,9));mer(lo,LO,5);dot(...gp(40,lo));tag('LONGITUDE',690,452,pop(id,0),LO,42);lab(num(lo),690,548,LO,84);lab(eq?'PRIME MERIDIAN = 0':'LEFT / RIGHT',690,632,eq?LO:WH,34)},
 e6(t,id){if(!said(id,4)){const q=glide(id,1,1.3),s=mix(200,44,q);st(GR,4);g.strokeRect(210,434,200,200);st(AM,9);g.strokeRect(310-s/2,534-s/2,s,s);dot(310,534);lab('40.'+'71274'.slice(0,1+Math.round(4*q)),700,534,WH,86)}
  else[['city',300,'40.7','CITY',4,8],['door',780,'40.71274','FRONT DOOR',9,13]].forEach(q=>{const o=pop(id,q[4]);ic(q[0],q[1],470,o,cl(o));alpha(o,()=>{lab(q[2],q[1],566,AM,50);lab(q[3],q[1],630,said(id,q[5])?AM:WH,34)})})},
 e7(t,id){for(let j=0;j<4;j++){st('rgba(77,155,255,'+(1-j*.22)+')',8);g.beginPath();for(let x=40;x<=1040;x+=12)g.lineTo(x,548+j*34+Math.sin(x*.021+t*(2.2-j*.3)+j*1.7)*9);g.stroke()}pinM(540,552+Math.sin(11.3+t*2.2)*9,1.45*pop(id,-1,.4));lab('0.0',300,462,AM,64);lab('0.0',780,462,LO,64)}};
