import { MustTestLocales } from "../../test";
import {
  BOUNDED_CHILD_TEST_TIMEOUT_MS,
  runInBoundedChild,
} from "../../test/boundedChild";
import { MustTestCalendars } from "../../test/calendarMatrix";
import { formatDate } from "../format/formatDate";
import { formatDateToParts } from "../format/formatDateToParts";
import { parseDateTimeWithPattern } from "./parseDateTimeWithPattern";
import { parseDateWithPattern } from "./parseDateWithPattern";
import { parseMonthDayWithPattern } from "./parseMonthDayWithPattern";
import { parseTimeWithPattern } from "./parseTimeWithPattern";
import { parseYearMonthWithPattern } from "./parseYearMonthWithPattern";

// The locale argument decides the calendar the text is read in: a `-u-ca-` keyword names it
// (ECMA-402 ResolveLocale). Expected ISO dates are Temporal's calendar arithmetic: 1 Farvardin 1403
// is 2024-03-20, and 2567 BE is 2024.
describe("parseDateWithPattern in the calendar the locale names", () => {
  it.each`
    value                       | pattern                    | locale                   | expected
    ${"20/03/2567"}             | ${"dd/MM/yyyy"}            | ${"th-TH-u-ca-buddhist"} | ${"2024-03-20"}
    ${"20/03/2567"}             | ${"dd/MM/yyyy"}            | ${"th-TH"}               | ${""}
    ${"29/02/2567"}             | ${"dd/MM/yyyy"}            | ${"th-TH-u-ca-buddhist"} | ${"2024-02-29"}
    ${"29/02/2566"}             | ${"dd/MM/yyyy"}            | ${"th-TH-u-ca-buddhist"} | ${""}
    ${"۱۴۰۳/۰۱/۰۱"}             | ${"yyyy/MM/dd"}            | ${"fa-IR-u-ca-persian"}  | ${"2024-03-20"}
    ${"1403/02/31"}             | ${"yyyy/MM/dd"}            | ${"fa-IR-u-ca-persian"}  | ${"2024-05-20"}
    ${"1403/12/31"}             | ${"yyyy/MM/dd"}            | ${"fa-IR-u-ca-persian"}  | ${""}
    ${"۱ فروردین ۱۴۰۳"}         | ${"d MMMM yyyy"}           | ${"fa-IR-u-ca-persian"}  | ${"2024-03-20"}
    ${"۱۵ مارس ۲۰۲۴"}           | ${"d MMMM yyyy"}           | ${"fa-IR-u-ca-gregory"}  | ${"2024-03-15"}
    ${"۱۵ مارس ۲۰۲۴"}           | ${"d MMMM yyyy"}           | ${"fa-IR"}               | ${""}
    ${"10 Adar II 5784"}        | ${"d MMMM yyyy"}           | ${"en-u-ca-hebrew"}      | ${"2024-03-20"}
    ${"10 Adar 5784"}           | ${"d MMMM yyyy"}           | ${"en-u-ca-hebrew"}      | ${""}
    ${"10 Adar I 5785"}         | ${"d MMMM yyyy"}           | ${"en-u-ca-hebrew"}      | ${""}
    ${"10/06/5784"}             | ${"dd/MM/yyyy"}            | ${"en-u-ca-hebrew"}      | ${""}
    ${"10 Adar 5785"}           | ${"d MMMM yyyy"}           | ${"en-u-ca-hebrew"}      | ${"2025-03-10"}
    ${"Reiwa 6 March 20"}       | ${"GGGG yyyy MMMM d"}      | ${"en-u-ca-japanese"}    | ${"2024-03-20"}
    ${"6-03-20"}                | ${"yyyy-MM-dd"}            | ${"en-u-ca-japanese"}    | ${""}
    ${"Keiō 3 March 20"}        | ${"GGGG yyyy MMMM d"}      | ${"en-u-ca-japanese"}    | ${""}
    ${"民國113年3月20日"}       | ${"GGGGyyyy年M月d日"}      | ${"zh-TW-u-ca-roc"}      | ${"2024-03-20"}
    ${"03/13/1740"}             | ${"dd/MM/yyyy"}            | ${"en-u-ca-coptic"}      | ${"2024-09-08"}
    ${"1 Second Monthbis 2023"} | ${"d MMMM yyyy"}           | ${"en-u-ca-chinese"}     | ${"2023-03-22"}
    ${"令和元年5月1日"}         | ${"GGGGy年M月d日"}         | ${"ja-JP-u-ca-japanese"} | ${""}
    ${"令和元年5月1日"}         | ${"GGGGyyyy年M月d日"}      | ${"ja-JP-u-ca-japanese"} | ${"2019-05-01"}
    ${"令和1年5月1日"}          | ${"GGGGyyyy年M月d日"}      | ${"ja-JP-u-ca-japanese"} | ${"2019-05-01"}
    ${"2024(甲辰)年正月15日"}   | ${"yyyy'(甲辰)年'MMMMd日"} | ${"ja-JP-u-ca-chinese"}  | ${"2024-02-24"}
    ${"AM5784年6月15日"}        | ${"GGGGyyyy年M月d日"}      | ${"ja-JP-u-ca-hebrew"}   | ${""}
    ${"AM5784年6月15日"}        | ${"GGGGyyyy年MMMMd日"}     | ${"ja-JP-u-ca-hebrew"}   | ${"2024-02-24"}
    ${"20 March 2024"}          | ${"d MMMM yyyy"}           | ${"en-u-ca-islamic"}     | ${""}
    ${"2024-03-20"}             | ${"yyyy-MM-dd"}            | ${"en-u-ca-iso8601"}     | ${"2024-03-20"}
    ${"2024-03-20"}             | ${"yyyy-MM-dd"}            | ${MustTestLocales.enUS}  | ${"2024-03-20"}
    ${"2024-03-20"}             | ${"yyyy-MM-dd"}            | ${"ps-AF"}               | ${""}
  `(
    "returns '$expected' for '$value' against '$pattern' in $locale",
    ({ value, pattern, locale, expected }) => {
      expect(parseDateWithPattern(value, pattern, locale)).toBe(expected);
    },
  );

  // A month or era name may hold the very text that follows it in the pattern, so the first place
  // the pattern fits is not always where the name ends.
  it.each`
    value                             | pattern                       | locale                        | expected
    ${"13 จุมาดา II ฮ.ศ. 1446"}        | ${"d MMMM GG yyyy"}           | ${"th-TH-u-ca-islamic-civil"} | ${"2024-12-15"}
    ${"15 อาดาร์ I ย.ศ. 5784"}         | ${"d MMMM GGGG yyyy"}         | ${"th-TH-u-ca-hebrew"}        | ${"2024-02-24"}
    ${"1446. g. 13. 2. džumādā AH"}   | ${"yyyy'. g. 'd'. 'MMMM GG"}  | ${"lv-u-ca-islamic-civil"}    | ${"2024-12-15"}
    ${"1850 m. po Kr. birželio 6 d."} | ${"yyyy' m. 'GG MMMM d' d.'"} | ${"lt-u-ca-japanese"}         | ${"1850-06-06"}
  `(
    "returns '$expected' for the spaced names of '$value' against '$pattern' in $locale",
    ({ value, pattern, locale, expected }) => {
      expect(parseDateWithPattern(value, pattern, locale)).toBe(expected);
    },
  );

  it.each`
    value         | locale                   | yearWindow   | expected
    ${"20/03/67"} | ${"th-TH-u-ca-buddhist"} | ${2500}      | ${"2024-03-20"}
    ${"20/03/67"} | ${"th-TH-u-ca-buddhist"} | ${"rolling"} | ${"2024-03-20"}
  `(
    "reads the two-digit year of '$value' in $locale within the window $yearWindow of that calendar",
    ({ value, locale, yearWindow, expected }) => {
      expect(
        parseDateWithPattern(value, "dd/MM/yy", locale, { yearWindow }),
      ).toBe(expected);
    },
  );
});

