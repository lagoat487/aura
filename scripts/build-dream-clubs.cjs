"use strict";

const fs=require("node:fs");
const path=require("node:path");
const badges=require("../data/club-badges.json");
const dream=require("../dream/data/players.json");
require("../data/world-rosters");
const world=globalThis.AuraBundledWorld;

const root=path.resolve(__dirname,"..");
const primary=["Premier League","LALIGA EA SPORTS","Serie A Enilive","Bundesliga","Ligue 1 McDonald's"];
const leagues=new Set([...primary,"EFL Championship","LALIGA HYPERMOTION","Serie BKT","Bundesliga 2","Ligue 2 BKT",
  "Liga Portugal","Trendyol Süper Lig","Eredivisie","Scottish Premiership","1A Pro League","Ö. Bundesliga","Hellas Liga",
  "LPF","CONMEBOL Libertadores","CONMEBOL Sudamericana","MLS","ROSHN Saudi League","Česká Liga","Ukrayina Liha"]);
// Bottom and survival contenders in the five leading European leagues in 2025/26.
const academy=[
  "Wolves","Burnley","West Ham","Nott'm Forest",
  "R. Oviedo","Girona FC","RCD Mallorca","Levante UD","CA Osasuna",
  "Pisa","Hellas Verona","Cremonese","Lecce","Genoa",
  "FC St. Pauli","Heidenheim","VfL Wolfsburg","SV Werder Bremen","1. FC Köln",
  "FC Metz","FC Nantes","OGC Nice","AJ Auxerre","Havre AC","Leeds United",
];
const officialNames={
  "Milano FC":"AC Milan","Lombardia FC":"Inter de Milán","Bergamo Calcio":"Atalanta","Latium":"Lazio",
  "Man Utd":"Manchester United","Spurs":"Tottenham Hotspur","Newcastle Utd":"Newcastle United",
  "Brighton":"Brighton & Hove Albion","Nott'm Forest":"Nottingham Forest","West Ham":"West Ham United",
  "Wolves":"Wolverhampton Wanderers","FC Bayern München":"Bayern Múnich","Leverkusen":"Bayer Leverkusen",
  "M'gladbach":"Borussia Mönchengladbach","Frankfurt":"Eintracht Frankfurt","Heidenheim":"FC Heidenheim",
  "R. Oviedo":"Real Oviedo","D. Alavés":"Deportivo Alavés","Celta":"RC Celta",
  "Paris SG":"Paris Saint-Germain","OL":"Olympique de Lyon","OM":"Olympique de Marsella","Havre AC":"Le Havre AC",
  "LOSC Lille":"Lille OSC",
};
const roles=["GK","LB","CB","CB","RB","CM","CDM","CM","LW","ST","RW"];
const related=[
  ["LB","LWB","RB","RWB"],["CM","CDM","CAM"],["LM","RM","LW","RW"],["ST","CF"],
];
const slug=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const clean=s=>s.replace(/[<>&"'\u0000-\u001f]/g,"");
const base=new Map(dream.players.map(row=>[row[0],row]));
const crest=new Map(badges.records.map(badge=>[badge.id,badge]));
const pools=new Map();
for(const [id,,,,grade,position,club,league,gender] of world.rows){
  if(gender!=="Men's Football"||!leagues.has(league)||!base.has(id))continue;
  const key="world-men-"+slug(clean(league))+"-"+slug(clean(club));
  if(!crest.has(key))continue;
  if(!pools.has(key))pools.set(key,{key,club,league,players:new Map()});
  const player=base.get(id);
  pools.get(key).players.set(id,{id,overall:Number(grade),position,positions:player[5].split(",")});
}

function fit(player,role){
  if((role==="GK")!==(player.position==="GK"))return -1;
  if(player.position===role)return 3;
  if(player.positions.includes(role))return 2;
  return related.some(group=>group.includes(role)&&group.includes(player.position))?1:0;
}
function compare(a,b){return b.overall-a.overall||a.id.localeCompare(b.id);}
function chooseTeam(team){
  const available=[...team.players.values()].sort(compare);
  const lineup=[];
  for(const role of roles){
    const choices=available.filter(player=>fit(player,role)>=0);
    const player=choices.sort((a,b)=>fit(b,role)-fit(a,role)||compare(a,b))[0];
    if(!player)return null;
    available.splice(available.indexOf(player),1);
    lineup.push(player);
  }
  const keeper=available.find(player=>player.position==="GK"),reserves=available.filter(player=>player.position!=="GK");
  const bench=keeper?[keeper,...reserves.slice(0,6)]:reserves.slice(0,7);
  const rating=Math.round(lineup.reduce((total,player)=>total+player.overall,0)/lineup.length);
  const badge=crest.get(team.key);
  if(!fs.existsSync(path.resolve(root,badge.path)))throw Error("Falta el escudo de "+team.club);
  return {id:team.key,name:officialNames[team.club]??team.club,sourceName:team.club,league:team.league,
    badge:path.basename(badge.path),rating,players:[...lineup,...bench].map(player=>[player.id,player.overall])};
}
const candidates=[...pools.values()].filter(team=>team.players.size>=14).map(chooseTeam).filter(Boolean)
  .sort((a,b)=>b.rating-a.rating||a.name.localeCompare(b.name,"es"));
const lower=academy.map(name=>{
  const club=candidates.find(team=>team.sourceName===name);
  if(!club)throw Error("Falta el club de Academia "+name);
  return club;
});
const seen=new Set(lower.map(club=>club.badge));
const central=candidates.filter(club=>{
  if(!primary.includes(club.league)||seen.has(club.badge))return false;
  seen.add(club.badge);return true;
});
for(const club of candidates){
  if(central.length===175)break;
  if(!seen.has(club.badge)){seen.add(club.badge);central.push(club);}
}
if(central.length!==175||seen.size!==200)throw Error("No hay 200 clubes únicos con plantilla y escudo.");
central.sort((a,b)=>b.rating-a.rating||a.name.localeCompare(b.name,"es"));
const groups=Array.from({length:7},(_,index)=>central.slice(index*25,(index+1)*25)).concat([lower]);
const lines=groups.map(group=>"  [\n"+group.map(({id,name,league,badge,rating,players})=>
  "    "+JSON.stringify([id,name,league,badge,rating,players])+",").join("\n")+"\n  ],").join("\n");
fs.writeFileSync(path.join(root,"dream","league-catalogue.js"),
  "// Generated by scripts/build-dream-clubs.cjs from the bundled rosters and authenticated crests.\n"+
  "export const CLUB_ROSTER_SNAPSHOT="+JSON.stringify(world.snapshot)+";\n"+
  "export const CLUB_TIERS=[\n"+lines+"\n];\n");
