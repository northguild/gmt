/**
 * The words of the Nanakshahi tools and pages: the calendar is named by its year, no publishing
 * body is named, no calendar is called the right one, and the year of the other calendar stands
 * once on a page, with no day or month beside it.
 */
import { readerFiles, readerText } from "~/test/reader-text";
import { CALENDAR_INTRODUCTIONS } from "./calendar-introductions";
import { CHAT_STARTERS } from "./chat-constants";
import { DOX_TOOL_DOCS } from "./dox-tool-schemas";

const BANNED = [
  /Shiromani|SGPC|Gurdwara|Parbandhak|Purewal|committee/i,
  /\b(right|wrong|correct|incorrect|official|authentic|original|recommended) (calendar|rule|date)\b/i,
];

const MONTH =
  "(January|February|March|April|May|June|July|August|September|October|November|December)";
/** A day or a month directly beside 2010. */
const DATED = new RegExp(
  `(${MONTH}|\\b\\d{1,2})[ -]2010\\b|\\b2010(-\\d\\d| ${MONTH})`,
);
const ONCE = /since 2010/g;

/** What a reader reads: no Markdown link target and no `href`, whose addresses they do not. */
const read = (text: string): string =>
  text
    .replace(/\]\([^)]*\)/g, "]")
    .replace(/href[=:]\s*["'{][^"'}]*["'}]/g, "");

const expectClean = (text: string): void => {
  for (const banned of BANNED) expect(read(text)).not.toMatch(banned);
  expect(read(text)).not.toMatch(DATED);
};

/** The widget and tool names that carry the calendar. */
const TOOLS = /Nanakshahi|Where29February/;

const files = readerFiles(/nanakshahi|where-29-february/i);
const pages = files.filter((file) => file.startsWith("content/docs/tools/"));

const section = (file: string, from: string, to: string): string =>
  readerText(file).split(from)[1]!.split(to)[0]!;

const guide = section(
  "content/docs/guides/core-date-operations/calendar-systems.mdx",
  "## Nanakshahi dates",
  "\n## ",
);

describe("the words of the Nanakshahi tools", () => {
  it.each([
    "printed-nanakshahi-date-check",
    "nanakshahi-dates-across-years",
    "where-29-february-goes",
  ])("are read for the page of %s", (slug) => {
    expect(pages).toContain(`content/docs/tools/${slug}.mdx`);
  });

  it.each(files)("hold in %s", (file) => {
    expectClean(readerText(file));
    // The library's name stays off a widget; a page's own prose may hold it.
    if (!file.endsWith(".mdx")) {
      const strings = readerText(file).replace(/^import .*$/gm, "");
      expect(read(strings)).not.toMatch(/\bGMT\b/);
    }
  });

  it.each(pages)("name the other calendar once in %s", (file) => {
    expect(readerText(file).match(ONCE)).toHaveLength(1);
  });

  it("hold in the guide section and the introduction", () => {
    expectClean(guide);
    expectClean(CALENDAR_INTRODUCTIONS.nanakshahi);
    expect(guide.match(ONCE)).toHaveLength(1);
    expect(CALENDAR_INTRODUCTIONS.nanakshahi.match(ONCE)).toHaveLength(1);
  });

  it.each(["calendrical-converter", "calendrical-arithmetic-bench"])(
    "hold in the Nanakshahi paragraphs of %s",
    (slug) => {
      const paragraphs = readerText(`content/docs/tools/${slug}.mdx`)
        .split("\n\n")
        .filter((paragraph) => /Nanakshahi/.test(paragraph));
      expect(paragraphs.length).toBeGreaterThan(0);
      for (const paragraph of paragraphs) expectClean(paragraph);
    },
  );

  it("hold in the chat starters and tool docs", () => {
    const pills = CHAT_STARTERS.filter((s) => TOOLS.test(s.widget));
    const docs = DOX_TOOL_DOCS.filter((d) => TOOLS.test(d.name));
    expect(pills.length).toBeGreaterThan(0);
    expect(docs.length).toBeGreaterThan(0);
    for (const pill of pills) expectClean(pill.text);
    for (const { purpose, when, args } of docs) {
      expectClean([purpose, when, args].join(" "));
    }
  });
});