// Some hosts write a chinese or dangi year as its position in the 60-year cycle (`fr` 41 in 2024)
// in a numeric or a short-month date, so a written year of 1 to 60 does not say which year it is.
// Expected ISO dates are Temporal's: day 15 of month 1 of chinese year 2024 is 2024-02-24.
describe("parseDateWithPattern where the host writes the cycle year", () => {
  it.each`
    value          | pattern       | locale                | expected
    ${"15/1/41"}   | ${"d/M/yyyy"} | ${"fr-u-ca-chinese"}  | ${""}
    ${"6/3/40"}    | ${"d/M/yyyy"} | ${"fr-u-ca-chinese"}  | ${""}
    ${"15/1/41"}   | ${"d/M/yyyy"} | ${"fr-u-ca-dangi"}    | ${""}
    ${"41-1-15"}   | ${"yyyy-M-d"} | ${"th-u-ca-chinese"}  | ${""}
    ${"15.1.41"}   | ${"d.M.yyyy"} | ${"fi-u-ca-chinese"}  | ${""}
    ${"15/1/2024"} | ${"d/M/yyyy"} | ${"fr-u-ca-chinese"}  | ${"2024-02-24"}
    ${"2024-1-15"} | ${"yyyy-M-d"} | ${"th-u-ca-chinese"}  | ${"2024-02-24"}
    ${"20/3/2567"} | ${"d/M/yyyy"} | ${"fr-u-ca-buddhist"} | ${"2024-03-20"}
  `(
    "returns '$expected' for '$value' against '$pattern' in $locale",
    ({ value, pattern, locale, expected }) => {
      expect(parseDateWithPattern(value, pattern, locale)).toBe(expected);
    },
  );

  it.each`
    value        | yearWindow
    ${"15/1/41"} | ${"rolling"}
    ${"15/1/41"} | ${2000}
  `(
    "returns '' for the two-digit cycle year of '$value' within the window $yearWindow",
    ({ value, yearWindow }) => {
      expect(
        parseDateWithPattern(value, "d/M/yy", "fr-u-ca-chinese", {
          yearWindow,
        }),
      ).toBe("");
    },
  );

  it.each`
    value                | expected
    ${"15/1/41 14:30"}   | ${""}
    ${"15/1/2024 14:30"} | ${"2024-02-24T14:30:00"}
  `(
    "parseDateTimeWithPattern returns '$expected' for '$value' in fr-u-ca-chinese",
    ({ value, expected }) => {
      expect(
        parseDateTimeWithPattern(value, "d/M/yyyy HH:mm", "fr-u-ca-chinese"),
      ).toBe(expected);
    },
  );
});

