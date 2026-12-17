import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Camera, MapPin, Smartphone, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/wildguard/PageHeader";
import { TimeAgo } from "@/components/wildguard/TimeAgo";
import { useNow } from "@/hooks/use-now";
import { isOnline } from "@/lib/detection";
import { devicesQuery } from "@/lib/queries";
import { removeDevice, type DeviceDTO } from "@/lib/wildguard.functions";

export const Route = createFileRoute("/dashboard/devices")({
  head: () => ({
    meta: [
      { title: "Connected Devices — WildGuard AI" },
      { name: "description", content: "All camera phones and alert phones connected to your WildGuard village network." },
      { property: "og:title", content: "Connected Devices — WildGuard AI" },
      { property: "og:description", content: "Camera phones and alert phones in your village network." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(devicesQuery),
  component: Devices,
});

function DeviceCard({ device }: { device: DeviceDTO }) {
  const now = useNow();
  const queryClient = useQueryClient();
  const remove = useServerFn(removeDevice);
  const online = now === null ? null : isOnline(device.last_seen_at, now);
  const Icon = device.kind === "camera" ? Camera : Smartphone;

  return (
    <div className="rounded-3xl border bg-card p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-primary/15 text-primary">
            <Icon className="size-5" />
          </span>
          <div>
            <h3 className="font-bold">{device.name}</h3>
            <p className="text-xs text-muted-foreground">
              Added <TimeAgo date={device.created_at} />
            </p>
          </div>
        </div>
        <span
          className={
            online
              ? "inline-flex items-center gap-1.5 rounded-full bg-success/15 px-2.5 py-1 text-xs font-semibold text-success"
              : "inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground"
          }
        >
          <span className={online ? "size-2 animate-alarm-pulse rounded-full bg-success" : "size-2 rounded-full bg-muted-foreground"} />
          {online === null ? "…" : online ? "Online" : "Offline"}
        </span>
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-2xl bg-muted p-3">
          <dt className="text-xs text-muted-foreground">Last seen</dt>
          <dd className="font-semibold">
            <TimeAgo date={device.last_seen_at} />
          </dd>
        </div>
        <div className="rounded-2xl bg-muted p-3">
          <dt className="text-xs text-muted-foreground">{device.kind === "camera" ? "Animal photos" : "Role"}</dt>
          <dd className="font-semibold">{device.kind === "camera" ? device.captures_count : "Rings alarm"}</dd>
        </div>
      </dl>
      <div className="mt-4 flex items-center justify-between">
        {device.latitude != null && device.longitude != null ? (
          <a
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            href={`https://www.google.com/maps?q=${device.latitude},${device.longitude}`}
            target="_blank"
            rel="noreferrer"
          >
            <MapPin className="size-4" /> Location
          </a>
        ) : (
          <span className="text-xs text-muted-foreground">No location shared</span>
        )}
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">
              <Trash2 /> Remove
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove {device.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                {device.kind === "camera"
                  ? "This camera will stop sending warnings. Past warnings stay in history."
                  : "This phone will no longer be listed as an alert phone."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={async () => {
                  await remove({ data: { deviceId: device.id } });
                  toast.success(`${device.name} removed`);
                  void queryClient.invalidateQueries({ queryKey: ["devices"] });
                }}
              >
                Remove
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}

function Section({ title, devices, empty }: { title: string; devices: DeviceDTO[]; empty: React.ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="mb-4 text-xl font-bold">
        {title} <span className="text-muted-foreground">({devices.length})</span>
      </h2>
      {devices.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {devices.map((d) => (
            <DeviceCard key={d.id} device={d} />
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed p-8 text-center text-muted-foreground">{empty}</div>
      )}
    </section>
  );
}

function Devices() {
  const { data } = useSuspenseQuery(devicesQuery);
  return (
    <>
      <PageHeader title="Connected Devices" description="Camera phones watching the forest and phones that ring the alarm." />
      <Section
        title="Cameras"
        devices={data.filter((d) => d.kind === "camera")}
        empty={
          <>
            <p>No cameras yet.</p>
            <Button variant="hero" className="mt-4" asChild>
              <Link to="/dashboard/connect">Connect a camera</Link>
            </Button>
          </>
        }
      />
      <Section
        title="Alert phones"
        devices={data.filter((d) => d.kind === "receiver")}
        empty={
          <>
            <p>No alert phones yet. Families can scan the alert phone QR code on the Connect Camera page.</p>
            <Button variant="secondary" className="mt-4" asChild>
              <Link to="/alerts">Register this phone</Link>
            </Button>
          </>
        }
      />
    </>
  );
}
