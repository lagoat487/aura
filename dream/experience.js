import * as Career from './career.js?v=27-fluido';

export const STYLES={bowl:'Anillo',classic:'Tribunas rectas',terraces:'Terrazas abiertas'};
export const TURFS={emerald:'Esmeralda',coastal:'Costa',pine:'Pino'};
export const LINES={white:'Blanco',cream:'Marfil',ice:'Hielo'};
export const PATTERNS={solid:'Lisa',stripes:'Rayas verticales',hoops:'Franjas horizontales',sash:'Banda diagonal'};
export const MARKS={letters:'Iniciales',star:'Estrella',mountain:'Montaña',ball:'Balón'};
export const AVATARS={sun:'Solar',storm:'Tormenta',sea:'Océano',mint:'Menta'};
export const SHORTCUTS={team:'Plantilla',market:'Fichajes',training:'Entrenamiento',contests:'Draft y retos',online:'Dream Live',office:'Oficinas',trophies:'Logros',campus:'Ciudad deportiva'};
export const SPECIALS={
  accelerator:{label:'Arranque explosivo',attribute:'pace',bonus:5,matches:6},
  vision:{label:'Visión de juego',attribute:'passing',bonus:5,matches:6},
  precision:{label:'Golpeo preciso',attribute:'shooting',bonus:5,matches:6},
  wall:{label:'Muro defensivo',attribute:'defending',bonus:5,matches:6},
};
export const RULES={normal:'Amistoso',balanced:'Plantillas equilibradas',golden:'Gol de oro',counter:'Remontada al minuto 60',practice:'Práctica de definición'};
const integer=(n,min,max,base=min)=>Number.isSafeInteger(n)?Math.max(min,Math.min(max,n)):base;
const pick=(options,value,initial)=>Object.hasOwn(options,value)?value:initial;
const color=(c,fallback)=>typeof c==='string'&&/^#[\da-f]{6}$/i.test(c)?c:fallback;
const day=86400000;
const idOK=id=>/^(?:\d{1,12}|cantera-\d{1,10}-\d{1,9})$/.test(id);
const object=value=>value&&typeof value==='object'&&!Array.isArray(value)?value:{};
export const dayNumber=(now=Date.now())=>Math.floor((now-18000000)/day);
export function restore(raw){
  const src=object(raw),venue=object(src.venue);
  return {
    venue:{style:pick(STYLES,venue.style,'bowl'),turf:pick(TURFS,venue.turf,'emerald'),lines:pick(LINES,venue.lines,'white')},
    mark:pick(MARKS,src.mark,'letters'),trim:color(src.trim,'#e8f5ff'),pattern:pick(PATTERNS,src.pattern,'solid'),
    avatar:pick(AVATARS,src.avatar,'sea'),sound:src.sound===true,autoQuick:src.autoQuick!==false,
    shortcut:typeof src.shortcut==='string'&&Object.hasOwn(SHORTCUTS,src.shortcut)?src.shortcut:'team',
    visits:Object.fromEntries(Object.keys(SHORTCUTS).map(key=>[key,integer(src.visits?.[key],0,1000)])),
    tutorial:integer(src.tutorial,0,4),promotion:integer(src.promotion,0,1000),international:integer(src.international,0,10000),
    skills:Object.fromEntries(Object.entries(object(src.skills)).filter(([id,skill])=>idOK(id)&&Object.hasOwn(SPECIALS,skill)).slice(0,150)),
    scouted:Array.isArray(src.scouted)?src.scouted.filter(idOK).slice(-30):[],
    window:integer(src.window,0,1_000_000),specialBought:src.specialBought===true,
    rivals:Object.fromEntries(Object.entries(object(src.rivals)).filter(([name])=>name.length>0&&name.length<=43).slice(0,55)
      .map(([name,line])=>[name,{games:integer(line?.games,0,10000),wins:integer(line?.wins,0,10000),against:integer(line?.against,0,100000)}])),
    retired:Array.isArray(src.retired)?src.retired.filter(item=>item&&idOK(item.id)&&typeof item.name==='string').slice(0,120)
      .map(item=>({id:item.id,name:item.name.slice(0,42),season:integer(item.season,1,10000),replacement:typeof item.replacement==='string'?item.replacement.slice(0,42):''})) : [],
    rule:{mode:pick(RULES,src.rule?.mode,'normal'),duration:[90,120,180].includes(src.rule?.duration)?src.rule.duration:90,rating:integer(src.rule?.rating,56,93,75)},
    trials:integer(src.trials,0,100000),trainingBest:integer(src.trainingBest,0,50),
  };
}
export function appearance(data,input){
  const next=restore({...data,venue:{style:input.style,turf:input.turf,lines:input.lines},
    mark:input.mark,trim:input.trim,pattern:input.pattern,avatar:input.avatar,sound:input.sound==='on',
    autoQuick:input.autoQuick==='on',shortcut:input.shortcut});
  Object.assign(data,next);
}

export function quick(data){
  if(!data.autoQuick)return data.shortcut;
  return Object.entries(data.visits).sort((a,b)=>b[1]-a[1])[0]?.[0]??'team';
}

export function trackView(data,page){
  if(Object.hasOwn(SHORTCUTS,page))data.visits[page]=Math.min(1000,data.visits[page]+1);
  if(page==='team'&&data.tutorial===1)data.tutorial=2;
}

