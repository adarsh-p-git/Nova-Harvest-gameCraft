# 🌌 Nova Harvest — GameCraft 2026 Submission

> **Mission: Clean Orbit 2100** — harvest clean energy, clear the debris, save the orbit.

## 📋 Game Title
**Nova Harvest** — Category: Arcade (Collection / Skill-based) with an educational space-sustainability theme.

## 👥 Participant / Team
| Field | Value |
|---|---|
| Team name | Wrap Zone |
| Team members (max 3) | Sandeep Pradeep, Adarsh Panikkaveettil, Anandakrishnan S |

*All listed members contributed. No development support was received from anyone outside the registered team.*

## 📖 Brief Description & Storyline
The year is **2100**. Earth's orbit is choked with space debris and ground stations are starving for clean energy. You pilot the **EcoNova**, humanity's last orbital harvester. In one 60-second orbital window, collect solar energy stars and rare comet cores to power the planet — while dodging hazardous debris. Each mission ends with a real educational fact about space debris and renewable energy, turning a fast arcade round into a moment of sustainability awareness.

## 🎯 Objective & Rules
- Score as many points as possible in **exactly 60 seconds**.
- Collect stars (+10) and rare comets (+25); avoid asteroids/debris (−5).
- Chain 3+ pickups without a hit for a **×2 combo**, 6+ for **×3**.
- The game ends automatically at 0 seconds; the score freezes instantly.
- You may also press **⏹ END GAME** to finish a mission early — the current score becomes final.
- In **2-Player mode**, each player gets an identical 60-second turn; the higher score wins.

---

## 🎮 How to Play

1. Open `index.html` in a browser (no build step, no server required).
2. Choose **Solo** or **2-Player** mode, then enter your name (mandatory — validated, trimmed, 2–24 characters). 2-Player mode also requires a second, different name.
3. Read the mission briefing and storyline, then press **LAUNCH** to start the exact 60-second timer.
4. Collect items, avoid debris, build combos, grab power-ups.
5. In 2-Player mode, the **Orbit Handover** screen passes the controls to Player 2 for their own 60-second turn.
6. View final score(s), personal best, stats, winner (2P), local rank and a mission fact — then hit **PLAY AGAIN**.

### Launch Instructions
- **Simplest:** double-click `index.html` — the game runs fully offline from the file system.
- **Optional local server:** `python -m http.server 8080` in the project folder, then open `http://localhost:8080`.
- No installation, build tools, browser extensions or accounts are required.

### Controls

| Input | Action |
|---|---|
| Arrow keys / WASD | Move the ship |
| Mouse / touch drag on the game area | Steer toward pointer |
| `P` or Pause button | Pause / resume (timer pauses too) |
| `M` or Sound button | Mute / unmute |
| `Esc` | Close leaderboard modal |

### Scoring (deterministic, action-based)

| Event | Points |
|---|---|
| ⭐ Star collected | **+10** |
| ☄ Rare comet collected | **+25** |
| 💥 Asteroid hit | **−5** (score never drops below 0) |
| 🔥 Combo ×2 | 3+ consecutive pickups without an asteroid hit |
| 🔥 Combo ×3 | 6+ consecutive pickups |
| ✦ Double Points power-up | 2× all pickup points for 5 seconds |

Power-ups: **🛡 Shield** (blocks one asteroid), **🧲 Magnet** (attracts pickups for 5s), **✦ Double** (2× points for 5s).

Difficulty ramps gradually across the 60 seconds (faster and more frequent debris), rewarding skill and sustained focus.

## ✨ Bonus Features (Section 8.2)

| Bonus | Implementation |
|---|---|
| **Multiplayer mode** | Local 2-player **turn-based** mode: both names captured up front, identical 60-second turns, an Orbit Handover screen between turns, and a versus result with the winner declared. No network, no privacy risk, zero setup. |
| **Save & resume** | Pausing (or closing the tab mid-round) auto-saves the unfinished attempt — score, remaining time, combo streak, stats and active power-ups — to Local Storage. The welcome screen then offers **▶ Resume Saved Mission**. Finished rounds clear the save automatically; the leaderboard **Clear Data** button wipes all local data (leaderboard, bests, save, preferences). Sound preference also persists. |
| **Educational / social impact** | Space-sustainability storyline (orbital debris + clean energy) and rotating **real educational facts** on every result screen — promoting environmental awareness and collaboration themes. |
| **Story / narrative** | The *Clean Orbit 2100* mission arc: briefing narrative, the EcoNova harvester, a meaningful reason to collect and dodge, and mission-framed result states (Mission Complete / Ended Early). |
| **Technical innovation** | Canvas particle systems, procedural asteroid shapes, drift-free `performance.now()` timer, adaptive difficulty ramp, combo scoring engine, Web Audio synthesized SFX, clean modular architecture (6 focused modules). |
| **Accessibility & responsive** | Keyboard + mouse + touch, ARIA live regions, focus indicators, reduced-motion support, mobile-friendly layout. |
| **Engagement polish** | Combos, power-ups, screen shake, particles, floating score popups, personal bests, local ranks, replay incentives. |

---

## ✅ GameCraft 2026 Requirements Compliance

