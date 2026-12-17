import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Camera, CircleStop, Loader2, MapPin, ScanEye, ShieldCheck, Siren } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Logo } from "@/components/wildguard/Logo";
import { DangerBadge } from "@/components/wildguard/DangerBadge";
import { startSiren, unlockAudio } from "@/lib/alarm";
import { CAMERA_ID_KEY } from "@/lib/settings";
import { analyzeFrame, deviceHeartbeat, registerDevice, type AnalyzeResponse } from "@/lib/wildguard.functions";

export const Route = createFileRoute("/camera")({
  validateSearch: (search: Record<string, unknown>): { code?: string | undefined } => {
    const code = search["code"];
    return { code: typeof code === "string" ? code.slice(0, 16) : undefined };
  },
  head: () => ({
    meta: [
      { title: "Camera Mode — WildGuard AI" },
      { name: "description", content: "This phone is a WildGuard AI wildlife camera watching the forest edge." },
      { property: "og:title", content: "Camera Mode — WildGuard AI" },
      { property: "og:description", content: "Turn this phone into an AI wildlife camera." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CameraMode,
});

const CODE_KEY = "wildguard.cameraCode";
const NAME_KEY = "wildguard.cameraName";
const SCAN_INTERVAL_MS = 4000;

type Phase = "setup" | "starting" | "watching" | "stopped";

interface Capture {
  image: string;
  animal: string;
  level: string;
  at: number;
}

function CameraMode() {
  const { code } = Route.useSearch();
  const register = useServerFn(registerDevice);
  const heartbeat = useServerFn(deviceHeartbeat);
  const analyze = useServerFn(analyzeFrame);

  const [phase, setPhase] = useState<Phase>("setup");
  const [name, setName] = useState("Forest Camera");
  const [shareLocation, setShareLocation] = useState(true);
  const [localSiren, setLocalSiren] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scans, setScans] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [last, setLast] = useState<AnalyzeResponse | null>(null);
  const [captures, setCaptures] = useState<Capture[]>([]);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const runningRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const wakeRef = useRef<{ release: () => Promise<void> } | null>(null);
  const localSirenRef = useRef(localSiren);
  localSirenRef.current = localSiren;

  useEffect(() => {
    const saved = localStorage.getItem(NAME_KEY);
    if (saved) setName(saved);
  }, []);

  useEffect(() => () => stop(), []);

  function stop() {
    runningRef.current = false;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    void wakeRef.current?.release().catch(() => {});
    wakeRef.current = null;
  }

  async function getLocation(): Promise<{ latitude: number; longitude: number } | null> {
    if (!shareLocation || !("geolocation" in navigator)) return null;
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (p) => resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude }),
        () => resolve(null),
        { timeout: 8000 },
      );
    });
  }

  async function ensureDevice(): Promise<string> {
    const storedId = localStorage.getItem(CAMERA_ID_KEY);
    const storedCode = localStorage.getItem(CODE_KEY);
    if (storedId && (!code || code === storedCode)) {
      const { exists } = await heartbeat({ data: { deviceId: storedId } });
      if (exists) return storedId;
    }
    const loc = await getLocation();
    const device = await register({
      data: { name: name.trim() || "Forest Camera", kind: "camera", pairCode: code ?? null, ...(loc ?? {}) },
    });
    localStorage.setItem(CAMERA_ID_KEY, device.id);
    localStorage.setItem(CODE_KEY, code ?? "");
    localStorage.setItem(NAME_KEY, device.name);
    return device.id;
  }

  async function start() {
    setError(null);
    setPhase("starting");
    unlockAudio();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      const deviceId = await ensureDevice();
      try {
        const wl = (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock;
        wakeRef.current = (await wl?.request("screen")) ?? null;
      } catch {
        /* wake lock optional */
      }
      runningRef.current = true;
      setPhase("watching");
      schedule(deviceId, 1500);
    } catch (e) {
      stop();
      setPhase("setup");
      const msg = e instanceof Error ? e.message : String(e);
      setError(
        /Permission|NotAllowed/i.test(msg)
          ? "Camera permission was blocked. Allow camera access in your browser settings and try again."
          : "Could not start the camera. " + msg,
      );
    }
  }

  function schedule(deviceId: string, delay: number) {
    if (!runningRef.current) return;
    timerRef.current = window.setTimeout(() => void tick(deviceId), delay);
  }

  async function tick(deviceId: string) {
    if (!runningRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.videoWidth === 0) return schedule(deviceId, 1000);

    const width = 640;
    const height = Math.round((video.videoHeight / video.videoWidth) * width);
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d")?.drawImage(video, 0, 0, width, height);
    const image = canvas.toDataURL("image/jpeg", 0.72);

    setAnalyzing(true);
    let next = SCAN_INTERVAL_MS;
    try {
      const res = await analyze({ data: { deviceId, image } });
      setLast(res);
      setScans((n) => n + 1);
      if (res.status === "warning_sent" && res.detection?.animal) {
        setCaptures((prev) => [
          { image, animal: res.detection!.animal!, level: res.detection!.danger_level, at: Date.now() },
          ...prev.slice(0, 5),
        ]);
        if (localSirenRef.current) {
          const stopSiren = startSiren(20);
          window.setTimeout(stopSiren, 20_000);
        }
      }
      if (res.status === "rate_limited") next = 20_000;
      if (res.status === "error") next = 10_000;
      if (res.status === "unknown_device") {
        localStorage.removeItem(CAMERA_ID_KEY);
        stop();
        setPhase("stopped");
        setError("This camera was removed from the dashboard. Scan the QR code again to reconnect.");
        return;
      }
      if (res.status === "credits_exhausted") {
        stop();
        setPhase("stopped");
        setError(res.message ?? "AI detection is paused.");
        return;
      }
    } catch {
      next = 10_000;
    } finally {
      setAnalyzing(false);
    }
    schedule(deviceId, next);
  }

  const detection = last?.detection;
  const alert = last && (last.status === "warning_sent" || last.status === "cooldown") && detection?.animal;

  return (
    <div className="min-h-screen bg-background">
      <header className="flex items-center justify-between px-4 py-4">
        <Logo />
        <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">Camera mode</span>
      </header>

      <canvas ref={canvasRef} className="hidden" />

      <div className="mx-auto max-w-xl px-4 pb-10">
        <div
          className={
            phase === "watching" || phase === "starting"
              ? "relative overflow-hidden rounded-3xl border bg-muted"
              : "hidden"
          }
        >
          <video ref={videoRef} playsInline muted autoPlay className="aspect-[3/4] w-full object-cover sm:aspect-video" />
          <span className="pointer-events-none absolute inset-x-4 h-0.5 animate-scan-line bg-primary/80 shadow-glow" />
          <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-background/70 px-3 py-1.5 text-xs font-semibold backdrop-blur">
            <span className="size-2 animate-alarm-pulse rounded-full bg-destructive" />
            {phase === "starting" ? "Starting…" : `Watching · ${scans} scans`}
            {analyzing && <Loader2 className="size-3.5 animate-spin" />}
          </div>
          {alert && (
            <div className="absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-2xl bg-destructive p-3 text-destructive-foreground shadow-alarm">
              <Siren className="size-7 animate-alarm-pulse" />
              <div>
                <p className="font-display text-lg font-extrabold">
                  <span className="capitalize">{detection!.animal}</span> detected!
                </p>
                <p className="text-xs">Warning sent to all alert phones.</p>
              </div>
            </div>
          )}
        </div>

        {phase === "setup" && (
          <div className="rounded-3xl border bg-card p-6 shadow-card">
            <span className="grid size-14 place-items-center rounded-2xl bg-amber-gradient text-primary-foreground shadow-glow">
              <Camera className="size-7" />
            </span>
            <h1 className="mt-5 text-3xl font-extrabold">Turn this phone into a forest camera</h1>
            <p className="mt-2 text-muted-foreground">
              It will take a photo every few seconds. Only photos of wild animals are saved, and every alert phone rings.
            </p>
            {code && (
              <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-success/15 px-3 py-1 text-sm font-semibold text-success">
                <ShieldCheck className="size-4" /> Pairing code {code}
              </p>
            )}
            <label className="mt-6 block text-sm font-semibold" htmlFor="cam-name">
              Camera name
            </label>
            <Input
              id="cam-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              className="mt-2 h-12 text-base"
              placeholder="e.g. North field gate"
            />
            <label className="mt-5 flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-sm">
                <MapPin className="size-4 text-primary" /> Share this camera's location
              </span>
              <Switch checked={shareLocation} onCheckedChange={setShareLocation} />
            </label>
            <label className="mt-4 flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-sm">
                <Siren className="size-4 text-primary" /> Also sound siren on this camera
              </span>
              <Switch checked={localSiren} onCheckedChange={setLocalSiren} />
            </label>
            {error && <p className="mt-5 rounded-xl bg-destructive/15 p-3 text-sm text-destructive">{error}</p>}
            <Button variant="hero" size="xl" className="mt-6 w-full" onClick={start}>
              <ScanEye /> Allow camera & start watching
            </Button>
          </div>
        )}

        {phase === "stopped" && (
          <div className="rounded-3xl border bg-card p-6 text-center">
            <h1 className="text-2xl font-bold">Camera stopped</h1>
            {error && <p className="mt-2 text-muted-foreground">{error}</p>}
            <Button variant="hero" size="lg" className="mt-6" onClick={() => setPhase("setup")}>
              Start again
            </Button>
          </div>
        )}

        {phase === "watching" && (
          <>
            <div className="mt-4 rounded-2xl border bg-card p-4">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Last check</p>
              {!last ? (
                <p className="mt-1 text-sm">Taking first photo…</p>
              ) : detection?.wild_animal_detected ? (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="font-bold capitalize">{detection.animal}</span>
                  <DangerBadge level={detection.danger_level} />
                  <span className="text-sm text-muted-foreground">{Math.round(detection.confidence * 100)}% sure</span>
                </div>
              ) : last.status === "clear" ? (
                <p className="mt-1 flex items-center gap-2 text-sm text-success">
                  <ShieldCheck className="size-4" /> No wild animals. All clear.
                </p>
              ) : (
                <p className="mt-1 text-sm text-muted-foreground">{last.message ?? "Retrying…"}</p>
              )}
            </div>

            {captures.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-sm font-semibold">Animals captured</p>
                <div className="grid grid-cols-3 gap-2">
                  {captures.map((c) => (
                    <div key={c.at} className="overflow-hidden rounded-xl border">
                      <img src={c.image} alt={c.animal} className="aspect-square w-full object-cover" />
                      <p className="truncate px-2 py-1 text-xs font-semibold capitalize">{c.animal}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <p className="mt-4 text-center text-xs text-muted-foreground">
              Keep this screen open and the phone plugged in. Point it toward the forest.
            </p>
            <Button
              variant="outline"
              size="lg"
              className="mt-4 w-full"
              onClick={() => {
                stop();
                setPhase("stopped");
              }}
            >
              <CircleStop /> Stop camera
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
