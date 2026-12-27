import { describe, expect, it } from "vitest";
import { abogeOracleCore, asaponOracleCore } from "./javaneseCore";
import { abogeRows, asaponRows } from "./javaneseRows";
import { describeCalendarOracle } from "./oracle";

describeCalendarOracle("javanese asapon", {
  ...asaponOracleCore,
  rows: asaponRows,
});

describeCalendarOracle("javanese aboge", {
  ...abogeOracleCore,
  rows: abogeRows,
});

describe("Javanese oracle rows", () => {
  it.each`
    kurup       | rows          | count
    ${"asapon"} | ${asaponRows} | ${40}
    ${"aboge"}  | ${abogeRows}  | ${29}
  `("'$kurup' has $count rows", ({ rows, count }) => {
    expect(rows).toHaveLength(count);
  });
});
