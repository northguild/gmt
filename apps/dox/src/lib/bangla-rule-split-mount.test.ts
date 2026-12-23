/**
 * @vitest-environment jsdom
 */
import { screen, waitFor, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
  type LoadedWidget,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  argsOfLink,
  expectNoAxeViolations,
  renderWidget,
  setRange,
} from "~/test/render-widget";
import { addDate } from "@northguild/gmt/plain/calculate";
import {
  createBanglaRuleSplitMount,
  renderBanglaRuleSplitTemplate,
  type BanglaRuleSplitArgs,
} from "./bangla-rule-split-mount";

installJsdomShims();

const entry = WIDGET_REGISTRY["showBanglaRuleSplit"] as AnyWidgetEntry;
const fixed: LoadedWidget<BanglaRuleSplitArgs> = {
  renderTemplate: renderBanglaRuleSplitTemplate,
  mount: createBanglaRuleSplitMount(() => "2026-12-23"),
};

let live: Awaited<ReturnType<typeof renderWidget>> | null = null;
afterEach(() => {
  live?.destroy();
  live = null;
});

async function mount(args: BanglaRuleSplitArgs = {}) {
  live = await renderWidget(fixed as LoadedWidget<never>, { args });
  return live;
}

const date = () => screen.getByLabelText<HTMLInputElement>("ISO date");
const year = () =>
  screen.getByRole<HTMLInputElement>("textbox", { name: "ISO year" });
const day = () => screen.getByRole<HTMLInputElement>("slider", { name: "Day" });
const preset = () => screen.getByRole("combobox", { name: /Preset/ });
const status = () => screen.getByRole("status");

/** The day slider, the date field and the year all show `iso`. */
function expectDay(iso: string) {
  expect(date()).toHaveValue(iso);
  expect(year()).toHaveValue(iso.slice(0, 4));
  expect(day()).toHaveAttribute("aria-valuetext", iso);
}

describe("the Bangla Rule Split", () => {
  it("opens on the reader's day with the preset Custom", async () => {
    const w = await mount();
    expectDay("2026-12-23");
    expect(preset()).toHaveDisplayValue("Custom");
    expect(status()).toHaveTextContent("1994 rule: 1433 M09 9");
    await expectNoAxeViolations(w.root);
  });

  it("is the chat rail's widget, opened on a preset", async () => {
    live = await renderWidget(entry, { args: { preset: "three-answers" } });
    expectDay("2019-10-16");
  });

  it("keeps the date, the year and the day together after each is moved", async () => {
    const { user } = await mount();
    await user.selectOptions(preset(), "leap-falgun");
    expectDay("2024-03-14");

    setRange(day(), 0);
    expectDay("2024-01-01");
    expect(status()).toHaveTextContent("2024-01-01.");

    await user.clear(date());
    await user.type(date(), "2026-04-14");
    expectDay("2026-04-14");

    await user.clear(year());
    await user.type(year(), "2025");
    expectDay("2025-04-14");
    expect(
      screen.getByRole("table", {
        name: "Stands alone in 2025, 2019 rule",
        hidden: true,
      }),
    ).toBeInTheDocument();
  });

  it("moves years as the library adds them, and finds 29 February again", async () => {
    const { user } = await mount({ date: "2024-02-29" });
    await user.clear(year());
    await user.type(year(), "2025");
    expectDay(addDate("2024-02-29", { years: 1 }));
    await user.clear(year());
    await user.type(year(), "2028");
    expectDay("2028-02-29");
  });

  it("draws the year the year slider is dragged to", async () => {
    await mount({ date: "2026-12-23" });
    setRange(screen.getByRole("slider", { name: "ISO year slider" }), 2019);
    await waitFor(() => expectDay("2019-12-23"));
  });

  it("reads NO SIGNAL for a refused date, keeps the year and marks no day", async () => {
    const { user } = await mount({ date: "2026-03-15" });
    await user.clear(date());
    expect(screen.getAllByText(/NO SIGNAL/).length).toBeGreaterThan(0);
    expect(status()).toHaveTextContent("There is no ISO date to read");
    expect(year()).toHaveValue("2026");
    const lane = screen.getByRole("group", { name: "1988 rule" });
    expect(
      within(lane).queryByRole("img", { name: /day shown/ }),
    ).not.toBeInTheDocument();

    await user.clear(year());
    await user.type(year(), "2025");
    expectDay("2025-01-01");
  });

  it.each(["abcd", "999999", "-"])(
    "reads NO SIGNAL for the year %s, then the same day in the next year typed",
    async (typed) => {
      const { user } = await mount({ date: "2026-03-15" });
      await user.clear(year());
      await user.type(year(), typed);
      expect(year()).toHaveValue(typed);
      expect(date()).toHaveValue("");
      expect(screen.getAllByText(/NO SIGNAL/).length).toBeGreaterThan(0);
      expect(status()).toHaveTextContent("There is no ISO date to read");

      await user.clear(year());
      await user.type(year(), "2025");
      expectDay("2025-03-15");
    },
  );

  it("links to the printed date check with the Bangla date only when the rules agree", async () => {
    const { user } = await mount({ date: "2019-10-16" });
    const link = () =>
      screen.getByRole("link", { name: "Check a printed Bangla date" });
    const sent = () => argsOfLink(link().getAttribute("href")!);
    expect(sent()).toEqual({});
    await user.selectOptions(preset(), "leap-falgun");
    await user.clear(date());
    await user.type(date(), "2020-06-15");
    expect(sent()).toMatchObject({ date: "2020-06-15" });
  });

  it("links to this day in eight years with the Bangla date the rules agree on", async () => {
    await mount({ date: "2020-06-15" });
    const href = screen
      .getByRole("link", { name: "This day in eight years" })
      .getAttribute("href")!;
    expect(href).toContain("bangla-anniversary-dates");
    expect(argsOfLink(href)).toEqual({
      year: "1427",
      monthCode: "M03",
      day: "1",
    });
  });

  it("opens a refused date from a link as NO SIGNAL", async () => {
    await mount({ date: "2024-02-30" });
    expect(screen.getAllByText(/NO SIGNAL/).length).toBeGreaterThan(0);
    expect(date()).toHaveValue("");
  });
});
