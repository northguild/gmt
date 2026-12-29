import { formatDate } from "../plain/format/formatDate";
import { formatDateRange } from "../plain/format/formatDateRange";
import { cachedFormatter } from "./formatterCache";
import { Temporal } from "./temporal";
import { formatDateToParts } from "../plain/format/formatDateToParts";
import { parseDateWithPattern } from "../plain/parse/parseDateWithPattern";
import { formatZonedDateTime } from "../zoned/format/formatZonedDateTime";
import { formatZonedRange } from "../zoned/format/formatZonedRange";
import { ensureRangeHooks } from "./rangeRepairs";

/*
 * ICU's Hebrew calendar prints a wrong day for many dates before Hebrew year 1 and for some far
 * future ones. The expected values are the published Hebrew arithmetic (Dershowitz and Reingold),
 * read off a native `Temporal`: ISO -005000-06-15 is 15 Tamuz -1240.
 */

const HEBREW = "en-u-ca-hebrew";
const long = { dateStyle: "long" } as const;
const zoned = (date: string) => `${date}T10:00:00+00:00[UTC]`;

describe("a Hebrew date the engine miscounts prints the true day", () => {
  it.each`
    iso                | expected
    ${"-005000-06-15"} | ${"15 Tamuz -1240"}
    ${"-003761-11-16"} | ${"30 Kislev 0"}
    ${"-003761-11-17"} | ${"1 Tevet 0"}
    ${"-003761-09-07"} | ${"19 Tishri 0"}
    ${"-003761-08-20"} | ${"1 Tishri 0"}
    ${"-005002-10-18"} | ${"30 Heshvan -1241"}
    ${"-005002-11-17"} | ${"30 Kislev -1241"}
    ${"-005001-11-05"} | ${"29 Kislev -1240"}
    ${"-005000-01-04"} | ${"1 Adar I -1240"}
    ${"-005000-02-02"} | ${"30 Adar I -1240"}
    ${"-005001-02-13"} | ${"29 Adar -1241"}
    ${"-005000-08-27"} | ${"29 Elul -1240"}
    ${"+084609-12-04"} | ${"1 Tevet 88369"}
    ${"+084610-09-25"} | ${"1 Tishri 88370"}
    ${"+189393-11-23"} | ${"28 Elul 193151"}
    ${"+189393-11-24"} | ${"29 Elul 193151"}
    ${"2024-03-15"}    | ${"5 Adar II 5784"}
  `("formatDate($iso) is $expected", ({ iso, expected }) => {
    expect(formatDate(iso, HEBREW, long)).toBe(expected);
  });

  it("keeps the weekday", () => {
    expect(formatDate("-005000-06-15", HEBREW, { dateStyle: "full" })).toBe(
      "Sunday, 15 Tamuz -1240",
    );
  });

  it.each`
    type       | expected
    ${"day"}   | ${"15"}
    ${"month"} | ${"Tamuz"}
    ${"year"}  | ${"-1240"}
  `("formatDateToParts gives the true $type", ({ type, expected }) => {
    const parts = formatDateToParts("-005000-06-15", HEBREW, long);
    expect(parts.find((part) => part.type === type)?.value).toBe(expected);
  });

  it.each`
    locale              | day      | month
    ${"he-u-ca-hebrew"} | ${"ט״ו"} | ${"תמוז"}
  `("prints the true day in $locale", ({ locale, day, month }) => {
    const text = formatDate("-005000-06-15", locale as string, long);
    expect(text).toContain(day);
    expect(text).toContain(month);
  });

  it("prints a two-digit month-day-year", () => {
    const parts = formatDateToParts("-005000-06-15", HEBREW, {
      year: "2-digit",
      month: "long",
      day: "2-digit",
    });
    expect(parts.map((part) => part.value).join("")).toContain("15 Tamuz");
  });

  it.each`
    value                                  | expected
    ${"-005000-06-15T23:30:00+00:00[UTC]"} | ${["15 Tamuz -1240", "11:30"]}
    ${"+084610-09-25T00:15:00+00:00[UTC]"} | ${["1 Tishri 88370", "12:15"]}
    ${"+189393-11-23T10:00:00+00:00[UTC]"} | ${["28 Elul 193151", "10:00"]}
  `("formatZonedDateTime($value) keeps the time", ({ value, expected }) => {
    const text = formatZonedDateTime(value as string, HEBREW, {
      dateStyle: "long",
      timeStyle: "short",
    });
    for (const piece of expected as string[]) {
      expect(text).toContain(piece);
    }
  });
});

