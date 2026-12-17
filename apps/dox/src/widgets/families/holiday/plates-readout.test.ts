// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import { readReadouts } from "~/lib/plates-readout-reading";
import { expectNoAxeViolations } from "~/test/render-widget";
import { html } from "../../builders/html";
import { renderHtml } from "../../test-fixture";
import { platesReadout, type PlatesReadoutOptions } from "./plates-readout";

const options = (extra: Partial<PlatesReadoutOptions> = {}) => ({
  platesId: "t-plates",
  plates: html`<dl><dt>Easter</dt><dd>2024-03-31</dd></dl>`,
  sentenceId: "t-sentence",
  label: "Summary",
  ...extra,
});
const sites = [{ platesId: "t-plates", sentenceId: "t-sentence" }];

describe("platesReadout", () => {
  it("hides the plates from a reader and names the status that announces them", () => {
    renderHtml(platesReadout(options()));
    expect(screen.queryByRole("definition")).not.toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Summary" })).toHaveTextContent(
      "",
    );
  });

  it("reads the plates in a growing slot, the status next, with no gate and no lead by default", () => {
    const [reading] = readReadouts(platesReadout(options()), sites);
    expect(reading).toEqual({
      statusLabel: "Summary",
      statusId: "t-sentence",
      slotId: "t-plates",
      captions: ["Easter"],
      values: ["2024-03-31"],
      gate: null,
      grows: true,
      lead: false,
      statusNext: true,
    });
  });

  it("carries the gate on the growing region", () => {
    const [reading] = readReadouts(
      platesReadout(options({ gate: "hold" })),
      sites,
    );
    expect(reading?.gate).toBe("hold");
  });

  it("marks the lead readout, and changes nothing else", () => {
    const [plain] = readReadouts(platesReadout(options()), sites);
    const [lead] = readReadouts(platesReadout(options({ lead: true })), sites);
    expect(lead).toEqual({ ...plain, lead: true });
  });

  it("has no axe violations", async () => {
    const { host } = renderHtml(platesReadout(options()));
    await expectNoAxeViolations(host);
  });
});
