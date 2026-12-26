// @vitest-environment jsdom
import { screen, within } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { expectNoAxeViolations } from "~/test/render-widget";
import { html } from "./html";
import { renderHtml } from "../test-fixture";
import { pager, showPagerRow, wirePagers } from "./pager";

const PAGES = ["Alpha", "Beta", "Gamma"].map((label) => ({
  label,
  body: html`<p>${label} body</p>`,
}));

let control: AbortController | undefined;
afterEach(() => {
  control?.abort();
  control = undefined;
});

function mount() {
  const fixture = renderHtml(pager("Places", PAGES));
  control = new AbortController();
  wirePagers(fixture.host, control.signal);
  return fixture;
}

const ROWS = PAGES.map((page, i) => ({ ...page, row: `r-${i}` }));

/** A pager that drives a chart of three lanes, in one document. */
function mountDriving(named = false) {
  const fixture = renderHtml(
    html`<div id="chart">${["r-0", "r-1", "r-2"].map(
      (row) =>
        html`<div data-row="${row}" role="group" aria-label="Lane ${row}"></div>`,
    )}</div>${pager("Places", ROWS, { drives: "chart", named })}`,
  );
  control = new AbortController();
  wirePagers(fixture.host, control.signal);
  const active = () =>
    // oxlint-disable-next-line dox-test/no-class-query, dox-test/no-implementation-assert, testing-library/no-node-access -- the marked lane is a visual state with no role, name or text; the attribute is the pager's only output
    Array.from(fixture.host.querySelectorAll("[data-row-active]")).map((lane) =>
      lane.getAttribute("data-row"),
    );
  // oxlint-disable-next-line dox-test/no-class-query, dox-test/no-implementation-assert, testing-library/no-node-access -- the marked lane is a visual state with no role, name or text; the attribute is the pager's only output
  return { fixture, active, chart: fixture.host.querySelector("#chart")! };
}

