import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Bell, Camera, MonitorSmartphone, Smartphone, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/wildguard/PageHeader";
import { DangerBadge } from "@/components/wildguard/DangerBadge";
import { TimeAgo } from "@/components/wildguard/TimeAgo";
import { useNow } from "@/hooks/use-now";
import { isOnline } from "@/lib/detection";
import { devicesQuery, warningsQuery } from "@/lib/queries";

export const Route = createFileRoute("/dashboard/")({
  head: () => ({
    meta: [
      { title: "Dashboard — WildGuard AI" },
      { name: "description", content: "Overview of your village's wildlife cameras, alert phones and latest warnings." },
      { property: "og:title", content: "Dashboard — WildGuard AI" },
      { property: "og:description", content: "Overview of wildlife cameras, alert phones and warnings." },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(devicesQuery),
      context.queryClient.ensureQueryData(warningsQuery(100)),
    ]),
  component: Overview,
});

function Overview() {
  const { data: devices } = useSuspenseQuery(devicesQuery);
  const { data: warnings } = useSuspenseQuery(warningsQuery(100));
  const now = useNow();

  const cameras = devices.filter((d) => d.kind === "camera");
  const receivers = devices.filter((d) => d.kind === "receiver");
  const camerasOnline = now === null ? null : cameras.filter((d) => isOnline(d.last_seen_at, now)).length;
  const today = now === null ? null : warnings.filter((w) => new Date(w.created_at).toDateString() === new Date(now).toDateString()).length;
  const latest = warnings[0];

  const stats = [
    { label: "Cameras watching", value: camerasOnline ?? "…", sub: `${cameras.length} connected`, icon: Camera },
    { label: "Alert phones", value: receivers.length, sub: "registered for alarms", icon: Smartphone },
    { label: "Warnings today", value: today ?? "…", sub: `${warnings.length} in history`, icon: TriangleAlert },
  ];

  return (
    <>
      <PageHeader
        title="Village watch"
        description="Live status of your forest cameras and alarms."
        action={
          <Button variant="hero" size="lg" asChild>
            <Link to="/dashboard/connect">
              <Camera /> Connect camera
            </Link>
          </Button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-3xl border bg-card p-6 shadow-card">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-sm font-semibold">{s.label}</span>
              <s.icon className="size-5 text-primary" />
            </div>
            <p className="mt-3 font-display text-5xl font-extrabold">{s.value}</p>
            <p className="mt-1 text-sm text-muted-foreground">{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="rounded-3xl border bg-card p-6 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Latest warning</h2>
            <Link to="/dashboard/warnings" className="text-sm font-semibold text-primary hover:underline">
              All warnings
            </Link>
          </div>
          {latest ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {latest.image_url ? (
                <img src={latest.image_url} alt={latest.animal} className="aspect-video w-full rounded-2xl object-cover" />
              ) : (
                <div className="grid aspect-video place-items-center rounded-2xl bg-muted text-muted-foreground">No photo</div>
              )}
              <div>
                <h3 className="text-2xl font-bold capitalize">{latest.animal}</h3>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <DangerBadge level={latest.danger_level} />
                  <TimeAgo date={latest.created_at} />
                </div>
                <p className="mt-3 text-sm text-muted-foreground">{latest.description}</p>
                <p className="mt-2 text-sm">Camera: {latest.device_name}</p>
              </div>
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-dashed p-8 text-center text-muted-foreground">
              <Bell className="mx-auto size-8 text-success" />
              <p className="mt-3 font-semibold text-foreground">All clear</p>
              <p className="text-sm">No wild animals have been spotted yet.</p>
            </div>
          )}
        </div>
        <div className="rounded-3xl border bg-card p-6 lg:col-span-2">
          <h2 className="text-xl font-bold">Quick actions</h2>
          <div className="mt-4 grid gap-3">
            <Button variant="secondary" size="lg" className="justify-start" asChild>
              <Link to="/dashboard/connect">
                <Camera /> Add a camera phone
              </Link>
            </Button>
            <Button variant="secondary" size="lg" className="justify-start" asChild>
              <Link to="/alerts">
                <Smartphone /> Make this phone an alert phone
              </Link>
            </Button>
            <Button variant="secondary" size="lg" className="justify-start" asChild>
              <Link to="/dashboard/devices">
                <MonitorSmartphone /> See connected devices
              </Link>
            </Button>
            <Button variant="secondary" size="lg" className="justify-start" asChild>
              <Link to="/dashboard/settings">
                <Bell /> Test the alarm
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