// No text writes an era year below 1, so a window that carries an era starts no lower than 1.
// Shōwa 1 is 1926, so Shōwa 58 is 1983.
describe("parse*WithPattern reads a two-digit era year", () => {
  it.each`
    value               | yearWindow   | expected
    ${"昭和58年1月5日"} | ${"rolling"} | ${"1983-01-05"}
    ${"昭和63年1月5日"} | ${"rolling"} | ${"1988-01-05"}
    ${"昭和64年1月5日"} | ${"rolling"} | ${"1989-01-05"}
    ${"令和06年4月1日"} | ${"rolling"} | ${"2024-04-01"}
    ${"令和00年4月1日"} | ${0}         | ${""}
    ${"令和06年4月1日"} | ${0}         | ${"2024-04-01"}
  `(
    "returns '$expected' for '$value' within the window $yearWindow",
    ({ value, yearWindow, expected }) => {
      expect(
        parseDateWithPattern(value, "GGGGyy年M月d日", "ja-JP-u-ca-japanese", {
          yearWindow,
        }),
      ).toBe(expected);
    },
  );

  it("parseYearMonthWithPattern returns 1985-01 for 昭和60年1月 in the rolling window", () => {
    expect(
      parseYearMonthWithPattern(
        "昭和60年1月",
        "GGGGyy年M月",
        "ja-JP-u-ca-japanese",
        { yearWindow: "rolling" },
      ),
    ).toBe("1985-01");
  });

  it.each`
    value            | expected
    ${"15/03/00 AD"} | ${""}
    ${"15/03/00 BC"} | ${""}
    ${"15/03/01 BC"} | ${"0000-03-15"}
  `(
    "returns '$expected' for '$value' in en within the window 0",
    ({ value, expected }) => {
      expect(
        parseDateWithPattern(value, "dd/MM/yy GG", "en", { yearWindow: 0 }),
      ).toBe(expected);
    },
  );
});

