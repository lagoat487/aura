(function(root){
  'use strict';
  const names={balanced:'Equilibrado',possession:'Posesión',press:'Presión alta',counter:'Contraataque'};
  function tactics(score,stats){
    const own=stats?.[0]??{},away=stats?.[1]??{},difference=(score?.[0]??0)-(score?.[1]??0);
    if(difference<0&&own.shots<Math.max(2,away.shots*.7))return {id:'press',reason:'Vas por detrás y generas pocos remates. Presiona la primera salida.'};
    if(difference>0&&away.shots>=own.shots)return {id:'counter',reason:'El rival finaliza mucho. Refuerza la salida y aprovecha el espacio tras recuperar.'};
    if(own.passes>=6&&(own.accuracy??100)<68)return {id:'possession',reason:'La precisión de pase bajó del 68 %. Busca apoyos cercanos.'};
    if(away.possession>57)return {id:'press',reason:'Tu rival tiene más del 57 % de la posesión. Acorta su tiempo de decisión.'};
    return {id:'balanced',reason:'La posesión y los tiros permiten mantener una estructura equilibrada.'};
  }
  function signings({lineup,pool,budget,price,position=player=>player.pos,rating=player=>player.overall}){
    const available=pool.filter(player=>rating(player)>0&&price(player)<=budget);
    const gaps=new Map();
    for(const player of lineup){
      if(!player)continue;
      const role=position(player),level=rating(player);
      gaps.set(role,Math.min(gaps.get(role)??100,level));
    }
    return available.flatMap(player=>{
      const role=position(player),level=gaps.get(role);
      if(!Number.isFinite(level))return [];
      const improvement=rating(player)-level;
      if(improvement<1)return [];
      const cost=price(player),youth=Math.max(0,25-(player.age??28));
      return [{player,improvement,cost,score:improvement*4+youth*.45-cost/Math.max(1,budget)*6}];
    }).sort((a,b)=>b.score-a.score||a.cost-b.cost).slice(0,5);
  }
  const api={names,tactics,signings};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.AuraFootballAnalyst=api;
})(globalThis);
