import { describe, expect, it } from "vitest";
import { NANAKSHAHI_CALENDAR } from "../../internal/computedCalendar/nanakshahi";
import { epochDayOfDate } from "../../internal/epochDay";
import { Temporal } from "../../internal/temporal";
import { nanakshahiOracleCore } from "./nanakshahiCore";
import { nanakshahiRows } from "./nanakshahiRows";
import { describeCalendarOracle } from "./oracle";

describeCalendarOracle("nanakshahi", {
  ...nanakshahiOracleCore,
  rows: nanakshahiRows,
});

describe("Nanakshahi oracle row count", () => {
  it("has 45 rows", () => {
    expect(nanakshahiRows).toHaveLength(45);
  });
});

/**
 * The twelve month starts, Chet first, as printed in Pal Singh Purewal's month starts, "fixed and
 * stay the same every year":
 * https://web.archive.org/web/20161123090331/http://www.purewal.biz/fixed_sangrand_dates.pdf
 */
const PRINTED_STARTS = `
  14 March
  14 April
  15 May
  15 June
  16 July
  16 August
  15 September
  15 October
  14 November
  14 December
  13 January
  12 February
`;

const GREGORIAN_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** The printed starts that fall in the Gregorian year `gregorian`, earliest first. */
function startsIn(
  gregorian: number,
): { month: number; date: Temporal.PlainDate }[] {
  return PRINTED_STARTS.trim()
    .split("\n")
    .map((line, index) => {
      const [day, name] = line.trim().split(" ");

      return {
        month: index + 1,
        date: Temporal.PlainDate.from({
          year: gregorian,
          month: GREGORIAN_MONTHS.indexOf(name) + 1,
          day: Number(day),
        }),
      };
    })
    .sort((a, b) => Temporal.PlainDate.compare(a.date, b.date));
}

describe("the Nanakshahi core against the printed month starts", () => {
  // A second method that shares no code with the core: the month is the last printed start on or
  // before the date, and the day is the distance from it.
  // The rows reach past the years scanned below, so the same method reads each of them too.
  it("agrees on every oracle row", () => {
    const mismatches = nanakshahiRows.filter(({ iso, fields }) => {
      const date = Temporal.PlainDate.from(iso);
      const start = [...startsIn(date.year - 1), ...startsIn(date.year)]
        .filter((s) => Temporal.PlainDate.compare(s.date, date) <= 0)
        .at(-1)!;
      const beforeNewYear =
        date.month < 3 || (date.month === 3 && date.day < 14);

      return (
        fields.year !== date.year - (beforeNewYear ? 1469 : 1468) ||
        Number(fields.monthCode.slice(1)) !== start.month ||
        fields.day !== date.since(start.date, { largestUnit: "day" }).days + 1
      );
    });

    expect(mismatches).toEqual([]);
  });

  it("agrees on every day of 1890 to 2110", () => {
    const mismatches: string[] = [];
    let days = 0;
    let date = Temporal.PlainDate.from("1890-01-01");
    let starts: ReturnType<typeof startsIn> = [];
    let next = 0;
    while (date.year <= 2110) {
      // On 1 January, and on the first day, take the starts of this year and the one before.
      if (days === 0 || date.dayOfYear === 1) {
        starts = [...startsIn(date.year - 1), ...startsIn(date.year)];
        next = 0;
      }
      while (
        next < starts.length &&
        Temporal.PlainDate.compare(starts[next].date, date) <= 0
      ) {
        next++;
      }
      const start = starts[next - 1];
      const day = date.since(start.date, { largestUnit: "day" }).days + 1;
      const beforeNewYear =
        date.month < 3 || (date.month === 3 && date.day < 14);
      const year = date.year - (beforeNewYear ? 1469 : 1468);
      const epochDay = epochDayOfDate(date);
      const core = NANAKSHAHI_CALENDAR.fieldsAt(epochDay);
      if (
        core.year !== year ||
        core.month !== start.month ||
        core.day !== day ||
        NANAKSHAHI_CALENDAR.epochDayOf(year, start.month, day) !== epochDay
      ) {
        mismatches.push(date.toString());
      }
      days++;
      date = date.add({ days: 1 });
    }

    expect(mismatches).toEqual([]);
    // 221 years, 53 of them leap.
    expect(days).toBe(80_718);
  });
});
