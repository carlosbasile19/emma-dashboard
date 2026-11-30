// Turns an /outcomes payload into the three donut breakdowns Overview shows.
// A status with no count is dropped, so a slice always means something happened.

import { BADGE_COLORS, CHART_PALETTE } from "@/lib/design";
import { fmtEnum } from "@/lib/format";
import type { Outcomes } from "@/lib/types";

export interface OutcomeSegment {
  label: string;
  value: number;
  color: string;
}

export interface OutcomeBreakdown {
  calls: OutcomeSegment[];
  dispositions: OutcomeSegment[];
  bookings: OutcomeSegment[];
}

export function toOutcomeSegments(
  record: Record<string, number | undefined>,
  colors: Record<string, string>,
): OutcomeSegment[] {
  return Object.entries(record)
    .filter(([, value]) => (value ?? 0) > 0)
    .map(([key, value], i) => ({
      label: fmtEnum(key),
      value: value ?? 0,
      color: colors[key] ?? CHART_PALETTE[i % CHART_PALETTE.length]!,
    }))
    .sort((a, b) => b.value - a.value);
}

export function outcomeBreakdown(data: Outcomes): OutcomeBreakdown {
  return {
    calls: toOutcomeSegments(data.outcomes.call_outcomes, BADGE_COLORS.call),
    dispositions: toOutcomeSegments(data.outcomes.call_dispositions, BADGE_COLORS.disp),
    bookings: toOutcomeSegments(data.outcomes.booking_outcomes, BADGE_COLORS.booking),
  };
}

/** True when at least one donut has a slice. Trend and heatmap render with it. */
export function hasOutcomeBreakdown(data: Outcomes): boolean {
  const breakdown = outcomeBreakdown(data);
  return (
    breakdown.calls.length > 0 ||
    breakdown.dispositions.length > 0 ||
    breakdown.bookings.length > 0
  );
}
