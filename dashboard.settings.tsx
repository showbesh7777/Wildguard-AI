import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, Camera, MapPin, Smartphone, Vibrate, Volume2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/wildguard/PageHeader";
import { isAudioUnlocked, registerAlertWorker, startSiren, startVibration, unlockAudio } from "@/lib/alarm";
import { useSettings } from "@/lib/settings";

export const Route = createFileRoute("/dashboard/settings")({
  head: () => ({
    meta: [
      { title: "Settings & Permissions — WildGuard AI" },
      { name: "description", content: "Allow camera, notifications, sound, vibration and location so WildGuard can protect your village." },
      { property: "og:title", content: "Settings & Permissions — WildGuard AI" },
      { property: "og:description", content: "Permissions and alarm preferences for WildGuard AI." },
    ],
  }),
  component: SettingsPage,
});

type PermState = "granted" | "denied" | "prompt" | "unsupported" | "unknown";

async function queryPermission(name: string): Promise<PermState> {
  try {
    const res = await navigator.permissions.query({ name: name as PermissionName });
    return res.state as PermState;
  } catch {
    return "unknown";
  }
}

function StateBadge({ state }: { state: PermState }) {
  const map: Record<PermState, [string, string]> = {
    granted: ["Allowed", "bg-success/15 text-success"],
    denied: ["Blocked", "bg-destructive/15 text-destructive"],
    prompt: ["Not asked yet", "bg-muted text-muted-foreground"],
    unknown: ["Not checked", "bg-muted text-muted-foreground"],
    unsupported: ["Not available", "bg-muted text-muted-foreground"],
  };
  const [label, cls] = map[state];
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`}>{label}</span>;
}

function PermissionRow({
  icon: Icon,
  title,
  text,
  state,
  action,
}: {
  icon: typeof Camera;
  title: string;
  text: string;
  state: PermState;
  action: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 rounded-3xl border bg-card p-5 sm:flex-row sm:items-center">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/15 text-primary">
        <Icon className="size-6" />
      </span>
      <div className="flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-bold">{title}</h3>
          <StateBadge state={state} />
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{text}</p>
      </div>
      {action}
    </div>
  );
}

function SettingsPage() {
  const [settings, update] = useSettings();
  const [camera, setCamera] = useState<PermState>("unknown");
  const [notify, setNotify] = useState<PermState>("unknown");
  const [location, setLocation] = useState<PermState>("unknown");
  const [sound, setSound] = useState<PermState>("prompt");
  const [vibration, setVibration] = useState<PermState>("unknown");

  useEffect(() => {
    void queryPermission("camera").then(setCamera);
    void queryPermission("geolocation").then(setLocation);
    setNotify(typeof Notification === "undefined" ? "unsupported" : Notification.permission === "default" ? "prompt" : Notification.permission);
    setVibration("vibrate" in navigator ? "granted" : "unsupported");
    setSound(isAudioUnlocked() ? "granted" : "prompt");
  }, []);

  const askCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((t) => t.stop());
      setCamera("granted");
      toast.success("Camera allowed");
    } catch {
      setCamera("denied");
      toast.error("Camera blocked. Allow it from your browser's site settings.");
    }
  };

  const askNotifications = async () => {
    if (typeof Notification === "undefined") {
      toast.error("This browser does not support notifications.");
      return;
    }
    await registerAlertWorker();
    const res = await Notification.requestPermission();
    setNotify(res === "default" ? "prompt" : res);
    if (res === "granted") toast.success("Notifications allowed");
  };

  const askLocation = () => {
    navigator.geolocation.getCurrentPosition(
      () => {
        setLocation("granted");
        toast.success("Location allowed");
      },
      () => {
        setLocation("denied");
        toast.error("Location blocked.");
      },
    );
  };

  const testSound = () => {
    unlockAudio();
    const stop = startSiren(3);
    window.setTimeout(stop, 3000);
    setSound(isAudioUnlocked() ? "granted" : "prompt");
  };

  const testVibration = () => {
    const stop = startVibration(3);
    window.setTimeout(stop, 3000);
  };

  return (
    <>
      <PageHeader
        title="Settings"
        description="Allow these permissions so WildGuard can capture animals and warn you. Do this on every phone you use."
      />

      <h2 className="mb-4 text-xl font-bold">Permissions</h2>
      <div className="grid gap-3">
        <PermissionRow
          icon={Camera}
          title="Camera"
          text="Needed only on camera phones mounted near the forest, to take photos of wild animals."
          state={camera}
          action={<Button variant="secondary" onClick={askCamera}>Allow camera</Button>}
        />
        <PermissionRow
          icon={Bell}
          title="Notifications"
          text="Show a warning with the animal photo, even when you are in another app."
          state={notify}
          action={<Button variant="secondary" onClick={askNotifications}>Allow notifications</Button>}
        />
        <PermissionRow
          icon={Volume2}
          title="Alarm sound"
          text="Browsers need one tap before they can ring. Tap to enable and hear a short test."
          state={sound}
          action={<Button variant="secondary" onClick={testSound}>Enable & test</Button>}
        />
        <PermissionRow
          icon={Vibrate}
          title="Vibration"
          text="Strong vibration during the alarm, useful at night."
          state={vibration}
          action={<Button variant="secondary" onClick={testVibration} disabled={vibration === "unsupported"}>Test</Button>}
        />
        <PermissionRow
          icon={MapPin}
          title="Location"
          text="Optional. Lets camera phones share where they are, so warnings show a map."
          state={location}
          action={<Button variant="secondary" onClick={askLocation}>Allow location</Button>}
        />
      </div>

      <h2 className="mb-4 mt-10 text-xl font-bold">Alarm on this device</h2>
      <div className="grid gap-3 rounded-3xl border bg-card p-6">
        <label className="flex items-center justify-between gap-4">
          <span>
            <span className="block font-semibold">Ring alarm for warnings</span>
            <span className="text-sm text-muted-foreground">Turn off only if this screen should stay silent.</span>
          </span>
          <Switch checked={settings.alertsEnabled} onCheckedChange={(v) => update({ alertsEnabled: v })} />
        </label>
        <label className="flex items-center justify-between gap-4">
          <span>
            <span className="block font-semibold">Vibrate</span>
          </span>
          <Switch checked={settings.vibrate} onCheckedChange={(v) => update({ vibrate: v })} />
        </label>
        <label className="flex items-center justify-between gap-4">
          <span>
            <span className="block font-semibold">Show notifications</span>
          </span>
          <Switch checked={settings.notifications} onCheckedChange={(v) => update({ notifications: v })} />
        </label>
        <div>
          <div className="flex items-center justify-between">
            <span className="font-semibold">Alarm length</span>
            <span className="font-display text-xl font-bold text-primary">{settings.alarmSeconds}s</span>
          </div>
          <Slider
            className="mt-4"
            min={15}
            max={180}
            step={15}
            value={[settings.alarmSeconds]}
            onValueChange={([v]) => {
              if (v !== undefined) update({ alarmSeconds: v });
            }}
          />
          <p className="mt-2 text-sm text-muted-foreground">The siren keeps ringing this long unless someone taps “Stop alarm”.</p>
        </div>
        <Button
          variant="alarm"
          size="lg"
          className="mt-2 w-fit"
          onClick={() => {
            unlockAudio();
            const stopS = startSiren(5);
            const stopV = settings.vibrate ? startVibration(5) : () => {};
            window.setTimeout(() => {
              stopS();
              stopV();
            }, 5000);
          }}
        >
          <Volume2 /> Test full alarm (5s)
        </Button>
      </div>

      <div className="mt-10 flex flex-col items-start gap-4 rounded-3xl border border-primary/40 bg-primary/10 p-6 sm:flex-row sm:items-center">
        <Smartphone className="size-8 text-primary" />
        <div className="flex-1">
          <h3 className="font-bold">Register this phone as an alert phone</h3>
          <p className="text-sm text-muted-foreground">It will appear in Connected Devices and ring for every warning.</p>
        </div>
        <Button variant="hero" asChild>
          <Link to="/alerts">Register phone</Link>
        </Button>
      </div>
    </>
  );
}
