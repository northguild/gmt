// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "../../test-fixture";
import { toolFooter } from "./tool-footer";

const footer = (links: { text: string; href: string }[], heading?: string) =>
  renderHtml(
    toolFooter({
      id: (name) => `t-${name}`,
      slotClass: "slot",
      maxCallLines: 2,
      callsLabel: "Every call",
      ...(heading === undefined ? {} : { callsHeading: heading }),
      notes: ["A note."],
      links,
    }),
  );

describe("toolFooter", () => {
  it("numbers the calls after the tool's sections", () => {
    footer([], "4. The calls");
    expect(
      screen.getByRole("heading", { name: "4. The calls" }),
    ).toBeInTheDocument();
  });

  it("names a group of links only when there is a link", () => {
    footer([]);
    expect(
      screen.queryByRole("group", { name: "Open another tool" }),
    ).not.toBeInTheDocument();
    footer([{ text: "Converter", href: "/tools/calendrical-converter/" }]);
    expect(
      screen.getByRole("group", { name: "Open another tool" }),
    ).toBeInTheDocument();
  });

  it("has no axe violations", async () => {
    const fx = footer([]);
    await expectNoAxeViolations(fx.host);
  });
});
