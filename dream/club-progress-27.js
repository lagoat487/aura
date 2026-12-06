import { customFixture } from './experience.js?v=11.5';
import * as Career from './career.js?v=11.5';
import * as Contests from './contest-11.js?v=11.5';

export const KITS = {
  aurora: { name: 'Aurora', colors: ['#b4ed59', '#192e2a', '#f4f7e8'] },
  costa: { name: 'Costa', colors: ['#53c9d4', '#123843', '#f4f8ff'] },
  cobre: { name: 'Cobre', colors: ['#f1a36c', '#442725', '#ffecdf'] },
  noche: { name: 'Noche', colors: ['#a4a6fa', '#252344', '#e9e8ff'] },
};
export const ALLIANCES = {
  marea: {name: 'Marea', target: 6, reward: 900},
  faro: {name: 'Faro', target: 4, reward: 550},
  sierra: {name: 'Sierra', target: 8, reward: 1350},
};
export const CUPS = {
  harbour: {name: 'Copa del Puerto', size: 8, opens: 0, prize: 2300, color: 'mint'},
  continental: {name: 'Copa Continental', size: 16, opens: 2, prize: 4300, color: 'amber'},
  'dream-champions': {name:'Dream Champions',size:16,opens:3,prize:5000,color:'ice'},
  'world-cup': {name:'Dream World Cup',size:16,opens:0,prize:3600,color:'mint'},
};
const CONTINENTAL = ['Aurora de Quito', 'Academia Boreal', 'Bahía Athletic', 'Ferro del Este', 'Mineral FC',
  'Real del Lago', 'Valle Olímpico', 'Monte Unido', 'Faro del Pacífico', 'Horizonte SC',
  'Volcán Athletic', 'Metropolitano 04', 'Rayo del Norte', 'Puerto Estelar', 'Independiente Alba'];
