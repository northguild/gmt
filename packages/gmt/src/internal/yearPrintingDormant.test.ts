import { Temporal } from "./temporal";

/*
 * CORE-112: each repair is dormant behind one engine probe. With the probes stubbed
 * to pass (a fixed engine) no formatter is wrapped: the cache hands out the engine's own
 * `Intl.DateTimeFormat`, so no per-format work runs. With them stubbed to fail, exactly the
 * formatters that can show the defect are wrapped. (`vi.mock` makes this an isolated file; the
 * setup file has already loaded the library, so each test loads the cache again after the mock.)
 */

/** The formatter cache, loaded after the probe stub is in place. */
async function freshCache(): Promise<typeof import("./formatterCache")> {
  vi.resetModules();
  return import("./formatterCache");
}

const probes = vi.hoisted(() => ({ needed: true }));

vi.mock("./temporalCompat/capabilities", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  isJapaneseEraCompatNeeded: () => probes.needed,
  isIslamicEraCompatNeeded: () => probes.needed,
  isCopticEraCompatNeeded: () => probes.needed,
  isCopticEpochEraCompatNeeded: () => probes.needed,
  isIslamicEpochEraCompatNeeded: () => probes.needed,
  isJapaneseTwoDigitYearCompatNeeded: () => probes.needed,
  isJapaneseNumberingSystemCompatNeeded: () => probes.needed,
  isIslamicCalendarResolutionCompatNeeded: () => probes.needed,
  isRelatedYearWidthCompatNeeded: () => probes.needed,
  isRangeFieldCompatNeeded: () => probes.needed,
  isJulianCutoverCompatNeeded: () => probes.needed,
  isHebrewDateCompatNeeded: () => probes.needed,
  isIsoMonthNameCompatNeeded: () => probes.needed,
}));

const era = { era: "short", year: "numeric", timeZone: "UTC" } as const;
const twoDigit = { year: "2-digit", timeZone: "UTC" } as const;
const longDate = { dateStyle: "long", timeZone: "UTC" } as const;

