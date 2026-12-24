import {plinth} from './room.js';
const canvas=document.querySelector('#jewel'),g=canvas.getContext('2d');
const pi=Math.PI,sin=Math.sin,cos=Math.cos,TAU=2*pi;
export function resizeJewel(w,h){
 const res=Math.min(devicePixelRatio,2,2500/Math.max(w,h));
 canvas.width=w*res;canvas.height=h*res;g.setTransform(res,0,0,res,0,0)
}
let map;
function path(points){
 g.beginPath();
 for(const [x,y] of points)g.lineTo(x,y);
 g.closePath()
}
function fill(points,c){path(points);g.fillStyle=c;g.fill()}
function gradient(x,y,u,v,cols){
 let b=g.createLinearGradient(x,y,u,v);
 cols.forEach((c,i)=>b.addColorStop(i/(cols.length-1),c));
 return b
}
function glow(x,y,w,h,c){
 g.save();g.translate(x,y);g.scale(w,h);
 let r=g.createRadialGradient(0,0,0,0,0,1);r.addColorStop(0,c);r.addColorStop(1,'#0000');
 g.fillStyle=r;g.fillRect(-1,-1,2,2);g.restore()
}
const brass=['#5b2707','#ffcf66','#f0a638','#873812','#602204','#b6661f','#ffe58c','#a9560a','#f7bd4c','#74350a','#ffe8a0','#8c470f'];
const stone=['#0a0c0c','#173033','#0a1515','#061317','#143238','#122425','#091416','#071414','#252c24','#0b1c21','#111a1b'];
const ring=(r,y)=>Array.from({length:64},(_,i)=>map(r*sin(i*pi/32),y,plinth-r*cos(i*pi/32)));
function layer(r,h,y,metal,top='#301b0c'){
 let hi=ring(r,y+h),lo=ring(r,y);
 const l=Math.min(...hi.map(k=>k[0])),b=Math.max(...hi.map(k=>k[0]));
 const col=gradient(l,0,b,0,metal?brass:stone);
 // Draw only the front contour between tangent points.
 let start=hi.findIndex(k=>k[0]===l),end=hi.findIndex(k=>k[0]===b);
 let front=[],bottom=[];
 for(let i=start;i<=end+(end<start?64:0);i++){front.push(hi[i%64]);bottom.unshift(lo[i%64])}
 fill([...front,...bottom],col);g.strokeStyle=col;g.lineWidth=.85;g.stroke();
 fill(hi,top);g.lineWidth=.85;g.strokeStyle=metal?'#ffde8c':'#72502a';g.stroke()
}
function pedestal(t){
 layer(.97,.09,0,false);layer(.96,.04,.09,true);layer(.88,.09,.13,false);layer(.84,.045,.22,true);
 layer(.73,.09,.265,false);layer(.65,.042,.355,true);layer(.53,.73,.397,false);
 for(let i=0;i<32;i++){
  const a=TAU*i/32,coords=[];
  for(const [ang,y] of [[a-.025,.39],[a+.025,.39],[a+.025,1.14],[a-.025,1.14]])coords.push(map(.531*sin(ang),y,plinth-.531*cos(ang)));
  const [x,y]=coords[0],[u,v]=coords[1];
  if(u>x)fill(coords,gradient(x,y,u,v,['#4a2d0b','#e6ac50','#8d4a19']))
 }
 layer(.59,.032,1.12,true);layer(.65,.064,1.152,false);layer(.72,.04,1.216,true);
 layer(.74,.081,1.256,false);layer(.76,.035,1.337,true,'#7c4914');
 layer(.71,.013,1.372,false,'#172728');layer(.56,.02,1.385,true,'#453017');
 layer(.53,.01,1.405,false,'#0b1519');
 let [x,y]=map(0,1.42,plinth),r=map(.47,1.42,plinth)[0]-x;
 glow(x,y,Math.abs(r)*1.3,Math.abs(r)*.33,'#cdffffae');
}
function beam(dir){
 const x=dir*2.7;
 const [a,b]=map(x,5.05,plinth+.08),[c,d]=map(0,1.39,plinth);
 const k=Math.hypot(a-c,b-d);
 g.save();g.translate(a,b);g.rotate(Math.atan2(d-b,c-a));g.scale(k,k);
 g.globalCompositeOperation='lighter';
 // Feather the shaft to suggest dust catching the two beams.
 for(let j=0;j<14;j++){
  const r=.039+j*.007;
  fill([[0,-.026],[0,.026],[1.06,r],[1.06,-r]],gradient(0,0,1.06,0,['#ffeec30e','#fdd59d05','#ffd69802','#ffecae04','#fff4de00']));
 }
 g.globalCompositeOperation='source-over';
 fill([[-.1,-.04],[-.1,.04],[-.02,.04],[.01,.035],[.01,-.035],[-.02,-.04]],gradient(0,-.04,0,.04,['#140906','#a77935','#2d1f0a','#050a09']));
 g.fillStyle='#ffcb6e';g.fillRect(-.013,-.04,.008,.08);g.beginPath();g.ellipse(.012,0,.014,.035,0,0,TAU);g.fillStyle='#fffbea';g.fill();
 glow(.01,0,.24,.2,'#ffb4388f');glow(.01,0,.103,.08,'#fff5b4ce');
 g.restore()
}
function star(x,y,r,angle){
 g.save();g.translate(x,y);g.rotate(angle);glow(0,0,r,r,'#b3edff8b');
 for(let i=0;i<4;i++){fill([[0,0],[-r*.088,0],[0,r],[r*.088,0]],'#fff');g.rotate(pi/2)}
 g.restore()
}
function gem(t){
 const rot=t*.38,cy=1.79+.026*sin(t*1.6), v=ring=>ring.map(p=>map(...p));
 const plane=(r,y,n,angle)=>Array.from({length:n},(_,i)=>{
  let a=rot+TAU*i/n+angle;
  return [r*cos(a),cy+y+.07*r*cos(a),plinth+r*sin(a)]
 });
 const top=plane(.262,.21,8,pi/8),starRing=plane(.38,.145,8,0),rim=plane(.47,.055,16,0),low=plane(.467,.028,16,0),tip=[0,cy-.296,plinth];
 const pieces=[];
 function facet(a,b,c,detail=true){
  if(detail){
   const mid=a.map((q,i)=>(q*2+3*b[i]+3*c[i])/8);
   facet(a,b,mid,false);facet(b,c,mid,false);facet(c,a,mid,false);return
  }
  const points=v([a,b,c]);
  const depth=points.reduce((s,p)=>s+p[2],0)/3;
  const n=pieces.length;
  const bright=.5+.5*cos(t*1.22+n*17.67+Math.sin(n*4.8)*4.4);
  const c1=['#c5ecff','#fff9ec','#5598d4','#174675','#f5ffff','#c8f4ff','#60d8fa','#f6f7ff','#736cbe','#2276a6','#5ca2c8'][n%11];
  const c2=['#9bd8f8','#fffaec','#a7e2ff','#ffffff','#fff','#73beeb'][n%6];
  pieces.push({points,depth,c1,c2,bright})
 }
 for(let i=0;i<8;i++){
  let a=top[i],b=top[(i+1)%8],p=starRing[i],q=starRing[(i+1)%8],r=rim[2*i],s=rim[2*i+1],u=rim[(2*i+2)%16];
  facet(a,b,[0,cy+.21,plinth]);facet(a,b,q,false);facet(p,a,q,false);
  facet(p,r,s,false);facet(p,s,q,false);facet(q,s,u,false);
 }
 for(let i=0;i<16;i++){
  const j=(i+1)%16;
  facet(rim[i],low[i],low[j],false);facet(rim[i],rim[j],low[j],false);facet(low[i],low[j],tip)
 }
 const [x,y]=map(0,cy,plinth),r=Math.hypot(...map(.47,cy,plinth).slice(0,2).map((q,i)=>q-[x,y][i]));
 glow(x,y,2*r,1.7*r,'#6adaff77');
 pieces.sort((a,b)=>b.depth-a.depth);
 for(const {points,c1,c2,bright} of pieces){
  const [[sx,sy],[tx,ty]]=points;
  fill(points,gradient(sx,sy,tx,ty,[c1,c2]));g.strokeStyle='#d5efffbb';g.lineWidth=.65;g.stroke();
  g.globalAlpha=bright**6*.92;g.fillStyle='white';g.fill();g.globalAlpha=1;
 }
 for(let i of [1,5,9,13]){
  const [u,v]=map(...rim[i]);star(u,v,r*(.05+.47*(.5+.5*Math.sin(t*2.2+i))**7)+1,t*.13)
 }
 for(let i=1;i<34;i++){
  const f=(t*.13+i*.377)%1;
  const [u,v]=map(Math.sin(i*28+t*.47)*.76,1.4+f*1.3,plinth+.7*cos(i*27));
  g.globalAlpha=Math.sin(f*pi)**2;g.fillStyle='#ffecac';g.beginPath();g.arc(u,v,Math.min(2.4,r*.012+.33),0,TAU);g.fill();g.globalAlpha=1
 }
}
export function drawJewel(camera,time){
 map=(x,y,z)=>camera.point(x,y<1.416?y*.79:y-.297,z);
 const {width:w,height:h}=camera;
 g.clearRect(0,0,w,h);
 if(map(0,1.8,plinth)[2]<.65)return;
 if(map(0,1.8,plinth)[0]<-w||map(0,1.8,plinth)[0]>2*w)return;
 for(let dir of [-1,1])if(map(dir*2.7,5.05,plinth+.08)[2]>.85)beam(dir);
 pedestal(time);gem(time)
}
