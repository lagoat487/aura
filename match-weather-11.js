(function(root){
  'use strict';
  const conditions=Object.freeze({
    clear:Object.freeze({label:'Despejado',visibility:[155,350],light:1,roughness:.87,drag:1,bounce:1}),
    rain:Object.freeze({label:'Lluvia',visibility:[85,220],light:.76,roughness:.40,drag:.82,bounce:.75,sky:0x293848}),
    fog:Object.freeze({label:'Niebla',visibility:[20,105],light:.72,roughness:.79,drag:1,bounce:1,sky:0x647483}),
    snow:Object.freeze({label:'Nieve',visibility:[48,182],light:.84,roughness:.94,drag:1.35,bounce:.63,sky:0x596c83}),
  });
  const modes=Object.freeze([...Object.keys(conditions),'dynamic']);
  function at(mode,elapsed=0,duration=1,seed=0){
    if(mode!=='dynamic')return Object.hasOwn(conditions,mode)?mode:'clear';
    const opening=seed%2===0?'clear':'fog',closing=seed%3===0?'snow':'clear';
    const progress=elapsed/Math.max(1,duration);
    return progress<.27?opening:progress<.69?'rain':closing;
  }
  function playing(game){return at(game?.weather,game?.elapsed,game?.seconds??game?.duration,game?.seed);}
  const api={at,playing,conditions,modes};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.AuraMatchWeather=api;
})(globalThis);