describe("the other pattern parsers in the calendar the locale names", () => {
  it("returns 2024-03-20T14:30:00 for a buddhist date and time", () => {
    expect(
      parseDateTimeWithPattern(
        "20/03/2567 14:30",
        "dd/MM/yyyy HH:mm",
        "th-TH-u-ca-buddhist",
      ),
    ).toBe("2024-03-20T14:30:00");
  });

  it.each`
    value              | pattern             | locale                   | expected
    ${"มีนาคม 2567"}    | ${"MMMM yyyy"}      | ${"th-TH-u-ca-buddhist"} | ${"2024-03"}
    ${"มีนาคม 2567"}    | ${"MMMM yyyy"}      | ${"th-TH"}               | ${""}
    ${"فروردین ۱۴۰۳"}  | ${"MMMM yyyy"}      | ${"fa-IR-u-ca-persian"}  | ${""}
    ${"Reiwa 6 March"} | ${"GGGG yyyy MMMM"} | ${"en-u-ca-japanese"}    | ${"2024-03"}
    ${"民國113年3月"}  | ${"GGGGyyyy年M月"}  | ${"zh-TW-u-ca-roc"}      | ${"2024-03"}
    ${"Nisan 5784"}    | ${"MMMM yyyy"}      | ${"en-u-ca-hebrew"}      | ${""}
  `(
    "parseYearMonthWithPattern returns '$expected' for '$value' in $locale",
    ({ value, pattern, locale, expected }) => {
      expect(parseYearMonthWithPattern(value, pattern, locale)).toBe(expected);
    },
  );

  it.each`
    value            | pattern     | locale                   | expected
    ${"۱۵ مارس"}     | ${"d MMMM"} | ${"fa-IR-u-ca-gregory"}  | ${"--03-15"}
    ${"۱۵ مارس"}     | ${"d MMMM"} | ${"fa-IR"}               | ${""}
    ${"29 กุมภาพันธ์"}  | ${"d MMMM"} | ${"th-TH-u-ca-buddhist"} | ${"--02-29"}
    ${"29/02"}       | ${"dd/MM"}  | ${"th-TH"}               | ${""}
    ${"September 1"} | ${"MMMM d"} | ${"en-u-ca-islamic"}     | ${""}
    ${"Nisan 1"}     | ${"MMMM d"} | ${"en-u-ca-hebrew"}      | ${""}
  `(
    "parseMonthDayWithPattern returns '$expected' for '$value' in $locale",
    ({ value, pattern, locale, expected }) => {
      expect(parseMonthDayWithPattern(value, pattern, locale)).toBe(expected);
    },
  );

  it.each`
    locale
    ${"fa-IR"}
    ${"th-TH"}
    ${"en-u-ca-islamic"}
  `("parseTimeWithPattern reads 14:30 in $locale", ({ locale }) => {
    expect(parseTimeWithPattern("14:30", "HH:mm", locale)).toBe("14:30:00");
  });
});

// A host's month number is its position in the year in a Hebrew date, which no number token reads;
// written with the literal after it, it is the month's stand-alone name (`ja` 6月).
function withMonthNames(
  parts: readonly { type: string; value: string }[],
): { type: string; value: string }[] {
  const merged = parts.map((part) => ({ ...part }));
  const at = merged.findIndex((part) => part.type === "month");
  const month = merged[at];
  const next = merged[at + 1];
  if (month && next && /^\p{Nd}+$/u.test(month.value)) {
    month.value += next.value;
    month.type = "monthName";
    next.value = "";
  }
  return merged;
}

// The pattern that describes a formatted date, built from the formatter's own parts.
function patternOf(
  parts: readonly { type: string; value: string }[],
  eraToken: string,
  monthToken?: string,
): string {
  let pattern = "";
  let literal = "";
  const flush = () => {
    if (literal !== "") pattern += `'${literal.replaceAll("'", "''")}'`;
    literal = "";
  };
  const tokens: Record<string, (value: string) => string> = {
    day: () => "d",
    month: (value) => monthToken ?? (/^\p{Nd}+$/u.test(value) ? "M" : "MMMM"),
    monthName: () => "MMMM",
    year: () => "yyyy",
    relatedYear: () => "yyyy",
    era: () => eraToken,
  };
  // `formatDate` trims the space an unnamed era leaves in front.
  const shown = parts[0]?.value.trim() === "" ? parts.slice(1) : parts;
  for (const { type, value } of shown) {
    const token = tokens[type];
    if (token === undefined) {
      // Some runtimes' parts hold U+202F where `formatDate` returns a space.
      literal += value.replaceAll("\u202f", " ");
      continue;
    }
    flush();
    pattern += token(value);
  }
  flush();
  return pattern;
}