export const SCENARIOS = [
  {id:'late', name:'La remontada', brief:'Iguala un 0–1 en el último tercio.', minute:64, score:[0,1], opponent:'Unión Capital', rating:71, goal:'draw', coins:550},
  {id:'hold', name:'Defiende la ventaja', brief:'Conserva el 1–0 hasta el final.', minute:70, score:[1,0], opponent:'Monte Unido', rating:75, goal:'win', coins:700},
  ...(globalThis.AuraHistoricalMatches??[]),
  {id:'final', name:'Noche de final', brief:'Rompe el empate y gana en los últimos minutos.', minute:72, score:[1,1], opponent:'Horizonte SC', rating:80, goal:'win', coins:850},
];
export const RECRUITERS = {
  academy: {name:'Proyección', range:[58,72], scout:260, agent:3},
  prime: {name:'Primera', range:[73,82], scout:520, agent:7},
  elite: {name:'Élite', range:[83,99], scout:950, agent:14},
};
export const COACHES = {
  fitness: {name:'Preparación física', keys:['pace','physical'], cost:430},
  technique: {name:'Técnica', keys:['shooting','passing','dribbling'], cost:540},
  speed: {name:'Velocidad',keys:['pace'],cost:310},
  defence: {name:'Defensa',keys:['defending'],cost:330},
  endurance: {name:'Resistencia',keys:['physical'],cost:320},
  keeper: {name:'Porteros', keys:['defending','passing','physical'], cost:470, keeper:true},
};
export const REWARDS = [
  {xp:100, coins:300, tokens:1}, {xp:250, coins:500, tokens:2},
  {xp:450, coins:800, tokens:2}, {xp:720, coins:1050, tokens:3},
  {xp:1050, coins:1450, tokens:4}, {xp:1500, coins:2000, tokens:5},
  {xp:2100, coins:2800, tokens:6}, {xp:3000, coins:4000, tokens:8},
];
const METRICS = ['matches','wins','goals','signings','training','cups','leagueMatches','leagueWins','cleanSheets','awayWins','scouting'];
export const TASKS = [
  {id:'daily-game', period:'daily', metric:'matches', target:1, name:'Primera jornada', coins:260, tokens:1},
  {id:'daily-goals', period:'daily', metric:'goals', target:3, name:'Tres goles', coins:420, tokens:1},
  {id:'daily-train', period:'daily', metric:'training', target:1, name:'Trabajo de campo', coins:260, tokens:1},
  {id:'week-wins', period:'weekly', metric:'wins', target:5, name:'Cinco victorias', coins:1100, tokens:3},
  {id:'week-games', period:'weekly', metric:'matches', target:8, name:'Ocho partidos', coins:900, tokens:3},
  {id:'career-transfer', period:'career', metric:'signings', target:5, name:'Plantilla renovada', coins:1050, tokens:3},
  {id:'career-cup', period:'career', metric:'cups', target:1, name:'La primera copa', coins:1250, tokens:4},
  {id:'daily-league-115', period:'daily', metric:'leagueMatches', target:2, name:'Doble jornada', detail:'Disputa dos partidos de liga.', coins:430, tokens:1},
  {id:'daily-shutout-115', period:'daily', metric:'cleanSheets', target:1, name:'Portería a cero', detail:'Termina un partido de competición sin recibir goles.', coins:340, tokens:1},
  {id:'daily-away-115', period:'daily', metric:'awayWins', target:1, name:'Victoria a domicilio', detail:'Gana un partido de liga fuera de casa.', coins:440, tokens:1},
  {id:'daily-scout-115', period:'daily', metric:'scouting', target:1, name:'Radar de fichajes', detail:'Contacta a un futbolista o pide un informe al ojeador.', coins:180, tokens:1},
  {id:'daily-wins-115', period:'daily', metric:'wins', target:2, name:'Día de victorias', detail:'Gana dos partidos de competición.', coins:440, tokens:1},
  {id:'week-goals-115', period:'weekly', metric:'goals', target:14, name:'Semana goleadora', detail:'Marca 14 goles en competiciones.', coins:1150, tokens:3},
  {id:'week-shutout-115', period:'weekly', metric:'cleanSheets', target:3, name:'Defensa de hierro', detail:'Deja la portería a cero en tres partidos.', coins:950, tokens:2},
  {id:'week-away-115', period:'weekly', metric:'awayWins', target:3, name:'Gira victoriosa', detail:'Gana tres partidos de liga como visitante.', coins:1150, tokens:3},
  {id:'week-train-115', period:'weekly', metric:'training', target:5, name:'Semana de entrenamiento', detail:'Completa cinco sesiones con tus entrenadores.', coins:1050, tokens:2},
  {id:'week-sign-115', period:'weekly', metric:'signings', target:3, name:'Refuerzos de la semana', detail:'Ficha a tres jugadores para tu plantilla.', coins:850, tokens:2},
  {id:'career-league-115', period:'career', metric:'leagueMatches', target:25, name:'Veinticinco jornadas', detail:'Disputa 25 partidos de liga con tu club.', coins:2200, tokens:4},
  {id:'career-wins-115', period:'career', metric:'leagueWins', target:15, name:'Quince victorias', detail:'Gana 15 encuentros de liga.', coins:2600, tokens:5},
  {id:'career-stadium-15', period:'career', metric:'stadium', target:15, name:'Un estadio de primera', detail:'Amplía tu estadio al nivel 15.', coins:3800, tokens:6},
  {id:'career-stadium-25', period:'career', metric:'stadium', target:25, name:'Estadio al máximo', detail:'Amplía tu estadio al nivel 25.', coins:10000, tokens:10},
  {id:'career-promotion-115', period:'career', metric:'promotions', target:2, name:'El club crece', detail:'Consigue dos ascensos de división.', coins:4000, tokens:6},
];
const RIVALS = ['Marea Once','Distrito Atlético','Faro Athletic','Sierra Deportivo','Trueno FC'];
const integer = (value, min, max, fallback = min) => Number.isInteger(value) && value >= min && value <= max ? value : fallback;
const smallMap = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const stats = (value = {}) => Object.fromEntries(METRICS.map(key => [key, integer(value[key], 0, 10_000_000)]));
const own = (object, key) => Object.hasOwn(object, key);
const claimIds = TASKS.map(task => task.id);

function periodKey(scope, now = Date.now()) {
  const date = new Date(now - 5 * 3_600_000);
  if (scope === 'weekly') date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  return date.toISOString().slice(0, 10);
}

function windowState(source, period) {
  const value = smallMap(source);
  if (value.key !== periodKey(period)) return {key:periodKey(period), stats:stats(), claimed:[]};
  return {
    key:value.key,
    stats:stats(smallMap(value.stats)),
    claimed:Array.isArray(value.claimed) ? [...new Set(value.claimed.filter(id => claimIds.includes(id) || id === 'alliance'))] : [],
  };
}

