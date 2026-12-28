// High-DPI 1080px shareable PNG score & funny-snapshot poster generator for 颜奏 FaceBeat.

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCover(ctx, img, x, y, w, h, r = 16) {
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  ctx.clip();
  const iw = img.width || 1;
  const ih = img.height || 1;
  const ir = iw / ih;
  const br = w / h;
  let sx = 0, sy = 0, sw = iw, sh = ih;
  if (ir > br) {
    sw = ih * br;
    sx = (iw - sw) / 2;
  } else {
    sh = iw / br;
    sy = (ih - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
  ctx.strokeStyle = "rgba(255,255,255,0.2)";
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, r);
  ctx.stroke();
}

export function exportScorePoster({
  songTitle,
  difficulty,
  modeLabel,
  rank,
  score,
  accuracy,
  maxCombo,
  counts,
  snapshots = [],
  includePhotos = true,
}) {
  const showPhotos = includePhotos && snapshots.length > 0;
  const W = 1080;
  const snapH = showPhotos ? (snapshots.length <= 2 ? 270 : 540) : 0;
  const H = 590 + snapH + 90;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#090d19");
  bg.addColorStop(0.55, "#11172b");
  bg.addColorStop(1, "#1e1230");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const bar = ctx.createLinearGradient(0, 0, W, 0);
  bar.addColorStop(0, "#22d3ee");
  bar.addColorStop(0.33, "#a78bfa");
  bar.addColorStop(0.66, "#fb7185");
  bar.addColorStop(1, "#fbbf24");
  ctx.fillStyle = bar;
  ctx.fillRect(0, 0, W, 12);

  let y = 66;
  ctx.fillStyle = "#22d3ee";
  ctx.font = "700 24px 'PingFang SC','Microsoft YaHei',sans-serif";
  ctx.fillText("颜奏 FaceBeat · 面部音游战绩卡", 60, y);

  y += 58;
  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 44px 'PingFang SC','Microsoft YaHei',sans-serif";
  ctx.fillText(songTitle, 60, y);

  y += 38;
  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 22px 'PingFang SC','Microsoft YaHei',sans-serif";
  ctx.fillText(`难度：${difficulty} · 模式：${modeLabel}`, 60, y);

  // Hero score card
  y += 36;
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  roundRect(ctx, 60, y, 960, 190, 24);
  ctx.fill();
  ctx.strokeStyle = "rgba(34,211,238,0.38)";
  ctx.lineWidth = 2;
  ctx.stroke();

  const rankColor = rank.startsWith("S") ? "#fbbf24" : rank === "A" ? "#34d399" : rank === "B" ? "#22d3ee" : "#fb7185";
  ctx.fillStyle = rankColor;
  ctx.font = "900 108px 'PingFang SC','Microsoft YaHei',sans-serif";
  ctx.fillText(rank, 100, y + 132);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 20px 'PingFang SC','Microsoft YaHei',sans-serif";
  ctx.fillText("总得分", 320, y + 58);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 58px 'PingFang SC','Microsoft YaHei',sans-serif";
  ctx.fillText(score.toLocaleString(), 320, y + 122);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 20px 'PingFang SC','Microsoft YaHei',sans-serif";
  ctx.fillText("准确率", 640, y + 58);
  ctx.fillStyle = "#34d399";
  ctx.font = "800 48px 'PingFang SC','Microsoft YaHei',sans-serif";
  ctx.fillText(`${accuracy.toFixed(1)}%`, 640, y + 118);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 20px 'PingFang SC','Microsoft YaHei',sans-serif";
  ctx.fillText("最高连击", 845, y + 58);
  ctx.fillStyle = "#fb7185";
  ctx.font = "800 48px 'PingFang SC','Microsoft YaHei',sans-serif";
  ctx.fillText(String(maxCombo), 845, y + 118);

  // Breakdown pills
  y += 220;
  const stats = [
    { label: "PERFECT", val: counts.PERFECT, color: "#34d399" },
    { label: "GREAT", val: counts.GREAT, color: "#22d3ee" },
    { label: "GOOD", val: counts.GOOD, color: "#fbbf24" },
    { label: "MISS", val: counts.MISS, color: "#fb7185" },
  ];
  const sw = 225;
  const gap = 20;
  stats.forEach((s, i) => {
    const sx = 60 + i * (sw + gap);
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    roundRect(ctx, sx, y, sw, 98, 16);
    ctx.fill();
    ctx.textAlign = "center";
    ctx.fillStyle = s.color;
    ctx.font = "800 20px 'PingFang SC','Microsoft YaHei',sans-serif";
    ctx.fillText(s.label, sx + sw / 2, y + 36);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 36px 'PingFang SC','Microsoft YaHei',sans-serif";
    ctx.fillText(String(s.val), sx + sw / 2, y + 78);
  });
  ctx.textAlign = "left";
  y += 130;

  // Snapshots grid (optional)
  if (showPhotos) {
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "700 22px 'PingFang SC','Microsoft YaHei',sans-serif";
    ctx.fillText("📸 高光颜艺瞬间（仅本地合成，未上传）", 60, y + 6);
    y += 28;
    const cols = 2;
    const cellW = 468;
    const cellH = 236;
    const cgap = 24;
    snapshots.slice(0, 4).forEach((sn, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const sx = 60 + col * (cellW + cgap);
      const sy = y + row * (cellH + 22);
      drawCover(ctx, sn.canvas, sx, sy, cellW, cellH, 16);
      ctx.fillStyle = "rgba(6,10,18,0.78)";
      roundRect(ctx, sx + 12, sy + cellH - 42, cellW - 24, 30, 8);
      ctx.fill();
      ctx.fillStyle = "#f8fafc";
      ctx.font = "600 16px 'PingFang SC','Microsoft YaHei',sans-serif";
      ctx.fillText(sn.caption, sx + 22, sy + cellH - 21);
    });
  }

  ctx.fillStyle = "rgba(148,163,184,0.75)";
  ctx.font = "500 18px 'PingFang SC','Microsoft YaHei',sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("100% 浏览器本地运行 · 照片永不上传 · 快来用脸挑战我的分数！", W / 2, H - 30);

  const a = document.createElement("a");
  a.download = "facebeat-score.png";
  a.href = canvas.toDataURL("image/png");
  a.click();
}