const nativeLocale: Record<keyof typeof MustTestCalendars, string> = {
  iso8601: "de-DE",
  gregory: "fa-IR",
  hebrew: "he-IL",
  "islamic-civil": "ar-SA",
  "islamic-tbla": "ar-EG",
  "islamic-umalqura": "ar-SA",
  japanese: "zh-CN",
  buddhist: "th-TH",
  roc: "zh-TW",
  persian: "fa-IR",
  indian: "hi-IN",
  ethiopic: "am-ET",
  ethioaa: "am-ET",
  coptic: "ar-EG",
  chinese: "zh-CN",
  dangi: "ko-KR",
};

const roundTripRows = Object.values(MustTestCalendars).flatMap((calendar) =>
  [
    ...new Set([
      MustTestLocales.enUS,
      MustTestLocales.jaJP,
      nativeLocale[calendar],
    ]),
  ].map((locale) => ({ calendar, tag: `${locale}-u-ca-${calendar}` })),
);

// A Gregorian leap and common year, a Hebrew leap year (Adar I 5784) and common year (5785), a
// Chinese leap month (2023), a Japanese era's first year and a date before Meiji.
const roundTripDates = [
  "2024-02-24",
  "2024-02-29",
  "2023-03-22",
  "2025-03-10",
  "2019-05-02",
  "1850-06-06",
];

describe("formatDate text parses back to the date", () => {
  it.each(roundTripRows)("round-trips $tag", ({ calendar, tag }) => {
    const widths =
      calendar === "japanese"
        ? (["short", "long"] as const)
        : ([undefined, "long"] as const);
    const results: string[] = [];
    const expected: string[] = [];
    for (const era of widths) {
      const options = {
        day: "numeric",
        month: "long",
        year: "numeric",
        ...(era === undefined ? {} : { era }),
      } as const;
      for (const date of roundTripDates) {
        const text = formatDate(date, tag, options);
        if (text === "") continue;
        const parts = formatDateToParts(date, tag, options);
        // Without an `era` option the host picks the width; the long one is the printed name.
        const eraOf = (width: "long" | "short") =>
          formatDateToParts(date, tag, { ...options, era: width }).find(
            (part) => part.type === "era",
          )?.value;
        const printed = parts.find((part) => part.type === "era")?.value;
        const pattern = patternOf(
          calendar === "hebrew" ? withMonthNames(parts) : parts,
          printed === eraOf("long") ? "GGGG" : "GG",
        );
        expected.push(`${text} [${pattern}] ${date}`);
        results.push(
          `${text} [${pattern}] ${parseDateWithPattern(text, pattern, tag)}`,
        );
      }
    }
    expect(expected.length).toBeGreaterThan(0);
    expect(results).toEqual(expected);
  });
});

// A numeric month brings the host's numeric forms, the cycle year among them. A text that does not
// say which date it is reads as "", never as another date.
const numericRows = Object.values(MustTestCalendars).flatMap((calendar) =>
  [MustTestLocales.enUS, "fr", "ru", "th"].map((locale) => ({
    calendar,
    tag: `${locale}-u-ca-${calendar}`,
  })),
);

describe("formatDate numeric-month text parses back to the date or to ''", () => {
  it.each(numericRows)("never misreads $tag", ({ calendar, tag }) => {
    const options = {
      day: "numeric",
      month: "numeric",
      year: "numeric",
      ...(calendar === "japanese" ? { era: "long" as const } : {}),
    } as const;
    const wrong: string[] = [];
    for (const date of roundTripDates) {
      const text = formatDate(date, tag, options);
      if (text === "") continue;
      const parts = formatDateToParts(date, tag, options);
      const printed = parts.find((part) => part.type === "era")?.value;
      const long = formatDateToParts(date, tag, {
        ...options,
        era: "long",
      }).find((part) => part.type === "era")?.value;
      const pattern = patternOf(parts, printed === long ? "GGGG" : "GG");
      const read = parseDateWithPattern(text, pattern, tag);
      if (read !== "" && read !== date) {
        wrong.push(`${text} [${pattern}] ${date} read ${read}`);
      }
    }
    expect(wrong).toEqual([]);
  });
});