describe("year printing is dormant on a fixed engine", () => {
  it.each`
    locale                        | options     | label
    ${"en-u-ca-japanese"}         | ${era}      | ${"D25 japanese"}
    ${"en-u-ca-islamic-civil"}    | ${era}      | ${"D26 islamic-civil"}
    ${"en-u-ca-islamic-umalqura"} | ${era}      | ${"D26 islamic-umalqura"}
    ${"ja-u-ca-japanese"}         | ${twoDigit} | ${"D27 ja japanese"}
    ${"en-u-ca-coptic"}           | ${era}      | ${"D31 coptic"}
    ${"en-u-ca-islamic-tbla"}     | ${era}      | ${"D32 islamic-tbla"}
    ${"ja-u-ca-japanese-nu-arab"} | ${era}      | ${"D27 ja japanese nu-arab"}
    ${"en-u-ca-hebrew"}           | ${era}      | ${"D38 hebrew"}
    ${"en-u-ca-iso8601"}          | ${longDate} | ${"D39 iso8601"}
  `(
    "returns the engine's own formatter for $label when its probe passes",
    async ({ locale, options }) => {
      probes.needed = false;
      const { cachedFormatter } = await freshCache();
      const formatter = cachedFormatter("DateTimeFormat", locale, options);
      expect(formatter).toBeInstanceOf(Intl.DateTimeFormat);
    },
  );

  // The repair's own formatter is read.
  it.each`
    locale               | options     | label
    ${"en-u-ca-chinese"} | ${twoDigit} | ${"D28 chinese"}
    ${"en-u-ca-dangi"}   | ${twoDigit} | ${"D28 dangi"}
  `(
    "returns the engine's own formatter for $label when its probe passes",
    async ({ locale, options }) => {
      probes.needed = false;
      const { guardedDateTimeFormat } = await freshCache();
      expect(guardedDateTimeFormat(locale, options)).toBeInstanceOf(
        Intl.DateTimeFormat,
      );
    },
  );

  it.each`
    locale                        | options                                    | label
    ${"en-u-ca-japanese"}         | ${era}                                     | ${"D25 japanese"}
    ${"en-u-ca-islamic-civil"}    | ${era}                                     | ${"D26 islamic-civil"}
    ${"ja-u-ca-japanese"}         | ${twoDigit}                                | ${"D27 ja japanese"}
    ${"ja-u-ca-japanese-nu-arab"} | ${era}                                     | ${"D27 ja japanese nu-arab"}
    ${"en-u-ca-coptic"}           | ${era}                                     | ${"D31 coptic"}
    ${"en-u-ca-islamic-tbla"}     | ${era}                                     | ${"D32 islamic-tbla"}
    ${"en-u-ca-buddhist"}         | ${era}                                     | ${"D37 buddhist"}
    ${"en-u-ca-roc"}              | ${era}                                     | ${"D37 roc"}
    ${"en-u-ca-japanese"}         | ${{ month: "long", timeZone: "UTC" }}      | ${"D37 japanese month only"}
    ${"en-u-ca-japanese"}         | ${{ hour: "numeric", timeZone: "UTC" }}    | ${"D25 and D37 japanese time only"}
    ${"en-u-ca-buddhist"}         | ${{ timeStyle: "short", timeZone: "UTC" }} | ${"D37 buddhist time only"}
    ${"en-u-ca-hebrew"}           | ${era}                                     | ${"D38 hebrew"}
    ${"en-u-ca-hebrew"}           | ${{ timeStyle: "short", timeZone: "UTC" }} | ${"D38 hebrew time only"}
    ${"en-u-ca-iso8601"}          | ${longDate}                                | ${"D39 iso8601"}
    ${"en-u-ca-coptic"}           | ${{ month: "long", timeZone: "UTC" }}      | ${"D31 coptic month only, whose range adds the year"}
    ${"en-u-ca-islamic-tbla"}     | ${{ month: "long", timeZone: "UTC" }}      | ${"D26 and D32 islamic-tbla month only, whose range adds the year"}
  `(
    "wraps the formatter for $label when its probe fails",
    async ({ locale, options }) => {
      probes.needed = true;
      const { cachedFormatter } = await freshCache();
      const formatter = cachedFormatter("DateTimeFormat", locale, options);
      expect(formatter).not.toBeInstanceOf(Intl.DateTimeFormat);
    },
  );

  it.each`
    locale                | options                                    | label
    ${"en-u-ca-gregory"}  | ${era}                                     | ${"gregory with era"}
    ${"en-u-ca-gregory"}  | ${{ timeStyle: "short", timeZone: "UTC" }} | ${"gregory time only"}
    ${"ja-u-ca-gregory"}  | ${twoDigit}                                | ${"ja gregory 2-digit"}
    ${"en-u-ca-ethiopic"} | ${era}                                     | ${"ethiopic with era"}
    ${"en-u-ca-iso8601"}  | ${{ month: "numeric", timeZone: "UTC" }}   | ${"iso8601 numeric month"}
  `(
    "wraps nothing for $label even when every probe fails",
    async ({ locale, options }) => {
      probes.needed = true;
      const { cachedFormatter } = await freshCache();
      const formatter = cachedFormatter("DateTimeFormat", locale, options);
      expect(formatter).toBeInstanceOf(Intl.DateTimeFormat);
    },
  );
});

describe("D27: a range adds the era year its options do not name", () => {
  it("writes it in the numbering system where the engine prints Latin digits", async () => {
    probes.needed = true;
    vi.resetModules();
    const { repairEraYearNumerals } = await import("./japaneseNumerals");
    // A stand-in for a defective engine's formatter: a fixed one prints these digits itself.
    const defective = {
      resolvedOptions: () => ({
        calendar: "japanese",
        numberingSystem: "arab",
        locale: "ja-JP",
      }),
      formatRange: () => "R6/3/20～R7/3/21",
    } as unknown as Intl.DateTimeFormat;
    const repaired = repairEraYearNumerals(defective, { month: "numeric" });
    expect(repaired.formatRange(0, 1)).toBe("R٦/٣/٢٠～R٧/٣/٢١");
  });
});

