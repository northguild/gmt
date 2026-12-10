import {
  LUNISOLAR_ADD_ROWS,
  LUNISOLAR_UNTIL_ROWS,
} from "../../test/lunisolarRows";
import { Temporal } from "../temporal";
import { calendarDateAdd, calendarDateUntil } from "./calendarDateArithmetic";

// The rows are the engine's shared rows (native Temporal values checked against Intl era/monthCode
// §4.1.18 and §4.1.19); here they run through the wrappers every public date function uses.
describe("calendarDateAdd, lunisolar", () => {
  it.each(LUNISOLAR_ADD_ROWS)(
    "$calendar $start plus $label ($overflow)",
    ({ calendar, start, duration, overflow, expected }) => {
      const date = Temporal.PlainDate.from(start).withCalendar(calendar);
      if (expected === "RangeError") {
        expect(() => calendarDateAdd(date, duration, overflow)).toThrow(
          RangeError,
        );
        return;
      }
      const result = calendarDateAdd(date, duration, overflow);
      expect(result.calendarId).toBe(calendar);
      expect(result.withCalendar("iso8601").toString()).toBe(expected);
    },
  );
});

describe("calendarDateUntil, lunisolar", () => {
  it.each(LUNISOLAR_UNTIL_ROWS)(
    "$calendar $one to $two by $largestUnit: $label",
    ({ calendar, one, two, largestUnit, expected }) => {
      expect(
        calendarDateUntil(
          Temporal.PlainDate.from(one).withCalendar(calendar),
          Temporal.PlainDate.from(two).withCalendar(calendar),
          largestUnit,
        ),
      ).toEqual(expected);
    },
  );
});
