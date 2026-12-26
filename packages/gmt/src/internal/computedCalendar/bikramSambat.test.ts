import { describe, expect, it } from "vitest";
import { bikramSambatOracleCore } from "../../test/computedCalendar/bikramSambatCore";
import {
  bikramSambatJudgmentRows,
  bikramSambatOfficialRows,
} from "../../test/computedCalendar/bikramSambatRows";
import {
  describeCalendarOracle,
  epochDayOfIso,
} from "../../test/computedCalendar/oracle";
import { isoWeekdayOf } from "../epochDay";
import { BIKRAM_SAMBAT } from "./bikramSambat";

describeCalendarOracle("bikram sambat", {
  ...bikramSambatOracleCore,
  rows: [...bikramSambatOfficialRows, ...bikramSambatJudgmentRows],
});

const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

describe("BIKRAM_SAMBAT", () => {
  it.each`
    iso             | weekday
    ${"1967-08-01"} | ${"Tuesday"}
    ${"1967-08-11"} | ${"Friday"}
    ${"1978-05-18"} | ${"Thursday"}
    ${"1978-05-21"} | ${"Sunday"}
    ${"1978-05-23"} | ${"Tuesday"}
    ${"1979-01-18"} | ${"Thursday"}
    ${"1979-01-19"} | ${"Friday"}
    ${"1990-02-14"} | ${"Wednesday"}
    ${"1990-02-19"} | ${"Monday"}
    ${"1994-07-21"} | ${"Thursday"}
    ${"1994-07-25"} | ${"Monday"}
    ${"1994-07-26"} | ${"Tuesday"}
    ${"2005-05-25"} | ${"Wednesday"}
    ${"2005-06-01"} | ${"Wednesday"}
    ${"2005-06-06"} | ${"Monday"}
    ${"2010-03-18"} | ${"Thursday"}
    ${"2010-03-23"} | ${"Tuesday"}
    ${"2017-02-12"} | ${"Sunday"}
    ${"2017-02-13"} | ${"Monday"}
    ${"2017-02-20"} | ${"Monday"}
  `("$iso is the $weekday its judgment prints", ({ iso, weekday }) => {
    expect(WEEKDAYS[isoWeekdayOf(epochDayOfIso(iso)) - 1]).toBe(weekday);
  });

  // No official calendar covers 2084: these are the rule's month lengths.
  it("predicts the month lengths of 2084 from 2027-04-14", () => {
    expect(BIKRAM_SAMBAT.epochDayOf(2084, 1, 1)).toBe(
      epochDayOfIso("2027-04-14"),
    );
    expect(
      Array.from({ length: 12 }, (_, i) =>
        BIKRAM_SAMBAT.daysInMonth(2084, i + 1),
      ),
    ).toEqual([31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31]);
  });

  it("counts dayOfYear up by 1 from the first day of the range to the last", () => {
    const problems: number[] = [];
    let previous = BIKRAM_SAMBAT.fullFieldsAt(BIKRAM_SAMBAT.firstEpochDay);
    for (
      let day = BIKRAM_SAMBAT.firstEpochDay + 1;
      day <= BIKRAM_SAMBAT.lastEpochDay;
      day++
    ) {
      const next = BIKRAM_SAMBAT.fullFieldsAt(day);
      const expected = next.year === previous.year ? previous.dayOfYear + 1 : 1;
      if (next.dayOfYear !== expected) problems.push(day);
      previous = next;
    }
    expect(problems).toEqual([]);
  });
});