// A short month name a host writes as the month's own number (`cs` "10" beside "říj"), read back
// by `MMM`. `dz` writes December in ASCII digits beside its own.
const numberNameRows = [
  "bg",
  "cs",
  "dz",
  "ja",
  "mn",
  "rm",
  "sk",
  "yue",
  "zh",
].flatMap((locale) =>
  ["buddhist", "roc"].map((calendar) => ({
    tag: `${locale}-u-ca-${calendar}`,
  })),
);

describe("formatDate short-month text parses back with MMM", () => {
  it.each(numberNameRows)("round-trips every month in $tag", ({ tag }) => {
    const options = {
      day: "numeric",
      month: "short",
      year: "numeric",
      era: "short",
    } as const;
    const results: string[] = [];
    const expected: string[] = [];
    for (let month = 1; month <= 12; month++) {
      const date = `2024-${String(month).padStart(2, "0")}-10`;
      const text = formatDate(date, tag, options);
      const pattern = patternOf(
        formatDateToParts(date, tag, options),
        "GG",
        "MMM",
      );
      expected.push(`${text} [${pattern}] ${date}`);
      results.push(
        `${text} [${pattern}] ${parseDateWithPattern(text, pattern, tag)}`,
      );
    }
    expect(results).toEqual(expected);
  });

  it.each`
    value              | pattern            | locale                | expected
    ${"༡༠ ༧ ༢༥༦༧ BE"}  | ${"d MMM yyyy GG"} | ${"dz-u-ca-buddhist"} | ${"2024-07-10"}
    ${"༡༠ 12 ༢༥༦༧ BE"} | ${"d MMM yyyy GG"} | ${"dz-u-ca-buddhist"} | ${"2024-12-10"}
    ${"10 07 2567 BE"} | ${"d MMM yyyy GG"} | ${"bg-u-ca-buddhist"} | ${"2024-07-10"}
    ${"10 13 2567 BE"} | ${"d MMM yyyy GG"} | ${"bg-u-ca-buddhist"} | ${""}
  `(
    "returns '$expected' for '$value' against '$pattern' in $locale",
    ({ value, pattern, locale, expected }) => {
      expect(parseDateWithPattern(value, pattern, locale)).toBe(expected);
    },
  );
});

// With no literal between a month written as a number and the number beside it, the digits split
// more than one way ("112" is 11 and 2, or 1 and 12), so the text names no date.
describe("parseDateWithPattern with a numeric month name beside a number", () => {
  it.each`
    value          | pattern         | expected
    ${"2567-112"}  | ${"yyyy-MMMd"}  | ${""}
    ${"2567-1031"} | ${"yyyy-MMMd"}  | ${""}
    ${"112-2567"}  | ${"dMMM-yyyy"}  | ${""}
    ${"2567-11 2"} | ${"yyyy-MMM d"} | ${"2024-11-02"}
  `(
    "returns '$expected' for '$value' against '$pattern'",
    ({ value, pattern, expected }) => {
      expect(parseDateWithPattern(value, pattern, "cs-u-ca-buddhist")).toBe(
        expected,
      );
    },
  );
});

// `dateStyle: "short"` writes the narrow era in some locales (`is` roc "f.K.", `lv` "pirms rep.").
describe("formatDate short-style text before an era's first year parses back", () => {
  it.each`
    tag              | date
    ${"is-u-ca-roc"} | ${"1911-07-10"}
    ${"lv-u-ca-roc"} | ${"1911-07-10"}
    ${"is-u-ca-roc"} | ${"1549-12-29"}
    ${"lv-u-ca-roc"} | ${"1549-12-29"}
  `("round-trips $date in $tag", ({ date, tag }) => {
    const options = { dateStyle: "short" } as const;
    const text = formatDate(date, tag, options);
    const pattern = patternOf(formatDateToParts(date, tag, options), "GG", "M");
    expect(parseDateWithPattern(text, pattern, tag)).toBe(date);
  });
});

