/* Frame pacing is separate from football simulation and input polling. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.AuraFrameBudget=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';

  function gate(hz=60){
    const cadence=1000/hz;
    let last=null,deadline=0;
    return now=>{
      if(!Number.isFinite(now)||now===last)return false;
      if(last===null||now<last||now-last>250){
        last=now;deadline=now+cadence;return true;
      }
      // Tolerate browser timestamp rounding without accumulating a missed frame.
      const ahead=now+.65-deadline;
      if(ahead<0)return false;
      deadline+=(1+Math.floor(ahead/cadence))*cadence;
      last=now;
      return true;
    };
  }

  function adaptiveResolution(){
    let scale=1,slow=0,stable=0;
    return {
      sample(ms){
        if(!Number.isFinite(ms)||ms<=0||ms>750){slow=stable=0;return scale;}
        if(ms>18.8){slow+=Math.min(ms,50);stable=0;}
        else{
          slow=Math.max(0,slow-ms*2);
          stable=ms<17.8?stable+ms:0;
        }
        if(slow>=480&&scale>.60){
          scale=Math.max(.60,Math.round(scale*.88*100)/100);
          slow=stable=0;
        }else if(stable>=4600&&scale<1){
          scale=Math.min(1,Math.round((scale+.06)*100)/100);
          slow=stable=0;
        }
        return scale;
      },
      get scale(){return scale;},
    };
  }

  return {gate,adaptiveResolution};
});
