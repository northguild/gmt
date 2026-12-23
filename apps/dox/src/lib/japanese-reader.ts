/**
 * Reads one ISO date in the Japanese lunisolar calendar under all three ways of numbering the
 * winter of 2033-34. No way is preferred: each is asked, and the answers are compared. The
 * library judges the text and the range, so this holds no range and no month code. No DOM.
 */
import type {
  JapaneseLunisolarCalendarDate,
  JapaneseLunisolarResolution,
  Rokuyo,
} from "@northguild/gmt";
import type { JapaneseLib } from "./japanese-lib";
import { literal } from "./literal";

export const RESOLUTIONS = [
  "leap-month-11",
  "leap-month-7",
  "leap-month-1",
] as const satisfies readonly JapaneseLunisolarResolution[];

interface Answer {
  readonly rokuyo: Rokuyo;
  /** The resolutions that give this name, in the order of `RESOLUTIONS`. */
  readonly by: readonly JapaneseLunisolarResolution[];
}

/** The names only: three calls. For a whole year or a whole month. */
export type RokuyoDay =
  /** The text is no ISO date. */
  | { kind: "refused" }
  /** A real date with no date in this calendar. */
  | { kind: "outside" }
  | { kind: "one"; rokuyo: Rokuyo }
  | { kind: "split"; answers: readonly Answer[] };

interface ResolutionRow {
  readonly resolution: JapaneseLunisolarResolution;
  readonly date: JapaneseLunisolarCalendarDate;
  readonly rokuyo: Rokuyo;
}

/** The full reading of the shown day: six calls. */
export type DayReading =
  | { kind: "refused" | "outside"; iso: string }
  | {
      kind: "read";
      iso: string;
      day: RokuyoDay;
      /** Whether all three give the same year, month code and day. */
      sameMonth: boolean;
      rows: readonly ResolutionRow[];
    };

/** The three names of one date as one answer or several. */
function answersOf(names: readonly Rokuyo[]): RokuyoDay {
  const by = new Map<Rokuyo, JapaneseLunisolarResolution[]>();
  RESOLUTIONS.forEach((resolution, i) => {
    const name = names[i]!;
    by.set(name, [...(by.get(name) ?? []), resolution]);
  });
  const answers = [...by].map(([rokuyo, list]) => ({ rokuyo, by: list }));
  return answers.length === 1
    ? { kind: "one", rokuyo: answers[0]!.rokuyo }
    : { kind: "split", answers };
}

export function rokuyoDay(lib: JapaneseLib, iso: string): RokuyoDay {
  if (!lib.calendar.isValidDate(iso)) return { kind: "refused" };
  const names: Rokuyo[] = [];
  for (const resolution of RESOLUTIONS) {
    const name = lib.japanese.convertDateToRokuyo(iso, resolution);
    if (name === "") return { kind: "outside" };
    names.push(name);
  }
  return answersOf(names);
}

export function readDay(lib: JapaneseLib, iso: string): DayReading {
  if (!lib.calendar.isValidDate(iso)) return { kind: "refused", iso };
  const rows: ResolutionRow[] = [];
  for (const resolution of RESOLUTIONS) {
    const date = lib.japanese.convertDateToJapaneseLunisolarCalendar(
      iso,
      resolution,
    );
    const rokuyo = lib.japanese.convertDateToRokuyo(iso, resolution);
    if (date === null || rokuyo === "") return { kind: "outside", iso };
    rows.push({ resolution, date, rokuyo });
  }
  const [first] = rows;
  return {
    kind: "read",
    iso,
    day: answersOf(rows.map((row) => row.rokuyo)),
    sameMonth: rows.every(
      ({ date }) =>
        date.year === first!.date.year &&
        date.monthCode === first!.date.monthCode &&
        date.day === first!.date.day,
    ),
    rows,
  };
}

/** A lunar date as the tools write it: `2033 M11L 1`. */
export const lunarDateText = (date: JapaneseLunisolarCalendarDate): string =>
  `${date.year} ${date.monthCode} ${date.day}`;

/** The calls a reading's rows made, one printed line each; none where nothing was read. */
export function callsOf(reading: DayReading): string[] {
  if (reading.kind !== "read") return [];
  return reading.rows.flatMap(({ resolution, date, rokuyo }) => {
    const args = `${literal(reading.iso)}, ${literal(resolution)}`;
    return [
      `convertDateToJapaneseLunisolarCalendar(${args}); // ${literal(date)}`,
      `convertDateToRokuyo(${args}); // ${literal(rokuyo)}`,
    ];
  });
}
