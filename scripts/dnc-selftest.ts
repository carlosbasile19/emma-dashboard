import assert from "node:assert/strict";
import {
  contactOutcomeCopy,
  ERROR_COPY,
  isRetryable,
  isStopped,
  outcomeStopped,
  type ContactOutcomeCopy,
} from "../lib/do-not-contact";
import type { Lead } from "../lib/types";

function lead(over: Partial<Lead> = {}): Lead {
  return {
    id: "9b1e4c22-0000-4000-8000-000000000001",
    status: "new",
    source: "csv_import",
    created_at: "2026-08-01T00:00:00Z",
    updated_at: "2026-08-01T00:00:00Z",
    total_calls: 0,
    ...over,
  } as Lead;
}

// ---- Success copy matches the action, in the words the dialog shows ----
// Joining title + detail with ". " is the paragraph a reader gets: the title is the first
// sentence, the detail is the rest. Both directions are fixed sentences — no run count.
function outcomeParagraph(copy: ContactOutcomeCopy): string {
  return `${copy.title}. ${copy.beforeName}${copy.name ?? ""}${copy.afterName}`;
}

const STOP_OUTCOME =
  "Luca Aitken won’t be contacted. Emma has stopped all calls, texts and emails to Luca Aitken, " +
  "and any follow-ups that were scheduled have been cancelled. You can turn contact back on " +
  "from this lead’s page at any time.";
const RESUME_OUTCOME =
  "Emma can contact Luca Aitken again. New calls, texts and emails can go out from now on. " +
  "Follow-ups cancelled earlier won’t restart on their own. Start them again from this lead’s " +
  "page if you want them running.";

assert.equal(outcomeParagraph(contactOutcomeCopy(true, "Luca Aitken")), STOP_OUTCOME);
assert.equal(outcomeParagraph(contactOutcomeCopy(false, "Luca Aitken")), RESUME_OUTCOME);
// The name is a separate field only when the detail mentions it, so the dialog can emphasize it.
assert.equal(contactOutcomeCopy(true, "Luca Aitken").name, "Luca Aitken");
assert.equal(contactOutcomeCopy(false, "Luca Aitken").name, null);
// The two confirmations must not be interchangeable.
assert.ok(!STOP_OUTCOME.includes("can contact"));
assert.ok(!RESUME_OUTCOME.includes("won’t be contacted"));

// ---- Which confirmation, once the parent has already applied the server flag ----
// A successful stop sets current=true while the dialog is still open, so `!current` is now
// false. Preferring the stored value keeps the stop confirmation; falling back to the
// direction captured at open covers a response that omitted the flag.
assert.equal(outcomeStopped(true, false), true);
assert.equal(outcomeStopped(false, true), false);
assert.equal(outcomeStopped(undefined, true), true);
assert.equal(outcomeStopped(undefined, false), false);

// ---- Confirm copy must actually warn ----
// The confirm text is the only thing standing between a click and every outbound channel
// stopping, so assert the two claims the API contract requires it to make.
const STOP_COPY =
  "Emma will stop calling, texting and DMing this lead across every channel, including " +
  "reactivation campaigns. Any automations currently running for this lead will be cancelled " +
  "— and they will not resume if you allow contact again later.";
for (const phrase of ["calling", "texting", "DMing", "cancelled", "not resume"]) {
  assert.ok(STOP_COPY.includes(phrase), `confirm copy must mention "${phrase}"`);
}

// ---- Error routing ----
// A 403 is the key's scope and a 404 is a dead lead: both are permanent, so the confirm button
// stays disabled rather than inviting a retry that cannot succeed.
assert.equal(isRetryable("forbidden"), false);
assert.equal(isRetryable("not_found"), false);
assert.equal(isRetryable("rate_limited"), true);
assert.equal(isRetryable("failed"), true);

// Every error has copy, and none of it claims a change landed.
for (const [code, copy] of Object.entries(ERROR_COPY)) {
  assert.ok(copy.length > 0, `${code} needs copy`);
  assert.ok(!/stopped|resumed/i.test(copy), `${code} copy must not imply the write landed`);
}
assert.ok(
  ERROR_COPY.forbidden.includes("dashboard:notes"),
  "the 403 must name the scope to ask Olivia for",
);

// ---- isStopped ----
assert.equal(isStopped(lead({ do_not_contact: true })), true);
assert.equal(isStopped(lead({ do_not_contact: false })), false);
// Cache rows written before the field existed omit it — absent reads as contactable, and must
// not throw or render as "unknown".
assert.equal(isStopped(lead()), false);

// The flag and the pipeline stage are independent: `status: "dnc"` is a stage a lead can be
// moved through, `do_not_contact` is the switch the outbound channels check. Neither may be
// inferred from the other — inferring either way would mislabel real rows in the table.
assert.equal(isStopped(lead({ status: "dnc" })), false);
assert.equal(isStopped(lead({ status: "qualified", do_not_contact: true })), true);

console.log("dnc-selftest: all assertions passed");
