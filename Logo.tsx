import { Link } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";

export function Logo({ to = "/" as const }: { to?: "/" | "/dashboard" }) {
  return (
    <Link to={to} className="group inline-flex items-center gap-2.5">
      <span className="grid size-9 place-items-center rounded-xl bg-amber-gradient text-primary-foreground shadow-glow">
        <ShieldAlert className="size-5" strokeWidth={2.4} />
      </span>
      <span className="font-display text-lg font-bold tracking-tight">
        WildGuard <span className="text-primary">AI</span>
      </span>
    </Link>
  );
}
