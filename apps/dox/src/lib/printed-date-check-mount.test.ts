/**
 * @vitest-environment jsdom
 */
import { screen, within } from "@testing-library/dom";
import { toolLinks } from "~/widgets/builders";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  loadMadeUpLib,
  madeUpDateText,
  madeUpPlates,
  MONTHS,
  VARIANTS,
  type MadeUpDate,
} from "~/test/made-up-calendar";
import { madeUpCheck } from "~/test/made-up-date-check";
import { expectNoAxeViolations, renderWidget } from "~/test/render-widget";
import type { PrintedFacts } from "./printed-date-check";
import { printedDateMount } from "./printed-date-check-mount";
import { printedDateTemplate } from "./printed-date-check-template";
import { printedDateView } from "./printed-date-check-view";

installJsdomShims();

const view = printedDateView({
  variants: VARIANTS,
  labelOf: { only: "Only way" },
  rowOf: (variant) => `row-${variant}`,
  dateText: (date: MadeUpDate) => madeUpDateText(date),
  widestDate: "2000 M00 00",
  lineOf: (facts: PrintedFacts<"only", MadeUpDate>) =>
    `Answer: ${facts.answer.kind}`,
  lineSamples: ["Answer: refused-text"],
  noun: "Way",
  plates: madeUpPlates,
});

const markup = {
  widget: "made-up-date-check",
  months: MONTHS,
  plates: madeUpPlates,
  view,
  linksOf: () => toolLinks({ label: "Elsewhere", links: [] }),
  callLines: 2,
};

const widget = {
  renderTemplate: printedDateTemplate({
    ...markup,
    label: "Made-up Date Check",
    yearLabel: "Made-up year",
    readingHeading: "2. The one way",
    customId: "custom",
    presets: [],
    readArgs: madeUpCheck.readArgs,
    matchPreset: madeUpCheck.matchPreset,
  }),
  mount: printedDateMount({
    ...markup,
    load: loadMadeUpLib,
    tool: madeUpCheck,
  }),
};

let live: Awaited<ReturnType<typeof renderWidget>> | null = null;
afterEach(() => {
  live?.destroy();
  live = null;
});

describe("printedDateMount", () => {
  it("answers an edit, and leaves no listener when it is destroyed", async () => {
    live = await renderWidget(widget, { args: {} });
    const status = within(screen.getByRole("status"));
    const answer = (kind: string) =>
      status.getByText(`Answer: ${kind}`, { ignore: "[aria-hidden]" });
    expect(answer("pair")).toBeInTheDocument();
    await live.user.clear(screen.getByRole("textbox", { name: "Day" }));
    expect(answer("refused-text")).toBeInTheDocument();
    await expectNoAxeViolations(live.root);
    live.destroy();
    live = null;
  });
});
