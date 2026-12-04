(function(root){
  'use strict';
  const modes=[
    {id:'sigma',name:'Ultimate Sigma',rival:'madrid',brief:'Gana marcando dos goles.',wins:1,goals:2,reward:1750},
    {id:'argentina',name:'Liga Argentina',rival:'boca-juniors',brief:'Gana con tres argentinos en tu once.',wins:1,nation:'Argentina',nationalityCount:3,reward:1800},
    {id:'flashback',name:'Flashback',rival:'milan',brief:'Gana con tres titulares de 29 años o más.',wins:1,age:29,reward:1700},
    {id:'barcelona',name:'Noche en Barcelona',rival:'barcelona',brief:'Gana completando al menos 15 pases.',wins:1,passes:15,reward:2100},
    {id:'magic',name:'Magia del Fútbol',rival:'betis',brief:'Gana con una asistencia registrada.',wins:1,assists:1,reward:1850},
    {id:'pressure',name:'Área blindada',rival:'atletico',brief:'Gana con la portería a cero.',wins:1,shutout:true,reward:1900},
    {id:'night',name:'Partido de las luces',rival:'psg',brief:'Juega un partido marcando tres goles.',goals:3,reward:1550},
  ];
  const milestones=[
    {id:'day-play',window:'day',stat:'games',goal:1,name:'Primer partido del día',coins:325},
    {id:'day-goals',window:'day',stat:'goals',goal:3,name:'Tres goles en el día',coins:675},
    {id:'week-wins',window:'week',stat:'wins',goal:3,name:'Tres victorias esta semana',coins:1100},
    {id:'week-games',window:'week',stat:'games',goal:6,name:'Seis partidos esta semana',coins:900},
    {id:'pass-300',window:'season',stat:'xp',goal:300,name:'Pase gratuito · nivel 1',coins:700},
    {id:'pass-650',window:'season',stat:'xp',goal:650,name:'Pase gratuito · nivel 2',coins:1300},
    {id:'pass-1200',window:'season',stat:'xp',goal:1200,name:'Pase gratuito · nivel 3',coins:2200},
  ];
  const epoch=Date.parse('2026-11-30T05:00:00Z'),dayMs=86400000,weekMs=7*dayMs;
  const whole=value=>Number.isSafeInteger(value)&&value>=0?Math.min(value,1000000):0;
  const keys=now=>({day:new Date(now-5*3600000).toISOString().slice(0,10),week:Math.floor((now-epoch)/weekMs),season:Math.floor((now-epoch)/(8*weekMs))});
  function period(raw,id){
    const data=raw?.id===id?raw:{};
    return {id,games:whole(data.games),goals:whole(data.goals),wins:whole(data.wins),xp:whole(data.xp),
      claimed:Array.isArray(data.claimed)?[...new Set(data.claimed.filter(value=>typeof value==='string'))].slice(0,20):[]};
  }
  function state(club,now=Date.now()){
    const raw=club.revolutionSeason??{},id=keys(now);
    return {day:period(raw.day,id.day),week:period(raw.week,id.week),season:period(raw.season,id.season),
      cards:raw.week?.id===id.week?raw.cards??{}:{},market:Array.isArray(raw.market)?raw.market.slice(-100):[]};
  }
  function current(now=Date.now()){
    const week=keys(now).week,index=((week%modes.length)+modes.length)%modes.length;
    return {...modes[index],week,endsAt:epoch+(week+1)*weekMs};
  }
  function qualifies(theme,lineup){
    if(theme.nation&&lineup.filter(p=>p.nationality===theme.nation).length<theme.nationalityCount)return false;
    if(theme.age&&lineup.filter(p=>p.age>=theme.age).length<3)return false;
    return true;
  }
  function update(club,result,lineup,theme,now=Date.now()){
    const data=state(club,now),won=result.home>result.away,goals=Math.max(0,result.home);
    for(const period of [data.day,data.week,data.season]){period.games++;period.goals+=goals;period.wins+=Number(won);period.xp+=65+(won?40:0)+Math.min(goals,6)*9;}
    for(const p of Array.isArray(result.players)?result.players:[]){
      if(p.team!==0||!p.id||!Number.isFinite(p.rating))continue;
      if(Object.keys(data.cards).length>=150&&!Object.hasOwn(data.cards,p.id))continue;
      const line=data.cards[p.id]??{played:0,goals:0,assists:0,rating:0};
      data.cards={...data.cards,[p.id]:{played:line.played+1,goals:line.goals+whole(p.goals),assists:line.assists+whole(p.assists),rating:line.rating+p.rating}};
    }
    const valid=theme&&current(now).id===theme.id&&current(now).week===theme.week&&qualifies(theme,lineup);
    const id='event:'+theme?.id;
    const eligible=valid&&!data.week.claimed.includes(id)&&(!theme.wins||won)&&goals>=(theme.goals??0)&&
      (!theme.shutout||result.away===0)&&(!theme.passes||result.stats?.[0]?.completed>=theme.passes)&&
      (!theme.assists||result.players?.some(player=>player.team===0&&player.assists>=theme.assists));
    const bonus=eligible?Math.min(theme.reward,1e12-club.coins):0;
    if(eligible){data.week.claimed.push(id);club.coins+=bonus;}
    club.revolutionSeason=data;
    return bonus;
  }
  function objectives(club,now=Date.now()){
    const data=state(club,now);
    return milestones.map(item=>({...item,progress:data[item.window][item.stat],claimed:data[item.window].claimed.includes(item.id)}));
  }
  function claim(club,id,now=Date.now()){
    const item=objectives(club,now).find(goal=>goal.id===id);
    if(!item||item.progress<item.goal||item.claimed)return 0;
    const data=state(club,now),coins=Math.min(1e12-club.coins,item.coins);
    data[item.window].claimed.push(id);club.coins+=coins;club.revolutionSeason=data;
    return coins;
  }
  function recordMarket(club,player,amount,kind,now=Date.now()){
    const data=state(club,now);
    data.market=[...data.market,{id:player.id,name:player.name,kind,amount,date:new Date(now).toISOString()}].slice(-100);
    club.revolutionSeason=data;
  }
  function packOdds(def,pool){
    if(def.championsChance)return {promotional:true,chance:def.championsChance,any:1-(1-def.championsChance)**def.count};
    const minimum=def.guaranteed??def.min,ranges=[{label:'65–74',low:65,high:74},{label:'75–81',low:75,high:81},{label:'82–86',low:82,high:86},{label:'87+',low:87,high:99}];
    for(const p of pool){
      if(!p.real||p.overall<minimum||p.overall>def.max)continue;
      const range=ranges.find(line=>p.overall>=line.low&&p.overall<=line.high);
      if(range)range.weight=(range.weight??0)+Math.exp(-(p.overall-def.min)*.24);
    }
    const total=ranges.reduce((n,line)=>n+(line.weight??0),0);
    return {guaranteed:minimum,first:ranges.filter(line=>line.weight).map(line=>({label:line.label,chance:line.weight/total}))};
  }
  const api={state,current,qualifies,update,objectives,claim,recordMarket,packOdds};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.AuraUTSeason=api;
})(globalThis);
