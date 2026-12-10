import { assertEraCode } from "./eraCode";

// Rows come from Intl era/monthCode §4.1.2 `CanonicalizeEraInCalendar` (exact equality against the
// Table 2 codes and aliases, all lowercase ASCII) and from V8 on Node 26.12.1, which throws
// RangeError for every refused row. Never from the polyfill, which builds a date from each.
describe("assertEraCode", () => {
  it.each`
    era
    ${"REIWA"}
    ${"Reiwa"}
    ${" reiwa"}
    ${"reiwa "}
    ${"reiwa\u0000"}
    ${"AD"}
    ${"a"}
    ${"b"}
    ${"A"}
    ${"Ce"}
    ${"ſce"}
    ${"AP"}
    ${"Shaka"}
    ${"AH"}
    ${"BE"}
    ${"AM"}
    ${"re-iwa"}
    ${"rei wa"}
    ${"reiwa\n"}
  `("throws RangeError for era $era", ({ era }: { era: string }) => {
    expect(() => assertEraCode(era)).toThrow(RangeError);
  });

  it.each`
    era
    ${"reiwa"}
    ${"ce"}
    ${"ad"}
    ${"bc"}
    ${"broc"}
    ${"shaka"}
    ${"ap"}
    ${"am"}
    ${"aa"}
    ${"be"}
    ${"ah"}
    ${"bh"}
    ${"roc"}
    ${"bce"}
    ${"meiji"}
    ${"taisho"}
    ${"showa"}
    ${"heisei"}
  `("accepts era $era", ({ era }: { era: string }) => {
    expect(() => assertEraCode(era)).not.toThrow();
  });
});