describe("D32: an islamic range on year 1 whose options name no year", () => {
  const monthDay = {
    month: "numeric",
    day: "numeric",
    timeZone: "UTC",
  } as const;

  const at = (text: string): number =>
    Temporal.Instant.from(text).epochMilliseconds;

  // 1 and 2 Muharram of year 1 are ISO 0622-07-19 and 20; 1 Muharram of year 2 is 0623-07-08.
  it.each`
    end                       | expected              | label
    ${"0622-07-20T12:00:00Z"} | ${"1/1 – 1/2"}        | ${"one year"}
    ${"0623-07-08T12:00:00Z"} | ${"1/1/1 – 1/1/2 AH"} | ${"two years"}
  `(
    "is wrapped and writes the years across $label",
    async ({ end, expected }) => {
      probes.needed = true;
      vi.resetModules();
      const { repairIslamicEpochEra } = await import("./islamicEpochEra");
      const engine = new Intl.DateTimeFormat("en-u-ca-islamic-civil", monthDay);
      const repaired = repairIslamicEpochEra(engine, monthDay);
      expect(repaired).not.toBe(engine);
      // Engines differ in the space around the dash: a thin one or a plain one.
      expect(
        repaired
          .formatRange(at("0622-07-19T12:00:00Z"), at(end))
          .replaceAll("\u2009", " "),
      ).toBe(expected);
    },
  );
});

// The first try moves year 1 to 211 and 421, which is no use beside a far end in either year.
describe("D32: an islamic range from year 1 to a year the first try moves it to", () => {
  it.each`
    end             | options                                  | expected
    ${"0826-05-20"} | ${{ dateStyle: "long" }}                 | ${"Muharram 1, 1 - Safar 4, 211 AH"}
    ${"1030-02-01"} | ${{ dateStyle: "long" }}                 | ${"Muharram 1, 1 - Muharram 18, 421 AH"}
    ${"0826-05-20"} | ${{ year: "2-digit", month: "numeric" }} | ${"1/01 - 2/11 AH"}
    ${"1030-02-01"} | ${{ year: "2-digit", month: "numeric" }} | ${"1/01 - 1/21 AH"}
    ${"2000-06-01"} | ${{ year: "2-digit", month: "numeric" }} | ${"1/01 - 2/21 AH"}
  `(
    "formatDateRange to $end with $options prints '$expected'",
    async ({ end, options, expected }) => {
      probes.needed = true;
      vi.resetModules();
      const { formatDateRange } =
        await import("../plain/format/formatDateRange");
      expect(
        formatDateRange("0622-07-19", end, "en-u-ca-islamic-civil", options),
      ).toBe(expected);
    },
  );
});

describe("every public format function is the engine's own on a fixed engine", () => {
  // Midnight UTC, as the library formats a plain date; the oracle is the engine's formatter built
  // with the same locale and options, so a fixed engine gives the same text from the library.
  const midnight = (iso: string): number =>
    Temporal.PlainDate.from(iso).toZonedDateTime("UTC").epochMilliseconds;

  it.each`
    locale                        | options                              | start              | end
    ${"en-u-ca-japanese"}         | ${{ era: "short", year: "numeric" }} | ${"-000001-07-10"} | ${"1872-12-31"}
    ${"ja-u-ca-japanese"}         | ${{ era: "short", year: "numeric" }} | ${"1868-10-23"}    | ${"1873-01-01"}
    ${"en-u-ca-islamic-civil"}    | ${{ era: "short", year: "numeric" }} | ${"0600-07-10"}    | ${"2025-07-10"}
    ${"en-u-ca-islamic-umalqura"} | ${{ era: "short", year: "numeric" }} | ${"-000001-07-10"} | ${"0622-07-19"}
    ${"ja-u-ca-japanese"}         | ${{ year: "2-digit" }}               | ${"2019-04-30"}    | ${"2020-05-01"}
    ${"en-u-ca-coptic"}           | ${{ era: "short", year: "numeric" }} | ${"-000001-07-10"} | ${"0001-07-10"}
    ${"en-u-ca-coptic"}           | ${{ era: "short", year: "numeric" }} | ${"0284-08-29"}    | ${"0284-09-10"}
    ${"en-u-ca-hebrew"}           | ${{ era: "short", year: "numeric" }} | ${"-005000-06-15"} | ${"-005000-06-16"}
    ${"en-u-ca-islamic-tbla"}     | ${{ era: "short", year: "numeric" }} | ${"0622-07-18"}    | ${"0622-07-19"}
    ${"en-u-ca-buddhist"}         | ${{ dateStyle: "long" }}             | ${"1549-12-29"}    | ${"1582-10-20"}
    ${"en-u-ca-roc"}              | ${{ dateStyle: "long" }}             | ${"1500-03-01"}    | ${"1920-01-02"}
  `(
    "formatDate, its parts and the three ranges equal the engine for '$locale' $options at $start to $end",
    async ({ locale, options, start, end }) => {
      probes.needed = false;
      vi.resetModules();
      const [
        { formatDate },
        { formatDateToParts },
        { formatDateRange },
        { formatDateTimeRange },
        { formatZonedRange },
        { formatZonedDateTime },
        { normalizeDateTime },
      ] = await Promise.all([
        import("../plain/format/formatDate"),
        import("../plain/format/formatDateToParts"),
        import("../plain/format/formatDateRange"),
        import("../plain/format/formatDateTimeRange"),
        import("../zoned/format/formatZonedRange"),
        import("../zoned/format/formatZonedDateTime"),
        import("./normalizeDateTime"),
      ]);
      const engine = new Intl.DateTimeFormat(locale, {
        ...options,
        timeZone: "UTC",
      });
      const a = midnight(start);
      const b = midnight(end);
      const zoned = (iso: string): string => `${iso}T00:00:00+00:00[UTC]`;
      expect(formatDate(start, locale, options)).toBe(
        normalizeDateTime(engine.format(a)),
      );
      expect(formatDateToParts(start, locale, options)).toEqual(
        engine.formatToParts(a),
      );
      expect(formatZonedDateTime(zoned(start), locale, options)).toBe(
        normalizeDateTime(engine.format(a)),
      );
      const range = normalizeDateTime(engine.formatRange(a, b));
      expect(formatDateRange(start, end, locale, options)).toBe(range);
      expect(
        formatDateTimeRange(
          `${start}T00:00:00`,
          `${end}T00:00:00`,
          locale,
          options,
        ),
      ).toBe(range);
      expect(formatZonedRange(zoned(start), zoned(end), locale, options)).toBe(
        range,
      );
    },
    30_000,
  );
});

