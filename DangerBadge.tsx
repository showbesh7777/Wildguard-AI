import { cn } from "@/lib/utils";
import { dangerMeta } from "@/lib/detection";

export function DangerBadge({ level, className }: { level: string; className?: string }) {
  const meta = dangerMeta(level);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide",
        meta.badge,
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {meta.label}
    </span>
  );
}
