/**
 * No text a reader sees on the three rokuyō tools calls a day lucky or unlucky, or picks one.
 * The chat tool docs are left out: they state the rule to the model in those words.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { CHAT_STARTERS } from "./chat-constants";

const SRC = path.resolve(import.meta.dirname, "..");
const TOOL = /rokuyo|winter-?2033|resolution-plates|japanese-lunisolar/i;
const BANNED = /\b(un)?lucky\b|\bauspicious\b|\bbest day\b/i;

const files = readdirSync(SRC, { recursive: true, encoding: "utf8" })
  .filter(
    (file) =>
      TOOL.test(file) &&
      /\.(ts|astro|mdx)$/.test(file) &&
      !file.includes(".test.") &&
      !file.startsWith("content/docs/reference") &&
      !file.startsWith("generated"),
  )
  .sort();

/** A source file without its comments: what is left holds every string it puts on screen. */
const readerText = (file: string): string =>
  readFileSync(path.join(SRC, file), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");

describe("the words of the rokuyō tools", () => {
  it.each(["rokuyo-calendar", "rokuyo-day-finder", "winter-2033-split"])(
    "are read for %s, page included",
    (slug) => {
      expect(files).toContain(path.join("content/docs/tools", `${slug}.mdx`));
    },
  );

  it.each(files)("call no day lucky or unlucky in %s", (file) => {
    expect(readerText(file)).not.toMatch(BANNED);
  });

  it("call no day lucky or unlucky in a chat starter", () => {
    const pills = CHAT_STARTERS.filter((s) =>
      /Rokuyo|Winter2033/.test(s.widget),
    );
    expect(pills.length).toBeGreaterThan(0);
    for (const pill of pills) expect(pill.text).not.toMatch(BANNED);
  });
});
