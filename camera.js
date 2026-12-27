export async function stampDescTimemark(source, options = {}) {
  const {
    badge = "DESC",
    service = "Service de l'environnement",
    stage = "",
    pairId = "",
    addressText = "",
    coordsText = "",
    verifyCode = "",
    mapImage = null,
    quality = 0.9,
  } = options;

  const canvas = document.createElement("canvas");
  const w = source.videoWidth || source.naturalWidth || source.width || 1080;
  const h = source.videoHeight || source.naturalHeight || source.height || 1920;
  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext("2d");
  ctx.drawImage(source, 0, 0, w, h);

  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const timeStr = `${hh}:${mm}`;

  const dayShort = now
    .toLocaleDateString("fr-FR", { weekday: "short" })
    .replace(".", "");
  const dayCap = dayShort.charAt(0).toUpperCase() + dayShort.slice(1);
  const dateStr = now.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const pad = Math.round(w * 0.035);
  const bottomMargin = Math.round(h * 0.03);

  // 1. شارة DESC خضراء
  const badgeH = Math.round(h * 0.052);
  const badgeW = Math.round(w * 0.28);
  const badgeY = h - bottomMargin - Math.round(h * 0.255);

  ctx.fillStyle = "#156b3b";
  roundRect(ctx, pad, badgeY, badgeW, badgeH, Math.round(badgeH * 0.14));
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = `800 ${Math.round(badgeH * 0.62)}px system-ui, -apple-system, sans-serif`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.fillText(badge, pad + badgeW / 2, badgeY + badgeH / 2 + 1);

  // 2. الساعة الكبيرة + الخط العمودي + التاريخ
  ctx.textAlign = "left";
  const timeY = badgeY + badgeH + Math.round(h * 0.018);
  const timeSize = Math.round(w * 0.145);
  ctx.font = `700 ${timeSize}px system-ui, -apple-system, sans-serif`;
  ctx.textBaseline = "top";

  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillText(timeStr, pad + 2, timeY + 2);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(timeStr, pad, timeY);

  const timeMetrics = ctx.measureText(timeStr);
  const dividerX = pad + timeMetrics.width + Math.round(w * 0.03);
  const dividerH = Math.round(timeSize * 0.72);
  const dividerY = timeY + Math.round(timeSize * 0.14);

  ctx.fillStyle = "#facc15";
  ctx.fillRect(dividerX, dividerY, Math.max(3, Math.round(w * 0.006)), dividerH);

  const dateX = dividerX + Math.round(w * 0.03);
  ctx.font = `600 ${Math.round(w * 0.036)}px system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = "#ffffff";
  ctx.fillText(dateStr, dateX, dividerY);
  ctx.fillText(
    `${dayCap}${stage ? " · " + stage : ""}${pairId ? " · " + pairId : ""}`,
    dateX,
    dividerY + Math.round(w * 0.048)
  );

  // 3. شريط العنوان + الإحداثيات + المصلحة
  const infoStartY = timeY + timeSize + Math.round(h * 0.016);
  const lineH = Math.round(w * 0.042);

  const lines = [
    addressText || "Casablanca, Maroc",
    `Coordonnée: ${coordsText || "GPS indisponible"}`,
    service,
  ];

  lines.forEach((txt, idx) => {
    const y = infoStartY + idx * (lineH + Math.round(h * 0.008));
    const boxW = Math.min(
      ctx.measureText(txt).width + Math.round(w * 0.04),
      w * 0.64
    );
    ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
    roundRect(ctx, pad, y - 3, boxW, lineH + 6, 6);
    ctx.fill();

    ctx.fillStyle = idx === 2 ? "#e2e8f0" : "#ffffff";
    ctx.font = `${idx === 0 ? 600 : 500} ${Math.round(w * 0.034)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(txt, pad + Math.round(w * 0.018), y + 2);
  });

  // 4. خريطة صغيرة على اليمين (إلى توفرت mapImage)
  const mapW = Math.round(w * 0.27);
  const mapH = Math.round(mapW * 0.78);
  const mapX = w - pad - mapW;
  const mapY = h - bottomMargin - mapH;

  if (mapImage) {
    ctx.save();
    roundRect(ctx, mapX, mapY, mapW, mapH, 8);
    ctx.clip();
    ctx.drawImage(mapImage, mapX, mapY, mapW, mapH);
    ctx.restore();
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 3;
    roundRect(ctx, mapX, mapY, mapW, mapH, 8);
    ctx.stroke();
  }

  // 5. رمز تحقق عمودي على اليمين (اختياري)
  if (verifyCode) {
    ctx.save();
    ctx.translate(w - Math.round(w * 0.018), h * 0.45);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.font = `600 ${Math.round(w * 0.024)}px monospace`;
    ctx.textAlign = "center";
    ctx.fillText(verifyCode, 0, 0);
    ctx.restore();
  }

  const blob = await new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/jpeg", quality)
  );

  return {
    blob,
    dataUrl: canvas.toDataURL("image/jpeg", quality),
    timestamp: now.toISOString(),
  };
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
