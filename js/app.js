// Main game controller for 颜奏 FaceBeat (100% browser-local facial rhythm game).
import { LANES, SONGS, buildSongChart, AudioEngine } from "./audioEngine.js";
import { FaceInput, drawMiniFaceMesh } from "./faceInput.js";
import { GameCanvas } from "./gameCanvas.js";
import { exportScorePoster } from "./poster.js";

const PERFECT_MS = 140;
const GREAT_MS = 240;
const GOOD_MS = 330;
const HIGH_SCORE_KEY = "facebeat_highscores_v1";

const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));

const audio = new AudioEngine();
const faceInput = new FaceInput();
let gameCanvas = null;

const state = {
  aiReady: false,
  mode: "camera", // 'camera' | 'keyboard'
  camActive: false,
  camStream: null,
  selectedSongId: SONGS[0].id,
  phase: "idle", // 'idle' | 'countdown' | 'playing' | 'finished'
  chart: [],
  score: 0,
  combo: 0,
  maxCombo: 0,
  counts: { PERFECT: 0, GREAT: 0, GOOD: 0, MISS: 0 },
  snapshots: [],
  lastVideoTs: -1,
  lastRafTs: 0,
  countdownStartTs: 0,
  countdownLastStep: 99,
  countdownText: "",
  laneValues: [0, 0, 0, 0],
  kbActive: [0, 0, 0, 0],
  lastResult: null,
};

function loadHighScores() {
  try {
    return JSON.parse(localStorage.getItem(HIGH_SCORE_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveHighScore(songId, score, rank) {
  const hs = loadHighScores();
  if (!hs[songId] || score > hs[songId].score) {
    hs[songId] = { score, rank };
    try {
      localStorage.setItem(HIGH_SCORE_KEY, JSON.stringify(hs));
    } catch {}
  }
}

function getSelectedSong() {
  return SONGS.find((s) => s.id === state.selectedSongId) || SONGS[0];
}

function setBanner(type, text) {
  const el = $("#statusBanner");
  el.className = "status-banner" + (type ? ` ${type}` : "");
  el.innerHTML = type === "loading"
    ? `<div class="spinner"></div><span>${text}</span>`
    : `<span>${text}</span>`;
}

function renderSongList() {
  const hs = loadHighScores();
  const host = $("#songList");
  host.innerHTML = "";
  for (const s of SONGS) {
    const best = hs[s.id];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "song-item" + (s.id === state.selectedSongId ? " active" : "");
    btn.innerHTML = `
      <div class="song-meta">
        <strong>${s.title}</strong>
        <span>${s.bpm} BPM · ${s.notes.length} 拍${best ? ` · 最高 ${best.score} (${best.rank})` : ""}</span>
      </div>
      <span class="diff-pill ${s.diffClass}">${s.difficulty}</span>
    `;
    btn.addEventListener("click", () => {
      if (state.phase === "playing" || state.phase === "countdown") return;
      state.selectedSongId = s.id;
      renderSongList();
    });
    host.appendChild(btn);
  }
}

function renderMeterBars() {
  const host = $("#actionMeters");
  host.innerHTML = LANES.map(
    (l, i) => `
    <div class="meter-row" data-lane="${i}">
      <div class="meter-head">
        <span>${l.icon} ${l.name} <small class="key-hint">[${l.keyLabel}]</small></span>
        <span class="meter-val" id="meterVal${i}">0%</span>
      </div>
      <div class="meter-track">
        <div class="meter-fill" id="meterFill${i}" style="background:${l.color};width:0%"></div>
        <div class="meter-thresh" id="meterThresh${i}" style="left:30%"></div>
      </div>
    </div>`
  ).join("");
  updateThresholdTicks();
}

function updateThresholdTicks() {
  const { trigger } = faceInput.getThresholds();
  for (let i = 0; i < 4; i++) {
    const tick = $(`#meterThresh${i}`);
    if (tick) tick.style.left = `${Math.min(95, Math.round(trigger[i] * 100))}%`;
  }
}

function updateMeterUi(values) {
  for (let i = 0; i < 4; i++) {
    const pct = Math.min(100, Math.round(values[i] * 100));
    const fill = $(`#meterFill${i}`);
    const val = $(`#meterVal${i}`);
    if (fill) fill.style.width = `${pct}%`;
    if (val) val.textContent = `${pct}%`;
  }
}

function stopCamera() {
  if (state.camStream) {
    state.camStream.getTracks().forEach((t) => t.stop());
    state.camStream = null;
  }
  state.camActive = false;
  const v = $("#pipVideo");
  if (v) v.srcObject = null;
  const mc = $("#pipMesh");
  if (mc) mc.getContext("2d").clearRect(0, 0, mc.width, mc.height);
  $("#camToggleBtn").textContent = "📷 开启摄像头";
  $("#pipEmpty").style.display = "flex";
}

async function startCamera() {
  if (state.camActive) return true;
  if (!state.aiReady) {
    setBanner("loading", "正在等待本地 AI 引擎加载完成…");
    try {
      await faceInput.init();
      state.aiReady = true;
      setBanner("ready", "✅ 本地 AI 引擎就绪！照片与视频仅在浏览器内处理，永不上传。");
    } catch (err) {
      setBanner("error", "⚠️ AI 模型加载失败，可切换「键盘试玩模式」体验：" + (err.message || err));
      return false;
    }
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 480 }, height: { ideal: 360 } },
      audio: false,
    });
    state.camStream = stream;
    const v = $("#pipVideo");
    v.srcObject = stream;
    await v.play();
    state.camActive = true;
    state.lastVideoTs = -1;
    $("#camToggleBtn").textContent = "⏹️ 关闭摄像头";
    $("#pipEmpty").style.display = "none";
    return true;
  } catch (err) {
    alert("无法开启摄像头（可改用「键盘试玩 D F J K」模式）：" + (err.message || err));
    return false;
  }
}

