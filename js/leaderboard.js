/* ==========================================================================
   leaderboard.js — Local Top 10 leaderboard (browser Local Storage)
   GameCraft 2026 requirement 4.6:
   - Stores player name, score, date/time only (no employee IDs, no PII)
   - Device-specific; clearly labelled as local in the UI
   - Provides a "Clear data" control
   - No data is transmitted to any external service
   ========================================================================== */

const Leaderboard = (() => {
  const STORAGE_KEY = 'novaHarvest.leaderboard.v1';
  const BEST_KEY_PREFIX = 'novaHarvest.best.';
  const MAX_ENTRIES = 10;

  function safeRead() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const data = raw ? JSON.parse(raw) : [];
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  function safeWrite(entries) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
      /* Local Storage unavailable (private mode etc.) — game still works */
    }
  }

  /**
   * Record a finished round. Returns the entry's rank (1-based) if it made
   * the Top 10, otherwise null.
   */
  function submit(name, score) {
    const entries = safeRead();
    const entry = { name, score, at: new Date().toISOString() };
    entries.push(entry);
    entries.sort((a, b) => b.score - a.score || new Date(a.at) - new Date(b.at));
    const trimmed = entries.slice(0, MAX_ENTRIES);
    safeWrite(trimmed);
    const rank = trimmed.indexOf(entry);
    return rank === -1 ? null : rank + 1;
  }

  function getAll() { return safeRead(); }

  function clear() {
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* noop */ }
  }

  /** Personal best per player name (case-insensitive key). */
  function getBest(name) {
    try {
      const v = localStorage.getItem(BEST_KEY_PREFIX + name.toLowerCase());
      return v ? Number(v) || 0 : 0;
    } catch {
      return 0;
    }
  }

  /** Returns true if this score is a new personal best. */
  function updateBest(name, score) {
    const prev = getBest(name);
    if (score > prev) {
      try { localStorage.setItem(BEST_KEY_PREFIX + name.toLowerCase(), String(score)); } catch { /* noop */ }
      return true;
    }
    return false;
  }

  /** Render the Top 10 into the modal list. */
  function render(listEl, highlightName) {
    const entries = safeRead();
    listEl.innerHTML = '';

    if (entries.length === 0) {
      const li = document.createElement('li');
      li.className = 'lb-empty';
      li.textContent = 'No scores yet — be the first to play!';
      listEl.appendChild(li);
      return;
    }

    entries.forEach((e, i) => {
      const li = document.createElement('li');
      li.className = `rank-${i + 1}`;
      if (highlightName && e.name.toLowerCase() === highlightName.toLowerCase()) {
        li.classList.add('current-player');
      }
      const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}`;
      const date = new Date(e.at);
      const dateStr = isNaN(date) ? '' : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) +
        ' ' + date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

      const rank = document.createElement('span');
      rank.className = 'lb-rank';
      rank.textContent = medal;

      const name = document.createElement('span');
      name.className = 'lb-name';
      name.textContent = e.name; // textContent — safe against injection

      const score = document.createElement('span');
      score.className = 'lb-score';
      score.textContent = e.score;

      const when = document.createElement('span');
      when.className = 'lb-date';
      when.textContent = dateStr;

      li.append(rank, name, score, when);
      listEl.appendChild(li);
    });
  }

  return { submit, getAll, clear, getBest, updateBest, render };
})();
