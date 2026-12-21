import { rankFor, scoreWithCombo, sortLeaderboard } from "./game-logic.mjs";
import { loadHighContrastPreference, saveHighContrastPreference } from "./accessibility-preferences.mjs";

(() => {
  "use strict";

  const W = 1280;
  const H = 720;
  const ROUND_SECONDS = 60.0;
  const STORAGE_KEY = "skyline_overdrive_board_v1";
  const IDLE_RESET_SECONDS = 25;

  const canvas = document.getElementById("arena");
  const ctx = canvas.getContext("2d");

  const ui = {
    time: document.getElementById("hud-time"),
    score: document.getElementById("hud-score"),
    score2: document.getElementById("hud-score2"),
    p1Label: document.getElementById("p1-label"),
    p2Pill: document.getElementById("p2-pill"),
    combo: document.getElementById("hud-combo"),
    status: document.getElementById("status-line"),
    titleOverlay: document.getElementById("overlay-title"),
    endOverlay: document.getElementById("overlay-end"),
    endEyebrow: document.getElementById("end-eyebrow"),
    endTitle: document.getElementById("end-title"),
    endK1: document.getElementById("end-k1"),
    endK2: document.getElementById("end-k2"),
    endK3: document.getElementById("end-k3"),
    endK4: document.getElementById("end-k4"),
    endScore: document.getElementById("end-score"),
    endCombo: document.getElementById("end-combo"),
    endParries: document.getElementById("end-parries"),
    endRank: document.getElementById("end-rank"),
    board: document.getElementById("leaderboard"),
    bestTag: document.getElementById("best-tag"),
    saveForm: document.getElementById("save-score-form"),
    tagInput: document.getElementById("player-tag"),
    resetCount: document.getElementById("reset-countdown"),
    btnMute: document.getElementById("btn-mute"),
    btnContrast: document.getElementById("btn-contrast"),
    btnKiosk: document.getElementById("btn-kiosk"),
    btnPause: document.getElementById("btn-pause"),
    touchBar: document.getElementById("touch-bar"),
    btnTouchDash: document.getElementById("btn-touch-dash"),
  };

  let highContrast = loadHighContrastPreference();
  document.documentElement.classList.toggle("high-contrast", highContrast);
  ui.btnContrast.setAttribute("aria-pressed", String(highContrast));

  // Web Audio Synth (zero external assets, offline safe)
  const audio = {
    ctx: null,
    muted: false,
    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return this.ctx;
    },
    tone(freq, dur, type = "triangle", gain = 0.09, slideTo = null) {
      const ac = this.ensure();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
      g.gain.setValueAtTime(gain, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(now);
      osc.stop(now + dur);
    },
    orb(combo) { this.tone(420 + Math.min(combo, 12) * 55, 0.13, "triangle", 0.08, 760 + combo * 40); },
    parry() { this.tone(180, 0.18, "sawtooth", 0.12, 640); this.tone(880, 0.22, "sine", 0.07, 1320); },
    hit() { this.tone(150, 0.22, "square", 0.11, 52); },
    dash() { this.tone(300, 0.09, "sine", 0.06, 620); },
    tick(urgent) { this.tone(urgent ? 780 : 520, 0.06, "sine", 0.05); },
    win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.18, "triangle", 0.08), i * 85)); },
  };

  function loadBoard() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (Array.isArray(parsed) && parsed.length) return parsed;
    } catch (_) {}
    return [
      { name: "SKY-PRO", score: 6420, mode: "SOLO" },
      { name: "NOVA", score: 5180, mode: "SOLO" },
      { name: "PULSE", score: 4250, mode: "SOLO" },
      { name: "KITE", score: 3400, mode: "SOLO" },
    ];
  }

  function saveBoard(rows) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(rows.slice(0, 8))); } catch (_) {}
  }

  function renderBoard() {
    const rows = loadBoard();
    ui.board.innerHTML = "";
    rows.slice(0, 6).forEach((r, idx) => {
      const li = document.createElement("li");
      li.textContent = "";
      const left = document.createElement("span");
      left.textContent = `${idx + 1}. ${String(r.name).slice(0, 10)}`;
      const right = document.createElement("span");
      right.className = "cyan";
      right.textContent = `${Number(r.score).toLocaleString()}`;
      li.appendChild(left);
      li.appendChild(right);
      ui.board.appendChild(li);
    });
    ui.bestTag.textContent = `BEST: ${rows[0] ? Number(rows[0].score).toLocaleString() : 0}`;
  }

  const keys = new Set();
  const pointer = { active: false, pointerId: null, x: W * 0.5, y: H * 0.5 };

  window.addEventListener("keydown", (e) => {
    const code = e.code;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) {
      if (document.activeElement !== ui.tagInput) e.preventDefault();
    }
    if (!keys.has(code)) {
      if (state.mode === "playing") {
        if (code === "Space" || code === "ShiftLeft") triggerDash(state.players[0]);
        if (state.duel && (code === "Enter" || code === "Slash" || code === "ShiftRight")) triggerDash(state.players[1]);
      } else if (state.mode === "title" && code === "Space" && document.activeElement !== ui.tagInput) {
        startGame(false);
      }
      if (code === "Escape" && state.mode === "playing") togglePause();
    }
    keys.add(code);
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));

  canvas.addEventListener("pointerdown", (e) => {
    if (state.mode !== "playing" || state.duel) return;
    e.preventDefault();
    pointer.active = true;
    pointer.pointerId = e.pointerId;
    canvas.setPointerCapture?.(e.pointerId);
    updatePointer(e);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!pointer.active || pointer.pointerId !== e.pointerId || state.mode !== "playing" || state.duel) return;
    updatePointer(e);
  });
  function releasePointer(e) {
    if (pointer.pointerId !== e.pointerId) return;
    pointer.active = false;
    pointer.pointerId = null;
  }
  canvas.addEventListener("pointerup", releasePointer);
  canvas.addEventListener("pointercancel", releasePointer);
  canvas.addEventListener("lostpointercapture", releasePointer);
  window.addEventListener("pointerup", releasePointer);

  function toArena(e) {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  }

  function updatePointer(e) {
    const pt = toArena(e);
    pointer.x = Math.max(0, Math.min(W, pt.x));
    pointer.y = Math.max(0, Math.min(H, pt.y));
  }

  // Stars / parallax background grid
  const stars = Array.from({ length: 65 }, (_, i) => ({
    x: (i * 197) % W,
    y: (i * 131) % H,
    s: 1 + (i % 3),
    v: 20 + (i % 5) * 16,
  }));

  function mkPlayer(id, x, y, color) {
    return {
      id, x, y, vx: 0, vy: 0, r: 17, color,
      score: 0, combo: 1, maxCombo: 1, comboTimer: 0,
      parries: 0, hits: 0, orbs: 0,
      dashTime: 0, dashCd: 0, invuln: 0,
      trail: [],
    };
  }

  const state = {
    mode: "title", // title | playing | paused | end
    duel: false,
    timeLeft: ROUND_SECONDS,
    elapsed: 0,
    spawnOrbT: 0,
    spawnWallT: 0,
    spawnGateT: 0,
    hitstop: 0,
    shake: 0,
    endIdleLeft: IDLE_RESET_SECONDS,
    lastSecond: 60,
    players: [mkPlayer(1, W * 0.5, H * 0.55, "#00aeef")],
    orbs: [],
    walls: [],
    gates: [],
    particles: [],
    popups: [],
    savedThisRun: false,
    lastResult: null,
  };

  function seedWorld() {
    state.orbs = [];
    state.walls = [];
    state.gates = [];
    state.particles = [];
    state.popups = [];
    for (let i = 0; i < 6; i++) spawnOrb();
  }

  function spawnOrb() {
    const golden = Math.random() < 0.22;
    state.orbs.push({
      x: 90 + Math.random() * (W - 180),
      y: 90 + Math.random() * (H - 180),
      r: golden ? 15 : 11,
      golden,
      pts: golden ? 250 : 100,
      life: golden ? 6.5 : 11,
      pulse: Math.random() * 6.28,
    });
  }

  function spawnWall() {
    const speedBase = 230 + (ROUND_SECONDS - state.timeLeft) * 4.2;
    const vertical = Math.random() < 0.52;
    if (vertical) {
      const fromLeft = Math.random() < 0.5;
      const gapY = 140 + Math.random() * (H - 280);
      state.walls.push({
        kind: "v",
        x: fromLeft ? -28 : W + 28,
        y: 0,
        vx: fromLeft ? speedBase : -speedBase,
        vy: 0,
        w: 22,
        gapPos: gapY,
        gapSize: 165,
        parried: false,
      });
    } else {
      const fromTop = Math.random() < 0.5;
      const gapX = 180 + Math.random() * (W - 360);
      state.walls.push({
        kind: "h",
        x: 0,
        y: fromTop ? -28 : H + 28,
        vx: 0,
        vy: fromTop ? speedBase * 0.85 : -speedBase * 0.85,
        h: 22,
        gapPos: gapX,
        gapSize: 220,
        parried: false,
      });
    }
  }

  function spawnGate() {
    state.gates.push({
      x: 200 + Math.random() * (W - 400),
      y: 160 + Math.random() * (H - 320),
      r: 58,
      ttl: 5.5,
      claimedBy: 0,
    });
  }

  function burst(x, y, color, count = 14, speed = 260) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 50 + Math.random() * speed;
      state.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0.35 + Math.random() * 0.35, maxLife: 0.7, r: 2 + Math.random() * 3.5, color,
      });
    }
  }

  function popup(x, y, text, color) {
    state.popups.push({ x, y, text, color, life: 0.85 });
  }

  function triggerDash(p) {
    if (p.dashCd > 0) return;
    p.dashTime = 0.24;
    p.dashCd = 0.75;
    p.invuln = Math.max(p.invuln, 0.28);
    if (Math.hypot(p.vx, p.vy) < 40) p.vx = 1;
    audio.dash();
    burst(p.x, p.y, p.color, 10, 170);
  }

  function startGame(duel) {
    audio.ensure();
    state.duel = duel;
    state.mode = "playing";
    state.timeLeft = ROUND_SECONDS;
    state.elapsed = 0;
    state.spawnOrbT = 0.6;
    state.spawnWallT = 1.6;
    state.spawnGateT = 4.5;
    state.hitstop = 0;
    state.shake = 0;
    state.lastSecond = 60;
    state.savedThisRun = false;
    state.players = duel
      ? [mkPlayer(1, W * 0.34, H * 0.5, "#00aeef"), mkPlayer(2, W * 0.66, H * 0.5, "#f59e0b")]
      : [mkPlayer(1, W * 0.5, H * 0.5, "#00aeef")];
    seedWorld();

    ui.titleOverlay.hidden = true;
    ui.endOverlay.hidden = true;
    ui.p2Pill.hidden = !duel;
    ui.p1Label.textContent = duel ? "P1" : "SCORE";
    ui.btnPause.hidden = false;
    ui.btnPause.textContent = "⏸";
    ui.status.textContent = duel ? "LIVE · 2P BOOTH DUEL" : "LIVE · SOLO 60S BLITZ";
    ui.touchBar.hidden = !("ontouchstart" in window || navigator.maxTouchPoints > 0) || duel;
  }

  function togglePause() {
    if (state.mode === "playing") {
      state.mode = "paused";
      ui.btnPause.textContent = "▶";
      ui.status.textContent = "PAUSED · ESC TO RESUME";
    } else if (state.mode === "paused") {
      state.mode = "playing";
      ui.btnPause.textContent = "⏸";
      ui.status.textContent = state.duel ? "LIVE · 2P BOOTH DUEL" : "LIVE · SOLO 60S BLITZ";
    }
  }

  function endGame() {
    state.mode = "end";
    state.endIdleLeft = IDLE_RESET_SECONDS;
    ui.btnPause.hidden = true;
    ui.touchBar.hidden = true;
    audio.win();

    const p1 = state.players[0];
    if (state.duel) {
      const p2 = state.players[1];
      const winner = p1.score === p2.score ? "DRAW!" : (p1.score > p2.score ? "P1 (CYAN) WINS!" : "P2 (GOLD) WINS!");
      ui.endEyebrow.textContent = "2-PLAYER BOOTH DUEL COMPLETE";
      ui.endTitle.textContent = winner;
      ui.endK1.textContent = "P1 SCORE";
      ui.endK2.textContent = "P2 SCORE";
      ui.endK3.textContent = "TOTAL PARRIES";
      ui.endK4.textContent = "MARGIN";
      ui.endScore.textContent = p1.score.toLocaleString();
      ui.endCombo.textContent = p2.score.toLocaleString();
      ui.endParries.textContent = `${p1.parries + p2.parries}`;
      ui.endRank.textContent = Math.abs(p1.score - p2.score).toLocaleString();
      ui.saveForm.hidden = true;
      state.lastResult = { duel: true, winner, p1: p1.score, p2: p2.score, parries: p1.parries + p2.parries };
    } else {
      const rank = rankFor(p1.score);
      ui.endEyebrow.textContent = "RUN COMPLETE · 3-SECOND BOOTH TURNAROUND";
      ui.endTitle.textContent = `RANK ${rank} — ${p1.score >= 5200 ? "OVERDRIVE!" : "SOLID RUN!"}`;
      ui.endK1.textContent = "SCORE";
      ui.endK2.textContent = "MAX COMBO";
      ui.endK3.textContent = "PARRIES";
      ui.endK4.textContent = "RANK";
      ui.endScore.textContent = p1.score.toLocaleString();
      ui.endCombo.textContent = `×${p1.maxCombo}`;
      ui.endParries.textContent = `${p1.parries}`;
      ui.endRank.textContent = rank;
      ui.saveForm.hidden = false;
      state.lastResult = { duel: false, score: p1.score, maxCombo: p1.maxCombo, parries: p1.parries, orbs: p1.orbs, rank };
    }
    ui.endOverlay.hidden = false;
    ui.status.textContent = "RUN COMPLETE · READY FOR NEXT PLAYER";
  }

  function goTitle() {
    state.mode = "title";
    state.duel = false;
    state.players = [mkPlayer(1, W * 0.5, H * 0.5, "#00aeef")];
    seedWorld();
    ui.endOverlay.hidden = true;
    ui.titleOverlay.hidden = false;
    ui.btnPause.hidden = true;
    ui.p2Pill.hidden = true;
    ui.touchBar.hidden = true;
    ui.status.textContent = "READY · ATTRACT MODE";
    renderBoard();
  }

  function updatePlayerInput(p, dt, isAttract) {
    let dx = 0, dy = 0;
    if (isAttract) {
      // Live AI pilot chases nearest orb for dynamic kiosk attract mode
      let target = state.orbs[0];
      let best = 1e9;
      for (const o of state.orbs) {
        const d = Math.hypot(o.x - p.x, o.y - p.y);
        if (d < best) { best = d; target = o; }
      }
      if (target) {
        dx = target.x - p.x;
        dy = target.y - p.y;
      }
      if (Math.random() < dt * 0.35) triggerDash(p);
    } else if (state.duel) {
      if (p.id === 1) {
        if (keys.has("KeyA")) dx -= 1;
        if (keys.has("KeyD")) dx += 1;
        if (keys.has("KeyW")) dy -= 1;
        if (keys.has("KeyS")) dy += 1;
      } else {
        if (keys.has("ArrowLeft")) dx -= 1;
        if (keys.has("ArrowRight")) dx += 1;
        if (keys.has("ArrowUp")) dy -= 1;
        if (keys.has("ArrowDown")) dy += 1;
      }
    } else {
      if (keys.has("KeyA") || keys.has("ArrowLeft")) dx -= 1;
      if (keys.has("KeyD") || keys.has("ArrowRight")) dx += 1;
      if (keys.has("KeyW") || keys.has("ArrowUp")) dy -= 1;
      if (keys.has("KeyS") || keys.has("ArrowDown")) dy += 1;
      if (dx === 0 && dy === 0 && pointer.active) {
        const px = pointer.x - p.x, py = pointer.y - p.y;
        const dist = Math.hypot(px, py);
        if (dist > 10) { dx = px / dist; dy = py / dist; }
      }
    }

    const len = Math.hypot(dx, dy);
    if (len > 0.01) { dx /= len; dy /= len; }
    const speed = p.dashTime > 0 ? 780 : 415;
    p.vx += (dx * speed - p.vx) * Math.min(1, dt * 15);
    p.vy += (dy * speed - p.vy) * Math.min(1, dt * 15);
    p.x = Math.max(30, Math.min(W - 30, p.x + p.vx * dt));
    p.y = Math.max(30, Math.min(H - 30, p.y + p.vy * dt));

    if (p.dashTime > 0) p.dashTime -= dt;
    if (p.dashCd > 0) p.dashCd -= dt;
    if (p.invuln > 0) p.invuln -= dt;
    if (p.comboTimer > 0) {
      p.comboTimer -= dt;
      if (p.comboTimer <= 0) p.combo = 1;
    }

    p.trail.push({ x: p.x, y: p.y, dash: p.dashTime > 0 });
    if (p.trail.length > 14) p.trail.shift();
  }

  function wallHitsPlayer(w, p) {
    if (w.kind === "v") {
      if (p.x + p.r < w.x || p.x - p.r > w.x + w.w) return false;
      return p.y - p.r < w.gapPos - w.gapSize * 0.5 || p.y + p.r > w.gapPos + w.gapSize * 0.5;
    }
    if (p.y + p.r < w.y || p.y - p.r > w.y + w.h) return false;
    return p.x - p.r < w.gapPos - w.gapSize * 0.5 || p.x + p.r > w.gapPos + w.gapSize * 0.5;
  }

  function step(dt) {
    state.elapsed += dt;
    for (const s of stars) {
      s.x -= s.v * dt;
      if (s.x < 0) s.x = W;
    }

    if (state.mode === "paused") return;
    if (state.mode === "end") {
      state.endIdleLeft -= dt;
      ui.resetCount.textContent = String(Math.max(0, Math.ceil(state.endIdleLeft)));
      if (state.endIdleLeft <= 0 && document.activeElement !== ui.tagInput) goTitle();
      return;
    }

    if (state.hitstop > 0) { state.hitstop -= dt; return; }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 28);

    const isAttract = state.mode === "title";
    if (!isAttract) {
      state.timeLeft -= dt;
      const curSec = Math.ceil(state.timeLeft);
      if (curSec < state.lastSecond && curSec <= 5 && curSec > 0) audio.tick(true);
      state.lastSecond = curSec;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        ui.time.textContent = "0.0";
        endGame();
        return;
      }
    }

    // Spawners
    state.spawnOrbT -= dt;
    if (state.spawnOrbT <= 0 && state.orbs.length < (state.duel ? 10 : 7)) {
      spawnOrb();
      state.spawnOrbT = isAttract ? 1.1 : Math.max(0.55, 1.15 - state.elapsed * 0.008);
    }
    state.spawnWallT -= dt;
    if (state.spawnWallT <= 0) {
      spawnWall();
      state.spawnWallT = isAttract ? 2.4 : Math.max(1.15, 2.5 - state.elapsed * 0.02);
    }
    state.spawnGateT -= dt;
    if (state.spawnGateT <= 0 && state.gates.length < 2) {
      spawnGate();
      state.spawnGateT = 6.5;
    }

    for (const p of state.players) updatePlayerInput(p, dt, isAttract);

    // Orbs
    for (let i = state.orbs.length - 1; i >= 0; i--) {
      const o = state.orbs[i];
      o.life -= dt;
      o.pulse += dt * 4;
      let taken = false;
      for (const p of state.players) {
        if (Math.hypot(p.x - o.x, p.y - o.y) < p.r + o.r + 6) {
          p.combo = Math.min(8, p.combo + 1);
          p.maxCombo = Math.max(p.maxCombo, p.combo);
          p.comboTimer = 3.2;
          p.orbs += 1;
          const gain = scoreWithCombo(o.pts, p.combo);
          p.score += gain;
          burst(o.x, o.y, o.golden ? "#f59e0b" : "#00aeef", o.golden ? 18 : 11, 240);
          if (!isAttract) {
            popup(o.x, o.y - 14, `+${gain}`, o.golden ? "#f59e0b" : "#7dd3fc");
            audio.orb(p.combo);
          }
          taken = true;
          break;
        }
      }
      if (taken || o.life <= 0) state.orbs.splice(i, 1);
    }

    // Sky-gates (stand inside briefly or dash through for burst bonus)
    for (let i = state.gates.length - 1; i >= 0; i--) {
      const g = state.gates[i];
      g.ttl -= dt;
      let claimed = false;
      for (const p of state.players) {
        if (Math.hypot(p.x - g.x, p.y - g.y) < g.r) {
          const bonus = 400 * p.combo;
          p.score += bonus;
          p.combo = Math.min(8, p.combo + 1);
          p.maxCombo = Math.max(p.maxCombo, p.combo);
          p.comboTimer = 3.5;
          burst(g.x, g.y, "#10b981", 22, 290);
          if (!isAttract) {
            popup(g.x, g.y, `SKY-GATE +${bonus}!`, "#10b981");
            audio.parry();
          }
          claimed = true;
          break;
        }
      }
      if (claimed || g.ttl <= 0) state.gates.splice(i, 1);
    }

    // Walls & Dash-Parry
    for (let i = state.walls.length - 1; i >= 0; i--) {
      const w = state.walls[i];
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      for (const p of state.players) {
        if (wallHitsPlayer(w, p)) {
          if (p.dashTime > 0 && !w.parried) {
            w.parried = true;
            p.parries += 1;
            const bonus = 350 * p.combo;
            p.score += bonus;
            p.combo = Math.min(8, p.combo + 1);
            p.maxCombo = Math.max(p.maxCombo, p.combo);
            p.comboTimer = 3.6;
            if (!isAttract) {
              state.hitstop = 0.045;
              state.shake = 10;
              popup(p.x, p.y - 26, `PARRY +${bonus}!`, "#f59e0b");
              audio.parry();
            }
            burst(p.x, p.y, "#f59e0b", 22, 340);
          } else if (p.invuln <= 0 && !w.parried) {
            p.invuln = 1.05;
            p.hits += 1;
            p.combo = 1;
            p.score = Math.max(0, p.score - 200);
            if (!isAttract) {
              state.shake = 14;
              popup(p.x, p.y - 22, "SHIELD BREAK -200", "#ff5b5b");
              audio.hit();
            }
            burst(p.x, p.y, "#ff5b5b", 18, 280);
          }
        }
      }
      if (w.x < -80 || w.x > W + 80 || w.y < -80 || w.y > H + 80) state.walls.splice(i, 1);
    }

    // Particles & popups
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vx *= 0.94; pt.vy *= 0.94;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pp = state.popups[i];
      pp.y -= 48 * dt;
      pp.life -= dt;
      if (pp.life <= 0) state.popups.splice(i, 1);
    }

    // HUD
    ui.time.textContent = isAttract ? "60.0" : state.timeLeft.toFixed(1);
    ui.score.textContent = state.players[0].score.toLocaleString();
    ui.combo.textContent = `×${state.players[0].combo}`;
    if (state.duel && state.players[1]) ui.score2.textContent = state.players[1].score.toLocaleString();
  }

  function render() {
    ctx.save();
    if (state.shake > 0) {
      const sx = (Math.random() - 0.5) * state.shake;
      const sy = (Math.random() - 0.5) * state.shake;
      ctx.translate(sx, sy);
    }

    // Sky-arena gradient + subtle tactical grid
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "#061325");
    grad.addColorStop(0.5, "#0a203d");
    grad.addColorStop(1, "#04101f");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(56, 189, 248, 0.07)";
    ctx.lineWidth = 1;
    const off = (state.elapsed * 28) % 64;
    for (let x = -off; x < W; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += 64) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Stars
    ctx.fillStyle = "rgba(186, 230, 253, 0.45)";
    for (const s of stars) ctx.fillRect(s.x, s.y, s.s, s.s);

    // Gates
    for (const g of state.gates) {
      const a = Math.min(1, g.ttl);
      ctx.save();
      ctx.strokeStyle = `rgba(16, 185, 129, ${0.4 + 0.5 * Math.sin(state.elapsed * 6)})`;
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 8]);
      ctx.beginPath(); ctx.arc(g.x, g.y, g.r, state.elapsed * 2, state.elapsed * 2 + Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = `rgba(16, 185, 129, ${0.09 * a})`;
      ctx.fill();
      ctx.fillStyle = "#6ee7b7";
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("GATE", g.x, g.y + 4);
      ctx.restore();
    }

    // Hazard walls
    for (const w of state.walls) {
      ctx.save();
      ctx.fillStyle = w.parried ? "rgba(245, 158, 11, 0.35)" : "rgba(255, 91, 91, 0.85)";
      ctx.shadowBlur = w.parried ? 10 : 18;
      ctx.shadowColor = w.parried ? "#f59e0b" : "#ff5b5b";
      if (w.kind === "v") {
        const topH = Math.max(0, w.gapPos - w.gapSize * 0.5);
        const botY = w.gapPos + w.gapSize * 0.5;
        ctx.fillRect(w.x, 0, w.w, topH);
        ctx.fillRect(w.x, botY, w.w, Math.max(0, H - botY));
      } else {
        const leftW = Math.max(0, w.gapPos - w.gapSize * 0.5);
        const rightX = w.gapPos + w.gapSize * 0.5;
        ctx.fillRect(0, w.y, leftW, w.h);
        ctx.fillRect(rightX, w.y, Math.max(0, W - rightX), w.h);
      }
      ctx.restore();
    }

    // Orbs
    for (const o of state.orbs) {
      const r = o.r + Math.sin(o.pulse) * 2.5;
      ctx.save();
      ctx.shadowBlur = 18;
      ctx.shadowColor = o.golden ? "#f59e0b" : "#00aeef";
      ctx.fillStyle = o.golden ? "#fbbf24" : "#38bdf8";
      ctx.beginPath(); ctx.arc(o.x, o.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(o.x, o.y, r * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Players
    for (const p of state.players) {
      // Trail
      for (let i = 0; i < p.trail.length; i++) {
        const tr = p.trail[i];
        const frac = (i + 1) / p.trail.length;
        ctx.fillStyle = tr.dash ? `rgba(245, 158, 11, ${frac * 0.45})` : (p.id === 1 ? `rgba(0, 174, 239, ${frac * 0.35})` : `rgba(245, 158, 11, ${frac * 0.35})`);
        ctx.beginPath(); ctx.arc(tr.x, tr.y, p.r * frac * 0.85, 0, Math.PI * 2); ctx.fill();
      }
      ctx.save();
      const blink = p.invuln > 0 && p.dashTime <= 0 && Math.floor(p.invuln * 16) % 2 === 0;
      ctx.globalAlpha = blink ? 0.45 : 1;
      ctx.shadowBlur = p.dashTime > 0 ? 30 : 18;
      const playerColor = highContrast ? (p.id === 1 ? "#66e6ff" : "#ffe66d") : p.color;
      ctx.shadowColor = p.dashTime > 0 ? "#fbbf24" : playerColor;
      ctx.fillStyle = p.dashTime > 0 ? "#ffffff" : playerColor;
      // Diamond jet craft (100% original geometric icon)
      const ang = Math.atan2(p.vy || 0, p.vx || 1);
      ctx.translate(p.x, p.y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(p.r + 6, 0);
      ctx.lineTo(-p.r + 2, -p.r * 0.78);
      ctx.lineTo(-p.r + 8, 0);
      ctx.lineTo(-p.r + 2, p.r * 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      if (highContrast) {
        ctx.save();
        ctx.font = "900 13px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#000";
        ctx.strokeText(`P${p.id}`, p.x, p.y + p.r + 18);
        ctx.fillStyle = "#fff";
        ctx.fillText(`P${p.id}`, p.x, p.y + p.r + 18);
        ctx.restore();
      }

      // Dash cooldown ring
      if (p.dashCd > 0) {
        const prog = 1 - p.dashCd / 0.75;
        ctx.strokeStyle = "rgba(255,255,255,0.4)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
        ctx.stroke();
      }
    }

    if (pointer.active && state.mode === "playing" && !state.duel) {
      ctx.save();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 3;
      ctx.shadowColor = "#000";
      ctx.shadowBlur = 4;
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, 17, 0, Math.PI * 2);
      ctx.moveTo(pointer.x - 24, pointer.y);
      ctx.lineTo(pointer.x - 10, pointer.y);
      ctx.moveTo(pointer.x + 10, pointer.y);
      ctx.lineTo(pointer.x + 24, pointer.y);
      ctx.moveTo(pointer.x, pointer.y - 24);
      ctx.lineTo(pointer.x, pointer.y - 10);
      ctx.moveTo(pointer.x, pointer.y + 10);
      ctx.lineTo(pointer.x, pointer.y + 24);
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = "900 11px Segoe UI, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("DRAG TARGET", pointer.x + 23, pointer.y - 20);
      ctx.restore();
    }

    // Particles
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Popups
    ctx.font = "900 18px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    for (const pp of state.popups) {
      ctx.globalAlpha = Math.max(0, pp.life / 0.85);
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, pp.x, pp.y);
    }
    ctx.globalAlpha = 1;

    if (state.mode === "paused") {
      ctx.fillStyle = "rgba(3, 10, 20, 0.55)";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#fff";
      ctx.font = "900 42px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("PAUSED", W / 2, H / 2);
    }

    ctx.restore();
  }

  function downloadShareCard() {
    const r = state.lastResult;
    if (!r) return;
    const c = document.createElement("canvas");
    c.width = 1080; c.height = 1080;
    const g = c.getContext("2d");
    const bg = g.createLinearGradient(0, 0, 1080, 1080);
    bg.addColorStop(0, "#061325"); bg.addColorStop(0.6, "#0d2b52"); bg.addColorStop(1, "#00aeef");
    g.fillStyle = bg; g.fillRect(0, 0, 1080, 1080);
    g.strokeStyle = "rgba(255,255,255,0.22)"; g.lineWidth = 4; g.strokeRect(48, 48, 984, 984);

    g.fillStyle = "#7dd3fc"; g.font = "700 26px Segoe UI, sans-serif"; g.textAlign = "center";
    g.fillText("EXPO BOOTH ARCADE · 60-SECOND BLITZ", 540, 160);
    g.fillStyle = "#ffffff"; g.font = "900 84px Segoe UI, sans-serif";
    g.fillText("SKYLINE", 540, 265);
    g.fillStyle = "#00aeef";
    g.fillText("OVERDRIVE", 540, 355);

    if (r.duel) {
      g.fillStyle = "#fbbf24"; g.font = "900 58px Segoe UI, sans-serif";
      g.fillText(r.winner, 540, 520);
      g.fillStyle = "#ffffff"; g.font = "800 44px Segoe UI, sans-serif";
      g.fillText(`P1: ${r.p1.toLocaleString()}   vs   P2: ${r.p2.toLocaleString()}`, 540, 620);
      g.fillStyle = "#cbd5e1"; g.font = "600 30px Segoe UI, sans-serif";
      g.fillText(`Total Dash-Parries: ${r.parries}`, 540, 710);
    } else {
      const tag = (ui.tagInput.value || "PLAYER").trim().toUpperCase().slice(0, 10);
      g.fillStyle = "#e2e8f0"; g.font = "700 34px Segoe UI, sans-serif";
      g.fillText(tag, 540, 470);
      g.fillStyle = "#38bdf8"; g.font = "900 128px Segoe UI, sans-serif";
      g.fillText(r.score.toLocaleString(), 540, 610);
      g.fillStyle = "#10b981"; g.font = "800 42px Segoe UI, sans-serif";
      g.fillText(`RANK ${r.rank}  ·  MAX ×${r.maxCombo}  ·  ${r.parries} PARRIES`, 540, 710);
    }
    g.fillStyle = "rgba(255,255,255,0.75)"; g.font = "600 24px Segoe UI, sans-serif";
    g.fillText("100% Offline PWA · Built for Cloud9 × JetBrains Hackathon 2026", 540, 920);
    g.fillStyle = "#7dd3fc"; g.font = "700 22px Segoe UI, sans-serif";
    g.fillText("rudra496.github.io/skyline-overdrive", 540, 965);

    c.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `skyline-overdrive-${Date.now()}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    }, "image/png");
  }

  // Controls binding
  document.getElementById("btn-play-solo").addEventListener("click", () => startGame(false));
  document.getElementById("btn-play-duel").addEventListener("click", () => startGame(true));
  document.getElementById("btn-replay").addEventListener("click", () => startGame(state.duel));
  document.getElementById("btn-home").addEventListener("click", goTitle);
  document.getElementById("btn-share-card").addEventListener("click", downloadShareCard);
  ui.btnContrast.addEventListener("click", () => {
    highContrast = !highContrast;
    document.documentElement.classList.toggle("high-contrast", highContrast);
    ui.btnContrast.setAttribute("aria-pressed", String(highContrast));
    saveHighContrastPreference(highContrast);
  });
  ui.btnTouchDash.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (state.mode === "playing") triggerDash(state.players[0]);
  });
  ui.btnPause.addEventListener("click", togglePause);
  ui.btnMute.addEventListener("click", () => {
    audio.muted = !audio.muted;
    ui.btnMute.textContent = audio.muted ? "🔇" : "🔊";
  });
  ui.btnKiosk.addEventListener("click", () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  });
  ui.saveForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (state.savedThisRun || !state.lastResult || state.lastResult.duel) return;
    const name = (ui.tagInput.value || "PLAYER").trim().toUpperCase().slice(0, 10);
    const rows = loadBoard();
    rows.push({ name, score: state.lastResult.score, mode: "SOLO" });
    sortLeaderboard(rows);
    saveBoard(rows);
    renderBoard();
    state.savedThisRun = true;
    ui.saveForm.hidden = true;
    ui.status.textContent = `SAVED ${name} — ${state.lastResult.score.toLocaleString()}`;
  });

  // Service worker (offline kiosk reliability)
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  // Main fixed-dt capped loop
  renderBoard();
  seedWorld();
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    step(dt);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
