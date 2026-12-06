import * as Experience from './experience.js?v=11.5';
import * as C from './career.js?v=11.5';
import * as Club from './club-progress-27.js?v=11.5';
import * as Revolution from './club-revolution-11.js?v=11.5';
import * as Contests from './contest-11.js?v=11.5';

const PITCH_POSITIONS = {
  '4-3-3': [[50,86],[13,69],[37,69],[63,69],[87,69],[24,43],[50,51],[76,43],[15,20],[50,17],[85,20]],
  '4-4-2': [[50,86],[13,69],[37,69],[63,69],[87,69],[13,44],[37,47],[63,47],[87,44],[35,20],[65,20]],
  '4-1-3-2': [[50,87],[13,71],[37,71],[63,71],[87,71],[50,55],[16,36],[50,34],[84,36],[35,16],[65,16]],
  '4-2-3-1': [[50,86],[13,69],[37,69],[63,69],[87,69],[35,52],[65,52],[15,33],[50,33],[85,33],[50,15]],
  '3-5-2': [[50,86],[22,70],[50,71],[78,70],[12,44],[32,37],[50,51],[68,37],[88,44],[35,17],[65,17]],
};
const roundNames = {16:'Octavos',8:'Cuartos',4:'Semifinal',2:'Final'};

export function clubViews(ui) {
  const {state, player, esc, fmt, icon, heading, btn, card, portrait} = ui;
  const currency = (amount,label='monedas') => `<span class="currency-tag ${label==='fichas'?'token-tag':''}">${icon(label==='fichas'?'spark':'coin')} ${fmt(amount)} ${label}</span>`;
  const link = (label,id,extra='') => `<button class="btn ${extra}" data-nav="${id}">${label}</button>`;
  const action = (label,name,id,primary=false,extra='') => btn(label,name,primary,`data-id="${id}" ${extra}`);
  const meter = (value,target) => `<progress value="${Math.min(value,target)}" max="${target}" aria-label="${Math.min(value,target)} de ${target}"></progress>`;
  const initials = name => String(name).trim().split(/\s+/).filter(Boolean).slice(0,2).map(word=>Array.from(word)[0]).join('').toUpperCase();
  function crest(name,rival=false,clubId){
    const profile=C.clubProfile(clubId);
    if(profile)return `<img class="dream-club-crest" src="${esc(profile.badge)}" alt="" loading="lazy" width="48" height="48">`;
    const r=state().revolution,e=r?.experience;
    const symbol=!rival&&e?{star:'★',mountain:'▲',ball:'●'}[e.mark]:null;
    const style=!rival&&e?' style="--trim:'+esc(e.trim)+';--crest-kit:'+esc(r.identity.primary)+'" data-dream-crest="'+esc(r.identity.shape)+'"':'';
    return '<span class="dream-crest'+(rival?' rival-crest':'')+'"'+style+' aria-hidden="true">'+esc(symbol||initials(name))+'</span>';
  }
  function clubName(team){
    const badge=crest(team.name,team.id!=='dream',team.clubId);
    return team.clubId?`<button class="dream-club-link" data-action="rival-roster" data-id="${esc(team.clubId)}">${badge}<span>${esc(team.name)}</span></button>`:
      `${badge}<span>${esc(team.name)}</span>`;
  }
  function stageText(status,spec) {
    if(!status.unlocked)return 'Se abre tras la jornada ' + spec.opens;
    if(status.champion)return status.champion.id==='dream'?'Campeón':'Ganador: ' + status.champion.name;
    return status.stage + (status.opponent ? ' · ' + status.opponent.name : '');
  }
  function standings(s,compact=false){
    const table=C.table(s), rank=table.findIndex(team=>team.id==='dream');
    const places=C.movementPlaces(s);
    const start=compact?Math.max(0,Math.min(rank-2,table.length-5)):0;
    return `<div class="standings-scroll"><table class="dream-standings"><thead><tr><th scope="col">Pos.</th><th scope="col">Club</th>${compact?'':'<th scope="col">PJ</th><th scope="col">G</th><th scope="col">E</th><th scope="col">P</th>'}<th scope="col">DG</th><th scope="col">Pts.</th></tr></thead><tbody>${
      (compact?table.slice(start,start+5):table).map((team, index) => {
        const difference=team.gf-team.ga;
        const rank=start+index+1;
        const zone=s.division>1&&rank<=places?'promotion':s.division<C.DIVISIONS.length&&rank>table.length-places?'relegation':'';
        return `<tr class="${team.id==='dream'?'dream-standing-own':''}" data-league-zone="${zone}"><td>${rank}</td><th scope="row">${clubName(team)}</th>${compact?'':`<td>${team.played}</td><td>${team.w}</td><td>${team.d}</td><td>${team.l}</td>`}<td>${difference>0?'+':''}${difference}</td><td><b>${team.pts}</b></td></tr>`;
      }).join('')}</tbody></table></div>`;
  }
  function iconTile(iconName,title,content,target,color=''){
    return `<button class="hub-tile ${color}" data-nav="${target}"><span class="hub-tile-icon">${icon(iconName)}</span>
      <span class="hub-tile-label"><strong>${title}</strong><small>${content}</small></span><span class="hub-tile-arrow" aria-hidden="true">${icon('arrow')}</span></button>`;
  }

  function campus(){
    const s=state(),r=s.revolution,e=r.experience;
    return heading('MI CLUB','Ciudad deportiva',esc(r.identity.stadium))+
      '<div class="dream-campus"><div class="campus-field"><strong>'+esc(r.identity.stadium)+'</strong><span>'+fmt(Revolution.capacity(s))+' asientos</span>'+
      link('Estadio','stadium','secondary')+'</div>'+
      '<div>'+iconTile('trophy','Academia','Nivel '+r.facilities.academy,'office','ice')+'</div>'+
      '<div>'+iconTile('health','Centro médico','Nivel '+r.facilities.medical,'training','mint')+'</div>'+
      '<div>'+iconTile('target','Entrenamiento','Nivel '+s.clubProgress.facility,'training','pine')+'</div>'+
      '<div>'+iconTile('coin','Tienda','Nivel '+r.facilities.shop,'office','amber')+'</div></div>'+
      '<div class="dream-panel content-panel"><h2>Diseño del estadio</h2><p>'+Experience.STYLES[e.venue.style]+' · Césped '+Experience.TURFS[e.venue.turf]+' · Líneas '+Experience.LINES[e.venue.lines]+'</p>'+
      btn('Personalizar estadio y club','club-identity',true)+'</div>';
  }
  function trophies(){
    const s=state(),r=s.revolution,e=r.experience,p=s.clubProgress;
    const records=[
      ['Debut',s.played>0,s.played+' partidos de liga'],
      ['Remate de práctica',e.trainingBest>0,e.trainingBest+' goles en una sesión'],
      ['Ascenso',e.promotion>0,e.promotion+' ascensos'],
      ['Campeón de Draft',p.contests.draft.champions>0,p.contests.draft.champions+' títulos'],
      ['Supervivencia',p.contests.survival.best>=6,p.contests.survival.best+' victorias seguidas'],
      ['Cantera',r.youth.length>0,r.youth.length+' juveniles'],
      ['Embajador',e.international>=50,e.international+' puntos internacionales'],
    ];
    return heading('MI CLUB','Galería de logros','Tus trofeos, retos y récords de carrera.')+
      '<div class="club-panel-grid">'+records.map(([name,completed,detail])=>'<section class="dream-panel dream-achievement '+(completed?'complete':'')+'">'+icon(completed?'trophy':'target')+
      '<h2>'+name+'</h2><p>'+detail+'</p><span class="section-meta">'+(completed?'Conseguido':'En progreso')+'</span></section>').join('')+'</div>'+
      '<section class="dream-panel content-panel"><h2>Trofeos</h2>'+(p.trophies.map(t=>'<p>'+esc(Club.CUPS[t.id].name)+' · Temporada '+t.season+'</p>').join('')||'<p>Tus copas aparecerán aquí.</p>')+
      '<h3>Últimos retiros</h3>'+(e.retired.slice(0,8).map(entry=>'<p>'+esc(entry.name)+' · T'+entry.season+' · Relevo '+esc(entry.replacement)+'</p>').join('')||'<p>El club sigue con sus veteranos.</p>')+'</section>';
  }
  function marketSpecials(){
    const {secret,limited,midnight}=ui.marketExtras();
    if(!secret&&!limited)return '';
    return '<div class="dream-specialists">'+(secret?'<section class="dream-panel"><h2>Jugador secreto</h2><p>'+esc(secret.country)+' · '+secret.age+' años · '+esc(C.POSITION_ES[C.positions(secret)[0]])+
      '</p>'+btn('Ver pistas','secret-offer')+'</section>':'')+(limited?'<section class="dream-panel"><h2>Oferta del día</h2><p>'+esc(limited.name)+' · '+limited.overall+' GRL</p>'+
      btn('Ver fichaje','limited-offer')+'</section>':'')+'<time data-dream-deadline="'+midnight+'"></time></div>';
  }
  function rivalryPanel(){
    const rows=Experience.rivalries(state().revolution.experience);
    return rows.length?'<section class="dream-panel content-panel"><h2>Rivalidades del club</h2><ul>'+rows.map(([name,line])=>
      '<li>'+esc(name)+' · '+line.games+' partidos · '+line.wins+' victorias</li>').join('')+'</ul></section>':'';
  }

  function home(){
    const s=state(), f=C.fixture(s), p=s.clubProgress;
    const table=C.table(s), position=table.findIndex(team=>team.id==='dream')+1;
    const points=table[position-1].pts;
    const total=C.seasonMatches(s), played=C.matchesPlayed(s);
    const nextPrize=Club.REWARDS.findIndex((reward,i)=>!p.claimed.includes(i));
    const reachableCups=Object.entries(Club.CUPS).filter(([id])=>Club.cupStatus(s,id)?.opponent).length;
    const freeTasks=Club.getTasks(s,'daily').filter(task=>!task.claimed&&task.value>=task.target).length;
    const recent=s.history.slice(0,5), last=recent[0];
    const e=s.revolution?.experience??Experience.restore(),quick=Experience.quick(e);
    const featured=s.lineup.map(player).filter(Boolean).sort((a,b)=>b.overall-a.overall)[0];
    const pending=p.pending, pendingFixture=pending&&Club.matchFixture(s,pending.kind,pending.key);
    const own={id:'dream',name:s.clubName};
    const teams=f?(f.home?[own,f.opponent]:[f.opponent,own]):[];
    const matchup=teams.map(team=>`<div class="feature-team">${crest(team.name,team.id!=='dream',team.clubId)}<strong>${esc(team.name)}</strong></div>`).join('<span class="feature-vs">VS</span>');
    const results=recent.slice().reverse().map(game=>{
      const outcome=game.ourGoals>game.theirGoals?'V':game.ourGoals===game.theirGoals?'E':'D';
      const label=`${game.opponent} ${game.ourGoals}–${game.theirGoals}`;
      return `<li class="rival-result ${outcome}" aria-label="${esc(label)}" title="${esc(label)}">${outcome}</li>`;
    }).join('');
    return `${heading('AURA DREAM 11.5','Centro de carrera','','<div class="inline-actions">'+link(Experience.SHORTCUTS[quick],quick,'secondary')+(e.tutorial<4?btn(e.tutorial?'Continuar tutorial':'Tutorial','tutorial'):'')+'</div>')}
      <div class="dream-home-grid">
        <section class="dream-feature" aria-label="Próximo partido">
          ${featured&&typeof portrait==='function'?'<img class="dream-feature-player" src="'+portrait(featured)+'" alt="" data-fallback="portrait">':''}
          <div class="feature-copy">
            <span class="feature-overline">${f?`Jornada ${s.league.round+1} · ${f.home?'Local':'Visitante'}`:'Temporada finalizada'}</span>
            <h2>${esc(C.DIVISIONS[s.division-1])}</h2>
            ${f?`<div class="feature-fixture">${matchup}</div>`:`<p>Posición final · ${position}.º de ${table.length}</p>`}
            <div class="feature-actions">${btn(icon('play')+' '+(f?(s.pending?'Retomar partido':'Jugar partido'):'Nueva temporada'),f?'pre-match':'next-season',true)}${link('Editar once','team','secondary')}</div>
          </div>
        </section>
        <section class="dream-panel standings-preview">
          <div class="panel-heading"><div><span class="section-meta">${points} pts. · Temporada ${s.season}</span><h2>Clasificación</h2></div><b class="position-number">${position}.º</b></div>
          ${standings(s,true)}
          <div class="dream-season-progress"><span>${played} de ${total} partidos jugados</span>${meter(played,total)}</div>
          ${link('Ver calendario','league','secondary')}
        </section>
      </div>
      ${pendingFixture?`<section class="dream-intro-callout dream-pending"><div><strong>Partido pendiente · ${esc(pendingFixture.name)}</strong>
        <p>${esc(pendingFixture.opponent.name)}</p></div>${action('Retomar encuentro','extra-pre',esc(pending.key),true,`data-kind="${esc(pending.kind)}"`)}</section>`:''}
      ${s.captainPicked?'':`<section class="dream-intro-callout"><div><strong>Elige a tu capitán</strong><p>Tu primer fichaje es gratis.</p></div>${btn('Elegir capitán','captain',true)}</section>`}
      ${last?`<section class="dream-form-strip" aria-label="Últimos partidos de liga"><div>
        <span class="section-meta">Últimos partidos de liga</span>
        <strong>${esc(last.opponent)} <b>${last.ourGoals}–${last.theirGoals}</b></strong></div>
        <ul class="rival-results">${results}</ul>${link('Resultados','history','secondary')}</section>`:''}
      <section class="dream-dashboard-group" aria-labelledby="dream-competition-heading">
        <h2 id="dream-competition-heading">Competiciones</h2>
        <div class="hub-grid">
          ${iconTile('trophy','Copas',reachableCups?`${reachableCups} activa${reachableCups===1?'':'s'}`:'Consulta las eliminatorias','cups','amber')}
          ${iconTile('bolt','Escenarios',`${p.scenarios.length}/${Club.SCENARIOS.length} completados`,'scenarios','ice')}
          ${iconTile('chart','Rivales',`Categoría ${p.rivals.tier} · ${Club.rivalPoints(p.rivals)} pts.`,'rivals','pine')}
        </div>
      </section>
      <section class="dream-dashboard-group" aria-labelledby="dream-management-heading">
        <h2 id="dream-management-heading">Tu club</h2>
        <div class="hub-grid dream-management-grid">
          ${iconTile('team','Plantilla',`${s.formation} · ${C.lineupRating(s,{get:player})} GRL`,'team','pine')}
          ${iconTile('target','Fichajes',`${s.market.filter(id=>!s.roster.includes(id)).length} ofertas`,'market','ice')}
          ${iconTile('check','Desafíos',freeTasks?`${freeTasks} premio${freeTasks===1?'':'s'}`:'Diarios y semanales','challenges','mint')}
          ${iconTile('spark','Ruta de premios',nextPrize<0?'Ruta completada':`${fmt(p.xp)} / ${fmt(Club.REWARDS[nextPrize].xp)} EXP`,'rewards','amber')}
          ${iconTile('stadium','Mi club',`Estadio nivel ${s.stadium}`,'stadium','pine')}
        </div>
      </section>
      ${news()}`;
  }
  function news(){
    const s=state(),last=s.history[0],transfer=s.revolution?.transfers[0],trophy=s.clubProgress.trophies[0];
    const headlines=[
      last&&`${s.clubName} ${last.ourGoals}–${last.theirGoals} ${last.opponent} · Jornada ${last.round}`,
      transfer&&`${transfer.name} · ${({bought:'Nuevo fichaje',sold:'Venta',agent:'Llegada por agente',youth:'Ascenso desde la cantera',loan:'Cesión'})[transfer.kind]}`,
      trophy&&`${Club.CUPS[trophy.id].name} · Campeón en la temporada ${trophy.season}`,
    ].filter(Boolean);
    return headlines.length?`<section class="dream-panel content-panel"><div class="panel-heading"><h2>Noticias de tu club</h2></div><ul>${headlines.map(item=>`<li>${esc(item)}</li>`).join('')}</ul></section>`:'';
  }
  function league(){
    const s=state(), f=C.fixture(s);
    const leagueTable=C.table(s),position=leagueTable.findIndex(team=>team.id==='dream')+1,our=leagueTable[position-1];
    const filter=ui.fixtureFilter(),played=C.matchesPlayed(s),total=C.seasonMatches(s),places=C.movementPlaces(s);
    const labels=[['upcoming','Próximos',total-played],['played','Jugados',played],['all','Todos',total]];
    const tally=new Map();
    for(const game of s.history.filter(game=>game.season===s.season)) {
      for(const id of Array.isArray(game.scorers)?game.scorers:[]) {
        if(typeof id==='string')tally.set(id,(tally.get(id)??0)+1);
      }
    }
    const best=[...tally].sort((a,b)=>b[1]-a[1]).find(([id])=>player(id));
    const star=best&&player(best[0]);
    return `${heading('Carrera',C.DIVISIONS[s.division-1],`Temporada ${s.season} · ${leagueTable.length} equipos · ${played}/${total} partidos`,btn(f?'Preparar partido':'Nueva temporada',f?'pre-match':'next-season',true))}
      <div class="career-overview">
        <section class="dream-panel"><div class="panel-heading"><h2>Clasificación</h2><span class="section-meta">${position}.º · ${our.pts} pts.</span></div>${standings(s)}
        <p class="section-note">${
          s.division===1?'El primer lugar gana la Élite.':'Ascienden los '+places+' primeros.'
        } ${s.division<C.DIVISIONS.length?'Descienden los '+places+' últimos.':''}</p></section>
        <div class="panel-stack">
          <section class="dream-panel"><div class="panel-heading"><h2>Próximo encuentro</h2></div>${f?`<div class="fixture-mini"><div>${clubName(f.opponent)}<p>${f.home?'Local':'Visitante'} · Jornada ${s.league.round+1}</p></div></div>`:'<p>Temporada completada.</p>'}</section>
          <section class="dream-panel scorer-panel"><div class="panel-heading"><h2>Goleador del club</h2></div>${star?`<img src="${portrait(star)}" alt="" data-fallback="portrait"><div><strong>${esc(star.name)}</strong><p>${best[1]} gol${best[1]===1?'':'es'} esta temporada</p></div>`:'<p>Los goles de tu equipo aparecerán aquí.</p>'}</section>
          <section class="dream-panel"><div class="panel-heading"><h2>Calendario de copas</h2></div>
            ${Object.entries(Club.CUPS).map(([id,cup])=>`<p><strong>${cup.name}</strong><br>${esc(stageText(Club.cupStatus(s,id),cup))}</p>`).join('')}${link('Ver copas','cups','secondary')}
          </section>
        </div>
      </div>
      <section class="dream-panel content-panel"><div class="panel-heading"><h2>Calendario de liga</h2>${link('Resultados','history','secondary')}</div>
        <div class="fixture-filters" role="group" aria-label="Filtrar calendario">
          ${labels.map(([id,label,count])=>action(`${label} · ${count}`,'fixture-filter',id,filter===id,`aria-pressed="${filter===id}"`)).join('')}
        </div>
        ${s.league.fixtures.flatMap((games,i)=>{
          const pair=games.find(game=>game.includes('dream'));
          if(!pair)return [];
          const result=s.league.results[i]?.find(game=>game.h==='dream'||game.a==='dream');
          if((filter==='upcoming'&&result)||(filter==='played'&&!result))return [];
          const other=s.league.teams.find(team=>team.id===pair.find(id=>id!=='dream'));
          const next=i===s.league.round;
          return `<div class="fixture-row${next?' fixture-next':''}"><span>J${i+1} · ${pair[0]==='dream'?'Local':'Visitante'}</span>${clubName(other)}<b>${result?result.score.join('–'):next?'Próximo':'Pendiente'}</b></div>`;
        }).join('')||(filter==='played'?'<p>Aún no has jugado partidos de liga esta temporada.</p>':'<p>Ya completaste el calendario de esta temporada.</p>')}
      </section>`;
  }
  function divisions(){
    const s=state(),division=ui.divisionView(),teams=C.divisionTeams(s,division);
    const description=division===8?'Clubes que descendieron o disputaron la permanencia en las cinco grandes ligas en 2025/26.':'Consulta el once titular y el banquillo de cada rival.';
    const options=C.DIVISIONS.map((name,i)=>`<option value="${i+1}" ${division===i+1?'selected':''}>${name}</option>`).join('');
    return heading('Carrera','Clubes por división',description,link('Volver a la liga','league','secondary'))+
      `<section class="dream-panel dream-division-list"><div class="panel-heading">
      <label>División <select id="dream-division-clubs">${options}</select></label>
      <span class="section-meta">${teams.length} clubes</span></div>
      <ul>${teams.map(team=>`<li><div>${clubName(team)}</div><b>${team.id==='dream'?'Tu club':team.rating+' GRL'}</b></li>`).join('')}</ul></section>`;
  }
  function cups(){
    const s=state();
    return `${heading('Carrera','Copas','Eliminatorias a partido único · Los empates se resuelven por penales.')}`
      + `<div class="cup-grid">${Object.entries(Club.CUPS).map(([id,cup])=>{
        const status=Club.cupStatus(s,id), history=status.rounds;
        return `<section class="dream-panel cup-panel ${cup.color}"><div class="cup-heading"><span class="hub-tile-icon">${icon('trophy')}</span><div><h2>${cup.name}</h2><p>${esc(stageText(status,cup))}</p></div></div>
        <div class="cup-info"><span>${cup.size} clubes</span>${currency(cup.prize)}</div>
        ${id==='world-cup'?`<label>Tu selección <select id="dream-nation" ${history.length||s.clubProgress.pending?.key===id?'disabled':''}>${Object.entries(Contests.NATIONS).map(([code,name])=>`<option value="${esc(code)}" ${code===s.clubProgress.contests.nation?'selected':''}>${esc(name)}</option>`).join('')}</select></label>`:''}
        ${status.opponent?action('Preparar partido','extra-pre',id,true,'data-kind="cup"'):''}
        ${history.length?`<div class="cup-history">${history.map(round=>`<details ${round===history.at(-1)?'open':''}><summary>${roundNames[round.length*2]}</summary>
          ${round.map(game=>`<div class="cup-result"><span>${esc(Club.teamName(s,id,game.home))}</span><strong>${game.h}–${game.a}</strong><span>${esc(Club.teamName(s,id,game.away))}</span>${game.h===game.a?`<small>Penales · ${esc(Club.teamName(s,id,game.winner))}</small>`:''}</div>`).join('')}</details>`).join('')}</div>`:''}
        </section>`;
      }).join('')}</div>`;
  }
  function contests(){
    const s=state(),{draft,survival}=s.clubProgress.contests,slot=draft.lineup.length;
    const format=C.FORMATIONS['4-3-3'];
    const chosen=draft.lineup.map((id,i)=>`<li>${C.POSITION_ES[format[i]]} · ${esc(player(id)?.name??'Jugador')}</li>`).join('');
    const choices=draft.active&&slot<11?ui.draftOffers():[];
    const fixture=Contests.fixture(s,'draft');
    return `${heading('Competiciones','Draft y supervivencia')}
      <div class="club-panel-grid">
        <section class="dream-panel">
          <div class="panel-heading"><h2>Dream Draft</h2><span class="section-meta">${draft.champions} títulos</span></div>
          <p>Elige un once temporal de entre tres opciones por puesto. Avanza por cuatro eliminatorias con victorias para ganar hasta 1.800 monedas.</p>
          ${draft.active?slot<11?`<p>Elige ${C.POSITION_ES[format[slot]]} · ${slot+1}/11</p><div class="tab-row">${choices.map(p=>action(esc(p.name)+' · '+p.overall,'select-draft',esc(p.id),true)).join('')}</div>`:
          `<p>${esc(fixture?.stage)}</p>${action('Jugar eliminatoria','extra-pre','tournament',true,'data-kind="draft"')}`:
          btn(draft.runs>=3?'Inscripciones agotadas':'Empezar draft · '+fmt(Contests.DRAFT_FEE)+' monedas','start-draft',true,draft.runs>=3||s.coins<Contests.DRAFT_FEE?'disabled':'')}
          ${slot?`<details><summary>Selección · ${slot}/11</summary><ul>${chosen}</ul></details>`:''}
        </section>
        <section class="dream-panel"><div class="panel-heading"><h2>Supervivencia</h2><b>${survival.best}/6 mejor racha</b></div>
          <p>Gana seis partidos seguidos con tu plantilla. Cada rival es más fuerte. Cobras cada escalón una vez por temporada.</p>
          ${meter(survival.wins,6)}
          ${survival.active?action('Jugar partido '+(survival.wins+1),'extra-pre','series',true,'data-kind="survival"'):btn('Iniciar racha','start-survival',true)}
        </section>
        <section class="dream-panel"><div class="panel-heading"><h2>Dream Street</h2></div><p>Fútbol de barrio con paredes. ${s.revolution.sideGames.streetWins} victorias en ${s.revolution.sideGames.streetGames} partidos.</p>
          <div class="tab-row">${action('Jugar 3 contra 3','street-dream',3,true)}${action('Jugar 5 contra 5','street-dream',5)}</div></section>
        <section class="dream-panel"><div class="panel-heading"><h2>Penaltis</h2></div><p>Alterna tiros y paradas contra la IA. La primera tanda ganada de la temporada paga 450 monedas.</p>
          ${btn(s.revolution.sideGames.shootout?.status==='playing'?'Retomar tanda':'Ir a penaltis','show-shootout',true)}</section>
        <section class="dream-panel"><div class="panel-heading"><h2>Tiros libres</h2></div><p>Cinco retos de precisión con barrera. Récord: ${s.revolution.sideGames.freeBest}/5.</p>
          ${btn('Entrenar tiros libres','show-free-kicks',true)}</section>
      </div>`;
  }
  function playerButton(id, prefix, attrs=''){
    const s=state(), p=player(id);
    return `<button class="${prefix}" ${attrs} aria-label="${esc(p.name)} · ${p.overall} de media">
      <span class="mini-rating">${p.overall}</span><img src="${portrait(p)}" alt="" loading="lazy" data-fallback="portrait">
      <strong>${esc(p.name)}</strong><small>${C.POSITION_ES[C.positions(p)[0]]} · ${Club.condition(s,id)} %${s.revolution?.loans[id]?' · Cesión '+s.revolution.loans[id]+' J':''}</small>
      </button>`;
  }
  function team(){
    const s=state(), selection=ui.slot(), {bench,reserves}=Club.benchPlayers(s,{get:player});
    const positions=PITCH_POSITIONS[s.formation];
    const rank=C.lineupRating(s,{get:player});
    const showingReserves=ui.reserves();
    const list=showingReserves?reserves:bench;
    return `${heading('Plantilla','Tu once inicial',`${s.roster.length}/32 jugadores · Media del once ${rank}`)}
      <div class="squad-board">
        <section class="dream-panel pitch-panel">
          <div class="lineup-controls"><label for="formation">Formación <select id="formation">${Object.keys(C.FORMATIONS).map(key=>`<option ${key===s.formation?'selected':''}>${key}</option>`).join('')}</select></label>
          ${btn('Mejor once','best-eleven',true)}${link('Centro de entrenamiento','training','secondary')}${link('Estadísticas','squad-report','secondary')}
          ${btn(s.revolution.identity.board==='angled'?'Vista plana':'Vista en perspectiva','toggle-board',false,`aria-pressed="${s.revolution.identity.board==='angled'}"`)}</div>
          <div class="dream-pitch ${s.revolution.identity.board==='angled'?'pitch-angled':''}"><div class="dream-pitch-lines" aria-hidden="true"><i></i><i></i></div>
            ${s.lineup.map((id,index)=>{
              const [x,y]=positions[index], p=player(id), role=C.FORMATIONS[s.formation][index];
              return `<div class="pitch-slot ${selection===index?'selected':''}" style="--x:${x}%;--y:${y}%">${playerButton(id,'pitch-card',`data-slot="${index}" aria-pressed="${selection===index}" title="${C.POSITION_ES[role]}${C.fits(p,role)<2?' · fuera de posición':''}"`)}</div>`;
            }).join('')}
          </div>
        </section>
        <aside class="dream-panel bench-panel">
          <div class="panel-heading"><h2>${showingReserves?'Reservas':'Suplentes'}</h2><span class="section-meta">${showingReserves?reserves.length:bench.length+'/8'}</span></div>
          <div class="tab-row" aria-label="Jugadores fuera del once">${btn('Suplentes','bench',!showingReserves)}${btn('Reservas','reserves',showingReserves)}</div>
          ${selection!==null?`<p class="selection-note">Elige el sustituto de ${esc(player(s.lineup[selection]).name)}.</p>`:'<p class="section-note">Elige un titular para cambiarlo.</p>'}
          <div class="bench-cards">${list.map(id=>playerButton(id,'bench-card',selection!==null?`data-substitute="${id}"`:`data-player="${id}"`)).join('')||'<p>Sin jugadores en esta lista.</p>'}</div>
        </aside>
      </div>`;
  }
  function market(){
    const s=state(), p=s.clubProgress, watching=ui.marketView()==='watchlist';
    const available=(watching?s.watchlist:s.market).filter(id=>!s.roster.includes(id));
    return `${heading('Traspasos','Mercado de fichajes','Cada partido de liga, copa o circuito renueva la ventana.',link('Catálogo','catalogue','secondary'))}
      <div class="market-layout"><section class="dream-panel market-board">
        <div class="panel-heading"><h2>${watching?'Lista de seguimiento':'Traspasos activos'}</h2><span class="section-meta">${available.length} jugadores${watching?'':' · '+available.filter(id=>player(id).overall>=85).length+' de 85+ GRL'}</span></div>
        ${!watching?marketSpecials()+btn('Analista','analyze-market'):''}
        <div class="tab-row">${btn('Ofertas','market-offers',!watching)}${btn('Siguiendo ('+s.watchlist.length+')','market-watchlist',watching)}</div>
        ${available.length?`<div class="dream-market-grid">${available.map(id=>`<div class="market-player">${card(player(id),{context:watching?'catalogue':'market'})}
          ${!watching?action(p.lockedOffer===id?'Oferta reservada':'Reservar oferta','reserve-offer',id,false,`aria-pressed="${p.lockedOffer===id}"`):''}</div>`).join('')}</div>`:
          `<p class="section-note">${watching?'Sigue jugadores desde su ficha en el catálogo.':'La próxima ventana traerá nuevos jugadores.'}</p>`}
        </section><aside class="panel-stack">
          <section class="dream-panel recruitment">
            <div class="panel-heading"><h2>Ojeadores</h2>${icon('search')}</div><p>El ojeador añade hasta dos jugadores a la ventana de fichajes.</p>
            <label class="recruit-position">Posición buscada <select id="recruit-position"><option value="">Cualquier posición</option>${Object.entries(C.POSITION_ES).map(([id,label])=>`<option value="${id}" ${ui.position()===id?'selected':''}>${label}</option>`).join('')}</select></label>
            ${Object.entries(Club.RECRUITERS).map(([id,spec])=>`<div class="recruit-row"><div><strong>${spec.name}</strong><small>${spec.range[0]}–${spec.range[1]} GRL</small></div>${action('Probabilidades','scouting-odds',id,false,'data-kind="scout"')} ${action(fmt(spec.scout)+' monedas','recruit',id,false,`data-kind="scout" ${s.coins<spec.scout?'disabled':''}`)}</div>`).join('')}
          </section>
          <section class="dream-panel recruitment">
            <div class="panel-heading"><h2>Agentes</h2>${icon('team')}</div><p>Un agente ficha directamente a un jugador para tu club.</p>
            ${Object.entries(Club.RECRUITERS).map(([id,spec])=>`<div class="recruit-row"><div><strong>${spec.name}</strong><small>${spec.range[0]}–${spec.range[1]} GRL</small></div>${action('Probabilidades','scouting-odds',id,false,'data-kind="agent"')} ${action(spec.agent+' fichas','recruit',id,false,`data-kind="agent" ${p.tokens<spec.agent||s.roster.length>=32?'disabled':''}`)}</div>`).join('')}
          </section>
          ${link('Gestionar jugadores','team','secondary')}
        </aside></div>`;
  }
  function training(){
    const s=state(), p=s.clubProgress, pick=ui.trainingPlayer()&&s.roster.includes(ui.trainingPlayer())?ui.trainingPlayer():s.lineup[9];
    const selected=player(pick);
    return `${heading('Mi club','Centro de entrenamiento','Los planes mejoran atributos que se usan en los partidos.',link('Volver a plantilla','team','secondary'))}
      <div class="career-overview"><section class="dream-panel">
        <div class="panel-heading"><h2>Entrenadores</h2><span class="section-meta">Centro nivel ${p.facility}/5</span></div>
        <label>Jugador <select id="training-player">${s.roster.map(id=>`<option value="${id}" ${id===pick?'selected':''}>${esc(player(id).name)} · ${player(id).overall} GRL</option>`).join('')}</select></label>
        ${Object.entries(Club.COACHES).map(([id,coach])=>{
          const cost=Math.max(180,coach.cost-(p.facility-1)*55), completed=p.training[pick]?.[id]??0;
          return `<div class="recruit-row"><div><strong>${coach.name}</strong><small>${completed}/6 sesiones</small></div>${action(fmt(cost)+' monedas','train',pick,false,`data-kind="${id}" ${s.coins<cost||completed>=6||coach.keeper&&!C.positions(selected).includes('GK')?'disabled':''}`)}</div>`;
        }).join('')}
      </section><section class="dream-panel"><div class="panel-heading"><h2>Fisio</h2>${icon('health')}</div>
        <div class="fixture-mini"><div><strong>${esc(selected.name)}</strong><p>Condición · ${Club.condition(s,pick)} %</p></div></div>
        ${meter(Club.condition(s,pick),100)}${action('Recuperar · '+fmt(Club.recoveryCost(s))+' monedas','recover',pick,true,Club.condition(s,pick)===100||s.coins<Club.recoveryCost(s)?'disabled':'')}
      </section></div>
      <section class="dream-panel content-panel"><h2>Práctica de definición</h2><p>Mejor sesión · ${s.revolution.experience.trainingBest} goles</p>
      ${action('Entrar al campo','extra-pre','practice',true,'data-kind="custom"')}</section>`;
  }
  function scenarios(){
    const s=state();
    return `${heading('Partidos especiales','Escenarios','Entra con el partido avanzado y cumple el objetivo en el campo.',btn('Reglas de partido','rulebook',true))}`
      + `<div class="scenario-grid">${Club.SCENARIOS.map((mode,i)=>{
        const complete=s.clubProgress.scenarios.includes(mode.id);
        return `<section class="dream-panel scenario-card scene-${i}"><span class="section-meta">Minuto ${mode.minute} · ${mode.score.join('–')}</span><h2>${mode.name}</h2><p>${mode.brief}</p>${mode.source?'<p>Recreación con selecciones actuales</p>':''}<div class="cup-info">${complete?'Completado':currency(mode.coins)+' '+currency(2,'fichas')}</div>${action(complete?'Volver a jugar':'Jugar escenario','extra-pre',mode.id,true,'data-kind="scenario"')}</section>`;
      }).join('')}</div>`;
  }
  function rivals(){
    const s=state(), r=s.clubProgress.rivals, f=Club.matchFixture(s,'rivals','ladder');
    return `${heading('Competición contra IA','Circuito de Rivales','Cinco partidos por bloque · Ascenso con 9 puntos · Descenso con 4 o menos.')}
      <div class="career-overview">
        <section class="dream-panel rival-main"><span class="section-meta">Categoría ${r.tier} de 5</span><h2>${esc(f.opponent.name)}</h2><p>${esc(f.stage)} · Rival ${f.opponent.rating} GRL</p>
        <div class="rival-results">${Array.from({length:5},(_,i)=>`<span class="rival-result ${r.games[i]||''}">${r.games[i]||'·'}</span>`).join('')}</div>
        <div class="cup-info"><strong>${Club.rivalPoints(r)} puntos</strong><small>${esc(r.last)}</small></div>${action('Preparar partido','extra-pre','ladder',true,'data-kind="rivals"')}</section>
        <section class="dream-panel"><div class="panel-heading"><h2>Categorías</h2></div><div class="division-path">${[1,2,3,4,5].map(n=>`<div class="division-step ${n===r.tier?'current':''}"><span>Categoría ${n}</span><b>${n===r.tier?'Tu club':''}</b></div>`).join('')}</div></section>
      </div>${rivalryPanel()}`;
  }
  function challenges(){
    const period=ui.period(), s=state();
    return `${heading('Progreso','Desafíos','Los desafíos diarios y semanales se renuevan en hora de Ecuador.')}
      <div class="tab-row challenges-tabs">${[['daily','Diarios'],['weekly','Semanales'],['career','Carrera']].map(([id,name])=>action(name,'task-period',id,period===id)).join('')}</div>
      <div class="challenge-list">${Club.getTasks(s,period).map(task=>`<section class="dream-panel challenge-row"><div><h2>${task.name}</h2>${task.detail?`<p>${task.detail}</p>`:''}<p>${Math.min(task.value,task.target)} / ${task.target}</p>${meter(task.value,task.target)}</div>
        <div class="claim-reward">${currency(task.coins)} ${currency(task.tokens,'fichas')}${action(task.claimed?'Reclamado':'Reclamar','claim-task',task.id,true,task.claimed||task.value<task.target?'disabled':'')}</div></section>`).join('')}</div>`;
  }
  function rewards(){
    const p=state().clubProgress;
    return `${heading('Progreso','Ruta de premios','Gana EXP al disputar partidos y entrenar a tu plantilla.',`<span class="section-meta">${fmt(p.xp)} EXP</span>`)}
      <div class="reward-grid">${Club.REWARDS.map((tier,i)=>{
        const claimed=p.claimed.includes(i);
        return `<section class="dream-panel reward-card"><span class="hub-tile-icon">${icon('spark')}</span><h2>${fmt(tier.xp)} EXP</h2>${meter(p.xp,tier.xp)}<div class="cup-info">${currency(tier.coins)} ${currency(tier.tokens,'fichas')}</div>${action(claimed?'Reclamado':'Reclamar','claim-reward',i,true,claimed||p.xp<tier.xp?'disabled':'')}</section>`;
      }).join('')}</div>`;
  }
  function stadium(){
    const s=state(), p=s.clubProgress, alliance=Club.ALLIANCES[p.alliance], cost=C.stadiumCost(s.stadium), facilityCost=p.facility*1500;
    const identity=s.revolution.identity;
    Club.refreshWindows(s);
    return `${heading(esc(s.clubName),'Mi club',esc(identity.motto),'<div class="inline-actions">'+link('Ciudad deportiva','campus','primary')+link('Logros','trophies','secondary')+link('Oficinas','office','secondary')+'</div>')}
      <div class="club-panel-grid">
        <section class="dream-panel stadium-card"><span class="section-meta">Nivel ${s.stadium} / ${C.MAX_STADIUM_LEVEL}</span><h2>${esc(identity.stadium)}</h2><p>${fmt(Revolution.capacity(s))} asientos · +${s.stadium*50} monedas por jornada de liga</p>
        ${meter(s.stadium,C.MAX_STADIUM_LEVEL)}${cost===null?'':`<p>Próximo nivel · ${fmt(Revolution.capacity({...s,stadium:s.stadium+1}))} asientos</p>`}
        ${btn(cost===null?'Estadio al máximo':'Ampliar · '+fmt(cost)+' monedas','upgrade',true,cost===null||s.coins<cost?'disabled':'')}</section>
        <section class="dream-panel"><div class="panel-heading"><h2>Centro de entrenamiento</h2></div><p>Nivel ${p.facility}/5 · Cada nivel reduce el coste de las sesiones.</p>
          ${btn(p.facility===5?'Centro al máximo':'Mejorar · '+fmt(facilityCost)+' monedas','upgrade-facility',true,p.facility===5||s.coins<facilityCost?'disabled':'')}${link('Entrenadores','training','secondary')}</section>
        <section class="dream-panel"><div class="panel-heading"><h2>Equipación</h2></div><div class="kit-grid">${Object.entries(Club.KITS).map(([id,kit])=>`<button class="kit-button" data-action="set-kit" data-id="${id}" aria-pressed="${p.kit===id}">
          <span class="kit-preview" style="--kit:${kit.colors[0]};--kit-dark:${kit.colors[1]}">${icon('team')}</span><strong>${kit.name}</strong></button>`).join('')}</div><div class="inline-actions">${btn('Editar escudo y colores','club-identity')}${btn('Cambiar nombre y ajustes','settings')}</div></section>
        <section class="dream-panel"><div class="panel-heading"><h2>Alianzas del club</h2></div><p>Completa una meta semanal con la alianza de tu club.</p>
          <div class="tab-row">${Object.entries(Club.ALLIANCES).map(([id,group])=>action(group.name,'set-alliance',id,p.alliance===id)).join('')}</div>
          ${alliance?`<p>${Math.min(alliance.target,p.weekly.stats.matches)}/${alliance.target} partidos · ${fmt(alliance.reward)} monedas y 2 fichas</p>
          ${btn(p.weekly.claimed.includes('alliance')?'Premio reclamado':'Reclamar premio','claim-alliance',true,p.weekly.claimed.includes('alliance')||p.weekly.stats.matches<alliance.target?'disabled':'')}`:''}</section>
        <section class="dream-panel"><div class="panel-heading"><h2>Palmarés</h2></div>${p.trophies.length?p.trophies.map(entry=>`<div class="fixture-row"><span>${Club.CUPS[entry.id].name}</span><b>Temporada ${entry.season}</b></div>`).join(''):'<p>Las copas que ganes se guardarán aquí.</p>'}</section>
        <section class="dream-panel"><div class="panel-heading"><h2>Amistoso</h2></div><p>Prueba el once contra la Academia Boreal.</p>${action('Preparar amistoso','extra-pre','training',true,'data-kind="friendly"')}</section>
      </div>`;
  }
  function office(){
    const s=state(),r=s.revolution,m=r.finance;
    const upgrade=(kind,name,id)=>{
      const level=r[kind][id],cost=Revolution.expansionCost(level,kind);
      return `<div class="recruit-row"><div><strong>${name}</strong><small>Nivel ${level} / 5</small></div>${action(level===5?'Nivel máximo':fmt(cost)+' monedas',kind==='stands'?'expand-stand':'expand-facility',id,false,level===5||s.coins<cost?'disabled':'')}</div>`;
    };
    const academyFee=400+r.facilities.academy*75;
    const pendingAcademy=r.academySeason===s.season;
    return `${heading('Mi club','Oficinas',esc(r.identity.stadium),link('Volver a Mi club','stadium','secondary'))}
      <div class="club-panel-grid">
        <section class="dream-panel"><div class="panel-heading"><h2>Tribunas</h2><b>${fmt(Revolution.capacity(s))} asientos</b></div>
          ${Object.entries(Revolution.STANDS).map(([id,name])=>upgrade('stands',name,id)).join('')}</section>
        <section class="dream-panel"><div class="panel-heading"><h2>Instalaciones</h2></div>
          ${Object.entries(Revolution.FACILITIES).map(([id,name])=>upgrade('facilities',name,id)).join('')}
          <p>La tienda aporta ingresos en casa y el centro médico reduce el coste de recuperación.</p>
          ${btn(pendingAcademy?'Juvenil incorporado esta temporada':'Subir juvenil · '+fmt(academyFee)+' monedas','academy-prospect',true,
            pendingAcademy||!r.facilities.academy||s.coins<academyFee||s.roster.length>=32?'disabled':'')}</section>
        <section class="dream-panel"><div class="panel-heading"><h2>Patrocinio</h2></div>
          ${Object.entries(Revolution.SPONSORS).map(([id,sponsor])=>`<div class="recruit-row"><div><strong>${sponsor.name}</strong><small>${sponsor.match} por partido en casa · ${sponsor.win} por victoria${sponsor.target?' con '+sponsor.target+' gol(es) o más':''}</small></div>
          ${action(r.sponsor===id&&r.sponsorSeason===s.season?'Activo':'Firmar','choose-sponsor',id,false,r.sponsorSeason===s.season?'disabled':'')}</div>`).join('')}</section>
        <section class="dream-panel"><div class="panel-heading"><h2>Ingresos del club</h2></div>
          <p>Última asistencia · ${fmt(m.attendance)} aficionados</p><p>Último ingreso de local · ${fmt(m.last)} monedas</p>
          <p>Taquilla acumulada · ${fmt(m.gate)} monedas</p><p>Comercio y patrocinios · ${fmt(m.commercial)} monedas</p>
          ${link('Estadísticas de la plantilla','squad-report','secondary')} ${link('Logros','trophies','secondary')}</section>
      </div>`;
  }
  function squadReport(){
    const s=state(),r=s.revolution;
    const rows=s.roster.map(id=>({id,p:player(id),stats:r.stats[id]??{played:0,goals:0,assists:0}}))
      .sort((a,b)=>b.stats.goals-a.stats.goals||b.stats.assists-a.stats.assists||b.stats.played-a.stats.played);
    const types={bought:'Fichaje',sold:'Venta',agent:'Agente',youth:'Cantera',loan:'Cesión',retired:'Retiro',special:'Oferta especial'};
    return `${heading('Plantilla','Estadísticas del club','Datos de partidos y operaciones desde esta actualización.',link('Volver a Plantilla','team','secondary'))}
      <section class="dream-panel standings-scroll"><table class="dream-standings"><thead><tr><th scope="col">Jugador</th><th scope="col">PJ</th><th scope="col">Goles</th><th scope="col">Asist.</th></tr></thead>
      <tbody>${rows.map(({id,p,stats})=>`<tr><th scope="row"><button class="text-button" data-player="${esc(id)}">${esc(p.name)}</button></th><td>${stats.played}</td><td>${stats.goals}</td><td>${stats.assists}</td></tr>`).join('')}</tbody></table></section>
      <section class="dream-panel content-panel"><div class="panel-heading"><h2>Historial de fichajes y ventas</h2></div>
        ${r.transfers.length?r.transfers.map(entry=>`<div class="fixture-row"><span>${types[entry.kind]} · T${entry.season}</span><strong>${esc(entry.name)}</strong><b>${entry.kind==='agent'?'Fichas':(entry.kind==='sold'?'+':'−')+fmt(entry.coins)}</b></div>`).join(''):'<p>Todavía no hay movimientos registrados.</p>'}
      </section>`;
  }
  function history(){
    const s=state();
    const group=(name,records)=>`<section class="dream-panel history-group"><div class="panel-heading"><h2>${name}</h2></div>${records.length?records.map(match=>`<div class="history-result"><span class="rival-result ${match.ourGoals>match.theirGoals?'V':match.ourGoals===match.theirGoals?'E':'D'}">${match.ourGoals>match.theirGoals?'V':match.ourGoals===match.theirGoals?'E':'D'}</span><div><strong>${esc(match.opponent)}</strong><small>${match.name?esc(match.name):'Temporada '+match.season+' · J'+match.round} · ${match.mode==='abandoned'?'Abandono':match.mode==='simulation'?'Simulado':'3D'}</small></div><b>${match.ourGoals}–${match.theirGoals}</b><span>+${fmt(match.reward)}</span></div>`).join(''):'<p>Aún no hay partidos registrados.</p>'}</section>`;
    return `${heading('Carrera','Resultados')}${group('Liga',s.history)}${group('Copas y otros partidos',s.clubProgress.results)}`;
  }
  return {home,league,divisions,cups,contests,team,market,training,scenarios,rivals,challenges,rewards,stadium,history,office,trophies,campus,'squad-report':squadReport};
}
