import { epochDayOfIso, isoOfEpochDay } from "./lunisolar/fields";
import {
  type IsoDate,
  isLunisolar,
  type Lunisolar,
  lunisolarFieldsOf,
  type LunisolarFields,
} from "./lunisolar";
import { markRangeHandled, rangeHooks } from "./rangeHooks";
import { fallbackTemplate } from "./rangeFallback";
import { Temporal } from "./temporal";
import { toMilliseconds } from "./yearPrinting";

/*
 * The text of a `chinese` or `dangi` date, which prints GMT's fields in the host's words.
 *
 * The host's `Intl.DateTimeFormat` places these two calendars with its own ICU4C data, which
 * disagrees with the engine GMT computes them with (`internal/lunisolar/`) on some days. GMT cannot
 * change which date the host places; it can choose which instant it asks the host to print. A date
 * whose host reading is GMT's fields (a whole twin) prints through the host with the real weekday
 * and zone name; a date with none prints from three host dates (a year twin, a month twin and a
 * day twin). Every name and every pattern is the host's: GMT stores no month name, year name or
 * pattern, which is what runtime-workarounds step 4 and its `chinese`/`dangi` exception allow.
 * Deleting this file and its hook in `formatterCache.ts` leaves each host's own dates.
 */

/** The fields of a host reading: the related year, the month code and the day. */
export interface HostLunisolarFields {
  year: number;
  monthCode: string;
  day: number;
}

/** At most this many memoized readings and twins; past it the map clears (one more host read each). */
const MAX_ENTRIES = 8192;

/** Whole twins (a `null` is a recorded miss), month twins and day twins (hits only), by key. */
const twins = new Map<string, IsoDate | null>();
const readings = new Map<string, HostLunisolarFields | null>();
const readers = new Map<Lunisolar, Intl.DateTimeFormat>();
let builtWith: unknown;

/** Forget what was read from the host, when its `Intl.DateTimeFormat` was replaced or a test resets. */
export function forgetLunisolarText(): void {
  twins.clear();
  readings.clear();
  readers.clear();
  builtWith = undefined;
}

function remember<T>(cache: Map<string, T>, key: string, value: T): T {
  if (cache.size >= MAX_ENTRIES) {
    cache.clear();
  }
  cache.set(key, value);
  return value;
}

/** A key for an ISO date: the three fields, which `|` keeps apart. */
const isoKey = (iso: IsoDate): string => `${iso.year}|${iso.month}|${iso.day}`;

const DAY_MS = 86_400_000;

/** Noon UTC of an ISO date, in epoch milliseconds. */
function noonOf(iso: IsoDate): number {
  return epochDayOfIso(iso) * DAY_MS + 12 * 3_600_000;
}

/**
 * The host's reader of a calendar, kept until the host's `Intl.DateTimeFormat` is replaced. It is a
 * raw `Intl.DateTimeFormat`, not `cachedFormatter`: the repairs `cachedFormatter` applies could
 * change the parts being read, and `formatterCache.ts` imports this module, so the reverse import
 * would be a cycle. The twin formatter of the wrapper is the opposite: it is built through the same
 * `construct`, so the other repairs (year printing, range fallback) apply to it too.
 *
 * The leap marker sits inside the `month` part in every locale (UTS #35 Part 4, Month Patterns), so
 * a month twin supplies the whole month text with its marker. The weekday, the zone name and the
 * time of day always come from the real instant (ECMA-402 FormatDateTimePattern). A range whose end
 * has no whole twin is two single dates joined by the locale's fallback pattern (ECMA-402
 * PartitionDateTimeRangePattern, `[[Default]]`).
 */
function readerOf(calendar: Lunisolar): Intl.DateTimeFormat {
  if (builtWith !== Intl.DateTimeFormat) {
    forgetLunisolarText();
    builtWith = Intl.DateTimeFormat;
  }
  let reader = readers.get(calendar);
  if (reader === undefined) {
    reader = new Intl.DateTimeFormat(`en-u-ca-${calendar}-nu-latn`, {
      timeZone: "UTC",
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });
    readers.set(calendar, reader);
  }
  return reader;
}

