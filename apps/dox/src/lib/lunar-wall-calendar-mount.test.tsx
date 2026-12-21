/**
 * @vitest-environment jsdom
 *
 * Lunar Wall Calendar end to end, through roles and accessible names the way a reader meets the
 * page. The mount is given a fixed "today", so no test reads the clock.
 */
import { screen, waitFor, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
  type LoadedWidget,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  renderWidget,
  type RenderedWidget,
} from "~/test/render-widget";
import { WALL_PRESETS } from "~/data/lunar-wall-calendar-presets";
import {
  createLunarWallCalendarMount,
  renderLunarWallCalendarTemplate,
  type LunarWallCalendarArgs,
} from "./lunar-wall-calendar-mount";
import { WIDEST_DATE } from "./widest-date";

installJsdomShims();

const TODAY = "2026-02-17";
const fixed = {
  renderTemplate: renderLunarWallCalendarTemplate,
  mount: createLunarWallCalendarMount(() => TODAY),
} as unknown as LoadedWidget<never>;
const entry = WIDGET_REGISTRY["showLunarWallCalendar"] as AnyWidgetEntry;

let rendered: RenderedWidget | null = null;
afterEach(() => {
  rendered?.destroy();
  rendered = null;
});

async function mount(
  args: LunarWallCalendarArgs = {},
): Promise<RenderedWidget> {
  rendered = await renderWidget(fixed, { args });
  await waitFor(() => expect(status()).not.toBeEmptyDOMElement());
  return rendered;
}

const preset = () => screen.getByRole("combobox", { name: "Preset" });
const dateField = () => screen.getByLabelText("Date") as HTMLInputElement;
const compare = () => screen.getByRole("switch", { name: /^Also show the/ });
const previous = () => screen.getByRole("button", { name: "Previous month" });
const next = () => screen.getByRole("button", { name: "Next month" });
const grid = () => screen.getByRole("grid");
const status = () => screen.getByRole("status", { name: "Summary" });
const day = (text: string) =>
  screen.getByRole("gridcell", { name: new RegExp(`^${text}[:]`) });
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
/** The long form a day's accessible name opens with, from an ISO date. */
const longDate = (iso: string): RegExp => {
  const [, y, m, d] = /^\+?(\d+)-(\d\d)-(\d\d)$/.exec(iso)!;
  return new RegExp(`^${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`);
};
const selectedCell = () =>
  within(grid()).getByRole("gridcell", { selected: true });

async function typeDate(r: RenderedWidget, date: string): Promise<void> {
  await r.user.clear(dateField());
  await r.user.paste(date);
}

describe("the month", () => {
  it("opens on the reader's own month with the day selected", async () => {
    const r = await mount();
    expect(dateField()).toHaveValue(TODAY);
    expect(preset()).toHaveValue("this-month");
    expect(selectedCell()).toHaveAccessibleName(/^17 February 2026/);
    expect(
      within(grid()).getAllByRole("gridcell", { name: /\S/ }),
    ).toHaveLength(28);
    await expectNoAxeViolations(r.root);
  });

  it("reads each preset into the field and the grid", async () => {
    const r = await mount();
    for (const p of WALL_PRESETS.filter((x) => x.date !== null)) {
      await r.user.selectOptions(preset(), p.id);
      expect(dateField()).toHaveValue(p.date);
      expect(selectedCell()).toHaveAccessibleName(longDate(p.date!));
    }
    await expectNoAxeViolations(r.root);
  });

  it("opens on a date it is given", async () => {
    await mount({ date: "2030-02-02" });
    expect(dateField()).toHaveValue("2030-02-02");
    expect(selectedCell()).toHaveAccessibleName(
      /^2 February 2030: Vietnamese M01 day 1/,
    );
  });

  it("shows the Chinese reading and the difference only when the switch is on", async () => {
    const r = await mount({ date: "2030-02-02" });
    expect(selectedCell()).not.toHaveAccessibleName(/Chinese/);
    await r.user.click(compare());
    expect(selectedCell()).toHaveAccessibleName(longDate("2030-02-02"));
    expect(selectedCell()).toHaveAccessibleName(
      /Chinese M12 day 30; the calendars differ/,
    );
    expect(status()).toHaveTextContent("The two calendars differ on");
    await expectNoAxeViolations(r.root);
  });

  it("moves the selection when a date is typed", async () => {
    const r = await mount({ date: "2007-02-17" });
    await typeDate(r, "2007-02-20");
    expect(selectedCell()).toHaveAccessibleName(longDate("2007-02-20"));
    expect(preset()).toHaveValue("custom");
    expect(screen.getAllByRole("gridcell", { selected: true })).toHaveLength(1);
  });

  it("selects the day that is clicked, in the field and the plates", async () => {
    const r = await mount({ date: "2007-02-17" });
    await r.user.click(day("18 February 2007"));
    expect(dateField()).toHaveValue("2007-02-18");
    expect(selectedCell()).toHaveAccessibleName(longDate("2007-02-18"));
  });

  it("gives each day one name in the accessibility tree", async () => {
    await mount({ date: "2007-02-17" });
    const cell = day("17 February 2007");
    expect(within(cell).queryAllByRole("img")).toHaveLength(0);
    expect(cell).toHaveAccessibleName(
      /^17 February 2007: Vietnamese M01 day 1/,
    );
  });
});

