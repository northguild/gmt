---
story: CORE-136
issue: 674
status: approved
---

# CORE-136 (Dox): the calendar pages, checked and brought up to date

Fixes to the calendar tool pages (every page with `topic: calendars-*`), the calendar guide, `/upstream`, `/why-gmt`, `/compare`, the
hero and one slide. **No new tool, no new gate, no new measuring script.** All of it lands in the
story's one PR, as phases. Evidence:
[dox-audit.md](../../../domination/research/CORE-136/dox-audit.md),
[library-survey.md](../../../domination/research/CORE-136/library-survey.md),
[recheck-a.md](../../../domination/research/CORE-136/recheck-a.md),
[recheck-b-c.md](../../../domination/research/CORE-136/recheck-b-c.md).

**No page has been seen in a browser.** Every statement about folds and wrapping is a target that
slice 8 checks.

## Slices, in build order

| # | Slice | What the reader gets | Waits for | Same files as |
| --- | --- | --- | --- | --- |
| 1 | [Names, order and shared texts](./s1-names-order-texts.md) | One name per calendar, alphabetical lists that say so, one sentence per kind of "no answer" | nothing | 2, 3 (tool views); 7 (`calendar-coverage.ts`) |
| 2 | [Tool pages](./s2-tool-pages.md) | A reason for each opening, a source, the limits, onward links and the guide on every page | 1 | 1, 3, 4 (`tools/*.mdx`) |
| 3 | [Follow the library](./s3-follow-library.md) | The tools show the library's corrected answers; `moving-feasts` is split | 1, 2 and the library slices | 1, 2 |
| 4 | [Wording](./s4-wording.md) | The guide, tools, chat and one slide say what is true | 2; 3 for the guide's month codes | 2 (`tools/*.mdx`), 3 (guide, `calendar-introductions.ts`) |
| 5 | [/upstream](./s5-upstream.md) | Figures above the fold, cards, one list of engine bugs from data | nothing; can run beside 1 to 4 | 6 (`FigureTiles`), 6 and 7 (`mdx-jsx.ts`) |
| 6 | [/why-gmt](./s6-why-gmt.md) | A live calendar example near the top | 1, 3, 5 | 5, 7 |
| 7 | [/compare calendars](./s7-compare.md) | Calendar by library, with the limits of each GMT calendar | 1, 2, and the last library change | 6 (`calendar-coverage.ts`, `mdx-jsx.ts`) |
| 8 | [Hero, viewing pass, close-out](./s8-hero-and-close.md) | One approved sentence everywhere, then the final checks | 1 to 7 | 7 (its anchor) |

