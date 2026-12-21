// @vitest-environment jsdom
import { addDate, getDaysInMonth } from "@northguild/gmt/plain/calculate";
import { screen } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { monthWeeks } from "~/lib/month-weeks";
import { expectNoAxeViolations } from "~/test/render-widget";
import { monthPage } from "../builders/month-page";
import { html, setHtml } from "../builders/html";
import { dateGrid } from "./date-grid";

const cue = vi.fn();
vi.mock("~/lib/sound/cue", () => ({
  cue: (...args: unknown[]) => cue(...args),
}));

/* The month a test is on: the page is redrawn whenever a day outside it is chosen. */
const FIRST_WEEKDAY: Record<string, number> = {
  "2026-01": 4,
  "2026-02": 7,
  "2026-03": 7,
};

function monthOf(iso: string): string[] {
  return Array.from(
    { length: getDaysInMonth(iso) ?? 0 },
    (_, i) => `${iso.slice(0, 8)}${String(i + 1).padStart(2, "0")}`,
  );
}

function draw(host: HTMLElement, selected: string | null): void {
  const dates = monthOf(selected ?? "2026-02-01");
  setHtml(
    host,
    monthPage({
      title: dates[0]!.slice(0, 7),
      weeks: monthWeeks(dates, FIRST_WEEKDAY[dates[0]!.slice(0, 7)]!),
      cell: (iso) => html`<span>${iso.slice(8)}</span>`,
      select: { selected, name: (iso) => `Day ${iso}` },
    }),
  );
}

let controller: AbortController;
let host: HTMLElement;
let chosen: string[];
let refuse: Set<string>;

function mount(start: string, redraw = true) {
  host = document.createElement("div");
  document.body.append(host);
  draw(host, start);
  const grid = dateGrid(host, {
    signal: controller.signal,
    move: (iso, by) => {
      const to = addDate(iso, by);
      return refuse.has(to) ? "" : to;
    },
    onSelect: (iso) => {
      chosen.push(iso);
      if (!grid.select(iso) && redraw) draw(host, iso);
    },
  });
  return grid;
}

/* Whether the page left each key press alone: read on the way out, once the grid has seen it. */
let prevented: boolean[];
const record = (event: KeyboardEvent): void => {
  prevented.push(event.defaultPrevented);
};

const day = (iso: string) =>
  screen.getByRole("gridcell", { name: `Day ${iso}` });
const selected = () => screen.getByRole("gridcell", { selected: true });

beforeEach(() => {
  controller = new AbortController();
  chosen = [];
  refuse = new Set();
  cue.mockClear();
  prevented = [];
  document.addEventListener("keydown", record);
});
afterEach(() => {
  controller.abort();
  document.removeEventListener("keydown", record);
  document.body.replaceChildren();
});

