"use client";

/**
 * QR decoding for the in-page scanner. Native Shape Detection API where it reads QR codes (Chrome on Android, macOS…);
 * elsewhere (Safari on iPhone, Firefox) the jsQR library, downloaded only when the camera starts.
 */
export interface QrDecoder {
  kind: "native" | "jsqr";
  /** Texts of the QR codes visible in the current video frame (usually none or one). */
  decode(video: HTMLVideoElement): Promise<string[]>;
}

interface NativeDetector {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}
interface NativeDetectorClass {
  new (options: { formats: string[] }): NativeDetector;
  getSupportedFormats(): Promise<string[]>;
}

/** Longest side of the frame handed to jsQR: enough for a label at arm's length, fast on a phone. */
const MAX_SIDE = 640;

async function nativeDecoder(): Promise<QrDecoder | null> {
  const Detector = (globalThis as unknown as { BarcodeDetector?: NativeDetectorClass }).BarcodeDetector;
  if (!Detector) return null;
  try {
    if (!(await Detector.getSupportedFormats()).includes("qr_code")) return null;
    const detector = new Detector({ formats: ["qr_code"] });
    return { kind: "native", decode: async (video) => (await detector.detect(video)).map((f) => f.rawValue) };
  } catch {
    return null;
  }
}

async function jsqrDecoder(): Promise<QrDecoder> {
  const { default: jsQR } = await import("jsqr");
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas 2D indisponible");
  return {
    kind: "jsqr",
    decode: async (video) => {
      const { videoWidth: w, videoHeight: h } = video;
      if (!w || !h) return []; // video not started yet
      const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
      const found = jsQR(data, width, height, { inversionAttempts: "dontInvert" });
      return found?.data ? [found.data] : [];
    },
  };
}

/** The best decoder this browser offers. */
export async function createQrDecoder(): Promise<QrDecoder> {
  return (await nativeDecoder()) ?? jsqrDecoder();
}