Per slice `dox-builder` runs only its own tests, `oxfmt --check`, lint and `astro check`. The full
[gates](../../built/tier-6-runbooks.md#run-the-gates), `pnpm run validate` and `dox-tester` run
**once**, in slice 8. Never run `slides-check` or `table-fit` locally.

## Finding to slice

| Finding | Slice | Finding | Slice |
| --- | --- | --- | --- |
| T1 raw ids in pickers | 1 | T14 `moving-feasts` split | 3 |
| T2 several names | 1 | T15 heavy CSS | 2 |
| T3 list order | 1 | T16 presets folder | 1 |
| T4 unexplained openings | 2 | T17 chat ids | 2 |
| T5 amber for out of range | 1 | A1, A2 month codes; A5; A6; A7, B-F3, B-F4 | 3 |
| T6 range sentence | 1 | A9, A10, C-F1, C-F8, C-F18, C-F19 | 4 |
| T7 refused sentence | 1 | A11 pancawara, pasaran | 4 |
| T8 retyped texts | 1 | B-F1, B-F2 computus | 3 |
| T9 sources | 2 | B-F5, B-F6, B-F9, B-F10, B-F11 | 4 (text), 3 (callers) |
| T10 stale page text | 2 | C-F3, C-F4, C-F5, C-F9, C-F11 | 4 |
| T11 converter's omissions | 2 | C-F13, C-F14, C-F16, C-F17 | 4 |
| T12 closing block | 2 | C-F12 | library only; the site already names the regions |
| T13 page furniture | 2 | C-F6, C-F7, C-F10, C-F15, B-F7 | library only |
| | | B-F8 callers | 3 |

A4 is not a defect (recheck-a §3). A8 and B-F7 keep every library name.

## Reuse

| Existing piece | Used for |
| --- | --- |
| `lib/calendar-tool-mount.ts`, `widgets/families/holiday/signal-plates.ts`, `widgets/families/yearly/calls-frame.ts`, converter adapters | the /why-gmt example (6), `moving-feasts` (3) |
| `widgets/families/calendrical/tool-footer.ts` | every tool's closing block (2) |
| `components/WhyGmtFigures.astro` | becomes `FigureTiles.astro` (5) |
| `lib/upstream-badges.ts`, `upstream-status.ts`, `upstream-summary.ts`, `UpstreamFilingRefs.astro` | the cards (5) |
| `lib/library-compare-tables.ts` and its text twin | the calendar table (7) |
| `lib/published-limit.ts`, the `*_RANGE` constants in `data/` | evidence and ranges (2) |

| New shared piece | Home | Interface | Slice |
| --- | --- | --- | --- |
| `CALENDARS` list, `byLabel` | `lib/calendar-systems.ts` | `readonly { id; label }[]`; `byLabel(rows)` sorts any labelled list | 1 |
| `rangeSentence`, `refusedSentence`, `SIGNAL_TEXT` | `lib/calendrical-text.ts` | `(first, last) => string`, `(what) => string`, a constant | 1 |
| `CALENDAR_FACTS` | `data/calendar-facts.ts` | per id: `range`, `region`, `references`, `limit`, `published` | 2 |
| `EvidenceNote.astro` | `components/` | `calendars: readonly CalendarId[]` | 2 |
| `FigureTiles.astro` | `components/` | `figures: readonly { value; label; href? }[]`, `label` | 5 |
| `UpstreamCard.astro`, `EngineBugs.astro` | `components/` | one filing; no props | 5 |
| `CalendarLimits.astro` | `components/` | no props; prints the limits from `CALENDAR_FACTS` | 6 |

**Second-instance test.** The next calendar GMT ships adds one `calendrical-calendars.ts` row (or one
`CALENDRICAL_OUTSIDE_REGISTRY` name), one `CALENDAR_FACTS` row and its tool folder. Pickers, the
/why-gmt example, the counts, the limits, the /compare table and the converter's line change with no
edit. The next upstream filing is one JSON entry. If a slice needs more than that, its design is wrong.

## Rules that bind every slice

- **Neutral order.** A list of calendars is alphabetical by the name shown, and says so. One
  calendar's own versions keep their order when they all show at once.
- **No unexplained choice.** A tool opens on a version or calendar only with its reason on screen.
- **Counts are generated**, and a count sits beside its limits or a link to them (slice 6).
- **The UI names no body**, with the exceptions in [built/index.md](../../built/index.md): references
  are linked titles, never "approved by" or "official". No statute, decree or docket.
- **Cards:** full bevelled border (`corner-shape: bevel`) or a bottom border. Never a coloured left
  edge as the only accent. No wall of equal cards.
- **Readouts hold still:** reserved widths, tabular figures, no wrap, and a bounding-box test.
- **Amber is refused text only.** Outside the range is "no date in this calendar" in plain ink.
- **Tests own their timers and listeners:** each mount test aborts its signal in `afterEach`, uses a
  controlled clock and never sleeps in real time.
- **Each new `.astro` figure used in MDX needs a renderer in `lib/mdx-jsx.ts`**, or it vanishes from the
  `.md` pages, `llms.txt` and the chat corpus.
- Module barrels only. Time comes from gmt functions, never `Date.now`.

## Needs from the library (`packages/gmt`, the architect's spec)

1. Final signatures: `reckoning` in the Hindu lunisolar add, subtract and diff; `computus` required and
   spelled `gregory`; the holiday-rule kind for computed calendars.
2. `M19` and `M20` for Baháʼí; a leap month coded for the month it follows, in every calendar; Temporal's core fields on every result.
3. `parse…WithPattern` returning `""` for an unnamed non-Gregorian calendar, and JSDoc to match.
4. JSDoc that names each calendar's references and range, which `CALENDAR_FACTS` copies.
5. `packages/gmt/package.json` `description` with "calendars" added after "DST".
6. `packages/gmt/skills/…/computed-calendars.md` fixed for the same findings as slice 4.

## Decisions

| Question | Answer |
| --- | --- |
| Label for `dangi` | "Dangi (Korean)". CLDR's English name for the type is "Dangi" ([en.xml](https://github.com/unicode-org/cldr/blob/main/common/main/en.xml)) and its description is "Traditional Korean calendar" ([calendar.xml](https://github.com/unicode-org/cldr/blob/main/common/bcp47/calendar.xml)). Koreans call it 음력, "lunar calendar", as [Korea's public astronomy site](https://astro.kasi.re.kr/life/pageView/8) does, so the guide gives that word once |
| Engine bugs we have not reported | Shown, marked "not reported by us" |
| Opening calendar on /why-gmt | A different one each day |
| Islamic calendar names | Keep "Islamic (…)", because the ids are `islamic-*`, and say once in the guide that CLDR now writes "Hijri" |
| Tagline | "The most tested date and time library for JavaScript. Time zones, transport and the world's calendars." (owner's choice) |

## Definition of done (story)

Every row of the finding map is closed or answered with a source; slice 8's viewing pass is done by
hand at both widths; the hero carries the owner's sentence; one gate run and one `validate` are
green; `context/dox/built/` describes what is built; an empty changeset covers the Dox part.
