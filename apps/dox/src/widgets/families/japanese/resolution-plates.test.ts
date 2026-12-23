// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import { loadJapaneseLib, type JapaneseLib } from "~/lib/japanese-lib";
import { readDay } from "~/lib/japanese-reader";
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "../../test-fixture";
import {
  paintResolutionFrame,
  paintResolutionPlates,
  resolutionFrame,
  resolutionPlates,
  type ResolutionFrame,
} from "./resolution-plates";

let lib: JapaneseLib;
beforeAll(async () => {
  lib = await loadJapaneseLib();
});

const draw = (iso: string) =>
  renderHtml(resolutionPlates(readDay(lib, iso))).host;

/** What a reader perceives of an element: its text without the hidden width reserves. */
// oxlint-disable testing-library/no-node-access -- the width reserves are aria-hidden nodes, and a plate has no role of its own to query within
const textOf = (el: Element): string => {
  const copy = el.cloneNode(true) as Element;
  for (const hidden of copy.querySelectorAll("[aria-hidden]")) hidden.remove();
  return copy.textContent!.replace(/\s+/g, " ").trim();
};

/** The text of the three plates, one string each: label, lunar date, name. */
const plates = (): string[] =>
  screen.getAllByRole("term").map((term) =>
    [term, ...screen.getAllByRole("definition")]
      .filter((el) => el.parentElement === term.parentElement)
      .map(textOf)
      .join(" | "),
  );

// oxlint-enable testing-library/no-node-access

describe("resolutionPlates", () => {
  it("shows each resolution's lunar date and name, and says they differ", async () => {
    const host = draw("2033-12-22");
    expect(plates()).toEqual([
      "Leap month 11 | 2033 M11L 1 | taian 大安",
      "Leap month 7 | 2033 M11 1 | taian 大安",
      "Leap month 1 | 2033 M12 1 | shakko 赤口",
    ]);
    expect(host).toHaveTextContent("The rokuyō differs.");
    await expectNoAxeViolations(host);
  });

  it.each([
    ["2017-02-26", "All three resolutions give this lunar date and rokuyō."],
    ["2034-02-19", "The lunar dates differ. The rokuyō is the same."],
  ])("says how %s compares", (iso, line) => {
    expect(draw(iso)).toHaveTextContent(line);
  });

  it("repaints in place through outside, which its line explains, and refused", async () => {
    const host = draw("2017-02-26");
    const first = screen.getAllByRole("term")[0];
    paintResolutionPlates(host, readDay(lib, "1888-02-11"));
    expect(plates()[0]).toBe("Leap month 11 | no date | no date");
    expect(host).toHaveTextContent("No date in this calendar.");
    expect(host).not.toHaveTextContent("All three");
    paintResolutionPlates(host, readDay(lib, "2024-02-30"));
    expect(plates()[2]).toBe("Leap month 1 | ⟨ NO SIGNAL ⟩ | ⟨ NO SIGNAL ⟩");
    expect(screen.getAllByRole("term")[0]).toBe(first);
    await expectNoAxeViolations(host);
  });

  it("frames and repaints a caller's own values and line", () => {
    const frame: ResolutionFrame = {
      plates: [
        { top: "2034-01-19", bottom: "Thursday", state: "live" },
        { top: "no date", bottom: "", state: "muted" },
        { top: "2033-12-22", bottom: "Thursday", state: "live" },
      ],
      line: "A caller's line.",
      lineSamples: ["A caller's line."],
    };
    const { host } = renderHtml(resolutionFrame(frame));
    expect(plates()[1]).toBe("Leap month 7 | no date | ");
    expect(screen.getByText("A caller's line.")).toBeInTheDocument();
    paintResolutionFrame(host, {
      ...frame,
      plates: [...frame.plates].reverse(),
    });
    expect(plates()[0]).toBe("Leap month 11 | 2033-12-22 | Thursday");
  });
});
