import { loadJapaneseLib } from "./japanese-lib";
import { matchesOf, readArgs, rokuyoYear } from "./rokuyo-day-finder";
import {
  byText,
  countPlates,
  gridRows,
  sentenceOf,
} from "./rokuyo-day-finder-view";

const state = readArgs({ rokuyo: "tomobiki", year: "2033" }, 2026);

async function read2033() {
  const lib = await loadJapaneseLib();
  const year = rokuyoYear(lib, "2033");
  return { year, matches: matchesOf(year, "tomobiki", null) };
}

describe("the Rokuyō Day Finder view", () => {
  it("names the resolutions that give a name", () => {
    expect(byText(["leap-month-11", "leap-month-7", "leap-month-1"])).toBe(
      "All three resolutions",
    );
    expect(byText(["leap-month-7"])).toBe("Leap month 7 only");
    expect(byText(["leap-month-11", "leap-month-1"])).toBe(
      "Leap month 11 and leap month 1",
    );
  });

  it("keeps the two counts apart", async () => {
    const { year, matches } = await read2033();
    expect(countPlates(state, year, matches).map((p) => p.value)).toEqual([
      String(matches.every.length),
      String(matches.some.length),
    ]);
    expect(sentenceOf(state, year, matches)).toBe(
      `2033, tomobiki: ${matches.every.length} on every resolution, ${matches.some.length} on some resolutions.`,
    );
  });

  it("marks a full day, a part day and the day shown on the grid", async () => {
    const { year, matches } = await read2033();
    const rows = gridRows(year, matches, "2033-09-23");
    const marks = rows[8]!.marks.filter((m) => m.day === 23);
    expect(marks.map((m) => m.key)).toEqual(["partial", "first"]);
    expect(
      rows.flatMap((r) => r.marks).filter((m) => m.key === "chosen"),
    ).toHaveLength(matches.every.length);
  });
});
