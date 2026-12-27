export async function startCamera(videoEl) {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: { ideal: "environment" },
      width: { ideal: 1920 },
      height: { ideal: 1080 },
    },
    audio: false,
  });
  videoEl.srcObject = stream;
  await videoEl.play();
  return stream;
}

export function stopCamera(stream) {
  if (!stream) return;
  stream.getTracks().forEach((track) => track.stop());
}

export function getCurrentCoords(timeoutMs = 8000) {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve({ lat: null, lng: null });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        }),
      () => resolve({ lat: null, lng: null }),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 15000 }
    );
  });
}

export async function reverseGeocode(lat, lng) {
  if (lat == null || lng == null || !navigator.onLine) {
    return "Casablanca, Maroc";
  }
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`;
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) throw new Error("geocode failed");
    const json = await res.json();
    return json.display_name || "Casablanca, Maroc";
  } catch {
    return "Casablanca, Maroc";
  }
}

function formatCoords(lat, lng) {
  if (lat == null || lng == null) return "GPS indisponible";
  const ns = lat >= 0 ? "N" : "S";
  const ew = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(6)}°${ns}, ${Math.abs(lng).toFixed(6)}°${ew}`;
}

export async function captureStampedPhoto(videoEl, options = {}) {
  const {
    badge = "DESC",
    service = "Service de l'environnement",
    stage = "Avant",
    pairId = "",
  } = options;

  const width = videoEl.videoWidth || 1280;
  const height = videoEl.videoHeight || 720;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  ctx.drawImage(videoEl, 0, 0, width, height);

  const now = new Date();
  const dateStr = now.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const timeStr = now.toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const { lat, lng } = await getCurrentCoords();
  const address = await reverseGeocode(lat, lng);
  const coordsStr = formatCoords(lat, lng);

  const pad = Math.round(width * 0.025);
  const badgeW = Math.round(width * 0.16);
  const badgeH = Math.round(height * 0.065);

  // شارة DESC في الأعلى يساراً
  ctx.fillStyle = "#156b3b";
  ctx.fillRect(pad, pad, badgeW, badgeH);
  ctx.fillStyle = "#ffffff";
  ctx.font = `bold ${Math.round(badgeH * 0.58)}px sans-serif`;
  ctx.textBaseline = "middle";
  ctx.fillText(badge, pad + Math.round(badgeW * 0.18), pad + badgeH / 2);

  // شريط المعلومات في الأسفل
  const boxH = Math.round(height * 0.21);
  const boxY = height - boxH - pad;
  ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
  ctx.fillRect(pad, boxY, width - pad * 2, boxH);

  ctx.fillStyle = "#ffffff";
  ctx.textBaseline = "top";
  const textX = pad + Math.round(width * 0.02);
  let y = boxY + Math.round(boxH * 0.12);

  ctx.font = `bold ${Math.round(boxH * 0.28)}px sans-serif`;
  ctx.fillText(`${timeStr}  |  ${dateStr}  (${stage}${pairId ? " · " + pairId : ""})`, textX, y);

  y += Math.round(boxH * 0.32);
  ctx.font = `${Math.round(boxH * 0.19)}px sans-serif`;
  ctx.fillText(address.slice(0, 72), textX, y);

  y += Math.round(boxH * 0.24);
  ctx.fillStyle = "#cbd5e1";
  ctx.fillText(`Coordonnée : ${coordsStr}  —  ${service}`, textX, y);

  const photoBlob = await new Promise((resolve) =>
    canvas.toBlob((blob) => resolve(blob), "image/jpeg", 0.9)
  );

  return {
    photoBlob,
    photoName: `desc_${Date.now()}.jpg`,
    timestamp: now.toISOString(),
    lat,
    lng,
    address,
    service,
    stage,
    pairId,
  };
}
