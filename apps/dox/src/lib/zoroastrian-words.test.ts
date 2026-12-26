/**
 * The words of the Zoroastrian tools: no calendar is called the right one, no law or body is
 * named, the library is not named on screen, and the Fasli calendar is never taken for the Indian
 * revenue year of the same name.
 */
import { readerFiles, readerText } from "~/test/reader-text";
import { CHAT_STARTERS } from "./chat-constants";

const BANNED = [
  /\bGMT\b/,
  /\b(gazette|statute|legislation|panchayat|punchayet|anjuman|ministry|government|FEZANA|ZANC)\b/i,
];

/** Words that would call a calendar better than another. */
const VERDICT = /\b(right|wrong|correct|official|recommended)\b/i;

const files = readerFiles(
  /zoroastrian|one-?festival|days-?before-?new-?year|birthday-?by-?sunrise/i,
);

describe("the words of the Zoroastrian tools", () => {
  it("are read for the shared set", () => {
    expect(files).toContain("data/zoroastrian-calendar.ts");
  });

  it.each(files)("hold in %s", (file) => {
    const text = readerText(file);
    for (const banned of BANNED) expect(text).not.toMatch(banned);
    for (const sentence of text.split(/(?<=\.)\s+/)) {
      if (/\bcalendars?\b/i.test(sentence)) {
        expect(sentence).not.toMatch(VERDICT);
      }
      if (/revenue/i.test(sentence)) {
        expect(sentence).toMatch(/\b(different|not)\b/i);
      }
    }
  });

  it("hold in a chat starter", () => {
    const pills = CHAT_STARTERS.filter((pill) => /Zoroastrian/.test(pill.text));
    expect(pills.length).toBeGreaterThan(0);
    for (const pill of pills) {
      for (const banned of [...BANNED, VERDICT]) {
        expect(pill.text).not.toMatch(banned);
      }
    }
  });
});
