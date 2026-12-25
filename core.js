'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const normal=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').replace(/[^a-z0-9]/g,'');
const modes={'Marche':4,'Monture':7,'Traîneau':6,'Convoi':3,'Bateau':10,'Vol':18,'Libre':4,'Portail':0};
function terrain(t,edits=[]){
 const {n,m,w,h}=t,whole=atob(t.z),frac=t.fine?atob(t.fine):null;
 const z=new Float32Array(n*m);
 for(let i=0;i<z.length;i++)z[i]=whole.charCodeAt(i)+(frac?frac.charCodeAt(i)/256:0);
 for(const p of edits)for(let y=0;y<m;y++)for(let x=0;x<n;x++){
  const d=Math.hypot(x*w/(n-1)-p.x,y*h/(m-1)-p.y);
  if(d<22)z[y*n+x]=clamp(z[y*n+x]+p.d*(1-d/22),0,255)
 }
 function at(x,y){
  let a=clamp(x/w*(n-1),0,n-1.00001),b=clamp(y/h*(m-1),0,m-1.00001);
  const i=Math.floor(a)+Math.floor(b)*n;a%=1;b%=1;
  return (z[i]*(1-a)+z[i+1]*a)*(1-b)+(z[i+n]*(1-a)+z[i+n+1]*a)*b
 }
 return {...t,at,grid:z}
}
function line(a,b,step=3){
 const n=Math.max(1,Math.ceil(gap(a,b)/step));
 return Array.from({length:n+1},(_,i)=>({x:a.x+(b.x-a.x)*i/n,y:a.y+(b.y-a.y)*i/n,level:(a.level||0)+((b.level||0)-(a.level||0))*i/n}))
}
// A* sur grille locale. Les passages tracés par le MJ priment sur la pente.
function path(a,b,t,c){
 const boat=c.mode==='Bateau',free=['Portail','Vol','Libre'].includes(c.mode);
 if(free)return line(a,b);
 if(a.level||b.level)return null;
 const step=6,n=Math.ceil(t.w/step)+1,m=Math.ceil(t.h/step)+1,N=n*m;
 const id=p=>Math.round(p.y/step)*n+Math.round(p.x/step),start=id(a),end=id(b);
 const point=i=>i===start?a:i===end?b:{x:Math.min(t.w,i%n*step),y:Math.min(t.h,Math.floor(i/n)*step)};
 const prev=new Int32Array(N),cost=new Float64Array(N).fill(Infinity),heap=[],seen=new Uint8Array(N);
 const road=new Set((c.road||[]).map(id)),blocked=p=>(c.blocks||[]).some(v=>gap(p,v)<13);
 function valid(p){return !blocked(p)&&(road.has(id(p))&&!boat||boat===(t.at(p.x,p.y)<.8))}
 if(!valid(a)||!valid(b))return null;
 function push(i,f){
  let j=heap.length;
  while(j>0&&heap[(j-1)>>1][1]>f){heap[j]=heap[(j-1)>>1];j=(j-1)>>1}
  heap[j]=[i,f]
 }
 function pop(){
  let top=heap[0],last=heap.pop(),i=0;
  if(heap.length){while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1][1]<heap[j][1])j++;
   if(heap[j][1]>=last[1])break;heap[i]=heap[j];i=j}heap[i]=last}
  return top[0]
 }
 cost[start]=0;push(start,0);
 while(heap.length){
  let i=pop();if(seen[i])continue;seen[i]=1;
  if(i===end){if(start===end)return line(a,b);
   let path=[];for(;i!==start;i=prev[i])path.push(point(i));return [a,...path.reverse()]}
  const p=point(i);
  for(let off of [-1,1,-n,n,-n-1,-n+1,n-1,n+1]){
   let j=i+off;if(j<0||j>=N||seen[j]||Math.abs(i%n-j%n)>1)continue;
   let q=point(j),mid={x:(p.x+q.x)/2,y:(p.y+q.y)/2};
   if(!valid(q)||!valid(mid))continue;
   const d=gap(p,q),slope=Math.abs(t.at(q.x,q.y)-t.at(p.x,p.y))*6/(d*c.scale||1);
   const bridge=road.has(j)&&!boat;
   if(!bridge&&slope>({'Convoi':.18,'Monture':.26,'Traîneau':.22}[c.mode]||.42))continue;
   const alt=cost[i]+d*(c.short?1:bridge?.75:1+slope*5);
   if(cost[j]>alt){cost[j]=alt;prev[j]=i;push(j,alt+.75*gap(q,b))}
  }
 }
 return null
}
function metrics(pts){
 let flat=0,length=0,up=0,down=0,max=0;
 for(let i=1;i<pts.length;i++){
  const d=gap(pts[i],pts[i-1]),v=pts[i].z-pts[i-1].z;
  flat+=d;length+=Math.hypot(d,v);up+=Math.max(0,v);down+=Math.max(0,-v);max=Math.max(max,d?Math.abs(v)/d:0)
 }
 return {flat,length,up,down,max,direct:Math.hypot(gap(pts[0],pts.at(-1)),pts[0].z-pts.at(-1).z)}
}
function plan(t,c){
 const stops=c.stops;if(stops.length<2)return null;
 let list=[],fly=['Vol','Portail'].includes(c.mode);
 const alt=p=>t.at(p.x,p.y)*6+(p.level||0)*6;
 for(let i=1;i<stops.length;i++){
  const a=stops[i-1],b=stops[i],seg=path(a,b,t,c);
  if(!seg)return {fail:true};
  if(i>1)list.pop();
  seg.forEach((p,j)=>list.push({...p,z:fly?alt(a)+(alt(b)-alt(a))*j/(seg.length-1):alt(p)}))
 }
 const m=metrics(list.map(p=>({x:p.x*c.scale,y:p.y*c.scale,z:p.z})));
 const hours=c.mode==='Portail'?0:(m.length/1000/c.speed+(fly||c.mode==='Bateau'?0:m.up/600))*c.weather;
 const nights=Math.max(0,Math.ceil(hours/c.day)-1),total=hours+nights*(24-c.day)+c.pause/60;
 const a=stops[0],b=stops.at(-1),ray=line(a,b,1);
 const obstacle=ray.find((p,j)=>t.at(p.x,p.y)*6>alt(a)+c.eye+(alt(b)-alt(a))*j/(ray.length-1));
 return {...m,list,hours,total,nights,obstacle}
}
function validate(d){
 if(d.v!==1||!d.world||Object.keys(d.R).length!==13||Object.keys(d.D).length!==1166||Object.keys(d.A).length!==450||d.groups.length!==180||d.groups.some(g=>g.p.length!==3))throw Error('Corpus incomplet');
 for(const r in d.R){const t=d.m[r];if(!/^[A-Z]$/.test(r)||!d.W[r]||t.n>1024||t.m>1024||t.n*t.m!==atob(t.z).length||(t.fine&&atob(t.fine).length!==t.n*t.m)||!t.map||!t.tex)throw Error('Région invalide')}
 for(const [u,p] of Object.entries(d.D)){
  const t=d.m[p.r];
  if(!/^[A-Z]\d{3}$/.test(u)||p.uid!==u||!d.A[p.a]?.spots.includes(u)||!(p.x>=0&&p.x<=t.w&&p.y>=0&&p.y<=t.h)||p.near.some(v=>!d.D[v])||p.other.some(v=>!d.A[v]))throw Error('Repère invalide '+u)
 }
 for(const [k,a] of Object.entries(d.A))if(!d.D[a.start]||a.spots.some(u=>!d.D[u]))throw Error('Intrigue invalide '+k);
 return d
}
if(typeof module!=='undefined')module.exports={metrics,path,plan,terrain,validate,normal,line};
