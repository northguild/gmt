import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { convertDateToHinduLunisolarCalendar } from "./convertDateToHinduLunisolarCalendar";

describe("convertDateToHinduLunisolarCalendar", () => {
  it("reads 2025-12-20, the second day of krishna 15, with every field", () => {
    expect(
      convertDateToHinduLunisolarCalendar("2025-12-20", "shaka-amanta"),
    ).toEqual({
      year: 1947,
      month: 9,
      monthCode: "M09",
      fortnight: "krishna",
      day: 15,
      repeatedDay: "second",
      dayOfYear: 266,
      daysInMonth: 30,
      daysInYear: 355,
      monthsInYear: 12,
      inLeapYear: false,
    });
  });

  it.each`
    iso             | reckoning              | year    | monthCode | fortnight    | day   | repeatedDay | dayOfYear | daysInYear | why
    ${"1983-04-14"} | ${"shaka-amanta"}      | ${1905} | ${"M01"}  | ${"shukla"}  | ${1}  | ${null}     | ${1}      | ${354}     | ${"the first date"}
    ${"1983-04-14"} | ${"vikram-purnimanta"} | ${2040} | ${"M01"}  | ${"shukla"}  | ${1}  | ${null}     | ${1}      | ${354}     | ${"the first date"}
    ${"1983-04-14"} | ${"vikram-kartikadi"}  | ${2039} | ${"M01"}  | ${"shukla"}  | ${1}  | ${null}     | ${150}    | ${354}     | ${"a year begun before the table"}
    ${"1983-11-04"} | ${"vikram-kartikadi"}  | ${2039} | ${"M07"}  | ${"krishna"} | ${15} | ${null}     | ${354}    | ${354}     | ${"the last day of that year"}
    ${"1983-11-05"} | ${"vikram-kartikadi"}  | ${2040} | ${"M08"}  | ${"shukla"}  | ${1}  | ${null}     | ${1}      | ${355}     | ${"Kartika New Year"}
    ${"2018-03-02"} | ${"shaka-amanta"}      | ${1939} | ${"M12"}  | ${"shukla"}  | ${15} | ${null}     | ${339}    | ${354}     | ${"as the almanac prints it"}
    ${"2018-03-18"} | ${"vikram-kartikadi"}  | ${2074} | ${"M01"}  | ${"shukla"}  | ${1}  | ${null}     | ${150}    | ${384}     | ${"Chaitra in a Kartikadi year"}
    ${"2025-10-22"} | ${"vikram-kartikadi"}  | ${2082} | ${"M08"}  | ${"shukla"}  | ${1}  | ${null}     | ${1}      | ${384}     | ${"Kartika New Year"}
    ${"2025-12-19"} | ${"shaka-amanta"}      | ${1947} | ${"M09"}  | ${"krishna"} | ${15} | ${"first"}  | ${265}    | ${355}     | ${"a tithi at two sunrises"}
    ${"2026-03-19"} | ${"shaka-amanta"}      | ${1947} | ${"M12"}  | ${"krishna"} | ${15} | ${null}     | ${355}    | ${355}     | ${"the last day of Shaka 1947"}
    ${"2026-03-19"} | ${"vikram-purnimanta"} | ${2082} | ${"M01"}  | ${"krishna"} | ${15} | ${null}     | ${355}    | ${355}     | ${"Chaitra krishna ends the year"}
    ${"2026-03-20"} | ${"shaka-amanta"}      | ${1948} | ${"M01"}  | ${"shukla"}  | ${2}  | ${null}     | ${1}      | ${383}     | ${"shukla 1 is skipped"}
    ${"2026-05-02"} | ${"shaka-amanta"}      | ${1948} | ${"M02"}  | ${"krishna"} | ${1}  | ${null}     | ${44}     | ${383}     | ${"new-moon months"}
    ${"2026-05-02"} | ${"vikram-purnimanta"} | ${2083} | ${"M03"}  | ${"krishna"} | ${1}  | ${null}     | ${44}     | ${383}     | ${"full-moon months"}
    ${"2026-05-17"} | ${"shaka-amanta"}      | ${1948} | ${"M02L"} | ${"shukla"}  | ${1}  | ${null}     | ${59}     | ${383}     | ${"adhika Jyaishtha"}
    ${"2026-05-17"} | ${"vikram-purnimanta"} | ${2083} | ${"M02L"} | ${"shukla"}  | ${1}  | ${null}     | ${59}     | ${383}     | ${"adhika Jyaishtha"}
    ${"2026-05-17"} | ${"vikram-kartikadi"}  | ${2082} | ${"M02L"} | ${"shukla"}  | ${1}  | ${null}     | ${208}    | ${384}     | ${"adhika Jyaishtha"}
    ${"2026-06-01"} | ${"vikram-purnimanta"} | ${2083} | ${"M02L"} | ${"krishna"} | ${1}  | ${null}     | ${74}     | ${383}     | ${"an adhika month keeps its name"}
    ${"2026-07-01"} | ${"shaka-amanta"}      | ${1948} | ${"M03"}  | ${"krishna"} | ${1}  | ${null}     | ${104}    | ${383}     | ${"new-moon months"}
    ${"2026-07-01"} | ${"vikram-purnimanta"} | ${2083} | ${"M04"}  | ${"krishna"} | ${1}  | ${null}     | ${104}    | ${383}     | ${"full-moon months"}
    ${"2026-11-09"} | ${"vikram-kartikadi"}  | ${2082} | ${"M07"}  | ${"krishna"} | ${15} | ${null}     | ${384}    | ${384}     | ${"the last day of Kartikadi 2082"}
    ${"2026-11-10"} | ${"vikram-kartikadi"}  | ${2083} | ${"M08"}  | ${"shukla"}  | ${1}  | ${null}     | ${1}      | ${354}     | ${"Kartika New Year"}
    ${"2026-12-24"} | ${"shaka-amanta"}      | ${1948} | ${"M09"}  | ${"shukla"}  | ${15} | ${null}     | ${280}    | ${383}     | ${"a full moon"}
    ${"2029-03-16"} | ${"shaka-amanta"}      | ${1951} | ${"M00L"} | ${"shukla"}  | ${1}  | ${null}     | ${1}      | ${383}     | ${"a year begun by adhika Chaitra"}
    ${"2123-03-27"} | ${"vikram-kartikadi"}  | ${2179} | ${"M12"}  | ${"krishna"} | ${15} | ${null}     | ${148}    | ${384}     | ${"the last date"}
  `(
    "reads $iso, $reckoning, as $year $monthCode $fortnight $day ($why)",
    ({ iso, reckoning, why: _why, ...expected }) => {
      expect(convertDateToHinduLunisolarCalendar(iso, reckoning)).toMatchObject(
        expected,
      );
    },
  );

  // The full-moon month of 1983-04-14 opened on 1983-03-29, 16 days before the range, and that of
  // 2123-03-27 closes on 2123-04-10, 14 days after it. Kartikadi 2039 opened on 1982-11-16, five
  // months before the range. A full-moon month's `month` is the rank of its code in the year.
  it.each`
    iso             | reckoning              | year    | monthCode | month | monthsInYear | daysInMonth
    ${"1983-04-14"} | ${"shaka-amanta"}      | ${1905} | ${"M01"}  | ${1}  | ${12}        | ${29}
    ${"1983-04-14"} | ${"vikram-kartikadi"}  | ${2039} | ${"M01"}  | ${6}  | ${12}        | ${29}
    ${"1983-04-14"} | ${"vikram-purnimanta"} | ${2040} | ${"M01"}  | ${1}  | ${12}        | ${30}
    ${"2026-03-18"} | ${"shaka-amanta"}      | ${1947} | ${"M12"}  | ${12} | ${12}        | ${30}
    ${"2026-03-18"} | ${"vikram-kartikadi"}  | ${2082} | ${"M12"}  | ${5}  | ${13}        | ${30}
    ${"2026-03-18"} | ${"vikram-purnimanta"} | ${2082} | ${"M01"}  | ${1}  | ${12}        | ${30}
    ${"2026-03-20"} | ${"shaka-amanta"}      | ${1948} | ${"M01"}  | ${1}  | ${13}        | ${29}
    ${"2026-03-20"} | ${"vikram-kartikadi"}  | ${2082} | ${"M01"}  | ${6}  | ${13}        | ${29}
    ${"2026-03-20"} | ${"vikram-purnimanta"} | ${2083} | ${"M01"}  | ${1}  | ${13}        | ${30}
    ${"2026-05-02"} | ${"shaka-amanta"}      | ${1948} | ${"M02"}  | ${2}  | ${13}        | ${29}
    ${"2026-05-02"} | ${"vikram-kartikadi"}  | ${2082} | ${"M02"}  | ${7}  | ${13}        | ${29}
    ${"2026-05-02"} | ${"vikram-purnimanta"} | ${2083} | ${"M03"}  | ${4}  | ${13}        | ${30}
    ${"2026-05-17"} | ${"shaka-amanta"}      | ${1948} | ${"M02L"} | ${3}  | ${13}        | ${30}
    ${"2026-05-17"} | ${"vikram-kartikadi"}  | ${2082} | ${"M02L"} | ${8}  | ${13}        | ${30}
    ${"2026-05-17"} | ${"vikram-purnimanta"} | ${2083} | ${"M02L"} | ${3}  | ${13}        | ${30}
    ${"2026-06-20"} | ${"shaka-amanta"}      | ${1948} | ${"M03"}  | ${4}  | ${13}        | ${29}
    ${"2026-06-20"} | ${"vikram-kartikadi"}  | ${2082} | ${"M03"}  | ${9}  | ${13}        | ${29}
    ${"2026-06-20"} | ${"vikram-purnimanta"} | ${2083} | ${"M03"}  | ${4}  | ${13}        | ${30}
    ${"2025-10-21"} | ${"shaka-amanta"}      | ${1947} | ${"M07"}  | ${7}  | ${12}        | ${30}
    ${"2025-10-21"} | ${"vikram-kartikadi"}  | ${2081} | ${"M07"}  | ${12} | ${12}        | ${30}
    ${"2025-10-21"} | ${"vikram-purnimanta"} | ${2082} | ${"M08"}  | ${8}  | ${12}        | ${29}
    ${"2025-10-22"} | ${"shaka-amanta"}      | ${1947} | ${"M08"}  | ${8}  | ${12}        | ${30}
    ${"2025-10-22"} | ${"vikram-kartikadi"}  | ${2082} | ${"M08"}  | ${1}  | ${13}        | ${30}
    ${"2025-10-22"} | ${"vikram-purnimanta"} | ${2082} | ${"M08"}  | ${8}  | ${12}        | ${29}
    ${"2029-03-16"} | ${"shaka-amanta"}      | ${1951} | ${"M00L"} | ${1}  | ${13}        | ${29}
    ${"2029-03-16"} | ${"vikram-kartikadi"}  | ${2085} | ${"M00L"} | ${6}  | ${13}        | ${29}
    ${"2029-03-16"} | ${"vikram-purnimanta"} | ${2086} | ${"M00L"} | ${1}  | ${13}        | ${29}
    ${"2029-04-14"} | ${"shaka-amanta"}      | ${1951} | ${"M01"}  | ${2}  | ${13}        | ${30}
    ${"2029-04-14"} | ${"vikram-kartikadi"}  | ${2085} | ${"M01"}  | ${7}  | ${13}        | ${30}
    ${"2029-04-14"} | ${"vikram-purnimanta"} | ${2086} | ${"M01"}  | ${2}  | ${13}        | ${30}
    ${"2123-03-27"} | ${"shaka-amanta"}      | ${2044} | ${"M12"}  | ${12} | ${12}        | ${29}
    ${"2123-03-27"} | ${"vikram-kartikadi"}  | ${2179} | ${"M12"}  | ${5}  | ${13}        | ${29}
    ${"2123-03-27"} | ${"vikram-purnimanta"} | ${2179} | ${"M01"}  | ${1}  | ${12}        | ${29}
  `(
    "reads $iso, $reckoning, as month $month of $monthsInYear in $year, $monthCode of $daysInMonth days",
    ({ iso, reckoning, ...expected }) => {
      expect(convertDateToHinduLunisolarCalendar(iso, reckoning)).toMatchObject(
        expected,
      );
    },
  );

  it("returns a fresh object each call", () => {
    const first = convertDateToHinduLunisolarCalendar(
      "2026-03-20",
      "shaka-amanta",
    );
    const second = convertDateToHinduLunisolarCalendar(
      "2026-03-20",
      "shaka-amanta",
    );
    expect(first).toEqual(second);
    expect(first).not.toBe(second);
  });

  it.each`
    value                        | label
    ${"1983-04-13"}              | ${"the day before the range"}
    ${"2123-03-28"}              | ${"the day after the range"}
    ${"2026-02-30"}              | ${"an impossible date"}
    ${"2026-12-24T00:00"}        | ${"a date-time"}
    ${"2026-12-24[u-ca=indian]"} | ${"a calendar annotation"}
    ${""}                        | ${"an empty string"}
  `("returns null for $label", ({ value }) => {
    expect(
      convertDateToHinduLunisolarCalendar(value, "shaka-amanta"),
    ).toBeNull();
  });

  it("returns null for a value that is not a string", () => {
    for (const [kind, make] of NON_STRINGS) {
      expect(
        convertDateToHinduLunisolarCalendar(make() as never, "shaka-amanta"),
        kind,
      ).toBeNull();
    }
  });

  it.each`
    reckoning         | label
    ${undefined}      | ${"a missing reckoning"}
    ${null}           | ${"null"}
    ${"amanta"}       | ${"an unknown name"}
    ${"Shaka-Amanta"} | ${"another letter case"}
    ${"toString"}     | ${"a name every object has"}
  `("returns null for $label as the reckoning", ({ reckoning }) => {
    expect(
      convertDateToHinduLunisolarCalendar("2026-03-20", reckoning),
    ).toBeNull();
  });
});
