import { CALENDAR_FIELD_ROWS } from "../../test/calendarFieldRows";
import { NON_STRINGS } from "../../test/nonStrings";
import { buildCalendarDateFromEra } from "./buildCalendarDateFromEra";

const calendarOf = (date: string): string =>
  /\[u-ca=([^\]]+)\]$/.exec(date)?.[1] ?? "iso8601";

describe("buildCalendarDateFromEra", () => {
  it.each(CALENDAR_FIELD_ROWS.filter((row) => row.era !== ""))(
    "rebuilds $date from its era fields",
    (row) => {
      expect(
        buildCalendarDateFromEra(
          row.era,
          Number(row.eraYear),
          row.monthCode,
          Number(row.day),
          calendarOf(row.date) as never,
        ),
      ).toBe(row.date);
    },
  );

  it.each`
    era         | eraYear   | monthCode | day   | calendar              | expected
    ${"reiwa"}  | ${6}      | ${"M03"}  | ${20} | ${"japanese"}         | ${"2024-03-20[u-ca=japanese]"}
    ${"heisei"} | ${32}     | ${"M03"}  | ${20} | ${"japanese"}         | ${"2020-03-20[u-ca=japanese]"}
    ${"meiji"}  | ${1}      | ${"M01"}  | ${1}  | ${"japanese"}         | ${"1868-01-01[u-ca=japanese]"}
    ${"ce"}     | ${1873}   | ${"M01"}  | ${1}  | ${"japanese"}         | ${"1873-01-01[u-ca=japanese]"}
    ${"ad"}     | ${2024}   | ${"M03"}  | ${20} | ${"gregory"}          | ${"2024-03-20[u-ca=gregory]"}
    ${"bc"}     | ${6}      | ${"M03"}  | ${20} | ${"gregory"}          | ${"-000005-03-20[u-ca=gregory]"}
    ${"ce"}     | ${0}      | ${"M12"}  | ${31} | ${"gregory"}          | ${"0000-12-31[u-ca=gregory]"}
    ${"bce"}    | ${271822} | ${"M04"}  | ${19} | ${"gregory"}          | ${"-271821-04-19[u-ca=gregory]"}
    ${"bce"}    | ${271822} | ${"M04"}  | ${18} | ${"gregory"}          | ${""}
    ${"ce"}     | ${275760} | ${"M09"}  | ${13} | ${"gregory"}          | ${"+275760-09-13[u-ca=gregory]"}
    ${"ce"}     | ${275760} | ${"M09"}  | ${14} | ${"gregory"}          | ${""}
    ${"reiwa"}  | ${0}      | ${"M03"}  | ${20} | ${"japanese"}         | ${"2018-03-20[u-ca=japanese]"}
    ${"reiwa"}  | ${-1}     | ${"M03"}  | ${20} | ${"japanese"}         | ${"2017-03-20[u-ca=japanese]"}
    ${"meiji"}  | ${46}     | ${"M03"}  | ${20} | ${"japanese"}         | ${"1913-03-20[u-ca=japanese]"}
    ${"bce"}    | ${0}      | ${"M03"}  | ${20} | ${"gregory"}          | ${"0001-03-20[u-ca=gregory]"}
    ${"ad"}     | ${0}      | ${"M03"}  | ${20} | ${"gregory"}          | ${"0000-03-20[u-ca=gregory]"}
    ${"ce"}     | ${1e9}    | ${"M03"}  | ${20} | ${"gregory"}          | ${""}
    ${"am"}     | ${5784}   | ${"M05L"} | ${30} | ${"hebrew"}           | ${"2024-03-10[u-ca=hebrew]"}
    ${"am"}     | ${5784}   | ${"M05L"} | ${31} | ${"hebrew"}           | ${""}
    ${"ce"}     | ${2024}   | ${"M05L"} | ${1}  | ${"gregory"}          | ${""}
    ${"am"}     | ${2016}   | ${"M13"}  | ${6}  | ${"ethiopic"}         | ${""}
    ${"am"}     | ${2015}   | ${"M13"}  | ${6}  | ${"ethiopic"}         | ${"2023-09-11[u-ca=ethiopic]"}
    ${"ce"}     | ${2024}   | ${"M02"}  | ${29} | ${"gregory"}          | ${"2024-02-29[u-ca=gregory]"}
    ${"ce"}     | ${2023}   | ${"M02"}  | ${29} | ${"gregory"}          | ${""}
    ${"ce"}     | ${2024}   | ${"M03"}  | ${0}  | ${"gregory"}          | ${""}
    ${"ce"}     | ${2024}   | ${"M03"}  | ${32} | ${"gregory"}          | ${""}
    ${"ce"}     | ${2024}   | ${"m03"}  | ${20} | ${"gregory"}          | ${""}
    ${"broc"}   | ${12}     | ${"M07"}  | ${10} | ${"roc"}              | ${"1900-07-10[u-ca=roc]"}
    ${"am"}     | ${5784}   | ${"M05L"} | ${1}  | ${"hebrew"}           | ${"2024-02-10[u-ca=hebrew]"}
    ${"am"}     | ${5785}   | ${"M05L"} | ${1}  | ${"hebrew"}           | ${""}
    ${"aa"}     | ${5493}   | ${"M11"}  | ${18} | ${"ethiopic"}         | ${"0001-07-10[u-ca=ethiopic]"}
    ${"am"}     | ${2016}   | ${"M13"}  | ${5}  | ${"ethiopic"}         | ${"2024-09-10[u-ca=ethiopic]"}
    ${"aa"}     | ${7516}   | ${"M07"}  | ${11} | ${"ethioaa"}          | ${"2024-03-20[u-ca=ethioaa]"}
    ${"am"}     | ${-285}   | ${"M11"}  | ${18} | ${"coptic"}           | ${"-000001-07-10[u-ca=coptic]"}
    ${"ap"}     | ${1403}   | ${"M12"}  | ${30} | ${"persian"}          | ${"2025-03-20[u-ca=persian]"}
    ${"ap"}     | ${1404}   | ${"M12"}  | ${30} | ${"persian"}          | ${""}
    ${"shaka"}  | ${1}      | ${"M01"}  | ${1}  | ${"indian"}           | ${"0079-03-22[u-ca=indian]"}
    ${"bh"}     | ${23}     | ${"M04"}  | ${18} | ${"islamic-civil"}    | ${"0600-07-10[u-ca=islamic-civil]"}
    ${"ah"}     | ${1}      | ${"M01"}  | ${1}  | ${"islamic-tbla"}     | ${"0622-07-18[u-ca=islamic-tbla]"}
    ${"ah"}     | ${1445}   | ${"M09"}  | ${10} | ${"islamic-umalqura"} | ${"2024-03-20[u-ca=islamic-umalqura]"}
    ${"be"}     | ${2567}   | ${"M03"}  | ${20} | ${"buddhist"}         | ${"2024-03-20[u-ca=buddhist]"}
    ${"reiwa"}  | ${6}      | ${"M13"}  | ${1}  | ${"japanese"}         | ${""}
    ${"reiwa"}  | ${6}      | ${"M02"}  | ${30} | ${"japanese"}         | ${""}
    ${"reiwa"}  | ${6}      | ${"M03"}  | ${20} | ${"gregory"}          | ${""}
    ${"ce"}     | ${2024}   | ${"M03"}  | ${20} | ${"iso8601"}          | ${""}
    ${"reiwa"}  | ${6}      | ${"M03"}  | ${20} | ${"chinese"}          | ${""}
    ${"ce"}     | ${2024}   | ${"M03"}  | ${20} | ${"dangi"}            | ${""}
  `(
    "builds '$expected' from ($era, $eraYear, $monthCode, $day, $calendar)",
    ({ era, eraYear, monthCode, day, calendar, expected }) => {
      expect(
        buildCalendarDateFromEra(era, eraYear, monthCode, day, calendar),
      ).toBe(expected);
    },
  );

  it.each`
    era          | calendar
    ${"REIWA"}   | ${"japanese"}
    ${"Reiwa"}   | ${"japanese"}
    ${" reiwa"}  | ${"japanese"}
    ${"reiwa "}  | ${"japanese"}
    ${"reiwa\0"} | ${"japanese"}
    ${"AD"}      | ${"gregory"}
    ${"a"}       | ${"gregory"}
    ${"b"}       | ${"gregory"}
    ${"a"}       | ${"japanese"}
    ${"b"}       | ${"japanese"}
    ${"Ce"}      | ${"gregory"}
    ${"ſce"}     | ${"gregory"}
    ${"AP"}      | ${"persian"}
    ${"Shaka"}   | ${"indian"}
    ${"re-iwa"}  | ${"japanese"}
    ${"rei wa"}  | ${"japanese"}
    ${"reiwa1"}  | ${"japanese"}
    ${""}        | ${"gregory"}
  `("returns '' for the era '$era' in $calendar", ({ era, calendar }) => {
    expect(buildCalendarDateFromEra(era, 6, "M03", 20, calendar)).toBe("");
  });

  it.each([6.5, Number.NaN, Infinity, -Infinity, 2 ** 53, 1e21, "6", 6n])(
    "returns '' for the era year %s",
    (eraYear) => {
      expect(
        buildCalendarDateFromEra(
          "reiwa",
          eraYear as never,
          "M03",
          20,
          "japanese",
        ),
      ).toBe("");
    },
  );

  it.each(NON_STRINGS)(
    "returns '' and does not throw for %s as the era",
    (_kind, make) => {
      expect(
        buildCalendarDateFromEra(make() as string, 6, "M03", 20, "japanese"),
      ).toBe("");
    },
  );

  it.each(NON_STRINGS)(
    "returns '' and does not throw for %s as the era year",
    (_kind, make) => {
      expect(
        buildCalendarDateFromEra(
          "reiwa",
          make() as number,
          "M03",
          20,
          "japanese",
        ),
      ).toBe("");
    },
  );

  it.each(NON_STRINGS)(
    "returns '' and does not throw for %s as the month code",
    (_kind, make) => {
      expect(
        buildCalendarDateFromEra("reiwa", 6, make() as string, 20, "japanese"),
      ).toBe("");
    },
  );

  it.each(NON_STRINGS)(
    "returns '' and does not throw for %s as the day",
    (_kind, make) => {
      expect(
        buildCalendarDateFromEra(
          "reiwa",
          6,
          "M03",
          make() as number,
          "japanese",
        ),
      ).toBe("");
    },
  );

  it.each(NON_STRINGS)(
    "returns '' and does not throw for %s as the calendar",
    (_kind, make) => {
      expect(
        buildCalendarDateFromEra("reiwa", 6, "M03", 20, make() as never),
      ).toBe("");
    },
  );
});
