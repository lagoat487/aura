import test from 'node:test';
import assert from 'node:assert/strict';
import Competition from '../competitions.js';
import Universe from '../career-universe.js';
import CareerSave from '../career-save-102.js';
import UT from '../ultimate-team-99-cleanstart.js';
import Edition from '../ultimate-competition.js';
import Save from '../ultimate-save-99-starter80.js';
import Physics from '../match-physical-play.js';
import Match from '../match-engine-99-specials.js';
import Analyst from '../football-analyst.js';
import * as Dream from '../dream/career.js';
import * as Experience from '../dream/experience.js';
import * as Club from '../dream/club-progress-27.js';
import * as Revolution from '../dream/club-revolution-11.js';

const now=Date.UTC(2026,11,7,18);
const team=Edition.positions.map((pos,index)=>({id:'aura-test-'+index,pos,overall:78,age:24,potential:88,name:'Jugador '+index,real:true,nationality:'Ecuador'}));
const pool=Array.from({length:44},(_,i)=>({...team[i%11],id:'aura-draft-'+i,name:'Futbolista '+i}));
const fit=(p,position)=>p.pos===position?3:0;
const memory=()=>{const map=new Map();return {getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value)};};

test('legacy and imported UT records keep exact balances, existing cards, and backups',()=>{
  const club=UT.create(pool);delete club.resetId;club.coins=72450;
  const saved={version:2,club,matchToken:21,tab:'club'};
  const store=memory();
  assert.equal(Save.save(store,saved),true);
  assert.deepEqual(Save.load(store).snapshot.club,club);
  assert.deepEqual(Save.importData(Save.exportData(saved)).club,club);
  assert.equal(Save.load(store).snapshot.matchToken,21);
});

test('card stats, performance upgrades, and edition trophies survive an Ultimate Team reload',()=>{
  const club=UT.create(pool);
  club.owned=structuredClone(team);
  club.xi=team.map(player=>player.id);
  const report={players:team.map((player,index)=>({id:player.id,team:0,rating:7.6,minutes:90,goals:index===9?2:0,assists:index===8?1:0,shots:2,passes:12,completed:9}))};
  for(let match=0;match<5;match++)Edition.record(club,report,now);
  assert.equal(club.owned[3].overall,79);
  assert.equal(Edition.stats(club,team[9].id,now).goals,10);
  assert.equal(Edition.selection(club,'week',fit,now).length,11);
  assert.ok(Edition.claim(club,'week',fit,now));
  assert.equal(Edition.claim(club,'week',fit,now),null);
  assert.equal(Edition.colorCard(club,team[5].id,'ice'),true);
  const store=memory();
  assert.ok(Save.save(store,{version:2,club,tab:'competitive',matchToken:33}));
  const copy=Save.load(store).snapshot;
  assert.equal(copy.tab,'competitive');
  assert.equal(Edition.skin(copy.club,team[5]),'ice');
  assert.equal(Edition.clubState(copy.club,now).archive.length,1);
  assert.equal(Edition.clubState(copy.club,now+7*86400000).periods.week.claimed,false);
});

test('UT Draft spends exactly one entry and stores the final prize once',()=>{
  const club=UT.create(pool);club.coins=8000;
  Edition.begin(club,now);assert.equal(club.coins,7500);
  assert.throws(()=>Edition.begin(club,now),/activo/);
  for(let pick=0;pick<11;pick++)Edition.pickDraft(club,pool,fit,Edition.offers(club,pool,fit,now)[0].id,now);
  const id=Edition.clubState(club,now).draft.seed;
  for(let round=0;round<4;round++)assert.ok(Edition.settleDraft(club,id,round,{home:2,away:1},82,now));
  assert.equal(club.coins,9600);
  assert.equal(Edition.settleDraft(club,id,3,{home:2,away:1},82,now),false);
  assert.equal(Edition.clubState(club,now).archive[0].result,'Campeón');
});

test('AURA divisions swap two clubs each year and 35 full seasons still load',()=>{
  let competition=Competition.createSeason(Competition.getDefinition(Universe.GOLD),2026);
  const club=competition.clubIds[0];
  const state={version:2,season:2026,round:0,club,competition,budget:20_000_000,rosters:{[club]:team},history:[],news:[]};
  const storage=memory();
  for(let year=0;year<35;year++){
    while(Competition.simulateNextRound(competition,(home,away)=>{
      if(home===club)return year%2===0?{home:0,away:4}:{home:4,away:0};
      if(away===club)return year%2===0?{home:4,away:0}:{home:0,away:4};
      return {home:1,away:0};
    })){}
    const definition=Universe.nextDivision(state,Competition,()=>70,()=>({home:1,away:0}));
    assert.equal(definition.id,year%2===0?Universe.SILVER:Universe.GOLD);
    const pyramid=Universe.data(state).pyramid;
    assert.equal(new Set([...pyramid[Universe.GOLD],...pyramid[Universe.SILVER]]).size,24);
    state.season++;
    competition=Competition.createSeason(definition,state.season);
    state.competition=competition;
    const result=CareerSave.save(storage,state,CareerSave.load(storage,game=>Competition.validateSeason(game.competition)).revision);
    assert.equal(result.ok,true);
  }
  const loaded=CareerSave.load(storage,game=>Competition.validateSeason(game.competition));
  assert.equal(loaded.game.season,2061);
  assert.ok(loaded.game.competition.clubIds.includes(club));
});

