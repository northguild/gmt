import { formatDate } from "../plain/format/formatDate";
import { formatDateRange } from "../plain/format/formatDateRange";
import { formatCalendar } from "../plain/format/formatCalendar";
import { formatDateTime } from "../plain/format/formatDateTime";
import { formatDateTimeRange } from "../plain/format/formatDateTimeRange";
import { formatDateTimeToParts } from "../plain/format/formatDateTimeToParts";
import { formatCalendarUnix } from "../unix/format/formatCalendarUnix";
import { formatCalendarUtc } from "../utc/format/formatCalendarUtc";
import { formatCalendarZoned } from "../zoned/format/formatCalendarZoned";
import { formatZonedToParts } from "../zoned/format/formatZonedToParts";
import { formatDateToParts } from "../plain/format/formatDateToParts";
import { formatTime } from "../plain/format/formatTime";
import { formatUnix } from "../unix/format/formatUnix";
import { formatUtc } from "../utc/format/formatUtc";
import { formatZonedDateTime } from "../zoned/format/formatZonedDateTime";
import { formatZonedRange } from "../zoned/format/formatZonedRange";
import { Temporal } from "../internal/temporal";
import { lunisolarFieldsOf } from "../internal/lunisolar";
import { isoOfEpochDay } from "../internal/lunisolar/fields";
import { clearFormatterCache } from "../internal/formatterCache";
import { normalizeDateTime } from "../internal/normalizeDateTime";
import { LUNISOLAR_FIELD_ROWS, type LunisolarFieldsRow } from "./lunisolarRows";
import { MustTestLocales } from "./localeMatrix";

/*
 * Formatted text of `chinese` and `dangi` dates: the fields printed are GMT's,
 * the words are the host's. Expected strings are read once from the host's own `Intl` (Node
 * v26.12.1, ICU 78.3, CLDR 48) and written as literals; the matrix computes its expectation
 * through its own scan for a host date whose reading is GMT's fields (a "twin"), never through
 * GMT. The weekday, the time of day and the zone name come from the real date (ECMA-402
 * FormatDateTimePattern).
 */

type Calendar = "chinese" | "dangi";
type Options = Intl.DateTimeFormatOptions;

const DAY = 86_400_000;

const isoOfMs = (ms: number): string =>
  Temporal.Instant.fromEpochMilliseconds(ms)
    .toZonedDateTimeISO("UTC")
    .toPlainDate()
    .toString();

/** The epoch milliseconds of an ISO instant text (`Z` or an offset). */
const msOf = (text: string): number =>
  Temporal.Instant.from(text).epochMilliseconds;

/** The host's own `year|monthCode|day` of an ISO date (ICU4C), read in `en` with Latin digits. */
const hostReaders = new Map<string, Intl.DateTimeFormat>();
function hostReadingAt(calendar: Calendar, ms: number): string {
  let reader = hostReaders.get(calendar);
  if (reader === undefined) {
    reader = new Intl.DateTimeFormat(`en-u-ca-${calendar}-nu-latn`, {
      timeZone: "UTC",
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });
    hostReaders.set(calendar, reader);
  }
  const parts = reader.formatToParts(ms);
  const get = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? "";
  const month = /^(\d+)(bis)?$/.exec(get("month"));
  const number = (month?.[1] ?? "").padStart(2, "0");
  return `${get("relatedYear")}|M${number}${month?.[2] ? "L" : ""}|${get("day")}`;
}

const hostReading = (calendar: Calendar, iso: string): string =>
  hostReadingAt(calendar, msOf(`${iso}T12:00:00Z`));

const readingOfRow = (row: LunisolarFieldsRow): string =>
  `${row.year}|${row.monthCode}|${row.day}`;

/** Whether the host reads this row's date as GMT's fields do. */
const hostAgrees = (row: LunisolarFieldsRow): boolean =>
  hostReading(row.calendar, row.iso) === readingOfRow(row);

/** The ISO date within 60 days of the row's whose host reading is the row's fields, if any. */
function wholeTwin(row: LunisolarFieldsRow): string | undefined {
  const centre = msOf(`${row.iso}T00:00:00Z`);
  for (let offset = 0; offset <= 60; offset++) {
    for (const signed of [offset, -offset]) {
      const at = centre + signed * DAY;
      if (hostReadingAt(row.calendar, at + DAY / 2) === readingOfRow(row)) {
        return isoOfMs(at);
      }
    }
  }
  return undefined;
}

/** The first ISO date from `from` (stepping `step` days) whose host reading satisfies `want`. */
function hostDateWhere(
  calendar: Calendar,
  from: string,
  step: number,
  count: number,
  want: (reading: string) => boolean,
): string {
  const start = msOf(`${from}T00:00:00Z`);
  for (let at = 0; at < count; at++) {
    const ms = start + at * step * DAY;
    if (want(hostReadingAt(calendar, ms + DAY / 2))) {
      return isoOfMs(ms);
    }
  }
  throw new Error(`no host date for ${calendar}`);
}

/**
 * A host date in a month of this code: scanned outward from 1900 in 20-day steps, both ways, to
 * the end of the range a four-digit ISO year covers. A code the host prints only far from 1900
 * (a leap month about once a century) is found by the widening.
 */
