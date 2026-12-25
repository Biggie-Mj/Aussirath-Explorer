'use strict';
const vs=`attribute vec3 p;attribute vec3 col;
uniform vec3 eye,side,up,forward;uniform vec2 lens,extent;
varying vec3 worldPos;varying vec3 tint;varying vec2 uv;varying float depth;
void main(){
 worldPos=p;vec3 v=p-eye;depth=dot(v,forward);uv=p.xz/extent;tint=col;
 gl_Position=vec4(dot(v,side)*lens.x,dot(v,up)*lens.y,1.00006*depth-.28,depth);
}`;
const fs=`precision highp float;
varying vec3 worldPos;varying vec3 tint;varying vec2 uv;varying float depth;
uniform sampler2D atlas;uniform vec3 haze;uniform float mist,night;
float hash(vec2 p){
 vec3 j=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 j+=dot(j,j.yzx+33.33);return fract((j.x+j.y)*j.z);
}
float grain(vec2 p){
 vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1,1)),f.x),f.y);
}
void main(){
 vec3 c=tint;
 if(c.r<0.){
  c=texture2D(atlas,uv).rgb;
  vec2 soil=worldPos.xz;
  float g=(grain(soil*1.7)+.77*grain(soil*5.2)+.55*grain(soil*16.)-1.16);
  c=(c-.37)*1.075+.37;
  c=mix(vec3(dot(c,vec3(.26,.64,.1))),c,1.10);
  c*=1.+g*.39*(1.-smoothstep(28.,370.,depth));
  c*=vec3(1.)-tint.b*vec3(.96,.84,.64);
  if(tint.g<.04){
   vec2 water=worldPos.xz;
   float w=grain(water*vec2(.31,1.68)+grain(water*.08));
   float sw=grain(water*vec2(.06,.32));
   float shimmer=smoothstep(.69,.95,w)*smoothstep(.42,.85,sw);
   c=mix(c,vec3(.032,.19,.28),.24)+.055*(sw-.3)+vec3(.43,.58,.61)*shimmer;
  }
 }
 else if(depth<380.) {
  vec2 q=vec2(worldPos.x+worldPos.z,worldPos.y);
  float tile=floor(q.y*1.6);
  float g=grain(q*vec2(1.7,3.8));
  float seam=step(.94,fract(q.y*1.6))+step(.97,fract(q.x*.74+.5*mod(tile,2.)));
  c*=1.+(.32*(g-.39)-.09*seam)*(1.-smoothstep(80.,380.,depth));
 }
 float f=1.-exp(-1.28*depth*depth/(mist*mist));
 if(c.r<1.)c*=mix(vec3(1.),vec3(.31,.44,.67),night);
 gl_FragColor=vec4(mix(c,haze,f*.93),1.);
}`;
function camera(c,t,w,h){
 const s=Math.sin(c.yaw),l=Math.cos(c.yaw),j=Math.sin(c.pitch),k=Math.cos(c.pitch);
 const side=[l,0,s],forward=[s*k,-j,-l*k],up=[s*j,k,-l*j];
 const eye=[c.x,t.at(c.x,c.y)+c.lift,c.y].map((v,i)=>v-forward[i]*c.dist);
 eye[1]=Math.max(eye[1],t.at(eye[0],eye[2])+2.2);
 const f=h*.97;
 function project(x,y,z=t.at(x,y)){
  const a=x-eye[0],b=z-eye[1],d=y-eye[2],dot=v=>a*v[0]+b*v[1]+d*v[2];
  const depth=dot(forward);
  return depth<=.14?null:[w/2+dot(side)*f/depth,h/2-dot(up)*f/depth,depth]
 }
 function pick(x,y){
  const v=forward.map((a,i)=>a+(x-w/2)/f*side[i]-(y-h/2)/f*up[i]);
  for(let d=.15;d<4500;d+=Math.min(3,.3+d*.005)){
   const a=eye[0]+v[0]*d,b=eye[2]+v[2]*d;
   if(a>=0&&a<=t.w&&b>=0&&b<=t.h&&eye[1]+d*v[1]<=t.at(a,b))return {x:a,y:b}
  }
 }
 return {eye,side,forward,up,lens:[2*f/w,2*f/h],project,pick}
}
function mesh(t){
 const {n,m,grid,w,h}=t,arr=new Float32Array(n*m*6),idx=new Uint16Array((n-1)*(m-1)*6);
 let k=0;
 for(let y=0;y<m;y++)for(let x=0;x<n;x++){
  const i=y*n+x,a=i*6;
  arr[a]=x*w/(n-1);arr[a+1]=grid[i];arr[a+2]=y*h/(m-1);arr[a+3]=-1;arr[a+4]=grid[i];arr[a+5]=t.shades?t.shades[i]:0;
  if(y<m-1&&x<n-1){
   const b=y%60*n+x;idx[k++]=b;idx[k++]=b+n;idx[k++]=b+1;idx[k++]=b+1;idx[k++]=b+n;idx[k++]=b+n+1
  }
 }
 return {arr,idx}
}
function scenery(t,r,places,quality){
 let seed=r.charCodeAt(0),rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 let data=new Float32Array(6*180000),at=0;
 const color=hex=>[hex>>16,(hex>>8)&255,hex&255].map(i=>i/255);
 function tri(a,b,c,rgb,f){
  if(at+18>data.length){const next=new Float32Array(data.length*2);next.set(data);data=next}
  for(const p of [a,b,c]){data[at++]=p[0];data[at++]=p[1];data[at++]=p[2];for(let j of rgb)data[at++]=j*f}
 }
 function cone(x,z,y,h,a,b,hex,n=5,rot=.78){
  const rgb=color(hex),point=(i,d,k)=>[x+Math.sin(i)*d,k,z+Math.cos(i)*d];
  for(let i=0;i<n;i++){
   const j=rot+6.283185*i/n,k=j+6.283185/n,light=.77-.25*Math.cos(j+.75);
   const p=point(j,a,y),q=point(k,a,y),u=point(j,b,y+h),v=point(k,b,y+h);
   tri(p,q,u,rgb,light);if(b){tri(q,u,v,rgb,light);tri(u,v,[x,y+h,z],rgb,1.08)}
  }
 }
 const shadows=t.shades=new Float32Array(t.n*t.m);
 function shade(x,y,radius,h,alpha){
  const kx=(t.n-1)/t.w,ky=(t.m-1)/t.h;
  const ax=x*kx,ay=y*ky,dx=h*.45*kx,dy=h*.28*ky,R=radius*kx;
  for(let j=Math.max(0,Math.floor(ay-R));j<=Math.min(t.m-1,ay+dy+R);j++)
   for(let i=Math.max(0,Math.floor(ax-R));i<=Math.min(t.n-1,ax+dx+R);i++){
    let u=i-ax,v=j-ay,a=Math.max(0,Math.min(1,(u*dx+v*dy)/(dx*dx+dy*dy+.001)));
    let q=((u-a*dx)**2+(v-a*dy)**2)/(R*R);
    if(q<1){const idx=j*t.n+i;shadows[idx]=Math.max(shadows[idx],alpha*(1-q)**2*(1-.64*a))}
   }
 }
 const cities=places.filter((p,i,l)=>p.kind&&!l.slice(0,i).some(b=>b.kind&&b.level===p.level&&Math.hypot(p.x-b.x,p.y-b.y)<3)),pal={B:0x25503c,V:0x996dda,S:0x66a534,L:0x667537,F:0x204739,I:0x5c4836,Z:0x356057};
 const roof={T:0x93492b,F:0x93421d,I:0x762434,C:0x163850,V:0x6546a2,S:0x217761,P:0xad6524,Q:0x246676,L:0x245495};
 for(let p of cities){
  const {x,y,kind,level}=p,b=t.at(x,y)+level;
  const strong=kind==='keep',magic=kind==='ring',camp=kind==='camp';
  const big=strong||magic||kind==='spire',stone=r==='C'||r==='I'?0x485267:0xbaa17e;
  shade(x,y,big?27:16,big?28:10,level>0?.21:.27);
  if(level>0){cone(x,y,b-17,17,.4,19,0x535269,8);cone(x,y,b,2,20,19,0x99828a,8)}
  if(magic){
   for(let j=0;j<3;j++)for(let i=0;i<18;i++){
    const a=6.283*i/18,d=13+j*4;
    cone(x+Math.cos(a)*d,y+Math.sin(a)*d,b+j*9,2.4,3.8,3.4,i%3?0x6358a6:0x68e4ff,4,a)
   }cone(x,y,b,35,3,0,0x7ae4ff);continue
  }
  if(r==='Z'&&big){for(let i=0;i<5;i++)cone(x,y,b-4+i*4,5,21-i*3,20-i*3,0x9b593c,4);continue}
  if(kind==='port'){
   cone(x,y,b,4,9,7,0x704125);cone(x,y,b,19,.65,.4,0x654022);
   tri([x,y*0+b+6,y],[x,b+19,y],[x+10,b+6,y+3],color(0xffe6bc),1)
  }
  if(!level&&b>2&&quality>0){
   const tuft=(()=>{let k=(x*193+y*73)|0;return ()=>((k=Math.imul(k,1664525)+1013904223>>>0)/4294967296)})();
   for(let cl=0;cl<80;cl++){
    let angle=tuft()*Math.PI*2,dis=14+tuft()*37;
    const px=x+Math.sin(angle)*dis,py=y+Math.cos(angle)*dis,base=t.at(px,py);
    if(base<1||Math.abs(base-t.at(px+1,py))>.88)continue;
    if(cl%5===0){
     const radius=.45+tuft()*1.28;
     cone(px,py,base-radius*.65,radius*1.22,radius,radius*.54,base>t.snow?0xbccad9:0x665848,5);
     shade(px,py,radius*2,1,.48);continue
    }
    const rgb=color(base>t.snow?0x9fafc5:r==='B'||r==='S'?0x86a336:0xd9a852);
    for(let j=0;j<(quality===2?16:9);j++){
     const X=px+tuft()*2,Y=py+tuft()*2,Z=t.at(X,Y),H=.26+tuft()*.79;
     tri([X-.11,Z-.27,Y-.08],[X+.11,Z-.25,Y+.06],[X+.36*H,Z+H,Y],rgb,.56+tuft()*.6)
    }
   }
  }
  const size=strong?1.35:1;
  if(p.style==='kiln'){
   for(let j=0;j<3;j++){
    const X=x+8*(j-1),Y=y+8+(j%2)*2,Z=t.at(X,Y);
    cone(X,Y,Z-1,4,3.8,3.4,0x927c6a,11);
    cone(X,Y,Z+3,2.1,3.45,1.4,0xbc7741,11);
    cone(X,Y,Z+5,4+j,1.38,1.14,0x785044,9);
    cone(X,Y,Z+8.6+j,.65,1.44,1.5,0xa88e74,9);
    cone(X,Y+3.26,Z,2,1.15,.84,0x39211d,6);
    cone(X,Y+3.64,Z,.86,.81,.45,0xff9632,5);
    shade(X,Y,7,9,.7)
   }
  }
  if(strong||camp){
   const H=strong?30:11,Y=y+6;
   cone(x,Y,b,H,.28,.16,0x44332a,5);
   const fabric=color(strong?0x18446e:0xbd552e);
   for(let n=0;n<6;n++){
    const v=j=>[x+j*1.12,b+H-j*.12,Y+Math.sin(j*.92)*.55];
    const u=j=>[v(j)[0],v(j)[1]-3.4+.22*j,v(j)[2]];
    tri(v(n),u(n),v(n+1),fabric,.83+.17*Math.sin(n));
    tri(u(n),v(n+1),u(n+1),fabric,.83+.17*Math.sin(n))
   }
  }
  if(strong){
   cone(x,y,b-9,11,18,16,stone,9);
   cone(x,y,b+2,1.3,16.3,16,0x645353,9);
   for(let j=0;j<28;j++){
    const a=6.283*j/28;
    cone(x+15*Math.cos(a),y+15*Math.sin(a),b+3,1.7,1.1,1.1,stone,4,a)
   }
  }
  if(camp){
   cone(x,y,b-.4,.9,1.8,1.4,0x634845,8);
   cone(x,y,b+.5,2.4,1.2,0,0xff8821,6);
   for(let j=0;j<19;j++){
    const a=j*.29,X=x+Math.sin(a)*13,Y=y+Math.cos(a)*13;
    if(j%6)cone(X,Y,t.at(X,Y)-.7,3,.44,.28,0x74503a,4)
   }
  }
  for(let i=0;i<(strong?7:camp?6:4);i++){
   const a=(p.style==='kiln'?Math.PI+i*.89:i*2.399),d=i?(big?13:8)+rand()*3:0;
   const X=x+d*Math.cos(a),Y=y+d*Math.sin(a),z=level||strong?b+2:t.at(X,Y);
   if(z<1&&!level)continue;
   const H=big?(i?10:24)*size:camp?2:3+rand()*2.2,R=big?(i?3.5:6):3.05;
   if(!level)shade(X,Y,R*2.35,H*1.5,.65);
   if(camp){
    if(!i)continue;
    cone(X,Y,z-1,5,4.6,.24,i%2?0xa64c33:0xd9b57d,7);
    cone(X,Y,z,5.6,.16,.12,0x523520,4);
    tri([X-1,z,Y+4.4],[X,z+2.7,Y+1.6],[X+1,z,Y+4.4],color(0x392c2a),1);continue
   }
   cone(X,Y,z-7,H+7,R,R,stone,big?7:4);
   cone(X,Y,z-1,1.5,R*1.1,R*1.08,0x514b49,big?7:4);
   cone(X,Y,z+H-.48,.55,R*1.08,R*1.08,0x5d392e,big?7:4);
   if(!big){
    const wall=R*.72;
    for(let j of [-1,1]){
     cone(X+wall*j,Y+wall,z-.5,H+1,.24,.25,0x543828,4);
     cone(X+1.61*j,Y+wall,z+H*.55,1,.48,.44,0xffce70,4);
    }
    cone(X,Y+wall,z-.45,3,.95,.94,0x56372b,4);
    cone(X+1.7,Y,z+H,3.7,.64,.65,0x614748,5)
   }
   if(big)cone(X,Y,z+H,H*.65,R*1.35,0,roof[r]||0x773932,7);
   else{
    const sh=R*.96,top=z+H,ridge=top+3.45;
    for(const dir of [-1,1]){
     const left=[X-sh,top,Y+sh*dir],right=[X+sh,top,Y+sh*dir],peak=[X,ridge,Y+sh*dir];
     tri(left,right,peak,color(0x653924),.86);
     const edge=[X+sh*dir,top,Y-sh],tip=[X+sh*dir,top,Y+sh];
     const A=[X,ridge,Y-sh],B=[X,ridge,Y+sh],tint=color(roof[r]||0x713625);
     tri(edge,tip,A,tint,dir===1?.71:1.04);tri(A,B,tip,tint,dir===1?.71:1.04);
     for(let k=0;k<8;k++){
      const a=X+dir*sh*k/8,alt=ridge-(ridge-top)*k/8+.04;
      const pt=[a,alt,Y+sh],qt=[a,alt,Y-sh];
      tri(pt,qt,[a+.075*dir,alt,Y-sh],color(0x4a2d29),.91);
      tri(pt,[a+.075*dir,alt,Y+sh],[a+.075*dir,alt,Y-sh],color(0x4a2d29),.91)
     }
    }
   }
   if(big)cone(X,Y+R*.84,z+H*.5,1.3,.62,.62,0xffb541,4);
   if(big&&!i)cone(X,Y,z+H,2,R*1.15,R*1.13,0xeab66d,7)
  }
 }
 const attempts=Math.floor(t.trees*95*[.48,.76,1][quality]);
 for(let i=0;i<attempts;i++){
  const x=rand()*t.w,y=rand()*t.h,b=t.at(x,y),patch=Math.sin(x*.038+y*.018)+Math.sin(y*.049)+Math.cos(x*.023-y*.035);
  if(b<4||b>t.snow+10||patch<-.35||Math.abs(t.at(x+3,y)-b)>3||cities.some(p=>Math.hypot(p.x-x,p.y-y)<16))continue;
  const H=(2+rand()*5)*(r==='B'?2:r==='S'?1.5:1);
  shade(x,y,H*.78,H*1.4,.62);
  let tint=pal[r]||0x315550;
  if(r==='B'&&patch>1)tint=rand()>.42?0xae4722:0xb97826;
  if(r==='V'&&patch<.5)tint=0x427360;
  if(r==='S'&&patch>.8)tint=0x2d712d;
  cone(x,y,b-2,H*.71,H*.085,H*.052,0x513a2b,3);
  if(r==='S'){
   cone(x,y,b+H*.38,H*.36,H*.08,H*.46,tint,5);
   cone(x,y,b+H*.74,H*.31,H*.46,H*.12,tint+0x18240d,5)
  }else{
   cone(x,y,b+H*.18,H*.59,H*.27,0,tint,6);
   cone(x,y,b+H*.37,H*.57,H*.235,0,tint+0x0a1206,5)
  }
  if(r!=='S')cone(x,y,b+H*.55,H*.65,H*.19,0,b>t.snow?0xcaddef:tint+0x101915,4)
 }
 return data.slice(0,at)
}
function renderer(canvas){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:true,powerPreference:'high-performance'});
 if(!gl)return null;
 const pr=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(pr,s);gl.deleteShader(s)
 }
 gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
 gl.useProgram(pr);gl.enable(gl.DEPTH_TEST);
 const u=key=>gl.getUniformLocation(pr,key),tex=gl.createTexture(),pos=gl.getAttribLocation(pr,'p'),col=gl.getAttribLocation(pr,'col');
 gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(col);
 gl.bindTexture(gl.TEXTURE_2D,tex);
 for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 let ground=gl.createBuffer(),elements=gl.createBuffer(),decor=gl.createBuffer(),count=0;
 function upload(buf,data,type=gl.ARRAY_BUFFER){gl.bindBuffer(type,buf);gl.bufferData(type,data,gl.STATIC_DRAW)}
 function bind(b,offset=0){
  gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,24,offset);gl.vertexAttribPointer(col,3,gl.FLOAT,false,24,offset+12)
 }
 return {
  load(t,img){
   gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);
   const filter=gl.getExtension('EXT_texture_filter_anisotropic')||gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
   if(filter)gl.texParameterf(gl.TEXTURE_2D,filter.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(filter.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
   gl.uniform2f(u('extent'),t.w,t.h)
  },
  build(t,r,places,q){const a=scenery(t,r,places,q);upload(decor,a);count=a.length/6;
   const {arr,idx}=mesh(t);upload(ground,arr);upload(elements,idx,gl.ELEMENT_ARRAY_BUFFER)},
  draw(t,cam,night,mist){
   gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   for(const k of ['eye','side','up','forward'])gl.uniform3fv(u(k),cam[k]);
   gl.uniform2fv(u('lens'),cam.lens);gl.uniform3fv(u('haze'),night?[.13,.21,.33]:[.75,.84,.88]);
   gl.uniform1f(u('mist'),mist);gl.uniform1f(u('night'),night?1:0);
   for(let y=0;y<t.m-1;y+=60){
    bind(ground,y*t.n*24);
    gl.drawElements(gl.TRIANGLES,Math.min(t.m-1-y,60)*(t.n-1)*6,gl.UNSIGNED_SHORT,y*(t.n-1)*12)
   }
   bind(decor);gl.drawArrays(gl.TRIANGLES,0,count)
  }
 }
}
if(typeof module!=='undefined')module.exports={camera,mesh,scenery,vs,fs};
