(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;else root.AuraCareerUniverse=api;
})(globalThis,function(){
  'use strict';
  const GOLD='aura-oro',SILVER='aura-plata';
  const isPyramid=id=>id===GOLD||id===SILVER;
  const nations=[
    ['ecuador','Ecuador',78],['argentina','Argentina',88],['brazil','Brasil',87],['uruguay','Uruguay',84],
    ['colombia','Colombia',82],['mexico','México',79],['spain','España',88],['france','Francia',89],
    ['england','Inglaterra',87],['netherlands','Países Bajos',85],['portugal','Portugal',87],['germany','Alemania',85],
    ['italy','Italia',83],['japan','Japón',78],['senegal','Senegal',78],['morocco','Marruecos',80],
  ].map(([id,name,rating])=>({id:'nation:'+id,name,rating,city:'Selección'}));
  const nameParts=[['Santiago','Inés','Daniel','Beatriz','Renato','Valeria','Lucía','Alberto'],['Quirós','Boreal','Miño','Cabrera','Solís','Serra','Vidal','Paz']];
  const roles=['Rotación','Proyecto joven','Figura'];
  const strategy=['Cantera','Ventas','Inversión'];
  const hash=text=>Array.from(String(text)).reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,23);
  const cash=n=>Math.max(0,Math.round(n));
  const data=s=>s.universe??={finance:{income:0,expenses:0},teams:{},requests:[],changes:[],offers:[],national:null,records:[],milestones:[]};

  function agent(player){
    const h=hash(player.id),name=nameParts[0][h%nameParts[0].length]+' '+nameParts[1][(h>>>4)%nameParts[1].length];
    return {name,priority:roles[(h>>>7)%roles.length]};
  }
  function joinPyramid(s,competitions){
    const d=data(s);
    if(d.pyramid)return d.pyramid;
    const included=s.competition.clubIds;
    const otherId=s.competition.id===GOLD?SILVER:GOLD;
    const other=competitions.getDefinition(otherId).clubIds;
    return d.pyramid={
      [s.competition.id]:included.slice(),
      [otherId]:other.slice(),
    };
  }
  function nextDivision(s,competitions,rating,simulate){
    if(!isPyramid(s.competition?.id))return null;
    const groups=joinPyramid(s,competitions),id=s.competition.id,otherId=id===GOLD?SILVER:GOLD;
    const def=competitions.getDefinition(otherId);
    const secondary=competitions.createSeason({...def,clubIds:groups[otherId]},s.season);
    for(let i=0;i<secondary.fixtures.length;i++){
      competitions.simulateNextRound(secondary,(home,away)=>simulate(rating(home),rating(away)));
    }
    const mine=competitions.standings(s.competition),other=competitions.standings(secondary);
    const movedDown=(id===GOLD?mine:other).slice(-2).map(row=>row.id);
    const movedUp=(id===SILVER?mine:other).slice(0,2).map(row=>row.id);
    for(const [group,out,incoming] of [[GOLD,movedDown,movedUp],[SILVER,movedUp,movedDown]]){
      groups[group]=groups[group].filter(id=>!out.includes(id)).concat(incoming);
    }
    const target=groups[GOLD].includes(s.club)?GOLD:SILVER;
    data(s).pyramidMove=target===id?'Permanencia':target===GOLD?'Ascenso':'Descenso';
    return {...competitions.getDefinition(target),clubIds:groups[target].slice()};
  }
  function clubTeam(s,id,lookup){
    const d=data(s);
    if(!Object.hasOwn(d.teams,id)){
      const info=lookup(id),stamp=hash(id);
      const staff=agent({id:'coach:'+id});
      Object.defineProperty(d.teams,id,{value:{
        id,coach:staff.name,style:strategy[stamp%3],budget:cash((info.budget??15000000)*.75),
        arrived:s.season,previous:info.rating??70,rough:0,
      },enumerable:true,configurable:true,writable:true});
    }
    return d.teams[id];
  }
  function rivalsMove(s,lookup){
    const d=data(s),list=s.competition?.clubIds??[];
    if(s.round<3||s.round%6!==0||list.length<4)return [];
    const ids=list.filter(id=>id!==s.club&&Array.isArray(s.rosters[id]));
    if(ids.length<2)return [];
    const buyerId=ids[hash(s.round+':'+s.season+':'+s.club)%ids.length],buyer=clubTeam(s,buyerId,lookup);
    const buyers=s.rosters[buyerId];
    if(buyers.length>=27)return [];
    const positions=['POR','DFC','MC','DC','LD','LI','ED','EI'];
    const need=positions.slice().sort((a,b)=>buyers.filter(p=>p.pos===a).length-buyers.filter(p=>p.pos===b).length)[0];
    const listPlayers=ids.filter(id=>id!==buyerId&&s.rosters[id].length>17).flatMap(id=>s.rosters[id].filter(p=>
      p.pos===need&&p.pos!=='POR'&&p.age>=18&&(buyer.style==='Cantera'?p.age<=23:buyer.style==='Ventas'?p.age>=26:true)&&p.value>0&&p.value<=buyer.budget*.47).map(p=>({from:id,p})));
    const candidate=listPlayers.sort((a,b)=>buyer.style==='Cantera'?b.p.potential-a.p.potential:a.p.value-b.p.value)[0];
    if(!candidate)return [];
    const {from,p}=candidate,origin=clubTeam(s,from,lookup);
    const fee=cash(p.value*(buyer.style==='Inversión'?1.08:.94));
    if(fee>buyer.budget||s.rosters[buyerId].some(item=>item.id===p.id))return [];
    s.rosters[from]=s.rosters[from].filter(item=>item.id!==p.id);
    buyers.push({...p,club:buyerId});
    buyer.budget-=fee;origin.budget+=fee;
    const transfer={player:p.name,from:lookup(from).name,to:lookup(buyerId).name,fee,season:s.season};
    d.changes.unshift(transfer);d.changes=d.changes.slice(0,60);
    return [transfer.player+' pasa de '+transfer.from+' a '+transfer.to+'.'];
  }
  function afterMatch(s,record,lookup,wages){
    const d=data(s),wins=record.g1>record.g2,goalBonus=s.rosters[s.club].reduce((n,p)=>n+(p.performanceBonus>0?record.scorers.filter(name=>name===p.name).length*p.performanceBonus:0),0);
    const income=record.home?cash(145000+(lookup(s.club).rating-60)*11200+(wins?50000:0)):56000;
    const expense=Math.min(s.budget+income,cash(wages*.23+goalBonus));
    s.budget+=income-expense;
    d.finance={income:(d.finance.income??0)+income,expenses:(d.finance.expenses??0)+expense,last:income-expense};
    const news=rivalsMove(s,lookup);
    const requests=d.requests;
    for(const p of s.rosters[s.club]){
      if(p.morale>=56||d.requests.some(row=>row.id===p.id)||s.round<5||requests.length>=10)continue;
      if(!['Importante','Crucial','Titular'].includes(p.role))continue;
      requests.push({id:p.id,name:p.name,round:s.round,season:s.season});
      news.push(p.name+' solicita una salida por falta de minutos.');
    }
    if(s.wins>=5&&!d.national&&!d.offers.length&&d.declined!==s.season){
      const order=nations.filter(item=>item.rating<=Math.min(90,lookup(s.club).rating+1));
      const first=order.find(item=>item.id==='nation:ecuador')??order[0];
      const second=order[hash(s.club)%order.length];
      d.offers=[...new Set([first.id,second.id])];
      news.push('Llegaron ofertas de selecciones a la directiva.');
    }
    d.requests=d.requests.filter(row=>s.rosters[s.club].some(p=>p.id===row.id)).slice(0,10);
    return news;
  }
  function answerRequest(s,id,keep){
    const d=data(s),requested=d.requests.find(row=>row.id===id);
    const p=s.rosters[s.club].find(item=>item.id===id);
    if(!requested||!p)return null;
    d.requests=d.requests.filter(row=>row.id!==id);
    if(!keep){p.transferListed=true;return p.name+' queda en la lista de transferibles.';}
    p.morale=Math.min(100,p.morale+7);
    return 'Conversaste con '+p.name+'.';
  }
  function rolloverStaff(s,table,lookup){
    const moves=[],d=data(s),rivals=table.filter(row=>row.id!==s.club),bottom=rivals.slice(-3);
    for(const [i,row] of bottom.entries()){
      const club=clubTeam(s,row.id,lookup);
      const available=rivals.find(item=>!bottom.includes(item)&&item.id!==row.id&&item.w>=row.w+3);
      const alternate=available&&clubTeam(s,available.id,lookup);
      const from=alternate&&i===0?alternate.coach:null;
      const old=club.coach;
      if(from){
        club.coach=from;
        alternate.coach=agent({id:'coach:'+alternate.id+':'+(s.season+1)}).name;
      }else club.coach=agent({id:'coach:'+row.id+':'+(s.season+1)}).name;
      club.arrived=s.season+1;
      moves.push({club:lookup(row.id).name,from:old,to:club.coach,season:s.season+1});
    }
    d.staff=[...moves,...(d.staff??[])].slice(0,50);
    d.records.unshift({season:s.season,rank:table.findIndex(row=>row.id===s.club)+1,champion:s.continentalHistory?.at(-1)?.champion??s.champions?.champion??null});
    d.records=d.records.slice(0,80);
    d.finance={income:0,expenses:0};
    return moves;
  }
  function acceptNational(s,id,Tour){
    const d=data(s),team=nations.find(item=>item.id===id);
    if(!team||d.national||!d.offers.includes(id))return null;
    const cup=Tour.createCup('world',nations,team.id,hash(s.season+'-'+id));
    d.national=cup;d.offers=[];
    return cup;
  }
  function nationalResult(s,score,Tour){
    const d=data(s),cup=d.national,fixture=cup?Tour.cupFixture(cup):null;
    if(!fixture)return null;
    const ours=fixture.home===cup.user;
    Tour.advanceCup(cup,ours?score:{home:score.away,away:score.home});
    if(cup.champion===cup.user&&!d.milestones.includes(cup.user+'-'+s.season)){
      d.milestones.push(cup.user+'-'+s.season);
      d.milestones=d.milestones.slice(-60);
      s.budget+=2600000;
    }
    return cup;
  }
  return {data,agent,GOLD,SILVER,isPyramid,nextDivision,clubTeam,afterMatch,answerRequest,rolloverStaff,nations,acceptNational,nationalResult};
});