function hostMonthDate(calendar: Calendar, monthCode: string): string {
  // Read once from the host (Node v26.12.1, ICU 78.3): its first M01L and M12L, the two codes a
  // scan from 1900 reaches only after thousands of reads. Used only when the host still reads
  // them so, else the scan runs.
  const known: Record<string, string> = {
    M01L: "2148-03-01",
    M12L: "1890-01-25",
  };
  const guess = known[monthCode];
  if (
    guess !== undefined &&
    hostReading(calendar, guess).split("|")[1] === monthCode
  ) {
    return guess;
  }
  const centre = msOf("1900-01-01T00:00:00Z");
  for (let at = 0; at < 20_000; at++) {
    for (const sign of at === 0 ? [1] : [1, -1]) {
      const ms = centre + sign * at * 20 * DAY;
      if (ms < -62_135_596_800_000 || ms > 253_402_300_799_000) {
        continue;
      }
      if (hostReadingAt(calendar, ms + DAY / 2).split("|")[1] === monthCode) {
        return isoOfMs(ms);
      }
    }
  }
  throw new Error(`no host date in ${monthCode} for ${calendar}`);
}

const swapFrom = (
  parts: readonly Intl.DateTimeFormatPart[],
  real: readonly Intl.DateTimeFormatPart[],
): Intl.DateTimeFormatPart[] =>
  parts.map((part) =>
    part.type === "weekday" || part.type === "timeZoneName"
      ? (real.find((other) => other.type === part.type) ?? part)
      : part,
  );

const joinText = (parts: readonly Intl.DateTimeFormatPart[]): string =>
  normalizeDateTime(parts.map((part) => part.value).join(""));

/**
 * The text GMT must print for a row: the host's text of a date whose host reading is the row's
 * fields, with weekday and zone name from the real date. With no such date, the year's host
 * text with the month and day names taken from a host date of that month code and that day.
 */
function expectedText(
  row: LunisolarFieldsRow,
  locale: string,
  options: Options,
  zone?: { id: string; offset: string },
): string {
  const time = "10:30:00";
  // The wall time as UTC, which the UTC sibling prints as the real wall time.
  const build = (iso: string): number =>
    msOf(`${iso}T${zone === undefined ? "00:00:00" : time}Z`);
  const sibling = new Intl.DateTimeFormat(locale, {
    ...options,
    timeZone: "UTC",
  });
  const real = new Intl.DateTimeFormat(locale, {
    ...options,
    timeZone: zone?.id ?? "UTC",
  });
  const realParts = real.formatToParts(
    zone === undefined
      ? msOf(`${row.iso}T00:00:00Z`)
      : msOf(`${row.iso}T${time}${zone.offset}`),
  );
  const twin = wholeTwin(row);
  if (twin !== undefined) {
    return joinText(swapFrom(sibling.formatToParts(build(twin)), realParts));
  }
  const yearIso = hostDateWhere(
    row.calendar,
    `${row.year}-06-01`,
    1,
    1,
    (reading) => reading.startsWith(`${row.year}|`),
  );
  const monthIso = hostMonthDate(row.calendar, row.monthCode);
  // A day of the month recurs within a year, so 400 days from the year's June holds every day.
  const dayIso = hostDateWhere(
    row.calendar,
    `${row.year}-06-01`,
    1,
    400,
    (reading) => reading.split("|")[2] === String(row.day),
  );
  const base = sibling.formatToParts(build(yearIso));
  const monthPart = sibling
    .formatToParts(build(monthIso))
    .find((part) => part.type === "month");
  const dayPart = sibling
    .formatToParts(build(dayIso))
    .find((part) => part.type === "day");
  return joinText(
    swapFrom(
      base.map((part) =>
        part.type === "month" && monthPart !== undefined
          ? monthPart
          : part.type === "day" && dayPart !== undefined
            ? dayPart
            : part,
      ),
      realParts,
    ),
  );
}

// The rows inside the host's four-digit years; the host's reading of the others is not in play.
const HOST_ROWS = LUNISOLAR_FIELD_ROWS.filter((row) => /^\d{4}-/.test(row.iso));
const CONTROL_ROW = LUNISOLAR_FIELD_ROWS.find(
  (row) => row.why === "control: host agrees",
) as LunisolarFieldsRow;
// The dates ICU4C reads differently, the control, and any other row this host reads differently. A
// host may read every row as GMT does (Firefox 155 does), so the first two are always in.
const MATRIX_ROWS = HOST_ROWS.filter(
  (row) =>
    row.why.startsWith("host ICU4C reads") ||
    row === CONTROL_ROW ||
    !hostAgrees(row),
);

const DATE_OPTION_SETS: readonly Options[] = [
  { dateStyle: "full" },
  { dateStyle: "long" },
  { dateStyle: "short" },
  { month: "long", day: "numeric" },
  { year: "numeric" },
];

const ZONES = [
  { id: "Asia/Shanghai", offset: "+08:00" },
  { id: "Asia/Seoul", offset: "+09:00" },
];

describe("the rows these tests rest on", () => {
  it("has a control row the host reads as GMT does", () => {
    expect(hostAgrees(CONTROL_ROW)).toBe(true);
  });
});

/**
 * Makes the host print each `chinese` or `dangi` instant as another one, until the mocks are
 * restored. A host whose dates agree with GMT's never takes the twin path, so these tests give
 * every host a reading to repair.
 *
 * Test files share a worker, so no misread may outlive its test. GMT's caches are cleared before and,
 * by `restoreHost`, after. `temporal-polyfill` reads the same host and keeps what it reads where
 * nothing can clear it, so its formatters are left alone: it passes the calendar as an option, and
 * only a formatter whose locale tag names the calendar is moved.
 */
function misreadHost(moved: (ms: number) => number) {
  const original = Intl.DateTimeFormat.prototype.formatToParts;
  clearFormatterCache();
  return vi
    .spyOn(Intl.DateTimeFormat.prototype, "formatToParts")
    .mockImplementation(function (this: Intl.DateTimeFormat, date) {
      const { locale } = this.resolvedOptions();
      return original.call(
        this,
        /-u-ca-(?:chinese|dangi)\b/.test(locale) && date !== undefined
          ? moved(Number(date))
          : date,
      );
    });
}