/**
 * The host's reading of an ISO date, not memoized: the month is `N` or `Nbis` in the `en` numeric
 * pattern. The month must be 1 to 12, so the host's "13", which it prints from about year +067296,
 * is no reading. A search that probes many dates reads with this, so it cannot fill the memo.
 */
function readHost(
  iso: IsoDate,
  calendar: Lunisolar,
): HostLunisolarFields | null {
  const reader = readerOf(calendar);
  try {
    const parts = reader.formatToParts(noonOf(iso));
    const read = (...types: string[]): string =>
      parts.find((part) => types.includes(part.type))?.value ?? "";
    const month = /^(0?[1-9]|1[0-2])(bis)?$/.exec(read("month"));
    const year = Number(read("relatedYear", "year"));
    const day = Number(read("day"));
    if (month !== null && Number.isInteger(year) && day > 0) {
      return {
        year,
        monthCode: `M${(month[1] ?? "").padStart(2, "0")}${month[2] === undefined ? "" : "L"}`,
        day,
      };
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * The fields the host's own `Intl.DateTimeFormat` reads an ISO date as, in `chinese` or `dangi`.
 *
 * The month is `N` or `Nbis` in the `en` numeric pattern, which gives `M0N` or `M0NL`; the marker is
 * CLDR `en`'s numeric leap `monthPatterns` (`{0}bis`), the read `temporal-polyfill` makes. Memoized
 * by date.
 *
 * @param iso the ISO date
 * @param calendar `chinese` or `dangi`
 * @returns the host's reading, or `null` when the host's parts do not parse
 *
 * @example hostLunisolarFields({ year: 2024, month: 7, day: 10 }, "chinese") // { year: 2024, monthCode: "M06", day: 5 }
 */
export function hostLunisolarFields(
  iso: IsoDate,
  calendar: Lunisolar,
): HostLunisolarFields | null {
  readerOf(calendar);
  const key = `${calendar}|${isoKey(iso)}`;
  const known = readings.get(key);
  return known !== undefined
    ? known
    : remember(readings, key, readHost(iso, calendar));
}

const agrees = (
  host: HostLunisolarFields | null,
  f: LunisolarFields,
): boolean =>
  host !== null &&
  host.year === f.year &&
  host.monthCode === f.monthCode &&
  host.day === f.day;

/** The ISO date `days` after `iso`. */
const shifted = (iso: IsoDate, days: number): IsoDate =>
  isoOfEpochDay(epochDayOfIso(iso) + days);

/** The first date from `from`, stepping `step` days up to `count` times, where `want` holds. */
function firstHostDate(
  calendar: Lunisolar,
  from: IsoDate,
  step: number,
  count: number,
  want: (host: HostLunisolarFields) => boolean,
): IsoDate | null {
  for (let at = 0; at < count; at++) {
    const iso = shifted(from, at * step);
    const host = hostLunisolarFields(iso, calendar);
    if (host !== null && want(host)) {
      return iso;
    }
  }
  return null;
}

/** Searched around a date for its whole twin, in days either way. */
const TWIN_REACH = 60;

/**
 * A host date whose reading is `f`: the date itself, a date within 60 days of it, or the same month
 * code and day in the year `f` names. `null` when the host's year has no such month or day.
 */
function wholeTwin(
  calendar: Lunisolar,
  f: LunisolarFields,
  local: IsoDate,
): IsoDate | null {
  const key = `${calendar}|${f.year}|${f.monthCode}|${f.day}`;
  const known = twins.get(key);
  if (known !== undefined) {
    return known;
  }
  let found: IsoDate | null = null;
  for (let reach = 0; reach <= TWIN_REACH && found === null; reach++) {
    for (const days of reach === 0 ? [0] : [reach, -reach]) {
      const iso = shifted(local, days);
      if (agrees(hostLunisolarFields(iso, calendar), f)) {
        found = iso;
        break;
      }
    }
  }
  found ??= firstHostDate(
    calendar,
    { year: f.year, month: 1, day: 1 },
    1,
    425,
    (host) =>
      host.year === f.year &&
      host.monthCode === f.monthCode &&
      host.day === f.day,
  );
  // A miss is kept: it follows a whole scan of the host year, so it is the same for every `local`.
  return remember(twins, key, found);
}

/** A month code `M01` to `M12`, with an `L` for a leap month. The host has no other. */
const MONTH_CODE = /^M(0[1-9]|1[0-2])(L?)$/;

/** The ordinary scan steps 20 days from this date: months are 29 or 30 days, so it meets all 12. */
const MONTH_START: IsoDate = { year: 2000, month: 1, day: 1 };

/**
 * Where each leap month falls in the ISO year: a leap month is the one with no major solar term,
 * so the host's leap month xx falls about these dates (month, day) of the ISO year, and a month
 * past 10 in the next ISO year. An approximation to probe; each hit is confirmed by the host's
 * reading, so a wrong guess only costs reads.
 */
const LEAP_SEASON: readonly (readonly [number, number])[] = [
  [3, 6],
  [4, 5],
  [5, 6],
  [6, 6],
  [7, 7],
  [8, 8],
  [9, 8],
  [10, 8],
  [11, 7],
  [12, 7],
  [1, 5],
  [2, 4],
];

/** The leap month search starts in this ISO year and widens by one year each way. */
const LEAP_ANCHOR = 2000;
/** ...up to this many years each way, far past every leap month the host has (about 150 years). */
const LEAP_REACH = 3000;
/** The probes of one year: the season's date and a week either side of it. */
const LEAP_PROBES: readonly number[] = [0, -6, 6];

/** The first date of the list that `wants`, or `null`. */
function firstWhere(
  dates: Iterable<IsoDate>,
  wants: (iso: IsoDate) => boolean,
): IsoDate | null {
  for (const iso of dates) {
    if (wants(iso)) {
      return iso;
    }
  }
  return null;
}

/** The dates one leap month is probed at, year by year, outward from the anchor year. */
function* leapProbes(month: number): Generator<IsoDate> {
  const [seasonMonth, day] = LEAP_SEASON[month - 1] as readonly [
    number,
    number,
  ];
  for (let k = 0; k <= LEAP_REACH; k++) {
    for (const year of k === 0
      ? [LEAP_ANCHOR]
      : [LEAP_ANCHOR + k, LEAP_ANCHOR - k]) {
      const season = {
        year: year + (seasonMonth < 3 ? 1 : 0),
        month: seasonMonth,
        day,
      };
      for (const days of LEAP_PROBES) {
        yield shifted(season, days);
      }
    }
  }
}

/** A host date in leap month `month`: the first probe the host reads as that leap month. */
const leapMonthTwin = (
  month: number,
  wants: (iso: IsoDate) => boolean,
): IsoDate | null => firstWhere(leapProbes(month), wants);

/**
 * A host date in a month of this month code, in any year: its `month` part names the month.
 *
 * An ordinary month is on a 20-day walk from year 2000. A leap month is searched by season: it is
 * probed about once a year, outward from 2000 up to 3000 years each way, at the date where that
 * leap month must fall, and each hit is confirmed by the host's own reading. The host's first M01L
 * is 2148-03-01 and its first M12L 1890-01-25, so a code is found in about 1500 reads at most.
 * The searches read without the memo, so they never fill it. A hit and a miss are both kept.
 *
 * @param calendar `chinese` or `dangi`
 * @param monthCode `M01` to `M12`, with an `L` for a leap month
 * @returns the date, or `null` when the host names no month of that code
 *
 * @example hostMonthTwin("chinese", "M02L") // an ISO date in a host leap second month
 * @example hostMonthTwin("chinese", "M13L") // null
 */
export function hostMonthTwin(
  calendar: Lunisolar,
  monthCode: string,
): IsoDate | null {
  const code = MONTH_CODE.exec(monthCode);
  if (code === null) {
    return null;
  }
  const key = `${calendar}|month|${monthCode}`;
  const known = twins.get(key);
  if (known !== undefined) {
    return known;
  }
  const wants = (iso: IsoDate): boolean =>
    readHost(iso, calendar)?.monthCode === monthCode;
  const found =
    code[2] === ""
      ? firstWhere(
          Array.from({ length: 20 }, (_, at) => shifted(MONTH_START, at * 20)),
          wants,
        )
      : leapMonthTwin(Number(code[1]), wants);
  return remember(twins, key, found);
}

/** The anchor of the day search: a year the host reads well, so the key is the day alone. */
const DAY_ANCHOR: IsoDate = { year: 2000, month: 6, day: 1 };
/** Days searched for a day of the month; every day number recurs within a year. */
const DAY_REACH = 400;

/** A host date whose day of the month is `day`, near 2000. A hit is kept, a miss is not. */
function dayTwin(calendar: Lunisolar, f: LunisolarFields): IsoDate | null {
  const key = `${calendar}|day|${f.day}`;
  const known = twins.get(key);
  if (known !== undefined) {
    return known;
  }
  const found = firstHostDate(
    calendar,
    DAY_ANCHOR,
    1,
    DAY_REACH,
    (host) => host.day === f.day,
  );
  return found === null ? null : remember(twins, key, found);
}

/** The year search steps 5 days over the ISO year and the next: a related year is 354 days or more. */
const YEAR_STEP = 5;
const YEAR_COUNT = 150;

/**
 * A host date in the host's year `f.year`: June 1 of that ISO year when the host reads it so,
 * else the first date within the ISO year and the next. The host's year can sit later than GMT's
 * far from today. `null` when the host can write no date of the year (its ICU4C throws for most
 * dates from about year +070784); a hit and a miss are both kept.
 */
function yearTwin(calendar: Lunisolar, f: LunisolarFields): IsoDate | null {
  const key = `${calendar}|year|${f.year}`;
  const known = twins.get(key);
  if (known !== undefined) {
    return known;
  }
  const want = (host: HostLunisolarFields): boolean => host.year === f.year;
  const found =
    firstHostDate(calendar, { year: f.year, month: 6, day: 1 }, 1, 1, want) ??
    firstHostDate(
      calendar,
      { year: f.year, month: 1, day: 1 },
      YEAR_STEP,
      YEAR_COUNT,
      want,
    );
  return remember(twins, key, found);
}

/** The part types the real instant, not a twin, decides (ECMA-402 FormatDateTimePattern). */
const REAL_TYPES: ReadonlySet<string> = new Set(["weekday", "timeZoneName"]);

type RangePart = Intl.DateTimeFormatPart & {
  source?: "startRange" | "endRange" | "shared";
};

/**
 * The parts with each weekday and zone name part taken from the real instant's parts. The real
 * parts are formatted only when a part needs them.
 */
function withRealParts<T extends Intl.DateTimeFormatPart>(
  parts: readonly T[],
  real: () => readonly Intl.DateTimeFormatPart[],
): T[] {
  if (!parts.some((part) => REAL_TYPES.has(part.type))) {
    return parts as T[];
  }
  const realParts = real();
  return parts.map((part) =>
    REAL_TYPES.has(part.type)
      ? {
          ...part,
          value:
            realParts.find((r) => r.type === part.type)?.value ?? part.value,
        }
      : part,
  );
}

/** One end of a call: the real instant, its local date and wall time, and GMT's fields. */
interface End {
  readonly ms: number;
  readonly local: IsoDate;
  readonly wall: readonly [number, number, number, number];
  readonly fields: LunisolarFields;
}

/** The instant a UTC sibling prints as the wall time on `iso`. */
function asUtc(iso: IsoDate, wall: End["wall"]): number {
  const [hour, minute, second, millisecond] = wall;
  return (
    epochDayOfIso(iso) * DAY_MS +
    ((hour * 60 + minute) * 60 + second) * 1000 +
    millisecond
  );
}

/**
 * Whether the formatter prints a year, month, day or era. The resolved options carry `dateStyle`,
 * `era`, `year`, `month` or `day`, or its parts for one instant hold one of them (`relatedYear`
 * and `yearName` count as a year). A time-only or weekday-only formatter prints none: the time of
 * day and the seven-day week do not depend on the calendar (ECMA-402 ToLocalTime).
 *
 * @param formatter the formatter
 * @param resolved its `resolvedOptions()`
 * @returns `true` when it prints a date field
 *
 * @example printsDateField(new Intl.DateTimeFormat("en"), new Intl.DateTimeFormat("en").resolvedOptions()) // true
 * @example printsDateField(new Intl.DateTimeFormat("en", { weekday: "long" }), new Intl.DateTimeFormat("en", { weekday: "long" }).resolvedOptions()) // false
 */
export function printsDateField(
  formatter: Intl.DateTimeFormat,
  resolved: Intl.ResolvedDateTimeFormatOptions,
): boolean {
  return (
    DATE_FIELDS.some((name) => resolved[name] !== undefined) ||
    printsDatePart(formatter)
  );
}

/** The resolved options that make a formatter print a date field. */
const DATE_FIELDS = ["dateStyle", "era", "year", "month", "day"] as const;

/**
 * The part types of a date field. A chinese or dangi `year` prints `relatedYear` and `yearName`,
 * and V8 leaves `year` out of `resolvedOptions` for it, so the parts are read too.
 */
const DATE_PART_TYPES: ReadonlySet<string> = new Set([
  "era",
  "year",
  "relatedYear",
  "yearName",
  "month",
  "day",
]);

/** Whether the formatter's parts for one instant hold a year, month, day or era. */
function printsDatePart(formatter: Intl.DateTimeFormat): boolean {
  try {
    return formatter
      .formatToParts(0)
      .some(({ type }) => DATE_PART_TYPES.has(type));
  } catch {
    // A formatter that cannot format adds no new failure path.
    return false;
  }
}

/**
 * A date formatter whose `chinese` or `dangi` dates print GMT's fields in the host's words.
 *
 * A formatter of another calendar, or one that prints no date field, is returned as it is.
 *
 * @param formatter the formatter as the host builds it, after the other repairs
 * @param options the options it was built with
 * @param sibling the same formatter in UTC, built without this repair: the twins are printed with it
 * @returns the formatter, or a stand-in with the same four formatting methods
 * @throws RangeError from a method, when the host never produces a month GMT's date is in
 *
 * @example repairLunisolarDates(new Intl.DateTimeFormat("en-u-ca-chinese", { timeZone: "UTC" }), { timeZone: "UTC" }, () => new Intl.DateTimeFormat("en-u-ca-chinese", { timeZone: "UTC" })).format(Date.UTC(1917, 2, 23)) // "2bis/1/1917"
 */
export function repairLunisolarDates(
  formatter: Intl.DateTimeFormat,
  options: Intl.DateTimeFormatOptions,
  siblingOf: () => Intl.DateTimeFormat,
): Intl.DateTimeFormat {
  let twinPrinter: Intl.DateTimeFormat | undefined;
  /** The UTC twin printer, looked up once per formatter. */
  const sibling = (): Intl.DateTimeFormat => (twinPrinter ??= siblingOf());
  let resolved: Intl.ResolvedDateTimeFormatOptions;
  try {
    resolved = formatter.resolvedOptions();
  } catch {
    return formatter;
  }
  const { calendar, timeZone } = resolved;
  if (!isLunisolar(calendar) || !printsDateField(formatter, resolved)) {
    return formatter;
  }

  const endOf = (ms: number): End => {
    const zoned =
      Temporal.Instant.fromEpochMilliseconds(ms).toZonedDateTimeISO(timeZone);
    const local = { year: zoned.year, month: zoned.month, day: zoned.day };
    return {
      ms,
      local,
      wall: [zoned.hour, zoned.minute, zoned.second, zoned.millisecond],
      fields: lunisolarFieldsOf(local, calendar),
    };
  };

  /** An end placed once per call: its twin is `end.local` when the host places the date itself. */
  interface Placed {
    readonly end: End;
    readonly twin: IsoDate | null;
    readonly host: boolean;
  }

  const place = (ms: number): Placed => {
    const end = endOf(ms);
    const twin = agrees(hostLunisolarFields(end.local, calendar), end.fields)
      ? end.local
      : wholeTwin(calendar, end.fields, end.local);
    return { end, twin, host: twin === end.local };
  };

  /**
   * The month (or day) names this formatter prints for a month code (or day) are the same at any
   * time of day, so each is read from its twin once and kept for this formatter: at most 24 month
   * codes and 30 days, and it goes with the formatter when the formatter cache clears.
   */
  const monthTexts = new Map<string, string | undefined>();
  const dayTexts = new Map<string, string | undefined>();
  const textOf = (
    kept: Map<string, string | undefined>,
    key: string,
    twinOf: () => IsoDate | null,
    type: string,
    end: End,
  ): string | undefined => {
    if (kept.has(key)) {
      return kept.get(key);
    }
    const twin = twinOf();
    if (twin === null) {
      throw new RangeError(
        `the host has no ${calendar} date to name ${end.fields.monthCode} ${end.fields.day} of ${end.fields.year}`,
      );
    }
    const value = sibling()
      .formatToParts(asUtc(twin, end.wall))
      .find((part) => part.type === type)?.value;
    kept.set(key, value);
    return value;
  };

  /**
   * The parts of a date with no whole twin, written from three host dates: the year twin's parts
   * (`base` formats it, so a range or a single both work), its month and day parts replaced by the
   * month twin's and the day twin's.
   */
  const threeTwinParts = <T extends Intl.DateTimeFormatPart>(
    end: End,
    base: (year: IsoDate) => T[],
  ): T[] => {
    const year = yearTwin(calendar, end.fields);
    if (year === null) {
      throw new RangeError(
        `the host cannot write any date of ${calendar} year ${end.fields.year}`,
      );
    }
    const monthText = textOf(
      monthTexts,
      end.fields.monthCode,
      () => hostMonthTwin(calendar, end.fields.monthCode),
      "month",
      end,
    );
    const dayText = textOf(
      dayTexts,
      String(end.fields.day),
      () => dayTwin(calendar, end.fields),
      "day",
      end,
    );
    return base(year).map((part) => {
      if (part.type === "month" && monthText !== undefined) {
        return { ...part, value: monthText };
      }
      return part.type === "day" && dayText !== undefined
        ? { ...part, value: dayText }
        : part;
    });
  };

  const partsOf = (placed: Placed, ms: number): Intl.DateTimeFormatPart[] => {
    const { end, twin } = placed;
    if (placed.host) {
      return formatter.formatToParts(ms);
    }
    const printed =
      twin === null
        ? threeTwinParts(end, (year) =>
            sibling().formatToParts(asUtc(year, end.wall)),
          )
        : sibling().formatToParts(asUtc(twin, end.wall));
    return withRealParts(printed, () => formatter.formatToParts(ms));
  };

  const joinParts = (parts: readonly Intl.DateTimeFormatPart[]): string =>
    parts.map((part) => part.value).join("");

  /** The sibling's range parts for the twins, with weekday and zone name from the real ends. */
  const rangePartsOf = (
    a: number,
    b: number,
    x: Placed,
    y: Placed,
  ): RangePart[] => {
    const range = sibling().formatRangeToParts(
      asUtc(x.twin as IsoDate, x.end.wall),
      asUtc(y.twin as IsoDate, y.end.wall),
    ) as RangePart[];
    return realRange(range, a, b);
  };

  const realRange = (range: RangePart[], a: number, b: number): RangePart[] =>
    range.map((part) =>
      REAL_TYPES.has(part.type)
        ? (withRealParts([part], () =>
            formatter.formatToParts(part.source === "endRange" ? b : a),
          )[0] as RangePart)
        : part,
    );

  /**
   * One date written from three host dates, in a range whose ends are on that date: the host's
   * range of its year twin with the month and day taken from the month and day twins, so the date
   * is written once (ECMA-402 PartitionDateTimeRangePattern: practically equal dates).
   */
  const sameDayRange = (
    a: number,
    b: number,
    x: Placed,
    y: Placed,
  ): RangePart[] =>
    realRange(
      threeTwinParts(
        x.end,
        (year) =>
          sibling().formatRangeToParts(
            asUtc(year, x.end.wall),
            asUtc(year, y.end.wall),
          ) as RangePart[],
      ),
      a,
      b,
    );

  /** Two single texts joined by the locale's `[[Default]]` fallback, as parts. */
  const joinedSingles = (
    a: number,
    b: number,
    x: Placed,
    y: Placed,
  ): RangePart[] => {
    const template = fallbackTemplate(
      resolved.locale,
      resolved.numberingSystem,
      calendar,
    );
    if (template === null) {
      throw new RangeError("the locale has no range fallback");
    }
    const literal = (value: string): RangePart[] =>
      value === "" ? [] : [{ type: "literal", value, source: "shared" }];
    return [
      ...literal(template.prefix),
      ...partsOf(x, a).map((part): RangePart => ({
        ...part,
        source: "startRange",
      })),
      ...literal(template.joiner),
      ...partsOf(y, b).map((part): RangePart => ({
        ...part,
        source: "endRange",
      })),
      ...literal(template.suffix),
    ];
  };

  /** The range parts of two placed ends that are not both the host's own dates. */
  const twinRangeParts = (
    a: number,
    b: number,
    x: Placed,
    y: Placed,
  ): RangePart[] => {
    if (x.twin !== null && y.twin !== null) {
      return rangePartsOf(a, b, x, y);
    }
    const sameDay =
      x.end.local.year === y.end.local.year &&
      x.end.local.month === y.end.local.month &&
      x.end.local.day === y.end.local.day;
    return sameDay && x.twin === null && y.twin === null
      ? sameDayRange(a, b, x, y)
      : joinedSingles(a, b, x, y);
  };

  const standIn: Intl.DateTimeFormat = {
    format(date?: Date | number): string {
      const ms = toMilliseconds(date);
      const placed = place(ms);
      return placed.host
        ? formatter.format(ms)
        : joinParts(partsOf(placed, ms));
    },
    formatToParts(date?: Date | number): Intl.DateTimeFormatPart[] {
      const ms = toMilliseconds(date);
      return partsOf(place(ms), ms);
    },
    formatRange(start: Date | number, end: Date | number): string {
      const a = toMilliseconds(start);
      const b = toMilliseconds(end);
      const x = place(a);
      const y = place(b);
      if (x.host && y.host) {
        const hooks = rangeHooks();
        return (
          (hooks ? hooks.checked(formatter, options, a, b) : null) ??
          formatter.formatRange(a, b)
        );
      }
      return joinParts(twinRangeParts(a, b, x, y));
    },
    formatRangeToParts(
      start: Date | number,
      end: Date | number,
    ): Intl.DateTimeRangeFormatPart[] {
      const a = toMilliseconds(start);
      const b = toMilliseconds(end);
      const x = place(a);
      const y = place(b);
      if (x.host && y.host) {
        return formatter.formatRangeToParts(a, b);
      }
      return twinRangeParts(a, b, x, y) as Intl.DateTimeRangeFormatPart[];
    },
    resolvedOptions(): Intl.ResolvedDateTimeFormatOptions {
      return resolved;
    },
  };
  markRangeHandled(standIn);
  return standIn;
}
