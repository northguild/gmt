import { lunisolarFieldsOf } from "./lunisolar";
import { epochDayOfIso, isoOfEpochDay } from "./lunisolar/fields";
import {
  forgetLunisolarText,
  hostLunisolarFields,
  hostMonthTwin,
  printsDateField,
} from "./lunisolarText";

function prints(locale: string, options: Intl.DateTimeFormatOptions): boolean {
  const formatter = new Intl.DateTimeFormat(locale, options);
  return printsDateField(formatter, formatter.resolvedOptions());
}

describe("printsDateField", () => {
  // ECMA-402 ToDateTimeOptions: with no field asked for, year, month and day are added.
  it.each`
    locale               | options                      | why
    ${"en"}              | ${{}}                        | ${"defaults add year, month and day"}
    ${"en"}              | ${{ dateStyle: "short" }}    | ${"dateStyle"}
    ${"en"}              | ${{ year: "numeric" }}       | ${"year"}
    ${"en"}              | ${{ month: "long" }}         | ${"month"}
    ${"en"}              | ${{ day: "numeric" }}        | ${"day"}
    ${"en"}              | ${{ era: "short" }}          | ${"era"}
    ${"en"}              | ${{ timeZoneName: "short" }} | ${"a zone name alone still adds the date defaults"}
    ${"en-u-ca-chinese"} | ${{}}                        | ${"chinese defaults"}
    ${"zh-u-ca-chinese"} | ${{ year: "numeric" }}       | ${"chinese year prints relatedYear and yearName"}
    ${"ko-u-ca-dangi"}   | ${{ month: "numeric" }}      | ${"dangi month"}
  `("is true for $locale with $options ($why)", ({ locale, options }) => {
    expect(prints(locale, options)).toBe(true);
  });

  // The week and the time of day do not depend on the calendar (ECMA-402 ToLocalTime).
  it.each`
    locale               | options
    ${"en"}              | ${{ hour: "numeric" }}
    ${"en"}              | ${{ hour: "numeric", minute: "numeric" }}
    ${"en"}              | ${{ weekday: "long" }}
    ${"en"}              | ${{ timeStyle: "short" }}
    ${"en"}              | ${{ fractionalSecondDigits: 3 }}
    ${"zh-u-ca-chinese"} | ${{ hour: "numeric" }}
    ${"zh-u-ca-chinese"} | ${{ weekday: "long" }}
    ${"ko-u-ca-dangi"}   | ${{ timeStyle: "short" }}
  `("is false for $locale with $options", ({ locale, options }) => {
    expect(prints(locale, options)).toBe(false);
  });

  it("reads the parts when the resolved options name no date field", () => {
    const formatter = new Intl.DateTimeFormat("en", { hour: "numeric" });
    const resolved = formatter.resolvedOptions();
    // TypeScript's lib types (as of TS 5.9) omit ECMA-402's `relatedYear` part type.
    const relatedYear = {
      type: "relatedYear",
      value: "2027",
    } as unknown as Intl.DateTimeFormatPart;
    vi.spyOn(formatter, "formatToParts").mockReturnValue([relatedYear]);
    expect(printsDateField(formatter, resolved)).toBe(true);
  });

  it("is false when the formatter cannot format", () => {
    const formatter = new Intl.DateTimeFormat("en", { hour: "numeric" });
    const resolved = formatter.resolvedOptions();
    vi.spyOn(formatter, "formatToParts").mockImplementation(() => {
      throw new RangeError("cannot format");
    });
    expect(printsDateField(formatter, resolved)).toBe(false);
  });
});

describe("hostLunisolarFields", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    forgetLunisolarText();
  });

  // Dates every host reads alike. Hosts differ on others: 1917-03-23 is the first day of month 3 in
  // Node's ICU4C and of leap month 2 in Firefox 155.
  it.each`
    calendar     | year    | month | day   | expected
    ${"chinese"} | ${2024} | ${7}  | ${10} | ${{ year: 2024, monthCode: "M06", day: 5 }}
    ${"dangi"}   | ${2024} | ${7}  | ${10} | ${{ year: 2024, monthCode: "M06", day: 5 }}
    ${"chinese"} | ${2023} | ${3}  | ${22} | ${{ year: 2023, monthCode: "M02L", day: 1 }}
  `(
    "reads $calendar $year-$month-$day as $expected",
    ({
      calendar,
      year,
      month,
      day,
      expected,
    }: {
      calendar: "chinese" | "dangi";
      year: number;
      month: number;
      day: number;
      expected: { year: number; monthCode: string; day: number };
    }) => {
      expect(hostLunisolarFields({ year, month, day }, calendar)).toEqual(
        expected,
      );
    },
  );

  // Node's ICU4C prints month 13 on +070000-12-31, which is no month of the lunisolar year.
  it.each`
    month      | expected
    ${"3"}     | ${{ year: 1917, monthCode: "M03", day: 1 }}
    ${"2bis"}  | ${{ year: 1917, monthCode: "M02L", day: 1 }}
    ${"12"}    | ${{ year: 1917, monthCode: "M12", day: 1 }}
    ${"13"}    | ${null}
    ${"13bis"} | ${null}
    ${""}      | ${null}
  `(
    "reads the host's month part '$month' as $expected",
    ({
      month,
      expected,
    }: {
      month: string;
      expected: { year: number; monthCode: string; day: number } | null;
    }) => {
      forgetLunisolarText();
      // TypeScript's lib types (as of TS 5.9) omit ECMA-402's `relatedYear` part type.
      vi.spyOn(Intl.DateTimeFormat.prototype, "formatToParts").mockReturnValue([
        { type: "month", value: month },
        { type: "day", value: "1" },
        { type: "relatedYear", value: "1917" },
      ] as unknown as Intl.DateTimeFormatPart[]);
      expect(
        hostLunisolarFields({ year: 1917, month: 3, day: 23 }, "chinese"),
      ).toEqual(expected);
    },
  );
});