export function matchDone(s,plan,record,result){
  if(record.mode==='abandoned')return;
  const data=s.revolution.experience;
  if(plan.kind==='custom'&&plan.key==='practice'){
    const shots=result.shots?.[0]??0;
    data.trials++;
    data.trainingBest=Math.max(record.ourGoals,data.trainingBest);
    if(data.tutorial===3&&shots>0){
      data.tutorial=4;
      record.reward=250;
      s.coins=Math.min(1e12,s.coins+250);
    }
  }
  if(plan.kind==='cup'&&['world-cup','dream-champions','continental'].includes(plan.key)){
    data.international=Math.min(10000,data.international+(record.ourGoals>record.theirGoals?8:2));
  }
  if(['league','rivals'].includes(plan.kind)&&!Object.hasOwn(data.rivals,record.opponent)&&Object.keys(data.rivals).length>=55)return;
  if(['league','rivals'].includes(plan.kind)){
    const old=Object.hasOwn(data.rivals,record.opponent)?data.rivals[record.opponent]:{games:0,wins:0,against:0};
    Object.defineProperty(data.rivals,record.opponent,{value:{games:old.games+1,wins:old.wins+Number(record.ourGoals>record.theirGoals),
      against:old.against+record.theirGoals},configurable:true,enumerable:true,writable:true});
  }
}
export function rivalries(data){
  return Object.entries(data.rivals).sort((a,b)=>b[1].games-a[1].games||b[1].against-a[1].against).slice(0,5);
}

export function unlock(s,id,key){
  const data=s.revolution.experience,skill=SPECIALS[key];
  if(!skill||!s.roster.includes(id)||Object.hasOwn(data.skills,id))throw Error('Este futbolista ya tiene una especialidad o salió del equipo.');
  if((s.revolution.stats[id]?.played??0)<skill.matches||s.clubProgress.tokens<2)throw Error('Se requieren seis partidos y dos fichas.');
  s.clubProgress.tokens-=2;data.skills[id]=key;
}
export function specialist(s,player){
  const skill=SPECIALS[s.revolution.experience.skills[player.id]];
  return skill?{...player,[skill.attribute]:Math.min(99,(player[skill.attribute]??player.overall)+skill.bonus)}:player;
}

export function marketOffers(s,pool,now=Date.now()){
  const data=s.revolution.experience,window=dayNumber(now),midnight=(window+1)*day+18000000;
  const roster=new Set(s.roster);
  const seen=new Set(data.window===window?data.scouted:[]);
  const choose=(min,max,k)=>pool.filter(p=>!roster.has(p.id)&&!s.market.includes(p.id)&&p.overall>=min&&p.overall<=max&&(p.age??50)<=k);
  const secret=Career.shuffle(choose(71,83,27),Career.seeded(s.seed+window*97)).find(p=>!seen.has(p.id))??null;
  const limited=(data.window!==window||!data.specialBought)?Career.shuffle(choose(84,92,32),Career.seeded(s.seed+window*199)).at(0)??null:null;
  return {secret,limited,midnight,window};
}
export function signOffer(s,pool,id,kind,now=Date.now()){
  const {secret,limited,window}=marketOffers(s,pool,now);
  const player=kind==='limited'?limited:secret;
  if(player?.id!==id||s.roster.length>=32)throw Error('Esa oferta venció o tu plantilla está llena.');
  const cost=offerPrice(player,kind);
  if(s.coins<cost)throw Error('Saldo insuficiente para fichar.');
  const data=s.revolution.experience;
  if(data.window!==window)Object.assign(data,{window,scouted:[],specialBought:false});
  data.scouted.push(player.id);
  if(kind==='limited')data.specialBought=true;
  s.roster.push(player.id);s.coins-=cost;s.watchlist=s.watchlist.filter(key=>key!==player.id);
  return {player,cost};
}
export function offerPrice(player,kind){return Math.ceil(Career.price(player)*(kind==='limited'?.88:.94)/10)*10;}

export function customFixture(s,key){
  const rule=s.revolution?.experience?.rule;
  const mode=Object.hasOwn(RULES,key)?key:null;
  if(!mode)return null;
  const practice=mode==='practice',balanced=mode==='balanced';
  const current=rule?.mode===mode?rule:{duration:90,rating:75};
  const scenario=mode==='counter'?{score:[0,1],minute:60,name:'Remontada al minuto 60'}:null;
  return {name:RULES[mode],kind:'custom',key:mode,home:true,stage:practice?'Campo de prácticas':'Reglas especiales',
    opponent:{name:practice?'Portero de entrenamiento':balanced?'Once equilibrado':'Academia Boreal',rating:balanced?77:current.rating},
    custom:{...current,practice,golden:mode==='golden'},scenario};
}

export function trainingChance(eligible,range){
  const bins=Array.from({length:range[1]-range[0]+1},(_,i)=>({rating:range[0]+i,count:0}));
  for(const player of eligible)bins[player.overall-range[0]].count++;
  return bins.filter(item=>item.count).map(item=>({rating:item.rating,percentage:item.count*100/eligible.length}));
}

let audio;
export function navSound(active){
  if(!active)return;
  try{
    audio??=new (window.AudioContext??window.webkitAudioContext)();
    const play=()=>{
      const time=audio.currentTime,track=audio.createOscillator(),gain=audio.createGain();
      track.type='sine';track.frequency.setValueAtTime(590,time);track.frequency.exponentialRampToValueAtTime(360,time+.10);
      gain.gain.setValueAtTime(.055,time);gain.gain.exponentialRampToValueAtTime(.001,time+.13);
      track.connect(gain);gain.connect(audio.destination);track.start();track.stop(time+.14);
    };
    if(audio.state==='running')play();else audio.resume().then(play,()=>{});
  }catch{}
}
