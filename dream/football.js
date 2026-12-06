import { FORMATIONS, positions, seeded } from './career.js?v=11.5';
export const FIELD={halfLength:52.5,halfWidth:34,goalHalfWidth:3.66,goalHeight:2.44};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const distanceSquared=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
const normalize=(x,z)=>{const d=Math.hypot(x,z)||1;return{x:x/d,z:z/d};};
export function crossingGoal(before,after){
  for(const side of [-1,1]){
    const line=FIELD.halfLength*side;
    if(before.x*side<=FIELD.halfLength&&after.x*side>FIELD.halfLength){
      const fraction=(line-before.x)/(after.x-before.x),z=before.z+(after.z-before.z)*fraction,y=before.y+(after.y-before.y)*fraction;
      if(Math.abs(z)<FIELD.goalHalfWidth&&y>=0&&y<FIELD.goalHeight)return side;
    }
  }return 0;
}
function bases(formation){
  if(formation==='4-4-2')return [[-47,0],[-31,-25],[-33,-9],[-33,9],[-31,25],[-9,-25],[-13,-8],[-13,8],[-9,25],[11,-10],[11,10]];
  if(formation==='4-1-3-2')return [[-47,0],[-31,-25],[-33,-9],[-33,9],[-31,25],[-19,0],[-4,-24],[-2,0],[-4,24],[13,-10],[13,10]];
  if(formation==='4-2-3-1')return [[-47,0],[-31,-25],[-33,-9],[-33,9],[-31,25],[-18,-10],[-18,10],[-3,-25],[0,0],[-3,25],[14,0]];
  if(formation==='3-5-2')return [[-47,0],[-32,-19],[-34,0],[-32,19],[-8,-27],[-9,-12],[-18,0],[-9,12],[-8,27],[12,-9],[12,9]];
  return [[-47,0],[-30,-25],[-33,-9],[-33,9],[-30,25],[-12,-16],[-19,0],[-12,16],[10,-24],[14,0],[10,24]];
}
export const canEnterSlot=(player,index)=>Boolean(player)&&positions(player).includes("GK")===(index===0);
export class FootballSimulation {
  constructor({roster,opponentRoster,opponentRating=64,formation='4-3-3',duration=120,difficulty='normal',seed=123,onEvent=()=>{},scenario,weather='clear',custom}={}){
    this.duration=duration;this.difficulty=difficulty;this.random=seeded(seed);this.onEvent=onEvent;this.elapsed=0;this.half=1;this.attack=1;this.score=[0,0];this.shots=[0,0];this.tackles=[0,0];this.finished=false;this.paused=false;this.freeze=0;this.ball={x:0,z:0,y:.32,vx:0,vz:0,vy:0,lastTeam:0};this.owner=null;this.kickLock=0;this.lastKicker=null;this.lastKickerTime=0;this.controlled=9;this.players=[];this.time=0;this.message='';
    this.scorers=[];
    this.assists=[];
    this.weather=weather;this.seed=seed;this.tactic='balanced';this.practice=custom?.practice===true;this.golden=custom?.golden===true;
    for(const [team,teamRoster] of [roster,opponentRoster].entries()){
      const shape=team===1&&teamRoster?.length===11?'4-3-3':formation;
      const base=bases(shape);
      for(let i=0;i<11;i++){
        const data=teamRoster?.[i],overall=data?.overall||opponentRating;
        this.players.push({team,index:i,id:data?.id||`rival-${i}`,name:data?.name||['Portero','Lateral','Central','Defensa','Lateral','Medio','Pivote','Interior','Extremo','Delantero','Extremo'][i],overall,pace:data?.pace||overall,shooting:data?.shooting||overall,passing:data?.passing||overall,defending:data?.defending||overall,x:0,z:0,vx:0,vz:0,dirX:team===0?1:-1,dirZ:0,baseX:base[i][0],baseZ:base[i][1],stamina:1,cooldown:0,ownerTime:0,phase:this.random()*6,role:FORMATIONS[shape][i]});
      }
    }
    for(const [i,player] of this.players.slice(0,11).entries())player.stamina=clamp((roster?.[i]?.condition??100)/100,.38,1);
    this.participants=this.players.slice(0,11).map(p=>p.id);
    this.substitutions=[];
    if(scenario){
      this.score=[...scenario.score];
      this.elapsed=duration*scenario.minute/90;
      this.half=scenario.minute>=45?2:1;
      this.attack=this.half===2?-1:1;
    }
    this.resetKickoff(0);this.freeze=0;
  }
  get selected(){return this.players[this.controlled];}
  substitute(index, player){
    if(!this.paused||this.finished||this.substitutions.length>=3||!Number.isInteger(index)||index<0||index>10||
      !canEnterSlot(player,index)||this.participants.includes(player.id))return false;
    const leaving=this.players[index];
    const entering={...leaving,id:player.id,name:player.name,overall:player.overall,
      pace:player.pace??player.overall,shooting:player.shooting??player.overall,
      passing:player.passing??player.overall,defending:player.defending??player.overall,
      stamina:clamp((player.condition??100)/100,.38,1),vx:0,vz:0,cooldown:0,ownerTime:0};
    this.players[index]=entering;
    if(this.owner===leaving)this.setOwner(entering);
    this.participants.push(entering.id);
    this.substitutions.push({minute:Math.floor(this.virtualMinute),out:leaving.id,in:entering.id});
    return true;
  }
  get virtualMinute(){return Math.min(90,this.elapsed/this.duration*90);}
  get opponentLevel(){
    if(this.difficulty!=='adaptive')return this.difficulty;
    if(this.virtualMinute<20)return 'normal';
    const difference=this.score[0]-this.score[1];
    return difference>=2?'hard':difference<=-2?'easy':'normal';
  }
  direction(team){return (team===0?1:-1)*this.attack;}
  emit(type,extra={}){this.onEvent({type,...extra});}
  resetKickoff(team){
    for(const p of this.players){const dir=this.direction(p.team);p.x=p.baseX*dir;p.z=p.baseZ*dir;p.vx=0;p.vz=0;p.ownerTime=0;p.cooldown=.8;}
    const selected=this.players.find(p=>p.team===0&&p.role==='ST')?.index??9;
    const side=this.practice?0:team;
    const taker=this.players.find(p=>p.team===side&&p.role==='ST')??this.players[side*11+selected],dir=this.direction(taker.team);taker.x=this.practice?dir*31:-dir;taker.z=0;taker.dirX=dir;taker.dirZ=0;this.owner=taker;this.ball={x:this.practice?taker.x+dir:0,z:0,y:.32,vx:0,vz:0,vy:0,lastTeam:taker.team};this.controlled=selected;this.lastKicker=null;this.receiving=null;this.passFrom=null;this.assistCandidate=null;this.kickLock=.5;
  }
  move(p,targetX,targetZ,dt,sprint=false){
    const dx=targetX-p.x,dz=targetZ-p.z,d=Math.hypot(dx,dz);let speed=(4.9+(p.pace/100)*2.0)*(sprint?1.32:1)*(p.stamina*.22+.78);
    if(p.team===1){
      const level=this.opponentLevel;
      speed*=level==='easy'?.86:level==='hard'?1.06:.96;
    }
    const heading=d>.08?normalize(dx,dz):{x:0,z:0},targetSpeed=Math.min(speed,d*5);
    const vx=heading.x*targetSpeed-p.vx,vz=heading.z*targetSpeed-p.vz;
    const acceleration=Math.min(1,(sprint?14:19)*dt/(Math.hypot(vx,vz)||1));
    p.vx+=vx*acceleration;p.vz+=vz*acceleration;
    p.x+=p.vx*dt;p.z+=p.vz*dt;
    if(Math.hypot(p.vx,p.vz)>.18){const direction=normalize(p.vx,p.vz);p.dirX=direction.x;p.dirZ=direction.z;}
    p.x=clamp(p.x,-51.4,51.4);p.z=clamp(p.z,-33,33);p.stamina=clamp(p.stamina+(sprint?-.018:.012)*dt,.2,1);
  }
  setOwner(p){
    if(this.passFrom?.team===p.team&&this.passFrom.id!==p.id)this.assistCandidate={id:this.passFrom.id,shooter:p.id,until:this.time+7};
    else if(this.owner!==p)this.assistCandidate=null;
    this.passFrom=null;this.owner=p;this.receiving=null;p.ownerTime=0;this.ball.lastTeam=p.team;this.ball.vx=0;this.ball.vz=0;this.ball.vy=0;this.ball.y=.32;
  }
  kick(p,tx,tz,speed,lift=0){
    const n=normalize(tx-p.x,tz-p.z);this.owner=null;this.receiving=null;this.ball.x=p.x+n.x*.95;this.ball.z=p.z+n.z*.95;this.ball.y=.42;this.ball.vx=n.x*speed;this.ball.vz=n.z*speed;this.ball.vy=lift;this.ball.lastTeam=p.team;this.lastKicker=p;this.lastKickerTime=1;this.kickLock=.18;p.cooldown=.65;
  }
  shoot(power=.75){
    const p=this.selected;if(this.owner!==p){this.tackle();return false;}
    this.takeShot(p,power);return true;
  }
  takeShot(p,power=.75){
    const dir=this.direction(p.team),aim=(this.random()-.5)*(100-p.shooting)*.075;
    const aimZ=clamp(p.z*.09+aim,-3.2,3.2),range=Math.abs(dir*52.5-p.x),speed=(24+p.shooting*.09)*(power*.25+.85);
    this.kick(p,dir*55,aimZ,speed,clamp(range*.10,1.2,4.2));this.shots[p.team]++;this.emit('shot',{team:p.team});
  }
  pass(dx=0,dz=0){
    const p=this.selected;if(this.owner!==p){this.tackle();return;}
    this.doPass(p,dx,dz);
  }
  loft(dx=0,dz=0){
    const p=this.selected;
    if(this.owner===p)this.doPass(p,dx,dz,true);
  }
  doPass(p,dx=0,dz=0,lofted=false){
    const dir=this.direction(p.team),aim=Math.hypot(dx,dz)>.1?normalize(dx,dz):{x:dir,z:0};
    let target=null,best=-Infinity,range=0;
    for(const q of this.players){
      if(q.team!==p.team||q===p||q.index===0)continue;
      const x=q.x-p.x,z=q.z-p.z,length=Math.hypot(x,z);
      if(length<1)continue;
      let pressure=0;
      // Pick the lane the player aimed at and favour space around the receiver.
      for(const defender of this.players){
        if(defender.team===p.team)continue;
        const depth=((defender.x-p.x)*x+(defender.z-p.z)*z)/(length*length);
        if(depth<=.12||depth>1.05)continue;
        const gap=Math.hypot(defender.x-p.x-x*depth,defender.z-p.z-z*depth);
        pressure+=Math.max(0,2.5-gap);
      }
      const open=p.team===1?(lofted?.7:2.2):.8;
      const score=(x*aim.x+z*aim.z)/length*18-Math.abs(length-18)*.35-pressure*open;
      if(score>best){target=q;best=score;range=length;}
    }
    if(!target)return;
    const speed=lofted?Math.min(25,15+p.passing*.10):17+p.passing*.045+clamp((range-18)*.38,0,11);
    const lift=lofted?clamp(range/speed*4.9,3,8):.25;
    this.kick(p,target.x+target.vx*.36,target.z+target.vz*.36,speed,lift);
    this.passFrom=p;
    this.receiving={index:p.team*11+target.index,until:this.time+(lofted?2.8:1.8)};
    if(p.team===0)this.controlled=target.index;
    this.emit('pass',{team:p.team});
  }
  moveToPass(player,dt){
    const b=this.ball,pace=Math.hypot(b.vx,b.vz);
    const lead=clamp(distance(player,b)/(pace+6),.12,.72);
    const travel=b.y>.7?lead:(1-Math.exp(-1.05*lead))/1.05;
    this.move(player,b.x+b.vx*travel,b.z+b.vz*travel,dt,pace>13);
  }
  switchPlayer(){
    const choices=this.players.filter(p=>p.team===0&&p.index!==0).sort((a,b)=>distance(a,this.ball)-distance(b,this.ball));
    let next=choices[0];if(next.index===this.controlled)next=choices[1];if(next)this.controlled=next.index;
  }
  tackle(){
    const p=this.selected;if(p.cooldown>0)return;p.cooldown=.7;
    if(this.owner&&this.owner.team!==p.team&&distance(p,this.owner)<2.5&&this.random()<.6+p.defending*.003){this.owner.cooldown=.8;this.setOwner(p);this.tackles[p.team]++;this.emit('tackle');}
    else if(!this.owner&&distance(p,this.ball)<2.5&&this.ball.y<1.8)this.setOwner(p);
  }
  restart(kind,team,x,z){
    this.owner=null;this.passFrom=null;this.assistCandidate=null;this.freeze=1.2;this.ball={x:clamp(x,-51,51),z:clamp(z,-33,33),y:.32,vx:0,vz:0,vy:0,lastTeam:team};
    const taker=this.players.filter(p=>p.team===team&&(kind==='goal-kick'?p.index===0:p.index!==0)).sort((a,b)=>distance(a,this.ball)-distance(b,this.ball))[0];
    // Moving the restart taker is restricted to a dead ball, never open play.
    taker.x=this.ball.x-this.direction(team)*.8;taker.z=this.ball.z;this.setOwner(taker);taker.cooldown=.8;if(team===0)this.controlled=taker.index;
    this.emit(kind,{team});
  }
  update(dt,input={x:0,z:0,sprint:false}){
    if(this.finished||this.paused)return;
    dt=clamp(dt,0,.05);if(!dt)return;this.time+=dt;
    if(this.freeze>0){this.freeze-=dt;return;}
    this.elapsed+=dt;this.kickLock=Math.max(0,this.kickLock-dt);this.lastKickerTime-=dt;
    if(this.half===1&&this.elapsed>=this.duration/2){this.half=2;this.attack=-1;this.resetKickoff(1);this.freeze=2.5;this.emit('halftime');return;}
    if(this.elapsed>=this.duration){this.finished=true;this.emit('end',{score:[...this.score],shots:[...this.shots]});return;}
    if(this.receiving&&this.time>=this.receiving.until)this.receiving=null;
    const receiver=this.receiving?this.players[this.receiving.index]:null,focus=this.owner||this.ball;
    const chasers=[null,null],gaps=[Infinity,Infinity];
    for(const p of this.players){
      if(this.practice&&p.team===1&&p.index!==0){p.vx=0;p.vz=0;continue;}
      if(p.index===0||(p.team===0&&p.index===this.controlled))continue;
      const gap=distanceSquared(p,focus);
      if(gap<gaps[p.team]){gaps[p.team]=gap;chasers[p.team]=p;}
    }
    if(this.practice&&this.owner?.team===1){this.resetKickoff(0);return;}
    for(const p of this.players){
      if(this.practice&&p.team===1&&p.index!==0){p.vx=0;p.vz=0;continue;}
      p.cooldown=Math.max(0,p.cooldown-dt);const dir=this.direction(p.team),owns=this.owner===p,hasBall=this.owner?.team===p.team;
      if(owns)p.ownerTime+=dt;
      if(p.team===0&&p.index===this.controlled){
        const len=Math.hypot(input.x,input.z);
        if(len>.05)this.move(p,p.x+input.x/len*10,p.z+input.z/len*10,dt,input.sprint);
        else if(p===receiver)this.moveToPass(p,dt);
        else{p.vx=0;p.vz=0;p.stamina=clamp(p.stamina+.02*dt,.2,1);}
      }else if(p.index===0){
        this.move(p,-dir*48.2,clamp(this.ball.z*.7,-3.2,3.2),dt);
        if(owns&&p.ownerTime>1.1)this.doPass(p,dir,0);
      }else if(owns){
        const near=this.players.filter(q=>q.team!==p.team&&distance(p,q)<5),avoid=near.reduce((v,q)=>v+(p.z-q.z)/(distance(p,q)+.1),0);
        this.move(p,dir*55,clamp(p.z*.6+avoid*7,-25,25),dt,true);
        if((dir*52.5-p.x)*dir<25&&p.cooldown===0&&p.ownerTime>.7){this.takeShot(p,.8);}
        else if(near.length>1&&p.ownerTime>1.4&&p.cooldown===0)this.doPass(p,dir,0);
      }else if(p===receiver){this.moveToPass(p,dt);}
      else if(!hasBall&&p===chasers[p.team]){this.move(p,this.ball.x+this.ball.vx*.12,this.ball.z+this.ball.vz*.12,dt,true);}
      else{
        const advice=p.team===0?this.tactic:'balanced';
        const advance=advice==='counter'?12:advice==='press'?9:7;
        const retreat=advice==='counter'?-8:advice==='press'?3:-3;
        const forward=hasBall?advance:retreat;
        const tx=clamp(p.baseX*dir+this.ball.x*(advice==='possession'?.47:.38)+dir*forward,-43,43);
        const tz=clamp(p.baseZ*dir*(advice==='possession'?.84:1)+this.ball.z*.22,-29,29);
        this.move(p,tx,tz,dt,false);
      }
    }
    // Players separate with a bounded correction to avoid overlap, without teleporting.
    for(let i=0;i<this.players.length;i++)for(let j=i+1;j<this.players.length;j++){
      const p=this.players[i],q=this.players[j],gap=distanceSquared(p,q);
      if(gap>.02*.02&&gap<.82*.82){
        const d=Math.sqrt(gap),push=Math.min((.82-d)*.5,dt*.7)/d,x=(p.x-q.x)*push,z=(p.z-q.z)*push;
        p.x=clamp(p.x+x,-51.4,51.4);p.z=clamp(p.z+z,-33,33);
        q.x=clamp(q.x-x,-51.4,51.4);q.z=clamp(q.z-z,-33,33);
      }
    }
    if(this.owner){
      const p=this.owner;this.ball.x=p.x+p.dirX*.85;this.ball.z=p.z+p.dirZ*.85;this.ball.y=.32+Math.abs(Math.sin(this.time*11))*.035;this.ball.vx=p.vx;this.ball.vz=p.vz;
      for(const defender of this.players){
        if(defender.team===p.team||defender.cooldown>0||p.cooldown>0||distance(defender,p)>1.1)continue;
        defender.cooldown=.8;
        if(this.random()<.18+defender.defending*.004){p.cooldown=.8;this.setOwner(defender);if(defender.team===0)this.controlled=defender.index;this.tackles[defender.team]++;break;}
      }
    }else{
      const b=this.ball,before={x:b.x,y:b.y,z:b.z};b.x+=b.vx*dt;b.z+=b.vz*dt;b.y+=b.vy*dt;b.vy-=9.8*dt;
      const weather=globalThis.AuraMatchWeather,surface=weather?.conditions[weather.playing(this)];
      if(b.y<.32){b.y=.32;b.vy=Math.abs(b.vy)>.9?-b.vy*.35*(surface?.bounce??1):0;}
      const friction=Math.exp(-(b.y<=.34?1.05*(surface?.drag??1):.10)*dt);b.vx*=friction;b.vz*=friction;
      const goal=crossingGoal(before,b);
      if(goal){
        const team=goal===this.direction(0)?0:1, scorer=this.lastKicker?.team===team?this.lastKicker:null;
        this.score[team]++;
        if(team===0&&scorer){
          this.scorers.push(scorer.id);
          if(this.assistCandidate?.shooter===scorer.id&&this.assistCandidate.until>=this.time)this.assists.push(this.assistCandidate.id);
        }
        this.emit('goal',{team,score:[...this.score],scorer:scorer?.name});
        if(this.golden){this.finished=true;this.emit('end');return;}
        this.resetKickoff(1-team);this.freeze=this.practice?.45:3;return;
      }
      if(this.practice&&!this.owner&&(Math.abs(b.z)>34||Math.abs(b.x)>52.5)){this.resetKickoff(0);return;}
      if(Math.abs(b.z)>34){this.restart('throw-in',1-b.lastTeam,b.x,Math.sign(b.z)*32.5);return;}
      if(Math.abs(b.x)>52.5){const defendingTeam=Math.sign(b.x)===this.direction(0)?1:0,corner=b.lastTeam===defendingTeam;
        this.restart(corner?'corner':'goal-kick',corner?1-defendingTeam:defendingTeam,Math.sign(b.x)*(corner?51:47),corner?Math.sign(b.z||1)*32:0);return;}
      if(this.kickLock<=0&&b.y<2.1){
        const candidates=this.players.filter(p=>!(p===this.lastKicker&&this.lastKickerTime>0)).sort((a,bp)=>distance(a,b)-distance(bp,b));
        for(const p of candidates){const radius=p.index===0?2.1:1.05;if(distance(p,b)<radius){this.setOwner(p);if(p.team===0)this.controlled=p.index;if(p.index===0)this.emit('save',{team:p.team});break;}}
      }
    }
  }
}
