import { describe, expect, it } from "vitest";
import { formatZonedRange } from "./formatZonedRange";

/*
 * A range pattern has one zone name (UTS #35 `intervalFormats`), so an engine labels both times of
 * a same-day range with the name of one of them. On the day the clocks change, the other time then
 * carries a name it does not have.
 */

const AUTUMN = [
  "2026-10-25T01:30:00+01:00[Europe/London]",
  "2026-10-25T03:00:00+00:00[Europe/London]",
] as const;
const SPRING = [
  "2024-03-10T01:00:00-05:00[America/New_York]",
  "2024-03-10T04:00:00-04:00[America/New_York]",
] as const;
const ORDINARY = [
  "2026-10-26T01:30:00+00:00[Europe/London]",
  "2026-10-26T03:00:00+00:00[Europe/London]",
] as const;
const REPEATED_HOUR = [
  "2026-10-25T01:30:00+01:00[Europe/London]",
  "2026-10-25T01:30:00+00:00[Europe/London]",
] as const;

const TIME = { hour: "numeric", minute: "numeric" } as const;

describe("formatZonedRange: a same-day range across a clock change", () => {
  it.each`
    locale     | ends      | timeZoneName    | expected
    ${"en-US"} | ${AUTUMN} | ${"short"}      | ${"1:30 AM GMT+1 - 3:00 AM GMT"}
    ${"en-US"} | ${AUTUMN} | ${"long"}       | ${"1:30 AM British Summer Time - 3:00 AM Greenwich Mean Time"}
    ${"en-US"} | ${AUTUMN} | ${"longOffset"} | ${"1:30 AM GMT+01:00 - 3:00 AM GMT+00:00"}
    ${"en-US"} | ${SPRING} | ${"short"}      | ${"1:00 AM EST - 4:00 AM EDT"}
  `(
    "names both zones in $locale with a $timeZoneName name: $expected",
    ({ locale, ends, timeZoneName, expected }) => {
      expect(
        formatZonedRange(ends[0], ends[1], locale, { ...TIME, timeZoneName }),
      ).toBe(expected);
    },
  );

  it.each`
    locale                  | first          | last
    ${"de"}                 | ${"GMT+01:00"} | ${"GMT+00:00"}
    ${"gl-ES"}              | ${"GMT+01:00"} | ${"GMT+00:00"}
    ${"gl-ES-u-ca-iso8601"} | ${"GMT+01:00"} | ${"GMT+00:00"}
    ${"my"}                 | ${"GMT+၀၁:၀၀"} | ${"GMT+၀၀:၀၀"}
  `("names both offsets in $locale", ({ locale, first, last }) => {
    const out = formatZonedRange(...AUTUMN, locale, {
      ...TIME,
      timeZoneName: "longOffset",
    });
    expect(out).toContain(first);
    expect(out).toContain(last);
  });

  it("tells the two passes of a repeated hour apart", () => {
    expect(
      formatZonedRange(...REPEATED_HOUR, "en-US", {
        ...TIME,
        timeZoneName: "short",
      }),
    ).toBe("1:30 AM GMT+1 - 1:30 AM GMT");
  });

  it("keeps the engine's text where it names both zones already", () => {
    expect(
      formatZonedRange(...AUTUMN, "en-US", {
        dateStyle: "medium",
        timeStyle: "long",
      }),
    ).toBe("Oct 25, 2026, 1:30:00 AM GMT+1 - 3:00:00 AM GMT");
  });

  it("keeps one name where both ends have the same one", () => {
    expect(
      formatZonedRange(...ORDINARY, "en-US", {
        ...TIME,
        timeZoneName: "short",
      }),
    ).toBe("1:30 - 3:00 AM GMT");
    expect(
      formatZonedRange(...AUTUMN, "en-US", {
        ...TIME,
        timeZoneName: "longGeneric",
      }),
    ).toBe("1:30 - 3:00 AM United Kingdom Time");
  });

  it("changes nothing where no zone name is asked for", () => {
    expect(formatZonedRange(...AUTUMN, "en-US", TIME)).toBe("1:30 - 3:00 AM");
  });
});