function cupHistory(s, id, rows) {
  if (!Array.isArray(rows)) return [];
  const accepted = [];
  for (const round of rows.slice(0, Math.log2(CUPS[id].size))) {
    const teams = remainingTeams(s, id, accepted);
    if (!Array.isArray(round) || teams.length <= 1 || round.length !== teams.length / 2) break;
    const resolved = [];
    for (let i = 0; i < round.length; i++) {
      const match = round[i];
      const [home, away] = teams.slice(i * 2, i * 2 + 2).map(team => team.id);
      if (!match || match.home !== home || match.away !== away || ![home, away].includes(match.winner) ||
          !validScore(match.h) || !validScore(match.a) ||
          (match.h !== match.a && match.winner !== (match.h > match.a ? home : away))) break;
      resolved.push({home,away,h:match.h,a:match.a,winner:match.winner});
    }
    if (resolved.length !== round.length) break;
    accepted.push(resolved);
  }
  return accepted;
}

export function restoreClub(s) {
  const previous = smallMap(s.clubProgress);
  const roster = new Set(s.roster);
  const cups = previous.cupSeason === s.season ? smallMap(previous.cups) : {};
  const rivals = smallMap(previous.rivals);
  const bench = Array.isArray(previous.bench) ? previous.bench : [];
  s.clubProgress = {
    tokens:integer(previous.tokens,0,1_000_000,8),
    xp:integer(previous.xp,0,10_000_000,Math.min(600,s.played * 25)),
    claimed:Array.isArray(previous.claimed) ? [...new Set(previous.claimed.filter(i => Number.isInteger(i) && REWARDS[i]))] : [],
    daily:windowState(previous.daily,'daily'),
    weekly:windowState(previous.weekly,'weekly'),
    career:{stats:stats({matches:s.played}),claimed:[]},
    kit:own(KITS,previous.kit) ? previous.kit : 'aurora',
    alliance:own(ALLIANCES,previous.alliance) ? previous.alliance : null,
    facility:integer(previous.facility,1,5,1),
    recruitment:integer(previous.recruitment,0,1_000_000),
    lockedOffer:s.market.includes(previous.lockedOffer) && !roster.has(previous.lockedOffer) ? previous.lockedOffer : null,
    bench:[...new Set(bench.filter(id => roster.has(id)))].slice(0,8),
    training:Object.fromEntries(Object.entries(smallMap(previous.training)).filter(([id]) => roster.has(id)).map(([id,value]) =>
      [id,Object.fromEntries(Object.keys(COACHES).map(key => [key,integer(smallMap(value)[key],0,6)]))])),
    condition:Object.fromEntries(Object.entries(smallMap(previous.condition)).filter(([id]) => roster.has(id)).map(([id,value]) => [id,integer(value,38,100,100)])),
    cupSeason:s.season,
    cups:Object.fromEntries(Object.keys(CUPS).map(id => [id,cupHistory(s,id,cups[id])])),
    contests:Contests.restore(previous.contests,s.season),
    scenarios:Array.isArray(previous.scenarios) ? [...new Set(previous.scenarios.filter(id => SCENARIOS.some(mode => mode.id === id)))] : [],
    rivals:{
      tier:integer(rivals.tier,1,5,5), block:integer(rivals.block,1,1_000_000,1),
      games:Array.isArray(rivals.games) ? rivals.games.filter(game => ['V','E','D'].includes(game)).slice(0,4) : [],
      last:typeof rivals.last === 'string' && rivals.last.length <= 90 ? rivals.last : '',
    },
    trophies:Array.isArray(previous.trophies) ? previous.trophies.filter(item => item && own(CUPS,item.id) && Number.isSafeInteger(item.season)).slice(0,40).map(({id,season})=>({id,season})) : [],
    results:Array.isArray(previous.results) ? previous.results.filter(validRecord).slice(0,60).map(({id,name,opponent,ourGoals,theirGoals,reward,mode})=>({id,name,opponent,ourGoals,theirGoals,reward,mode})) : [],
    sequence:integer(previous.sequence,0,100_000_000),
    pending:null,
  };
  const progress = s.clubProgress;
  if (previous.career) {
    progress.career.stats = stats(smallMap(previous.career.stats));
    progress.career.claimed = Array.isArray(previous.career.claimed) ? [...new Set(previous.career.claimed.filter(id => claimIds.includes(id)))] : [];
  }
  const oldMatches=s.history.filter(record=>record.mode!=='abandoned');
  const migrated={
    leagueMatches:s.played-s.history.length+oldMatches.length,
    leagueWins:oldMatches.filter(record=>record.ourGoals>record.theirGoals).length,
    cleanSheets:oldMatches.filter(record=>record.theirGoals===0).length,
    awayWins:oldMatches.filter(record=>record.home===false&&record.ourGoals>record.theirGoals).length,
  };
  for(const [metric,value] of Object.entries(migrated)){
    if(!own(previous.career?.stats??{},metric))progress.career.stats[metric]=Math.max(0,value);
  }
  const pending = previous.pending;
  if (pending && typeof pending.id === 'string' && pending.id === matchId(s,pending.kind,pending.key) && matchFixture(s,pending.kind,pending.key)) {
    progress.pending = {id:pending.id,kind:pending.kind,key:pending.key};
  }
  return progress;
}

