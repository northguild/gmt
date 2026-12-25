/**
 * @vitest-environment jsdom
 *
 * Ramadan Across Years end to end, through roles and accessible names the way a reader meets the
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
import { expectNoAxeViolations, widgetFixture } from "~/test/render-widget";

installJsdomShims();

const entry = WIDGET_REGISTRY["showRamadanAcrossYears"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

const preset = () => screen.getByRole("combobox", { name: "Preset" });
const firstYear = () =>
  screen.getByRole("textbox", { name: "First year (AH)" });
const latitude = () =>
  screen.getByRole("textbox", { name: "Latitude (degrees north)" });
const tab = (name: string) => screen.getByRole("tab", { name });
const summary = () => screen.getByRole("status", { name: "Summary" });
const says = (text: string | RegExp) =>
  vi.waitFor(() => expect(summary()).toHaveTextContent(text), {
    timeout: 15_000,
  });

describe("ramadan across years", () => {
  it("opens on the eight years from 1447", async () => {
    const view = await mount();
    await says("Year 1447: 2026-02-19 to 2026-03-20.");
    expect(preset()).toHaveValue("from-1447");
    expect(summary()).toHaveTextContent("In 2030 the month begins twice");
    expect(summary()).toHaveTextContent(
      "Days in the month 29 in 2 years, 30 in",
    );
    expect(tab("1447")).toHaveAttribute("aria-selected", "true");
    expect(tab("1454")).toBeInTheDocument();
    await expectNoAxeViolations(view.root);
  });

  it("opens another year's page from its tab", async () => {
    const view = await mount();
    await says("Year 1447:");
    await view.user.click(tab("1448"));
    await says("Year 1448: 2027-02-08");
    expect(
      screen.getAllByText("11 days earlier than the year before"),
    ).not.toHaveLength(0);
    expect(view.permalink()).toContain("1448");
  });

  it("reads another eight years from a typed first year", async () => {
    const view = await mount();
    await says("Year 1447:");
    await view.user.clear(firstYear());
    await view.user.type(firstYear(), "1443");
    await says("Year 1443: 2022-04-03");
    expect(tab("1450")).toBeInTheDocument();
    expect(preset()).toHaveValue("custom");
  });

  it("names the tabs as the lanes while the year is typed", async () => {
    const view = await mount();
    await says("Year 1447:");
    const list = screen.getByRole("tablist");
    await view.user.clear(firstYear());
    await says("NO SIGNAL, the library read no such years.");
    expect(screen.getAllByRole("tab", { name: "Year" })).toHaveLength(8);
    expect(screen.getByRole("tablist")).toBe(list);
    expect(firstYear()).toHaveFocus();
    await view.user.type(firstYear(), "1447");
    await says("Year 1447:");
    expect(tab("1454")).toBeInTheDocument();
    expect(firstYear()).toHaveFocus();
  });

  it("applies a preset", async () => {
    const view = await mount();
    await says("Year 1447:");
    await view.user.selectOptions(preset(), "last-years");
    await says("Year 1624:");
    expect(firstYear()).toHaveValue("1624");
  });

  it("says NO SIGNAL under a value the library does not take", async () => {
    const view = await mount();
    await says("Year 1447:");
    await view.user.clear(latitude());
    await view.user.type(latitude(), "200");
    await says("NO SIGNAL on a value of the rule, so no year is read.");
    expect(latitude()).toHaveAccessibleDescription(/NO SIGNAL/);
    expect(tab("1447")).toBeInTheDocument();
  });

  it("marks a cleared time zone, near the calendar's last year too", async () => {
    const view = await mount({ preset: "last-years" });
    await says("Year 1624:");
    await view.user.clear(firstYear());
    await view.user.type(firstYear(), "1631");
    await says("Year 1631:");
    const zone = screen.getByRole("textbox", { name: "Time zone" });
    await view.user.clear(zone);
    await says("NO SIGNAL on a value of the rule, so no year is read.");
    expect(zone).toBeInvalid();
    expect(zone).toHaveAccessibleDescription(/Nothing entered/);
    await view.user.type(zone, "Mars/Base");
    await vi.waitFor(() =>
      expect(zone).toHaveAccessibleDescription(/refused by the library/),
    );
    await says("NO SIGNAL on a value of the rule, so no year is read.");
  });

  it("reopens what its link copies", async () => {
    const view = await mount();
    await says("Year 1447:");
    await view.user.clear(firstYear());
    await view.user.type(firstYear(), "1443");
    await says("Year 1443:");
    await view.user.click(tab("1445"));
    await says("Year 1445: 2024-03-12");
    const link = view.permalink();
    view.destroy();
    await mount(
      seedFromLocation("ramadan-across-years", link.slice(link.indexOf("?"))),
    );
    await says("Year 1445: 2024-03-12");
    expect(firstYear()).toHaveValue("1443");
    expect(tab("1445")).toHaveAttribute("aria-selected", "true");
  });
});