describe("the month buttons", () => {
  it("step a month, keep their focus, and do not move into the grid", async () => {
    const r = await mount({ date: "2007-02-17" });
    await r.user.click(next());
    expect(dateField()).toHaveValue("2007-03-17");
    expect(next()).toHaveFocus();
    await r.user.click(previous());
    await r.user.click(previous());
    expect(dateField()).toHaveValue("2007-01-17");
    expect(previous()).toHaveFocus();
  });

  it("go dead at the end of the range", async () => {
    const r = await mount({ date: WIDEST_DATE });
    expect(next()).toHaveAttribute("aria-disabled", "true");
    await r.user.click(next());
    expect(selectedCell()).toHaveAccessibleName(longDate(WIDEST_DATE));
    expect(previous()).toHaveAttribute("aria-disabled", "false");
  });
});

describe("the keys in the grid", () => {
  const cases: [string, string][] = [
    ["{ArrowRight}", "2007-02-18"],
    ["{ArrowLeft}", "2007-02-16"],
    ["{ArrowDown}", "2007-02-24"],
    ["{ArrowUp}", "2007-02-10"],
    ["{PageDown}", "2007-03-17"],
    ["{PageUp}", "2007-01-17"],
    ["{Home}", "2007-02-12"],
    ["{End}", "2007-02-18"],
  ];
  it.each(cases)(
    "%s lands the same day in the field, the grid and the permalink",
    async (keys, to) => {
      rendered = await renderWidget(entry, { args: { date: "2007-02-17" } });
      const r = rendered;
      await waitFor(() => expect(selectedCell()).toBeInTheDocument());
      selectedCell().focus();
      await r.user.keyboard(keys);
      expect(dateField()).toHaveValue(to);
      expect(selectedCell()).toHaveAccessibleName(longDate(to));
      expect(selectedCell()).toHaveFocus();
      expect(decodeURIComponent(r.permalink())).toContain(to);
    },
  );

  it("holds Right across the end of a month and redraws the next one", async () => {
    const r = await mount({ date: "2007-02-27" });
    selectedCell().focus();
    await r.user.keyboard("{ArrowRight}{ArrowRight}");
    expect(dateField()).toHaveValue("2007-03-01");
    expect(selectedCell()).toHaveFocus();
    expect(
      screen.getByRole("heading", { name: /March 2007/ }),
    ).toBeInTheDocument();
  });

  it("says the month once after a key, not the day again", async () => {
    const r = await mount({ date: "2007-02-17" });
    const before = status().textContent;
    selectedCell().focus();
    await r.user.keyboard("{ArrowRight}");
    expect(status()).toHaveTextContent(before!, { normalizeWhitespace: false });
  });
});

describe("a date the library refuses", () => {
  it("reads NO SIGNAL with a blank grid and recovers on a good date", async () => {
    const r = await mount({ date: "x" });
    expect(status()).toHaveTextContent("The library gives no month for x.");
    expect(screen.getAllByText(/NO SIGNAL/).length).toBeGreaterThan(0);
    expect(
      within(grid()).queryAllByRole("gridcell", { selected: true }),
    ).toHaveLength(0);
    expect(
      within(grid()).queryAllByRole("gridcell", { name: /\S/ }),
    ).toHaveLength(0);
    await expectNoAxeViolations(r.root);
    await typeDate(r, "2007-02-18");
    expect(selectedCell()).toHaveAccessibleName(longDate("2007-02-18"));
    expect(screen.getAllByText("M01 day 2").length).toBeGreaterThan(0);
  });

  it("asks for a date, not NO SIGNAL's cause, when the field is cleared", async () => {
    const r = await mount({ date: "2007-02-17" });
    await r.user.clear(dateField());
    expect(status()).toHaveTextContent("Choose a date to see its month.");
    expect(
      within(grid()).queryAllByRole("gridcell", { selected: true }),
    ).toHaveLength(0);
  });
});
