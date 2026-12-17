import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Camera, MapPin, ShieldCheck } from "lucide-react";

import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/wildguard/PageHeader";
import { DangerBadge } from "@/components/wildguard/DangerBadge";
import { TimeAgo } from "@/components/wildguard/TimeAgo";
import { warningsQuery } from "@/lib/queries";

export const Route = createFileRoute("/dashboard/warnings")({
  head: () => ({
    meta: [
      { title: "Warnings History — WildGuard AI" },
      { name: "description", content: "Every wild animal sighting captured by your village cameras, with photos and danger levels." },
      { property: "og:title", content: "Warnings History — WildGuard AI" },
      { property: "og:description", content: "Wild animal sightings with photos and danger levels." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(warningsQuery(100)),
  component: Warnings,
});

const filters = ["all", "critical", "high", "medium", "low"] as const;

function Warnings() {
  const { data } = useSuspenseQuery(warningsQuery(100));
  const [filter, setFilter] = useState<(typeof filters)[number]>("all");
  const list = filter === "all" ? data : data.filter((w) => w.danger_level === filter);

  return (
    <>
      <PageHeader title="Warnings" description="History of every wild animal your cameras have spotted." />
      <div className="mb-6 flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm font-semibold capitalize transition-colors",
              filter === f ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent",
            )}
          >
            {f}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="rounded-3xl border border-dashed p-12 text-center">
          <ShieldCheck className="mx-auto size-10 text-success" />
          <p className="mt-3 text-lg font-semibold">No warnings{filter !== "all" ? ` at ${filter} level` : ""}</p>
          <p className="text-sm text-muted-foreground">When a camera spots a wild animal, it will appear here.</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((w) => (
            <article key={w.id} className="overflow-hidden rounded-3xl border bg-card shadow-card">
              {w.image_url ? (
                <img src={w.image_url} alt={`${w.animal} captured by ${w.device_name}`} loading="lazy" className="aspect-video w-full object-cover" />
              ) : (
                <div className="grid aspect-video place-items-center bg-muted text-sm text-muted-foreground">No photo</div>
              )}
              <div className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xl font-bold capitalize">{w.animal}</h3>
                  <DangerBadge level={w.danger_level} />
                </div>
                {w.description && <p className="mt-2 text-sm text-muted-foreground">{w.description}</p>}
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Camera className="size-3.5" /> {w.device_name}
                  </span>
                  <TimeAgo date={w.created_at} />
                  <span>{Math.round(w.confidence * 100)}% sure</span>
                  {w.latitude != null && w.longitude != null && (
                    <a
                      href={`https://www.google.com/maps?q=${w.latitude},${w.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                    >
                      <MapPin className="size-3.5" /> Map
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