describe("the guarded formatter is the engine's own on a fixed engine for chinese and dangi", () => {
  const midnight = (iso: string): number =>
    Temporal.PlainDate.from(iso).toZonedDateTime("UTC").epochMilliseconds;

  it.each`
    locale               | options                                  | start              | end
    ${"en-u-ca-chinese"} | ${{ year: "2-digit", month: "2-digit" }} | ${"0005-07-10"}    | ${"0006-07-10"}
    ${"en-u-ca-dangi"}   | ${{ year: "2-digit" }}                   | ${"-000001-07-10"} | ${"0005-07-10"}
  `(
    "formatDate, its parts and the three ranges equal the engine for '$locale' $options at $start to $end",
    async ({ locale, options, start, end }) => {
      probes.needed = false;
      const { guardedDateTimeFormat } = await freshCache();
      const engine = new Intl.DateTimeFormat(locale, {
        ...options,
        timeZone: "UTC",
      });
      const guarded = guardedDateTimeFormat(locale, {
        ...options,
        timeZone: "UTC",
      });
      const a = midnight(start);
      const b = midnight(end);
      expect(guarded.format(a)).toBe(engine.format(a));
      expect(guarded.formatToParts(a)).toEqual(engine.formatToParts(a));
      expect(guarded.formatRange(a, b)).toBe(engine.formatRange(a, b));
    },
  );
});

describe("D30 is dormant on a fixed engine", () => {
  it.each`
    locale                    | options                                     | needed   | label
    ${"en-u-ca-islamic"}      | ${{ timeZone: "UTC" }}                      | ${true}  | ${"islamic keyword, probe fails"}
    ${"en"}                   | ${{ timeZone: "UTC", calendar: "islamic" }} | ${true}  | ${"islamic option, probe fails"}
    ${"en-u-ca-islamic-rgsa"} | ${{ timeZone: "UTC" }}                      | ${true}  | ${"rgsa keyword, probe fails"}
    ${"en-u-ca-islamic"}      | ${{ timeZone: "UTC" }}                      | ${false} | ${"islamic keyword, probe passes"}
    ${"en-u-ca-islamic-rgsa"} | ${{ timeZone: "UTC" }}                      | ${false} | ${"rgsa keyword, probe passes"}
  `(
    "builds with the engine's own resolution when the probe passes, rebuilt otherwise: $label",
    async ({ locale, options, needed }) => {
      probes.needed = needed;
      const { cachedFormatter } = await freshCache();
      const own = new Intl.DateTimeFormat(locale, options).resolvedOptions();
      const built = cachedFormatter(
        "DateTimeFormat",
        locale,
        options,
      ).resolvedOptions();
      if (needed) {
        expect(built.calendar).not.toBe("islamic-rgsa");
        expect(built.calendar).not.toBe("islamic");
      } else {
        expect(built.calendar).toBe(own.calendar);
      }
    },
  );
});

