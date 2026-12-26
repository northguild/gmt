/**
 * Pure facts for the Calendrical Arithmetic Bench.
 *
 * The reader sets a start date, an operation, the amounts, `overflow` and the unit the answer is
 * measured back in. The same sum runs in ISO (the plain `addDate` or `subtractDate`) and in each
 * calendar of the registry (the adapter's `add` or `subtract`). Every string is a library result
 * (`calendrical-lib.ts` returns `{ call, result }`); this module holds the state, the arguments a
 * link or the chat can seed, and `benchFacts`, which the mount and the WebMCP tool both call.
 *
 * No DOM. The module holds no month length, no leap rule and no Duration limit: the amounts are
 * passed as typed and the library judges them. `""` from one row is a correct answer, "no date";
 * NO SIGNAL is only for a start or amounts the library refused everywhere.
 */
import {
  BENCH_OPS,
  BENCH_OVERFLOWS,
  BENCH_UNITS,
  type BenchOp,
  type BenchOverflow,
  type BenchUnit,
} from "./calendrical-bench-options";
import {
  CALENDRICAL_CALENDARS,
  unhandledKind,
  type CalendricalId,
} from "./calendrical-calendars";
import type { CalendricalCall, CalendricalLib } from "./calendrical-lib";
import { noteYearIn } from "./calendrical-published";
import { LONG_OPTIONS, isoText } from "./calendrical-text";
import {
  BENCH_PRESETS,
  type BenchPreset,
} from "~/data/calendrical-bench-presets";
import { localeList } from "./curated-timezones";
import { literal } from "./literal";

export { BENCH_PRESETS } from "~/data/calendrical-bench-presets";
export type { BenchOp, BenchOverflow, BenchUnit };

export const CUSTOM_PRESET_ID = "custom";

/** The locale the start date is checked in; only whether it answers matters. */
const REFERENCE_LOCALE = "en";

// ---------------------------------------------------------------------------
// State and arguments
// ---------------------------------------------------------------------------

export interface BenchInput {
  /** The text typed: anything is passed to the library, which judges it. */
  start: string;
  op: BenchOp;
  /** The amounts as typed; `""` leaves a unit out of the call. */
  years: string;
  months: string;
  weeks: string;
  days: string;
  overflow: BenchOverflow;
  /** The unit each result is measured back in. */
  unit: BenchUnit;
  /** The locale "Reads as" is written in. */
  locale: string;
}

export interface CalendricalBenchArgs {
  /** A preset id, from a permalink. */
  preset?: string;
  start?: string;
  op?: string;
  years?: string;
  months?: string;
  weeks?: string;
  days?: string;
  overflow?: string;
  unit?: string;
  locale?: string;
}

export function presetState(preset: BenchPreset): BenchInput {
  const { start, op, years, months, weeks, days, overflow, unit, locale } =
    preset;
  return { start, op, years, months, weeks, days, overflow, unit, locale };
}

const FIRST_PRESET = BENCH_PRESETS[0]!;

/** Whether the args seed anything. */
export function isSeeded(args: CalendricalBenchArgs): boolean {
  return Object.values(args).some((v) => v !== undefined);
}

const oneOf = <T extends string>(
  list: readonly T[],
  value: string | undefined,
  fallback: T,
): T => list.find((item) => item === value) ?? fallback;

/**
 * Seed arguments as controls. Text is kept as typed, so a link can carry a cleared field or a
 * date the library refuses; a choice that is not on its list keeps the preset's.
 */
export function readArgs(args: CalendricalBenchArgs): BenchInput {
  const named = BENCH_PRESETS.find((p) => p.id === args.preset);
  const state = presetState(named ?? FIRST_PRESET);
  for (const key of ["start", "years", "months", "weeks", "days"] as const) {
    if (args[key] !== undefined) state[key] = args[key];
  }
  state.op = oneOf(BENCH_OPS, args.op, state.op);
  state.overflow = oneOf(BENCH_OVERFLOWS, args.overflow, state.overflow);
  state.unit = oneOf(BENCH_UNITS, args.unit, state.unit);
  if (args.locale !== undefined && args.locale !== "")
    state.locale = args.locale;
  return state;
}

/** The preset the controls match, or `custom`. */
export function matchPreset(state: BenchInput): string {
  const hit = BENCH_PRESETS.find((p) => {
    const want = presetState(p);
    return (Object.keys(want) as (keyof BenchInput)[]).every(
      (key) => want[key] === state[key],
    );
  });
  return hit ? hit.id : CUSTOM_PRESET_ID;
}

