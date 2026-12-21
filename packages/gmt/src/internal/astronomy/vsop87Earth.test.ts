import { describe, expect, it } from "vitest";
import { EARTH_LONGITUDE_SERIES, EARTH_RADIUS_SERIES } from "./vsop87Earth";

const SERIES = { L: EARTH_LONGITUDE_SERIES, R: EARTH_RADIUS_SERIES };

/*
 * Term counts and column sums of the IMCCE file VSOP87D.ear, cut at A >= 1e-7 rad for L and
 * A >= 1e-4 au for R, added up in decimal arithmetic by a script that reads the file. A dropped,
 * repeated or altered term changes a sum.
 */
describe("the VSOP87D Earth series against the IMCCE file", () => {
  it.each`
    name   | power | count | amplitude           | phase              | frequency
    ${"L"} | ${0}  | ${93} | ${1.78752927453}    | ${268.34469095131} | ${1054572.3578143492}
    ${"L"} | ${1}  | ${27} | ${6283.32178470441} | ${66.27682273185}  | ${93622.3045964306}
    ${"L"} | ${2}  | ${6}  | ${0.00062007257}    | ${10.86520936231}  | ${19034.4693875572}
    ${"L"} | ${3}  | ${3}  | ${0.00000341}       | ${11.33151111071}  | ${18849.2275499742}
    ${"L"} | ${4}  | ${1}  | ${0.00000114084}    | ${3.14159265359}   | ${0}
    ${"R"} | ${0}  | ${3}  | ${1.01698644448}    | ${6.15370960391}   | ${18849.2275499742}
    ${"R"} | ${1}  | ${1}  | ${0.00103018608}    | ${1.10748969588}   | ${6283.0758499914}
  `(
    "$name at power $power keeps $count terms with the file's column sums",
    ({ name, power, count, amplitude, phase, frequency }) => {
      const terms = SERIES[name as "L" | "R"][power];
      const sumOf = (column: 0 | 1 | 2): number =>
        terms.reduce((total, term) => total + term[column], 0);

      expect(terms).toHaveLength(count);
      // The file prints 11 decimals; the frequency sums are large, so their last digits round.
      expect(sumOf(0)).toBeCloseTo(amplitude, 11);
      expect(sumOf(1)).toBeCloseTo(phase, 10);
      expect(sumOf(2)).toBeCloseTo(frequency, 8);
    },
  );

  it.each`
    name   | powers
    ${"L"} | ${5}
    ${"R"} | ${2}
  `("$name stops after $powers powers of t", ({ name, powers }) => {
    expect(SERIES[name as "L" | "R"]).toHaveLength(powers);
  });
});
