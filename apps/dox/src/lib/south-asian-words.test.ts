/**
 * The words of the calendars of India and Nepal: the library goes unnamed on screen, no body or
 * person is named, and no calendar is called wrong.
 */
import { addDate } from "@northguild/gmt/plain/calculate";
import { formatDate } from "@northguild/gmt/plain/format";
import { NEPAL_LAST_PUBLISHED } from "~/data/nepal-evidence";
import { readerFiles, readerText } from "~/test/reader-text";
import { CALENDAR_INTRODUCTIONS } from "./calendar-introductions";

const BANNED = [
  /\bGMT\b/,
  /\b(committee|government|ministry|court|department|institute|samiti|board) of\b/i,
  /Calendar Reform|Rashtriya|Positional Astronomy|Meghnad Saha/i,
  /\b(wrong|incorrect|mistaken|late|corrected|correction)\b/i,
];

const GUIDE = "content/docs/guides/core-date-operations/calendar-systems.mdx";

const files = readerFiles(
  /bikram|hindu|nepal|lunisolar-reading|solar-month|solar-starts/i,
);

/** The guide's own section: the rest of the page is about other calendars. */
const guideSection = (): string =>
  /^## Calendars of India and Nepal$[\s\S]*?(?=^## )/m.exec(
    readerText(GUIDE),
  )?.[0] ?? "";

describe("the words of the calendars of India and Nepal", () => {
  it("are read for the calendars' data", () => {
    expect(files).toContain("data/hindu-calendars.ts");
    expect(files).toContain("data/nepal-calendars.ts");
    expect(guideSection()).toContain("Bikram Sambat");
  });

  it.each(files)("hold in %s", (file) => {
    const text = readerText(file);
    for (const banned of BANNED) expect(text).not.toMatch(banned);
  });

  it.each([
    "bikram-sambat",
    "hindu-lunisolar",
    "hindu-solar",
    "nepal-sambat",
  ] as const)("hold in the introduction of %s", (calendar) => {
    for (const banned of BANNED) {
      expect(CALENDAR_INTRODUCTIONS[calendar]).not.toMatch(banned);
    }
  });

  it("date the first prediction from the last published day", () => {
    const first = formatDate(
      addDate(NEPAL_LAST_PUBLISHED, { days: 1 }),
      "en-GB",
      { day: "numeric", month: "long", year: "numeric" },
    );
    const sentence = `every date from ${first} is a prediction`;
    for (const text of [
      CALENDAR_INTRODUCTIONS["bikram-sambat"],
      readerText("content/docs/tools/calendrical-converter.mdx"),
    ]) {
      expect(text.toLowerCase()).toContain(sentence.toLowerCase());
    }
  });

  it("hold in the guide's section, which links the four tools", () => {
    const text = guideSection();
    for (const banned of BANNED) expect(text).not.toMatch(banned);
    for (const tool of [
      "bikram-sambat-date-check",
      "india-and-nepal-day-by-day",
      "one-day-three-month-names",
      "when-each-solar-month-begins",
    ]) {
      expect(text).toContain(`/tools/${tool}/`);
    }
  });
});