// `tlh` (Klingon) has no locale data in any engine, so its text is the default locale's Gregorian
// text. A date in a calendar with years of its own is not read as a Gregorian one.
describe("parse*WithPattern with a tag the host has no locale data for", () => {
  it.each`
    tag                    | value           | expected
    ${"tlh"}               | ${"2024-02-10"} | ${"2024-02-10"}
    ${"tlh-u-ca-iso8601"}  | ${"2024-02-10"} | ${"2024-02-10"}
    ${"tlh-u-ca-gregory"}  | ${"2024-02-10"} | ${"2024-02-10"}
    ${"tlh-u-ca-buddhist"} | ${"2567-02-10"} | ${""}
    ${"tlh-u-ca-islamic"}  | ${"1445-07-29"} | ${""}
  `("reads '$value' in $tag as '$expected'", ({ tag, value, expected }) => {
    expect(parseDateWithPattern(value, "yyyy-MM-dd", tag)).toBe(expected);
  });
});

// A host may list other names beside a year than it does alone, and by the era of that year (`eu`
// japanese writes the wide word as its short month before 1873). The names read are one set for
// every year, so 1700 reads what 2024 reads.
describe("parseDateWithPattern reads one set of ISO month names in every year", () => {
  it.each`
    value                       | expected
    ${"K.o. 1700 urt. 15"}      | ${"1700-01-15"}
    ${"K.o. 1700 urtarrila 15"} | ${"1700-01-15"}
  `(
    "returns '$expected' for '$value' in eu japanese",
    ({ value, expected }) => {
      expect(
        parseDateWithPattern(value, "GG yyyy MMM d", "eu-u-ca-japanese"),
      ).toBe(expected);
    },
  );
});

describe(
  "parse*WithPattern in a named calendar is bounded",
  { timeout: BOUNDED_CHILD_TEST_TIMEOUT_MS },
  () => {
    it("returns '' from all four for a 10,000-character value against two free-text captures", async () => {
      const value = `"a 1 ".repeat(2500)`;
      const run = await runInBoundedChild(
        ["Date", "DateTime", "YearMonth", "MonthDay"].map(
          (name) =>
            `gmt.parse${name}WithPattern(${value}, "${
              name === "MonthDay"
                ? "MMMM d"
                : name === "YearMonth"
                  ? "GGGG yyyy MMMM"
                  : "GGGG yyyy MMMM d"
            }", "en-u-ca-japanese")`,
        ),
      );
      expect({
        timedOut: run.timedOut,
        values: run.calls.map((call) => call.value),
      }).toEqual({ timedOut: false, values: ["", "", "", ""] });
    });
  },
);

describe("parseDateWithPattern called again for the same locale and calendar", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // What the host writes for a locale, calendar and year does not change between calls, so a
  // repeated parse asks it nothing.
  it.each`
    value                 | pattern               | locale
    ${"20 มีนาคม 2567"}    | ${"d MMMM yyyy"}      | ${"th-TH-u-ca-buddhist"}
    ${"20/3/2567"}        | ${"d/M/yyyy"}         | ${"th-TH-u-ca-buddhist"}
    ${"Reiwa 6 March 20"} | ${"GGGG yyyy MMMM d"} | ${"en-u-ca-japanese"}
  `(
    "does not ask the host again for '$value' ($locale)",
    ({ value, pattern, locale }) => {
      const first = parseDateWithPattern(value, pattern, locale);
      expect(first).not.toBe("");
      const format = vi.spyOn(Intl.DateTimeFormat.prototype, "formatToParts");
      expect(parseDateWithPattern(value, pattern, locale)).toBe(first);
      expect(format).not.toHaveBeenCalled();
    },
  );
});

describe("parseDateWithPattern reading era year 0", () => {
  // An era that starts at 1 has no year 0, so no text writes one; where the host writes year 0
  // (`formatDate` prints "0 BE" for the year before the Buddhist era) it is read.
  it.each`
    value                  | pattern               | locale                  | expected
    ${"0000-03-15 BC"}     | ${"yyyy-MM-dd GG"}    | ${MustTestLocales.enUS} | ${""}
    ${"0000-03-15 AD"}     | ${"yyyy-MM-dd GG"}    | ${MustTestLocales.enUS} | ${""}
    ${"Reiwa 0 March 20"}  | ${"GGGG yyyy MMMM d"} | ${"en-u-ca-japanese"}   | ${""}
    ${"Minguo 0 March 20"} | ${"GGGG yyyy MMMM d"} | ${"en-u-ca-roc"}        | ${""}
    ${"0 BE March 20"}     | ${"yyyy GG MMMM d"}   | ${"en-u-ca-buddhist"}   | ${"-000543-03-20"}
  `(
    "returns '$expected' for '$value' against '$pattern' in $locale",
    ({ value, pattern, locale, expected }) => {
      expect(parseDateWithPattern(value, pattern, locale)).toBe(expected);
    },
  );
});

