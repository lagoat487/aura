'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');

// Run the production Calle controller and frame loop with a minimal DOM/canvas.
function boot(options={}){
 const events=new Map(),frames=new Map(),buttons=new Map();let now=0,nextFrame=0;
 const drawing=new Proxy({createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}})},{get:(obj,key)=>obj[key]||(()=>{})}),classList={add(){},remove(){}};
 function node(){
  const children=new Map();return {dataset:{},classList,style:{},setAttribute(){},setPointerCapture(){},appendChild(){},remove(){},focus(){},
   clientWidth:600,clientHeight:400,getContext:()=>drawing,getBoundingClientRect:()=>({width:600,height:400}),
   querySelector(selector){if(!children.has(selector))children.set(selector,node());return children.get(selector);},
   querySelectorAll:()=>[...buttons.values()],
  };
 }
 for(const move of ['up','left','down','right','sprint']){const button=node();button.dataset.move=move;buttons.set(move,button);}
 for(const action of ['switch','pass','tackle','shoot']){const button=node();button.dataset.actionStreet=action;buttons.set(action,button);}
 const root=node(),context=vm.createContext({AuraProVision:require("../provision-gameplay"),
  document:{createElement:tag=>tag==='canvas'?node():root,body:node(),activeElement:node()},devicePixelRatio:1,
  window:{addEventListener:(type,fn)=>events.set(type,fn),removeEventListener:type=>events.delete(type)},
  requestAnimationFrame:fn=>{frames.set(++nextFrame,fn);return nextFrame;},cancelAnimationFrame:id=>frames.delete(id),
  AuraEvolution:{stopPreview(){}},AuraTourUI:{audio:{suspend(){},resume(){}}},
 });
 vm.runInContext(fs.readFileSync(path.join(__dirname,'..','street-control2.js'),'utf8'),context,{filename:'street-control2.js'});
 const players=prefix=>Array.from({length:3},(_,i)=>({id:prefix+i,name:prefix+' '+i,pos:'MC',overall:75,real:false}));
 context.AuraStreet.open(players('Home'),players('Away'),{controls:"classic",...options});
 const game=context.AuraStreet.getSession().game;game.wait=0;
 return {game,html:()=>root.innerHTML,
  frame(ms=25){now+=ms;const callbacks=[...frames.values()];frames.clear();callbacks.forEach(fn=>fn(now));},
  pointer(button,type,id=1){buttons.get(button)['on'+type]?.({pointerId:id,preventDefault(){}});},
  click:(button,detail=0)=>buttons.get(button).onclick?.({detail}),
  key(key,extra={}){const event={key,target:root,defaultPrevented:false,preventDefault(){this.defaultPrevented=true;},stopImmediatePropagation(){this.stopped=true;},...extra};events.get('keydown')?.(event);return event;},
  pauseButton:()=>root.querySelector('[data-street="pause"]').onclick(),blur:()=>events.get('blur')?.(),
  close:()=>root.querySelector('[data-street="close"]').onclick(),
  report:()=>root.querySelector(".street-finish"),
  finishAction:key=>root.querySelector(".street-finish").querySelector('[data-street="'+key+'"]').onclick(),
  running:()=>context.AuraStreet.isRunning(),
  closeActive:()=>context.AuraStreet.getSession()?.close(),
 };
}

function readyAction(type){
 const a=boot(),g=a.game;g.players.forEach(p=>Object.assign(p,{x:p.team===0?-30:30,z:20,cooldown:0}));
 const player=g.players[g.controlled],teammate=g.players[2],rival=g.players[4];
 Object.assign(player,{x:0,z:0});Object.assign(teammate,{x:8,z:0});Object.assign(rival,{x:.4,z:0});
 const owner=type==='tackle'?rival:type==='switch'?teammate:player;
 Object.assign(g.ball,{owner:owner.index,x:owner.x,z:owner.z,vx:0,vz:0});return a;
}

test('Calle action buttons accept native keyboard clicks after Enter or Space without triggering a field shortcut',()=>{
 for(const key of ['Enter',' '])for(const type of ['shoot','pass','tackle','switch']){
  const a=readyAction(type),g=a.game,before=JSON.stringify(g),button={closest:selector=>selector==='button'?{}:null};
  assert.ok(a.html().includes('data-action-street="'+type+'"'));
  assert.equal(a.key(key,{target:button}).defaultPrevented,false);assert.equal(JSON.stringify(g),before);
  // Browsers and assistive activation dispatch a click with detail 0.
  a.click(type);
  if(type==='switch')assert.equal(g.controlled,2,'the focused switch button must change the controlled player');
  else assert.equal(g.stats[0][({shoot:'shots',pass:'passes',tackle:'tackles'})[type]],1,'the focused '+type+' button must perform its action');
  a.close();
 }
});

