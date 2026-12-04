(function(root){
  'use strict';
  const key='aura-match-commentary';
  const moments={
    es:{start:'Comienza el partido.',goal:'¡Gol de {team}!',save:'Buena intervención del portero.',woodwork:'El balón pega en la madera.',halftime:'Termina la primera parte.',end:'Final del partido.',penalty:'El árbitro señala penal.',red:'Tarjeta roja.',corner:'Saque de esquina.'},
    en:{start:'The match is underway.',goal:'Goal for {team}!',save:'A good save by the keeper.',woodwork:'Off the woodwork!',halftime:'That is half time.',end:'The final whistle goes.',penalty:'The referee awards a penalty.',red:'The referee shows a red card.',corner:'A corner kick.'},
  };
  const languages=[['off','Desactivados'],['es','Español'],['en','English']];
  const valid=value=>languages.some(([id])=>id===value);
  function preference(storage){
    try{const value=(storage??root.localStorage)?.getItem(key);return valid(value)?value:'off';}catch{return 'off';}
  }
  function setPreference(value,storage){
    if(!valid(value))return;
    try{(storage??root.localStorage)?.setItem(key,value);}catch{}
  }
  function phrase(language,event,teams){
    const type=event.type==='foul'&&event.penalty?'penalty':event.type==='parry'||event.type==='claim'?'save':event.type;
    const text=moments[language]?.[type];
    return text?.replace('{team}',teams[event.team]||teams[0]||'AURA')??'';
  }
  function create(teams,language=preference()){
    const speech=root.speechSynthesis,Utterance=root.SpeechSynthesisUtterance;
    let last=-Infinity,active=null;
    function play(event,now=Date.now()){
      const text=phrase(language,event,teams),priority=['goal','halftime','end','penalty','red'].includes(event.type);
      if(!speech||!Utterance||!text||(!priority&&now-last<4300))return;
      if(active&&priority)speech.cancel();
      if(speech.speaking&&!priority)return;
      const entry=new Utterance(text);
      entry.lang=language==='en'?'en-US':'es-EC';
      entry.rate=1.04;entry.volume=.75;
      entry.onend=entry.onerror=()=>{if(active===entry)active=null;};
      last=now;active=entry;speech.speak(entry);
    }
    return {play,stop(){if(active)speech?.cancel();active=null;}};
  }
  const api={languages,phrase,preference,setPreference,create};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.AuraMatchCommentary=api;
})(globalThis);
