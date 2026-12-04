import {FORMATIONS,fits,seeded,shuffle} from './career.js?v=27-11';

export const NATIONS={
  Ecuador:'Ecuador',Argentina:'Argentina',Brazil:'Brasil',Uruguay:'Uruguay',Mexico:'México',
  'United States':'Estados Unidos',Spain:'España',France:'Francia',England:'Inglaterra',Germany:'Alemania',
  Portugal:'Portugal',Italy:'Italia',Japan:'Japón','Korea Republic':'Corea del Sur',Morocco:'Marruecos',Netherlands:'Países Bajos',
};
const opponents=['Canal Deportivo','Cumbre FC','Cobalto Sporting','Boreal Once','Costa Dorada','Faro Azul'];
const roles=FORMATIONS['4-3-3'];
const whole=(value,max)=>Number.isSafeInteger(value)&&value>=0&&value<=max?value:0;
export const DRAFT_FEE=600;

export function restore(raw,season){
  const same=raw?.season===season;
  const list=Array.isArray(raw?.draft?.lineup)?raw.draft.lineup.filter(id=>typeof id==='string'&&/^\d{1,12}$/.test(id)).slice(0,11):[];
  return {
    season,nation:Object.hasOwn(NATIONS,raw?.nation)?raw.nation:'Ecuador',
    draft:{runs:same?whole(raw.draft?.runs,3):0,round:same?whole(raw.draft?.round,4):0,
      active:same&&raw.draft?.active===true,lineup:same?[...new Set(list)]:[],champions:whole(raw?.draft?.champions,100000)},
    survival:{wins:same?whole(raw.survival?.wins,6):0,active:same&&raw.survival?.active===true,
      best:whole(raw?.survival?.best,6),paid:same?whole(raw.survival?.paid,6):0},
  };
}
export function startDraft(s){
  const draft=s.clubProgress.contests.draft;
  if(draft.active||draft.runs>=3||s.coins<DRAFT_FEE)throw Error('El draft no está disponible.');
  s.coins-=DRAFT_FEE;
  Object.assign(draft,{runs:draft.runs+1,round:0,active:true,lineup:[]});
}
export function offers(s,pool){
  const draft=s.clubProgress.contests.draft,slot=draft.lineup.length;
  if(!draft.active||slot>=roles.length)return [];
  const eligible=pool.filter(p=>p.overall>=66&&fits(p,roles[slot])===3&&!draft.lineup.includes(p.id));
  return shuffle(eligible,seeded(s.seed+s.season*30251+draft.runs*877+slot*53)).slice(0,3);
}
export function select(s,pool,id){
  if(!offers(s,pool).some(p=>p.id===id))throw Error('Ese futbolista no está en esta selección.');
  s.clubProgress.contests.draft.lineup.push(id);
}
export function startSurvival(s){
  const trial=s.clubProgress.contests.survival;
  if(!trial.active){trial.wins=0;trial.active=true;}
}
export function fixture(s,kind){
  const {draft,survival}=s.clubProgress.contests??{};
  if(kind==='draft'&&draft?.active&&draft.lineup.length===11&&draft.round<4){
    return {kind,key:'tournament',name:'Dream Draft',stage:['Octavos','Cuartos','Semifinal','Final'][draft.round],
      home:true,opponent:{name:opponents[draft.round],rating:73+draft.round*3}};
  }
  if(kind==='survival'&&survival?.active&&survival.wins<6){
    return {kind,key:'series',name:'Supervivencia',stage:'Encuentro '+(survival.wins+1)+' de 6',
      home:true,opponent:{name:opponents[survival.wins],rating:71+survival.wins*3}};
  }
  return null;
}
export function finish(s,kind,record){
  const contests=s.clubProgress.contests,won=record.mode!=='abandoned'&&record.ourGoals>record.theirGoals;
  if(kind==='draft'){
    const draft=contests.draft;
    if(won)draft.round++;
    draft.active=won&&draft.round<4;
    if(draft.active)return 0;
    if(draft.round===4)draft.champions++;
    return [0,220,500,850,1800][draft.round];
  }
  const trial=contests.survival;
  if(!won){trial.active=false;return 0;}
  trial.wins++;
  trial.best=Math.max(trial.best,trial.wins);
  if(trial.wins===6)trial.active=false;
  if(trial.wins<=trial.paid)return 0;
  trial.paid=trial.wins;
  return 120+trial.wins*70;
}
export function nationalLineup(pool,nation){
  const eligible=pool.filter(p=>p.country===nation).sort((a,b)=>b.overall-a.overall);
  if(eligible.length<11)return [];
  const lineup=[];
  for(const role of roles){
    const next=eligible.filter(p=>!lineup.includes(p.id)).sort((a,b)=>fits(b,role)-fits(a,role)||b.overall-a.overall)[0];
    lineup.push(next.id);
  }
  return lineup;
}
