import { buildDateFromBikramSambatCalendarYear } from "@northguild/gmt/calendrical/bikram-sambat";
import { convertDateToBikramSambatCalendar } from "@northguild/gmt/calendrical/bikram-sambat";
import { addDate } from "@northguild/gmt/plain/calculate";
import { isAfterDate } from "@northguild/gmt/plain/compare";
import {
  BIKRAM_BANDS,
  COURT_DATED_MONTHS,
  EVIDENCE_TEXT,
  isPrediction,
  NEPAL_LAST_PUBLISHED,
  OFFICIAL_SOURCES,
  PUBLISHED_STARTS,
} from "./nepal-evidence";

describe("the last published day", () => {
  it("is the last day of 2083 BS", () => {
    expect(
      convertDateToBikramSambatCalendar(NEPAL_LAST_PUBLISHED),
    ).toMatchObject({ year: 2083, monthCode: "M12" });
    expect(
      convertDateToBikramSambatCalendar(
        addDate(NEPAL_LAST_PUBLISHED, { days: 1 }),
      ),
    ).toMatchObject({ year: 2084, dayOfYear: 1 });
  });

  it.each`
    iso             | predicted
    ${"2027-04-13"} | ${false}
    ${"2027-04-14"} | ${true}
    ${"1943-04-14"} | ${false}
  `("$iso is a prediction: $predicted", ({ iso, predicted }) => {
    expect(isPrediction(isAfterDate, iso)).toBe(predicted);
  });
});

describe("the evidence", () => {
  it("covers every year of the range once", () => {
    expect(BIKRAM_BANDS[0]!.from).toBe(2000);
    expect(BIKRAM_BANDS.at(-1)!.to).toBe(2179);
    for (const [i, { from }] of BIKRAM_BANDS.slice(1).entries()) {
      expect(from).toBe(BIKRAM_BANDS[i]!.to + 1);
    }
    for (const { label } of BIKRAM_BANDS) expect(label).toMatch(/ BS$/);
  });

  it("counts 601 of 840 months with a printed date, as the text says", () => {
    const sum = COURT_DATED_MONTHS.reduce((n, d) => n + d.months, 0);
    expect(sum).toBe(601);
    expect(COURT_DATED_MONTHS.length * 120).toBe(840);
    expect(EVIDENCE_TEXT[0]).toContain("601 of 840 months");
  });

  it.each(PUBLISHED_STARTS)(
    "the library opens $monthCode of $year on the published day",
    ({ year, monthCode, byRule, published }) => {
      expect(buildDateFromBikramSambatCalendarYear(year, monthCode, 1)).toBe(
        published,
      );
      expect(byRule).not.toBe(published);
    },
  );

  it("has seven published starts and a link for every source", () => {
    expect(PUBLISHED_STARTS).toHaveLength(7);
    const links = [
      ...PUBLISHED_STARTS.flatMap((s) => s.sources),
      ...OFFICIAL_SOURCES.notices.map((n) => n.href),
      ...OFFICIAL_SOURCES.almanacs.map((a) => a.href),
    ];
    for (const link of links) expect(link).toMatch(/^https:\/\//);
  });
});
