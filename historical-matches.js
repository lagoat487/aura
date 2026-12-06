(function(root){
  'use strict';
  const fixtures=[
    {id:'classic-salvador',name:'Salvador 2014',team:'Países Bajos',nation:'Netherlands',opponent:'España',rival:'spain',rating:84,minute:28,score:[0,1],goal:'win',coins:720,
      brief:'Vas 0–1 tras el penalti de España. Gana con Países Bajos.',source:'https://inside.fifa.com/en/tournaments/mens/worldcup/2014brazil/news/worldcupathome-revenge-tastes-sweet-for-five-star-oranje'},
    {id:'classic-suwon',name:'Suwon 2002',team:'Uruguay',nation:'Uruguay',opponent:'Senegal',rival:'senegal',rating:78,minute:46,score:[0,3],goal:'draw',coins:890,
      brief:'Arranca el segundo tiempo abajo por tres goles. Iguala con Uruguay.',source:'https://www.fifa.com/es/watch/5PdguT5CP4EGQpIB8GnL7L'},
  ];
  if(typeof module==='object'&&module.exports)module.exports=fixtures;
  else root.AuraHistoricalMatches=fixtures;
})(globalThis);
