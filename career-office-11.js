(function(root){
  'use strict';
  const choices={
    trust:{label:'Confío en el once',message:'El once recibió el respaldo del entrenador.',morale:2,fitness:0},
    rotate:{label:'Daremos minutos a las reservas',message:'Las reservas esperan una oportunidad.',morale:4,fitness:0,reserves:true},
    rest:{label:'Cuidaremos la condición física',message:'El equipo ajustó las cargas de entrenamiento.',morale:0,fitness:3},
  };
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const focused=(s,options)=>{
    const list=s.rosters[s.club]??[],used=new Set(options.starters);
    return {used,reserves:list.filter(p=>!used.has(p.id)),starters:list.filter(p=>used.has(p.id))};
  };
  function office(s,options){
    if(s.office11?.season===s.season)return s.office11;
    const target=Math.ceil(options.rounds*(options.rating>=83?.62:options.rating>=76?.47:.33)),bonus=options.rating>=82?2300000:1450000;
    s.office11={season:s.season,target,bonus,claimed:false,pressRound:-1,commitment:null,requests:[]};
    return s.office11;
  }
  function press(s,options,id){
    const entry=office(s,options),choice=choices[id];
    if(!choice||entry.pressRound===s.round||s.round>=options.rounds)return null;
    const squad=focused(s,options);
    for(const p of choice.reserves?squad.reserves:squad.starters){
      p.morale=clamp((p.morale??70)+choice.morale,0,100);
      p.fitness=clamp((p.fitness??100)+choice.fitness,0,100);
    }
    entry.pressRound=s.round;
    entry.commitment=id==='rotate'?squad.reserves.filter(p=>p.overall>=options.rating-4).slice(0,5).map(p=>p.id):null;
    return choice.message;
  }
  function after(s,options,participants){
    const entry=office(s,options),squad=focused(s,options),played=new Set(participants??options.starters);
    const news=[];
    if(entry.commitment?.length&&!entry.commitment.some(id=>played.has(id))){
      for(const p of squad.reserves)if(entry.commitment.includes(p.id))p.morale=clamp((p.morale??70)-5,0,100);
      news.push('Parte del banquillo esperaba minutos tras la rueda de prensa.');
    }
    entry.commitment=null;
    entry.requests=squad.reserves.filter(p=>(p.morale??70)<50&&p.overall>=options.rating-5).slice(0,4).map(p=>({id:p.id,name:p.name}));
    if(s.wins>=entry.target&&!entry.claimed){
      s.budget+=entry.bonus;entry.claimed=true;
      news.push('La directiva pagó el objetivo de victorias de la temporada.');
    }
    return news;
  }
  const api={office,press,after,choices};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.AuraCareerOffice=api;
})(globalThis);
