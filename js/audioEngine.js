// Pure WebAudio synthesizer, backing-track lookahead scheduler, and 3 original rhythm charts.

export const LANES = [
  { id: "jaw", icon: "😮", name: "张嘴", key: "d", keyLabel: "D", color: "#22d3ee", glow: "rgba(34,211,238,0.55)" },
  { id: "brow", icon: "🤨", name: "挑眉", key: "f", keyLabel: "F", color: "#a78bfa", glow: "rgba(167,139,250,0.55)" },
  { id: "smile", icon: "😁", name: "咧嘴", key: "j", keyLabel: "J", color: "#fb7185", glow: "rgba(251,113,133,0.55)" },
  { id: "pucker", icon: "😗", name: "嘟嘴", key: "k", keyLabel: "K", color: "#fbbf24", glow: "rgba(251,191,36,0.55)" },
];

// Helper: MIDI note number -> frequency (Hz)
const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

// C-major / A-minor pop chord progressions (4-beat bars)
const PROG_WARMUP = [
  [48, 55, 60, 64], // C
  [45, 52, 57, 60], // Am
  [41, 48, 53, 57], // F
  [43, 50, 55, 59], // G
];

const PROG_NEON = [
  [45, 52, 57, 60], // Am
  [41, 48, 53, 57], // F
  [48, 55, 60, 64], // C
  [43, 50, 55, 59], // G
];

const PROG_MASTER = [
  [45, 52, 57, 60], // Am
  [43, 50, 55, 59], // G
  [41, 48, 53, 57], // F
  [40, 47, 52, 56], // E7 vibe
];

