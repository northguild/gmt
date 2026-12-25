/**
 * @vitest-environment jsdom
 *
 * Announced Month Start end to end, through roles and accessible names the way a reader meets the
 * page. The loader hands the widget the real library. `widgetFixture` owns the mount's abort
 * signal and tears it down after each test.
 */
import { screen, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { seedFromLocation } from "~/lib/widget-permalink";
import { installJsdomShims } from "~/test/jsdom-shims";
import { expectNoAxeViolations, widgetFixture } from "~/test/render-widget";

installJsdomShims();

const entry = WIDGET_REGISTRY["showAnnouncedMonthStart"] as AnyWidgetEntry;
const { mount } = widgetFixture(entry);

const preset = () => screen.getByRole("combobox", { name: "Preset" });
const announced = () =>
  screen.getByRole("textbox", { name: "Announced first day" });
const beforeSwitch = () =>
  screen.getByRole("switch", { name: "The month before was announced too" });
const beforeDate = () =>
  screen.getByRole("textbox", {
    name: "Announced first day of the month before",
  });
const summary = () => screen.getByRole("status", { name: "Summary" });
const strip = () =>
  within(screen.getByRole("group", { name: "Days round the computed start" }));
const day = (name: string) => strip().getByRole("radio", { name });
const says = (text: string | RegExp) =>
  vi.waitFor(() => expect(summary()).toHaveTextContent(text));

describe("announced month start", () => {
  it("opens on a date announced a day early", async () => {
    const view = await mount();
    await says(/^Computed 2022-05-03, announced 2022-05-02\./);
    expect(preset()).toHaveValue("one-day-early");
    expect(announced()).toHaveValue("2022-05-02");
    expect(day("2022-05-02 accepted")).toBeChecked();
    expect(beforeSwitch()).not.toBeChecked();
    await expectNoAxeViolations(view.root);
  });

  it("chooses a day on the strip with the arrows", async () => {
    const view = await mount();
    await says(/announced 2022-05-02/);
    day("2022-05-02 accepted").focus();
    await view.user.keyboard("{ArrowRight}");
    await says("announced 2022-05-03. Nothing moves");
    expect(announced()).toHaveValue("2022-05-03");
    expect(preset()).toHaveValue("as-computed");
    await view.user.keyboard("{ArrowRight}");
    await says("announced not accepted.");
    expect(announced()).toHaveValue("2022-05-04");
    expect(announced()).toHaveAccessibleDescription(
      /The month before would have 31 days\./,
    );
    expect(announced()).toBeValid();
  });

  it("follows a typed date on the strip", async () => {
    const view = await mount();
    await says(/announced 2022-05-02/);
    await view.user.clear(announced());
    await says("announced no date entered.");
    expect(
      strip().queryByRole("radio", { checked: true }),
    ).not.toBeInTheDocument();
    await view.user.type(announced(), "2022-05-03");
    await says("announced 2022-05-03.");
    expect(day("2022-05-03 computed")).toBeChecked();
    await view.user.clear(announced());
    await view.user.type(announced(), "2022-02-30");
    await says("announced NO SIGNAL.");
    expect(announced()).toBeInvalid();
  });

  it("takes the month before's date while its switch is on", async () => {
    const view = await mount({ preset: "two-months" });
    await says("announced 2022-05-31.");
    expect(beforeSwitch()).toBeChecked();
    expect(beforeDate()).toHaveValue("2022-05-02");
    await view.user.click(beforeSwitch());
    await says("announced not accepted.");
    expect(
      screen.queryByRole("textbox", { name: /of the month before/ }),
    ).not.toBeInTheDocument();
    await view.user.click(beforeSwitch());
    await says("announced 2022-05-31.");
    expect(beforeDate()).toHaveValue("2022-05-02");
  });

  it("says NO SIGNAL for a year the calendar lacks, then reads again", async () => {
    const view = await mount();
    await says(/announced 2022-05-02/);
    const year = screen.getByRole("textbox", { name: "Year (AH)" });
    await view.user.clear(year);
    await says("NO SIGNAL, the library reads no such year.");
    for (const month of screen.getAllByRole("table", { name: "Month" })) {
      expect(month).toHaveTextContent("Sequence");
    }
    await view.user.type(year, "1443");
    await says(/announced 2022-05-02/);
  });

  it.each([
    ["Altitude at least (degrees)", "", "Nothing entered"],
    ["Altitude at least (degrees)", "abc", "Not a number"],
    ["Time zone", "", "Nothing entered"],
    ["Time zone", "Mars/Base", "refused by the library"],
  ])("does not blame the month for %s = '%s'", async (name, text, error) => {
    const view = await mount();
    await says(/announced 2022-05-02/);
    const field = screen.getByRole("textbox", { name });
    await view.user.clear(field);
    if (text !== "") await view.user.type(field, text);
    await vi.waitFor(() => {
      expect(field).toBeInvalid();
      expect(field).toHaveAccessibleDescription(new RegExp(error));
    });
    await says(
      "Computed NO SIGNAL, announced NO SIGNAL. NO SIGNAL on a value of the rule, so nothing is compared.",
    );
    expect(
      screen.getAllByRole("group", { name: "Month, not read" }),
    ).toHaveLength(6);
  });

  it("says the month has no date for an altitude that gives none", async () => {
    const view = await mount();
    await says(/announced 2022-05-02/);
    const altitude = screen.getByRole("textbox", {
      name: "Altitude at least (degrees)",
    });
    await view.user.clear(altitude);
    await view.user.type(altitude, "91");
    await says("The computed month has no date, so nothing is compared.");
    expect(altitude).toHaveAccessibleDescription(/no date with this value/);
    expect(
      screen.getAllByRole("group", { name: "Month, not read" }),
    ).toHaveLength(6);
  });

  it("names the months past the calendar, and the tabs as the lanes with no year", async () => {
    const view = await mount();
    await says(/announced 2022-05-02/);
    const year = screen.getByRole("textbox", { name: "Year (AH)" });
    await view.user.clear(year);
    await view.user.type(year, "1631");
    await view.user.selectOptions(
      screen.getByRole("combobox", { name: "Month" }),
      "M12",
    );
    const past = "M01 1632";
    expect(
      screen.getByRole("group", { name: `${past}, after 1631` }),
    ).toBeInTheDocument();
    const list = screen.getByRole("tablist");
    await view.user.clear(year);
    await says("NO SIGNAL, the library reads no such year.");
    expect(screen.getAllByRole("tab", { name: "Month" })).toHaveLength(6);
    expect(screen.getByRole("tablist")).toBe(list);
    expect(year).toHaveFocus();
  });

  it("applies a preset", async () => {
    const view = await mount();
    await says(/announced 2022-05-02/);
    await view.user.selectOptions(preset(), "refused-two-days");
    await says("announced not accepted. The month before would have 28 days.");
    expect(announced()).toHaveValue("2022-05-01");
  });

  it("reopens what its link copies", async () => {
    const view = await mount();
    await says(/announced 2022-05-02/);
    await view.user.click(beforeSwitch());
    await view.user.clear(announced());
    await says("announced no date entered.");
    const heard = summary().textContent!;
    const link = view.permalink();
    view.destroy();
    await mount(
      seedFromLocation("announced-month-start", link.slice(link.indexOf("?"))),
    );
    await says(heard);
    expect(announced()).toHaveValue("");
    expect(beforeSwitch()).toBeChecked();
  });
});
