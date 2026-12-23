# Slice 4 — Oracle rows and the harness hook

## Harness change (`src/test/computedCalendar/oracle.ts`)

`isSuccessor` knows only day + 1, a month starting at 1, a leap month after its namesake and a year
starting at `M01`. These calendars break all four. Let `CalendarOracleCore` carry an optional
`isSuccessor(previous, next)`; `scanProblems` uses it when present and today's rule otherwise. Other
calendars do not set it. Test both paths in `oracle.test.ts`, with a wrong successor caught.

The successor both new cores pass:

- Same month: number + 1; or number + 2 (one skipped); or same number, `"first"` then `"second"`.
- New month: previous printed 29 or 30, next prints 1 or 2.
- Month order: `Mnn` → `M(nn+1)` or `M(nn+1)L`; `MnnL` → `Mnn`; year + 1 at `M01` or `M01L`.

`tibetanCore.ts` and `mongolianCore.ts` mirror `burmeseCore.ts`. Fields: `year`, `monthCode`, `day`,
`repeatedDay`. Ranges start at `1447-01-26` and `1747-02-10`, written out, not read from the core.

`checkedAgainst` for every row: Janson's formulas (kind `formula`). CC Tibetan is a second formula
source for the Tibetan rows. It uses the exact moon step and marks the second repeated day as the
leap one, so cite it only for days where the two moon steps agree.

## Tibetan rows

All compared with the rule during planning. "Published" and "formula" are the oracle's `kind`:
Janson's tables and Henning's archive are calculated, so they are `formula`, never `published`.

| Source | Rows | Result |
| --- | --- | --- |
| Janson §1, Table 1, New Year 1927–2046 (formula) | 120 New Years | all equal |
| Janson §A.13, leap months 2000–2020 (formula) | 8 | all equal |
| Janson §A.13, days repeated and skipped in 2012 (formula) | 12 months | all equal |
| Published: almanac scan attached to ICU-22275, `M09` 2003 | 2003-10-26 to 11-14 | all equal |
| Published: FPMT Tibetan calendar, `fpmt.org/resources/calendar/<year>/<Month>.php`, 2022–2026 | 1,826 days | 1,823 equal |
| Henning, archive `calendar/tdata/pl_<year>.txt` (formula, exact moon step), eleven years sampled from 1450 to 2006 | every day of each | all equal but one day in 1977 and one in 2006, both at the fork below |

Pick rows: New Year 1927-03-04, 1954-02-04, 1992-03-05, 2000-02-06 (`M01L`), 2024-02-10, 2025-02-28,
2026-02-18, 2046-02-06; the 2003 and 2025 repeated and skipped days of [slice 2](2-convert-and-build.md);
leap months 2002:10, 2005:6, 2008:3, 2010:11, 2013:8, 2016:4, 2021:9, 2024:6; one Henning row each
from 1450, 1600, 1800 and 1900 (his dates before 1582-10-15 are Julian; convert them).

2012, `-n` skipped, plain repeated: m1 5,-19; m2 9,-12,-25,27; m3 -17; m4 3,-10; m5 -13,29; m6 -6;
m7 -9,25; m8 -1; m9 -5,20,-29; m10 none; m11 -3,13,-27; m12 17,-21.

### The moon-step fork

| Date | 1/28 (GMT) | Exact step |
| --- | --- | --- |
| `2001-02-10` | `M12` 17 (18 skipped) | `M12` 18 (17 skipped) |
| `2006-05-10` | `M03` 13 first | `M03` 12 second |
| `2025-11-19` | `M09` 30 first | `M09` 29 second |

FPMT prints the 1/28 form in November 2025: 19 and 20 November are both 30. That is the deciding
row. Both columns are from the formula. Henning's archive prints 12 on `2006-05-10`, as its exact
step does; that row carries `agrees: false` for him, with the step named in the note.

### Rows where a published source disagrees