function dreamFixture(){
  const positions=Dream.FORMATIONS['4-3-3'];
  const players=Array.from({length:80},(_,i)=>({id:String(101+i),name:'Dream '+i,club:'Costas',country:'Ecuador',positions:positions[i%11],overall:i<28?68:i<59?76:86,
    age:i===0?38:22,potential:90,pace:80,shooting:75,passing:76,dribbling:75,physical:77,defending:75,foot:'Right',height:179}));
  const state=Dream.newCareer(players);
  Revolution.restore(state);Club.restoreClub(state);
  return {state,players};
}

test('DREAM persists pitch choices, shortcuts, scouting windows and earned skills',()=>{
  const {state,players}=dreamFixture();
  const experience=state.revolution.experience;
  Experience.appearance(experience,{style:'classic',turf:'pine',lines:'ice',mark:'star',pattern:'hoops',avatar:'sun',shortcut:'online'});
  assert.equal(Experience.quick(experience),'online');
  const id=state.lineup[6],base=players.find(player=>player.id===id);
  state.revolution.stats[id]={played:6,goals:0,assists:1};
  Experience.unlock(state,id,'vision');
  assert.equal(Experience.specialist(state,base).passing,base.passing+5);
  state.coins=1_000_000;
  const {limited,secret,midnight}=Experience.marketOffers(state,players,now);
  assert.ok(limited&&secret&&midnight>now);
  assert.ok(Experience.signOffer(state,players,limited.id,'limited',now).cost>0);
  assert.equal(Experience.marketOffers(state,players,now).limited,null);
  assert.throws(()=>Experience.signOffer(state,players,limited.id,'limited',now),/venció/);
  assert.ok(Experience.marketOffers(state,players,midnight+1).limited);
  Revolution.restore(state);
  assert.equal(state.revolution.experience.venue.style,'classic');
  assert.equal(state.revolution.experience.skills[id],'vision');
});

test('DREAM practice sets match rules and credits tutorial once on real match stats',()=>{
  const {state}=dreamFixture();
  const practice=Experience.customFixture(state,'practice');
  assert.equal(practice.custom.practice,true);
  assert.equal(Experience.customFixture(state,'golden').custom.golden,true);
  assert.deepEqual(Experience.customFixture(state,'counter').scenario.score,[0,1]);
  state.revolution.experience.tutorial=3;
  const starting=state.coins,record={ourGoals:2,theirGoals:1,opponent:'Entreno',mode:'3d',reward:0};
  Experience.matchDone(state,{kind:'custom',key:'practice'},record,{shots:[3,0]});
  assert.equal(state.coins,starting+250);
  assert.equal(state.revolution.experience.tutorial,4);
  Experience.matchDone(state,{kind:'custom',key:'practice'},record,{shots:[1,0]});
  assert.equal(state.coins,starting+250);
});

test('body contact transfers velocity proportionally and reaching a cross can produce a bicycle kick',()=>{
  const a={x:-.29,z:0,vx:5,vz:0,strength:90,index:2},b={x:.29,z:0,vx:-3,vz:0,strength:50,index:3};
  assert.ok(Physics.collide(a,b,.02));
  assert.ok(a.vx<5&&b.vx>-3);
  assert.ok(Math.abs(a.x+.29)<Math.abs(b.x-.29));
  const game=Match.create({home:{players:structuredClone(team)},away:{players:team.map(p=>({...p,id:'rival-'+p.id}))},seed:24});
  game.phase='playing';game.controlled=9;
  const player=game.players[9];
  Object.assign(player,{x:41,z:0,faceX:-1,cooldown:0});
  Object.assign(game.ball,{x:41.3,y:1.77,z:0,owner:null,lastTouch:0,lastKicker:8});
  assert.equal(Match.action(game,'aerial',{style:'power',power:.8}),true);
  assert.equal(player.action,'bicycle');
  assert.equal(game.stats[0].shots,1);
  assert.equal(game.ball.y,1.77);
  assert.equal(Match.setInstruction(game,9,'wide'),false);
  game.paused=true;
  assert.equal(Match.setInstruction(game,9,'wide'),true);
  assert.equal(game.players[9].instruction,'wide');
});

test('transfer advice requires a clear upgrade within budget and match advice sees the current score',()=>{
  const [starter,reserve]=team;
  const possible={...starter,id:'upgrade',overall:82,value:300};
  assert.equal(Analyst.signings({lineup:[starter,reserve],pool:[possible],budget:299,price:p=>p.value}).length,0);
  assert.equal(Analyst.signings({lineup:[starter,reserve],pool:[possible],budget:400,price:p=>p.value})[0].improvement,4);
  assert.equal(Analyst.tactics([0,2],[{shots:1},{shots:7}]).id,'press');
});
