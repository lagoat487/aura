(function(root){
  'use strict';
  const revision=(club,username)=>club&&club.adminAdjustmentProfile===username?club.adminAdjustmentRevision??0:0;
  function apply(club,commands,removePlayer,username,restorePlayer){
    if(!club)return null;
    const after=revision(club,username);
    let next=null,removed=0,restored=0;
    const receipts=club.adminAdjustmentProfile===username&&Array.isArray(club.adminAdjustmentReceipts)?structuredClone(club.adminAdjustmentReceipts):[];
    for(const {number,kind,value} of commands){
      if(!Number.isSafeInteger(number)||number<=(next?.adminAdjustmentRevision??after))continue;
      if((kind==='coins'||kind==='credit')&&Number.isSafeInteger(value)&&value>0&&value<=1e12){
        next??=structuredClone(club);
        const before=next.coins;
        next.coins=Math.min(1e12,Math.max(0,before+(kind==='credit'?value:-value)));
        receipts.push({number,coins:next.coins-before});
      }else if(kind==='player'&&typeof value==='string'){
        next??=structuredClone(club);
        const player=removePlayer(next,value);
        if(player){removed++;receipts.push({number,player});}
      }else if(kind==='undo'&&Number.isSafeInteger(value)){
        const receipt=receipts.find(item=>item.number===value&&!item.restored);
        const candidate=next??structuredClone(club);
        if(receipt){
          if(typeof receipt.coins==='number')candidate.coins=Math.min(1e12,Math.max(0,candidate.coins-receipt.coins));
          else if(receipt.player){
            if(!restorePlayer?.(candidate,receipt.player))break;
            restored++;
          }
          receipt.restored=true;
        }
        next=candidate;
      }else break;
      next.adminAdjustmentProfile=username;
      next.adminAdjustmentRevision=number;
      next.adminAdjustmentReceipts=receipts.slice(-40);
    }
    return next?{club:next,removed,restored,deducted:Math.max(0,club.coins-next.coins),credited:Math.max(0,next.coins-club.coins)}:null;
  }
  const api={apply,revision};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.AuraProfileAdjustments=api;
})(globalThis);
