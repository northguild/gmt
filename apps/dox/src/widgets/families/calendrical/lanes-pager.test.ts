// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { expectNoAxeViolations } from "~/test/render-widget";
import { html } from "../../builders/html";
import { tick } from "../../builders/timeline";
import { renderHtml } from "../../test-fixture";
import {
  lanesPager,
  paintLanesPager,
  wireLanesPager,
  type LaneSpec,
} from "./lanes-pager";

const ROWS = ["one", "two"] as const;

const lanes = (): LaneSpec[] =>
  ROWS.map((row, i) => ({
    row,
    label: `Calendar ${row}`,
    marks: [
      { label: `${row} first run`, at: 0, span: 0.5 },
      { label: `${row} gap`, at: 0.5, span: 0.5, empty: true },
    ],
    values: [{ text: String(i), at: 0.25 }],
  }));
const pages = () =>
  ROWS.map((row) => ({
    row,
    label: `Page ${row}`,
    body: html`<p>About ${row}</p>`,
  }));

let control: AbortController | undefined;
afterEach(() => {
  control?.abort();
  control = undefined;
});

function mount(pageList = pages()) {
  const fixture = renderHtml(
    lanesPager({
      id: "lp",
      label: "Calendars",
      axis: html`${tick({ at: 0, label: "2000" })}`,
      lanes: lanes(),
      pages: pageList,
    }),
  );
  control = new AbortController();
  wireLanesPager(fixture.host, control.signal);
  return fixture;
}

describe("lanesPager", () => {
  it("names each lane and each run, and the empty one 'no date'", async () => {
    const { host } = mount();
    expect(
      screen.getByRole("group", { name: "Calendar one" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "no date, one gap" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "one first run" }),
    ).toBeInTheDocument();
    await expectNoAxeViolations(host);
  });

  it("opens a lane's page when its lane is clicked, and with the pager's buttons", async () => {
    mount();
    const user = userEvent.setup();
    await user.click(screen.getByRole("group", { name: "Calendar two" }));
    expect(screen.getByText("About two")).toBeVisible();
    await user.click(screen.getByRole("button", { name: /^Previous/ }));
    expect(screen.getByText("About one")).toBeVisible();
  });

  it("thins its lanes only when the chart is compact", () => {
    const chart = (compact?: boolean) =>
      lanesPager({
        id: compact ? "thin" : "tall",
        label: "Calendars",
        compact,
        axis: html``,
        lanes: lanes(),
        pages: pages(),
      });
    const { host } = renderHtml(html`${chart()}${chart(true)}`);
    // oxlint-disable-next-line testing-library/no-node-access -- the lane height is set from this hook; jsdom has no layout to measure
    const panels = [...host.children].map((p) =>
      p.hasAttribute("data-compact"),
    );
    expect(panels).toEqual([false, true]);
  });

  it("reads every page in order before the script runs", () => {
    renderHtml(
      lanesPager({
        id: "lp2",
        label: "Calendars",
        axis: html``,
        lanes: lanes(),
        pages: pages(),
      }),
    );
    expect(screen.getByText("About one")).toBeInTheDocument();
    expect(screen.getByText("About two")).toBeInTheDocument();
  });

  it("throws when the lanes and the pages name different rows", () => {
    expect(() =>
      lanesPager({
        id: "lp3",
        label: "Calendars",
        axis: html``,
        lanes: lanes(),
        pages: pages().slice(0, 1),
      }),
    ).toThrow(/same rows/);
  });

  it("repaints the lanes and the pages and keeps the page shown", async () => {
    const { host } = mount();
    const user = userEvent.setup();
    await user.click(screen.getByRole("group", { name: "Calendar two" }));
    paintLanesPager(host, {
      axis: html`${tick({ at: 0, label: "2001" })}`,
      lanes: lanes().map((l) => ({
        ...l,
        marks: [{ label: `${l.row} new run`, at: 0, span: 1 }],
      })),
      pages: ROWS.map((row) => ({
        row,
        label: `Page ${row}`,
        body: html`<p>Now ${row}</p>`,
      })),
    });
    expect(screen.getByText("Now two")).toBeVisible();
    expect(
      screen.getByRole("img", { name: "one new run" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("About two")).not.toBeInTheDocument();
    await expectNoAxeViolations(host);
  });

  it("renames a lane whose label changed", () => {
    const { host } = mount();
    paintLanesPager(host, {
      axis: html``,
      lanes: lanes().map((l) => ({ ...l, label: `Month ${l.row}` })),
      pages: pages(),
    });
    expect(
      screen.getByRole("group", { name: "Month one" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Month two")).toBeInTheDocument();
    expect(screen.queryByText("Calendar one")).not.toBeInTheDocument();
  });

  describe("thinning the value labels", () => {
    // jsdom has no layout: every track is 200 px wide from x 0, and each label 40 px wide at the
    // x given here, so the second label of a pair starts inside the first.
    const LEFT: Record<string, number> = {
      first: 20,
      second: 30,
      third: 20,
      fourth: 30,
    };
    let rects: ReturnType<typeof vi.spyOn>;
    beforeEach(() => {
      vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(
        200,
      );
      rects = vi
        .spyOn(HTMLElement.prototype, "getBoundingClientRect")
        .mockImplementation(function (this: HTMLElement) {
          const left = LEFT[this.textContent ?? ""];
          return left === undefined
            ? DOMRect.fromRect({ x: 0, y: 0, width: 200, height: 10 })
            : DOMRect.fromRect({ x: left, y: 0, width: 40, height: 10 });
        });
    });
    afterEach(() => vi.restoreAllMocks());

    const colliding = (texts: [string, string]): LaneSpec[] =>
      lanes().map((l) => ({
        ...l,
        values: [
          { text: texts[0], at: 0.1 },
          { text: texts[1], at: 0.15 },
        ],
      }));
    const paint = (host: HTMLElement, list: LaneSpec[]) =>
      paintLanesPager(host, { axis: html``, lanes: list, pages: pages() });
    /** Each named label, in both lanes, is shown or hidden as `shown` says. */
    const expectShown = (shown: Record<string, boolean>) => {
      for (const [text, visible] of Object.entries(shown)) {
        for (const label of screen.getAllByText(text)) {
          if (visible) expect(label).toBeVisible();
          else expect(label).not.toBeVisible();
        }
      }
    };

    it("hides the label that would collide, and again on a repaint of the same labels without measuring", () => {
      const { host } = mount();
      paint(host, colliding(["first", "second"]));
      expectShown({ first: true, second: false });
      rects.mockClear();
      paint(host, colliding(["first", "second"]));
      expectShown({ first: true, second: false });
      expect(rects).not.toHaveBeenCalled();
    });

    it("keeps a kept label where it collides, and hides the one it would have hidden", () => {
      const { host } = mount();
      paint(
        host,
        lanes().map((l) => ({
          ...l,
          values: [
            { text: "first", at: 0.1 },
            { text: "second", at: 0.15, keep: true as const },
          ],
        })),
      );
      expectShown({ first: false, second: true });
    });

    it("measures again when the labels change", () => {
      const { host } = mount();
      paint(host, colliding(["first", "second"]));
      rects.mockClear();
      paint(host, colliding(["third", "fourth"]));
      expectShown({ third: true, fourth: false });
      expect(rects).toHaveBeenCalled();
    });
  });
});