/** Puts the host's own readings back after `misreadHost`. */
function restoreHost(): void {
  vi.restoreAllMocks();
  clearFormatterCache();
}

/** A host with no leap second month in 1917: its days print as the days 29 later. */
const without1917LeapMonth = (ms: number): number =>
  ms >= msOf("1917-03-23T00:00:00Z") && ms < msOf("1917-04-21T00:00:00Z")
    ? ms + 29 * DAY
    : ms;

describe("a host that misreads a date, on every host", () => {
  afterEach(restoreHost);

  it.each`
    calendar
    ${"chinese"}
    ${"dangi"}
  `(
    "a $calendar date prints from its whole twin when the host runs a day ahead",
    ({ calendar }: { calendar: Calendar }) => {
      misreadHost((ms) => ms + DAY);
      // Read as parts: the stub does not reach `format`, so unrepaired text would look right here.
      const parts = formatDateTimeToParts(
        "2024-07-10T10:30:00",
        `en-u-ca-${calendar}`,
        { dateStyle: "long" },
      );
      expect(parts?.map((part) => part.value).join("")).toBe(
        "Sixth Month 5, 2024(jia-chen)",
      );
    },
  );

  it("a date prints from its year, month and day twins when the host's year lacks its month", () => {
    misreadHost(without1917LeapMonth);
    expect(
      formatDate("1917-03-23", "en-u-ca-chinese", { dateStyle: "long" }),
    ).toBe("Second Monthbis 1, 1917(ding-si)");
  });
});

describe("formatted text of a chinese or dangi date", () => {
  // Literals read from the host (ICU 78.3): the year's text with the month and day named by host
  // dates of that month code and that day, weekday from the real date.
  it.each`
    calendar     | iso             | locale               | expected
    ${"chinese"} | ${"1917-03-23"} | ${"en-u-ca-chinese"} | ${"Friday, Second Monthbis 1, 1917(ding-si)"}
    ${"chinese"} | ${"1917-03-23"} | ${"zh-u-ca-chinese"} | ${"1917丁巳年闰二月初一星期五"}
    ${"chinese"} | ${"1917-03-23"} | ${"ko-u-ca-chinese"} | ${"정사년 윤2월 1일 금요일"}
    ${"chinese"} | ${"1917-03-23"} | ${"ja-u-ca-chinese"} | ${"丁巳年閏二月一日金曜日"}
    ${"dangi"}   | ${"2017-02-26"} | ${"en-u-ca-dangi"}   | ${"Sunday, Second Month 1, 2017(ding-you)"}
    ${"dangi"}   | ${"2017-02-26"} | ${"zh-u-ca-dangi"}   | ${"2017丁酉年二月初一星期日"}
    ${"dangi"}   | ${"2017-02-26"} | ${"ko-u-ca-dangi"}   | ${"정유년 2월 1일 일요일"}
    ${"dangi"}   | ${"2017-02-26"} | ${"ja-u-ca-dangi"}   | ${"丁酉年二月一日日曜日"}
  `(
    "formatDate prints $iso in $locale as '$expected' ($calendar fields, host words)",
    ({
      iso,
      locale,
      expected,
    }: {
      iso: string;
      locale: string;
      expected: string;
    }) => {
      expect(formatDate(iso, locale, { dateStyle: "full" })).toBe(expected);
    },
  );

  it.each`
    iso             | locale               | options                              | expected
    ${"1917-03-23"} | ${"en-u-ca-chinese"} | ${{ month: "long", day: "numeric" }} | ${"Second Monthbis 1"}
    ${"2017-02-26"} | ${"en-u-ca-dangi"}   | ${{ month: "long", day: "numeric" }} | ${"Second Month 1"}
    ${"2017-02-26"} | ${"en-u-ca-dangi"}   | ${{ year: "numeric" }}               | ${"2017(ding-you)"}
    ${"2024-07-10"} | ${"en-u-ca-chinese"} | ${{ dateStyle: "full" }}             | ${"Wednesday, Sixth Month 5, 2024(jia-chen)"}
  `(
    "formatDate prints $iso in $locale with $options as '$expected'",
    ({
      iso,
      locale,
      options,
      expected,
    }: {
      iso: string;
      locale: string;
      options: Options;
      expected: string;
    }) => {
      expect(formatDate(iso, locale, options)).toBe(expected);
    },
  );

  describe.each`
    calendar
    ${"chinese"}
    ${"dangi"}
  `(
    "the locale matrix in $calendar",
    ({ calendar }: { calendar: Calendar }) => {
      it.each`
        locale
        ${MustTestLocales.enUS}
        ${MustTestLocales.enGB}
        ${MustTestLocales.deDE}
        ${MustTestLocales.frFR}
        ${MustTestLocales.esES}
        ${MustTestLocales.itIT}
        ${MustTestLocales.ptPT}
        ${MustTestLocales.svSE}
        ${MustTestLocales.isIS}
        ${MustTestLocales.zhCN}
        ${MustTestLocales.zhTW}
        ${MustTestLocales.jaJP}
        ${MustTestLocales.koKR}
        ${MustTestLocales.arSA}
        ${MustTestLocales.heIL}
        ${MustTestLocales.ruRU}
        ${MustTestLocales.trTR}
        ${MustTestLocales.faIR}
        ${MustTestLocales.thTH}
        ${MustTestLocales.arEG}
        ${MustTestLocales.fiFI}
        ${MustTestLocales.ptBR}
        ${MustTestLocales.hyAM}
        ${MustTestLocales.viVN}
        ${MustTestLocales.myMM}
        ${MustTestLocales.loLA}
        ${MustTestLocales.kmKH}
        ${MustTestLocales.boCN}
        ${MustTestLocales.boIN}
        ${MustTestLocales.bnBD}
        ${MustTestLocales.msMY}
        ${MustTestLocales.idID}
        ${MustTestLocales.hiIN}
        ${MustTestLocales.neNP}
        ${MustTestLocales.guIN}
        ${MustTestLocales.paIN}
        ${MustTestLocales.jvID}
      `(
        "prints GMT's fields in $locale for every option set and every row",
        ({ locale }: { locale: string }) => {
          const tag = `${locale}-u-ca-${calendar}`;
          const rows = MATRIX_ROWS.filter((row) => row.calendar === calendar);
          expect(rows.length).toBeGreaterThan(0);
          for (const row of rows) {
            for (const options of DATE_OPTION_SETS) {
              const actual = formatDate(row.iso, tag, options);
              expect(actual, `${row.iso} ${JSON.stringify(options)}`).toBe(
                expectedText(row, tag, options),
              );
              const printsMonthOrDay =
                options.year === undefined || options.dateStyle !== undefined;
              if (printsMonthOrDay && !hostAgrees(row)) {
                const hostText = normalizeDateTime(
                  new Intl.DateTimeFormat(tag, {
                    ...options,
                    timeZone: "UTC",
                  }).format(msOf(`${row.iso}T00:00:00Z`)),
                );
                expect(
                  actual,
                  `${row.iso} is not the host's own text`,
                ).not.toBe(hostText);
              }
            }
            for (const zone of ZONES) {
              const options: Options = {
                year: "numeric",
                month: "long",
                day: "numeric",
                hour: "numeric",
                minute: "numeric",
                timeZoneName: "short",
              };
              expect(
                formatZonedDateTime(
                  `${row.iso}T10:30:00${zone.offset}[${zone.id}]`,
                  tag,
                  options,
                ),
                `${row.iso} ${zone.id}`,
              ).toBe(expectedText(row, tag, options, zone));
            }
          }
        },
      );
    },
  );
});

