import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { BellRing, CheckCircle2, LayoutDashboard, Volume2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/wildguard/Logo";
import { registerAlertWorker, startSiren, unlockAudio } from "@/lib/alarm";
import { RECEIVER_ID_KEY, saveSettings, useStoredId } from "@/lib/settings";
import { deviceHeartbeat, registerDevice } from "@/lib/wildguard.functions";

export const Route = createFileRoute("/alerts")({
  head: () => ({
    meta: [
      { title: "Get Alerts — WildGuard AI" },
      { name: "description", content: "Register this phone to ring a long alarm when a wild animal is spotted near your village." },
      { property: "og:title", content: "Get Alerts — WildGuard AI" },
      { property: "og:description", content: "Register this phone for wild animal alarms." },
    ],
  }),
  component: AlertsPage,
});

function AlertsPage() {
  const register = useServerFn(registerDevice);
  const heartbeat = useServerFn(deviceHeartbeat);
  const [receiverId, setReceiverId] = useStoredId(RECEIVER_ID_KEY);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!receiverId) return;
    void heartbeat({ data: { deviceId: receiverId } }).then(({ exists }) => {
      if (!exists) setReceiverId(null);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [receiverId]);

  const enable = async () => {
    setBusy(true);
    unlockAudio();
    try {
      await registerAlertWorker();
      if (typeof Notification !== "undefined" && Notification.permission === "default") {
        await Notification.requestPermission();
      }
      const device = await register({ data: { name: name.trim() || "Village phone", kind: "receiver" } });
      setReceiverId(device.id);
      saveSettings({ alertsEnabled: true });
      toast.success("This phone will now ring for wild animal warnings");
    } catch {
      toast.error("Could not register this phone. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-xl items-center justify-between px-4 py-4">
        <Logo />
        <Button variant="ghost" size="sm" asChild>
          <Link to="/dashboard">
            <LayoutDashboard /> Dashboard
          </Link>
        </Button>
      </header>
      <main className="mx-auto max-w-xl px-4 pb-12">
        <div className="rounded-3xl border bg-card bg-grid-forest p-6 shadow-card">
          <span className="relative grid size-16 place-items-center rounded-2xl bg-amber-gradient text-primary-foreground shadow-glow">
            <span className="absolute inset-0 animate-radar rounded-2xl border-2 border-primary" />
            <BellRing className="size-8" />
          </span>
          {receiverId ? (
            <>
              <h1 className="mt-6 text-3xl font-extrabold">This phone is an alert phone</h1>
              <p className="mt-2 flex items-center gap-2 font-semibold text-success">
                <CheckCircle2 className="size-5" /> Registered and listening
              </p>
              <p className="mt-4 text-muted-foreground">
                Keep this page open (screen can dim). When any camera spots a wild animal, a long siren rings, the phone
                vibrates and the animal photo appears.
              </p>
            </>
          ) : (
            <>
              <h1 className="mt-6 text-3xl font-extrabold">Get wild animal alarms on this phone</h1>
              <p className="mt-2 text-muted-foreground">
                Your phone will ring a long, loud alarm whenever a WildGuard camera spots an elephant, tiger, leopard or other
                wild animal.
              </p>
              <label className="mt-6 block text-sm font-semibold" htmlFor="phone-name">
                Name for this phone
              </label>
              <Input
                id="phone-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={60}
                className="mt-2 h-12 text-base"
                placeholder="e.g. Ravi's house"
              />
              <Button variant="hero" size="xl" className="mt-6 w-full" onClick={enable} disabled={busy}>
                <BellRing /> Turn on alarms
              </Button>
              <p className="mt-3 text-center text-xs text-muted-foreground">
                We'll ask to allow notifications. Sound and vibration are enabled by this tap.
              </p>
            </>
          )}
          <Button
            variant="secondary"
            size="lg"
            className="mt-4 w-full"
            onClick={() => {
              unlockAudio();
              const stop = startSiren(4);
              window.setTimeout(stop, 4000);
            }}
          >
            <Volume2 /> Test alarm sound
          </Button>
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Change alarm length and permissions in{" "}
          <Link to="/dashboard/settings" className="font-semibold text-primary hover:underline">
            Settings
          </Link>
          .
        </p>
      </main>
    </div>
  );
}
