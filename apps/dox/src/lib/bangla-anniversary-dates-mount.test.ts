/**
 * @vitest-environment jsdom
 */
import { screen, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { ANNIVERSARY_PRESETS } from "~/data/bangla-anniversary-dates-presets";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  expectPresetKept,
  renderWidget,
  setRange,
} from "~/test/render-widget";
import type { BanglaAnniversaryDatesArgs } from "./bangla-anniversary-dates";

installJsdomShims();

const entry = WIDGET_REGISTRY["showBanglaAnniversaryDates"] as AnyWidgetEntry;

let live: Awaited<ReturnType<typeof renderWidget>> | null = null;
afterEach(() => {
  live?.destroy();
  live = null;
});

async function mount(args: BanglaAnniversaryDatesArgs = {}) {
  live = await renderWidget(entry, { args });
  return live;
}

const year = () =>
  screen.getByRole<HTMLInputElement>("textbox", { name: "First Bangla year" });
const slider = () =>
  screen.getByRole<HTMLInputElement>("slider", {
    name: "First Bangla year slider",
  });
const day = () =>
  screen.getByRole<HTMLInputElement>("textbox", { name: "Day" });
const select = (name: string | RegExp) =>
  screen.getByRole("combobox", { name });
const preset = () => select(/Preset/);
const said = () => screen.getByRole("status");
const sent = () =>
  JSON.parse(
    new URL(live!.permalink(), "https://example.test").searchParams.get("wa")!,
  );

describe("Bangla Anniversary Dates", () => {
  it("opens on the 2019 rule's leap day, one year later", async () => {
    const w = await mount();
    expect(year()).toHaveValue("1430");
    expect(day()).toHaveValue("30");
    expect(select("Years later")).toHaveValue("1");
    expect(said()).toHaveTextContent("2019 rule 2025-03-14");
    expect(screen.getByText("P11M29D")).toBeInTheDocument();
    await expectNoAxeViolations(w.root);
  });

  it.each(ANNIVERSARY_PRESETS.map((p) => [p.id, p] as const))(
    "sets and keeps preset %s",
    async (id, p) => {
      const { user } = await mount();
      await expectPresetKept(user, preset(), id, [
        [year(), p.year],
        [day(), p.day],
        [select("Years later"), String(p.later)],
      ]);
      expect(sent()).toEqual({
        year: p.year,
        monthCode: p.monthCode,
        day: p.day,
        later: String(p.later),
        overflow: p.overflow,
      });
    },
  );

  it("answers the two later selects", async () => {
    const { user } = await mount();
    await user.selectOptions(select("If the day does not exist"), "reject");
    expect(said()).toHaveTextContent("2019 rule no date.");
    expect(preset()).toHaveValue("no-clamp");
    await user.selectOptions(select("Years later"), "4");
    expect(said()).toHaveTextContent("4 years later:");
    expect(preset()).toHaveDisplayValue("Custom");
  });

  it("moves the slider's ends to a typed year and keeps the value", async () => {
    const { user } = await mount();
    await user.clear(year());
    await user.type(year(), "1600");
    expect(year()).toHaveValue("1600");
    expect(slider()).toHaveValue("1600");
    expect(slider()).toHaveAttribute("min", "1550");
    expect(slider()).toHaveAttribute("max", "1650");
  });

  it("follows the slider", async () => {
    await mount();
    setRange(slider(), 1433);
    await vi.waitFor(() => expect(said()).toHaveTextContent(/^1433 M11 30:/));
    expect(year()).toHaveValue("1433");
  });

  it("says no signal for a year that is no whole number", async () => {
    const { user } = await mount();
    await user.clear(year());
    await user.type(year(), "14x");
    expect(said()).toHaveTextContent("No signal.");
    expect(screen.getAllByText(/NO SIGNAL/).length).toBeGreaterThan(0);
  });

  it("prints every call behind the answer", async () => {
    const { user, root } = await mount();
    await user.click(screen.getByRole("button", { name: /Every call behind/ }));
    for (const name of [
      "buildDateFromBanglaCalendarYear(",
      "addDateInBanglaCalendar(",
      "diffDateAsDurationInBanglaCalendar(",
    ]) {
      expect(root).toHaveTextContent(name);
    }
  });

  it("links on to the Printed Check with the same Bangla date", async () => {
    await mount();
    const href = within(document.body)
      .getByRole("link", { name: "Check a printed date" })
      .getAttribute("href")!;
    expect(
      JSON.parse(new URL(href, "https://example.test").searchParams.get("wa")!),
    ).toEqual({ year: "1430", monthCode: "M11", day: "30" });
  });
});
