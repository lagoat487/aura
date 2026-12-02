"use strict";
const test=require('node:test'),assert=require('node:assert/strict');
const FPS=require('../match-fps-99');
test('render frame meter reports 60 fps for actual completed frames',()=>{
  const meter=FPS.createMeter();let sample=null;
  for(let n=0;n<=90;n++)sample=meter.push(n*1000/60)||sample;
  assert.ok(sample);assert.equal(sample.fps,60);
  assert.ok(Math.abs(sample.ms-16.7)<.15);
});
test('render frame meter reports 30 fps and ignores duplicate/non-finite callbacks',()=>{
  const meter=FPS.createMeter();let result=null;
  for(let n=0;n<=45;n++)result=meter.push(n*1000/30)||result;
  assert.equal(result.fps,30);assert.equal(meter.push(1500),null);
  assert.equal(meter.push(NaN),null);
  meter.reset();assert.equal(meter.push(5000),null);
});
test('render frame meter handles frame pacing changes rather than returning a fixed estimate',()=>{
  const meter=FPS.createMeter();let result;
  for(let n=0;n<80;n++)result=meter.push(n*1000/40)||result;
  assert.equal(result.fps,40);
  for(let n=0;n<80;n++)result=meter.push(2000+n*1000/20)||result;
  assert.equal(result.fps,20);
});

test('the FPS panel attaches to AuraArena and only counts successful draws',()=>{
 const fs=require('node:fs'),vm=require('node:vm');
 const children=[];
 const panel={append(...items){this.items=items;}};
 const arena={isConnected:true,appendChild(node){children.push(node);}};
 const element=()=>({dataset:{},setAttribute(){},addEventListener(){}});
 const doc={
  body:{},getElementById:()=>arena,addEventListener(){},
  createElement:tag=>tag==='div'?panel:element(),
 };
 const graphics={render:(_game,_camera,now)=>now%40===0,fallback:true,renderScale:.75};
 const context={document:doc,MutationObserver:class {observe(){}},
  AuraArena:{settings:{quality:'fluid'},getSession:()=>({node:arena,graphics})}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../match-fps-99'),'utf8'),context);
 assert.equal(children.length,1);
 for(let now=0;now<=1040;now+=20)graphics.render(null,'stadium',now);
 assert.equal(panel.items[0].textContent,'25 FPS');
 assert.match(panel.items[1].textContent,/Compatible · Objetivo 60 FPS · Resolución 75 %/);
});
