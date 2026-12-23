/**
 * The words of the Bangla tools: the calendar is called Bangla, no rule is called the right one,
 * and no page cites a gazette.
 */
import { readerFiles, readerText } from "~/test/reader-text";
import { CHAT_STARTERS } from "./chat-constants";

const BANNED = [
  /\bgazette\b/i,
  /\bnotice no\b/i,
  /dpp\.gov\.bd/i,
  /\b(right|wrong|correct|official|recommended) rule\b/i,
];

const files = readerFiles(/bangla|rule-plates/i);

describe("the words of the Bangla tools", () => {
  it("are read for the tool's page", () => {
    expect(files).toContain("content/docs/tools/bangla-rule-split.mdx");
  });

  it.each(files)("hold in %s", (file) => {
    const text = readerText(file);
    for (const banned of BANNED) expect(text).not.toMatch(banned);
    // "Bengali calendar" is West Bengal's: it is written only beside that name.
    for (const sentence of text.split(/(?<=\.)\s+/)) {
      if (/Bengali calendar/i.test(sentence)) {
        expect(sentence).toContain("West Bengal");
      }
    }
  });

  it("hold in a chat starter", () => {
    const pills = CHAT_STARTERS.filter((s) => /Bangla/.test(s.widget));
    expect(pills.length).toBeGreaterThan(0);
    for (const pill of pills) {
      expect(pill.text).not.toMatch(/Bengali calendar/i);
      for (const banned of BANNED) expect(pill.text).not.toMatch(banned);
    }
  });
});
