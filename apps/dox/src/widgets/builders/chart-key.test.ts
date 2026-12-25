// @vitest-environment jsdom
import { screen, within } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "../test-fixture";
import { chartKey, chartSummary } from "./chart-key";
import { html } from "./html";

describe("chartKey", () => {
  it("is a list named Key whose items say what each swatch stands for", async () => {
    const { host } = renderHtml(
      chartKey([
        { kind: "own", words: "its own functions" },
        { kind: "shared", words: "a shared layer" },
      ]),
    );
    const key = screen.getByRole("list", { name: "Key" });
    expect(
      within(key)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["its own functions", "a shared layer"]);
    await expectNoAxeViolations(host);
  });

  it("takes a hue for each item and still lists the words", async () => {
    const { host } = renderHtml(
      chartKey([
        { kind: "own", hue: "polyfill-shipped", words: "shipped polyfill" },
        { kind: "shared", hue: "polyfill-shipped", words: "shipped GMT code" },
        { kind: "own", hue: "polyfill-previous", words: "previous polyfill" },
        {
          kind: "shared",
          hue: "polyfill-previous",
          words: "previous GMT code",
        },
      ]),
    );
    const key = screen.getByRole("list", { name: "Key" });
    expect(
      within(key)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual([
      "shipped polyfill",
      "shipped GMT code",
      "previous polyfill",
      "previous GMT code",
    ]);
    await expectNoAxeViolations(host);
  });

  it("lists a series swatch beside its words, with the pattern kept apart from colour", async () => {
    const { host } = renderHtml(
      chartKey([
        { series: 1, words: "Decision to release" },
        { series: 2, pattern: "hatch", words: "Release to clocks" },
      ]),
    );
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(
      ["Decision to release", "Release to clocks"],
    );
    await expectNoAxeViolations(host);
  });

  it("lists a drawn mark beside its words", async () => {
    const { host } = renderHtml(
      chartKey([
        {
          mark: html`<span aria-hidden="true">o</span>`,
          words: "Full moon",
        },
      ]),
    );
    expect(screen.getByRole("listitem")).toHaveTextContent("Full moon");
    await expectNoAxeViolations(host);
  });

  it("lists words alone, for a key to letters the chart already prints", async () => {
    const { host } = renderHtml(chartKey([{ words: "A: the first source" }]));
    expect(screen.getByRole("listitem")).toHaveTextContent(
      /^A: the first source$/,
    );
    await expectNoAxeViolations(host);
  });

  it("escapes the words", () => {
    renderHtml(chartKey([{ kind: "own", words: "<b>x</b>" }]));
    expect(screen.getByText("<b>x</b>")).toBeInTheDocument();
  });
});

describe("chartSummary", () => {
  it("lists each line, still in the accessibility tree", async () => {
    const { host } = renderHtml(chartSummary(["One: 3 functions.", "Two: 4."]));
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("Two: 4.")).toBeInTheDocument();
    await expectNoAxeViolations(host);
  });
});
