import * as C from './career.js?v=27-10.4';
import * as Club from './club-progress-27.js?v=27-fluido';
import { clubViews } from './club-views-27.js?v=27-menus104';

const $=q=>document.querySelector(q), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>new Intl.NumberFormat('es-EC').format(n);
const paths={home:'<path d="m3 10 9-7 9 7v10H4V10"/><path d="M9 20v-7h6v7"/>',team:'<path d="m8 3-6 4 3 6 3-2v10h8V11l3 2 3-6-6-4c-1 4-7 4-8 0Z"/>',market:'<path d="M4 7h15l-4-4M20 17H5l4 4"/><path d="M19 7v5M5 17v-5"/>',globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-5 5-5 13 0 18 5-5 5-13 0-18Z"/>',trophy:'<path d="M8 3h8v8a4 4 0 0 1-8 0V3Z"/><path d="M8 5H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4m-4 3v5m-4 0h8"/>',stadium:'<ellipse cx="12" cy="9" rx="10" ry="5"/><path d="M2 9v7c0 6 20 6 20 0V9M6 8v3m4-5v5m4-5v5m4-3v3"/>',arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',play:'<path fill="currentColor" stroke="none" d="m7 3 14 9-14 9z"/>',settings:'<path d="m10 3-1 3-3 1-3 2 1 4-1 3 3 2 3 1 1 3h4l1-3 3-1 3-2-1-3 1-4-3-2-3-1-1-3z"/><circle cx="12" cy="12" r="3"/>',chart:'<path d="M4 20h17M7 16v-4m5 4V6m5 10v-7"/>',ball:'<circle cx="12" cy="12" r="9"/><path d="m12 7 5 4-2 6H9l-2-6 5-4Zm0-4v4m9 4h-4m-2 6 2 3m-8-3-2 3M3 11h4"/>',spark:'<path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>',save:'<path d="M5 3h12l4 4v14H3V3h2ZM7 3v6h10V3M7 21v-8h10v8"/>',history:'<path d="M4 5v5h5M4 10a8 8 0 1 1 0 7m8-9v5l3 2"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',check:'<path d="m4 12 5 5L20 6"/>',lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>'};
Object.assign(paths,{
  bolt:'<path d="m14 2-9 12h7l-1 8 8-12h-7z"/>',
  target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 11v2"/>',
  coin:'<circle cx="12" cy="12" r="8"/><path d="M9 15l3-6 3 6m-5-2h4"/>',
  health:'<path d="M9 4h6v5h5v6h-5v5H9v-5H4V9h5z"/>',
});
const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name]||paths.ball}</svg>`;
let players=[],byId=new Map(),countryCodes={},portraits=new Set(),s,page='home',selectedSlot=null,match=null,saveFailed=false;
let marketView='offers',loadingMatch=false,pauseAfterLoading=false,savedRaw=null,saveConflict=false;
let showReserves=false,taskPeriod='daily',trainingPlayer='',recruitPosition='';
let matchPlan={kind:'league',key:''};
let fixtureFilter='upcoming';
let filters={query:'',pos:'',country:'',rating:'',sort:'overall',page:1};
const nav=[
  ['home','Inicio','home'], ['league','Carrera','trophy'], ['team','Plantilla','team'],
  ['market','Fichajes','market'], ['rivals','Rivales','chart'], ['challenges','Desafíos','target'],
  ['stadium','Mi club','stadium'],
];
const extraPages=['catalogue','cups','scenarios','rewards','history','training'];
const pageParent={catalogue:'market',cups:'league',scenarios:'league',rewards:'challenges',history:'league',training:'stadium'};
const competitionPages=[['league','Liga'],['cups','Copas'],['scenarios','Escenarios'],['history','Resultados']];
$('#navigation').innerHTML=nav.map(([id,label,i])=>`<button class="nav-item ${id==='home'?'active':''}" data-nav="${id}" aria-label="${label}">${icon(i)}<span>${label}</span></button>`).join('');
$('#settings').innerHTML=icon('settings');
$('#settings').onclick=showSettings;$('#data-info').onclick=showData;
function toast(message,error=false){const el=$('#toast');el.textContent=message;el.className='show'+(error?' error':'');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.className='',4200);}
function persist(value=s){
  try{
    if(localStorage.getItem(C.SAVE_KEY)!==savedRaw){
      saveConflict=true;saveFailed=true;$('#save-status').textContent='Partida en otra pestaña';
      toast('La partida cambió en otra pestaña. Recarga para seguir.',true);return false;
    }
    const updated=JSON.stringify(value);
    localStorage.setItem(C.SAVE_KEY,updated);savedRaw=updated;saveFailed=false;
    $('#save-status').innerHTML='<i></i> Partida guardada';return true;
  } catch{
    saveFailed=true;$('#save-status').textContent='Sin guardado';
    toast('El navegador no permite guardar. Descarga una copia en Configuración.',true);return false;
  }
}
function profileSnapshot(){
  if(!s||saveConflict||!savedRaw)return null;
  const saved=JSON.parse(savedRaw);
  return {after:AuraProfileAdjustments.revision(saved,AuraProfiles.username()),inventory:{coins:saved.coins,players:saved.roster.map(id=>{
    const player=Club.effectivePlayer(saved,byId.get(id));
    return {id,name:player.name,rating:player.overall};
  })}};
}
function removeProfilePlayer(next,id){
  if(!next.roster.includes(id))return false;
  const slot=next.lineup.indexOf(id),role=C.FORMATIONS[next.formation][slot];
  const available=next.roster.filter(key=>key!==id&&!next.lineup.includes(key));
  let replacement=slot<0?null:available.sort((a,b)=>C.fits(byId.get(b),role)-C.fits(byId.get(a),role)||byId.get(b).overall-byId.get(a).overall)[0];
  if(slot>=0&&!replacement){
    const fallback=players.find(player=>player.overall<=65&&C.fits(player,role)===3&&!next.roster.includes(player.id));
    if(!fallback)throw Error('No hay un suplente para este puesto.');
    replacement=fallback.id;
    next.roster.push(replacement);
    next.watchlist=next.watchlist.filter(key=>key!==replacement);
  }
  next.roster=next.roster.filter(key=>key!==id);
  if(slot>=0)next.lineup[slot]=replacement;
  next.clubProgress.bench=next.clubProgress.bench.filter(key=>key!==id&&key!==replacement);
  delete next.clubProgress.training[id];
  delete next.clubProgress.condition[id];
  return true;
}
function applyProfileCommands(commands){
  if(!s||saveConflict||match||loadingMatch)return false;
  const result=AuraProfileAdjustments.apply(s,commands,removeProfilePlayer,AuraProfiles.username());
  if(!result||!persist(result.club))return false;
  Object.assign(s,result.club);
  $('#wallet').textContent=fmt(s.coins);
  if(result.removed){if(page==='team')render();toast('Jugadores retirados: '+result.removed+'.');}
  if(result.deducted)toast('Ajuste del creador · −'+fmt(result.deducted)+' monedas.');
  return true;
}
function go(id){
  if(!s||(!nav.some(item=>item[0]===id)&&!extraPages.includes(id)))return;
  page=id;selectedSlot=null;render();window.scrollTo({top:0,behavior:'auto'});
  $('#content').focus({preventScroll:true});
}
function heading(kicker,title,subtitle='',right=''){return `<div class="page-heading"><div><span class="eyebrow">${kicker}</span><h1>${title}</h1>${subtitle?`<p class="subtext">${subtitle}</p>`:''}</div>${right}</div>`;}
const btn=(label,action,primary=false,extra='')=>`<button type="button" class="btn${primary?' primary':''}" data-action="${action}" ${extra}>${label}</button>`;
const arrow=()=>icon('arrow');
function flag(country){let code=countryCodes[country];if(code)return [...code.toUpperCase()].map(c=>String.fromCodePoint(127397+c.charCodeAt(0))).join('');return country.slice(0,3).toUpperCase();}
function portrait(p){return portraits.has(p.id)?`./dream/assets/portraits/${p.id}.webp`:`https://ratings-images-prod.pulse.ea.com/FC25/full/player-portraits/p${p.id}.png?padding=0.7`;}
function getPlayer(id){
  const base=byId.get(id);
  return base ? Club.effectivePlayer(s,base) : null;
}
const posLabel=p=>C.positions(p).map(x=>C.POSITION_ES[x]||x).join(' / ');
function card(p,{compact=false,context='market',captain=false}={}){
  const owned=s.roster.includes(p.id), offered=s.market.includes(p.id);
  const color=p.overall>=87?'blue':p.overall>=80?'':p.overall>=70?'silver':'dark';
  const bottom=captain?'<span class="card-owned">ELEGIR CAPITÁN · GRATIS</span>':owned?'<span class="card-owned">EN TU CLUB</span>':context==='catalogue'&&!offered?'<span>CONTACTAR · 200</span>':`<span class="coin">A</span> ${fmt(C.price(p))}`;
  return `<button class="player-card ${color}${compact?' compact':''}" data-player="${esc(p.id)}" ${captain?'data-captain="true"':''} aria-label="${esc(p.name)}, ${p.overall} de media, ${esc(posLabel(p))}"><div class="card-top"><span class="card-rating">${p.overall}</span><span class="card-pos">${C.POSITION_ES[C.positions(p)[0]]||C.positions(p)[0]}</span><span class="card-nationality" title="${esc(p.country)}">${flag(p.country)}</span><span class="card-mark">AURA</span><img class="card-photo" src="${portrait(p)}" alt="" loading="lazy" data-fallback="portrait"></div><div class="card-content"><div class="card-name">${esc(p.name)}</div><div class="card-club">${esc(p.club)}</div><div class="card-stats">${[['VEL',p.pace],['TIR',p.shooting],['PAS',p.passing],['REG',p.dribbling],['DEF',p.defending],['FÍS',p.physical]].map(([k,v])=>`<span>${k} <b>${v||'—'}</b></span>`).join('')}</div></div><div class="card-price">${bottom}</div></button>`;
}
document.addEventListener('error',e=>{const el=e.target;if(el instanceof HTMLImageElement&&el.dataset.fallback){el.removeAttribute('data-fallback');el.src='./dream/assets/player-silhouette.svg';}},true);
const views=clubViews({
  state:()=>s, player:getPlayer, esc, fmt, icon, heading, btn, card, portrait,
  slot:()=>selectedSlot, reserves:()=>showReserves, marketView:()=>marketView,
  position:()=>recruitPosition, trainingPlayer:()=>trainingPlayer, period:()=>taskPeriod,
  fixtureFilter:()=>fixtureFilter,
});
function render(){
  const p=s.clubProgress;
  Club.refreshWindows(s);
  $('#wallet').textContent=fmt(s.coins);
  $('#token-wallet').textContent=fmt(p.tokens);
  $('#club-title').textContent=s.clubName;
  $('#club-subtitle').textContent=C.DIVISIONS[s.division-1]+' · Temporada '+s.season;
  $('#club-mark').textContent=Array.from(s.clubName.trim()).filter(char=>/\p{L}|\p{N}/u.test(char)).slice(0,2).join('').toUpperCase()||'AD';
  $('#club-mark').style.setProperty('--kit',Club.KITS[p.kit].colors[0]);
  const activeParent=pageParent[page]||page;
  $('#navigation').querySelectorAll('[data-nav]').forEach(el=>{
    const active=el.dataset.nav===activeParent;
    el.classList.toggle('active',active);
    if(active)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
  });
  const warning=saveConflict?'<div class="save-warning">Tu partida cambió en otra pestaña. <button class="btn" data-action="reload">Recargar</button></div>':
    saveFailed?'<div class="save-warning">El guardado no está disponible. Puedes descargar una copia desde Configuración.</div>':'';
  const sectionNav=activeParent==='league'?'<nav class="dream-section-nav" aria-label="Competiciones">'+competitionPages.map(([id,label])=>
    `<button data-nav="${id}" ${page===id?'aria-current="page"':''}>${label}</button>`).join('')+'</nav>':'';
  $('#content').innerHTML=warning+sectionNav+(page==='catalogue'?renderCatalogue():views[page]());
  if(page==='catalogue')bindCatalogue();
}
function renderCatalogue(){return heading('EL TALENTO NO TIENE FRONTERAS','Jugadores del mundo',`${fmt(players.length)} jugadores de la base FC 26 · No incluye a todos los futbolistas del mundo.`)+`<div class="filter-bar"><div class="search-field">${icon('search')}<input id="player-search" type="search" placeholder="Busca a Lamine, Messi, Caicedo…" aria-label="Buscar jugador" value="${esc(filters.query)}" autocomplete="off"></div><select id="position-filter" aria-label="Filtrar por posición"><option value="">Todas las posiciones</option>${Object.entries(C.POSITION_ES).map(([key,value])=>`<option value="${key}" ${filters.pos===key?'selected':''}>${value}</option>`).join('')}</select><select id="country-filter" aria-label="Filtrar por país"><option value="">Todos los países</option>${[...new Set(players.map(p=>p.country))].sort().map(country=>`<option value="${esc(country)}" ${filters.country===country?'selected':''}>${esc(country)}</option>`).join('')}</select><select id="rating-filter" aria-label="Filtrar por media"><option value="">Todas las medias</option>${[[85,'85+ · Estrellas'],[80,'80+ · Oro'],[70,'70+ · Plata']].map(([v,l])=>`<option value="${v}" ${filters.rating==v?'selected':''}>${l}</option>`).join('')}</select></div><div class="filter-results"><span id="result-count"></span><select id="sort-filter" aria-label="Ordenar jugadores"><option value="overall" ${filters.sort==='overall'?'selected':''}>Mayor media</option><option value="price" ${filters.sort==='price'?'selected':''}>Menor precio</option><option value="name" ${filters.sort==='name'?'selected':''}>Nombre A–Z</option></select></div><div id="catalogue-cards" class="cards-grid"></div><div id="catalogue-pages" class="pagination"></div><p class="hint">Contactar cuesta 200 monedas y añade al jugador a una oferta del mercado. Su fichaje se paga aparte. Fotografía no disponible en todos los casos. <button class="text-button" data-action="data-info">Ver fuentes y fecha ↗</button></p>`;}
function normal(v){return v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
function bindCatalogue(){
  $('#player-search').oninput=e=>{filters.query=e.target.value;filters.page=1;drawCatalogue();};
  for(const [id,key] of [['position-filter','pos'],['country-filter','country'],['rating-filter','rating'],['sort-filter','sort']])$('#'+id).onchange=e=>{filters[key]=e.target.value;filters.page=1;drawCatalogue();};
  drawCatalogue();
}
function drawCatalogue(){
  const query=normal(filters.query.trim()),q=query.split(/\s+/).filter(Boolean);
  let result=players.filter(p=>(!filters.pos||C.positions(p).includes(filters.pos))&&(!filters.country||p.country===filters.country)&&(!filters.rating||p.overall>=Number(filters.rating))&&(!q.length||q.every(t=>p.search.includes(t))));
  if(filters.sort==='price')result.sort((a,b)=>C.price(a)-C.price(b));else if(filters.sort==='name')result.sort((a,b)=>a.name.localeCompare(b.name));
  const pages=Math.max(1,Math.ceil(result.length/20));filters.page=Math.min(filters.page,pages);
  $('#result-count').textContent=`${fmt(result.length)} ${result.length===1?'jugador encontrado':'jugadores encontrados'}`;
  $('#catalogue-cards').innerHTML=result.length?result.slice((filters.page-1)*20,filters.page*20).map(p=>card(p,{context:'catalogue'})).join(''):'<div class="empty-state" style="grid-column:1/-1"><h2>SIN RESULTADOS</h2><p>Prueba otro nombre o elimina un filtro.</p><button class="btn" data-action="clear-filters" style="margin-top:16px">Limpiar filtros</button></div>';
  $('#catalogue-pages').innerHTML=`<button class="btn slim" data-action="prev-page" ${filters.page<=1?'disabled':''}>← Anterior</button><span>${filters.page} / ${pages}</span><button class="btn slim" data-action="next-page" ${filters.page>=pages?'disabled':''}>Siguiente →</button>`;
}
function modal(title,html){$('#modal-content').innerHTML=`<div class="modal-heading"><h2>${title}</h2><button class="close-modal" data-action="close-modal" aria-label="Cerrar">×</button></div>${html}`;if(!$('#modal').open)$('#modal').showModal();}
$('#modal').addEventListener('click',e=>{if(e.target===$('#modal'))$('#modal').close();});
function showPlayer(id,captain=false){
  const p=getPlayer(id);if(!p)return;
  if(captain&&!s.captainPicked){pickCaptain(id);return;}
  const owned=s.roster.includes(id),offered=s.market.includes(id);
  const coachButtons=owned?btn('Entrenamiento y fisio','open-training',false,`data-id="${esc(id)}"`):'';
  const {reserves}=Club.benchPlayers(s,{get:getPlayer});
  const benchAction=owned&&reserves.includes(id)?btn('Subir al banco','pin-bench',false,`data-id="${esc(id)}"`):'';
  modal('INFORME DEL JUGADOR',`<div class="player-detail"><div>${card(p,{context:'catalogue'})}</div><div class="detail-info"><span class="eyebrow">${esc(p.country)} · ${esc(p.club)}</span><h3>${esc(p.name)}</h3><div class="detail-data"><div><span>POSICIÓN</span><strong>${esc(posLabel(p))}</strong></div><div><span>MEDIA ACTUAL</span><strong>${p.overall}</strong></div><div><span>EDAD EN LA BASE</span><strong>${p.age} años</strong></div><div><span>PIERNA HÁBIL</span><strong>${p.foot==='Left'?'Izquierda':'Derecha'}</strong></div><div><span>ALTURA</span><strong>${p.height} cm</strong></div><div><span>PRECIO AURA</span><strong>${fmt(C.price(p))}</strong></div></div>${owned?btn(`${icon('check')} EN TU CLUB`,'close-modal',true):offered?btn(`FICHAR · ${fmt(C.price(p))} MONEDAS`,'buy-player',true,`data-id="${id}" ${s.coins<C.price(p)||s.roster.length>=32?'disabled':''}`):btn('CONTACTAR · 200 MONEDAS','scout-player',true,`data-id="${id}" ${s.coins<200?'disabled':''}`)}<small>${owned?(s.lineup.includes(id)?'Titular. Puedes cambiar su puesto en Mi equipo.':'Suplente disponible para tu once.'):offered?(s.coins<C.price(p)?'Te faltan monedas para completar este fichaje.':'Una vez fichado, se guardará en tu plantilla.'):'El contacto añade una oferta al mercado. El fichaje se paga aparte.'}</small>${!owned?btn(s.watchlist.includes(id)?'Dejar de seguir':'Seguir jugador','toggle-watch',false,`data-id="${esc(id)}" aria-pressed="${s.watchlist.includes(id)}"`):''}${coachButtons}${benchAction}${owned&&!s.lineup.includes(id)?`<button class="release-button" data-action="release-player" data-id="${id}">Vender suplente · +${fmt(C.sellPrice(p))} monedas</button>`:''}</div></div><div class="modal-footer">Base FC 26 · 21/09/2025 · Precios propios de AURA DREAM.</div>`);
}
function showCaptain(){if(s.captainPicked)return;modal('ELIGE A TU CAPITÁN',`<p class="modal-text" style="margin-bottom:20px">Tu primera estrella es gratis. Elige a uno para reforzar tu once.</p><div class="captain-options">${['277643','158023','256079'].map(id=>byId.get(id)).filter(Boolean).map(p=>card(p,{captain:true})).join('')}</div><div class="modal-footer">Puedes elegir una sola vez. Los otros jugadores seguirán disponibles en el catálogo.</div>`);}
function pickCaptain(id){try{C.pickCaptain(s,byId.get(id),byId);persist();$('#modal').close();render();toast(`¡${byId.get(id).name} es tu nuevo capitán!`);}catch(e){toast(e.message,true);}}
function fixtureFor(plan){
  if(plan.kind!=='league')return Club.matchFixture(s,plan.kind,plan.key);
  const upcoming=C.fixture(s);
  return upcoming&&{...upcoming,name:C.DIVISIONS[s.division-1],stage:'Jornada '+(s.league.round+1)};
}
function showPreMatch(kind='league',key=''){
  matchPlan={kind,key};
  const f=fixtureFor(matchPlan);
  if(!f){go(kind==='league'?'league':'cups');return;}
  const scenario=kind==='scenario',canSimulate=!scenario&&kind!=='friendly';
  const pending=kind==='league'?s.pending:s.clubProgress.pending?.kind===kind&&s.clubProgress.pending?.key===key;
  modal('Preparar partido',`<p class="section-meta">${esc(f.name)} · ${esc(f.stage??(scenario?'Minuto '+f.minute:'Amistoso'))}</p>
    <div class="prematch-versus"><div><strong>${esc(s.clubName)}</strong><small>${C.lineupRating(s,{get:getPlayer})} GRL · ${s.formation}</small></div>
    <span>${scenario?f.score.join('–'):'VS'}</span><div><strong>${esc(f.opponent.name)}</strong><small>${f.opponent.rating} GRL</small></div></div>
    <p class="modal-text">${scenario?esc(f.brief):'Dificultad '+difficultyLabel()+' · '+s.settings.duration/60+' minutos reales'}</p>
    <div class="inline-actions">${btn(icon('play')+' '+(pending?'Retomar en 3D':'Jugar en 3D'),'play',true)}${canSimulate?btn('Simular partido','simulate'):''}</div>`);
}
const difficultyLabel=()=>({easy:'Fácil',normal:'Normal',hard:'Difícil'}[s.settings.difficulty]);
function beginFixture(plan){
  return plan.kind==='league'?C.beginMatch(s):Club.beginExtra(s,plan.kind,plan.key);
}
function recordMatch(result,plan){
  if(saveConflict)throw Error('La partida cambió en otra pestaña.');
  let record;
  if(plan.kind==='league'){
    record=C.finishMatch(s,result,players,byId);
    Club.recordActivity(s,record);
  }else record=Club.finishExtra(s,result,players);
  persist();render();return record;
}
async function play3D(){
  if(match||loadingMatch||saveConflict)return;
  const plan=matchPlan,f=fixtureFor(plan);
  if(!f)return;
  $('#modal').close();
  loadingMatch=true;pauseAfterLoading=false;
  try{
    const pending=beginFixture(plan);
    persist();
    const {SoccerMatch}=await import('./match-101.js?v=27-vision102-fluido-seguimiento');
    const {bench}=Club.benchPlayers(s,{get:getPlayer});
    const roster=new Map([...s.lineup,...bench].map(id=>[id,{...getPlayer(id),condition:Club.condition(s,id)}]));
    const matchState={...s,pending,bench,matchColors:Club.KITS[s.clubProgress.kit].colors,settings:{...s.settings}};
    const active=new SoccerMatch({state:matchState,byId:roster,opponent:f.opponent,home:f.home,
      scenario:plan.kind==='scenario'?f:undefined,onFinish:result=>recordMatch(result,plan),
      onExit:()=>{match?.destroy();match=null;$('#match-screen').hidden=true;document.body.style.overflow='';render();}});
    match=active;$('#match-screen').hidden=false;document.body.style.overflow='hidden';
    active.start();
    if(pauseAfterLoading)active.pause();
    globalThis.AuraActivity?.markPlayed();
  }catch(error){
    match?.destroy();match=null;$('#match-screen').hidden=true;document.body.style.overflow='';
    toast('No se pudo iniciar el partido. Puedes volver a intentarlo.',true);
    console.error('DREAM 3D initialization failed',error);showPreMatch(plan.kind,plan.key);
  }finally{loadingMatch=false;}
}
function simulate(){
  if(match||loadingMatch||saveConflict)return;
  const plan=matchPlan,f=fixtureFor(plan);
  if(!f||plan.kind==='scenario'||plan.kind==='friendly')return;
  const pending=beginFixture(plan);
  const avgCondition=s.lineup.reduce((total,id)=>total+Club.condition(s,id),0)/11;
  const ours=C.lineupRating(s,{get:getPlayer})-(100-avgCondition)*.075;
  const opponent=f.opponent.rating;
  const random=C.seeded(s.seed+s.played*109+s.clubProgress.sequence*9221+93);
  const [homeGoals,awayGoals]=C.simulateScore(f.home?ours:opponent,f.home?opponent:ours,random);
  const candidates=s.lineup.filter(id=>C.positions(getPlayer(id)).some(pos=>['ST','CF','LW','RW','CAM'].includes(pos)));
  const shooters=candidates.length?candidates:s.lineup.slice(-4);
  const scorers=Array.from({length:f.home?homeGoals:awayGoals},()=>shooters[Math.floor(random()*shooters.length)]);
  const result=recordMatch({id:pending.id,homeGoals,awayGoals,mode:'simulation',scorers},plan);
  globalThis.AuraActivity?.markPlayed();
  modal('Resultado del partido',`<p class="section-meta">${esc(f.name)} · Simulado</p><div class="prematch-versus">
    <strong>${esc(s.clubName)}</strong><span>${result.ourGoals}–${result.theirGoals}</span><strong>${esc(result.opponent)}</strong></div>
    <p class="reward-line">+${fmt(result.reward)} monedas</p><div class="inline-actions">${btn('Continuar','close-modal',true)}${btn('Ver mercado','result-market')}</div>`);
}
function showSettings(){
  if(!s)return;
  const options=(list,current)=>list.map(([value,name])=>`<option value="${value}" ${current===value?'selected':''}>${name}</option>`).join('');
  modal('Configuración',`<form id="settings-form" class="settings-form">
    <label>Nombre del club<input name="clubName" maxlength="28" required value="${esc(s.clubName)}"></label>
    <div class="field-row"><label>Dificultad<select name="difficulty">${options([['easy','Fácil'],['normal','Normal'],['hard','Difícil']],s.settings.difficulty)}</select></label>
    <label>Duración<select name="duration">${options([[90,'1:30'],[120,'2:00'],[180,'3:00']],s.settings.duration)}</select></label></div>
    <div class="field-row"><label>Cámara<select name="camera">${options([['broadcast','TV · Transmisión'],['stadium','Arena Next · Pro Live'],['tele','Tele · Cercana'],['immersive','Campo · Ras de césped'],['wide','Panorámica']],s.settings.camera)}</select></label>
    <label>Gráficos<select name="quality">${options([['fluid','Fluido · objetivo 60 FPS'],['low','Rendimiento'],['medium','Equilibrado'],['high','Alto'],['ultra','Ultra']],s.settings.quality)}</select></label></div>
    <div class="field-row"><label>Ambiente<select name="stadium">${options([['night','Noche'],['sunset','Atardecer'],['day','Día']],s.settings.stadium)}</select></label>
    <label class="check-option"><input type="checkbox" name="macProfile" ${s.settings.macProfile?'checked':''}> Limitar renderizado a 60 FPS</label></div>
    <div class="inline-actions">${btn('Aplicar perfil Mac','mac-profile')}<button type="submit" class="btn primary">Guardar ajustes</button></div></form>
    <div class="modal-footer"><h3>Controles</h3>
    <p>Teclado · WASD o flechas para moverte · E/J pase · Espacio/K tiro · L pase alto · Q cambiar · Shift correr.</p>
    <p>DualSense · ✕ pase · □ tiro · △ pase alto · ○ entrada · L1 cambiar · R2 correr · Options pausa.</p>
    <div class="inline-actions">${btn('Descargar partida','export-save')}${btn('Importar partida','import-save')}</div>
    <input id="save-import" type="file" accept=".json,application/json" hidden></div>`);
  $('#settings-form').onsubmit=event=>{
    event.preventDefault();
    if(saveConflict)return;
    const data=new FormData(event.target),name=data.get('clubName').trim();
    if(!name)return;
    s.clubName=name;
    s.league.teams.find(team=>team.id==='dream').name=name;
    for(const key of ['difficulty','camera','quality','stadium']) s.settings[key]=data.get(key);
    s.settings.duration=Number(data.get('duration'));
    s.settings.macProfile=data.has('macProfile');
    persist();$('#modal').close();render();toast('Ajustes guardados.');
  };
  $('#save-import').onchange=importSave;
}
function macProfile(){
  const form=$('#settings-form');
  form.elements.namedItem('quality').value='fluid';
  form.elements.namedItem('camera').value='stadium';
  form.elements.namedItem('macProfile').checked=true;
  toast('Perfil Mac seleccionado. Guarda los ajustes para aplicarlo.');
}
function showData(){modal('JUGADORES Y FUENTES',`<div class="modal-text"><p><strong>${fmt(players.length)} jugadores reales</strong> incluidos en la base FC 26 de referencia, con clubes, países, posiciones y atributos. No es una lista de todos los futbolistas del mundo.</p><p><strong>Fecha de los datos:</strong> 21 de septiembre de 2025. Clubes, edades y medias corresponden a esa fecha; no es una base en directo ni la base oficial de DLS 2026.</p><p>Base preparada por <a href="https://github.com/thompgt/fc26-player-analysis" target="_blank" rel="noopener">thompgt / fc26-player-analysis</a>, a partir de <a href="https://www.kaggle.com/datasets/rovnez/fc-26-fifa-26-player-data" target="_blank" rel="noopener">rovnez · FC 26 Player Data</a> (CC BY, según la fuente). Se normalizaron los campos y se adaptaron los precios a AURA.</p><p>Retratos: servidor público de imágenes de EA; algunas cartas muestran una silueta cuando no hay fotografía. Motor 3D: <a href="https://threejs.org" target="_blank" rel="noopener">Three.js</a>, licencia MIT.</p><p>AURA DREAM 27 es un juego original inspirado en juegos de carrera futbolística. Divisiones y rivales de esta carrera son ficticios. Comparte el estadio, modelos animados y tratamiento de imagen de AURA 10.0. Las caras son aproximaciones 3D con retratos fotográficos cuando están disponibles; no son escaneos. Proyecto no afiliado a First Touch Games, Dream League Soccer ni EA.</p></div>`);}
function exportSave(){const blob=new Blob([JSON.stringify({app:'AURA DREAM',exportedAt:new Date().toISOString(),career:s},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`AURA_DREAM_partida_T${s.season}_J${s.league.round}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Copia de la partida descargada.');}
async function importSave(e){
  const file=e.target.files[0];if(!file)return;
  try{if(file.size>2e6)throw Error('La copia es demasiado grande.');const value=JSON.parse(await file.text());const candidate=C.validateSave(value.career??value,byId);Club.restoreClub(candidate);modal('IMPORTAR PARTIDA',`<p class="modal-text">Vas a cargar la partida de <strong>${esc(candidate.clubName)}</strong>, temporada ${candidate.season}, jornada ${candidate.league.round}. Sustituirá el progreso de este navegador.</p><div class="inline-actions" style="margin-top:22px">${btn('DESCARGAR MI PARTIDA ACTUAL','export-save')}${btn('CARGAR ESTA COPIA','confirm-import',true)}</div>`);importSave.candidate=candidate;}catch(err){toast(err.message||'No se pudo leer la partida.',true);}
}
document.addEventListener('change',event=>{
  if(!s||saveConflict)return;
  const target=event.target;
  if(target.id==='formation'){
    try{C.setFormation(s,target.value,{get:getPlayer});selectedSlot=null;persist();render();}
    catch(error){toast(error.message,true);}
  }
  if(target.id==='recruit-position')recruitPosition=target.value;
  if(target.id==='training-player'){trainingPlayer=target.value;render();}
});
function swapLineup(index,id){
  if(!s.roster.includes(id)||!Number.isInteger(index)||index<0||index>=s.lineup.length)return;
  const previous=s.lineup[index],other=s.lineup.indexOf(id);
  if(other>=0)[s.lineup[index],s.lineup[other]]=[s.lineup[other],previous];
  else{
    s.lineup[index]=id;
    const bench=s.clubProgress.bench;
    s.clubProgress.bench=bench.includes(id)?bench.map(value=>value===id?previous:value):[previous,...bench].slice(0,8);
  }
  selectedSlot=null;persist();render();toast('Once actualizado.');
}
function changeClub(upgrade, message){
  upgrade();
  persist();render();
  if(message)toast(message);
}
const readActions=new Set(['settings','close-modal','reload','export-save','data-info','pre-match','extra-pre',
  'bench','reserves','task-period','market-offers','market-watchlist','prev-page','next-page','clear-filters','mac-profile','fixture-filter']);
const actions={
  'close-modal':()=>$('#modal').close(), settings:showSettings, reload:()=>location.reload(),
  play:()=>play3D(), 'pre-match':()=>showPreMatch(), 'extra-pre':(id,kind)=>showPreMatch(kind,id),
  simulate, captain:showCaptain,
  'fixture-filter':id=>{
    if(!['upcoming','played','all'].includes(id))return;
    fixtureFilter=id;render();
    $(`[data-action="fixture-filter"][data-id="${id}"]`)?.focus({preventScroll:true});
  },
  'result-market':()=>{$('#modal').close();marketView='offers';go('market');},
  'market-offers':()=>{marketView='offers';render();},
  'market-watchlist':()=>{marketView='watchlist';render();},
  'reserve-offer':id=>{const locked=Club.setLockedOffer(s,id);persist();render();toast(locked?'Oferta reservada para la siguiente ventana.':'Oferta liberada.');},
  recruit:(id,kind)=>{
    const found=Club.recruit(s,players,id,kind,recruitPosition);
    persist();render();
    if(kind==='agent')showPlayer(found[0].id);
    toast(kind==='agent'?'Nuevo fichaje · '+found[0].name:'Ofertas recibidas · '+found.map(player=>player.name).join(', '));
  },
  'toggle-watch':id=>{
    const watching=C.toggleWatch(s,byId.get(id));persist();render();showPlayer(id);
    toast(watching?'Jugador añadido al seguimiento.':'Jugador eliminado del seguimiento.');
  },
  'buy-player':id=>{
    C.buy(s,byId.get(id));Club.recordSigning(s);Club.keepLockedOffer(s);persist();$('#modal').close();render();
    toast('¡Fichado! '+getPlayer(id).name+' ya forma parte de tu club.');
  },
  'scout-player':id=>{
    C.scout(s,byId.get(id));persist();$('#modal').close();marketView='offers';go('market');toast('Oferta recibida por '+getPlayer(id).name+'.');
  },
  'release-player':id=>{
    const player=getPlayer(id);
    modal('Vender jugador',`<p class="modal-text">${esc(player.name)} saldrá de tu plantilla y recibirás ${fmt(C.sellPrice(byId.get(id)))} monedas.</p><div class="inline-actions">${btn('Confirmar venta','confirm-release',false,`data-id="${id}"`)}</div>`);
  },
  'confirm-release':id=>{
    const player=byId.get(id),value=C.release(s,player);
    Club.restoreClub(s);persist();$('#modal').close();render();toast(player.name+' vendido · +'+fmt(value)+' monedas.');
  },
  'next-season':()=>{
    const movement=C.nextSeason(s);Club.restoreClub(s);persist();render();toast(movement+' · Temporada '+s.season);
  },
  'best-eleven':()=>changeClub(()=>{C.setFormation(s,s.formation,{get:getPlayer});selectedSlot=null;},'Once ordenado por media y posición.'),
  bench:()=>{showReserves=false;render();},
  reserves:()=>{showReserves=true;render();},
  'pin-bench':id=>{
    if(!s.roster.includes(id)||s.lineup.includes(id))return;
    s.clubProgress.bench=[id,...s.clubProgress.bench.filter(value=>value!==id)].slice(0,8);
    showReserves=false;persist();$('#modal').close();go('team');toast('Jugador añadido al banco.');
  },
  'open-training':id=>{trainingPlayer=id;$('#modal').close();go('training');},
  train:(id,kind)=>{
    const trained=Club.train(s,byId.get(id),kind);persist();render();toast('Sesión completada · '+trained.name+' · '+trained.overall+' GRL');
  },
  recover:id=>changeClub(()=>Club.recover(s,byId.get(id)),'Condición recuperada.'),
  'task-period':id=>{if(['daily','weekly','career'].includes(id)){taskPeriod=id;render();}},
  'claim-task':id=>changeClub(()=>Club.claimTask(s,id),'Premio del desafío cobrado.'),
  'claim-reward':id=>changeClub(()=>Club.claimReward(s,Number(id)),'Premio de progreso cobrado.'),
  'claim-alliance':()=>changeClub(()=>Club.claimAlliance(s),'Premio de la alianza cobrado.'),
  'set-alliance':id=>{if(Object.hasOwn(Club.ALLIANCES,id))changeClub(()=>{s.clubProgress.alliance=id;},'Alianza seleccionada.');},
  'set-kit':id=>{if(Object.hasOwn(Club.KITS,id))changeClub(()=>{s.clubProgress.kit=id;},'Nueva equipación seleccionada.');},
  upgrade:()=>changeClub(()=>{
    if(s.stadium>=10||s.coins<s.stadium*2000)throw Error('La ampliación no está disponible.');
    s.coins-=s.stadium*2000;s.stadium++;
  },'Estadio ampliado.'),
  'upgrade-facility':()=>changeClub(()=>{
    const p=s.clubProgress;
    if(p.facility>=5||s.coins<p.facility*1500)throw Error('La mejora no está disponible.');
    s.coins-=p.facility*1500;p.facility++;
  },'Centro de entrenamiento mejorado.'),
  'prev-page':()=>{filters.page--;drawCatalogue();window.scrollTo({top:110,behavior:'smooth'});},
  'next-page':()=>{filters.page++;drawCatalogue();window.scrollTo({top:110,behavior:'smooth'});},
  'clear-filters':()=>{filters={query:'',pos:'',country:'',rating:'',sort:'overall',page:1};render();},
  'mac-profile':macProfile,
  'export-save':exportSave,
  'import-save':()=>$('#save-import').click(),
  'confirm-import':()=>{
    if(!importSave.candidate)return;
    s=importSave.candidate;importSave.candidate=null;persist();$('#modal').close();render();toast('Partida cargada.');
  },
  'data-info':showData,
};
document.addEventListener('click',async event=>{
  if(!s)return;
  const target=event.target;
  const nav=target.closest('[data-nav]');
  if(nav){go(nav.dataset.nav);return;}
  const slot=target.closest('[data-slot]');
  if(slot){
    if(saveConflict)return;
    const next=Number(slot.dataset.slot);
    if(selectedSlot!==null&&next!==selectedSlot)swapLineup(selectedSlot,s.lineup[next]);
    else{selectedSlot=selectedSlot===next?null:next;render();}
    return;
  }
  const substitute=target.closest('[data-substitute]');
  if(substitute){if(selectedSlot!==null&&!saveConflict)swapLineup(selectedSlot,substitute.dataset.substitute);return;}
  const player=target.closest('[data-player]');
  if(player){if(!saveConflict||player.dataset.captain!=='true')showPlayer(player.dataset.player,player.dataset.captain==='true');return;}
  const button=target.closest('[data-action]');
  if(!button||button.disabled)return;
  const {action,id,kind}=button.dataset;
  if(!Object.hasOwn(actions,action))return;
  if(saveConflict&&!readActions.has(action)){toast('Recarga la partida para continuar.',true);return;}
  try{await actions[action](id,kind);}
  catch(error){toast(error.message||'No se pudo completar la acción.',true);}
});
window.addEventListener('storage',event=>{
  if(event.key===C.SAVE_KEY&&event.newValue!==savedRaw&&s){
    saveConflict=true;saveFailed=true;$('#save-status').textContent='Partida en otra pestaña';render();
  }
});
async function boot(){
  try{
    await AuraProfiles.ready();
    const [data,images,codes]=await Promise.all(['./dream/data/players.json','./dream/data/portraits.json','./dream/data/countries.json'].map(async url=>{const r=await fetch(url);if(!r.ok)throw Error('No se pudo cargar '+url);return r.json();}));
    players=C.unpack(data);byId=new Map(players.map(p=>[p.id,p]));players.forEach(p=>p.search=normal(`${p.name} ${p.fullName} ${p.club} ${p.country}`));portraits=new Set(images);countryCodes=codes;
    try{
      savedRaw=localStorage.getItem(C.SAVE_KEY);
      s=savedRaw?C.validateSave(JSON.parse(savedRaw),byId):C.newCareer(players);
      if(!savedRaw&&/Mac/.test(navigator.userAgent)){s.settings.macProfile=true;s.settings.camera='stadium';s.settings.quality='fluid';}
    }
    catch{let raw;try{raw=localStorage.getItem(C.SAVE_KEY);if(raw)localStorage.setItem(C.SAVE_KEY+'_recovery_'+Date.now(),raw);}catch{}s=C.newCareer(players);toast('No se pudo cargar la partida. Conservamos una copia de recuperación cuando el navegador lo permite.',true);}
    Club.restoreClub(s);
    persist();$('#catalogue-count').textContent=`${fmt(players.length)} jugadores en el catálogo`;render();
    syncProfile();
    // Exposes only read-only diagnostics for checking the shipped data and engine.
    window.AuraDream=Object.freeze({version:'10.4',getSnapshot:()=>structuredClone(s),playerCount:players.length});
  }catch(err){$('#content').innerHTML=`<div class="loading"><h1>NO PUDIMOS CARGAR TU CARRERA</h1><p>Comprueba tu conexión y vuelve a intentarlo.</p><button class="btn primary" id="retry-load" style="margin-top:20px">VOLVER A INTENTAR</button></div>`;$('#retry-load').onclick=boot;console.error(err);}
}
const syncProfile=AuraProfiles.watch('dream',profileSnapshot,applyProfileCommands);
boot();

// The parent owns mode navigation; DREAM owns only its career save.
if(window.parent!==window)document.body.classList.add('dream-embedded');
$('#dream-back-aura').addEventListener('click',event=>{if(window.parent!==window){event.preventDefault();window.parent.postMessage({type:'AURA_DREAM_CLOSE'},location.origin);}});
window.addEventListener('message',event=>{
  if(window.parent===window||event.origin!==location.origin||event.source!==window.parent)return;
  if(event.data?.type==='AURA_DREAM_PAUSE'){pauseAfterLoading=true;match?.pause();}
});

// Keep the DREAM brand inside this mode when the document base points to AURA.
document.querySelector(".brand").addEventListener("click",event=>{event.preventDefault();go("home");});
