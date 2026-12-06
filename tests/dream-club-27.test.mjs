import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as Career from '../dream/career.js';
import * as Club from '../dream/club-progress-27.js';
import {FootballSimulation} from '../dream/football.js';

const players=Career.unpack(JSON.parse(readFileSync(new URL('../dream/data/players.json',import.meta.url))));
const byId=new Map(players.map(player=>[player.id,player]));
function career() {
  const s=Career.newCareer(players,410);
  Club.restoreClub(s);
  return s;
}

test('an existing DREAM save loads with its original club and completed league result',()=>{
  const old=Career.newCareer(players,27);
  const pending=Career.beginMatch(old);
  Career.finishMatch(old,{id:pending.id,homeGoals:2,awayGoals:1,mode:'simulation'},players,byId);
  const migrated=Career.validateSave(JSON.parse(JSON.stringify(old)),byId);
  Club.restoreClub(migrated);
  assert.equal(migrated.league.round,1);
  assert.equal(migrated.coins,old.coins);
  assert.deepEqual(migrated.roster,old.roster);
  assert.deepEqual(migrated.lineup,old.lineup);
  assert.equal(migrated.clubProgress.career.stats.matches,1);
});

test('cup rounds advance independently and a completed final is saved exactly once',()=>{
  const s=career();
  for(let i=0;i<3;i++){
    const f=Club.matchFixture(s,'cup','harbour');
    const id=Club.beginExtra(s,'cup','harbour').id;
    const result={id,homeGoals:f.home?2:0,awayGoals:f.home?0:2,mode:'simulation'};
    Club.finishExtra(s,result,players);
    assert.throws(()=>Club.finishExtra(s,result,players));
    assert.equal(s.league.round,0);
  }
  assert.equal(Club.cupStatus(s,'harbour').champion.id,'dream');
  assert.equal(Club.matchFixture(s,'cup','harbour'),null);
  assert.deepEqual(s.clubProgress.trophies,[{id:'harbour',season:1}]);
  const reloaded=Career.validateSave(JSON.parse(JSON.stringify(s)),byId);
  Club.restoreClub(reloaded);
  assert.equal(Club.cupStatus(reloaded,'harbour').champion.id,'dream');
  assert.equal(reloaded.clubProgress.career.stats.cups,1);
});

test('an eliminated club cannot replay a cup round and a new season has a clean bracket',()=>{
  const s=career(),f=Club.matchFixture(s,'cup','harbour');
  const id=Club.beginExtra(s,'cup','harbour').id;
  Club.finishExtra(s,{id,homeGoals:f.home?0:3,awayGoals:f.home?3:0,mode:'simulation'},players);
  assert.equal(Club.matchFixture(s,'cup','harbour'),null);
  assert.notEqual(Club.cupStatus(s,'harbour').champion.id,'dream');
  for(let round=0;round<Career.MATCHES_PER_SEASON;round++){
    const pending=Career.beginMatch(s);
    Career.finishMatch(s,{id:pending.id,homeGoals:0,awayGoals:0,mode:'simulation'},players,byId);
  }
  Career.nextSeason(s);
  Club.restoreClub(s);
  assert.equal(Club.cupStatus(s,'harbour').rounds.length,0);
  assert.ok(Club.matchFixture(s,'cup','harbour'));
  assert.equal(Club.matchFixture(s,'cup','continental'),null);
});

test('agents, locked offers, training and rewards keep balances and unique player ownership',()=>{
  const s=career();
  const watchOffer=s.market[0];
  Club.setLockedOffer(s,watchOffer);
  const newOffers=Club.recruit(s,players,'prime','scout');
  assert.ok(newOffers.length);
  assert.equal(new Set(s.market).size,8);
  assert.ok(s.market.includes(watchOffer));
  const [academy]=Club.recruit(s,players,'academy','agent');
  assert.equal(s.roster.filter(id=>id===academy.id).length,1);
  assert.equal(s.clubProgress.tokens,5);
  const player=byId.get(s.lineup[9]);
  const trained=Club.train(s,player,'technique');
  assert.ok(trained.passing>=player.passing);
  const balance=s.coins;
  const task=Club.claimTask(s,'daily-train');
  assert.equal(s.coins,balance+task.coins);
  assert.throws(()=>Club.claimTask(s,'daily-train'));
  const stats=Club.getTasks(s,'daily');
  assert.equal(stats.find(row=>row.id==='daily-train').claimed,true);
});

