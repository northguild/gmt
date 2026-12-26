/**
 * The words of the Pawukon tools: no screen text names the library, no day is called lucky or
 * unlucky, good or bad, and every page says that a day begins at sunrise.
 */
import { SUNRISE_NOTE } from "~/data/pawukon-names";
import { readerFiles, readerText } from "~/test/reader-text";
import { CHAT_STARTERS } from "./chat-constants";

const BANNED = [
  /\bGMT\b/,
  /\b(un)?lucky\b/i,
  /\bauspicious/i,
  /\b(good|bad) day\b/i,
];

const PAGES = [
  "pawukon-cycle-map",
  "galungan-across-the-years",
  "ten-weeks-side-by-side",
  "balinese-birthday",
];

const files = readerFiles(/pawukon|galungan|ten-weeks|balinese|day-plates/i);

describe("the words of the Pawukon tools", () => {
  it("are read from the tools' files", () => {
    expect(files).toEqual(
      expect.arrayContaining([
        "data/pawukon-names.ts",
        ...PAGES.map((slug) => `content/docs/tools/${slug}.mdx`),
      ]),
    );
  });

  it.each(files)("hold in %s", (file) => {
    const text = readerText(file);
    for (const banned of BANNED) expect(text).not.toMatch(banned);
  });

  it("say on every page that a day begins at sunrise", () => {
    expect(SUNRISE_NOTE).toContain("begins at sunrise");
    const silent = PAGES.filter(
      (slug) =>
        !files.some(
          (file) =>
            file.includes(slug) && readerText(file).includes("SUNRISE_NOTE"),
        ),
    );
    expect(silent).toEqual([]);
  });

  it("hold in a chat starter for each page", () => {
    const pills = CHAT_STARTERS.filter((s) =>
      /Pawukon|Galungan|Balinese|TenWeeks/.test(s.widget),
    );
    expect(pills).toHaveLength(PAGES.length);
    for (const pill of pills) {
      for (const banned of BANNED) expect(pill.text).not.toMatch(banned);
    }
  });
});
