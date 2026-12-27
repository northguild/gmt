// @vitest-environment jsdom
import { screen, within } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { html } from "../../builders/html";
import { renderHtml } from "../../test-fixture";
import {
  dayGrid,
  daySwatch,
  paintDayGrid,
  thinDayNumbers,
  type DayGridOptions,
  type DayGridRow,
} from "./day-grid";

const row = (
  label: string,
  days: number,
  marks: DayGridRow["marks"] = [],
): DayGridRow => ({ label, days, marks });

const grid = (rows: DayGridRow[], columns = 19): DayGridOptions => ({
  part: "grid",
  label: "A year",
  columns,
  rows,
  legend: [
    ["chosen", "Chosen day"],
    ["first", "First day of the year"],
    ["marked", "Marked day"],
  ],
  unit: "day",
});

const marked = (): string[] =>
  within(screen.getByRole("list", { name: "Marked days" }))
    .queryAllByRole("listitem")
    .map((li) => li.textContent ?? "");

const picture = () => screen.getByRole("img", { name: /^A year/ });

afterEach(() => vi.restoreAllMocks());

describe("dayGrid", () => {
  it("is one picture with its label, and the marks follow as a list", async () => {
    const { host } = renderHtml(
      dayGrid(
        grid([
          row("A1", 19, [
            { day: 1, key: "first", word: "first day" },
            { day: 9, key: "chosen", word: "the chosen day" },
          ]),
          row("A2", 4, [{ day: 3, key: "marked", word: "an extra day" }]),
        ]),
      ),
    );
    expect(screen.getByRole("img", { name: "A year" })).toBeInTheDocument();
    expect(marked()).toEqual([
      "A1, day 1: first day",
      "A1, day 9: the chosen day",
      "A2, day 3: an extra day",
    ]);
    await expectNoAxeViolations(host);
  });

  it("draws rows of 30 and 5 from the same data shape", () => {
    renderHtml(
      dayGrid(
        grid(
          [
            row("B1", 30, [{ day: 30, key: "marked", word: "last day" }]),
            row("B2", 5),
          ],
          30,
        ),
      ),
    );
    expect(marked()).toEqual(["B1, day 30: last day"]);
  });

  it("lists no mark for a grid with none", () => {
    renderHtml(dayGrid(grid([row("A1", 19)])));
    expect(marked()).toEqual([]);
  });
});

describe("paintDayGrid", () => {
  it("repaints a row that goes from 4 to 5 days without adding or removing a node", () => {
    renderHtml(dayGrid(grid([row("A1", 4)])));
    const watch = new MutationObserver(() => {});
    watch.observe(picture(), { childList: true, subtree: true });
    paintDayGrid(picture(), {
      label: "A year, again",
      rows: [row("A1", 5, [{ day: 5, key: "chosen", word: "chosen" }])],
      unit: "day",
    });
    expect(watch.takeRecords()).toEqual([]);
    watch.disconnect();
    expect(screen.getByRole("img", { name: "A year, again" })).toBeVisible();
    expect(marked()).toEqual(["A1, day 5: chosen"]);
  });

  it("lists the marks with the unit the tool names, and draws only the legend it is given", () => {
    renderHtml(
      dayGrid({
        ...grid([
          row("Row 1350", 12, [{ day: 5, key: "chosen", word: "chosen" }]),
        ]),
        legend: [["chosen", "Chosen year"]],
        unit: "year",
      }),
    );
    expect(marked()).toEqual(["Row 1350, year 5: chosen"]);
    expect(screen.getByText("Chosen year")).toBeInTheDocument();
    expect(screen.queryByText("Marked day")).not.toBeInTheDocument();
  });

  it("names a year row by its base, blanks the cells before from, and keeps an unlisted mark off the list", () => {
    renderHtml(
      dayGrid({
        ...grid([
          {
            ...row("1349", 19, [
              { day: 7, key: "first", word: "Watat year" },
              { day: 7, key: "marked", word: "Big watat year", listed: false },
            ]),
            base: 1348,
            from: 3,
            since: true,
          },
        ]),
        unit: "year",
      }),
    );
    expect(marked()).toEqual(["1349, year 1355: Watat year"]);
  });

  it("clears a mark that moved away", () => {
    renderHtml(
      dayGrid(grid([row("A1", 19, [{ day: 2, key: "chosen", word: "here" }])])),
    );
    paintDayGrid(picture(), {
      label: "A year",
      rows: [row("A1", 19)],
      unit: "day",
    });
    expect(marked()).toEqual([]);
  });
});

describe("dayGrid's row value and partial key", () => {
  const partial = [
    { day: 2, key: "partial" as const, word: "part of the day" },
  ];

  it("lists a partial mark and shows its legend word", async () => {
    const { host } = renderHtml(
      dayGrid({
        ...grid([{ ...row("Jan", 31, partial), row: "01" }], 31),
        legend: [["partial", "Part of the day"]],
      }),
    );
    expect(marked()).toEqual(["Jan, day 2: part of the day"]);
    expect(host).toHaveTextContent("Part of the day");
    await expectNoAxeViolations(host);
  });

  it("gives a row the value a pager lights it by, and repaints it", () => {
    renderHtml(dayGrid(grid([{ ...row("Jan", 19), row: "01" }])));
    // oxlint-disable-next-line dox-test/no-class-query, testing-library/no-node-access -- the row value is the hook a pager points at; no role or text shows it
    expect(picture().querySelector('[data-row="01"]')).not.toBeNull();
    paintDayGrid(picture(), {
      label: "A year",
      rows: [{ ...row("Feb", 19), row: "02" }],
      unit: "day",
    });
    // oxlint-disable-next-line dox-test/no-class-query, testing-library/no-node-access -- as above
    expect(picture().querySelector('[data-row="02"]')).not.toBeNull();
  });
});

