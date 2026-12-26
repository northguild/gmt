// @vitest-environment jsdom
import { isInaccessible, screen, within } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { html } from "./html";
import { renderHtml } from "../test-fixture";
import { axis, lane, mark, tick, unit, valueLabel } from "./timeline";

describe("timeline", () => {
  it("is a group named by its label that holds named marks", () => {
    renderHtml(
      lane({ label: "Rotterdam" }, [
        mark({ label: "Gate closes 17:00", at: 0.7 }),
        mark({ label: "Free time", at: 0.1, span: 0.4, series: 2 }),
      ]),
    );
    const group = screen.getByRole("group", { name: "Rotterdam" });
    expect(
      within(group).getByRole("img", { name: "Gate closes 17:00" }),
    ).toBeInTheDocument();
    expect(
      within(group).getByRole("img", { name: "Free time" }),
    ).toBeInTheDocument();
  });

  it("names a bare lane by its label alone, with no label text drawn beside it", () => {
    renderHtml(
      lane({ label: "Years", bare: true }, mark({ label: "Same", at: 0.5 })),
    );
    const group = screen.getByRole("group", { name: "Years" });
    expect(group).not.toHaveTextContent("Years");
    expect(
      within(group).getByRole("img", { name: "Same" }),
    ).toBeInTheDocument();
  });

  it("shows what the caller passes as shown, and keeps the label as the name", async () => {
    const { host } = renderHtml(
      lane(
        { label: "Taian", shown: html`taian <span lang="ja">大安</span>` },
        mark({ label: "Day 1", at: 0.5 }),
      ),
    );
    expect(screen.getByRole("group", { name: "Taian" })).toHaveTextContent(
      "taian 大安",
    );
    await expectNoAxeViolations(host);
  });

  it("draws a bare axis under a bare lane", () => {
    const { host } = renderHtml(
      axis(tick({ at: 0, label: "2000" }), { bare: true }),
    );
    expect(host).toHaveTextContent("2000");
  });

  it("clamps a position to 0..1 and reads a non-finite one as the start", () => {
    expect(unit(0.25)).toBe("0.25");
    expect(unit(-3)).toBe("0");
    expect(unit(9)).toBe("1");
    expect(unit(Number.NaN)).toBe("0");
    expect(unit(Number.POSITIVE_INFINITY)).toBe("0");
  });

  it("draws the axis ticks as text for the eye only", () => {
    renderHtml(
      axis([tick({ at: 0, label: "00:00" }), tick({ at: 1, label: "24:00" })]),
    );
    expect(screen.getByText("00:00")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(isInaccessible(screen.getByText("00:00"))).toBe(true);
  });

  it("names a lane's row for a pager to point at", () => {
    renderHtml(
      lane({ label: "Lane", row: "r-1" }, mark({ label: "m", at: 0.1 })),
    );
    // oxlint-disable-next-line dox-test/no-implementation-assert -- the row is the hook a pager points at; no role or text shows it
    expect(screen.getByRole("group", { name: "Lane" })).toHaveAttribute(
      "data-row",
      "r-1",
    );
  });

  it("gives a point or a join its outline, so series read apart without colour", () => {
    renderHtml(
      lane({ label: "Lane" }, [
        mark({ label: "first", at: 0.1, shape: "disc" }),
        mark({ label: "second", at: 0.5, shape: "frame" }),
        mark({ label: "between", at: 0.1, span: 0.4, shape: "link" }),
        mark({ label: "plain", at: 0.9 }),
      ]),
    );
    const shapeOf = (name: string) =>
      // oxlint-disable-next-line testing-library/no-node-access -- the outline is drawn from this hook; no role or text shows a shape
      screen.getByRole("img", { name }).getAttribute("data-shape");
    expect(["first", "second", "between", "plain"].map(shapeOf)).toEqual([
      "disc",
      "frame",
      "link",
      null,
    ]);
  });

  it("draws an end tick's label as text", () => {
    renderHtml(axis([tick({ at: 1, label: "+244 days", end: true })]));
    expect(screen.getByText("+244 days")).toBeInTheDocument();
  });

  it("takes markup as a tick's label, hidden from assistive technology like text", () => {
    renderHtml(axis([tick({ at: 0.5, label: html`<span>full moon</span>` })]));
    expect(isInaccessible(screen.getByText("full moon"))).toBe(true);
  });

  it("hides a tick placed in a lane, where the marks already carry the facts", () => {
    renderHtml(
      lane({ label: "Months" }, [
        mark({ label: "January, from day 001", at: 0, span: 0.5 }),
        tick({ at: 0, label: "Jan" }),
      ]),
    );
    const group = screen.getByRole("group", { name: "Months" });
    expect(within(group).getByText("Jan")).toBeInTheDocument();
    expect(isInaccessible(within(group).getByText("Jan"))).toBe(true);
  });

  it("escapes a label", () => {
    renderHtml(lane({ label: '"><b>x' }, mark({ label: "<i>", at: 0.5 })));
    expect(screen.getByRole("group", { name: '"><b>x' })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "<i>" })).toBeInTheDocument();
  });

  describe("emphasis", () => {
    it("marks only the emphasised mark as current, and keeps every name", () => {
      renderHtml(
        lane({ label: "Candidates" }, [
          mark({ label: "Chosen 30 Jun", at: 0.5, emphasis: true }),
          mark({ label: "Other 31 May", at: 0.2, emphasis: false }),
          mark({ label: "Plain 31 Jul", at: 0.8 }),
        ]),
      );
      expect(
        screen.getByRole("img", { name: "Chosen 30 Jun", current: true }),
      ).toBeInTheDocument();
      expect(screen.getAllByRole("img", { current: true })).toHaveLength(1);
      expect(
        screen.getByRole("img", { name: "Other 31 May" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("img", { name: "Plain 31 Jul" }),
      ).toBeInTheDocument();
    });

    it("renders an unemphasised mark exactly as it did without the option", () => {
      const base = { label: "Gate", at: 0.5, series: 2 as const };
      expect(String(mark({ ...base, emphasis: false }))).toBe(
        String(mark(base)),
      );
      renderHtml(mark(base));
      expect(screen.getByRole("img", { name: "Gate" })).toBeInTheDocument();
      expect(screen.queryAllByRole("img", { current: true })).toHaveLength(0);
    });
  });

  it("keeps a hatched mark named like a solid one", async () => {
    const r = renderHtml(
      lane({ label: "Months" }, [
        mark({ label: "January", at: 0, span: 0.5, pattern: "solid" }),
        mark({ label: "February", at: 0.5, span: 0.5, pattern: "hatch" }),
      ]),
    );
    const group = screen.getByRole("group", { name: "Months" });
    expect(within(group).getAllByRole("img")).toHaveLength(2);
    expect(
      within(group).getByRole("img", { name: "February" }),
    ).toBeInTheDocument();
    await expectNoAxeViolations(r.host);
  });

  it("names a mark of every pattern the same way, so a pattern is never the only fact", async () => {
    const r = renderHtml(
      lane({ label: "Last runs" }, [
        mark({ label: "Passed", at: 0, span: 0.2, pattern: "solid" }),
        mark({ label: "Failed", at: 0.25, span: 0.2, pattern: "cross" }),
        mark({
          label: "Did not finish",
          at: 0.5,
          span: 0.2,
          pattern: "outline",
        }),
        mark({ label: "No run", at: 0.75, span: 0.2, pattern: "dotted" }),
      ]),
    );
    const group = screen.getByRole("group", { name: "Last runs" });
    expect(
      within(group)
        .getAllByRole("img")
        .map((m) => m.getAttribute("aria-label")),
    ).toEqual(["Passed", "Failed", "Did not finish", "No run"]);
    await expectNoAxeViolations(r.host);
  });

  it("has no axe violations", async () => {
    const r = renderHtml(
      html`${lane({ label: "Lane A" }, [
        mark({ label: "Point", at: 0.5 }),
        mark({ label: "Range", at: 0.2, span: 0.3, series: 3 }),
      ])}${axis([tick({ at: 0, label: "0" }), tick({ at: 1, label: "1" })])}`,
    );
    await expectNoAxeViolations(r.host);
  });

  it("writes a value after a bar without a second name for the bar", () => {
    renderHtml(
      lane({ label: "Indiana" }, [
        mark({ label: "Indiana: 6 zones", at: 0, span: 0.9 }),
        valueLabel({ text: "6", at: 0.9, from: true }),
      ]),
    );
    const group = screen.getByRole("group", { name: "Indiana" });
    expect(
      within(group).getByRole("img", { name: "Indiana: 6 zones" }),
    ).toBeInTheDocument();
    expect(isInaccessible(within(group).getByText("6"))).toBe(true);
  });
});
