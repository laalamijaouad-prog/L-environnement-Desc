export class VoiceRecorder {
  constructor() {
    this.mediaRecorder = null;
    this.chunks = [];
    this.stream = null;
    this.mimeType = "";
  }

  async start() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error("الميكروفون غير مدعوم في هذا المتصفح");
    }

    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.chunks = [];

    const candidates = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/mp4",
      "audio/ogg",
    ];
    this.mimeType =
      candidates.find((type) => MediaRecorder.isTypeSupported(type)) || "";

    this.mediaRecorder = this.mimeType
      ? new MediaRecorder(this.stream, { mimeType: this.mimeType })
      : new MediaRecorder(this.stream);

    this.mediaRecorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        this.chunks.push(event.data);
      }
    };

    this.mediaRecorder.start();
  }

  stop() {
    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder) {
        reject(new Error("لا يوجد تسجيل صوتي جارٍ"));
        return;
      }

      const recorder = this.mediaRecorder;
      recorder.onstop = () => {
        const finalType = recorder.mimeType || this.mimeType || "audio/webm";
        const blob = new Blob(this.chunks, { type: finalType });
        const ext = finalType.includes("mp4")
          ? "m4a"
          : finalType.includes("ogg")
          ? "ogg"
          : "webm";

        this.cleanup();
        resolve({
          audioBlob: blob,
          audioName: `note_${Date.now()}.${ext}`,
          audioMimeType: finalType,
        });
      };

      recorder.onerror = (err) => {
        this.cleanup();
        reject(err?.error || new Error("وقع خطأ أثناء إيقاف التسجيل"));
      };

      recorder.stop();
    });
  }

  cleanup() {
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    this.mediaRecorder = null;
    this.chunks = [];
  }
}
