/**
 * The words of India and Nepal, Day by Day: no body or institution is named, neither calendar is
 * called wrong, and the difference is not put down to sunrise alone.
 */
import { readerFiles, readerText } from "~/test/reader-text";
import { CHAT_STARTERS } from "./chat-constants";

const BANNED = [
  /\bGMT\b/,
  /\b(committee|government|ministry|court|department|institute|samiti|board) of\b/i,
  /Calendar Reform|Rashtriya|Positional Astronomy|Meghnad Saha|Panchanga Nirnayak/i,
  /\b(wrong|incorrect|mistaken|late|corrected|correction)\b/i,
  /\b(only|just) because of (the )?sunrise\b/i,
];

const files = readerFiles(/india-and-nepal-day-by-day/i);

describe("the words of India and Nepal, Day by Day", () => {
  it("are read for the tool's page", () => {
    expect(files).toContain(
      "content/docs/tools/india-and-nepal-day-by-day.mdx",
    );
  });

  it.each(files)("hold in %s", (file) => {
    const text = readerText(file);
    for (const banned of BANNED) expect(text).not.toMatch(banned);
  });

  it("hold in its chat starter", () => {
    const pills = CHAT_STARTERS.filter(
      (s) => s.widget === "showIndiaAndNepalDayByDay",
    );
    expect(pills).toHaveLength(1);
    for (const banned of BANNED) expect(pills[0]!.text).not.toMatch(banned);
  });
});
