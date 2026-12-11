// Pure copy/state helpers for the "stop contacting this lead" control. Kept out of the
// components so the wording — which is the safety-critical part of this feature — is unit
// testable. See scripts/dnc-selftest.ts.

import type { Lead } from "@/lib/types";

/** Every write failure the server action can report. */
export type DoNotContactError = "forbidden" | "not_found" | "rate_limited" | "failed";

export const ERROR_COPY: Record<DoNotContactError, string> = {
  forbidden: "This API key can’t change contact settings — it needs the dashboard:notes scope.",
  not_found: "This lead no longer exists, so nothing was changed.",
  rate_limited: "Emma is rate-limiting writes right now. Wait a moment and try again.",
  failed: "Couldn’t reach Emma — nothing was changed. Try again in a moment.",
};

/** Retrying is pointless when the key lacks the scope or the lead is gone. */
export function isRetryable(error: DoNotContactError): boolean {
  return error === "rate_limited" || error === "failed";
}

/** Success copy for one direction. The lead's name is a separate field so the dialog can emphasize it. */
export interface ContactOutcomeCopy {
  title: string;
  /** Detail text before the lead's name. The whole detail, when `name` is null. */
  beforeName: string;
  /** Lead name inside the detail paragraph, or null when the name is only in the title. */
  name: string | null;
  afterName: string;
}

/**
 * Confirmation after the write. `stopped` is the value now stored — true means do-not-contact
 * is on. Wording is fixed (no run count): the dialog must say what will happen to this lead,
 * in the same words for a lead who had nothing scheduled and one who had a dozen follow-ups.
 */
export function contactOutcomeCopy(stopped: boolean, leadName: string): ContactOutcomeCopy {
  if (stopped) {
    return {
      title: `${leadName} won’t be contacted`,
      beforeName: "Emma has stopped all calls, texts and emails to ",
      name: leadName,
      afterName:
        ", and any follow-ups that were scheduled have been cancelled. You can turn contact back on from this lead’s page at any time.",
    };
  }
  return {
    title: `Emma can contact ${leadName} again`,
    beforeName:
      "New calls, texts and emails can go out from now on. Follow-ups cancelled earlier won’t restart on their own. Start them again from this lead’s page if you want them running.",
    name: null,
    afterName: "",
  };
}

/**
 * Which confirmation to show.
 *
 * Callers set the lead's flag to the server's new value inside `onResult` while the dialog
 * is still open. Reading `!current` after that describes the opposite action — a stop renders
 * "contact resumed". Prefer the boolean the server stored. When the response omits one, use
 * the direction the dialog was opened to apply, which is captured once and does not follow
 * later updates to `current`.
 */
export function outcomeStopped(
  serverDoNotContact: boolean | undefined,
  requestedStop: boolean,
): boolean {
  return typeof serverDoNotContact === "boolean" ? serverDoNotContact : requestedStop;
}

/**
 * Is this lead suppressed? `do_not_contact` is optional on the type because cache rows written
 * before the field existed omit it — absent must read as "contactable", never as unknown.
 *
 * Deliberately independent of `status`: `status: "dnc"` is a pipeline stage a lead can be moved
 * through, while this flag is the switch the outbound channels actually check. A lead can carry
 * either without the other, so neither may be inferred from the other.
 */
export function isStopped(lead: Pick<Lead, "do_not_contact">): boolean {
  return lead.do_not_contact === true;
}