describe("ranges of chinese or dangi dates", () => {
  // Each end is the host's own words for GMT's fields (read from the host: dangi 2017-02-28 is
  // "Second Month 2", 2017-02-24 "First Month 28"). Dangi 2017-02-25 is GMT's First Month 29.
  it.each`
    calendar     | from            | to              | locale               | expected
    ${"dangi"}   | ${"2017-02-25"} | ${"2017-02-27"} | ${"en-u-ca-dangi"}   | ${"First Month 29, 2017(ding-you) - Second Month 2, 2017(ding-you)"}
    ${"dangi"}   | ${"2017-02-26"} | ${"2017-02-26"} | ${"en-u-ca-dangi"}   | ${"Second Month 1, 2017(ding-you)"}
    ${"chinese"} | ${"1917-03-22"} | ${"1917-03-24"} | ${"en-u-ca-chinese"} | ${"Second Month 29, 1917(ding-si) - Second Monthbis 2, 1917(ding-si)"}
    ${"chinese"} | ${"2024-07-10"} | ${"2024-07-12"} | ${"en-u-ca-chinese"} | ${"Sixth Month 5, 2024(jia-chen) - Sixth Month 7, 2024(jia-chen)"}
  `(
    "formatDateRange of $from to $to in $locale is '$expected' ($calendar)",
    ({
      from,
      to,
      locale,
      expected,
    }: {
      from: string;
      to: string;
      locale: string;
      expected: string;
    }) => {
      expect(formatDateRange(from, to, locale, { dateStyle: "long" })).toBe(
        expected,
      );
    },
  );

  it("formatZonedRange of dangi dates keeps each end's real time of day", () => {
    expect(
      formatZonedRange(
        "2017-02-25T10:00:00+09:00[Asia/Seoul]",
        "2017-02-27T10:00:00+09:00[Asia/Seoul]",
        "en-u-ca-dangi",
        { dateStyle: "long", timeStyle: "short" },
      ),
    ).toBe(
      "First Month 29, 2017(ding-you) at 10:00 AM - Second Month 2, 2017(ding-you) at 10:00 AM",
    );
  });
});

describe("the other format functions on a chinese or dangi date", () => {
  it("formatDateToParts names the month and day the host's way and keeps the weekday", () => {
    expect(
      formatDateToParts("2017-02-26", "en-u-ca-dangi", { dateStyle: "full" }),
    ).toEqual([
      { type: "weekday", value: "Sunday" },
      { type: "literal", value: ", " },
      { type: "month", value: "Second Month" },
      { type: "literal", value: " " },
      { type: "day", value: "1" },
      { type: "literal", value: ", " },
      { type: "relatedYear", value: "2017" },
      { type: "literal", value: "(" },
      { type: "yearName", value: "ding-you" },
      { type: "literal", value: ")" },
    ]);
  });

  it.each`
    name            | text
    ${"formatUnix"} | ${formatUnix("1488110400000", "en-u-ca-dangi", { dateStyle: "full", epochUnit: "milliseconds", timeZone: "UTC" })}
    ${"formatUtc"}  | ${formatUtc("2017-02-26T12:00:00Z", "en-u-ca-dangi", { dateStyle: "full" })}
  `(
    "$name prints the same text as formatDate",
    ({ text }: { text: string }) => {
      expect(text).toBe("Sunday, Second Month 1, 2017(ding-you)");
    },
  );

  // ECMA-402 FormatDateTimePattern: a format with no year, month or day never reads the calendar.
  it("formatTime is the plain time in a chinese locale", () => {
    expect(formatTime("12:30:00", "zh-u-ca-chinese")).toBe("12:30:00");
  });

  it("formatDateTime with only a time prints the time", () => {
    expect(
      formatDateTime("2027-02-06T10:30:00", "en-u-ca-chinese", {
        hour: "numeric",
        minute: "numeric",
      }),
    ).toBe("10:30 AM");
  });

  it("formatDateTime with only a weekday prints the weekday of the real date", () => {
    expect(
      formatDateTime("2027-02-06T10:30:00", "en-u-ca-chinese", {
        weekday: "long",
      }),
    ).toBe("Saturday");
  });

  it("formatDate in the gregory calendar is untouched on a date the host reads differently", () => {
    expect(formatDate("2027-02-06", "en-US")).toBe("2/6/2027");
  });
});

