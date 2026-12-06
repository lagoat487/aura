import {CLUB_TIERS, CLUB_ROSTER_SNAPSHOT} from './league-catalogue.js?v=11.5';

export const DIVISIONS = [
  'División Élite', 'División Legendaria', 'División Diamante', 'División Platino',
  'División Oro', 'División Plata', 'División Bronce', 'División Academia',
];
export const LEAGUE_SIZE = 25;
export const MOVEMENT_PLACES = 5;
export const MATCHES_PER_SEASON = (LEAGUE_SIZE - 1) * 2;
export const DREAM = 'dream';
export { CLUB_ROSTER_SNAPSHOT };

const legacyNames = [
  'Atlético del Puerto', 'Unión Capital', 'Sporting del Sur', 'Real Costa',
  'Norte FC', 'Deportivo Valle', 'Estrella Azul',
];
const regions = [
  'Guayacán', 'Marea', 'Mirador', 'Lago Claro', 'Cumbre del Sol', 'Brisa',
  'Bahía Blanca', 'Bosque Alto', 'Piedra Grande', 'Sierra Verde', 'Río Dorado', 'Faro Norte',
  'Arena del Este', 'Puerto Alba', 'Costa Esmeralda', 'Pampa Azul', 'Ceibo', 'Cordillera',
  'Valle Central', 'Monte Claro', 'Ola Blanca', 'Horizonte', 'Las Palmas', 'Cantera Roja',
];
const styles = ['Atlético', 'Deportivo', 'Unión', 'Real', 'Sporting', 'Olimpia', 'Estrella', 'Aurora'];
const legacyIds = legacyNames.map((_, index) => 'club' + index);
const extraIds = regions.flatMap((_, index) => styles.map((__, style) => 'liga-' + (index * styles.length + style)));
const clubNames = new Map([
  ...legacyIds.map((id, index) => [id, legacyNames[index]]),
  ...extraIds.map((id, index) => [id, styles[index % styles.length] + ' ' + regions[Math.floor(index / styles.length)]]),
]);

const realClubs = new Map(CLUB_TIERS.flatMap((clubs,index)=>clubs.map(([id,name,league,badge,rating,players])=>[
  id,{id,name,league,badge:'./assets/crests/'+badge,rating,players,origin:index+1},
])));

export function clubProfile(id) {
  return realClubs.get(id)??null;
}

export function seedClubMap(divisions) {
  return Object.fromEntries(divisions.flatMap((ids,index)=>ids.filter(id=>id!==DREAM).map((id,seat)=>[id,CLUB_TIERS[index][seat][0]])));
}

export function validClubMap(mapping,divisions) {
  if(!mapping||typeof mapping!=='object'||Array.isArray(mapping))return false;
  const ids=divisions.flat().filter(id=>id!==DREAM);
  const profiles=ids.map(id=>mapping[id]);
  return Object.keys(mapping).length===ids.length&&new Set(profiles).size===ids.length&&profiles.every(id=>realClubs.has(id));
}

export function opponentPlayers(clubId,byId) {
  const profile=clubProfile(clubId);
  if(!profile)return [];
  return profile.players.map(([id,overall])=>{
    const player=byId.get(id);
    return player?{...player,overall,club:profile.name}:null;
  });
}

export function identifyTeam(team,clubId) {
  const profile=clubProfile(clubId);
  if(profile)Object.assign(team,{clubId,name:profile.name,rating:profile.rating});
  return team;
}

export function leagueStrength(team,division) {
  const initial=division===DIVISIONS.length&&clubProfile(team.clubId)?.origin===division?-4:0;
  const form=team.played?Math.max(-1.5,Math.min(1.5,(team.pts/team.played-1.3)*team.played/(team.played+6))):0;
  return team.rating+initial+form;
}

export function initialDivisions(division) {
  const pool = extraIds.slice();
  return DIVISIONS.map((_, index) => index === division - 1
    ? [DREAM, ...legacyIds, ...pool.splice(0, LEAGUE_SIZE - legacyIds.length - 1)]
    : pool.splice(0, LEAGUE_SIZE));
}