describe("dateGrid keys", () => {
  it.each([
    ["{ArrowLeft}", "2026-02-09"],
    ["{ArrowRight}", "2026-02-11"],
    ["{ArrowUp}", "2026-02-03"],
    ["{ArrowDown}", "2026-02-17"],
    ["{PageUp}", "2026-01-10"],
    ["{PageDown}", "2026-03-10"],
    ["{Home}", "2026-02-09"],
    ["{End}", "2026-02-15"],
    ["{Control>}{Home}{/Control}", "2026-02-01"],
    ["{Control>}{End}{/Control}", "2026-02-28"],
  ])("%s moves to %s with focus on it", async (keys, to) => {
    const user = userEvent.setup();
    mount("2026-02-10");
    day("2026-02-10").focus();
    await user.keyboard(keys);
    expect(selected()).toBe(day(to));
    expect(day(to)).toHaveFocus();
    expect(day(to).tabIndex).toBe(0);
  });

  it("keeps Home and End to the days of this month in the row", async () => {
    const user = userEvent.setup();
    mount("2026-02-03");
    day("2026-02-03").focus();
    await user.keyboard("{Home}");
    expect(selected()).toBe(day("2026-02-02"));
  });

  it("crosses into the next month from its last day, with focus on day 1", async () => {
    const user = userEvent.setup();
    mount("2026-02-28");
    day("2026-02-28").focus();
    await user.keyboard("{ArrowRight}");
    expect(day("2026-03-01")).toHaveFocus();
    expect(selected()).toBe(day("2026-03-01"));
  });

  it("shortens 31 January to the last day of February, then of March to 28 or 29", async () => {
    const user = userEvent.setup();
    mount("2026-01-31");
    day("2026-01-31").focus();
    await user.keyboard("{PageDown}");
    expect(day("2026-02-28")).toHaveFocus();
    await user.keyboard("{PageDown}");
    expect(day("2026-03-28")).toHaveFocus();
  });

  it("does nothing when move finds no such date, and still swallows the key", async () => {
    const user = userEvent.setup();
    refuse.add("2026-02-11");
    mount("2026-02-10");
    day("2026-02-10").focus();
    await user.keyboard("{ArrowRight}");
    expect(prevented).toEqual([true]);
    expect(selected()).toBe(day("2026-02-10"));
    expect(chosen).toEqual([]);
    expect(cue).not.toHaveBeenCalled();
  });

  it("keeps Space and Enter on the day without scrolling, and leaves a key with Alt to the browser", async () => {
    const user = userEvent.setup();
    mount("2026-02-10");
    day("2026-02-10").focus();
    await user.keyboard("[Space]{Enter}{Alt>}{ArrowRight}{/Alt}");
    /* Space, Enter, then the Alt key itself and the arrow pressed with it. */
    expect(prevented).toEqual([true, true, false, false]);
    expect(selected()).toBe(day("2026-02-10"));
    expect(chosen).toEqual([]);
  });

  it("plays the step at the day's place in the month, only for a key that moves", async () => {
    const user = userEvent.setup();
    mount("2026-02-10");
    day("2026-02-10").focus();
    await user.keyboard("{ArrowRight}{ArrowLeft}");
    expect(cue.mock.calls).toEqual([
      ["listNext", 10 / 27],
      ["listPrev", 9 / 27],
    ]);
  });
});

describe("dateGrid pointer and redraw", () => {
  it("selects and focuses a clicked day", async () => {
    const user = userEvent.setup();
    mount("2026-02-10");
    await user.click(day("2026-02-20"));
    expect(chosen).toEqual(["2026-02-20"]);
    expect(day("2026-02-20")).toHaveFocus();
    expect(selected()).toBe(day("2026-02-20"));
  });

  it("does nothing for a blank cell", async () => {
    const user = userEvent.setup();
    mount("2026-02-10");
    const blank = screen
      .getAllByRole("gridcell")
      .find((c) => c.textContent === "")!;
    await user.click(blank);
    expect(chosen).toEqual([]);
  });

  it("sets the same names, selection and tab stop in place as a full redraw does", () => {
    const grid = mount("2026-02-10");
    const read = () =>
      screen
        .getAllByRole("gridcell")
        .map((c) => [
          c.textContent,
          c.getAttribute("aria-selected"),
          c.tabIndex,
        ]);
    expect(grid.select("2026-02-20")).toBe(true);
    const inPlace = read();
    draw(host, "2026-02-20");
    expect(read()).toEqual(inPlace);
    expect(grid.select("2026-03-05")).toBe(false);
  });

  it("does nothing after abort", async () => {
    const user = userEvent.setup();
    mount("2026-02-10");
    day("2026-02-10").focus();
    controller.abort();
    await user.keyboard("{ArrowRight}");
    await user.click(day("2026-02-20"));
    expect(chosen).toEqual([]);
  });

  it("has no axe violations", async () => {
    mount("2026-02-10");
    await expectNoAxeViolations(host);
  });
});
