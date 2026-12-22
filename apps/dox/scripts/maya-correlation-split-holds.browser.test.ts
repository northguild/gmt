import { describeBoxHolds } from "./lib/box-holds";
import { combobox, optionsOf } from "./lib/holds-kit";

/**
 * The Correlation Split keeps its boxes still through every preset, each start kind, a correlation
 * cleared and typed back one digit at a time, and a Long Count typed through a refused prefix.
 */
describeBoxHolds({
  title: "Maya Correlation Split holds",
  path: "/tools/maya-correlation-split/",
  slug: "maya-correlation-split",
  gates: ["frame", "column", "shift", "codeframe", "hold"],
  async visits(page, visit) {
    const value = page.getByRole("textbox", {
      name: /^(ISO date|Long Count)$/,
    });
    const b = page.getByLabel("Correlation B");
    for (const id of await optionsOf(page, "Preset")) {
      if (id === "custom") continue;
      await visit(`preset ${id}`, () =>
        combobox(page, "Preset").selectOption(id),
      );
    }
    for (const kind of ["long-count", "date"]) {
      await visit(`start from ${kind}`, () =>
        combobox(page, "Start from").selectOption(kind),
      );
    }
    await combobox(page, "Preset").selectOption("end-of-13th-baktun");
    await visit("correlation B cleared", () => b.fill(""));
    for (const typed of ["5", "58", "584", "5842", "58428", "584285"]) {
      await visit(`correlation B ${typed}`, () => b.fill(typed));
    }
    await visit("correlation B not a number", () => b.fill("abc"));
    await combobox(page, "Start from").selectOption("long-count");
    for (const typed of [
      "",
      "1",
      "13.",
      "13.0.0",
      "13.0.0.0.0",
      "99.99.99.99.99",
    ]) {
      await visit(`Long Count ${typed || "cleared"}`, () => value.fill(typed));
    }
  },
});
