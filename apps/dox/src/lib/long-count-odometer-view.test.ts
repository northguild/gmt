/** @vitest-environment jsdom */
import { screen } from "@testing-library/dom";
import { setHtml } from "~/widgets/builders";
import {
  paintDays,
  paintDrums,
  placeDrums,
  statusText,
  stepLabel,
  verdictOf,
} from "./long-count-odometer-view";
import { odometerFacts, stepFacts } from "./long-count-odometer";
import { loadMayaLib, type MayaLib } from "./maya-lib";

let lib: MayaLib;
beforeAll(async () => {
  lib = await loadMayaLib();
});

const GHOSTS = ["707", "00", "00", "00", "00"];

let root: HTMLElement | null = null;
afterEach(() => {
  root?.remove();
  root = null;
});

function drums(): HTMLElement {
  root = document.createElement("div");
  document.body.append(root);
  setHtml(root, placeDrums({ id: "t", places: null, ghosts: GHOSTS }));
  return root;
}

const FROM = ["13", "5", "0", "0", "0"];
const TO = ["13", "6", "0", "0", "0"];

describe("paintDrums", () => {
  it("shows the old and the new text while a drum rolls, and only the new at the end", () => {
    const drum = drums();
    paintDrums(drum, FROM, TO, 0.5);
    expect(screen.getAllByText("5")).toHaveLength(1);
    expect(screen.getAllByText("6")).toHaveLength(1);
    paintDrums(drum, FROM, TO, 1);
    expect(screen.queryByText("5")).not.toBeInTheDocument();
    expect(screen.getAllByText("6")).toHaveLength(2);
  });

  it("changes the text of the same cells and replaces no node", () => {
    const drum = drums();
    paintDrums(drum, FROM, FROM, 1);
    const cell = screen.getAllByText("5")[0]!;
    for (let i = 0; i <= 50; i += 1) paintDrums(drum, FROM, TO, i / 50);
    paintDrums(drum, TO, TO, 1);
    expect(cell).toBeInTheDocument();
    expect(cell).toHaveTextContent("6");
  });
});

describe("days", () => {
  it("writes each place's days with grouped digits, and no reading as words", () => {
    const drum = drums();
    const facts = odometerFacts(lib, {
      longCount: "0.0.0.0.0",
      correlation: "584283",
    });
    if (facts.kind !== "read") throw new Error();
    paintDays(drum, facts.placeValues);
    for (const text of [
      "144,000 days",
      "7,200 days",
      "360 days",
      "20 days",
      "1 day",
    ]) {
      expect(screen.getByText(text)).toBeVisible();
    }
    paintDays(drum, null);
    expect(screen.getAllByText("no reading")).toHaveLength(5);
  });
});

describe("words", () => {
  it("is amber only for a refusal, and says no day past the range in plain tone", () => {
    const at = (longCount: string) => ({ longCount, correlation: "584283" });
    expect(verdictOf(odometerFacts(lib, at("9.12.11.18.0")), null).tone).toBe(
      "sentinel",
    );
    expect(verdictOf(odometerFacts(lib, at("708.0.0.0.0")), null).tone).toBe(
      "neutral",
    );
    const past = stepFacts(lib, at("707.6.14.3.5"), 4, 1);
    expect(verdictOf(odometerFacts(lib, at("707.6.14.3.5")), past).tone).toBe(
      "neutral",
    );
    expect(statusText(odometerFacts(lib, at("707.6.14.3.5")), past)).toBe(
      "No day past the range.",
    );
    expect(stepLabel(2, -1)).toBe("\u22121 tun");
  });
});
