/**
 * @vitest-environment jsdom
 *
 * One Day, Two Kurup's view: the lines that name each count's months, and the status sentence.
 */
import { loadJavaneseLib, type JavaneseLib } from "./javanese-lib";
import { dayOf, monthOf, spansOf } from "./one-day-two-kurup";
import { spanText, summaryOf } from "./one-day-two-kurup-view";

let lib: JavaneseLib;
beforeAll(async () => {
  lib = await loadJavaneseLib();
});

const line = (iso: string, count: number) =>
  spanText(lib, spansOf(monthOf(lib, iso)!, count));

describe("the month lines", () => {
  it.each([
    ["2026-12-27", "Jumadilakhir, then Rejeb from 11 December"],
    ["2026-06-17", "Besar, then Sura 1960 from 17 June"],
    ["1936-03-24", "no date, then Sura 1867 from 24 March"],
    ["2052-08-26", "Besar, then no date from 26 August"],
    ["1819-09-15", "no date"],
  ])("names the Asapon months of %s", (iso, words) => {
    expect(line(iso, 0)).toBe(words);
  });

  it("names Aboge's own first days", () => {
    expect(line("2026-12-27", 1)).toBe(
      "Jumadilakhir, then Rejeb from 12 December",
    );
  });
});

describe("the status sentence", () => {
  it("says the chosen day in both counts", () => {
    expect(summaryOf(dayOf(lib, "2052-08-26"))).toBe(
      "2052-08-26, Monday Pahing. Asapon: no date. Aboge: 29 Besar 1986.",
    );
  });

  it("says refused text is not a date", () => {
    expect(summaryOf(dayOf(lib, "tomorrow"))).toBe("The text is not a date.");
  });
});
