/**
 * What Bangla Anniversary Dates shows, from its facts: the first year's plates, the status
 * sentence, the dates one to four years later with where they land, and the links on. Kit
 * builders only; no library call.
 */
import { RULE_LABELS } from "~/data/bangla-calendar";
import { toolLinks, type SafeHtml } from "~/widgets/builders";
import { banglaPlates, isoPlates } from "~/widgets/families/bangla/rule-plates";
import { SIGNAL_TEXT } from "~/widgets/families/holiday/signal-plates";
import type {
  AnniversaryState,
  LaterRow,
  YearsFacts,
} from "./bangla-anniversary-dates";
import { banglaDateText, isoLine, RULES } from "./bangla-reader";
import { NO_DATE } from "./calendrical-text";
import { encodeWidgetPermalink } from "./widget-permalink";

type Frame = Parameters<typeof isoPlates.frame>[0];

/** An ISO date over its weekday, or the muted "no date", which is a correct answer. */
const dated = (iso: string, weekday: string) =>
  iso === ""
    ? { top: NO_DATE, bottom: NO_DATE, state: "muted" as const }
    : { top: iso, bottom: weekday, state: "live" as const };

const EMPTY: Omit<Frame, "plates"> = { line: "", lineSamples: [] };

/** The frame for no reading: a dash before the library has read, NO SIGNAL for refused text. */
const unread = (loaded: boolean): Frame =>
  loaded
    ? isoPlates.uniform(SIGNAL_TEXT, "signal")
    : isoPlates.uniform("–", "muted");

/** The first year's plates. `loaded` says the library has been asked. */
export function platesOf(facts: YearsFacts | null, loaded: boolean): Frame {
  if (facts === null) return unread(loaded);
  const isos = facts.isos.map((list) => list[0]!);
  return {
    ...(new Set(isos).size > 1 ? { differs: "both" as const } : {}),
    plates: isos.map((iso, i) => dated(iso, facts.weekdays[i]![0]!)),
    line: isoLine(isos),
  };
}

/** The dates one to four years later, each from its own rule's date. */
export function laterPlatesOf(
  rows: readonly LaterRow[] | null,
  loaded: boolean,
): Frame {
  if (rows === null) return { ...unread(loaded), ...EMPTY };
  return {
    ...EMPTY,
    ...(new Set(rows.map((row) => row.end)).size > 1
      ? { differs: "both" as const }
      : {}),
    plates: rows.map((row) => dated(row.end, row.weekday)),
  };
}

/** What the pairs under the later plates are. */
const LANDING_LINE =
  "The Bangla date it lands on, and the duration from the first year's date.";

/** The Bangla date each later date lands on, pinned over the duration. */
export function landingOf(
  rows: readonly LaterRow[] | null,
  loaded: boolean,
): Parameters<typeof banglaPlates.frame>[0] {
  const line = { line: LANDING_LINE, lineSamples: [LANDING_LINE] };
  if (rows === null) return { ...unread(loaded), ...line };
  return {
    ...line,
    plates: rows.map((row) =>
      row.landing === null
        ? { top: NO_DATE, bottom: NO_DATE, state: "muted" as const }
        : {
            top: banglaDateText(row.landing),
            bottom: row.duration,
            state: "live" as const,
          },
    ),
  };
}

const perRule = (isos: readonly string[]): string =>
  RULES.map((rule, i) => `${RULE_LABELS[rule]} ${isos[i] || NO_DATE}`).join(
    ", ",
  );

/** The status sentence: the first year's dates and the later ones, rule by rule. */
export function summaryOf(
  state: AnniversaryState,
  facts: YearsFacts | null,
  rows: readonly LaterRow[] | null,
): string {
  if (facts === null || rows === null) {
    return "No signal. The year or the day is not a whole number.";
  }
  const first = banglaDateText({
    year: facts.years[0]!,
    monthCode: state.monthCode,
    day: Number(state.day),
  });
  const years = state.later === 1 ? "1 year" : `${state.later} years`;
  return `${first}: ${perRule(facts.isos.map((list) => list[0]!))}. ${years} later: ${perRule(rows.map((row) => row.end))}.`;
}

/** The first of the eight years' dates that all three rules give. */
function sharedDate(facts: YearsFacts | null): string | undefined {
  const [first, ...rest] = facts?.isos ?? [];
  return first?.find(
    (iso, at) => iso !== "" && rest.every((list) => list[at] === iso),
  );
}

export function linksOf(
  state: AnniversaryState,
  facts: YearsFacts | null,
): SafeHtml {
  const date = sharedDate(facts);
  return toolLinks({
    label: "Open this day in another tool",
    links: [
      {
        text: "This day under all three rules",
        href:
          date === undefined
            ? undefined
            : encodeWidgetPermalink("bangla-rule-split", { date }),
      },
      {
        text: "Check a printed date",
        href: encodeWidgetPermalink("printed-bangla-date-check", {
          year: state.year,
          monthCode: state.monthCode,
          day: state.day,
        }),
      },
      {
        text: "A lunar day in other years",
        href: encodeWidgetPermalink("lunar-anniversary-dates", {}),
      },
    ],
  });
}
