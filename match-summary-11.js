(function(root){
  'use strict';
  const highlights=new Set(['goal','woodwork','red','review','save','penalty']);
  function record(events,event){
    if(!highlights.has(event.type))return events;
    return [...events.slice(-24),{type:event.type,minute:event.minute,text:event.text}];
  }
  function text(home,away,result,events=[]){
    const lines=[`${home} ${result.home}–${result.away} ${away}`];
    for(const event of events)lines.push(`${event.minute??0}′ ${event.text}`);
    if(result.manOfTheMatch)lines.push('Jugador del partido: '+result.manOfTheMatch.name+' · '+result.manOfTheMatch.rating.toFixed(1));
    return lines.join('\n');
  }
  async function share(body){
    if(root.navigator?.share){
      try{await root.navigator.share({title:'Resumen de AURA',text:body});return 'Resumen compartido.';}
      catch(error){if(error.name==='AbortError')return 'Resumen listo para compartir.';}
    }
    const link=root.document.createElement('a'),url=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));
    link.href=url;link.download='resumen-partido-aura.txt';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
    return 'Resumen descargado.';
  }
  const api={record,text,share};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.AuraMatchSummary=api;
})(globalThis);
