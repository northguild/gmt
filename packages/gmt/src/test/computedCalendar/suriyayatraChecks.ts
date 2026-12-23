/** The checks the Thai, Lao and Khmer lunar calendar cores share. */
import { describe, expect, it } from "vitest";
import { isoDateString, MAX_EPOCH_DAY } from "../../internal/epochDay";
import type {
  SuriyayatraCalendar,
  SuriyayatraFields,
} from "../../internal/computedCalendar/suriyayatra";

/** Days in 400 Gregorian years. */
const DAYS_PER_400_YEARS = 146_097;

/** Whether `next` is the day after `previous`: in its month, or day 1 of the month after. */
function follows(
  previous: SuriyayatraFields,
  next: SuriyayatraFields,
): boolean {
  if (next.year === previous.year && next.month === previous.month) {
    return (
      next.day === previous.day + 1 && next.dayOfYear === previous.dayOfYear + 1
    );
  }
  const lastOfYear = previous.month === previous.monthsInYear;
  if (lastOfYear && previous.dayOfYear !== previous.daysInYear) return false;
  return (
    next.dayOfYear === (lastOfYear ? 1 : previous.dayOfYear + 1) &&
    next.day === 1 &&
    previous.day === previous.daysInMonth &&
    next.month === (lastOfYear ? 1 : previous.month + 1) &&
    next.year === previous.year + (lastOfYear ? 1 : 0)
  );
}

export function describeSuriyayatraCalendar(
  calendar: SuriyayatraCalendar,
  { firstYear, lastYear }: { firstYear: number; lastYear: number },
): void {
  const first = calendar.firstEpochDay;

  describe("every day of the first 400 years", () => {
    const blocks = [0, 1, 2, 3].map((block) => ({
      start: first + Math.floor((block * DAYS_PER_400_YEARS) / 4),
      end: first + Math.floor(((block + 1) * DAYS_PER_400_YEARS) / 4),
    }));

    it.each(blocks)(
      "from epoch day $start to $end follows the day before and reads back",
      ({ start, end }) => {
        const problems: string[] = [];
        let previous = calendar.fieldsAt(start);
        for (let day = start; day <= end; day++) {
          const fields = calendar.fieldsAt(day);
          const month = calendar.ordinalOfMonthCode(
            fields.year,
            fields.monthCode,
            "reject",
          );
          if (
            month !== fields.month ||
            calendar.epochDayOf(fields.year, month, fields.day) !== day
          ) {
            problems.push(`${isoDateString(day)} does not read back`);
          }
          if (day > start && !follows(previous, fields)) {
            problems.push(`${isoDateString(day)} does not follow`);
          }
          previous = fields;
        }
        expect(problems).toEqual([]);
      },
    );
  });

  describe("balanceMonth and monthsBetween", () => {
    it.each`
      from             | why
      ${firstYear}     | ${"the start of the range"}
      ${lastYear - 59} | ${"the end of the range"}
    `(
      "agree with a month-by-month walk over 60 years from $from, $why",
      ({ from }) => {
        const months: { year: number; month: number }[] = [];
        for (let year = from; year < from + 60; year++) {
          const newYear = calendar.epochDayOf(year, 1, 1);
          const inYear = calendar.fieldsAt(newYear).monthsInYear;
          for (let month = 1; month <= inYear; month++) {
            months.push({ year, month });
          }
        }
        const problems: string[] = [];
        const ends = [0, months.length - 1];
        for (const anchor of ends) {
          const start = months[anchor];
          months.forEach((target, index) => {
            const count = index - anchor;
            const balanced = calendar.balanceMonth(
              start.year,
              start.month + count,
            );
            const between = calendar.monthsBetween(
              start.year,
              start.month,
              target.year,
              target.month,
            );
            if (
              balanced.year !== target.year ||
              balanced.month !== target.month ||
              between !== count
            ) {
              problems.push(`${start.year} ${start.month} + ${count}`);
            }
          });
        }
        expect(problems).toEqual([]);
      },
    );
  });

  describe("range", () => {
    it("reads and refuses on the calendar's own range", () => {
      expect(calendar.lastEpochDay).toBe(MAX_EPOCH_DAY);
      expect(() => calendar.fieldsAt(first - 1)).toThrow(RangeError);
      expect(() => calendar.fieldsAt(MAX_EPOCH_DAY + 1)).toThrow(RangeError);
    });

    it("reads +275760-09-13 as M08 19 of a 355-day year", () => {
      expect(calendar.fieldsAt(MAX_EPOCH_DAY)).toMatchObject({
        year: lastYear,
        monthCode: "M08",
        day: 19,
        daysInYear: 355,
        moonPhase: "waning",
        fortnightDay: 4,
      });
    });
  });
}
