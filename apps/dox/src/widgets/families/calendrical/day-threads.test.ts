// @vitest-environment jsdom
/** The two rails and their threads, with letters: the piece knows nothing of days or months. */
import { screen } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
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
