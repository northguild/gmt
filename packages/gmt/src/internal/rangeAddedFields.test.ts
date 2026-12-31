import { describe, expect, it } from "vitest";
import { datedOptions, fieldsAdded } from "./rangeAddedFields";

/*
 * The options of the formatter that writes a range which adds a date. A day, a weekday or a time
 * asked for means the added date needs its month and its day; a month alone stays a month.
 */
describe("datedOptions", () => {
  const year = { year: "numeric", era: "short" } as const;
  const date = { month: "numeric", day: "numeric", ...year } as const;

  it.each`
    options                                  | expected
    ${{}}                                    | ${date}
    ${{ hour: "numeric" }}                   | ${{ hour: "numeric", ...date }}
    ${{ minute: "2-digit" }}                 | ${{ minute: "2-digit", ...date }}
    ${{ second: "2-digit" }}                 | ${{ second: "2-digit", ...date }}
    ${{ dayPeriod: "short" }}                | ${{ dayPeriod: "short", ...date }}
    ${{ fractionalSecondDigits: 3 }}         | ${{ fractionalSecondDigits: 3, ...date }}
    ${{ day: "2-digit" }}                    | ${{ ...date, day: "2-digit" }}
    ${{ weekday: "short" }}                  | ${{ weekday: "short", ...date }}
    ${{ weekday: "short", hour: "numeric" }} | ${{ weekday: "short", hour: "numeric", ...date }}
    ${{ month: "long" }}                     | ${{ month: "long", ...year }}
    ${{ month: "short", day: "numeric" }}    | ${{ month: "short", day: "numeric", ...year }}
    ${{ month: "short", hour: "numeric" }}   | ${{ month: "short", hour: "numeric", day: "numeric", ...year }}
    ${{ month: "long", weekday: "long" }}    | ${{ month: "long", weekday: "long", day: "numeric", ...year }}
    ${{ year: "2-digit", era: "long" }}      | ${{ month: "numeric", day: "numeric", year: "2-digit", era: "long" }}
    ${{ dateStyle: "full" }}                 | ${{ dateStyle: "full" }}
    ${{ timeStyle: "short" }}                | ${{ timeStyle: "short", dateStyle: "medium" }}
  `("widens $options to $expected", ({ options, expected }) => {
    expect(datedOptions(options)).toEqual(expected);
  });
});

/*
 * The expected fields are the ones the engine's own ranges write (Node 26, in en, de, fr, es, sv and
 * it), read where the engine has a range pattern for the options.
 */