test('Calle pointer actions stay immediate and their following mouse or touch click cannot repeat them',()=>{
 for(const type of ['shoot','pass']){
  const a=readyAction(type),g=a.game,stat=type==='shoot'?'shots':'passes';
  a.pointer(type,'pointerdown');assert.equal(g.stats[0][stat],1,'pointerdown must keep its existing immediate response');a.pointer(type,'pointerup');
  // Make another action legal, as can happen before a long press is released.
  const player=g.players[g.controlled];player.cooldown=0;Object.assign(g.ball,{owner:player.index,x:player.x,z:player.z});
  const before=JSON.stringify(g);a.click(type,1);a.click(type,2);assert.equal(JSON.stringify(g),before,'pointer-generated clicks must not repeat the action');
  a.close();
 }
});

test('Calle native action clicks cannot act while paused, waiting for kickoff or finished',()=>{
 for(const type of ['shoot','pass','tackle','switch']){
  const a=readyAction(type),g=a.game;
  for(const [flag,value] of [['paused',true],['wait',1],['done',true]]){
   const original=g[flag];g[flag]=value;const before=JSON.stringify(g);a.click(type);assert.equal(JSON.stringify(g),before,flag+' must block '+type);g[flag]=original;
  }
  a.close();
 }
});

test('Calle touch capture loss removes only its direction and lets movement brake naturally',()=>{
 const a=boot(),p=a.game.players[a.game.controlled];a.frame();
 a.pointer('right','pointerdown',1);a.pointer('up','pointerdown',2);a.frame();const vx=p.vx,upZ=p.z;
 a.pointer('right','lostpointercapture',1);a.frame();assert.ok(p.vx<vx,'released right input must brake');assert.ok(p.z<upZ,'the other finger keeps moving up');
 for(let i=0;i<16;i++)a.frame();const settledX=p.x;a.frame();assert.equal(p.x,settledX);
 a.pointer('up','pointercancel',2);for(let i=0;i<24;i++)a.frame();const stopped={x:p.x,z:p.z};a.frame();assert.equal(p.x,stopped.x);assert.equal(p.z,stopped.z);
 a.pointer('right','pointerdown',3);a.frame();assert.ok(p.x>stopped.x);a.pointer('right','pointerup',3);a.close();assert.equal(a.running(),false);
});

test('Calle touch movement cannot survive pause or be queued while paused',()=>{
 for(const interrupt of ['p','escape','button','blur']){
  const a=boot(),p=a.game.players[a.game.controlled];a.frame();a.pointer('right','pointerdown');a.frame();
  if(interrupt==='button')a.pauseButton();else if(interrupt==='blur')a.blur();else a.key(interrupt);
  assert.equal(a.game.paused,true);const stopped={x:p.x,z:p.z};
  a.pointer('down','pointerdown',2);a.key('d');a.frame();assert.equal(p.x,stopped.x);assert.equal(p.z,stopped.z);
  a.key('p');assert.equal(a.game.paused,false);a.frame();assert.equal(p.x,stopped.x,interrupt+' must discard old movement');assert.equal(p.z,stopped.z,'paused touches must not queue movement');
  a.pointer('right','pointerdown',3);a.frame();assert.ok(p.x>stopped.x,'a fresh touch still works after resuming');a.pointer('right','pointerup',3);a.close();
 }
});

test('Calle touch sprint and Shift reach the same running speed and consume energy',()=>{
 const touch=boot(),keyboard=boot(),walk=boot();for(const a of [touch,keyboard,walk]){a.frame();a.pointer('right','pointerdown',1);}
 touch.pointer('sprint','pointerdown',2);keyboard.key('Shift');
 for(let i=0;i<24;i++)for(const a of [touch,keyboard,walk])a.frame();
 const p=touch.game.players[touch.game.controlled],q=keyboard.game.players[keyboard.game.controlled],r=walk.game.players[walk.game.controlled];
 assert.ok(p.vx>r.vx*1.2);assert.ok(Math.abs(p.vx-q.vx)<1e-8);assert.ok(p.stamina<r.stamina);
 for(const a of [touch,keyboard,walk])a.close();
});