export const SONGS = [
  {
    id: "warmup",
    title: "入门热身 · 颜艺节拍",
    difficulty: "简单",
    diffClass: "easy",
    bpm: 96,
    leadInBeats: 4,
    totalBeats: 48,
    scrollSpeed: 290,
    chordProg: PROG_WARMUP,
    notes: [
      // Bar 1-2: introduce Jaw & Brow
      { beat: 4, lane: 0, midi: 60 },
      { beat: 6, lane: 0, midi: 64 },
      { beat: 8, lane: 1, midi: 67 },
      { beat: 10, lane: 1, midi: 64 },
      // Bar 3-4: introduce Smile & Pucker
      { beat: 12, lane: 2, midi: 69 },
      { beat: 14, lane: 2, midi: 67 },
      { beat: 16, lane: 3, midi: 64 },
      { beat: 18, lane: 3, midi: 62 },
      // Bar 5-6: playful 4-action wave
      { beat: 20, lane: 0, midi: 60 },
      { beat: 21.5, lane: 1, midi: 62 },
      { beat: 23, lane: 2, midi: 64 },
      { beat: 24.5, lane: 3, midi: 67 },
      { beat: 26, lane: 2, midi: 64 },
      { beat: 27.5, lane: 0, midi: 60 },
      // Bar 7-8: cheerful bounce
      { beat: 29, lane: 1, midi: 69 },
      { beat: 30, lane: 0, midi: 67 },
      { beat: 31.5, lane: 2, midi: 72 },
      { beat: 33, lane: 3, midi: 67 },
      { beat: 34.5, lane: 0, midi: 64 },
      { beat: 36, lane: 1, midi: 62 },
      // Bar 9-11: finale groove
      { beat: 37.5, lane: 2, midi: 64 },
      { beat: 38.5, lane: 3, midi: 67 },
      { beat: 40, lane: 0, midi: 69 },
      { beat: 41, lane: 2, midi: 72 },
      { beat: 42, lane: 1, midi: 74 },
      { beat: 43, lane: 3, midi: 72 },
      { beat: 44, lane: 0, midi: 76 },
      { beat: 45.5, lane: 2, midi: 72 },
    ],
  },
  {
    id: "neon",
    title: "霓虹打碟 · 眉飞色舞",
    difficulty: "标准",
    diffClass: "normal",
    bpm: 112,
    leadInBeats: 4,
    totalBeats: 64,
    scrollSpeed: 345,
    chordProg: PROG_NEON,
    notes: [
      { beat: 4, lane: 0, midi: 69 }, { beat: 5, lane: 1, midi: 72 }, { beat: 6.5, lane: 2, midi: 76 },
      { beat: 8, lane: 3, midi: 74 }, { beat: 9, lane: 0, midi: 72 }, { beat: 10.5, lane: 2, midi: 69 },
      { beat: 12, lane: 1, midi: 65 }, { beat: 13, lane: 2, midi: 69 }, { beat: 14, lane: 0, midi: 72 },
      { beat: 15.5, lane: 3, midi: 74 },
      { beat: 17, lane: 2, midi: 72 }, { beat: 18, lane: 1, midi: 76 }, { beat: 19, lane: 0, midi: 79 },
      { beat: 20, lane: 3, midi: 76 }, { beat: 21, lane: 2, midi: 74 }, { beat: 22.5, lane: 1, midi: 72 },
      { beat: 24, lane: 0, midi: 67 }, { beat: 25, lane: 3, midi: 71 }, { beat: 26, lane: 2, midi: 74 },
      { beat: 27, lane: 1, midi: 71 },
      // Mid groove with faster call-and-response
      { beat: 28.5, lane: 0, midi: 69 }, { beat: 29.5, lane: 2, midi: 72 }, { beat: 30.5, lane: 0, midi: 76 },
      { beat: 31.5, lane: 3, midi: 74 }, { beat: 32.5, lane: 1, midi: 72 }, { beat: 33.5, lane: 2, midi: 69 },
      { beat: 35, lane: 0, midi: 65 }, { beat: 36, lane: 1, midi: 69 }, { beat: 37, lane: 3, midi: 72 },
      { beat: 38, lane: 2, midi: 76 }, { beat: 39, lane: 1, midi: 74 }, { beat: 40, lane: 0, midi: 72 },
      // Double-note teaser!
      { beat: 42, lane: 0, midi: 76 }, { beat: 42, lane: 1, midi: 72 },
      { beat: 44, lane: 2, midi: 74 }, { beat: 45, lane: 3, midi: 71 },
      { beat: 46, lane: 0, midi: 72 }, { beat: 47, lane: 1, midi: 76 },
      { beat: 48, lane: 2, midi: 79 }, { beat: 49.5, lane: 3, midi: 76 },
      { beat: 51, lane: 0, midi: 74 }, { beat: 52, lane: 1, midi: 72 }, { beat: 53, lane: 2, midi: 69 },
      { beat: 54.5, lane: 3, midi: 71 }, { beat: 56, lane: 0, midi: 72 }, { beat: 57, lane: 2, midi: 76 },
      { beat: 58.5, lane: 1, midi: 79 }, { beat: 60, lane: 0, midi: 81 }, { beat: 60, lane: 2, midi: 76 },
    ],
  },
  {
    id: "master",
    title: "鬼畜狂想 · 颜艺宗师",
    difficulty: "困难",
    diffClass: "hard",
    bpm: 126,
    leadInBeats: 4,
    totalBeats: 72,
    scrollSpeed: 400,
    chordProg: PROG_MASTER,
    notes: [
      { beat: 4, lane: 0, midi: 69 }, { beat: 5, lane: 2, midi: 72 }, { beat: 6, lane: 1, midi: 76 }, { beat: 7, lane: 3, midi: 74 },
      { beat: 8, lane: 0, midi: 79 }, { beat: 9, lane: 1, midi: 76 }, { beat: 10, lane: 2, midi: 74 }, { beat: 11, lane: 3, midi: 71 },
      { beat: 12, lane: 0, midi: 72 }, { beat: 12, lane: 1, midi: 69 },
      { beat: 13.5, lane: 2, midi: 76 }, { beat: 14.5, lane: 3, midi: 74 },
      { beat: 16, lane: 1, midi: 76 }, { beat: 17, lane: 0, midi: 72 }, { beat: 18, lane: 3, midi: 69 }, { beat: 19, lane: 2, midi: 72 },
      // Double combos
      { beat: 20, lane: 2, midi: 76 }, { beat: 20, lane: 1, midi: 72 },
      { beat: 21.5, lane: 0, midi: 79 }, { beat: 22.5, lane: 3, midi: 76 },
      { beat: 24, lane: 0, midi: 74 }, { beat: 25, lane: 2, midi: 71 }, { beat: 26, lane: 1, midi: 74 }, { beat: 27, lane: 3, midi: 67 },
      { beat: 28, lane: 0, midi: 72 }, { beat: 28, lane: 3, midi: 69 },
      { beat: 29.5, lane: 1, midi: 74 }, { beat: 30.5, lane: 2, midi: 76 },
      // Rapid alternating section
      { beat: 32, lane: 0, midi: 69 }, { beat: 32.75, lane: 1, midi: 72 }, { beat: 33.5, lane: 2, midi: 76 }, { beat: 34.25, lane: 3, midi: 74 },
      { beat: 35, lane: 0, midi: 76 }, { beat: 36, lane: 2, midi: 79 }, { beat: 37, lane: 1, midi: 76 }, { beat: 38, lane: 3, midi: 72 },
      { beat: 39.5, lane: 0, midi: 74 }, { beat: 40.5, lane: 2, midi: 76 },
      { beat: 42, lane: 0, midi: 81 }, { beat: 42, lane: 1, midi: 76 },
      { beat: 44, lane: 2, midi: 79 }, { beat: 44, lane: 1, midi: 74 },
      { beat: 46, lane: 3, midi: 76 }, { beat: 47, lane: 0, midi: 72 }, { beat: 48, lane: 2, midi: 74 }, { beat: 49, lane: 1, midi: 76 },
      // Chorus climax
      { beat: 50, lane: 0, midi: 79 }, { beat: 51, lane: 3, midi: 76 }, { beat: 52, lane: 1, midi: 74 }, { beat: 53, lane: 2, midi: 72 },
      { beat: 54, lane: 0, midi: 76 }, { beat: 54, lane: 1, midi: 72 },
      { beat: 55.5, lane: 2, midi: 79 }, { beat: 56.5, lane: 3, midi: 76 },
      { beat: 58, lane: 0, midi: 81 }, { beat: 59, lane: 1, midi: 79 }, { beat: 60, lane: 2, midi: 76 }, { beat: 61, lane: 3, midi: 74 },
      { beat: 62, lane: 0, midi: 76 }, { beat: 62, lane: 1, midi: 72 },
      { beat: 63.5, lane: 2, midi: 79 }, { beat: 64.5, lane: 1, midi: 81 },
      { beat: 66, lane: 0, midi: 81 }, { beat: 66, lane: 2, midi: 76 },
      { beat: 68, lane: 3, midi: 76 }, { beat: 68, lane: 1, midi: 72 },
    ],
  },
];

