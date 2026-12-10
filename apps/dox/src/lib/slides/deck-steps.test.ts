/**
 * @vitest-environment jsdom
 */
import { describe, expect, it } from "vitest";
import { readDeckParts } from "./deck-parts";
import { clearSteps, drawSteps, reachSteps } from "./deck-steps";

function part(builds: number) {
  const host = document.createElement("div");
  const slide = document.createElement("section");
  slide.dataset["slide"] = "";
  slide.id = "s";
  const title = document.createElement("h2");
  title.textContent = "Years";
  slide.append(title);
  for (let i = 1; i <= builds; i++) {
    const build = document.createElement("div");
    build.dataset["build"] = String(i);
    build.textContent = `b${i}`;
    slide.append(build);
  }
  host.append(slide);
  return readDeckParts(host)[0];
}

/** The pip row is aria-hidden decoration: no role, label or text reaches it. */
const pips = (el: HTMLElement) => {
  const query = ":scope > h2 > span[aria-hidden] > span";
  // oxlint-disable-next-line testing-library/no-node-access
  return Array.from(el.querySelectorAll<HTMLElement>(query));
};

describe("deck steps", () => {
  it("draws nothing on a slide with no builds", () => {
    const p = part(0);
    drawSteps(p);
    expect(pips(p.el)).toHaveLength(0);
  });

  it("draws one pip per step, once, at the start of the title", () => {
    const p = part(3);
    drawSteps(p);
    drawSteps(p);
    expect(pips(p.el)).toHaveLength(4);
    const row = pips(p.el)[0]?.parentElement;
    expect(row?.parentElement).toHaveRole("heading");
    expect(row?.previousSibling).toBeNull();
    expect(row).toHaveAttribute("aria-hidden", "true");
  });

  it("reaches pips up to the build and marks that one current", () => {
    const p = part(3);
    drawSteps(p);
    reachSteps(p.el, 2);
    expect(pips(p.el).map((li) => li.dataset["reached"])).toEqual([
      "true",
      "true",
      "true",
      "false",
    ]);
    expect(pips(p.el).map((li) => li.dataset["current"])).toEqual([
      "false",
      "false",
      "true",
      "false",
    ]);
  });

  it("clears the row", () => {
    const p = part(2);
    drawSteps(p);
    clearSteps(p.el);
    expect(pips(p.el)).toHaveLength(0);
  });
});
