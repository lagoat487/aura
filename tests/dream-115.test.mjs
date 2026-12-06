import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import * as Career from '../dream/career.js';
import * as Club from '../dream/club-progress-27.js';
import * as Revolution from '../dream/club-revolution-11.js';
import {FootballSimulation} from '../dream/football.js';
import {makeTeams} from '../dream/leagues.js';

const players=Career.unpack(JSON.parse(readFileSync(new URL('../dream/data/players.json',import.meta.url))));
const byId=new Map(players.map(player=>[player.id,player]));
const newCareer=()=>Career.newCareer(players,2026115);
const badges=new Set(JSON.parse(readFileSync(new URL('../data/club-badges.json',import.meta.url))).records.map(record=>record.path));
function play(s,ourGoals,theirGoals,mode='simulation'){
  const pending=Career.beginMatch(s),[homeGoals,awayGoals]=pending.home?[ourGoals,theirGoals]:[theirGoals,ourGoals];
  return Career.finishMatch(s,{id:pending.id,homeGoals,awayGoals,mode},players,byId);
}

test('DREAM fills its eight divisions with 199 distinct real rivals, with local crests and actual starting players',()=>{
  const s=newCareer(),entries=Career.DIVISIONS.map((_,i)=>Career.divisionTeams(s,i+1));
  assert.deepEqual(entries.map(rows=>rows.length),Array(8).fill(25));
  const rivals=entries.flat().filter(team=>team.id!=='dream');
  assert.equal(new Set(rivals.map(team=>team.clubId)).size,199);
  const elite=new Set(entries[0].map(team=>team.name)),academy=new Set(entries[7].map(team=>team.name));
  for(const name of ['FC Barcelona','Real Madrid','Paris Saint-Germain','Arsenal','Bayern Múnich','Inter de Milán'])assert.ok(elite.has(name),name);
  for(const name of ['Wolverhampton Wanderers','Pisa','Real Oviedo','FC Nantes','FC St. Pauli'])assert.ok(academy.has(name),name);
  for(const team of rivals){
    const profile=Career.clubProfile(team.clubId);
    assert.ok(badges.has(profile.badge),profile.name);
    assert.ok(existsSync(new URL('../'+profile.badge.slice(2),import.meta.url)),profile.badge);
    const roster=Career.opponentPlayers(team.clubId,byId);
    const eleven=roster.slice(0,11);
    assert.ok(roster.length>=14&&roster.every(player=>byId.has(player?.id)),profile.name);
    assert.equal(new Set(roster.map(player=>player.id)).size,roster.length);
    assert.ok(Career.positions(eleven[0]).includes('GK'),profile.name);
    assert.equal(team.rating,Math.round(eleven.reduce((sum,player)=>sum+player.overall,0)/11));
  }
  const strengths=entries.map((teams,i)=>{
    const clubs=teams.filter(t=>t.id!=='dream');
    return clubs.reduce((sum,team)=>sum+Career.leagueStrength(team,i+1),0)/clubs.length;
  });
  assert.ok(strengths.slice(1).every((value,i)=>value<strengths[i]));
});

test('the 4-3-3 rival roster supplies actual player IDs, ratings and positions to the live football engine',()=>{
  const s=newCareer(),club=Career.divisionTeams(s,1).find(team=>team.name==='Real Madrid');
  const lineup=Career.opponentPlayers(club.clubId,byId).slice(0,11);
  const user=s.lineup.map(id=>byId.get(id));
  const sim=new FootballSimulation({roster:user,opponentRoster:lineup,formation:'3-5-2',opponentRating:club.rating});
  assert.deepEqual(sim.players.slice(11).map(row=>row.id),lineup.map(player=>player.id));
  assert.deepEqual(sim.players.slice(11).map(row=>row.overall),lineup.map(player=>player.overall));
  assert.deepEqual(sim.players.slice(11).map(row=>row.role),Career.FORMATIONS['4-3-3']);
  assert.deepEqual(sim.players.slice(0,11).map(row=>row.id),s.lineup);
  assert.ok(sim.players.slice(11).some(row=>row.id==='231747'));
});

test('11.2 saves keep their matchday, pending game, exact scores, coins, squad and market while receiving real rivals',()=>{
  const old=newCareer();
  play(old,2,1);
  Career.beginMatch(old);
  delete old.leagueClubMap;
  const previousNames=makeTeams(old.leagueSystem[old.division-1],old.division,old.clubName);
  for(const [index,team] of old.league.teams.entries()){
    delete team.clubId;
    Object.assign(team,{name:previousNames[index].name,rating:previousNames[index].rating});
  }
  const oldGame=structuredClone(old);
  const migrated=Career.validateSave(oldGame,byId);
  assert.deepEqual(oldGame,old);
  for(const key of ['coins','roster','lineup','market','watchlist','pending','season','history','played'])assert.deepEqual(migrated[key],old[key],key);
  assert.deepEqual(migrated.league.fixtures,old.league.fixtures);
  assert.deepEqual(migrated.league.results,old.league.results);
  assert.equal(Career.fixture(migrated).opponent.id,Career.fixture(old).opponent.id);
  assert.ok(Career.clubProfile(Career.fixture(migrated).opponent.clubId));
  assert.deepEqual(Career.validateSave(migrated,byId),migrated);
});