describe("hostMonthTwin", () => {
  const CODES = [
    ...Array.from(
      { length: 12 },
      (_, index) => `M${String(index + 1).padStart(2, "0")}`,
    ),
    ...Array.from(
      { length: 12 },
      (_, index) => `M${String(index + 1).padStart(2, "0")}L`,
    ),
  ];

  afterEach(() => {
    vi.restoreAllMocks();
    forgetLunisolarText();
  });

  // A leap month has no major solar term, so the host's leap month xx falls near one date a year:
  // the search probes about one date a year, not every month. The bound is host reads, which
  // do not depend on the machine's speed: at 25 us each, 1500 reads are under 40 ms.
  it.each`
    calendar
    ${"chinese"}
    ${"dangi"}
  `(
    "finds a host date for each of the 24 month codes in $calendar, reading that code, within 1500 host reads each",
    ({ calendar }: { calendar: "chinese" | "dangi" }) => {
      const spy = vi.spyOn(Intl.DateTimeFormat.prototype, "formatToParts");
      const over: string[] = [];
      const wrong: string[] = [];
      for (const code of CODES) {
        forgetLunisolarText();
        spy.mockClear();
        const twin = hostMonthTwin(calendar, code);
        if (spy.mock.calls.length > 1500) {
          over.push(`${code} ${spy.mock.calls.length}`);
        }
        if (
          twin === null ||
          hostLunisolarFields(twin, calendar)?.monthCode !== code
        ) {
          wrong.push(code);
        }
      }
      expect(wrong).toEqual([]);
      expect(over).toEqual([]);
    },
  );

  it("a search for a leap month leaves the readings of earlier dates in the cache", () => {
    forgetLunisolarText();
    hostLunisolarFields({ year: 2024, month: 7, day: 10 }, "chinese");
    hostMonthTwin("chinese", "M01L");
    const spy = vi.spyOn(Intl.DateTimeFormat.prototype, "formatToParts");
    hostLunisolarFields({ year: 2024, month: 7, day: 10 }, "chinese");
    expect(spy).not.toHaveBeenCalled();
  });

  it("a month twin that was found is kept, so the second ask reads nothing", () => {
    forgetLunisolarText();
    hostMonthTwin("chinese", "M01L");
    const spy = vi.spyOn(Intl.DateTimeFormat.prototype, "formatToParts");
    hostMonthTwin("chinese", "M01L");
    expect(spy).not.toHaveBeenCalled();
  });

  // The host has no thirteenth month: a month code outside M01 to M12, with or without a leap
  // marker, is absent, and the answer is immediate (the host prints "13" only from year +067296).
  it.each`
    calendar     | code
    ${"chinese"} | ${"M13"}
    ${"chinese"} | ${"M13L"}
    ${"chinese"} | ${"M00"}
    ${"dangi"}   | ${"M13L"}
    ${"dangi"}   | ${"M1"}
  `(
    "gives null for the absent code '$code' in $calendar without reading the host",
    ({ calendar, code }: { calendar: "chinese" | "dangi"; code: string }) => {
      const spy = vi.spyOn(Intl.DateTimeFormat.prototype, "formatToParts");
      expect(hostMonthTwin(calendar, code)).toBeNull();
      expect(spy).not.toHaveBeenCalled();
    },
  );

  // Every month code GMT's own fields give any day from 1900 to 2102 has a host month twin.
  it.each`
    calendar
    ${"chinese"}
    ${"dangi"}
  `(
    "finds a host date for every month code that occurs from 1900 to 2102 in $calendar",
    ({ calendar }: { calendar: "chinese" | "dangi" }) => {
      const codes = new Set<string>();
      const first = epochDayOfIso({ year: 1900, month: 1, day: 1 });
      const last = epochDayOfIso({ year: 2102, month: 12, day: 31 });
      for (let day = first; day <= last; day += 7) {
        codes.add(lunisolarFieldsOf(isoOfEpochDay(day), calendar).monthCode);
      }
      expect(codes.size).toBeGreaterThan(12);
      const missing = [...codes].filter((code) => {
        const twin = hostMonthTwin(calendar, code);
        return (
          twin === null ||
          hostLunisolarFields(twin, calendar)?.monthCode !== code
        );
      });
      expect(missing).toEqual([]);
    },
  );
});
