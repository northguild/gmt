/**
 * The words of One Day, Three Month Names: no body or institution is named, and no calendar or
 * almanac is called wrong.
 */
import { readerFiles, readerText } from "~/test/reader-text";
import { CHAT_STARTERS } from "./chat-constants";

const BANNED = [
  /\bGMT\b/,
  /\b(committee|government|ministry|court|department|institute|samiti|board) of\b/i,
  /Calendar Reform|Rashtriya|Positional Astronomy|Meghnad Saha/i,
  /\b(wrong|incorrect|mistaken|late|corrected|correction)\b/i,
];

const files = readerFiles(/one-day-three-month-names|hindu-calendars/i);

describe("the words of One Day, Three Month Names", () => {
  it("are read for the tool's page", () => {
    expect(files).toContain("content/docs/tools/one-day-three-month-names.mdx");
  });

  it.each(files)("hold in %s", (file) => {
    const text = readerText(file);
    for (const banned of BANNED) expect(text).not.toMatch(banned);
  });

  it("hold in its chat starter", () => {
    const pills = CHAT_STARTERS.filter(
      (s) => s.widget === "showOneDayThreeMonthNames",
    );
    expect(pills).toHaveLength(1);
    for (const banned of BANNED) expect(pills[0]!.text).not.toMatch(banned);
  });
});
