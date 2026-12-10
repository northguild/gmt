import { CALENDAR_FIELD_ROWS } from "../../test/calendarFieldRows";
import { NON_STRINGS } from "../../test/nonStrings";
import { parseMonthCodeFromCalendarDate } from "./parseMonthCodeFromCalendarDate";

describe("parseMonthCodeFromCalendarDate", () => {
  it.each(CALENDAR_FIELD_ROWS)("reads the month code of $date", (row) => {
    expect(parseMonthCodeFromCalendarDate(row.date)).toBe(row.monthCode);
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
    expect(parseMonthCodeFromCalendarDate(value)).toBe(row?.monthCode);
  });

  it.each`
    value
    ${"invalid"}
    ${""}
    ${"2024-02-30[u-ca=japanese]"}
    ${"2024-03-20[u-ca=chinese]"}
    ${"2024-03-20[u-ca=dangi]"}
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
    expect(parseMonthCodeFromCalendarDate(value)).toBe("");
  });

  it.each(NON_STRINGS)(
    "returns '' and does not throw for %s",
    (_kind, make) => {
      expect(parseMonthCodeFromCalendarDate(make() as string)).toBe("");
    },
  );
});
