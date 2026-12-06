/* Original console-style AURA UT experience; all opponents and prices are local AI. */
const AuraUTUI=(()=>{
  "use strict";
  const U=AuraUT,esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const Content=globalThis.AuraUTContent112;
  const coinsText=amount=>amount.toLocaleString('es-EC')+' monedas';
  // Ignore quote style and repeated spaces in searches; keep card names intact.
  const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/['’‘ʼ“”"]/g,'').replace(/\s+/g,' ');
  const cleanStart=()=>typeof AuraCleanStart!=='undefined'&&AuraCleanStart.enabled;
  // Independent, versioned Ultimate Team backup; never change career saves.
  const SAVE_KEY=AuraUTSave.KEY;
  const allFormations=new Set(Object.keys(AuraSquad.formations));
  function restoreSaved(){
    const restored=AuraUTSave.load(typeof localStorage==='undefined'?null:localStorage,allFormations);
    return restored.snapshot?{club:restored.snapshot.club,tab:restored.snapshot.tab,matchToken:restored.snapshot.matchToken,recovered:restored.recovered}:null;
  }
  function persistClub(){
    if(!club)return false;
    let saved=false;
    try{saved=AuraUTSave.save(localStorage,{version:2,club,tab,matchToken},allFormations);}catch{}
    utSaveStatus=saved?'':'No se pudo guardar Ultimate Team. Puedes descargar un respaldo desde la pestaña Respaldo.';
    return saved;
  }
  function commitClubChange(update,targetTab=tab){
    const original=AuraUTSave.load(localStorage,allFormations).snapshot;
    if(!original||JSON.stringify(original.club)!==JSON.stringify(club)){
      return {error:'El guardado cambió. Vuelve a abrir Ultimate Team antes de confirmar.'};
    }
    const updated=original.club;
    if(U.hasAdminUnlimited?.(club))U.setUnlimited(updated,true);
    const result=update(updated);
    if(result.error)return result;
    if(!AuraUTSave.save(localStorage,{version:2,club:updated,tab:targetTab,matchToken},allFormations)){
      return {error:'El cambio no se guardó. Tu club conserva las cartas y las monedas.'};
    }
    Object.assign(club,updated);
    utSaveStatus='';
    tab=targetTab;
    return result;
  }
  const restored=restoreSaved();
  let club=restored?.club||null,tab=restored?.tab||'home',pickerSlot=0,marketQuery='',clubQuery='',position='all',marketMin=0,marketMax=0,marketOrder='price',packIndex=0,matchToken=restored?.matchToken||0,playMode='battles',sbcType=null,sbcSelection=new Set(),cachedPool=null,signature='';
  let affordableOnly=false,clubOrder='overall',clubSubset='all';
  let utSaveStatus=restored?.recovered?'Se recuperó tu copia anterior de Ultimate Team.':'';
  let promotionFeed=null,promotionFetchedAt=0,promotionSignature='',pendingDiscard=null,starterStatus='';
  function profileSnapshot(){
    const saved=AuraUTSave.load(localStorage,allFormations).snapshot?.club;
    if(!saved)return null;
    return {after:AuraProfileAdjustments.revision(saved,AuraProfiles.username()),inventory:{coins:saved.coins,players:[
      ...saved.owned.map(card=>({id:'owned:'+card.id,name:card.name,rating:card.overall})),
      ...saved.duplicates.map(card=>({id:'duplicate:'+card.uid,name:card.name,rating:card.overall})),
    ]}};
  }
  function exportProfileBackup(){
    const snapshot=AuraUTSave.load(localStorage,allFormations).snapshot;
    return snapshot?AuraUTSave.exportData(snapshot,allFormations):null;
  }
  function importProfileBackup(raw){
    if(typeof AuraArena!=='undefined'&&AuraArena.isRunning())throw Error('Termina el partido antes de restaurar.');
    const snapshot=AuraUTSave.importData(raw,allFormations);
    if(!snapshot)throw Error('La copia de Ultimate Team no es válida.');
    if(!AuraUTSave.save(localStorage,snapshot,allFormations))throw Error('No pudimos guardar el club en este navegador.');
    club=snapshot.club;tab=snapshot.tab;matchToken=snapshot.matchToken;
    pendingDiscard=null;sbcSelection.clear();
    if(document.querySelector('.ut-top'))renderMain();
  }
  function applyProfileCommands(commands){
    const saved=AuraUTSave.load(localStorage,allFormations).snapshot;
    if(!club||!saved||JSON.stringify(saved.club)!==JSON.stringify(club))return false;
    const result=AuraProfileAdjustments.apply(club,commands,(next,id)=>{
      const duplicate=id.startsWith('duplicate:');
      const key=id.slice(duplicate?'duplicate:'.length:'owned:'.length);
      const removed=AuraClubManagement.remove(next,key,duplicate);
      return removed?{card:removed.player,slot:removed.slot,duplicate}:null;
    },AuraProfiles.username(),(next,entry)=>!AuraClubManagement.putBack(next,entry).error);
    if(!result||!AuraUTSave.save(localStorage,{...saved,club:result.club},allFormations))return false;
    Object.assign(club,result.club);
    if(document.querySelector('.ut-top')&&(result.removed||result.restored||result.deducted||result.credited)){
      if(result.removed||result.restored)renderMain();
      const message=result.removed?'Cartas retiradas: '+result.removed:result.restored?'Cartas restauradas: '+result.restored:
        (result.credited?'+':'−')+(result.credited||result.deducted).toLocaleString('es-EC')+' monedas';
      notify('Ajuste del creador · '+message);
    }
    return true;
  }
  function affordable(cost){return typeof U.canAfford==='function'?U.canAfford(club,cost):club.coins>=cost;}
  const tabs=[['home','Inicio'],['events','Eventos actuales'],['squad','Plantilla'],['play','Jugar'],['store','Tienda'],['market','Mercado'],['sbc','DCP'],['objectives','Objetivos'],['club','Mi club'],['evolutions','Evoluciones'],['backup','Respaldo']];
  if(Content)tabs.splice(2,0,['promotions','Promociones']);
  if(globalThis.AuraAuctions)tabs.splice(6,0,['auctions','Subastas']);
  const Competition=globalThis.AuraUTCompetition;
  const fit=(player,position)=>position==='POR'?(player.pos==='POR'?3:0):player.pos==='POR'?0:Math.max(0,3-Math.ceil(AuraSquad.positionPenalty(player,position)/4));
  if(Competition)tabs.splice(3,0,['competitive','Draft y colecciones']);
  const Seasons=globalThis.AuraUTSeason;
  if(Seasons)tabs.splice(2,0,['season','Temporada']);
  function pool(){
    const stamp=World.getStats().players;if(cachedPool&&signature===stamp)return cachedPool;signature=stamp;
    const defs=Competitions.definitions.filter(d=>d.external).slice().sort((a,b)=>b.id.length-a.id.length);
    cachedPool=AuraEvolution.pool().map(p=>{const def=defs.find(d=>String(p.catalogClub||p.club).startsWith(d.id+'-'));return {...p,leagueId:def?.id||'reference',leagueLabel:def?.name||'Referencia mundial'};});return cachedPool;
  }
  const title=(eyebrow,heading,body='')=>'<div class="ut-title"><span class="eyebrow">'+eyebrow+'</span><h2>'+heading+'</h2>'+(body?'<p>'+body+'</p>':'')+'</div>';
  function stats(p){const ov=p.overall,def=['DFC','LI','LD','MCD'].includes(p.pos),att=['DC','ED','EI','SD'].includes(p.pos);return [['RIT',Math.max(35,Math.min(96,ov+(att?3:-5)))],['TIR',Math.max(25,ov+(att?1:def?-27:-8))],['PAS',Math.max(30,ov+(att?-10:def?-7:1))],['REG',Math.max(30,ov+(def?-15:1))],['DEF',Math.max(20,ov+(def?1:att?-40:-13))],['FIS',Math.max(35,Math.min(95,ov+(def?2:-8)))]];}
  function card(p,action='',data='',small=false){
    if(!p)return '<button class="ut-card ut-card-empty '+(small?'compact':'')+'" '+(action?'data-ut="'+action+'" '+data:'disabled')+' aria-label="Elegir jugador para puesto vacío"><strong>+</strong><small>PUESTO VACÍO</small></button>';
    const edition=p.event==='elite-112'?Content?.edition(p.edition):null;
    const rarity=edition?'elite-112-edition':['online-edition','ut-honor'].includes(p.event)?'online-edition':p.event==='admin-promo'?'creator-promo promo-theme-'+p.promoAccent:U.isChampions?.(p)?'champions':p.event===U.magia.id?'magia':p.event===U.barcelona.id?'barcelona':['sbc-stars','sbc-112'].includes(p.event)?'sbc-star':p.event===U.muralla.id?'muralla':p.event===U.ecuadorSbc.id?'ecuador':p.event===U.sigma.id?'sigma':p.event===U.argentina.id?'argentina':p.event===U.flashback.id?'flashback':p.overall>=75?'gold':p.overall>=65?'silver':'bronze';
    const skin=edition?'original':Competition&&club?Competition.skin(club,p):'original';
    const palette=edition?' style="--edition-accent:'+edition.accent+';--edition-glow:'+edition.glow+'"':'';
    const labels={'online-edition':p.edition,champions:'✦ CHAMPIONS',magia:'✧ MAGIA',barcelona:'FC BARCELONA','sbc-star':'✦ ESTRELLAS DCP',ecuador:'🇪🇨 ECUADOR · DCP',muralla:'◈ MURALLA',sigma:'⚡ SIGMA',argentina:'🇦🇷 LIGA ARGENTINA',flashback:'✦ FLASHBACK'};
    const label=edition?.name??(p.event==='admin-promo'?p.promoName:labels[rarity]);
    return '<button class="ut-card '+rarity+' ut-skin-'+skin+(p.evolutionLevel?' evolved':'')+' '+(small?'compact':'')+'" '+(action?'data-ut="'+action+'" '+data:'disabled')+palette+' aria-label="'+esc(p.name+', '+p.pos+', GRL '+p.overall)+'"><span class="ut-card-rating">'+p.overall+'<small>'+esc(p.pos)+'</small></span>'+AuraPortraits.html(p)+'<strong>'+esc(p.name)+'</strong>'+(p.evolutionLevel?'<span class="ut-sigma-label">EVOLUCIÓN NIV. '+p.evolutionLevel+'</span>':'')+(label?'<span class="ut-sigma-label">'+esc(label)+'</span>':'')+'<div class="ut-card-stats">'+stats(p).map(([s,n])=>'<span><b>'+n+'</b>'+s+'</span>').join('')+'</div><small class="ut-card-club">'+esc(clubs.find(c=>c.id===p.club)?.name||p.sourceClub||p.nationality||'AURA')+'</small></button>';
  }
  function promotionShortcut(){
    if(!Content)return '';
    const offers=Content.promotions.flatMap(edition=>edition.items);
    const minimum=Math.min(...offers.map(offer=>offer.price))/1_000_000;
    return '<section class="ut-promo-112-shortcut"><div><h3>Promociones 11.2</h3><p>'+Content.promotions.length+' colecciones · '+offers.length+' cartas · Desde '+minimum+' millones de monedas</p></div><button class="btn primary" data-ut-tab="promotions">Explorar promociones →</button></section>';
  }
  function promotions(){
    if(!Content)return currentEvents();
    const ids=new Set(Content.promotions.flatMap(edition=>edition.items.map(offer=>'real:'+offer.playerId)));
    const candidates=pool().filter(player=>ids.has(player.id)||ids.has(player.originalId));
    const collections=Content.promotions.map(edition=>{
      const cards=edition.items.map(offer=>{
        const player=U.promotionCard(offer.id,candidates);
        const purchased=U.editionPurchased(club,offer.id);
        const canBuy=affordable(offer.price);
        const label=purchased?'Comprada':canBuy?'Fichar':'Saldo insuficiente';
        return '<article class="ut-edition-offer">'+card(player)+'<div class="ut-edition-price"><b>'+offer.price.toLocaleString('es-EC')+'</b><small>monedas</small></div><button class="btn primary" data-ut="edition-review" data-player="'+esc(offer.id)+'" '+(purchased||!canBuy?'disabled':'')+' aria-label="'+esc(label+' · '+offer.name)+'">'+label+'</button></article>';
      }).join('');
      return '<section class="ut-edition-display" aria-labelledby="ut-edition-'+esc(edition.id)+'" style="--edition-accent:'+edition.accent+';--edition-glow:'+edition.glow+'"><h3 id="ut-edition-'+esc(edition.id)+'">'+esc(edition.name)+'</h3><div class="ut-edition-offers">'+cards+'</div></section>';
    }).join('');
    return title('ULTIMATE TEAM','Promociones','Todas las colecciones disponibles. Ficha con monedas de Ultimate Team. Las cartas son intransferibles.')+
      '<div class="ut-edition-catalogue">'+collections+'</div>';
  }
  function top(){return '<header class="ut-top"><div><span class="eyebrow">AURA / ULTIMATE TEAM</span><h1>'+esc(club?.name||'TU CLUB. TUS CARTAS.')+'</h1></div>'+(club?'<div class="ut-currency"><span>MONEDAS<b>'+(U.hasUnlimited?.(club)?'<span aria-label="Monedas ilimitadas">∞</span>':club.coins.toLocaleString('es-ES'))+'</b></span><span>QUÍMICA<b>'+U.chemistry(club).total+'<small>/33</small></b></span><span>VALORACIÓN<b>'+U.rating(club)+'</b></span></div>':'')+'<button class="btn" data-ut="lobby">← Modos de juego</button></header>';}
  function start(){if(cleanStart())return top()+title('AURA / DESDE CERO','UN NUEVO COMIENZO.','11 jugadores de media 80 · 0 monedas · Once inicial para todos los clubes.')+'<section class="ut-onboarding"><div><h3>CREA TU CLUB</h3><label>Nombre del club<input id="ut-club-name" value="AURA FC" maxlength="24"></label><button class="btn primary" data-ut="create">Crear club con 11 jugadores de 80 →</button></div></section>';const leagues=[...new Map(pool().filter(p=>p.leagueId!=='reference').map(p=>[p.leagueId,p.leagueLabel])).entries()];return top()+title('UN CLUB POR CONSTRUIR','TU ONCE. TU IDENTIDAD.','Elige una liga inicial, reúne cartas reales y mejora tu equipo jugando.')+'<section class="arg-start-banner ucl-start-promo"><strong>✦ NUEVO EVENTO: CHAMPIONS</strong><p>10 cartas de 89 GRL · Solo en sobres promocionales 86+. Crea tu club para entrar.</p></section><section class="arg-start-banner magia-home-promo"><strong>✧ NUEVO EVENTO: MAGIA</strong><p>Olise 91 · Nico Paz 88 · Messi 97 · Yan Diomande 89 · 400.000 monedas de bienvenida. Crea tu club para entrar.</p></section><section class="arg-start-banner barca-home-promo"><strong>🔵🔴 NUEVO EVENTO: FC BARCELONA</strong><p>27 cartas azulgranas · Lamine Yamal 93 por 1.000.000 de monedas · Toda la plantilla desde 85 GRL. Crea tu club para entrar.</p></section><section class="arg-start-banner mur-start-promo"><strong>◈ NUEVO EVENTO: MURALLA</strong><p>9 defensas especiales · 85–91 GRL · De 300.000 a 600.000 monedas por carta. Crea tu club para entrar.</p></section><section class="arg-start-banner fb-home-promo"><strong>✦ NUEVO EVENTO: FLASHBACK</strong><p>5 cartas doradas y blancas · 200.000 monedas de bienvenida · 70.000 monedas por partido completado.</p></section>'+
    '<section class="ut-onboarding"><div><h3>CREA TU CLUB</h3><label>Nombre del club<input id="ut-club-name" value="AURA FC" maxlength="24"></label><label>Liga del sobre inicial<select id="ut-starter-league"><option value="all">Selección internacional</option>'+leagues.map(([id,name])=>'<option value="'+esc(id)+'">'+esc(name)+'</option>').join('')+'</select></label><button class="btn primary" data-ut="create">Recibir 23 cartas y 10.000 monedas →</button><p>Monedas de juego. Guardado automático en este navegador. Sin compras con dinero real.</p></div><div class="ut-starter-art">'+pool().filter(p=>p.overall>=86&&p.overall<=90).slice(0,3).map(p=>card(p)).join('')+'</div></section>';}
  function home(){if(cleanStart())return title('AURA / DESDE CERO','UN NUEVO COMIENZO.','Tu once inicial de media 80 ya está disponible. Las promociones del creador están en Eventos actuales.')+'<section class="ut-panel"><p>'+club.owned.length+' cartas · '+club.coins.toLocaleString('es-ES')+' monedas.</p><button class="btn primary" data-ut-tab="club">Ir a Mi club →</button><button class="btn" data-ut-tab="squad">Ver Plantilla →</button></section>';const chemistry=U.chemistry(club),next=U.objectives(club).find(o=>!o.claimed);return title('CENTRAL DE CLUB','EL SIGUIENTE PASO ES TUYO.','Conecta jugadores, cambia tu once y sal al campo.')+'<section class="ut-current-events-promo"><div><span class="eyebrow">'+String(U.activeEvents.length).padStart(2,'0')+' EVENTOS · '+U.activeEvents.reduce((n,e)=>n+e.cards.length,0)+' CARTAS ESPECIALES</span><h3>TU PRÓXIMA ESTRELLA<br>ESTÁ AQUÍ.</h3><p>Champions · MAGIA · FC Barcelona · Muralla · Flashback</p></div><button class="btn primary" data-ut-tab="events">Ver eventos actuales →</button></section><div class="ut-home-grid"><button class="ut-hub-tile feature" data-ut-tab="squad"><span>01 / TU EQUIPO</span><h3>EL TALENTO<br>EN SU SITIO.</h3><p>'+club.formation+' · '+U.rating(club)+' GRL · '+chemistry.total+'/33 química</p><b>Editar plantilla →</b></button><button class="ut-hub-tile" data-ut-tab="play"><span>02 / JUEGA</span><h3>SQUAD<br>BATTLES</h3><p>'+club.battlePoints+' puntos · rivales controlados por IA</p><b>Elegir rival →</b></button><button class="ut-hub-tile gold-tile" data-ut-tab="store"><span>03 / TIENDA</span><h3>TU PRÓXIMO<br>FICHAJE.</h3><p>Promocionales Champions 86+, plata, oro y oro premium.</p><b>Ver sobres →</b></button><button class="ut-hub-tile" data-ut-tab="objectives"><span>04 / OBJETIVOS</span><h3>'+esc(next?.name||'OBJETIVOS COMPLETADOS')+'</h3><p>'+(next?Math.min(next.current,next.target)+' / '+next.target+' · '+next.coins+' monedas':'Sigue compitiendo con tu equipo.')+'</p><b>Ver recompensas →</b></button></div>'+'<div class="ut-panel sbc-stars-promo"><h3>✦ 5 NUEVOS SBC · 5 ESTRELLAS</h3><p>Gavi 88 · Neymar 90 · Di María 89 · Rúben Dias 90 · Messi 92</p><button class="btn primary" data-ut="stars-sbc-open">Ver los nuevos SBC →</button></div><div class="ut-panel ecuador-sbc-promo"><h3>🇪🇨 NUEVO SBC · MOISÉS CAICEDO 87</h3><p>11 ecuatorianos de cualquier media por una carta exclusiva de Ecuador.</p><button class="btn primary" data-ut="ecuador-sbc-open">Completar SBC Ecuador →</button></div>'+
    ''+(club.lastPack.length?'<div class="ut-panel"><div class="panel-title"><h3>ÚLTIMO SOBRE</h3><button class="btn small" data-ut-tab="club">Ir a mi club →</button></div><div class="ut-card-grid">'+club.lastPack.map(p=>card(p,'inspect','data-player="'+esc(p.duplicate?p.uid:p.id)+'"'+(p.duplicate?' data-duplicate="yes"':''))).join('')+'</div></div>':'');}
  function squad(){const shape=AuraSquad.formations[club.formation],chem=U.chemistry(club),bench=U.bench(club);return title('PLANTILLA / '+esc(club.formation),'CONSTRUYE CONEXIONES.','Selecciona una carta para cambiarla. Compartir club, liga o nacionalidad aumenta la química; jugar fuera de posición la deja en cero.')+'<div class="ut-squad-toolbar"><label>Formación<select id="ut-formation">'+Object.keys(AuraSquad.formations).map(f=>'<option '+(f===club.formation?'selected':'')+'>'+f+'</option>').join('')+'</select></label><button class="btn" data-ut="auto">Mejor once →</button><span>Química '+chem.total+'/33 · GRL '+U.rating(club)+'</span></div><section class="ut-pitch"><div class="ut-pitch-circle"></div>'+shape.map(([pos,x,y],i)=>{const p=club.owned.find(p=>p.id===club.xi[i]);return '<div class="ut-pitch-slot" style="left:'+x+'%;top:'+(y*.91)+'%">'+card(p,'pick','data-slot="'+i+'"',true)+'<span class="ut-chem-dots" aria-label="Química '+chem.players[i]+' de 3">'+[1,2,3].map(n=>'<i class="'+(chem.players[i]>=n?'on':'')+'"></i>').join('')+'</span><small>'+pos+'</small></div>';}).join('')+'</section><section class="ut-panel"><h3>SUPLENTES CONVOCADOS</h3><p>Las mejores reservas por GRL, con un portero si está disponible. Todas tus cartas siguen en Mi club.</p><div class="ut-bench">'+bench.map(p=>card(p,'inspect','data-player="'+esc(p.id)+'"',true)).join('')+'</div></section>';}
  function play(){
    const modes={battles:'Squad Battles',divisions:'Divisiones',flashback:'Flashback'};
    const rows=(club.recentMatches||[]).map(m=>{
      const outcome=m.home>m.away?'Victoria':m.home===m.away?'Empate':'Derrota';
      return '<li><div><strong>'+esc(m.opponent)+'</strong><small>'+modes[m.mode]+' · '+outcome+'</small></div>'+
        '<b>'+m.home+' – '+m.away+'</b><span>+'+m.coins.toLocaleString('es-EC')+' monedas</span></li>';
    });
    return playPanel()+(rows.length?'<section class="aura-upgrade-panel"><h3>Últimos resultados</h3><ul class="aura-result-list">'+rows.join('')+'</ul></section>':'');
  }
  function playPanel(){return title('JUGAR / CONTRA LA IA','DEMUESTRA LO QUE TIENES.','Los partidos se disputan en el campo. Abandonar no entrega monedas ni puntos.')+'<div class="ut-play-tabs"><button class="btn '+(playMode==='battles'?'primary':'')+'" data-ut-mode="battles">Squad Battles</button><button class="btn '+(playMode==='divisions'?'primary':'')+'" data-ut-mode="divisions">Divisiones contra IA</button></div>'+(playMode==='divisions'?'<section class="ut-division"><span>DIVISIÓN</span><strong>'+club.division+'</strong><p>'+(club.division===1?'División máxima alcanzada. '+club.divisionPoints+' puntos en División 1.':club.divisionPoints+' / 9 puntos para ascender.')+' Victoria 3 puntos, empate 1.</p><button class="btn primary" data-ut="play" data-opponent="'+['madrid','liverpool','city','barcelona'][club.played%4]+'">Jugar partido de división →</button></section>':'<div class="ut-battle-bar"><div><b>'+club.battlePoints+' puntos</b><span>'+ (club.battlePoints>=5000?'Oro':club.battlePoints>=2500?'Plata':club.battlePoints>=1000?'Bronce':'Sin rango')+' · Serie '+(club.battleCycle+1)+'</span></div><button class="btn" data-ut="battle-claim" '+(club.battlePoints<1000?'disabled':'')+'>Cobrar serie →</button></div><div class="ut-opponents">'+['betis','atletico','liverpool','madrid'].map((id,i)=>{const c=getClub(id);return '<article>'+AuraEvolution.badge(c,55)+'<span class="eyebrow">RIVAL '+(i+1)+'</span><h3>'+esc(c.name)+'</h3><p>'+c.rating+' GRL</p><button class="btn primary" data-ut="play" data-opponent="'+id+'">Preparar partido →</button></article>';}).join('')+'</div>');}
  function store(){return title('TIENDA / SOBRES','UN SOBRE. NUEVAS OPCIONES.','Sobres con monedas del juego. Las cartas Champions de 89 solo pueden salir en los promocionales 86+.')+(typeof AuraChampionsEvent!=='undefined'?AuraChampionsEvent.packs(club):'')+'<div class="ut-title"><span class="eyebrow">SOBRES CLÁSICOS</span><h3>LA BASE DE TU CLUB.</h3></div><div class="ut-store-grid">'+Object.entries(U.packs).filter(([,p])=>!p.championsChance&&!p.dcpOnly).map(([id,p])=>'<article class="ut-pack '+id+'"><span class="ut-pack-icon">A<span>UT</span></span><span class="eyebrow">'+p.count+' CARTAS DE JUGADOR</span><h3>'+p.name+'</h3><p>'+(p.guaranteed?'Incluye una carta de '+p.guaranteed+' GRL o más.':p.min+'–'+p.max+' GRL. Las cartas de mayor media son menos frecuentes.')+'</p><b>'+p.cost.toLocaleString('es-ES')+' monedas</b><button class="btn primary" data-ut="pack" data-pack="'+id+'" '+(!affordable(p.cost)?'disabled':'')+'>Abrir sobre →</button></article>').join('')+'</div><p class="save-info">Los repetidos se guardan para DCP o venta rápida si son transferibles. Las cartas Champions son intransferibles.</p>' +(Seasons?'<section class="ut-panel"><h3>Probabilidades de sobres</h3><div class="ut-play-tabs">'+Object.entries(U.packs).map(([type,pack])=>'<button class="btn" data-ut="pack-odds" data-pack="'+type+'">'+esc(pack.name)+'</button>').join('')+'</div></section>':'');}
  function filteredMarket(){
    const query=norm(marketQuery).trim();
    const defaultRange=!query&&position==='all'&&!marketMin&&!marketMax&&!affordableOnly&&marketOrder==='price';
    const owned=new Set(club.owned.map(p=>p.id));
    const clubNames=new Map(clubs.map(c=>[c.id,c.name]));
    return pool().filter(p=>!U.isChampions?.(p)&&!owned.has(p.id)&&
      (!defaultRange||(p.overall>=75&&p.overall<=83))&&(position==='all'||p.pos===position)&&p.overall>=marketMin&&
      (!query||norm([p.name,p.nationality,clubNames.get(p.club)||p.sourceClub].join(' ')).includes(query)))
      .map(player=>({player,price:U.marketPrice(club,player)}))
      .filter(({price})=>(!marketMax||price<=marketMax)&&(!affordableOnly||affordable(price)))
      .sort((a,b)=>marketOrder==='overall'?b.player.overall-a.player.overall||a.price-b.price:a.price-b.price||b.player.overall-a.player.overall)
      .slice(0,24).map(({player})=>player);
  }
  function marketResults(){const ps=filteredMarket();return '<div class="ut-market-grid">'+ps.map(p=>'<article>'+card(p,'inspect','data-player="'+esc(p.id)+'"')+'<b>'+U.marketPrice(club,p).toLocaleString('es-ES')+' monedas</b><button class="btn primary" data-ut="buy" data-player="'+esc(p.id)+'" '+(!affordable(U.marketPrice(club,p))?'disabled':'')+'>Comprar ahora</button></article>').join('')+'</div>'+(ps.length?'':'<p>No encontramos jugadores con esos filtros.</p>');}
  function market(){return title('MERCADO / AURA','EL REFUERZO QUE TE FALTA.','Fichajes con monedas de juego a precios de AURA. Este mercado no conecta con otros usuarios.')+'<div class="ut-filters"><label>Jugador, club o país<input id="ut-market-query" value="'+esc(marketQuery)+'" placeholder="Busca a Lamine, Messi, Mbappé…"></label><label>Posición<select id="ut-market-position">'+['all','POR','LI','DFC','LD','MCD','MI','MC','MD','MCO','EI','SD','DC','ED'].map(p=>'<option value="'+p+'" '+(position===p?'selected':'')+'>'+(p==='all'?'Todas':p)+'</option>').join('')+'</select></label><label>GRL mínimo<select id="ut-market-min">'+[0,75,80,85,90].map(v=>'<option value="'+v+'" '+(marketMin===v?'selected':'')+'>'+(v?v+'+':'Cualquiera')+'</option>').join('')+'</select></label><label>Precio máximo<select id="ut-market-max">'+[0,5000,15000,50000,150000,500000].map(v=>'<option value="'+v+'" '+(marketMax===v?'selected':'')+'>'+(v?v.toLocaleString('es-ES'):'Sin límite')+'</option>').join('')+'</select></label><label>Ordenar<select id="ut-market-order"><option value="price" '+(marketOrder==='price'?'selected':'')+'>Menor precio</option><option value="overall" '+(marketOrder==='overall'?'selected':'')+'>Mayor GRL</option></select></label><label class="ut-affordable"><input type="checkbox" id="ut-affordable" '+(affordableOnly?'checked':'')+'>Puedo pagarlos</label></div><div id="ut-market-results">'+marketResults()+'</div>'+marketLedger();}
  function marketLedger(){
    if(!Seasons)return '';
    const entries=Seasons.state(club).market.slice(-10).reverse();
    return '<section class="ut-panel"><h3>Precios de tus fichajes</h3>'+(entries.length?'<ul class="aura-result-list">'+entries.map(item=>'<li><span>'+esc(item.name)+'</span><b>'+Number(item.amount).toLocaleString('es-EC')+' monedas</b></li>').join('')+'</ul>':'<p>Las compras completadas se registran aquí.</p>')+'</section>';
  }
  function sbcRewardName(id){
    const player=U.sbcRewards[id];
    return player?player.name+' '+player.overall:U.packs[U.challenges[id].reward]?.name;
  }
  function sbcCatalogue(){
    const groups={original:'Clásicos',...Content?.groups};
    const challenges=Object.entries(U.challenges),active=sbcType&&(U.challenges[sbcType].group||'original');
    const sections=Object.entries(groups).map(([key,name])=>{
      const items=challenges.filter(([,def])=>(def.group||'original')===key);
      const options=items.map(([id,def])=>{
        const selected=sbcType===id,completed=U.sbcCompleted(club,id);
        const entry=def.count+' cartas'+(def.average?' · Media '+def.average+' GRL':'');
        return '<button class="ut-dcp-option'+(completed?' completed':'')+'" aria-expanded="'+selected+'" id="ut-dcp-open-'+esc(id)+'" data-ut-sbc="'+esc(id)+'"'+(selected?' aria-controls="ut-dcp-builder"':'')+'><strong>'+esc(def.name)+'</strong><small>'+entry+'</small><span>'+(completed?'✓ Completado · ':'')+esc(sbcRewardName(id))+'</span></button>';
      }).join('');
      const progress=key==='original'?'':'<span>'+items.filter(([id])=>U.sbcCompleted(club,id)).length+'/'+items.length+' completados</span>';
      const builder=active===key?'<div class="ut-dcp-builder" id="ut-dcp-builder" role="region" aria-label="Entrega del DCP" tabindex="-1">'+sbcBuilder()+'</div>':'';
      return '<section class="ut-dcp-group" aria-labelledby="ut-dcp-'+key+'"><header><h3 id="ut-dcp-'+key+'">'+esc(name)+'</h3>'+progress+'</header><div class="ut-dcp-options">'+options+'</div>'+builder+'</section>';
    }).join('');
    return title('ULTIMATE TEAM','Desafíos de creación de plantillas','Elige un DCP y entrega reservas o repetidos para obtener su recompensa.')+
      '<div class="ut-dcp-catalogue">'+sections+'</div>';
  }
  function sbcBuilder(){
    const def=U.challenges[sbcType],eligible=U.sbcPool(club,sbcType),available=new Set(eligible.map(p=>p.uid));
    for(const uid of sbcSelection)if(!available.has(uid))sbcSelection.delete(uid);
    const preview=U.sbcPreview(club,sbcType,[...sbcSelection]),ecuador=sbcType==='ecuador',completed=U.sbcCompleted(club,sbcType),rewardCard=U.sbcRewardCard(sbcType,pool());
    const hero=ecuador?'<section class="ecuador-sbc-hero"><div><span class="ecuador-sbc-kicker">🇪🇨 NUEVO SBC · LA TRICOLOR</span><h3>MOISÉS<br>CAICEDO <b>87</b></h3><p>Entrega <strong>11 jugadores ecuatorianos</strong> de cualquier media y posición para recibir esta carta exclusiva con los colores de Ecuador.</p><div class="ecuador-sbc-tags"><span>CUALQUIER GRL</span><span>UNA VEZ POR CLUB</span><span>INTRANSFERIBLE</span></div></div>'+card(U.ecuadorSbcCard(pool()))+'</section>':rewardCard?'<section class="sbc-star-hero"><div><span class="barca-kicker">✦ ESTRELLAS SBC · NUEVO DESAFÍO</span><h3>'+esc(rewardCard.name)+' <b>'+rewardCard.overall+'</b></h3><p>Completa este desafío para recibir una edición exclusiva de '+esc(rewardCard.name)+'. Elige tus reservas o repetidos y revisa las cartas antes de entregarlas.</p><div class="sbc-star-tags"><span>UNA VEZ POR CLUB</span><span>INTRANSFERIBLE</span></div></div>'+card(rewardCard)+'</section>':'';
    const rewardName=sbcRewardName(sbcType);
    if(completed)return hero+'<section class="ut-panel ecuador-sbc-complete"><h3>✓ DCP COMPLETADO</h3><p>Recompensa recibida · '+esc(rewardName)+'</p><button class="btn primary" data-ut-tab="club">Ver mi club →</button></section>';
    const requirements=ecuador?'11 cartas de Ecuador · Cualquier GRL y posición':def.count+' cartas'+(def.nationality?' de '+def.nationality:'')+' · '+def.min+'–'+def.max+' GRL'+(def.positions?' · Defensas: '+def.positions.join(', '):'');
    const progress=sbcSelection.size+'/'+def.count+' cartas'+(ecuador?' de Ecuador':def.score?' · '+(preview.score||0)+'/'+def.score+' puntos':' seleccionadas');
    const full=sbcSelection.size>=def.count,choices=eligible.map(p=>{
      const selected=sbcSelection.has(p.uid);
      const details=ecuador?'Ecuador':def.score?U.itemScore(p)+' puntos':
        [p.nationality||p.pos,def.group&&p.leagueId!=='reference'?p.leagueLabel:'',def.young&&p.age?p.age+' años':''].filter(Boolean).join(' · ');
      return '<div class="ut-sbc-card '+(selected?'selected':'')+'">'+card(p,'sbc-pick','id="ut-sbc-card-'+esc(p.uid)+'" data-uid="'+esc(p.uid)+'" aria-pressed="'+selected+'"'+(full&&!selected?' disabled':''))+'<span>'+(selected?'Seleccionada · ':'')+esc(details)+' · '+(p.duplicate?'Repetido':'Reserva')+'</span></div>';
    }).join('');
    const checks=(preview.checks||[]).map(rule=>'<li class="'+(rule.met?'met':'')+'"><span>'+esc(rule.label)+'</span><b>'+rule.value.toLocaleString('es-EC',{maximumFractionDigits:2})+' / '+rule.target+'</b></li>').join('');
    return hero+'<section class="ut-sbc-status"><div><h3>'+esc(def.name)+'</h3><p>'+requirements+'</p><b>'+progress+'</b><p>Recompensa · '+esc(rewardName)+(def.once?' · Una vez por club':'')+'</p>'+(checks?'<ul class="ut-dcp-checks">'+checks+'</ul>':'')+'</div><div class="ecuador-sbc-actions">'+
      (rewardCard&&!def.group?'<button class="btn" data-ut="sbc-auto" '+(eligible.length<def.count?'disabled':'')+'>Elegir los '+def.count+' de menor GRL</button>':'')+
      '<button class="btn primary" data-ut="sbc-review" '+(!preview.ok?'disabled':'')+'>Revisar entrega →</button></div></section>'+
      (full?'<p class="save-info" role="status">Cupo completo. Desmarca una carta para elegir otra.</p>':'')+'<div class="ut-card-grid">'+choices+'</div>'+(eligible.length?'':ecuador?'<p>No tienes reservas ecuatorianas elegibles. Los titulares se protegen: cámbialos desde Plantilla si quieres usar sus cartas.</p>':'<p>No tienes reservas elegibles. Recibe cartas en la tienda o en el mercado.</p>');
  }
  function objectives(){return title('OBJETIVOS / FUNDAMENTOS','CADA PASO CUENTA.')+'<div class="ut-objectives">'+U.objectives(club).map(o=>'<article class="'+(o.claimed?'claimed':'')+'"><span class="eyebrow">'+(o.claimed?'RECOMPENSA RECIBIDA':o.complete?'COMPLETADO':'EN PROGRESO')+'</span><h3>'+o.name+'</h3><p>'+Math.min(o.current,o.target)+' / '+o.target+'</p><progress max="'+o.target+'" value="'+Math.min(o.current,o.target)+'"></progress><b>'+o.coins+' monedas</b><button class="btn" data-ut="objective" data-objective="'+o.id+'" '+(!o.complete||o.claimed?'disabled':'')+'>'+(o.claimed?'Recibida':'Cobrar recompensa')+'</button></article>').join('')+'</div>';}
  function collection(){
    const query=norm(clubQuery).trim(),starters=new Set(club.xi);
    const cards=club.owned.filter(p=>norm(p.name).includes(query)&&
      (clubSubset==='all'||(clubSubset==='starters'?starters.has(p.id):!starters.has(p.id))));
    if(clubOrder==='overall')cards.sort((a,b)=>b.overall-a.overall||a.name.localeCompare(b.name,'es'));
    else cards.reverse();
    if(!cards.length)return '<p>No tienes cartas que coincidan con esta búsqueda.</p>';
    return '<p class="save-info">'+cards.length+' '+(cards.length===1?'carta':'cartas')+'</p><div class="ut-card-grid">'+
      cards.map(p=>card(p,'inspect','data-player="'+esc(p.id)+'"')).join('')+'</div>';
  }
  function myClub(){return title('MI CLUB / '+club.owned.length+' FUTBOLISTAS','TODAS TUS CARTAS.','Abre cualquier carta para borrarla gratis, incluidos titulares, especiales e intransferibles.')+(club.resetByCreator===AuraUTSave.RESET_ID&&!club.owned.length&&club.coins===0?'<p class="save-info" role="status">Reinicio del creador aplicado: 0 monedas y 0 cartas.</p>':'')+'<div class="ut-filters"><label>Buscar en mi club<input id="ut-club-query" value="'+esc(clubQuery)+'" placeholder="Nombre del jugador"></label>'+
    '<label>Mostrar<select id="ut-club-subset">'+[['all','Todas'],['starters','Titulares'],['reserves','Fuera del once']].map(([value,label])=>'<option value="'+value+'" '+(clubSubset===value?'selected':'')+'>'+label+'</option>').join('')+'</select></label>'+
    '<label>Ordenar<select id="ut-club-order"><option value="overall" '+(clubOrder==='overall'?'selected':'')+'>Mayor GRL</option><option value="recent" '+(clubOrder==='recent'?'selected':'')+'>Añadidas recientemente</option></select></label></div><div id="ut-club-results">'+collection()+'</div>'+(club.discardUndo?'<section class="ut-panel"><h3>ÚLTIMA CARTA BORRADA</h3><p>'+esc(club.discardUndo.card.name)+' · '+club.discardUndo.card.overall+' GRL. Puedes recuperarla hasta que borres otra carta.</p><button class="btn" data-ut="discard-undo">Recuperar gratis →</button></section>':'')+(club.duplicates.length?'<section class="ut-panel"><h3>ALMACÉN DE REPETIDOS · '+club.duplicates.length+'</h3><div class="ut-card-grid">'+club.duplicates.map(p=>'<div>'+card(p,'inspect','data-player="'+esc(p.uid)+'" data-duplicate="yes"')+(p.tradeable?'<button class="btn small" data-ut="sell" data-player="'+esc(p.uid)+'" data-duplicate="yes">Venta rápida</button>':'<small>Intransferible · disponible para DCP</small>')+'</div>').join('')+'</div></section>':'');}
  function evolutions(){
    const eligible=club.owned.filter(p=>U.evolutionCost(p)!==null).sort((a,b)=>b.overall-a.overall);
    return title("ULTIMATE TEAM / EVOLUCIONES","LLEVA TUS CARTAS MÁS LEJOS.","Mejora una carta de tu club en +2 GRL pagando monedas conseguidas en AURA. Cada edición admite hasta dos evoluciones, con máximo 92 GRL.")+
      '<p class="save-info">Evoluciones completadas: '+(club.evolutions||0)+'. Se conserva la identidad del jugador, su sitio en el once y toda tu colección.</p>'+
      '<div class="ut-market-grid">'+eligible.map(p=>'<article>'+card(p,'inspect','data-player="'+esc(p.id)+'"')+
      '<p>'+p.overall+' → '+Math.min(92,p.overall+2)+' GRL · Nivel '+((p.evolutionLevel||0)+1)+'/2</p>'+
      '<b>'+U.evolutionCost(p).toLocaleString("es-ES")+' monedas</b>'+
      '<button class="btn primary" data-ut="evolve" data-player="'+esc(p.id)+'" '+(!affordable(U.evolutionCost(p))?'disabled':'')+'>Evolucionar carta →</button></article>').join('')+'</div>'+
      (eligible.length?'':'<p>Las cartas de tu club ya no tienen evoluciones disponibles.</p>');
  }
  function championsEvent(){return typeof AuraChampionsEvent!=='undefined'?AuraChampionsEvent.view(club,pool()):'<p>Champions está cargando. Recarga AURA.</p>';}
  function currentEvents(){const shortcut=promotionShortcut();if(cleanStart()){const promos=typeof AuraPromotionsView!=='undefined'?AuraPromotionsView.view(club,pool(),promotionFeed):'';return shortcut+'<section class="ut-current-events">'+(promos||title('AURA / UN NUEVO COMIENZO','PROMOCIONES DEL CREADOR.','Las nuevas promociones publicadas desde el panel aparecerán aquí. Tu once inicial ya está en Mi club.'))+'</section>';}return shortcut+(typeof AuraPromotionsView!=='undefined'?AuraPromotionsView.view(club,pool(),promotionFeed):'')+AuraCurrentEvents.view(club,pool());}
  function magiaEvent(){return AuraMagiaEvent.view(club,pool());}
  function barcelonaEvent(){return AuraBarcelonaEvent.view(club,pool());}
  function murallaEvent(){return AuraMurallaEvent.view(club,pool());}
  function flashbackEvent(){return typeof AuraFlashbackEvent!=="undefined"?AuraFlashbackEvent.view(club,pool()):'<p>El evento Flashback está cargando.</p>';}
  function backup(){
    return title("PROTECCIÓN DE TU CLUB","TU EQUIPO. TU RESPALDO.","Descarga tu plantilla y vuelve a cargarla si cambias de dispositivo. Los guardados son locales a cada navegador.")+
      '<section class="ut-panel"><h3>EXPORTAR EQUIPO</h3><p>Incluye monedas, cartas, once, suplentes y progreso Ultimate Team.</p><button class="btn primary" data-ut="export">Descargar respaldo →</button></section>'+
      '<section class="ut-panel"><h3>IMPORTAR RESPALDO</h3><p>El archivo reemplazará el club actual solo después de verificar los datos.</p><input id="ut-import-file" type="file" accept=".json,application/json"><button class="btn" data-ut="import">Importar archivo verificado →</button></section>'+
      '<section class="ut-panel"><h3>RECUPERACIÓN</h3><p>Restablecer el respaldo automático anterior a tu último guardado.</p><button class="btn" data-ut="rollback">Recuperar copia anterior →</button></section>';
  }
  function ensureStarter(){
    if(!club||club.owned.length>0||!cleanStart()||typeof AuraStarterSquad80==='undefined'||club.starter80Receipt===AuraStarterSquad80.ID)return;
    const result=AuraStarterSquad80.grant(typeof localStorage==='undefined'?null:localStorage,{version:2,club,tab,matchToken},pool(),AuraUTSave);
    if(result.ok){Object.assign(club,result.club);starterStatus='';}
    else starterStatus=result.pending?'Preparando tus 11 jugadores iniciales de media 80…':result.error||'';
  }
  function render(){ensureStarter();if(cleanStart()&&['magia','barcelona','muralla','flashback','champions'].includes(tab))tab='events';if(tab==='argentina')tab='events';if(!club)return '<div class="ut-shell">'+start()+'</div>';return '<div class="ut-shell">'+top()+'<nav class="ut-nav" aria-label="Ultimate Team">'+tabs.map(([id,label])=>'<button data-ut-tab="'+id+'" '+(id===tab||id==='events'&&['magia','barcelona','muralla','flashback','champions'].includes(tab)?'aria-current="page"':'')+'>'+label+'</button>').join('')+'</nav>'+(utSaveStatus?'<p class="save-info" role="status">'+esc(utSaveStatus)+'</p>':'')+(starterStatus?'<p class="save-info" role="status">'+esc(starterStatus)+'</p>':'')+(['magia','barcelona','muralla','flashback','champions'].includes(tab)?'<div class="ut-event-breadcrumb"><button class="btn small" data-ut-tab="events">← Eventos actuales</button><span>TU COLECCIÓN / '+esc(tab==='barcelona'?'FC BARCELONA':tab.toUpperCase())+'</span></div>':'')+({home,events:currentEvents,promotions,squad,play,store,market,auctions:()=>globalThis.AuraAuctions?.appearance()??'',competitive,sbc:sbcCatalogue,objectives,club:myClub,champions:championsEvent,magia:magiaEvent,barcelona:barcelonaEvent,muralla:murallaEvent,flashback:flashbackEvent,evolutions,backup,season}[tab]||home)()+'<footer class="ut-footnote">AURA UT · Guardado automático en este navegador · Monedas de juego · Atributos estimados por AURA</footer></div>';}
  function reveal(){const p=club.lastPack[packIndex];if(!p)return;openModal('SOBRE ABIERTO','<div class="ut-reveal '+(p.overall>=86?'walkout':'')+(U.isChampions?.(p)?' champions-walkout':'')+'"><span class="eyebrow">'+(U.isChampions?.(p)?'✦ CHAMPIONS · 89 GRL':p.overall>=86?'JUGADOR DESTACADO':p.overall>=82?'CARTA ESPECIAL DE TU SOBRE':'NUEVO JUGADOR')+'</span>'+card(p)+'<p>'+(p.duplicate?'Repetido: guardado para DCP o venta rápida.':'Añadido a tu club.')+'</p><button class="btn primary" data-ut="reveal-next">'+(packIndex<club.lastPack.length-1?'Ver siguiente carta →':'Ir a mi club →')+'</button><button class="btn subtle" data-ut="reveal-skip">Ver todas las cartas</button></div>');}
  function playMatch(requestedMode,requestedOpponent){
    if(requestedMode===U.argentina.id)return;
    if(!club||club.xi.some(id=>!club.owned.some(p=>p.id===id))){notify('Completa los 11 puestos de tu Plantilla antes de jugar.');return;}
    const u=club,eventMode=requestedMode===U.flashback.id?U.flashback.id:null,seasonEvent=requestedMode==='season'&&Seasons?Seasons.current():null,
          token=(eventMode===U.flashback.id?'ut:flashback:':'ut:')+ ++matchToken,chosen=u.xi.map(id=>u.owned.find(p=>p.id===id)),chem=U.chemistry(u),home={id:'aura-ut',name:u.name,rating:U.rating(u)},controlled=AuraArena.team(home,null,chosen),shape=AuraSquad.formations[u.formation];
    controlled.formation=u.formation;controlled.slots=shape;controlled.players=chosen.map((p,i)=>({...p,overall:clamp(Math.round(AuraSquad.effective(p,shape[i][0]))+Math.floor(chem.players[i]/2),1,99)}));controlled.bench=U.bench(u).map(p=>({...p,slotRatings:shape.map(([pos])=>Math.round(AuraSquad.effective(p,pos)))}));
    if(seasonEvent&&!Seasons.qualifies(seasonEvent,chosen)){notify(seasonEvent.brief+' Revisa tu plantilla antes del partido.');return;}
    const mode=seasonEvent?'season':eventMode||playMode,
          opponent=seasonEvent?.rival??(mode===U.flashback.id?(requestedOpponent||"madrid"):playMatch.opponent||"betis");
    let settled=false;
    const rival=getClub(opponent);
    const label=seasonEvent?.name??(mode===U.flashback.id?'✦ FLASHBACK · +70.000 MONEDAS':mode==='battles'?'SQUAD BATTLES · AURA UT':'DIVISIONES CONTRA IA · DIVISIÓN '+u.division);
    AuraArena.preMatch(controlled,AuraArena.team(rival),{label,tactic:u.tactic,onFinish:result=>{
      if(club!==u||settled)return;
      settled=true;
      const coins=U.reward(u,token,result,mode,AuraArena.settings.difficulty,rival.name);
      if(!coins)return;
      const bonus=Seasons?.update(u,result,chosen,seasonEvent)??0;
      const developed=Competition?.record(u,result)??[];
      tab=seasonEvent?'season':mode===U.flashback.id?'flashback':'play';
      renderGame();notify('Partido terminado · +'+(coins+bonus).toLocaleString('es-EC')+' monedas.'+(developed.length?' Mejora de GRL · '+developed.join(', '):''));
    }});
  }
  function season(){
    const theme=Seasons.current(),data=Seasons.state(club);
    const best=Object.entries(data.cards).map(([id,line])=>({p:club.owned.find(card=>card.id===id),...line}))
      .filter(row=>row.p&&row.played).sort((a,b)=>b.rating/b.played-a.rating/a.played||b.goals-a.goals).slice(0,11);
    const until=new Intl.DateTimeFormat('es-EC',{month:'short',day:'numeric',timeZone:'America/Guayaquil'}).format(new Date(theme.endsAt));
    return title('Ultimate Team','Temporada y retos')+'<div class="ut-home-grid"><section class="ut-panel"><h3>'+esc(theme.name)+'</h3><p>'+esc(theme.brief)+'</p><p>Contra IA · Hasta el '+until+' · '+theme.reward.toLocaleString('es-EC')+' monedas</p><button class="btn primary" data-ut="play-season">Jugar evento semanal</button>'+(data.week.claimed.includes('event:'+theme.id)?'<p>Recompensa de esta semana cobrada.</p>':'')+'</section>'+
      '<section class="ut-panel"><h3>Pase gratuito</h3><p>'+data.season.xp+' EXP de temporada</p>'+Seasons.objectives(club).map(goal=>
        '<div class="row spread"><span>'+esc(goal.name)+' · '+Math.min(goal.progress,goal.goal)+'/'+goal.goal+'</span><button class="btn small" data-ut="season-claim" data-id="'+goal.id+'" '+(goal.claimed||goal.progress<goal.goal?'disabled':'')+'>'+(goal.claimed?'Cobrado':'Cobrar '+goal.coins.toLocaleString('es-EC'))+'</button></div>').join('')+'</section></div>'+
      '<section class="ut-panel"><h3>Destacados de tu club esta semana</h3>'+(best.length?'<ul class="aura-result-list">'+best.map(row=>'<li><div><strong>'+esc(row.p.name)+'</strong><small>'+row.played+' PJ · '+row.goals+' goles · '+row.assists+' asistencias</small></div><b>'+(row.rating/row.played).toFixed(1)+'</b></li>').join('')+'</ul>':'<p>Las valoraciones aparecen después de jugar un partido completo.</p>')+'</section>';
  }
  function showOdds(type){
    const def=U.packs[type];
    if(!Seasons||!def)return;
    const details=Seasons.packOdds(def,pool());
    const percent=chance=>new Intl.NumberFormat('es-EC',{style:'percent',maximumFractionDigits:2}).format(chance);
    const explanation=details.promotional?'<p>'+percent(details.chance)+' de carta Champions por extracción · '+percent(details.any)+' de conseguir al menos una en el sobre.</p>':
      '<p>Probabilidad por media en la primera carta, según el catálogo actual.</p><ul>'+details.first.map(line=>'<li>'+line.label+' GRL · '+percent(line.chance)+'</li>').join('')+'</ul><p>Las siguientes cartas se extraen del mismo catálogo excluyendo las que ya salieron en este sobre.</p>';
    openModal(def.name,explanation);
  }
  function renderGame(){persistClub();renderMain();}
  // Main render is named differently here to keep the public renderer pure.
  function renderMain(){globalRender();}
  let globalRender=()=>{};
  function bindRender(fn){globalRender=fn;}

  function competitive(){
    const view=Competition.clubState(club),draft=view.draft,tournament=draft?.tournament;
    const qualifying=Object.entries(Competition.periods).map(([period,definition])=>{
      const selection=Competition.selection(club,period,fit);
      const claimed=view.periods[period].claimed;
      return '<section class="ut-panel"><h3>'+definition.name+'</h3><p>'+selection.length+'/11 puestos · '+definition.matches+' partidos por carta</p>'+
        (selection.length?'<ol>'+selection.map(row=>'<li>'+esc(row.position)+' · '+esc(row.player.name)+'</li>').join('')+'</ol>':'')+
        '<button class="btn" data-ut="honor-claim" data-id="'+period+'" '+(claimed||selection.length!==11?'disabled':'')+'>'+(claimed?'Reclamado':'Reclamar carta')+'</button></section>';
    }).join('');
    const draftHtml=!draft||tournament?.status&&tournament.status!=='playing'?
      '<p>Selecciona tu once y disputa cuatro eliminatorias. Las monedas del premio vuelven a tu club.</p>'+
      '<button class="btn primary" data-ut="ut-draft-start">Inscribirme · '+Competition.FEE+' monedas</button>':
      draft.players.length<11?'<p>Puesto '+(draft.players.length+1)+' de 11 · '+Competition.positions[draft.players.length]+'</p><div class="ut-market-grid">'+
        Competition.offers(club,pool(),fit).map(player=>card(player,'ut-draft-pick','data-player="'+esc(player.id)+'"')).join('')+'</div>':
        '<p>'+tournament.results.length+'/4 partidos · Próximo rival '+esc(getClub(AuraKnockout.opponent(tournament)).name)+'</p>'+
        '<button class="btn primary" data-ut="ut-draft-play">Jugar eliminatoria</button>';
    return title('ULTIMATE TEAM','Draft y colecciones')+'<section class="ut-panel"><h3>Draft UT</h3>'+draftHtml+
      (draft&&(!tournament||tournament.status==='playing')?'<details><summary>Cancelar inscripción</summary><p>Se pierde la entrada de '+Competition.FEE+' monedas.</p><button class="btn" data-ut="ut-draft-leave">Confirmar</button></details>':'')+
      '</section><div class="ut-home-grid">'+qualifying+'</div><section class="ut-panel"><h3>Archivo de ediciones</h3>'+
      (view.archive.length?view.archive.map(entry=>'<details><summary>'+esc(entry.edition)+' · '+new Date(entry.at).toLocaleDateString('es-EC',{timeZone:'America/Guayaquil'})+
        (entry.result?' · '+esc(entry.result):'')+'</summary><ul>'+entry.players.map(p=>'<li>'+esc(p.name)+' · '+esc(p.pos)+' · '+p.overall+' GRL</li>').join('')+'</ul></details>').join(''):'<p>Tus equipos premiados aparecen aquí.</p>')+
      '</section><section class="ut-panel"><h3>Campeonato de la semana</h3><p>Las partidas clasificatorias con la cuenta de AURA puntúan en la tabla semanal de Dream Live.</p>'+
      '<a class="btn" href="./dream/index.html?clasificacion=1">Abrir clasificación</a></section>';
  }
  function playUtDraft(){
    const u=club,draft=Competition.clubState(u).draft,tournament=draft?.tournament;
    if(!tournament||tournament.status!=='playing')return;
    const round=tournament.round,rival=getClub(AuraKnockout.opponent(tournament));
    const team=AuraArena.team({id:'aura-draft-ut',name:u.name+' · Draft',rating:tournament.rating},null,draft.players);
    AuraArena.preMatch(team,AuraArena.team(rival),{draft:true,label:'Draft UT · '+['Octavos','Cuartos','Semifinal','Final'][round],
      onFinish:result=>{
        if(club!==u)return;
        const saved=Competition.settleDraft(u,draft.seed,round,result,rival.rating);
        if(!saved)return;
        if(saved.reward)notify('Draft finalizado · +'+saved.reward+' monedas.');
        else notify('Superaste la eliminatoria.');
        tab='competitive';renderGame();
      }});
  }
  function competitionStats(p,owned,duplicate){
    if(!Competition||!owned)return '';
    const line=Competition.stats(club,p.id);
    return (line?'<p>'+line.played+' PJ · '+line.goals+' G · '+line.assists+' AS · Nota '+(line.rating/line.played).toFixed(1)+'</p>'+
      '<p>'+line.shots+' tiros · '+line.completed+'/'+line.passes+' pases · '+line.tackles+' entradas · '+line.saves+' atajadas</p>':'<p>Las estadísticas aparecen al terminar un partido con esta carta.</p>')+
      (duplicate?'':'<details><summary>Diseño de carta</summary><div class="inline-actions">'+Object.entries(Competition.skins).map(([key,name])=>
        '<button class="btn" data-ut="card-skin" data-player="'+esc(p.id)+'" data-id="'+key+'">'+name+'</button>').join('')+'</div></details>');
  }

  function inspect(id,duplicate=false){
    const p=duplicate?club.duplicates.find(p=>p.uid===id):club.owned.find(p=>p.id===id)||pool().find(p=>p.id===id)||U.argentinaCards(pool()).find(p=>p.id===id)||U.flashbackCards(pool()).find(p=>p.id===id)||U.murallaCards(pool()).find(p=>p.id===id)||U.barcelonaCards(pool()).find(p=>p.id===id)||U.magiaCards(pool()).find(p=>p.id===id)||U.championsCards?.(pool()).find(p=>p.id===id);
    if(!p)return;
    const owned=duplicate||club.owned.some(q=>q.id===p.id);
    if(!owned&&p.event===U.argentina.id){notify('El evento Liga Argentina ha finalizado.');return;}
    const sellable=owned&&p.tradeable&&(duplicate||!club.xi.includes(p.id));
    const saleId=duplicate?p.uid:p.id,saleFlag=duplicate?' data-duplicate="yes"':'';
    const discard=owned?'<button class="btn ut-discard-button" data-ut="discard" data-player="'+esc(saleId)+'"'+saleFlag+'>Borrar gratis</button>':'';
    openModal('FICHA DE JUGADOR','<div class="ut-inspector">'+card(p)+'<p>'+esc(p.nationality||'Nacionalidad sin referencia')+' · '+esc(p.leagueLabel||'Liga de referencia')+'</p>'+(U.isChampions?.(p)?'<p>Exclusiva de sobres promocionales 86+. No está a la venta.</p>':'<p>Valor de compra en AURA: '+U.marketPrice(club,p).toLocaleString('es-ES')+' monedas.</p>')+(owned?'<p>'+(duplicate?'Repetido · ':'')+(p.tradeable?'Transferible':'Intransferible')+'</p>'+(sellable?'<button class="btn" data-ut="sell" data-player="'+esc(saleId)+'"'+saleFlag+'>Venta rápida · '+Math.max(100,Math.round(U.price(p)*.2))+' monedas</button>':''):U.isChampions?.(p)?'<button class="btn primary" data-ut-tab="store">Ver sobres promocionales →</button>':'<button class="btn primary" data-ut="buy" data-player="'+esc(p.id)+'">Comprar ahora</button>')+competitionStats(p,owned,duplicate)+discard+'</div>');
  }
  function openSbc(type,toggle=true){
    const close=toggle&&tab==='sbc'&&sbcType===type;
    tab='sbc';
    sbcType=close?null:type;
    sbcSelection.clear();
    renderGame();
    document.getElementById(close?'ut-dcp-open-'+type:'ut-dcp-builder')?.focus();
  }
  function handleClick(t){
    const d=t.dataset,legacy=d.tour?.startsWith('ut-')?d.tour.slice(3):null,action=d.ut||legacy;
    if(action==='argentina-buy'||action==='argentina-play')return true;
    if(d.utTab){tab=d.utTab==='argentina'?'events':d.utTab;renderGame();return true;}if(d.utMode){if(d.utMode===U.argentina.id)return true;playMode=d.utMode;renderGame();return true;}if(d.utSbc&&Object.hasOwn(U.challenges,d.utSbc)){openSbc(d.utSbc);return true;}if(!action)return false;
    try{
      if(action==='ut-draft-start'&&Competition){Competition.begin(club);renderGame();return true;}
      if(action==='ut-draft-pick'&&Competition){Competition.pickDraft(club,pool(),fit,d.player);renderGame();return true;}
      if(action==='ut-draft-play'&&Competition){playUtDraft();return true;}
      if(action==='ut-draft-leave'&&Competition){Competition.leaveDraft(club);renderGame();return true;}
      if(action==='honor-claim'&&Competition){const card=Competition.claim(club,d.id,fit);if(card){renderGame();inspect(card.id);}return true;}
      if(action==='card-skin'&&Competition){const card=club.owned.find(p=>p.id===d.player);if(card&&Competition.colorCard(club,card.originalId||card.id,d.id)){persistClub();inspect(d.player);}return true;}
      if(action==='discard'){
        const duplicate=d.duplicate==='yes',player=(duplicate?club.duplicates:club.owned).find(p=>(duplicate?p.uid:p.id)===d.player);
        if(!player){notify('Esta carta ya no está en tu club.');return true;}
        pendingDiscard={id:d.player,duplicate,before:JSON.stringify(club)};
        openModal('BORRAR CARTA GRATIS','<div class="ut-inspector">'+card(player)+'<p>Vas a quitar a <b>'+esc(player.name)+'</b> de tu club sin gastar ni recibir monedas.</p>'+(club.xi.includes(player.id)&&!duplicate?'<p>Su puesto lo ocupará una reserva disponible; si no tienes otra, quedará vacío.</p>':'')+'<p>Puedes recuperar esta carta desde Mi club hasta que borres otra.</p><button class="btn ut-discard-button" data-ut="discard-confirm">Sí, borrar gratis</button><button class="btn" data-ut="discard-cancel">Cancelar</button></div>');return true;
      }
      if(action==='discard-cancel'){pendingDiscard=null;closeModal();return true;}
      if(action==='discard-confirm'||action==='discard-undo'){
        if(typeof AuraClubManagement==='undefined'){notify('Recarga AURA 9.9 para gestionar tus cartas.');return true;}
        if(action==='discard-confirm'&&(!pendingDiscard||pendingDiscard.before!==JSON.stringify(club))){notify('El club cambió. Vuelve a abrir la carta antes de borrarla.');return true;}
        const session={version:2,club,tab,matchToken},result=action==='discard-undo'?AuraClubManagement.undo(localStorage,session):AuraClubManagement.discard(localStorage,session,pendingDiscard.id,pendingDiscard.duplicate);
        if(!result.ok){notify(result.error);return true;}
        if(pendingDiscard){sbcSelection.delete(pendingDiscard.id);pendingDiscard=null;}
        Object.assign(club,result.club);closeModal();renderMain();notify(result.player.name+(action==='discard-undo'?' recuperado gratis.':' borrado gratis. Puedes recuperarlo desde la pestaña Respaldo.'));return true;
      }
      if(action==='promo-buy'){
        if(tab!=='events')return true;
        if(!AuraPromotions.isSpecialPromo?.(d.promo)&&Date.now()-promotionFetchedAt>30000){notify('Actualiza el tablón antes de comprar esta promoción.');return true;}
        const session=AuraUTSave.load(localStorage).snapshot;
        const result=session&&JSON.stringify(session.club)===JSON.stringify(club)?AuraPromotions.purchase(localStorage,session,promotionFeed,d.promo,d.entry,pool(),U,AuraUTSave):{error:'Tu club cambió. Recarga antes de comprar.'};
        if(result.ok){Object.assign(club,result.club);renderMain();notify('¡'+result.player.name+' '+result.player.overall+' GRL añadido a tu club!');}
        else notify(result.error);
        return true;
      }
      if(action==='lobby'){goToModes();return true;}
      if(action==='create'){
        club=U.create(pool(),document.getElementById('ut-starter-league')?.value||'all',document.getElementById('ut-club-name')?.value||'Mi AURA FC');
        tab=['events','magia','barcelona','muralla','flashback','champions'].includes(tab)?tab:'home';
        renderGame();
      }
      if(!club)return true;
      if(action==='magia-gift'){
        if(tab!=='magia')return true;
        const result=U.claimMagiaGift(club);
        if(result.error)notify(result.error);
        else{renderGame();notify('¡400.000 monedas de bienvenida MAGIA reclamadas!');}
        return true;
      }
      if(action==='magia-buy'){
        if(tab!=='magia')return true;
        const candidate=U.magiaCards(pool()).find(p=>p.id===d.player);
        if(!candidate){notify('Esta carta MAGIA no está disponible.');return true;}
        const result=U.buy(club,candidate);
        if(result.error)notify(result.error);
        else{closeModal();renderGame();notify('¡'+candidate.name+' MAGIA fichado!');}
        return true;
      }
      if(action==='barcelona-gift'){
        if(tab!=='barcelona')return true;
        const result=U.claimBarcelonaGift(club);
        if(result.error)notify(result.error);
        else{renderGame();notify('¡500.000 monedas de bienvenida FC BARCELONA reclamadas!');}
        return true;
      }
      if(action==='barcelona-buy'){
        if(tab!=='barcelona')return true;
        const candidate=U.barcelonaCards(pool()).find(p=>p.id===d.player);
        if(!candidate){notify('Esta carta FC Barcelona no está disponible.');return true;}
        const result=U.buy(club,candidate);
        if(result.error)notify(result.error);
        else{closeModal();renderGame();notify('¡'+candidate.name+' FC BARCELONA fichado!');}
        return true;
      }
      if(action==='muralla-gift'){
        if(tab!=='muralla')return true;
        const result=U.claimMurallaGift(club);
        if(result.error)notify(result.error);
        else{renderGame();notify('¡300.000 monedas de bienvenida MURALLA reclamadas!');}
        return true;
      }
      if(action==='muralla-buy'){
        if(tab!=='muralla')return true;
        const candidate=U.murallaCards(pool()).find(p=>p.id===d.player);
        if(!candidate){notify('Esta carta Muralla no está disponible.');return true;}
        const result=U.buy(club,candidate);
        if(result.error)notify(result.error);
        else{closeModal();renderGame();notify('¡'+candidate.name+' MURALLA fichado!');}
        return true;
      }
      if(action==='flashback-gift'){
        if(tab!=='flashback')return true;
        const result=U.claimFlashbackGift(club);
        if(result.error)notify(result.error);
        else{renderGame();notify('¡200.000 monedas de bienvenida Flashback reclamadas!');}
        return true;
      }
      if(action==='flashback-buy'){
        if(tab!=='flashback')return true;
        const candidate=U.flashbackCards(pool()).find(p=>p.id===d.player);
        if(!candidate){notify('Esta carta Flashback no está disponible.');return true;}
        const result=U.buy(club,candidate);
        if(result.error)notify(result.error);
        else{closeModal();renderGame();notify('¡Flashback fichado: '+candidate.name+'!');}
        return true;
      }
      if(action==='flashback-play'){
        if(tab!=='flashback')return true;
        const opponents=['guayaquil','madrid','barcelona','paris'];
        if(!opponents.includes(d.opponent)){notify('Rival Flashback no válido.');return true;}
        playMatch(U.flashback.id,d.opponent);
        return true;
      }
      if(action==='export'){
        const data=AuraUTSave.exportData({version:2,club,tab,matchToken},allFormations);
        const blob=new Blob([data],{type:"application/json"}),url=URL.createObjectURL(blob),link=document.createElement("a");
        link.href=url;link.download="aura-ut-respaldo.json";document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);notify("Respaldo descargado.");
      }
      if(action==='import'){
        const file=document.getElementById("ut-import-file")?.files?.[0];
        if(!file||file.size>AuraUTSave.MAX_BYTES+1000){notify("Elige un respaldo JSON válido de hasta 3 MB.");return true;}
        file.text().then(data=>{
          const next=AuraUTSave.importData(data,allFormations);
          if(!next){notify("Respaldo inválido o alterado. Tu equipo sigue intacto.");return;}
          if(!AuraUTSave.save(localStorage,next,allFormations)){notify("No se pudo guardar. Tu equipo sigue intacto.");return;}
          club=next.club;tab="backup";matchToken=next.matchToken;renderMain();notify("Equipo importado y verificado.");
        }).catch(()=>notify("No se pudo leer el respaldo."));
      }
      if(action==='rollback'){
        const previous=AuraUTSave.restoreBackup(localStorage,allFormations);
        if(!previous){notify("No existe una copia anterior válida.");return true;}
        club=previous.club;tab="backup";matchToken=previous.matchToken;renderMain();notify("Copia anterior recuperada.");
      }
      if(action==='evolve'){
        const r=U.evolve(club,d.player);
        if(r.error)notify(r.error);
        else{closeModal();renderGame();notify("¡Carta evolucionada! "+r.player.name+" ahora tiene "+r.overall+" GRL.");}
      }
      if(action==='auto'){U.auto(club);renderGame();}
      if(action==='pick'){pickerSlot=Number(d.slot);const pos=AuraSquad.formations[club.formation][pickerSlot][0];openModal('ELEGIR '+pos,'<div class="ut-card-grid">'+club.owned.slice().sort((a,b)=>(b.overall-AuraSquad.positionPenalty(b,pos)*2)-(a.overall-AuraSquad.positionPenalty(a,pos)*2)).map(p=>card(p,'choose','data-player="'+esc(p.id)+'"')).join('')+'</div>');}
      if(action==='choose'){if(!U.setPlayer(club,pickerSlot,d.player)){notify('Ya tienes otra edición de este jugador en el once. Sustitúyela en su puesto.');return true;}closeModal();renderGame();}
      if(action==='inspect')inspect(d.player,d.duplicate==='yes');
      if(action==='play-season'&&Seasons){playMatch('season');return true;}
      if(action==='season-claim'&&Seasons){const amount=Seasons.claim(club,d.id);if(amount){renderGame();notify('Recompensa · +'+amount.toLocaleString('es-EC')+' monedas.');}return true;}
      if(action==='pack-odds'){showOdds(d.pack);return true;}
      if(action==='edition-review'&&Content){
        const offer=Content.offer(d.player);
        if(!offer||U.editionPurchased(club,offer.id)||!affordable(offer.price))return true;
        const player=U.promotionCard(offer.id,pool());
        openModal('CONFIRMAR FICHAJE','<div class="ut-inspector">'+card(player)+'<p>'+esc(player.name)+' · '+esc(offer.editionName)+'</p><p>Precio total · <strong>'+coinsText(offer.price)+'</strong></p><button class="btn primary" data-ut="edition-confirm" data-player="'+esc(offer.id)+'">Fichar por '+coinsText(offer.price)+'</button></div>');
        return true;
      }
      if(action==='edition-confirm'&&Content){
        const result=commitClubChange(next=>{
          const signed=U.buyEdition(next,d.player,pool());
          if(signed.ok&&Seasons)Seasons.recordMarket(next,signed.player,signed.cost,'buy');
          return signed;
        });
        if(result.error)notify(result.error);
        else{closeModal();renderMain();notify(result.player.name+' se unió a tu club.');}
        return true;
      }
      if(action==='pack'){const r=U.draw(club,pool(),d.pack||'gold');if(r.error)notify(r.error);else{packIndex=0;renderGame();reveal();}}
      if(action==='reveal-next'){packIndex++;if(packIndex<club.lastPack.length)reveal();else{closeModal();tab='club';clubQuery='';renderGame();}}
      if(action==='reveal-skip'){closeModal();tab='club';clubQuery='';renderGame();}
      if(action==='buy'){const player=pool().find(p=>p.id===d.player),r=U.buy(club,player);if(r.error)notify(r.error);else{if(Seasons)Seasons.recordMarket(club,player,r.cost,'buy');closeModal();renderGame();notify('Jugador añadido a tu club.');}}
      if(action==='sell'){const r=U.quickSell(club,d.player,d.duplicate==='yes');if(r.error)notify(r.error);else{closeModal();renderGame();notify('Venta rápida: +'+r.coins+' monedas.');}}
      if(action==='objective'){const r=U.claim(club,d.objective);if(r.error)notify(r.error);else{renderGame();notify('Recompensa: +'+r.coins+' monedas.');}}
      if(action==='sbc-pick'){
        const focused=document.activeElement===t;
        if(sbcSelection.has(d.uid))sbcSelection.delete(d.uid);else if(sbcSelection.size<U.challenges[sbcType].count)sbcSelection.add(d.uid);
        renderGame();
        if(focused)document.getElementById('ut-sbc-card-'+d.uid)?.focus?.({preventScroll:true});
      }
      if(action==='stars-sbc-open'){openSbc('cantera',false);return true;}
      if(action==='ecuador-sbc-open'){openSbc('ecuador',false);return true;}
      if(action==='sbc-auto'){
        const available=U.sbcPool(club,sbcType).sort((a,b)=>a.overall-b.overall||Number(!!b.duplicate)-Number(!!a.duplicate));
        sbcSelection.clear();available.slice(0,U.challenges[sbcType].count).forEach(p=>sbcSelection.add(p.uid));renderGame();return true;
      }
      if(action==='sbc-reward-close'){closeModal();return true;}
      if(action==='sbc-review'){const preview=U.sbcPreview(club,sbcType,[...sbcSelection]);if(preview.ok)openModal('CONFIRMAR ENTREGA DCP','<p>Estas '+preview.cards.length+' cartas saldrán de tu club y recibirás '+(U.sbcRewards[sbcType]?esc(U.sbcRewards[sbcType].name)+' '+U.sbcRewards[sbcType].overall+(sbcType==='ecuador'?' · Ecuador':''):U.packs[preview.reward].name)+'.</p><div class="ut-card-grid">'+preview.cards.map(p=>card(p)).join('')+'</div><button class="btn primary" data-ut="sbc-confirm">Entregar cartas y recibir recompensa →</button>');}
      if(action==='sbc-confirm'){
        const r=commitClubChange(next=>U.submitSBC(next,sbcType,[...sbcSelection],pool()),U.sbcRewards[sbcType]?'club':'sbc');
        if(r.error)notify(r.error);
        else{
          sbcSelection.clear();packIndex=0;
          if(r.kind==='player'){
            clubQuery='';renderMain();
            openModal(sbcType==='ecuador'?'SBC ECUADOR COMPLETADO':'SBC COMPLETADO','<div class="ut-shell '+(sbcType==='ecuador'?'ecuador-sbc-reward':'sbc-star-reward')+'"><span class="ecuador-sbc-kicker">'+(sbcType==='ecuador'?'🇪🇨':'✦')+' TU NUEVO JUGADOR</span>'+card(r.cards[0])+'<h3>¡'+esc(r.cards[0].name.toUpperCase())+' '+r.cards[0].overall+' ES TUYO!</h3><p>La carta se ha guardado en tu club. Puedes colocarla en tu plantilla.</p><button class="btn primary" data-ut="sbc-reward-close">Ver en mi club →</button></div>');
          }else{renderMain();reveal();}
        }
      }
      if(action==='battle-claim'){const r=U.claimBattles(club);if(r.error)notify(r.error);else{renderGame();notify('Serie completada: +'+r.coins+' monedas.');}}
      if(action==='play'){playMatch.opponent=d.opponent||'madrid';playMatch();}
    }catch(error){notify(error.message);}return true;
  }
  function change(e){
    const {id,value,checked}=e.target;
    if(id==='ut-formation'&&club){
      U.setFormation(club,value);renderGame();document.getElementById(id)?.focus?.({preventScroll:true});
      return;
    }
    if(id==='ut-club-subset'||id==='ut-club-order'){
      if(id==='ut-club-subset')clubSubset=value;
      else clubOrder=value;
      const results=document.getElementById('ut-club-results');
      if(results)results.innerHTML=collection();
      return;
    }
    if(id==='ut-market-position')position=value;
    else if(id==='ut-market-min')marketMin=Number(value)||0;
    else if(id==='ut-market-max')marketMax=Number(value)||0;
    else if(id==='ut-market-order')marketOrder=value==='overall'?'overall':'price';
    else if(id==='ut-affordable')affordableOnly=checked;
    else return;
    const results=document.getElementById('ut-market-results');
    if(results)results.innerHTML=marketResults();
  }
  function input(e){
    const {id,value}=e.target;
    if(id==='ut-market-query'){
      marketQuery=value.slice(0,70);const results=document.getElementById('ut-market-results');
      if(results)results.innerHTML=marketResults();
    }
    if(id==='ut-club-query'){
      clubQuery=value.slice(0,70);const results=document.getElementById('ut-club-results');
      if(results)results.innerHTML=collection();
    }
  }
  function openArgentinaEvent(){tab='events';renderGame();return !!club;}
  function hasAuctionCard(id){return Array.isArray(club?.onlineReceipts)&&club.onlineReceipts.includes(id);}
  function receiveAuctionCard(card){
    if(!club||!card?.redeemed||typeof card.id!=='string'||!['POR','LD','DFC','MCD','MC','MCO','ED','DC'].includes(card.pos))return false;
    if(hasAuctionCard(card.id))return true;
    if(club.owned.length>=8000)return false;
    const id='auction:'+card.id;
    const before=club;
    const previous=AuraUTSave.load(localStorage,allFormations).snapshot;
    if(!previous||JSON.stringify(previous.club)!==JSON.stringify(before))return false;
    const item={id,originalId:'aura-fiction:'+card.template,name:card.name,pos:card.pos,overall:card.overall,nationality:card.nationality,
      sourceClub:'Leyendas AURA',club:'aura-fiction',event:'online-edition',edition:card.edition,tradeable:false};
    const next={...before,owned:before.owned.some(player=>player.id===id)?before.owned:[...before.owned,item],
      onlineReceipts:[...(before.onlineReceipts??[]),card.id]};
    if(!AuraUTSave.save(localStorage,{version:2,club:next,tab,matchToken},allFormations))return false;
    Object.assign(before,next);
    return true;
  }
  return {hasAuctionCard,receiveAuctionCard,profileSnapshot,applyProfileCommands,exportProfileBackup,importProfileBackup,setPromotions(feed){const signature=JSON.stringify(typeof AuraPromotions!=='undefined'?AuraPromotions.active(feed):[]),changed=signature!==promotionSignature;promotionFeed=feed;promotionFetchedAt=Date.now();promotionSignature=signature;if(club&&tab==='events'&&changed&&typeof document!=='undefined'&&document.querySelector('.ut-current-events'))renderMain();},render,bindRender,handleClick,change,input,getClub:()=>club,pool,refresh:()=>{if(club)renderMain();},saveClub:persistClub,openArgentinaEvent};
})();

