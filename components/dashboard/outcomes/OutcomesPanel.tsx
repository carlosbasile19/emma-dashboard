import { Donut } from "@/components/charts/Donut";
import { TrendLines } from "@/components/charts/TrendLines";
import { BestTimesHeatmap } from "@/components/dashboard/outcomes/BestTimesHeatmap";
import { Card } from "@/components/ui/Card";
import { FreshnessNote } from "@/components/ui/FreshnessNote";
import { EMPTY_COPY, ERROR_COPY } from "@/lib/copy";
import { hasOutcomeBreakdown, outcomeBreakdown, type OutcomeSegment } from "@/lib/outcomes";
import { num } from "@/lib/format";
import type { Freshness, Outcomes } from "@/lib/types";

/**
 * The old Outcomes page, under Overview's KPIs. `data` is null when the
 * outcomes fetch failed. The rest of Overview still renders.
 */
export function OutcomesPanel({
  data,
  rangeLabel,
  freshness,
}: {
  data: Outcomes | null;
  rangeLabel: string;
  freshness?: Freshness;
}) {
  if (!data) {
    return (
      <StatusCard
        title={ERROR_COPY.outcomes.title}
        body={ERROR_COPY.outcomes.body}
        retry
      />
    );
  }

  const breakdown = outcomeBreakdown(data);
  if (!hasOutcomeBreakdown(data)) {
    return <StatusCard title={EMPTY_COPY.outcomes.title} body={EMPTY_COPY.outcomes.body} />;
  }

  const trend = data.daily_trend;
  const bestTimes = data.best_times;
  const hasBestTimesData = !!bestTimes?.some((row) => row?.some((value) => value != null));

  return (
    <section aria-label="Outcomes">
      {freshness ? <FreshnessNote freshness={freshness} /> : null}
      <div className="mb-3.5 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
        Outcomes
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-4">
        <OutcomeCard title="Call outcomes" noun="calls" dark segments={breakdown.calls} />
        <OutcomeCard title="Call dispositions" noun="dispositions" segments={breakdown.dispositions} />
        <OutcomeCard title="Booking outcomes" noun="bookings" segments={breakdown.bookings} />
      </div>

      {/* Extended metrics render only when the backend sends them, so an older
          cached payload still shows the donuts. */}
      {trend && trend.length > 0 ? (
        <Card className="mt-4 px-6 py-[22px]">
          <div className="mb-[18px] flex items-baseline justify-between">
            <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
              Daily trend
            </div>
            <span className="font-mono text-xs text-muted">{rangeLabel}</span>
          </div>
          <TrendLines data={trend} />
        </Card>
      ) : null}

      {bestTimes ? (
        <Card className="mt-4 px-6 py-[22px]">
          <div className="mb-[18px] flex items-baseline justify-between">
            <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
              Best times to call
            </div>
            <span className="font-mono text-xs text-muted">
              {rangeLabel} · {data.period.tz}
            </span>
          </div>
          {hasBestTimesData ? (
            <BestTimesHeatmap bestTimes={bestTimes} bestTimesCalls={data.best_times_calls} />
          ) : (
            <div className="rounded-[10px] bg-warm px-4 py-6 text-center text-[13px] text-muted">
              Not enough answered calls in this window to map pickup patterns yet.
            </div>
          )}
        </Card>
      ) : null}
    </section>
  );
}

function StatusCard({
  title,
  body,
  retry = false,
}: {
  title: string;
  body: string;
  retry?: boolean;
}) {
  return (
    <Card className="px-6 py-5">
      <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
        Outcomes
      </div>
      <div className="text-[15px] font-semibold">{title}</div>
      <p className="mt-1 max-w-[520px] text-[13px] leading-relaxed text-muted">{body}</p>
      {retry ? (
        <form className="mt-4">
          <button
            type="submit"
            className="cursor-pointer rounded-[10px] bg-ink px-4 py-2 text-sm font-medium text-white transition hover:bg-[#0f1d20]"
          >
            Retry
          </button>
        </form>
      ) : null}
    </Card>
  );
}

function OutcomeCard({
  title,
  noun,
  segments,
  dark = false,
}: {
  title: string;
  noun: string;
  segments: OutcomeSegment[];
  dark?: boolean;
}) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const labelColor = dark ? "text-violet-light" : "text-muted";
  const rowText = dark ? "text-[#D8DEDE]" : "text-ink";
  const valText = dark ? "text-white" : "text-ink";
  const pctText = dark ? "text-[#8FA1A3]" : "text-muted";

  const body = (
    <>
      <div className={`mb-[18px] font-mono text-[11px] uppercase tracking-[0.12em] ${labelColor}`}>
        {title}
      </div>
      <div className="relative mx-auto mb-[18px] h-[170px] w-[170px]">
        <Donut segments={segments} dark={dark} />
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className={`font-mono text-[26px] font-medium ${dark ? "text-white" : "text-ink"}`}
          >
            {num(total)}
          </span>
          <span className={`text-[11px] ${pctText}`}>{noun}</span>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        {segments.map((segment) => (
          <div key={segment.label} className="flex items-center gap-[9px]">
            <span
              className="h-[9px] w-[9px] flex-none rounded-[3px]"
              style={{ background: segment.color }}
            />
            <span className={`flex-1 text-[13px] ${rowText}`}>{segment.label}</span>
            <span className={`font-mono text-xs ${valText}`}>{num(segment.value)}</span>
            <span className={`w-9 text-right font-mono text-[11px] ${pctText}`}>
              {total ? Math.round((segment.value / total) * 100) : 0}%
            </span>
          </div>
        ))}
      </div>
    </>
  );

  if (dark) {
    return (
      <div className="relative overflow-hidden rounded-[16px] bg-ink px-6 py-[22px] shadow-ink">
        <div className="absolute -right-16 -top-32 h-[220px] w-[220px] rounded-full bg-[radial-gradient(circle,rgba(109,74,255,0.42),transparent_64%)]" />
        <div className="relative">{body}</div>
      </div>
    );
  }
  return <Card className="px-6 py-[22px]">{body}</Card>;
}
