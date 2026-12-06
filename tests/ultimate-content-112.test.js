"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
const vm=require("node:vm");
const U=require("../ultimate-team-99-cleanstart");
const Save=require("../ultimate-save-99-starter80");
const Content=require("../ultimate-content-112");
const Squad=require("../squad");
const Portraits=require("../portraits");

const positions=Squad.formations["4-3-3"].map(([pos])=>pos);
const roster=positions.concat(positions).map((pos,i)=>({
  id:"real:"+String(400000+i),name:"Jugador inicial "+i,pos,overall:76,
  nationality:"France",leagueId:"france",club:"france-start",age:22,real:true,
}));
const packPool=[...roster,...Array.from({length:26},(_,i)=>({
  id:"real:"+String(410000+i),name:"Jugador de sobre "+i,pos:positions[i%11],
  overall:Math.min(91,75+i),nationality:"Spain",real:true,
}))];
const club=()=>U.create(roster,"all","Club de prueba");
const store=()=>{
  const items=new Map();
  return {getItem:key=>items.get(key)??null,setItem:(key,value)=>items.set(key,value)};
};
const roundTrip=(club,tab="sbc")=>Save.unpack(Save.pack({version:2,club,tab,matchToken:11}));

const nationalities=["France","Spain","Germany","Italy","Brazil","Netherlands"];
const roles={keeper:"POR",defense:"DFC",midfield:"MC",attack:"DC"};
function squadFor(id,def){
  const slots=def.chemistry?positions:Object.entries(def.roles||{}).flatMap(([role,n])=>Array(n).fill(roles[role]));
  const nationSpan=def.nations||1;
  const leagueSpan=def.leagues||1;
  return Array.from({length:def.count},(_,i)=>{
    const nationGroup=i<def.count-nationSpan+1?0:i-(def.count-nationSpan);
    const leagueGroup=i<def.count-leagueSpan+1?0:i-(def.count-leagueSpan);
    return {id:id+":"+i,name:"Reserva "+i,pos:slots[i]||positions[i],
      overall:Math.max(def.average,def.high?.rating||0),
      nationality:def.nationality||nationalities[nationGroup],leagueId:"league"+leagueGroup,
      club:"club"+i%Math.max(def.clubs||1,leagueSpan),age:22,real:true};
  });
}

test("the 50 new DCP each deliver their defined pack or player once and preserve the starting XI",()=>{
  assert.equal(Object.keys(Content.challenges).length,50);
  for(const group of Object.keys(Content.groups)){
    assert.equal(Object.values(Content.challenges).filter(def=>def.group===group).length,10);
  }
  for(const [id,def] of Object.entries(Content.challenges)){
    const u=club(),reserves=squadFor(id,def),ids=reserves.map(p=>p.id);
    const before=structuredClone(u);
    u.owned.push(...reserves);
    const preview=U.sbcPreview(u,id,ids);
    assert.equal(preview.ok,true,id+" "+JSON.stringify(preview.checks));
    const result=U.submitSBC(u,id,ids,packPool,()=>.4);
    assert.ok(result.ok,id);
    assert.deepEqual(u.xi,before.xi);
    assert.equal(u.coins,before.coins);
    assert.equal(u.sbcs,1);
    assert.ok(ids.every(cardId=>!u.owned.some(p=>p.id===cardId)));
    if(result.kind==="player"){
      assert.equal(result.cards[0].id,Content.players[id].cardId);
      assert.equal(result.cards[0].overall,Content.players[id].overall);
      assert.equal(Portraits.identity(result.cards[0]),Content.players[id].playerId);
    }else{
      const reward=U.packs[def.reward];
      assert.equal(result.cards.length,reward.count);
      assert.ok(result.cards.every(p=>p.overall>=reward.min&&p.overall<=reward.max&&!p.tradeable),id);
    }
    const saved=roundTrip(u).club;
    assert.equal(U.sbcCompleted(saved,id),true);
    assert.equal(U.sbcPreview(saved,id,ids).completed,true);
    assert.deepEqual(saved,u);
  }
});

