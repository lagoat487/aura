import {
  DIVISIONS, LEAGUE_SIZE, MOVEMENT_PLACES, MATCHES_PER_SEASON, DREAM, initialDivisions, validDivisions,
  makeTeams, legacyTeams, legacyCalendar, calendar, applyScore, ordered, updateDivisions, clubProfile, opponentPlayers,
  CLUB_ROSTER_SNAPSHOT, seedClubMap, validClubMap, identifyTeam, leagueStrength,
} from './leagues.js?v=11.5';
export { DIVISIONS, LEAGUE_SIZE, MOVEMENT_PLACES, MATCHES_PER_SEASON, clubProfile, opponentPlayers, CLUB_ROSTER_SNAPSHOT, leagueStrength };
export const VERSION = 3;
export const SAVE_KEY = 'aura_dream_career_v03';
export const WATCH_LIMIT = 20;
export const MAX_STADIUM_LEVEL = 25;
export const KEY_OPTIONS={
  pass:['KeyE','KeyJ','KeyX','KeyF'],shoot:['Space','KeyK','KeyC','KeyG'],loft:['KeyL','KeyR','KeyT'],
  tackle:['KeyV','KeyB','KeyH'],change:['KeyQ','KeyZ','KeyU'],
};
export const keyLayout=settings=>Object.fromEntries(Object.entries(KEY_OPTIONS).map(([action,allowed])=>[
  action,allowed.includes(settings?.keys?.[action])?settings.keys[action]:allowed[0],
]));
export const FORMATIONS = {
  '4-3-3': ['GK','LB','CB','CB','RB','CM','CDM','CM','LW','ST','RW'],
  '4-4-2': ['GK','LB','CB','CB','RB','LM','CM','CM','RM','ST','ST'],
  '4-1-3-2': ['GK','LB','CB','CB','RB','CDM','LM','CAM','RM','ST','ST'],
  '4-2-3-1': ['GK','LB','CB','CB','RB','CDM','CDM','LM','CAM','RM','ST'],
  '3-5-2': ['GK','CB','CB','CB','LM','CM','CDM','CM','RM','ST','ST'],
};
export const POSITION_ES = {GK:'POR',RB:'LD',RWB:'CAD',CB:'DFC',LB:'LI',LWB:'CAI',CDM:'MCD',CM:'MC',CAM:'MCO',RM:'MD',LM:'MI',RW:'ED',LW:'EI',ST:'DC',CF:'SD'};
export function seeded(seed) { let t=seed>>>0; return () => {t+=0x6D2B79F5;let x=t;x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);return ((x^x>>>14)>>>0)/4294967296;}; }
export function shuffle(array, random=Math.random) { const a=[...array]; for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a; }
const basePrice=p=>Math.round((250+Math.pow(Math.max(0,p.overall-45),2)*2.65)/10)*10;
export function price(p) {
  const premium=1.16+Math.min(.6,Math.max(0,p.overall-68)*.02);
  return Math.round(basePrice(p)*premium/10)*10;
}
export function sellPrice(p) { return Math.round(basePrice(p)*.55/10)*10; }
export function stadiumCost(level) {
  if(level>=MAX_STADIUM_LEVEL)return null;
  return level<=10?level*2000:20000+(level-10)*1400;
}
export function upgradeStadium(s) {
  const cost=stadiumCost(s.stadium);
  if(cost===null)throw Error('El estadio ya está al máximo.');
  if(s.coins<cost)throw Error('Te faltan monedas para ampliar el estadio.');
  s.coins-=cost;s.stadium++;
  return cost;
}
export function unpack(data) {return data.players.map(row => Object.fromEntries(data.meta.columns.map((c,i)=>[c,row[i]])));}
export const positions=p=>p.positions.split(',');
export function fits(p, role) {
  const a=positions(p); if(a.includes(role))return 3;
  const groups=[['LB','LWB','RB','RWB'],['CB'],['CDM','CM','CAM'],['LM','LW','RW','RM'],['ST','CF']];
  return groups.some(g=>g.includes(role)&&a.some(x=>g.includes(x)))?2:role==='GK'||a.includes('GK')?0:1;
}
export function lineupRating(s, byId) {return Math.round(s.lineup.reduce((n,id)=>n+(byId.get(id)?.overall||0),0)/11);}
export function makeSeason(division, season, clubName, divisions=initialDivisions(division), mapping=seedClubMap(divisions)) {
  const ids=divisions[division-1];
  return {number:season,division,round:0,teams:makeTeams(ids,division,clubName,mapping),fixtures:calendar(ids),results:[],complete:false};
}
export function divisionTeams(s,division) {
  if(division===s.division)return s.league.teams;
  const groups=s.leagueSystem??initialDivisions(s.division);
  const ids=groups[division-1];
  return ids?makeTeams(ids,division,s.clubName,s.leagueClubMap??seedClubMap(groups)):[];
}
export function table(s){return ordered(s.league.teams);}
export function matchesPlayed(s){return s.league.teams.find(team=>team.id===DREAM).played;}
export function seasonMatches(s){return s.league.teams.length===LEAGUE_SIZE?MATCHES_PER_SEASON:(s.league.teams.length-1)*2;}
export function movementPlaces(s){return s.league.teams.length===LEAGUE_SIZE?MOVEMENT_PLACES:2;}
export function fixture(s) {
  if(s.league.complete)return null;
  const pair=s.league.fixtures[s.league.round]?.find(match=>match.includes(DREAM));
  if(!pair)return null;
  const opponent=s.league.teams.find(team=>team.id===pair.find(id=>id!==DREAM));
  return {home:pair[0]===DREAM,opponent,pair};
}
function chooseStarter(players,random){
  const picked=[];
  for(const role of FORMATIONS['4-3-3']){
    const candidates=players.filter(p=>p.overall>=64&&p.overall<=72&&fits(p,role)===3&&!picked.includes(p.id));
    const p=candidates[Math.floor(random()*candidates.length)];if(p)picked.push(p.id);
  }
  for(const role of ['GK','CB','CM','ST']){const p=players.find(p=>p.overall===70&&fits(p,role)===3&&!picked.includes(p.id));if(p)picked.push(p.id);}
  return picked;
}
export function newCareer(players,seed=Date.now()) {
  const roster=chooseStarter(players,seeded(seed));
  const s={version:VERSION,clubName:'AURA DREAM FC',coins:7000,seed,marketRound:0,market:[],watchlist:[],roster,lineup:roster.slice(0,11),formation:'4-3-3',division:8,season:1,played:0,stadium:1,captainPicked:false,history:[],pending:null,settings:{difficulty:'normal',duration:120,camera:'broadcast',quality:'high',stadium:'night',sound:false},createdAt:new Date().toISOString()};
  s.leagueSystem=initialDivisions(s.division);
  s.leagueClubMap=seedClubMap(s.leagueSystem);
  s.league=makeSeason(s.division,s.season,s.clubName,s.leagueSystem,s.leagueClubMap);rotateMarket(s,players);return s;
}
export function rotateMarket(s,players) {
  const old=new Set(s.market),owned=new Set(s.roster),random=seeded(s.seed+s.marketRound*13991+773);
  const locked=s.clubProgress?.lockedOffer;
  const keep=old.has(locked)&&!owned.has(locked)?[locked]:[];
  const available=players.filter(p=>!owned.has(p.id)&&!old.has(p.id));
  const offers=new Set(keep);
  if(s.marketRound===0){
    for(const id of ['277643','158023','256079'])if(available.some(p=>p.id===id))offers.add(id);
  }
  const level=Math.floor((8-s.division)/3);
  const ranges=[[87+level,99],[84+level,91],[82+level,88],[80,86],[78,84],[75,82],[72,79],[69,76]];
  const pick=(low,high)=>{
    const choices=available.filter(p=>p.overall>=low&&p.overall<=high&&!offers.has(p.id));
    const player=choices[Math.floor(random()*choices.length)];
    if(player)offers.add(player.id);
  };
  const firstMarketStars=s.marketRound===0?offers.size-keep.length:0;
  for(const [min,max] of ranges.slice(firstMarketStars))if(offers.size<8)pick(min,max);
  for(const player of available)if(offers.size<8)offers.add(player.id);
  for(const p of players)if(offers.size<8&&!owned.has(p.id))offers.add(p.id);
  s.market=[...offers];
  s.marketRound++;
}
export function buy(s,p) {
  if(!s.market.includes(p.id))throw Error('Este jugador no está en las ofertas actuales. Puedes contactar desde el catálogo.');
  if(s.roster.includes(p.id))throw Error('Este jugador ya está en tu club.');
  if(s.roster.length>=32)throw Error('Tu plantilla está llena (32 jugadores). Libera una plaza primero.');
  const cost=price(p);if(s.coins<cost)throw Error('No tienes suficientes monedas.');
  s.coins-=cost;s.roster.push(p.id);
  if(s.watchlist)s.watchlist=s.watchlist.filter(id=>id!==p.id);
  return cost;
}
export function toggleWatch(s,p){
  if(!p||s.roster.includes(p.id))throw Error('Elige un jugador disponible para seguir.');
  const list=s.watchlist??=[];
  const index=list.indexOf(p.id);
  if(index>=0){list.splice(index,1);return false;}
  if(list.length>=WATCH_LIMIT)throw Error('Puedes seguir hasta '+WATCH_LIMIT+' jugadores.');
  list.push(p.id);return true;
}
export function scout(s,p) {
  if(s.roster.includes(p.id))throw Error('Este jugador ya está en tu club.');
  if(s.market.includes(p.id))throw Error('Ya está disponible en Fichajes.');
  if(s.coins<200)throw Error('Contactar cuesta 200 monedas.');
  const slot=s.market.findLastIndex(id=>id!==s.clubProgress?.lockedOffer);
  s.coins-=200;s.market[slot]=p.id;
}
export function release(s,p){
  if(!s.roster.includes(p.id))throw Error('Este jugador no pertenece a tu club.');
  if(s.lineup.includes(p.id))throw Error('Sustitúyelo en el once antes de venderlo.');
  if(s.roster.length<=11)throw Error('Necesitas al menos 11 jugadores.');
  s.roster=s.roster.filter(id=>id!==p.id);const value=sellPrice(p);s.coins+=value;return value;
}
export function setFormation(s,key,byId){
  if(!FORMATIONS[key])throw Error('Formación desconocida.');
  const used=[],available=s.roster.map(id=>byId.get(id)).filter(Boolean);
  for(const role of FORMATIONS[key]){const p=available.filter(p=>!used.includes(p.id)).sort((a,b)=>fits(b,role)-fits(a,role)||b.overall-a.overall)[0];used.push(p.id);}
  s.formation=key;s.lineup=used;
}
export function pickCaptain(s,p,byId){
  if(s.captainPicked)throw Error('Ya elegiste a tu capitán.');
  if(!['277643','158023','256079'].includes(p.id))throw Error('Capitán no disponible.');
  if(!s.roster.includes(p.id))s.roster.push(p.id);s.captainPicked=true;
  const roles=FORMATIONS[s.formation];const slot=roles.map((r,i)=>({i,score:fits(p,r)*100-(byId.get(s.lineup[i])?.overall||0)})).sort((a,b)=>b.score-a.score)[0].i;
  s.lineup[slot]=p.id;
}
function poisson(lambda,rnd){let p=1,k=0,L=Math.exp(-lambda);do{k++;p*=rnd();}while(p>L&&k<9);return k-1;}
export function simulateScore(homeRating,awayRating,rnd=Math.random){return [Math.min(6,poisson(Math.max(.25,1.4+(homeRating-awayRating)*.045),rnd)),Math.min(6,poisson(Math.max(.2,1.1+(awayRating-homeRating)*.045),rnd))];}
export function simulateLeagueScore(home,away,rnd=Math.random) {
  const edge=Math.max(-22,Math.min(22,home-away+1.8));
  const total=2.62+Math.min(.4,Math.abs(edge)*.024);
  const share=1/(1+Math.exp(-edge/7));
  const goals=chance=>Math.min(7,poisson(Math.max(.24,total*chance),rnd));
  return [goals(share),goals(1-share)];
}
export function beginMatch(s){
  if(s.league.complete)throw Error('Inicia la siguiente temporada para jugar.');
  if(s.pending)return s.pending;
  const f=fixture(s);s.pending={id:`${s.season}-${s.league.round}-${s.played}`,season:s.season,round:s.league.round,opponent:f.opponent.id,home:f.home};return s.pending;
}
export function matchParticipants(s,result){
  const substitutes=Array.isArray(result.participants)?result.participants.filter(id=>s.roster.includes(id)&&!s.lineup.includes(id)):[];
  return [...s.lineup,...new Set(substitutes)].slice(0,s.lineup.length+3);
}
function settleMatchday(s, score, random, byClub) {
  const league=s.league;
  const results=league.fixtures[league.round].map(([h,a])=>{
    const home=byClub.get(h),away=byClub.get(a);
    const goals=h===DREAM||a===DREAM?score:simulateLeagueScore(leagueStrength(home,s.division),leagueStrength(away,s.division),random);
    applyScore(home,away,...goals);
    return {h,a,score:goals};
  });
  league.results.push(results);
  league.round++;
  league.complete=league.round===league.fixtures.length;
}
export function finishMatch(s,result,players,byId){
  if(!s.pending||result.id!==s.pending.id)throw Error('Este resultado ya se guardó o no corresponde al partido.');
  const {homeGoals,awayGoals}=result;
  if(!Number.isInteger(homeGoals)||!Number.isInteger(awayGoals)||homeGoals<0||awayGoals<0||homeGoals>50||awayGoals>50)throw Error('Marcador no válido.');
  const p=s.pending,f=fixture(s),ourGoals=p.home?homeGoals:awayGoals,theirGoals=p.home?awayGoals:homeGoals;
  const random=seeded(s.seed+s.played*1009+321);
  const byClub=new Map(s.league.teams.map(team=>[team.id,team]));
  const round=s.league.round+1;
  settleMatchday(s,[homeGoals,awayGoals],random,byClub);
  while(!s.league.complete&&!fixture(s))settleMatchday(s,null,random,byClub);
  const win=ourGoals>theirGoals,draw=ourGoals===theirGoals;
  const reward=result.mode==='abandoned'?0:350+(win?500:draw?200:0)+Math.min(ourGoals,10)*45+s.stadium*50;
  s.coins+=reward;s.played++;
  const participants=matchParticipants(s,result);
  const record={id:p.id,season:s.season,round,opponent:f.opponent.name,home:p.home,homeGoals,awayGoals,ourGoals,theirGoals,reward,mode:result.mode||'3d',shots:result.shots||[0,0],
    participants,scorers:Array.isArray(result.scorers)?result.scorers.filter(id=>participants.includes(id)).slice(0,ourGoals):[]};
  s.history.unshift(record);s.history=s.history.slice(0,100);s.pending=null;
  rotateMarket(s,players);return record;
}
export function nextSeason(s){
  if(!s.league.complete)throw Error('La temporada todavía no ha terminado.');
  const rank=table(s).findIndex(team=>team.id===DREAM)+1;
  const oldDivision=s.division;
  if(s.leagueSystem){
    s.leagueClubMap??=seedClubMap(s.leagueSystem);
    s.leagueSystem=updateDivisions(s,simulateLeagueScore,seeded);
    s.division=s.leagueSystem.findIndex(ids=>ids.includes(DREAM))+1;
  }else{
    const places=movementPlaces(s);
    if(rank<=places&&s.division>1)s.division--;
    else if(rank>s.league.teams.length-places&&s.division<DIVISIONS.length)s.division++;
    s.leagueSystem=initialDivisions(s.division);
    s.leagueClubMap=seedClubMap(s.leagueSystem);
  }
  let movement='Permanencia';
  if(s.division<oldDivision){movement='Ascenso';s.coins+=2000;}
  else if(s.division>oldDivision)movement='Descenso';
  else if(rank===1&&s.division===1){movement='Campeón de Élite';s.coins+=5000;}
  s.season++;
  s.league=makeSeason(s.division,s.season,s.clubName,s.leagueSystem,s.leagueClubMap);
  return movement;
}