// Year 0 is a year of these calendars' own count, or of the era named. Expected ISO dates are
// Temporal's day 5 of month 1 of year 0.
describe("parseDateWithPattern reading year 0 of a calendar", () => {
  it.each`
    value           | pattern          | locale                | expected
    ${"0 Tishri 5"} | ${"yyyy MMMM d"} | ${"en-u-ca-hebrew"}   | ${"-003761-08-24"}
    ${"0-1-5"}      | ${"yyyy-M-d"}    | ${"en-u-ca-persian"}  | ${"0621-03-25"}
    ${"0-1-5"}      | ${"yyyy-M-d"}    | ${"en-u-ca-indian"}   | ${"0078-03-26"}
    ${"0-1-5"}      | ${"yyyy-M-d"}    | ${"en-u-ca-coptic"}   | ${"0283-09-03"}
    ${"0-1-5"}      | ${"yyyy-M-d"}    | ${"en-u-ca-ethioaa"}  | ${"-005493-07-22"}
    ${"AA 0-1-5"}   | ${"GG yyyy-M-d"} | ${"en-u-ca-ethiopic"} | ${"-005493-07-22"}
  `(
    "returns '$expected' for '$value' against '$pattern' in $locale",
    ({ value, pattern, locale, expected }) => {
      expect(parseDateWithPattern(value, pattern, locale)).toBe(expected);
    },
  );
});

// `roc`, `japanese` and `buddhist` months are ISO months in every year, so their names are those of
// a modern year, though a host prints Julian months before 1582-10-15. Expected ISO dates are
// Temporal's: B.R.O.C. 5500 is ISO year -3588, and 1911 BC is ISO year -1910.
describe("parse*WithPattern reads an ISO month far in the past", () => {
  it.each`
    value                            | pattern                | locale                | expected
    ${"B.R.O.C. 5500 March 15"}      | ${"GG yyyy MMMM d"}    | ${"en-u-ca-roc"}      | ${"-003588-03-15"}
    ${"B.R.O.C. 3812 February 15"}   | ${"GGGG yyyy MMMM d"}  | ${"en-u-ca-roc"}      | ${"-001900-02-15"}
    ${"B.R.O.C. 5500-3-15"}          | ${"GG yyyy-M-d"}       | ${"en-u-ca-roc"}      | ${"-003588-03-15"}
    ${"April 1, 1911 Before Christ"} | ${"MMMM d, yyyy GGGG"} | ${"en-u-ca-japanese"} | ${"-001910-04-01"}
  `(
    "parseDateWithPattern returns '$expected' for '$value' against '$pattern' in $locale",
    ({ value, pattern, locale, expected }) => {
      expect(parseDateWithPattern(value, pattern, locale)).toBe(expected);
    },
  );

  it("parseDateTimeWithPattern returns -003588-03-15T10:00:00 for B.R.O.C. 5500 March 15 10:00", () => {
    expect(
      parseDateTimeWithPattern(
        "B.R.O.C. 5500 March 15 10:00",
        "GG yyyy MMMM d HH:mm",
        "en-u-ca-roc",
      ),
    ).toBe("-003588-03-15T10:00:00");
  });

  it.each`
    value                         | pattern             | locale                | expected
    ${"B.R.O.C. 5500 March"}      | ${"GG yyyy MMMM"}   | ${"en-u-ca-roc"}      | ${"-003588-03"}
    ${"April 1911 Before Christ"} | ${"MMMM yyyy GGGG"} | ${"en-u-ca-japanese"} | ${"-001910-04"}
  `(
    "parseYearMonthWithPattern returns '$expected' for '$value' in $locale",
    ({ value, pattern, locale, expected }) => {
      expect(parseYearMonthWithPattern(value, pattern, locale)).toBe(expected);
    },
  );
});
