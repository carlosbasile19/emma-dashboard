import assert from "node:assert/strict";
import { BADGE_COLORS, CHART_PALETTE, NAV_ITEMS } from "../lib/design";
import { hasOutcomeBreakdown, outcomeBreakdown, toOutcomeSegments } from "../lib/outcomes";
import type { Outcomes } from "../lib/types";

function payload(over: Partial<Outcomes["outcomes"]> = {}): Outcomes {
  return {
    client_id: "client",
    period: { from: "2026-11-01", to: "2026-11-30", tz: "America/New_York" },
    outcomes: {
      call_outcomes: {},
      call_dispositions: {},
      booking_outcomes: {},
      ...over,
    },
  };
}

(() => {
  assert.deepEqual(toOutcomeSegments({}, BADGE_COLORS.call), []);
  assert.deepEqual(
    toOutcomeSegments({ completed: 0, no_answer: undefined }, BADGE_COLORS.call),
    [],
  );
  assert.equal(hasOutcomeBreakdown(payload()), false);
  console.log("  ✓ zeros and blanks are not slices");
})();

(() => {
  const segments = toOutcomeSegments(
    { no_answer: 2, completed: 10, failed: 0 },
    BADGE_COLORS.call,
  );
  assert.deepEqual(
    segments.map((segment) => segment.label),
    ["Completed", "No answer"],
  );
  assert.equal(segments[0]?.value, 10);
  assert.equal(segments[0]?.color, BADGE_COLORS.call.completed);
  assert.equal(segments[1]?.color, BADGE_COLORS.call.no_answer);
  console.log("  ✓ slices sort by count and keep badge colors");
})();

(() => {
  const segments = toOutcomeSegments({ mystery_status: 3 }, {});
  assert.equal(segments[0]?.label, "Mystery status");
  assert.equal(segments[0]?.color, CHART_PALETTE[0]);
  console.log("  ✓ an unknown status uses the chart palette");
})();

(() => {
  const breakdown = outcomeBreakdown(
    payload({
      call_outcomes: { completed: 4 },
      call_dispositions: { booked: 1, interested: 3 },
      booking_outcomes: { no_show: 2 },
    }),
  );
  assert.equal(hasOutcomeBreakdown(payload({ call_outcomes: { completed: 4 } })), true);
  assert.deepEqual(
    breakdown.dispositions.map((segment) => segment.label),
    ["Interested", "Booked"],
  );
  assert.equal(breakdown.bookings[0]?.label, "No show");
  assert.equal(breakdown.calls[0]?.color, "#2BB673");
  console.log("  ✓ calls, dispositions and bookings break down separately");
})();

(() => {
  const visible = NAV_ITEMS.filter((item) => !item.hidden);
  assert.equal(visible.some((item) => item.key === "outcomes"), false);
  assert.equal(visible.some((item) => item.key === "overview"), true);
  assert.equal(NAV_ITEMS.find((item) => item.key === "outcomes")?.href, "/dashboard/outcomes");
  console.log("  ✓ Outcomes is off the nav and Overview stays the home view");
})();

console.log("outcomes-selftest: all assertions passed");
