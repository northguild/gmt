import { Temporal } from "../../internal/temporal";
import { julian, revisedJulian } from "../../test/computedHolidayRules";
import { holidayDates } from "./holidayDates";

const UTC = { weekend: [6, 7], holidays: [], timeZone: "UTC" };
const MON_FRI = { 4: { next: 1 } };
// A dates list whose index 0 is a hole, not undefined.
const HOLEY: string[] = [];
HOLEY[1] = "2026-03-20";

// Calendar values are named events (1 Shawwal, 15 Nisan, Nowruz, Pagume 6 of an Ethiopian leap
// year) checked against PlainDate.from({ calendar, year, monthCode, day }, { overflow: "reject" }).
// Easter dates: 2024-03-31, 2025-04-20, 2026-04-05, 2027-03-28; Julian Easter 2024 is 2024-05-05.
// Weekdays: 2028-01-01 Saturday, 2027-01-01 Friday, 2024-02-29 Thursday, 2026-04-02 Thursday,
// 2026-06-17 Wednesday, 2026-12-25 Friday, 2026-01-19 Monday.
describe("holidayDates", () => {
  it.each`
    rule                                                                                           | year       | expected                        | why
    ${{ kind: "calendarFixed", calendar: "islamic-umalqura", monthCode: "M10", day: 1 }}           | ${2026}    | ${["2026-03-20"]}               | ${"1 Shawwal 1447"}
    ${{ kind: "calendarFixed", calendar: "islamic-civil", monthCode: "M10", day: 1 }}              | ${2026}    | ${["2026-03-20"]}               | ${"1 Shawwal 1447, civil"}
    ${{ kind: "calendarFixed", calendar: "islamic-civil", monthCode: "M10", day: 1 }}              | ${2000}    | ${["2000-01-08", "2000-12-28"]} | ${"two Islamic years start Shawwal in one ISO year"}
    ${{ kind: "calendarFixed", calendar: "islamicc", monthCode: "M10", day: 1 }}                   | ${2026}    | ${["2026-03-20"]}               | ${"alias islamicc"}
    ${{ kind: "calendarFixed", calendar: "islamic-umalqura", monthCode: "M12", day: 30 }}          | ${2026}    | ${[]}                           | ${"month 12 of 1447 has 29 days"}
    ${{ kind: "calendarFixed", calendar: "hebrew", monthCode: "M07", day: 15 }}                    | ${2026}    | ${["2026-04-02"]}               | ${"15 Nisan 5786"}
    ${{ kind: "calendarFixed", calendar: "hebrew", monthCode: "M07", day: 15, observed: MON_FRI }} | ${2026}    | ${["2026-04-06"]}               | ${"Thursday moves to Monday, original not returned"}
    ${{ kind: "calendarFixed", calendar: "hebrew", monthCode: "M05L", day: 1 }}                    | ${2024}    | ${["2024-02-10"]}               | ${"1 Adar I 5784"}
    ${{ kind: "calendarFixed", calendar: "hebrew", monthCode: "M05L", day: 1 }}                    | ${2025}    | ${[]}                           | ${"5785 and 5786 have no leap month"}
    ${{ kind: "calendarFixed", calendar: "persian", monthCode: "M01", day: 1 }}                    | ${2026}    | ${["2026-03-21"]}               | ${"1 Farvardin 1405"}
    ${{ kind: "calendarFixed", calendar: "ethioaa", monthCode: "M13", day: 6 }}                    | ${2026}    | ${[]}                           | ${"Pagume has 5 days in 2018 EC"}
    ${{ kind: "calendarFixed", calendar: "ethioaa", monthCode: "M13", day: 6 }}                    | ${2027}    | ${["2027-09-11"]}               | ${"Pagume 6 of 2019 EC"}
    ${{ kind: "calendarFixed", calendar: "chinese", monthCode: "M01", day: 1 }}                    | ${2026}    | ${["2026-02-17"]}               | ${"Chinese New Year 2026"}
    ${{ kind: "calendarFixed", calendar: "chinese", monthCode: "M01", day: 1 }}                    | ${2025}    | ${["2025-01-29"]}               | ${"Chinese New Year 2025"}
    ${{ kind: "calendarFixed", calendar: "dangi", monthCode: "M01", day: 1 }}                      | ${2025}    | ${["2025-01-29"]}               | ${"Seollal 2025"}
    ${{ kind: "calendarFixed", calendar: "chinese", monthCode: "M01", day: 1 }}                    | ${2027}    | ${["2027-02-06"]}               | ${"Chinese New Year 2027"}
    ${{ kind: "calendarFixed", calendar: "dangi", monthCode: "M01", day: 1 }}                      | ${2027}    | ${["2027-02-07"]}               | ${"Seollal 2027"}
    ${{ kind: "calendarFixed", calendar: "chinese", monthCode: "M01", day: 1 }}                    | ${2028}    | ${["2028-01-26"]}               | ${"Chinese New Year 2028"}
    ${{ kind: "calendarFixed", calendar: "dangi", monthCode: "M01", day: 1 }}                      | ${2028}    | ${["2028-01-27"]}               | ${"Seollal 2028"}
    ${{ kind: "calendarFixed", calendar: "chinese", monthCode: "M01", day: 1 }}                    | ${2029}    | ${["2029-02-13"]}               | ${"Chinese New Year 2029"}
    ${{ kind: "calendarFixed", calendar: "dangi", monthCode: "M01", day: 1 }}                      | ${2029}    | ${["2029-02-13"]}               | ${"Seollal 2029"}
    ${{ kind: "calendarFixed", calendar: "chinese", monthCode: "M01", day: 1 }}                    | ${2030}    | ${["2030-02-03"]}               | ${"Chinese New Year 2030"}
    ${{ kind: "calendarFixed", calendar: "dangi", monthCode: "M01", day: 1 }}                      | ${2030}    | ${["2030-02-03"]}               | ${"Seollal 2030"}
    ${{ kind: "calendarFixed", calendar: "chinese", monthCode: "M01", day: 1 }}                    | ${2031}    | ${["2031-01-23"]}               | ${"Chinese New Year 2031"}
    ${{ kind: "calendarFixed", calendar: "dangi", monthCode: "M01", day: 1 }}                      | ${2031}    | ${["2031-01-23"]}               | ${"Seollal 2031"}
    ${{ kind: "calendarFixed", calendar: "chinese", monthCode: "M02L", day: 1 }}                   | ${1917}    | ${["1917-03-23"]}               | ${"1 leap second month 1917"}
    ${{ kind: "calendarFixed", calendar: "chinese", monthCode: "M02L", day: 1 }}                   | ${2024}    | ${[]}                           | ${"2024 has no leap month"}
    ${{ kind: "calendarFixed", calendar: "chinese", monthCode: "M06", day: 30 }}                   | ${2024}    | ${[]}                           | ${"month 6 of 2024 has 29 days"}
    ${julian("M12", 25)}                                                                           | ${2023}    | ${["2023-01-07"]}               | ${"Julian Christmas 2022 is 7 January 2023"}
    ${julian("M12", 25)}                                                                           | ${2024}    | ${["2024-01-07"]}               | ${"Julian 25 December 2023"}
    ${julian("M12", 25)}                                                                           | ${2100}    | ${["2100-01-07"]}               | ${"Julian 2099 Christmas, last 7 January"}
    ${julian("M12", 25)}                                                                           | ${2101}    | ${["2101-01-08"]}               | ${"Julian 2100 is leap, ISO 2100 is not"}
    ${julian("M12", 25)}                                                                           | ${1099}    | ${["1099-12-31"]}               | ${"Julian 25 December 1099 is ISO 31 December"}
    ${julian("M12", 25)}                                                                           | ${1100}    | ${[]}                           | ${"Julian lag passes 6 days: 1100 holds no Julian Christmas"}
    ${julian("M12", 25)}                                                                           | ${1101}    | ${["1101-01-01"]}               | ${"Julian 25 December 1100 is ISO 1 January 1101"}
    ${julian("M02", 29)}                                                                           | ${2024}    | ${["2024-03-13"]}               | ${"Julian 29 February 2024"}
    ${julian("M02", 29)}                                                                           | ${2023}    | ${[]}                           | ${"Julian 2023 is common"}
    ${julian("M02", 29)}                                                                           | ${2100}    | ${["2100-03-14"]}               | ${"Julian 2100 is leap"}
    ${{ ...julian("M12", 25), observed: { 6: { next: 1 }, 7: { next: 1 } } }}                      | ${2023}    | ${["2023-01-09"]}               | ${"7 January 2023 is a Saturday, moves to Monday"}
    ${revisedJulian("M12", 25)}                                                                    | ${2024}    | ${["2024-12-25"]}               | ${"Revised Julian matches ISO in 2024"}
    ${revisedJulian("M12", 25)}                                                                    | ${2799}    | ${["2799-12-25"]}               | ${"Revised Julian matches ISO in 2799"}
    ${revisedJulian("M12", 25)}                                                                    | ${2800}    | ${["2800-12-24"]}               | ${"ISO 2800 is leap, Revised Julian 2800 is not"}
    ${revisedJulian("M12", 25)}                                                                    | ${2900}    | ${["2900-12-25"]}               | ${"back in step in 2900"}
    ${revisedJulian("M12", 25)}                                                                    | ${3600}    | ${["3600-12-24"]}               | ${"3600 mod 900 = 0, Revised Julian common"}
    ${revisedJulian("M02", 29)}                                                                    | ${2024}    | ${["2024-02-29"]}               | ${"Revised Julian leap 2024"}
    ${revisedJulian("M02", 29)}                                                                    | ${1600}    | ${[]}                           | ${"1600 mod 900 = 700, Revised Julian common"}
    ${revisedJulian("M02", 29)}                                                                    | ${2800}    | ${[]}                           | ${"2800 revised-julian common"}
    ${revisedJulian("M02", 29)}                                                                    | ${2900}    | ${["2900-02-28"]}               | ${"Revised Julian 2900 is leap, ISO 2900 is not"}
    ${revisedJulian("M01", 1)}                                                                     | ${2800}    | ${["2800-01-01", "2800-12-31"]} | ${"Revised Julian 2800 starts twice: 1 January and 31 December"}
    ${revisedJulian("M12", 31)}                                                                    | ${1600}    | ${["1600-01-01", "1600-12-31"]} | ${"Revised Julian 1599 ends on ISO 1 January 1600 and 1600 on 31 December"}
    ${julian("M01", 1)}                                                                            | ${-271821} | ${["-271821-06-01"]}            | ${"window starts at -271821-04-19"}
    ${julian("M11", 1)}                                                                            | ${-271821} | ${[]}                           | ${"Julian 1 November falls before the range"}
    ${julian("M12", 31)}                                                                           | ${275760}  | ${["+275760-08-27"]}            | ${"Julian 275754 31 December"}
    ${julian("M01", 20)}                                                                           | ${275760}  | ${[]}                           | ${"Julian 275755 20 January is after the range"}
    ${{ kind: "fixed", month: 2, day: 29 }}                                                        | ${2026}    | ${[]}                           | ${"common year skips 29 February"}
    ${{ kind: "fixed", month: 2, day: 29 }}                                                        | ${2024}    | ${["2024-02-29"]}               | ${"leap year"}
    ${{ kind: "fixed", month: 2, day: 29, observed: MON_FRI }}                                     | ${2024}    | ${["2024-03-04"]}               | ${"Thursday 29 February moves to Monday 4 March"}
    ${{ kind: "fixed", month: 1, day: 1, observed: { 6: { previous: 5 } } }}                       | ${2028}    | ${["2027-12-31"]}               | ${"observed date crosses into the previous year"}
    ${{ kind: "fixed", month: 1, day: 1, observed: { 6: { previous: 5 } } }}                       | ${2027}    | ${["2027-01-01"]}               | ${"Friday is not moved"}
    ${{ kind: "fixed", month: 6, day: 17, observed: { 2: { previous: 1 }, 3: { previous: 1 } } }}  | ${2026}    | ${["2026-06-15"]}               | ${"Wednesday moves to Monday; Wednesday not returned"}
    ${{ kind: "fixed", month: 12, day: 25, observed: { 6: "nextWorkingDay" } }}                    | ${2026}    | ${[]}                           | ${"policy needs a calendar, none given"}
    ${{ kind: "fixed", month: 12, day: 25 }}                                                       | ${2026}    | ${["2026-12-25"]}               | ${"no observed: not shifted"}
    ${{ kind: "nthWeekday", month: 1, weekday: 1, n: 3 }}                                          | ${2026}    | ${["2026-01-19"]}               | ${"third Monday of January"}
    ${{ kind: "nthWeekday", month: 2, weekday: 5, n: 5 }}                                          | ${2026}    | ${[]}                           | ${"no fifth Friday in February 2026"}
    ${{ kind: "easterRelative", offsetDays: -2, computus: "gregory" }}                             | ${2024}    | ${["2024-03-29"]}               | ${"Easter minus 2"}
    ${{ kind: "easterRelative", offsetDays: 1, computus: "gregory" }}                              | ${2024}    | ${["2024-04-01"]}               | ${"Easter plus 1"}
    ${{ kind: "easterRelative", offsetDays: 49, computus: "gregory" }}                             | ${2026}    | ${["2026-05-24"]}               | ${"Easter plus 49"}
    ${{ kind: "easterRelative", offsetDays: -48, computus: "gregory" }}                            | ${2026}    | ${["2026-02-16"]}               | ${"Easter minus 48"}
    ${{ kind: "easterRelative", offsetDays: -100, computus: "gregory" }}                           | ${2026}    | ${["2026-12-18"]}               | ${"Easter 2027 minus 100"}
    ${{ kind: "easterRelative", offsetDays: 280, computus: "gregory" }}                            | ${2026}    | ${["2026-01-25"]}               | ${"Easter 2025 plus 280"}
    ${{ kind: "easterRelative", offsetDays: 260, computus: "gregory" }}                            | ${2026}    | ${["2026-01-05", "2026-12-21"]} | ${"Easters 2025 and 2026 plus 260"}
    ${{ kind: "easterRelative", offsetDays: 0, computus: "julian" }}                               | ${2024}    | ${["2024-05-05"]}               | ${"Julian Easter 2024"}
    ${{ kind: "easterRelative", offsetDays: Number.MAX_SAFE_INTEGER, computus: "gregory" }}        | ${2026}    | ${[]}                           | ${"offset beyond Temporal's range"}
    ${{ kind: "easterRelative", offsetDays: -Number.MAX_SAFE_INTEGER, computus: "julian" }}        | ${2026}    | ${[]}                           | ${"negative offset beyond Temporal's range"}
    ${{ kind: "dates", dates: ["2026-03-20", "2027-03-09"] }}                                      | ${2026}    | ${["2026-03-20"]}               | ${"only dates inside the year"}
    ${{ kind: "dates", dates: ["2026-12-31", "2026-01-01", "2026-12-31"] }}                        | ${2026}    | ${["2026-01-01", "2026-12-31"]} | ${"sorted, no repeats"}
    ${{ kind: "dates", dates: [] }}                                                                | ${2026}    | ${[]}                           | ${"empty list"}
  `("$why: year $year gives $expected", ({ rule, year, expected }) => {
    expect(holidayDates({ name: "x", ...rule }, year)).toEqual(expected);
  });

  it.each`
    rule                                                                        | calendar                                | expected          | why
    ${{ kind: "fixed", month: 12, day: 25, observed: { 6: "nextWorkingDay" } }} | ${{ ...UTC, holidays: ["2026-12-28"] }} | ${["2026-12-25"]} | ${"Friday not shifted"}
    ${{ kind: "fixed", month: 12, day: 25, observed: { 5: "nextWorkingDay" } }} | ${{ ...UTC, holidays: ["2026-12-28"] }} | ${["2026-12-29"]} | ${"Monday 28 is closed, so Tuesday"}
    ${{ kind: "fixed", month: 12, day: 25, observed: { 5: "nextWorkingDay" } }} | ${UTC}                                  | ${["2026-12-28"]} | ${"next open day"}
  `("calendar: $why", ({ rule, calendar, expected }) => {
    expect(holidayDates({ name: "x", ...rule }, 2026, { calendar })).toEqual(
      expected,
    );
  });

  it("accepts an explicit undefined options and calendar", () => {
    const rule = { name: "x", kind: "fixed", month: 12, day: 25 } as const;

    expect(holidayDates(rule, 2026, undefined)).toEqual(["2026-12-25"]);
    expect(holidayDates(rule, 2026, { calendar: undefined })).toEqual([
      "2026-12-25",
    ]);
  });

  it("does not read the name", () => {
    expect(
      holidayDates({ name: "", kind: "fixed", month: 1, day: 1 }, 2026),
    ).toEqual(["2026-01-01"]);
  });

  it("ignores properties a kind does not define", () => {
    expect(
      holidayDates(
        {
          name: "x",
          kind: "nthWeekday",
          month: 1,
          weekday: 1,
          n: 3,
          day: 99,
        } as never,
        2026,
      ),
    ).toEqual(["2026-01-19"]);
  });

  it.each`
    year       | rule                                                                         | expected             | label
    ${-271821} | ${{ kind: "fixed", month: 1, day: 1 }}                                       | ${[]}                | ${"fixed month 1 day 1"}
    ${-271821} | ${{ kind: "fixed", month: 12, day: 25 }}                                     | ${["-271821-12-25"]} | ${"fixed month 12 day 25"}
    ${275760}  | ${{ kind: "fixed", month: 12, day: 25 }}                                     | ${[]}                | ${"fixed month 12 day 25"}
    ${275760}  | ${{ kind: "fixed", month: 9, day: 13 }}                                      | ${["+275760-09-13"]} | ${"fixed month 9 day 13"}
    ${275760}  | ${{ kind: "fixed", month: 9, day: 14 }}                                      | ${[]}                | ${"fixed month 9 day 14"}
    ${-271821} | ${{ kind: "fixed", month: 4, day: 19 }}                                      | ${["-271821-04-19"]} | ${"fixed month 4 day 19"}
    ${-271821} | ${{ kind: "fixed", month: 4, day: 18 }}                                      | ${[]}                | ${"fixed month 4 day 18"}
    ${-271821} | ${{ kind: "calendarFixed", calendar: "iso8601", monthCode: "M04", day: 19 }} | ${["-271821-04-19"]} | ${"calendarFixed iso8601 M04 day 19"}
    ${-271821} | ${{ kind: "calendarFixed", calendar: "iso8601", monthCode: "M04", day: 30 }} | ${["-271821-04-30"]} | ${"calendarFixed iso8601 M04 day 30"}
    ${-271821} | ${{ kind: "calendarFixed", calendar: "iso8601", monthCode: "M04", day: 18 }} | ${[]}                | ${"calendarFixed iso8601 M04 day 18"}
    ${-271821} | ${{ kind: "calendarFixed", calendar: "iso8601", monthCode: "M03", day: 31 }} | ${[]}                | ${"calendarFixed iso8601 M03 day 31"}
    ${275760}  | ${{ kind: "calendarFixed", calendar: "iso8601", monthCode: "M08", day: 31 }} | ${["+275760-08-31"]} | ${"calendarFixed iso8601 M08 day 31"}
    ${275760}  | ${{ kind: "calendarFixed", calendar: "iso8601", monthCode: "M09", day: 14 }} | ${[]}                | ${"calendarFixed iso8601 M09 day 14"}
    ${275760}  | ${{ kind: "calendarFixed", calendar: "roc", monthCode: "M09", day: 13 }}     | ${["+275760-09-13"]} | ${"calendarFixed roc M09 day 13"}
  `(
    "range edge: $label in year $year gives $expected",
    ({ year, rule, expected }) => {
      expect(holidayDates({ name: "x", ...rule }, year)).toEqual(expected);
    },
  );

  // A calendar year cut by a range limit has dates on both sides of it. The polyfill misreads
  // several calendars this far out, so these dates come from Reingold & Dershowitz's arithmetic
  // (Islamic civil and tabular, Ethiopic, Hebrew) and ICU's 33-year Persian rule.
  it.each`
    rule                                                                                 | year       | expected             | why
    ${{ kind: "calendarFixed", calendar: "islamic-civil", monthCode: "M01", day: 1 }}    | ${-271820} | ${["-271820-01-20"]} | ${"the year before is cut by the first date"}
    ${{ kind: "calendarFixed", calendar: "islamic-civil", monthCode: "M01", day: 1 }}    | ${-271821} | ${[]}                | ${"1 Muharram is -271821-01-30, before the first date"}
    ${{ kind: "calendarFixed", calendar: "islamic-umalqura", monthCode: "M01", day: 1 }} | ${-271820} | ${["-271820-01-20"]} | ${"outside its table Umm al-Qura is the civil calendar"}
    ${{ kind: "calendarFixed", calendar: "islamic-tbla", monthCode: "M01", day: 1 }}     | ${-271820} | ${["-271820-01-19"]} | ${"the tabular epoch is a day before the civil one"}
    ${{ kind: "calendarFixed", calendar: "persian", monthCode: "M01", day: 1 }}          | ${-271820} | ${["-271820-04-10"]} | ${"the year before is cut by the first date"}
    ${{ kind: "calendarFixed", calendar: "persian", monthCode: "M01", day: 1 }}          | ${-271821} | ${[]}                | ${"Nowruz is -271821-04-11, before the first date"}
    ${{ kind: "calendarFixed", calendar: "persian", monthCode: "M01", day: 9 }}          | ${-271821} | ${["-271821-04-19"]} | ${"9 Farvardin is the first date"}
    ${{ kind: "calendarFixed", calendar: "ethiopic", monthCode: "M01", day: 1 }}         | ${-271820} | ${["-271820-01-27"]} | ${"the year before is cut by the first date"}
    ${{ kind: "calendarFixed", calendar: "ethiopic", monthCode: "M01", day: 1 }}         | ${-271821} | ${[]}                | ${"1 Meskerem is -271821-01-27, before the first date"}
    ${{ kind: "calendarFixed", calendar: "hebrew", monthCode: "M09", day: 15 }}          | ${275759}  | ${["+275759-08-31"]} | ${"the year after is cut by the last date"}
    ${{ kind: "calendarFixed", calendar: "hebrew", monthCode: "M09", day: 15 }}          | ${275760}  | ${[]}                | ${"15 Sivan is +275760-09-17, after the last date"}
    ${{ kind: "calendarFixed", calendar: "hebrew", monthCode: "M09", day: 11 }}          | ${275760}  | ${["+275760-09-13"]} | ${"11 Sivan is the last date"}
  `(
    "range edge: $rule in year $year gives $expected: $why",
    ({ rule, year, expected }) => {
      expect(holidayDates({ name: "x", ...rule }, year)).toEqual(expected);
    },
  );

  // The 33-year leap rule makes 78 Persian years from 1502 to 2987 AP leap where ICU4X does not
  // (fullcalendar/temporal-polyfill#127), so Nowruz of the year after each one is a day earlier
  // than that rule gives. The expected dates are Node 26's built-in Temporal.
  it.each`
    year    | persianYear | expected
    ${2124} | ${1503}     | ${"2124-03-20"}
    ${2223} | ${1602}     | ${"2223-03-21"}
    ${2256} | ${1635}     | ${"2256-03-20"}
    ${2289} | ${1668}     | ${"2289-03-20"}
    ${2322} | ${1701}     | ${"2322-03-21"}
    ${2355} | ${1734}     | ${"2355-03-21"}
    ${2388} | ${1767}     | ${"2388-03-20"}
    ${2421} | ${1800}     | ${"2421-03-20"}
    ${2454} | ${1833}     | ${"2454-03-20"}
    ${2487} | ${1866}     | ${"2487-03-20"}
    ${2520} | ${1899}     | ${"2520-03-20"}
    ${2553} | ${1932}     | ${"2553-03-20"}
    ${2586} | ${1965}     | ${"2586-03-20"}
    ${2619} | ${1998}     | ${"2619-03-21"}
    ${2652} | ${2031}     | ${"2652-03-20"}
    ${2681} | ${2060}     | ${"2681-03-20"}
    ${2685} | ${2064}     | ${"2685-03-20"}
    ${2718} | ${2097}     | ${"2718-03-21"}
    ${2751} | ${2130}     | ${"2751-03-21"}
    ${2780} | ${2159}     | ${"2780-03-20"}
    ${2784} | ${2163}     | ${"2784-03-20"}
    ${2813} | ${2192}     | ${"2813-03-20"}
    ${2817} | ${2196}     | ${"2817-03-20"}
    ${2846} | ${2225}     | ${"2846-03-20"}
    ${2850} | ${2229}     | ${"2850-03-20"}
    ${2879} | ${2258}     | ${"2879-03-20"}
    ${2883} | ${2262}     | ${"2883-03-20"}
    ${2912} | ${2291}     | ${"2912-03-20"}
    ${2916} | ${2295}     | ${"2916-03-20"}
    ${2945} | ${2324}     | ${"2945-03-20"}
    ${2949} | ${2328}     | ${"2949-03-20"}
    ${2978} | ${2357}     | ${"2978-03-20"}
    ${2982} | ${2361}     | ${"2982-03-20"}
    ${3011} | ${2390}     | ${"3011-03-21"}
    ${3015} | ${2394}     | ${"3015-03-21"}
    ${3044} | ${2423}     | ${"3044-03-20"}
    ${3048} | ${2427}     | ${"3048-03-20"}
    ${3077} | ${2456}     | ${"3077-03-20"}
    ${3081} | ${2460}     | ${"3081-03-20"}
    ${3110} | ${2489}     | ${"3110-03-21"}
    ${3114} | ${2493}     | ${"3114-03-21"}
    ${3143} | ${2522}     | ${"3143-03-21"}
    ${3147} | ${2526}     | ${"3147-03-21"}
    ${3176} | ${2555}     | ${"3176-03-20"}
    ${3180} | ${2559}     | ${"3180-03-20"}
    ${3209} | ${2588}     | ${"3209-03-20"}
    ${3213} | ${2592}     | ${"3213-03-20"}
    ${3242} | ${2621}     | ${"3242-03-20"}
    ${3246} | ${2625}     | ${"3246-03-20"}
    ${3275} | ${2654}     | ${"3275-03-20"}
    ${3279} | ${2658}     | ${"3279-03-20"}
    ${3308} | ${2687}     | ${"3308-03-20"}
    ${3312} | ${2691}     | ${"3312-03-20"}
    ${3341} | ${2720}     | ${"3341-03-20"}
    ${3345} | ${2724}     | ${"3345-03-20"}
    ${3370} | ${2749}     | ${"3370-03-20"}
    ${3374} | ${2753}     | ${"3374-03-20"}
    ${3378} | ${2757}     | ${"3378-03-20"}
    ${3403} | ${2782}     | ${"3403-03-21"}
    ${3407} | ${2786}     | ${"3407-03-21"}
    ${3411} | ${2790}     | ${"3411-03-21"}
    ${3440} | ${2819}     | ${"3440-03-20"}
    ${3444} | ${2823}     | ${"3444-03-20"}
    ${3469} | ${2848}     | ${"3469-03-20"}
    ${3473} | ${2852}     | ${"3473-03-20"}
    ${3477} | ${2856}     | ${"3477-03-20"}
    ${3502} | ${2881}     | ${"3502-03-21"}
    ${3506} | ${2885}     | ${"3506-03-21"}
    ${3510} | ${2889}     | ${"3510-03-21"}
    ${3535} | ${2914}     | ${"3535-03-21"}
    ${3539} | ${2918}     | ${"3539-03-21"}
    ${3543} | ${2922}     | ${"3543-03-21"}
    ${3568} | ${2947}     | ${"3568-03-20"}
    ${3572} | ${2951}     | ${"3572-03-20"}
    ${3576} | ${2955}     | ${"3576-03-20"}
    ${3601} | ${2980}     | ${"3601-03-20"}
    ${3605} | ${2984}     | ${"3605-03-20"}
    ${3609} | ${2988}     | ${"3609-03-20"}
  `(
    "Nowruz $persianYear AP is $expected, after a year the 33-year rule makes leap",
    ({ year, expected }) => {
      expect(
        holidayDates(
          {
            name: "x",
            kind: "calendarFixed",
            calendar: "persian",
            monthCode: "M01",
            day: 1,
          },
          year,
        ),
      ).toEqual([expected]);
    },
  );

  it("returns [] for a shift that leaves Temporal's range", () => {
    expect(
      holidayDates(
        {
          name: "x",
          kind: "fixed",
          month: 9,
          day: 13,
          observed: { 6: { next: 1 } },
        },
        275760,
      ),
    ).toEqual([]);
  });

  const valid = { name: "x", kind: "fixed", month: 1, day: 1 };

  it.each`
    year
    ${2026.5}
    ${NaN}
    ${Infinity}
    ${-Infinity}
    ${-271822}
    ${275761}
    ${1e306}
    ${-1e306}
    ${Number.MAX_VALUE}
    ${-Number.MAX_VALUE}
    ${"2026"}
    ${null}
    ${undefined}
  `("returns [] for year $year", ({ year }) => {
    expect(holidayDates(valid as never, year)).toEqual([]);
  });

  it.each`
    options                                                                            | label
    ${"x"}                                                                             | ${"'x'"}
    ${null}                                                                            | ${"null"}
    ${1}                                                                               | ${"1"}
    ${{ calendar: "x" }}                                                               | ${"calendar 'x'"}
    ${{ calendar: null }}                                                              | ${"calendar null"}
    ${{ calendar: { weekend: [1, 2, 3, 4, 5, 6, 7], holidays: [], timeZone: "UTC" } }} | ${"a calendar with every weekday closed"}
    ${{ calendar: { weekend: [6, 7], holidays: [], timeZone: "Not/AZone" } }}          | ${"a calendar with an unknown timeZone"}
  `("returns [] for options $label", ({ options }) => {
    expect(holidayDates(valid as never, 2026, options)).toEqual([]);
  });

  it.each`
    rule                                                                                         | label
    ${null}                                                                                      | ${"null"}
    ${undefined}                                                                                 | ${"undefined"}
    ${[]}                                                                                        | ${"[]"}
    ${"rule"}                                                                                    | ${"'rule'"}
    ${{ kind: "fixed", month: 1, day: 1 }}                                                       | ${"fixed month 1 day 1, no name"}
    ${{ name: 1, kind: "fixed", month: 1, day: 1 }}                                              | ${"fixed month 1 day 1, name 1"}
    ${{ name: "x", kind: "weekly" }}                                                             | ${"kind weekly"}
    ${{ name: "x", kind: "fixed", month: 13, day: 1 }}                                           | ${"fixed month 13 day 1"}
    ${{ name: "x", kind: "fixed", month: 1, day: 0 }}                                            | ${"fixed month 1 day 0"}
    ${{ name: "x", kind: "fixed", month: 2, day: 30 }}                                           | ${"fixed month 2 day 30"}
    ${{ name: "x", kind: "fixed", month: 4, day: 31 }}                                           | ${"fixed month 4 day 31"}
    ${{ name: "x", kind: "fixed", month: 1, day: 1.5 }}                                          | ${"fixed month 1 day 1.5"}
    ${{ name: "x", kind: "calendarFixed", calendar: "hebrew", monthCode: "M5", day: 1 }}         | ${"calendarFixed hebrew M5 day 1"}
    ${{ name: "x", kind: "calendarFixed", calendar: "hebrew", monthCode: "M14", day: 1 }}        | ${"calendarFixed hebrew M14 day 1"}
    ${{ name: "x", kind: "calendarFixed", calendar: "islamic-civil", monthCode: "M13", day: 1 }} | ${"calendarFixed islamic-civil M13 day 1"}
    ${{ name: "x", kind: "calendarFixed", calendar: "persian", monthCode: "M05L", day: 1 }}      | ${"calendarFixed persian M05L day 1"}
    ${{ name: "x", kind: "calendarFixed", calendar: "hebrew", monthCode: "M07", day: 32 }}       | ${"calendarFixed hebrew M07 day 32"}
    ${{ name: "x", kind: "nthWeekday", month: 1, weekday: 1, n: 0 }}                             | ${"nthWeekday m1 wd1 n 0"}
    ${{ name: "x", kind: "nthWeekday", month: 1, weekday: 1, n: "first" }}                       | ${"nthWeekday m1 wd1 n first"}
    ${{ name: "x", kind: "nthWeekday", month: 1, weekday: 8, n: 1 }}                             | ${"nthWeekday m1 wd8 n 1"}
    ${{ name: "x", kind: "easterRelative", offsetDays: 1.5, computus: "gregory" }}               | ${"easter offset 1.5"}
    ${{ name: "x", kind: "easterRelative", offsetDays: 2 ** 53, computus: "gregory" }}           | ${"easter offset 2**53"}
    ${{ name: "x", kind: "easterRelative", offsetDays: 0 }}                                      | ${"easter offset 0, no computus"}
    ${{ name: "x", kind: "easterRelative", offsetDays: 0, computus: "gregory " }}                | ${"easter offset 0 'gregory '"}
    ${{ name: "x", kind: "easterRelative", offsetDays: 0, computus: "orthodox" }}                | ${"easter offset 0 orthodox"}
    ${{ name: "x", kind: "dates", dates: ["2026-02-30"] }}                                       | ${"dates ['2026-02-30']"}
    ${{ name: "x", kind: "dates", dates: "2026-01-01" }}                                         | ${"dates '2026-01-01'"}
    ${{ name: "x", kind: "fixed", month: 1, day: 1, observed: { 6: "none" } }}                   | ${"fixed month 1 day 1 observed 6 none"}
  `("returns [] for rule $label", ({ rule }) => {
    expect(holidayDates(rule, 2026)).toEqual([]);
  });

  it("returns [] for a throwing getter instead of throwing", () => {
    const rule = {
      name: "x",
      kind: "fixed",
      month: 1,
      get day(): number {
        throw new Error("boom");
      },
    };

    expect(holidayDates(rule as never, 2026)).toEqual([]);
  });

  // Calendar values below: Indian Chaitra 1 is 22 March (21 March in a Gregorian leap year) and
  // Chaitra 31 exists only then; Nayrouz and Enkutatash are 11 September (12 September in the year
  // before a Gregorian leap year); Esfand 30 exists only in a Persian leap year (1403 ended on
  // 2025-03-20); Heshvan and Kislev have 30 days only in a complete Hebrew year (5785: Hanukkah's
  // 25 Kislev was 2024-12-26); Adar I always has 30 days and Adar (M06) always 29; Islamic tabular
  // dates differ by the epoch: islamic-tbla is islamic-civil minus one day. Each was read with
  // PlainDate.from({ calendar, year, monthCode, day }, { overflow: "reject" }).
  it.each`
    calendar                 | monthCode | day   | year    | expected                        | why
    ${"iso8601"}             | ${"M02"}  | ${29} | ${2024} | ${["2024-02-29"]}               | ${"leap day"}
    ${"iso8601"}             | ${"M02"}  | ${29} | ${2026} | ${[]}                           | ${"no leap day, skipped"}
    ${"gregory"}             | ${"M01"}  | ${1}  | ${2026} | ${["2026-01-01"]}               | ${"1 January"}
    ${"buddhist"}            | ${"M12"}  | ${25} | ${2026} | ${["2026-12-25"]}               | ${"month and day match the Gregorian ones"}
    ${"buddhist"}            | ${"M02"}  | ${29} | ${2024} | ${["2024-02-29"]}               | ${"BE 2567 is a leap year"}
    ${"roc"}                 | ${"M01"}  | ${1}  | ${2026} | ${["2026-01-01"]}               | ${"1 January"}
    ${"roc"}                 | ${"M02"}  | ${29} | ${2026} | ${[]}                           | ${"no leap day, skipped"}
    ${"japanese"}            | ${"M02"}  | ${29} | ${2024} | ${["2024-02-29"]}               | ${"leap day"}
    ${"japanese"}            | ${"M02"}  | ${29} | ${2026} | ${[]}                           | ${"no leap day, skipped"}
    ${"indian"}              | ${"M01"}  | ${1}  | ${2026} | ${["2026-03-22"]}               | ${"1 Chaitra in a common year"}
    ${"indian"}              | ${"M01"}  | ${1}  | ${2024} | ${["2024-03-21"]}               | ${"1 Chaitra in a leap year"}
    ${"indian"}              | ${"M01"}  | ${31} | ${2024} | ${["2024-04-20"]}               | ${"Chaitra has 31 days in a leap year"}
    ${"indian"}              | ${"M01"}  | ${31} | ${2026} | ${[]}                           | ${"Chaitra has 30 days in a common year"}
    ${"indian"}              | ${"M12"}  | ${30} | ${2026} | ${["2026-03-21"]}               | ${"last day of Phalguna 1947"}
    ${"persian"}             | ${"M12"}  | ${30} | ${2025} | ${["2025-03-20"]}               | ${"Esfand 30 of leap year 1403"}
    ${"persian"}             | ${"M12"}  | ${30} | ${2026} | ${[]}                           | ${"Esfand has 29 days in 1404"}
    ${"persian"}             | ${"M06"}  | ${31} | ${2026} | ${["2026-09-22"]}               | ${"months 1 to 6 have 31 days"}
    ${"persian"}             | ${"M07"}  | ${31} | ${2026} | ${[]}                           | ${"months 7 to 11 have 30 days"}
    ${"hebrew"}              | ${"M01"}  | ${1}  | ${2025} | ${["2025-09-23"]}               | ${"Rosh Hashanah 5786"}
    ${"hebrew"}              | ${"M02"}  | ${30} | ${2024} | ${["2024-12-01"]}               | ${"Heshvan has 30 days in complete 5785"}
    ${"hebrew"}              | ${"M02"}  | ${30} | ${2025} | ${[]}                           | ${"Heshvan has 29 days in regular 5786"}
    ${"hebrew"}              | ${"M03"}  | ${30} | ${2024} | ${["2024-12-31"]}               | ${"Kislev 30 of 5785"}
    ${"hebrew"}              | ${"M05L"} | ${30} | ${2024} | ${["2024-03-10"]}               | ${"Adar I always has 30 days"}
    ${"hebrew"}              | ${"M05L"} | ${1}  | ${2026} | ${[]}                           | ${"5786 has no Adar I"}
    ${"hebrew"}              | ${"M05L"} | ${1}  | ${2027} | ${["2027-02-08"]}               | ${"1 Adar I 5787, a leap year"}
    ${"hebrew"}              | ${"M06"}  | ${30} | ${2024} | ${[]}                           | ${"Adar and Adar II have 29 days"}
    ${"ethioaa"}             | ${"M01"}  | ${1}  | ${2026} | ${["2026-09-11"]}               | ${"first of Meskerem"}
    ${"ethioaa"}             | ${"M01"}  | ${1}  | ${2023} | ${["2023-09-12"]}               | ${"the year after Ethiopian leap year 2015"}
    ${"ethioaa"}             | ${"M13"}  | ${6}  | ${2023} | ${["2023-09-11"]}               | ${"Pagume 6 of leap year 2015"}
    ${"ethiopic"}            | ${"M01"}  | ${1}  | ${2023} | ${["2023-09-12"]}               | ${"ethiopic computes as ethioaa"}
    ${"ethiopic"}            | ${"M13"}  | ${6}  | ${2027} | ${["2027-09-11"]}               | ${"Pagume 6 of leap year 2019"}
    ${"ethiopic"}            | ${"M13"}  | ${6}  | ${2026} | ${[]}                           | ${"Pagume has 5 days"}
    ${"ethiopic-amete-alem"} | ${"M13"}  | ${5}  | ${2026} | ${["2026-09-10"]}               | ${"alias of ethioaa"}
    ${"coptic"}              | ${"M01"}  | ${1}  | ${2026} | ${["2026-09-11"]}               | ${"Nayrouz"}
    ${"coptic"}              | ${"M01"}  | ${1}  | ${2023} | ${["2023-09-12"]}               | ${"Nayrouz after a Coptic leap year"}
    ${"coptic"}              | ${"M13"}  | ${6}  | ${2027} | ${["2027-09-11"]}               | ${"Pagume 6 of a leap year"}
    ${"coptic"}              | ${"M13"}  | ${6}  | ${2026} | ${[]}                           | ${"Pagume has 5 days"}
    ${"islamic-tbla"}        | ${"M10"}  | ${1}  | ${2026} | ${["2026-03-19"]}               | ${"tabular astronomical epoch: civil minus one day"}
    ${"islamic-tbla"}        | ${"M10"}  | ${1}  | ${2000} | ${["2000-01-07", "2000-12-27"]} | ${"two Islamic years in one ISO year"}
    ${"islamic-umalqura"}    | ${"M10"}  | ${1}  | ${2000} | ${["2000-01-08", "2000-12-27"]} | ${"two Islamic years in one ISO year"}
    ${"islamic-civil"}       | ${"M10"}  | ${1}  | ${2033} | ${["2033-01-03", "2033-12-23"]} | ${"two Islamic years in one ISO year"}
    ${"islamic-civil"}       | ${"M12"}  | ${30} | ${2026} | ${["2026-06-16"]}               | ${"1447 is a leap year"}
    ${"islamic-civil"}       | ${"M12"}  | ${30} | ${2027} | ${[]}                           | ${"1448 is not"}
    ${"Islamic-Civil"}       | ${"M10"}  | ${1}  | ${2026} | ${["2026-03-20"]}               | ${"calendar id is case-insensitive as in Temporal"}
  `(
    "calendarFixed $calendar $monthCode $day in $year: $why",
    ({ calendar, monthCode, day, year, expected }) => {
      expect(
        holidayDates(
          { name: "x", kind: "calendarFixed", calendar, monthCode, day },
          year,
        ),
      ).toEqual(expected);
    },
  );

  // Oracle: every calendar year touching the ISO year, read with the polyfill's overflow "reject"
  // (a day the month lacks throws and is skipped); only dates whose ISO year is `year` count.
  it.each`
    calendar
    ${"iso8601"}
    ${"gregory"}
    ${"hebrew"}
    ${"islamic-civil"}
    ${"islamic-tbla"}
    ${"islamic-umalqura"}
    ${"japanese"}
    ${"buddhist"}
    ${"roc"}
    ${"persian"}
    ${"indian"}
    ${"ethioaa"}
  `(
    "$calendar matches a brute-force read of the polyfill for every month code, day and year 2008 to 2024",
    ({ calendar }) => {
      const monthCodes = [
        "M01",
        "M02",
        "M03",
        "M04",
        "M05",
        "M05L",
        "M06",
        "M07",
        "M08",
        "M09",
        "M10",
        "M11",
        "M12",
        "M13",
      ].filter(
        (monthCode) =>
          (monthCode !== "M13" || calendar === "ethioaa") &&
          (monthCode !== "M05L" || calendar === "hebrew"),
      );

      for (const monthCode of monthCodes) {
        for (const day of [1, 30, 31]) {
          for (let year = 2008; year <= 2024; year++) {
            const first = Temporal.PlainDate.from({
              year,
              month: 1,
              day: 1,
            }).withCalendar(calendar).year;
            const expected: string[] = [];

            for (let y = first - 1; y <= first + 3; y++) {
              try {
                const date = Temporal.PlainDate.from(
                  { calendar, year: y, monthCode, day },
                  { overflow: "reject" },
                ).withCalendar("iso8601");

                if (date.year === year) {
                  expected.push(date.toString());
                }
              } catch {
                // the month or day does not exist that year
              }
            }

            expect(
              holidayDates(
                { name: "x", kind: "calendarFixed", calendar, monthCode, day },
                year,
              ),
              `${monthCode} ${day} ${year}`,
            ).toEqual(expected.sort());
          }
        }
      }
    },
  );

  it.each`
    ethiopicFamily | monthCode | day
    ${"ethiopic"}  | ${"M01"}  | ${1}
    ${"ethiopic"}  | ${"M07"}  | ${30}
    ${"ethiopic"}  | ${"M13"}  | ${5}
    ${"ethiopic"}  | ${"M13"}  | ${6}
    ${"coptic"}    | ${"M01"}  | ${1}
    ${"coptic"}    | ${"M13"}  | ${5}
    ${"coptic"}    | ${"M13"}  | ${6}
  `(
    "$ethiopicFamily $monthCode $day gives the ethioaa dates in every year 2000 to 2030",
    ({ ethiopicFamily, monthCode, day }) => {
      for (let year = 2000; year <= 2030; year++) {
        expect(
          holidayDates(
            {
              name: "x",
              kind: "calendarFixed",
              calendar: ethiopicFamily,
              monthCode,
              day,
            },
            year,
          ),
        ).toEqual(
          holidayDates(
            {
              name: "x",
              kind: "calendarFixed",
              calendar: "ethioaa",
              monthCode,
              day,
            },
            year,
          ),
        );
      }
    },
  );

  it.each`
    rule                                                                         | year       | expected             | label
    ${{ kind: "calendarFixed", calendar: "iso8601", monthCode: "M12", day: 25 }} | ${-271821} | ${["-271821-12-25"]} | ${"calendarFixed iso8601 M12 day 25"}
    ${{ kind: "calendarFixed", calendar: "iso8601", monthCode: "M04", day: 19 }} | ${-271821} | ${["-271821-04-19"]} | ${"calendarFixed iso8601 M04 day 19"}
    ${{ kind: "calendarFixed", calendar: "iso8601", monthCode: "M04", day: 18 }} | ${-271821} | ${[]}                | ${"calendarFixed iso8601 M04 day 18"}
    ${{ kind: "calendarFixed", calendar: "iso8601", monthCode: "M09", day: 13 }} | ${275760}  | ${["+275760-09-13"]} | ${"calendarFixed iso8601 M09 day 13"}
    ${{ kind: "calendarFixed", calendar: "iso8601", monthCode: "M09", day: 1 }}  | ${275760}  | ${["+275760-09-01"]} | ${"calendarFixed iso8601 M09 day 1"}
    ${{ kind: "calendarFixed", calendar: "gregory", monthCode: "M09", day: 13 }} | ${275760}  | ${["+275760-09-13"]} | ${"calendarFixed gregory M09 day 13"}
    ${{ kind: "calendarFixed", calendar: "iso8601", monthCode: "M08", day: 31 }} | ${275760}  | ${["+275760-08-31"]} | ${"calendarFixed iso8601 M08 day 31"}
    ${{ kind: "calendarFixed", calendar: "iso8601", monthCode: "M09", day: 14 }} | ${275760}  | ${[]}                | ${"calendarFixed iso8601 M09 day 14"}
    ${{ kind: "calendarFixed", calendar: "gregory", monthCode: "M01", day: 1 }}  | ${275760}  | ${["+275760-01-01"]} | ${"calendarFixed gregory M01 day 1"}
    ${{ kind: "calendarFixed", calendar: "gregory", monthCode: "M01", day: 1 }}  | ${-271821} | ${[]}                | ${"calendarFixed gregory M01 day 1"}
    ${{ kind: "easterRelative", offsetDays: 0, computus: "gregory" }}            | ${275760}  | ${["+275760-03-30"]} | ${"easter offset 0"}
    ${{ kind: "nthWeekday", month: 9, weekday: 6, n: 2 }}                        | ${275760}  | ${["+275760-09-13"]} | ${"nthWeekday m9 wd6 n 2"}
    ${{ kind: "nthWeekday", month: 9, weekday: 6, n: "last" }}                   | ${275760}  | ${[]}                | ${"nthWeekday m9 wd6 n last"}
    ${{ kind: "nthWeekday", month: 4, weekday: 1, n: 3 }}                        | ${-271821} | ${["-271821-04-19"]} | ${"nthWeekday m4 wd1 n 3"}
    ${{ kind: "nthWeekday", month: 4, weekday: 1, n: 1 }}                        | ${-271821} | ${[]}                | ${"nthWeekday m4 wd1 n 1"}
    ${{ kind: "dates", dates: ["-271821-04-19", "+275760-09-13"] }}              | ${-271821} | ${["-271821-04-19"]} | ${"dates at both limits"}
    ${{ kind: "dates", dates: ["-271821-04-19", "+275760-09-13"] }}              | ${275760}  | ${["+275760-09-13"]} | ${"dates at both limits"}
  `(
    "range edge across kinds: $label in year $year gives $expected",
    ({ rule, year, expected }) => {
      expect(holidayDates({ name: "x", ...rule }, year)).toEqual(expected);
    },
  );

  // The expected dates come from the arithmetic calendar rules (Reingold and Dershowitz, Calendrical
  // Calculations), computed apart from the library. An empty list means day 1 of that month falls
  // outside Temporal's date range in that year. Umm al-Qura past its tables is the civil calendar.
  it.each`
    calendar              | monthCode | year       | expected
    ${"hebrew"}           | ${"M07"}  | ${-271821} | ${[]}
    ${"hebrew"}           | ${"M07"}  | ${275760}  | ${["+275760-07-06"]}
    ${"hebrew"}           | ${"M07"}  | ${270000}  | ${["+270000-05-16"]}
    ${"islamic-civil"}    | ${"M10"}  | ${-271821} | ${["-271821-10-23"]}
    ${"islamic-civil"}    | ${"M10"}  | ${275760}  | ${["+275760-01-29"]}
    ${"islamic-umalqura"} | ${"M10"}  | ${-271821} | ${["-271821-10-23"]}
    ${"islamic-umalqura"} | ${"M10"}  | ${275760}  | ${["+275760-01-29"]}
    ${"persian"}          | ${"M01"}  | ${-271821} | ${[]}
    ${"persian"}          | ${"M01"}  | ${275760}  | ${["+275760-02-29"]}
    ${"indian"}           | ${"M01"}  | ${-271821} | ${[]}
    ${"indian"}           | ${"M01"}  | ${275760}  | ${["+275760-03-21"]}
    ${"ethioaa"}          | ${"M13"}  | ${-271821} | ${[]}
    ${"ethioaa"}          | ${"M13"}  | ${275760}  | ${["+275760-04-20"]}
    ${"coptic"}           | ${"M13"}  | ${-271821} | ${[]}
    ${"roc"}              | ${"M12"}  | ${-271821} | ${["-271821-12-01"]}
    ${"japanese"}         | ${"M12"}  | ${275760}  | ${[]}
  `(
    "calendarFixed $calendar $monthCode at year $year gives $expected",
    ({ calendar, monthCode, year, expected }) => {
      expect(
        holidayDates(
          { name: "x", kind: "calendarFixed", calendar, monthCode, day: 1 },
          year,
        ),
      ).toEqual(expected);
    },
  );

  it.each`
    rule                                                                                                          | year    | expected                        | why
    ${{ kind: "fixed", month: 12, day: 31, observed: { 6: { next: 1 } } }}                                        | ${2022} | ${["2023-01-02"]}               | ${"Saturday 31 December moves forward into the next year"}
    ${{ kind: "fixed", month: 12, day: 31, observed: { 6: { next: 1 } } }}                                        | ${2023} | ${["2023-12-31"]}               | ${"Sunday 31 December is not moved"}
    ${{ kind: "fixed", month: 1, day: 1, observed: { 6: { next: 1 } } }}                                          | ${2022} | ${["2022-01-03"]}               | ${"Saturday 1 January moves to Monday inside the year"}
    ${{ kind: "calendarFixed", calendar: "gregory", monthCode: "M12", day: 31, observed: { 7: { next: 1 } } }}    | ${2023} | ${["2024-01-01"]}               | ${"calendarFixed shift crosses into the next year"}
    ${{ kind: "calendarFixed", calendar: "gregory", monthCode: "M12", day: 31, observed: { 7: { next: 1 } } }}    | ${2024} | ${["2024-12-31"]}               | ${"Tuesday is not moved"}
    ${{ kind: "calendarFixed", calendar: "gregory", monthCode: "M01", day: 1, observed: { 6: { previous: 5 } } }} | ${2028} | ${["2027-12-31"]}               | ${"calendarFixed shift crosses into the previous year"}
    ${{ kind: "calendarFixed", calendar: "gregory", monthCode: "M01", day: 1, observed: { 6: { previous: 5 } } }} | ${2027} | ${["2027-01-01"]}               | ${"Friday is not moved"}
    ${{ kind: "calendarFixed", calendar: "islamic-civil", monthCode: "M10", day: 1, observed: MON_FRI }}          | ${2000} | ${["2000-01-08", "2001-01-01"]} | ${"Saturday is not moved, Thursday moves to Monday in the next year"}
  `("observed: $why", ({ rule, year, expected }) => {
    expect(holidayDates({ name: "x", ...rule }, year)).toEqual(expected);
  });

  it("shifts to the next working day across a year boundary with a calendar", () => {
    const rule = {
      name: "x",
      kind: "fixed",
      month: 12,
      day: 31,
      observed: { 6: "nextWorkingDay" },
    } as const;

    expect(
      holidayDates(rule, 2022, {
        calendar: { ...UTC, holidays: ["2023-01-02"] },
      }),
    ).toEqual(["2023-01-03"]);
    expect(holidayDates(rule, 2022, { calendar: UTC })).toEqual(["2023-01-02"]);
  });

  it("ignores a valid calendar for a rule that never needs one", () => {
    expect(
      holidayDates({ name: "x", kind: "fixed", month: 12, day: 25 }, 2026, {
        calendar: UTC,
      }),
    ).toEqual(["2026-12-25"]);
  });

  it("returns [] for a nextWorkingDay policy without a calendar whatever the year", () => {
    const rule = {
      name: "x",
      kind: "fixed",
      month: 12,
      day: 25,
      observed: { 1: "nextWorkingDay" },
    } as const;

    expect(holidayDates(rule, 2026)).toEqual([]);
    expect(holidayDates(rule, 2027)).toEqual([]);
  });

  it.each`
    dates                                                       | year    | expected
    ${["2025-12-31", "2026-01-01", "2026-12-31", "2027-01-01"]} | ${2026} | ${["2026-01-01", "2026-12-31"]}
    ${["2026-06-02", "2026-06-01"]}                             | ${2026} | ${["2026-06-01", "2026-06-02"]}
  `("dates $dates in $year gives $expected", ({ dates, year, expected }) => {
    expect(holidayDates({ name: "x", kind: "dates", dates }, year)).toEqual(
      expected,
    );
  });

  it.each`
    dates
    ${["2026-03-20[u-ca=hebrew]"]}
    ${["2026-03-20[u-ca=iso8601]"]}
    ${["2026-03-20[foo=bar]"]}
    ${["2026-06-01", "2026-06-01[u-ca=iso8601]"]}
    ${["2026-03-20T00:00:00"]}
    ${["2026-03-20[!foo=bar]"]}
    ${["2026-02-29"]}
    ${["2026-13-01"]}
    ${["20260320"]}
    ${["2026-3-20"]}
    ${[""]}
    ${[20260320]}
    ${[null]}
    ${[undefined]}
    ${["2026-03-20", 1]}
    ${HOLEY}
    ${["+275760-09-14"]}
    ${["-271821-04-18"]}
    ${{ length: 1, 0: "2026-03-20" }}
    ${new Set(["2026-03-20"])}
    ${undefined}
    ${null}
  `("returns [] for dates $dates", ({ dates }) => {
    expect(holidayDates({ name: "x", kind: "dates", dates }, 2026)).toEqual([]);
  });

  it("ignores properties a kind does not define, even invalid ones", () => {
    const extras = { observed: { 6: "none" }, n: 99, month: 99, day: 99 };

    expect(
      holidayDates(
        { name: "x", kind: "dates", dates: ["2026-03-20"], ...extras } as never,
        2026,
      ),
    ).toEqual(["2026-03-20"]);
    expect(
      holidayDates(
        {
          name: "x",
          kind: "easterRelative",
          offsetDays: -2,
          computus: "gregory",
          ...extras,
        } as never,
        2024,
      ),
    ).toEqual(["2024-03-29"]);
    expect(
      holidayDates(
        {
          name: "x",
          kind: "nthWeekday",
          month: 1,
          weekday: 1,
          n: 3,
          observed: { 6: "none" },
        } as never,
        2026,
      ),
    ).toEqual(["2026-01-19"]);
  });

  it("rejects a bad value in a property the kind does define, whatever the other kinds' properties are", () => {
    expect(
      holidayDates(
        {
          name: "x",
          kind: "nthWeekday",
          month: 13,
          weekday: 1,
          n: 3,
          day: 1,
        } as never,
        2026,
      ),
    ).toEqual([]);
    expect(
      holidayDates(
        {
          name: "x",
          kind: "easterRelative",
          offsetDays: 0.5,
          computus: "gregory",
          month: 1,
        } as never,
        2026,
      ),
    ).toEqual([]);
  });

  it.each`
    why | make
    ${"a revoked proxy"} | ${() => {
  const r = Proxy.revocable({}, {});
  r.revoke();
  return r.proxy;
}}
    ${"a proxy whose get throws"} | ${() => new Proxy({}, { get() {
        throw new Error("boom");
      } })}
    ${"a proxy whose has throws"} | ${() => new Proxy({}, { has() {
        throw new Error("boom");
      }, get: () => "fixed" })}
    ${"a throwing kind getter"} | ${() => ({ name: "x", get kind(): string {
    throw new Error("boom");
  } })}
    ${"a throwing name getter"} | ${() => ({ get name(): string {
    throw new Error("boom");
  }, kind: "fixed", month: 1, day: 1 })}
    ${"a throwing dates getter"} | ${() => ({ name: "x", kind: "dates", get dates(): string[] {
    throw new Error("boom");
  } })}
    ${"a throwing observed getter"} | ${() => ({ name: "x", kind: "fixed", month: 1, day: 1, get observed(): never {
    throw new Error("boom");
  } })}
    ${"a dates array proxy that throws"} | ${() => ({ name: "x", kind: "dates", dates: new Proxy(["2026-03-20"], { get() {
      throw new Error("boom");
    } }) })}
  `("returns [] for $why", ({ make }) => {
    expect(holidayDates(make(), 2026)).toEqual([]);
  });

  it("returns [] for a throwing calendar getter in options", () => {
    const options = {
      get calendar(): never {
        throw new Error("boom");
      },
    };

    expect(holidayDates(valid as never, 2026, options as never)).toEqual([]);
  });

  it("accepts a function as the options argument", () => {
    const options = Object.assign(() => 0, { calendar: UTC });
    const rule = {
      name: "x",
      kind: "fixed",
      month: 12,
      day: 25,
      observed: { 5: "nextWorkingDay" },
    } as const;

    expect(holidayDates(rule, 2026, options as never)).toEqual(["2026-12-28"]);
  });

  it("does not mutate the rule or the calendar", () => {
    const rule = Object.freeze({
      name: "x",
      kind: "dates",
      dates: Object.freeze(["2026-06-02", "2026-06-01"]),
    });
    const calendar = Object.freeze({
      ...UTC,
      weekend: Object.freeze([6, 7]),
      holidays: Object.freeze(["2026-12-28"]),
    });

    expect(
      holidayDates(rule as never, 2026, { calendar: calendar as never }),
    ).toEqual(["2026-06-01", "2026-06-02"]);
  });
});

