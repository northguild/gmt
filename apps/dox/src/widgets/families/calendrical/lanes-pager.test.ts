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
});