// Slice 4 audit: the format functions the blocks above leave out, in a CJK and a non-CJK locale,
// on dates where the host reads another day (dangi 2017-02-26 is the host's First Month 30; chinese
// 1917-03-23 is the host's Third Month 1) and on the leap month. Literals read from Node v26.12.1
// (ICU 78.3) with the month and day named by host dates of GMT's month code and day.
describe("every date-printing format function on a differing date", () => {
  it.each`
    locale               | iso             | expected
    ${"en-u-ca-dangi"}   | ${"2017-02-26"} | ${"Second Month 1, 2017(ding-you) at 10:30 AM"}
    ${"zh-u-ca-dangi"}   | ${"2017-02-26"} | ${"2017丁酉年二月初一 10:30"}
    ${"ko-u-ca-dangi"}   | ${"2017-02-26"} | ${"정유년 2월 1일 오전 10:30"}
    ${"ja-u-ca-dangi"}   | ${"2017-02-26"} | ${"丁酉年二月一日 10:30"}
    ${"he-u-ca-dangi"}   | ${"2017-02-26"} | ${"2017(ding-you) M02 1 בשעה 10:30"}
    ${"en-u-ca-chinese"} | ${"1917-03-23"} | ${"Second Monthbis 1, 1917(ding-si) at 10:30 AM"}
    ${"zh-u-ca-chinese"} | ${"1917-03-23"} | ${"1917丁巳年闰二月初一 10:30"}
    ${"ko-u-ca-chinese"} | ${"1917-03-23"} | ${"정사년 윤2월 1일 오전 10:30"}
    ${"he-u-ca-chinese"} | ${"1917-03-23"} | ${"1917(ding-si) M02bis 1 בשעה 10:30"}
  `(
    "formatCalendar, formatCalendarUnix, formatCalendarUtc and formatCalendarZoned of $iso in $locale are '$expected'",
    ({
      locale,
      iso,
      expected,
    }: {
      locale: string;
      iso: string;
      expected: string;
    }) => {
      expect(
        formatCalendar(`${iso}T10:30:00`, locale, {
          reference: "2020-01-01T00:00:00",
        }),
      ).toBe(expected);
      expect(
        formatCalendarUnix(msOf(`${iso}T10:30:00Z`), locale, {
          reference: msOf("2020-01-01T00:00:00Z"),
          epochUnit: "milliseconds",
          timeZone: "UTC",
        }),
      ).toBe(expected);
      expect(
        formatCalendarUtc(`${iso}T10:30:00Z`, locale, {
          reference: "2020-01-01T00:00:00Z",
        }),
      ).toBe(expected);
      expect(
        formatCalendarZoned(`${iso}T10:30:00+00:00[UTC]`, locale, {
          reference: "2020-01-01T00:00:00+00:00[UTC]",
        }),
      ).toBe(expected);
    },
  );

  it.each`
    locale               | iso             | expected
    ${"zh-u-ca-dangi"}   | ${"2017-02-26"} | ${"2017丁酉年二月初一"}
    ${"ko-u-ca-chinese"} | ${"1917-03-23"} | ${"정사년 윤2월 1일"}
  `(
    "formatDateTimeToParts and formatZonedToParts of $iso in $locale join to '$expected'",
    ({
      locale,
      iso,
      expected,
    }: {
      locale: string;
      iso: string;
      expected: string;
    }) => {
      const plain = formatDateTimeToParts(`${iso}T10:30:00`, locale, {
        dateStyle: "long",
      })
        .map((part) => part.value)
        .join("");
      const zoned = formatZonedToParts(`${iso}T10:30:00+00:00[UTC]`, locale, {
        dateStyle: "long",
      })
        .map((part) => part.value)
        .join("");
      expect(plain).toBe(expected);
      expect(zoned).toBe(expected);
    },
  );

  it("formatDateTimeToParts of a dangi date types the month and day parts", () => {
    expect(
      formatDateTimeToParts("2017-02-26T10:30:00", "he-u-ca-dangi", {
        dateStyle: "long",
      }),
    ).toEqual([
      { type: "relatedYear", value: "2017" },
      { type: "literal", value: "(" },
      { type: "yearName", value: "ding-you" },
      { type: "literal", value: ") " },
      { type: "month", value: "M02" },
      { type: "literal", value: " " },
      { type: "day", value: "1" },
    ]);
  });

  it.each`
    locale               | from            | to              | expected
    ${"zh-u-ca-dangi"}   | ${"2017-02-25"} | ${"2017-02-27"} | ${"2017丁酉年正月廿九 - 2017丁酉年二月初二"}
    ${"ko-u-ca-dangi"}   | ${"2017-02-25"} | ${"2017-02-27"} | ${"정유년 1월 29일 - 정유년 2월 2일"}
    ${"ja-u-ca-dangi"}   | ${"2017-02-25"} | ${"2017-02-27"} | ${"丁酉年正月29日～丁酉年二月2日"}
    ${"he-u-ca-dangi"}   | ${"2017-02-25"} | ${"2017-02-27"} | ${"2017(ding-you) M01 29 - 2017(ding-you) M02 2"}
    ${"zh-u-ca-chinese"} | ${"1917-03-22"} | ${"1917-03-24"} | ${"1917丁巳年二月廿九 - 1917丁巳年闰二月初二"}
    ${"ko-u-ca-chinese"} | ${"1917-03-22"} | ${"1917-03-24"} | ${"정사년 2월 29일 - 정사년 윤2월 2일"}
    ${"he-u-ca-chinese"} | ${"1917-03-22"} | ${"1917-03-24"} | ${"1917(ding-si) M02 29 - 1917(ding-si) M02bis 2"}
  `(
    "formatDateRange of $from to $to in $locale falls back to two dates: '$expected'",
    ({
      locale,
      from,
      to,
      expected,
    }: {
      locale: string;
      from: string;
      to: string;
      expected: string;
    }) => {
      expect(formatDateRange(from, to, locale, { dateStyle: "long" })).toBe(
        expected,
      );
    },
  );

  it.each`
    locale               | from            | to              | expected
    ${"en-u-ca-chinese"} | ${"1917-03-22"} | ${"1917-03-24"} | ${"Second Month 29, 1917(ding-si) at 10:00 AM - Second Monthbis 2, 1917(ding-si) at 10:00 AM"}
    ${"zh-u-ca-dangi"}   | ${"2017-02-25"} | ${"2017-02-27"} | ${"2017丁酉年正月廿九 10:00-2017丁酉年二月初二 10:00"}
    ${"ko-u-ca-dangi"}   | ${"2017-02-25"} | ${"2017-02-27"} | ${"정유년 1월 29일 오전 10:00 - 정유년 2월 2일 오전 10:00"}
    ${"ja-u-ca-dangi"}   | ${"2017-02-25"} | ${"2017-02-27"} | ${"丁酉年正月29日 10:00～丁酉年二月2日 10:00"}
  `(
    "formatDateTimeRange of $from to $to in $locale falls back to two dates: '$expected'",
    ({
      locale,
      from,
      to,
      expected,
    }: {
      locale: string;
      from: string;
      to: string;
      expected: string;
    }) => {
      expect(
        formatDateTimeRange(`${from}T10:00:00`, `${to}T10:00:00`, locale, {
          dateStyle: "long",
          timeStyle: "short",
        }),
      ).toBe(expected);
    },
  );
});