test('Calle releasing touch sprint returns to jogging without cancelling another finger',()=>{
 for(const release of ['pointerup','pointercancel','lostpointercapture']){
  const a=boot(),p=a.game.players[a.game.controlled];a.frame();a.pointer('right','pointerdown',1);a.pointer('sprint','pointerdown',2);
  for(let i=0;i<24;i++)a.frame();const sprintSpeed=p.vx;
  a.pointer('sprint',release,2);const x=p.x;for(let i=0;i<24;i++)a.frame();assert.ok(p.x>x);assert.ok(p.vx<sprintSpeed*.85);
  a.pointer('right','pointerup',1);for(let i=0;i<24;i++)a.frame();const stopped=p.x;a.frame();assert.equal(p.x,stopped);a.close();
 }
});

test('Calle pause and blur discard held sprint and do not queue paused touches',()=>{
 for(const interrupt of ['keyboard','button','blur']){
  const a=boot(),p=a.game.players[a.game.controlled];a.frame();a.pointer('right','pointerdown',1);const x=p.x;a.frame(50);const walk=p.x-x;
  a.pointer('sprint','pointerdown',2);const fastX=p.x;a.frame(50);assert.ok(p.x-fastX>walk*1.35);
  if(interrupt==='keyboard')a.key('p');else if(interrupt==='button')a.pauseButton();else a.blur();assert.equal(a.game.paused,true);
  const stoppedX=p.x;a.pointer('sprint','pointerdown',3);a.pointer('right','pointerdown',4);a.frame(50);assert.equal(p.x,stoppedX);
  a.key('p');a.frame(50);assert.equal(p.x,stoppedX,'resuming must not restore old touches');
  a.pointer('right','pointerdown',5);a.frame(50);assert.ok(Math.abs((p.x-stoppedX)-walk)<1e-8,'a fresh movement touch must resume without stale sprint');a.close();
 }
});

test('Calle keyboard and touch tackles retain the ball on the following frames',()=>{
 for(const control of ['keyboard','touch']){
  const a=boot(),g=a.game;g.players.forEach((p,i)=>Object.assign(p,{x:p.team===0?-30:30,z:i%2?20:-20,cooldown:0}));
  const player=g.players[g.controlled],rival=g.players[4];Object.assign(player,{x:0,z:0});Object.assign(rival,{x:.4,z:0});
  g.ball={owner:rival.index,x:rival.x,z:rival.z,vx:0,vz:0};
  if(control==='keyboard')a.key(' ');else a.pointer('tackle','pointerdown');
  assert.equal(g.stats[0].tackles,1);assert.equal(g.ball.owner,player.index);
  for(let i=0;i<6;i++){a.frame();assert.equal(g.ball.owner,player.index,control+' must not immediately give the ball back');}
  assert.equal(g.stats[0].tackles,1);assert.deepEqual(Array.from(g.score),[0,0]);a.close();
 }
});

test('Calle browser shortcuts do not move players, pause or consume the browser event',()=>{
 const a=boot(),g=a.game,p=g.players[g.controlled];a.frame();const before=JSON.stringify(g),start={x:p.x,z:p.z};
 for(const modifier of ['ctrlKey','metaKey','altKey'])for(const key of ['w','s','p','j',' ']){
  const e=a.key(key,{[modifier]:true});assert.equal(e.defaultPrevented,false,modifier+' + '+key+' must remain available to the browser');assert.equal(e.stopped,undefined);
 }
 assert.equal(JSON.stringify(g),before);a.frame();assert.equal(p.x,start.x);assert.equal(p.z,start.z,'shortcut movement must not remain held');
 assert.equal(a.key('d').defaultPrevented,true);a.frame();assert.ok(p.x>start.x,'plain movement keys still work');a.close();
});

test('Calle preserves Space on focused buttons during play, pause and results while retaining the field tackle',()=>{
 const a=boot(),g=a.game,button={closest:selector=>selector==='button'?{}:null};a.frame();
 const player=g.players[g.controlled],rival=g.players[4];Object.assign(player,{x:0,z:0,cooldown:0});Object.assign(rival,{x:.4,z:0,cooldown:0});g.ball.owner=rival.index;
 let before=JSON.stringify(g);assert.equal(a.key(' ',{target:button}).defaultPrevented,false);assert.equal(JSON.stringify(g),before,'button activation must not tackle');
 a.pauseButton();before=JSON.stringify(g);assert.equal(a.key(' ',{target:button}).defaultPrevented,false);assert.equal(JSON.stringify(g),before);
 a.key('p');assert.equal(a.key(' ').defaultPrevented,true);assert.equal(g.stats[0].tackles,1,'Space on the field still tackles');
 g.elapsed=g.seconds-.01;a.frame();assert.equal(g.done,true);assert.equal(a.report().hidden,false);
 before=JSON.stringify(g);assert.equal(a.key(' ',{target:button}).defaultPrevented,false);assert.equal(JSON.stringify(g),before);a.close();
});

