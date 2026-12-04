(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.AuraCareerSave = api;
})(globalThis, function () {
  "use strict";

  const KEY = "aura-fc27-save-v1";
  const BACKUP_KEY = "aura-fc27-save-backup-v1";

  function decode(raw, validate) {
    if (!raw) return null;
    try {
      const game = JSON.parse(raw);
      if (![1, 2].includes(game?.version) || typeof game.club !== "string" ||
          !Number.isInteger(game.season) || !Number.isInteger(game.round) || game.round < 0 ||
          !Number.isFinite(game.budget) || !Array.isArray(game.history) || !Array.isArray(game.news) ||
          !game.rosters || !Object.hasOwn(game.rosters, game.club) ||
          !Array.isArray(game.rosters[game.club]) || !game.rosters[game.club].length) return null;
      return validate(game) ? game : null;
    } catch {
      return null;
    }
  }

  function load(storage, validate) {
    try {
      const raw = storage.getItem(KEY);
      const current = decode(raw, validate);
      if (current) return { game: current, revision: { raw, valid: true }, status: "Guardado en este navegador" };

      const revision = { raw, valid: false };
      const backup = decode(storage.getItem(BACKUP_KEY), validate);
      if (backup) return { game: backup, revision, status: "Copia anterior recuperada" };

      return { game: null, revision, status: raw ? "No se pudo abrir la partida guardada" : "" };
    } catch {
      return { game: null, revision: { raw: null, valid: false }, status: "Guardado no disponible en este navegador" };
    }
  }

  function save(storage, game, expected) {
    try {
      const previous = storage.getItem(KEY);
      if (previous !== expected.raw) {
        return { ok: false, status: "La partida cambió en otra pestaña. Recarga para continuar." };
      }

      const raw = JSON.stringify(game);
      const revision = { raw, valid: true };
      if (raw === previous) return { ok: true, revision };
      if (expected.valid) {
        try { storage.setItem(BACKUP_KEY, previous); } catch { /* Prioritize the current save when space is limited. */ }
      }

      storage.setItem(KEY, raw);
      return { ok: true, revision };
    } catch {
      return { ok: false, status: "No se pudo guardar en este navegador." };
    }
  }

  return { KEY, BACKUP_KEY, decode, load, save };
});
