import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as C from '../dream/career.js';
import * as Club from '../dream/club-progress-27.js';
import {legacyCalendar,legacyTeams,makeTeams} from '../dream/leagues.js';
const data=JSON.parse(readFileSync(new URL('../dream/data/players.json',import.meta.url)));
const players=C.unpack(data),byId=new Map(players.map(p=>[p.id,p]));
const career=()=>C.newCareer(players,20261114);
function complete(s,ourGoals=3,theirGoals=0,mode='simulation'){
  const p=C.beginMatch(s);return C.finishMatch(s,{id:p.id,homeGoals:p.home?ourGoals:theirGoals,awayGoals:p.home?theirGoals:ourGoals,mode},players,byId);
}
function legacyCareer(){
  const s=career();
  delete s.leagueSystem;
  delete s.leagueClubMap;
  s.league.teams=makeTeams(legacyTeams(),s.division,s.clubName);
  s.league.fixtures=legacyCalendar();
  return s;
}
test('Catalogue contains 18,405 unique real records and the requested stars',()=>{
  assert.equal(players.length,18405);assert.equal(byId.size,18405);
  for(const id of ['277643','158023','256079','20801'])assert.ok(byId.has(id));
  assert.match(byId.get('277643').name,/Yamal/);assert.match(byId.get('256079').name,/Caicedo/);
  for(const p of players){assert.ok(p.overall>=1&&p.overall<=99);assert.ok(p.name&&p.country&&p.positions);}
});
test('New career has a valid eleven, real substitutes and eight distinct offers',()=>{
  const s=career();assert.equal(s.lineup.length,11);assert.equal(new Set(s.lineup).size,11);assert.ok(s.roster.length>11);
  s.lineup.forEach((id,i)=>assert.equal(C.fits(byId.get(id),C.FORMATIONS[s.formation][i]),3));
  assert.equal(s.market.length,8);assert.equal(new Set(s.market).size,8);assert.deepEqual(C.validateSave(s,byId),s);
});
test('Each division has 25 clubs, with a full home-and-away schedule and two byes per club',()=>{
  const s=career(),league=s.league,pairs=new Set(),gamesPlayed=new Map(league.teams.map(team=>[team.id,0]));
  assert.deepEqual(s.leagueSystem.map(ids=>ids.length),Array(8).fill(25));
  assert.equal(new Set(s.leagueSystem.flat()).size,200);
  assert.equal(league.fixtures.length,50);
  for(const matches of league.fixtures){
    assert.equal(matches.length,12);
    assert.equal(new Set(matches.flat()).size,24);
    for(const [home,away] of matches){
      assert.ok(!pairs.has(home+'>'+away));
      pairs.add(home+'>'+away);
      gamesPlayed.set(home,gamesPlayed.get(home)+1);
      gamesPlayed.set(away,gamesPlayed.get(away)+1);
    }
  }
  assert.equal(pairs.size,600);
  assert.ok([...gamesPlayed.values()].every(total=>total===48));
});
test('Finishing one fixture saves one result, coins, league round and a disjoint market',()=>{
  const s=career(),before=[...s.market],coins=s.coins,p=C.beginMatch(s),id=p.id;
  const result=complete(s);assert.equal(s.played,1);assert.equal(s.league.round,1);assert.equal(s.coins,coins+result.reward);assert.equal(result.ourGoals,3);
  assert.equal(s.market.length,8);assert.ok(s.market.every(id=>!before.includes(id)));assert.equal(C.table(s).find(x=>x.id==='dream').pts,3);
  const snapshot=JSON.stringify(s);assert.throws(()=>C.finishMatch(s,{id,homeGoals:3,awayGoals:0},players,byId));assert.equal(JSON.stringify(s),snapshot);
  assert.deepEqual(C.validateSave(s,byId),s);
});
test('Repeated market windows remain unique and change after every match',()=>{
  const s=career();
  for(let i=0;i<48;i++){
    const old=[...s.market],before=s.coins,result=complete(s);
    assert.equal(new Set(s.market).size,8);
    assert.ok(s.market.every(id=>!old.includes(id)));
    assert.equal(s.coins,before+result.reward,'byes never earn coins');
    assert.equal(s.played,i+1);
    assert.equal(C.matchesPlayed(s),i+1);
  }
  assert.ok(s.league.complete);
  assert.equal(s.league.round,50);
  assert.equal(s.history.length,48);
  assert.deepEqual(C.validateSave(s,byId),s);
});
test('Promotion is based on a completed season and cannot skip divisions',()=>{
  const s=career();assert.throws(()=>C.nextSeason(s));for(let i=0;i<48;i++)complete(s,4,0);
  const oldDivisions=structuredClone(s.leagueSystem),promoted=C.table(s).slice(0,5).map(team=>team.id);
  const previousClubs=structuredClone(s.leagueClubMap);
  assert.equal(C.table(s)[0].id,'dream');assert.equal(C.table(s)[0].pts,144);assert.equal(C.nextSeason(s),'Ascenso');
  assert.equal(s.division,7);assert.equal(s.season,2);assert.equal(s.league.round,0);assert.equal(s.played,48);
  assert.deepEqual(s.leagueSystem.map(ids=>ids.length),Array(8).fill(25));
  assert.deepEqual(s.leagueSystem.flat().sort(),oldDivisions.flat().sort());
  assert.deepEqual(s.leagueClubMap,previousClubs);
  for(const id of promoted)assert.ok(s.leagueSystem[6].includes(id));
  for(let i=0;i<8;i++){
    const after=s.leagueSystem[i],previous=oldDivisions[i];
    assert.equal(after.filter(id=>previous.includes(id)).length,i===0||i===7?20:15);
    if(i>0)assert.equal(after.filter(id=>oldDivisions[i-1].includes(id)).length,5);
    if(i<7)assert.equal(after.filter(id=>oldDivisions[i+1].includes(id)).length,5);
  }
  assert.deepEqual(C.validateSave(s,byId),s);
});
test('Fifth ascends, sixth stays, and the bottom five go down where another division exists',()=>{
  for(const [rank,expected,result] of [[5,6,'Ascenso'],[6,7,'Permanencia'],[20,7,'Permanencia'],[21,8,'Descenso']]){
    const s=career();
    for(let i=0;i<48;i++)complete(s);
    C.nextSeason(s);
    const teams=s.league.teams.filter(team=>team.id!=='dream');
    teams.splice(rank-1,0,s.league.teams.find(team=>team.id==='dream'));
    teams.forEach((team,index)=>team.pts=100-index);
    s.league.complete=true;
    assert.equal(C.nextSeason(s),result);
    assert.equal(s.division,expected);
  }
});
test('In-progress 11.1 saves keep balances, roster, cup bracket, played results and the in-flight rival',()=>{
  const legacy=legacyCareer();
  Club.restoreClub(legacy);
  const cup=Club.beginExtra(legacy,'cup','harbour');
  for(let i=0;i<6;i++)complete(legacy,i,2);
  const bracket=structuredClone(Club.cupStatus(legacy,'harbour'));
  const pending=C.beginMatch(legacy),original=structuredClone(legacy),previousFixture=C.fixture(legacy);
  const migrated=C.validateSave(legacy,byId);
  assert.deepEqual(legacy,original,'migration never mutates the input save');
  assert.equal(migrated.league.teams.length,25);
  for(const key of ['coins','pending','roster','lineup','season','history','played','market','clubProgress']){
    assert.deepEqual(migrated[key],original[key],key);
  }
  assert.deepEqual(migrated.league.results,original.league.results);
  assert.deepEqual(C.fixture(migrated).pair,previousFixture.pair);
  assert.equal(C.fixture(migrated).home,previousFixture.home);
  assert.ok(C.clubProfile(C.fixture(migrated).opponent.clubId));
  assert.deepEqual(Club.cupStatus(migrated,'harbour').remaining.map(team=>team.id),bracket.remaining.map(team=>team.id));
  assert.equal(migrated.clubProgress.pending.id,cup.id);
  assert.equal(complete(migrated).id,pending.id);
  while(!migrated.league.complete)complete(migrated);
  assert.equal(C.matchesPlayed(migrated),48);
  assert.ok(migrated.league.teams.every(team=>team.played===48));
  assert.deepEqual(C.validateSave(migrated,byId),migrated);
});
test('An already completed 11.1 league keeps its final table until the next season',()=>{
  const s=legacyCareer();
  for(let i=0;i<14;i++)complete(s);
  const restored=C.validateSave(s,byId);
  assert.deepEqual(restored.league.results,s.league.results);
  assert.deepEqual(restored.history,s.history);
  assert.deepEqual(C.table(restored).map(team=>team.pts),C.table(s).map(team=>team.pts));
  assert.equal(C.nextSeason(restored),'Ascenso');
  assert.equal(restored.league.teams.length,25);
  assert.equal(restored.played,14);
  assert.deepEqual(restored.history,s.history);
  assert.deepEqual(C.validateSave(restored,byId),restored);
});
test('Transfers debit once, reject duplicates and reject unaffordable signings',()=>{
  const s=career(),coins=s.coins,p=s.market.map(id=>byId.get(id)).find(player=>C.price(player)<=coins);
  C.buy(s,p);assert.equal(s.coins,coins-C.price(p));assert.equal(s.roster.filter(id=>id===p.id).length,1);assert.throws(()=>C.buy(s,p));
  s.coins=0;assert.throws(()=>C.buy(s,byId.get(s.market[1])));assert.equal(s.coins,0);
});
test('Scouting exposes any catalogue player at a separate fee',()=>{
  const s=career(),p=players.find(p=>!s.market.includes(p.id)&&!s.roster.includes(p.id)),coins=s.coins;
  C.scout(s,p);assert.equal(s.coins,coins-200);assert.ok(s.market.includes(p.id));assert.throws(()=>C.scout(s,p));
});
test('Captain is a one-off free signing and formation changes keep eleven unique players',()=>{
  const s=career(),coins=s.coins;C.pickCaptain(s,byId.get('277643'),byId);assert.equal(s.coins,coins);assert.ok(s.lineup.includes('277643'));assert.throws(()=>C.pickCaptain(s,byId.get('158023'),byId));
  for(const f of Object.keys(C.FORMATIONS)){C.setFormation(s,f,byId);assert.equal(s.lineup.length,11);assert.equal(new Set(s.lineup).size,11);assert.ok(s.lineup.every(id=>s.roster.includes(id)));}
});
test('Only substitutes may be released and proceeds match the displayed price',()=>{
  const s=career();assert.throws(()=>C.release(s,byId.get(s.lineup[0])));const p=byId.get(s.roster.find(id=>!s.lineup.includes(id))),coins=s.coins;
  C.release(s,p);assert.equal(s.coins,coins+C.sellPrice(p));assert.ok(!s.roster.includes(p.id));assert.throws(()=>C.release(s,p));
});
test('Abandoned fixtures pay no coins and still advance the market and league',()=>{const s=career(),coins=s.coins;const r=complete(s,0,3,'abandoned');assert.equal(r.reward,0);assert.equal(s.coins,coins);assert.equal(s.played,1);});
test('Imported saves reject duplicate starters, invalid balance, malformed season and settings',()=>{
  for(const mutate of [s=>s.lineup[0]=s.lineup[1],s=>s.coins=-1,s=>s.league.round=99,s=>s.market.push(s.market[0]),s=>s.settings.duration=-2,s=>s.roster.push('unknown'),s=>s.league.teams[0].pts=999]){const s=career();mutate(s);assert.throws(()=>C.validateSave(s,byId));}
});

test('DREAM follows a player across rotations and reloads without spending coins',()=>{
  const s=career(), player=byId.get(s.market.find(id=>!s.roster.includes(id))), coins=s.coins;
  assert.equal(C.toggleWatch(s,player),true);
  C.rotateMarket(s,players);
  const restored=C.validateSave(JSON.parse(JSON.stringify(s)),byId);
  assert.deepEqual(restored.watchlist,[player.id]);
  assert.equal(restored.coins,coins);
  assert.equal(C.toggleWatch(restored,player),false);
  delete restored.watchlist;
  assert.deepEqual(C.validateSave(restored,byId).watchlist,[]);
});