function captureSnapshot(caption) {
  if (!state.camActive || state.snapshots.length >= 4) return;
  const v = $("#pipVideo");
  if (!v || v.readyState < 2) return;
  const c = document.createElement("canvas");
  c.width = 480;
  c.height = 360;
  const ctx = c.getContext("2d");
  ctx.translate(c.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(v, 0, 0, c.width, c.height);
  state.snapshots.push({ canvas: c, caption });
}

function updateHud() {
  $("#hudScore").textContent = state.score.toLocaleString();
  $("#hudCombo").textContent = String(state.combo);
  const done = state.counts.PERFECT + state.counts.GREAT + state.counts.GOOD + state.counts.MISS;
  const weighted = state.counts.PERFECT * 1 + state.counts.GREAT * 0.72 + state.counts.GOOD * 0.42;
  const acc = done > 0 ? (weighted / done) * 100 : 100;
  $("#hudAcc").textContent = `${acc.toFixed(1)}%`;

  if (state.phase === "playing") {
    const song = getSelectedSong();
    const prog = Math.max(0, Math.min(100, (audio.getSongTime() / audio.getSongDuration(song)) * 100));
    $("#progressFill").style.width = `${prog}%`;
  } else {
    $("#progressFill").style.width = "0%";
  }
}

function handleActionTrigger(lane) {
  if (state.phase === "idle") {
    audio.playLaneHit(lane, null, "PERFECT");
    gameCanvas.triggerPadPulse(lane);
    return;
  }
  if (state.phase !== "playing") return;

  const t = audio.getSongTime();
  // Find closest pending note in this lane within GOOD_MS window
  let best = null;
  let bestAbsMs = Infinity;
  for (const n of state.chart) {
    if (n.state !== "pending" || n.lane !== lane) continue;
    const absMs = Math.abs((n.time - t) * 1000);
    if (absMs <= GOOD_MS && absMs < bestAbsMs) {
      best = n;
      bestAbsMs = absMs;
    }
  }

  if (!best) {
    // Play a quiet feedback voice so players still feel responsive
    gameCanvas.triggerPadPulse(lane);
    return;
  }

  best.state = "hit";
  best.deltaMs = Math.round((t - best.time) * 1000);
  let grade = "GOOD";
  let pts = 100;
  if (bestAbsMs <= PERFECT_MS) {
    grade = "PERFECT";
    pts = 300;
  } else if (bestAbsMs <= GREAT_MS) {
    grade = "GREAT";
    pts = 200;
  }
  best.grade = grade;
  state.counts[grade] += 1;
  state.combo += 1;
  if (state.combo > state.maxCombo) state.maxCombo = state.combo;
  const feverMult = state.combo >= 10 ? 1.2 : 1.0;
  state.score += Math.round((pts + Math.min(state.combo, 20) * 12) * feverMult);

  audio.playLaneHit(lane, best.midi, grade);
  gameCanvas.triggerHitFx(lane, grade, grade === "PERFECT" && state.combo >= 10 ? "FEVER!" : `${grade}!`);

  // Capture memorable facial action moments
  if (state.camActive) {
    const label = `${LANES[lane].icon} ${LANES[lane].name} · ${grade}`;
    if (state.snapshots.length === 0 && grade === "PERFECT") {
      captureSnapshot(`首击完美：${label}`);
    } else if (state.combo === 5 || state.combo === 10 || state.combo === 20) {
      captureSnapshot(`${state.combo} 连击高光：${label}`);
    } else if (state.snapshots.length < 4 && Math.random() < 0.14) {
      captureSnapshot(`高能瞬间：${label}`);
    }
  }

  updateHud();
}

async function startGame() {
  audio.unlock();
  if (state.mode === "camera" && !state.camActive) {
    const ok = await startCamera();
    if (!ok) return;
  }

  const song = getSelectedSong();
  state.chart = buildSongChart(song);
  state.score = 0;
  state.combo = 0;
  state.maxCombo = 0;
  state.counts = { PERFECT: 0, GREAT: 0, GOOD: 0, MISS: 0 };
  state.snapshots = [];
  state.lastResult = null;
  faceInput.resetTriggers();
  if (state.camActive) faceInput.startCalibration();

  $("#resultModal").classList.remove("open");
  $("#startBtn").disabled = true;
  $("#stopBtn").disabled = false;
  state.phase = "countdown";
  state.countdownStartTs = performance.now();
  state.countdownLastStep = 99;
  state.countdownText = "3";
  updateHud();
}

function stopGame(showResults = true) {
  audio.stop();
  state.phase = showResults ? "finished" : "idle";
  $("#startBtn").disabled = false;
  $("#stopBtn").disabled = true;
  if (showResults) {
    finishAndShowResults();
  } else {
    state.countdownText = "";
    updateHud();
  }
}

function finishAndShowResults() {
  const song = getSelectedSong();
  // Any remaining pending notes count as MISS if song ended naturally; ignore if early stop with 0 hits
  const hitTotal = state.counts.PERFECT + state.counts.GREAT + state.counts.GOOD;
  const judged = hitTotal + state.counts.MISS;
  const denom = Math.max(1, judged);
  const weighted = state.counts.PERFECT * 1 + state.counts.GREAT * 0.72 + state.counts.GOOD * 0.42;
  const accuracy = (weighted / denom) * 100;

  let rank = "C";
  if (accuracy >= 95 && hitTotal > 0) rank = "S+";
  else if (accuracy >= 88 && hitTotal > 0) rank = "S";
  else if (accuracy >= 76 && hitTotal > 0) rank = "A";
  else if (accuracy >= 60 && hitTotal > 0) rank = "B";

  if (hitTotal > 0) {
    saveHighScore(song.id, state.score, rank);
    renderSongList();
  }
  audio.playFinishFanfare(rank);

  state.lastResult = {
    songTitle: song.title,
    difficulty: song.difficulty,
    modeLabel: state.mode === "camera" ? "摄像头颜艺" : "键盘试玩",
    rank,
    score: state.score,
    accuracy,
    maxCombo: state.maxCombo,
    counts: { ...state.counts },
    snapshots: [...state.snapshots],
  };

  $("#resRank").textContent = rank;
  $("#resRank").className = "rank-badge " + (rank.startsWith("S") ? "s" : rank === "A" ? "a" : rank === "B" ? "b" : "c");
  $("#resSongTitle").textContent = `${song.title}（${song.difficulty}）`;
  $("#resScore").textContent = state.score.toLocaleString();
  $("#resAcc").textContent = `${accuracy.toFixed(1)}%`;
  $("#resCombo").textContent = String(state.maxCombo);
  $("#resPerfect").textContent = String(state.counts.PERFECT);
  $("#resGreat").textContent = String(state.counts.GREAT);
  $("#resGood").textContent = String(state.counts.GOOD);
  $("#resMiss").textContent = String(state.counts.MISS);

  const snapHost = $("#resSnapGrid");
  const snapWrap = $("#resSnapWrap");
  if (state.snapshots.length > 0) {
    snapWrap.style.display = "block";
    snapHost.innerHTML = "";
    state.snapshots.forEach((sn) => {
      const fig = document.createElement("figure");
      fig.className = "snap-card";
      const copy = document.createElement("canvas");
      copy.width = sn.canvas.width;
      copy.height = sn.canvas.height;
      copy.getContext("2d").drawImage(sn.canvas, 0, 0);
      const cap = document.createElement("figcaption");
      cap.textContent = sn.caption;
      fig.appendChild(copy);
      fig.appendChild(cap);
      snapHost.appendChild(fig);
    });
  } else {
    snapWrap.style.display = "none";
  }

  $("#resultModal").classList.add("open");
}

function tick(now) {
  const dt = Math.min(0.05, state.lastRafTs ? (now - state.lastRafTs) / 1000 : 0.016);
  state.lastRafTs = now;

  // Decay keyboard visual pulses
  for (let i = 0; i < 4; i++) {
    state.kbActive[i] = Math.max(0, state.kbActive[i] - dt * 4.5);
  }

  // Run MediaPipe face tracking on live webcam frames
  let activeValues = [...state.kbActive];
  if (state.camActive) {
    const v = $("#pipVideo");
    if (v.readyState >= 2 && v.currentTime !== state.lastVideoTs) {
      state.lastVideoTs = v.currentTime;
      const f = faceInput.detectFrame(v, now);
      const meshCanvas = $("#pipMesh");
      if (f) {
        state.laneValues = f.values;
        drawMiniFaceMesh(meshCanvas.getContext("2d"), f.landmarks, meshCanvas.width, meshCanvas.height, faceInput.activeState);
        if (state.mode === "camera") {
          for (const lane of f.triggeredLanes) {
            handleActionTrigger(lane);
          }
        }
      } else {
        meshCanvas.getContext("2d").clearRect(0, 0, meshCanvas.width, meshCanvas.height);
      }
    }
    if (state.mode === "camera") {
      activeValues = state.laneValues.map((v, i) => Math.max(v, state.kbActive[i]));
    }
  }
  updateMeterUi(activeValues);

  // Countdown phase (2.4s = 3, 2, 1, GO!)
  if (state.phase === "countdown") {
    const elapsed = (now - state.countdownStartTs) / 1000;
    const step = elapsed < 0.7 ? 3 : elapsed < 1.4 ? 2 : elapsed < 2.1 ? 1 : 0;
    if (step !== state.countdownLastStep) {
      state.countdownLastStep = step;
      if (step > 0) {
        state.countdownText = String(step);
        audio.playCountdownTick(false);
      } else {
        state.countdownText = "GO!";
        audio.playCountdownTick(true);
        if (state.camActive) faceInput.finishCalibration();
        state.phase = "playing";
        audio.startSong(getSelectedSong(), 0.05);
      }
    }
  }

  // Active song loop: check missed notes & song finish
  let songTime = 0;
  if (state.phase === "playing") {
    songTime = audio.getSongTime();
    const song = getSelectedSong();
    for (const n of state.chart) {
      if (n.state === "pending" && songTime - n.time > GOOD_MS / 1000) {
        n.state = "miss";
        n.grade = "MISS";
        state.counts.MISS += 1;
        state.combo = 0;
        audio.playMiss();
        gameCanvas.triggerMissFx(n.lane);
        updateHud();
      }
    }
    updateHud();
    if (songTime >= audio.getSongDuration(song) + 0.35) {
      stopGame(true);
    }
  }

  gameCanvas.render(dt, {
    phase: state.phase,
    countdownText: state.countdownText,
    song: getSelectedSong(),
    songTime,
    notes: state.chart,
    laneValues: activeValues,
    thresholds: faceInput.getThresholds().trigger,
    combo: state.combo,
    mode: state.mode,
  });

  requestAnimationFrame(tick);
}

function wireEvents() {
  $("#startBtn").addEventListener("click", startGame);
  $("#stopBtn").addEventListener("click", () => {
    if (state.phase === "playing") stopGame(true);
    else if (state.phase === "countdown") stopGame(false);
  });

  $("#camToggleBtn").addEventListener("click", async () => {
    if (state.camActive) stopCamera();
    else await startCamera();
  });

  $$("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const m = btn.dataset.mode;
      state.mode = m;
      $$("[data-mode]").forEach((b) => b.classList.toggle("active", b === btn));
      if (m === "keyboard" && state.camActive) {
        stopCamera();
      }
    });
  });

  $$("[data-sens]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const s = btn.dataset.sens;
      faceInput.setSensitivity(s);
      $$("[data-sens]").forEach((b) => b.classList.toggle("active", b === btn));
      updateThresholdTicks();
    });
  });

  // Keyboard support (always active so players can test or play without camera)
  const keyMap = { d: 0, f: 1, j: 2, k: 3 };
  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    const lane = keyMap[e.key.toLowerCase()];
    if (lane === undefined) return;
    state.kbActive[lane] = 0.95;
    handleActionTrigger(lane);
  });

  // Clicking on the 4 bottom pads on canvas also triggers (handy on mobile/touch)
  $("#gameCanvas").addEventListener("pointerdown", (e) => {
    const rect = e.target.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 560;
    const y = ((e.clientY - rect.top) / rect.height) * 680;
    if (y >= 520) {
      const lane = Math.floor((x - 24) / ((560 - 48) / 4));
      if (lane >= 0 && lane <= 3) {
        state.kbActive[lane] = 0.95;
        handleActionTrigger(lane);
      }
    }
  });

  // Results modal buttons
  $("#resCloseBtn").addEventListener("click", () => {
    $("#resultModal").classList.remove("open");
    state.phase = "idle";
  });
  $("#resReplayBtn").addEventListener("click", () => {
    $("#resultModal").classList.remove("open");
    startGame();
  });
  $("#resExportBtn").addEventListener("click", () => {
    if (!state.lastResult) return;
    exportScorePoster({
      ...state.lastResult,
      includePhotos: !$("#resHidePhotos").checked,
    });
  });
}

async function boot() {
  gameCanvas = new GameCanvas($("#gameCanvas"));
  renderSongList();
  renderMeterBars();
  wireEvents();
  updateHud();
  requestAnimationFrame(tick);

  setBanner("loading", "正在本地初始化 AI 引擎（约 3.6 MB，加载后完全断网可用）…");
  try {
    await faceInput.init();
    state.aiReady = true;
    setBanner("ready", "✅ 本地 AI 引擎就绪！照片与视频仅在你浏览器内处理，绝不上传。");
  } catch (err) {
    setBanner("error", "⚠️ AI 引擎加载失败，可切换「键盘试玩模式」畅玩：" + (err.message || err));
  }
}

boot();
