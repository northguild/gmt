/**
 * @vitest-environment jsdom
 *
 * Lunar New Year Finder end to end, through roles and accessible names the way a reader meets
 * the page. The loader hands the widget the real library wrapped in a recorder, and the browser's
 * Temporal is a stand-in each test chooses: none, one that agrees with GMT, or one a day off.
 */
import { screen, waitFor, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { calendarLib } from "~/test/calendar-lib";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  renderWidget,
  setRange,
  type RenderedWidget,
} from "~/test/render-widget";
import type { CalendarLib } from "./calendar-lib";
import type { NativeFields, NativeTemporal } from "./native-temporal";

const world = vi.hoisted(() => ({
  native: null as unknown,
}));
const recorded: { name: string; args: unknown[] }[] = [];

vi.mock("./native-temporal", async (original) => ({
  ...(await original<typeof import("./native-temporal")>()),
  nativeTemporal: () => world.native,
}));
vi.mock("./calendar-lib", () => ({
  loadCalendarLib: async () => {
    const wrapped = {} as Record<string, unknown>;
    for (const [name, fn] of Object.entries(calendarLib)) {
      wrapped[name] = (...args: unknown[]) => {
        recorded.push({ name, args });
        return (fn as (...a: unknown[]) => unknown)(...args);
      };
    }
    return wrapped as unknown as CalendarLib;
  },
}));

const { LUNAR_PRESETS } = await import("./lunar-new-year-finder");
const { SLOT_COUNT } = await import("./lunar-reader");
const { NO_NATIVE_TEXT } = await import("./native-temporal");
const { scanRangeOf } = await import("./lunar-new-year-finder-scan");

installJsdomShims();

const entry = WIDGET_REGISTRY["showLunarNewYearFinder"] as AnyWidgetEntry;

/** A browser Temporal that answers from the library, optionally a day off in one year. */
function browser(offYear?: number): NativeTemporal {
  return {
    PlainDate: {
      from: (item) => {
        const { calendar, year } = item as NativeFields;
        const first = calendarLib.buildCalendarDateFromYear(
          year,
          "M01",
          1,
          calendar as "chinese",
        );
        const iso = calendarLib.convertDateToCalendar(first, "iso8601");
        const shown =
          year === offYear ? calendarLib.addDate(iso, { days: 1 }) : iso;
        return { withCalendar: () => ({ toString: () => shown }) };
      },
    },
  };
}

beforeEach(() => {
  recorded.length = 0;
  world.native = null;
});

async function mount(args: unknown = {}): Promise<RenderedWidget> {
  return renderWidget(entry, { args });
}

const preset = () => screen.getByRole("combobox", { name: "Preset" });
const summary = () => screen.getByRole("status", { name: "Summary" });
const strip = () => screen.getByRole("table", { name: "Months of the year" });
const stripRows = () => within(strip()).getAllByRole("row").slice(1);
const nativeTable = () =>
  screen.getByRole("table", { name: "This browser's Temporal against GMT" });
const scanTable = () =>
  screen.getByRole("table", { name: "Years that match this browser" });
const checkButton = () =>
  screen.getByRole("button", { name: /^Check every year from/ });
const progress = () => screen.getByRole("note", { name: "Progress" });
const differences = () => screen.getByRole("note", { name: "Differences" });
const range = scanRangeOf();
const total = range.max - range.min + 1;
/**
 * The wait for a check of every year: about 200 years of real library calls, which took 3 to
 * over 5 s on a loaded CI runner, past the 5 s the shared setup allows one async step. It stays
 * under the 20 s test timeout, and `waitFor` returns as soon as the check ends.
 */
const WHOLE_SCAN = { timeout: 15_000 };