These are known differences from a published almanac. Each is an ordinary, passing row in
`tibetanRows.ts`: `fields` holds what the rule gives, FPMT is a source with `agrees: false`, and the
note says what FPMT prints. No skipped, `todo` or expected-failure test. In each, the lunar day in
dispute ends within 75 minutes of the start of the day. The cause was not found, and the note says so.

| Date | FPMT prints | Rule gives |
| --- | --- | --- |
| `2022-12-03` | 10 (11 skipped) | 11 (10 skipped) |
| `2023-11-09` | 27 (27 repeated) | 26 second |
| `2024-12-08` | 7 (8 skipped) | 8 (7 skipped) |

## Mongolian rows

| Source | Rows | Result |
| --- | --- | --- |
| Janson §A.13, New Year 2000–2030 (formula) | 31 | all equal |
| Published: Mongolian Wikipedia, first list of Tsagaan Sar dates, 1989–2026 | 38 | 37 equal; 2026 below |
| Gandantegchinlen announcement, `news.mn/r/2777871/` | New Year 2025 is 1 March | equal |
| Montsame, `montsame.mn/mn/read/360128` (headline only read) | 1 March 2025 is day 2 of the month | equal |
| `medee.news`, Tsagaan Sar 2026 | 18 February 2026 | equal |
| `news.mn/r/2831716/` | 21 November 2025 is `M10` 1 | equal |
| `ubn.mn/p/68150`, `eguur.mn/543061/` | 2 November 2024 is `M10` 1 | equal |
| Janson §A.3 footnote, citing Atwood p. 240 | 1992-02-12 is `M01` 9 | equal |
| Janson §A.13, leap months 2000–2020 (formula) | 8 | all equal |
| Janson §A.13, days repeated and skipped in 2012 (formula) | 12 months | all equal |

Pick rows: New Year 1989-02-07, 2000-02-06, 2003-02-02, 2006-01-30 (`M01L`), 2014-01-31,
2022-02-02, 2025-03-01 (day 2), 2026-02-18; `M10` 1 in 2024 and 2025; 1992-02-12; leap months 2000:8,
2003:4, 2008:9, 2011:6, 2016:11, 2019:7, 2022:4, 2024:12.

Years where the two calendars start a month apart, so a swap of constants shows: 2003, 2006, 2011,
2014, 2022.

2012: m1 4,-20; m2 8,-13; m3 -17; m4 2,-11; m5 -14,28; m6 -6; m7 -9,25; m8 -2; m9 -6,20,-29;
m10 none; m11 -4,12,-28; m12 15,-22.

Disagreement row: 2026-02-18, where the Wikipedia list prints 17 February. Janson and a Mongolian
news report agree with the rule. Holiday sites give other dates for `M10` 1 in 2022, 2024 and 2025; the
Mongolian press contradicts them for 2024 and 2025. Do not use them as sources.

The press rows above are `published`. Janson §A.3 also reports, unread by us: a Mongolian newspaper's
New Years for 1896–2013 all agree with this rule; a second, contradictory list on Mongolian Wikipedia
does not; and the day numbers of one news site for 2011–2013 mostly agree but contain plain errors.

## What the rows cannot show

State these at the top of `tibetanRows.ts` and `mongolianRows.ts`.

- **Tibetan.** The earliest printed almanac compared is from 2003. No printed almanac from before 2003
  was checked. The starting values of the 1681, 1687 and 1927 texts, as Henning gives them, equal
  ours; his archive back to 1450 agrees but is calculated.
- **Mongolian.** No printed day-by-day almanac was found. The evidence is New Years 1989–2026, the
  few dated days above and Janson's tables.
- **Mongolian moon step.** The two values give the same result on every Mongolian row here, so the
  rows do not test the choice. From 1989 to 2030 they part in `M02` 1990, `M02` 2006, `M06` 2013
  and `M08` 2024.
