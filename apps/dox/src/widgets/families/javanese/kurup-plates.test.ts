// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { signalPlates } from "~/widgets/families/holiday/signal-plates";
import { renderHtml } from "../../test-fixture";
import { countPlate } from "./kurup-plates";

const plate = { value: "1 Sura 1960", samples: ["30 Jumadilakhir 1960"] };

describe("a Javanese count's plate", () => {
  it.each([
    ["asapon", "Asapon", 1, "solid"],
    ["aboge", "Aboge", 2, "hatch"],
  ] as const)(
    "gives %s its name, series and pattern beside the tool's value",
    (count, caption, series, pattern) => {
      expect(countPlate(count, plate)).toEqual({
        ...plate,
        caption,
        series,
        pattern,
      });
    },
  );

  it("draws both counts as terms with their values", async () => {
    const { host } = renderHtml(
      signalPlates([countPlate("asapon", plate), countPlate("aboge", plate)]),
    );
    expect(screen.getAllByRole("term").map((t) => t.textContent)).toEqual([
      "Asapon",
      "Aboge",
    ]);
    await expectNoAxeViolations(host);
  });
});
