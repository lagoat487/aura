(function(root){
  'use strict';
  const profiles={
    balanced:{label:'Equilibrado',rounding:.5,discipline:1},
    strict:{label:'Estricto',rounding:.45,discipline:1.25},
    lenient:{label:'Deja jugar',rounding:.65,discipline:.7},
  };
  function decidePenalty(x,z,direction,profile='balanced'){
    const step=(profiles[profile]??profiles.balanced).rounding;
    const inside=(tx,tz)=>tx*direction>=36&&Math.abs(tz)<=20.16;
    const official=inside(Math.round(x/step)*step,Math.round(z/step)*step);
    const exact=inside(x,z);
    const close=Math.abs(x*direction-36)<=.38&&Math.abs(z)<=20.5||
      Math.abs(Math.abs(z)-20.16)<=.38&&x*direction>=35.62;
    return {official,penalty:close?exact:official,review:close,overturned:close&&exact!==official};
  }
  const api={profiles,decidePenalty};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.AuraMatchReferee=api;
})(globalThis);