describe("pager", () => {
  it("reads every page in order before the script runs", () => {
    renderHtml(pager("Places", PAGES));
    expect(screen.getByText("Alpha body")).toBeInTheDocument();
    expect(screen.getByText("Gamma body")).toBeInTheDocument();
  });

  it("opens on the page it is told to start on, and marks that lane", () => {
    const fixture = renderHtml(
      html`<div id="chart">${["r-0", "r-1", "r-2"].map(
        (row) =>
          html`<div data-row="${row}" role="group" aria-label="Lane ${row}"></div>`,
      )}</div>${pager("Places", ROWS, { drives: "chart", start: 2 })}`,
    );
    control = new AbortController();
    wirePagers(fixture.host, control.signal);
    expect(screen.getByRole("tab", { name: "Gamma" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    // oxlint-disable-next-line dox-test/no-implementation-assert -- the marked lane is a visual state with no role, name or text; the attribute is the pager's only output
    expect(screen.getByRole("group", { name: "Lane r-2" })).toHaveAttribute(
      "data-row-active",
    );
  });

  it("shows the first page, and the next button opens the next, with a live message", async () => {
    const fixture = mount();
    const region = screen.getByRole("region", { name: "Places" });
    expect(
      within(region).getByRole("tabpanel", { name: "Alpha, 1 of 3" }),
    ).toBeVisible();
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Next: Beta" }));
    expect(
      screen.getByText("Beta, 2 of 3", { selector: "p" }),
    ).toBeInTheDocument();
    expect(fixture.host).toBeVisible();
  });

  it("offers no step buttons for a single page, which has nowhere to go", () => {
    const fixture = renderHtml(
      pager("Places", PAGES.slice(0, 1), { hideLone: true }),
    );
    control = new AbortController();
    wirePagers(fixture.host, control.signal);
    expect(screen.getByText("Alpha body")).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("names the dots by place and has no accessibility violations", async () => {
    const fixture = mount();
    expect(
      screen.getAllByRole("tab").map((tab) => tab.getAttribute("aria-label")),
    ).toEqual(["Alpha", "Beta", "Gamma"]);
    await expectNoAxeViolations(fixture.host);
  });

  it("marks the lane of the shown page, and moves it with the button, a tab and a key", async () => {
    const { active, chart } = mountDriving();
    const user = userEvent.setup();
    // oxlint-disable-next-line dox-test/no-class-query, dox-test/no-implementation-assert, testing-library/no-node-access -- the marked lane is a visual state with no role, name or text; the attribute is the pager's only output
    expect(chart).toHaveAttribute("data-rows-linked");
    expect(active()).toEqual(["r-0"]);
    await user.click(screen.getByRole("button", { name: "Next: Beta" }));
    expect(active()).toEqual(["r-1"]);
    await user.click(screen.getByRole("tab", { name: "Gamma" }));
    expect(active()).toEqual(["r-2"]);
    screen.getByRole("tabpanel", { name: "Gamma, 3 of 3" }).focus();
    await user.keyboard("{ArrowLeft}");
    expect(active()).toEqual(["r-1"]);
    expect(
      screen.getByText("Beta, 2 of 3", { selector: "p" }),
    ).toBeInTheDocument();
  });

  it("opens a lane's page when the lane is clicked, with the live message, and stops on abort", async () => {
    const { active } = mountDriving();
    const user = userEvent.setup();
    await user.click(screen.getByRole("group", { name: "Lane r-2" }));
    expect(active()).toEqual(["r-2"]);
    expect(
      screen.getByRole("tabpanel", { name: "Gamma, 3 of 3" }),
    ).toBeVisible();
    expect(
      screen.getByText("Gamma, 3 of 3", { selector: "p" }),
    ).toBeInTheDocument();
    control?.abort();
    await user.click(screen.getByRole("group", { name: "Lane r-0" }));
    expect(screen.getByText("Gamma body")).toBeInTheDocument();
    expect(active()).toEqual([]);
  });

  it("lets go of the chart when the signal aborts, and does nothing to an unwired chart", () => {
    const { active, chart } = mountDriving();
    control?.abort();
    expect(active()).toEqual([]);
    // oxlint-disable-next-line dox-test/no-class-query, dox-test/no-implementation-assert, testing-library/no-node-access -- the marked lane is a visual state with no role, name or text; the attribute is the pager's only output
    expect(chart).not.toHaveAttribute("data-rows-linked");
    const unwired = renderHtml(
      html`<div id="chart2"><i data-row="r-0"></i></div>${pager("P", ROWS, { drives: "chart2" })}`,
    );
    // oxlint-disable-next-line dox-test/no-class-query, dox-test/no-implementation-assert, testing-library/no-node-access -- the marked lane is a visual state with no role, name or text; the attribute is the pager's only output
    expect(unwired.host.querySelector("[data-rows-linked]")).toBeNull();
  });

  it("shows named tabs as text, before the pages", async () => {
    const { fixture } = mountDriving(true);
    const tab = screen.getByRole("tab", { name: "Beta" });
    expect(tab).toHaveTextContent("Beta");
    const panel = screen.getByRole("tabpanel", { name: "Alpha, 1 of 3" });
    expect(
      tab.compareDocumentPosition(panel) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    await expectNoAxeViolations(fixture.host);
  });

  it("opens on the row it is given, and tells the caller only what the reader opens", async () => {
    renderHtml(
      html`<div id="chart">${["r-0", "r-1", "r-2"].map(
        (row) =>
          html`<div data-row="${row}" role="group" aria-label="Lane ${row}"></div>`,
      )}</div>${pager("Places", ROWS, { drives: "chart", start: 1 })}`,
    );
    const opened: string[] = [];
    control = new AbortController();
    wirePagers(document.body, control.signal, {
      onRow: (row) => opened.push(row),
    });
    expect(
      screen.getByRole("tabpanel", { name: "Beta, 2 of 3" }),
    ).toBeVisible();
    expect(opened).toEqual([]);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Next: Gamma" }));
    await user.click(screen.getByRole("group", { name: "Lane r-0" }));
    expect(opened).toEqual(["r-2", "r-0"]);
  });
});

describe("showPagerRow", () => {
  it("opens the page about a row, and leaves the pager for an unknown row", () => {
    const { host } = renderHtml(pager("Rows", ROWS, { named: true }));
    const controller = new AbortController();
    wirePagers(host, controller.signal);
    const selected = () => screen.getByRole("tab", { selected: true });
    showPagerRow(host, "r-2");
    expect(selected()).toHaveAccessibleName("Gamma");
    showPagerRow(host, "r-9");
    expect(selected()).toHaveAccessibleName("Gamma");
    controller.abort();
  });
});