test("DCP check live ratings, players' identities and chemistry and leave all cards when a reward cannot be drawn",()=>{
  const u=club(),id="dcp112-constelacion-final",def=Content.challenges[id];
  const eligible=squadFor(id,def),ids=eligible.map(p=>p.id);
  u.owned.push(...eligible);
  assert.ok(U.sbcPreview(u,id,ids).checks.every(rule=>rule.met));
  assert.equal(U.sbcPreview(u,id,[...ids.slice(0,-1),u.xi[0]]).ok,undefined);
  const changed=structuredClone(u);
  changed.owned.at(-1).originalId=eligible[0].id;
  const repeated=U.sbcPreview(changed,id,ids);
  assert.equal(repeated.ok,false);
  assert.equal(repeated.checks.find(rule=>rule.label==="Futbolistas distintos").value,10);
  changed.owned.at(-1).originalId=undefined;
  for(const [i,p] of changed.owned.slice(-11).entries()){
    p.nationality="País "+i;p.leagueId="league"+i;p.club="club"+i;p.overall=82;
  }
  const unlinked=U.sbcPreview(changed,id,ids);
  assert.equal(unlinked.ok,false);
  assert.equal(unlinked.checks.find(rule=>rule.label==="GRL media").value,82);
  assert.equal(unlinked.checks.find(rule=>rule.label.includes("Química")).value,0);
  const packId="dcp112-primer-toque",spares=squadFor(packId,Content.challenges[packId]);
  u.owned.push(...spares);
  const snapshot=structuredClone(u);
  assert.ok(U.draw(u,packPool,"dcp-75").error);
  assert.ok(U.submitSBC(u,packId,spares.map(p=>p.id),[]).error);
  assert.deepEqual(u,snapshot);
});

test("all 45 cards in the 15 collections charge their own exact price, preserve identity and stay bought after reload",()=>{
  const u=club(),before=structuredClone(u);
  const offers=Content.promotions.flatMap(edition=>edition.items);
  assert.equal(Content.promotions.length,15);
  assert.ok(Content.promotions.every(edition=>edition.items.length===3));
  assert.equal(new Set(offers.map(p=>p.playerId)).size,45);
  assert.equal(Math.min(...offers.map(p=>p.price)),30_000_000);
  assert.equal(Math.max(...offers.map(p=>p.price)),170_000_000);
  assert.ok(offers.every(p=>p.overall>=88&&p.overall<=97));
  const one=offers.find(p=>p.price===30_000_000);
  u.coins=15_000_000;
  assert.ok(U.buyEdition(u,one.id).error);
  assert.deepEqual(u,{...before,coins:15_000_000});
  u.coins=offers.reduce((total,p)=>total+p.price,0);
  u.played=21;
  for(const offer of offers){
    const balance=u.coins;
    assert.ok(U.buy(u,U.promotionCard(offer.id)).error);
    const bought=U.buyEdition(u,offer.id);
    assert.ok(bought.ok,offer.id);
    assert.equal(U.marketPrice(u,bought.player),offer.price);
    assert.equal(u.coins,balance-offer.price);
    assert.equal(bought.player.originalId,"real:"+offer.playerId);
    assert.equal(Portraits.identity(bought.player),offer.playerId);
  }
  assert.equal(u.coins,0);
  assert.deepEqual(u.xi,before.xi);
  assert.deepEqual(u.owned.slice(0,before.owned.length),before.owned);
  const restored=roundTrip(u,"promotions");
  assert.equal(restored.tab,"promotions");
  assert.deepEqual(restored.club,u);
  const reloaded=restored.club;
  reloaded.owned=reloaded.owned.filter(p=>p.id!==one.id);
  reloaded.coins=one.price;
  const saved=structuredClone(reloaded);
  assert.ok(U.buyEdition(reloaded,one.id).error);
  assert.deepEqual(reloaded,saved);
});