export function refreshWindows(s) {
  const p = s.clubProgress;
  if (p.daily.key !== periodKey('daily')) p.daily = windowState(null,'daily');
  if (p.weekly.key !== periodKey('weekly')) p.weekly = windowState(null,'weekly');
}
function bump(s, metric, by = 1) {
  refreshWindows(s);
  for (const key of ['daily','weekly','career']) s.clubProgress[key].stats[metric] += by;
}
export function recordSigning(s) { bump(s,'signings'); }
export function recordScouting(s) { bump(s,'scouting'); }

export function getTasks(s, period) {
  refreshWindows(s);
  const state = s.clubProgress[period];
  return TASKS.filter(task => task.period === period).map(task => ({
    ...task, value:task.metric==='stadium'?s.stadium:task.metric==='promotions'?s.revolution?.experience.promotion??0:state.stats[task.metric],
    claimed:state.claimed.includes(task.id),
  }));
}
export function claimTask(s, id) {
  const task = TASKS.find(item => item.id === id);
  if (!task) throw Error('Ese desafío no existe.');
  const state = getTasks(s,task.period).find(item => item.id === id);
  if (state.claimed || state.value < state.target) throw Error('El premio todavía no está disponible.');
  s.clubProgress[task.period].claimed.push(id);
  s.coins += task.coins;
  s.clubProgress.tokens += task.tokens;
  return task;
}
export function claimReward(s, index) {
  const p = s.clubProgress, reward = REWARDS[index];
  if (!reward || p.xp < reward.xp || p.claimed.includes(index)) throw Error('El premio todavía no está disponible.');
  p.claimed.push(index);
  s.coins += reward.coins;
  p.tokens += reward.tokens;
  return reward;
}
export function claimAlliance(s) {
  refreshWindows(s);
  const p = s.clubProgress, selected = ALLIANCES[p.alliance];
  if (!selected || p.weekly.stats.matches < selected.target || p.weekly.claimed.includes('alliance')) {
    throw Error('Completa los partidos de tu alianza.');
  }
  p.weekly.claimed.push('alliance');
  s.coins += selected.reward;
  p.tokens += 2;
  return selected.reward;
}

