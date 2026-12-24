// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import { convertDateToBanglaCalendar } from "@northguild/gmt/calendrical/bangla";
import { banglaDateText, RULES } from "~/lib/bangla-reader";
import { plateTexts } from "~/test/plate-texts";
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "../../test-fixture";
import { banglaPlates, isoPlates } from "./rule-plates";

describe("rule plates", () => {
  it.each([
    ["banglaPlates", banglaPlates],
    ["isoPlates", isoPlates],
  ])("%s captions one plate per rule, in order", async (_name, plates) => {
    const { host } = renderHtml(plates.frame(plates.uniform("-", "muted")));
    expect(screen.getAllByRole("term").map((t) => t.textContent)).toEqual([
      "1988 rule",
      "1994 rule",
      "2019 rule",
    ]);
    expect(plateTexts()[0]).toBe("1988 rule | - | -");
    await expectNoAxeViolations(host);
  });

  /* The widest Bangla date reserved is typed: the library's own far ends are no longer. */
  it("reserves a date at least as long as the library's far ends", () => {
    const longest = Math.max(
      ...["-271821-04-20", "+275760-09-13"].flatMap((iso) =>
        RULES.map(
          (rule) =>
            banglaDateText(convertDateToBanglaCalendar(iso, rule)!).length,
        ),
      ),
    );
    expect(longest).toBeLessThanOrEqual("-272414 M12 31".length);
  });
});
