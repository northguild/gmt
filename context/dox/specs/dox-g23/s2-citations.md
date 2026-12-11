# Slice 2 · Per-claim citations on the existing cards and maps

**Agent:** `dox-builder`. All paths below are under `apps/dox/` unless stated. Read the
[index](./index.md) decisions and traps first.

## Goal

Every claim already on the page carries its own source link, next to the claim. Each claim is
worded as what its source found or said, and credited to that source. Law-based claims link a
research-file heading. The single "Sources" link under the national card goes.

## 1. One home for every link: `src/data/sunshine-protection-act-sources.ts` (new)

- `export const SOURCE = { … } as const satisfies Record<string, SourceLink>`, where
  `SourceLink = { text: string; href: string }`. `text` is descriptive link text that names the
  source (for example "the 2026 review in the European Journal of Epidemiology"). It is never
  "Sources" or "link", and never contains a word that the wording test bans.
- **Primary links:** every row of the [index source table](./index.md#authority-and-source-table-international-then-multinational-then-national-peers),
  plus tz `theory.html` for figure 6. Use the `https://doi.org/…` form for papers.
- **Research links:** one helper, `research(file, slug)`, built on one constant
  `RESEARCH_BASE = "https://github.com/northguild/gmt/blob/main/context/domination/research/us-permanent-daylight-time"`.
  The slugs are the GitHub slugs of the headings in `bodies.md` (1.1, 2.1, 2.2) and `us-law.md`
  (4.1, 4.1.1, 4.2, 4.3, 4.4), as literals.
- **Move the source ids here.** `SourceId` and the prose `SOURCES` record in
  `sunshine-protection-act-proposals.ts` move into this file, and the prose goes: each id maps to
  one `SOURCE` entry, so every fact is stated once. `SOURCES_URL` goes too; check that nothing
  else reads it.
- **Test** (`sunshine-protection-act-sources.test.ts`, no network):
  1. Every `research(...)` fragment equals `github-slugger`'s slug of a heading in that repo file,
     read with `readFileSync`.
  2. Every href is `https:`.
  3. No two entries share link text with different hrefs.
  4. Every entry has a reader: grep the data and kit files for the key.

## 2. Cards in `sunshine-protection-act-guidance.ts`

Add a `{ link, href }` part from `SOURCE` beside each claim. Keep the card ids, headings and
order, and keep each card's meaning.

| Card | Claim | Source |
| --- | --- | --- |
| `sunshine-notice` | A change reaches devices only after a tz release | tz-link |
| `sunshine-notice` | A year's notice | tz-link |
| `sunshine-notice` | Mexico 2022 and Chihuahua two days after | NEWS 2022f and `northamerica` |
| `sunshine-notice` | The proposal starts on the day it becomes law | research 4.1 |
| `sunshine-saved` | (none: it links the site's own tools) | — |
| `sunshine-neighbours` | Mexican border areas follow US rules | NEWS 2022f |
| `sunshine-neighbours` | `TIED_SENTENCE` | research 4.2 |
| `sunshine-neighbours` | Arizona | research 4.3 and `northamerica` |
| `sunshine-health` 1–2 | SRBR; 2026 review | their DOIs |
| `sunshine-health` 3 | Consultation | EC summertime page |
| `sunshine-health` 3 | "member states have not agreed" | research 2.1 |
| `sunshine-health` 4 | Joint letter | esrs.eu PDF |
| `sunshine-health` 5–6 | AASM; crash study | their DOIs |
| `sunshine-history` 1 | US 1974 | `northamerica` (what clocks did, as tz records it) |
| `sunshine-history` 2–3 | UK; Russia | `europe` |
| `sunshine-history` 4 | 2026 review | its DOI |

**Word each claim as its source's finding.** Write "The 2026 review … found …", not "Evidence
shows …". Keep the dated, tense-free form, and update the file's header comment to match.

**Fix the factual drift from the [corrections](../../../domination/research/us-permanent-daylight-time/corrections.md):**

- **UK (row 4).** Clocks stayed at +1 from 18 February 1968 to 31 October 1971.
- **Crash study (row 11).** "after the spring change", not tied to a week.
- **Chihuahua.** The state's clocks changed on 30 October 2022, two days after the law. Its
  border strip changed with 2022g. Keep the existing sentence true to that.

## 3. National cards and Proposals classes

### `infoCard` (`src/widgets/families/clockcheck/info-card.ts`)

`lines` becomes `readonly (readonly KeyPart[])[]` and is rendered with `partsHtml`. The
Sunshine mount is the only caller.

- Do not add a string-or-parts union.
- Update `info-card` tests.

### `NATIONAL.effects` and `OTHER_NATIONAL`

These become `KeyPart[][]`. Each line ends with its research link:

| Line | Research section |
| --- | --- |
| Effects 1–3 | 4.1 |
| Effects 4 (status) | 4.1 |
| Other national proposals | 4.1.1 |

Remove the `link({ href: SOURCES_URL, body: "Sources" })` paragraph from the mount.

### `usView` (`src/widgets/families/clockcheck/us-map.ts`), kit addition

`usView` gains `sources?: readonly KeyPart[]`. It renders one paragraph, `Sources: …`, under
the caption, in the caption style, at id `<scope>-sources`.

- **Today.** The IANA tz database (tz-link). The Worker computes the live state from the
  runtime's copy.
- **Proposals.** One link per legend class, in legend order, each labelled with the class words:

  | Class | Source |
  | --- | --- |
  | `daylight-if-allowed`, `daylight-conditional`, `no-position` | research 4.2 |
  | `standard-proposed` | research 4.4 |
  | `standard-all-year` | research 4.3 |
  | Navajo Nation | `northamerica` |

  Map the classes from the row `source` ids through `SOURCE`. Never retype the class words: use
  `PROPOSAL_WORDS`.

### The mount (`src/lib/sunshine-protection-act-mount.ts`)

Its net line count must not grow (it is over the 400-line rule already). Pass data in; add no
logic.

## Definition of done

- Every claim in the table above renders an `<a>` inside its own sentence or list item.
- **Test:** in `sunshine-protection-act-guidance.test.ts`, every `p` block and every `ol` item
  with a claim holds at least one link part. A short allow-list of claim-free blocks (the
  "See what…" line and `sunshine-saved`) is named by card id and block index.
- **Test:** `us-map.test.ts` renders `sources` and leaves the markup unchanged without it.
- The wording test still passes with the new text and link text.
- **Duplication pass:**
  - `rg -n "doi.org|data.iana.org|github.com/northguild/gmt/blob" src` matches only
    `sunshine-protection-act-sources.ts` (and tests that import it, not literals).
  - `rg -n "Sources\"" src/lib/sunshine-protection-act-mount.ts` is empty.
- `pnpm --filter @gmt/dox exec vitest run <changed tests>`, `pnpm dox:lint` and `pnpm dox:check`
  pass. Do not run the full gates here.
- No timers, listeners or pending work are added. Tests are synchronous renders.