test('Rivales promotes a club after a full block and scenarios start at the specified score and minute',()=>{
  const s=career();
  for(let i=0;i<5;i++){
    const f=Club.matchFixture(s,'rivals','ladder');
    const {id}=Club.beginExtra(s,'rivals','ladder');
    Club.finishExtra(s,{id,homeGoals:f.home?1:0,awayGoals:f.home?0:1,mode:'3d'},players);
  }
  assert.equal(s.clubProgress.rivals.tier,4);
  assert.equal(s.clubProgress.rivals.games.length,0);
  assert.equal(s.league.round,0);
  const scenario=Club.matchFixture(s,'scenario','late');
  const sim=new FootballSimulation({formation:'4-1-3-2',roster:s.lineup.map(id=>byId.get(id)),scenario});
  assert.deepEqual(sim.score,[0,1]);
  assert.equal(sim.half,2);
  assert.ok(Math.abs(sim.virtualMinute-64)<.001);
  assert.equal(sim.players.length,22);
});

test('the first completion of a scenario pays once while failed attempts remain playable',()=>{
  const s=career(),plan=()=>Club.beginExtra(s,'scenario','hold');
  const first=Club.finishExtra(s,{id:plan().id,homeGoals:0,awayGoals:2,mode:'3d'},players);
  assert.equal(first.reward,0);
  const win=Club.finishExtra(s,{id:plan().id,homeGoals:1,awayGoals:0,mode:'3d'},players);
  assert.ok(win.reward);
  const replay=Club.finishExtra(s,{id:plan().id,homeGoals:2,awayGoals:1,mode:'3d'},players);
  assert.equal(replay.reward,0);
  assert.equal(s.league.round,0);
});

test('daily challenges roll over at midnight in Ecuador while weekly results carry forward',t=>{
  let now=Date.parse('2026-12-03T04:59:55Z');
  t.mock.method(Date,'now',()=>now);
  const s=career();
  Club.recordActivity(s,{ourGoals:2,theirGoals:1,mode:'3d'});
  assert.equal(Club.getTasks(s,'daily').find(task=>task.id==='daily-game').value,1);
  now=Date.parse('2026-12-03T05:00:00Z');
  assert.equal(Club.getTasks(s,'daily').find(task=>task.id==='daily-game').value,0);
  assert.equal(Club.getTasks(s,'weekly').find(task=>task.id==='week-games').value,1);
});

test('paused substitutions preserve the active slot, participants and match rewards',()=>{
  const s=career(),roster=s.lineup.map(id=>byId.get(id)),sim=new FootballSimulation({roster});
  const bench=players.filter(p=>!s.roster.includes(p.id)&&!Career.positions(p).includes('GK')).slice(0,4);
  s.roster.push(...bench.map(p=>p.id));
  sim.owner=sim.players[9];
  assert.equal(sim.substitute(9,bench[0]),false);
  sim.paused=true;
  assert.equal(sim.substitute(0,bench[0]),false);
  assert.equal(sim.substitute(9,{...bench[0],condition:72}),true);
  assert.equal(sim.owner,sim.players[9]);
  assert.equal(sim.players[9].stamina,.72);
  assert.equal(sim.players[9].role,'ST');
  assert.equal(sim.substitute(8,roster[9]),false);
  assert.equal(sim.substitute(8,bench[1]),true);
  assert.equal(sim.substitute(7,bench[2]),true);
  assert.equal(sim.substitute(6,bench[3]),false);

  const pending=Career.beginMatch(s);
  const result={id:pending.id,homeGoals:pending.home?1:0,awayGoals:pending.home?0:1,mode:'3d',
    scorers:[bench[0].id],participants:sim.participants};
  const record=Career.finishMatch(s,result,players,byId);
  Club.recordActivity(s,record);
  assert.deepEqual(record.scorers,[bench[0].id]);
  assert.equal(Club.condition(s,bench[0].id),91);
  assert.equal(Club.condition(s,bench[3].id),100);
  assert.equal(s.lineup[9],roster[9].id);
  assert.throws(()=>Career.finishMatch(s,result,players,byId));
});

test('DREAM home resumes an independent fixture without opening or settling the league match',async()=>{
  const {clubViews}=await import('../dream/club-views-27.js');
  const s=career();
  const pending=Club.beginExtra(s,'rivals','ladder');
  const snapshot=structuredClone(s);
  const {home}=clubViews({
    state:()=>s,player:id=>byId.get(id),esc:String,fmt:String,icon:()=>'',
    heading:(_,title)=>`<h1>${title}</h1>`,btn:(label,action,_,attrs='')=>
      `<button data-action="${action}" ${attrs}>${label}</button>`,
  });
  const menu=home();
  assert.match(menu,/Retomar encuentro/);
  assert.match(menu,/data-action="extra-pre" data-id="ladder" data-kind="rivals"/);
  assert.match(menu,/data-action="pre-match"/);
  assert.equal(s.clubProgress.pending.id,pending.id);
  assert.deepEqual(s,snapshot);
});
