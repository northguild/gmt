// @vitest-environment jsdom
/** The two rails and their threads, with letters: the piece knows nothing of days or months. */
import { screen } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { html } from "../../builders/html";
import { renderHtml } from "../../test-fixture";
import { dayThreads, paintDayThreads } from "./day-threads";

const draw = (chosen: string | null) =>
  renderHtml(
    dayThreads({
      label: "A is joined to x, B to nothing, C to y and z",
      tops: [
        { id: "a", text: "A", state: "plain" },
        { id: "b", text: "B", state: "empty" },
        { id: "c", text: "C", state: "forked" },
      ],
      feet: [
        { id: "x", text: "x" },
        { id: "y", text: "y" },
        { id: "z", text: "z" },
      ],
      threads: [
        { top: "a", foot: "x" },
        { top: "c", foot: "y" },
        { top: "c", foot: "z" },
      ],
      chosen,
    }),
  );

describe("dayThreads", () => {
  it("is one picture with its label, holding every node of both rails", async () => {
    const { host } = draw("x");
    const picture = screen.getByRole("img", {
      name: "A is joined to x, B to nothing, C to y and z",
    });
    expect(picture).toHaveTextContent(/A\s*B\s*C/);
    expect(picture).toHaveTextContent(/x\s*y\s*z/);
    await expectNoAxeViolations(host);
  });

  it("repaints the chosen thread by attributes alone", async () => {
    const { host } = draw("x");
    const node = screen.getByText("C");
    const changes: MutationRecord[] = [];
    const watching = new MutationObserver((list) => changes.push(...list));
    watching.observe(host, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
    });
    paintDayThreads(host, "z");
    await Promise.resolve();
    watching.disconnect();
    expect(changes.length).toBeGreaterThan(0);
    expect(changes.filter((c) => c.type !== "attributes")).toEqual([]);
    expect(screen.getByText("C")).toBe(node);
  });

  it("changes nothing when the chosen foot is already chosen", async () => {
    const { host } = draw("y");
    const changes: MutationRecord[] = [];
    const watching = new MutationObserver((list) => changes.push(...list));
    watching.observe(host, { subtree: true, attributes: true });
    paintDayThreads(host, "y");
    await Promise.resolve();
    watching.disconnect();
    expect(changes).toEqual([]);
  });
});

describe("dayThreads with a rail under the feet and a marked foot", () => {
  const drawBoth = (chosen: string | null) =>
    renderHtml(
      dayThreads({
        label: "A to x to 1, C to y to 2, y is marked",
        tops: [
          { id: "a", text: "A", state: "plain" },
          { id: "c", text: "C", state: "plain" },
        ],
        feet: [
          { id: "x", text: "x" },
          { id: "y", text: "y", marked: true },
        ],
        threads: [
          { top: "a", foot: "x" },
          { top: "c", foot: "y" },
        ],
        chosen,
        below: {
          tops: [
            { id: "a", text: "1", state: "plain" },
            { id: "b", text: "2", state: "plain" },
          ],
          threads: [
            { top: "a", foot: "x" },
            { top: "b", foot: "y" },
          ],
        },
      }),
    );

  it("holds all three rails in one labelled picture", async () => {
    const { host } = drawBoth("x");
    expect(screen.getByRole("img")).toHaveTextContent(/A\s*C\s*x\s*y\s*1\s*2/);
    await expectNoAxeViolations(host);
  });

  it("moves the light on both sides of the feet at once", async () => {
    const { host } = drawBoth("x");
    const repainted: string[] = [];
    const watching = new MutationObserver((list) =>
      repainted.push(...list.map((change) => change.target.textContent ?? "")),
    );
    watching.observe(host, { subtree: true, attributes: true });
    paintDayThreads(host, "y");
    await Promise.resolve();
    watching.disconnect();
    // The threads carry no text; every other change is a node the light left or reached.
    expect(repainted.filter(Boolean).sort()).toEqual(
      ["1", "2", "A", "C", "x", "y"].sort(),
    );
  });
});

describe("dayThreads with named rails and shapes on its numbers", () => {
  it("says which rail is which, each way it runs, and keeps each node's text", async () => {
    const { host } = renderHtml(
      dayThreads({
        label: "A is joined to x",
        names: { across: "Top to bottom: letters", down: "Left to right" },
        tops: [
          { id: "a", text: "A", state: "plain", mark: html`<span>o</span>` },
          { id: "b", text: "B", state: "plain", predicted: true },
        ],
        feet: [{ id: "x", text: "x" }],
        threads: [{ top: "a", foot: "x" }],
        chosen: "x",
      }),
    );
    const picture = screen.getByRole("img", { name: "A is joined to x" });
    expect(picture).toHaveTextContent("Top to bottom: letters");
    expect(picture).toHaveTextContent("Left to right");
    expect(picture).toHaveTextContent(/o\s*A\s*B\s*x/);
    await expectNoAxeViolations(host);
  });
});
