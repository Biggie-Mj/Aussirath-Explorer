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
float hash(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(12.9898,78.233)))*4375.5);}
float grain(vec2 p){
 vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1,1)),f.x),f.y);
}
void main(){
 vec3 c=tint;
 if(c.r<0.){
  c=texture2D(atlas,uv).rgb;
  float g=(grain(uv*730.)+.65*grain(uv*3500.)+.35*grain(uv*10400.)-1.);
  c*=1.+g*.34*(1.-smoothstep(20.,450.,depth));
  if(tint.g<.01)c+=.045*grain(uv*vec2(1600.,20000.));
 }
 else if(depth<380.) {
  vec2 q=vec2(worldPos.x+worldPos.z,worldPos.y);
  float tile=floor(q.y*1.6);
  float g=grain(q*vec2(1.7,3.8));
  float seam=step(.94,fract(q.y*1.6))+step(.97,fract(q.x*.74+.5*mod(tile,2.)));
  c*=1.+(.32*(g-.39)-.09*seam)*(1.-smoothstep(80.,380.,depth));
 }
 float f=smoothstep(0.,mist,depth);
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
  arr[a]=x*w/(n-1);arr[a+1]=grid[i];arr[a+2]=y*h/(m-1);arr[a+3]=-1;arr[a+4]=grid[i];
  if(y<m-1&&x<n-1){
   const b=y%100*n+x;idx[k++]=b;idx[k++]=b+n;idx[k++]=b+1;idx[k++]=b+1;idx[k++]=b+n;idx[k++]=b+n+1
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
 const cities=places.filter(p=>p.kind),pal={B:0x25503c,V:0x996dda,S:0x66a534,L:0x667537,F:0x204739,I:0x5c4836,Z:0x356057};
 const roof={T:0x93492b,F:0x93421d,I:0x762434,C:0x163850,V:0x6546a2,S:0x217761,P:0xad6524,Q:0x246676,L:0x245495};
 for(let p of cities){
  const {x,y,kind,level}=p,b=t.at(x,y)+level;
  const strong=kind==='keep',magic=kind==='ring',camp=kind==='camp';
  const big=strong||magic||kind==='spire',stone=r==='C'||r==='I'?0x485267:0xbaa17e;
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
  const size=strong?1.5:1;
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
   const a=i*2.399,d=i?(big?13:8)+rand()*3:0;
   const X=x+d*Math.cos(a),Y=y+d*Math.sin(a),z=level||strong?b+2:t.at(X,Y);
   if(z<1&&!level)continue;
   const H=big?(i?10:24)*size:camp?2:4+rand()*3,R=big?(i?3.5:6):3.6;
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
   cone(X,Y,z+H,big?H*.65:4,R*1.35,0,roof[r]||0x773932,big?7:4);
   if(big)cone(X,Y+R*.84,z+H*.5,1.3,.62,.62,0xffb541,4);
   if(big&&!i)cone(X,Y,z+H,2,R*1.15,R*1.13,0xeab66d,7)
  }
 }
 const attempts=Math.floor(t.trees*95*[.48,.76,1][quality]);
 for(let i=0;i<attempts;i++){
  const x=rand()*t.w,y=rand()*t.h,b=t.at(x,y),patch=Math.sin(x*.038+y*.018)+Math.sin(y*.049)+Math.cos(x*.023-y*.035);
  if(b<4||b>t.snow+10||patch<-.35||Math.abs(t.at(x+3,y)-b)>3||cities.some(p=>Math.hypot(p.x-x,p.y-y)<16))continue;
  const H=(2+rand()*5)*(r==='B'?2:r==='S'?1.5:1);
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
 const gl=canvas.getContext('webgl',{antialias:true,alpha:true});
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
   const {arr,idx}=mesh(t);upload(ground,arr);upload(elements,idx,gl.ELEMENT_ARRAY_BUFFER);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);
   gl.uniform2f(u('extent'),t.w,t.h)
  },
  build(t,r,places,q){const a=scenery(t,r,places,q);upload(decor,a);count=a.length/6},
  draw(t,cam,night,mist){
   gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   for(const k of ['eye','side','up','forward'])gl.uniform3fv(u(k),cam[k]);
   gl.uniform2fv(u('lens'),cam.lens);gl.uniform3fv(u('haze'),night?[.13,.21,.33]:[.75,.84,.88]);
   gl.uniform1f(u('mist'),mist);gl.uniform1f(u('night'),night?1:0);
   for(let y=0;y<t.m-1;y+=100){
    bind(ground,y*t.n*24);
    gl.drawElements(gl.TRIANGLES,Math.min(t.m-1-y,100)*(t.n-1)*6,gl.UNSIGNED_SHORT,y*(t.n-1)*12)
   }
   bind(decor);gl.drawArrays(gl.TRIANGLES,0,count)
  }
 }
}
if(typeof module!=='undefined')module.exports={camera,mesh,scenery,vs,fs};
