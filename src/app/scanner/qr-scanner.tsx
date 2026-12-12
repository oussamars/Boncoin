"use client";
import { Camera, CameraOff } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { buttonClass } from "@/components/ui/button";
import { codeFromScan, qrPath } from "@/lib/qr/code";

/** Shape Detection API (Chrome on Android, macOS…); absent from Safari and Firefox at the time of writing. */
interface Detector {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}
interface DetectorClass {
  new (options: { formats: string[] }): Detector;
  getSupportedFormats(): Promise<string[]>;
}
const detectorClass = () => (globalThis as unknown as { BarcodeDetector?: DetectorClass }).BarcodeDetector;

type Support = "yes" | "no-detector" | "insecure";
const noop = () => () => {};
function readSupport(): Support {
  if (!window.isSecureContext) return "insecure";
  return detectorClass() && typeof navigator.mediaDevices?.getUserMedia === "function" ? "yes" : "no-detector";
}

const UNSUPPORTED: Record<Exclude<Support, "yes">, string> = {
  "no-detector": "Ce navigateur ne lit pas les QR codes dans la page. Utilisez l'appareil photo du téléphone, ou saisissez le code imprimé sous le QR code.",
  insecure: "La caméra n'est disponible que sur une connexion sécurisée (https). Utilisez l'appareil photo du téléphone, ou saisissez le code.",
};

/** In-page scanner: the camera starts only when asked, and only this site's /q/CODE is ever opened. */
export function QrScanner() {
  const support = useSyncExternalStore(noop, readSupport, () => null);
  const [state, setState] = useState<"idle" | "starting" | "scanning" | "opening">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  // Each start gets a number; stopping or leaving bumps it, so a camera that answers late is shut at once.
  const attempt = useRef(0);

  const stop = () => {
    attempt.current++;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  };
  useEffect(() => stop, []);

  useEffect(() => {
    if (state !== "scanning") return;
    const Detector = detectorClass()!;
    const detector = new Detector({ formats: ["qr_code"] });
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;
    const tick = async () => {
      if (cancelled || !video.current) return;
      try {
        const found = await detector.detect(video.current);
        for (const f of found) {
          const code = codeFromScan(f.rawValue);
          if (code) {
            cancelled = true;
            stop();
            setState("opening");
            window.location.assign(qrPath(code));
            return;
          }
          setMessage("Ce QR code n'est pas une étiquette Boncoin. Visez le QR code imprimé sur l'étiquette du produit.");
        }
      } catch {
        // A frame that cannot be read yet (video still starting): try the next one.
      }
      timer = setTimeout(tick, 250);
    };
    tick();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [state]);

  async function start() {
    const id = ++attempt.current;
    const cancelled = () => attempt.current !== id;
    setMessage(null);
    setState("starting");
    try {
      const formats = await detectorClass()!.getSupportedFormats();
      if (cancelled()) return;
      if (!formats.includes("qr_code")) {
        setState("idle");
        setMessage(UNSUPPORTED["no-detector"]);
        return;
      }
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      if (cancelled() || !video.current) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = s;
      video.current.srcObject = s;
      await video.current.play();
      if (cancelled()) return;
      setState("scanning");
    } catch (err) {
      if (cancelled()) return;
      stop();
      setState("idle");
      const name = err instanceof DOMException ? err.name : "";
      setMessage(
        name === "NotAllowedError"
          ? "L'accès à la caméra a été refusé. Autorisez-le dans les réglages du navigateur, ou utilisez l'appareil photo du téléphone."
          : name === "NotFoundError" || name === "OverconstrainedError"
            ? "Aucune caméra n'est disponible sur cet appareil. Saisissez le code imprimé sous le QR code."
            : "La caméra n'a pas pu démarrer. Réessayez, ou saisissez le code imprimé sous le QR code.",
      );
    }
  }

  if (support === null) return <div className="mt-4 min-h-12" />;
  if (support !== "yes") return <p className="mt-4 text-[0.9375rem]">{UNSUPPORTED[support]}</p>;

  const active = state === "scanning" || state === "starting";
  return (
    <div className="mt-4">
      <div className={active || state === "opening" ? "relative mb-3 max-w-sm overflow-hidden rounded-(--radius-frame) bg-ink" : "hidden"}>
        {/* Muted, inline: required for autoplay on phones. Decorative: the result is announced below. */}
        <video ref={video} muted playsInline aria-hidden className="aspect-square w-full object-cover" />
        <span aria-hidden className="pointer-events-none absolute inset-[18%] rounded-(--radius-frame) border-2 border-yellow" />
      </div>
      {active ? (
        <button
          type="button"
          onClick={() => {
            stop();
            setState("idle");
          }}
          className={buttonClass("secondary", "lg")}
        >
          <CameraOff aria-hidden size={20} />
          Arrêter la caméra
        </button>
      ) : (
        <button type="button" onClick={start} disabled={state === "opening"} className={buttonClass("primary", "lg")}>
          <Camera aria-hidden size={20} />
          {state === "opening" ? "Ouverture de la fiche…" : "Scanner avec la caméra"}
        </button>
      )}
      <p role="status" className="mt-2 min-h-6 text-[0.9375rem]">
        {message ?? (state === "scanning" ? "Visez le QR code de l'étiquette." : null)}
      </p>
    </div>
  );
}