/** The permalink payload: `{ preset }` alone while the state matches one, else every value. */
export function permalinkOf(state: BenchInput): Record<string, unknown> {
  const preset = matchPreset(state);
  if (preset !== CUSTOM_PRESET_ID) return { preset };
  return { ...state };
}

/** The locale options: the presets' regionless locales, then the converter list, then the state's. */
export function localeOptions(current: string): string[] {
  return localeList(
    current,
    BENCH_PRESETS.map((p) => p.locale),
  );
}

// ---------------------------------------------------------------------------
// The sum
// ---------------------------------------------------------------------------

/** The amounts as the library gets them: a blank box is left out, anything else as typed. */
export function unitsOf(input: BenchInput): Partial<Record<BenchUnit, number>> {
  const units: Partial<Record<BenchUnit, number>> = {};
  for (const unit of BENCH_UNITS) {
    const typed = input[unit].trim();
    if (typed !== "") units[unit] = Number(typed);
  }
  return units;
}

/** The amounts as a label reads them, such as `+1 y 2 m`; the sign is the operation's. */
export function unitsText(input: BenchInput): string {
  const parts = BENCH_UNITS.flatMap((unit) =>
    input[unit].trim() === "" ? [] : [`${input[unit].trim()} ${unit[0]}`],
  );
  return `${input.op === "add" ? "+" : "−"}${parts.join(" ")}`;
}

// ---------------------------------------------------------------------------
// The facts
// ---------------------------------------------------------------------------

type BenchRowId = "iso" | CalendricalId;

interface BenchRowBase {
  row: BenchRowId;
  /** The sum's result as an ISO date; `""` reads "no date". */
  result: CalendricalCall;
  /** The difference from the start to the result, in that calendar; `null` when no date. */
  back: CalendricalCall | null;
  /** The result string against the ISO row's: strings only, never a date comparison. */
  vsIso: "same" | "differs" | "no date";
  /**
   * The year of the start or the result that the published note reads (`noteYearIn`), for a
   * calendar with a published limit; `null` for one with none, or when either date has no year.
   */
  yearForNote: number | null;
}

/**
 * A row reads its result as a library text (the ISO row, and a calendar with a format function;
 * `null` when there is no date), or has no text to read it as.
 */
export type BenchRow = BenchRowBase &
  (
    | { kind: "text"; readAs: CalendricalCall | null }
    | { kind: "no-locale-text" }
  );

export type BenchFacts =
  /** The start is not a date the library reads: NO SIGNAL. */
  | { kind: "start-refused"; calls: readonly CalendricalCall[] }
  /** Constrain gave no date anywhere, ISO included: the library refused the amounts. */
  | { kind: "units-refused"; calls: readonly CalendricalCall[] }
  | {
      kind: "done";
      rows: readonly BenchRow[];
      calls: readonly CalendricalCall[];
    };

/** The most lines a printed list can have: the start check, then three calls per row. */
export const MAX_CALL_LINES = 1 + 3 * (1 + CALENDRICAL_CALENDARS.length);

const vsIsoOf = (result: string, iso: string): BenchRow["vsIso"] =>
  result === "" ? "no date" : result === iso ? "same" : "differs";

/**
 * The same sum in ISO and in every calendar of the registry. `start-refused` when the plain
 * `formatDate` refuses the start; `units-refused` only when `constrain` returned `""` in every
 * row, which says the amounts were refused and never guesses why.
 */
