/**
 * @vitest-environment jsdom
 *
 * Crescent Month Starts end to end, through roles and accessible names the way a reader meets the
 * page. The loader hands the widget the real library. `widgetFixture` owns the mount's abort
 * signal and tears it down after each test.
 */
import { screen } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { seedFromLocation } from "~/lib/widget-permalink";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  setRange,
  widgetFixture,
} from "~/test/render-widget";

installJsdomShims();

const entry = WIDGET_REGISTRY["showCrescentMonthStarts"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

const preset = () => screen.getByRole("combobox", { name: "Preset" });
const yearBox = () => screen.getByRole("textbox", { name: "Year (AH)" });
const summary = () => screen.getByRole("status", { name: "Summary" });
const example = (letter: string) =>
  screen.getByRole("checkbox", { name: new RegExp(`^${letter}\\. `) });
const ownSwitch = () =>
  screen.getByRole("switch", { name: "Add your own values" });
const page = (month: string) =>
  screen.getByRole("table", { name: new RegExp(`^${month}\\b`) });

const says = (text: string | RegExp) =>
  vi.waitFor(() => expect(summary()).toHaveTextContent(text));

const OPENING =
  "Year 1447: 5 of 12 months agree; largest gap 1 day. M09 Ramadan starts on 2026-02-18, also 2026-02-19.";

describe("crescent month starts", () => {
  it("opens on M09 of 1447 with its two dates", async () => {
    const view = await mount();
    await says(OPENING);
    expect(preset()).toHaveValue("same-numbers-two-days");
    expect(yearBox()).toHaveValue("1447");
    expect(screen.getByRole("tab", { selected: true })).toHaveTextContent(
      "M09 Ramadan",
    );
    expect(page("M09 Ramadan")).toHaveTextContent("2026-02-18");
    expect(page("M09 Ramadan")).toHaveTextContent("2026-02-19");
    expect(ownSwitch()).not.toBeChecked();
    await expectNoAxeViolations(view.root);
  });

  it("applies a preset to the sources and the year", async () => {
    const view = await mount();
    await says(OPENING);
    await view.user.selectOptions(preset(), "against-tabular");
    await says(/Year 1447: \d+ of 12 months agree/);
    expect(example("A")).toBeChecked();
    expect(example("B")).not.toBeChecked();
    expect(
      screen.getByRole("switch", { name: "T. Islamic (civil)" }),
    ).toBeChecked();
    expect(page("M09 Ramadan")).toHaveTextContent("Islamic (civil)");
    expect(page("M09 Ramadan")).not.toHaveTextContent("Umm al-Qura");
  });

  it("reads a typed year and a dragged one", async () => {
    const view = await mount();
    await says(OPENING);
    await view.user.clear(yearBox());
    await says("The library cannot read this year.");
    await view.user.type(yearBox(), "1601");
    await says("Year 1601:");
    expect(page("M09 Ramadan")).toHaveTextContent("no table after 1600");
    expect(preset()).toHaveValue("custom");
    setRange(screen.getByRole("slider", { name: "Year slider" }), 1500);
    await says("Year 1500:");
    expect(yearBox()).toHaveValue("1500");
  });

  it("speaks of the table's end only for a year the tool reads", async () => {
    const view = await mount();
    await says(OPENING);
    const ends = () =>
      screen.queryByText("U: no table after 1600.", {
        ignore: "[aria-hidden]",
      });
    await view.user.clear(yearBox());
    await view.user.type(yearBox(), "1601");
    await says("Year 1601:");
    expect(ends()).toBeInTheDocument();
    await view.user.clear(yearBox());
    await view.user.type(yearBox(), "2000");
    await says("The library cannot read this year.");
    expect(ends()).not.toBeInTheDocument();
  });

  it("drops a source that is switched off and takes it back", async () => {
    const view = await mount();
    await says(OPENING);
    await view.user.click(example("C"));
    await view.user.click(
      screen.getByRole("switch", { name: "U. Islamic (Umm al-Qura)" }),
    );
    await says("M09 Ramadan starts on 2026-02-19.");
    await view.user.click(example("C"));
    await says("2026-02-18, also 2026-02-19.");
  });

  it("claims agreement in a month's row only when every source has the date", async () => {
    const view = await mount();
    await says(OPENING);
    expect(view.root).toHaveTextContent(", all agree");
    await view.user.click(ownSwitch());
    const altitude = screen.getByRole("textbox", { name: /altitude/i });
    await view.user.clear(altitude);
    await view.user.type(altitude, "91");
    await vi.waitFor(() =>
      expect(view.root).toHaveTextContent("M02, no date from E"),
    );
    expect(view.root).not.toHaveTextContent(", all agree");
  });

  it("says a month's row has one source when only one is on", async () => {
    const view = await mount();
    await says(OPENING);
    await view.user.click(example("A"));
    await view.user.click(example("B"));
    await view.user.click(example("C"));
    await vi.waitFor(() =>
      expect(view.root).toHaveTextContent("M09 Ramadan, one source"),
    );
    expect(view.root).not.toHaveTextContent(", all agree");
  });

  it("opens the reader's own values as a copy and reads what is typed", async () => {
    const view = await mount();
    await says(OPENING);
    await view.user.click(ownSwitch());
    await vi.waitFor(() =>
      expect(page("M09 Ramadan")).toHaveTextContent(
        "Yours, starting from: 3° and 6.4°, Kuala Lumpur",
      ),
    );
    const altitude = screen.getByRole("textbox", { name: /altitude/i });
    await view.user.clear(altitude);
    await view.user.type(altitude, "91");
    await vi.waitFor(() =>
      expect(page("M09 Ramadan")).toHaveTextContent("no date"),
    );
    expect(page("M09 Ramadan")).toHaveTextContent("2026-02-19");
    expect(altitude).toHaveAccessibleDescription(/no date with this value/i);
  });

  it("marks a cleared time zone, and reads no date from it alone", async () => {
    const view = await mount();
    await says(OPENING);
    await view.user.click(ownSwitch());
    const zone = await screen.findByRole("textbox", { name: "Time zone" });
    await view.user.clear(zone);
    await vi.waitFor(() => expect(zone).toBeInvalid());
    expect(zone).toHaveAccessibleDescription(/Nothing entered/);
    for (const source of [
      ...screen.getAllByRole("checkbox", { checked: true }),
      ...screen.getAllByRole("switch", { checked: true }),
    ]) {
      if (source !== ownSwitch()) await view.user.click(source);
    }
    await says("M09 Ramadan starts on NO SIGNAL.");
  });

  it("reaches every month page through the pager's buttons and dots", async () => {
    const view = await mount({ month: "M01" });
    await says(OPENING);
    const shown = () => screen.getByRole("tab", { selected: true });
    for (let month = 2; month <= 12; month++) {
      await view.user.click(screen.getByRole("button", { name: /^Next/ }));
      expect(shown()).toHaveTextContent(`M${String(month).padStart(2, "0")}`);
    }
    await view.user.click(screen.getByRole("tab", { name: "M03" }));
    expect(shown()).toHaveTextContent("M03");
  });

  it("reopens what its link copies", async () => {
    const view = await mount();
    await says(OPENING);
    await view.user.click(example("D"));
    await view.user.click(ownSwitch());
    await view.user.clear(yearBox());
    await view.user.type(yearBox(), "1500");
    await says("Year 1500:");
    const heard = summary().textContent!;
    const link = view.permalink();
    view.destroy();
    await mount(
      seedFromLocation("crescent-month-starts", link.slice(link.indexOf("?"))),
    );
    await says(heard);
    expect(yearBox()).toHaveValue("1500");
    expect(ownSwitch()).toBeChecked();
    expect(example("D")).toBeChecked();
  });

  it("writes nothing after it is torn down during a reading", async () => {
    const view = await mount();
    await says(OPENING);
    await view.user.selectOptions(preset(), "against-tabular");
    const status = summary();
    view.destroy();
    const heard = status.textContent!;
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(status).toHaveTextContent(heard);
  });
});
