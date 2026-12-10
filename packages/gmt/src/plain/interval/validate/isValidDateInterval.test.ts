import { isValidDateInterval } from "./isValidDateInterval";

describe("isValidDateInterval", () => {
  it.each`
    start           | end             | expected
    ${"2024-01-01"} | ${"2024-12-31"} | ${true}
    ${"2024-01-01"} | ${"2024-06-15"} | ${true}
    ${"2000-01-01"} | ${"2024-12-31"} | ${true}
  `(
    "returns $expected for valid date interval $start to $end",
    ({ start, end, expected }) => {
      expect(isValidDateInterval(start, end)).toBe(expected);
    },
  );

  it.each`
    start           | end             | expected
    ${"2024-01-01"} | ${"2024-01-01"} | ${true}
  `("returns $expected for equal dates $start", ({ start, end, expected }) => {
    expect(isValidDateInterval(start, end)).toBe(expected);
  });

  it.each`
    start           | end             | expected
    ${"2024-12-31"} | ${"2024-01-01"} | ${false}
    ${"2024-06-15"} | ${"2024-01-01"} | ${false}
  `(
    "returns $expected for reversed date interval $start to $end",
    ({ start, end, expected }) => {
      expect(isValidDateInterval(start, end)).toBe(expected);
    },
  );

  it.each`
    start           | end             | expected
    ${"invalid"}    | ${"2024-12-31"} | ${false}
    ${""}           | ${"2024-12-31"} | ${false}
    ${"2024-13-01"} | ${"2024-12-31"} | ${false}
    ${"2024-01-01"} | ${"invalid"}    | ${false}
    ${"2024-01-01"} | ${""}           | ${false}
    ${"2024-01-01"} | ${"2024-13-01"} | ${false}
    ${"invalid"}    | ${"invalid"}    | ${false}
    ${""}           | ${""}           | ${false}
  `(
    "returns false for malformed date: '$start', '$end'",
    ({ start, end, expected }) => {
      expect(isValidDateInterval(start, end)).toBe(expected);
    },
  );

  it.each`
    start                    | end                      | expected
    ${"2024-12-31T23:59:60"} | ${"2025-01-01"}          | ${false}
    ${"2024-01-01"}          | ${"2024-12-31T23:59:60"} | ${false}
    ${"2024-12-31T23:59:59"} | ${"2025-01-01"}          | ${true}
  `(
    "returns $expected for leap-second and date-time input: $start vs $end",
    ({ start, end, expected }) => {
      expect(isValidDateInterval(start, end)).toBe(expected);
    },
  );

  it.each`
    start           | end
    ${null}         | ${"2024-12-31"}
    ${undefined}    | ${"2024-12-31"}
    ${123}          | ${"2024-12-31"}
    ${true}         | ${"2024-12-31"}
    ${[]}           | ${"2024-12-31"}
    ${{}}           | ${"2024-12-31"}
    ${"2024-01-01"} | ${null}
    ${"2024-01-01"} | ${undefined}
    ${"2024-01-01"} | ${123}
    ${"2024-01-01"} | ${true}
    ${"2024-01-01"} | ${[]}
    ${"2024-01-01"} | ${{}}
  `("returns false for non-string input: $start, $end", ({ start, end }) => {
    expect(isValidDateInterval(start as never, end as never)).toBe(false);
  });
  // E5 (issue #78): accepts GMT calendar-annotated PlainDate strings; mixed calendars are
  // accepted since ordering is calendar-independent. Golden verified directly against
  // temporal-polyfill 1.0.8.
  it("accepts mixed calendars", () => {
    expect(isValidDateInterval("2024-10-03[u-ca=hebrew]", "2024-10-31")).toBe(
      true,
    );
  });
});

describe("isValidDateInterval chinese and dangi", () => {
  it.each`
    calendar     | start           | end             | expected
    ${"chinese"} | ${"2024-02-10"} | ${"2024-07-10"} | ${true}
    ${"chinese"} | ${"2024-07-10"} | ${"2024-02-10"} | ${false}
    ${"dangi"}   | ${"2024-02-10"} | ${"2024-07-10"} | ${true}
    ${"dangi"}   | ${"2024-07-10"} | ${"2024-02-10"} | ${false}
  `(
    "returns $expected for $start to $end in $calendar",
    ({ calendar, start, end, expected }) => {
      expect(
        isValidDateInterval(
          `${start}[u-ca=${calendar}]`,
          `${end}[u-ca=${calendar}]`,
        ),
      ).toBe(expected);
    },
  );
});
