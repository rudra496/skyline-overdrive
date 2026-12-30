# AI-Powered Workflow Story — `SKYLINE OVERDRIVE`

**Cloud9 × JetBrains: Sky's The Limit Hackathon 2026** · `Category 3: Event Mini Game` · Bonus Prize: **Best AI-Powered Workflow Story**  
**Builder:** Rudra Sarker (Final-Year Industrial & Production Engineering, SUST, Sylhet, Bangladesh)  
**Live Demo:** https://rudrasarker.is-a.dev/skyline-overdrive/ · **Demo Video:** https://youtu.be/2xxoWktPNdo · **Core JetBrains Commit:** [`bb59cac`](https://github.com/rudra496/skyline-overdrive/commit/bb59cac22106b80969eba96974af1b9e4386273b) (`15 files, +343/-30`)

---

## TL;DR — How JetBrains Tools Actually Changed the Build

Instead of blindly accepting generated boilerplate, I used **JetBrains WebStorm `2026.3.2` + JetBrains Air (`Agent Sessions`) + Junie (`v4327.8.0`)** as a **gated reviewer-and-patch loop**: every file read, edit, and shell verification step ran behind Air's explicit diff and command-approval gate.

Result on `SKYLINE OVERDRIVE`:
- Expanded offline service-worker precaching from `7` → **`15` verified local assets** (`skyline-overdrive-v1` → **`v3`**)
- Extracted pure game logic (`game-logic.mjs`) + safe preference storage (`accessibility-preferences.mjs`) with **`15/15` zero-dependency Node unit tests passing**
- Shipped booth-ready **colorblind-safe high-contrast HUD**, `aria-pressed` / `:focus-visible` accessibility, and mobile **touch-drag reticle**
- Caught a real **remote-CDN offline limitation**, rejected **3 bad paths**, and kept zero secrets or machine-local IDE files in Git

---

## JetBrains Tools Genuinely Used
- **JetBrains WebStorm `2026.3.2`** — project & diff review environment (`.idea/modules.xml`, `.idea/skyline-overdrive.iml`, `.idea/vcs.xml` committed; `.idea/workspace.xml` ignored)
- **JetBrains Air** — embedded `Agent Sessions` orchestrator inside WebStorm, stepping through plans and gating shell commands before execution
- **Junie AI Coding Agent (`v4327.8.0`)** — ran 3 scoped engineering sessions inside WebStorm + Air

---

## Live Proof Screenshot
![JetBrains WebStorm + Air Agent Sessions running Junie on sw.js](docs/jetbrains-workflow/01_webstorm_air_sw_cache.png)

*Unedited capture from WebStorm `2026.3.2`: JetBrains Air (`Agent Sessions`) showing Junie's surgical `sw.js (+2 -2)` edit, a harmless `figma-desktop-mcp failed` warning that did not block local analysis, and the interactive `Allow running this command?` approval gate before running Node asset checks.*

---

## Real Moments That Mattered

### 1. The Prompt That Worked (Surgical, Verifiable, Zero Guessing)
```text
Audit sw.js and expand ASSETS so all three games (hub, arcade/neon-strike/,
and arcade/turbo-run/ including both cover WebP assets) cache cleanly for
offline expo Wi-Fi. Keep cache version bumped to v2 and explain each file changed.
```
Why it worked:
- Gave **exact directory scope**, an **acceptance criterion** (all 3 games + cover art), and a **constraint** (explain every changed file — forcing Junie to inspect shipped paths first).
- Junie reproduced the exact omission before editing, kept the diff strictly confined to `sw.js (+2 -2)` initially (later bumped to `v3` when `game-logic.mjs` and `accessibility-preferences.mjs` were added), and caught its own PowerShell quoting failure on the first inline `node -e` check rather than touching app code.

### 2. The Catch I Wouldn't Have Noticed Quickly
While auditing `sw.js`, **Junie flagged that the embedded legacy arcade pages (`arcade/neon-strike/` and `arcade/turbo-run/`) also load a remote styling CDN** — meaning adding every local file to `ASSETS` still cannot guarantee remote CSS loads offline at a dead-Wi-Fi booth. Documenting that honestly beat claiming "100% offline guaranteed."

### 3. Changes I Rejected (And Why)
| Temptation / Suggestion | Decision | Why |
|---|---|---|
| Installing the third-party ACP **Claude Agent** plugin prompt inside Air | **Rejected** | Not covered by the JetBrains AI Ultimate credits — stayed on native bundled **Junie + Air** |
| Clicking **`Continue and don't ask again`** on Junie's `75`-step limit | **Rejected** | Disables the credit guardrail globally; kept the per-run cap on and stopped runs manually once tests were already green on disk |
| Bundling legacy **`Vice City '86`** from my existing `science` arcade repo | **Rejected** | Excluded to avoid trademark/IP risk; kept only original-IP `NEON STRIKE` & `TURBO RUN` |
| Pretending `sw.js` solves external CDN styling offline | **Rejected** | Documented the real limitation explicitly instead of hiding it |
| Committing `.idea/workspace.xml` or any IDE activation artifacts | **Rejected** | Ignored machine-local state; zero promo codes, license IDs, or API keys in Git |

---

## The 3 Scoped `WebStorm + Air + Junie` Sessions (`SKYLINE OVERDRIVE`)

### Session 1 — Offline 3-Game Service Worker Cache (`sw.js`)
- Audited `sw.js` against actual shipped files under `arcade/neon-strike/`, `arcade/turbo-run/`, and `arcade/assets/`.
- Expanded `ASSETS` from `7` → **`15` verified local entries** (hub, `game-logic.mjs`, `accessibility-preferences.mjs`, both arcade HTML/JS bundles, and both `.webp` covers) and bumped cache key `skyline-overdrive-v1` → **`skyline-overdrive-v3`**.
- Flagged the external CDN offline caveat above.

