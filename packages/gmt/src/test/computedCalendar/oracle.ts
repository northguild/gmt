import { isDeepStrictEqual } from "node:util";
import { describe, expect, it } from "vitest";
import {
  epochDayOf as isoEpochDayOf,
  isoDateString,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../../internal/epochDay";
import { monthCodeKey } from "../../internal/computedCalendar/monthCode";

/*
 * Test-only harness for the calendars Temporal has no id for (Julian and Revised Julian
 * first; later calendars reuse it). Nothing here ships and no shipped module imports it.
 */

/** Where one claim about a date pair comes from, precise enough to open. */
export interface OracleSource {
  /** Where the row is printed or how it was derived: "Meeus 1998, Example 7.b". */
  cite: string;
  /**
   * `published`: the source prints this date pair. `formula`: computed from a published formula by
   * code written for the test, never by GMT's own core.
   */
  kind: "published" | "formula";
  /** `false` when this source writes the same day differently (another year numbering, say). */
  agrees: boolean;
}

/** One ISO date and the calendar fields every source says it has. */
export interface OracleRow<Fields> {
  /** ISO 8601 plainDate, as `isValidDate` accepts it. */
  iso: string;
  /** The calendar's own read fields. */
  fields: Fields;
  /** One or more sources for the pair. */
  sources: readonly OracleSource[];
  /** Independent checks, such as Reingold and Dershowitz: numbers compared, code never copied. */
  checkedAgainst: readonly OracleSource[];
  /** Empty unless a source or check has `agrees: false`. */
  note: string;
}

/** The fields the continuity scan reads. A calendar with months and a year carries them. */
export interface ScanFields {
  year: number;
  monthCode: string;
  day: number;
}

/** What a calendar's internal core exposes to the harness. */
export interface CalendarOracleCore<Fields extends ScanFields> {
  /** The fields of an ISO date string. */
  toFields(iso: string): Fields;
  /** The ISO date string of a set of fields. */
  fromFields(fields: Fields): string;
  /** The fields of the day `epochDay` days from 1970-01-01; throws RangeError outside Temporal's range. */
  fieldsAt(epochDay: number): Fields;
  /** The epoch day of a set of fields. */
  epochDayOf(fields: Fields): number;
}

export interface CalendarOracleInput<
  Fields extends ScanFields,
> extends CalendarOracleCore<Fields> {
  rows: readonly OracleRow<Fields>[];
  /**
   * Whether at least one row must carry a `published` source.
   * @defaultValue true
   */
  requirePublishedRow?: boolean;
}

/** Consecutive days read from each anchor in the continuity scan. */
export const SCAN_STEP = 400;
/** Random anchors in the continuity scan. */
export const SCAN_RANDOM_ANCHORS = 5000;
/** Anchors per registered test, so each stays small. */
const ANCHORS_PER_TEST = 500;
const SCAN_SEED = 118;
/** TC39 `ISODateWithinLimits`. */
export const FIRST_ISO_DATE = "-271821-04-19";
export const LAST_ISO_DATE = "+275760-09-13";

/** mulberry32: a fixed-seed generator, so a failing anchor reproduces. */
function mulberry32(seed: number): () => number {
  let state = seed;

  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** The 5,000 epoch days the scan starts from besides the rows and range ends. */
export function randomAnchors(): number[] {
  const next = mulberry32(SCAN_SEED);
  const span = MAX_EPOCH_DAY - MIN_EPOCH_DAY + 1;

  return Array.from(
    { length: SCAN_RANDOM_ANCHORS },
    () => MIN_EPOCH_DAY + Math.floor(next() * span),
  );
}

/** The epoch day of a canonical ISO date string. */
export function epochDayOfIso(iso: string): number {
  const match = /^([+-]\d{6}|\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (match === null) throw new RangeError(`Not an ISO date: ${iso}`);

  return isoEpochDayOf(Number(match[1]), Number(match[2]), Number(match[3]));
}

/** `year-month-day` of a set of fields, the month from its code: `1582-10-04`. */
export function fieldsLabel(fields: ScanFields): string {
  const month = fields.monthCode.slice(1).padStart(2, "0");
  const year =
    fields.year < 0 || fields.year > 9999
      ? `${fields.year < 0 ? "-" : "+"}${String(Math.abs(fields.year)).padStart(6, "0")}`
      : String(fields.year).padStart(4, "0");

  return `${year}-${month}-${String(fields.day).padStart(2, "0")}`;
}

/** Forward and backward: what is wrong with this row, empty when nothing. */
export function rowConversionProblems<Fields extends ScanFields>(
  row: OracleRow<Fields>,
  core: CalendarOracleCore<Fields>,
): string[] {
  const problems: string[] = [];
  const forward = core.toFields(row.iso);
  if (!isDeepStrictEqual(forward, row.fields)) {
    problems.push(
      `forward ${row.iso}: got ${JSON.stringify(forward)}, row says ${JSON.stringify(row.fields)}`,
    );
  }
  const backward = core.fromFields(row.fields);
  if (backward !== row.iso) {
    problems.push(
      `backward ${JSON.stringify(row.fields)}: got ${backward}, row says ${row.iso}`,
    );
  }

  return problems;
}

/** Sources of one row: present, and a note exactly when one disagrees. */
export function rowSourceProblems<Fields>(row: OracleRow<Fields>): string[] {
  const problems: string[] = [];
  if (row.sources.length === 0) problems.push(`${row.iso}: no source`);
  const disagrees = [...row.sources, ...row.checkedAgainst].some(
    (source) => !source.agrees,
  );
  if (disagrees && row.note === "") {
    problems.push(`${row.iso}: a source disagrees but the note is empty`);
  }
  if (!disagrees && row.note !== "") {
    problems.push(`${row.iso}: every source agrees but the row has a note`);
  }

  return problems;
}

/** A calendar needs at least one row a source prints, not only formula rows. */
export function publishedRowProblems<Fields>(
  rows: readonly OracleRow<Fields>[],
): string[] {
  return rows.some((row) =>
    row.sources.some((source) => source.kind === "published"),
  )
    ? []
    : ["no row has a published source"];
}

/**
 * Whether `next` follows `previous` by one day, the first day of the next month, or `M01` day 1 of
 * the next year. A month follows by month-code key (`monthCodeKey`): a common month is followed by
 * its leap month (`Mnn` then `MnnL`) or by the next common month; a leap month only by the next
 * common month (`MnnL` then `M(nn+1)`).
 */
function isSuccessor(previous: ScanFields, next: ScanFields): boolean {
  if (next.year === previous.year && next.monthCode === previous.monthCode) {
    return next.day === previous.day + 1;
  }
  if (next.day !== 1) return false;
  if (next.year === previous.year) {
    const before = monthCodeKey(previous.monthCode);
    const step = monthCodeKey(next.monthCode) - before;

    return step === 1 || (step === 2 && before % 2 === 0);
  }

  return next.year === previous.year + 1 && next.monthCode === "M01";
}

/**
 * Continuity from one anchor: `SCAN_STEP` consecutive days, fewer at the last Temporal date. Each
 * day follows the one before it, and its fields map back to its epoch day.
 */
export function scanProblems<Fields extends ScanFields>(
  core: CalendarOracleCore<Fields>,
  anchor: number,
): string[] {
  const problems: string[] = [];
  const last = Math.min(anchor + SCAN_STEP - 1, MAX_EPOCH_DAY);
  let previous: Fields | undefined;
  for (let day = anchor; day <= last; day++) {
    const fields = core.fieldsAt(day);
    if (previous !== undefined && !isSuccessor(previous, fields)) {
      problems.push(
        `epoch day ${day}: ${JSON.stringify(fields)} does not follow ${JSON.stringify(previous)}`,
      );
    }
    const back = core.epochDayOf(fields);
    if (back !== day) {
      problems.push(
        `epoch day ${day}: ${JSON.stringify(fields)} maps back to ${back}`,
      );
    }
    previous = fields;
    if (problems.length > 0) break;
  }

  return problems;
}

/** Temporal's two range ends map and map back; one day past each throws RangeError. */
export function rangeProblems<Fields extends ScanFields>(
  core: CalendarOracleCore<Fields>,
): string[] {
  const problems: string[] = [];
  for (const iso of [FIRST_ISO_DATE, LAST_ISO_DATE]) {
    const back = core.fromFields(core.toFields(iso));
    if (back !== iso) problems.push(`${iso} came back as ${back}`);
  }
  for (const day of [MIN_EPOCH_DAY - 1, MAX_EPOCH_DAY + 1]) {
    try {
      core.fieldsAt(day);
      problems.push(`${isoDateString(day)} did not throw`);
    } catch (error) {
      if (!(error instanceof RangeError)) {
        problems.push(`${isoDateString(day)} threw a non-RangeError`);
      }
    }
  }

  return problems;
}

/** The scan's anchors in test-sized chunks: every row and both range ends first, then the random draw. */
function anchorChunks<Fields>(
  rows: readonly OracleRow<Fields>[],
): { title: string; anchors: number[] }[] {
  const random = randomAnchors();
  const chunks = [
    {
      title: "rows and range ends",
      anchors: [
        MIN_EPOCH_DAY,
        MAX_EPOCH_DAY - SCAN_STEP + 1,
        ...rows.map((row) => epochDayOfIso(row.iso)),
      ],
    },
  ];
  for (let start = 0; start < random.length; start += ANCHORS_PER_TEST) {
    chunks.push({
      title: `random anchors ${start + 1} to ${start + ANCHORS_PER_TEST}`,
      anchors: random.slice(start, start + ANCHORS_PER_TEST),
    });
  }

  return chunks;
}

/** Registers the conversion, source, continuity and range checks for one calendar. */
export function describeCalendarOracle<Fields extends ScanFields>(
  name: string,
  input: CalendarOracleInput<Fields>,
): void {
  const { rows } = input;
  describe(`${name} oracle`, () => {
    it.each(
      rows.map((row) => ({
        name,
        iso: row.iso,
        label: fieldsLabel(row.fields),
        row,
      })),
    )("$name oracle: $iso ↔ $label", ({ row }) => {
      expect(rowConversionProblems(row, input)).toEqual([]);
    });

    it(`${name} oracle: every row cites a source and notes a disagreement`, () => {
      expect(rows.flatMap((row) => rowSourceProblems(row))).toEqual([]);
    });

    if (input.requirePublishedRow !== false) {
      it(`${name} oracle: a published row exists`, () => {
        expect(publishedRowProblems(rows)).toEqual([]);
      });
    }

    it.each(anchorChunks(rows).map((chunk) => ({ name, ...chunk })))(
      "$name oracle: scan $title",
      ({ anchors }) => {
        expect(
          anchors.flatMap((anchor) => scanProblems(input, anchor)),
        ).toEqual([]);
      },
    );

    it(`${name} oracle: the Temporal range ends map and one day past throws`, () => {
      expect(rangeProblems(input)).toEqual([]);
    });
  });
}
