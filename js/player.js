/* ==========================================================================
   player.js — Player name capture and validation
   GameCraft 2026 requirement 4.1:
   - Player name is mandatory
   - Reject empty names, trim leading/trailing spaces
   - Reasonable length limit (2–24 chars)
   - Name shown on final result screen
   ========================================================================== */

const Player = (() => {
  const MIN_LEN = 2;
  const MAX_LEN = 24;
  let currentName = '';

  /**
   * Validate and sanitize a raw name input.
   * @param {string} raw
   * @returns {{ valid: boolean, name?: string, error?: string }}
   */
  function validate(raw) {
    const name = String(raw || '').trim().replace(/\s+/g, ' ');
    if (name.length === 0) {
      return { valid: false, error: 'Please enter your name to start.' };
    }
    if (name.length < MIN_LEN) {
      return { valid: false, error: `Name must be at least ${MIN_LEN} characters.` };
    }
    if (name.length > MAX_LEN) {
      return { valid: false, error: `Name must be ${MAX_LEN} characters or fewer.` };
    }
    if (!/^[\p{L}\p{N} .,'\-]+$/u.test(name)) {
      return { valid: false, error: 'Only letters, numbers, spaces and . , \' - are allowed.' };
    }
    return { valid: true, name };
  }

  function setName(name) { currentName = name; }
  function getName() { return currentName; }

  return { validate, setName, getName, MAX_LEN };
})();