describe("a Hebrew range with a miscounted end prints the true days", () => {
  it.each`
    start              | end                | options                              | expected
    ${"-005000-06-15"} | ${"-005000-06-16"} | ${long}                              | ${"15 - 16 Tamuz -1240"}
    ${"-005000-06-15"} | ${"-004999-06-05"} | ${long}                              | ${"15 Tamuz -1240 - 15 Tamuz -1239"}
    ${"-003761-11-16"} | ${"-003761-11-17"} | ${long}                              | ${"30 Kislev - 1 Tevet 0"}
    ${"-005002-11-17"} | ${"-005001-11-06"} | ${{ month: "long", day: "numeric" }} | ${"30 Kislev -1241 - 1 Tevet -1240"}
    ${"-005000-06-15"} | ${"2024-03-15"}    | ${long}                              | ${"15 Tamuz -1240 - 5 Adar II 5784"}
    ${"+084610-09-24"} | ${"+084610-09-25"} | ${long}                              | ${"29 Elul 88369 - 1 Tishri 88370"}
  `(
    "formatDateRange($start, $end) is $expected",
    ({ start, end, options, expected }) => {
      expect(formatDateRange(start, end, HEBREW, options)).toBe(expected);
    },
  );

  it.each`
    start              | end                | expected
    ${"-005000-06-15"} | ${"-005000-06-16"} | ${"15 - 16 Tamuz -1240"}
    ${"+189393-11-23"} | ${"+189393-11-24"} | ${"28 - 29 Elul 193151"}
  `(
    "formatZonedRange($start, $end) is $expected",
    ({ start, end, expected }) => {
      expect(formatZonedRange(zoned(start), zoned(end), HEBREW, long)).toBe(
        expected,
      );
    },
  );
});

describe("a repaired Hebrew text reads back", () => {
  it.each`
    iso
    ${"-003761-11-16"}
    ${"-003761-09-07"}
    ${"-003761-08-20"}
  `("parseDateWithPattern round-trips $iso", ({ iso }) => {
    const text = formatDate(iso as string, HEBREW, long);
    expect(parseDateWithPattern(text, "d MMMM yyyy", HEBREW)).toBe(iso);
  });
});

describe("a date the engine reads right keeps the engine's own text", () => {
  it.each`
    iso
    ${"-003761-11-17"}
    ${"2024-03-15"}
    ${"+084000-01-01"}
    ${"+100000-06-15"}
  `("formatDate($iso) is the engine's text", ({ iso }) => {
    const ms = Temporal.PlainDate.from(iso as string).toZonedDateTime(
      "UTC",
    ).epochMilliseconds;
    expect(formatDate(iso, HEBREW, long)).toBe(
      new Intl.DateTimeFormat(HEBREW, { ...long, timeZone: "UTC" }).format(ms),
    );
  });
});

/*
 * The range's layout is the engine's own: with every digit run masked, a range with a miscounted
 * end reads as the engine writes it, so only day and year digits differ.
 */
describe("a repaired Hebrew range keeps the engine's layout", () => {
  const masked = (text: string) => text.replaceAll(/\p{Nd}+/gu, "#");
  const first = Temporal.Instant.from(
    "-005000-06-15T10:20:00Z",
  ).epochMilliseconds;
  const second = Temporal.Instant.from(
    "-005000-06-16T10:20:00Z",
  ).epochMilliseconds;

  it.each`
    locale
    ${"en"}
    ${"he"}
    ${"he-IL"}
    ${"he-u-nu-hebr"}
    ${"yi"}
    ${"my"}
    ${"te"}
    ${"gl"}
    ${"de"}
    ${"zh"}
    ${"ja"}
    ${"hi"}
    ${"ar"}
    ${"lg"}
  `("in $locale for every style", ({ locale }) => {
    const options: Intl.DateTimeFormatOptions[] = [
      { dateStyle: "full" },
      { dateStyle: "long" },
      { dateStyle: "medium" },
      { dateStyle: "short" },
      { timeStyle: "short" },
      { timeStyle: "full" },
      { dateStyle: "medium", timeStyle: "long" },
      { year: "numeric", month: "2-digit", day: "2-digit" },
      { year: "2-digit", month: "long" },
      { year: "numeric", month: "long" },
      { month: "long", day: "numeric" },
    ];
    for (const each of options) {
      const asked = { ...each, calendar: "hebrew", timeZone: "UTC" };
      const own = new Intl.DateTimeFormat(locale as string, asked);
      const repaired = cachedFormatter(
        "DateTimeFormat",
        locale as string,
        asked,
      );
      ensureRangeHooks();
      expect(masked(repaired.formatRange(first, second))).toBe(
        masked(own.formatRange(first, second)),
      );
    }
  });

  // Temporal: the days are 15 and 16 Tamuz -1240. The layout is the engine's for two true dates.
  it.each`
    locale  | options                                                  | expected
    ${"he"} | ${{ dateStyle: "long" }}                                 | ${"15 - 16 בתמוז -1240"}
    ${"he"} | ${{ timeStyle: "short" }}                                | ${"15 בתמוז -1240, 10:20 - 16 בתמוז -1240, 10:20"}
    ${"te"} | ${{ year: "numeric", month: "long" }}                    | ${"తముజ్ -1240"}
    ${"my"} | ${{ year: "2-digit", month: "long" }}                    | ${"AM -၄၀ Tamuz"}
    ${"my"} | ${{ year: "numeric", month: "2-digit", day: "2-digit" }} | ${"AM ၁၅/၁၁/-၁၂၄၀ - AM ၁၆/၁၁/-၁၂၄၀"}
    ${"gl"} | ${{ dateStyle: "full" }}                                 | ${"domingo, 15 de Tamuz de -1240 AM - luns, 16 de Tamuz de -1240 AM"}
  `(
    "formatZonedRange in $locale with $options is $expected",
    ({ locale, options, expected }) => {
      const text = formatZonedRange(
        "-005000-06-15T10:20:00+00:00[UTC]",
        "-005000-06-16T10:20:00+00:00[UTC]",
        `${locale}-u-ca-hebrew`,
        options,
      );
      expect(text).toBe(expected);
    },
  );

  // Temporal: 1 Tishri and 11 Heshvan 88370, on the two sides of the end of daylight saving.
  it.each`
    options                  | expected
    ${{ timeStyle: "long" }} | ${"1 Tishri 88370, 10:20:00 AM GMT-4 - 11 Heshvan 88370, 10:20:00 AM GMT-5"}
  `(
    "names both zones and both dates with $options",
    ({ options, expected }) => {
      const text = formatZonedRange(
        "+084610-09-25T10:20:00-04:00[America/New_York]",
        "+084610-11-04T10:20:00-05:00[America/New_York]",
        HEBREW,
        options,
      );
      expect(text).toBe(expected);
    },
  );
});

