import {
  isCopticEpochEraCompatNeeded,
  isCopticEraCompatNeeded,
  isIslamicEpochEraCompatNeeded,
  isIslamicEraCompatNeeded,
  isIslamicCalendarResolutionCompatNeeded,
  isJapaneseEraCompatNeeded,
  isJapaneseNumberingSystemCompatNeeded,
  isJapaneseTwoDigitYearCompatNeeded,
  isHebrewDateCompatNeeded,
  isIsoMonthNameCompatNeeded,
  isJulianCutoverCompatNeeded,
  isRangeFieldCompatNeeded,
  isRelatedYearWidthCompatNeeded,
  runRepro,
  reproPasses,
} from "./capabilities";
import { rangeFieldCases, rangeFieldProblem } from "./rangeFieldRepros";
import { repros } from "./repros";

/*
 * CORE-112: each shipped probe (D25 to D34, D37 to D39) reads the same defect as its canary repros.
 * The probe says "needed" exactly when some repro of its defect fails on this engine, so the
 * canary's verdict and the library's gate cannot disagree. The test never asserts which way: that
 * would fail the day an engine ships the fix, which is the canary's job.
 */
describe("year printing probes agree with their repros", () => {
  it.each`
    defect   | names                                                                                             | probe
    ${"D25"} | ${["japaneseTwoBc", "japaneseLastGregorianDay"]}                                                  | ${isJapaneseEraCompatNeeded}
    ${"D26"} | ${["islamicCivilEraBeforeHijra"]}                                                                 | ${isIslamicEraCompatNeeded}
    ${"D27"} | ${["jaJapaneseTwoDigitEraYear"]}                                                                  | ${isJapaneseTwoDigitYearCompatNeeded}
    ${"D27"} | ${["jaJapaneseNumberingSystemYear"]}                                                              | ${isJapaneseNumberingSystemCompatNeeded}
    ${"D28"} | ${["chineseRelatedYearFullWidth"]}                                                                | ${isRelatedYearWidthCompatNeeded}
    ${"D29"} | ${rangeFieldCases.map((c) => c.name)}                                                             | ${isRangeFieldCompatNeeded}
    ${"D30"} | ${["islamicResolvesTbla", "islamicRgsaIsIgnored"]}                                                | ${isIslamicCalendarResolutionCompatNeeded}
    ${"D31"} | ${["copticSignedYearAndEraBeforeAm"]}                                                             | ${isCopticEraCompatNeeded}
    ${"D32"} | ${["islamicEraOnEpochDay"]}                                                                       | ${isIslamicEpochEraCompatNeeded}
    ${"D34"} | ${["copticEraOnEpochDay"]}                                                                        | ${isCopticEpochEraCompatNeeded}
    ${"D37"} | ${["buddhistMonthAndDayBefore1582", "japaneseMonthAndDayBefore1582", "rocMonthAndDayBefore1582"]} | ${isJulianCutoverCompatNeeded}
    ${"D38"} | ${["hebrewDayBeforeYear1", "hebrewDayIn2045", "hebrewNewYearFarFuture"]}                          | ${isHebrewDateCompatNeeded}
    ${"D39"} | ${["isoMonthName"]}                                                                               | ${isIsoMonthNameCompatNeeded}
  `(
    "the probe for $names is true exactly when one of those $defect repros fails",
    ({ defect, names, probe }) => {
      const own = repros.filter(
        (repro) => repro.defect === defect && names.includes(repro.name),
      );
      expect(own).toHaveLength(names.length);
      expect(probe()).toBe(
        own.some((repro) => !reproPasses(repro, runRepro(repro))),
      );
    },
  );
});

describe("a range case for a locale the runtime has no data for", () => {
  it("is complete, because the runtime prints it in its fallback locale and cannot show the defect", () => {
    vi.spyOn(Intl.DateTimeFormat, "supportedLocalesOf").mockReturnValue([]);
    const own = rangeFieldCases.find(({ name }) => name === "yoWeekdayTwice");
    expect(own).toBeDefined();
    expect(
      rangeFieldProblem(own!.locale, own!.options, own!.from, own!.to),
    ).toBe("complete");
  });
});
