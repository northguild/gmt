/**
 * The strip of years Lunar Calendars Compared draws over its slider: one bare lane, a mark for
 * each run of years the calendars differ and one for the shown year. `lunar-calendars-compared-
 * view.ts` holds the rest of the page's markup.
 */
import { html, type SafeHtml } from "~/widgets/builders";
import { chartKey } from "~/widgets/builders/chart-key";
import { axis, lane, mark } from "~/widgets/builders/timeline";
import {
  at,
  yearAxis,
  type LaneMark,
} from "~/widgets/families/calendrical/lanes-pager";
import { strongest, type StripKind } from "./lunar-calendars-compared";
import { KIND_WORDS } from "./lunar-calendars-compared-lead";
import type { ComparedView } from "./lunar-calendars-compared-view";
import { sampleRuns } from "./sample-runs";

/** Years between two ticks on the strip's axis. */
const TICK_EVERY = 25;

/** The strip's pattern for what differs; a year that agrees has no mark. */
const STRIP_PATTERN = {
  newYear: "solid",
  leap: "cross",
  month: "hatch",
} as const satisfies Record<Exclude<StripKind, "none">, LaneMark["pattern"]>;

/** The key under the strip: the pattern of each kind of difference, in words. */
export const stripKey = (): SafeHtml =>
  chartKey(
    (["newYear", "leap", "month"] as const).map((kind) => ({
      series: 1,
      pattern: STRIP_PATTERN[kind],
      words: KIND_WORDS[kind],
    })),
  );

/** The strip: one bare lane over the slider's years and its axis. Marks only once years are read. */
export function stripOf(view: ComparedView): SafeHtml {
  const { range, known } = view;
  const span = range.max - range.min;
  const marks: LaneMark[] = [];
  if (known !== null) {
    const years: { at: number; key: StripKind; text: string }[] = [];
    for (let y = range.min; y <= range.max; y += 1) {
      const kinds = known.kinds.get(y);
      const kind = kinds === undefined ? "none" : strongest(kinds);
      years.push({ at: y, key: kind, text: kind });
    }
    for (const run of sampleRuns(years)) {
      if (run.key === "none") continue;
      const kind = run.key as Exclude<StripKind, "none">;
      marks.push({
        label: `${run.from === run.to ? run.from : `${run.from} to ${run.to}`}: ${KIND_WORDS[kind]}`,
        at: (run.from - range.min - 0.5) / span,
        span: (run.to - run.from + 1) / span,
        series: 1,
        pattern: STRIP_PATTERN[kind],
      });
    }
  }
  if (view.year !== null && view.year >= range.min && view.year <= range.max) {
    marks.push({
      label: `Shown year, ${view.year}`,
      at: at(range, view.year),
      emphasis: true,
    });
  }
  return html`${lane(
    { label: "Years the calendars differ", bare: true },
    marks.map(mark),
  )}${axis(yearAxis(range, TICK_EVERY), { bare: true })}`;
}
