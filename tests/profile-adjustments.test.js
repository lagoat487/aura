'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Adjustments=require('../profile-adjustments-104');

test('a targeted deduction and player withdrawal persist together and replay only for another profile',()=>{
  const original={coins:120,players:['reserve','starter']};
  const commands=[{number:1,kind:'coins',value:200},{number:2,kind:'player',value:'starter'}];
  const remove=(club,player)=>{
    const index=club.players.indexOf(player);
    if(index<0)return false;
    club.players.splice(index,1);
    return true;
  };
  const result=Adjustments.apply(original,commands,remove,'emilio_fc');
  assert.deepEqual(result.club.players,['reserve']);
  assert.equal(result.club.coins,0);
  assert.equal(result.club.adminAdjustmentRevision,2);
  assert.equal(result.removed,1);
  assert.equal(result.deducted,120);
  assert.deepEqual(original,{coins:120,players:['reserve','starter']});
  const reloaded=JSON.parse(JSON.stringify(result.club));
  reloaded.coins=50;
  assert.equal(Adjustments.apply(reloaded,commands,remove,'emilio_fc'),null);
  assert.equal(Adjustments.revision(reloaded,'another_club'),0);
  const restored=Adjustments.apply(reloaded,[{number:3,kind:'undo',value:1},{number:4,kind:'credit',value:10}],remove,'emilio_fc');
  assert.equal(restored.club.coins,180);
  assert.equal(restored.credited,130);
  assert.equal(Adjustments.apply(restored.club,[{number:3,kind:'undo',value:1}],remove,'emilio_fc'),null);
});
