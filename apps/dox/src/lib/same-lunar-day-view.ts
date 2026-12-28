/**
 * What Same Lunar Day Every Month writes on screen, as markup: a lane for each monthly step with
 * a rail of the month's day numbers around the kept one, a page and plates for the chosen step,
 * the list of the thirteen dates and the dates to copy.
 *
 * Every date, code and day number is the library's, read by `same-lunar-day.ts`. A month with no
 * date is a correct answer, drawn hatched or dotted and written "no date"; amber is the text the
 * library refused. `null` facts are a widget that has not read yet: every part is laid out blank.
 */
import { calendarRangeSentence } from "./calendar-range";
import { html, toolLinks, type SafeHtml } from "~/widgets/builders";
import { chartKey } from "~/widgets/builders/chart-key";
import type {
  LaneMark,
  LaneSpec,
  PageSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import { type SignalPlate } from "~/widgets/families/holiday/signal-plates";
import {
  heldDate,
  verdictCell,
  yearTable,
} from "~/widgets/families/yearly/year-rows";
import {
  NO_CALENDAR_DATE,
  SIGNAL_TEXT,
  NO_DATE,
  refusedSentence,
} from "./calendrical-text";
import {
  dateOfStep,
  happenedText,
  STEP_COUNT,
  type SameDayFacts,
  type SameDayStart,
  type SameDayStep,
  type PrintedDayId,
} from "./same-lunar-day";
import { encodeWidgetPermalink } from "./widget-permalink";
import { almanacLeapLine } from "./lunar-reader";
import { WIDEST_LEAP_CODE } from "./widest-date";

const WIDEST_DATE = "+275760-09-13";
const WIDEST_CODE = "M12L";
const DATE_SAMPLES = [WIDEST_DATE, NO_CALENDAR_DATE, NO_DATE, SIGNAL_TEXT];

/** The day numbers a rail shows: the kept one and its neighbours, inside 1 to 30. */
const RAIL_SLOTS = 3;
const LAST_RAIL_START = 28;

export const rowOfStep = (step: number): string => `s${step}`;

const stepsOf = (facts: SameDayFacts | null): (SameDayStep | null)[] =>
  facts?.kind === "ready"
    ? [...facts.steps]
    : Array.from({ length: STEP_COUNT }, () => null);

const startOf = (facts: SameDayFacts | null): SameDayStart | null =>
  facts?.kind === "ready" ? facts.start : null;

const placeOfOther = (place: "first" | "second"): "first" | "second" =>
  place === "first" ? "second" : "first";

const HAPPENED_SAMPLES = [
  "kept",
  "first of two",
  "second of two",
  "moved from day 30",
  NO_DATE,
  NO_CALENDAR_DATE,
];

/** The step in words, with the reason where it has no date or moved. */
function wordsOfStep(step: SameDayStep, day: number): string {
  switch (step.kind) {
    case "once":
      return `${step.code} prints day ${day} once: ${step.date}.`;
    case "twice":
      return `${step.code} prints day ${day} twice. The library gives the ${step.place}, ${step.date}; the ${placeOfOther(step.place)} is ${step.other}.`;
    case "moved":
      return `${step.code} has no day ${day}. Constrain moved the date to day ${step.number}: ${step.date}.`;
    case "none":
      return step.why === "skipped"
        ? `${step.code} has no day ${day}, and reject gives no date.`
        : `No date: this month, ${step.code}, prints day ${day} once, and the start is the second of two.`;
    case "outside":
      return `${NO_CALENDAR_DATE}.`;
  }
}

/** The step in words, and both names of its month where that is a leap one. */
const sentenceOfStep = (step: SameDayStep, day: number): string =>
  step.kind === "outside"
    ? wordsOfStep(step, day)
    : `${wordsOfStep(step, day)}${almanacLeapLine(step.code)}`;

const SENTENCE_SAMPLES = [
  `${WIDEST_CODE} prints day 30 twice. The library gives the second, ${WIDEST_DATE}; the first is ${WIDEST_DATE}.${almanacLeapLine(WIDEST_LEAP_CODE)}`,
  `${WIDEST_CODE} has no day 30. Constrain moved the date to day 29: ${WIDEST_DATE}.`,
  `No date: this month, ${WIDEST_CODE}, prints day 30 once, and the start is the second of two.`,
];

// ---------------------------------------------------------------------------
// The lanes
// ---------------------------------------------------------------------------

function laneOf(
  step: SameDayStep | null,
  index: number,
  start: SameDayStart | null,
): LaneSpec {
  const code = step !== null && "code" in step ? step.code : `+${index}`;
  const lane = { row: rowOfStep(index), label: code };
  if (step === null || start === null) {
    return { ...lane, marks: [], values: [] };
  }
  if (step.kind === "outside") {
    return {
      ...lane,
      marks: [
        {
          label: NO_CALENDAR_DATE,
          at: 0,
          span: 1,
          series: 1,
          empty: true,
        },
      ],
      values: [],
    };
  }
  const { day } = start;
  const low = Math.max(1, Math.min(LAST_RAIL_START, day - 1));
  const slot = (number: number): number =>
    Math.max(0, Math.min(RAIL_SLOTS - 1, number - low));
  const span = 1 / RAIL_SLOTS;
  const box = (number: number, part = 0, parts = 1) => ({
    at: (slot(number) + part / parts) * span,
    span: span / parts,
  });
  const centre = (number: number): number => (slot(number) + 0.5) * span;
  const kept = { text: String(day), at: centre(day) };
  const skipped: LaneMark = {
    label: `${code} day ${day} skipped`,
    ...box(day),
    series: 2,
    pattern: "hatch",
  };
  switch (step.kind) {
    case "once":
      return {
        ...lane,
        marks: [
          { label: `${code} day ${day}, ${step.date}`, ...box(day), series: 1 },
        ],
        values: [kept],
      };
    case "twice": {
      // The first of the two is drawn first; the one the library returned is solid.
      const marks = (["first", "second"] as const).map((place, i): LaneMark => {
        const given = place === step.place;
        return {
          label: `${code} day ${day}, ${place} of two, ${given ? step.date : step.other}`,
          ...box(day, i, 2),
          series: 1,
          pattern: given ? "solid" : "outline",
        };
      });
      return { ...lane, marks, values: [kept] };
    }
    case "moved":
      return {
        ...lane,
        marks: [
          skipped,
          {
            label: `moved to ${code} day ${step.number}, ${step.date}`,
            ...box(step.number),
            series: 3,
            pattern: "cross",
          },
        ],
        values: [
          {
            text: slot(step.number) < slot(day) ? "←" : "→",
            at: centre(day),
          },
          { text: String(step.number), at: centre(step.number) },
        ],
      };
    case "none":
      return {
        ...lane,
        marks: [
          step.why === "skipped"
            ? skipped
            : {
                label: `${code} day ${day} printed once`,
                ...box(day),
                series: 1,
                empty: true,
              },
        ],
        values: [{ text: NO_DATE, at: 0.5 }],
      };
  }
}

/** One lane for each step; blank lanes keep the panel's size before the library has read. */
export const stepLanes = (facts: SameDayFacts | null): LaneSpec[] =>
  stepsOf(facts).map((step, i) => laneOf(step, i, startOf(facts)));

/** The page of each step: the step in words. */
export function stepPages(facts: SameDayFacts | null): PageSpec[] {
  const start = startOf(facts);
  return stepsOf(facts).map((step, i) => {
    const text =
      step !== null && start !== null
        ? sentenceOfStep(step, start.day)
        : facts === null
          ? ""
          : facts.kind === "refused"
            ? SIGNAL_TEXT
            : `${NO_CALENDAR_DATE}.`;
    return {
      row: rowOfStep(i),
      label: `+${i}`,
      body: html`<p>${reservedText({
        text,
        state:
          text === "" ? "off" : facts?.kind === "refused" ? "signal" : "live",
        samples: SENTENCE_SAMPLES,
      })}</p>`,
    };
  });
}

export const stepKey = (): SafeHtml =>
  chartKey([
    { series: 1, words: "Kept date" },
    { series: 1, pattern: "outline", words: "The other of two" },
    { series: 2, pattern: "hatch", words: "Number skipped" },
    { series: 3, pattern: "cross", words: "Moved to" },
    { series: 1, pattern: "dotted", words: "No second of two" },
  ]);

// ---------------------------------------------------------------------------
// The chosen step's plates and the status sentence
// ---------------------------------------------------------------------------

/** What a plate or cell says: `null` is NO SIGNAL, `""` is not read yet. */
function answer(
  facts: SameDayFacts | null,
  index: number,
  read: (step: SameDayStep, start: SameDayStart) => string,
): string | null {
  if (facts === null) return "";
  if (facts.kind === "refused") return null;
  if (facts.kind === "out-of-range") return NO_CALENDAR_DATE;
  return read(facts.steps[index]!, facts.start);
}

const numberText = (step: SameDayStep, start: SameDayStart): string => {
  if (step.kind === "outside") return NO_CALENDAR_DATE;
  if (step.kind === "none") return step.code;
  return `${step.code} day ${step.kind === "moved" ? step.number : start.day}`;
};

export function stepPlates(
  facts: SameDayFacts | null,
  index: number,
  calendar: PrintedDayId, // whose range is said beside a date it does not have
): SignalPlate[] {
  const outside =
    facts?.kind === "out-of-range" ||
    (facts?.kind === "ready" && facts.steps[index]!.kind === "outside");
  return [
    {
      caption: "Date",
      value: answer(facts, index, (step) =>
        step.kind === "outside"
          ? NO_CALENDAR_DATE
          : dateOfStep(step) || NO_DATE,
      ),
      line: `Step +${index}`,
      lineSamples: ["Step +12"],
      series: 1,
      samples: DATE_SAMPLES,
    },
    {
      caption: "Month and number",
      value: answer(facts, index, numberText),
      line: outside ? calendarRangeSentence(calendar) : "",
      lineSamples: [calendarRangeSentence(calendar)],
      series: 2,
      samples: [`${WIDEST_CODE} day 30`, NO_CALENDAR_DATE],
    },
    {
      caption: "What happened",
      value: answer(facts, index, (step, start) =>
        happenedText(step, start.day),
      ),
      line: "",
      series: 3,
      samples: HAPPENED_SAMPLES,
    },
  ];
}

/** The sentence a screen reader hears for the chosen step. */
export function statusOf(facts: SameDayFacts | null, index: number): string {
  if (facts === null) return "";
  if (facts.kind === "refused") {
    return refusedSentence("date");
  }
  if (facts.kind === "out-of-range") return `${NO_CALENDAR_DATE}.`;
  const { start, steps } = facts;
  const count = (kind: SameDayStep["kind"]) =>
    steps.filter((s) => s.kind === kind).length;
  return `Day ${start.day} from ${start.date}: ${count("moved")} moved, ${count("none")} with no date. Step +${index}: ${sentenceOfStep(steps[index]!, start.day)}`;
}

// ---------------------------------------------------------------------------
// The list
// ---------------------------------------------------------------------------

/** The thirteen rows of the list, in every state. */
export function stepTable(facts: SameDayFacts | null): SafeHtml {
  return yearTable({
    caption: "The thirteen monthly dates",
    rowHeader: "month",
    columns: [
      { key: "month", header: "Month", align: "start", numeric: false },
      { key: "date", header: "Date", align: "start", numeric: true },
      {
        key: "happened",
        header: "What happened",
        align: "start",
        numeric: false,
      },
    ],
    widths: ["25%", "40%", null],
    rows: stepsOf(facts).map((_, i) => {
      const date = answer(facts, i, (step) =>
        step.kind === "outside"
          ? NO_CALENDAR_DATE
          : dateOfStep(step) || NO_DATE,
      );
      const happened = answer(facts, i, (step, start) =>
        happenedText(step, start.day),
      );
      const step = facts?.kind === "ready" ? facts.steps[i]! : null;
      return {
        month: step !== null && "code" in step ? step.code : `+${i}`,
        date: heldDate(date, DATE_SAMPLES),
        happened: verdictCell(
          happened === "" ? null : happened,
          HAPPENED_SAMPLES,
          step?.kind === "moved",
        ),
      };
    }),
  });
}

/** The dates to copy: one ISO date on each line, none for a month with no date. */
export const datesText = (facts: SameDayFacts | null): string =>
  facts?.kind === "ready"
    ? facts.steps
        .map(dateOfStep)
        .filter((date) => date !== "")
        .join("\n")
    : "";

const LINK_TEXTS = [
  "Find the date a lunar birthday falls on in Lunar Birthday",
  "See the start month's skipped and repeated days in Skipped and Repeated Days",
  "Read the start date in Calendrical Converter",
] as const;

/** The other tools opened on the start date, `null` for each while no start is read. */
export function linkHrefs(
  facts: SameDayFacts | null,
  calendar: string,
): (string | null)[] {
  if (facts?.kind !== "ready") return LINK_TEXTS.map(() => null);
  const { date, year, code, day } = facts.start;
  return [
    encodeWidgetPermalink("lunar-birthday", { calendar, birth: date }),
    encodeWidgetPermalink("skipped-and-repeated-days", {
      calendar,
      year: String(year),
      month: code,
      day: String(day),
    }),
    encodeWidgetPermalink("calendrical-converter", { date }),
  ];
}

/** Links to the tools that read the same dates. The mount gives each its address. */
export function linksOf(): SafeHtml {
  return toolLinks({
    label: "Open another tool",
    links: LINK_TEXTS.map((text) => ({ text })),
  });
}
