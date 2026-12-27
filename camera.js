export async function stampDescTimestamp(source, options = {}) {
  const {
    badge = "DESC",
    service = "Service de l'environnement",
    stage = "",
    pairId = "",
    addressText = "",
    coordsText = "",
    verifyCode = "",
    quality = 0.9,
  } = options;

  const w = source.videoWidth || source.naturalWidth || source.width || 1280;
  const h = source.videoHeight || source.naturalHeight || source.height || 720;

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext("2d");
  ctx.drawImage(source, 0, 0, w, h);

  const barH = Math.max(90, Math.round(h * 0.14));
  ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
  ctx.fillRect(0, h - barH, w, barH);

  ctx.fillStyle = "#f8fafc";
  ctx.font = `bold ${Math.max(20, Math.round(barH * 0.24))}px sans-serif`;
  ctx.fillText(`${badge} — ${service}`, 20, h - barH + 30);

  ctx.fillStyle = "#fde047";
  ctx.font = `${Math.max(16, Math.round(barH * 0.18))}px sans-serif`;
  ctx.fillText(`${new Date().toLocaleString("fr-MA")} | ${coordsText || "GPS N/A"}`, 20, h - barH + 60);

  const details = [stage && `Stage: ${stage}`, pairId && `Pair: ${pairId}`, addressText, verifyCode && `Code: ${verifyCode}`]
    .filter(Boolean)
    .join(" | ");

  if (details) {
    ctx.fillStyle = "#cbd5e1";
    ctx.fillText(details, 20, h - barH + 86);
  }

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), "image/jpeg", quality));
}
