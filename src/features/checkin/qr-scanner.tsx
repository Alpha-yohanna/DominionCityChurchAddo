"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { Camera, CameraOff, ImageUp, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/shared/form-alert";
import { Spinner } from "@/components/shared/spinner";
import { parseCheckInQr } from "@/lib/qr/scan";

/** Reads QR text from a frame, or null. */
type Decoder = (source: HTMLVideoElement | ImageBitmap, width: number, height: number) => Promise<string | null>;

interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<Array<{ rawValue: string }>>;
}
type BarcodeDetectorClass = {
  new (options: { formats: string[] }): BarcodeDetectorLike;
  getSupportedFormats(): Promise<string[]>;
};

const SCAN_INTERVAL_MS = 150;
/** Large enough for a printed code at arm's length, small enough for a low-end phone. */
const MAX_FRAME = 800;

/** Android Chrome has a built-in detector; iPhones and other browsers use jsQR, loaded only when needed. */
async function createDecoder(): Promise<Decoder> {
  const Native = (window as unknown as { BarcodeDetector?: BarcodeDetectorClass }).BarcodeDetector;
  try {
    if (Native && (await Native.getSupportedFormats()).includes("qr_code")) {
      const detector = new Native({ formats: ["qr_code"] });
      return async (source) => (await detector.detect(source))[0]?.rawValue ?? null;
    }
  } catch {
    // Present but unusable on this device: use jsQR.
  }
  const { default: jsQR } = await import("jsqr");
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  return async (source, width, height) => {
    const scale = Math.min(1, MAX_FRAME / Math.max(width, height));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return jsQR(data, canvas.width, canvas.height, { inversionAttempts: "dontInvert" })?.data ?? null;
  };
}

type Problem = "denied" | "no_camera" | "in_use" | "unsupported" | "failed";

function problemFrom(err: unknown): Problem {
  switch (err instanceof DOMException ? err.name : "") {
    case "NotAllowedError":
    case "SecurityError":
      return "denied";
    case "NotFoundError":
    case "OverconstrainedError":
      return "no_camera";
    case "NotReadableError":
    case "AbortError":
      return "in_use";
    default:
      return "failed";
  }
}

const PROBLEMS: Record<Problem, { title: string; body: string }> = {
  denied: {
    title: "Camera access is blocked",
    body: "Allow the camera for this site in your browser settings (tap the icon beside the web address), then try again.",
  },
  no_camera: { title: "No camera found", body: "This device doesn't have a camera the browser can use." },
  in_use: { title: "The camera is busy", body: "Close other apps that may be using the camera, then try again." },
  unsupported: {
    title: "This browser can't open the camera",
    body: "Open this page in Chrome or Safari. Browsers inside apps such as WhatsApp or Instagram often block the camera.",
  },
  failed: { title: "The camera didn't start", body: "Please try again." },
};

const NOT_OURS = "That isn't a Dominion City Addo Road check-in code. Scan the service QR code at the entrance.";

type State = { step: "idle" | "starting" | "scanning" | "found" } | { step: "problem"; problem: Problem };

