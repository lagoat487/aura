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
  assert.deepEqual(result,{club:{coins:0,players:['reserve'],adminAdjustmentProfile:'emilio_fc',adminAdjustmentRevision:2},removed:1,deducted:120});
  assert.deepEqual(original,{coins:120,players:['reserve','starter']});
  const reloaded=JSON.parse(JSON.stringify(result.club));
  reloaded.coins=50;
  assert.equal(Adjustments.apply(reloaded,commands,remove,'emilio_fc'),null);
  assert.equal(Adjustments.revision(reloaded,'another_club'),0);
});
