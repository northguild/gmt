/**
 * @vitest-environment jsdom
 */
import { screen } from "@testing-library/dom";
import { convertDateToZoroastrianCalendar } from "@northguild/gmt/calendrical/zoroastrian";
import { plateTexts } from "~/test/plate-texts";
import { expectNoAxeViolations } from "~/test/render-widget";
import { zoroastrianDateText } from "~/lib/zoroastrian-reader";
import { renderHtml } from "../../test-fixture";
import {
  isoPlates,
  WIDEST_ZOROASTRIAN_DATE,
  zoroastrianPlates,
} from "./variant-plates";

describe("the Zoroastrian plates", () => {
  it("name the three calendars in order", async () => {
    const { host } = renderHtml(
      zoroastrianPlates.frame(zoroastrianPlates.uniform("–", "muted")),
    );
    expect(screen.getAllByRole("term").map((t) => t.textContent)).toEqual([
      "Shahenshahi",
      "Kadmi",
      "Fasli",
    ]);
    await expectNoAxeViolations(host);
  });

  it("write an ISO date over its weekday", () => {
    renderHtml(isoPlates.frame(isoPlates.uniform("–", "muted", "A line.")));
    expect(plateTexts()[0]).toBe("Shahenshahi | – | –");
    expect(screen.getByText("A line.")).toBeInTheDocument();
  });

  it("reserve a date as long as the library's first one", () => {
    const first = convertDateToZoroastrianCalendar(
      "-271821-04-19",
      "shahenshahi",
    )!;
    expect(WIDEST_ZOROASTRIAN_DATE.length).toBeGreaterThanOrEqual(
      zoroastrianDateText(first).length,
    );
  });
});
