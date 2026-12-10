import { CALENDAR_FIELD_ROWS } from "../../test/calendarFieldRows";
import { LUNISOLAR_FIELD_ROWS } from "../../test/lunisolarRows";
import { NON_STRINGS } from "../../test/nonStrings";
import { parseDayFromCalendarDate } from "./parseDayFromCalendarDate";

describe("parseDayFromCalendarDate", () => {
  it.each(CALENDAR_FIELD_ROWS)("reads the day of month of $date", (row) => {
    expect(parseDayFromCalendarDate(row.date)).toBe(row.day);
  });

  // Chinese and dangi are read by GMT's own engine (Intl era/monthCode §1.1 Table 1: no era), so
  // every host gives the same answer. Rows: native Temporal, in test/lunisolarRows.ts.
  it.each(LUNISOLAR_FIELD_ROWS)("reads the day of $iso in $calendar", (row) => {
    expect(parseDayFromCalendarDate(`${row.iso}[u-ca=${row.calendar}]`)).toBe(
      String(row.day),
    );
  });

  it.each`
    value                                     | like
    ${"2024-03-20T14:30[u-ca=japanese]"}      | ${"2024-03-20[u-ca=japanese]"}
    ${"2024-03-20[!u-ca=japanese]"}           | ${"2024-03-20[u-ca=japanese]"}
    ${"2024-03-20[u-ca=JAPANESE]"}            | ${"2024-03-20[u-ca=japanese]"}
    ${"2024-03-20[u-ca=ethiopic-amete-alem]"} | ${"2024-03-20[u-ca=ethioaa]"}
    ${"2024-03-20[u-ca=iso8601]"}             | ${"2024-03-20"}
    ${"2024-03-20[u-ca=ISO8601]"}             | ${"2024-03-20"}
  `("reads '$value' as it reads $like", ({ value, like }) => {
    const row = CALENDAR_FIELD_ROWS.find((r) => r.date === like);
    expect(row).toBeDefined();
    expect(parseDayFromCalendarDate(value)).toBe(row?.day);
  });

  it.each`
    value
    ${"invalid"}
    ${""}
    ${"2024-02-30[u-ca=japanese]"}
    ${"2024-03-20[u-ca=islamic-rgsa]"}
    ${"2024-03-20[u-ca=islamic]"}
    ${"2024-03-20[u-ca=gregorian]"}
    ${"2024-03-20[Asia/Tokyo][u-ca=japanese]"}
    ${"2024-03-20T14:30+09:00[u-ca=japanese]"}
    ${"2024-03-20[u-ca=japanese][u-ca=japanese]"}
    ${"20240320[u-ca=japanese]"}
    ${"+275760-09-14[u-ca=persian]"}
    ${"-271821-04-18[u-ca=persian]"}
    ${"2024-03-20T23:59:60[u-ca=japanese]"}
  `("returns '' for '$value'", ({ value }) => {
    expect(parseDayFromCalendarDate(value)).toBe("");
  });

  it.each(NON_STRINGS)(
    "returns '' and does not throw for %s",
    (_kind, make) => {
      expect(parseDayFromCalendarDate(make() as string)).toBe("");
    },
  );
});
