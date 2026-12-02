(function (root) {
  'use strict';

  const storageKey = 'aura-browser-id-v1';
  const browserIdPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
  const ecuadorDay = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Guayaquil', year: 'numeric', month: '2-digit', day: '2-digit',
  });
  let recordedDay;
  let pending = false;

  function browserId() {
    const current = root.localStorage.getItem(storageKey);
    if (browserIdPattern.test(current)) return current;
    const created = root.crypto.randomUUID();
    root.localStorage.setItem(storageKey, created);
    return created;
  }

  async function markPlayed() {
    const endpoint = root.AuraLiveService?.players;
    const day = ecuadorDay.format(Date.now());
    if (!endpoint || pending || recordedDay === day) return;

    pending = true;
    try {
      const locks = root.navigator?.locks;
      const id = locks ? await locks.request(storageKey, browserId) : browserId();
      const result = await root.fetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({browserId: id}),
        credentials: 'omit',
        keepalive: true,
        signal: AbortSignal.timeout?.(8000),
      });
      if (result.status === 204) recordedDay = day;
    } catch {
      // Storage and network failures must leave the match playable.
    } finally {
      pending = false;
    }
  }

  root.AuraActivity = {markPlayed};
})(globalThis);
