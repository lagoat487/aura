import * as Experience from './experience.js?v=11.5';
import {FORMATIONS,seeded,price} from './career.js?v=11.5';

export const STANDS={north:'Norte',east:'Este',south:'Sur',west:'Oeste'};
export const FACILITIES={medical:'Centro médico',academy:'Cantera',shop:'Tienda oficial'};
export const CRESTS={shield:'Escudo',round:'Circular',diamond:'Diamante'};
export const SPONSORS={
  harbour:{name:'Puerto Norte',target:0,match:90,win:60},
  summit:{name:'Cumbre Sport',target:1,match:30,win:235},
  coast:{name:'Costa Azul',target:2,match:0,win:360},
};
const firstNames=['Adrián','Damián','Elías','Gael','Ismael','Joaquín','León','Mateo','Nicolás','Renato','Samuel','Tomás'];
const lastNames=['Alvar','Boreal','Carral','Del Mar','Eslava','Ferrer','Landa','Miral','Paredes','Quirós','Solís','Vidal'];
const positions=['GK','LB','CB','RB','CDM','CM','CAM','LW','ST','RW'];
const bounded=(value,low,high)=>Number.isSafeInteger(value)?Math.max(low,Math.min(value,high)):low;
const label=(s,limit,fallback)=>typeof s==='string'&&s.trim()?s.trim().slice(0,limit):fallback;
const color=(value,fallback)=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value:fallback;
const validId=id=>typeof id==='string'&&/^(?:\d{1,12}|cantera-\d{1,10}-\d{1,9})$/.test(id);
const skillKeys=['pace','shooting','passing','dribbling','defending','physical'];
const counts=(raw,keys,max)=>Object.fromEntries(Object.keys(keys).map(id=>[id,bounded(raw?.[id],0,max)]));

export function youthFromSave(raw){
  if(!Array.isArray(raw))return [];
  const found=new Set();
  return raw.slice(0,240).flatMap(p=>{
    if(!p||!/^cantera-\d{1,10}-\d{1,9}$/.test(p.id)||found.has(p.id)||!positions.includes(p.positions)||typeof p.name!=='string')return [];
    found.add(p.id);
    const overall=bounded(p.overall,48,92),potential=bounded(p.potential,overall,94);
    return [{id:p.id,name:label(p.name,36,'Canterano'),fullName:label(p.name,36,'Canterano'),country:'Cantera',club:'AURA DREAM',
      age:bounded(p.age,16,45),positions:p.positions,overall,potential,height:bounded(p.height,155,205),foot:p.foot==='Left'?'Left':'Right',
      ...Object.fromEntries(skillKeys.map(key=>[key,bounded(p[key],30,99)]))}];
  });
}

