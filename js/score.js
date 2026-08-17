/* ==========================================================================
   score.js — Deterministic, action-based scoring with combo multiplier
   GameCraft 2026 requirement 4.4:
   - Clear starting score (0), always visible during gameplay
   - Deterministic and explainable: star +10, comet +25, asteroid −5
   - Combo: 3+ consecutive pickups without an asteroid hit → ×2, 6+ → ×3
   - Score frozen the instant time expires (locked flag)
   - No UI editing of score: value lives in a closure, DOM is display-only
   ========================================================================== */

const Score = (() => {
  const POINTS = Object.freeze({
    STAR: 10,
    COMET: 25,
    ASTEROID: -5,
  });
  const COMBO_TIER_1 = 3;  // streak needed for x2
  const COMBO_TIER_2 = 6;  // streak needed for x3

  let score = 0;
  let streak = 0;
  let maxCombo = 1;
  let locked = false;
  let doubleActive = false;

  let stats = { stars: 0, comets: 0, hits: 0 };

  const el = {};
  function cacheDom() {
    el.score = document.getElementById('hud-score');
    el.combo = document.getElementById('hud-combo');
  }

  function multiplier() {
    if (streak >= COMBO_TIER_2) return 3;
    if (streak >= COMBO_TIER_1) return 2;
    return 1;
  }

  function render() {
    if (el.score) el.score.textContent = score;
    if (el.combo) {
      const m = multiplier();
      el.combo.textContent = m > 1 ? `COMBO ×${m}` : '';
    }
  }

  /**
   * Apply a scoring event. Returns points actually awarded (for popups),
   * or 0 if the score is locked (time expired).
   * @param {'STAR'|'COMET'|'ASTEROID'} type
   */
  function apply(type) {
    if (locked) return 0; // requirement: input must not change score after game over

    let pts = POINTS[type] || 0;

    if (type === 'ASTEROID') {
      streak = 0;
      stats.hits++;
    } else {
      streak++;
      maxCombo = Math.max(maxCombo, multiplier());
      pts *= multiplier();
      if (doubleActive) pts *= 2;
      if (type === 'STAR') stats.stars++;
      if (type === 'COMET') stats.comets++;
    }

    score = Math.max(0, score + pts); // never below zero
    render();
    return pts;
  }

  function setDouble(active) { doubleActive = !!active; }

  /** Freeze the score permanently for this round (called at 0 seconds). */
  function lock() { locked = true; }

  /** Fresh round: reset everything, unlock, redraw. */
  function reset() {
    cacheDom();
    score = 0;
    streak = 0;
    maxCombo = 1;
    locked = false;
    doubleActive = false;
    stats = { stars: 0, comets: 0, hits: 0 };
    render();
  }

  function get() { return score; }
  function getStats() { return { ...stats, maxCombo }; }
  function getMultiplier() { return multiplier(); }
  function getStreak() { return streak; }

  /** Restore a saved mid-round state (used by the resume feature). */
  function restore(saved) {
    reset();
    score = Math.max(0, Number(saved.score) || 0);
    streak = Math.max(0, Number(saved.streak) || 0);
    if (saved.stats) {
      stats.stars = Number(saved.stats.stars) || 0;
      stats.comets = Number(saved.stats.comets) || 0;
      stats.hits = Number(saved.stats.hits) || 0;
      maxCombo = Number(saved.stats.maxCombo) || 1;
    }
    render();
  }

  return { apply, lock, reset, restore, get, getStats, getMultiplier, getStreak, setDouble, POINTS };
})();
