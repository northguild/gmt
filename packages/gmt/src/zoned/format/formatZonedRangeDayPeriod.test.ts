import { formatDateTimeRange } from "../../plain/format/formatDateTimeRange";
import { formatZonedRange } from "./formatZonedRange";

/*
 * The D17 branch of a zoned range, with dates a calendar repair writes: the engine's own range
 * layout stays, with the true days. The stub turns the branch on, and the spy makes the engine
 * write AM for the flexible day period in a range, as an affected one does. (`vi.mock` makes this
 * an isolated file.)
 */

vi.mock(
  "../../internal/temporalCompat/capabilities",
  async (importOriginal) => ({
    ...(await importOriginal<object>()),
    isRangeDayPeriodCompatNeeded: () => true,
    isRangeFieldCompatNeeded: () => false,
  }),
);

const options = {
  month: "long",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  dayPeriod: "short",
  timeZoneName: "short",
} as const;

const range = (locale: string, from: string, to: string): string =>
  formatZonedRange(
    `${from}T10:00:00+00:00[UTC]`,
    `${to}T11:00:00+00:00[UTC]`,
    locale,
    options,
  );

// Temporal: -005000-06-15 is 15 Tamuz -1240. The engine writes buddhist and roc dates before
// 1582-10-15 in the Julian calendar, and japanese ones before 1873 with no Japanese era.
describe("formatZonedRange on the day period branch", () => {
  it.each`
    locale                | from               | to                 | expected
    ${"en-u-ca-hebrew"}   | ${"-005000-06-15"} | ${"-005000-06-16"} | ${"15 Tamuz -1240 at 10 in the morning UTC - 16 Tamuz -1240 at 11 in the morning UTC"}
    ${"en-u-ca-buddhist"} | ${"1500-03-01"}    | ${"1500-03-02"}    | ${"March 1, 2043 BE at 10 in the morning UTC - March 2, 2043 BE at 11 in the morning UTC"}
    ${"en-u-ca-roc"}      | ${"1500-03-01"}    | ${"1500-03-02"}    | ${"March 1, 412 B.R.O.C. at 10 in the morning UTC - March 2, 412 B.R.O.C. at 11 in the morning UTC"}
    ${"en-u-ca-japanese"} | ${"1800-03-01"}    | ${"1800-03-02"}    | ${"March 1, 1800 AD at 10 in the morning UTC - March 2, 1800 AD at 11 in the morning UTC"}
    ${"en-u-ca-gregory"}  | ${"2024-03-01"}    | ${"2024-03-02"}    | ${"March 1, 2024 at 10 in the morning UTC - March 2, 2024 at 11 in the morning UTC"}
    ${"en-u-ca-hebrew"}   | ${"-005000-06-15"} | ${"-005000-06-15"} | ${"15 Tamuz -1240, 10 in the morning UTC - 11 in the morning UTC"}
  `(
    "prints the true days of $locale $from to $to",
    ({ locale, from, to, expected }) => {
      expect(range(locale, from, to)).toBe(expected);
    },
  );

  describe("an engine that writes AM in a range", () => {
    beforeEach(() => {
      const prototype = Intl.DateTimeFormat.prototype;
      const native = prototype.formatRange;
      vi.spyOn(prototype, "formatRange").mockImplementation(
        function (this: Intl.DateTimeFormat, start, end) {
          return native
            .call(this, start, end)
            .replaceAll("in the morning", "AM");
        },
      );
    });
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it.each`
      locale                | from               | to                 | expected
      ${"en-u-ca-hebrew"}   | ${"-005000-06-15"} | ${"-005000-06-16"} | ${"15 Tamuz -1240 at 10 in the morning UTC - 16 Tamuz -1240 at 11 in the morning UTC"}
      ${"en-u-ca-buddhist"} | ${"1500-03-01"}    | ${"1500-03-02"}    | ${"March 1, 2043 BE at 10 in the morning UTC - March 2, 2043 BE at 11 in the morning UTC"}
      ${"en-u-ca-roc"}      | ${"1500-03-01"}    | ${"1500-03-02"}    | ${"March 1, 412 B.R.O.C. at 10 in the morning UTC - March 2, 412 B.R.O.C. at 11 in the morning UTC"}
      ${"en-u-ca-japanese"} | ${"1800-03-01"}    | ${"1800-03-02"}    | ${"March 1, 1800 AD at 10 in the morning UTC - March 2, 1800 AD at 11 in the morning UTC"}
      ${"en-u-ca-gregory"}  | ${"2024-03-01"}    | ${"2024-03-02"}    | ${"March 1, 2024 at 10 in the morning UTC - March 2, 2024 at 11 in the morning UTC"}
      ${"en-u-ca-hebrew"}   | ${"-005000-06-15"} | ${"-005000-06-15"} | ${"15 Tamuz -1240, 10 in the morning UTC - 11 in the morning UTC"}
    `(
      "writes the flexible day period for $locale $from to $to",
      ({ locale, from, to, expected }) => {
        expect(range(locale, from, to)).toBe(expected);
      },
    );
  });
});