export function restore(s){
  const source=s.revolution??{},identity=source.identity??{};
  const stats=Object.fromEntries(Object.entries(source.stats??{}).filter(([id])=>validId(id)).slice(0,1500).map(([id,p])=>[
    id,{played:bounded(p?.played,0,100000),goals:bounded(p?.goals,0,100000),assists:bounded(p?.assists,0,100000)},
  ]));
  s.revolution={
    identity:{
      stadium:label(identity.stadium,32,'Dream Arena'),motto:label(identity.motto,38,''),
      shape:Object.hasOwn(CRESTS,identity.shape)?identity.shape:'shield',
      customKit:identity.customKit===true,primary:color(identity.primary,'#1498e5'),secondary:color(identity.secondary,'#112f55'),
      theme:identity.theme==='dark'?'dark':'light',
      board:identity.board==='angled'?'angled':'flat',
    },
    stands:counts(source.stands,STANDS,5),facilities:counts(source.facilities,FACILITIES,5),
    sponsor:Object.hasOwn(SPONSORS,source.sponsor)?source.sponsor:null,
    sponsorSeason:bounded(source.sponsorSeason,0,10000),academySeason:bounded(source.academySeason,0,10000),
    finance:{gate:bounded(source.finance?.gate,0,1e10),commercial:bounded(source.finance?.commercial,0,1e10),last:bounded(source.finance?.last,0,5000),attendance:bounded(source.finance?.attendance,0,200000)},
    stats,
    experience:Experience.restore(source.experience),
    sideGames:{streetGames:bounded(source.sideGames?.streetGames,0,100000),streetWins:bounded(source.sideGames?.streetWins,0,100000),
      penaltyWins:bounded(source.sideGames?.penaltyWins,0,100000),penaltyPaid:bounded(source.sideGames?.penaltyPaid,0,10000),
      shootout:globalThis.AuraPenaltyChallenge?.valid(source.sideGames?.shootout)?source.sideGames.shootout:null,
      freeAttempts:bounded(source.sideGames?.freeAttempts,0,5),freeHits:bounded(source.sideGames?.freeHits,0,5),
      freeBest:bounded(source.sideGames?.freeBest,0,5),freePaid:bounded(source.sideGames?.freePaid,0,10000)},
    youth:youthFromSave(source.youth),
    loans:counts(source.loans,Object.fromEntries(s.roster.map(id=>[id,true])),4),
    transfers:Array.isArray(source.transfers)?source.transfers.filter(t=>t&&validId(t.id)&&typeof t.name==='string'&&['bought','sold','agent','youth','loan','retired','special'].includes(t.kind)&&Number.isSafeInteger(t.coins)&&t.coins>=0&&t.coins<=1e12).slice(0,160).map(t=>({...t,name:t.name.slice(0,100)})):[],
  };
  return s.revolution;
}
export function saveIdentity(s,values){
  const identity=s.revolution.identity;
  identity.stadium=label(values.stadium,32,identity.stadium);
  identity.motto=label(values.motto,38,'');
  if(Object.hasOwn(CRESTS,values.shape))identity.shape=values.shape;
  identity.primary=color(values.primary,identity.primary);
  identity.secondary=color(values.secondary,identity.secondary);
  identity.customKit=values.customKit===true;
  identity.theme=values.theme==='dark'?'dark':'light';
}
export function capacity(s){
  return Math.min(s.stadium,10)*5000+Math.max(0,s.stadium-10)*2750+
    Object.values(s.revolution.stands).reduce((seats,level)=>seats+level*1250,0);
}
export function kit(s,fallback){
  const identity=s.revolution.identity;
  return identity.customKit?[identity.primary,identity.secondary,'#f3f8ff']:fallback;
}
export function expansionCost(level,kind){return (level+1)*(kind==='stands'?1200:850);}
export function expand(s,kind,id){
  if(!['stands','facilities'].includes(kind)||!Object.hasOwn(s.revolution[kind],id))throw Error('Mejora desconocida.');
  const lane=s.revolution[kind],level=lane[id],cost=expansionCost(level,kind);
  if(level>=5||s.coins<cost)throw Error('Mejora no disponible.');
  s.coins-=cost;
  lane[id]++;
  return cost;
}
export function chooseSponsor(s,id){
  const r=s.revolution;
  if(!Object.hasOwn(SPONSORS,id)||r.sponsorSeason===s.season)throw Error('Ya hay un contrato para esta temporada.');
  r.sponsor=id;
  r.sponsorSeason=s.season;
}
export function matchday(s,record){
  if(record.mode==='abandoned'||record.home!==true)return {income:0,attendance:0};
  const r=s.revolution,full=capacity(s),won=record.ourGoals>record.theirGoals;
  const attendance=Math.floor(full*Math.min(.98,.5+(8-s.division)*.038+(won?.09:0)+r.facilities.shop*.019+Math.min(.045,r.experience.international*.00045)));
  const gate=Math.min(650+Math.max(0,s.stadium-10)*55,Math.floor(attendance/42));
  const sponsor=r.sponsorSeason===s.season&&SPONSORS[r.sponsor];
  const commercial=(sponsor?.match??0)+(sponsor&&won&&record.ourGoals>=sponsor.target?sponsor.win:0)+r.facilities.shop*23;
  const income=Math.min(1e12-s.coins,gate+commercial);
  s.coins+=income;
  r.finance.gate+=gate;r.finance.commercial+=commercial;
  r.finance.last=income;r.finance.attendance=attendance;
  record.reward+=income;
  return {income,attendance};
}
export function recordPlayers(s,result,record){
  if(record.mode==='abandoned')return;
  const stats=s.revolution.stats,played=new Set(record.participants??s.lineup);
  for(const [key,list] of [['played',[...played]],['goals',result.scorers??[]],['assists',result.assists??[]]]){
    for(const id of list){
      if(!validId(id)||!played.has(id))continue;
      const item=stats[id]??={played:0,goals:0,assists:0};
      item[key]++;
    }
  }
}
export function recordTransfer(s,p,kind,coins){
  const entries=s.revolution.transfers;
  entries.unshift({id:p.id,name:p.name,kind,coins,season:s.season,round:s.league.round});
  if(entries.length>160)entries.pop();
}
export function negotiate(s,player,offer){
  const asking=price(player);
  const premium=player.overall>84?.93:player.overall>77?.87:.80;
  const minimum=Math.ceil(asking*(premium+seeded(s.seed+s.marketRound*71+Number(player.id))* .06)/10)*10;
  if(!Number.isSafeInteger(offer)||offer<minimum||offer>asking||offer>s.coins||!s.market.includes(player.id)||s.roster.length>=32||s.roster.includes(player.id))return {ok:false,minimum};
  s.coins-=offer;s.roster.push(player.id);s.watchlist=s.watchlist.filter(id=>id!==player.id);
  recordTransfer(s,player,'bought',offer);
  return {ok:true,minimum};
}
export const loanFee=player=>Math.ceil(price(player)*.24/10)*10;
export function loan(s,player){
  const fee=loanFee(player);
  if(!s.market.includes(player.id)||s.roster.includes(player.id)||s.roster.length>=32||s.coins<fee||
    Object.values(s.revolution.loans).filter(Boolean).length>=3)throw Error('Cesión no disponible. Revisa tu saldo y el límite de tres cedidos.');
  s.coins-=fee;s.roster.push(player.id);s.watchlist=s.watchlist.filter(id=>id!==player.id);
  s.revolution.loans[player.id]=4;
  recordTransfer(s,player,'loan',fee);
}
export function tickLoans(s,byId,endOfSeason=false){
  const loans=s.revolution.loans,expired=[];
  for(const [id,matches] of Object.entries(loans)){
    if(!matches)continue;
    if(endOfSeason||matches===1){expired.push(id);delete loans[id];}
    else loans[id]--;
  }
  if(!expired.length)return [];
  const remaining=s.roster.filter(id=>!expired.includes(id)),taken=new Set([...remaining,...expired]),lineup=s.lineup.slice();
  for(const [slot,id] of s.lineup.entries()){
    if(!expired.includes(id))continue;
    const role=FORMATIONS[s.formation][slot];
    const reserve=remaining.find(id=>!lineup.includes(id)&&(role==='GK')===byId.get(id).positions.includes('GK'));
    const replacement=reserve??[...byId.values()].find(p=>p.overall<=66&&!taken.has(p.id)&&(role==='GK')===p.positions.includes('GK'))?.id;
    if(!replacement)throw Error('No hay sustituto para la cesión que termina.');
    if(!remaining.includes(replacement)){remaining.push(replacement);taken.add(replacement);}
    lineup[slot]=replacement;
  }
  s.roster=remaining;s.lineup=lineup;
  s.watchlist=s.watchlist.filter(id=>!s.roster.includes(id));
  return expired;
}
export function academyProspect(s){
  const r=s.revolution,level=r.facilities.academy,fee=400+level*75;
  if(!level||r.academySeason===s.season||s.coins<fee||s.roster.length>=32||r.youth.length>=240)throw Error('Tu cantera aún no puede incorporar otro juvenil.');
  const random=seeded(s.seed+s.season*6983+level*31),pick=list=>list[Math.floor(random()*list.length)];
  const position=pick(FORMATIONS[s.formation]??positions),rating=52+level*2+Math.floor(random()*8);
  const p=youthFromSave([{
    id:`cantera-${s.seed>>>0}-${s.season}`,name:pick(firstNames)+' '+pick(lastNames),age:16+Math.floor(random()*4),
    positions:positions.includes(position)?position:'CM',overall:rating,potential:Math.min(94,rating+12+level*2+Math.floor(random()*9)),height:166+Math.floor(random()*25),
    foot:random()<.23?'Left':'Right',
    ...Object.fromEntries(skillKeys.map(key=>[key,rating+Math.floor(random()*17)-8])),
  }])[0];
  s.coins-=fee;r.academySeason=s.season;
  r.youth.push(p);s.roster.push(p.id);
  recordTransfer(s,p,'youth',fee);
  return p;
}
export function developYouth(s){
  for(const p of s.revolution.youth){
    if(!s.roster.includes(p.id))continue;
    p.age++;
    if(p.age>25||p.overall>=p.potential)continue;
    p.overall=Math.min(p.potential,p.overall+1+Math.floor(s.revolution.facilities.academy/2));
    for(const key of skillKeys)p[key]=Math.min(99,p[key]+1);
  }
}

