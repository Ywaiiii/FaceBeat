// 60fps Neon Arcade 4-lane rhythm highway canvas renderer.
import { LANES } from "./audioEngine.js";

const W = 560;
const H = 680;
const PAD_X = 24;
const LANE_W = (W - PAD_X * 2) / 4;
const HIT_Y = 556;
const TOP_Y = 74;

const GRADE_COLORS = {
  PERFECT: "#34d399",
  GREAT: "#22d3ee",
  GOOD: "#fbbf24",
  MISS: "#fb7185",
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class GameCanvas {
  constructor(canvas) {
    this.canvas = canvas;
    this.canvas.width = W;
    this.canvas.height = H;
    this.ctx = canvas.getContext("2d");
    this.particles = [];
    this.rings = [];
    this.popups = [];
    this.padFlash = [0, 0, 0, 0];
    this.shake = 0;
  }

  triggerHitFx(lane, grade, text = null) {
    const cx = PAD_X + lane * LANE_W + LANE_W * 0.5;
    const color = GRADE_COLORS[grade] || LANES[lane].color;
    this.padFlash[lane] = 1.0;
    if (grade === "PERFECT") this.shake = 3.5;

    this.rings.push({ x: cx, y: HIT_Y, r: 16, maxR: 72, alpha: 0.95, color });
    const count = grade === "PERFECT" ? 18 : grade === "GREAT" ? 12 : 6;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = 80 + Math.random() * 190;
      this.particles.push({
        x: cx,
        y: HIT_Y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        life: 0.42 + Math.random() * 0.25,
        age: 0,
        size: 3 + Math.random() * 3.5,
        color: i % 2 === 0 ? color : "#ffffff",
      });
    }
    this.popups.push({
      x: cx,
      y: HIT_Y - 38,
      text: text || `${grade}!`,
      color,
      age: 0,
      life: 0.65,
    });
  }

  triggerMissFx(lane) {
    const cx = PAD_X + lane * LANE_W + LANE_W * 0.5;
    this.popups.push({
      x: cx,
      y: HIT_Y - 30,
      text: "MISS",
      color: GRADE_COLORS.MISS,
      age: 0,
      life: 0.55,
    });
  }

  triggerPadPulse(lane) {
    this.padFlash[lane] = Math.max(this.padFlash[lane], 0.85);
  }

  render(dt, state) {
    const ctx = this.ctx;
    const {
      phase, // 'idle' | 'countdown' | 'playing' | 'finished'
      countdownText = "",
      song = null,
      songTime = 0,
      notes = [],
      laneValues = [0, 0, 0, 0],
      thresholds = [0.3, 0.45, 0.36, 0.3],
      combo = 0,
      mode = "camera",
    } = state;

    // Decay FX
    this.shake = Math.max(0, this.shake - dt * 18);
    for (let i = 0; i < 4; i++) {
      this.padFlash[i] = Math.max(0, this.padFlash[i] - dt * 3.8);
    }

    ctx.save();
    if (this.shake > 0.1) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    // Background
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#090d19");
    bg.addColorStop(0.7, "#0e1528");
    bg.addColorStop(1, "#131831");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // FEVER border glow when combo >= 10
    if (combo >= 10 && phase === "playing") {
      const pulse = 0.38 + 0.22 * Math.sin(performance.now() * 0.01);
      const fg = ctx.createLinearGradient(0, 0, W, H);
      fg.addColorStop(0, `rgba(34,211,238,${pulse})`);
      fg.addColorStop(0.5, `rgba(167,139,250,${pulse})`);
      fg.addColorStop(1, `rgba(251,113,133,${pulse})`);
      ctx.strokeStyle = fg;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, W - 6, H - 6);
    }

    // Lane vertical rails & subtle background tint
    for (let i = 0; i < 4; i++) {
      const x = PAD_X + i * LANE_W;
      const lane = LANES[i];
      const act = Math.min(1, laneValues[i] / Math.max(0.15, thresholds[i] * 1.4));
      if (act > 0.05 || this.padFlash[i] > 0.05) {
        const g = ctx.createLinearGradient(0, TOP_Y, 0, HIT_Y + 20);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(1, lane.glow.replace("0.55", (0.08 + 0.16 * Math.max(act, this.padFlash[i])).toFixed(3)));
        ctx.fillStyle = g;
        ctx.fillRect(x + 2, TOP_Y, LANE_W - 4, HIT_Y - TOP_Y + 20);
      }
      ctx.strokeStyle = "rgba(255,255,255,0.065)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, TOP_Y);
      ctx.lineTo(x, H - 18);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(PAD_X + 4 * LANE_W, TOP_Y);
    ctx.lineTo(PAD_X + 4 * LANE_W, H - 18);
    ctx.stroke();

    // Beat grid lines synced to song BPM
    const scrollSpeed = song ? song.scrollSpeed : 320;
    if (song && phase === "playing") {
      const secPerBeat = 60 / song.bpm;
      const startBeat = Math.max(0, Math.floor((songTime - 0.3) / secPerBeat));
      const endBeat = Math.ceil((songTime + (HIT_Y - TOP_Y) / scrollSpeed + 0.2) / secPerBeat);
      for (let b = startBeat; b <= endBeat; b++) {
        const bt = b * secPerBeat;
        const y = HIT_Y - (bt - songTime) * scrollSpeed;
        if (y < TOP_Y || y > HIT_Y + 40) continue;
        const isBar = b % 4 === 0;
        ctx.strokeStyle = isBar ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.05)";
        ctx.lineWidth = isBar ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(PAD_X, y);
        ctx.lineTo(W - PAD_X, y);
        ctx.stroke();
      }
    }

    // Target hit line glow
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(PAD_X, HIT_Y);
    ctx.lineTo(W - PAD_X, HIT_Y);
    ctx.stroke();
    ctx.restore();

    // Draw upcoming double-note connector bars & falling note capsules
    let nextCueNotes = [];
    if (phase === "playing" && notes.length > 0) {
      // Group pending notes by time for double-note connector bar
      const byTime = new Map();
      for (const n of notes) {
        if (n.state !== "pending") continue;
        const y = HIT_Y - (n.time - songTime) * scrollSpeed;
        if (y >= TOP_Y - 50 && y <= H - 80) {
          const key = Math.round(n.time * 100);
          if (!byTime.has(key)) byTime.set(key, []);
          byTime.get(key).push({ n, y });
        }
        if (n.time >= songTime - 0.12) {
          if (nextCueNotes.length === 0 || Math.abs(n.time - nextCueNotes[0].time) < 0.04) {
            nextCueNotes.push(n);
          }
        }
      }

      // Draw double-note horizontal connectors
      for (const group of byTime.values()) {
        if (group.length >= 2) {
          const xs = group.map((g) => PAD_X + g.n.lane * LANE_W + LANE_W * 0.5);
          const minX = Math.min(...xs);
          const maxX = Math.max(...xs);
          const y = group[0].y;
          ctx.save();
          ctx.strokeStyle = "rgba(255,255,255,0.75)";
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(minX, y);
          ctx.lineTo(maxX, y);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Draw capsules
      for (const group of byTime.values()) {
        for (const { n, y } of group) {
          const lane = LANES[n.lane];
          const nw = LANE_W - 18;
          const nh = 48;
          const nx = PAD_X + n.lane * LANE_W + 9;
          const ny = y - nh * 0.5;

          ctx.save();
          ctx.shadowColor = lane.color;
          ctx.shadowBlur = 14;
          const ng = ctx.createLinearGradient(nx, ny, nx, ny + nh);
          ng.addColorStop(0, lane.color);
          ng.addColorStop(1, "#0f172a");
          ctx.fillStyle = ng;
          roundRect(ctx, nx, ny, nw, nh, 14);
          ctx.fill();
          ctx.shadowBlur = 0;

          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          roundRect(ctx, nx + 1, ny + 1, nw - 2, nh - 2, 13);
          ctx.stroke();

          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = "22px 'Segoe UI Emoji','Apple Color Emoji','Microsoft YaHei',sans-serif";
          ctx.fillText(lane.icon, nx + nw * 0.34, ny + nh * 0.52);
          ctx.fillStyle = "#ffffff";
          ctx.font = "800 16px 'PingFang SC','Microsoft YaHei',sans-serif";
          ctx.fillText(lane.name, nx + nw * 0.68, ny + nh * 0.52);
          ctx.restore();
        }
      }
    }

    // Bottom 4 interactive action receptor pads
    for (let i = 0; i < 4; i++) {
      const lane = LANES[i];
      const px = PAD_X + i * LANE_W + 6;
      const pw = LANE_W - 12;
      const py = HIT_Y + 14;
      const ph = 90;
      const ratio = Math.min(1, laneValues[i] / Math.max(0.15, thresholds[i] * 1.15));
      const lit = Math.max(this.padFlash[i], ratio >= 0.85 ? 0.9 : 0);

      ctx.save();
      ctx.fillStyle = `rgba(255,255,255,${0.045 + lit * 0.14})`;
      roundRect(ctx, px, py, pw, ph, 14);
      ctx.fill();

      // Live fill rising from bottom of pad
      if (ratio > 0.02) {
        const fh = Math.round(ph * ratio);
        ctx.save();
        roundRect(ctx, px, py, pw, ph, 14);
        ctx.clip();
        ctx.fillStyle = lane.glow.replace("0.55", "0.38");
        ctx.fillRect(px, py + ph - fh, pw, fh);
        ctx.restore();
      }

      ctx.strokeStyle = lit > 0.15 ? lane.color : "rgba(255,255,255,0.16)";
      ctx.lineWidth = lit > 0.15 ? 2.6 : 1.5;
      roundRect(ctx, px, py, pw, ph, 14);
      ctx.stroke();

      // Target receptor ring on the hit line
      const cx = PAD_X + i * LANE_W + LANE_W * 0.5;
      ctx.fillStyle = lit > 0.15 ? lane.color : "rgba(255,255,255,0.14)";
      ctx.beginPath();
      ctx.arc(cx, HIT_Y, 9 + lit * 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "28px 'Segoe UI Emoji','Apple Color Emoji','Microsoft YaHei',sans-serif";
      ctx.fillText(lane.icon, cx, py + 28);
      ctx.fillStyle = lit > 0.15 ? "#ffffff" : "#e2e8f0";
      ctx.font = "700 15px 'PingFang SC','Microsoft YaHei',sans-serif";
      ctx.fillText(lane.name, cx, py + 56);
      ctx.fillStyle = mode === "keyboard" ? lane.color : "#94a3b8";
      ctx.font = "700 11px 'PingFang SC','Microsoft YaHei',sans-serif";
      ctx.fillText(mode === "keyboard" ? `按键 ${lane.keyLabel}` : `${lane.keyLabel}`, cx, py + 76);
      ctx.restore();
    }

    // Top "下一拍提示" cue bar
    ctx.save();
    ctx.fillStyle = "rgba(10,15,28,0.88)";
    ctx.fillRect(0, 0, W, TOP_Y);
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.moveTo(0, TOP_Y);
    ctx.lineTo(W, TOP_Y);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    if (phase === "playing" && nextCueNotes.length > 0) {
      const cueText = nextCueNotes.length >= 2
        ? `⚡ 双押准备：${nextCueNotes.map((n) => `${LANES[n.lane].icon} ${LANES[n.lane].name}`).join("  +  ")}`
        : `下一拍：${LANES[nextCueNotes[0].lane].icon} ${LANES[nextCueNotes[0].lane].name}`;
      ctx.fillStyle = nextCueNotes.length >= 2 ? "#fbbf24" : LANES[nextCueNotes[0].lane].color;
      ctx.font = "800 24px 'PingFang SC','Microsoft YaHei',sans-serif";
      ctx.fillText(cueText, W / 2, TOP_Y * 0.52);
    } else if (phase === "playing") {
      ctx.fillStyle = "#34d399";
      ctx.font = "700 20px 'PingFang SC','Microsoft YaHei',sans-serif";
      ctx.fillText("🎶 尾奏冲刺！马上结算战绩", W / 2, TOP_Y * 0.52);
    } else if (phase === "countdown") {
      ctx.fillStyle = "#fbbf24";
      ctx.font = "700 20px 'PingFang SC','Microsoft YaHei',sans-serif";
      ctx.fillText(mode === "camera" ? "放松保持自然正脸 · 正在自动校准基线…" : "准备双手放在 D / F / J / K 上！", W / 2, TOP_Y * 0.52);
    } else {
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "700 18px 'PingFang SC','Microsoft YaHei',sans-serif";
      ctx.fillText("热身时间：做做表情（或按 D F J K）听听音色！", W / 2, TOP_Y * 0.52);
    }
    ctx.restore();

    // Expanding hit rings
    this.rings = this.rings.filter((r) => {
      r.r += dt * 210;
      r.alpha -= dt * 2.8;
      if (r.alpha <= 0) return false;
      ctx.save();
      ctx.globalAlpha = r.alpha;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return true;
    });

    // Hit particles
    this.particles = this.particles.filter((p) => {
      p.age += dt;
      if (p.age >= p.life) return false;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      ctx.save();
      ctx.globalAlpha = 1 - p.age / p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return true;
    });

    // Floating grade text
    this.popups = this.popups.filter((pop) => {
      pop.age += dt;
      if (pop.age >= pop.life) return false;
      const t = pop.age / pop.life;
      ctx.save();
      ctx.globalAlpha = 1 - t * t;
      ctx.textAlign = "center";
      ctx.font = `900 ${Math.round(24 - t * 4)}px 'PingFang SC','Microsoft YaHei',sans-serif`;
      ctx.fillStyle = "#000000";
      ctx.fillText(pop.text, pop.x + 1, pop.y - t * 34 + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y - t * 34);
      ctx.restore();
      return true;
    });

    // Live big combo watermark inside highway
    if (phase === "playing" && combo >= 2) {
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.globalAlpha = combo >= 10 ? 0.34 : 0.22;
      ctx.fillStyle = combo >= 10 ? "#fbbf24" : "#ffffff";
      ctx.font = "900 84px 'PingFang SC','Microsoft YaHei',sans-serif";
      ctx.fillText(String(combo), W / 2, 278);
      ctx.font = "700 18px 'PingFang SC','Microsoft YaHei',sans-serif";
      ctx.fillText(combo >= 10 ? "🔥 FEVER COMBO" : "COMBO", W / 2, 330);
      ctx.restore();
    }

    // Center overlay for countdown or idle prompt
    if (phase === "countdown") {
      ctx.save();
      ctx.fillStyle = "rgba(5,9,18,0.45)";
      ctx.fillRect(0, TOP_Y, W, HIT_Y - TOP_Y);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "900 112px 'PingFang SC','Microsoft YaHei',sans-serif";
      ctx.fillStyle = countdownText === "GO!" ? "#34d399" : "#ffffff";
      ctx.shadowColor = countdownText === "GO!" ? "#34d399" : "#22d3ee";
      ctx.shadowBlur = 24;
      ctx.fillText(countdownText, W / 2, 320);
      ctx.restore();
    } else if (phase === "idle") {
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.font = "800 28px 'PingFang SC','Microsoft YaHei',sans-serif";
      ctx.fillText("🎵 准备好用脸弹琴了吗？", W / 2, 270);
      ctx.fillStyle = "rgba(148,163,184,0.9)";
      ctx.font = "500 15px 'PingFang SC','Microsoft YaHei',sans-serif";
      ctx.fillText("右侧选曲目 → 点「开始挑战」即可开局", W / 2, 312);
      ctx.restore();
    }

    ctx.restore();
  }
}
