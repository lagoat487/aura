import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as Career from '../dream/career.js';
import * as Club from '../dream/club-progress-27.js';
import * as Revolution from '../dream/club-revolution-11.js';
import * as Contests from '../dream/contest-11.js';
import * as SetPieces from '../dream/set-pieces-11.js';
import {FootballSimulation} from '../dream/football.js';
import Weather from '../match-weather-11.js';
import Referee from '../match-referee-11.js';
import Office from '../career-office-11.js';
import Street from '../street-control2.js';
import Commentary from '../match-commentary-11.js';
import Seasons from '../ultimate-season-11.js';

const players=Career.unpack(JSON.parse(readFileSync(new URL('../dream/data/players.json',import.meta.url),'utf8')));
const byId=new Map(players.map(p=>[p.id,p]));
function club(){
  const s=Career.newCareer(players,321);
  Club.restoreClub(s);
  Revolution.restore(s);
  return s;
}
test('weather changes during play, modifies the pitch and never alters an old preference',()=>{
  assert.equal(Weather.at('clear',89,90,3),'clear');
  assert.deepEqual([0,45,75].map(time=>Weather.at('dynamic',time,90,3)),['fog','rain','snow']);
  assert.ok(Weather.conditions.snow.drag>Weather.conditions.clear.drag);
  assert.ok(Weather.conditions.rain.roughness<Weather.conditions.clear.roughness);
  assert.equal(Commentary.phrase('es',{type:'goal',team:1},['Casa','Visita']),'¡Gol de Visita!');
  assert.equal(Commentary.phrase('en',{type:'save'},[]),'A good save by the keeper.');
});
test('DREAM old saves retain their club and earn real attendance revenue and match stats after upgrades',()=>{
  const s=club(),initial=s.coins,x=s.roster.slice();
  assert.equal(Revolution.expand(s,'stands','north'),1200);
  assert.equal(Revolution.capacity(s),6250);
  Revolution.chooseSponsor(s,'harbour');
  assert.throws(()=>Revolution.chooseSponsor(s,'summit'));
  assert.equal(s.coins,initial-1200);
  const first=s.roster[0],second=s.roster[1];
  const pending=Career.beginMatch(s),result={id:pending.id,homeGoals:pending.home?1:0,awayGoals:pending.home?0:1,scorers:[first],assists:[second]};
  const record=Career.finishMatch(s,result,players,byId);
  Revolution.matchday(s,record);
  Revolution.recordPlayers(s,result,record);
  assert.deepEqual(s.roster,x);
  assert.deepEqual(s.revolution.stats[first],{played:1,goals:1,assists:0});
  assert.equal(s.revolution.stats[second].assists,1);
  if(record.home)assert.ok(s.revolution.finance.last>0);
  assert.throws(()=>Career.finishMatch(s,result,players,byId));
  const saved=Career.validateSave(JSON.parse(JSON.stringify(s)),byId);
  assert.equal(saved.revolution.sponsor,'harbour');
});
test('procedural academy prospects can be loaded, trained and promoted by season',()=>{
  const s=club();
  Revolution.expand(s,'facilities','academy');
  const prospect=Revolution.academyProspect(s);
  assert.ok(s.roster.includes(prospect.id));
  assert.ok(prospect.potential>prospect.overall);
  assert.throws(()=>Revolution.academyProspect(s));
  const known=new Map(byId);
  for(const player of Revolution.youthFromSave(s.revolution.youth))known.set(player.id,player);
  assert.ok(Career.validateSave(JSON.parse(JSON.stringify(s)),known).roster.includes(prospect.id));
  const start=prospect.overall;Revolution.developYouth(s);
  assert.ok(prospect.overall>start);
});
test('Dream Draft persists all eleven independent selections and pays after the final',()=>{
  const s=club(),owned=s.roster.slice(),initial=s.coins;
  Contests.startDraft(s);
  for(let slot=0;slot<11;slot++){
    const options=Contests.offers(s,players);
    assert.equal(options.length,3);
    Contests.select(s,players,options[0].id);
  }
  Club.restoreClub(s);
  assert.equal(new Set(s.clubProgress.contests.draft.lineup).size,11);
  for(let n=0;n<4;n++){
    const pending=Club.beginExtra(s,'draft','tournament');
    Club.finishExtra(s,{id:pending.id,homeGoals:1,awayGoals:0,mode:'3d'},players);
  }
  assert.equal(s.clubProgress.contests.draft.champions,1);
  assert.deepEqual(s.roster,owned);
  assert.equal(s.coins,initial-Contests.DRAFT_FEE+1800);
  assert.equal(Contests.fixture(s,'draft'),null);
});
test('World Cup selects a real national lineup and Survival keeps the highest achieved streak',()=>{
  const s=club(),lineup=Contests.nationalLineup(players,'Ecuador');
  assert.equal(lineup.length,11);
  assert.ok(lineup.every(id=>byId.get(id).country==='Ecuador'));
  assert.equal(Club.cupStatus(s,'world-cup').remaining.length,16);
  const before=s.coins;
  Contests.startSurvival(s);
  let pending=Club.beginExtra(s,'survival','series');
  Club.finishExtra(s,{id:pending.id,homeGoals:2,awayGoals:0,mode:'3d'},players);
  pending=Club.beginExtra(s,'survival','series');
  Club.finishExtra(s,{id:pending.id,homeGoals:0,awayGoals:1,mode:'3d'},players);
  assert.ok(s.coins>before);
  assert.equal(s.clubProgress.contests.survival.best,1);
  assert.equal(Contests.fixture(s,'survival'),null);
});
test('weekly Ultimate Team rewards are emitted once and catalogue odds follow the actual pack',()=>{
  const now=Date.parse('2026-11-30T09:00:00Z'),theme=Seasons.current(now),u={coins:0};
  assert.equal(theme.id,'sigma');
  const result={home:2,away:0,players:[{id:'t',team:0,rating:8,goals:2,assists:0}]};
  assert.equal(Seasons.update(u,result,[],theme,now),theme.reward);
  assert.equal(Seasons.update(u,result,[],theme,now),0);
  assert.equal(Seasons.state(u,now).cards.t.goals,4);
  assert.equal(Seasons.claim(u,'day-play',now),325);
  assert.equal(Seasons.claim(u,'day-play',now),0);
  const odds=Seasons.packOdds({championsChance:.1,count:3},[]);
  assert.ok(Math.abs(odds.any-.271)<.000001);
});
test('VAR resolves marginal penalties on the real boundary and the adaptive opponent responds to the score',()=>{
  const call=Referee.decidePenalty(35.94,0,1,'balanced');
  assert.deepEqual(call,{official:true,penalty:false,review:true,overturned:true});
  const sim=new FootballSimulation({difficulty:'adaptive'});
  sim.elapsed=40;sim.score=[2,0];assert.equal(sim.opponentLevel,'hard');
  sim.score=[0,2];assert.equal(sim.opponentLevel,'easy');
});
test('loans expire after four rounds, keep the eleven playable and cannot duplicate a transfer',()=>{
  const s=club(),candidate=byId.get(s.market[0]);
  const fee=Revolution.loanFee(candidate),coins=s.coins;
  Revolution.loan(s,candidate);
  assert.equal(s.coins,coins-fee);
  assert.throws(()=>Revolution.loan(s,candidate));
  const slot=1;s.lineup[slot]=candidate.id;
  for(let n=0;n<3;n++)assert.deepEqual(Revolution.tickLoans(s,byId),[]);
  assert.deepEqual(Revolution.tickLoans(s,byId),[candidate.id]);
  assert.ok(s.lineup.every(id=>s.roster.includes(id)));
  assert.equal(new Set(s.lineup).size,11);
  assert.ok(!s.roster.includes(candidate.id));
});
test('DREAM supports ten on-field players and free kicks genuinely hit or miss through their trajectories',()=>{
  const roster=Array.from({length:5},(_,i)=>({id:'street-'+i,name:'Jugador '+i,overall:76,pos:'MC'}));
  const g=Street.create(roster,roster.map(p=>({...p,id:p.id+'-away'})));
  assert.equal(g.players.length,10);
  assert.equal(g.players.filter(p=>p.team===1).length,5);
  const settings={angle:0,power:100,lift:4,curve:0};
  const blocked=SetPieces.shoot(SetPieces.target(0),settings);
  assert.equal(blocked.hit,false);
  assert.ok(blocked.samples.length>3);
  const placements=[
    {power:25,angle:-3,lift:27,curve:-.3},{power:30,angle:-7,lift:27,curve:1},{power:30,angle:-6,lift:27,curve:0},
    {power:35,angle:-3,lift:27,curve:.6},{power:45,angle:-11,lift:25,curve:1},
  ];
  for(const [attempt,placement] of placements.entries())assert.ok(SetPieces.shoot(SetPieces.target(attempt),placement).hit);
});
test('AURA press decisions alter the squad and the director issues only one season bonus',()=>{
  const player={id:'p1',name:'Titular',morale:70,fitness:80};
  const s={club:'a',rosters:{a:[player]},round:0,season:2026,wins:0,budget:1000};
  const options={rounds:10,rating:80,starters:['p1']};
  assert.ok(Office.press(s,options,'rest'));
  assert.equal(player.fitness,83);
  assert.equal(Office.press(s,options,'rest'),null);
  s.wins=Office.office(s,options).target;
  Office.after(s,options);
  const balance=s.budget;Office.after(s,options);
  assert.equal(s.budget,balance);
});