// RFC 5545 §3.3.10: a negative BYMONTHDAY counts from the month's end, -1 being the last day, and a
// date the month does not have is ignored (RFC 7529 §4.1, SKIP=OMIT), never moved.
describe("holidayDates days counted from the month's end", () => {
  // Gregorian month lengths; 2024 is a leap year and 2025 is not.
  it.each`
    month | day    | year    | expected
    ${2}  | ${-1}  | ${2024} | ${["2024-02-29"]}
    ${2}  | ${-1}  | ${2025} | ${["2025-02-28"]}
    ${2}  | ${-29} | ${2024} | ${["2024-02-01"]}
    ${2}  | ${-29} | ${2025} | ${[]}
    ${2}  | ${-28} | ${2025} | ${["2025-02-01"]}
    ${1}  | ${-31} | ${2026} | ${["2026-01-01"]}
    ${4}  | ${-2}  | ${2026} | ${["2026-04-29"]}
    ${12} | ${-1}  | ${2026} | ${["2026-12-31"]}
  `(
    "fixed month $month day $day in $year gives $expected",
    ({ month, day, year, expected }) => {
      expect(
        holidayDates({ name: "x", kind: "fixed", month, day }, year),
      ).toEqual(expected);
    },
  );

  // Chinese: the days before the New Years 2024-02-10, 2025-01-29 and 2026-02-17 (Hong Kong
  // Observatory conversion tables). Persian 1403 is a leap year, so Esfand ends on the 30th, the
  // day before Nowruz 2025-03-21. Heshvan has 30 days in the complete year 5785 and 29 in 5786.
  it.each`
    calendar     | monthCode | day    | year    | expected
    ${"chinese"} | ${"M12"}  | ${-1}  | ${2024} | ${["2024-02-09"]}
    ${"chinese"} | ${"M12"}  | ${-1}  | ${2025} | ${["2025-01-28"]}
    ${"chinese"} | ${"M12"}  | ${-1}  | ${2026} | ${["2026-02-16"]}
    ${"chinese"} | ${"M12"}  | ${30}  | ${2025} | ${[]}
    ${"chinese"} | ${"M12"}  | ${-30} | ${2024} | ${["2024-01-11"]}
    ${"chinese"} | ${"M12"}  | ${-30} | ${2025} | ${[]}
    ${"chinese"} | ${"M06L"} | ${-1}  | ${2025} | ${["2025-08-22"]}
    ${"chinese"} | ${"M06L"} | ${-1}  | ${2024} | ${[]}
    ${"persian"} | ${"M12"}  | ${-1}  | ${2025} | ${["2025-03-20"]}
    ${"persian"} | ${"M12"}  | ${-30} | ${2026} | ${[]}
    ${"hebrew"}  | ${"M02"}  | ${-30} | ${2024} | ${["2024-11-02"]}
    ${"hebrew"}  | ${"M02"}  | ${-30} | ${2025} | ${[]}
    ${"hebrew"}  | ${"M05L"} | ${-1}  | ${2026} | ${[]}
    ${"hebrew"}  | ${"M05L"} | ${-1}  | ${2027} | ${["2027-03-09"]}
  `(
    "calendarFixed $calendar $monthCode day $day in $year gives $expected",
    ({ calendar, monthCode, day, year, expected }) => {
      expect(
        holidayDates(
          { name: "x", kind: "calendarFixed", calendar, monthCode, day },
          year,
        ),
      ).toEqual(expected);
    },
  );

  // The oracle is the polyfill's own arithmetic: the day before the first of Kislev.
  it("gives Hebrew M02 day -1 as the day before M03 day 1 over 20 years", () => {
    const got: string[] = [];
    const want: string[] = [];
    const lengths = new Set<number>();

    for (let year = 2015; year < 2035; year++) {
      // Kislev of the Hebrew year that began in ISO `year` starts in the same ISO year.
      const last = Temporal.PlainDate.from(
        { calendar: "hebrew", year: year + 3761, monthCode: "M03", day: 1 },
        { overflow: "reject" },
      ).subtract({ days: 1 });

      lengths.add(last.day);
      want.push(last.withCalendar("iso8601").toString());
      got.push(
        ...holidayDates(
          {
            name: "x",
            kind: "calendarFixed",
            calendar: "hebrew",
            monthCode: "M02",
            day: -1,
          },
          year,
        ),
      );
    }

    expect(got).toEqual(want);
    expect([...lengths].sort()).toEqual([29, 30]);
  });

  // Month lengths differ from the Gregorian ones in these calendars; the oracle is the polyfill's
  // date one day before the first of the next month.
  it.each`
    calendar              | year
    ${"iso8601"}          | ${2025}
    ${"buddhist"}         | ${2568}
    ${"roc"}              | ${114}
    ${"japanese"}         | ${2025}
    ${"coptic"}           | ${1741}
    ${"ethiopic"}         | ${2017}
    ${"ethioaa"}          | ${7517}
    ${"indian"}           | ${1947}
    ${"persian"}          | ${1404}
    ${"islamic-civil"}    | ${1446}
    ${"islamic-tbla"}     | ${1446}
    ${"islamic-umalqura"} | ${1446}
  `(
    "$calendar day -1 of each month of year $year is the day before the next month",
    ({ calendar, year }) => {
      const firstOfMonth = (month: number) =>
        Temporal.PlainDate.from(
          { calendar, year, month, day: 1 },
          { overflow: "reject" },
        );
      const got: string[] = [];
      const want: string[] = [];

      for (let month = 1; month < firstOfMonth(1).monthsInYear; month++) {
        const last = firstOfMonth(month + 1)
          .subtract({ days: 1 })
          .withCalendar("iso8601");

        want.push(last.toString());
        got.push(
          ...holidayDates(
            {
              name: "x",
              kind: "calendarFixed",
              calendar,
              monthCode: firstOfMonth(month).monthCode,
              day: -1,
            },
            last.year,
          ).filter((date) => date === last.toString()),
        );
      }

      expect(got).toEqual(want);
    },
  );

  // -271821-04-19 is inside a month whose first day is not representable; its last day is. Each
  // value is the polyfill's `limit.add({ days: daysInMonth - day })` in that calendar. At the upper
  // limit +275760-09-13 is Hebrew M09 11, Islamic civil M05 23 and Persian M07 12, of 30 days each.
  it.each`
    calendar           | monthCode | day    | year       | expected
    ${"iso8601"}       | ${"M04"}  | ${-1}  | ${-271821} | ${["-271821-04-30"]}
    ${"gregory"}       | ${"M04"}  | ${-12} | ${-271821} | ${["-271821-04-19"]}
    ${"gregory"}       | ${"M04"}  | ${-13} | ${-271821} | ${[]}
    ${"gregory"}       | ${"M03"}  | ${-1}  | ${-271821} | ${[]}
    ${"hebrew"}        | ${"M11"}  | ${-1}  | ${-271821} | ${["-271821-05-15"]}
    ${"islamic-civil"} | ${"M03"}  | ${-1}  | ${-271821} | ${["-271821-04-28"]}
    ${"persian"}       | ${"M01"}  | ${-1}  | ${-271821} | ${["-271821-05-11"]}
    ${"indian"}        | ${"M01"}  | ${-1}  | ${-271821} | ${["-271821-04-20"]}
    ${"coptic"}        | ${"M03"}  | ${-1}  | ${-271821} | ${["-271821-04-26"]}
    ${"hebrew"}        | ${"M09"}  | ${-20} | ${275760}  | ${["+275760-09-13"]}
    ${"hebrew"}        | ${"M09"}  | ${-19} | ${275760}  | ${[]}
    ${"islamic-civil"} | ${"M05"}  | ${-8}  | ${275760}  | ${["+275760-09-13"]}
    ${"persian"}       | ${"M07"}  | ${-19} | ${275760}  | ${["+275760-09-13"]}
    ${"persian"}       | ${"M07"}  | ${-1}  | ${275760}  | ${[]}
  `(
    "at the range limit $calendar $monthCode day $day in $year gives $expected",
    ({ calendar, monthCode, day, year, expected }) => {
      expect(
        holidayDates(
          { name: "x", kind: "calendarFixed", calendar, monthCode, day },
          year,
        ),
      ).toEqual(expected);
    },
  );

  it.each`
    month | day    | year       | expected
    ${4}  | ${-1}  | ${-271821} | ${["-271821-04-30"]}
    ${4}  | ${-30} | ${-271821} | ${[]}
    ${9}  | ${-18} | ${275760}  | ${["+275760-09-13"]}
    ${9}  | ${-17} | ${275760}  | ${[]}
  `(
    "at the range limit fixed month $month day $day in $year gives $expected",
    ({ month, day, year, expected }) => {
      expect(
        holidayDates({ name: "x", kind: "fixed", month, day }, year),
      ).toEqual(expected);
    },
  );

  // 31 May 2026 is a Sunday and 20 March 2025 a Thursday.
  it.each`
    rule                                                                                                                  | year    | expected
    ${{ name: "x", kind: "fixed", month: 5, day: -1, observed: { 7: { next: 1 } } }}                                      | ${2026} | ${["2026-06-01"]}
    ${{ name: "x", kind: "calendarFixed", calendar: "persian", monthCode: "M12", day: -1, observed: { 4: { next: 5 } } }} | ${2025} | ${["2025-03-21"]}
  `(
    "observes the resolved last day of $rule.kind in $year as $expected",
    ({ rule, year, expected }) => {
      expect(holidayDates(rule, year)).toEqual(expected);
    },
  );
});
