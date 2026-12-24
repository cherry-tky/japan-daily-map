import {art,artwork,positionRoom,build,hitZones,W,H,L,plinth} from './room.js';
import {resizeJewel,drawJewel} from './jewel.js';
const $=s=>document.querySelector(s),stage=$('#stage'),modal=$('#modal');
const clamp=(x,l,h)=>Math.max(l,Math.min(x,h)),lerp=(x,y,n)=>x+(y-x)*n;
const sin=Math.sin,cos=Math.cos,PI=Math.PI;
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
let width,height,F,camera,dirty=true,last=0,painted=-1,view=0;
const origin={x:0,z:0,turn:0,tilt:.053}, eye=2.19, pose={...origin},target={...origin};
let hoverX=0,hoverY=0,pointer=null,joy=null,travel=null,anim=0;
const keys=new Set();
function resize(){
 width=innerWidth;height=innerHeight;
 F=clamp(.533*width,.54*height,.96*height);
 if(width<height)F=Math.min(width*.74,height*.54);
 resizeJewel(width,height);dirty=true
}
function lens(){
 const cy=cos(pose.turn),sy=sin(pose.turn),cp=cos(pose.tilt),sp=sin(pose.tilt);
 function project(x,y,z,vector=false){
  if(!vector){x-=pose.x;y-=eye;z-=pose.z}
  const rx=x*cy-z*sy,rz=x*sy+z*cy,d=rz*cp+y*sp;
  return [width*.5*d+F*rx,height*.5*d-F*(y*cp-rz*sp),0,d]
 }
 function point(x,y,z){
  const [u,v,,d]=project(x,y,z);return [u/Math.max(.05,d),v/Math.max(.05,d),d]
 }
 function ray(x,y){
  let a=(x-width*.5)/F,b=(height*.5-y)/F,c=cp-b*sp;
  return [a*cy+c*sy,b*cp+sp,c*cy-a*sy]
 }
 return {project,point,ray,width,height}
}
function action(){
 $('#instructions').style.opacity=0
}
function stop(){
 keys.clear();pointer=null;joy=null;travel=null;$('#pad div').style.transform='none';stage.style.cursor='grab'
}
function anchor(){
 target.turn=pose.turn;target.tilt=pose.tilt;hoverX=hoverY=0;travel=null
}
function constrain(){
 target.x=clamp(target.x,-W/2+.92,W/2-.92);
 target.z=clamp(target.z,-.6,plinth-1.6);
 
 target.tilt=clamp(target.tilt,-.53,.61)
}
function glide(to){
 stop();action();anchor();
 to={...to,turn:pose.turn+Math.atan2(sin(to.turn-pose.turn),cos(to.turn-pose.turn))};
 const dist=Math.hypot(to.x-pose.x,to.z-pose.z);
 travel={start:performance.now(),from:{...pose},to,duration:still?1:clamp(470+149*dist,550,2380)}
}
function diamond(){
 // Set the first stop from the field of view, including the projector rig.
 const distance=Math.max(2.85,5.75*F/width-1.6,6.35*F/height-.72);
 const near=Math.abs(plinth-pose.z-distance)<.38&&Math.abs(pose.x)<.4&&cos(pose.turn)>.95;
 if(near)glide({x:0,z:plinth-1.85,turn:0,tilt:-.36});
 else glide({x:0,z:plinth-distance,turn:0,tilt:width<height?.012:.035});
}
function walk(x,z){
 target.x+=cos(target.turn)*x+sin(target.turn)*z;
 target.z+=cos(target.turn)*z-sin(target.turn)*x;
}
function select(x,y){
 const [dx,dy,dz]=camera.ray(x,y);
 const hits=[];
 for(const a of hitZones){
  const distance=a.i===3?(a.z-pose.z)/dz:(a.x-pose.x)/dx;
  if(distance<=0||!isFinite(distance))continue;
  const side=a.i===3?pose.x+dx*distance-a.x:pose.z+dz*distance-a.z;
  if(Math.abs(side)<a.w*.53&&Math.abs(eye+distance*dy-a.y)<a.h*.56)hits.push({distance,type:'art',id:a.i});
 }
 if(dz>.02){
  const k=(plinth-pose.z)/dz,ax=pose.x+dx*k,ay=eye+dy*k;
  if(Math.abs(ax)<(ay>1.13?.59:.84)&&ay>-.16&&ay<1.78)hits.push({distance:k,type:'gem'})
 }
 if(dy<-.01){
  const k=-eye/dy;
  hits.push({type:'walk',distance:k,x:pose.x+k*dx,z:pose.z+k*dz})
 }
 return hits.sort((a,b)=>a.distance-b.distance)[0]
}
function focusHit(hit){
 if(!hit)return;
 if(hit.type==='art')return show(hit.id);
 if(hit.type==='gem')return diamond();
 if(hit.type==='walk')glide({x:clamp(hit.x,-3.35,3.35),z:clamp(hit.z,-.6,plinth-1.6),turn:pose.turn,tilt:.055})
}
function advance(dt,now){
 if(travel){
  const t=clamp((now-travel.start)/travel.duration,0,1),p=t*t*(3-2*t);
  for(const k of Object.keys(pose))pose[k]=target[k]=lerp(travel.from[k],travel.to[k],p);
  if(t===1)travel=null;
  dirty=true;return
 }
 const held=(...codes)=>Number(codes.some(c=>keys.has(c)));
 let ahead=held('ArrowUp','KeyW','KeyZ')-held('ArrowDown','KeyS')-(joy?.v||0);
 let side=held('KeyD')-held('KeyA','KeyQ')+(joy?.h||0);
 const turn=held('ArrowRight')-held('ArrowLeft');
 if(pointer?.ground&&now-pointer.start>180){
  pointer.walking=true;
  const {x,y}=pointer;
  const [a,,c]=camera.ray(x,y);
  const diff=Math.atan2(a,c)-pose.turn,ang=Math.atan2(sin(diff),cos(diff));
  side+=sin(ang);ahead+=cos(ang);
  target.turn+=clamp(ang,-.55,.55)*dt*1.3;
 }
 if(turn||ahead||side){
  const f=dt*(keys.has('ShiftLeft')?5.3:3.18)/Math.max(1,Math.hypot(ahead,side));
  target.turn+=turn*dt*1.22;
  if(!pointer)target.tilt=lerp(target.tilt,.055-.195*clamp((pose.z-10)/2.4,0,1)*Math.max(0,cos(pose.turn)),dt*1.7);
  walk(f*side,f*ahead)
 }
 constrain();
 for(const k of Object.keys(pose)){
  const s=target[k]+(k==='turn'?hoverX:k==='tilt'?hoverY:0);
  if(Math.abs(pose[k]-s)<.00003)continue;
  dirty=true;pose[k]=lerp(pose[k],s,still?1:1-Math.exp(-dt*(k==='turn'||k==='tilt'?12:16)))
 }
}
function tick(t){
 const dt=clamp((t-last)/1000,0,.12);last=t;
 if(!modal.open&&!document.hidden){
  advance(dt,t);
  if(dirty){camera=lens();positionRoom(camera)}
  if(dirty||(!still&&t-painted>32)){
   if(!still)anim+=Math.min(.1,(t-painted)/1000);
   drawJewel(camera,anim);painted=t
  }
  dirty=false
 }
 requestAnimationFrame(tick)
}
stage.onpointerdown=e=>{
 if(pointer||e.button!==0)return;
 action();anchor();stage.setPointerCapture(e.pointerId);
 const hit=select(e.clientX,e.clientY);
 pointer={id:e.pointerId,x:e.clientX,y:e.clientY,start:performance.now(),turn:pose.turn,tilt:pose.tilt,hit,ground:e.pointerType==='mouse'&&hit?.type==='walk',sx:e.clientX,sy:e.clientY};
 stage.style.cursor='grabbing'
};
stage.onpointermove=e=>{
 const x=e.clientX,y=e.clientY;
 if(pointer){
  if(pointer.id!==e.pointerId)return;
  pointer.x=x;pointer.y=y;
  const dx=x-pointer.sx,dy=y-pointer.sy;
  if(pointer.walking)return;
  if(Math.hypot(dx,dy)>6){
   pointer.drag=true;
   if(!pointer.ground||performance.now()-pointer.start<180){
    pointer.ground=false;target.turn=pointer.turn+dx*2.6/width;target.tilt=pointer.tilt-dy*1.43/height
   }
  }
 }else if(e.pointerType==='mouse'&&!travel){
  const hit=select(x,y);
  stage.style.cursor=hit?.type==='art'?'zoom-in':hit?'pointer':'grab';
  if(!still){
   hoverX=(x/width-.5)*.13;hoverY=(.5-y/height)*.09;
  }
 }
};
stage.onpointerup=e=>{
 if(!pointer||pointer.id!==e.pointerId)return;
 const p=pointer;pointer=null;stage.style.cursor='grab';
 if(!p.drag&&!p.walking)focusHit(p.hit)
};
stage.onpointercancel=()=>{pointer=null};
stage.onpointerleave=()=>{hoverX=0;hoverY=0};
stage.onwheel=e=>{
 e.preventDefault();action();travel=null;
 walk(0,clamp(e.deltaY*(e.deltaMode===1?.06:.005),-1.8,1.8))
};
const pad=$('#pad');
pad.onpointerdown=e=>{
 action();travel=null;pad.setPointerCapture(e.pointerId);joy={id:e.pointerId};pad.onpointermove(e)
};
pad.onpointermove=e=>{
 if(joy?.id!==e.pointerId)return;
 const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
 const d=Math.max(32,Math.hypot(x,y));joy.h=x/d;joy.v=y/d;
 pad.firstElementChild.style.transform='translate('+joy.h*30+'px,'+joy.v*30+'px)'
};
pad.onlostpointercapture=()=>{joy=null;pad.firstElementChild.style.transform='none'};
function openPanel(id){
 stop();anchor();action();
 for(const item of modal.querySelectorAll('section'))item.hidden=item.id!==id;
 if(!modal.open)modal.showModal();
 $('#close').focus()
}
function show(index){
 view=(index+7)%7;
 $('#picture').src=artwork(view);$('#picture').alt=art[view][1];$('figcaption').textContent=art[view][1];
 openPanel('viewer')
}
for(let [n,[,name]] of art.entries()){
 const b=document.createElement('button'),img=new Image();
 img.alt=name;img.src=artwork(n);b.append(img);b.onclick=()=>show(n);$('#works').append(b)
}
$('#prev').onclick=()=>show(view-1);$('#next').onclick=()=>show(view+1);
$('#close').onclick=$('#resume').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal||e.target===$('#viewer'))modal.close()};
let touch;
$('#viewer').ontouchstart=e=>{touch=e.touches[0].clientX};
$('#viewer').ontouchend=e=>{let dx=e.changedTouches[0].clientX-touch;if(Math.abs(dx)>50)show(view-Math.sign(dx))};
$('#info').onclick=()=>openPanel('help');$('#album').onclick=()=>openPanel('collection');
$('#start').onclick=()=>glide(origin);$('#visit').onclick=diamond;
const root=document.documentElement;
if(!document.fullscreenEnabled)$('#full').hidden=true;
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():root.requestFullscreen();
document.onfullscreenchange=()=>$('#full').title=document.fullscreenElement?'Quitter le plein écran':'Plein écran';
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 if(modal.open){
  if(!$('#viewer').hidden){
   if(e.key==='ArrowRight')show(view+1);
   if(e.key==='ArrowLeft')show(view-1)
  }
  return
 }
 if(e.key==='Home'||e.key==='Escape')return glide(origin);
 if(e.key==='Enter'&&document.activeElement===document.body)return focusHit(select(width/2,height/2));
 if(e.key==='?')return openPanel('help');
 if(!['KeyW','KeyA','KeyS','KeyD','KeyZ','KeyQ','ShiftLeft','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))return;
 e.preventDefault();action();travel=null;
 if(!keys.has(e.code)){
  // Ensure short key taps still move on low frame-rate devices.
  if(e.code==='ArrowUp')walk(0,.15);
  if(e.code==='ArrowDown')walk(0,-.15);
  if(e.code==='ArrowLeft')target.turn-=.055;
  if(e.code==='ArrowRight')target.turn+=.055
 }
 keys.add(e.code)
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',stop);
window.addEventListener('resize',resize);
build();resize();tick(performance.now());
function reveal(){
 $('#loader').style.opacity=0;
 setTimeout(()=>$('#loader')?.remove(),600)
}
if(document.readyState==='complete')reveal();else window.addEventListener('load',reveal);
