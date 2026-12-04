'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const Live=require('../live-events-99-promos'),Clean=require('../clean-start-starter80-99');
const Save=require('../ultimate-save-99-starter80'),UT=require('../ultimate-team-99-cleanstart');
const script=fs.readFileSync(require.resolve('../live-events-ui-99-promos'),'utf8');
const response=payload=>({ok:true,text:async()=>JSON.stringify(payload)});
const settle=()=>new Promise(resolve=>setImmediate(resolve));
const empty=revision=>({version:1,revision,event:null,announcements:[],gifts:[]});

function runtime(respond){
  const model={...UT},timers=[],seen=[],requests=[],accepted=[],elements=[];
  Clean.install(model,{}, {}, Save,{});
  function node(){
    return {append(){},setAttribute(){},addEventListener(){},querySelector(){return null;}};
  }
  const body={append(child){elements.push(child);}},club={coins:110};
  const context={
    document:{body,createElement:node,querySelector:()=>null,addEventListener(){}},
    window:{addEventListener(){},dispatchEvent(event){seen.push(event.type);}},
    CustomEvent:class {constructor(type){this.type=type;}},
    AuraLiveEvents:Live,AuraUT:model,AuraUTUI:{pool:()=>[],getClub:()=>club,setPromotions:feed=>accepted.push(feed)},
    AuraLiveService:{feed:'https://admin.example.site/api/feed'},AbortSignal,
    fetch:async(url,options)=>{requests.push({url,options});return respond(url);},
    setInterval:(fn,delay)=>timers.push({fn,delay}),
  };
  vm.runInNewContext(script,context);
  return {seen,requests,accepted,model,club,refresh:timers.find(timer=>timer.delay===5000).fn,
    banner:elements.find(e=>e.id==='aura-coins-live')};
}

test('the hosted game reads the live panel and applies all three temporary commands',async()=>{
  const start=Date.now()-1000;
  const cue=(id,duration)=>({id,startsAt:new Date(start).toISOString(),endsAt:new Date(start+duration).toISOString()});
  let feed={...empty(10),coinBoost:cue('coins',60000),musicCue:cue('music',900000),fireworksCue:cue('fireworks',60000)};
  const r=runtime(()=>response(feed));
  await settle();
  try{
    assert.equal(r.requests.length,1);
    assert.match(r.requests[0].url,/^https:\/\/admin\.example\.site\/api\/feed\?/);
    assert.equal(r.requests[0].options.credentials,'omit');
    assert.deepEqual(r.seen,['aura-live-music','aura-live-fireworks']);
    assert.equal(r.banner.hidden,false);
    assert.equal(r.model.canAfford(r.club,5000),true);
    assert.equal(r.club.coins,110);

    r.refresh();
    await settle();
    assert.equal(r.seen.length,2);
    feed=empty(11);r.refresh();await settle();
    assert.equal(r.banner.hidden,true);
    assert.equal(r.model.canAfford(r.club,5000),false);
    assert.equal(r.club.coins,110);
  }finally{r.model.setLiveCoinBoost(null);}
});

test('the offline copy never starts commands or overrides the recovered live feed',async()=>{
  const startsAt=new Date(Date.now()-500).toISOString(),endsAt=new Date(Date.now()+3000).toISOString();
  let online=false;
  const r=runtime(url=>{
    if(url.startsWith('./'))return response({...empty(500),fireworksCue:{id:'offline',startsAt,endsAt}});
    if(!online)return {ok:false};
    return response({...empty(2),fireworksCue:{id:'live',startsAt,endsAt}});
  });
  await settle();
  assert.equal(r.accepted[0].revision,500);
  assert.deepEqual(r.seen,[]);
  online=true;r.refresh();await settle();
  assert.equal(r.accepted.at(-1).revision,2);
  assert.deepEqual(r.seen,['aura-live-fireworks']);
  online=false;r.refresh();await settle();
  assert.equal(r.accepted.at(-1).revision,2);
  assert.equal(r.requests.filter(req=>req.url.startsWith('./')).length,1);
});