describe("a shaped mark", () => {
  const shaped = (day: number, word: string) =>
    row("M01", 30, [
      {
        day,
        key: "shape",
        shape: html`<span aria-hidden="true">o</span>`,
        word,
      },
    ]);

  it("is listed by its word, keeps the drawing out of the tree and repaints", async () => {
    const { host } = renderHtml(
      dayGrid({
        part: "grid",
        label: "A year",
        columns: 30,
        rows: [{ ...shaped(8, "Waxing 8"), row: "m1" }],
        unit: "day",
      }),
    );
    expect(marked()).toEqual(["M01, day 8: Waxing 8"]);
    paintDayGrid(screen.getByRole("img"), {
      label: "A year",
      rows: [shaped(15, "Full moon")],
      unit: "day",
    });
    expect(marked()).toEqual(["M01, day 15: Full moon"]);
    await expectNoAxeViolations(host);
  });

  it("keeps a swatch for a tool's own key out of the tree", () => {
    const { host } = renderHtml(html`<p>${daySwatch("absent")}No day</p>`);
    expect(host).toHaveTextContent("No day");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});

describe("thinDayNumbers", () => {
  // jsdom has no layout: each number is 30 px wide and `step` px apart.
  const layOut = (step: number) => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(2000);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        const n = Number(this.textContent);
        return this.hasAttribute("data-number")
          ? DOMRect.fromRect({ x: n * step, y: 0, width: 30, height: 10 })
          : DOMRect.fromRect({ x: 0, y: 0, width: 2000, height: 10 });
      },
    );
  };
  const shownNumbers = (options: DayGridOptions): number[] => {
    renderHtml(dayGrid(options));
    return thinDayNumbers(screen.getByRole("img"))!.flatMap((shown, i) =>
      shown ? [i + 1] : [],
    );
  };
  const anchored = { ...grid([row("A1", 19)]), anchors: [1, 10] };

  it("hides the numbers that collide and keeps day 1", () => {
    layOut(20);
    const shown = shownNumbers(grid([row("A1", 19)]));
    expect(shown).toContain(1);
    expect(shown).not.toContain(2);
  });

  it("shows only the anchors once the numbers cannot all fit", () => {
    layOut(20);
    expect(shownNumbers(anchored)).toEqual([1, 10]);
  });

  it("shows every number where all fit, anchors or not", () => {
    layOut(50);
    expect(shownNumbers(anchored)).toHaveLength(anchored.columns);
  });
});

describe("dayGrid with a text at each row's end", () => {
  const lengths = (ends: readonly string[]) =>
    ends.map((end, i) => ({ ...row(`C${i + 1}`, 19), end }));

  it("draws each row's text and repaints it", () => {
    const { host } = renderHtml(
      dayGrid({ ...grid(lengths(["29", "31"])), stack: true }),
    );
    expect(screen.getByText("29")).toBeInTheDocument();
    paintDayGrid(host, {
      label: "A year",
      rows: lengths(["32", "31"]),
      unit: "day",
    });
    expect(screen.getByText("32")).toBeInTheDocument();
    expect(screen.queryByText("29")).not.toBeInTheDocument();
  });
});

describe("dayGrid with named columns", () => {
  const week = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const rows = [row("2026", 7, [{ day: 6, key: "chosen", word: "the day" }])];
  const named: DayGridOptions = {
    ...grid(rows, week.length),
    columnLabels: week,
    anchors: [1, 7],
  };

  it("heads each column with its name and lists a mark by it", async () => {
    const { host } = renderHtml(dayGrid(named));
    for (const name of week) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }
    expect(screen.queryByText("7")).not.toBeInTheDocument();
    expect(marked()).toEqual(["2026, Sat: the day"]);
    await expectNoAxeViolations(host);
  });

  it("repaints the names with the marks", () => {
    const { host } = renderHtml(dayGrid(named));
    const columnLabels = week.map((name) => `${name}.`);
    paintDayGrid(host, { label: "A year", rows, unit: "day", columnLabels });
    expect(screen.getByText("Sun.")).toBeInTheDocument();
    expect(marked()).toEqual(["2026, Sat.: the day"]);
  });

  it("never thins the names", () => {
    renderHtml(dayGrid(named));
    thinDayNumbers(screen.getByRole("img"));
    expect(screen.getByText("Sun")).toBeVisible();
  });
});

describe("dayGrid with short labels", () => {
  it("keeps a row's whole name in the list of marks", () => {
    renderHtml(
      dayGrid({
        ...grid(
          [row("Wednesday", 5, [{ day: 4, key: "chosen", word: "the day" }])],
          5,
        ),
        shortLabels: true,
      }),
    );
    expect(marked()).toEqual(["Wednesday, day 4: the day"]);
  });
});
