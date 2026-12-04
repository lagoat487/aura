'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');

test('AURA accepts a name typed with spaces and accents and opens the current save when registration succeeds',async()=>{
  const listeners={},field={value:' @José Manuel ',addEventListener:(event,fn)=>listeners[event]=fn};
  const button={disabled:false},status={textContent:''},label={hidden:true};
  const form={querySelector:selector=>({input:field,button,'[role="status"]':status}[selector]),addEventListener:(event,fn)=>listeners[event]=fn};
  const dialog={querySelector:()=>form,addEventListener(){},showModal(){this.open=true;},close(){this.open=false;},setAttribute(){}};
  const rows=new Map(),requests=[];
  const context=vm.createContext({
    localStorage:{getItem:key=>rows.get(key)??null,setItem:(key,value)=>rows.set(key,value),removeItem:key=>rows.delete(key)},
    document:{querySelectorAll:()=>[label],createElement:()=>dialog,body:{append(){}},hidden:false},
    window:{addEventListener(){}},AuraLiveService:{feed:'https://api.example/api/feed'},URL,AbortController,setTimeout,clearTimeout,setInterval(){},
    crypto:{getRandomValues:array=>array.fill(1)},
    async fetch(url,options){requests.push({url:url.href,body:JSON.parse(options.body)});return {ok:true,json:async()=>({username:'jose_manuel'})};},
  });
  vm.runInContext(fs.readFileSync(require.resolve('../player-profile-104.js'),'utf8'),context);
  assert.equal(dialog.open,true);
  listeners.input();
  assert.equal(status.textContent,'Tu usuario será @jose_manuel');
  await listeners.submit({preventDefault(){}});
  assert.equal(dialog.open,false);
  assert.equal(context.AuraProfiles.username(),'jose_manuel');
  assert.equal(label.hidden,false);
  assert.equal(requests[0].url,'https://api.example/api/profile/register');
  assert.equal(requests[0].body.username,'jose_manuel');
  assert.equal(JSON.parse(rows.get('aura-profile-v1')).username,'jose_manuel');
});
