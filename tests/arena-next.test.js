'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const N=require('../arena-next-100'),model=require('../assets/models/arena-100'),T=require('../vendor/three.min'),Match=require('../match-engine');
test('the Blender arena is a finite, complete mesh and leaves the playing surface clear',()=>{
 assert.equal(model.source,'Blender 4.3');assert.equal(model.positions.length,model.normals.length);assert.ok(model.indices.length/3>10000);
 assert.equal(model.groups.reduce((n,g)=>n+g[1],0),model.indices.length);
 assert.ok(model.indices.every(i=>i<model.positions.length/3));assert.ok(model.positions.every(Number.isFinite));assert.ok(model.normals.every(Number.isFinite));
 for(let i=0;i<model.positions.length;i+=3){const [x,y,z]=model.positions.slice(i,i+3);assert.ok(y>=0);assert.ok(Math.abs(x)>53||Math.abs(z)>35,'stadium geometry must not intrude onto the pitch');}
});
test('the M5 rendering budget caps pixels on Retina and 4K displays and the close cameras remain finite at corners',()=>{
 for(const [w,h] of [[1470,956],[2560,1600],[3840,2160],[7680,4320]])for(const quality of ['high','ultra']){const ratio=N.budget(quality,w,h,2);assert.ok(w*h*ratio*ratio<=(quality==='high'?2400000:3600000)+.01);}
 for(const half of [1,2])for(const x of [-53,0,53])for(const z of [-35,0,35])for(const aspect of [.45,1,1.78,3])for(const mode of ['stadium','broadcast','tele']){const frame=N.cameraFrame({ball:{x,z,vx:20},half},mode,aspect,false);assert.ok([...frame.position,...frame.target,frame.fov].every(Number.isFinite));assert.ok(frame.position[1]>7);}
 assert.equal(N.cameraFrame({},'tactical',1.78,false),null);assert.equal(N.cameraFrame({},'stadium',1.78,true),null);
});
test('the active renderer builds Arena Next, 22 animated humans and four floodlights, then disposes the scene',()=>{
 const grad={addColorStop(){}};const ctx=new Proxy({createLinearGradient:()=>grad,createRadialGradient:()=>grad,createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})},{get:(o,k)=>k in o?o[k]:()=>{}});
 const canvas=()=>({width:1,height:1,getContext:()=>ctx,setAttribute(){},remove(){}});let latest,disposed=0;
 class Renderer{constructor(){this.domElement=canvas();this.shadowMap={};this.capabilities={getMaxAnisotropy:()=>4};}setPixelRatio(){}setSize(){}render(s,c){latest=s;s.updateMatrixWorld(true);c.updateMatrixWorld(true);}dispose(){disposed++;}forceContextLoss(){}}
 const c=vm.createContext({THREE:{...T,WebGLRenderer:Renderer},AuraNext:N,AuraArenaMesh100:model,AuraHumanMesh:require('../assets/models/footballer-mesh'),AuraFaces:require('../match-faces-98'),AuraFaceMasks:require('../match-face-masks-99'),AuraHairDetail:require('../assets/models/hair-detail-101'),AuraCurlMesh:require('../assets/models/curly-hair-96'),document:{createElement:canvas}});
 for(const file of ['arena-next-100.js','match-look-99.js','match-presentation-96.js','match-graphics-99.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),c);
 const team=id=>({id,name:id,players:Match.SHAPE.map((p,i)=>({id:id+i,name:id+i,pos:p[0],overall:80}))});c.game=Match.create({home:team('a'),away:team('b'),seed:10});Object.assign(c.game.players[9],{id:'real:277643',name:'Lamine Yamal',real:true});c.container={clientWidth:1470,clientHeight:956,appendChild(){}};
 vm.runInContext("g=AuraGraphics.create(container,{quality:'high',stadium:'sunset'});g.render(game,'stadium',100)",c);
 assert.ok(latest.getObjectByName('arena-next-blender'));assert.equal(latest.getObjectsByProperty('name','arena-next-floodlight').length,4);assert.equal(latest.getObjectsByProperty('isSkinnedMesh',true).length,22);
 for(const body of latest.getObjectsByProperty('isSkinnedMesh',true)){assert.equal(body.skeleton.bones[4].scale.x,1.08);body.skeleton.update();assert.ok(body.skeleton.boneMatrices.every(Number.isFinite));}
 const lamine=latest.getObjectByName('player:real:277643');assert.ok(lamine);assert.equal(lamine.getObjectByName('photo-face-mask:real:277643'),undefined);const body=lamine.getObjectsByProperty('isSkinnedMesh',true)[0];assert.ok(body.material.some(m=>m.name==='portrait-face:lamine'&&m.isMeshPhysicalMaterial));assert.ok(lamine.getObjectByName('curly-hair').geometry.getAttribute('position').count>9000);
 vm.runInContext('g.dispose()',c);assert.equal(disposed,1);
});