export function condition(s,id) { return s.clubProgress.condition[id] ?? 100; }
export function benchPlayers(s,byId) {
  const starters = new Set(s.lineup);
  const reserves = s.roster.filter(id => !starters.has(id));
  const selected = s.clubProgress.bench.filter(id => reserves.includes(id));
  const rest = reserves.filter(id => !selected.includes(id)).sort((a,b) => byId.get(b).overall - byId.get(a).overall);
  const bench = [...selected,...rest].slice(0,8);
  return {bench,reserves:rest.filter(id => !bench.includes(id))};
}
export function effectivePlayer(s, player) {
  const training = s.clubProgress.training[player.id];
  if (!training) return player;
  const result = {...player};
  for (const [key, coach] of Object.entries(COACHES)) {
    const sessions = training[key] ?? 0;
    for (const ability of coach.keys) result[ability] = Math.min(99,(result[ability] || player.overall) + sessions);
  }
  const improvement = Object.values(training).reduce((sum,value)=>sum+value,0);
  result.overall = Math.max(player.overall,Math.min(99,player.potential,player.overall + Math.ceil(improvement / 2)));
  return result;
}
export function train(s, player, key) {
  const p = s.clubProgress, coach = COACHES[key];
  if (!coach || !player || !s.roster.includes(player.id)) throw Error('Selecciona un futbolista del club.');
  const isKeeper = Career.positions(player).includes('GK');
  if (coach.keeper !== undefined && !isKeeper) throw Error('Este plan está reservado a porteros.');
  const training = p.training[player.id] ?? {};
  const cost = Math.max(180,coach.cost - (p.facility - 1) * 55);
  if ((training[key] ?? 0) >= 6) throw Error('Este plan ya alcanzó su nivel máximo.');
  if (s.coins < cost) throw Error('Te faltan monedas para el entrenamiento.');
  s.coins -= cost;
  training[key] = (training[key] ?? 0) + 1;
  p.training[player.id] = training;
  bump(s,'training');
  p.xp += 15;
  return effectivePlayer(s,player);
}
export const recoveryCost=s=>180-(s.revolution?.facilities?.medical??0)*18;
export function recover(s, player) {
  if (!player || !s.roster.includes(player.id) || condition(s,player.id) === 100) throw Error('Elige a un jugador con fatiga.');
  const cost=recoveryCost(s);
  if (s.coins < cost) throw Error('Te faltan monedas para el fisio.');
  s.coins -= cost;
  s.clubProgress.condition[player.id] = 100;
}
export function setLockedOffer(s,id) {
  if (!s.market.includes(id) || s.roster.includes(id)) throw Error('Elige una oferta de traspaso disponible.');
  const p = s.clubProgress;
  p.lockedOffer = p.lockedOffer === id ? null : id;
  return !!p.lockedOffer;
}
export function keepLockedOffer(s) {
  const p = s.clubProgress, id = p.lockedOffer;
  if (!id) return;
  if (s.roster.includes(id)) {p.lockedOffer = null;return;}
  if (!s.market.includes(id)) s.market[s.market.length - 1] = id;
}
export function recruitCandidates(s,pool,tier,kind,position=''){
  const option=RECRUITERS[tier];
  if(!option||!['scout','agent'].includes(kind))return [];
  const [low,high]=option.range,roster=new Set(s.roster),offers=new Set(s.market);
  return pool.filter(player=>!roster.has(player.id)&&(kind==='agent'||!offers.has(player.id))&&
    player.overall>=low&&player.overall<=high&&(!position||Career.fits(player,position)>=2));
}
export function recruit(s, pool, tier, kind, position = '') {
  const p = s.clubProgress, option = RECRUITERS[tier];
  if (!option || !['scout','agent'].includes(kind) || (position && !own(Career.POSITION_ES,position))) throw Error('Opción de contratación no disponible.');
  const hires = kind === 'agent';
  if (hires && s.roster.length >= 32) throw Error('Tu plantilla está llena.');
  if (hires ? p.tokens < option.agent : s.coins < option.scout) throw Error('Saldo insuficiente para esta contratación.');
  const candidates=recruitCandidates(s,pool,tier,kind,position);
  if (!candidates.length) throw Error('Actualmente no hay jugadores disponibles en esa categoría.');
  const selected = Career.shuffle(candidates,Career.seeded(s.seed + p.recruitment * 29741 + 435));
  const result = hires ? selected.slice(0,1) : selected.slice(0,2);
  p.recruitment++;
  if (hires) {
    p.tokens -= option.agent;
    const id = result[0].id;
    s.roster.push(id);
    s.watchlist = s.watchlist.filter(watched => watched !== id);
    if (p.lockedOffer === id) p.lockedOffer = null;
    recordSigning(s);
  } else {
    s.coins -= option.scout;
    const keep = s.market.filter(id => id !== p.lockedOffer);
    s.market = [...(p.lockedOffer ? [p.lockedOffer] : []),...result.map(player => player.id),...keep].slice(0,8);
    recordScouting(s);
  }
  return result;
}

