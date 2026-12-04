(function(root){
  'use strict';
  const revision=(club,username)=>club?.adminAdjustmentProfile===username?club.adminAdjustmentRevision??0:0;
  function apply(club,commands,removePlayer,username){
    if(!club)return null;
    const after=revision(club,username);
    let next=null,removed=0;
    for(const {number,kind,value} of commands){
      if(!Number.isSafeInteger(number)||number<=(next?.adminAdjustmentRevision??after))continue;
      if(kind==='coins'&&Number.isSafeInteger(value)&&value>0&&value<=1e12){
        next??=structuredClone(club);
        next.coins=Math.max(0,next.coins-value);
      }else if(kind==='player'&&typeof value==='string'){
        next??=structuredClone(club);
        if(removePlayer(next,value))removed++;
      }else break;
      next.adminAdjustmentProfile=username;
      next.adminAdjustmentRevision=number;
    }
    return next?{club:next,removed,deducted:club.coins-next.coins}:null;
  }
  const api={apply,revision};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.AuraProfileAdjustments=api;
})(globalThis);
