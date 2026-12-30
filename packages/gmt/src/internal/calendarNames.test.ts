import { eraNamesOf, monthNamesOfYear, namedCalendarOf } from "./calendarNames";
import { Temporal } from "./temporal";
import { formatDateToParts } from "../plain/format/formatDateToParts";
import { MustTestCalendars } from "../test/calendarMatrix";

// The era `formatDate` prints for an ISO date, or `""` when it prints none.
function printedEra(
  date: string,
  locale: string,
  era: "long" | "short" | "narrow",
): string {
  return (
    formatDateToParts(date, locale, { era }).find((p) => p.type === "era")
      ?.value ?? ""
  );
}

// Dates on both sides of every era start a calendar with eras has.
const ERA_DATES = [
  "-006000-01-01",
  "-000100-01-01",
  "0000-06-15",
  "0100-01-01",
  "0500-01-01",
  "0600-06-15",
  "1850-01-01",
  "1870-01-01",
  "1900-01-01",
  "1920-01-01",
  "1950-01-01",
  "2000-01-01",
  "2024-07-01",
];

describe("namedCalendarOf", () => {
  it.each`
    tag                              | expected
    ${"en"}                          | ${null}
    ${"th-TH"}                       | ${null}
    ${"en-u-ca"}                     | ${null}
    ${"en-u-ca-true"}                | ${null}
    ${"en-u-ca-yes"}                 | ${null}
    ${"en-u-nu-latn-ca"}             | ${null}
    ${"en-u-ca-hebrew"}              | ${"hebrew"}
    ${"en-u-ca-gregory"}             | ${"gregory"}
    ${"en-u-ca-iso8601"}             | ${"iso8601"}
    ${"en-u-ca-islamicc"}            | ${"islamic-civil"}
    ${"en-u-ca-ethiopic-amete-alem"} | ${"ethioaa"}
    ${"en-u-ca-islamic"}             | ${undefined}
    ${"en-u-ca-islamic-rgsa"}        | ${undefined}
    ${"en-u-ca-foo"}                 | ${undefined}
    ${"tlh-u-ca-hebrew"}             | ${null}
    ${"tlh-u-ca-islamic"}            | ${undefined}
  `("reads $expected from '$tag'", ({ tag, expected }) => {
    expect(namedCalendarOf(tag)).toBe(expected);
  });
});

describe("monthNamesOfYear", () => {
  it("lists a leap Hebrew year's thirteen month codes, Adar I as M05L", () => {
    const names = monthNamesOfYear("en", "hebrew", 5784, "long");
    expect([...names.keys()]).toEqual(
      "M01 M02 M03 M04 M05 M05L M06 M07 M08 M09 M10 M11 M12".split(" "),
    );
    expect(names.get("M05L")).toBe("Adar I");
    expect(names.get("M06")).toBe("Adar II");
  });

  it.each`
    calendar     | year    | code      | name
    ${"chinese"} | ${2025} | ${"M06L"} | ${"Sixth Monthbis"}
    ${"coptic"}  | ${1740} | ${"M13"}  | ${"Nasie"}
    ${"persian"} | ${1403} | ${"M01"}  | ${"Farvardin"}
  `(
    "names $code of $calendar $year as the host does",
    ({ calendar, year, code, name }) => {
      expect(monthNamesOfYear("en", calendar, year, "long").get(code)).toBe(
        name,
      );
    },
  );

  it("keeps the month suffix of a month that stands alone", () => {
    expect([...monthNamesOfYear("ja-JP", "japanese", 2024, "long").values()]) //
      .toEqual(Array.from({ length: 12 }, (_, month) => `${month + 1}月`));
  });

  it("prints the form the host writes beside the fields asked for", () => {
    const beside = monthNamesOfYear("ru", "hebrew", 5785, "long", {
      day: "numeric",
    });
    const part = new Intl.DateTimeFormat("ru", {
      calendar: "hebrew",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    })
      .formatToParts(
        Temporal.Instant.from("2024-10-17T12:00:00Z").epochMilliseconds,
      )
      .find((p) => p.type === "month");
    expect(beside.get("M01")).toBe(part?.value);
  });
});

describe("eraNamesOf", () => {
  // Intl Era and Month Code proposal, Table 2: each calendar's era codes.
  it.each`
    calendar      | codes
    ${"japanese"} | ${["bce", "ce", "meiji", "taisho", "showa", "heisei", "reiwa"]}
    ${"roc"}      | ${["broc", "roc"]}
    ${"ethiopic"} | ${["aa", "am"]}
    ${"gregory"}  | ${["bce", "ce"]}
    ${"chinese"}  | ${[]}
    ${"iso8601"}  | ${[]}
  `("lists the eras of $calendar oldest first", ({ calendar, codes }) => {
    expect([...eraNamesOf("en", calendar, "long").keys()]).toEqual(codes);
  });

  // The name before the Hijra depends on the host: it is listed only where `formatDate` prints one.
  it.each`
    calendar
    ${MustTestCalendars["islamic-civil"]}
    ${MustTestCalendars["islamic-tbla"]}
    ${MustTestCalendars["islamic-umalqura"]}
  `("lists the eras formatDate prints for $calendar", ({ calendar }) => {
    const before = printedEra("0500-01-01", `en-u-ca-${calendar}`, "long");
    expect([...eraNamesOf("en", calendar, "long").keys()]).toEqual(
      before === "" ? ["ah"] : ["bh", "ah"],
    );
  });

  it.each`
    calendar
    ${MustTestCalendars.gregory}
    ${MustTestCalendars.hebrew}
    ${MustTestCalendars["islamic-civil"]}
    ${MustTestCalendars["islamic-tbla"]}
    ${MustTestCalendars["islamic-umalqura"]}
    ${MustTestCalendars.japanese}
    ${MustTestCalendars.buddhist}
    ${MustTestCalendars.roc}
    ${MustTestCalendars.persian}
    ${MustTestCalendars.indian}
    ${MustTestCalendars.ethiopic}
    ${MustTestCalendars.ethioaa}
    ${MustTestCalendars.coptic}
  `("holds every era formatDate prints for $calendar", ({ calendar }) => {
    for (const locale of ["en", "ja-JP"]) {
      for (const width of ["long", "short", "narrow"] as const) {
        const names = [...eraNamesOf(locale, calendar, width).values()];
        const printed = ERA_DATES.map((date) =>
          printedEra(date, `${locale}-u-ca-${calendar}`, width),
        ).filter((name) => name !== "");
        expect(printed).not.toHaveLength(0);
        expect(names).toEqual(expect.arrayContaining(printed));
      }
    }
  });

  it("does not list an older Japanese era that formatDate never prints", () => {
    expect([...eraNamesOf("en", "japanese", "long").values()]).not.toContain(
      "Keiō",
    );
  });

  it("maps each Japanese era code to the host's name", () => {
    expect(eraNamesOf("en", "japanese", "long").get("heisei")).toBe("Heisei");
  });
});

describe("eraNamesOf called twice", () => {
  it("returns a map of its own, so a caller cannot change the next answer", () => {
    const first = eraNamesOf("en", "roc", "long") as Map<string, string>;
    first.set("roc", "changed");
    first.delete("broc");
    expect([...eraNamesOf("en", "roc", "long")]).toEqual([
      ["broc", "B.R.O.C."],
      ["roc", "Minguo"],
    ]);
  });
});
