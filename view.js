'use strict';
let pending=0,labels=[],w,h,mode2,ratio=1;
function refresh(){if(!pending)pending=requestAnimationFrame(draw)}
function center(p,d=135){
 if(!p)return;c.x=p.x;c.y=p.y;c.dist=d;c.lift=p.level||0;c.pitch=.77;c.zoom=Math.min(13,Math.max(1,1300/d));
 if(['Marche','Survol'].includes(c.mode))c.mode='Relief';
 $('mode').value=c.mode;refresh()
}
function flat(){
 const k=Math.min(w/t.w,h/t.h)*c.zoom;
 return {project:(x,y)=>[w/2+(x-c.x)*k,h/2+(y-c.y)*k,1],pick:(x,y)=>({x:c.x+(x-w/2)/k,y:c.y+(y-h/2)/k}),k}
}
function setMode(mode){
 if(!engine&&!['Carte','Terrain'].includes(mode)){mode='Terrain';toast('WebGL requis pour ce mode')}
 if(mode==='Marche'||mode==='Survol'){c.dist=0;c.lift=mode==='Marche'?2.8:52;c.pitch=.16}
 else if(c.dist===0){c.dist=170;c.lift=0;c.pitch=.77;c.zoom=6}
 c.mode=mode;$('mode').value=mode;refresh()
}
function dot(x,y,size,color){
 ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()
}
function trace(list,color,width=3){
 ctx.beginPath();let start=true;
 for(let p of list){let xy=view.project(p.x,p.y,(p.z!=null?p.z/6:t.at(p.x,p.y)+(p.level||0))+1.1);
  if(!xy){start=true;continue}
  if(start)ctx.moveTo(xy[0],xy[1]);else ctx.lineTo(xy[0],xy[1]);start=false}
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.stroke()
}
function draw(){
 pending=0;if(!t)return;
 w=screenMap.clientWidth;h=screenMap.clientHeight;if(!w||!h)return;
 ratio=Math.min(devicePixelRatio||1,3,Math.sqrt(6000000/(w*h)));
 for(let el of [screenMap,$('gl')]){
  const scale=el===screenMap?ratio:Math.min(ratio,[1,2,3][s.q],Math.sqrt([1450000,3600000,5600000][s.q]/(w*h)));
  if(el.width!==Math.floor(w*scale)||el.height!==Math.floor(h*scale)){el.width=Math.floor(w*scale);el.height=Math.floor(h*scale)}
 }
 ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
 mode2=!engine||['Terrain','Carte'].includes(c.mode);
 $('gl').hidden=mode2||!ready;$('view').classList.toggle('night',s.night);
 view=mode2?flat():camera(c,t,w,h);
 if(!ready){ctx.fillStyle='#15313c';ctx.fillRect(0,0,w,h);ctx.fillStyle='#e2c184';ctx.fillText('Chargement du terrain…',30,h/2);return}
 if(mode2){
  ctx.fillStyle='#0a1c24';ctx.fillRect(0,0,w,h);const at=view.project(0,0),im=c.mode==='Carte'&&!player?original:tex;
  if(im.naturalWidth)ctx.drawImage(im,...at.slice(0,2),t.w*view.k,t.h*view.k)
 }else engine.draw(t,view,s.night,(Math.max(c.dist*2.7,1150))/s.weather);
 labels=[];
 if(player){
  ctx.save();ctx.beginPath();ctx.rect(0,0,w,h);
  // Toute zone inconnue reste en dehors du masque de découverte.
  const mask=document.createElement('canvas');mask.width=screenMap.width;mask.height=screenMap.height;
  const m=mask.getContext('2d');m.scale(ratio,ratio);m.fillStyle='#0c222b';m.fillRect(0,0,w,h);m.globalCompositeOperation='destination-out';
  for(let p of places){const [x,y]=view.project(p.x,p.y);m.beginPath();m.arc(x,y,95*view.k,0,7);m.fill()}
  ctx.drawImage(mask,0,0,w,h);ctx.restore()
 }else{
  const path=result?.list||trip.stops;
  if(trip.zone&&trip.stops.length>1){
   const [a,b]=trip.stops;
   if(trip.zone==='circle'){
    let rad=gap(a,b);trace(Array.from({length:97},(_,i)=>({x:a.x+rad*Math.cos(i*Math.PI/48),y:a.y+rad*Math.sin(i*Math.PI/48)})),'#86efea')
   }else trace([...trip.stops,a],'#86efea')
  }
  if(trip.road.length)trace(trip.road,'#c98749',5);
  if(!result?.fail){trace(path,'#142d37',6);trace(path,'#ffcb71')}
  for(let p of trip.blocks){let a=view.project(p.x,p.y);if(a)dot(...a.slice(0,2),9,'#e34f4f')}
  if(focusPoint){let a=view.project(focusPoint.x,focusPoint.y);if(a)dot(a[0],a[1],9,'#88faff')}
 }
 if(!player&&s.party){
  const q=get(s.party);
  if(q.r===r){
   const a=view.project(q.x,q.y,t.at(q.x,q.y)+(q.level||0)+4);
   if(a){ctx.beginPath();ctx.arc(a[0],a[1],11,0,Math.PI*2);ctx.strokeStyle='#ffcb71';ctx.lineWidth=2;ctx.stroke()}
  }
 }
 const spots=new Map();
 for(let p of places){
  const k=[p.x,p.y,p.level||0].join();if(!spots.has(k))spots.set(k,[]);spots.get(k).push(p)
 }
 const occupied=[];
 ctx.font='600 13px system-ui';ctx.textBaseline='middle';
 if(pins||player)for(let group of [...spots.values()].sort((a,b)=>+b.some(p=>p.uid===selected)-a.some(p=>p.uid===selected))){
  const p=group.find(p=>p.uid===selected)||group[0],active=!player&&selected===p.uid,known=s.known.includes(p.uid);
  const a=view.project(p.x,p.y,t.at(p.x,p.y)+(p.level||0)+4);
  if(!a)continue;const [x,y,d]=a;if(x<1||x>w||y<0||y>h||(!mode2&&d>Math.max(c.dist*2.4,330)))continue;
  const title=p.n+(group.length>1?'  · '+group.length:''),len=Math.min(w-25,ctx.measureText(title).width+18),left=clamp(x-len/2,4,w-len-4);let top=y-38;
  if(!player&&labels.some(l=>Math.hypot(l.x-x,l.y-y)<17))continue;
  if(player){
   top=clamp(top,6,h-30);
   for(let i=0;i<18;i++){
    let q=top+Math.ceil(i/2)*32*(i%2?-1:1);
    if(q>0&&q<h-26&&!occupied.some(b=>left<b[1]+4&&left+len>b[0]-4&&Math.abs(q-b[2])<31)){top=q;break}
   }
   ctx.strokeStyle='#ffdc90';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(left+len*.5,top+12);ctx.stroke()
  }
  let show=player||active||(!occupied.some(b=>left<b[1]+4&&left+len>b[0]-4&&Math.abs(top-b[2])<31)&&top>5&&(known||p.kind||labels.length<9||c.zoom>3));
  const color=active?'#ffcd70':known?'#71efcf':'#f8e4ba';
  dot(x,y,active?9:6,'#0d232e');dot(x,y,active?6:3.6,color);
  if(show){
   occupied.push([left,left+len,top]);ctx.fillStyle=active?'#ffe1a3':'#0a1b24e8';
   ctx.fillRect(left,top,len,25);ctx.fillStyle=active?'#142d35':color;ctx.fillText(title,left+9,top+12,len-16);
   if(!player)ctx.fillRect(x-1,y-13,2,7)
  }
  labels.push({group,x,y,left,top,len,show})
 }
 if(player)return;
 trip.stops.forEach((p,i)=>{let a=view.project(p.x,p.y,t.at(p.x,p.y)+(p.level||0)+1);if(!a)return;
  dot(a[0],a[1],11,'#ffcf80');ctx.fillStyle='#142d35';ctx.fillText(String(i+1),a[0]-4,a[1])
 });
 const degrees=mode2?0:Math.round((c.yaw*180/Math.PI%360+360)%360);
 $('north').textContent=degrees?degrees+'°':'N';$('north').style.fontSize=degrees?'13px':'18px';
 $('move').style.display=mode2?'none':'flex';
 $('status').textContent=(intent?'Choisir un point · ':'')+(mode2?'Échelle ≈ '+(100*trip.scale/view.k/1000).toFixed(2)+' km / 100 px':'Alt. cible ≈ '+Math.round((t.at(c.x,c.y)+c.lift)*6)+' m')+' · '+places.length+' fiches';
 if(!mode2&&pins&&w>540&&h>420){
  const X=w-157,Y=h-105;ctx.fillStyle='#132e38';ctx.fillRect(X-2,Y-2,146,94);
  ctx.drawImage(tex,X,Y,142,90);let a=X+142*c.x/t.w,b=Y+90*c.y/t.h;
  dot(a,b,5,'#fff0ad');ctx.strokeStyle='#ffdc90';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(a+18*Math.sin(c.yaw),b-18*Math.cos(c.yaw));ctx.stroke()
 }
}
function zoomBy(f){
 if(mode2)c.zoom=clamp(c.zoom*f,.7,35);
 else if(c.dist)c.dist=clamp(c.dist/f,10,3600);
 else if(c.mode==='Survol')c.lift=clamp(c.lift*f,3,420);
 else advance(f>1?1:-1);refresh()
}
function advance(v,side=0){
 const k=c.dist?c.dist*.13:c.mode==='Marche'?3:12;
 c.x=clamp(c.x+k*(v*Math.sin(c.yaw)+side*Math.cos(c.yaw)),0,t.w);
 c.y=clamp(c.y+k*(-v*Math.cos(c.yaw)+side*Math.sin(c.yaw)),0,t.h);refresh()
}
function locate(x,y,long){
 if(player||!ready)return;
 if(!mode2&&pins&&w>540&&h>420&&x>w-157&&x<w-15&&y>h-105&&y<h-15){c.x=(x-w+157)*t.w/142;c.y=(y-h+105)*t.h/90;refresh();return}
 const l=labels.find(l=>Math.hypot(x-l.x,y-l.y)<13||l.show&&x>=l.left&&x<=l.left+l.len&&y>=l.top&&y<=l.top+26);
 const p=l&&!long?pos(l.group[0]):view.pick(x,y);
 if(!p||p.x<0||p.y<0||p.x>t.w||p.y>t.h)return;
 if(intent){applyPoint(p);return}
 if(long){focusPoint=p;panel('point');refresh();return}
 if(l){if(l.group.length>1)panel('cluster',l.group.map(v=>v.uid).join(','));else detail(p.uid,false)}
 else if(current==='trip')addStop(p)
}
const fingers=new Map();let startTouch,drag=false,gesture;
function pair(){
 const [a,b]=[...fingers.values()];return [gap(a,b),Math.atan2(a.y-b.y,a.x-b.x),(a.y+b.y)*.5]
}
function pointer(e){const rect=screenMap.getBoundingClientRect();return {x:e.clientX-rect.left,y:e.clientY-rect.top}}
screenMap.onpointerdown=e=>{
 if(!ready)return;screenMap.setPointerCapture(e.pointerId);const p=pointer(e);fingers.set(e.pointerId,p);
 if(fingers.size===1){drag=false;startTouch={...p,time:performance.now()}}
 else{drag=true;gesture=pair()}
};
screenMap.onpointermove=e=>{
 const a=fingers.get(e.pointerId);if(!a||!ready)return;
 const p=pointer(e);fingers.set(e.pointerId,p);if(!drag&&gap(p,startTouch)<4)return;drag=true;
 let dx=p.x-a.x,dy=p.y-a.y;
 if(fingers.size>1){
  const b=pair();zoomBy(b[0]/Math.max(gesture[0],1));
  if(!mode2){c.yaw+=gesture[1]-b[1];c.pitch=clamp(c.pitch+(b[2]-gesture[2])*.007,c.dist?.12:-.9,1.55)}
  gesture=b
 }else if(mode2){c.x=clamp(c.x-dx/view.k,0,t.w);c.y=clamp(c.y-dy/view.k,0,t.h)}
 else if(!c.dist||e.shiftKey||e.buttons===2){c.yaw+=dx*.007;c.pitch=clamp(c.pitch+dy*.006,c.dist?.12:-.9,1.55)}
 else advance(dy*7/h,-dx*7/h);
 refresh()
};
screenMap.onpointerup=e=>{
 if(!fingers.has(e.pointerId))return;fingers.delete(e.pointerId);
 if(!drag&&!fingers.size)locate(startTouch.x,startTouch.y,performance.now()-startTouch.time>500)
};
screenMap.onpointercancel=()=>{fingers.clear();drag=true};
screenMap.oncontextmenu=e=>e.preventDefault();
screenMap.onwheel=e=>{e.preventDefault();zoomBy(Math.exp(clamp(-e.deltaY*.0015,-.4,.4)))};
addEventListener('keydown',e=>{
 if(!ready||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||player)return;
 const key=e.key.toLowerCase();
 if(['arrowup','w','z'].includes(key))advance(1);
 if(['arrowdown','s'].includes(key))advance(-1);
 if(['arrowleft','a','q'].includes(key))advance(0,-1);
 if(['arrowright','d'].includes(key))advance(0,1);
 if(key==='escape'){intent='';closePanel()}
 if(key==='h')home()
});
new ResizeObserver(refresh).observe($('view'));
$('gl').addEventListener('webglcontextlost',e=>{e.preventDefault();engine=null;setMode('Terrain')});
$('gl').addEventListener('webglcontextrestored',()=>{engine=renderer($('gl'));if(engine&&ready){engine.load(t,tex);rebuild()}});
