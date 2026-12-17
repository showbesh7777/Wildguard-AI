import { useEffect, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { BellOff, Siren } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { DangerBadge } from "./DangerBadge";
import { showAlertNotification, startSiren, startVibration, unlockAudio } from "@/lib/alarm";
import { captureUrl } from "@/lib/captures";
import { loadSettings, RECEIVER_ID_KEY } from "@/lib/settings";
import { deviceHeartbeat } from "@/lib/wildguard.functions";
import type { Tables } from "@/integrations/supabase/types";

type WarningRow = Tables<"warnings">;

/**
 * Listens for new wild-animal warnings on every page (except camera phones)
 * and rings a long alarm with a full-screen alert.
 */
export function AlarmProvider() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isCameraPage = pathname.startsWith("/camera");
  const queryClient = useQueryClient();
  const [active, setActive] = useState<{ row: WarningRow; image: string | null } | null>(null);
  const stopRef = useRef<(() => void)[]>([]);

  const stopAlarm = () => {
    stopRef.current.forEach((fn) => fn());
    stopRef.current = [];
  };

  // Browsers only allow sound after a tap: unlock the alarm on the first touch anywhere.
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);

  // Keep this phone marked online while it is registered as an alert phone.
  useEffect(() => {
    if (isCameraPage) return;
    const beat = async () => {
      const id = localStorage.getItem(RECEIVER_ID_KEY);
      if (!id) return;
      try {
        const { exists } = await deviceHeartbeat({ data: { deviceId: id } });
        if (!exists) localStorage.removeItem(RECEIVER_ID_KEY);
      } catch {
        /* offline */
      }
    };
    void beat();
    const timer = window.setInterval(beat, 30_000);
    return () => window.clearInterval(timer);
  }, [isCameraPage]);

  useEffect(() => {
    if (isCameraPage) return;
    const channel = supabase
      .channel(`wildguard-warnings-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "warnings" }, (payload) => {
        const row = payload.new as WarningRow;
        void queryClient.invalidateQueries({ queryKey: ["warnings"] });
        void queryClient.invalidateQueries({ queryKey: ["devices"] });
        const settings = loadSettings();
        if (!settings.alertsEnabled) return;

        const image = captureUrl(row.image_url);
        stopAlarm();
        setActive({ row, image });
        stopRef.current.push(startSiren(settings.alarmSeconds));
        if (settings.vibrate) stopRef.current.push(startVibration(settings.alarmSeconds));
        if (settings.notifications) {
          void showAlertNotification(
            `⚠️ ${row.animal} spotted!`,
            `${row.device_name}: ${row.description || "Wild animal near the village. Stay indoors."}`,
            image ? `${window.location.origin}${image}` : null,
          );
        }
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "devices" }, () => {
        void queryClient.invalidateQueries({ queryKey: ["devices"] });
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [isCameraPage, queryClient]);

  useEffect(() => () => stopAlarm(), []);

  if (!active) return null;
  const { row, image } = active;

  return (
    <div role="alertdialog" aria-live="assertive" className="fixed inset-0 z-[100] grid place-items-center bg-alarm p-4">
      <div className="w-full max-w-lg rounded-3xl border border-destructive/60 bg-background/90 p-6 shadow-alarm backdrop-blur">
        <div className="flex items-center gap-3">
          <span className="grid size-14 animate-alarm-pulse place-items-center rounded-2xl bg-destructive text-destructive-foreground">
            <Siren className="size-8" />
          </span>
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-destructive">Wild animal warning</p>
            <h2 className="text-3xl font-extrabold">
              <span className="capitalize">{row.animal}</span> spotted!
            </h2>
          </div>
        </div>
        {image && (
          <img src={image} alt={`${row.animal} captured by ${row.device_name}`} className="mt-5 aspect-video w-full rounded-2xl object-cover" />
        )}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <DangerBadge level={row.danger_level} />
          <span>Seen by {row.device_name}</span>
          <span>· {new Date(row.created_at).toLocaleTimeString()}</span>
        </div>
        {row.description && <p className="mt-3 text-foreground">{row.description}</p>}
        <p className="mt-3 font-semibold text-primary">Stay indoors, keep children and cattle safe, and alert your neighbours.</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Button
            variant="alarm"
            size="xl"
            onClick={() => {
              stopAlarm();
              setActive(null);
            }}
          >
            <BellOff /> Stop alarm
          </Button>
          <Button variant="outline" size="xl" asChild onClick={() => stopAlarm()}>
            <Link to="/dashboard/warnings" onClick={() => setActive(null)}>
              View warnings
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