### Session 2 — Pure Logic Extraction & Zero-Dependency Tests
- Created `game-logic.mjs` (`scoreWithCombo`, `rankFor`, `sortLeaderboard`) and `tests/game-logic.test.mjs` (**`13/13 PASS`**).
- Verified combo multipliers `×1`–`×8`, rank thresholds (`B: 2,400`, `A: 3,800`, `S: 5,200`, `S+: 7,000`, default `C`), and descending leaderboard sorting.
- Converted `index.html` to `<script type="module" src="game.js"></script>` and replaced inline scoring/sorting in `game.js` with ES module imports.

### Session 3 — Colorblind-Safe High-Contrast HUD & Touch-Drag Polish
- Created `accessibility-preferences.mjs` (`loadHighContrastPreference`, `saveHighContrastPreference`, `localStorage`-safe fallback) and `tests/accessibility-preferences.test.mjs` (**`2/2 PASS`**).
- Updated `index.html`, `style.css`, and `game.js`: added `#btn-contrast` (`HC` toggle with `aria-pressed` and `:focus-visible` ring), `html.high-contrast` palette (`#000` bg, `#66e6ff` / `#ffe66d` / `#f4ff4a` accents, crisp `P1`/`P2` labels), `DRAG TO STEER` hint, `touch-action: none`, live `DRAG TARGET` canvas reticle, and responsive `@media (max-width: 720px)` rules.

---

## Executed Verification (`SKYLINE OVERDRIVE`)
```text
node --check game.js                                 -> exit 0
node --check sw.js                                   -> exit 0
node --check game-logic.mjs                          -> exit 0
node --check accessibility-preferences.mjs           -> exit 0
node --test tests/game-logic.test.mjs                -> 13/13 PASS (0 fail)
node --test tests/accessibility-preferences.test.mjs -> 2/2 PASS (0 fail)
Total: 15/15 unit tests PASS
```

---

## Post-Submission Proof: The Workflow Stuck (`Dec 22–24, 2026`)
*Note: The entries below are **not** part of the `SKYLINE OVERDRIVE` hackathon submission — they are separate open-source repos where I reused the same `WebStorm + Air + Junie` gated-audit workflow afterward, proving the setup earned a permanent place in my toolkit:*

| Repo | Merged Commit | Real Bug Junie Caught | Verification / Safety Gate |
|---|---|---|---|
| `rudra496/StealthHumanizer` | [`d79885c`](https://github.com/rudra496/StealthHumanizer/commit/d79885c) | Academic formula/newline preservation, 5xx backoff, trusted-IP rate limiter, `10k` eviction cap | `202/202` unit, `6/6` security, `tsc 0`, `0` Dependabot alerts |
| `rudra496/cnc` | [`f83d97a`](https://github.com/rudra496/cnc/commit/f83d97a) | `G83` 34-char `4 GB` OOM DoS, **`60×` spindle-power unit error**, **`27×` full-arc quote undercount**, `%%%` false-safe verdict | `119/119` tests, strict `tsc 0`, `ignoreBuildErrors: false`, `0` alerts |
| `rudra496/sciencelab3d` | [`68010f7`](https://github.com/rudra496/sciencelab3d/commit/68010f7) | SI constants, exact pendulum period, gas-law litre→m³ bug, titration charge balance, respiration `38→32` ATP | Preview deploy caught 2 real TS bugs before `main` (`titration-scene.tsx:57`, `<line>` `TS2322`); `32/32` tests, `tsc 0`, `next build 0`, `0` alerts |
| `rudra496/devroadmaps` | [`08966f5`](https://github.com/rudra496/devroadmaps/commit/08966f5) | XSS/prototype-pollution import guards, `sw.js v7` offline cache, broken roadmap URL & ID mismatches | Stopped at `75`-step cap once code+tests were green to conserve credits; `16/16` syntax, `14/14` tests, `4/4` CI green |
| `rudra496/mindwell` | [`c457abc`](https://github.com/rudra496/mindwell/commit/c457abc) / [`c8a70d0`](https://github.com/rudra496/mindwell/commit/c8a70d0) | Kaan Pete Roi helpline (`09612-119911`, 3 PM–3 AM, not `24/7`), PHQ-9 item-9 safety escalation, Capacitor `*.vercel.app` wildcard, `firestore.rules` schema locks | Stopped before falling back to weaker free tier; `tsc 0`, `37/37` Vitest, `12/12` audit, `0` alerts, rules deployed live |

---

## Key Takeaway
The win wasn't "AI wrote everything." The win was **Air's approval gate + Junie's file-level precision + human refusal to merge unverified diffs** — catching hidden CDN caveats, quoting bugs, compile breaks, and IP risks *before* shipping.

## Honest Tool & IP Disclosure
- Initial static scaffold and 3-game integration were assembled on `Dec 21, 2026` with Antigravity/Gemini; the offline cache audit (`sw.js v3`), ES module extraction, `15/15` unit tests, high-contrast/colorblind HUD, and touch-drag reticle (`bb59cac`) were built and reviewed inside **JetBrains WebStorm `2026.3.2` + JetBrains Air + Junie** (`Dec 22, 2026`).
- Two pre-existing original-IP games from `rudra496/science` (`NEON STRIKE`, `TURBO RUN`) are integrated; legacy `Vice City '86` was excluded.
- Zero promo codes, license IDs, API keys, or `.idea/workspace.xml` are committed.