// A month is 29 or 30 days, so two short months in a row put a day 30 more than 40 days from any
// fixed starting day: the day search must go on until it finds one, and a miss is never kept.
describe("a day 30, a month the host names only far from 1900", () => {
  it.each`
    calendar     | iso             | expected
    ${"chinese"} | ${"2012-09-15"} | ${"Saturday, Seventh Month 30, 2012(ren-chen)"}
  `(
    "formatDate prints $calendar $iso as '$expected' on a fresh cache",
    ({
      calendar,
      iso,
      expected,
    }: {
      calendar: Calendar;
      iso: string;
      expected: string;
    }) => {
      expect(
        formatDate(iso, `en-u-ca-${calendar}`, { dateStyle: "full" }),
      ).toBe(expected);
    },
  );

  it.each`
    calendar     | iso
    ${"chinese"} | ${"1917-05-20"}
    ${"chinese"} | ${"2018-11-07"}
    ${"chinese"} | ${"2030-02-02"}
    ${"chinese"} | ${"1602-03-01"}
    ${"chinese"} | ${"1632-01-23"}
    ${"dangi"}   | ${"1602-03-01"}
  `(
    "formatDate prints $calendar $iso as the host's words for GMT's fields",
    ({ calendar, iso }: { calendar: Calendar; iso: string }) => {
      const row = {
        calendar,
        iso,
        ...lunisolarFieldsOf(
          {
            year: Number(iso.slice(0, 4)),
            month: Number(iso.slice(5, 7)),
            day: Number(iso.slice(8, 10)),
          },
          calendar,
        ),
      } as unknown as LunisolarFieldsRow;
      const options = { dateStyle: "long" } as const;
      const text = formatDate(iso, `en-u-ca-${calendar}`, options);
      expect(text).not.toBe("");
      expect(text).toBe(expectedText(row, `en-u-ca-${calendar}`, options));
    },
  );
});

// The host's year can sit later than GMT's far from today: the host reads related year 70381 on
// +070381-12-01, not on June 1 of that ISO year, so the year twin is searched over the ISO year and
// the next. Where the host cannot write any date of a year (its ICU4C throws for most dates from
// about +070784), the text is the empty string.
describe("a date far from today, whose host year is not at June 1", () => {
  it.each`
    calendar     | iso                | expected
    ${"chinese"} | ${"+070381-05-21"} | ${"Fourth Month 22, 70381(xin-you)"}
    ${"dangi"}   | ${"+070381-05-21"} | ${"Fourth Month 22, 70381(xin-you)"}
    ${"chinese"} | ${"+248977-08-25"} | ${"Seventh Month 24, 248977(ding-you)"}
    ${"dangi"}   | ${"+248977-08-25"} | ${"Seventh Month 24, 248977(ding-you)"}
  `(
    "formatDate prints $calendar $iso as '$expected'",
    ({
      calendar,
      iso,
      expected,
    }: {
      calendar: Calendar;
      iso: string;
      expected: string;
    }) => {
      expect(
        formatDate(iso, `en-u-ca-${calendar}`, { dateStyle: "long" }),
      ).toBe(expected);
    },
  );

  // Node's ICU4C throws for every date of ISO years 99999 to 100001 (probed day by day), so no date
  // of related year 100000 can be written there: the text is "", not a wrong year. Firefox 155 and
  // Mac WebKit 26.6 write dates of that year, so there the text is GMT's fields.
  it.each`
    calendar
    ${"chinese"}
    ${"dangi"}
  `(
    "formatDate prints $calendar +100000-06-01 as GMT's fields, or '' where the host cannot write its year",
    ({ calendar }: { calendar: Calendar }) => {
      const first = msOf("+100000-01-01T12:00:00Z");
      const hostWritesYear = Array.from({ length: 150 }, (_, at) => at).some(
        (at) => {
          try {
            return hostReadingAt(calendar, first + at * 5 * DAY).startsWith(
              "100000|M",
            );
          } catch {
            return false;
          }
        },
      );
      expect(
        formatDate("+100000-06-01", `en-u-ca-${calendar}`, {
          dateStyle: "long",
        }),
      ).toBe(hostWritesYear ? "Fifth Month 4, 100000(geng-zi)" : "");
    },
  );
});

