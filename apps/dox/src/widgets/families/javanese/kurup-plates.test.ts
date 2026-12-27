/**
 * @vitest-environment jsdom
 */
import { screen } from "@testing-library/dom";
import { plateTexts } from "~/test/plate-texts";
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "../../test-fixture";
import { javanesePlates } from "./kurup-plates";

const plates = javanesePlates({
  top: ["1 Sura 1960"],
  bottom: ["Wednesday Kliwon"],
  lines: ["A line."],
});

const NONE = "no date";

describe("the Javanese plates", () => {
  it("name Asapon before Aboge", async () => {
    const { host } = renderHtml(plates.frame(plates.uniform("–", "muted")));
    expect(screen.getAllByRole("term").map((t) => t.textContent)).toEqual([
      "Asapon",
      "Aboge",
    ]);
    await expectNoAxeViolations(host);
  });

  it("say once that a count has no date, beside one that has it", () => {
    renderHtml(
      plates.frame(
        plates.answered(
          [null, { top: "1 Sura 1987", bottom: "Friday Wage" }],
          "A line.",
        ),
      ),
    );
    expect(plateTexts()).toEqual([
      `Asapon | ${NONE} | `,
      "Aboge | 1 Sura 1987 | Friday Wage",
    ]);
    expect(screen.getByText("A line.")).toBeInTheDocument();
  });
});