| Requirement | Implementation |
|---|---|
| **4.1 Player name capture** | Welcome screen with mandatory name; empty names rejected; input trimmed; 2–24 character limit; character whitelist; name shown in HUD and on the result screen. No unnecessary personal data collected. |
| **4.2 Instructions before play** | Dedicated briefing screen covering objective, controls, scoring, penalties, power-ups and duration — shown before the timer starts. |
| **4.3 Exact 60-second gameplay** | Drift-free countdown using `performance.now()`; starts only on **LAUNCH**; always visible (number + SVG progress ring); warning state at 10s (gold + audio cue), urgency state at 5s (red pulse + ticks); auto-stops at 0. Replay resets timer to 60s and full game state. Pausing pauses the timer (including auto-pause on tab switch). |
| **4.4 Scoring** | Starts at 0; always visible; deterministic and explainable rules (above); score lives in a JS closure — the DOM is display-only, so UI editing cannot change it; score is **locked the instant time expires** and post-game input is ignored. |
| **4.5 Game Over & replay** | Result screen shows player name, final score, personal best, completion status, round stats (stars/comets/max combo/hits) and Play Again / Leaderboard / Change Player controls. An **End Game** button lets the player finish early — the current score becomes final. |
| **4.6 Leaderboard (recommended)** | Local Top 10 via `localStorage` storing only name, score and date/time. Clearly labelled as device-local. **Clear Data** button provided. No employee IDs, no external transmission. |
| **5.3 Accessibility** | Full keyboard play, visible focus indicators, ARIA labels/live regions, warning states use color **and** motion **and** sound, mute control, `prefers-reduced-motion` support, readable high-contrast text, touch controls. |
| **5.4 Performance** | Single canvas render loop with delta-time physics, entity culling, capped device-pixel ratio, no network requests during gameplay. |

---

## 🛠 Technology Stack

- **HTML5** — semantic structure, screens and modal
- **CSS3** — custom neon theme, animations, responsive layout, reduced-motion support
- **Vanilla JavaScript (ES2020)** — no frameworks, no build tools
- **Canvas API** — gameplay rendering, particles, procedural shapes
- **Web Audio API** — all sound effects synthesized in code (no audio files)
- **Local Storage** — local Top 10 leaderboard and personal bests

No desktop installation, browser extensions, executables or external data transmission.

## 📁 Project Structure

```
gamecraft/
  index.html          — all screens (welcome, instructions, game, handover, results, leaderboard)
  README.md           — this file
  css/
    styles.css        — neon space theme, HUD, screens, accessibility styles
  js/
    player.js         — name capture and validation
    timer.js          — drift-free 60-second countdown with warning states + resume support
    score.js          — deterministic scoring, combo multiplier, score lock, restore
    leaderboard.js    — local Top 10 + personal best (Local Storage)
    save.js           — save & resume, preferences, full local data reset
    game.js           — canvas engine, entities, input, audio, 2-player flow, screen flow
```

All playable game logic is contained in this submitted source — no external hosting, iframes or wrapper pages.

## 🎨 Assets & Licensing Disclosure

| Asset | Source | License |
|---|---|---|
| Fonts: **Orbitron**, **Rajdhani** | Google Fonts (CDN) | SIL Open Font License 1.1 (open source) |
| All graphics (ship, stars, comets, asteroids, particles, backgrounds) | Drawn procedurally with the Canvas API / CSS — created for this event | Original work (team-owned) |
| All sound effects | Synthesized at runtime with the standard **Web Audio API** — no third-party audio files or libraries; every tone is generated by our own open code in `js/game.js` | Original work (team-owned, openly licensed with this submission) |
| Emoji glyphs (🛡 🧲 ⭐ etc.) | Native OS/browser emoji rendering | System-provided |

**No external libraries, images, audio files or third-party code** are used. The only network request is the Google Fonts stylesheet; the game degrades gracefully to system fonts if offline.

## 🤖 AI Usage Declaration (Sections 3.3 & 7.5)

> **AI Tool Used:** Microsoft Copilot
> **Purpose:** Brainstorming the game concept and storyline, initial HTML/CSS/JavaScript scaffolding, game-loop and collision-detection logic, timer and scoring design, responsive-layout and accessibility suggestions, and documentation drafting.
> **Participant Validation:** All generated code was reviewed, tested, modified and validated by the team. No confidential, client, project, employee or personal information was entered into the AI tool. Only an enterprise Copilot account was used — no personal or public AI accounts.

Additional responsible-AI notes:
- No secrets, credentials, tokens or internal endpoints exist anywhere in the codebase.
- All AI-assisted code and assets were verified for licensing, security and quality before inclusion.
- The team accepts full responsibility for the functionality, security, code quality and compliance of this submission.

## 🌐 Browser Support & Testing

- **Tested on:** current versions of Microsoft Edge and Google Chrome (desktop).
- **Mobile:** playable via touch-drag controls; responsive layout and compact HUD down to small screens.
- **Internet dependency:** none for gameplay (Google Fonts only, with graceful fallback to system fonts when offline).

## ⚠ Known Limitations

- The leaderboard and save data are **device-local** (per requirement 4.6, this is not a centralized event leaderboard).
- Audio requires a first user interaction to start (standard browser autoplay policy); the game is fully understandable with sound muted.
- 2-Player mode is turn-based on one device (fair, private and setup-free by design — no networking).
- If Local Storage is unavailable (e.g., strict private browsing), the game still plays normally but leaderboard, personal bests and save/resume are silently disabled.
- Save & resume restores score, time, combo streak, stats and power-ups; on-screen object positions respawn fresh (this cannot be exploited — the timer and score are restored exactly).