test('new league simulations reward the strength difference and home advantage while still producing upsets',()=>{
  function run(home,away){
    const random=Career.seeded(2026115);
    const totals={wins:0,draws:0,losses:0,goals:0};
    for(let i=0;i<10000;i++){
      const [h,a]=Career.simulateLeagueScore(home,away,random);
      totals[h>a?'wins':h===a?'draws':'losses']++;
      totals.goals+=h+a;
    }
    return totals;
  }
  const home=run(89,78),away=run(78,89),even=run(80,80);
  assert.ok(home.wins>=7900&&home.wins<=8700);
  assert.ok(away.losses>=7000&&away.losses<home.wins);
  assert.ok(home.losses>150&&home.losses<700);
  assert.ok(even.wins>even.losses&&even.draws>2200);
  assert.ok(even.goals>22000&&even.goals<31000);
});

test('the stadium advances through fifteen additional paid levels and persists its added capacity',()=>{
  const s=newCareer();
  Revolution.restore(s);
  Club.restoreClub(s);
  s.stadium=10;
  s.coins=1_000_000;
  assert.equal(Revolution.capacity(s),50_000);
  for(let level=10;level<25;level++){
    const cost=Career.stadiumCost(level),before=s.coins;
    assert.equal(Career.upgradeStadium(s),cost);
    assert.equal(s.stadium,level+1);
    assert.equal(s.coins,before-cost);
  }
  const before=s.coins;
  assert.equal(Revolution.capacity(s),91_250);
  assert.throws(()=>Career.upgradeStadium(s));
  assert.equal(s.coins,before);
  const saved=Career.validateSave(s,byId);
  assert.equal(saved.stadium,25);
  assert.equal(Club.getTasks(saved,'career').find(task=>task.id==='career-stadium-25').value,25);
  s.stadium=26;
  assert.throws(()=>Career.validateSave(s,byId));
});

test('new missions track competitive results, scouting and stadium progress without allowing duplicate rewards',()=>{
  const s=newCareer();
  Revolution.restore(s);
  Club.restoreClub(s);
  assert.equal(Club.TASKS.length,22);
  Club.recordActivity(s,{...play(s,3,0),home:false},true);
  Club.recordActivity(s,play(s,0,0,'abandoned'),true);
  Club.recordScouting(s);
  const tasks=Object.fromEntries(Club.getTasks(s,'daily').map(task=>[task.id,task]));
  assert.equal(tasks['daily-league-115'].value,1);
  assert.equal(tasks['daily-shutout-115'].value,1);
  assert.equal(tasks['daily-away-115'].value,1);
  assert.equal(tasks['daily-scout-115'].value,1);
  const before=s.coins;
  const award=Club.claimTask(s,'daily-away-115');
  assert.equal(s.coins,before+award.coins);
  assert.throws(()=>Club.claimTask(s,'daily-away-115'));
  const saved=Career.validateSave(s,byId);
  Club.restoreClub(saved);
  assert.equal(Club.getTasks(saved,'daily').find(task=>task.id==='daily-away-115').claimed,true);
  assert.equal(Club.getTasks(saved,'career').find(task=>task.id==='career-league-115').value,1);
});

test('real market windows guarantee stronger cards and retain pinned deals at the displayed price',()=>{
  const s=newCareer();
  Club.restoreClub(s);
  const locked=s.market.at(-1);
  Club.setLockedOffer(s,locked);
  for(let i=0;i<24;i++){
    const before=s.market.slice();
    Career.rotateMarket(s,players);
    assert.equal(s.market.length,8);
    assert.ok(s.market.includes(locked));
    assert.ok(s.market.filter(id=>id!==locked).every(id=>!before.includes(id)));
    const grades=s.market.filter(id=>id!==locked).map(id=>byId.get(id).overall);
    assert.ok(Math.max(...grades)>=87);
    assert.ok(grades.filter(grade=>grade>=82).length>=3);
  }
  for(const id of s.market){
    const player=byId.get(id),old=Math.round((250+(player.overall-45)**2*2.65)/10)*10;
    assert.ok(Career.price(player)>old);
    assert.equal(Career.sellPrice(player),Math.round(old*.55/10)*10);
  }
  const player=byId.get(s.market.find(id=>id!==locked));
  s.coins=Career.price(player);
  assert.equal(Career.buy(s,player),Career.price(player));
  assert.equal(s.coins,0);
});