describe("widenRelatedYear", () => {
  it.each`
    needed   | calendar      | options                                  | widened  | label
    ${true}  | ${"chinese"}  | ${{ year: "2-digit" }}                   | ${true}  | ${"chinese, year 2-digit, probe fails"}
    ${true}  | ${"dangi"}    | ${{ year: "2-digit", month: "2-digit" }} | ${true}  | ${"dangi, year and month 2-digit, probe fails"}
    ${false} | ${"chinese"}  | ${{ year: "2-digit" }}                   | ${false} | ${"chinese, probe passes"}
    ${true}  | ${"chinese"}  | ${{ year: "numeric" }}                   | ${false} | ${"chinese, year numeric"}
    ${true}  | ${"chinese"}  | ${{ month: "2-digit" }}                  | ${false} | ${"chinese, no year"}
    ${true}  | ${"gregory"}  | ${{ year: "2-digit" }}                   | ${false} | ${"gregory, year 2-digit"}
    ${true}  | ${"japanese"} | ${{ year: "2-digit" }}                   | ${false} | ${"japanese, year 2-digit"}
  `("$widened for $label", async ({ needed, calendar, options, widened }) => {
    probes.needed = needed;
    vi.resetModules();
    const { widenRelatedYear } = await import("./yearPrinting");
    const out = widenRelatedYear(options, calendar);
    if (widened) {
      expect(out).toEqual({ ...options, year: "numeric" });
      expect(options.year).toBe("2-digit");
    } else {
      expect(out).toBe(options);
    }
  });
});

describe("the year repair wrapper", () => {
  it("has no formatRangeToParts: a parts call on a wrapped formatter throws a TypeError", async () => {
    probes.needed = true;
    const { cachedFormatter } = await freshCache();
    const formatter = cachedFormatter(
      "DateTimeFormat",
      "en-u-ca-japanese",
      era,
    );
    expect(() => formatter.formatRangeToParts(0, 1)).toThrow(TypeError);
  });

  it("reports the options it resolved, not a stand-in's", async () => {
    probes.needed = true;
    const { cachedFormatter } = await freshCache();
    const formatter = cachedFormatter(
      "DateTimeFormat",
      "en-u-ca-japanese",
      era,
    );
    const resolved = formatter.resolvedOptions();
    expect(resolved.calendar).toBe("japanese");
    expect(resolved.timeZone).toBe("UTC");
  });
});

describe("range field repair (D29) is dormant on a fixed engine", () => {
  const yo = {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "short",
    timeZone: "UTC",
  } as const;

  it("never reads a verdict while the probe passes", async () => {
    probes.needed = false;
    vi.resetModules();
    const { rangeFieldsText } = await import("./rangeFields");
    expect(
      rangeFieldsText(
        new Intl.DateTimeFormat("yo", yo),
        yo,
        1_720_569_600_000,
        1_720_656_000_000,
      ),
    ).toBeNull();
  });

  it("reads the detector's verdict for a formatter whose range is broken once the probe fails", async () => {
    probes.needed = true;
    vi.resetModules();
    const { rangeFieldsText } = await import("./rangeFields");
    const { rangeFieldCases, rangeFieldProblem } =
      await import("./temporalCompat/rangeFieldRepros");
    const own = rangeFieldCases.find(({ name }) => name === "yoWeekdayTwice");
    const brokenHere =
      own !== undefined &&
      rangeFieldProblem(own.locale, own.options, own.from, own.to) !==
        "complete";
    expect(
      rangeFieldsText(
        new Intl.DateTimeFormat("yo", yo),
        yo,
        1_720_569_600_000,
        1_720_656_000_000,
      ) !== null,
    ).toBe(brokenHere);
  });
});
