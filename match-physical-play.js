(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;else root.AuraPhysicalPlay=api;
})(globalThis,function(){
  'use strict';
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
  function collide(a,b,dt){
    if(a.sentOff||b.sentOff)return false;
    const dx=a.x-b.x,dz=a.z-b.z,sq=dx*dx+dz*dz;
    const radius=.66+(.11*((a.strength??65)+(b.strength??65))/198);
    if(sq>=radius*radius)return false;
    const distance=Math.sqrt(sq);
    const nx=distance>1e-5?dx/distance:(a.index<b.index?-1:1),nz=distance>1e-5?dz/distance:0;
    const massA=52+(a.strength??65)*.5,massB=52+(b.strength??65)*.5,total=massA+massB;
    const push=Math.min(radius-distance,dt*5);
    const splitA=massB/total,splitB=massA/total;
    a.x=clamp(a.x+nx*push*splitA,-52,52);a.z=clamp(a.z+nz*push*splitA,-33.6,33.6);
    b.x=clamp(b.x-nx*push*splitB,-52,52);b.z=clamp(b.z-nz*push*splitB,-33.6,33.6);
    const relative=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;
    if(relative<0){
      const impulse=Math.min(9,-relative*.82);
      a.vx+=nx*impulse*splitA;a.vz+=nz*impulse*splitA;
      b.vx-=nx*impulse*splitB;b.vz-=nz*impulse*splitB;
    }
    return true;
  }
  function flight(ball,substep,tuning,weather,surface={}){
    const velocity=Math.hypot(ball.vx,ball.vy,ball.vz);
    if(velocity>tuning.maxBallSpeed){
      const scale=tuning.maxBallSpeed/velocity;
      ball.vx*=scale;ball.vy*=scale;ball.vz*=scale;
    }
    const previous={x:ball.x,y:ball.y,z:ball.z};
    const spinning=ball.spin||0,ground=ball.y<=.24&&ball.vy<=.01;
    const gravity=ground?0:tuning.gravity;
    ball.x+=ball.vx*substep;
    ball.z+=ball.vz*substep+spinning*substep*substep*.5;
    ball.y+=ball.vy*substep-gravity*substep*substep*.5;
    ball.vy-=gravity*substep;
    ball.vz+=spinning*substep;
    ball.spin=spinning*Math.exp(-substep*(ground?3.2:1.45));
    const bounce=weather==='rain'?.35:tuning.bounce*(surface.bounce??1);
    const rolling=weather==='rain'?.36:tuning.groundDrag*(surface.drag??1);
    if(ball.y<.22){ball.y=.22;ball.vy=ball.vy<-.9?-ball.vy*bounce:0;}
    const drag=Math.exp(-substep*(ball.y<.30?rolling:tuning.airDrag));
    ball.vx*=drag;ball.vz*=drag;
    return previous;
  }
  function aerialCandidate(game,index,team){
    const p=game.players[index],ball=game.ball;
    if(!p||p.sentOff||p.index===0||p.cooldown>.16||p.team!==team||ball.owner!==null||ball.lastTouch!==team||
      ball.lastKicker===index||ball.y<.65||ball.y>2.48||Math.hypot(p.x-ball.x,p.z-ball.z)>1.72)return false;
    return true;
  }
  return {collide,flight,aerialCandidate};
});
