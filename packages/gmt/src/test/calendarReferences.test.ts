import { describe, expect, it } from "vitest";
import { sourceTree } from "./sourceTree";

const CONVERT = /^src\/calendrical\/[^/]+\/convert\/convertDateTo[^/.]+\.ts$/;
const BY_RULE = "Computed by rule; no published table was compared.";

/** The bullets of the JSDoc that holds the function's `@param`, each joined to one line. */
function bulletsOf(source: string): string[] {
  const doc = source
    .split("/**")
    .slice(1)
    .map((part) => part.split("*/")[0])
    .find((part) => part.includes("@param"));
  const lines = (doc ?? "").split("@param")[0].split("\n");
  const bullets: string[] = [];
  for (const line of lines.map((text) => text.replace(/^ \* ?/, ""))) {
    if (line.startsWith("- ")) bullets.push(line.slice(2));
    else if (line.startsWith("  ") && bullets.length > 0) {
      bullets[bullets.length - 1] += ` ${line.trim()}`;
    }
  }
  return bullets;
}

const converts = [...sourceTree("src")]
  .filter(([file]) => CONVERT.test(file))
  .map(([file, source]) => ({
    name: file.replace(/^.*\/|\.ts$/g, ""),
    bullets: bulletsOf(source),
  }));

describe("the range and the references of every computed calendar", () => {
  it("finds the convert function of a calendar", () => {
    expect(converts.map(({ name }) => name)).toContain(
      "convertDateToJulianCalendar",
    );
  });

  // The dates a function answers for, and what they were compared with, are the two things a reader
  // cannot see from its result. A new calendar states both.
  it.each(converts)(
    "$name states its range, then what it was checked against",
    ({ bullets }) => {
      const range = bullets.findIndex((bullet) => bullet.startsWith("Range"));
      expect(range, "a bullet that starts with Range").toBeGreaterThan(-1);
      const next = bullets[range + 1] ?? "";
      expect(
        next === BY_RULE || /^Checked against: .+\d.*\.$/.test(next),
        `the bullet after Range, now: ${next}`,
      ).toBe(true);
    },
  );
});
