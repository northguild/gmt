import { builtSlide, builtSlides } from "../../../scripts/built-deck";
import { distDirOrSkip } from "../../../scripts/dist-dir";
import { filingKey, filings } from "~/data/upstream-filings";
import { libraryTotals } from "~/data/zone-probe";
import { gmtVersion } from "~/generated/versions";
import { filingFacts } from "~/lib/slides/filing";
import { CLOSING, QUOTES, downloadBars } from "./moment";
import { calendarExperiment } from "./calendars";
import {
  DATE_DAY,
  DATE_HOUR,
  GMT_JS,
  GMT_WORDS,
  WHAT_TEMPORAL,
} from "./content";
import { dateStack } from "./date-stack";
import { EDGE_CASES } from "./edge-cases";
import { OPENING } from "./opening";
import { positioningLines } from "./positioning";
import { WALL_PAGES } from "./wall";

/**
 * Deck 0 as built: its outline and the slides whose content the talk depends on. The rules every
 * deck keeps are in `scripts/slides-built.test.ts`. Needs a build; returns early without one and
 * throws under `DOX_DIST_REQUIRED`.
 */

/**
 * Slide ids in the order of the talk's outline (Deck 0, `context/dox/built/slides-deck0.md`). The order also holds
 * that `qa` comes right before `thanks`, which is the last slide of the talk, and the spares after.
 */
const OUTLINE = [
  "title",
  "audience",
  "date-hour",
  "date-day",
  "agent-answer",
  "moment",
  "hidden-bugs",
  "hidden-zones",
  "hidden-pipeline",
  "date-stack",
  "what-temporal",
  "experiment-gaps",
  "experiment-overlaps",
  "experiment-host",
  "experiment-odd",
  "experiment-calendars",
  "one-clock",
  "temporal",
  "what-gmt",
  "parity",
  "abort",
  "week-year",
  "years",
  "meiji",
  "indian",
  "day-off",
  "new-moon",
  "manila",
  "engines",
  "scoreboard",
  "gmt",
  "why-not-temporal",
  "why-gmt",
  "familiar",
  "beyond",
  "guards",
  "lint",
  "ask-dox",
  "page-tools",
  "qa",
  "thanks",
];

/** The spare, after `thanks`: no minutes, reached only by a jump. */
const SPARES = ["spare-size"];

/** Bug slides: one bug each, on one screen, with no press. */
const BUG_SLIDES = [
  "abort",
  "week-year",
  "years",
  "meiji",
  "indian",
  "day-off",
  "manila",
  "engines",
];

/** Deck 0's slides, or `null` without a build. */
function deck() {
  const dist = distDirOrSkip();
  return dist === null ? null : builtSlides(dist, "give-me-temporal");
}

describe("Deck 0's outline", () => {
  it("sends every shout the audience slide expects to a slide of the talk", () => {
    for (const { slide } of OPENING.shout.expected)
      expect(OUTLINE).toContain(slide);
  });
});

