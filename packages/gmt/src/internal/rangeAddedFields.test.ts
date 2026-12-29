import { describe, expect, it } from "vitest";
import { datedOptions } from "./rangeAddedFields";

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
