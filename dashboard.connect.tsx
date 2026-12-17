import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, Copy, Info, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/wildguard/PageHeader";

export const Route = createFileRoute("/dashboard/connect")({
  head: () => ({
    meta: [
      { title: "Connect Camera — WildGuard AI" },
      { name: "description", content: "Scan the QR code with a phone to turn it into an AI wildlife camera." },
      { property: "og:title", content: "Connect Camera — WildGuard AI" },
      { property: "og:description", content: "Scan the QR code with a phone to turn it into an AI wildlife camera." },
    ],
  }),
  component: ConnectCamera,
});

function makeCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

function ScannerFrame({ value, label }: { value: string | null; label: string }) {
  return (
    <div className="relative mx-auto w-fit">
      <div className="absolute -inset-6 rounded-[2.5rem] border border-primary/20" />
      <span className="absolute -inset-6 animate-radar rounded-[2.5rem] border-2 border-primary/30" />
      <div className="relative overflow-hidden rounded-3xl bg-foreground p-5 text-background shadow-glow">
        {value ? (
          <QRCodeSVG value={value} size={232} level="M" bgColor="transparent" fgColor="currentColor" />
        ) : (
          <div className="size-[232px] animate-pulse rounded-xl bg-muted-foreground/30" />
        )}
        <span className="pointer-events-none absolute inset-x-3 h-1 animate-scan-line rounded-full bg-primary shadow-glow" />
        {(["left-2 top-2 border-l-4 border-t-4", "right-2 top-2 border-r-4 border-t-4", "bottom-2 left-2 border-b-4 border-l-4", "bottom-2 right-2 border-b-4 border-r-4"] as const).map((c) => (
          <span key={c} className={`absolute size-8 rounded-sm border-primary ${c}`} />
        ))}
      </div>
      <p className="mt-6 text-center text-sm font-semibold text-muted-foreground">{label}</p>
    </div>
  );
}

function ConnectCamera() {
  const queryClient = useQueryClient();
  const [code, setCode] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [connected, setConnected] = useState<string[]>([]);

  useEffect(() => {
    setOrigin(window.location.origin);
    setCode(makeCode());
  }, []);

  const cameraUrl = useMemo(() => (code && origin ? `${origin}/camera?code=${code}` : null), [code, origin]);
  const alertUrl = origin ? `${origin}/alerts` : null;
  const isPreview = origin.includes("id-preview--") || origin.includes("localhost");

  useEffect(() => {
    if (!code) return;
    const channel = supabase
      .channel(`pair-${code}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "devices", filter: `pair_code=eq.${code}` },
        (payload) => {
          const name = (payload.new as { name: string }).name;
          setConnected((prev) => [name, ...prev]);
          toast.success(`${name} connected`, { description: "The camera is now watching for wild animals." });
          void queryClient.invalidateQueries({ queryKey: ["devices"] });
          setCode(makeCode());
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [code, queryClient]);

  const copy = async (text: string | null) => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    toast.success("Link copied");
  };

  return (
    <>
      <PageHeader
        title="Connect Camera"
        description="Scan the code with any phone's camera or QR scanner app. The phone opens WildGuard and starts watching — this computer's camera is never used."
      />

      {isPreview && (
        <div className="mb-6 flex gap-3 rounded-2xl border border-primary/40 bg-primary/10 p-4 text-sm">
          <Info className="mt-0.5 size-5 shrink-0 text-primary" />
          <p>
            You are viewing a private preview. For other phones to open the scanned link, publish the app and open this page
            from the published address.
          </p>
        </div>
      )}

      <Tabs defaultValue="camera">
        <TabsList className="mb-6 h-12 rounded-xl bg-muted p-1">
          <TabsTrigger value="camera" className="rounded-lg px-5 font-semibold">
            Camera phone
          </TabsTrigger>
          <TabsTrigger value="alert" className="rounded-lg px-5 font-semibold">
            Alert phone
          </TabsTrigger>
        </TabsList>

        <TabsContent value="camera">
          <div className="grid gap-8 rounded-[2rem] border bg-card bg-grid-forest p-8 lg:grid-cols-2 lg:p-12">
            <ScannerFrame value={cameraUrl} label={code ? `Pairing code ${code}` : "Preparing scanner…"} />
            <div className="flex flex-col justify-center">
              <ol className="space-y-5">
                {[
                  ["Scan this QR code", "Use the phone you want to mount at the forest edge."],
                  ["Name the camera & allow camera access", "For example “North field gate”."],
                  ["Mount it facing the forest", "Plug it into power. It takes a photo every few seconds."],
                  ["Wild animal spotted → alarm", "Only animal photos are saved and every alert phone rings."],
                ].map(([t, d], i) => (
                  <li key={t} className="flex gap-4">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary font-bold text-primary-foreground">
                      {i + 1}
                    </span>
                    <div>
                      <p className="font-semibold">{t}</p>
                      <p className="text-sm text-muted-foreground">{d}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button variant="secondary" onClick={() => copy(cameraUrl)} disabled={!cameraUrl}>
                  <Copy /> Copy link
                </Button>
                <Button variant="ghost" onClick={() => setCode(makeCode())}>
                  <RefreshCw /> New code
                </Button>
              </div>
              {connected.length > 0 && (
                <div className="mt-6 space-y-2">
                  {connected.map((n, i) => (
                    <p key={`${n}-${i}`} className="flex items-center gap-2 rounded-xl bg-success/15 px-4 py-3 font-semibold text-success">
                      <CheckCircle2 className="size-5" /> {n} connected and watching
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="alert">
          <div className="grid gap-8 rounded-[2rem] border bg-card bg-grid-forest p-8 lg:grid-cols-2 lg:p-12">
            <ScannerFrame value={alertUrl} label="Scan to register an alert phone" />
            <div className="flex flex-col justify-center">
              <h2 className="text-2xl font-bold">Register village phones for alarms</h2>
              <p className="mt-3 text-muted-foreground">
                Every family can scan this code. Their phone is registered and will ring a long siren, vibrate and show the
                animal photo whenever a camera spots a wild animal. Keep the WildGuard page open on that phone.
              </p>
              <div className="mt-6">
                <Button variant="secondary" onClick={() => copy(alertUrl)} disabled={!alertUrl}>
                  <Copy /> Copy link
                </Button>
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </>
  );
}