export function benchFacts(lib: CalendricalLib, input: BenchInput): BenchFacts {
  const start = isoText(lib, input.start, REFERENCE_LOCALE);
  if (start.result === "") return { kind: "start-refused", calls: [start] };

  const units = unitsOf(input);
  const options = { overflow: input.overflow };
  const plain = input.op === "add" ? lib.plain.addDate : lib.plain.subtractDate;
  const plainName = input.op === "add" ? "addDate" : "subtractDate";
  const isoResult: CalendricalCall = {
    call: `${plainName}(${literal(input.start)}, ${literal(units)}, ${literal(options)})`,
    result: plain(input.start, units, options),
  };

  const rows: BenchRow[] = [
    {
      row: "iso",
      kind: "text",
      result: isoResult,
      readAs:
        isoResult.result === ""
          ? null
          : isoText(lib, isoResult.result, input.locale),
      back:
        isoResult.result === ""
          ? null
          : {
              call: `diffDateAsDuration(${literal(input.start)}, ${literal(isoResult.result)}, ${literal(input.unit)})`,
              result: lib.plain.diffDateAsDuration(
                input.start,
                isoResult.result,
                input.unit,
              ),
            },
      vsIso: isoResult.result === "" ? "no date" : "same",
      yearForNote: null,
    },
    ...CALENDRICAL_CALENDARS.map(({ id, published }): BenchRow => {
      const adapter = lib.adapters[id];
      const result = adapter[input.op](input.start, units, input.overflow);
      const has = result.result !== "";
      const base: BenchRowBase = {
        row: id,
        result,
        back: has ? adapter.diff(input.start, result.result, input.unit) : null,
        vsIso: vsIsoOf(result.result, isoResult.result),
        yearForNote:
          published === null || !has
            ? null
            : noteYearIn(adapter, [input.start, result.result], published),
      };
      switch (adapter.kind) {
        case "gregoryMonth":
          return {
            ...base,
            kind: "text",
            readAs: has
              ? adapter.format(result.result, input.locale, LONG_OPTIONS)
              : null,
          };
        case "fixedMonth":
        case "solarMonth":
        case "lunisolarMonth":
        case "lunisolarFortnight":
        case "buddhistFortnight":
        case "lunisolarPrintedDay":
          return { ...base, kind: "no-locale-text" };
        default:
          return unhandledKind(adapter);
      }
    }),
  ];

  const calls = [
    start,
    ...rows.flatMap((r) => [
      r.result,
      r.kind === "text" ? r.readAs : null,
      r.back,
    ]),
  ].filter((c): c is CalendricalCall => c !== null);

  if (
    input.overflow === "constrain" &&
    rows.every((r) => r.result.result === "")
  ) {
    return { kind: "units-refused", calls };
  }
  return { kind: "done", rows, calls };
}

/** How many calendars of the registry give a result that differs from ISO. */
export function differingRows(rows: readonly BenchRow[]): number {
  return rows.filter((r) => r.row !== "iso" && r.vsIso === "differs").length;
}

// ---------------------------------------------------------------------------
// The verdict
// ---------------------------------------------------------------------------

interface BenchVerdict {
  tone: "neutral" | "good" | "sentinel";
  title: string;
  detail: string;
}

const NO_SIGNAL_TITLE = "⟨ NO SIGNAL ⟩";

const noDateCount = (count: number): string =>
  `${count} ${count === 1 ? "gives" : "give"} no date`;

/** The one-line answer: how many calendars differ from ISO, or why the library gave nothing. */
export function verdictText(facts: BenchFacts | null): BenchVerdict {
  if (facts === null) {
    return {
      tone: "neutral",
      title: "Reading",
      detail: "Waiting for the library.",
    };
  }
  if (facts.kind === "start-refused") {
    return {
      tone: "sentinel",
      title: NO_SIGNAL_TITLE,
      detail: "The library did not accept this start date.",
    };
  }
  if (facts.kind === "units-refused") {
    return {
      tone: "sentinel",
      title: NO_SIGNAL_TITLE,
      detail:
        "The library gave no date for these units, in ISO or in any calendar.",
    };
  }
  const calendars = facts.rows.filter((r) => r.row !== "iso");
  const differs = differingRows(facts.rows);
  const none = calendars.filter((r) => r.vsIso === "no date").length;
  const iso = facts.rows[0]!;
  const lead =
    differs === 0 && none === 0
      ? "Every calendar gives the ISO date"
      : `${differs} of ${calendars.length} calendars differ from ISO`;
  const tail = [
    iso.result.result === "" ? "ISO has no date for this sum" : "",
    none > 0 ? noDateCount(none) : "",
  ].filter((t) => t !== "");
  return {
    tone: differs === 0 && none === 0 ? "good" : "neutral",
    title: lead,
    detail:
      tail.length > 0
        ? `${tail.join("; ")}.`
        : "Compared as the ISO date each one returns.",
  };
}

/** Every verdict the slot can show, so the slot holds the largest. */
export function verdictSamples(): BenchVerdict[] {
  const count = CALENDRICAL_CALENDARS.length;
  return [
    {
      tone: "good",
      title: "Every calendar gives the ISO date",
      detail: "Compared as the ISO date each one returns.",
    },
    {
      tone: "neutral",
      title: `${count} of ${count} calendars differ from ISO`,
      detail: `ISO has no date for this sum; ${noDateCount(count)}.`,
    },
    {
      tone: "sentinel",
      title: NO_SIGNAL_TITLE,
      detail:
        "The library gave no date for these units, in ISO or in any calendar.",
    },
  ];
}
