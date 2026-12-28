# Slice 8: the hero, the viewing pass and close-out

Owner's request 5, then the one full check of the story. Paths are under `apps/dox/src/`.
**Last slice.** Its link target `/compare/#calendars` comes from slice 7.

## 1. The sentence is one value

The value is `hero.tagline` in `content/docs/index.mdx:7`. Nothing else types it.

**The owner's choice:** "The most tested date and time library for JavaScript. Time zones, transport and the
world's calendars." It is settled; do not reword it.

What the evidence covers ([library-survey.md](../../../domination/research/CORE-136/library-survey.md)): the tests of six
other libraries were counted, and GMT's count is about ten times the next. Text beside a test figure
therefore names the libraries measured. The calendar claim is made on `/compare` and `/why-gmt`, in these words:
"date arithmetic in more calendars than any other library we found" (35 systems; the next, ICU4X, does 16).
Never "more calendars than any other library" without "date arithmetic": `calendariale` converts to more.

## 2. Every place that says it

| Place | Today | Do this |
| --- | --- | --- |
| `content/docs/index.mdx:7` | "The most tested and most precise date and time library for JavaScript. Typed functions from time zones to transport." | the chosen sentence |
| `lib/og-cards.ts:10-12` `SITE_CARD_LINE` | its first sentence, retyped | delete the constant; `ogCards(docs)` reads the home entry's `hero.tagline` through one pure function, `siteCardLine(tagline)`, that takes the first sentence. `OgDocEntry` gains the optional field |
| `scripts/build-social-preview.ts:21,26`, `scripts/share-preview.test.ts:4,180`, `lib/og-cards.test.ts:2,21`, `lib/og-art.test.ts:12,86,92-95` | import the constant | read the frontmatter of `index.mdx` with the same function |
| `apps/dox/assets/share/github-social-preview.png`, `og-default-1200x630.png` | drawn images with the old line | `pnpm --filter dox run social-preview`, look at both, then **the owner uploads the first one to GitHub by hand** |
| `slides/give-me-temporal/Deck0.astro:449`, "Everything the others do, tested harder" | a comparison with the measured libraries, backed by its figures | leave |
| `content/docs/tools/losar-and-tsagaan-sar.mdx:33`, "better tested" | another subject | leave |

READMEs, the npm description, `context7.json`, `llms.txt` and the other slides do not say it. Grep again when
building: `grep -rni "most tested\|most precise" --include=*.{ts,mdx,md,astro,json,mjs}` over the repo.
`context/dox/specs/dox-g2/s2-hero-space.md:25` quotes the old line; correct the quote if that spec still exists.

**Fit.** The sentence pair is about 100 characters. The hero tagline is capped at 50ch, so three lines; check it
clears the globe at 390px and 1440px. The share card must fit the first sentence at a readable size; the
layout test in `og-art.test.ts` must cover the real line. If it does not fit, stop and report; do not write a
second, shorter sentence.

**Limits near the claim.** Under the hero lead (`HeroCopy.astro`) put one small line: "{withArithmetic}
calendars with date arithmetic. [Which ones, and their limits](/compare/#calendars)". It is generated, so
the hero and the counts cannot disagree.

## 3. The rest of the home page

- "World calendars" card: "{total} calendar systems besides the Gregorian, {withArithmetic} with date
  arithmetic", linked to `/compare/#calendars`. Replaces "Hebrew, Islamic, Japanese, Persian and more."
- "Built on the standards" lead: "Published standards decide every answer, and each calendar names its published
  reference, not a library's own idea."
- "Tested and precise" keeps its heading; its cards have figures. "Zero known bugs" stays only if true on the
  day.
- **Site description:** the same sentence is typed at `index.mdx:3`, `astro.config.mjs:170`,
  `route-data.ts:35` and in `packages/gmt/package.json`. The library slice adds "calendars" after "DST".
  `astro.config.mjs` and `route-data.ts` then read it from the package; `index.mdx` keeps its text and a test
  holds it equal.

## 4. Viewing pass

No page of this story has been seen in a browser. Use the owner's own steps:

1. Tell the owner before building the library: his open tools break during it. Build it once.
2. `pnpm dox:dev`, then `http://localhost:4321/gmt/`. It takes the chat Worker too; `pnpm dox:dev:site` is
   the site alone.
3. At **390px** and **1440px**, dark and light, look at: the home page, `/upstream/`, `/why-gmt/`,
   `/compare/#calendars`, the calendar guide, and these tools: `calendrical-converter`, `lunar-birthday`,
   `eight-year-windu`, `four-moon-days-planner`, `moving-feasts`, `nineteen-day-year`,
   `holiday-rule-builder`, `one-festival-three-dates`.
4. Check: figures of /upstream and the hero's limits line are above the fold; no sideways page scroll; nothing
   jumps while stepping calendars; pickers are alphabetical with the hint; amber only on refused text; no
   left-edge accent; the slide's new line fits (look at it, do not run `slides-check`).
5. Read /upstream and /why-gmt from top to bottom. Fix what reads badly.
6. Then the owner looks at the same pages.

If no browser tool is available, say so and ask the owner to do steps 3 to 5. Do not report the pass as done.

## 5. One gate run, once

After the viewing pass, in this order: `pnpm --filter dox gates`, `pnpm run validate`, then `dox-tester` over
the whole diff with every slice's acceptance list. At most two builder and tester rounds.

## 6. Close-out

- `context/dox/built/`, present tense, no history: `tier-2-calendrical.md` and `tier-2-tools.md` (names, order,
  facts, evidence, closing block), `tier-2-javanese.md` (both kurup at opening),
  `tier-2-south-asian.md` and any other file that quotes a changed month code, label or sentence (grep them), `tier-0-1-generator.md`
  (upstream data, compare calendars, survey list), `tier-0-1-site.md` (why-gmt example, tagline as one
  value), `slides-deck0.md` (the generated calendar line).
- An empty changeset for the Dox part. The library part carries its own bump.
- `finalizer` deletes this folder and its line in `context/dox/specs/index.md`.

## Acceptance

- [ ] The sentence appears once in the source, and a test proves the card line comes from it.
- [ ] The hero reads exactly as the owner's choice in section 1.
- [ ] Every row of the finding map in [index.md](./index.md) is closed, or answered with a source.
- [ ] Duplication pass over the whole diff: `/ui-standards` clean; no calendar name, range or count typed twice.