export function retire(s,player){
  const {id}=player;
  const r=s.revolution,experience=r.experience;
  const age=player.age+(id.startsWith('cantera-')?0:s.season-1);
  if(age<38||!s.roster.includes(id)||r.loans[id]||experience.retired.length>=120||r.youth.length>=240)throw Error('El futbolista todavía no puede retirarse.');
  const random=seeded(s.seed+s.season*2861+experience.retired.length*3017);
  const pick=list=>list[Math.floor(random()*list.length)];
  const position=String(player.positions??'CM').split(/[,/]/)[0].trim();
  const overall=55+Math.floor(random()*12),level=r.facilities.academy;
  const future=youthFromSave([{
    id:'cantera-'+((s.seed^0x5432ef)>>>0)+'-'+(100000+experience.retired.length),
    name:pick(firstNames)+' '+pick(lastNames),age:17,height:168+Math.floor(random()*22),
    overall,potential:Math.min(92,Math.max(overall+13,player.potential??player.overall)+level),
    positions:positions.includes(position)?position:'CM',foot:player.foot,
    ...Object.fromEntries(skillKeys.map(key=>[key,overall+Math.floor(random()*14)-7])),
  }])[0];
  if(r.youth.some(p=>p.id===future.id))throw Error('La cantera ya tiene ese jugador.');
  r.youth.push(future);
  experience.retired.unshift({id,name:player.name,season:s.season,replacement:future.name});
  s.lineup=s.lineup.map(key=>key===id?future.id:key);
  s.roster=s.roster.map(key=>key===id?future.id:key);
  s.watchlist=s.watchlist.filter(key=>key!==future.id);
  s.clubProgress.bench=s.clubProgress.bench.map(key=>key===id?future.id:key);
  delete s.clubProgress.training[id];
  delete s.clubProgress.condition[id];
  delete experience.skills[id];
  recordTransfer(s,player,'retired',0);
  recordTransfer(s,future,'youth',0);
  return future;
}
