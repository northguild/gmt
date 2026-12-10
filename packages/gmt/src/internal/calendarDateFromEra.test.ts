import { calendarDateFromEra } from "./calendarDateFromEra";

// Expected values: Intl era/monthCode §4.1.12 (year = era offset + eraYear - 1) and §4.1.24
// NonISOResolveFields step 14 (an era year is not range-checked, so heisei 32 is 2020). Reiwa
// began 2019-05-01, so reiwa 6 is 2024; meiji 1 is 1868; gregory bc 6 is ISO year -5. Checked on
// native V8 Temporal; the native legs of the suite run every row on it unchanged.
describe("calendarDateFromEra", () => {
  it.each`
    calendar      | era         | eraYear   | monthCode | day   | expected
    ${"japanese"} | ${"reiwa"}  | ${6}      | ${"M03"}  | ${20} | ${"2024-03-20"}
    ${"japanese"} | ${"heisei"} | ${32}     | ${"M03"}  | ${20} | ${"2020-03-20"}
    ${"japanese"} | ${"meiji"}  | ${1}      | ${"M01"}  | ${1}  | ${"1868-01-01"}
    ${"gregory"}  | ${"ad"}     | ${2024}   | ${"M03"}  | ${20} | ${"2024-03-20"}
    ${"gregory"}  | ${"bc"}     | ${6}      | ${"M03"}  | ${20} | ${"-000005-03-20"}
    ${"japanese"} | ${"reiwa"}  | ${0}      | ${"M03"}  | ${20} | ${"2018-03-20"}
    ${"japanese"} | ${"meiji"}  | ${46}     | ${"M03"}  | ${20} | ${"1913-03-20"}
    ${"gregory"}  | ${"ce"}     | ${0}      | ${"M12"}  | ${31} | ${"0000-12-31"}
    ${"gregory"}  | ${"bce"}    | ${271822} | ${"M04"}  | ${19} | ${"-271821-04-19"}
    ${"gregory"}  | ${"ce"}     | ${275760} | ${"M09"}  | ${13} | ${"+275760-09-13"}
    ${"hebrew"}   | ${"am"}     | ${5784}   | ${"M05L"} | ${30} | ${"2024-03-10"}
  `(
    "builds $calendar $era $eraYear $monthCode $day as $expected",
    ({
      calendar,
      era,
      eraYear,
      monthCode,
      day,
      expected,
    }: {
      calendar: string;
      era: string;
      eraYear: number;
      monthCode: string;
      day: number;
      expected: string;
    }) => {
      expect(
        calendarDateFromEra(calendar, era, eraYear, monthCode, day).toString(),
      ).toBe(expected);
    },
  );

  it.each`
    calendar      | era         | eraYear   | monthCode | day   | error
    ${"japanese"} | ${"REIWA"}  | ${6}      | ${"M03"}  | ${20} | ${RangeError}
    ${"gregory"}  | ${"reiwa"}  | ${6}      | ${"M03"}  | ${20} | ${RangeError}
    ${"iso8601"}  | ${"ce"}     | ${2024}   | ${"M03"}  | ${20} | ${TypeError}
    ${"hebrew"}   | ${"am"}     | ${5785}   | ${"M05L"} | ${1}  | ${RangeError}
    ${"hebrew"}   | ${"am"}     | ${5784}   | ${"M05L"} | ${31} | ${RangeError}
    ${"gregory"}  | ${"bce"}    | ${271822} | ${"M04"}  | ${18} | ${RangeError}
    ${"gregory"}  | ${"ce"}     | ${275760} | ${"M09"}  | ${14} | ${RangeError}
    ${"ethiopic"} | ${"am"}     | ${2016}   | ${"M13"}  | ${6}  | ${RangeError}
    ${"japanese"} | ${"reiwa"}  | ${6}      | ${"M13"}  | ${1}  | ${RangeError}
    ${"japanese"} | ${"reiwa"}  | ${6}      | ${"M02"}  | ${30} | ${RangeError}
    ${"japanese"} | ${"reiwa"}  | ${6}      | ${"m03"}  | ${20} | ${RangeError}
    ${"japanese"} | ${" reiwa"} | ${6}      | ${"M03"}  | ${20} | ${RangeError}
    ${"gregory"}  | ${"AD"}     | ${2024}   | ${"M03"}  | ${20} | ${RangeError}
    ${"gregory"}  | ${"a"}      | ${5}      | ${"M01"}  | ${1}  | ${RangeError}
    ${"gregory"}  | ${"b"}      | ${5}      | ${"M01"}  | ${1}  | ${RangeError}
    ${"japanese"} | ${"a"}      | ${5}      | ${"M01"}  | ${1}  | ${RangeError}
    ${"japanese"} | ${"b"}      | ${5}      | ${"M01"}  | ${1}  | ${RangeError}
    ${"japanese"} | ${"re-iwa"} | ${6}      | ${"M03"}  | ${20} | ${RangeError}
    ${"japanese"} | ${"reiwa1"} | ${6}      | ${"M03"}  | ${20} | ${RangeError}
  `(
    "throws for $calendar $era $eraYear $monthCode $day",
    ({
      calendar,
      era,
      eraYear,
      monthCode,
      day,
      error,
    }: {
      calendar: string;
      era: string;
      eraYear: number;
      monthCode: string;
      day: number;
      error: ErrorConstructor;
    }) => {
      expect(() =>
        calendarDateFromEra(calendar, era, eraYear, monthCode, day),
      ).toThrow(error);
    },
  );
});
