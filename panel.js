'use strict';
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const btn=(a,n,k='')=>'<button class="'+k+'" data-do="'+esc(a)+'">'+esc(n)+'</button>';
const row=(...v)=>'<div class="row">'+v.join('')+'</div>';
const item=(a,n,h='')=>'<button class="item" data-do="'+esc(a)+'"><b>›</b><small>'+esc(h)+'</small>'+esc(n)+'</button>';
const tag=n=>'<small>'+esc(n)+'</small>',title=n=>'<h2>'+esc(n)+'</h2>',sub=n=>'<h3>'+esc(n)+'</h3>',para=n=>'<p>'+esc(n)+'</p>';
const hint=n=>'<p class="secondary">'+esc(n)+'</p>',box=n=>'<div class="box">'+n+'</div>';
const fold=(n,v)=>'<details><summary>'+esc(n)+'</summary>'+v+'</details>';
const opts=(id,obj,value)=>'<select aria-label="'+id+'" id="'+id+'">'+Object.entries(obj).map(([v,n])=>'<option value="'+esc(v)+'" '+(String(v)===String(value)?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select>';
const field=(id,n,v)=>'<label>'+esc(n)+'<input type="number" step="any" id="'+id+'" value="'+esc(v)+'"></label>';
const memo=(id,v)=>'<textarea id="'+id+'" placeholder="Vos notes privées…">'+esc(v)+'</textarea>';
const spot=u=>item('place:'+u,get(u).n,(s.known.includes(u)?'◆ ':'')+u+' · '+(get(u).a||'MJ'));
const arc=k=>item('place:'+data.A[k].start,data.A[k].title,k+' · '+(s.progress[k]||'À ouvrir'));
const search='<input type="search" id="search" autocomplete="off" placeholder="Lieu, code, intrigue, PNJ…"><div id="results"></div>';
let param='',query='',savedCam;
function find(q){
 query=q;let z=normal(q),hits=[...records,...Object.values(s.custom)].filter(p=>z?normal([p.uid,p.n,p.g,p.name,p.a,p.title,p.en,p.wow].join(' ')).includes(z):p.r===r);
 $('results').innerHTML=hint(hits.length+' fiches · '+(z?'tous les territoires':data.R[r]))+hits.map(p=>spot(p.uid)).join('')+(z?data.groups.filter(g=>normal([g.n,...g.p.map(v=>v[0])].join(' ')).includes(z)).map(g=>item('group:'+g.i,g.n,'Communauté')).join(''):'')
}
function closePanel(){current='';intent='';$('panel').hidden=true;refresh()}
function detail(u,move=true){
 const p=get(u);if(p.r!==r)region(p.r);
 selected=u;if(move&&!p.ext)center(p);panel('place',u);refresh()
}
function rerender(){panel(current,param,false)}
function panel(k,arg='',remember=true){
 if(!k)return;
 if(remember&&current&&(current!==k||param!==arg))historyViews.push([current,param]);
 current=k;param=arg;$('panel').hidden=false;
 const labels={world:'Monde',atlas:'Index',place:'Lieu',cluster:'Sous-lieux',lore:'Chroniques',group:'Communauté',trip:'Voyage',session:'Journal',settings:'Options',point:'Cartographie'};
 $('section').textContent=labels[k];const b=$('body'),scroll=b.scrollTop;let v='';
 if(k==='world')v=title('Les terres du Nord')+'<img alt="Carte générale" src="data:image/jpeg;base64,'+data.world+'">'+hint('Sélectionnez un territoire pour ouvrir sa maquette locale.')+Object.entries(data.R).map(([id,n])=>item('region:'+id,n,records.filter(p=>p.r===id).length+' fiches')).join('');
 if(k==='atlas')v=title('Atlas des lieux')+search;
 if(k==='cluster')v=title('Même emplacement')+hint('Ces fiches partagent une position ou un accès.')+arg.split(',').map(spot).join('');
 if(k==='place'){
  const p=get(arg),a=p.a,known=s.known.includes(arg);
  v=tag(arg+'   /   '+(p.g||data.R[r]))+title(p.n)+hint(p.ext?'Renvoi extérieur':(p.layer||'Surface')+'   ·   '+Math.round(p.x)+' / '+Math.round(p.y)+' px   ·   '+(s.moved[arg]?'corrigé par le MJ':p.known?'repère de l’atlas':'proposition locale'));
  if(p.ext)v+=item('region:'+p.ext,data.R[p.ext],'Voir la région');
  else v+=row(btn('target','Centrer'),btn('stop','+ Étape','gold'),btn('reveal',known?'◆ Révélé':'◇ Révéler'))+row(btn('ground','Approche'),btn('party','Placer le groupe'),btn('relocate','Déplacer'));
  if(p.link)v+=item('place:'+p.link,data.R[p.link[0]],'Passage frontalier');
  v+=para(p.u);
  if(a){
   v+=tag('Intrigue   /   '+a)+sub(p.title)+'<blockquote>'+esc(p.ask)+'</blockquote>'+tag('Objectif')+para(p.goal)+opts('progress',Object.fromEntries(['À ouvrir','Acte I','Acte II','Acte III','Acte IV','En suspens','Résolue','Écartée'].map(x=>[x,x])),s.progress[a]||'À ouvrir');
   v+=box(tag('I    ·    Amorce')+para(p.hook))+fold('II    ·    Indices et vérités',para(p.reveals))+fold('III    ·    Bascule et enjeux',para(p.turn)+para(p.bet))+fold('IV    ·    Issue possible',para(p.win))+fold('Sans intervention',para(p.lose));
   v+=sub('Suivi de l’intrigue')+memo('notes',s.notes[a])+hint('Notes et progression communes à toutes les entrées de '+a+'.');
   v+=fold('Autres entrées et lieux proches',[...new Set([...data.A[a].spots,...p.near])].filter(u=>u!==arg).map(spot).join(''))+fold('Intrigues liées',p.other.map(arc).join(''))+fold('Repère WoW · MJ',para(p.wow+' · '+p.en)+para(p.ref));
  }
  v+=sub('Journal du lieu')+memo('localnote',s.notes[arg])
 }
 if(k==='lore'){
  const a=data.W[r];v=tag(data.R[r])+title(a.title)+a.parts.map((v,i)=>fold('Acte '+['I','II','III','IV'][i],para(v))).join('')+a.ids.map(arc).join('');
  const groups=data.groups.filter(g=>g.t.includes(r)||g.k===r);
  v+=sub('Communautés')+fold('Présentes dans la région · '+groups.length,groups.map(g=>item('group:'+g.i,g.n)).join(''))+fold('Répertoire complet · '+data.groups.length,data.groups.map(g=>item('group:'+g.i,g.n)).join(''));
  v+=sub('Intrigues régionales')+Object.keys(data.A).filter(a=>a[0]===r).map(arc).join('')+sub('Aide à la maîtrise')+data.G.map(([n,x])=>fold(n,para(x))).join('')
 }
 if(k==='group'){
  const g=data.groups.find(g=>g.i==arg);v=title(g.n)+para(g.a)+box(tag('À long terme')+para(g.g))+g.p.map(([n,d,prop])=>sub(n)+tag(prop?'Proposition':'Portrait')+para(d)).join('')+fold('Origines WoW · MJ',para(g.w)+para(g.h))
 }
 if(k==='trip')v=tripPanel();
 if(k==='session')v=title('Tables de jeu')+opts('table',state.tables.map(a=>a.name),state.index)+row(btn('duplicate','Dupliquer'),btn('undo','Annuler l’édition'))+row(btn('export','Exporter la table','gold'),btn('import','Importer'))+hint('Sauvegarde automatique sur cet appareil. Exportez régulièrement une copie privée.')+'<label>Date<input type="date" id="date" value="'+esc(s.date)+'"></label>'+sub('Bilan et suites')+memo('journal',s.log)+row(btn('bookmark','Garder la vue'),btn('recall','Revoir la vue'))+(s.party?item('place:'+s.party,get(s.party).n,'Position du groupe'):'')+sub('Découvertes')+s.known.map(spot).join('')+sub('Intrigues suivies')+Object.keys(s.progress).filter(a=>data.A[a]).map(arc).join('');
 if(k==='settings')v=title('Carnet de navigation')+tag(t.hd?'Terrain HD · 16 bits':'Atlas classique')+hint('Surface de rendu 3D · '+$('gl').width+' × '+$('gl').height+' px')+opts('quality',['Économie','Retina','Haute définition'],s.q)+row(btn('night',s.night?'Lever du jour':'Tombée de la nuit'),btn('home','Vue générale'))+tag('Conditions de voyage')+opts('weather',{'1':'Clair','1.25':'Brume · +25 %','1.6':'Tempête · +60 %'},s.weather)+sub('Commandes')+para('Glissez pour déplacer le terrain. Pincez pour zoomer, tournez à deux doigts ou glissez avec Maj pour orienter la vue. En marche ou en survol, glissez pour regarder autour de vous.')+para('Avancez avec les flèches ou ZQSD. En survol, + et − règlent l’altitude. H rétablit la vue d’ensemble.')+para('Maintenez un point pour créer un lieu, corriger une hauteur ou interdire un passage. Les corrections restent propres à la table.')+hint('Géographie interprétée. Les bâtiments sont des maquettes symboliques. Le mode Carte reprend la source. Seule l’image PNG du mode Joueurs peut être partagée.')+btn('load','Actualiser l’atlas privé');
 if(k==='point')v=title('Point libre')+hint(Math.round(focusPoint.x)+' / '+Math.round(focusPoint.y)+' px')+row(btn('free','+ Étape'),btn('custom','Créer un lieu'))+row(btn('block','Fermer le passage'),btn('raise','Relief +'),btn('lower','Relief −'))+btn('undo','Annuler l’édition');
 b.innerHTML=v;if(k==='atlas'){$('search').value=query;find(query);$('search').oninput=e=>find(e.target.value)}
 b.scrollTop=remember?0:scroll;
 document.querySelectorAll('nav button').forEach(el=>el.classList.toggle('on',el.dataset.do===k));refresh()
}
function km(m){return (m/1000).toFixed(2).replace('.',',')+' km'}
function hours(h){let m=Math.round(h*60);return Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')}
function tripPanel(){
 const p=result;
 let v=tag('Estimation · '+trip.scale.toFixed(1)+' m / px')+title('Itinéraire')+hint('Touchez le terrain pour ajouter une étape libre ou ouvrez une fiche puis « + Étape ».')+opts('travel',Object.fromEntries(Object.keys(modes).map(k=>[k,k])),trip.mode);
 v+=trip.stops.map((p,i)=>item('way:'+i,p.n||'Point libre',i+1+'    ·    Modifier la position')).join('');
 v+=row(btn('pop','Retirer'),btn('clear','Effacer'),btn('short',trip.short?'Au plus court':'Favoriser les pentes douces'));
 if(p?.fail)v+=box('Aucun passage trouvé sur la grille. Vérifiez le rivage, les niveaux et les fermetures. Le mode Libre suit vos indications.');
 if(trip.stops.length>=2){
  v+=row(btn('zone:circle','Rayon',trip.zone==='circle'?'on':''),btn('zone:poly','Surface',trip.zone==='poly'?'on':''));
  if(trip.zone==='circle'){
   const rad=gap(trip.stops[0],trip.stops[1])*trip.scale;v+=hint('Rayon A–B '+km(rad)+' · '+(Math.PI*rad*rad/1e6).toFixed(2)+' km²')
  }
  if(trip.zone==='poly'){
   const area=trip.stops.reduce((s,p,i,l)=>{let b=l[(i+1)%l.length];return s+p.x*b.y-p.y*b.x},0);v+=hint(trip.stops.length<3?'Ajoutez un troisième point.':'Surface plane '+(Math.abs(area)*trip.scale**2/2e6).toFixed(2)+' km²')
  }
 }
 if(p&&!p.fail){
  const eta=(trip.start+p.total),max=Math.max(1,...p.list.map(a=>a.z));
  const graph=p.list.map((a,i)=>[(i*300/(p.list.length-1)).toFixed(2),(81-a.z/max*74).toFixed(2)].join(',')).join(' ');
  v+=box(tag('Parcours estimé')+sub(km(p.length)+'   ·   '+hours(p.hours))+para('Arrivée J+'+Math.floor(eta/24)+' à '+hours(eta%24)+'\n'+p.nights+' bivouac(s) · total '+hours(p.total)))+hint('Horizontal cumulé '+km(p.flat)+' · Direct 3D '+km(p.direct)+'\nMontée '+Math.round(p.up)+' m · Descente '+Math.round(p.down)+' m · Pente max. '+Math.round(p.max*100)+' %');
  v+='<svg id="profile" viewBox="0 0 300 88" style="background:#0b1c23"><polygon points="0,85 '+graph+' 300,85" fill="#32636c"/><polyline points="'+graph+'" fill="none" stroke="#f1c47d" stroke-width="2"/></svg>'+hint('Profil par échantillon · sommet '+Math.round(max)+' m · touchez la courbe pour situer un point.');
  v+=tag('Progression du groupe · '+trip.progress+' %')+'<input type="range" min="0" max="100" id="advance" value="'+trip.progress+'">'+hint('Reste ≈ '+km(p.length*(1-trip.progress/100)))+btn('follow','Vue du groupe');
  v+=sub('Visée entre les extrémités')+para(p.obstacle?'Relief bloquant à '+km(gap(p.obstacle,trip.stops[0])*trip.scale):'Dégagée selon le relief seul.')+hint('Hors végétation, bâtiments et météo.');
  v+=fold('Situations à moins de 1 km',places.filter(d=>d.a&&p.list.some(q=>gap(q,d)*trip.scale<=1000)).map(d=>spot(d.uid)).join('')||'Aucune fiche proche.')
 }
 v+=row(field('speed','Vitesse en km/h',trip.speed),field('day','Heures par jour',trip.day),field('start','Départ en h décimales',trip.start),field('pauseMin','Pauses en minutes',trip.pause),field('eye','Hauteur des yeux (m)',trip.eye),field('scale','Mètres par pixel',trip.scale));
 v+=hint('Hypothèses modifiables. Chaque montée de 600 m ajoute une heure par voie terrestre. La météo multiplie le temps de déplacement. En mode Libre, le tracé ignore les obstacles.')+row(btn('calibrate','Caler sur 2 points'),btn('road','Ouvrir mon tracé'),btn('unblock','Rouvrir les passages'))+row(btn('keep','Retenir ce trajet'),btn('restore','Reprendre le trajet'));
 if(trip.saved)v+=hint('Trajet retenu · '+trip.saved.summary);
 if(data.examples?.[0][0][0]===r)v+=sub('Comparaison')+data.examples.map((a,i)=>item('example:'+i,a.map(u=>data.D[u].n).join(' → '))).join('');
 return v
}
