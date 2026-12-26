/**
 * @vitest-environment jsdom
 */
import { screen } from "@testing-library/dom";
import { html, toolLinks } from "~/widgets/builders";
import { installJsdomShims } from "~/test/jsdom-shims";
import { madeUpAnniversary } from "~/test/made-up-anniversary";
import {
  loadMadeUpLib,
  madeUpDateText,
  madeUpPlates,
  MONTHS,
  type MadeUpDate,
} from "~/test/made-up-calendar";
import {
  expectNoAxeViolations,
  renderWidget,
  setRange,
} from "~/test/render-widget";
import { anniversaryMount } from "./anniversary-dates-mount";
import {
  anniversaryTemplate,
  yearBoundsAround,
} from "./anniversary-dates-template";
import { anniversaryView } from "./anniversary-dates-view";

installJsdomShims();

const view = anniversaryView({
  plates: madeUpPlates,
  dateText: (date: MadeUpDate) => madeUpDateText(date),
  isoLine: () => "",
  landingLine: "Where it lands.",
});

const markup = {
  widget: "made-up-anniversary",
  months: MONTHS,
  plates: madeUpPlates,
  datePlates: madeUpPlates,
  yearBounds: yearBoundsAround(2001),
  callLines: 3,
};

const linksOf = () => toolLinks({ label: "Elsewhere", links: [] });

const widget = {
  renderTemplate: anniversaryTemplate({
    ...markup,
    label: "Made-up Anniversaries",
    yearLabel: "First made-up year",
    customId: "custom",
    presets: [],
    readArgs: madeUpAnniversary.readArgs,
    matchPreset: madeUpAnniversary.matchPreset,
    view,
    note: "A made-up note.",
    chart: { html: () => html``, key: html`` },
    linksOf,
  }),
  mount: anniversaryMount({
    ...markup,
    load: loadMadeUpLib,
    tool: madeUpAnniversary,
    view,
    summaryOf: (state) => `Year ${state.year}`,
    linksOf,
    chart: { paint: () => {} },
  }),
};

let live: Awaited<ReturnType<typeof renderWidget>> | null = null;
afterEach(() => {
  live?.destroy();
  live = null;
  vi.restoreAllMocks();
});

describe("anniversaryMount", () => {
  it("cancels a slider's pending draw when it is destroyed", async () => {
    live = await renderWidget(widget, { args: {} });
    await expectNoAxeViolations(live.root);
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((frame) =>
      frames.push(frame),
    );
    const status = screen.getByRole("status");
    setRange(
      screen.getByRole("slider", { name: "First made-up year slider" }),
      2005,
    );
    expect(status).toHaveTextContent("Year 2001");
    live.destroy();
    live = null;
    for (const frame of frames) frame(0);
    expect(status).toHaveTextContent("Year 2001");
  });
});
