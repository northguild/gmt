/**
 * @vitest-environment jsdom
 *
 * One Day, Two Kurup's view: the two rails hold one list of names and join them to the civil
 * days each count reads, and the drawing and the status sentence say the chosen day.
 */
import { screen } from "@testing-library/dom";
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "~/widgets/test-fixture";
import { loadJavaneseLib, type JavaneseLib } from "./javanese-lib";
import { dayOf, windowOf } from "./one-day-two-kurup";
import { drawingOf, railOf, summaryOf } from "./one-day-two-kurup-view";

let lib: JavaneseLib;
beforeAll(async () => {
  lib = await loadJavaneseLib();
});

const rails = (iso: string) => {
  const window = windowOf(lib, iso);
  return [railOf(window, 0), railOf(window, 1)] as const;
};

describe("the two rails", () => {
  it.each([
    ["2026-06-17", 7, 7],
    ["1936-03-24", 4, 7],
    ["2052-08-25", 4, 7],
    ["1819-10-17", 0, 1],
  ])("join %s's window to its days", (iso, asapon, aboge) => {
    expect(rails(iso).map((rail) => rail.threads.length)).toEqual([
      asapon,
      aboge,
    ]);
  });

  it("hold one list of names in the same places", () => {
    const [asapon, aboge] = rails("2026-06-17");
    const names = asapon.tops.map((t) => t.text);
    expect(aboge.tops.map((t) => t.text)).toEqual(names);
    expect(names).toEqual([
      "27 Besar",
      "28 Besar",
      "29 Besar",
      "30 Besar",
      "1 Sura",
      "2 Sura",
      "3 Sura",
      "4 Sura",
    ]);
    // Each count leaves one name of the list with no day in the window.
    expect(asapon.tops.map((t) => t.state).indexOf("empty")).toBe(0);
    expect(aboge.tops.map((t) => t.state).indexOf("empty")).toBe(7);
  });

  it("dash a name its count cannot build", () => {
    const [before] = rails("1936-03-24");
    expect(before.tops.slice(0, 3).map((t) => t.text)).toEqual(["–", "–", "–"]);
    expect(before.tops[3]!.text).toBe("–");
    expect(before.tops[4]!.text).toBe("1 Sura");
    const [asapon, aboge] = rails("2052-08-25");
    expect(asapon.tops.at(-1)!.text).toBe("–");
    expect(aboge.tops.at(-1)!.text).not.toBe("–");
  });

  it("shorten the month names a node cannot hold", () => {
    const [asapon] = rails("2026-11-20");
    expect(asapon.tops.map((t) => t.text).join()).toContain("J. akhir");
  });
});

describe("the words", () => {
  it("say the chosen day in both counts", async () => {
    const facts = dayOf(lib, "2052-08-26");
    const { host } = renderHtml(drawingOf(windowOf(lib, "2052-08-26"), facts));
    expect(
      screen.getByRole("img", {
        name: /On 2052-08-26: Asapon: no date\. Aboge: 29 Besar 1986\./,
      }),
    ).toBeInTheDocument();
    expect(summaryOf(facts)).toBe(
      "2052-08-26, Monday Pahing. Asapon: no date. Aboge: 29 Besar 1986.",
    );
    await expectNoAxeViolations(host);
  });

  it("draw nothing read for refused text", () => {
    const facts = dayOf(lib, "tomorrow");
    renderHtml(drawingOf(null, facts));
    expect(screen.getByRole("img", { name: /not read$/ })).toBeInTheDocument();
    expect(summaryOf(facts)).toBe("The text is not a date.");
  });
});