// No date field in the options, two days: the range adds the dates, which are the true ones.
it("formatZonedRange with only a time prints the true days across two days", () => {
  expect(
    formatZonedRange(
      "1500-03-01T10:00:00+00:00[UTC]",
      "1500-03-02T11:00:00+00:00[UTC]",
      "en-u-ca-buddhist",
      { hour: "numeric", dayPeriod: "short", timeZoneName: "short" },
    ),
  ).toBe(
    "3/1/2043 BE, 10 in the morning UTC - 3/2/2043 BE, 11 in the morning UTC",
  );
});

// Hebrew years end in the era `AM`, which an engine's AM in a range must not be taken for.
describe("formatZonedRange where AM is also the era's name", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("writes the flexible day period and keeps the era", () => {
    const prototype = Intl.DateTimeFormat.prototype;
    const native = prototype.formatRange;
    vi.spyOn(prototype, "formatRange").mockImplementation(
      function (this: Intl.DateTimeFormat, start, end) {
        return native.call(this, start, end).replaceAll("in the morning", "AM");
      },
    );

    expect(
      formatZonedRange(
        "-005000-06-15T10:00:00+00:00[UTC]",
        "-005000-06-16T11:00:00+00:00[UTC]",
        "en-u-ca-hebrew",
        { ...options, era: "short" },
      ),
    ).toBe(
      "15 Tamuz -1240 AM at 10 in the morning UTC - 16 Tamuz -1240 AM at 11 in the morning UTC",
    );
  });
});