describe("Deck 0 in the built site", () => {
  it("has every slide of the outline once, in its order, then the spares", () => {
    const slides = deck();
    if (slides === null) return;
    expect(slides.map((s) => s.id)).toEqual([...OUTLINE, ...SPARES]);
    expect(slides.filter((s) => s.spare).map((s) => s.id)).toEqual(SPARES);
  });

  it("has a pane for each wall page, each with its library's measured count", () => {
    const slides = deck();
    if (slides === null) return;
    const figures = [
      ...builtSlide(slides, "one-clock").html.matchAll(
        /<figure\b[^>]*gmt-wall-figure[\s\S]*?<\/figure>/g,
      ),
    ];
    expect(figures).toHaveLength(WALL_PAGES.length);
    const totals = new Map(libraryTotals().map((t) => [t.id, t]));
    WALL_PAGES.forEach((page, i) => {
      const { wrong, total } = totals.get(page.id)!;
      expect(figures[i]![0]).toContain(`data-wall-pane="${page.id}"`);
      // A word break opportunity adds no text; every other tag stands for a space.
      const text = figures[i]![0].replace(/<wbr\b[^>]*>/g, "")
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ");
      expect(text).toContain(page.name);
      expect(text).toContain(
        `${wrong.toLocaleString("en")} wrong of ${total.toLocaleString("en")} zone answers`,
      );
    });
  });

  it("puts the zone experiments and then the calendars before the wall, on the venue's zone", () => {
    const slides = deck();
    if (slides === null) return;
    const ids = slides.map((s) => s.id);
    expect(ids.indexOf("experiment-host")).toBe(
      ids.indexOf("experiment-odd") - 1,
    );
    expect(ids.indexOf("experiment-calendars")).toBe(
      ids.indexOf("experiment-odd") + 1,
    );
    expect(ids.indexOf("experiment-calendars")).toBe(
      ids.indexOf("one-clock") - 1,
    );
    expect(builtSlide(slides, "experiment-gaps").place).toBe("Europe/Helsinki");
  });

  it("tabulates the calendars: a row per supporting library and one shared row, four columns each", () => {
    const slides = deck();
    if (slides === null) return;
    const { html } = builtSlide(slides, "experiment-calendars");
    const rows = [
      ...html.matchAll(/<tr\b[^>]*>(?:(?!<\/tr>)[\s\S])*<td\b[\s\S]*?<\/tr>/g),
    ].map((m) => m[0]);
    expect(rows).toHaveLength(calendarExperiment().rows.length);
    for (const row of rows) {
      expect(row.match(/<th\b/g)).toHaveLength(1);
      // The shared row is one cell across the four calendars, so count the columns cells span.
      const spans = [...row.matchAll(/<td\b[^>]*>/g)].map((m) =>
        Number(/colspan="(\d+)"/.exec(m[0])?.[1] ?? 1),
      );
      expect(spans.reduce((a, b) => a + b, 0)).toBe(4);
    }
  });

  it("shows the maintainers' quotes, a bar per recorded year and the closing line", () => {
    const slides = deck();
    if (slides === null) return;
    const text = builtSlide(slides, "moment")
      .html.replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ");
    for (const quote of QUOTES) {
      expect(text).toContain(quote.by);
      for (const said of quote.quoted) expect(text).toContain(said);
    }
    for (const bar of downloadBars()) expect(text).toContain(bar.value);
    expect(text).toContain(CLOSING);
  });

  it("opens what-gmt on the venue's time, with one press that spells out the three letters", () => {
    const slides = deck();
    if (slides === null) return;
    const { html } = builtSlide(slides, "what-gmt");
    expect([...html.matchAll(/data-build="(\d+)"/g)].map((m) => m[1])).toEqual([
      "1",
    ]);
    expect(html).toContain(GMT_WORDS.join(" "));
    for (const word of GMT_WORDS) expect(html).toContain(`>${word[0]}</span>`);
    expect(html).toContain("BBC World Service");
    expect(html).toContain(GMT_JS.intl.result);
    expect(html).toContain(GMT_JS.date.result);
  });

  it("says what Temporal is on one screen with no press, from the probe's own data", () => {
    const slides = deck();
    if (slides === null) return;
    const { html } = builtSlide(slides, "what-temporal");
    expect(html).not.toContain("data-build=");
    const text = html.replace(/<[^>]*>/g, "").replace(/&#x27;|&#39;/g, "'");
    expect(text).toContain(WHAT_TEMPORAL.lead);
    expect(text).toContain(WHAT_TEMPORAL.runs);
    expect(text).toContain("ZonedDateTime.from");
  });

  it("puts the three hidden-bugs slides right after moment, date-stack right after them, what-temporal right after date-stack, before the zone experiments, and what-gmt before the first bug", () => {
    const slides = deck();
    if (slides === null) return;
    const ids = slides.map((s) => s.id);
    expect(ids.indexOf("hidden-bugs")).toBe(ids.indexOf("moment") + 1);
    expect(ids.indexOf("hidden-zones")).toBe(ids.indexOf("hidden-bugs") + 1);
    expect(ids.indexOf("hidden-pipeline")).toBe(
      ids.indexOf("hidden-zones") + 1,
    );
    expect(ids.indexOf("date-stack")).toBe(ids.indexOf("hidden-pipeline") + 1);
    expect(ids.indexOf("what-temporal")).toBe(ids.indexOf("date-stack") + 1);
    expect(ids.indexOf("experiment-calendars")).toBe(
      ids.indexOf("experiment-odd") + 1,
    );
    expect(ids.indexOf("parity")).toBe(ids.indexOf("what-gmt") + 1);
    expect(ids.indexOf("parity")).toBe(ids.indexOf("abort") - 1);
  });

  it("kicks each edge case with its number out of the total", () => {
    const slides = deck();
    if (slides === null) return;
    const total = EDGE_CASES.length;
    EDGE_CASES.forEach((edge, i) => {
      expect(builtSlide(slides, edge.id).html).toContain(
        `Edge case ${i + 1} of ${total} · ${edge.topic}`,
      );
    });
  });

  it("lists the positioning claims on temporal, with no build to wait for and no library named", () => {
    const slides = deck();
    if (slides === null) return;
    const { html } = builtSlide(slides, "temporal");
    expect(html).not.toContain("data-build=");
    const text = html.replace(/<[^>]*>/g, "").replace(/&#x27;|&#39;/g, "'");
    for (const line of positioningLines()) {
      expect(text).toContain(line.claim.replaceAll("`", ""));
      if (line.evidence) expect(text).toContain(line.evidence);
    }
    expect(html).not.toMatch(
      /internationalized|temporal-polyfill|stand in|until every/i,
    );
  });

  it("asks Date for the skipped hour, then shows Date's wrong hour with no error", () => {
    const slides = deck();
    if (slides === null) return;
    const { html } = builtSlide(slides, "date-hour");
    expect(html).not.toMatch(/gmt-wall-figure"/);
    const text = html
      .replace(/<[^>]*>/g, "")
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, " ");
    expect(text).toContain("2027-03-28T03:30");
    expect(text).toContain(`${DATE_HOUR.result}. No error.`);
    expect(DATE_HOUR.result).not.toBe(DATE_HOUR.expected);
  });

  it("asks Date for the day of the month, and moves the camera to the zone that gets it wrong", () => {
    const slides = deck();
    if (slides === null) return;
    const { html } = builtSlide(slides, "date-day");
    expect(builtSlide(slides, "date-day").place).toBe(DATE_DAY.zone);
    expect(html).toContain(DATE_DAY.code.replace(/"/g, "&#x22;"));
    expect(DATE_DAY.result).not.toBe(DATE_DAY.expected);
  });

  it("draws the stack at once, with no build, naming every wall library once", () => {
    const slides = deck();
    if (slides === null) return;
    const { html } = builtSlide(slides, "date-stack");
    expect(html).not.toContain("data-build=");
    const names = [
      ...html.matchAll(
        /<li class="[^"]*gmt-dep-pillar[^"]*"[^>]*>\s*([^<]*?)\s*<span/g,
      ),
    ].map((m) => m[1]!);
    for (const page of WALL_PAGES)
      expect(names.filter((n) => n === page.name)).toHaveLength(1);
    for (const fault of dateStack().slab.faults)
      expect(html).toContain(fault.replace(/'/g, "&#39;"));
  });

  it("shows each bug slide whole, with no press", () => {
    const slides = deck();
    if (slides === null) return;
    for (const id of BUG_SLIDES) {
      const { html } = builtSlide(slides, id);
      expect(html, id).not.toContain("data-build=");
      expect(html, id).toContain("The bug");
    }
  });

  it("reads each bug slide as the bug, GMT's fix beside it, then the filings", () => {
    const slides = deck();
    if (slides === null) return;
    for (const id of BUG_SLIDES) {
      const { html } = builtSlide(slides, id);
      const bug = html.indexOf(">The bug<");
      const fix = html.indexOf(`GMT ${gmtVersion} on Node`);
      const evidence = html.search(/aria-label="The filings?"/);
      expect(bug, id).toBeGreaterThan(-1);
      expect(fix, id).toBeGreaterThan(bug);
      expect(evidence, id).toBeGreaterThan(fix);
    }
  });

  it("shows abort's crashing Intl code", () => {
    const slides = deck();
    if (slides === null) return;
    expect(builtSlide(slides, "abort").html).toContain("Intl.DateTimeFormat");
  });

  it("names a fix release on a receipt only when its filing has one", () => {
    const slides = deck();
    if (slides === null) return;
    for (const id of BUG_SLIDES) {
      const { html } = builtSlide(slides, id);
      const evidence = html.slice(html.search(/aria-label="The filings?"/));
      for (const f of filings) {
        const at = evidence.indexOf(`>${filingFacts(filingKey(f)).ref}<`);
        if (at === -1) continue;
        const receipt = evidence.slice(at, evidence.indexOf("</p>", at));
        expect(receipt.includes("Fixed in"), `${id}: ${filingKey(f)}`).toBe(
          f.fixedIn !== null,
        );
      }
    }
  });

  it("has four named QR codes on the thanks slide", () => {
    const slides = deck();
    if (slides === null) return;
    const codes = [
      ...builtSlide(slides, "thanks").html.matchAll(
        /<svg\b[^>]*role="img"[^>]*aria-label="([^"]*)"/g,
      ),
    ].map((m) => m[1]);
    expect(codes).toEqual(["LinkedIn", "NorthGuild", "GitHub", "Portfolio"]);
  });

  it("has every quoted agent answer filled", () => {
    const slides = deck();
    if (slides === null) return;
    const pending = slides.filter((s) => /data-quote="pending"/.test(s.html));
    // Fill `src/slides/give-me-temporal/quotes/agent-answer.json`, then record the run with
    // `cd scripts/zone-matrix && fnm exec --using=26 -- node agent-answer.mjs`.
    expect(pending.map((s) => s.id)).toEqual([]);
  });

  it("puts the new moon on its own slide, on the Moon, with no press", () => {
    const slides = deck();
    if (slides === null) return;
    const slide = builtSlide(slides, "new-moon");
    expect(slide.place).toBe("moon");
    expect(slide.html).not.toContain("data-build=");
    expect(slide.html).toContain("Why Chinese New Year is a day late");
    expect(slide.html).toContain("a day late, for any answer past midnight");
    const ids = slides.map((s) => s.id);
    expect(ids.indexOf("new-moon")).toBe(ids.indexOf("day-off") + 1);
  });
});