test("all collections and DCP render together, with working purchases and rewards",()=>{
  const u=club(),id="dcp112-primer-toque",offer=Content.promotions[0].items[0];
  const copies=squadFor(id,Content.challenges[id]),storage=store();
  u.owned.push(...copies);u.coins=offer.price;
  assert.ok(Save.save(storage,{version:2,club:u,tab:"home",matchToken:0}));
  let rendered="",modal=null;
  const notifications=[];
  const app=vm.createContext({
    AuraUT:U,AuraUTContent112:Content,AuraUTSave:Save,AuraSquad:Squad,AuraPortraits:Portraits,
    AuraEvolution:{pool:()=>packPool},Competitions:{definitions:[]},World:{getStats:()=>({players:packPool.length})},clubs:[],
    localStorage:storage,document:{getElementById:()=>null},
    notify:text=>notifications.push(text),openModal:(title,body)=>{modal={title,body};},closeModal:()=>{modal=null;},
  });
  vm.runInContext(readFileSync(require.resolve("../ultimate-ui-99-starter80"),"utf8")+";globalThis.UI=AuraUTUI",app);
  app.UI.bindRender(()=>{rendered=app.UI.render();});
  const click=dataset=>app.UI.handleClick({dataset});
  click({utTab:"promotions"});
  assert.match(rendered,/Órbita Cero/);
  assert.match(rendered,/Horizonte Cuántico/);
  assert.equal((rendered.match(/class="ut-edition-display"/g)||[]).length,15);
  assert.equal((rendered.match(/class="ut-edition-offer"/g)||[]).length,45);
  click({ut:"edition-review",player:offer.id});
  assert.match(modal.title,/CONFIRMAR FICHAJE/);
  assert.match(modal.body,/164\.000\.000 monedas/);
  const set=storage.setItem;
  storage.setItem=()=>{throw Error("storage quota");};
  click({ut:"edition-confirm",player:offer.id});
  assert.equal(app.UI.getClub().coins,offer.price);
  assert.match(notifications.at(-1),/conserva las cartas y las monedas/);
  storage.setItem=set;
  click({ut:"edition-confirm",player:offer.id});
  assert.equal(Save.load(storage).snapshot.club.coins,0);
  assert.match(rendered,/Comprada/);
  click({utTab:"sbc"});
  assert.match(rendered,/Primer toque/);
  assert.match(rendered,/Constelación final/);
  assert.equal((rendered.match(/data-ut-sbc="/g)||[]).length,60);
  assert.doesNotMatch(rendered,/id="ut-dcp-builder"/);
  click({utSbc:id});
  assert.match(rendered,/Primer toque/);
  assert.match(rendered,/GRL media/);
  for(const player of copies)click({ut:"sbc-pick",uid:player.id});
  click({ut:"sbc-review"});
  assert.match(modal.body,/Doble 75\+/);
  click({ut:"sbc-confirm"});
  assert.match(modal.title,/SOBRE ABIERTO/);
  assert.ok(Save.load(storage).snapshot.club.sbcCompleted.includes(id));
  assert.match(rendered,/DCP COMPLETADO/);
});

test("a squad meeting the old rating cannot complete a new DCP at its higher rating",()=>{
  const u=club(),id="dcp112-primer-toque",def=Content.challenges[id];
  const cards=squadFor(id,def).map(card=>({...card,overall:69}));
  const ids=cards.map(card=>card.id);
  u.owned.push(...cards);
  const original=structuredClone(u);
  assert.equal(def.average,71);
  assert.equal(U.sbcPreview(u,id,ids).ok,false);
  assert.ok(U.submitSBC(u,id,ids,packPool).error);
  assert.deepEqual(u,original);
  u.sbcCompleted=[id];
  assert.equal(U.sbcCompleted(roundTrip(u).club,id),true);
});

test("each public entry loads the 11.2 content before Ultimate Team and includes its stylesheet",()=>{
  for(const page of ["index.html","mobile.html","play.html"]){
    const markup=readFileSync(require.resolve("../"+page),"utf8");
    assert.match(markup,/ultimate-content-112\.css\?v=11\.2-catalogo/);
    assert.ok(markup.indexOf("ultimate-content-112.js")<markup.indexOf("ultimate-team-99-cleanstart.js?v=11.2"));
    assert.ok(markup.indexOf("ultimate-team-99-cleanstart.js?v=11.2")<markup.indexOf("ultimate-ui-99-starter80.js?v=11.2"));
  }
});
