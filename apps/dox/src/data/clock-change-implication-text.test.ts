import { partsText } from "./clock-change-text";
import {
  hoursWord,
  joinWords,
  plural,
  captionParts,
  dataSource,
  sectionNote,
  tzData,
} from "./clock-change-implication-text";

describe("captionParts", () => {
  const caption = captionParts(tzData({ tz: "2099z", icu: "99.9" }), [
    "getTimeZones",
    "diffDate",
  ]);

  it("names the versions and the functions it called", () => {
    expect(partsText(caption)).toBe(
      "tz 2099z · ICU 99.9 · getTimeZones, diffDate",
    );
  });

  it("links each function to its reference page", () => {
    const fns = caption.filter((p) => typeof p === "object" && "fn" in p);
    expect(fns).toHaveLength(2);
    for (const part of fns)
      expect(part).toMatchObject({
        href: expect.stringMatching(/^\/reference\/.+\/$/),
      });
  });
});

describe("the data link and the section note", () => {
  it("links the release", () => {
    expect(
      partsText(dataSource({ text: "release", href: "https://example.com/r" })),
    ).toBe("Data: release.");
  });

  it("says once that the figures are computed at build time, naming the versions", () => {
    const note = partsText(sectionNote({ tz: "2099z", icu: "99.9" }));
    expect(note).toContain("Computed at build time from tz 2099z (ICU 99.9)");
  });
});

describe("the phrases", () => {
  it("pluralises", () => {
    expect(plural(1, "zone")).toBe("1 zone");
    expect(plural(2, "zone")).toBe("2 zones");
    expect(plural(1, "city", "cities")).toBe("1 city");
  });

  it("words a shift in hours, or in minutes when it is not whole hours", () => {
    expect(hoursWord(60)).toBe("1 hour");
    expect(hoursWord(-120)).toBe("2 hours");
    expect(hoursWord(30)).toBe("30 minutes");
  });

  it("joins words with commas and a final and", () => {
    expect(joinWords(["a"])).toBe("a");
    expect(joinWords(["a", "b"])).toBe("a and b");
    expect(joinWords(["a", "b", "c"])).toBe("a, b and c");
  });
});
