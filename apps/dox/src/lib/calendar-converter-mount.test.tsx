/**
 * @vitest-environment jsdom
 *
 * Calendar Converter end to end, through roles and accessible names the way a reader meets the
 * page. The loader hands the widget the real library, and the browser's Temporal is a stand-in
 * each test chooses: none, one that agrees with GMT, or one a day off.
 */
import { screen, within } from "@testing-library/dom";
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { calendarLib } from "~/test/calendar-lib";
import { installJsdomShims } from "~/test/jsdom-shims";
import {
  expectNoAxeViolations,
  renderWidget,
  type RenderedWidget,
} from "~/test/render-widget";
import type { CalendarLib } from "./calendar-lib";
import type { NativeTemporal } from "./native-temporal";

const world = vi.hoisted(() => ({ native: null as unknown }));

vi.mock("./native-temporal", async (original) => ({
  ...(await original<typeof import("./native-temporal")>()),
  nativeTemporal: () => world.native,
}));
vi.mock("./calendar-lib", () => ({
  loadCalendarLib: async () => calendarLib as unknown as CalendarLib,
}));

const { CALENDAR_SYSTEMS } = await import("./calendar-systems");
const { CONVERTER_PRESETS } = await import("./calendar-converter");
const { NO_NATIVE_TEXT } = await import("./native-temporal");

installJsdomShims();

const entry = WIDGET_REGISTRY["showCalendarConverter"] as AnyWidgetEntry;

/** A browser Temporal that answers from the library, optionally a day off. */
function browser(dayOff = false): NativeTemporal {
  return {
    PlainDate: {
      from: (item) => ({
        withCalendar: (calendar) => {
          const written = calendarLib.convertDateToCalendar(
            String(item),
            calendar as "chinese",
          );
          const era = calendarLib.parseEraFromCalendarDate(written);
          const day = Number(calendarLib.parseDayFromCalendarDate(written));
          return {
            toString: () => written,
            year: Number(calendarLib.parseYearFromCalendarDate(written)),
            monthCode: calendarLib.parseMonthCodeFromCalendarDate(written),
            day: dayOff ? day + 1 : day,
            ...(era === ""
              ? {}
              : {
                  era,
                  eraYear: Number(
                    calendarLib.parseEraYearFromCalendarDate(written),
                  ),
                }),
          };
        },
      }),
    },
  };
}

beforeEach(() => {
  world.native = null;
});

async function mount(args: unknown = {}): Promise<RenderedWidget> {
  return renderWidget(entry, { args });
}

const preset = () => screen.getByRole("combobox", { name: "Preset" });
const calendar = () => screen.getByRole("combobox", { name: "Calendar" });
const summary = () => screen.getByRole("status", { name: "Summary" });
const reads = () =>
  screen.getByRole("table", { name: "The date in the locale" });
const back = () =>
  screen.getByRole("table", { name: "The date built back from its fields" });
const nativeTable = () =>
  screen.getByRole("table", { name: "This browser's Temporal against GMT" });

/** The texts a reader sees in a table: a held cell also carries hidden samples of its widest text. */
function seen(table: HTMLElement, text: string): HTMLElement[] {
  return within(table)
    .queryAllByText(text)
    .filter((el) => el.closest("[aria-hidden='true']") === null);
}

describe("the plates", () => {
  it("reads a Chinese date", async () => {
    const rendered = await mount({
      date: "2024-07-10",
      calendar: "chinese",
      locale: "zh",
    });
    expect(summary()).toHaveTextContent("2024-07-10[u-ca=chinese]");
    expect(summary()).toHaveTextContent("Year 2024, month code M06, day 5");
    expect(seen(reads(), "2024甲辰年六月初五")).toHaveLength(1);
    await expectNoAxeViolations(rendered.root);
  });

  it("shows each calendar's answer for one date, as the library returns it", async () => {
    const rendered = await mount({ date: "2024-07-10" });
    for (const id of CALENDAR_SYSTEMS) {
      await rendered.user.selectOptions(calendar(), id);
      expect(summary()).toHaveTextContent(
        calendarLib.convertDateToCalendar("2024-07-10", id),
      );
    }
    await expectNoAxeViolations(rendered.root);
  });

  it("clicks every preset and keeps the menu in step", async () => {
    const rendered = await mount();
    for (const p of CONVERTER_PRESETS) {
      await rendered.user.selectOptions(preset(), p.id);
      expect(preset()).toHaveValue(p.id);
      expect(calendar()).toHaveValue(p.calendar);
    }
    await expectNoAxeViolations(rendered.root);
  });

  it("says, not a blank, that a cleared date cannot be read", async () => {
    const rendered = await mount({ date: "" });
    expect(summary()).toHaveTextContent("The library cannot read this date.");
    expect(within(back()).getAllByText("⟨ NO SIGNAL ⟩").length).toBeGreaterThan(
      0,
    );
    await expectNoAxeViolations(rendered.root);
  });

  it("says a calendar with no era builds from the year only", async () => {
    await mount({ date: "2024-07-10", calendar: "chinese" });
    expect(seen(back(), "no era: built from the year only")).toHaveLength(1);
  });

  it("builds an era date back and says it is the same", async () => {
    await mount({ date: "2019-05-01", calendar: "japanese", locale: "ja" });
    expect(seen(back(), "same as written")).toHaveLength(2);
  });
});

describe("this browser's Temporal", () => {
  it("says only that there is none", async () => {
    const rendered = await mount({ date: "2024-07-10", calendar: "chinese" });
    expect(
      screen.getByRole("note", { name: "Browser status" }),
    ).toHaveTextContent(NO_NATIVE_TEXT);
    expect(seen(nativeTable(), "same as GMT")).toHaveLength(0);
    expect(seen(nativeTable(), "differs from GMT")).toHaveLength(0);
    await expectNoAxeViolations(rendered.root);
  });

  it("marks every field the same when the browser agrees", async () => {
    world.native = browser();
    const rendered = await mount({ date: "2024-07-10", calendar: "chinese" });
    expect(seen(nativeTable(), "same as GMT")).toHaveLength(6);
    expect(seen(nativeTable(), "differs from GMT")).toHaveLength(0);
    await expectNoAxeViolations(rendered.root);
  });

  it("marks only the day when the browser is a day off", async () => {
    world.native = browser(true);
    const rendered = await mount({ date: "2024-07-10", calendar: "chinese" });
    expect(seen(nativeTable(), "differs from GMT")).toHaveLength(1);
    expect(seen(nativeTable(), "same as GMT")).toHaveLength(5);
    await expectNoAxeViolations(rendered.root);
  });
});