export function buildSongChart(song) {
  const secPerBeat = 60 / song.bpm;
  return song.notes
    .map((n, idx) => ({
      id: idx,
      beat: n.beat,
      time: n.beat * secPerBeat,
      lane: n.lane,
      midi: n.midi,
      state: "pending", // pending | hit | miss
      grade: null,
      deltaMs: null,
    }))
    .sort((a, b) => a.time - b.time || a.lane - b.lane);
}

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.timerId = null;
    this.song = null;
    this.songStartCtxTime = 0;
    this.nextStepIdx = 0;
    this.isPlaying = false;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.72;
      this.master.connect(this.ctx.destination);
      this._buildNoiseBuffer();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  _buildNoiseBuffer() {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * 0.25);
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;
  }

  startSong(song, delaySec = 0.08) {
    this.unlock();
    this.stop();
    this.song = song;
    this.songStartCtxTime = this.ctx.currentTime + delaySec;
    this.nextStepIdx = 0;
    this.isPlaying = true;
    this.timerId = setInterval(() => this._scheduler(), 25);
  }

  stop() {
    this.isPlaying = false;
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  getSongTime() {
    if (!this.ctx || !this.isPlaying) return 0;
    return this.ctx.currentTime - this.songStartCtxTime;
  }

  getSongDuration(song) {
    return song.totalBeats * (60 / song.bpm);
  }

  _scheduler() {
    if (!this.isPlaying || !this.song) return;
    const secPerBeat = 60 / this.song.bpm;
    const secPerEighth = secPerBeat * 0.5;
    const totalSteps = this.song.totalBeats * 2;
    const lookAhead = 0.14;

    while (this.nextStepIdx < totalSteps) {
      const stepTime = this.songStartCtxTime + this.nextStepIdx * secPerEighth;
      if (stepTime > this.ctx.currentTime + lookAhead) break;
      if (stepTime >= this.ctx.currentTime - 0.05) {
        this._scheduleBackingStep(this.nextStepIdx, stepTime, secPerEighth);
      }
      this.nextStepIdx += 1;
    }
  }

  _scheduleBackingStep(step, t, stepDur) {
    const bar = Math.floor(step / 8);
    const pos = step % 8; // 8 eighth notes per bar
    const prog = this.song.chordProg;
    const chord = prog[bar % prog.length];

    // Kick on 0, 4 (and syncopated 6 for higher difficulties)
    if (pos === 0 || pos === 4 || (this.song.diffClass !== "easy" && pos === 6 && bar % 2 === 1)) {
      this._kick(t, pos === 0 ? 0.52 : 0.42);
    }
    // Snare on 2, 6 (only after lead-in beat 4)
    if (step >= 8 && (pos === 2 || pos === 6)) {
      this._snare(t, 0.22);
    }
    // Closed hi-hat on every eighth note after lead-in
    if (step >= 4) {
      this._hihat(t, pos % 2 === 1 ? 0.11 : 0.07);
    }
    // Sub-bass pulsing
    if (step >= 8 && (pos === 0 || pos === 3 || pos === 4 || pos === 7)) {
      const bassNote = pos === 7 ? chord[0] + 7 : chord[0];
      this._bass(t, midiToFreq(bassNote - 12), stepDur * 1.4, pos === 0 ? 0.24 : 0.18);
    }
    // Warm pad chord on start of each bar
    if (step >= 8 && pos === 0) {
      this._padChord(t, chord, stepDur * 7.6, 0.055);
    }
  }

  _kick(t, vol) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(145, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.11);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  _snare(t, vol) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1800;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t);
    src.stop(t + 0.13);
  }

  _hihat(t, vol) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 6500;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t);
    src.stop(t + 0.05);
  }

  _bass(t, freq, dur, vol) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, t);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(420, t);
    filter.frequency.exponentialRampToValueAtTime(160, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  _padChord(t, midis, dur, vol) {
    midis.slice(1).forEach((m) => {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(midiToFreq(m), t);
      filter.type = "lowpass";
      filter.frequency.value = 1100;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    });
  }

  // Distinct musical synth voice per facial action lane
  playLaneHit(lane, midi = null, grade = "PERFECT") {
    this.unlock();
    const t = this.ctx.currentTime;
    const boost = grade === "PERFECT" ? 1.0 : grade === "GREAT" ? 0.85 : 0.7;
    const defaultMidis = [64, 67, 72, 76];
    const m = midi || defaultMidis[lane] || 67;
    const freq = midiToFreq(m);

    if (lane === 0) {
      // 😮 Jaw: bright lead synth
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc2.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 1.005, t);
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2800, t);
      filter.frequency.exponentialRampToValueAtTime(900, t + 0.24);
      gain.gain.setValueAtTime(0.24 * boost, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(filter); osc2.connect(filter);
      filter.connect(gain); gain.connect(this.master);
      osc.start(t); osc2.start(t);
      osc.stop(t + 0.28); osc2.stop(t + 0.28);
    } else if (lane === 1) {
      // 🤨 Brow: lush 3-note chord stab
      [0, 4, 7].forEach((iv) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(midiToFreq(m + iv), t);
        gain.gain.setValueAtTime(0.14 * boost, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(gain); gain.connect(this.master);
        osc.start(t); osc.stop(t + 0.3);
      });
    } else if (lane === 2) {
      // 😁 Smile: funky bright pluck + crisp clap
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(freq, t);
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(freq * 2.5, t);
      filter.Q.value = 1.8;
      gain.gain.setValueAtTime(0.24 * boost, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(filter); filter.connect(gain); gain.connect(this.master);
      osc.start(t); osc.stop(t + 0.22);
      this._snare(t, 0.14 * boost);
    } else {
      // 😗 Pucker: playful upward bell pop
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq * 0.78, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, t + 0.08);
      osc.frequency.exponentialRampToValueAtTime(freq, t + 0.16);
      gain.gain.setValueAtTime(0.32 * boost, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain); gain.connect(this.master);
      osc.start(t); osc.stop(t + 0.26);
    }
  }

  playMiss() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(135, t);
    osc.frequency.exponentialRampToValueAtTime(72, t + 0.12);
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t); osc.stop(t + 0.15);
  }

  playCountdownTick(isGo = false) {
    this.unlock();
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isGo ? "triangle" : "sine";
    osc.frequency.setValueAtTime(isGo ? 880 : 520, t);
    gain.gain.setValueAtTime(isGo ? 0.28 : 0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + (isGo ? 0.28 : 0.12));
    osc.connect(gain); gain.connect(this.master);
    osc.start(t); osc.stop(t + (isGo ? 0.3 : 0.14));
  }

  playFinishFanfare(rank) {
    this.unlock();
    const notes = rank.startsWith("S") ? [60, 64, 67, 72, 76] : rank === "A" ? [60, 64, 67, 72] : [60, 62, 64];
    const base = this.ctx.currentTime + 0.05;
    notes.forEach((m, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(midiToFreq(m), base + i * 0.09);
      gain.gain.setValueAtTime(0.22, base + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, base + i * 0.09 + 0.42);
      osc.connect(gain); gain.connect(this.master);
      osc.start(base + i * 0.09); osc.stop(base + i * 0.09 + 0.45);
    });
  }
}