function cupTeams(s, id) {
  const world=id==='world-cup',nation=s.clubProgress?.contests?.nation??'Ecuador';
  const opponents = id === 'harbour' ? s.league.teams.filter(team => team.id !== 'dream').slice(0,CUPS.harbour.size-1) : world ?
    Object.entries(Contests.NATIONS).filter(([id])=>id!==nation).map(([id,name],i)=>({id:'nation:'+id,name,rating:76+i%7})) :
    CONTINENTAL.map((name,i) => ({id:'continental-' + i,name,rating:(id==='dream-champions'?102:95) - s.division * 4 + i % 6}));
  const order = Career.shuffle(opponents,Career.seeded(s.seed + s.season * 113 + CUPS[id].size + (id==='dream-champions'?703:0)));
  return [{id:'dream',name:world?(Contests.NATIONS[nation]??s.clubName):s.clubName},...order];
}
function remainingTeams(s,id,rounds) {
  const teams = cupTeams(s,id);
  const recent = rounds.at(-1);
  return recent ? recent.map(game => teams.find(team => team.id === game.winner)) : teams;
}
export function cupStatus(s,id) {
  const cup = CUPS[id];
  if (!cup) return null;
  const rounds = s.clubProgress.cupSeason === s.season ? s.clubProgress.cups[id] : [];
  const remaining = remainingTeams(s,id,rounds);
  const index = remaining.findIndex(team => team.id === 'dream');
  const stage = {16:'Octavos',8:'Cuartos',4:'Semifinal',2:'Final',1:'Copa terminada'}[remaining.length];
  const unlocked = Career.matchesPlayed(s) >= cup.opens;
  return {name:cup.name,rounds,remaining,stage,unlocked,champion:remaining.length === 1 ? remaining[0] : null,
    opponent:unlocked && remaining.length > 1 && index !== -1 ? remaining[index ^ 1] : null, home:index % 2 === 0};
}
export const teamName = (s,id,key) => cupTeams(s,id).find(team => team.id === key)?.name ?? key;
export const validScore = n => Number.isInteger(n) && n >= 0 && n <= 50;
const validRecord = item => item && typeof item.opponent === 'string' && typeof item.name === 'string' && typeof item.id === 'string' &&
  validScore(item.ourGoals) && validScore(item.theirGoals) && Number.isFinite(item.reward);

