'use strict';
const $=id=>document.getElementById(id),copy=o=>JSON.parse(JSON.stringify(o));
const screenMap=$('screen'),ctx=screenMap.getContext('2d'),storageKey='aussirath.explorer.1';
let data,records,state,s,r,t,c,tex,original,engine,view,trip,result,places,selected='',current='',historyViews=[],undos=[],intent='',pins=true,player=false,ready=false,focusPoint=null;
let tt;
function toast(msg){if(player)return;$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,3400)}
function save(){
 try{localStorage.setItem(storageKey,JSON.stringify(state))}
 catch{toast('Sauvegarde locale indisponible. Exportez votre table.')}
}
function change(fn){
 undos.push(copy(s));if(undos.length>30)undos.shift();fn();s.updated=new Date().toISOString();save()
}
function session(seed){
 return {notes:{},progress:{},moved:{},custom:{},views:{},trips:{},edits:{},weather:1,night:false,q:1,...copy(seed)}
}
function defaults(){
 return {mode:'Marche',speed:4,day:8,start:8,pause:0,eye:1.7,scale:50,stops:[],blocks:[],road:[],short:false,progress:0}
}
function local(p){return {...p,...s.moved[p.uid]}}
function get(u){return local(data.D[u]||s.custom[u])}
function pos(p){return {x:p.x,y:p.y,level:p.level||0,uid:p.uid,n:p.n}}
function route(){trip.weather=s.weather;result=plan(t,trip);focusPoint=null;refresh()}
function rebuild(){
 places=[...records,...Object.values(s.custom)].filter(p=>p.r===r&&!p.ext&&(!player||s.known.includes(p.uid))).map(local);
 places.sort((a,b)=>score(b)-score(a));
 function score(p){return (s.known.includes(p.uid)?8:0)+(p.kind?4:0)+(p.known?2:0)+(p.p===Number(p.uid.slice(1))?1:0)}
 if(engine&&ready&&!player)engine.build(t,r,places,s.q);
 refresh()
}
function home(){
 c={x:t.w*.50,y:t.h*.51,pitch:1.12,yaw:0,dist:Math.max(t.h*1.14,t.w*$('view').clientHeight/Math.max(1,$('view').clientWidth)*1.09),lift:0,zoom:1,mode:engine?'Relief':'Terrain'};
 if(!engine)c.mode='Terrain';$('mode').value=c.mode;refresh()
}
function region(key){
 ready=false;r=s.r=key;selected='';intent='';$('region').value=r;
 t=terrain(data.m[r],s.edits[r]);trip=s.trips[r]??=defaults();
 tex=new Image();original=new Image();
 const img=tex;
 img.onload=()=>{if(tex!==img)return;ready=true;
  if(engine)try{engine.load(t,img)}catch(e){engine=null;c.mode='Terrain';toast('Rendu en plan activé')}
  rebuild()
 };
 original.onload=refresh;
 tex.src='data:image/jpeg;base64,'+t.tex;original.src='data:image/jpeg;base64,'+t.map;
 home();if(s.views[r])c=copy(s.views[r]);if(!engine&&c.mode!=='Carte')c.mode='Terrain';
 $('mode').value=c.mode;rebuild();route();save()
}
function boot(d){
 data=validate(d);records=Object.values(data.D);
 try{state=JSON.parse(localStorage.getItem(storageKey))}catch{}
 if(!state?.tables?.length||state.v!==1)state={v:1,index:0,tables:d.sessions.map(session)};
 s=state.tables[state.index];$('welcome').hidden=true;$('root').hidden=false;
 $('region').replaceChildren(...Object.entries(d.R).map(([k,n])=>new Option(n,k)));
 try{engine=renderer($('gl'))}catch(e){console.warn(e)}
 if(!engine)toast('WebGL indisponible. La carte et les mesures restent disponibles.');
 region(s.r);
 if(!s.views[r]&&s.party){center(get(s.party),365);c.pitch=.84;c.y=clamp(c.y-45,0,t.h)}
}
function database(value){
 return new Promise((ok,no)=>{
  const db=indexedDB.open('aussirath-packs',1);
  db.onupgradeneeded=()=>db.result.createObjectStore('local');
  db.onerror=()=>no(db.error);
  db.onsuccess=()=>{
   const tx=db.result.transaction('local',value?'readwrite':'readonly'),store=tx.objectStore('local'),req=value?store.put(value,1):store.get(1);
   tx.oncomplete=()=>{db.result.close();ok(req.result)};tx.onabort=()=>no(tx.error)
  }
 })
}
function download(name,blob){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function importFile(isSave){
 const input=$('file');input.value='';
 input.onchange=async()=>{
  if(!input.files.length)return;
  try{
   const o=JSON.parse(await input.files[0].text(),(k,v)=>['__proto__','constructor','prototype'].includes(k)?undefined:v);
   if(isSave){
    const v=o.table;if(o.v!==1||!v||!data.R[v.r]||typeof v.name!=='string'||!Array.isArray(v.known)||![0,1,2].includes(v.q)||!v.trips)throw Error('Table invalide');
    for(let k in v.trips){const p=v.trips[k],m=data.m[k];if(!m||!modes.hasOwnProperty(p.mode)||!(p.scale>0)||p.stops.length>500||!p.stops.every(a=>a.x>=0&&a.x<=m.w&&a.y>=0&&a.y<=m.h))throw Error('Trajet invalide')}
    v.name+=' · import';state.tables.push(session(v));switchTable(state.tables.length-1)
   }else{
    validate(o);if(!Array.isArray(o.sessions)||!o.sessions.length)throw Error('Tables manquantes');
    if(data&&!confirm('Remplacer le corpus local en conservant les sauvegardes ?'))return;
    try{await database(o)}catch{toast('Atlas disponible pour cette ouverture uniquement.')}
    if(data){data=o;records=Object.values(o.D);region(s.r);closePanel()}else boot(o)
   }
  }catch(e){alert('Lecture impossible. '+e.message)}
 };
 input.click()
}
function switchTable(i){
 state.index=Number(i);s=state.tables[i];undos=[];historyViews=[];closePanel();region(s.r);
 if(!s.views[r]&&s.party)center(get(s.party),300)
}
function capture(){
 if(!data||player)return;
 s.views[r]=copy(c);save()
}
addEventListener('pagehide',capture);
document.addEventListener('visibilitychange',()=>{if(document.hidden)capture();else refresh()});
