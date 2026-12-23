import { describe, expect, it } from "vitest";
import { isoDateString } from "../../internal/epochDay";
import { BANGLA_RULES } from "../../internal/computedCalendar/bangla";
import { bangla1988Rows } from "./bangla1988Rows";
import { bangla1994Rows } from "./bangla1994Rows";
import { bangla2019Rows } from "./bangla2019Rows";
import {
  bangla1988OracleCore,
  bangla1994OracleCore,
  bangla2019OracleCore,
} from "./banglaCore";
import { describeCalendarOracle, epochDayOfIso } from "./oracle";

describeCalendarOracle("bangla 1988", {
  ...bangla1988OracleCore,
  rows: bangla1988Rows,
});
describeCalendarOracle("bangla 1994", {
  ...bangla1994OracleCore,
  rows: bangla1994Rows,
});
describeCalendarOracle("bangla 2019", {
  ...bangla2019OracleCore,
  rows: bangla2019Rows,
});

// The slices also count the rows on which the three rules do not all give one date.
describe("Bangla oracle row counts", () => {
  it.each`
    rule      | rows              | count | separating
    ${"1988"} | ${bangla1988Rows} | ${32} | ${16}
    ${"1994"} | ${bangla1994Rows} | ${35} | ${27}
    ${"2019"} | ${bangla2019Rows} | ${42} | ${37}
  `(
    "rule '$rule' has $count rows, $separating of them separating",
    ({ rows, count, separating }) => {
      const separates = ({ iso }: { iso: string }): boolean => {
        const dates = (["1988", "1994", "2019"] as const).map((rule) =>
          JSON.stringify(BANGLA_RULES[rule].fieldsAt(epochDayOfIso(iso))),
        );

        return new Set(dates).size > 1;
      };
      expect(rows).toHaveLength(count);
      expect((rows as typeof bangla1988Rows).filter(separates)).toHaveLength(
        separating,
      );
    },
  );
});

describe("Bangla rules 1994 and 2019 side by side", () => {
  const read = (rule: "1994" | "2019", epochDay: number): string => {
    const { year, monthCode, day } = BANGLA_RULES[rule].fieldsAt(epochDay);

    return `${year} ${monthCode} ${day}`;
  };

  // Equal from 15 March to 15 October (215 days), one day apart from 16 October to 14 March.
  it.each`
    year    | differing
    ${1431} | ${150}
    ${1430} | ${151}
  `(
    "differ on $differing days of Bangla year $year and agree on 215",
    ({ year, differing }) => {
      const start = epochDayOfIso(`${year + 593}-04-14`);
      const end = epochDayOfIso(`${year + 594}-04-13`);
      let equal = 0;
      let different = 0;
      // 14 March ends a leap Falgun under one rule only, so it has no next day to match.
      const lastOfFalgun = `${year + 594}-03-14`;
      for (let day = start; day <= end; day++) {
        const monthDay = isoDateString(day).slice(5);
        const same = read("1994", day) === read("2019", day);
        expect(same, isoDateString(day)).toBe(
          monthDay >= "03-15" && monthDay <= "10-15",
        );
        if (same) {
          equal++;
          continue;
        }
        different++;
        // One day apart: the "1994" date is the "2019" date of the next day.
        if (isoDateString(day) !== lastOfFalgun) {
          expect(read("1994", day), isoDateString(day)).toBe(
            read("2019", day + 1),
          );
        }
      }
      expect({ equal, different }).toEqual({
        equal: 215,
        different: differing,
      });
    },
  );
});

// Not oracle rows: notices of 1394, the year before rule "1988", and what that rule gives.
describe("Bangla year 1394 under rule 1988", () => {
  it.each`
    iso             | monthCode | day   | printed
    ${"1987-05-27"} | ${"M02"}  | ${12} | ${"12 Joishtho"}
    ${"1987-06-18"} | ${"M03"}  | ${3}  | ${"3 Ashar"}
    ${"1987-08-31"} | ${"M05"}  | ${15} | ${"15 Bhadro"}
    ${"1987-10-25"} | ${"M07"}  | ${9}  | ${"7 Kartik"}
    ${"1987-12-31"} | ${"M09"}  | ${16} | ${"15 Poush"}
    ${"1988-01-30"} | ${"M10"}  | ${16} | ${"15 Magh"}
    ${"1988-04-13"} | ${"M12"}  | ${30} | ${"30 Choitro"}
  `(
    "reads $iso as $monthCode $day where the notice printed $printed",
    ({ iso, monthCode, day }) => {
      expect(BANGLA_RULES["1988"].fieldsAt(epochDayOfIso(iso))).toMatchObject({
        year: 1394,
        monthCode,
        day,
      });
    },
  );
});