/*
 * ICU 77 also counts some ordinary years a day off (ICU-23069). The days are Temporal's.
 */
describe("a Hebrew date near our own time prints the true day", () => {
  it.each`
    iso             | expected
    ${"1128-11-02"} | ${"1 Kislev 4889"}
    ${"2045-12-04"} | ${"25 Kislev 5806"}
    ${"3802-12-09"} | ${"30 Heshvan 7563"}
  `("formatDate($iso) is $expected", ({ iso, expected }) => {
    expect(formatDate(iso, HEBREW, long)).toBe(expected);
  });

  it("prints every day of a span the faulty engines shift", () => {
    let date = Temporal.PlainDate.from("2045-11-01");
    for (let day = 0; day < 120; day++, date = date.add({ days: 1 })) {
      const parts = formatDateToParts(date.toString(), HEBREW, long);
      const truth = date.withCalendar("hebrew");
      expect(parts.find((part) => part.type === "day")?.value).toBe(
        String(truth.day),
      );
    }
  });

  it("prints a range of them", () => {
    expect(formatDateRange("2045-12-04", "2045-12-05", HEBREW, long)).toBe(
      "25 - 26 Kislev 5806",
    );
  });
});

describe("a two-digit year of a whole century before year 0 keeps its sign", () => {
  const short: Intl.DateTimeFormatOptions = {
    year: "2-digit",
    month: "short",
    day: "numeric",
  };

  it.each`
    start              | end                | expected
    ${"-004861-10-30"} | ${"-004861-11-02"} | ${"9 - 12 Kislev -00"}
    ${"-004861-10-30"} | ${"-004760-11-02"} | ${"9 Kislev -00 - 19 Kislev -99"}
  `(
    "formatDateRange($start, $end) with two-digit years is $expected",
    ({ start, end, expected }) => {
      expect(formatDateRange(start, end, HEBREW, short)).toBe(expected);
    },
  );
});

/*
 * The first year of the supported range, -268058, starts before the first date of the range.
 * -271821-04-20 is its 5 Av and -271821-06-13 its 30 Elul - 29 days.
 */
describe("a range from the first days of the supported range prints", () => {
  it.each`
    start              | end                | expected
    ${"-271821-04-20"} | ${"-005000-06-15"} | ${"5 Av -268058 - 15 Tamuz -1240"}
    ${"-005000-06-15"} | ${"-271821-04-20"} | ${"15 Tamuz -1240 - 5 Av -268058"}
  `(
    "formatDateRange($start, $end) from the range's edge is $expected",
    ({ start, end, expected }) => {
      expect(formatDateRange(start, end, HEBREW, long)).toBe(expected);
    },
  );

  it("prints it for zoned values", () => {
    expect(
      formatZonedRange(
        zoned("-271821-04-21"),
        zoned("-005000-06-15"),
        HEBREW,
        long,
      ),
    ).toBe("6 Av -268058 - 15 Tamuz -1240");
  });
});