describe("the plates and the strip", () => {
  it("reads both New Years and the leap month of 2023", async () => {
    const rendered = await mount({ year: 2023 });
    expect(summary()).toHaveTextContent("Chinese New Year: 2023-01-22");
    expect(summary()).toHaveTextContent("Seollal: 2023-01-22");
    expect(summary()).toHaveTextContent("Leap month: M02L");
    await expectNoAxeViolations(rendered.root);
  });

  it("always draws 13 month rows, blank where a year has fewer", async () => {
    const rendered = await mount({ year: 2024 });
    expect(stripRows()).toHaveLength(SLOT_COUNT);
    expect(summary()).toHaveTextContent("Leap month: none");
    await rendered.user.selectOptions(preset(), "y2023-leap");
    expect(stripRows()).toHaveLength(SLOT_COUNT);
    await expectNoAxeViolations(rendered.root);
  });

  it("clicks every preset and keeps the preset menu in step", async () => {
    const rendered = await mount();
    for (const p of LUNAR_PRESETS) {
      await rendered.user.selectOptions(preset(), p.id);
      expect(preset()).toHaveValue(p.id);
      expect(stripRows()).toHaveLength(SLOT_COUNT);
    }
    await rendered.user.clear(screen.getByRole("textbox", { name: "Year" }));
    await rendered.user.paste("1999");
    expect(preset()).toHaveValue("custom");
    await expectNoAxeViolations(rendered.root);
  });

  it("says, not a blank, that a year that is not a whole number cannot be read", async () => {
    const rendered = await mount({ year: 2030 });
    await rendered.user.clear(screen.getByRole("textbox", { name: "Year" }));
    await rendered.user.paste("x");
    expect(summary()).toHaveTextContent("The library cannot read this year.");
    expect(stripRows()).toHaveLength(SLOT_COUNT);
    await expectNoAxeViolations(rendered.root);
  });

  it("dragging the slider moves the year field and the plates", async () => {
    const rendered = await mount({ year: 2023 });
    setRange(screen.getByRole("slider", { name: "Year slider" }), 2030);
    expect(screen.getByRole("textbox", { name: "Year" })).toHaveValue("2030");
    expect(summary()).toHaveTextContent("Chinese New Year: 2030-02-03");
    await expectNoAxeViolations(rendered.root);
  });

  it("changes the strip's calendar with the radio group", async () => {
    const rendered = await mount({ year: 2017 });
    await rendered.user.click(screen.getByRole("radio", { name: "Seollal" }));
    expect(screen.getByRole("radio", { name: "Seollal" })).toBeChecked();
    expect(stripRows()).toHaveLength(SLOT_COUNT);
    await expectNoAxeViolations(rendered.root);
  });
});

describe("the browser's Temporal", () => {
  it("says so in every cell and disables the check when the browser has none", async () => {
    const rendered = await mount({ year: 2030 });
    expect(
      within(nativeTable()).getAllByText(NO_NATIVE_TEXT, { exact: false })
        .length,
    ).toBeGreaterThan(0);
    expect(checkButton()).toBeDisabled();
    expect(checkButton()).toHaveAccessibleDescription(NO_NATIVE_TEXT);
    await expectNoAxeViolations(rendered.root);
  });

  it("marks a date that agrees with GMT's", async () => {
    world.native = browser();
    const rendered = await mount({ year: 2030 });
    expect(within(nativeTable()).getAllByText("same as GMT")).toHaveLength(4);
    expect(checkButton()).toBeEnabled();
    await expectNoAxeViolations(rendered.root);
  });

  it("marks a date a day off", async () => {
    world.native = browser(2030);
    const rendered = await mount({ year: 2030 });
    expect(
      within(nativeTable()).getAllByText("differs from GMT").length,
    ).toBeGreaterThan(1);
    await expectNoAxeViolations(rendered.root);
  });
});

describe("the check of every year", () => {
  it("reports every year matching, with the total the slider spans", async () => {
    world.native = browser();
    const rendered = await mount({ year: 2030 });
    await rendered.user.click(checkButton());
    await waitFor(
      () =>
        expect(
          within(progress()).getAllByText(`Checked all ${total} years`).length,
        ).toBeGreaterThan(0),
      WHOLE_SCAN,
    );
    expect(
      within(scanTable()).getAllByText(`${total} of ${total} years match`),
    ).toHaveLength(8);
    expect(differences()).toHaveTextContent("Years that differ: none");
    await expectNoAxeViolations(rendered.root);
  });

  it("lists the one year a browser reads a day off", async () => {
    world.native = browser(2000);
    const rendered = await mount({ year: 2030 });
    await rendered.user.click(checkButton());
    await waitFor(() =>
      expect(differences()).toHaveTextContent("Years that differ: 2000"),
    );
    await expectNoAxeViolations(rendered.root);
  });

  it("stops calling the library when the year changes mid-check", async () => {
    world.native = browser();
    const rendered = await mount({ year: 2030 });
    await rendered.user.click(checkButton());
    setRange(screen.getByRole("slider", { name: "Year slider" }), 2031);
    await waitFor(() =>
      expect(
        within(progress()).getAllByText(/^Stopped after/).length,
      ).toBeGreaterThan(0),
    );
    const calls = recorded.length;
    await Promise.resolve();
    expect(recorded.length).toBe(calls);
    await expectNoAxeViolations(rendered.root);
  });
});

describe("the printed calls", () => {
  it("lists the calls that ran", async () => {
    const rendered = await mount({ year: 2030 });
    const group = screen.getByRole("group", {
      name: "Calls made",
      hidden: true,
    });
    expect(group).toHaveTextContent("buildCalendarDateFromYear");
    await expectNoAxeViolations(rendered.root);
  });
});
