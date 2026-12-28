# Slice 1: one place for the leap month, plain codes for Baháʼí

Findings A1, A2. Paths are under `packages/gmt/`. **Blocks** 2, 3 and 9 (same files). Test first.

## Rules

| Rule | Source |
| --- | --- |
| A leap month's code is `Mpp` + `L`, where `p` is the number of the common month it is inserted **after**. One before month 1 is `M00L` | [Intl Era and Month Code §4.1.14](https://tc39.es/proposal-intl-era-monthcode/#sup-temporal-calendar-date-records), `[[MonthCode]]` row and its Note |
| Codes sort `Mnn`, `MnnL`, then the next number | [§4.1.7 MonthCodeToOrdinal](https://tc39.es/proposal-intl-era-monthcode/#MonthCodeToOrdinal) |
| `overflow: "constrain"` on a leap month the year lacks gives the **following** common month: `MnnL` to `M(nn+1)`, `M00L` to `M01` | [§4.1.6 ConstrainMonthCode](https://tc39.es/proposal-intl-era-monthcode/#ConstrainMonthCode), Table 3 `skip-forward`, the Hebrew row. GMT rule for these four calendars: the leap month shares its name with the month after it, as Adar I does with Adar, so an anniversary keeps its month name and every result date stays as it is today |
| A month that occurs every year takes a plain code, no `L` | §4.1.14, same row (`L` is for a leap month); owner's decision for the numbers |

`M12L` cannot occur in these four calendars: a leap month closing a year is `M00L` of the next year.
The parser still reads `M12L` as a well-formed code; the year then lacks it.

## A1: Tibetan, Mongolian, Nepal Sambat, Hindu lunisolar

Only labels change. No day moves, no arithmetic result changes, and the packed table in
`src/internal/lunisolar/tithiMonthTable.ts` stays as it is (its leap digit holds the number of the
common month that follows; say so in a comment there).

- `src/internal/computedCalendar/monthCode.ts`: `readMonthCode` accepts `00` only with `L`. Delete
  `leapFirstMonthCodeKey` and its test; `monthCodeKey` (`2n + leap`) serves every calendar. Keep the
  `monthCodeKey` **member** of the `ComputedCalendar` contract: slice 2 needs its own.
- `src/internal/computedCalendar/kalacakra.ts`: `fieldsAt`, `ordinalOfMonthCode`, the header comment. The
  `parts.number > 12` test must also reject a leap `12` and accept a leap `0`.
- `src/internal/computedCalendar/tithiMonths.ts` (`monthCodeAt`, `monthsNumbered`, `ordinalOfMonthCode`),
  `hinduLunisolar.ts` (`labelMonthCode`, `gridMonth`, `kartikadiStart`), `nepalSambat.ts`.
- All three Hindu reckonings write one leap code. In `vikram-purnimanta` the leap month sits inside the
  common month after it: krishna of `M05`, then both halves of `M04L`, then shukla of `M05`.
- Type docs `src/types/{tibetan,mongolian,nepal-sambat,hindu-lunisolar}-calendar-date.ts` and the JSDoc of the
  12 add/subtract/diff files and 8 build/convert files under `src/calendrical/{tibetan,mongolian,nepal-sambat,hindu-lunisolar}`:
  correct every sentence and `@example` that names a leap code. Find them with
  `grep -rnE "M[0-9]{2}L|comes? (first|before)|number of the month after" src/calendrical src/types`.
- Two sentences each of the four `monthCode` docs needs, in its own terms: "`MnnL` is the leap month after `Mnn`;
  `M00L` opens the year." and "Almanacs print it under the name or number of the month after it, so `M05L` is their leap
  sixth month." For Hindu also: "In `vikram-kartikadi` the year starts at `M08`, and in `vikram-purnimanta` the leap month
  sits inside the common month, so sorting by code does not give date order there."
- The `overflow` option docs (add, subtract) say a missing leap month moves "to the common month of the same number". Now:
  "to the common month after it".
- Tests and rows: `src/test/computedCalendar/{tibetan,mongolian,nepalSambat,hinduLunisolar}Rows.ts` and
  cores, the unit tests beside the files above, `bench/`, changesets `tibetan-and-mongolian-calendar-dates.md` and
  `hindu-and-nepali-calendar-dates.md`. Convert old codes by the rule (`MnnL` to `M(nn-1)L`), never by rerunning the
  code and pasting its output.

Expected (old code in brackets; dates from the shipped code, whose days are already tested against
almanacs and Janson, [arXiv:1401.6285](https://arxiv.org/abs/1401.6285)):

| Call | Result |
| --- | --- |
| Tibetan (Phugpa) `2024-07-06` | `M05L` (was `M06L`) |
| the same, +1 year | `2025-07-25`, unchanged |
| the same to `2024-08-05`, unit `month` | `P1M`, unchanged |
| Tibetan `2000-02-06`, `2019-02-05` | `M00L` day 1 (was `M01L`), the New Year |
| Mongolian `2006-01-30` | `M00L` day 1 |
| Mongolian `2024-12-31` | `M11L` day 1 (was `M12L`); +1 month is `2025-01-30`, `M12` day 1 |
| Hindu `2026-05-17`, all three reckonings | `M02L` shukla 1 (was `M03L`) |
| Hindu `shaka-amanta` `2029-03-16` | 1951 `M00L` shukla 1, `dayOfYear` 1 |
| Nepal Sambat `2026-05-17` | `M07L` (was `M08L`) |
| build with a leap code the year lacks | `""` |
| add with `overflow: "reject"` into a year without the leap month | `""` |
| build with `M00` , `M12L`, `M13L`, `m02L`, `M2L` | `""` |

Also a property test per calendar over its whole test span: inside one year the codes ascend by `monthCodeKey` when
listed by date (`shaka-amanta`, Tibetan, Mongolian, Nepal Sambat). Leap months in span: Tibetan 78 touching civil 1900 to
2110, New Year ones 1935, 1954, 2000, 2019, 2065, 2084; Mongolian New Year ones 1922, 1941, 1987, 2006, 2052, 2071;
Hindu 51, of which `M00L` in Shaka 1951, 1970, 1989, 2008, 2027.

Burmese, Thai, Lao, Khmer, Vietnamese, Japanese, `chinese`, `dangi` and `hebrew` already follow the rule. Do not touch them.

## A2: Baháʼí

Ayyám-i-Há is `M19`, ʿAláʾ is `M20`. Codes equal ordinals, so `ordinalOf` in
`src/internal/computedCalendar/bahai.ts` loses its leap branch and `monthCodeOf` its special case. Year
lengths, ordinals and arithmetic do not change.

Files with `M18L` or the old `M19`: `src/internal/computedCalendar/bahai{,.test}.ts`,
`src/types/bahai-calendar-date.ts`, `src/calendrical/bahai/**`, `src/test/computedCalendar/{bahaiRows,bahaiCore,bahaiWorldCentreRows}.ts`,
`skills/gmt-arithmetic/references/computed-calendars.md`, `skills/_artifacts/domain_map.yaml`,
`.changeset/bahai-calendar-dates.md`. **`M19` alone changes meaning**, so read each use; do not replace blindly.

Docs, in the type and in build and convert: "Ayyám-i-Há occurs every year, so it has a plain code, `M19`. The community
counts ʿAláʾ as the 19th month; its code here is `M20`, because Ayyám-i-Há has a code of its own."

Expected: in every year `M19` has 4 or 5 days and `M20` 19; `M18L` gives `""` from the builder; day 5 of `M19` plus one
year into a year with four such days gives day 4 (`constrain`) or `""` (`reject`), as it does today under the old code.

## Done when

- [ ] `grep -rn "M18L\|leapFirst" packages/gmt .changeset` finds nothing but the refusal test.
- [ ] Each table row above is a test; each changed date-to-code row cites its almanac as before.
- [ ] Changesets of the four calendars and Baháʼí describe the new codes. They are unreleased, so no "breaking" note.
