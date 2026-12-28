/**
 * The words of the Javanese tools and their shared notes: no screen text names the library or
 * calls a date lucky or a count official, Asapon is written before Aboge in a sentence that names
 * both, and each page carries the notes a reader needs.
 */
import { existsSync } from "node:fs";
import path from "node:path";
import { RULE_NOTE, SUNSET_NOTE } from "~/data/javanese-names";
import { readerFiles, readerText } from "~/test/reader-text";

const BANNED = [
  /\bGMT\b/,
  /\b(un)?lucky\b/i,
  /\bauspicious/i,
  /\bofficial/i,
  /\bgovernment/i,
];

/** Each tool's page, and whether it reads a kurup. */
const PAGES = [
  { slug: "javanese-month-starts", kurup: true },
  { slug: "eight-year-windu", kurup: true },
  { slug: "one-day-two-kurup", kurup: true },
  { slug: "weton-wheel", kurup: false },
];

const built = PAGES.filter(({ slug }) =>
  existsSync(
    path.resolve(import.meta.dirname, `../content/docs/tools/${slug}.mdx`),
  ),
);

const files = readerFiles(/javanese|kurup|windu|weton/i);

/** The order of the two names is judged within a sentence. */
const sentences = (text: string): string[] => text.split(/(?<=[.!?])\s+|\n/);

describe("the words of the Javanese tools", () => {
  it("are read from the shared files and each page", () => {
    expect(files).toEqual(
      expect.arrayContaining([
        "data/javanese-names.ts",
        ...built.map(({ slug }) => `content/docs/tools/${slug}.mdx`),
      ]),
    );
  });

  it.each(files)("hold in %s", (file) => {
    const text = readerText(file);
    for (const banned of BANNED) expect(text).not.toMatch(banned);
    const backwards = sentences(text).filter((s) =>
      /\bAboge\b.*\bAsapon\b/.test(s),
    );
    expect(backwards).toEqual([]);
  });

  it("say on every page that a day begins at sunset, and the rule where a count is read", () => {
    expect(SUNSET_NOTE).toContain("begins at sunset");
    expect(RULE_NOTE).toContain("fixed rule");
    const carries = (slug: string, note: string): boolean =>
      files.some(
        (file) => file.includes(slug) && readerText(file).includes(note),
      );
    const silent = built.filter(
      ({ slug, kurup }) =>
        !carries(slug, "SUNSET_NOTE") || (kurup && !carries(slug, "RULE_NOTE")),
    );
    expect(silent).toEqual([]);
  });
});
