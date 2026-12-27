export async function stampDescTimestamp(source, options = {}) {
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

  const w = source.videoWidth || source.naturalWidth || source.width || 1280;
  const h = source.videoHeight || source.naturalHeight || source.height || 720;

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext("2d");
  ctx.drawImage(source, 0, 0, w, h);

  // كمل الرسم ديال الطابع (badge, service, coordsText, verifyCode...) هنا
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/jpeg", quality);
  });
}
