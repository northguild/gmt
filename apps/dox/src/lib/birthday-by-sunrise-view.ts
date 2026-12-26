/**
 * What Birthday by Sunrise says beside its figure and lanes: the plates of the birth and of the
 * first birthday shown, the lanes of eight birthdays, the sentence on projected dates and the
 * status sentence. Kit builders only.
 */
import {
  CALENDAR_NAMES,
  MONTH_CHOICES,
  WIDEST_PROJECTION_LINE,
} from "~/data/zoroastrian-calendar";
import { type ChartKeyItem, type SafeHtml } from "~/widgets/builders";
import { hold } from "~/widgets/builders/hold";
import type { LanesPagerContent } from "~/widgets/families/calendrical/lanes-pager";
import { variantPlates } from "~/widgets/families/calendrical/variant-plates";
import { yearDateLanes } from "~/widgets/families/calendrical/year-date-lanes";
import { SIGNAL_TEXT } from "~/widgets/families/holiday/signal-plates";
import { zoroastrianPlates } from "~/widgets/families/zoroastrian/variant-plates";
import {
  AFTER_LINE,
  BEFORE_LINE,
  EMPTY_DATE_LINE,
  EMPTY_FIRST_LINE,
  FIFTH_LINE,
  NO_DAY_LINE,
  NO_FASLI_LINE,
  ordinal,
  REFUSED_FIRST_LINE,
  SAME_LINE,
  SHOWN_LINE,
  type BirthdayFacts,
} from "./birthday-by-sunrise";
import { NO_DATE } from "./calendrical-text";
import { WIDEST_DATE } from "./widest-date";
import { lines, VARIANTS, zoroastrianDateText } from "./zoroastrian-reader";

export const KEY_ITEMS: readonly ChartKeyItem[] = [
  {
    series: 1,
    words: "Birthdays with one ISO month and day, in two colours by turns",
  },
  { series: 1, ringed: true, words: "The first birthday shown" },
  { series: 1, pattern: "dotted", words: "No date that year" },
];

/** The longest birthday number and duration a slot holds. */
const WIDEST_COUNT = 272_000;
const WIDEST_DURATION = "P-272634Y12M29D";

type Frame = Parameters<typeof zoroastrianPlates.frame>[0];

const differ = (texts: readonly string[]): Pick<Frame, "differs"> =>
  new Set(texts).size > 1 ? { differs: "top" } : {};

const BIRTH_LINES = [
  BEFORE_LINE(WIDEST_DATE),
  AFTER_LINE(WIDEST_DATE),
  NO_DAY_LINE,
  EMPTY_DATE_LINE,
  ...lines("Zoroastrian date"),
];

const monthText = (code: string): string =>
  MONTH_CHOICES.find((month) => month.code === code)!.text;

/** The birth under each calendar; `null` before the library has read anything. */
export function birthPlatesOf(facts: BirthdayFacts | null): Frame {
  const frame = zoroastrianPlates.unanswered(facts, SIGNAL_TEXT) ?? {
    plates: facts!.rows.map(({ birth }) =>
      birth === null
        ? { top: NO_DATE, bottom: NO_DATE, state: "muted" as const }
        : {
            top: zoroastrianDateText(birth),
            bottom: monthText(birth.monthCode),
            state: "live" as const,
          },
    ),
    ...differ(
      facts!.rows.map(({ birth }) =>
        birth === null ? "" : zoroastrianDateText(birth),
      ),
    ),
    line: facts!.line,
  };
  return { ...frame, lineSamples: BIRTH_LINES };
}

const SHOWN = SHOWN_LINE(WIDEST_COUNT);
const BIRTHDAY_LINES = [
  `${SHOWN} ${SAME_LINE} ${NO_FASLI_LINE}`,
  `${SHOWN} ${SAME_LINE} ${FIFTH_LINE}`,
  EMPTY_FIRST_LINE,
  REFUSED_FIRST_LINE,
  EMPTY_DATE_LINE,
];

/** The first birthday shown: its ISO date, and the time to it from the birth. */
export const birthdayPlates = variantPlates({
  labels: VARIANTS.map((variant) => CALENDAR_NAMES[variant]),
  topGhosts: [WIDEST_DATE, NO_DATE, SIGNAL_TEXT],
  bottomGhosts: [WIDEST_DURATION, NO_DATE, SIGNAL_TEXT],
  lineSamples: BIRTHDAY_LINES,
});

export function birthdayPlatesOf(facts: BirthdayFacts | null): Frame {
  const frame =
    birthdayPlates.unanswered(facts, SIGNAL_TEXT) ?? numbered(facts!);
  return { ...frame, lineSamples: BIRTHDAY_LINES };
}

function numbered(facts: BirthdayFacts): Frame {
  const line = facts.birthdayLine;
  if (facts.firstKind === "empty") {
    return birthdayPlates.uniform("–", "muted", line);
  }
  if (facts.firstKind === "refused") {
    return birthdayPlates.uniform(SIGNAL_TEXT, "signal", line);
  }
  return {
    plates: facts.rows.map((row) => {
      const iso = row.isos[0] ?? "";
      return iso === ""
        ? { top: NO_DATE, bottom: NO_DATE, state: "muted" as const }
        : { top: iso, bottom: row.duration, state: "live" as const };
    }),
    ...differ(facts.rows.map((row) => row.isos[0] ?? "")),
    line,
  };
}

/** The lanes and pages of eight birthdays; empty lanes and held tables without them. */
export function lanesContent(facts: BirthdayFacts | null): LanesPagerContent {
  const rows = facts?.counts.length ? facts.rows : [];
  return yearDateLanes({
    rows: VARIANTS.map((variant) => ({
      row: `calendar-${variant}`,
      label: CALENDAR_NAMES[variant],
    })),
    years: rows.length === 0 ? [] : facts!.counts.map(ordinal),
    isos: rows.map((row) => row.isos),
    weekdays: rows.map((row) => row.weekdays),
    words: {
      caption: (label) => `Birthdays by ISO date, ${label}`,
      yearHeader: "No.",
      yearSamples: [ordinal(WIDEST_COUNT)],
      first: "The first birthday shown",
    },
  });
}

/** The held sentence on projected dates. */
export const projectionSlot = (text: string): SafeHtml =>
  hold(text, [WIDEST_PROJECTION_LINE]);

/** The status sentence: the day the birth is in, its date and the first birthday shown. */
export function summaryOf(facts: BirthdayFacts): string {
  if (facts.kind === "empty") return facts.line;
  if (facts.kind === "refused") {
    return "No signal. The library cannot read this date.";
  }
  const answers = facts.rows.map((row) => {
    const name = CALENDAR_NAMES[row.variant];
    if (row.birth === null) return `${name}: ${NO_DATE}.`;
    const born = `born ${zoroastrianDateText(row.birth)}`;
    if (facts.firstKind !== "read") return `${name}: ${born}.`;
    return `${name}: ${born}, birthday ${row.isos[0] || NO_DATE}.`;
  });
  return `${facts.line} ${answers.join(" ")} ${facts.birthdayLine}`;
}
