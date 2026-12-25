'use strict';
function editTrip(fn){change(()=>{fn();trip.progress=0});route();panel('trip','',current!=='trip')}
function addStop(p){editTrip(()=>trip.stops.push(pos(p)))}
function applyPoint(p){
 const [kind,key]=intent.split(':');intent='';
 if(kind==='way'){editTrip(()=>trip.stops[+key]=pos(p));return}
 if(kind==='move'){
  change(()=>{s.moved[key]={x:p.x,y:p.y};trip.stops.filter(a=>a.uid===key).forEach(a=>Object.assign(a,s.moved[key]))});
  rebuild();route();detail(key)
 }
}
function action(code){
 const [k,v]=code.split(':');
 if(k==='load')return importFile(false);
 if(!ready)return;
 if(player&&!['return','pause','resume','png'].includes(k))return;
 if(['world','atlas','trip','lore','session','settings'].includes(k)){intent='';if(k==='atlas')query='';panel(k);return}
 const p=selected?get(selected):null;
 switch(k){
 case 'close':closePanel();break;
 case 'prev':{intent='';const a=historyViews.pop();if(a){
  if(a[0]==='place'){if(get(a[1]).r!==r)region(get(a[1]).r);selected=a[1]}
  panel(...a,false)
 }else closePanel();break}
 case 'region':capture();region(v);closePanel();break;
 case 'place':detail(v);break;
 case 'group':panel(k,v);break;
 case 'target':center(p);break;
 case 'home':home();break;
 case 'in':zoomBy(1.35);break;
 case 'out':zoomBy(.74);break;
 case 'north':c.yaw=0;break;
 case 'tilt':c.pitch=c.pitch>1.3?.22:c.pitch+.25;break;
 case 'forward':advance(1);break;
 case 'back':advance(-1);break;
 case 'left':c.yaw-=.34;break;
 case 'right':c.yaw+=.34;break;
 case 'pins':pins=!pins;break;
 case 'night':change(()=>s.night=!s.night);rerender();break;
 case 'reveal':
  change(()=>s.known=s.known.includes(selected)?s.known.filter(u=>u!==selected):s.known.concat(selected));rebuild();rerender();break;
 case 'ground':center(p);setMode('Marche');c.y=clamp(p.y+28,0,t.h);c.lift=(p.level||0)+3;c.pitch=.06;closePanel();break;
 case 'party':change(()=>s.party=selected);toast('Position du groupe enregistrée');break;
 case 'relocate':case 'way':intent=k==='way'?'way:'+v:'move:'+selected;toast('Touchez la nouvelle position');break;
 case 'free':addStop(focusPoint);break;
 case 'stop':addStop(p);break;
 case 'block':editTrip(()=>trip.blocks.push(pos(focusPoint)));break;
 case 'unblock':editTrip(()=>trip.blocks=[]);break;
 case 'road':if(trip.stops.length>=2)editTrip(()=>trip.road=trip.stops.slice(1).flatMap((b,i)=>line(trip.stops[i],b)));else toast('Tracez au moins deux points');break;
 case 'raise':case 'lower':change(()=>(s.edits[r]??=[]).push({...pos(focusPoint),d:k==='raise'?5:-5}));capture();region(r);closePanel();break;
 case 'custom':{
  const name=prompt('Nom du lieu');if(!name)break;
  const uid=r+'M'+Date.now();change(()=>s.custom[uid]={...pos(focusPoint),r,n:name,uid,u:'Repère ajouté par le MJ.'});rebuild();detail(uid,false);break
 }
 case 'pop':editTrip(()=>trip.stops.pop());break;
 case 'zone':change(()=>trip.zone=trip.zone===v?'':v);rerender();break;
 case 'clear':editTrip(()=>trip.stops=[]);break;
 case 'short':editTrip(()=>trip.short=!trip.short);break;
 case 'calibrate':{
  if(trip.stops.length!==2||!gap(...trip.stops)){toast('Sélectionnez deux points distincts');break}
  const n=Number(prompt('Distance horizontale réelle en km')?.replace(',','.'));if(n>0&&Number.isFinite(n))editTrip(()=>trip.scale=1000*n/gap(...trip.stops));break
 }
 case 'example':editTrip(()=>{trip.stops=data.examples[v].map(u=>pos(get(u)));trip.mode='Marche';trip.speed=4});center(trip.stops[0],205);break;
 case 'keep':if(result&&!result.fail){change(()=>trip.saved={stops:copy(trip.stops),mode:trip.mode,speed:trip.speed,short:trip.short,summary:km(result.length)+' · '+hours(result.total)});rerender()}break;
 case 'restore':if(trip.saved)editTrip(()=>Object.assign(trip,copy(trip.saved)));break;
 case 'follow':if(result?.list){let d=0,a=result.list[0];for(let b of result.list.slice(1)){
  d+=Math.hypot(gap(a,b)*trip.scale,a.z-b.z);if(d>=result.length*trip.progress/100)break;a=b}
  center(a,86);focusPoint=a}break;
 case 'bookmark':change(()=>s.bookmark={r,c:copy(c)});toast('Vue mémorisée');break;
 case 'recall':if(s.bookmark){region(s.bookmark.r);c=copy(s.bookmark.c);$('mode').value=c.mode;closePanel()}else toast('Aucun cadrage enregistré');break;
 case 'duplicate':{let name=prompt('Nom de la nouvelle table');if(name){capture();state.tables.push({...copy(s),name});switchTable(state.tables.length-1);panel('session')}break}
 case 'undo':if(undos.length){
  s=state.tables[state.index]=undos.pop();s.r=r;s.views[r]=copy(c);historyViews=[];region(r);closePanel();toast('Modification annulée')
 }else toast('Aucune édition récente');break;
 case 'export':capture();download('Table-MJ.json',new Blob([JSON.stringify({v:1,table:s})],{type:'application/json'}));break;
 case 'import':importFile(true);break;
 case 'show':
  savedCam=copy(c);player=true;document.body.classList.add('player');$('players').hidden=false;$('toast').hidden=true;
  c.mode='Terrain';c.x=t.w/2;c.y=t.h/2;c.zoom=1;rebuild();draw();break;
 case 'pause':$('pause').hidden=false;break;
 case 'resume':$('pause').hidden=true;break;
 case 'return':player=false;document.body.classList.remove('player');$('players').hidden=true;c=savedCam;rebuild();break;
 case 'png':draw();screenMap.toBlob(b=>{if(b)download('Territoires.png',b)},'image/png');break
 }
 refresh()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');if(b){action(b.dataset.do);return}
 const profile=e.target.closest('#profile');if(profile&&result?.list){
  const box=profile.getBoundingClientRect();focusPoint=result.list[clamp(Math.round((e.clientX-box.left)/box.width*(result.list.length-1)),0,result.list.length-1)];refresh()
 }
});
document.addEventListener('input',e=>{
 const {id,value}=e.target;
 if(!data)return;
 const key=id==='notes'?get(param).a:param;
 if(['journal','notes','localnote'].includes(id)){
  if(e.target.dataset.changed!=='yes'){change(()=>{});e.target.dataset.changed='yes'}
  if(id==='journal')s.log=value;else s.notes[key]=value;save()
 }
});
document.addEventListener('change',e=>{
 const {id,value:v}=e.target;
 if(!data)return;
 switch(id){
 case 'region':capture();region(v);closePanel();historyViews=[];break;
 case 'mode':setMode(v);break;
 case 'table':capture();switchTable(v);panel('session');break;
 case 'progress':change(()=>s.progress[get(param).a]=v);break;
 case 'date':change(()=>s.date=v);break;
 case 'quality':change(()=>s.q=+v);rebuild();requestAnimationFrame(rerender);break;
 case 'weather':change(()=>s.weather=+v);route();break;
 case 'travel':editTrip(()=>{trip.mode=v;trip.speed=modes[v]||1});break;
 case 'advance':change(()=>trip.progress=+v);rerender();action('follow');break;
 case 'speed':case 'day':case 'start':case 'pauseMin':case 'eye':case 'scale':{
  const key=id==='pauseMin'?'pause':id;
  editTrip(()=>trip[key]=clamp(+v||0,['start','pause','eye'].includes(id)?0:.1,({day:24,start:23.99})[key]||100000));break
 }
 }
});
const embedded=$('pack').textContent.trim();
if(embedded)boot(JSON.parse(embedded));
else{
 database().then(o=>{if(o)boot(o)}).catch(()=>{$('intro').textContent='Ouvrez votre fichier .aex pour cette session.'});
 if(location.protocol!=='file:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>toast('Cache hors ligne indisponible'))
}