describe("a sweep of chinese and dangi dates prints GMT's month and day", () => {
  const numeric = {
    year: "numeric",
    month: "numeric",
    day: "numeric",
  } as const;
  const textOf = (calendar: Calendar, iso: string): string =>
    formatDate(iso, `en-u-ca-${calendar}-nu-latn`, numeric);
  /** `N` or `Nbis` and the day, as the numeric `en` pattern prints them (`7/30/2012(ren-chen)`). */
  const monthAndDay = (text: string): string | null => {
    const found = /^(\d+)(bis)?\/(\d+)\//.exec(text);
    return found === null
      ? null
      : `M${found[1]?.padStart(2, "0")}${found[2] ? "L" : ""}|${found[3]}`;
  };
  const fieldsOf = (calendar: Calendar, iso: string): string => {
    const f = lunisolarFieldsOf(
      {
        year: Number(iso.slice(0, 4)),
        month: Number(iso.slice(5, 7)),
        day: Number(iso.slice(8, 10)),
      },
      calendar,
    );
    return `${f.monthCode}|${f.day}`;
  };

  /** The host's month code and day of an epoch day, read in its numeric `en` pattern. */
  const readers = new Map<Calendar, Intl.DateTimeFormat>();
  const hostMonthAndDay = (calendar: Calendar, epochDay: number): string => {
    let reader = readers.get(calendar);
    if (reader === undefined) {
      reader = new Intl.DateTimeFormat(`en-u-ca-${calendar}-nu-latn`, {
        timeZone: "UTC",
        month: "numeric",
        day: "numeric",
      });
      readers.set(calendar, reader);
    }
    const parts = reader.formatToParts(epochDay * DAY + DAY / 2);
    const month = /^(\d+)(bis)?$/.exec(
      parts.find((part) => part.type === "month")?.value ?? "",
    );
    const day = parts.find((part) => part.type === "day")?.value ?? "";
    return `M${month?.[1]?.padStart(2, "0")}${month?.[2] ? "L" : ""}|${day}`;
  };

  // Every day from 1900 to 2100, in 10-year blocks so each test stays under 0.3 s. A day where the
  // host's own reading is GMT's prints the host's text, so only the days where the two differ
  // (the host's own tables disagree with GMT's) are printed, each through formatDate.
  it.each`
    calendar     | from
    ${"chinese"} | ${1900}
    ${"chinese"} | ${1910}
    ${"chinese"} | ${1920}
    ${"chinese"} | ${1930}
    ${"chinese"} | ${1940}
    ${"chinese"} | ${1950}
    ${"chinese"} | ${1960}
    ${"chinese"} | ${1970}
    ${"chinese"} | ${1980}
    ${"chinese"} | ${1990}
    ${"chinese"} | ${2000}
    ${"chinese"} | ${2010}
    ${"chinese"} | ${2020}
    ${"chinese"} | ${2030}
    ${"chinese"} | ${2040}
    ${"chinese"} | ${2050}
    ${"chinese"} | ${2060}
    ${"chinese"} | ${2070}
    ${"chinese"} | ${2080}
    ${"chinese"} | ${2090}
    ${"dangi"}   | ${1900}
    ${"dangi"}   | ${1910}
    ${"dangi"}   | ${1920}
    ${"dangi"}   | ${1930}
    ${"dangi"}   | ${1940}
    ${"dangi"}   | ${1950}
    ${"dangi"}   | ${1960}
    ${"dangi"}   | ${1970}
    ${"dangi"}   | ${1980}
    ${"dangi"}   | ${1990}
    ${"dangi"}   | ${2000}
    ${"dangi"}   | ${2010}
    ${"dangi"}   | ${2020}
    ${"dangi"}   | ${2030}
    ${"dangi"}   | ${2040}
    ${"dangi"}   | ${2050}
    ${"dangi"}   | ${2060}
    ${"dangi"}   | ${2070}
    ${"dangi"}   | ${2080}
    ${"dangi"}   | ${2090}
  `(
    "every day of $from to $from + 10 years in $calendar prints text whose month and day are GMT's",
    ({ calendar, from }: { calendar: Calendar; from: number }) => {
      const wrong: string[] = [];
      const first = Math.floor(msOf(`${from}-01-01T00:00:00Z`) / DAY);
      const last = Math.floor(msOf(`${from + 10}-01-01T00:00:00Z`) / DAY);
      for (let day = first; day < last; day++) {
        const date = isoOfEpochDay(day);
        const f = lunisolarFieldsOf(date, calendar);
        const gmt = `${f.monthCode}|${f.day}`;
        if (hostMonthAndDay(calendar, day) === gmt) {
          continue;
        }
        const iso = isoOfMs(day * DAY);
        if (monthAndDay(textOf(calendar, iso)) !== gmt) {
          wrong.push(iso);
        }
      }
      expect(wrong).toEqual([]);
    },
  );

  // A sample across the years 1 to 9999, and years far out where the host's year sits later than
  // GMT's (+070381, +150000: the host writes only part of that year, +248977).
  it.each`
    calendar
    ${"chinese"}
    ${"dangi"}
  `(
    "a sample across the years 1 to 9999 in $calendar prints text whose month and day are GMT's",
    ({ calendar }: { calendar: Calendar }) => {
      const wrong: string[] = [];
      for (let year = 1; year <= 9999; year += 111) {
        const iso = `${String(year).padStart(4, "0")}-${String(1 + (year % 12)).padStart(2, "0")}-${String(1 + (year % 28)).padStart(2, "0")}`;
        if (monthAndDay(textOf(calendar, iso)) !== fieldsOf(calendar, iso)) {
          wrong.push(iso);
        }
      }
      expect(wrong).toEqual([]);
    },
  );

  it.each`
    calendar     | iso
    ${"chinese"} | ${"+070381-05-21"}
    ${"chinese"} | ${"+150000-06-01"}
    ${"chinese"} | ${"+248977-08-25"}
    ${"dangi"}   | ${"+070381-05-21"}
    ${"dangi"}   | ${"+150000-06-01"}
    ${"dangi"}   | ${"+248977-08-25"}
  `(
    "a far date $iso in $calendar prints text whose month and day are GMT's, or '' where the host cannot write its year",
    ({ calendar, iso }: { calendar: Calendar; iso: string }) => {
      const text = textOf(calendar, iso);
      if (text === "") {
        return;
      }
      const f = lunisolarFieldsOf(
        {
          year: Number(iso.slice(0, 7)),
          month: Number(iso.slice(8, 10)),
          day: Number(iso.slice(11, 13)),
        },
        calendar,
      );
      expect(monthAndDay(text)).toBe(`${f.monthCode}|${f.day}`);
    },
  );
});

