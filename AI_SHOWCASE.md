# AI-Powered Workflow Story — `SKYLINE OVERDRIVE` (`$1,000` Bonus Prize)

Built for the **Cloud9 × JetBrains: Sky's The Limit Hackathon 2026** (`Category 3: Event Mini Game`) by **Rudra Sarker** (B.Sc. Industrial & Production Engineering, SUST, Sylhet, Bangladesh).

## JetBrains Tools Genuinely Used
- **JetBrains WebStorm `2026.3.2`** (`.idea/modules.xml`, `.idea/skyline-overdrive.iml`, `.idea/vcs.xml` committed; machine-local `.idea/workspace.xml` excluded via `.gitignore`)
- **JetBrains Air** (embedded `Agent Sessions` orchestrator inside WebStorm, reviewing diffs and approving shell verification commands)
- **Junie AI Coding Agent** (`v4327.8.0`, running inside WebStorm + Air across 3 scoped engineering sessions)

*License activated cleanly via the official Cloud9 × JetBrains hackathon 2-month All Products Pack + JetBrains AI Ultimate promo codes (Dec 22, 2026).*

---

## Real Engineering Proof Screenshot
![JetBrains WebStorm + Air Agent Sessions running Junie on sw.js](docs/jetbrains-workflow/01_webstorm_air_sw_cache.png)

*Live capture inside WebStorm `2026.3.2` showing JetBrains Air (`Agent Sessions`), Junie editing `sw.js (+2 -2)`, and the interactive command-approval gate before running Node verification.*

---

## 3 Real Agentic Sessions Completed & Reviewed

### Session 1 — Offline 3-Game Service Worker Cache (`sw.js`)
- **Goal:** Audit `sw.js` and ensure all three arcade games and cover art cache cleanly for flaky expo Wi-Fi.
- **What Junie/Air Changed:**
  - Verified concrete shipped paths under `arcade/neon-strike/`, `arcade/turbo-run/`, and `arcade/assets/`.
  - Expanded `ASSETS` from `7` entries → **`15` verified local entries** (including `game-logic.mjs`, `accessibility-preferences.mjs`, both arcade HTML/JS bundles, and both `.webp` covers) and bumped the cache key from **`skyline-overdrive-v1` → `skyline-overdrive-v3`**.
- **Real Engineering Catch by Junie:** Flagged that the legacy embedded arcade pages also reference a **remote styling CDN**, which cannot be guaranteed offline merely by precaching local paths — a genuine limitation documented honestly for production expo setups.
- **Friction Caught & Fixed:** The first inline `node -e` check failed under PowerShell quoting rules; Junie caught the quoting mismatch and re-ran cleanly without touching shipped code unnecessarily.

### Session 2 — Extracted Pure Logic & Deterministic Unit Tests
- **Goal:** Isolate pure scoring/ranking/sorting logic and add zero-dependency Node tests.
- **Files Created:**
  - `game-logic.mjs` (`scoreWithCombo`, `rankFor`, `sortLeaderboard`)
  - `tests/game-logic.test.mjs` (**`13/13 PASS`**)
- **What It Verifies:**
  - Combo multipliers `×1` through `×8`
  - `rankFor()` thresholds (`B: 2,400`, `A: 3,800`, `S: 5,200`, `S+: 7,000`, default `C`)
  - Descending `sortLeaderboard()` ordering
- **Wiring:** Converted `index.html` script tag to `<script type="module" src="game.js"></script>` and replaced inline scoring/sorting inside `game.js` with ES module imports.

### Session 3 — Colorblind-Safe High-Contrast HUD & Mobile Touch-Drag Polish
- **Goal:** Improve expo visibility under harsh booth lighting and narrow touchscreens without breaking `16:9` framing or 2P Duel controls.
- **Files Created / Updated:**
  - `accessibility-preferences.mjs` (`loadHighContrastPreference`, `saveHighContrastPreference`, `localStorage`-safe with graceful fallback when storage is unavailable)
  - `tests/accessibility-preferences.test.mjs` (**`2/2 PASS`**)
  - `index.html`, `style.css`, `game.js`: Added `#btn-contrast` (`HC` button with `aria-pressed` & `:focus-visible` ring), `html.high-contrast` palette (`#000` bg, `#66e6ff` / `#ffe66d` / `#f4ff4a` colorblind-safe accents, crisp `P1`/`P2` craft labels), `DRAG TO STEER` touch hint, `touch-action: none`, live `DRAG TARGET` canvas reticle while dragging, and responsive `@media (max-width: 720px)` HUD layout.

---

## Executed Verification Evidence (`2026-12-22`)
```text
node --check game.js                        -> exit 0
node --check sw.js                          -> exit 0
node --check game-logic.mjs                 -> exit 0
node --check accessibility-preferences.mjs  -> exit 0
node --test tests/game-logic.test.mjs       -> 13/13 PASS (0 fail)
node --test tests/accessibility-preferences.test.mjs -> 2/2 PASS (0 fail)
Total: 15/15 unit tests PASS
```

---

## Honest Disclosure & IP Hygiene
- Initial static scaffold and 3-game arcade suite integration were planned/assembled during the Submission Period (`Dec 21, 2026`) using Antigravity/Gemini; the offline cache audit, ES module extraction, `15/15` unit tests, high-contrast/colorblind HUD, and mobile touch-drag polish above were executed and reviewed inside **JetBrains WebStorm `2026.3.2` + JetBrains Air + Junie** (`Dec 22, 2026`).
- Two pre-existing original-IP games from `rudra496/science` (`NEON STRIKE`, `TURBO RUN`) are integrated; legacy `Vice City '86` was intentionally excluded to eliminate trademark risk.
- Zero promo codes, license IDs, API keys, or machine-local IDE files (`.idea/workspace.xml`) are committed.
