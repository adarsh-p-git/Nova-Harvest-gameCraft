/* ==========================================================================
   timer.js — Exact 60-second countdown
   GameCraft 2026 requirement 4.3:
   - Starts at 60 only after the player selects Start
   - Remaining time always visible
   - Auto-stop at 0 (drift-free: uses performance.now, not accumulated ticks)
   - Warning state at 10s, critical urgency at 5s
   - Replay resets to a fresh 60 seconds
   ========================================================================== */

const GameTimer = (() => {
  const DURATION = 60;              // seconds — exact event requirement
  const WARNING_AT = 10;            // visible warning state
  const CRITICAL_AT = 5;            // prominent urgency indicator
  const RING_CIRCUMFERENCE = 276.46; // 2 * PI * 44 (matches SVG ring)

  let startTime = 0;                // performance.now() at start
  let pausedElapsed = 0;            // elapsed ms banked before a pause
  let pausedAt = 0;
  let running = false;
  let paused = false;
  let lastDisplayed = -1;
  let rafId = null;

  let callbacks = {};

  const el = {};
  function cacheDom() {
    el.timer = document.getElementById('hud-timer');
    el.ring = document.getElementById('timer-ring-fg');
    el.wrap = el.timer ? el.timer.closest('.timer-ring-wrap') : null;
  }

  /** Elapsed gameplay milliseconds, excluding paused time. */
  function elapsedMs() {
    if (!running) return pausedElapsed;
    if (paused) return pausedElapsed;
    return pausedElapsed + (performance.now() - startTime);
  }

  /** Remaining whole seconds (never below 0). */
  function remaining() {
    return Math.max(0, Math.ceil((DURATION * 1000 - elapsedMs()) / 1000));
  }

  /** Precise remaining seconds as a float — used for smooth ring animation. */
  function remainingExact() {
    return Math.max(0, (DURATION * 1000 - elapsedMs()) / 1000);
  }

  function render() {
    const secs = remaining();
    if (secs !== lastDisplayed) {
      lastDisplayed = secs;
      if (el.timer) el.timer.textContent = secs;

      if (el.wrap) {
        el.wrap.classList.toggle('timer-warning', secs <= WARNING_AT && secs > CRITICAL_AT);
        el.wrap.classList.toggle('timer-critical', secs <= CRITICAL_AT && secs > 0);
      }

      if (secs === WARNING_AT && callbacks.onWarning) callbacks.onWarning();
      if (secs <= CRITICAL_AT && secs > 0 && callbacks.onCriticalTick) callbacks.onCriticalTick(secs);
    }

    if (el.ring) {
      const frac = remainingExact() / DURATION;
      el.ring.style.strokeDashoffset = (RING_CIRCUMFERENCE * (1 - frac)).toFixed(2);
    }

    if (remainingExact() <= 0 && running) {
      stop();
      if (callbacks.onExpire) callbacks.onExpire();
      return;
    }
    if (running && !paused) rafId = requestAnimationFrame(render);
  }

  /**
   * Start the countdown. Fresh rounds start at 60; a resumed round may pass
   * fromSeconds (1–60) to continue a saved attempt.
   */
  function start(cbs, fromSeconds) {
    cacheDom();
    callbacks = cbs || {};
    startTime = performance.now();
    const from = Math.min(Math.max(fromSeconds || DURATION, 1), DURATION);
    pausedElapsed = (DURATION - from) * 1000;
    running = true;
    paused = false;
    lastDisplayed = -1;
    if (el.ring) el.ring.style.strokeDashoffset = '0';
    if (el.wrap) el.wrap.classList.remove('timer-warning', 'timer-critical');
    render();
  }

  function pause() {
    if (!running || paused) return;
    pausedElapsed += performance.now() - startTime;
    pausedAt = performance.now();
    paused = true;
    if (rafId) cancelAnimationFrame(rafId);
  }

  function resume() {
    if (!running || !paused) return;
    startTime = performance.now();
    paused = false;
    render();
  }

  function stop() {
    running = false;
    paused = false;
    if (rafId) cancelAnimationFrame(rafId);
    if (el.timer) el.timer.textContent = '0';
    if (el.ring) el.ring.style.strokeDashoffset = String(RING_CIRCUMFERENCE);
  }

  /** Full reset to initial 60-second display (used on replay). */
  function reset() {
    cacheDom();
    running = false;
    paused = false;
    pausedElapsed = 0;
    lastDisplayed = -1;
    if (rafId) cancelAnimationFrame(rafId);
    if (el.timer) el.timer.textContent = String(DURATION);
    if (el.ring) el.ring.style.strokeDashoffset = '0';
    if (el.wrap) el.wrap.classList.remove('timer-warning', 'timer-critical');
  }

  function isRunning() { return running && !paused; }
  function isPaused() { return paused; }

  return { start, pause, resume, stop, reset, remaining, remainingExact, isRunning, isPaused, DURATION };
})();