export function rivalPoints(rivals) {return rivals.games.reduce((sum,game) => sum + (game === 'V' ? 3 : game === 'E' ? 1 : 0),0);}
export function matchFixture(s, kind, key) {
  const p = s.clubProgress;
  if (kind === 'cup') {
    const cup = cupStatus(s,key);
    return cup?.opponent ? {...cup, kind,key} : null;
  }
  if (kind === 'rivals' && key === 'ladder') {
    const r = p.rivals, index = r.games.length;
    return {kind,key,name:'Circuito de Rivales',stage:'Partido ' + (index + 1) + ' de 5',home:index % 2 === 0,
      opponent:{name:RIVALS[(index + r.block - 1) % RIVALS.length],rating:87 - 4 * r.tier + index}};
  }
  if (kind === 'custom') return customFixture(s,key);
  if (kind === 'scenario') {
    const trial = SCENARIOS.find(mode => mode.id === key);
    if (trial) return {...trial,kind,key,home:true,opponent:{name:trial.opponent,rating:trial.rating}};
  }
  if (kind === 'friendly' && key === 'training') {
    return {kind,key,name:'Amistoso',stage:'Campo de entrenamiento',home:true,opponent:{name:'Academia Boreal',rating:Math.max(55,80 - s.division * 3)}};
  }
  if((kind==='draft'&&key==='tournament')||(kind==='survival'&&key==='series'))return Contests.fixture(s,kind);
  return null;
}
function matchId(s,kind,key) { return ['dream',s.season,s.clubProgress.sequence,kind,key].join('-'); }
export function beginExtra(s, kind, key) {
  const fixture = matchFixture(s,kind,key);
  if (!fixture) throw Error('El encuentro todavía no está disponible.');
  if(s.clubProgress.pending&&(s.clubProgress.pending.kind!==kind||s.clubProgress.pending.key!==key))throw Error('Termina o abandona el encuentro independiente pendiente primero.');
  const pending = {kind,key,id:matchId(s,kind,key)};
  s.clubProgress.pending = pending;
  return pending;
}
export function recordActivity(s,record,league=false) {
  if (record.mode === 'abandoned') return;
  const p = s.clubProgress, win = record.ourGoals > record.theirGoals;
  bump(s,'matches');
  if (win) bump(s,'wins');
  if(record.theirGoals===0)bump(s,'cleanSheets');
  if(league){
    bump(s,'leagueMatches');
    if(win)bump(s,'leagueWins');
    if(win&&record.home===false)bump(s,'awayWins');
  }
  bump(s,'goals',record.ourGoals);
  p.xp += 55 + (win ? 25 : 0) + Math.min(20,record.ourGoals * 5);
  const lineup = new Set(record.participants ?? s.lineup);
  for (const id of s.roster) p.condition[id] = Math.max(38,Math.min(100,condition(s,id) + (lineup.has(id) ? -9 : 12)));
  keepLockedOffer(s);
}
function settleCup(s, key, result) {
  const p = s.clubProgress, cup = CUPS[key];
  if (p.cupSeason !== s.season) {
    p.cupSeason = s.season;
    p.cups = Object.fromEntries(Object.keys(CUPS).map(id=>[id,[]]));
  }
  const rounds = p.cups[key], random = Career.seeded(s.seed + p.sequence * 775 + s.season * 33);
  let teams = remainingTeams(s,key,rounds);
  do {
    const round = [];
    for (let i = 0; i < teams.length; i += 2) {
      const [home,away] = teams.slice(i,i+2);
      const user = [home.id,away.id].includes('dream');
      const [h,a] = user ? [result.homeGoals,result.awayGoals] : Career.simulateScore(home.rating,away.rating,random);
      const winner = h === a ? (random() < .5 ? home.id : away.id) : h > a ? home.id : away.id;
      round.push({home:home.id,away:away.id,h,a,winner});
    }
    rounds.push(round);
    teams = remainingTeams(s,key,rounds);
  } while (teams.length > 1 && !teams.some(team => team.id === 'dream'));
  if (teams.length === 1 && teams[0].id === 'dream') {
    p.trophies.unshift({id:key,season:s.season});
    p.trophies = p.trophies.slice(0,40);
    p.tokens += 5;
    bump(s,'cups');
    return cup.prize;
  }
  return 0;
}
function settleRivals(s, result) {
  const r = s.clubProgress.rivals;
  r.games.push(result.ourGoals > result.theirGoals ? 'V' : result.ourGoals === result.theirGoals ? 'E' : 'D');
  if (r.games.length < 5) return 0;
  const points = rivalPoints(r), oldTier = r.tier;
  if (points >= 9) r.tier = Math.max(1,r.tier - 1);
  if (points <= 4) r.tier = Math.min(5,r.tier + 1);
  r.last = points + ' puntos · ' + (r.tier < oldTier ? 'Ascenso' : r.tier > oldTier ? 'Descenso' : 'Permanencia');
  r.games = [];
  r.block++;
  return points >= 9 ? 900 : 250;
}
export function finishExtra(s, result, playerPool) {
  const p = s.clubProgress, pending = p.pending;
  if (!pending || pending.id !== result.id) throw Error('Este resultado ya está guardado.');
  const f = matchFixture(s,pending.kind,pending.key);
  if (!f || !validScore(result.homeGoals) || !validScore(result.awayGoals)) throw Error('El resultado no corresponde a un partido activo.');
  const {kind,key} = pending;
  const ourGoals = f.home ? result.homeGoals : result.awayGoals, theirGoals = f.home ? result.awayGoals : result.homeGoals;
  const abandoned = result.mode === 'abandoned';
  const record = {id:pending.id,name:f.name,opponent:f.opponent.name,ourGoals,theirGoals,reward:0,mode:result.mode,
    participants:Career.matchParticipants(s,result)};
  if (!abandoned && (kind === 'cup' || kind === 'rivals')) record.reward = 280 + (ourGoals > theirGoals ? 260 : 0);
  if (kind === 'cup') record.reward += settleCup(s,key,result);
  if (kind === 'rivals') record.reward += settleRivals(s,record) * Number(!abandoned);
  if(kind==='draft'||kind==='survival')record.reward+=Contests.finish(s,kind,record);
  if (!abandoned && kind === 'scenario' && !p.scenarios.includes(key) &&
      (f.goal === 'draw' ? ourGoals >= theirGoals : ourGoals > theirGoals)) {
    p.scenarios.push(key);
    record.reward += f.coins;
    p.tokens += 2;
    p.xp += 50;
  }
  s.coins += record.reward;
  p.pending = null;
  p.sequence++;
  p.results.unshift(record);
  p.results = p.results.slice(0,60);
  if (!abandoned && (kind === 'cup' && key!=='world-cup' || kind === 'rivals' || kind==='survival')) {
    Career.rotateMarket(s,playerPool);
    recordActivity(s,record);
  }
  if(!abandoned&&(kind==='draft'||key==='world-cup'))p.xp+=45+(ourGoals>theirGoals?25:0);
  return record;
}