describe("a warm call", () => {
  afterEach(restoreHost);

  // formatting.md: a warm call costs one memoized lookup more than the fast path. The month and
  // day names of a date with no whole twin are kept per formatter, so after the first call a date
  // costs one host print (the year twin's), not three.
  it("prints a date with no whole twin through one host print after the first call", () => {
    const spy = misreadHost(without1917LeapMonth);
    const text = (): string =>
      formatDate("1917-03-23", "en-u-ca-chinese", { dateStyle: "long" });
    const first = text();
    spy.mockClear();
    expect(text()).toBe(first);
    expect(spy).toHaveBeenCalledTimes(1);
  });
});

describe("a range inside one chinese day", () => {
  it("formatDateRange of one date with no whole twin prints the date once", () => {
    expect(
      formatDateRange("1917-03-23", "1917-03-23", "en-u-ca-chinese", {
        dateStyle: "long",
      }),
    ).toBe("Second Monthbis 1, 1917(ding-si)");
  });

  it("formatZonedRange of one date with no whole twin prints the date once with the time range", () => {
    expect(
      formatZonedRange(
        "1917-03-23T10:00:00+08:00[Asia/Shanghai]",
        "1917-03-23T11:00:00+08:00[Asia/Shanghai]",
        "en-u-ca-chinese",
        { dateStyle: "long", timeStyle: "short" },
      ),
    ).toBe("Second Monthbis 1, 1917(ding-si), 10:00 - 11:00 AM");
  });
});

describe("the leap month marker and the month twins", () => {
  // UTS #35 Part 4 (Month Patterns) applies the leap pattern to the month field, so a leap
  // month's marker sits in the `month` part and in no other. Every language the host has.
  const LANGUAGES = Intl.DateTimeFormat.supportedLocalesOf(
    Array.from({ length: 26 * 26 }, (_, at) =>
      String.fromCharCode(97 + Math.floor(at / 26), 97 + (at % 26)),
    ),
  );

  it("the host has many languages to sweep", () => {
    expect(LANGUAGES.length).toBeGreaterThan(50);
  });

  // The year, the day and every literal are the same for a leap month and an ordinary one; only the
  // month part differs, in each date style.
  it.each`
    style
    ${"full"}
    ${"long"}
    ${"medium"}
    ${"short"}
  `(
    "a leap month's marker is in the month part only, in every host language, dateStyle $style (chinese 2023, M02L day 1 and M02 day 1)",
    ({ style }: { style: "full" | "long" | "medium" | "short" }) => {
      const parts = (language: string, iso: string) =>
        new Intl.DateTimeFormat(`${language}-u-ca-chinese`, {
          dateStyle: style,
          timeZone: "UTC",
        }).formatToParts(msOf(`${iso}T12:00:00Z`));
      const valuesOf = (list: Intl.DateTimeFormatPart[], type: string) =>
        list.filter((part) => part.type === type).map((part) => part.value);
      const misplaced: string[] = [];
      for (const language of LANGUAGES) {
        const leap = parts(language, "2023-03-22");
        const ordinary = parts(language, "2023-02-20");
        for (const type of [
          "relatedYear",
          "yearName",
          "year",
          "day",
          "literal",
        ]) {
          if (
            valuesOf(leap, type).join("\u0000") !==
            valuesOf(ordinary, type).join("\u0000")
          ) {
            misplaced.push(`${language} ${type}`);
          }
        }
        if (
          valuesOf(leap, "month").join("") ===
          valuesOf(ordinary, "month").join("")
        ) {
          misplaced.push(`${language} month`);
        }
      }
      expect(misplaced).toEqual([]);
    },
  );
});