describe("fieldsAdded", () => {
  const n = "numeric";

  it.each`
    fields                         | options                                      | d                                | M                                | y                                | G
    ${"hour"}                      | ${{ hour: n }}                               | ${{ year: n, month: n, day: n }} | ${{ year: n, month: n, day: n }} | ${{ year: n, month: n, day: n }} | ${{ era: "short", year: n, month: n, day: n }}
    ${"timeStyle"}                 | ${{ timeStyle: "short" }}                    | ${{ year: n, month: n, day: n }} | ${{ year: n, month: n, day: n }} | ${{ year: n, month: n, day: n }} | ${{ era: "short", year: n, month: n, day: n }}
    ${"day + hour"}                | ${{ day: n, hour: n }}                       | ${{}}                            | ${{ month: n }}                  | ${{ year: n, month: n }}         | ${{ era: "short", year: n, month: n }}
    ${"month + hour"}              | ${{ month: "long", hour: n }}                | ${{ day: n }}                    | ${{ day: n }}                    | ${{ year: n, day: n }}           | ${{ era: "short", year: n, day: n }}
    ${"year + hour"}               | ${{ year: n, hour: n }}                      | ${{ day: n }}                    | ${{ month: n, day: n }}          | ${{}}                            | ${{ era: "short", month: n, day: n }}
    ${"year + month + hour"}       | ${{ year: n, month: n, hour: n }}            | ${{ day: n }}                    | ${{}}                            | ${{}}                            | ${{ era: "short", day: n }}
    ${"year + month + day + hour"} | ${{ year: n, month: n, day: n, hour: n }}    | ${{}}                            | ${{}}                            | ${{}}                            | ${{ era: "short" }}
    ${"weekday + hour"}            | ${{ weekday: "short", hour: n }}             | ${{ day: n }}                    | ${{ month: n, day: n }}          | ${{ year: n, month: n, day: n }} | ${{ era: "short", year: n, month: n, day: n }}
    ${"era + hour"}                | ${{ era: "short", hour: n }}                 | ${{ day: n }}                    | ${{ month: n, day: n }}          | ${{ year: n, month: n, day: n }} | ${{}}
    ${"month + minute"}            | ${{ month: "long", minute: n }}              | ${{}}                            | ${{}}                            | ${{}}                            | ${{}}
    ${"year + dayPeriod"}          | ${{ year: n, dayPeriod: "short" }}           | ${{}}                            | ${{}}                            | ${{}}                            | ${{}}
    ${"day"}                       | ${{ day: n }}                                | ${{}}                            | ${{ month: n }}                  | ${{ year: n, month: n }}         | ${{ era: "short", year: n, month: n }}
    ${"month + day"}               | ${{ month: "long", day: n }}                 | ${{}}                            | ${{}}                            | ${{ year: n }}                   | ${{}}
    ${"weekday + day"}             | ${{ weekday: "short", day: n }}              | ${{}}                            | ${{}}                            | ${{}}                            | ${{}}
    ${"month"}                     | ${{ month: "long" }}                         | ${{}}                            | ${{}}                            | ${{}}                            | ${{}}
    ${"year"}                      | ${{ year: n }}                               | ${{}}                            | ${{}}                            | ${{}}                            | ${{ era: "short" }}
    ${"year + month + day"}        | ${{ year: n, month: n, day: n }}             | ${{}}                            | ${{}}                            | ${{}}                            | ${{ era: "short" }}
    ${"year + day"}                | ${{ year: n, day: n }}                       | ${{}}                            | ${{}}                            | ${{}}                            | ${{}}
    ${"era + day"}                 | ${{ era: "short", day: n }}                  | ${{}}                            | ${{}}                            | ${{}}                            | ${{}}
    ${"dateStyle + timeStyle"}     | ${{ dateStyle: "long", timeStyle: "short" }} | ${{}}                            | ${{}}                            | ${{}}                            | ${{}}
  `("to $fields", ({ options, d, M, y, G }) => {
    expect(
      ["d", "M", "y", "G"].map((differs) =>
        fieldsAdded(options, "gregory", differs),
      ),
    ).toEqual([d, M, y, G]);
  });

  it.each`
    fields                         | options                                   | expected
    ${"hour"}                      | ${{ hour: n }}                            | ${{ year: n, month: n, day: n }}
    ${"year"}                      | ${{ year: n }}                            | ${{}}
    ${"year + month + day + hour"} | ${{ year: n, month: n, day: n, hour: n }} | ${{}}
  `(
    "adds no era to $fields in a calendar that writes its era by itself",
    ({ options, expected }) => {
      expect(fieldsAdded(options, "japanese", "G")).toEqual(expected);
    },
  );

  // An engine counts the years of these calendars through year 1 in one era, so it adds the year.
  it.each`
    calendar              | expected
    ${"islamic-civil"}    | ${{ year: n }}
    ${"islamic-tbla"}     | ${{ year: n }}
    ${"islamic-umalqura"} | ${{ year: n }}
    ${"coptic"}           | ${{ year: n }}
    ${"roc"}              | ${{}}
    ${"ethiopic"}         | ${{}}
    ${"japanese"}         | ${{}}
    ${"gregory"}          | ${{}}
  `(
    "a month and day in two $calendar eras adds $expected",
    ({ calendar, expected }) => {
      expect(fieldsAdded({ month: "long", day: n }, calendar, "G")).toEqual(
        expected,
      );
    },
  );

  it.each(["a", "h", "m", null])("adds nothing where %s differs", (differs) => {
    expect(fieldsAdded({ hour: n }, "gregory", differs)).toEqual({});
  });
});
