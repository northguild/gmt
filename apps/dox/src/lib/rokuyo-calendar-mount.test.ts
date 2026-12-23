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
import { expectNoAxeViolations, renderWidget } from "~/test/render-widget";
import {
  createRokuyoCalendarMount,
  renderRokuyoCalendarTemplate,
  type RokuyoCalendarArgs,
} from "./rokuyo-calendar-mount";

installJsdomShims();

const entry = WIDGET_REGISTRY["showRokuyoCalendar"] as AnyWidgetEntry;
const fixed: LoadedWidget<RokuyoCalendarArgs> = {
  renderTemplate: renderRokuyoCalendarTemplate,
  mount: createRokuyoCalendarMount(() => "2026-12-23"),
};

let live: Awaited<ReturnType<typeof renderWidget>> | null = null;
afterEach(() => {
  live?.destroy();
  live = null;
});

async function mount(args: RokuyoCalendarArgs = {}) {
  live = await renderWidget(fixed as LoadedWidget<never>, { args });
  return live;
}

const cell = (name: RegExp) => screen.getByRole("gridcell", { name });
const grid = (name: string) => screen.getByRole("grid", { name });
const date = () => screen.getByLabelText<HTMLInputElement>("Date");
const calls = () => screen.getByRole("button", { name: "Copy calls" });

describe("the Rokuyō Calendar", () => {
  it("opens on the reader's month with the day picked", async () => {
    const w = await mount();
    expect(grid("December 2026")).toBeVisible();
    expect(cell(/23 December 2026, sensho/)).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(date()).toHaveValue("2026-12-23");
    await expectNoAxeViolations(w.root);
  });

  it("picks a day by press and by key, and crosses into another month", async () => {
    const { user } = await mount({ date: "2017-02-27" });
    await user.click(cell(/28 February 2017/));
    expect(date()).toHaveValue("2017-02-28");
    await user.keyboard("{ArrowLeft}");
    expect(date()).toHaveValue("2017-02-27");
    await user.keyboard("{ArrowDown}");
    expect(grid("March 2017")).toBeVisible();
    expect(date()).toHaveValue("2017-03-06");
  });

  it("steps a month with the arrows and takes a preset", async () => {
    const { user } = await mount({ date: "2017-02-27" });
    await user.click(screen.getByRole("button", { name: "Next month" }));
    expect(grid("March 2017")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Previous month" }));
    expect(grid("February 2017")).toBeVisible();

    await user.selectOptions(
      screen.getByRole("combobox", { name: /Preset/ }),
      "split-2033",
    );
    expect(grid("September 2033")).toBeVisible();
    expect(screen.getByText("The rokuyō differs.")).toBeInTheDocument();
  });

  it("reads NO SIGNAL for refused text and blanks the page and lanes", async () => {
    const w = await mount({ date: "2017-02-30" });
    expect(screen.getAllByText(/NO SIGNAL/).length).toBeGreaterThan(0);
    expect(grid("Month")).toBeVisible();
    expect(screen.getAllByRole("group", { name: /./ }).length).toBeGreaterThan(
      6,
    );
    expect(
      within(screen.getByRole("group", { name: "Lunar month" })).queryByRole(
        "img",
      ),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Split/ }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next month" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await expectNoAxeViolations(w.root);
  });

  it("round-trips the picked date through its permalink", async () => {
    live = await renderWidget(entry, { args: { date: "2017-03-28" } });
    const url = new URL(live.permalink(), "https://example.test");
    expect(JSON.parse(url.searchParams.get("wa")!)).toEqual({
      date: "2017-03-28",
    });
    live.destroy();
    live = await renderWidget(entry, {
      args: { preset: "cycle-break-2017" },
    });
    expect(date()).toHaveValue("2017-02-27");
    expect(live.permalink()).toContain("cycle-break-2017");
  });

  it("prints the picked day's calls", async () => {
    const { user } = await mount({ date: "2017-02-27" });
    await user.click(screen.getByRole("button", { name: /Every call behind/ }));
    expect(calls()).toBeVisible();
    expect(
      screen.getByText(
        /convertDateToRokuyo\("2017-02-27", "leap-month-11"\); \/\/ "senbu"/,
      ),
    ).toBeInTheDocument();
  });
});