export function QrScanner() {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  /** Turns the camera off; replaced on every start. */
  const stop = useRef<() => void>(() => {});
  const [state, setState] = useState<State>({ step: "idle" });
  const [notice, setNotice] = useState<string | null>(null);

  // Leaving the page, or switching to another app, must turn the camera off.
  useEffect(() => {
    const onHide = () => {
      if (!document.hidden) return;
      stop.current();
      setState((s) => (s.step === "scanning" || s.step === "starting" ? { step: "idle" } : s));
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      stop.current();
    };
  }, []);

  /** True once a valid code has been handed on to the check-in page. */
  function accept(text: string): boolean {
    const token = parseCheckInQr(text);
    if (!token) {
      setNotice(NOT_OURS);
      return false;
    }
    stop.current();
    setNotice(null);
    setState({ step: "found" });
    navigator.vibrate?.(60);
    router.push(`/c/${token}`);
    return true;
  }

  async function start() {
    stop.current();
    setNotice(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setState({ step: "problem", problem: "unsupported" });
      return;
    }
    setState({ step: "starting" });

    let active = true;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    stop.current = () => {
      active = false;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
      if (video.current) video.current.srcObject = null;
    };

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      const el = video.current;
      if (!active || !el) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      el.srcObject = stream;
      const [decode] = await Promise.all([createDecoder(), el.play()]);
      if (!active) return;
      setState({ step: "scanning" });

      const tick = async () => {
        if (!active) return;
        if (el.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && el.videoWidth > 0) {
          const text = await decode(el, el.videoWidth, el.videoHeight).catch(() => null);
          if (!active || (text && accept(text))) return;
        }
        timer = setTimeout(tick, SCAN_INTERVAL_MS);
      };
      void tick();
    } catch (err) {
      if (!active) return;
      stop.current();
      setState({ step: "problem", problem: problemFrom(err) });
    }
  }

  async function fromPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setNotice(null);
    try {
      const bitmap = await createImageBitmap(file);
      const text = await (await createDecoder())(bitmap, bitmap.width, bitmap.height);
      bitmap.close();
      if (text) accept(text);
      else setNotice("We couldn't find a QR code in that photo. Move closer, keep it sharp, and try again.");
    } catch {
      setNotice("We couldn't read that photo. Please try another.");
    }
  }

  const live = state.step === "scanning";
  return (
    <div className="space-y-4">
      <div className="relative aspect-square overflow-hidden rounded-3xl bg-brand-navy text-white shadow-lift">
        <video ref={video} muted playsInline aria-label="Camera view" className={live ? "size-full object-cover" : "size-full opacity-0"} />
        {live && <Frame />}
        {!live && (
          <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
            {state.step === "idle" && (
              <Message icon={<QrCode className="size-14" strokeWidth={1.25} aria-hidden />} title="Ready when you are">
                Your browser will ask to use the camera. Nothing is recorded.
              </Message>
            )}
            {state.step === "starting" && <Message icon={<Spinner label="Starting camera" className="size-8" />} title="Starting the camera…" />}
            {state.step === "found" && <Message icon={<Spinner label="Opening service" className="size-8" />} title="Code found. Opening the service…" />}
            {state.step === "problem" && (
              <Message icon={<CameraOff className="size-10" aria-hidden />} title={PROBLEMS[state.problem].title} alert>
                {PROBLEMS[state.problem].body}
              </Message>
            )}
          </div>
        )}
      </div>

      {notice && <FormAlert>{notice}</FormAlert>}

      {(state.step === "idle" || state.step === "problem") && (
        <Button type="button" size="lg" className="h-14 w-full" onClick={start}>
          <Camera data-icon="inline-start" aria-hidden />
          {state.step === "problem" ? "Try the camera again" : "Open camera"}
        </Button>
      )}
      {state.step !== "found" && (
        <Button asChild variant="outline" size="lg" className="w-full has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
          <label className="cursor-pointer">
            <ImageUp data-icon="inline-start" aria-hidden />
            Use a photo of the code
            <input type="file" accept="image/*" className="sr-only" onChange={fromPhoto} />
          </label>
        </Button>
      )}
      <p className="text-center text-sm text-muted-foreground">You can also scan with your phone&apos;s own camera app.</p>
    </div>
  );
}

function Message({ icon, title, children, alert }: { icon: ReactNode; title: string; children?: ReactNode; alert?: boolean }) {
  return (
    <div role={alert ? "alert" : "status"} className="flex flex-col items-center">
      {icon}
      <p className="mt-5 font-heading text-xl font-bold">{title}</p>
      {children && <p className="mt-2 text-sm leading-relaxed text-white/80">{children}</p>}
    </div>
  );
}

function Frame() {
  const corner = "absolute size-11 border-white";
  return (
    <div aria-hidden className="pointer-events-none absolute inset-[14%]">
      <span className={`${corner} top-0 left-0 border-t-4 border-l-4`} />
      <span className={`${corner} top-0 right-0 border-t-4 border-r-4`} />
      <span className={`${corner} bottom-0 left-0 border-b-4 border-l-4`} />
      <span className={`${corner} right-0 bottom-0 border-r-4 border-b-4`} />
    </div>
  );
}
