import * as C from './career.js?v=11.5';
import * as Club from './club-progress-27.js?v=11.5';
import { clubViews } from './club-views-27.js?v=11.5';
import * as Revolution from './club-revolution-11.js?v=11.5';
import * as Contests from './contest-11.js?v=11.5';
import * as Experience from './experience.js?v=11.5';
import { attachLive } from './online.js';
import * as SetPieces from './set-pieces-11.js';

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
let fixtureFilter='upcoming',divisionView=null;
let filters={query:'',pos:'',country:'',rating:'',sort:'overall',page:1};
const nav=[
  ['home','Inicio','home'], ['league','Carrera','trophy'], ['team','Plantilla','team'],
  ['market','Fichajes','market'], ['rivals','Rivales','chart'], ['challenges','Desafíos','target'],
  ['stadium','Mi club','stadium'], ['online','Dream Live','globe'],
];
const extraPages=['catalogue','divisions','cups','scenarios','rewards','history','training','office','squad-report','contests','trophies','campus'];
const pageParent={catalogue:'market',divisions:'league',cups:'league',scenarios:'league',rewards:'challenges',history:'league',training:'stadium',office:'stadium','squad-report':'team',contests:'league',trophies:'stadium',campus:'stadium'};
const competitionPages=[['league','Liga'],['divisions','Divisiones'],['cups','Copas'],['contests','Draft y retos'],['scenarios','Escenarios'],['history','Resultados']];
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
  const receipt={id,slot,replacement,training:next.clubProgress.training[id],condition:next.clubProgress.condition[id],loan:next.revolution.loans[id]};
  delete next.revolution.loans[id];
  delete next.clubProgress.training[id];
  delete next.clubProgress.condition[id];
  return receipt;
}
function restoreProfilePlayer(next,receipt){
  const {id,slot,replacement,training,condition,loan}=receipt;
  if(next.roster.includes(id))return true;
  if(next.roster.length>=32||!byId.has(id))return false;
  next.roster.push(id);
  next.watchlist=next.watchlist.filter(key=>key!==id);
  if(slot>=0&&next.lineup[slot]===replacement)next.lineup[slot]=id;
  if(training)next.clubProgress.training[id]=training;
  if(loan)next.revolution.loans[id]=loan;
  if(condition)next.clubProgress.condition[id]=condition;
  return true;
}
function applyProfileCommands(commands){
  if(!s||saveConflict||match||loadingMatch)return false;
  const result=AuraProfileAdjustments.apply(s,commands,removeProfilePlayer,AuraProfiles.username(),restoreProfilePlayer);
  if(!result||!persist(result.club))return false;
  Object.assign(s,result.club);
  $('#wallet').textContent=fmt(s.coins);
  if(result.removed||result.restored){if(page==='team')render();toast(result.restored?'Jugadores restaurados: '+result.restored+'.':'Jugadores retirados: '+result.removed+'.');}
  if(result.deducted)toast('Ajuste del creador · −'+fmt(result.deducted)+' monedas.');
  if(result.credited)toast('Ajuste del creador · +'+fmt(result.credited)+' monedas.');
  return true;
}
function go(id){
  if(!s||(!nav.some(item=>item[0]===id)&&!extraPages.includes(id)))return;
  if(!saveConflict){
    const data=s.revolution.experience;
    Experience.navSound(data.sound);
    const tutorial=data.tutorial;
    Experience.trackView(data,id);
    if(tutorial!==data.tutorial||Object.hasOwn(Experience.SHORTCUTS,id))persist();
  }
  page=id;selectedSlot=null;render();window.scrollTo({top:0,behavior:'auto'});
  $('#content').focus({preventScroll:true});
}
function heading(kicker,title,subtitle='',right=''){return `<div class="page-heading"><div><span class="eyebrow">${kicker}</span><h1>${title}</h1>${subtitle?`<p class="subtext">${subtitle}</p>`:''}</div>${right}</div>`;}
const btn=(label,action,primary=false,extra='')=>`<button type="button" class="btn${primary?' primary':''}" data-action="${action}" ${extra}>${label}</button>`;
const arrow=()=>icon('arrow');
function flag(country){let code=countryCodes[country];if(code)return [...code.toUpperCase()].map(c=>String.fromCodePoint(127397+c.charCodeAt(0))).join('');return country.slice(0,3).toUpperCase();}
function portrait(p){
  if(p.id.startsWith('cantera-'))return './dream/assets/player-silhouette.svg';
  return portraits.has(p.id)?`./dream/assets/portraits/${p.id}.webp`:`https://ratings-images-prod.pulse.ea.com/FC25/full/player-portraits/p${p.id}.png?padding=0.7`;
}
function getPlayer(id){
  const base=byId.get(id);
  return base ? Experience.specialist(s,Club.effectivePlayer(s,base)) : null;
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
  fixtureFilter:()=>fixtureFilter, divisionView:()=>divisionView??s.division, draftOffers:()=>Contests.offers(s,players),
  marketExtras:()=>Experience.marketOffers(s,players),
});
function render(){
  const p=s.clubProgress;
  const identity=s.revolution.identity;
  document.body.dataset.theme=identity.theme;
  document.body.dataset.panel=activePanel(page);
  document.body.dataset.touchSize=s.settings.touchSize??'standard';
  const experience=s.revolution.experience;
  document.body.dataset.avatar=experience.avatar;
  document.body.dataset.competition=['cups','scenarios','contests','rivals','online'].includes(page)?page:'league';
  Club.refreshWindows(s);
  $('#wallet').textContent=fmt(s.coins);
  $('#token-wallet').textContent=fmt(p.tokens);
  $('#club-title').textContent=s.clubName;
  $('#club-subtitle').textContent=C.DIVISIONS[s.division-1]+' · Temporada '+s.season;
  $('#club-mark').textContent=Array.from(s.clubName.trim()).filter(char=>/\p{L}|\p{N}/u.test(char)).slice(0,2).join('').toUpperCase()||'AD';
  $('#club-mark').style.setProperty('--kit',Revolution.kit(s,Club.KITS[p.kit].colors)[0]);
  const clubMark=$('#club-mark');
  clubMark.dataset.shape=identity.shape;
  clubMark.dataset.mark=experience.mark;
  clubMark.style.setProperty('--trim',experience.trim);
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
  $('#content').innerHTML=warning+sectionNav+(page==='online'?heading('COMPETICIÓN EN LÍNEA','Dream Live','Juega turnos simultáneos con otros usuarios.')+'<div id="dream-live"></div>':page==='catalogue'?renderCatalogue():views[page]());
  if(page==='online')attachLive($('#dream-live'));
  if(page==='catalogue')bindCatalogue();
  if(page==='market')updateDeadlines();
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
  modal('INFORME DEL JUGADOR',`<div class="player-detail"><div>${card(p,{context:'catalogue'})}</div><div class="detail-info"><span class="eyebrow">${esc(p.country)} · ${esc(p.club)}</span><h3>${esc(p.name)}</h3><div class="detail-data"><div><span>POSICIÓN</span><strong>${esc(posLabel(p))}</strong></div><div><span>MEDIA ACTUAL</span><strong>${p.overall}</strong></div><div><span>EDAD EN LA BASE</span><strong>${p.age} años</strong></div><div><span>PIERNA HÁBIL</span><strong>${p.foot==='Left'?'Izquierda':'Derecha'}</strong></div><div><span>ALTURA</span><strong>${p.height} cm</strong></div><div><span>PRECIO AURA</span><strong>${fmt(C.price(p))}</strong></div></div>${owned?btn(`${icon('check')} EN TU CLUB`,'close-modal',true):offered?btn(`FICHAR · ${fmt(C.price(p))} MONEDAS`,'buy-player',true,`data-id="${id}" ${s.coins<C.price(p)||s.roster.length>=32?'disabled':''}`):btn('CONTACTAR · 200 MONEDAS','scout-player',true,`data-id="${id}" ${s.coins<200?'disabled':''}`)}<small>${owned?(s.lineup.includes(id)?'Titular. Puedes cambiar su puesto en Mi equipo.':'Suplente disponible para tu once.'):offered?(s.coins<C.price(p)?'Te faltan monedas para completar este fichaje.':'Una vez fichado, se guardará en tu plantilla.'):'El contacto añade una oferta al mercado. El fichaje se paga aparte.'}</small>${!owned?btn(s.watchlist.includes(id)?'Dejar de seguir':'Seguir jugador','toggle-watch',false,`data-id="${esc(id)}" aria-pressed="${s.watchlist.includes(id)}"`):''}${offered&&!owned?btn('Negociar o pedir cesión','negotiate-player',false,`data-id="${esc(id)}"`):''}${coachButtons}${owned?playerSpecials(p):''}${benchAction}${owned&&!s.revolution.loans[id]&&!s.lineup.includes(id)?`<button class="release-button" data-action="release-player" data-id="${id}">Vender suplente · +${fmt(C.sellPrice(p))} monedas</button>`:''}</div></div><div class="modal-footer">Base FC 26 · 21/09/2025 · Precios propios de AURA DREAM.</div>`);
}
function showCaptain(){if(s.captainPicked)return;modal('ELIGE A TU CAPITÁN',`<p class="modal-text" style="margin-bottom:20px">Tu primera estrella es gratis. Elige a uno para reforzar tu once.</p><div class="captain-options">${['277643','158023','256079'].map(id=>byId.get(id)).filter(Boolean).map(p=>card(p,{captain:true})).join('')}</div><div class="modal-footer">Puedes elegir una sola vez. Los otros jugadores seguirán disponibles en el catálogo.</div>`);}
function pickCaptain(id){try{C.pickCaptain(s,byId.get(id),byId);persist();$('#modal').close();render();toast(`¡${byId.get(id).name} es tu nuevo capitán!`);}catch(e){toast(e.message,true);}}
function showRivalRoster(clubId){
  const profile=C.clubProfile(clubId);
  if(!profile)return;
  const roster=C.opponentPlayers(clubId,byId);
  const row=(p,role)=>p?`<li><span>${esc(C.POSITION_ES[role]??role)}</span><strong>${esc(p.name)}</strong><b>${p.overall} GRL</b></li>`:'';
  modal(profile.name,`<div class="dream-rival-summary"><img src="${esc(profile.badge)}" alt=""><div><strong>${profile.rating} GRL</strong>
    <p>${esc(profile.league)} · Plantilla de septiembre de 2026</p></div></div>
    <h3>Once titular</h3><ol class="dream-rival-squad">${roster.slice(0,11).map((p,i)=>row(p,C.FORMATIONS['4-3-3'][i])).join('')}</ol>
    <h3>Banquillo</h3><ul class="dream-rival-squad">${roster.slice(11).map(p=>row(p,p?C.positions(p)[0]:null)).join('')}</ul>`);
}
function fixtureFor(plan){
  if(plan.kind!=='league')return Club.matchFixture(s,plan.kind,plan.key);
  const upcoming=C.fixture(s);
  return upcoming&&{...upcoming,name:C.DIVISIONS[s.division-1],stage:'Jornada '+(s.league.round+1)};
}
function matchSquad(plan){
  const nation=plan.key==='world-cup'?s.clubProgress.contests.nation:fixtureFor(plan)?.nation;
  const draft=plan.kind==='draft';
  if(nation||draft){
    const lineup=nation?Contests.nationalLineup(players,nation):s.clubProgress.contests.draft.lineup;
    if(lineup.length!==11||lineup.some(id=>!byId.has(id)))throw Error('Completa los once puestos antes de jugar.');
    return {lineup,bench:[],formation:'4-3-3',name:nation?Contests.NATIONS[nation]:'Mi Dream Draft',
      player:id=>({...byId.get(id),condition:100})};
  }
  const {bench}=Club.benchPlayers(s,{get:getPlayer});
  const balanced=plan.kind==='custom'&&plan.key==='balanced';
  return {lineup:s.lineup,bench,formation:s.formation,name:s.clubName,player:id=>balanced?
    {...getPlayer(id),overall:77,pace:77,shooting:77,passing:77,defending:77,condition:100}:
    {...getPlayer(id),condition:Club.condition(s,id)}};

}
function showPreMatch(kind='league',key=''){
  matchPlan={kind,key};
  const f=fixtureFor(matchPlan);
  if(!f){go(kind==='league'?'league':'cups');return;}
  const scenario=kind==='scenario',canSimulate=!['scenario','friendly','draft','survival','custom'].includes(kind);
  const squad=matchSquad(matchPlan);
  const rival=C.clubProfile(f.opponent.clubId);
  const pending=kind==='league'?s.pending:s.clubProgress.pending?.kind===kind&&s.clubProgress.pending?.key===key;
  modal('Preparar partido',`<p class="section-meta">${esc(f.name)} · ${esc(f.stage??(scenario?'Minuto '+f.minute:'Amistoso'))}</p>
    <div class="prematch-versus"><div><strong>${esc(squad.name)}</strong><small>${C.lineupRating(squad,{get:squad.player})} GRL · ${squad.formation}</small></div>
    <span>${scenario?f.score.join('–'):'VS'}</span><div>${rival?`<img class="dream-match-crest" src="${esc(rival.badge)}" alt="">`:''}<strong>${esc(f.opponent.name)}</strong><small>${f.opponent.rating} GRL</small></div></div>
    <p class="modal-text">${scenario?esc(f.brief):'Dificultad '+difficultyLabel()+' · '+s.settings.duration/60+' minutos reales'}</p>
    ${f.source?'<p class="hint">Plantillas actuales. <a href="'+esc(f.source)+'" target="_blank" rel="noopener">Ficha histórica de FIFA</a></p>':''}
    <div class="inline-actions">${btn(icon('play')+' '+(pending?'Retomar en 3D':'Jugar en 3D'),'play',true)}${canSimulate?btn('Simular partido','simulate'):''}${rival?btn('Ver plantilla rival','rival-roster',false,'data-id="'+esc(rival.id)+'"'):''}</div>`);
}
const difficultyLabel=()=>({easy:'Fácil',normal:'Normal',hard:'Difícil',adaptive:'Adaptable'}[s.settings.difficulty]);
const activePanel=page=>pageParent[page]||page;
function beginFixture(plan){
  return plan.kind==='league'?C.beginMatch(s):Club.beginExtra(s,plan.kind,plan.key);
}
function recordMatch(result,plan){
  if(saveConflict)throw Error('La partida cambió en otra pestaña.');
  let record;
  if(plan.kind==='league'){
    record=C.finishMatch(s,result,players,byId);
    Club.recordActivity(s,record,true);
    Revolution.matchday(s,record);
    if(Revolution.tickLoans(s,byId).length)Club.restoreClub(s);
  }else record=Club.finishExtra(s,result,players);
  if(!['friendly','draft','custom'].includes(plan.kind)&&!['world-cup'].includes(plan.key)&&!fixtureFor(plan)?.nation)Revolution.recordPlayers(s,result,record);
  Experience.matchDone(s,plan,record,result);
  persist();render();return record;
}
async function play3D(){
  if(match||loadingMatch||saveConflict)return;
  const plan=matchPlan,f=fixtureFor(plan);
  if(!f)return;
  $('#modal').close();
  loadingMatch=true;pauseAfterLoading=false;
  try{
    const {name,lineup,bench,formation,player}=matchSquad(plan);
    const pending=beginFixture(plan);
    persist();
    const {SoccerMatch}=await import('./match-101.js?v=11.5');
    const roster=new Map([...lineup,...bench].map(id=>[id,player(id)]));
    const matchState={...s,pending,lineup,bench,formation,clubName:name,
      matchColors:Revolution.kit(s,Club.KITS[s.clubProgress.kit].colors),experience:s.revolution.experience,
      settings:{...s.settings,duration:f.custom?.duration??s.settings.duration},custom:f.custom};
    const rival=C.clubProfile(f.opponent.clubId);
    const opponent=rival?{...f.opponent,badge:rival.badge,lineup:C.opponentPlayers(rival.id,byId).slice(0,11)}:f.opponent;
    const active=new SoccerMatch({state:matchState,byId:roster,opponent,home:f.home,
      scenario:plan.kind==='scenario'?f:f.scenario,onFinish:result=>recordMatch(result,plan),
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
  if(!f||['scenario','friendly','draft','survival','custom'].includes(plan.kind))return;
  const squad=matchSquad(plan);
  const pending=beginFixture(plan);
  const avgCondition=squad.lineup.reduce((total,id)=>total+squad.player(id).condition,0)/11;
  const league=plan.kind==='league';
  const ours=C.lineupRating(squad,{get:squad.player})-(100-avgCondition)*(league ? .032 : .075);
  const opponent=league?C.leagueStrength(f.opponent,s.division):f.opponent.rating;
  const random=C.seeded(s.seed+s.played*109+s.clubProgress.sequence*9221+93);
  const score=league?C.simulateLeagueScore:C.simulateScore;
  const [homeGoals,awayGoals]=score(f.home?ours:opponent,f.home?opponent:ours,random);
  const candidates=squad.lineup.filter(id=>C.positions(squad.player(id)).some(pos=>['ST','CF','LW','RW','CAM'].includes(pos)));
  const shooters=candidates.length?candidates:squad.lineup.slice(-4);
  const scorers=Array.from({length:f.home?homeGoals:awayGoals},()=>shooters[Math.floor(random()*shooters.length)]);
  const result=recordMatch({id:pending.id,homeGoals,awayGoals,mode:'simulation',scorers},plan);
  globalThis.AuraActivity?.markPlayed();
  modal('Resultado del partido',`<p class="section-meta">${esc(f.name)} · Simulado</p><div class="prematch-versus">
    <strong>${esc(squad.name)}</strong><span>${result.ourGoals}–${result.theirGoals}</span><strong>${esc(result.opponent)}</strong></div>
    <p class="reward-line">+${fmt(result.reward)} monedas</p><div class="inline-actions">${btn('Continuar','close-modal',true)}${btn('Ver mercado','result-market')}</div>`);
}
function showSettings(){
  if(!s)return;
  const options=(list,current)=>list.map(([value,name])=>`<option value="${value}" ${current===value?'selected':''}>${name}</option>`).join('');
  modal('Configuración',`<form id="settings-form" class="settings-form">
    <label>Nombre del club<input name="clubName" maxlength="28" required value="${esc(s.clubName)}"></label>
    <div class="field-row"><label>Dificultad<select name="difficulty">${options([['easy','Fácil'],['normal','Normal'],['hard','Difícil'],['adaptive','Adaptable']],s.settings.difficulty)}</select></label>
    <label>Duración<select name="duration">${options([[90,'1:30'],[120,'2:00'],[180,'3:00']],s.settings.duration)}</select></label></div>
    <div class="field-row"><label>Cámara<select name="camera">${options([['broadcast','TV · Transmisión'],['stadium','Arena Next · Pro Live'],['tele','Tele · Cercana'],['immersive','Campo · Ras de césped'],['wide','Panorámica']],s.settings.camera)}</select></label>
    <label>Gráficos<select name="quality">${options([['fluid','Fluido · objetivo 60 FPS'],['low','Rendimiento'],['medium','Equilibrado'],['high','Alto'],['ultra','Ultra']],s.settings.quality)}</select></label></div>
    <div class="field-row"><label>Ambiente<select name="stadium">${options([['night','Noche'],['sunset','Atardecer'],['day','Día']],s.settings.stadium)}</select></label>
    <label class="check-option"><input type="checkbox" name="macProfile" ${s.settings.macProfile?'checked':''}> Limitar renderizado a 60 FPS</label></div>
    <div class="field-row"><label>Clima<select name="weather">${options(AuraMatchWeather.modes.map(id=>[id,AuraMatchWeather.conditions[id]?.label??'Dinámico']),s.settings.weather??'clear')}</select></label>
    <label>Comentarios<select name="commentary">${options(AuraMatchCommentary.languages,AuraMatchCommentary.preference())}</select></label></div>
    <label>Tamaño de controles táctiles<select name="touchSize">${options([['compact','Compacto'],['standard','Estándar'],['large','Grande']],s.settings.touchSize??'standard')}</select></label>
    <details><summary>Personalizar teclas</summary><div class="field-row">${Object.entries({pass:'Pase',shoot:'Tiro',loft:'Pase alto',tackle:'Entrada',change:'Cambiar jugador'}).map(([action,label])=>
      `<label>${label}<select name="key-${action}">${options(C.KEY_OPTIONS[action].map(value=>[value,value==='Space'?'Espacio':value.slice(3)]),C.keyLayout(s.settings)[action])}</select></label>`).join('')}</div></details>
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
    for(const key of ['difficulty','camera','quality','stadium','weather']) s.settings[key]=data.get(key);
    s.settings.duration=Number(data.get('duration'));
    s.settings.touchSize=data.get('touchSize');
    s.settings.keys=C.keyLayout({keys:Object.fromEntries(Object.keys(C.KEY_OPTIONS).map(action=>[action,data.get('key-'+action)]))});
    AuraMatchCommentary.setPreference(data.get('commentary'));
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
function showData(){modal('JUGADORES Y FUENTES',`<div class="modal-text"><p><strong>${fmt(players.length)} jugadores reales</strong> incluidos en la base FC 26 de referencia, con clubes, países, posiciones y atributos. No es una lista de todos los futbolistas del mundo.</p><p><strong>Fecha de los datos:</strong> 21 de septiembre de 2025. Clubes, edades y medias corresponden a esa fecha; no es una base en directo ni la base oficial de DLS 2026.</p><p>Base preparada por <a href="https://github.com/thompgt/fc26-player-analysis" target="_blank" rel="noopener">thompgt / fc26-player-analysis</a>, a partir de <a href="https://www.kaggle.com/datasets/rovnez/fc-26-fifa-26-player-data" target="_blank" rel="noopener">rovnez · FC 26 Player Data</a> (CC BY, según la fuente). Se normalizaron los campos y se adaptaron los precios a AURA.</p><p>Retratos: servidor público de imágenes de EA; algunas cartas muestran una silueta cuando no hay fotografía. Motor 3D: <a href="https://threejs.org" target="_blank" rel="noopener">Three.js</a>, licencia MIT.</p><p>AURA DREAM 27 es un juego original inspirado en juegos de carrera futbolística. DREAM organiza clubes reales en sus propias divisiones. Las plantillas rivales usan el catálogo de septiembre de 2026 y los escudos locales de AURA. Las caras son aproximaciones 3D con retratos fotográficos cuando están disponibles; no son escaneos. Proyecto no afiliado a First Touch Games, Dream League Soccer ni EA.</p></div>`);}
function decodeCareer(value){
  const validPlayers=new Map(players.map(player=>[player.id,player]));
  for(const player of Revolution.youthFromSave(value?.revolution?.youth))validPlayers.set(player.id,player);
  return C.validateSave(value,validPlayers);
}
function restoreCareer(value){
  Revolution.restore(value);
  Club.restoreClub(value);
  installYouth(value);
}
function installYouth(value){
  for(const id of byId.keys())if(id.startsWith('cantera-'))byId.delete(id);
  for(const player of value.revolution.youth)byId.set(player.id,player);
}

function selectValues(name,label,options,selected){
  return '<label>'+esc(label)+'<select name="'+name+'">'+Object.entries(options).map(([id,value])=>
    '<option value="'+esc(id)+'" '+(id===selected?'selected':'')+'>'+esc(value)+'</option>').join('')+'</select></label>';
}
function experienceFields(){
  const data=s.revolution.experience;
  return '<div class="field-row">'+selectValues('style','Tribunas',Experience.STYLES,data.venue.style)+
    selectValues('turf','Césped',Experience.TURFS,data.venue.turf)+selectValues('lines','Líneas',Experience.LINES,data.venue.lines)+'</div>'+
    '<div class="field-row">'+selectValues('mark','Emblema',Experience.MARKS,data.mark)+
    selectValues('pattern','Patrón del uniforme',Experience.PATTERNS,data.pattern)+
    '<label>Borde del escudo<input type="color" name="trim" value="'+esc(data.trim)+'"></label></div>'+
    '<div class="field-row">'+selectValues('avatar','Color de perfil',Experience.AVATARS,data.avatar)+
    selectValues('shortcut','Acceso rápido',Experience.SHORTCUTS,data.shortcut)+'</div>'+
    '<label class="check-option"><input name="autoQuick" type="checkbox" '+(data.autoQuick?'checked':'')+'> Acceso rápido según tus visitas</label>'+
    '<label class="check-option"><input name="sound" type="checkbox" '+(data.sound?'checked':'')+'> Sonido al navegar</label>';
}
function openRulebook(){
  const rule=s.revolution.experience.rule;
  modal('Reglas del encuentro','<form id="rules-form" class="settings-form">'+selectValues('mode','Regla',Experience.RULES,rule.mode)+
    selectValues('duration','Duración real',{'90':'90 segundos','120':'2 minutos','180':'3 minutos'},String(rule.duration))+
    '<label>Media del rival<input type="number" min="56" max="93" name="rating" value="'+rule.rating+'" required></label>'+
    '<p>Gol de oro termina con el primer gol. El modo equilibrado iguala la media y los atributos a 77. Estos amistosos no cambian la tabla.</p>'+
    '<button class="btn primary">Preparar partido</button></form>');
  $('#rules-form').onsubmit=event=>{
    event.preventDefault();
    if(saveConflict)return;
    const f=new FormData(event.target),mode=f.get('mode'),duration=Number(f.get('duration')),rating=Number(f.get('rating'));
    if(!Object.hasOwn(Experience.RULES,mode)||![90,120,180].includes(duration)||!Number.isInteger(rating)||rating<56||rating>93)return;
    s.revolution.experience.rule={mode,duration,rating};
    if(persist())showPreMatch('custom',mode);
  };
}
function viewScoutingOdds(tier,kind){
  if(!Object.hasOwn(Club.RECRUITERS,tier))return;
  const spec=Club.RECRUITERS[tier],eligible=Club.recruitCandidates(s,players,tier,kind,recruitPosition);
  const distribution=Experience.trainingChance(eligible,spec.range);
  const picks=kind==='scout'?Math.min(2,eligible.length):Math.min(1,eligible.length);
  const rate=amount=>new Intl.NumberFormat('es-EC',{maximumFractionDigits:2}).format(amount)+'%';
  modal('Probabilidades · '+spec.name,'<p>'+eligible.length+' candidatos disponibles para el filtro de posición. Cada candidato tiene '+
    (eligible.length?rate(picks*100/eligible.length):'0%')+' de aparecer en esta búsqueda.</p><ul>'+
    distribution.map(group=>'<li>'+group.rating+' GRL · '+rate(group.percentage)+' en la primera selección</li>').join('')+'</ul>');
}
function showTransferOffer(kind,reveal=false){
  const {secret,limited,midnight}=Experience.marketOffers(s,players);
  const player=kind==='limited'?limited:secret;
  if(!player)throw Error('No quedan ofertas de ese tipo en esta ventana.');
  const cost=Experience.offerPrice(player,kind);
  const shown=reveal||kind==='limited';
  const block=shown?card(player):'<p>'+esc(posLabel(player))+' · '+esc(player.country)+' · '+player.age+' años</p><p>Dato del ojeador · Ritmo '+player.pace+' y pase '+player.passing+'.</p>';
  modal(shown?esc(player.name):'Jugador secreto',block+'<div class="live-clock"><time data-dream-deadline="'+midnight+'"></time></div>'+
    (shown?btn('Fichar · '+fmt(cost)+' monedas','special-sign',true,'data-id="'+esc(player.id)+'" data-kind="'+kind+'" '+(s.coins<cost||s.roster.length>=32?'disabled':'')):
      btn('Revelar jugador','reveal-secret',true)));
  updateDeadlines();
}
function updateDeadlines(){
  if(document.hidden)return;
  document.querySelectorAll('[data-dream-deadline]').forEach(el=>{
    const total=Math.max(0,Math.ceil((Number(el.dataset.dreamDeadline)-Date.now())/1000));
    const clock=[Math.floor(total/3600),Math.floor(total/60)%60,total%60].map(n=>String(n).padStart(2,'0')).join(':');
    el.textContent=total?'Vence en '+clock:'Oferta finalizada';
  });
}
setInterval(updateDeadlines,1000);

function tutorial(){
  const data=s.revolution.experience;
  if(data.tutorial===4)return;
  if(data.tutorial<2){
    data.tutorial=1;persist();
    modal('Primeros pasos','<p>En Plantilla, selecciona una tarjeta y después otro puesto para intercambiar a dos futbolistas.</p>'+
      btn('Abrir plantilla','tutorial-team',true));
  }else{
    data.tutorial=3;persist();
    modal('Primer remate','<p>Entra al campo de prácticas y usa Disparo. Termina la sesión para ganar 250 monedas.</p>'+
      btn('Preparar práctica','extra-pre',true,'data-id="practice" data-kind="custom"'));
  }
}
function playerSpecials(p){
  const id=p.id,data=s.revolution.experience,skill=Experience.SPECIALS[data.skills[id]];
  const played=s.revolution.stats[id]?.played??0;
  const age=p.age+(id.startsWith('cantera-')?0:s.season-1);
  const skills=skill?'<p>Especialidad · '+esc(skill.label)+'</p>':'<details><summary>Especialidad · '+Math.min(played,6)+'/6 partidos</summary>'+
    Object.entries(Experience.SPECIALS).map(([key,value])=>btn(esc(value.label)+' · +'+value.bonus,'unlock-skill',false,
      'data-id="'+esc(id)+'" data-kind="'+key+'" '+(played<value.matches||s.clubProgress.tokens<2?'disabled':''))).join('')+
    '<p>Cada especialidad cuesta dos fichas y mejora un atributo en el campo.</p></details>';
  return skills+(age>=38&&!s.revolution.loans[id]?'<details><summary>Retiro · '+age+' años</summary><p>Subirá un juvenil en su puesto.</p>'+
    btn('Confirmar retiro','retire-player',false,'data-id="'+esc(id)+'"')+'</details>':'');
}

function editIdentity(){
  const id=s.revolution.identity;
  modal('Identidad de tu club',`<form id="identity-form" class="settings-form">
    <label>Nombre del estadio<input name="stadium" required maxlength="32" value="${esc(id.stadium)}"></label>
    <label>Lema del club<input name="motto" maxlength="38" value="${esc(id.motto)}"></label>
    <div class="field-row"><label>Forma del escudo<select name="shape">${Object.entries(Revolution.CRESTS).map(([value,label])=>`<option value="${value}" ${id.shape===value?'selected':''}>${label}</option>`).join('')}</select></label>
    <label>Menús<select name="theme"><option value="light">Celeste</option><option value="dark" ${id.theme==='dark'?'selected':''}>Oscuro</option></select></label></div>
    <label class="check-option"><input name="customKit" type="checkbox" ${id.customKit?'checked':''}> Usar mis colores en el campo</label>
    <div class="field-row"><label>Principal<input name="primary" type="color" value="${id.primary}"></label><label>Secundario<input name="secondary" type="color" value="${id.secondary}"></label></div>
    ${experienceFields()}
    <div class="kit-preview-editor" data-kit-preview aria-label="Vista del uniforme"></div>
    <button class="btn primary" type="submit">Guardar identidad</button></form>`);
  const form=$('#identity-form'),preview=form.querySelector('[data-kit-preview]');
  const previewKit=()=>{
    const options=new FormData(form);
    preview.style.setProperty('--shirt-primary',options.get('primary'));
    preview.style.setProperty('--shirt-secondary',options.get('secondary'));
    preview.dataset.pattern=options.get('pattern');
  };
  form.addEventListener('input',previewKit);previewKit();
  form.onsubmit=event=>{
    event.preventDefault();
    if(saveConflict)return;
    const input=Object.fromEntries(new FormData(event.target));
    Revolution.saveIdentity(s,{...input,customKit:input.customKit==='on'});
    Experience.appearance(s.revolution.experience,input);
    Experience.navSound(s.revolution.experience.sound);
    if(persist()){$('#modal').close();render();toast('Identidad actualizada.');}
  };
}
function negotiatePlayer(id){
  const p=byId.get(id);
  if(!p||!s.market.includes(id))return;
  const asking=C.price(p),fee=Revolution.loanFee(p);
  const comparisons=Object.entries({pace:'Velocidad',shooting:'Tiro',passing:'Pase',defending:'Defensa',physical:'Físico'}).map(([key,label])=>{
    const similar=s.lineup.map(getPlayer).filter(player=>C.fits(player,C.positions(p)[0])>=2);
    const best=similar.reduce((value,player)=>Math.max(value,Number(player[key])||0),0);
    return `<div class="recruit-row"><strong>${label}</strong><span>${p[key]??'—'} · Mejor titular ${best||'—'}</span></div>`;
  }).join('');
  modal('Negociar fichaje',`<p>${esc(p.name)} · ${p.overall} GRL · Precio: ${fmt(asking)} monedas</p>${comparisons}
    <form id="dream-offer" class="settings-form"><label>Oferta<input name="price" type="number" min="1" max="${asking}" step="1" value="${Math.min(asking,s.coins)}" required></label>
    <button type="submit" class="btn primary">Presentar oferta</button><p role="status"></p></form>
    ${btn('Cesión por 4 jornadas · '+fmt(fee)+' monedas','loan-player',false,`data-id="${esc(id)}" ${s.coins<fee?'disabled':''}`)}`);
  const form=$('#dream-offer');
  form.onsubmit=event=>{
    event.preventDefault();if(saveConflict)return;
    const result=Revolution.negotiate(s,p,Number(new FormData(form).get('price')));
    if(!result.ok){form.querySelector('[role="status"]').textContent='Oferta rechazada. El club solicita al menos '+fmt(result.minimum)+' monedas.';return;}
    Club.recordSigning(s);Club.keepLockedOffer(s);persist();$('#modal').close();render();toast(p.name+' fichado.');
  };
}
function beginStreet(size){
  if(match||loadingMatch||AuraStreet.isRunning()||![3,5].includes(size))return;
  const current=s;
  const squad=s.lineup.map(getPlayer).filter(Boolean);
  const roster=squad.slice().sort((a,b)=>b.overall-a.overall).slice(0,size);
  const rival=['Ángel Vega','Nico Vidal','Bruno Norte','Gael Díaz','Andrés Luna'].slice(0,size).map((name,i)=>({id:'street-rival-'+i,name,overall:Math.min(88,76+(8-s.division)*2),pos:i===0?'POR':'MC'}));
  AuraStreet.open(roster,rival,{brand:'DREAM STREET',homeName:s.clubName,awayName:'Barrio Estelar',goalLimit:5,seconds:120,onFinish:result=>{
    if(s!==current||saveConflict)return;
    const games=s.revolution.sideGames;
    games.streetGames++;
    if(result.home>result.away){games.streetWins++;s.clubProgress.xp+=35;}
    else s.clubProgress.xp+=15;
    persist();render();
  },onClose:()=>render()});
}
function showShootout(newGame=false){
  const games=s.revolution.sideGames;
  if(newGame||!games.shootout){
    const rating=Math.max(45,C.lineupRating(s,{get:getPlayer}));
    games.shootout=AuraPenaltyChallenge.create(s.clubName,s.clubName==='Barrio Estelar'?'Club Boreal':'Barrio Estelar',rating,78);
    persist();
  }
  const contest=games.shootout,ended=contest.status==='finished',attacking=AuraPenaltyChallenge.side(contest)===0;
  const directions={left:'Izquierda',center:'Centro',right:'Derecha'};
  const last=contest.kicks.at(-1);
  const hint=last?(last.side===0?'Tu tiro · ':'Tiro rival · ')+(last.scored?'Gol':'Sin gol'):'';
  modal('Penaltis de DREAM',`<div class="prematch-versus"><strong>${esc(contest.home)}</strong><span>${contest.score.join('–')}</span><strong>${esc(contest.away)}</strong></div>
    <p role="status">${ended?'Ganador · '+esc(contest.winner):attacking?'Elige dónde disparar.':'Elige hacia dónde lanzarte.'} ${hint}</p>
    <div class="tab-row">${ended?btn('Nueva tanda','new-shootout',true):AuraPenaltyChallenge.directions.map(direction=>
      btn(directions[direction],'shootout-kick',false,`data-id="${direction}"`)).join('')}</div>
    <p>Victorias en penaltis · ${games.penaltyWins}</p>`);
}
function showFreeKicks(last=null){
  const games=s.revolution.sideGames,area=SetPieces.target(games.freeAttempts);
  modal('Tiros libres de DREAM',`<p class="section-meta">Aciertos: ${games.freeHits} de ${games.freeAttempts} · Récord ${games.freeBest}/5</p>
    ${area?`<p>Objetivo: <strong>${area.position}</strong> · Portería a ${area.x} m. Supera la barrera y ajusta el efecto.</p>
      <form id="free-kick-form" class="settings-form">
        ${[['angle','Ángulo',-19,19,0],['power','Potencia',25,100,42],['lift','Elevación',4,27,25],['curve','Efecto',-1,1,0]].map(([key,label,min,max,value])=>
          `<label>${label}<input type="range" name="${key}" min="${min}" max="${max}" step="${key==='curve'?'.1':'1'}" value="${value}"><output>${value}</output></label>`).join('')}
        <button class="btn primary" type="submit">Disparar</button></form>`:btn('Volver a entrenar','reset-free-kicks',true)}
    <p role="status">${esc(last?.message??'')}</p>${last?`<canvas id="free-kick-flight" width="420" height="120" aria-label="Trayectoria del último tiro"></canvas>`:''}`);
  if(last){
    const ctx=$('#free-kick-flight').getContext('2d');
    ctx.fillStyle='#e8f4ff';ctx.fillRect(0,0,420,120);
    ctx.fillStyle='#8aa9c5';ctx.fillRect(125,74,6,36);
    ctx.strokeStyle='#125ca8';ctx.lineWidth=3;ctx.beginPath();
    last.samples.forEach((p,i)=>{const x=12+p.x*12,y=110-p.y*10;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});
    ctx.stroke();
  }
  const form=$('#free-kick-form');
  if(!form)return;
  form.oninput=event=>{if(event.target.type==='range')event.target.nextElementSibling.value=event.target.value;};
  form.onsubmit=event=>{
    event.preventDefault();
    if(saveConflict)return;
    const values=Object.fromEntries([...new FormData(form)].map(([key,value])=>[key,Number(value)]));
    const rating=Math.max(...s.lineup.map(id=>getPlayer(id)?.shooting??60));
    const shot=SetPieces.shoot(area,values,rating);
    games.freeAttempts++;if(shot.hit)games.freeHits++;
    games.freeBest=Math.max(games.freeBest,games.freeHits);
    if(games.freeAttempts===5&&games.freeHits>=3&&games.freePaid!==s.season){games.freePaid=s.season;s.coins+=500;}
    persist();showFreeKicks(shot);
  };
}
function exportSave(){const blob=new Blob([JSON.stringify({app:'AURA DREAM',exportedAt:new Date().toISOString(),career:s},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`AURA_DREAM_partida_T${s.season}_J${s.league.round}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Copia de la partida descargada.');}
async function importSave(e){
  const file=e.target.files[0];if(!file)return;
  try{if(file.size>2e6)throw Error('La copia es demasiado grande.');const value=JSON.parse(await file.text());const candidate=decodeCareer(value.career??value);modal('IMPORTAR PARTIDA',`<p class="modal-text">Vas a cargar la partida de <strong>${esc(candidate.clubName)}</strong>, temporada ${candidate.season}, jornada ${candidate.league.round}. Sustituirá el progreso de este navegador.</p><div class="inline-actions" style="margin-top:22px">${btn('DESCARGAR MI PARTIDA ACTUAL','export-save')}${btn('CARGAR ESTA COPIA','confirm-import',true)}</div>`);importSave.candidate=candidate;}catch(err){toast(err.message||'No se pudo leer la partida.',true);}
}
document.addEventListener('change',event=>{
  if(!s||saveConflict)return;
  const target=event.target;
  if(target.id==='formation'){
    try{C.setFormation(s,target.value,{get:getPlayer});selectedSlot=null;persist();render();}
    catch(error){toast(error.message,true);}
  }
  if(target.id==='recruit-position')recruitPosition=target.value;
  if(target.id==='dream-division-clubs'){
    divisionView=Number(target.value);render();
    $('#dream-division-clubs')?.focus({preventScroll:true});
  }
  if(target.id==='training-player'){trainingPlayer=target.value;render();}
  if(target.id==='dream-nation'&&Object.hasOwn(Contests.NATIONS,target.value)&&!Club.cupStatus(s,'world-cup').rounds.length&&s.clubProgress.pending?.key!=='world-cup'){
    if(Contests.nationalLineup(players,target.value).length!==11){toast('La base no tiene suficientes jugadores para esa selección.',true);return;}
    s.clubProgress.contests.nation=target.value;persist();render();
  }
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
  'bench','reserves','task-period','market-offers','market-watchlist','prev-page','next-page','clear-filters','mac-profile','fixture-filter','rival-roster']);
const actions={
  'close-modal':()=>$('#modal').close(), settings:showSettings, reload:()=>location.reload(),
  play:()=>play3D(), 'pre-match':()=>showPreMatch(), 'extra-pre':(id,kind)=>showPreMatch(kind,id),
  simulate, captain:showCaptain, 'rival-roster':showRivalRoster,
  'fixture-filter':id=>{
    if(!['upcoming','played','all'].includes(id))return;
    fixtureFilter=id;render();
    $(`[data-action="fixture-filter"][data-id="${id}"]`)?.focus({preventScroll:true});
  },
  'result-market':()=>{$('#modal').close();marketView='offers';go('market');},
  'market-offers':()=>{marketView='offers';render();},
  'market-watchlist':()=>{marketView='watchlist';render();},
  'club-identity':editIdentity,
  'rulebook':openRulebook,
  'analyze-market':()=>{
    const advice=AuraFootballAnalyst.signings({lineup:s.lineup.map(getPlayer),pool:s.market.filter(id=>!s.roster.includes(id)).map(getPlayer).filter(Boolean),
      budget:s.coins,price:C.price,position:p=>C.positions(p)[0]});
    modal('Analista de fichajes',advice.length?'<div class="squad-report">'+advice.map(({player,improvement,cost})=>
      '<div class="recruit-row"><span>'+esc(player.name)+' · +'+improvement+' GRL · '+fmt(cost)+' monedas</span>'+
      '<button class="btn" data-player="'+esc(player.id)+'">Abrir ficha</button></div>').join('')+'</div>':'<p>Las ofertas actuales están fuera de tu presupuesto o no mejoran la media en el puesto.</p>');
  },
  'scouting-odds':viewScoutingOdds,
  'secret-offer':()=>showTransferOffer('secret'),
  'reveal-secret':()=>showTransferOffer('secret',true),
  'limited-offer':()=>showTransferOffer('limited'),
  'special-sign':(id,kind)=>{
    const {player,cost}=Experience.signOffer(s,players,id,kind);
    Revolution.recordTransfer(s,player,'special',cost);Club.recordSigning(s);
    if(persist()){$('#modal').close();render();toast(player.name+' llega al club.');}
  },
  'tutorial':tutorial,
  'tutorial-team':()=>{$('#modal').close();go('team');},
  'unlock-skill':(id,kind)=>{
    Experience.unlock(s,id,kind);
    if(persist()){showPlayer(id);toast('Especialidad desbloqueada.');}
  },
  'retire-player':id=>{
    const data=byId.get(id);
    if(!data)return;
    const prospect=Revolution.retire(s,data);
    byId.set(prospect.id,prospect);
    if(persist()){$('#modal').close();render();showPlayer(prospect.id);toast(prospect.name+' sube de la cantera.');}
  },
  'expand-stand':id=>changeClub(()=>Revolution.expand(s,'stands',id),'Grada ampliada.'),
  'expand-facility':id=>changeClub(()=>Revolution.expand(s,'facilities',id),'Instalación mejorada.'),
  'choose-sponsor':id=>changeClub(()=>Revolution.chooseSponsor(s,id),'Patrocinio firmado para la temporada.'),
  'academy-prospect':()=>{
    const prospect=Revolution.academyProspect(s);
    byId.set(prospect.id,prospect);persist();render();showPlayer(prospect.id);
    toast(prospect.name+' se incorpora desde la cantera.');
  },
  'start-draft':()=>changeClub(()=>Contests.startDraft(s),'Circuito de draft iniciado.'),
  'select-draft':id=>changeClub(()=>Contests.select(s,players,id),'Jugador seleccionado.'),
  'start-survival':()=>changeClub(()=>Contests.startSurvival(s),'Racha de supervivencia iniciada.'),
  'street-dream':id=>beginStreet(Number(id)),
  'show-shootout':()=>showShootout(),
  'show-free-kicks':()=>showFreeKicks(),
  'reset-free-kicks':()=>{
    const games=s.revolution.sideGames;games.freeAttempts=0;games.freeHits=0;persist();showFreeKicks();
  },
  'new-shootout':()=>showShootout(true),
  'shootout-kick':id=>{
    const games=s.revolution.sideGames,contest=games.shootout;
    if(!AuraPenaltyChallenge.kick(contest,id))return;
    if(contest.status==='finished'&&contest.winner===contest.home){
      games.penaltyWins++;
      if(games.penaltyPaid!==s.season){games.penaltyPaid=s.season;s.coins+=450;}
    }
    persist();showShootout();
  },
  'toggle-board':()=>changeClub(()=>{const id=s.revolution.identity;id.board=id.board==='angled'?'flat':'angled';}),
  'reserve-offer':id=>{const locked=Club.setLockedOffer(s,id);persist();render();toast(locked?'Oferta reservada para la siguiente ventana.':'Oferta liberada.');},
  recruit:(id,kind)=>{
    const found=Club.recruit(s,players,id,kind,recruitPosition);
    if(kind==='agent')Revolution.recordTransfer(s,found[0],'agent',0);
    persist();render();
    if(kind==='agent')showPlayer(found[0].id);
    toast(kind==='agent'?'Nuevo fichaje · '+found[0].name:'Ofertas recibidas · '+found.map(player=>player.name).join(', '));
  },
  'toggle-watch':id=>{
    const watching=C.toggleWatch(s,byId.get(id));persist();render();showPlayer(id);
    toast(watching?'Jugador añadido al seguimiento.':'Jugador eliminado del seguimiento.');
  },
  'buy-player':id=>{
    const player=byId.get(id),price=C.buy(s,player);
    Revolution.recordTransfer(s,player,'bought',price);Club.recordSigning(s);Club.keepLockedOffer(s);persist();$('#modal').close();render();
    toast('¡Fichado! '+getPlayer(id).name+' ya forma parte de tu club.');
  },
  'negotiate-player':negotiatePlayer,
  'loan-player':id=>{
    const player=byId.get(id);
    Revolution.loan(s,player);Club.keepLockedOffer(s);persist();$('#modal').close();render();toast(player.name+' llega cedido por cuatro jornadas.');
  },
  'scout-player':id=>{
    C.scout(s,byId.get(id));Club.recordScouting(s);persist();$('#modal').close();marketView='offers';go('market');toast('Oferta recibida por '+getPlayer(id).name+'.');
  },
  'release-player':id=>{
    const player=getPlayer(id);
    modal('Vender jugador',`<p class="modal-text">${esc(player.name)} saldrá de tu plantilla y recibirás ${fmt(C.sellPrice(byId.get(id)))} monedas.</p><div class="inline-actions">${btn('Confirmar venta','confirm-release',false,`data-id="${id}"`)}</div>`);
  },
  'confirm-release':id=>{
    if(s.revolution.loans[id])throw Error('Una cesión no se puede vender.');
    const player=byId.get(id),value=C.release(s,player);
    Revolution.recordTransfer(s,player,'sold',value);Club.restoreClub(s);persist();$('#modal').close();render();toast(player.name+' vendido · +'+fmt(value)+' monedas.');
  },
  'next-season':()=>{
    const movement=C.nextSeason(s);
    if(movement==='Ascenso')s.revolution.experience.promotion++;
    Revolution.tickLoans(s,byId,true);Revolution.developYouth(s);Club.restoreClub(s);persist();render();
    if(movement==='Ascenso')modal('¡Ascendiste!','<div class="dream-promotion">'+icon('trophy')+'<h3>'+esc(C.DIVISIONS[s.division-1])+'</h3><p>Temporada '+s.season+' · +2.000 monedas</p>'+btn('Continuar','close-modal',true)+'</div>');
    else toast(movement+' · Temporada '+s.season);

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
  'set-kit':id=>{if(Object.hasOwn(Club.KITS,id))changeClub(()=>{s.clubProgress.kit=id;s.revolution.identity.customKit=false;},'Nueva equipación seleccionada.');},
  upgrade:()=>changeClub(()=>C.upgradeStadium(s),'Estadio ampliado.'),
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
    s=importSave.candidate;importSave.candidate=null;restoreCareer(s);persist();$('#modal').close();render();toast('Partida cargada.');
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
    try{
      const previous=JSON.parse(localStorage.getItem(C.SAVE_KEY)),loading=$('#loading-caption');
      if(loading&&previous&&Number.isInteger(previous.season)&&Number.isFinite(previous.coins)){
        loading.textContent=`Temporada ${previous.season} · ${fmt(previous.coins)} monedas · Cargando tu carrera…`;
      }
    }catch{}
    const [data,images,codes]=await Promise.all(['./dream/data/players.json','./dream/data/portraits.json','./dream/data/countries.json'].map(async url=>{const r=await fetch(url);if(!r.ok)throw Error('No se pudo cargar '+url);return r.json();}));
    players=C.unpack(data);byId=new Map(players.map(p=>[p.id,p]));players.forEach(p=>p.search=normal(`${p.name} ${p.fullName} ${p.club} ${p.country}`));portraits=new Set(images);countryCodes=codes;
    try{
      savedRaw=localStorage.getItem(C.SAVE_KEY);
      s=savedRaw?decodeCareer(JSON.parse(savedRaw)):C.newCareer(players);
      if(!savedRaw&&/Mac/.test(navigator.userAgent)){s.settings.macProfile=true;s.settings.camera='stadium';s.settings.quality='fluid';}
    }
    catch{let raw;try{raw=localStorage.getItem(C.SAVE_KEY);if(raw)localStorage.setItem(C.SAVE_KEY+'_recovery_'+Date.now(),raw);}catch{}s=C.newCareer(players);toast('No se pudo cargar la partida. Conservamos una copia de recuperación cuando el navegador lo permite.',true);}
    restoreCareer(s);
    const invitation=new URLSearchParams(location.search);
    if(invitation.has('sala')||invitation.has('torneo')||invitation.has('clasificacion'))page='online';
    persist();$('#catalogue-count').textContent=`${fmt(players.length)} jugadores en el catálogo`;render();
    syncProfile();
    // Exposes only read-only diagnostics for checking the shipped data and engine.
    window.AuraDream=Object.freeze({version:'11.5',getSnapshot:()=>structuredClone(s),playerCount:players.length});
  }catch(err){$('#content').innerHTML=`<div class="loading"><h1>NO PUDIMOS CARGAR TU CARRERA</h1><p>Comprueba tu conexión y vuelve a intentarlo.</p><button class="btn primary" id="retry-load" style="margin-top:20px">VOLVER A INTENTAR</button></div>`;$('#retry-load').onclick=boot;console.error(err);}
}
const syncProfile=AuraProfiles.watch('dream',profileSnapshot,applyProfileCommands);
AuraProfileCloud.register('dream',{
  export(){return savedRaw;},
  import(raw){
    if(match||loadingMatch)throw Error('Termina el partido antes de restaurar.');
    const next=decodeCareer(JSON.parse(raw));
    Club.restoreClub(next);Revolution.restore(next);
    if(!persist(next))throw Error('No se pudo guardar la copia en este navegador.');
    s=next;installYouth(s);render();syncProfile();
  },
});
boot();

// The parent owns mode navigation; DREAM owns only its career save.
if(window.parent!==window)document.body.classList.add('dream-embedded');
$('#dream-back-aura').addEventListener('click',event=>{if(window.parent!==window){event.preventDefault();window.parent.postMessage({type:'AURA_DREAM_CLOSE'},location.origin);}});
window.addEventListener('message',event=>{
  if(window.parent===window||event.origin!==location.origin||event.source!==window.parent)return;
  if(event.data?.type==='AURA_DREAM_PAUSE'){pauseAfterLoading=true;match?.pause();}
  if(event.data?.type==='AURA_DREAM_PAUSE'&&globalThis.AuraStreet?.getSession())AuraStreet.getSession().game.paused=true;
});

// Keep the DREAM brand inside this mode when the document base points to AURA.
document.querySelector(".brand").addEventListener("click",event=>{event.preventDefault();go("home");});
