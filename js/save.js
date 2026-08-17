/* ==========================================================================
   save.js — Save & Resume + preferences (browser-safe Local Storage)
   GameCraft 2026 bonus 8.2:
   - Preserves an unfinished attempt (player, mode, score, remaining time,
     round stats, active power-ups) when the player pauses or leaves mid-game
   - Welcome screen offers "Resume saved mission"
   - Persists sound preference
   - Clear/reset happens automatically when a round finishes, and all local
     data can be wiped via the leaderboard "Clear data" control
   ========================================================================== */

const SaveGame = (() => {
  const SAVE_KEY = 'novaHarvest.save.v1';
  const PREFS_KEY = 'novaHarvest.prefs.v1';

  /* ---------- unfinished-attempt save ---------- */

  /**
   * Persist a mid-round snapshot.
   * @param {object} snapshot { mode, players, currentPlayerIndex, name,
   *                            score, streak, stats, remaining, powers }
   */
  function save(snapshot) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ ...snapshot, savedAt: new Date().toISOString() }));
    } catch { /* storage unavailable — resume simply won't be offered */ }
  }

  /** @returns {object|null} the saved snapshot, or null if none/invalid */
  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || typeof data.remaining !== 'number' || data.remaining <= 0 || data.remaining > 60) return null;
      if (!data.name || typeof data.score !== 'number') return null;
      return data;
    } catch {
      return null;
    }
  }

  function clear() {
    try { localStorage.removeItem(SAVE_KEY); } catch { /* noop */ }
  }

  function exists() { return load() !== null; }

  /* ---------- preferences (sound) ---------- */

  function savePrefs(prefs) {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* noop */ }
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  /* ---------- full local reset ---------- */

  /** Remove every Nova Harvest key from Local Storage. */
  function resetAll() {
    try {
      const doomed = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('novaHarvest.')) doomed.push(k);
      }
      doomed.forEach((k) => localStorage.removeItem(k));
    } catch { /* noop */ }
  }

  return { save, load, clear, exists, savePrefs, loadPrefs, resetAll };
})();
