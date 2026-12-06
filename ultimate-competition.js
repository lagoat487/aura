(function(root,factory){
  const api=factory(typeof module==='object'&&module.exports?require('./mode-knockout'):root.AuraKnockout);
  if(typeof module==='object'&&module.exports)module.exports=api;else root.AuraUTCompetition=api;
})(globalThis,function(Knockout){
  'use strict';
  const skins={original:'Original',solar:'Solar',ice:'Glaciar',graphite:'Grafito'};
  const periods={week:{name:'Equipo de la semana',matches:3,boost:2},season:{name:'Equipo de la temporada',matches:12,boost:3},year:{name:'Equipo del año',matches:25,boost:4}};
  const FEE=500,prizes=[125,350,700,1100,2100];
  const positions=['POR','LI','DFC','DFC','LD','MC','MCD','MC','EI','DC','ED'];
  const whole=n=>Number.isFinite(n)&&n>0?Math.min(n,100000):0;
  const identity=p=>p.originalId||p.id;
  const hash=text=>[...String(text)].reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619)>>>0,2166136261);
  const date=now=>new Date(now-5*3600000);
  function periodsAt(now){
    const d=date(now),year=d.getUTCFullYear(),month=d.getUTCMonth();
    return {week:Math.floor((now-Date.UTC(2026,10,30,5))/(7*86400000)),season:year*4+Math.floor(month/3),year};
  }
  function clubState(u,now=Date.now()){
    const before=u.competitionEdition??{},keys=periodsAt(now);
    return {
      periods:Object.fromEntries(Object.entries(keys).map(([key,id])=>{
        const raw=before.periods?.[key];
        return [key,{id,cards:raw?.id===id&&raw.cards&&typeof raw.cards==='object'?raw.cards:{},claimed:raw?.id===id&&raw.claimed===true}];
      })),
      careers:before.careers&&typeof before.careers==='object'?before.careers:{},
      skins:before.skins&&typeof before.skins==='object'?before.skins:{},
      archive:Array.isArray(before.archive)?before.archive.slice(0,48):[],
      draft:before.draft??null,draftSequence:Number.isSafeInteger(before.draftSequence)?before.draftSequence:0,
    };
  }
  function updateLine(lines,id,p){
    if(!Object.hasOwn(lines,id)&&Object.keys(lines).length>=450)return null;
    const previous=Object.hasOwn(lines,id)?lines[id]:{};
    const metrics=['goals','assists','shots','passes','completed','tackles','interceptions','saves'];
    const row={played:whole(previous.played)+1,minutes:whole(previous.minutes)+whole(p.minutes),rating:whole(previous.rating)+whole(p.rating)};
    for(const key of metrics)row[key]=whole(previous[key])+whole(p[key]);
    Object.defineProperty(lines,id,{value:row,configurable:true,enumerable:true,writable:true});
    return row;
  }
  function record(u,result,now=Date.now()){
    const data=clubState(u,now),upgraded=[];
    const owned=new Map(u.owned.map(p=>[p.id,p]));
    for(const p of result.players??[]){
      const item=owned.get(p.id);
      if(p.team!==0||!item||p.minutes<8||!Number.isFinite(p.rating))continue;
      for(const period of Object.values(data.periods))updateLine(period.cards,p.id,p);
      const stats=updateLine(data.careers,p.id,p);
      if(!stats||item.overall<1||item.formBoost>=3||item.overall>=97)continue;
      const level=item.formBoost??0,milestone=(level+1)*5;
      if(stats.played>=milestone&&stats.rating/stats.played>=6.55){
        item.formBoost=level+1;
        item.overall++;
        upgraded.push(item.name);
      }
    }
    u.competitionEdition=data;
    return upgraded;
  }
  function stats(u,id,now=Date.now()){
    const data=clubState(u,now);
    return Object.hasOwn(data.careers,id)?data.careers[id]:null;
  }
  function colorCard(u,id,skin){
    if(!Object.hasOwn(skins,skin)||!u.owned.some(item=>identity(item)===id||item.id===id))return false;
    const data=clubState(u);
    if(!Object.hasOwn(data.skins,id)&&Object.keys(data.skins).length>=800)return false;
    Object.defineProperty(data.skins,id,{value:skin,enumerable:true,configurable:true,writable:true});
    u.competitionEdition=data;
    return true;
  }
  function skin(u,card){
    const value=u?.competitionEdition?.skins?.[identity(card)];
    return Object.hasOwn(skins,value)?value:'original';
  }
  function selection(u,period,fit,now=Date.now()){
    const spec=periods[period];
    if(!spec)return [];
    const report=clubState(u,now).periods[period];
    const candidates=u.owned.filter(p=>report.cards[p.id]?.played>=spec.matches&&p.overall>0)
      .map(player=>({player,line:report.cards[player.id]}));
    const picked=new Set(),out=[];
    for(const position of positions){
      const row=candidates.filter(item=>!picked.has(identity(item.player))&&fit(item.player,position)>0)
        .sort((a,b)=>fit(b.player,position)-fit(a.player,position)||b.line.rating/b.line.played-a.line.rating/a.line.played||b.line.goals-a.line.goals)[0];
      if(!row)continue;
      out.push({...row,position});
      picked.add(identity(row.player));
    }
    return out;
  }
  function claim(u,period,fit,now=Date.now()){
    if(!Object.hasOwn(periods,period))return null;
    const data=clubState(u,now),report=data.periods[period],spec=periods[period];
    if(report.claimed||u.owned.length>=8000)return null;
    const chosen=selection(u,period,fit,now);
    if(chosen.length!==11)return null;
    const top=chosen.slice().sort((a,b)=>b.line.rating/b.line.played-a.line.rating/a.line.played||b.line.goals-a.line.goals)[0].player;
    const id='honor:'+period+':'+report.id+':'+hash(identity(top));
    if(u.owned.some(player=>player.id===id))return null;
    const item={...top,id,originalId:identity(top),overall:Math.min(99,top.overall+spec.boost),tradeable:false,
      event:'ut-honor',edition:spec.name};
    delete item.formBoost;
    u.owned.push(item);
    report.claimed=true;
    data.archive.unshift({period,edition:spec.name,id:report.id,at:now,players:chosen.map(({player})=>({name:player.name,pos:player.pos,overall:player.overall}))});
    data.archive=data.archive.slice(0,48);
    u.competitionEdition=data;
    return item;
  }
  function begin(u,now=Date.now()){
    const data=clubState(u,now);
    if(data.draft&&(data.draft.players.length<11||data.draft.tournament?.status==='playing'))throw Error('Ya tienes un Draft activo.');
    if(u.coins<FEE)throw Error('Te faltan monedas para la inscripción.');
    u.coins-=FEE;
    data.draft={players:[],tournament:null,seed:hash(u.name+':'+now+':'+(++data.draftSequence))};
    u.competitionEdition=data;
  }
  function offers(u,pool,fit,now=Date.now()){
    const selected=clubState(u,now).draft;
    if(!selected||selected.players.length>=11)return [];
    const pos=positions[selected.players.length],seen=new Set(selected.players.map(identity));
    const poolUnique=[...new Map(pool.filter(p=>p.real&&p.overall>=67&&fit(p,pos)>0&&!seen.has(identity(p))).map(p=>[identity(p),p])).values()];
    return poolUnique.map(p=>({p,key:hash(selected.seed+'-'+pos+'-'+p.id)})).sort((a,b)=>a.key-b.key).slice(0,4).map(row=>row.p);
  }
  function pickDraft(u,pool,fit,id,now=Date.now()){
    const data=clubState(u,now),player=offers(u,pool,fit,now).find(p=>p.id===id);
    if(!player||!data.draft)throw Error('Esta carta no está en el turno actual.');
    data.draft.players.push({...player});
    if(data.draft.players.length===11)data.draft.tournament=Knockout.createDraft(data.draft.players,data.draft.seed);
    u.competitionEdition=data;
  }
  function settleDraft(u,draftId,round,score,difficulty,now=Date.now()){
    const data=clubState(u,now),draft=data.draft;
    if(!draft||draft.seed!==draftId||draft.tournament?.round!==round)return false;
    const match=Knockout.recordDraft(draft.tournament,score,difficulty);
    if(!match)return false;
    const victories=draft.tournament.results.filter(game=>game.won).length;
    const reward=draft.tournament.status==='playing'?0:prizes[victories];
    u.coins=Math.min(1e12,u.coins+reward);
    if(draft.tournament.status!=='playing'){
      data.archive.unshift({edition:'Draft UT',at:now,players:draft.players.map(player=>({name:player.name,pos:player.pos,overall:player.overall})),
        result:victories===4?'Campeón':victories+' victorias'});
      data.archive=data.archive.slice(0,48);
    }
    u.competitionEdition=data;
    return {match,reward};
  }
  function leaveDraft(u,now=Date.now()){
    const data=clubState(u,now);
    if(!data.draft)return false;
    data.draft=null;
    u.competitionEdition=data;
    return true;
  }
  return {record,stats,selection,claim,clubState,skins,skin,colorCard,periods,positions,FEE,begin,offers,pickDraft,settleDraft,leaveDraft};
});