// An affected engine may write a range's flexible period in another width than a single date does,
// or as AM. Each row's range is rewritten that way; both ends must keep the single's period, and two
// days must keep both dates, also where the two clock times are equal. Temporal: 1500-03-01 is
// 1 March 2043 BE.
describe("formatZonedRange where a range writes the period another way", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const rewrite = (from: string, to: string): void => {
    const prototype = Intl.DateTimeFormat.prototype;
    const native = prototype.formatRange;
    vi.spyOn(prototype, "formatRange").mockImplementation(
      function (this: Intl.DateTimeFormat, start, end) {
        return native.call(this, start, end).replaceAll(from, to);
      },
    );
  };

  it.each`
    label                    | locale                | written                   | as         | end        | expected
    ${"equal clock times"}   | ${"en-u-ca-buddhist"} | ${"in the morning"}       | ${"morn."} | ${"02T10"} | ${"3/1/2043 BE, 10:00 in the morning UTC - 3/2/2043 BE, 10:00 in the morning UTC"}
    ${"equal times as AM"}   | ${"en-u-ca-buddhist"} | ${"10:00 in the morning"} | ${"AM"}    | ${"02T10"} | ${"3/1/2043 BE, 10:00 in the morning UTC - 3/2/2043 BE, 10:00 in the morning UTC"}
    ${"another width"}       | ${"en-u-ca-buddhist"} | ${"in the morning"}       | ${"morn."} | ${"02T11"} | ${"3/1/2043 BE, 10:00 in the morning UTC - 3/2/2043 BE, 11:00 in the morning UTC"}
    ${"AM inside a word"}    | ${"en-u-ca-buddhist"} | ${"in the morning"}       | ${"AMish"} | ${"02T11"} | ${"3/1/2043 BE, 10:00 in the morning UTC - 3/2/2043 BE, 11:00 in the morning UTC"}
    ${"French, short width"} | ${"fr-u-ca-buddhist"} | ${"du matin"}             | ${"matin"} | ${"02T11"} | ${"01/03/2043 EB 10:00 du matin UTC - 02/03/2043 EB 11:00 du matin UTC"}
    ${"German, short width"} | ${"de-u-ca-buddhist"} | ${"vormittags"}           | ${"vorm."} | ${"02T10"} | ${"1.3.2043 BE, 10:00 vormittags UTC - 2.3.2043 BE, 10:00 vormittags UTC"}
  `(
    "keeps the period and the dates for $label",
    ({ locale, written, as, end, expected }) => {
      rewrite(written, as);
      expect(
        formatZonedRange(
          "1500-03-01T10:00:00+00:00[UTC]",
          `1500-03-${end}:00:00+00:00[UTC]`,
          locale,
          {
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
            dayPeriod: "long",
            timeZoneName: "short",
          },
        ),
      ).toBe(expected);
    },
  );
});

// The same engine with no zone name asked for. Each end keeps its flexible period.
describe("a range with no zone name on an engine that writes AM and PM", () => {
  beforeEach(() => {
    const prototype = Intl.DateTimeFormat.prototype;
    const native = prototype.formatRange;
    vi.spyOn(prototype, "formatRange").mockImplementation(
      function (this: Intl.DateTimeFormat, start, end) {
        return native
          .call(this, start, end)
          .replaceAll("in the morning", "AM")
          .replaceAll("at night", "PM");
      },
    );
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const noZone = {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    dayPeriod: "long",
  } as const;

  it.each`
    label         | from                     | to
    ${"two days"} | ${"2024-07-25T06:05:09"} | ${"2024-07-26T21:15:20"}
    ${"one day"}  | ${"2024-07-25T06:05:09"} | ${"2024-07-25T21:15:20"}
  `(
    "formatDateTimeRange and formatZonedRange write the periods over $label",
    ({ from, to }) => {
      const plain = formatDateTimeRange(from, to, "en", noZone);
      expect(plain).toContain("6 in the morning");
      expect(plain).toContain("9 at night");
      expect(plain).not.toMatch(/\b[AP]M\b/);
      expect(
        formatZonedRange(
          `${from}+00:00[UTC]`,
          `${to}+00:00[UTC]`,
          "en",
          noZone,
        ),
      ).toBe(plain);
    },
  );
});

// With a 24-hour clock neither date writes a day period, so there is none to replace and the range
// stays the engine's. Temporal: 1800-03-01 is before the Japanese eras start in 1873.
describe("formatZonedRange with a 24-hour clock on the day period branch", () => {
  it.each`
    hourCycle | expected
    ${"h23"}  | ${"10:00 - 11:00 UTC"}
  `(
    "keeps the engine's same-day range for $hourCycle",
    ({ hourCycle, expected }) => {
      expect(
        formatZonedRange(
          "1800-03-01T10:00:00+00:00[UTC]",
          "1800-03-01T11:00:00+00:00[UTC]",
          "en-u-ca-japanese",
          {
            hour: "numeric",
            minute: "2-digit",
            hourCycle,
            dayPeriod: "long",
            timeZoneName: "short",
          },
        ),
      ).toBe(expected);
    },
  );
});
