/**
 * @vitest-environment jsdom
 */
import { screen, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
  type LoadedWidget,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { markedPlateValues } from "~/test/plate-texts";
import {
  expectNoAxeViolations,
  renderWidget,
  setRange,
} from "~/test/render-widget";
import {
  createOneDayThreeMonthNamesMount,
  renderOneDayThreeMonthNamesTemplate,
  type OneDayArgs,
} from "./one-day-three-month-names-mount";

installJsdomShims();

const entry = WIDGET_REGISTRY["showOneDayThreeMonthNames"] as AnyWidgetEntry;
const fixed: LoadedWidget<OneDayArgs> = {
  renderTemplate: renderOneDayThreeMonthNamesTemplate,
  mount: createOneDayThreeMonthNamesMount(() => "2026-12-25"),
};

let live: Awaited<ReturnType<typeof renderWidget>> | null = null;
afterEach(() => {
  live?.destroy();
  live = null;
});

async function mount(args: OneDayArgs = {}) {
  live = await renderWidget(fixed as LoadedWidget<never>, { args });
  return live;
}

const date = () => screen.getByLabelText<HTMLInputElement>("Date");
const day = () =>
  screen.getByRole<HTMLInputElement>("slider", { name: "Day in the window" });
const preset = () => screen.getByRole("combobox", { name: /Preset/ });
const status = () => screen.getByRole("status");
const previous = () => screen.getByRole("button", { name: "Previous month" });
const next = () => screen.getByRole("button", { name: "Next month" });
const lane = (name: string) => screen.getByRole("group", { name });

describe("One Day, Three Readings", () => {
  it("opens on the reader's day with the preset Today", async () => {
    const w = await mount();
    expect(date()).toHaveValue("2026-12-25");
    expect(preset()).toHaveDisplayValue("Today");
    expect(status()).toHaveTextContent(
      "Shaka year, new moon: 1948 M09 Margashirsha, dark half, day 2",
    );
    await expectNoAxeViolations(w.root);
  });

  it("is the chat rail's widget, opened on a preset", async () => {
    live = await renderWidget(entry, { args: { preset: "dark-half-2026" } });
    expect(date()).toHaveValue("2026-07-01");
  });

  it("says what differs between the three readings", async () => {
    await mount({ date: "2026-07-01" });
    expect(
      screen.getByText(
        "Same day, same half. Two month names, three year numbers.",
      ),
    ).toBeInTheDocument();
    expect(status()).toHaveTextContent(
      "Vikram year, full moon: 2083 M04 Ashadha, dark half, day 1",
    );
  });

  it("marks only the year and month as differing", async () => {
    await mount({ date: "2026-07-01" });
    const marked = markedPlateValues();
    expect(marked).toHaveLength(3);
    expect(marked.join(" ")).not.toContain("half");
  });

  it("steps the date by a month and draws the new day", async () => {
    const { user } = await mount({ date: "2026-07-01" });
    await user.click(previous());
    expect(date()).toHaveValue("2026-06-01");
    expect(status()).toHaveTextContent("Adhika Jyaishtha");
    expect(status()).toHaveTextContent(
      "The almanac's leap 3rd month; code M02L.",
    );
    await user.click(next());
    expect(date()).toHaveValue("2026-07-01");
  });

  it("turns off the arrow that would leave the supported years", async () => {
    const { user } = await mount({ date: "1983-04-14" });
    expect(previous()).toHaveAttribute("aria-disabled", "true");
    expect(next()).toHaveAttribute("aria-disabled", "false");
    await user.clear(date());
    await user.type(date(), "2123-03-27");
    expect(next()).toHaveAttribute("aria-disabled", "true");
  });

  it("moves the day along a window that stays put", async () => {
    await mount({ date: "2026-07-01" });
    setRange(day(), 0);
    expect(date()).toHaveValue("2026-05-17");
    expect(day()).toHaveAttribute("aria-valuetext", "2026-05-17");
    setRange(day(), 90);
    expect(date()).toHaveValue("2026-08-15");
  });

  it("names the months, the halves and the chosen day in the lanes", async () => {
    await mount({ date: "2026-07-01" });
    expect(
      within(lane("Moon's half")).getByRole("img", {
        name: "The day shown, 2026-07-01",
      }),
    ).toBeInTheDocument();
    expect(
      within(lane("Shaka year, new moon")).getByRole("img", {
        name: /^1948 M02L, Adhika Jyaishtha/,
      }),
    ).toBeInTheDocument();
  });

  it("gives each way of counting a page of what the library returned", async () => {
    await mount({ date: "2026-07-01" });
    const table = screen.getByRole("table", {
      name: "What the library returned: Shaka year, new moon",
    });
    expect(
      within(table).getByRole("row", { name: /^Day of year 104/ }),
    ).toBeInTheDocument();
  });

  it("names the row for the same words in the other Vikram reckoning", async () => {
    await mount({ date: "2026-07-01" });
    const page = (reckoning: string) =>
      screen.getByRole("table", {
        name: `What the library returned: ${reckoning}`,
        hidden: true,
      });
    const row = (reckoning: string, name: RegExp) =>
      within(page(reckoning)).queryByRole("row", { name, hidden: true });
    expect(
      row("Vikram year from Kartika, new moon", /^Read as full moon/),
    ).toBeInTheDocument();
    expect(
      row("Vikram year, full moon", /^Read from Kartika/),
    ).toBeInTheDocument();
    expect(row("Shaka year, new moon", /^Read /)).not.toBeInTheDocument();
  });

  it("says a day outside the supported years has no date in this calendar", async () => {
    await mount({ date: "1983-04-13" });
    expect(
      screen.getAllByText("no date in this calendar").length,
    ).toBeGreaterThan(0);
    expect(screen.queryByText(/NO SIGNAL|cannot read/)).not.toBeInTheDocument();
  });

  it("reads NO SIGNAL for a refused date and marks no day", async () => {
    const { user } = await mount({ date: "2026-07-01" });
    await user.clear(date());
    expect(screen.getAllByText(/NO SIGNAL/).length).toBeGreaterThan(0);
    expect(status()).toHaveTextContent("The text is not a date.");
    expect(
      within(lane("Moon's half")).queryByRole("img", { name: /day shown/ }),
    ).not.toBeInTheDocument();
  });

  it("opens a refused date from a link as NO SIGNAL", async () => {
    await mount({ date: "2026-02-30" });
    expect(screen.getAllByText(/NO SIGNAL/).length).toBeGreaterThan(0);
  });
});