export function validDivisions(divisions, division) {
  if (!Array.isArray(divisions) || divisions.length !== DIVISIONS.length ||
      divisions.some(ids => !Array.isArray(ids) || ids.length !== LEAGUE_SIZE)) return false;
  const ids = divisions.flat();
  return divisions[division - 1].includes(DREAM) && new Set(ids).size === ids.length &&
    ids.every(id => id === DREAM || clubNames.has(id));
}

export function makeTeams(ids, division, clubName, mapping) {
  return ids.map(id => {
    const legacy = legacyIds.indexOf(id);
    const offset = legacy === -1 ? Number(id.slice(5)) % 7 - 3 : legacy % 5 - 2;
    return identifyTeam({
      id, name:id === DREAM ? clubName : clubNames.get(id),
      rating:id === DREAM ? 0 : 95 - division * 4 + offset,
      played:0, w:0, d:0, l:0, gf:0, ga:0, pts:0,
    },mapping?.[id]);
  });
}

function roundRobin(ids) {
  const rotation = ids.slice();
  // In an odd league there is one club resting each date. Put DREAM's
  // first bye later in the season so it opens with a playable match.
  if (rotation.length % 2 !== 0) rotation.splice(4, 0, null);
  const first = [];
  for (let round = 0; round < rotation.length - 1; round++) {
    const games = [];
    for (let index = 0; index < rotation.length / 2; index++) {
      const home = rotation[index], away = rotation.at(-index - 1);
      if (home === null || away === null) continue;
      games.push(round % 2 ? [away,home] : [home,away]);
    }
    first.push(games);
    rotation.splice(1, 0, rotation.pop());
  }
  return first.concat(first.map(games => games.map(([home,away]) => [away,home])));
}

export const legacyTeams = () => [DREAM, ...legacyIds];
export const legacyCalendar = () => roundRobin(legacyTeams());

const pairKey = pair => pair.join('>');

export function calendar(ids, legacyRounds = 0) {
  const regular = roundRobin(ids);
  if (!legacyRounds) return regular;
  const first = legacyCalendar().slice(0, legacyRounds);
  const preserved = new Set(first.flat().map(pairKey));
  return first.concat(regular.map(games => games.filter(pair => !preserved.has(pairKey(pair)))).filter(games => games.length));
}

export function applyScore(home,away,h,a) {
  home.played++;away.played++;home.gf+=h;home.ga+=a;away.gf+=a;away.ga+=h;
  if(h>a){home.w++;away.l++;home.pts+=3;}
  else if(h<a){away.w++;home.l++;away.pts+=3;}
  else{home.d++;away.d++;home.pts++;away.pts++;}
}

export function ordered(teams) {
  return teams.slice().sort((a,b) => b.pts-a.pts || (b.gf-b.ga)-(a.gf-a.ga) ||
    b.gf-a.gf || a.name.localeCompare(b.name,'es') || a.id.localeCompare(b.id));
}

export function updateDivisions(s, simulate, seeded) {
  const rankings = s.leagueSystem.map((ids,index) => {
    if(index === s.division-1)return ordered(s.league.teams);
    const division=index+1;
    const teams = makeTeams(ids,division,s.clubName,s.leagueClubMap);
    const byId = new Map(teams.map(team => [team.id,team]));
    const random = seeded(s.seed+s.season*39241+index*571);
    for(const games of calendar(ids)){
      for(const [h,a] of games){
        const home=byId.get(h),away=byId.get(a);
        applyScore(home,away,...simulate(leagueStrength(home,division),leagueStrength(away,division),random));
      }
    }
    return ordered(teams);
  });
  const last = DIVISIONS.length-1;
  return rankings.map((rows,index) => {
    const stay = rows.slice(index===0?0:MOVEMENT_PLACES,index===last?LEAGUE_SIZE:-MOVEMENT_PLACES);
    const promoted = index===last?[]:rankings[index+1].slice(0,MOVEMENT_PLACES);
    const relegated = index===0?[]:rankings[index-1].slice(-MOVEMENT_PLACES);
    const clubs = [...stay,...promoted,...relegated].map(team=>team.id);
    // A fixed DREAM position keeps the open-date layout predictable.
    if(clubs.includes(DREAM))return [DREAM,...clubs.filter(id=>id!==DREAM)];
    return clubs;
  });
}