const tableFields=['played','w','d','l','gf','ga','pts'];
const validGoals=value=>Number.isInteger(value)&&value>=0&&value<=50;

function validLeague(s){
  const league=s.league;
  if(!league||league.division!==s.division||league.number!==s.season)return false;
  const legacy=s.leagueSystem===undefined;
  const legacyRounds=league.legacyRounds??0;
  if(!Number.isInteger(legacyRounds)||legacyRounds<0||legacyRounds>14||(legacy&&legacyRounds))return false;
  if(!legacy&&!validDivisions(s.leagueSystem,s.division))return false;
  if(s.leagueClubMap!==undefined&&(legacy||!validClubMap(s.leagueClubMap,s.leagueSystem)))return false;
  const ids=legacy?legacyTeams():s.leagueSystem[s.division-1];
  if(legacyRounds&&legacyTeams().some((id,index)=>ids[index]!==id))return false;
  const expected=legacy?legacyCalendar():calendar(ids,legacyRounds);
  if(JSON.stringify(league.fixtures)!==JSON.stringify(expected)||
    !Number.isInteger(league.round)||league.round<0||league.round>expected.length||
    league.complete!==(league.round===expected.length)||
    !Array.isArray(league.results)||league.results.length!==league.round||
    !Array.isArray(league.teams)||league.teams.length!==ids.length||
    new Set(league.teams.map(team=>team?.id)).size!==ids.length)return false;
  const stats=new Map(makeTeams(ids,s.division,s.clubName).map(team=>[team.id,team]));
  for(const [index,round] of league.results.entries()){
    const games=expected[index];
    if(!Array.isArray(round)||round.length!==games.length)return false;
    for(const [game,result] of round.entries()){
      const [home,away]=games[game];
      if(result?.h!==home||result?.a!==away||!Array.isArray(result.score)||result.score.length!==2||!result.score.every(validGoals))return false;
      applyScore(stats.get(home),stats.get(away),...result.score);
    }
  }
  const current=expected[league.round]?.find(pair=>pair.includes(DREAM));
  if(!league.complete&&!current)return false;
  if(s.pending&&(!current||s.pending.season!==s.season||s.pending.round!==league.round||
    typeof s.pending.id!=='string'||s.pending.opponent!==current.find(id=>id!==DREAM)||s.pending.home!==(current[0]===DREAM)))return false;
  return league.teams.every(team=>{
    const row=stats.get(team?.id);
    return row&&typeof team.name==='string'&&team.name.length<=40&&Number.isFinite(team.rating)&&
      tableFields.every(field=>team[field]===row[field]);
  });
}