test('Calle reports one finished 3v3 match to the circuit and not twice on additional frames',()=>{
 let calls=0,last=null;const a=boot({goalLimit:3,seconds:60,onFinish:score=>{calls++;last=score;}});
 assert.equal(a.game.goalLimit,3);assert.equal(a.game.seconds,60);
 a.frame();a.game.elapsed=59.99;a.frame();
 assert.equal(calls,1);assert.equal(a.game.done,true);
 assert.equal(last.goalLimit,3);
 assert.ok(Array.isArray(last.stats));
 a.frame();a.frame();a.frame();assert.equal(calls,1);
 a.close();assert.equal(a.running(),false);
});
test('Abandoning the street match before the end never triggers a circuit result',()=>{
 let calls=0;const a=boot({onFinish:()=>{calls++;}});
 a.frame();a.close();assert.equal(calls,0);
 assert.equal(a.running(),false);
});

test("Finished VOLTA fixtures display live score, possession, attempts and an explicit circuit exit",()=>{
 let count=0;const a=boot({homeName:"FC Barcelona",awayName:"Boca Juniors",seconds:60,onFinish:()=>{count++;}});
 a.frame();a.game.score=[2,1];a.game.stats[0].shots=8;a.game.stats[1].shots=6;
 a.game.stats[0].passes=10;a.game.stats[1].passes=7;
 a.game.stats[0].possession=6;a.game.stats[1].possession=4;
 a.game.elapsed=59.99;a.frame();
 const panel=a.report();
 assert.equal(count,1);assert.equal(panel.hidden,false);
 assert.match(panel.innerHTML,/INFORME FINAL/);
 assert.match(panel.innerHTML,/FC Barcelona VS Boca Juniors/);
 assert.match(panel.innerHTML,/2 — 1/);
 assert.match(panel.innerHTML,/Tiros/);assert.match(panel.innerHTML,/Pases/);
 assert.match(panel.innerHTML,/Posesión/);assert.match(panel.innerHTML,/60%/);
 assert.match(panel.innerHTML,/Volver al circuito/);
 assert.doesNotMatch(panel.innerHTML,/data-street="again"/);
 a.frame();assert.equal(count,1);
 a.finishAction("finish-close");assert.equal(a.running(),false);
});
test("VOLTA friendlies offer a working rematch and replace the old game without registering a second match",()=>{
 const a=boot({seconds:60});
 a.frame();a.game.elapsed=59.99;a.frame();
 assert.match(a.report().innerHTML,/data-street="again"/);
 assert.match(a.report().innerHTML,/Revancha/);
 a.finishAction("again");assert.equal(a.running(),true);
 assert.equal(a.game.done,true);
 a.closeActive();assert.equal(a.running(),false);
});
test("Completed match markup renders safely escaped club names",()=>{
 const g={done:true,score:[1,0],seconds:60,elapsed:60,goalLimit:3,stats:[
  {shots:1,passes:2,tackles:0,goals:1,possession:6},
  {shots:1,passes:0,tackles:1,goals:0,possession:4}],goalLog:[]};
 const fs=require("node:fs"),vm2=require("node:vm");
 const ctx=vm2.createContext({});
 ctx.AuraProVision=require("../provision-gameplay");vm2.runInContext(fs.readFileSync(path.join(__dirname,"..","street.js"),"utf8"),ctx);
 const html=ctx.AuraStreet.finalReport(g,{homeName:'<script>alert(1)</script>',awayName:"Rival"});
 assert.doesNotMatch(html,/<script>/);assert.match(html,/&lt;script&gt;/);
 assert.match(html,/Revancha/);
});

test('Directional passes pick the teammate in the aimed lane',()=>{
 const a=readyAction('pass'),g=a.game;
 Object.assign(g.players[0],{x:0,z:-12});Object.assign(g.players[2],{x:12,z:0});
 a.key('w');a.click('pass');
 assert.equal(g.controlled,0);
 assert.ok(g.ball.vz<0);
 a.close();
});
