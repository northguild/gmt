// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "../../test-fixture";
import { quietNote } from "./quiet-note";

describe("quietNote", () => {
  it("shows the caller's sentence, with no axe violations", async () => {
    const { host } = renderHtml(quietNote("A date is not a ruling."));
    expect(screen.getByText("A date is not a ruling.")).toBeInTheDocument();
    await expectNoAxeViolations(host);
  });
});
