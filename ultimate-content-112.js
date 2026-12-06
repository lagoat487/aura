(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.AuraUTContent112=api;
})(globalThis,function(){
  'use strict';
  const groups={
    foundations:'Fundamentos',nations:'Selecciones',leagues:'Ligas y clubes',squads:'Onces y química',elite:'Élite',
  };
  const rewards={
    'dcp-75':{name:'Doble 75+',min:75,max:91,count:2,dcpOnly:true},
    'dcp-80':{name:'Doble 80+',min:80,max:91,count:2,dcpOnly:true},
    'dcp-82':{name:'Doble 82+',min:82,max:91,count:2,dcpOnly:true},
    'dcp-84':{name:'Doble 84+',min:84,max:91,count:2,dcpOnly:true},
    'dcp-85':{name:'Triple 85+',min:85,max:91,count:3,dcpOnly:true},
    'dcp-86':{name:'Doble 86+',min:86,max:91,count:2,dcpOnly:true},
    'dcp-87':{name:'Triple 87+',min:87,max:91,count:3,dcpOnly:true},
  };
  // Player IDs follow the same linked catalogue as the standard UT cards.
  const award=(playerId,name,pos,nationality,overall)=>({playerId,name,pos,nationality,overall});
  const names={
    foundations:[
      ['primer-toque','Primer toque',3,65,71,'dcp-75'],
      ['banco-plata','Banco de plata',4,65,72,'dcp-75',{max:74}],
      ['puente-oro','Puente al oro',4,65,73,'dcp-75',{high:{rating:75,count:1}}],
      ['cambio-vestuario','Cambio de vestuario',5,65,74,'dcp-75',{clubs:3}],
      ['primer-enlace','Primer enlace',4,65,74,'dcp-80',{sameNation:3}],
      ['linea-cuatro','Línea de cuatro',4,68,74,'dcp-80',{roles:{defense:4}}],
      ['sala-maquinas','Sala de máquinas',5,68,75,'dcp-80',{roles:{midfield:3}}],
      ['frente-ataque','Frente de ataque',5,68,75,'dcp-80',{roles:{attack:3}}],
      ['encuentro-juvenil','Encuentro juvenil',5,68,76,'dcp-80',{young:3}],
      ['transicion','Transición a oro',6,70,78,'dcp-82',{high:{rating:76,count:3}}],
    ],
    nations:[
      ['mitad-mundo','Mitad del Mundo',5,70,76,award('256196','Willian Pacho','DFC','Ecuador',88),{nationality:'Ecuador'}],
      ['futbol-sur','Fútbol del Sur',6,72,79,'dcp-82',{nationality:'Argentina'}],
      ['verde-oro','Verde y oro',6,73,80,'dcp-82',{nationality:'Brasil',roles:{attack:2}}],
      ['futbol-total','Fútbol total',5,70,77,'dcp-80',{nationality:'Países Bajos'}],
      ['cantera-iberica','Cantera ibérica',6,71,79,'dcp-82',{nationality:'España',young:2}],
      ['escuela-francesa','Escuela francesa',6,73,80,'dcp-82',{nationality:'Francia'}],
      ['muro-aleman','Muro alemán',6,72,78,'dcp-82',{nationality:'Alemania',roles:{defense:2}}],
      ['catenaccio','Catenaccio',6,72,78,award('237383','Alessandro Bastoni','DFC','Italia',89),{nationality:'Italia',roles:{defense:2}}],
      ['talento-portugues','Talento portugués',5,72,79,'dcp-82',{nationality:'Portugal'}],
      ['cafe-y-futbol','Café y fútbol',5,70,77,award('241084','Luis Díaz','EI','Colombia',87),{nationality:'Colombia'}],
    ],
    leagues:[
      ['unidad-de-club','Unidad de club',5,68,75,'dcp-80',{sameClub:3}],
      ['cinco-escudos','Cinco escudos',6,70,76,'dcp-80',{clubs:5}],
      ['una-liga','Una liga, muchas banderas',6,70,77,'dcp-82',{sameLeague:4,nations:3}],
      ['puente-doble','Puente entre ligas',6,71,77,'dcp-82',{leagues:2}],
      ['gira-continental','Gira continental',7,71,78,'dcp-82',{leagues:3,nations:3}],
      ['dos-bloques','Dos bloques',8,72,79,'dcp-82',{sameLeague:4,leagues:2}],
      ['vitrina-de-clubes','Vitrina de clubes',8,72,80,'dcp-84',{clubs:6,high:{rating:80,count:2}}],
      ['banderas','Cruce de banderas',8,72,80,'dcp-84',{nations:5,leagues:3}],
      ['camino-al-derbi','Camino al derbi',9,74,81,'dcp-84',{sameLeague:5,sameClub:2}],
      ['gira-global','Gira global',10,73,82,'dcp-84',{leagues:4,nations:6}],
    ],
    squads:[
      ['once-basico','Once equilibrado',11,68,76,'dcp-82',{roles:{keeper:1,defense:4,midfield:3,attack:3},unique:true}],
      ['salida-corta','Salida en corto',11,70,78,'dcp-84',{chemistry:12,unique:true}],
      ['presion-alta','Presión alta',11,71,80,'dcp-84',{chemistry:14,unique:true,roles:{keeper:1,midfield:3,attack:3}}],
      ['bloque-compacto','Bloque compacto',11,72,80,'dcp-84',{chemistry:15,unique:true,roles:{keeper:1,defense:4}}],
      ['los-del-barrio','Los del barrio',11,71,79,'dcp-84',{chemistry:16,sameNation:5,unique:true}],
      ['equipo-de-futuro','Equipo de futuro',11,70,79,award('272834','João Neves','MC','Portugal',88),{young:5,unique:true,chemistry:12}],
      ['constelacion','Constelación de clubes',11,72,81,'dcp-84',{clubs:6,chemistry:12,unique:true}],
      ['socios-de-gol','Socios de gol',11,72,82,'dcp-85',{roles:{keeper:1,midfield:3,attack:3},unique:true,high:{rating:82,count:3}}],
      ['once-internacional','Once internacional',11,74,83,'dcp-85',{leagues:3,nations:5,chemistry:12,unique:true}],
      ['vestuario-conectado','Vestuario conectado',11,75,84,'dcp-85',{chemistry:20,unique:true}],
    ],
    elite:[
      ['club-83','Club 83',6,75,85,'dcp-84'],
      ['oro-competitivo','Oro competitivo',7,76,85,'dcp-84',{high:{rating:85,count:2}}],
      ['rango-84','Rango 84',8,77,86,'dcp-85',{leagues:2}],
      ['defensa-premium','Defensa premium',7,78,86,award('239818','Rúben Dias','DFC','Portugal',91),{roles:{keeper:1,defense:4}}],
      ['control-85','Control 85',9,79,87,'dcp-85',{roles:{midfield:4}}],
      ['estrellas-de-liga','Estrellas de liga',9,79,87,'dcp-86',{sameLeague:5,high:{rating:86,count:3}}],
      ['once-86','Once 86',11,79,88,'dcp-86',{high:{rating:86,count:4},unique:true}],
      ['comando-de-elite','Comando de élite',11,80,88,award('239053','Federico Valverde','MC','Uruguay',92),{chemistry:14,unique:true}],
      ['once-87','Once 87',11,81,89,'dcp-87',{high:{rating:87,count:6},unique:true}],
      ['constelacion-final','Constelación final',11,82,90,award('252371','Jude Bellingham','MCO','Inglaterra',93),{high:{rating:88,count:5},unique:true,chemistry:12}],
    ],
  };
  const challenges={},players={};
  for(const [group,rows] of Object.entries(names)){
    for(const [slug,name,count,min,average,reward,rules={}] of rows){
      const id='dcp112-'+slug;
      if(typeof reward==='object')players[id]={...reward,id:'sbc-112',cardId:'sbc:112:'+slug};
      challenges[id]={name,count,min,max:99,average,score:0,reward:typeof reward==='string'?reward:id,once:true,group,...rules};
    }
  }

  const packs=[
    ['orbita','Órbita Cero','#8c61ff','#d1faff',[
      ['231747','Kylian Mbappé','DC','Francia',97,164],['239085','Erling Haaland','DC','Noruega',96,142],['192119','Thibaut Courtois','POR','Bélgica',94,88]]],
    ['pulso','Pulso Andino','#09bfe8','#ffe24a',[
      ['256079','Moisés Caicedo','MCD','Ecuador',94,98],['256196','Willian Pacho','DFC','Ecuador',91,62],['241084','Luis Díaz','EI','Colombia',92,68]]],
    ['fotones','Prisma Solar','#e8a31b','#fffa7e',[
      ['277643','Lamine Yamal','ED','España',96,150],['251854','Pedri','MC','España',95,122],['256516','Nico Williams','EI','España',91,62]]],
    ['terminal','Terminal Neón','#27acf3','#ff6bd0',[
      ['246669','Bukayo Saka','ED','Inglaterra',93,86],['257534','Cole Palmer','MCO','Inglaterra',93,82],['237692','Phil Foden','ED','Inglaterra',91,64]]],
    ['hexagono','Fortaleza Hexa','#93ebbe','#22c760',[
      ['203376','Virgil van Dijk','DFC','Países Bajos',95,114],['243715','William Saliba','DFC','Francia',93,86],['235212','Achraf Hakimi','LD','Marruecos',94,92]]],
    ['cobalto','Cobalto Profundo','#316aff','#74f8e8',[
      ['255253','Vitinha','MC','Portugal',94,98],['272834','João Neves','MC','Portugal',90,54],['252145','Nuno Mendes','LI','Portugal',92,70]]],
    ['eclipse','Eclipse Vector','#ff702e','#ffac5f',[
      ['209331','Mohamed Salah','ED','Egipto',95,110],['247635','Khvicha Kvaratskhelia','EI','Georgia',93,78],['232293','Victor Osimhen','DC','Nigeria',92,70]]],
    ['gravedad','Gravedad Violeta','#c655ff','#ffd1fa',[
      ['252371','Jude Bellingham','MCO','Inglaterra',96,134],['256630','Florian Wirtz','MCO','Alemania',93,84],['256790','Jamal Musiala','MCO','Alemania',94,96]]],
    ['crono','Crono 2087','#ef5765','#ffd293',[
      ['158023','Lionel Messi','MCO','Argentina',97,170],['20801','Cristiano Ronaldo','DC','Portugal',96,158],['165153','Karim Benzema','DC','Francia',92,70]]],
    ['fuerza','Cumbre Cinética','#45cd9c','#d3ff82',[
      ['238794','Vinícius Júnior','EI','Brasil',95,120],['233419','Raphinha','EI','Brasil',94,100],['243812','Rodrygo','ED','Brasil',91,58]]],
    ['umbra','Umbral Boreal','#7f9cff','#cbdcff',[
      ['222665','Martin Ødegaard','MCO','Noruega',92,68],['234378','Declan Rice','MCD','Inglaterra',92,66],['212622','Joshua Kimmich','MCD','Alemania',93,78]]],
    ['plasma','Reserva de Plasma','#39dce9','#fff4b9',[
      ['231443','Ousmane Dembélé','DC','Francia',95,108],['247827','Michael Olise','ED','Francia',92,68],['271421','Désiré Doué','ED','Francia',90,50]]],
    ['acero','Acero Glacial','#92c4db','#f2f9ff',[
      ['230621','Gianluigi Donnarumma','POR','Italia',94,92],['202811','Emiliano Martínez','POR','Argentina',90,50],['220901','David Raya','POR','España',89,42]]],
    ['helios','Estación Helios','#d93370','#ffde99',[
      ['231478','Lautaro Martínez','DC','Argentina',94,92],['246191','Julián Álvarez','DC','Argentina',93,80],['239837','Alexis Mac Allister','MC','Argentina',91,58]]],
    ['horizonte','Horizonte Cuántico','#93ae27','#e1fb7c',[
      ['239053','Federico Valverde','MC','Uruguay',95,106],['226268','Federico Dimarco','LI','Italia',89,40],['233096','Denzel Dumfries','LD','Países Bajos',88,30]]],
  ];
  const promotions=packs.map(([id,name,accent,glow,items])=>({
    id,name,accent,glow,items:items.map(([playerId,name,pos,nationality,overall,millions])=>({
      id:'elite112:'+id+':'+playerId,playerId,name,pos,nationality,overall,price:millions*1_000_000,
    })),
  }));
  const offers=new Map(promotions.flatMap(promotion=>promotion.items.map(item=>[item.id,{...item,edition:promotion.id,editionName:promotion.name}])));
  const offer=id=>offers.get(id);
  const edition=id=>promotions.find(promotion=>promotion.id===id);
  function cardFor(offer,pool){
    const base=pool.find(item=>item.real&&(item.id==='real:'+offer.playerId||item.originalId==='real:'+offer.playerId))??{};
    const number=offer.playerId.padStart(6,'0');
    return {...base,id:offer.id,originalId:'real:'+offer.playerId,name:offer.name,pos:offer.pos,overall:offer.overall,
      nationality:offer.nationality,real:true,tradeable:false,event:'elite-112',edition:offer.edition,editionName:offer.editionName,
      leagueId:base.leagueId??'reference',sourceClub:base.sourceClub??'Promociones AURA',
      photo:base.photo??'https://cdn.sofifa.net/players/'+number.slice(0,-3)+'/'+number.slice(-3)+'/26_120.png'};
  }
  return {groups,rewards,challenges,players,promotions,offer,edition,cardFor};
});
