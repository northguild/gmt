// @vitest-environment jsdom
import { screen, within } from "@testing-library/dom";
import type { ImplicationFigure } from "~/data/clock-change-figure";
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "../../test-fixture";
import { figurePanels } from "./figure-panel";
import { wirePagers } from "../../builders/pager";

let controller: AbortController | undefined;

afterEach(() => controller?.abort());

const FIGURES: ImplicationFigure[] = [
  {
    id: "one",
    heading: "First figure",
    takeaway: ["Two zones."],
    visuals: [
      {
        kind: "bars",
        label: "Zones",
        unit: "states",
        rows: [
          { label: "Alpha", value: 3 },
          { label: "Beta", value: 1 },
        ],
      },
    ],
    details: [],
    sources: ["Source one."],
    caption: ["Caption one."],
  },
  {
    id: "two",
    heading: "Second figure",
    takeaway: ["Dated."],
    visuals: [
      {
        kind: "lanes",
        label: "Years",
        ticks: [{ at: 0, label: "Jan" }],
        rows: [
          { label: "2030", marks: [{ at: 0.2, series: 1, label: "Mar 10" }] },
        ],
      },
      {
        kind: "table",
        caption: "Dates",
        columns: [{ header: "Place" }],
        rows: [[["Here"]]],
      },
    ],
    details: [],
    sources: ["Source two."],
    caption: ["Caption two."],
  },
];

describe("figurePanels", () => {
  it("is a section named by its heading, with one article for each figure", () => {
    renderHtml(
      figurePanels("t", FIGURES, {
        heading: "Implications",
        note: ["The note."],
        layout: "stack",
      }),
    );
    const section = screen.getByRole("region", { name: "Implications" });
    expect(within(section).getAllByRole("article")).toHaveLength(2);
    expect(
      screen.getByRole("article", { name: "First figure" }),
    ).toHaveTextContent("Two zones.");
    expect(section).toHaveTextContent("The note.");
  });

  it("draws the bars, the lanes and the table of each figure", () => {
    renderHtml(
      figurePanels("t", FIGURES, { heading: "Implications", layout: "stack" }),
    );
    const first = screen.getByRole("article", { name: "First figure" });
    expect(within(first).getAllByText("Alpha")[0]).toBeInTheDocument();
    const second = screen.getByRole("article", { name: "Second figure" });
    expect(
      within(second).getByRole("table", { name: "Dates" }),
    ).toBeInTheDocument();
    expect(second).toHaveTextContent("2030");
  });

  it("has no accessibility violations", async () => {
    const fixture = renderHtml(
      figurePanels("t", FIGURES, {
        heading: "Implications",
        note: ["The note."],
        layout: "stack",
      }),
    );
    await expectNoAxeViolations(fixture.host);
  });

  it("draws a pages visual as a pager, one place at a time", () => {
    renderHtml(
      figurePanels(
        "t",
        [
          {
            ...FIGURES[0]!,
            id: "three",
            heading: "Third figure",
            visuals: [
              {
                kind: "pages",
                label: "Places",
                pages: [
                  {
                    label: "Alpha",
                    visuals: [
                      {
                        kind: "table",
                        caption: "Alpha dates",
                        columns: [{ header: "Day" }],
                        rows: [[["Monday"]]],
                      },
                    ],
                  },
                  { label: "Beta", visuals: [] },
                ],
                twin: { kind: "table", caption: "T", columns: [], rows: [] },
              },
            ],
          },
        ],
        { heading: "Implications", layout: "stack" },
      ),
    );
    expect(
      screen.getByRole("table", { name: "Alpha dates" }),
    ).toBeInTheDocument();
  });

  it("leaves the h2 and the section out when it has no heading", () => {
    renderHtml(figurePanels("t", FIGURES, { layout: "stack" }));
    expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Implications" }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(2);
  });

  it("draws the picture of a figure before its words", () => {
    renderHtml(
      figurePanels(
        "t",
        [
          {
            ...FIGURES[0]!,
            visuals: [
              ...FIGURES[0]!.visuals,
              {
                kind: "calls",
                label: "Calls",
                calls: [{ fn: "demo", args: ["a"], result: "b" }],
              },
            ],
          },
        ],
        { layout: "stack" },
      ),
    );
    const [bar] = screen.getAllByText("Alpha");
    const source = screen.getByText("Source one.");
    expect(
      bar.compareDocumentPosition(source) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("shows one figure at a time on tabs named by the figure headings", () => {
    const fixture = renderHtml(
      figurePanels("t", FIGURES, { layout: "pager", label: "Figures" }),
    );
    controller = new AbortController();
    wirePagers(fixture.host, controller.signal);
    expect(
      screen.getByRole("tab", { name: "First figure" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: "Second figure" }),
    ).toBeInTheDocument();
  });

  it("draws the key of a lanes visual under it", () => {
    renderHtml(
      figurePanels(
        "t",
        [
          {
            ...FIGURES[1]!,
            visuals: [
              {
                kind: "lanes",
                label: "Years",
                ticks: [{ at: 0, label: "Jan" }],
                rows: [{ label: "2030", marks: [] }],
                key: [
                  { series: 1, words: "A clock change" },
                  { series: 2, pattern: "dotted", words: "No change" },
                ],
              },
            ],
          },
        ],
        { layout: "stack" },
      ),
    );
    const key = screen.getByRole("list", { name: "Key" });
    expect(within(key).getByText("A clock change")).toBeInTheDocument();
    expect(within(key).getByText("No change")).toBeInTheDocument();
  });

  it("puts a pager figure's general text above the pager", () => {
    renderHtml(
      figurePanels(
        "t",
        [
          {
            id: "paged",
            heading: "Paged figure",
            takeaway: ["Pages."],
            visuals: [
              {
                kind: "pages",
                label: "One place at a time",
                pages: [{ label: "Place A", visuals: [], blocks: [] }],
                twin: {
                  kind: "table",
                  caption: "Places",
                  columns: [{ header: "Place" }],
                  rows: [[["Place A"]]],
                },
              },
            ],
            details: [{ kind: "p", parts: ["General text."] }],
            sources: ["Source."],
            caption: ["Caption."],
          },
        ],
        { layout: "stack" },
      ),
    );
    const text = screen.getByText("General text.");
    const pager = screen.getByRole("button", { name: "Previous page" });
    expect(
      text.compareDocumentPosition(pager) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
