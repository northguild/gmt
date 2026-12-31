/**
 * @vitest-environment jsdom
 *
 * What India and Nepal, Day by Day shows, read as a reader reads it: the plates and their marked
 * edge, the line between the two, the year line, the sentence and the drawing's label.
 */
import { screen } from "@testing-library/dom";
import { html, setHtml } from "~/widgets/builders";
import { markedPlateValues, plateTexts } from "~/test/plate-texts";
import { dayOf, monthOf } from "./india-and-nepal-day-by-day";
import {
  loadIndiaNepalLib,
  type IndiaNepalLib,
} from "./india-and-nepal-day-by-day-lib";
import {
  drawingOf,
  indiaNepalPlates,
  monthLine,
  platesOf,
  summaryOf,
  yearLine,
} from "./india-and-nepal-day-by-day-view";

let lib: IndiaNepalLib;
beforeAll(async () => {
  lib = await loadIndiaNepalLib();
});
afterEach(() => {
  document.body.textContent = "";
});

const plates = (iso: string) =>
  setHtml(document.body, indiaNepalPlates.frame(platesOf(dayOf(lib, iso))));

describe("the two plates", () => {
  it("write both readings and mark them where they differ", () => {
    plates("2025-12-20");
    expect(plateTexts()).toEqual([
      "India | 1947 M09 Margashirsha | dark 15, second",
      "Nepal | 1146 M03 Pohela | bright 1, first",
    ]);
    expect(markedPlateValues()).toEqual(["dark 15, second", "bright 1, first"]);
    expect(screen.getByText("Different lunar days")).toBeVisible();
  });

  it("marks nothing where they print one lunar day", () => {
    plates("2026-12-24");
    expect(markedPlateValues()).toEqual([]);
    expect(screen.getByText("Same lunar day")).toBeVisible();
  });

  it("calls a predicted Nepal day a prediction", () => {
    plates("2027-04-14");
    expect(plateTexts()[1]).toMatch(/, prediction$/);
    expect(plateTexts()[0]).not.toMatch(/prediction/);
  });

  it("says there is no date outside the range, with both ends", () => {
    plates("2029-01-01");
    expect(plateTexts()[1]).toMatch(/no date in this calendar/i);
    expect(
      screen.getByText(
        "This calendar has dates from 2025-04-14 to 2028-10-18.",
      ),
    ).toBeVisible();
  });
});

describe("the year line", () => {
  it("counts the day of a year that has a length", () => {
    expect(yearLine(dayOf(lib, "2026-12-24"))).toMatch(
      /^Nepal Sambat 1147: day \d+ of 354$/,
    );
  });

  it("says the library gives none, with no figure in its place", () => {
    for (const iso of ["2027-10-30", "2028-10-18"]) {
      const line = yearLine(dayOf(lib, iso));
      expect(line).toMatch(
        /^Nepal Sambat 1148: day \d+\. The library gives no length for this year\.$/,
      );
      expect(line).not.toMatch(/ of 0?\b|[–—]|null/);
      expect(summaryOf(dayOf(lib, iso))).toContain(line);
    }
  });
});

describe("the drawing of a month", () => {
  it("says how many days differ and what each side skips and repeats", () => {
    const month = monthOf(lib, "2025-12-20")!;
    expect(monthLine(month)).toBe("1146 M03 Pohela: 4 of 30 days differ.");
    setHtml(document.body, html`${drawingOf(month, "2025-12-20")}`);
    const drawing = screen.getByRole("img", { name: /days differ/ });
    expect(drawing).toHaveAccessibleName(
      /India skips bright 11, dark 5 and repeats dark 6\./,
    );
    expect(drawing).toHaveAccessibleName(
      /Nepal skips bright 9 and repeats bright 1\./,
    );
  });
});