function expandSavedLeague(s){
  if(s.leagueSystem||s.league.complete)return;
  const league=s.league;
  // Reserve even the next unplayed game so a pending match stays intact.
  const legacyRounds=league.round+1;
  s.leagueSystem=initialDivisions(s.division);
  const ids=s.leagueSystem[s.division-1];
  const existing=new Map(league.teams.map(team=>[team.id,team]));
  league.teams=makeTeams(ids,s.division,s.clubName).map(team=>existing.get(team.id)??team);
  league.fixtures=calendar(ids,legacyRounds);
  league.legacyRounds=legacyRounds;
}

function restoreClubIdentities(s){
  const groups=s.leagueSystem??initialDivisions(s.division);
  const mapping=s.leagueClubMap??seedClubMap(groups);
  if(s.leagueSystem)s.leagueClubMap=mapping;
  for(const team of s.league.teams)identifyTeam(team,mapping[team.id]);
}

export function validateSave(value,byId){
  const fail=()=>{throw Error('Esta copia no es una partida válida de AURA DREAM v0.3.');};
  if(!value||value.version!==VERSION||!Array.isArray(value.roster)||value.roster.length<11||value.roster.length>32)fail();
  if(value.roster.some(id=>!byId.has(id))||new Set(value.roster).size!==value.roster.length)fail();
  if(!Array.isArray(value.lineup)||value.lineup.length!==11||new Set(value.lineup).size!==11||value.lineup.some(id=>!value.roster.includes(id)))fail();
  if(!Number.isFinite(value.coins)||value.coins<0||value.coins>1e12||!Number.isInteger(value.division)||value.division<1||value.division>8||!FORMATIONS[value.formation])fail();
  if(value.adminAdjustmentRevision!==undefined&&(!Number.isSafeInteger(value.adminAdjustmentRevision)||value.adminAdjustmentRevision<0))fail();
  if(!Number.isInteger(value.season)||value.season<1||!Number.isInteger(value.played)||value.played<0||!Number.isInteger(value.seed)||!Number.isInteger(value.marketRound))fail();
  if(!Array.isArray(value.market)||value.market.length!==8||new Set(value.market).size!==8||value.market.some(id=>!byId.has(id)))fail();
  const watched=value.watchlist??[];
  if(!Array.isArray(watched)||watched.length>WATCH_LIMIT||new Set(watched).size!==watched.length||watched.some(id=>!byId.has(id)))fail();
  if(typeof value.clubName!=='string'||value.clubName.length<1||value.clubName.length>28||!Number.isInteger(value.stadium)||value.stadium<1||value.stadium>MAX_STADIUM_LEVEL)fail();
  if(!validLeague(value)||!Array.isArray(value.history)||value.history.length>100)fail();
  if(value.history.some(h=>!h||typeof h.opponent!=='string'||typeof h.id!=='string'||['ourGoals','theirGoals','reward'].some(k=>!Number.isFinite(h[k]))))fail();
  if(!value.settings||!['easy','normal','hard','adaptive'].includes(value.settings.difficulty)||![90,120,180].includes(value.settings.duration)||!['broadcast','wide','stadium','tele','immersive'].includes(value.settings.camera))fail();
  if(value.settings.quality!==undefined&&!['low','medium','high','ultra','fluid'].includes(value.settings.quality))fail();
  if(value.settings.stadium!==undefined&&!['night','sunset','day'].includes(value.settings.stadium))fail();
  if(value.settings.weather!==undefined&&!['clear','rain','fog','snow','dynamic'].includes(value.settings.weather))fail();
  const result=structuredClone(value);result.settings.quality??='high';result.settings.stadium??='night';
  if(value.settings.keys)result.settings.keys=keyLayout(value.settings);
  if(value.settings.touchSize!==undefined&&!['compact','standard','large'].includes(value.settings.touchSize))result.settings.touchSize='standard';
  result.watchlist=watched.filter(id=>!value.roster.includes(id));
  expandSavedLeague(result);
  restoreClubIdentities(result);
  return result;
}
