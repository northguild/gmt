/**
 * @vitest-environment jsdom
 *
 * Losar and Tsagaan Sar end to end, through roles and accessible names. The loader hands the
 * widget the real library; the scan's slicer never waits unless a test holds it. `widgetFixture`
 * owns the mount's abort signal and tears it down after each test.
 */
import { screen, within } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  setRange,
  widgetFixture,
} from "~/test/render-widget";

/** A test that steps the scan sets `gate`; each turn waits for the next release. */
const slicer = vi.hoisted(() => ({
  gate: null as null | (() => Promise<void>),
}));

vi.mock("./yield-to-main", () => ({
  createSlicer: () => ({ turn: async () => slicer.gate?.() }),
}));

installJsdomShims();

const entry = WIDGET_REGISTRY["showLosarAndTsagaanSar"] as AnyWidgetEntry;

const { mount } = widgetFixture(entry);

const preset = () => screen.getByRole("combobox", { name: "Preset" });
const summary = () => screen.getByRole("status", { name: "Summary" });
const counts = () => screen.getByRole("note", { name: "Counts" });
const firstYear = () =>
  screen.getByRole("textbox", { name: "First year of the 24 shown" });
const next = () =>
  screen.getByRole("button", { name: "Next year they differ" });
const previous = () =>
  screen.getByRole("button", { name: "Previous year they differ" });
const lane = (year: number) =>
  screen.getByRole("group", { name: String(year) });
const ready = () =>
  vi.waitFor(() => expect(counts()).toHaveTextContent("Of 24 years"));

afterEach(() => {
  slicer.gate = null;
});

describe("losar and tsagaan sar", () => {
  it("opens on 2026, both New Years on one day, in 24 rows", async () => {
    const view = await mount({});
    await ready();
    expect(summary()).toHaveTextContent(
      "In 2026 Losar and Tsagaan Sar fall on the same day, 2026-02-18.",
    );
    expect(lane(2015)).toBeInTheDocument();
    expect(lane(2038)).toBeInTheDocument();
    await expectNoAxeViolations(view.root);
  });

  it("marks each New Year and the days between on the year's row", async () => {
    await mount({ preset: "month-apart" });
    await ready();
    const row = within(lane(2022));
    expect(row.getByRole("img", { name: "Losar 2022-03-03" })).toBeVisible();
    expect(
      row.getByRole("img", { name: "Tsagaan Sar 2022-02-02" }),
    ).toBeVisible();
    expect(row.getByRole("img", { name: "2022: 29 days apart" })).toBeVisible();
    expect(
      within(lane(2025)).getByRole("img", { name: "Tsagaan Sar 2025-03-01" }),
    ).toBeVisible();
  });

  it("draws Losar as a disc and Tsagaan Sar as a square", async () => {
    await mount({ preset: "month-apart" });
    await ready();
    const row = within(lane(2022));
    const shapeOf = (name: RegExp) =>
      // oxlint-disable-next-line testing-library/no-node-access -- the outline is drawn from this hook; no role or text shows a shape
      row.getByRole("img", { name }).getAttribute("data-shape");
    expect(shapeOf(/^Losar /)).toBe("disc");
    expect(shapeOf(/^Tsagaan Sar /)).toBe("frame");
  });

  it("keeps 24 rows where the window starts before a calendar does", async () => {
    await mount({ from: "1740", year: "1747" });
    await ready();
    expect(
      within(lane(1740)).getByRole("img", {
        name: "Tsagaan Sar 1740: no date in this calendar",
      }),
    ).toBeVisible();
    expect(lane(1763)).toBeInTheDocument();
    expect(counts()).toHaveTextContent("7 with no date");
  });

  it("says it cannot read only typed text that is no year", async () => {
    await mount({});
    await ready();
    const user = userEvent.setup();
    await user.clear(firstYear());
    await user.type(firstYear(), "20x");
    expect(summary()).toHaveTextContent("The library cannot read this year.");
  });

  it("opens a row's year from the keyboard", async () => {
    await mount({ preset: "month-apart" });
    await ready();
    const user = userEvent.setup();
    screen.getByRole("tab", { name: "2022", selected: true }).focus();
    await user.keyboard("{ArrowRight}");
    expect(summary()).toHaveTextContent("In 2023");
  });

  it("jumps to the years that differ and says each once", async () => {
    await mount({ preset: "one-day-apart" });
    await ready();
    const user = userEvent.setup();
    const said = (year: number) =>
      screen
        .getAllByRole("status")
        .flatMap((region) => region.textContent?.match(/In \d{4}/g) ?? [])
        .filter((words) => words === `In ${year}`);
    await user.click(previous());
    await vi.waitFor(() =>
      expect(summary()).toHaveTextContent(
        "In 2022 Losar is 2022-03-03 and Tsagaan Sar 2022-02-02, 29 days apart.",
      ),
    );
    expect(said(2022)).toHaveLength(1);
    await user.click(next());
    await vi.waitFor(() => expect(summary()).toHaveTextContent("In 2025"));
    expect(said(2025)).toHaveLength(1);
  });

  it("moves the window with the slider and keeps the chosen year inside it", async () => {
    await mount({ preset: "month-apart" });
    await ready();
    setRange(screen.getByRole("slider", { name: "Year slider" }), 2030);
    await ready();
    expect(summary()).toHaveTextContent("In 2030");
    expect(lane(2053)).toBeInTheDocument();
  });

  it("paints nothing from a scan the window has moved past", async () => {
    const held: (() => void)[] = [];
    slicer.gate = () => new Promise<void>((release) => held.push(release));
    await mount({});
    const stale = held.length;
    expect(stale).toBeGreaterThan(0);
    await userEvent.clear(firstYear());
    await userEvent.type(firstYear(), "x");
    for (const release of held.splice(0)) release();
    await new Promise((flushed) => setTimeout(flushed, 0));
    expect(summary()).toHaveTextContent("The library cannot read this year.");
    expect(counts()).toHaveTextContent(/^$/);
    expect(held).toHaveLength(0);
  });

  it("opens a preset's year", async () => {
    await mount({});
    await ready();
    await userEvent.selectOptions(preset(), "leap-first");
    await ready();
    expect(summary()).toHaveTextContent("In 2006");
  });
});
