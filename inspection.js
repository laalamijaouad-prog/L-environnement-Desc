import { stampDescTimemark } from "./camera.js";
import { addInspection } from "./db.js";

export async function captureAndSaveInspection({
  source,
  pairId,
  stage, // "Avant" أو "Après"
  addressText,
  coordsText,
  audioBlob = null,
  audioName = "",
  alreadyStamped = false,
}) {
  let stamped;

  if (alreadyStamped) {
    const blob =
      source instanceof Blob
        ? source
        : await new Promise((resolve) => {
            const c = document.createElement("canvas");
            c.width = source.videoWidth || source.naturalWidth || source.width;
            c.height = source.videoHeight || source.naturalHeight || source.height;
            c.getContext("2d").drawImage(source, 0, 0, c.width, c.height);
            c.toBlob((b) => resolve(b), "image/jpeg", 0.9);
          });

    stamped = {
      blob,
      timestamp: new Date().toISOString(),
    };
  } else {
    stamped = await stampDescTimemark(source, {
      badge: "DESC",
      service: "Service de l'environnement",
      stage,
      pairId,
      addressText,
      coordsText,
      quality: 0.9,
    });
  }

  const id = await addInspection({
    pairId,
    stage,
    addressText,
    coordsText,
    timestamp: stamped.timestamp,
    photoBlob: stamped.blob,
    audioBlob,
    audioName,
    stampedByTimemark: alreadyStamped,
  });

  return { id, ...stamped };
}
