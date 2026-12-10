/**
 * @vitest-environment jsdom
 */
import { screen } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "../../test-fixture";
import { callsFrame } from "./calls-frame";

describe("callsFrame", () => {
  it("shows the calls under a label, with a way to copy them", async () => {
    const page = renderHtml(callsFrame("a(1);\nb(2);", 2));
    expect(screen.getByText(/a\(1\);/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Copy calls" }),
    ).toBeInTheDocument();
    await expectNoAxeViolations(page.host);
  });
});
