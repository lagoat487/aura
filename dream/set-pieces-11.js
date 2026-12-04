const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
const targets=[
  {position:'Izquierda alta',x:21,z:-2.55,y:1.88},
  {position:'Derecha alta',x:23,z:2.5,y:1.88},
  {position:'Izquierda baja',x:25,z:-2.65,y:.72},
  {position:'Derecha baja',x:28,z:2.65,y:.75},
  {position:'Por encima de la barrera',x:30,z:0,y:2.08},
];
export function target(attempt){return targets[attempt]??null;}
export function shoot(area,{angle,power,lift,curve},rating=75){
  if(!area||![angle,power,lift,curve].every(Number.isFinite))throw Error('Ajusta la trayectoria antes de disparar.');
  const rad=Math.PI/180,speed=12+clamp(power,25,100)*.23,heading=clamp(angle,-19,19)*rad,elevation=clamp(lift,4,27)*rad;
  const ball={x:0,z:0,y:.25,vx:speed*Math.cos(elevation)*Math.cos(heading),
    vy:speed*Math.sin(elevation),vz:speed*Math.cos(elevation)*Math.sin(heading)};
  const samples=[{x:0,z:0,y:.25}];
  const bending=clamp(curve,-1,1)*(2.7+clamp(rating,40,99)*.018);
  const step=1/240;
  for(let frame=0;frame<660;frame++){
    const before=ball.x;
    ball.x+=ball.vx*step;ball.z+=ball.vz*step;ball.y+=ball.vy*step;
    ball.vz+=bending*step;ball.vy-=9.81*step;ball.vx*=.9992;
    if(frame%9===0)samples.push({x:ball.x,z:ball.z,y:ball.y});
    if(before<9.15&&ball.x>=9.15&&ball.y<1.95&&Math.abs(ball.z)<2.18)return {hit:false,message:'La barrera bloqueó el tiro.',samples};
    if(ball.y<.11)return {hit:false,message:'El balón cayó antes de llegar a la portería.',samples};
    if(ball.x>=area.x){
      const onTarget=Math.abs(ball.z)<3.66&&ball.y<2.44,hit=onTarget&&Math.hypot(ball.z-area.z,ball.y-area.y)<.84;
      return {hit,message:hit?'¡Objetivo alcanzado!':onTarget?'Gol fuera de la zona objetivo.':'El disparo salió de la portería.',samples};
    }
  }
  return {hit:false,message:'El disparo no llegó.',samples};
}
