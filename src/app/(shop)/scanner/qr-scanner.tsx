"use client";
import { Camera, CameraOff } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { buttonClass } from "@/components/ui/button";
import { codeFromScan, qrPath } from "@/lib/qr/code";
import { createQrDecoder, type QrDecoder } from "./qr-decoder";

/** Any browser with a camera API over https: QR decoding is native where available, jsQR elsewhere (Safari on iPhone). */
type Support = "yes" | "no-camera" | "insecure";
const noop = () => () => {};
function readSupport(): Support {
  if (!window.isSecureContext) return "insecure";
  return typeof navigator.mediaDevices?.getUserMedia === "function" ? "yes" : "no-camera";
}

/** Time between two reads: the native detector is cheap; jsQR works on the main thread. */
const INTERVAL = { native: 250, jsqr: 150 } as const;

const UNSUPPORTED: Record<Exclude<Support, "yes">, string> = {
  "no-camera": "Ce navigateur ne donne pas accès à la caméra. Utilisez l'appareil photo du téléphone, ou saisissez le code imprimé sous le QR code.",
  insecure: "La caméra n'est disponible que sur une connexion sécurisée (https). Utilisez l'appareil photo du téléphone, ou saisissez le code.",
};

/** In-page scanner: the camera starts only when asked, and only this site's /q/CODE is ever opened. */
export function QrScanner() {
  const support = useSyncExternalStore(noop, readSupport, () => null);
  const [state, setState] = useState<"idle" | "starting" | "scanning" | "opening">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const decoder = useRef<QrDecoder | null>(null);
  // Each start gets a number; stopping or leaving bumps it, so a camera that answers late is shut at once.
  const attempt = useRef(0);

  const stop = () => {
    attempt.current++;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  };
  useEffect(() => stop, []);

  // On a phone the preview sits below the fold: bring it to the middle of the screen as soon as the camera starts.
  useEffect(() => {
    if (state !== "starting") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    preview.current?.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
  }, [state]);

  // Leaving the tab or the page releases the camera (on iPhone the camera indicator would otherwise stay on).
  useEffect(() => {
    const release = () => {
      // Only a running camera: a start in progress (permission prompt, quick app switch) must not be cut short.
      if (!stream.current) return;
      stop();
      setState((s) => (s === "opening" ? s : "idle"));
      setMessage("Caméra arrêtée en quittant la page : touchez « Scanner avec la caméra » pour reprendre.");
    };
    const onVisibility = () => document.visibilityState === "hidden" && release();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", release);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", release);
    };
  }, []);

  useEffect(() => {
    if (state !== "scanning" || !decoder.current) return;
    const current = decoder.current;
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;
    const tick = async () => {
      if (cancelled || !video.current) return;
      try {
        const found = await current.decode(video.current);
        for (const text of found) {
          const code = codeFromScan(text);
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
      if (!cancelled) timer = setTimeout(tick, INTERVAL[current.kind]);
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
      // The decoder (jsQR is downloaded if needed) loads while the camera permission is asked.
      const loading = createQrDecoder();
      loading.catch(() => {}); // handled below, after the camera answer
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      try {
        decoder.current = await loading;
      } catch (err) {
        s.getTracks().forEach((t) => t.stop()); // never leave the camera on without a decoder
        throw err;
      }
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
      <div ref={preview} className={active || state === "opening" ? "relative mb-3 max-w-sm overflow-hidden rounded-(--radius-frame) bg-ink" : "hidden"}>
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