test('the match camera widens and leads a long pass without shifting during possession',()=>{
 const live=require('../arena-next-101');
 for(const mode of ['stadium','broadcast','tele']){
  const frame={players:[{x:23,z:-21}],ball:{x:0,z:0,vx:20,owner:null},half:1,passTarget:0};
  const pass=live.cameraFrame(frame,mode,16/9,false),base=live.cameraFrame({...frame,passTarget:null},mode,16/9,false);
  assert.ok(pass.fov>base.fov);
  assert.ok(pass.target[0]>base.target[0]&&pass.target[2]<base.target[2]);
  assert.ok(pass.position[1]>base.position[1]);
  assert.deepEqual(live.cameraFrame({...frame,ball:{...frame.ball,owner:0}},mode,16/9,false),base);
 }
});

test('fluid graphics use one reduced mesh for distant players and full geometry in portraits',()=>{
 const grad={addColorStop(){}},ctx=new Proxy({createLinearGradient:()=>grad,createRadialGradient:()=>grad},{get:(o,k)=>k in o?o[k]:()=>{}});
 const canvas=()=>({width:1,height:1,getContext:()=>ctx,setAttribute(){},remove(){}});
 let scene;
 class Renderer{
  constructor(){this.domElement=canvas();this.shadowMap={};this.capabilities={getMaxAnisotropy:()=>4};}
  setPixelRatio(){}setSize(){}
  render(value){scene=value;scene.updateMatrixWorld(true);}
  dispose(){}forceContextLoss(){}
 }
 const c=vm.createContext({THREE:{...T,WebGLRenderer:Renderer},AuraNext:require('../arena-next-101'),
  AuraArenaMesh100:model,AuraHumanMesh:require('../assets/models/footballer-mesh'),
  AuraFrameBudget:require('../match-performance-102'),document:{createElement:canvas}});
 for(const file of ['match-presentation-101.js','match-graphics-101.js']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),c);
 }
 const squad=id=>({id,name:id,players:Match.SHAPE.map(([pos],i)=>({id:id+i,name:id+i,pos,overall:80}))});
 c.game=Match.create({home:squad('a'),away:squad('b'),seed:27});c.container={clientWidth:1280,clientHeight:720,appendChild(){}};
 vm.runInContext("const g=AuraGraphics.create(container,{quality:'fluid'});g.render(game,'tactical',100)",c);
 const actors=scene.getObjectsByProperty('isSkinnedMesh',true);
 const controlled=scene.getObjectByName('player:'+c.game.players[c.game.controlled].id);
 const detailed=controlled.getObjectByProperty('isSkinnedMesh',true);
 assert.ok(Array.isArray(detailed.material));
 const distant=actors.filter(body=>!Array.isArray(body.material));
 assert.ok(distant.length>=15);
 for(const body of distant){
  assert.ok(body.geometry.index.count<detailed.geometry.index.count*.05);
  assert.ok(body.material.vertexColors);
  body.skeleton.update();
  assert.ok(body.skeleton.boneMatrices.every(Number.isFinite));
 }
 vm.runInContext("g.render(game,'portrait',117)",c);
 assert.ok(Array.isArray(detailed.material));
 assert.equal(controlled.visible,true);
 assert.equal(actors.filter(body=>body.parent.visible).length,1);
 vm.runInContext('g.dispose()',c);
});
