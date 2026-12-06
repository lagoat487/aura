const modes = { tactics: 'Fútbol táctico', penalties: 'Penaltis' };
const types = { league: 'Liga', knockout: 'Eliminación directa' };
const esc = value => String(value ?? '').replace(/[&<>"']/g, token => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[token]));
const opt = (data, selected) => Object.entries(data).map(([id,name]) => '<option value="' + id + '"' + (selected === id ? ' selected' : '') + '>' + name + '</option>').join('');
const btn = (label, action, extra = '', primary = false) => '<button class="btn' + (primary ? ' primary' : '') + '" type="button" data-live="' + action + '" ' + extra + '>' + label + '</button>';
const modeInput = '<label>Modo<select name="mode">' + opt(modes) + '</select></label>';
const turnInput = '<label>Jugadas<select name="turns"><option value="8">8</option><option value="10" selected>10</option><option value="14">14</option></select></label>';
const roomStates = {waiting:'En espera', active:'En juego', finished:'Finalizado', void:'Cerrado'};
let root, room = null, event = null, tab = 'rooms', busy = false, pendingQueue = false;
let tableMode = 'tactics', weekly = true, table = null, community = null, recent = [];
let stableRoom = '', lastUpdate = 0, lastEmitted = '';
let firstEntry = true;

const api = (action, rest = {}) => AuraProfiles.online({action, ...rest});
const validCode = code => /^[A-F0-9]{10}$/.test(code ?? '');

function message(text = '', error = false) {
  const el = root?.querySelector('[data-live-status]');
  if (el) {el.textContent = text;el.classList.toggle('danger', error);}
}

function scoreboard(value) {
  const kicks = value.phaseMode === 'penalties';
  const left = value.teams.home.map(name => '@'+esc(name)).join(' y ') || 'Esperando';
  const right = value.teams.away.map(name => '@'+esc(name)).join(' y ') || 'Esperando';
  const ballPosition = value.possession === 'home' ? 27 + value.zone * 18 : 73 - value.zone * 18;
  const pitch = '<div class="live-pitch" aria-hidden="true"><div class="live-pitch-line"></div>' +
    '<div class="live-pitch-arc"></div><div class="live-pitch-area home"></div><div class="live-pitch-area away"></div>' +
    '<div class="live-ball" style="--ball-x:' + (kicks ? 75 : ballPosition) + '%"></div></div>';
  return '<div class="live-score"><div><span>Local</span><strong title="' + left + '">' + left + '</strong></div><b>' +
    value.score.home + ' : ' + value.score.away + '</b><div><span>Visita</span><strong title="' + right + '">' + right + '</strong></div></div>' +
    (value.phase === 'active' ? pitch : '');
}

function shareLink(kind, code) {
  const u = new URL(location.href);
  u.search = '';
  u.searchParams.set(kind, code);
  return u.href;
}

function roomView(value) {
  const name = value.side ? (value.side === 'home' ? 'Local' : 'Visita') : 'Espectador';
  const heading = '<div class="live-toolbar"><div><h2>' + modes[value.mode] + '</h2><p>' +
    roomStates[value.phase] + ' · ' + name + (value.ranked ? ' · Clasificatoria' : '') + ' · <strong>' + esc(value.code) +
    '</strong></p></div>' + btn('Copiar invitación', 'share-room') + '</div>';
  let actions = '';
  if (value.phase === 'waiting') {
    if (!value.side && !value.event && !value.ranked) {
      actions = '<div class="inline-actions">' + btn('Jugar en local', 'join-home') + btn('Jugar en visita', 'join-away', '', true) + '</div>';
    } else if (value.canStart) actions = btn('Iniciar partido', 'start', '', true);
    else actions = '<p>Comparte la invitación para llenar los equipos.</p>';
  }
  if (value.phase === 'active') {
    const attack = value.mayAttack.length;
    const defense = value.mayDefend.length;
    const mode = value.phaseMode === 'penalties' ? 'Tanda' : 'Jugada';
    actions = '<div class="live-toolbar live-clock"><strong>' + mode + ' ' + value.turn + '</strong><span data-live-clock></span></div>';
    if (attack || defense) {
      actions += '<form data-live-form="move" class="live-form">' +
        (attack ? '<label>' + (value.phaseMode === 'penalties' ? 'Dirección del disparo' : 'Ataque') + '<select name="attack" required>' +
          opt(Object.fromEntries(value.mayAttack.map(move => [move.id,move.text ? move.name + ' · ' + move.text : move.name]))) + '</select></label>' : '') +
        (defense ? '<label>Defensa<select name="defend" required>' +
          opt(Object.fromEntries(value.mayDefend.map(move => [move.id,move.text ? move.name + ' · ' + move.text : move.name]))) + '</select></label>' : '') +
        '<button class="btn primary">Enviar jugada</button></form>';
    } else actions += '<p>' + (value.side ? 'Esperando las jugadas del turno.' : 'Sigue el marcador y las jugadas en directo.') + '</p>';
    if (value.side) actions += '<div class="live-quit"><details><summary>Abandonar partido</summary>' + btn('Confirmar retirada', 'concede') + '</details></div>';
  }
  if (value.phase === 'finished') actions = '<p class="live-result" role="status">' + (value.winner ? 'Victoria · ' + (value.winner === 'home' ? 'Local' : 'Visita') : 'Empate') + '</p>';
  if (value.phase === 'void') actions = '<p>La sala se cerró por tiempo.</p>';
  const history = value.history.length ? '<ol class="live-timeline">' + [...value.history].reverse().map(item => '<li><b>' +
    item.turn + '</b><span>' + esc(item.text) + '</span></li>').join('') + '</ol>' : '';
  return '<section class="live-panel live-match">' + heading + scoreboard(value) + actions + history + '</section>';
}

function lobby() {
  const user = esc(AuraProfiles.username());
  return '<div class="live-grid"><section class="live-panel"><h2>Partida con amigos</h2><p>Crea una sala 1 contra 1 o juega en pareja contra otra pareja. Cada equipo decide su ataque y defensa.</p>' +
    '<form data-live-form="create" class="live-form">' + modeInput + turnInput +
    '<label>Jugadores por equipo<select name="size"><option value="1">1</option><option value="2">2 · Cooperativo</option></select></label><button class="btn primary">Crear sala</button></form></section>' +
    '<section class="live-panel"><h2>Partida clasificatoria</h2><p>Busca a otra cuenta que esté esperando. Las plantillas tienen la misma fuerza y tu usuario @' + user + ' figura en la tabla al puntuar.</p>' +
    '<form data-live-form="rank" class="live-form">' + modeInput + '<button class="btn primary">Buscar rival real</button></form></section>' +
    '<section class="live-panel"><h2>Entrar a una sala</h2><form data-live-form="state" class="live-form">' +
    '<label>Código de sala<input name="code" maxlength="10" pattern="[0-9A-Fa-f]{10}" required autocapitalize="characters"></label>' +
    '<button class="btn primary">Abrir sala</button></form><p>También puedes seguir una sala como espectador si te comparten el código.</p></section>' +
    '<section class="live-panel"><h2>Mis salas</h2>' + (recent.length ? '<ul class="live-list">' + recent.map(item => '<li><span>' + modes[item.mode] + ' · ' + roomStates[item.phase] + '</span>' +
      btn(esc(item.code), 'open-room', 'data-code="' + esc(item.code) + '"') + '</li>').join('') + '</ul>' : '<p>Aquí aparecen tus salas cuando juegas.</p>') + '</section></div>';
}

function tableView() {
  const heading = '<div class="live-toolbar"><h2>Clasificación mundial</h2><form data-live-form="leaderboard" class="live-form">' +
    '<label>Modalidad<select name="mode">' + opt(modes, tableMode) + '</select></label><label>Periodo<select name="period">' +
    opt({weekly:'Esta semana',all:'Histórica'}, weekly ? 'weekly' : 'all') + '</select></label><button class="btn">Consultar</button></form></div>';
  const rows = table?.map((row,i) => '<tr><td>' + (i+1) + '</td><th scope="row">@' + esc(row.username) + '</th><td>' + row.played + '</td><td>' + row.wins + '</td><td>' + row.goals + '</td><td><b>' + row.points + '</b></td></tr>').join('');
  return '<section class="live-panel">' + heading + (rows ? '<div class="live-table"><table><thead><tr><th>Pos.</th><th>Cuenta</th><th>PJ</th><th>G</th><th>GF</th><th>PTS</th></tr></thead><tbody>' + rows +
    '</tbody></table></div>' : '<p>' + (table ? 'Todavía no existen partidas clasificatorias finalizadas para este periodo.' : 'Consultando la clasificación…') + '</p>') +
    '<p class="hint">Victoria 3 puntos, empate 1. Puntúan hasta dos partidas por rival al día. Las retiradas tempranas no suman.</p></section>';
}

function competitionLobby() {
  return '<div class="live-grid"><section class="live-panel"><h2>Crear liga privada</h2><form data-live-form="event-create" class="live-form">' +
    '<label>Nombre<input name="name" minlength="3" maxlength="48" required></label>' + modeInput + turnInput +
    '<label>Cupo<select name="capacity">' + opt({2:2,3:3,4:4,5:5,6:6,7:7,8:8},'4') + '</select></label><button class="btn primary">Crear liga</button></form></section>' +
    '<section class="live-panel"><h2>Entrar a una competición</h2><form data-live-form="event-view" class="live-form">' +
    '<label>Código<input name="code" maxlength="10" pattern="[0-9A-Fa-f]{10}" required autocapitalize="characters"></label><button class="btn primary">Consultar</button></form></section>' +
    '<section class="live-panel"><h2>Torneos de la comunidad</h2>' + (community?.length ? '<ul class="live-list">' + community.map(item => '<li><span><b>' + esc(item.name) + '</b><br>' +
      modes[item.mode] + ' · ' + item.entries + '/' + item.capacity + ' inscritos</span>' + btn('Ver torneo', 'open-event', 'data-code="' + esc(item.code) + '"') + '</li>').join('') +
      '</ul>' : '<p>' + (community ? 'El administrador aún no ha publicado torneos.' : 'Buscando torneos…') + '</p>') + '</section></div>';
}

function eventView(data) {
  const entries = data.players.map(name => '@' + esc(name)).join(', ') || 'Aún no hay inscritos';
  const tableRows = data.table.map(row => '<tr><th scope="row">@' + esc(row.name) + '</th><td>' + row.played + '</td><td>' + row.difference + '</td><td>' + row.points + '</td></tr>').join('');
  const tableHtml = data.phase === 'started' && tableRows ? '<div class="live-table"><table><thead><tr><th>Cuenta</th><th>PJ</th><th>DG</th><th>PTS</th></tr></thead><tbody>' + tableRows + '</tbody></table></div>' : '';
  const own = AuraProfiles.username();
  const fixtures = data.fixtures.map(fixture => {
    const names = [fixture.home, fixture.away].map(name => name ? '@' + esc(name) : 'Por definir').join(' vs. ');
    const display = fixture.phase === 'finished' ? fixture.score.home + ' : ' + fixture.score.away : roomStates[fixture.phase];
    const actionable = fixture.home && fixture.away && (fixture.home === own || fixture.away === own);
    const button = actionable ? btn(fixture.phase === 'finished' ? 'Ver resultado' : 'Abrir partido', 'open-fixture', 'data-code="' + esc(fixture.code) + '"') :
      (fixture.phase === 'active' || fixture.phase === 'finished') ? btn('Ver partido', 'open-room', 'data-code="' + esc(fixture.code) + '"') : '';
    return '<li><span><b>Jornada ' + fixture.round + '</b> · ' + names + '<br>' + display + '</span>' + button + '</li>';
  }).join('');
  return '<section class="live-panel"><div class="live-toolbar"><div><h2>' + esc(data.name) + '</h2><p>' + types[data.type] + ' · ' + modes[data.mode] + ' · <b>' + esc(data.code) +
    '</b></p></div><div class="inline-actions">' + btn('Copiar invitación', 'share-event') + btn('Actualizar', 'open-event', 'data-code="' + esc(data.code) + '"') +
    '</div></div><p>' + data.players.length + '/' + data.capacity + ' inscritos · ' + entries + '</p>' +
    (data.phase === 'open' && !data.joined ? btn('Inscribirme', 'event-enter', '', true) : '') +
    (data.phase === 'open' && data.canStart ? btn('Crear calendario', 'event-start', '', true) : '') +
    (data.winner ? '<p class="live-result">Campeón · @' + esc(data.winner) + '</p>' : '') +
    tableHtml + (fixtures ? '<h3>Calendario</h3><ol class="live-list">' + fixtures + '</ol>' : '') + '</section>';
}

function paint() {
  if (!root?.isConnected) return;
  const content = room ? roomView(room) : tab === 'leaderboard' ? tableView() : tab === 'events' ? (event ? eventView(event) : competitionLobby()) : lobby();
  root.innerHTML = '<nav class="dream-section-nav" aria-label="Dream Live">' +
    btn('Salas', 'rooms', tab === 'rooms' ? 'aria-current="page"' : '') + btn('Clasificación', 'leaderboard', tab === 'leaderboard' ? 'aria-current="page"' : '') +
    btn('Competiciones', 'events', tab === 'events' ? 'aria-current="page"' : '') + '</nav><p data-live-status role="status"></p>' + content;
  tick();
}

function tick() {
  const clock = root?.querySelector('[data-live-clock]');
  if (clock && room?.deadline) {
    const seconds = Math.max(0, Math.ceil((room.deadline - (room.now + Date.now() - lastUpdate)) / 1000));
    clock.textContent = seconds ? seconds + ' s' : 'Cerrando turno';
  }
}

function acceptRoom(value) {
  const {now, ...rest} = value;
  const next = JSON.stringify(rest);
  const changed = !room || next !== stableRoom;
  room = value;
  stableRoom = next;
  lastUpdate = Date.now();
  if (value.phase !== 'waiting') pendingQueue = false;
  if (changed) paint();
}

async function run(action, params = {}, passive = false) {
  if (!root?.isConnected || busy) return;
  const originalRoot = root;
  busy = true;
  if (!passive) {
    root.setAttribute('aria-busy','true');
    message('Conectando…');
  }
  try {
    const payload = await api(action, params);
    if (root !== originalRoot || !root.isConnected) return;
    if (payload.room) {
      if (action === 'rank' && !passive) pendingQueue = true;
      acceptRoom(payload.room);
    } else {
      if (payload.rooms) recent = payload.rooms;
      if (payload.table) table = payload.table;
      if (payload.events) community = payload.events;
      if (payload.event) event = payload.event;
      paint();
    }
    if (lastEmitted || !passive) message();
    lastEmitted = '';
  } catch (error) {
    if (root !== originalRoot || !root.isConnected) return;
    const text = error.message || 'La cuenta no pudo conectar con Dream Live.';
    if (text !== lastEmitted) {message(text,true);lastEmitted=text;}
  } finally {
    busy = false;
    originalRoot.removeAttribute('aria-busy');
  }
}

async function share(kind, code) {
  const link = shareLink(kind, code);
  try {await navigator.clipboard.writeText(link);message('Invitación copiada.');}
  catch {message('Código para compartir · ' + code);}
}

function buttonClick(eventObject) {
  const button = eventObject.target.closest('[data-live]');
  if (!button || busy) return;
  const action = button.dataset.live;
  const code = button.dataset.code;
  if (action === 'share-room') return share('sala', room.code);
  if (action === 'share-event') return share('torneo',event.code);
  if (['rooms','leaderboard','events'].includes(action)) {
    room = null; pendingQueue = false; tab = action; event = null;
    paint();
    if (action === 'rooms') return run('rooms');
    if (action === 'events') return run('community');
    return run('leaderboard',{mode:tableMode, weekly});
  }
  if (action === 'open-room') return run('state',{code});
  if (action === 'open-event') return run('event-view',{code});
  if (action === 'open-fixture') return run('event-fixture',{code:event.code,fixture:code});
  if (action.startsWith('event-')) return run(action,{code:event.code});
  if (action.startsWith('join-')) return run('join',{code:room.code,side:action.slice(5)});
  if (room && ['start','concede'].includes(action)) return run(action,{code:room.code});
}

function formSubmit(eventObject) {
  const action = eventObject.target.dataset.liveForm;
  if (!action) return;
  eventObject.preventDefault();
  if (busy) return;
  const data = Object.fromEntries(new FormData(eventObject.target));
  for (const field of ['size','turns','capacity']) if (data[field]) data[field] = Number(data[field]);
  if (action === 'move') Object.assign(data,{code:room.code,turn:room.turn});
  if (action === 'event-create') data.type = 'league';
  if (action === 'leaderboard') {
    tableMode = data.mode; weekly = data.period === 'weekly';
    data.weekly = weekly;
  }
  return run(action,data);
}

export function attachLive(target) {
  root = target;
  root.addEventListener('click',buttonClick);
  root.addEventListener('submit',formSubmit);
  paint();
  if (firstEntry) {
    firstEntry = false;
    const query = new URLSearchParams(location.search);
    if(query.has('clasificacion')){tab='leaderboard';paint();return run('leaderboard',{mode:tableMode,weekly});}
    if (validCode(query.get('sala'))) return run('state',{code:query.get('sala')});
    if (validCode(query.get('torneo'))) {
      tab = 'events';
      return run('event-view',{code:query.get('torneo')});
    }
  }
  if (room) return run('state',{code:room.code});
  if (tab === 'rooms') return run('rooms');
}

setInterval(() => {
  if (!root?.isConnected || document.hidden) return;
  tick();
  if (!room || Date.now() - lastUpdate < 2600 || ['finished','void'].includes(room.phase)) return;
  if (pendingQueue && room.phase === 'waiting') void run('rank',{mode:room.mode},true);
  else void run('state',{code:room.code},true);
},500);
