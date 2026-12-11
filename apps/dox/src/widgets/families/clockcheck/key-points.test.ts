// @vitest-environment jsdom
import { screen, within } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import type { KeyCard } from "~/data/clock-change-text";
import { renderHtml } from "../../test-fixture";
import { html } from "../../builders/html";
import { keyPoints } from "./key-points";

const CARDS: KeyCard[] = [
  {
    heading: "What is happening",
    blocks: [
      {
        kind: "p",
        parts: ["Plain ", { code: "code" }, " and ", { strong: "bold" }],
      },
      { kind: "ol", items: [["First step"], ["Second step"]] },
    ],
  },
  {
    id: "x-linked",
    heading: "Second card",
    blocks: [{ kind: "p", parts: ["Words."] }],
  },
];

describe("keyPoints", () => {
  it("is a region named Key points, with a heading for each card", () => {
    const fixture = renderHtml(keyPoints("x", CARDS));
    const region = screen.getByRole("region", { name: "Key points" });
    expect(
      within(region)
        .getAllByRole("heading", { level: 3 })
        .map((h) => h.textContent),
    ).toEqual(["What is happening", "Second card"]);
    expect(fixture.host).toBeVisible();
  });

  it("writes paragraphs and a numbered list", () => {
    renderHtml(keyPoints("x", CARDS));
    expect(screen.getByText(/Plain/)).toHaveTextContent("Plain code and bold");
    const items = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(items.map((i) => i.textContent)).toEqual([
      "First step",
      "Second step",
    ]);
  });

  it("has no accessibility violations", async () => {
    const fixture = renderHtml(keyPoints("x", CARDS));
    await expectNoAxeViolations(fixture.host);
  });

  it("draws a visual block and takes a tiles layout", () => {
    renderHtml(
      keyPoints(
        "x",
        [
          {
            heading: "Tabled",
            blocks: [
              {
                kind: "visual",
                visual: {
                  kind: "table",
                  caption: "Sources",
                  columns: [{ header: "Name" }],
                  rows: [[["Row one"]]],
                },
              },
            ],
          },
        ],
        "Key points",
        { layout: "tiles" },
      ),
    );
    expect(screen.getByRole("table", { name: "Sources" })).toHaveTextContent(
      "Row one",
    );
  });

  it("draws what it is given after the cards, inside its region", () => {
    renderHtml(
      keyPoints("x", CARDS, "Cards", {
        layout: "tiles",
        after: html`<p>Wide panel.</p>`,
      }),
    );
    const region = screen.getByRole("region", { name: "Cards" });
    const panel = within(region).getByText("Wide panel.");
    const last = within(region).getByText("Second card");
    expect(
      last.compareDocumentPosition(panel) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
