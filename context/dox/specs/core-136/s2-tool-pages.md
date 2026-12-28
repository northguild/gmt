# Slice 2: openings, sources, limits and page furniture

Findings T4, T9, T10, T11, T12, T13, T15, T17. Paths are under `apps/dox/src/`.
**Shares files with** slice 1 (views), 3 (`moving-feasts`) and 4 (`content/docs/tools/*.mdx`): run after 1.

## 1. Say why a tool opens where it does (T4)

Each preset list gains `openingNote`, one sentence, printed by the tool's preset field. Two acceptable
reasons only: "Opens on the first calendar by name", or what the opening example shows.

| Tool | Do this |
| --- | --- |
| `eight-year-windu` | Show both kurup in the month table and calls, as its plates already do. If the layout cannot hold both, start with neither chosen. Remove the default at `lib/eight-year-windu.ts:47` and its copy at `-mount.ts:86` |
| `four-moon-days-planner` | Opens on the first calendar by name; print the note |
| `lunar-birthday`, `calendar-converter`, `lunar-new-year-finder` | Choose the opening example for what it shows (a birthday in a leap month, a date with an era) and say so |
| `almanac-year-grid`, `skipped-and-repeated-days`, `same-lunar-day` | Open on the first by name (Mongolian), or show both; print the note |

A tool where the caller must name a version or authority (crescent criterion, Maya correlation, Hindu
reckoning) opens on a worked example that says it is an example, or with nothing chosen.

## 2. One home for calendar facts: `data/calendar-facts.ts` (T9, B-F10)

One row per calendar GMT works in, keyed by the id type so `astro check` fails on a missing row:

```ts
interface CalendarFact {
  range: { first: string; last: string } | "all";
  region: CalendarTopicId;            // a calendars-* id from data/core-topics.ts
  references: readonly { title: string; href: string; checked: string }[];
  published: PublishedLimit | null;   // moved from the registry row
  limit?: "convert-only" | "caller-rule";
}
```

- Move the ranges here from `KURUP_RANGE`, `BAHAI_RANGE`, `CRESCENT_RANGE`, `KALACAKRA_RANGE`,
  `JAPANESE_RANGE`, `BURMESE_RANGE`, the three Southeast Asian ranges, `BIKRAM_SAMBAT_RANGE` and
  `NEPAL_SAMBAT_RANGE`. Registry `samples` read them. No second copy stays.
- Temporal rows with limits: `islamic-umalqura` 1300 to 1600 AH, `persian` 1206 to 1498 AP, `dangi` 1900 to
  2050. Confirm each against the library's JSDoc; if they differ, stop and report.
- `convert-only`: `maya` and `balinese-pawukon`. A test derives the same set from `GMT_MODULES` (no `add…`
  export) and fails when they differ. `caller-rule`: `islamic-crescent`.
- `references` come from the library's JSDoc and the re-checks, not from new research. Open each link
  once. `checked` says what was compared, such as "12 New Years, 2016 to 2021". A calendar whose reference
  cannot be opened gets the line "Computed by rule; no published table was opened." That is honest, so
  never pad it.

## 3. `EvidenceNote.astro`

On every page with a `calendars-*` topic, after the widget: "Checked against", then the linked titles and `checked` texts,
then the range. Titles only: no "official", no "approved". The Baháʼí and Javanese notes keep the wording
their exceptions allow. Plain list with a bottom border, no card. Add its renderer to `lib/mdx-jsx.ts` and
remove the hand-written source lines it replaces (galungan, nanakshahi).

## 4. One closing block (T12)

- Every one of these tools closes with `toolFooter`. Replace the nine hand-written blocks and the `callsSection` calls
  (lists in the audit under T12). `callsSection` then has one caller.
- The 20 tools with no onward links get one to three, chosen by the question the reader has next. The three
  Zoroastrian tools link each other.

## 5. Page furniture (T10, T11, T13)

- `ToolLayout.astro` prints one line, "How these calendars work", linking the guide section for the page's
  `topic`. The map from topic to anchor lives in `data/core-topics.ts`. Remove hand-written duplicates.
- Add "Worth trying" to `buddhist-year-check`, `four-moon-days-planner` and
  `holy-day-across-three-calendars`. Fold `## Month codes` in `waxing-and-waning-dates.mdx` into the text.
- `tools/lunar-birthday.mdx:3,23` and `tools/calendrical-converter.mdx`: describe the kind of calendar, or
  print the names from the list with a build-time expression. No typed list of names.
- Under the converter's picker, one generated line from `CALENDRICAL_OUTSIDE_REGISTRY`: "Not here, because
  they need more than a date:" and each name linked to its tool. A new `toolSlug` on that list gives
  the link.

## 6. CSS and chat ids (T15, T17)

- Compare `ten-weeks-side-by-side`, `weton-wheel`, `galungan-across-the-years`, `eight-year-windu` and
  `balinese-birthday` sheets. Move a rule block that appears twice to `widgets/families/`. If nothing
  repeats, leave them and say so in the hand-back.
- Chat ids stay as they are. Saved chats hold them, so close T17 with a comment beside the four rows in
  `components/ask/widget-registry.ts` saying why they differ from the page.

## Tests

- One table test over every page with a `calendars-*` topic: it has `EvidenceNote`, a guide link that
  resolves to an existing heading, at least one onward link, and "Worth trying".
- `data/calendar-facts.test.ts`: complete ids; `convert-only` matches the modules; each range end gives a
  date and the day past it gives `null` (sampled through the adapters).
- Each preset list with a chosen calendar has an `openingNote`.
- `mdx-jsx` test: the `.md` twin of one tool page contains its references.

## Acceptance

- [ ] No tool page types a calendar range or a list of calendar names.
- [ ] `eight-year-windu` shows no kurup as the default.
- [ ] Every reference link opened by hand once; dead ones replaced by their archived copy.
- [ ] Duplication pass: `/ui-standards` clean; `dox-tester` greps for range literals (`2205-03-20`,
      `2028-10-18`) outside `data/calendar-facts.ts` and presets, and for hand-built `data-disclosure` blocks.
