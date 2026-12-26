/**
 * Birthday by Sunrise holds still in a real browser. Changing the side of sunrise, the date,
 * dragging the birthday number, stepping the lanes and choosing what a missing day gives move no
 * panel, and no page scrolls sideways.
 */
import { expect } from "vitest";
import { describeBoxHolds, dragDays } from "./lib/box-holds";
import { expectNothingCut } from "./lib/holds-kit";

const SLUG = "birthday-by-sunrise";

describeBoxHolds({
  title: "Birthday by Sunrise holds still",
  path: `/tools/${SLUG}/`,
  slug: SLUG,
  gates: ["frame", "grid", "hold", "codeframe"],
  widths: [300, 360, 390, 1440],
  async visits(page, visit) {
    const root = page.locator(`[data-widget="${SLUG}"]`);
    const date = root.getByLabel("Birth date");
    const sunrise = root.getByLabel("Time of birth");
    const first = root.getByLabel("First birthday shown", { exact: true });
    const overflow = root.getByLabel("If the day does not exist");

    for (const side of ["before", "after"]) {
      await visit(`${side} sunrise`, () => sunrise.selectOption(side));
    }
    await dragDays(
      page,
      root.getByRole("slider", { name: "First birthday shown slider" }),
      [0, 0.5, 1],
      visit,
    );
    for (const value of ["", "soon", "272000"]) {
      await visit(`birthday ${value || "empty"}`, () => first.fill(value));
    }
    await first.fill("25");
    await date.fill("2000-03-20");
    for (const choice of ["constrain", "reject"]) {
      await visit(`leap day, ${choice}`, () => overflow.selectOption(choice));
      await visit("next calendar", () =>
        root.getByRole("button", { name: /^Next: / }).click(),
      );
    }
    await visit("empty date", () => date.fill(""));
    await visit("date again", () => date.fill("1980-07-16"));

    await expectNothingCut(page, expect);
  },
});
