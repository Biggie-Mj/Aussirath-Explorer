const assert=require('node:assert/strict'),fs=require('node:fs');
const {metrics,path,plan,terrain,validate,normal,line}=require('./core');
const {mesh,scenery,camera}=require('./render');
assert.equal(metrics([{x:0,y:0,z:0},{x:300,y:0,z:400}]).length,500);
assert.equal(normal("Été d’Œil"),'etedoeil');
const a={x:6,y:36},b={x:90,y:36},water={w:96,h:72,at:(x,y)=>x>=42&&x<=54?0:4};
let opts={mode:'Marche',scale:50};
assert.equal(path(a,b,water,opts),null);
const road=line(a,b);
assert.ok(path(a,b,water,{...opts,road}));
assert.equal(path(a,b,water,{...opts,road,blocks:[{x:48,y:36}]}),null);
assert.ok(path({x:48,y:0},{x:48,y:66},water,{...opts,mode:'Bateau'}));
const flat={...water,at:()=>4};
assert.ok(path(a,b,flat,{...opts,blocks:[{x:48,y:36}]}).some(p=>p.y!==36));
assert.equal(path(a,{...b,level:42},flat,opts),null);
assert.equal(plan(flat,{...opts,stops:[a,{...a,level:42}],mode:'Vol',day:8,speed:18,pause:0,eye:2,weather:1}).length,252);
console.log('Calculs synthétiques validés');
if(process.argv[2]){
 const d=validate(JSON.parse(fs.readFileSync(process.argv[2])));
 for(const k in d.R){
  const t=terrain(d.m[k]),v=mesh(t),pts=Object.values(d.D).filter(p=>p.r===k&&!p.ext);
  assert.ok(v.idx.every(i=>i<65536));assert.ok(v.arr.every(Number.isFinite));
  const models=scenery(t,k,pts,1);assert.ok(models.every(Number.isFinite));
  const cam=camera({x:t.w/2,y:t.h/2,pitch:1,yaw:0,dist:900,lift:0},t,1024,768);
  assert.ok(cam.pick(512,384));
  console.log(k,pts.length,models.length/18,'triangles de décor')
 }
 for(const ids of d.examples){
  const p=plan(terrain(d.m[ids[0][0]]),{...opts,day:8,eye:1.7,weather:1,pause:0,speed:4,stops:ids.map(i=>d.D[i])});
  assert.ok(p.length>0);console.log(ids,p.length,p.hours)
 }
}
// La limite des indices de WebGL 1 doit tenir sur chaque bande de 60 lignes.
const m=terrain({n:832,m:122,w:1536,h:225,z:Buffer.alloc(832*122,10).toString('base64'),fine:Buffer.alloc(832*122,128).toString('base64')});
assert.equal(m.at(0,0),10.5);
const hd=mesh(m);
for(let y=0;y<121;y++) {
 const k=y*831*6;
 assert.equal(hd.idx[k],y%60*832);
 assert.equal(hd.idx[k+831*6-1],(y%60+2)*832-1)
}
