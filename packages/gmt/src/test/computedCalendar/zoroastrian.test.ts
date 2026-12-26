import { describe, expect, it } from "vitest";
import { ZOROASTRIAN_VARIANTS } from "../../internal/computedCalendar/zoroastrian";
import { describeCalendarOracle, epochDayOfIso } from "./oracle";
import {
  fasliOracleCore,
  kadmiOracleCore,
  shahenshahiOracleCore,
} from "./zoroastrianCore";
import { fasliRows, kadmiRows, shahenshahiRows } from "./zoroastrianRows";

describeCalendarOracle("zoroastrian shahenshahi", {
  ...shahenshahiOracleCore,
  rows: shahenshahiRows,
});
describeCalendarOracle("zoroastrian kadmi", {
  ...kadmiOracleCore,
  rows: kadmiRows,
});
describeCalendarOracle("zoroastrian fasli", {
  ...fasliOracleCore,
  rows: fasliRows,
});

describe("Zoroastrian oracle row counts", () => {
  it.each`
    variant          | rows               | count
    ${"shahenshahi"} | ${shahenshahiRows} | ${12}
    ${"kadmi"}       | ${kadmiRows}       | ${18}
    ${"fasli"}       | ${fasliRows}       | ${16}
  `("variant '$variant' has $count rows", ({ rows, count }) => {
    expect(rows).toHaveLength(count);
  });
});

describe("Zoroastrian variants side by side", () => {
  it.each`
    variant          | month | day
    ${"shahenshahi"} | ${5}  | ${14}
    ${"kadmi"}       | ${6}  | ${14}
    ${"fasli"}       | ${10} | ${11}
  `(
    "reads 2026-12-26 as 1396 month $month day $day under '$variant'",
    ({ variant, month, day }) => {
      const calendar =
        ZOROASTRIAN_VARIANTS[variant as keyof typeof ZOROASTRIAN_VARIANTS];
      expect(calendar.fieldsAt(epochDayOfIso("2026-12-26"))).toMatchObject({
        year: 1396,
        month,
        day,
      });
    },
  );
});
