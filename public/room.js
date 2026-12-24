// Fixed architecture in metres. +Z points down the aisle.
export const W=8.7,H=5.8,L=15.6,plinth=L-1.6;
export const art=[
 ['piscine','Au bord de l’eau'],['miroir','Jeu de miroir'],['cafe','Au café'],
 ['couple','La vie en diamant'],['escalier','Le grand escalier'],['madone','La madone'],['soleil','Plein soleil']
];
export const hitZones=[];
const space=document.querySelector('#space');
const planes=[], bay=3.8;
export function artwork(i){return 'art/'+art[i][0]+'.webp'}
function sheet(w,h){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv.getContext('2d')
}
function panel(element,p,u,v){
 space.append(element);
 const w=element.width,h=element.height;
 planes.push({element,p,u:u.map(n=>n/w),v:v.map(n=>n/h),w,h});
}
// Map each surface directly from world coordinates to the eye's projection plane.
export function positionRoom({project,width,height}){
 for(const {element,p,u,v,w,h} of planes){
  const a=project(...u,true),b=project(...v,true),c=project(...p);
  const corners=[[0,0],[w,0],[0,h],[w,h]].map(([x,y])=>a.map((q,i)=>q*x+b[i]*y+c[i]));
  const hide=corners.every(t=>t[3]<.02)||corners.every(t=>t[0]<-1)||corners.every(t=>t[0]>width*t[3]+1)||corners.every(t=>t[1]<-1)||corners.every(t=>t[1]>height*t[3]+1);
  element.style.visibility=hide?'hidden':'visible';
  if(!hide)element.style.transform='matrix3d('+[...a,...b,0,0,1,0,...c].join(',')+')';
 }
}
function linear(g,x,y,w,h,colors){
 const grad=g.createLinearGradient(x,y,x+w,y+h);
 colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
 return grad
}
function haze(g,x,y,w,h,from,to='#0000'){
 g.save();g.translate(x,y);g.scale(w,h);
 const grad=g.createRadialGradient(0,0,0,0,0,1);
 grad.addColorStop(0,from);grad.addColorStop(1,to);
 g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore()
}
function grain(g,strength){
 const tile=sheet(256,256),data=tile.createImageData(256,256);
 let seed=123456;
 for(let i=0;i<data.data.length;i+=4){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  let c=seed>2147483648?255:0;
  data.data.set([c,c,c,(seed&255)*strength],i);
 }
 tile.putImageData(data,0,0);
 g.fillStyle=g.createPattern(tile.canvas,'repeat');g.fillRect(0,0,g.canvas.width,g.canvas.height)
}
function diamond(g,x,y,w,h,color,thickness=1){
 g.strokeStyle=color;g.lineWidth=thickness;g.beginPath();g.moveTo(x-w,y);g.lineTo(x,y-h);g.lineTo(x+w,y);g.lineTo(x,y+h);g.closePath();g.stroke()
}
function aisle(){
 const w=1536,h=3350,g=sheet(w,h);
 g.fillStyle='#141717';g.fillRect(0,0,w,h);
 // Diagonal marble mosaic and pools of light beneath the lamps.
 for(let j=-1;j<25;j++)for(let i=-1;i<13;i++){
  const x=i*139+73,y=j*139+38;
  g.fillStyle=linear(g,x-60,y-40,119,99,['#806654','#d2aa84','#91785f']);
  g.beginPath();g.moveTo(x-68,y);g.lineTo(x,y-68);g.lineTo(x+68,y);g.lineTo(x,y+68);g.closePath();g.fill();
 }
 for(const x of [0,w]){
  for(let i=0;i<6;i++)haze(g,x,32+i*bay*w/W,460,260,'#fff0b5b0');
 }
 g.fillStyle=linear(g,0,0,w,0,['#100d0ae8','#42270e32','#22160ca0','#170d0500','#22160ca0','#42270e32','#100d0ae8']);g.fillRect(0,0,w,h);
 const edge=465;
 g.shadowColor='#080305';g.shadowBlur=22;
 g.fillStyle=linear(g,edge,0,w-edge*2,0,['#39050e','#710b18','#8e101d','#8a1120','#8c111b','#6c0b19','#3b050c']);
 g.fillRect(edge,0,w-edge*2,h);g.shadowBlur=0;
 for(let i=1;i<h;i+=bay*w/W)haze(g,w/2,i+bay*w/(2*W),300,395,'#ff553338');
 for(const d of [1,-1]){
  g.save();if(d<0){g.translate(w,0);g.scale(-1,1)}
  g.fillStyle='#3b030c';g.fillRect(edge+17,0,39,h);
  for(const [x,b] of [[2,3],[12,2],[18,4],[51,4],[59,2]]){
   g.fillStyle=linear(g,edge+x,0,b,0,['#8d4819','#f8cb71','#9c541d']);g.fillRect(edge+x,0,b,h)
  }
  for(let i=0;i<h;i+=55){diamond(g,edge+36,i,13,28,'#d49142',2);diamond(g,edge+36,i,5,12,'#ffc269',2)}
  g.restore()
 }
 g.fillStyle=linear(g,0,0,0,320,['#090306ed','#15030350','#30030600']);g.fillRect(0,0,w,320);
 haze(g,w/2,(L-plinth)*w/W,258,263,'#ffc78055');haze(g,w/2,(L-plinth)*w/W,230,210,'#0c0305f5');
 grain(g,.095);return g.canvas;
}
function canopy(){
 const w=1280,h=2792,g=sheet(w,h);
 g.fillStyle=linear(g,0,0,w,0,['#130e08','#1d1b14','#0b1c20','#041518','#021216','#041518','#0b1c20','#1d1b14','#130e08']);g.fillRect(0,0,w,h);
 const span=bay*w/W;
 for(let i=0;i<5;i++){
  const cy=(i+.5)*span;
  haze(g,w/2,cy,530,248,'#63533177');
  for(const p of [32,43,59]){
   g.lineWidth=p===43?6:2;g.strokeStyle=p===43?'#78451a':'#d89f51';
   g.strokeRect(142+p,i*span+p,w-284-2*p,span-p*2)
  }
  diamond(g,w/2,cy,370,span/2-60,'#a16a2d',3);
  diamond(g,w/2,cy,350,span/2-70,'#895728',2);
  if(i===0)continue;
  for(let j=0;j<20;j++){
   g.save();g.translate(w/2,cy);g.rotate(j*Math.PI/10);
   g.fillStyle='#b98134';g.beginPath();g.moveTo(-14,-72);g.lineTo(0,j%2?-135:-181);g.lineTo(14,-72);g.fill();g.restore()
  }
  haze(g,w/2,cy,365,226,'#ffb73c70');
  for(const [r,color] of [[96,'#3c210b'],[91,'#ffc068'],[86,'#201004'],[80,'#ffd891'],[63,'#7c4017'],[59,'#fff2c4'],[29,'#996129'],[23,'#ffe697']]){
   g.fillStyle=color;g.beginPath();g.arc(w/2,cy,r,0,2*Math.PI);g.fill()
  }
  haze(g,w/2,cy,198,198,'#ffef9e88')
 }
 for(const d of [0,1]){
  g.save();if(d){g.translate(w,0);g.scale(-1,1)}
  for(const i of [25,100,123]){
   g.fillStyle='#883916';g.fillRect(i-6,0,15,h);
   g.shadowBlur=34;g.shadowColor='#ffad41';
   g.fillStyle=i===100?'#ffe9a8':'#d99133';g.fillRect(i,0,i===100?8:3,h);g.shadowBlur=0
  }
  for(let j=28;j<h;j+=48){g.fillStyle='#ffdf86';g.beginPath();g.arc(65,j,5,0,Math.PI*2);g.fill()}
  g.restore()
 }
 grain(g,.035);return g.canvas
}
function frame(i){
 const g=sheet(888,1168);
 const w=888,h=1168;
 g.fillStyle='#241203';g.fillRect(0,0,w,h);
 const gold=['#381508','#d18a32','#ffe2a1','#7b3b0a','#ffdf93','#ffb737','#834302','#f8b461','#501e04'];
 for(const [m,b] of [[2,14],[18,23],[42,7]]){
  for(let side=0;side<4;side++){
   const l=side%2?h:w;
   g.save();g.translate(side===1||side===2?w:0,side>1?h:0);g.rotate(side*Math.PI/2);
   g.beginPath();g.moveTo(m,m);g.lineTo(l-m,m);g.lineTo(l-m-b,m+b);g.lineTo(m+b,m+b);g.closePath();
   g.fillStyle=linear(g,0,m,0,b,side<2?gold:gold.slice().reverse());g.fill();
   g.fillStyle=linear(g,0,0,l,0,['#7f27056b','#ffc4732a','#fff2c29f','#ffca6019','#210a0090']);g.fill();g.restore();
  }
 }
 const img=new Image();img.alt=art[i][1];
 img.onload=()=>{
   g.drawImage(img,51,51,w-102,h-102);
   g.fillStyle=linear(g,0,51,0,h-102,['#fff7b623','#0000','#0000','#0001','#1107033b']);g.fillRect(51,51,w-102,h-102);
   g.strokeStyle='#381c07';g.lineWidth=5;g.strokeRect(49,49,w-98,h-98)
 };
 img.src=artwork(i);
 return g.canvas
}
function inlay(){
 const g=sheet(500,580);
 g.translate(250,290);
 const gold=linear(g,-245,-240,345,520,['#5a3b18','#e3a850','#fff5a8','#ad661d','#ffc867','#764621']);
 for(let i=0;i<36;i++){
  const a=i*Math.PI/18;g.save();g.rotate(a);
  const end=i%9===0?246:i%3===0?186:138;
  g.fillStyle=gold;g.beginPath();g.moveTo(-2,101);g.lineTo(0,end);g.lineTo(2,101);g.fill();
  g.beginPath();g.arc(0,end+10,i%3?2:4,0,Math.PI*2);g.fill();g.restore()
 }
 g.strokeStyle=gold;g.lineWidth=3;
 for(let r of [95,101]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke()}
 g.translate(-72,-61);g.scale(4.5,4.5);g.lineWidth=.85;
 g.stroke(new Path2D('M1 9 8 1h16l7 8-15 17ZM1 9h30M8 1l2 8 6 17 6-17 2-8M10 9l6-8 6 8'));
 return g.canvas
}
function plaque(title){
 const g=sheet(420,60);
 g.fillStyle=linear(g,0,0,420,21,['#834005','#ffe1a1','#dda24f','#ffc563','#7e4008']);g.fillRect(0,0,420,60);
 g.strokeStyle='#542604';g.lineWidth=2;g.strokeRect(5,5,410,50);
 g.textAlign='center';g.fillStyle='#221406';g.font='600 28px Georgia, serif';g.fillText(title.toUpperCase(),210,40);
 return g.canvas
}
function img(src,w,h){const el=new Image(w,h);el.src='art/'+src+'.webp';return el}
export function build(){
 const a=W/2;
 panel(aisle(),[-a-.02,0,L+.02],[W+.04,0,0],[0,0,-19.05]);
 panel(canopy(),[-a-.02,H,L+.02],[W+.04,0,0],[0,0,-19.05]);
 for(const s of [-1,1]){
  for(let j=0;j<5;j++){
   const z=L-bay*(j+.5),i=s<0?2-j:4+j;
   const wall=img('panneau',1040,1350);
   panel(wall,[s*a,H+.01,z+s*(bay+.018)/2],[0,0,-s*(bay+.018)],[0,-H-.02,0]);
   if(j>2){
    panel(inlay(),[s*(a-.01),4.3,z+s*1.17],[0,0,-s*2.34],[0,-2.8,0]);continue
   }
   const w=2.28,h=3.05,y=2.97,x=s*(a-.11);
   const p=frame(i);
   p.style.boxShadow='0 25px 48px 20px #000b, 0 0 3px 4px #522409';
   panel(p,[x,y+h/2,z+s*w/2],[0,0,-s*w],[0,-h,0]);
   panel(plaque(art[i][1]),[s*(a-.025),1.385,z+s*.404],[0,0,-s*.808],[0,-.116,0]);
   hitZones.push({i,x,z,y,w,h});
  }
 }
 panel(img('entree',1536,1024),[a,H,-3.39],[-W,0,0],[0,-H,0]);
 panel(img('fond',1536,1024),[-a,H,L],[W,0,0],[0,-H,0]);
 // The original full-resolution portrait sits inside the proscenium.
 panel(img('couple',1086,814),[-1.64,4.049,L-.008],[3.28,0,0],[0,-2.14,0]);
 hitZones.push({i:3,x:0,z:L-.008,y:2.98,w:3.58,h:2.48});
}
