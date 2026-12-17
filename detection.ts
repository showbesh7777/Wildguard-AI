// Pure detection rules shared by the server (deciding when to warn) and the UI.

export type DangerLevel = "low" | "medium" | "high" | "critical";

export interface DetectionResult {
  wild_animal_detected: boolean;
  animal: string | null;
  danger_level: DangerLevel;
  confidence: number;
  description: string;
}

/** Minimum AI confidence before a wild animal sighting raises a warning. */
export const MIN_CONFIDENCE = 0.6;
/** The same camera won't re-warn about the same animal within this window. */
export const WARNING_COOLDOWN_MS = 45_000;
/** A device counts as online if it checked in within this window. */
export const ONLINE_WINDOW_MS = 90_000;

const DANGER_LEVELS: DangerLevel[] = ["low", "medium", "high", "critical"];

export function normalizeDetection(raw: unknown): DetectionResult {
  const r = (raw ?? {}) as Partial<Record<keyof DetectionResult, unknown>>;
  const level = String(r.danger_level ?? "medium").toLowerCase() as DangerLevel;
  const confidence = Number(r.confidence);
  const animal = typeof r.animal === "string" && r.animal.trim() ? r.animal.trim() : null;
  return {
    wild_animal_detected: r.wild_animal_detected === true && animal !== null,
    animal,
    danger_level: DANGER_LEVELS.includes(level) ? level : "medium",
    confidence: Number.isFinite(confidence) ? Math.min(1, Math.max(0, confidence)) : 0,
    description: typeof r.description === "string" ? r.description.slice(0, 400) : "",
  };
}

export type WarningDecision = "raise" | "ignore" | "cooldown";

export function decideWarning(
  result: DetectionResult,
  lastWarning: { animal: string; created_at: string } | null,
  now: number = Date.now(),
): WarningDecision {
  if (!result.wild_animal_detected || !result.animal) return "ignore";
  if (result.confidence < MIN_CONFIDENCE) return "ignore";
  if (
    lastWarning &&
    lastWarning.animal.toLowerCase() === result.animal.toLowerCase() &&
    now - new Date(lastWarning.created_at).getTime() < WARNING_COOLDOWN_MS
  ) {
    return "cooldown";
  }
  return "raise";
}

export function isOnline(lastSeenAt: string, now: number): boolean {
  return now - new Date(lastSeenAt).getTime() < ONLINE_WINDOW_MS;
}

export const DANGER_META: Record<DangerLevel, { label: string; badge: string; text: string }> = {
  low: { label: "Low", badge: "bg-danger-low/15 text-danger-low border-danger-low/40", text: "text-danger-low" },
  medium: {
    label: "Medium",
    badge: "bg-danger-medium/15 text-danger-medium border-danger-medium/40",
    text: "text-danger-medium",
  },
  high: { label: "High", badge: "bg-danger-high/15 text-danger-high border-danger-high/40", text: "text-danger-high" },
  critical: {
    label: "Critical",
    badge: "bg-danger-critical/20 text-danger-critical border-danger-critical/50",
    text: "text-danger-critical",
  },
};

export function dangerMeta(level: string) {
  return DANGER_META[(DANGER_LEVELS as string[]).includes(level) ? (level as DangerLevel) : "medium"];
}
