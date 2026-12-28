# Slice 9: docs of the computed calendars

Findings A3, A4, A9 to A11, C-F1, C-F3 to C-F8, C-F10 to C-F14, C-F16, C-F18. Paths are under `packages/gmt/src/` unless they start with `skills/` or `.changeset/`; `C/` is
`calendrical/`. **After** 1, 2, 3, 5 and 8 (same files). Mostly text; the only code is two test additions. Use the same words as
[the Dox spec's slice 4](../../../dox/specs/core-136/index.md), so the site and JSDoc agree. No statute, decree or company is named.

## Vietnamese: the southern years (A3, C-F3)

"Months start at UTC+7. Northern Vietnam has counted this way since 1968 and all of Vietnam since 1976. Until then Southern Vietnam counted at UTC+8, so four of its months between 1968 and 1975 start
a day later, Tết of 1968 and 1969 among them. For those dates use the `chinese` calendar."

Files: `C/vietnamese/calculate/{addDate,subtractDate,diffDate}*.ts` (about line 20), `C/vietnamese/convert/*.ts` (lines 7 and 15), comments in `internal/lunisolar/vietnamYears.ts:7` and
`internal/computedCalendar/vietnamese.ts:3,10`, `.changeset/vietnamese-calendar-dates.md:5`, the skill, lines 26 and 27.

Test, both sides of each claim: month starts `vietnamese` / `chinese`: `1968-01-29`/`30`, `1969-02-16`/`17`, `1974-12-13`/`14`, `1975-04-11`/`12`. Sources:
[Ho Ngoc Duc](https://web.archive.org/web/2016/http://www.informatik.uni-leipzig.de/~duc/amlich/histcal.html);
[Aslaksen, pp. 28-29](https://web.archive.org/web/20190828014234/https://www.math.nus.edu.sg/aslaksen/calendar/cal.pdf). Remove the citation of the Texas Tech page; it did not open.

## Hindu solar, Odia (A4): text only

Not a defect: 93 of 96 month starts agree with *Rashtriya Panchang* over eight editions, and its 1947 Saka edition (p. x) prints 13 April 2025, as GMT does. In the five `C/hindu-solar` files replace "The day changes at midnight here…" with "Each day of the calendar is one ISO date.
The rule that picks a month's first day counts from sunrise, so when the Sun enters the sign between midnight and sunrise, an Odia month starts on the date before." After "four Odia starts printed a day after" add "three of them in the
1941 Saka edition, which prints other months by the rule GMT uses".

## Who uses which version

| Finding | Files | Text |
| --- | --- | --- |
| A9, C-F1 | five in `C/nanakshahi`, changeset, skill | "This is the Nanakshahi calendar of 2003, also called Mool Nanakshahi. Another calendar has been published under the same name since 2010, and Sikh communities keep one or the other. GMT computes the 2003 one." Remove "official" and "Some bodies replaced it". One source for each: Purewal's tables, already in the tests, for 2003; [The Tribune on the release of the amended calendar](https://www.tribuneindia.com/news/archive/community/nanakshahi-calendar-released-374766) for the other. Add `pa-Arab-PK` rows to the locale tests |
| A10, C-F8, C-F18 | `C/zoroastrian/**`, `types/zoroastrian-calendar-date.ts` | `"shahenshahi"`: many Parsis ([Avesta.org](https://www.avesta.org/zcal.html)). `"kadmi"`: kept by some Parsis since the 1740s (same page) and by some in Yazd ([Kadva, p. 4](https://www.zoroastrian.ru/files/users/user5/bastani-3758-3768-zre.pdf)). `"fasli"`: tied to the seasons, introduced in Bombay in 1906, spread in Iran after 1930 (Kadva, p. 4). Never "the calendar of Iran". Order alphabetical, and say no variant is the default |
| C-F5 | `C/hindu-lunisolar/**` | "GMT uses one published method: the Indian Calendar Reform Committee's, with sunrise at its Central Station (82°30′ E, 23°11′ N). Regional almanacs use other places and methods, so a printed date can differ by a day or a month." Never "Ujjain" |
| C-F4 | skill, about line 190 | "India's calendar" goes. India's civil national calendar is `indian` (Saka) |
| C-F6 | `C/tibetan/convert/*.ts` | Phugpa is the reckoning most widely used, inside and outside Tibet ([Janson §1](https://arxiv.org/abs/1401.6285)) |
| C-F7 | `test/localeMatrix.ts:29` | add `bo-IN` beside `bo-CN` |
| C-F10 | Mongolian `calculate`, `convert`, `internal/computedCalendar/mongolian.ts:3` | say of Inner Mongolia only what Janson says, with his "seems" or "reportedly" kept. Re-read the passage and match it |
| C-F12 | `C/hindu-solar`, `types/hindu-solar-calendar-date.ts:2,15` | "Indian solar calendars: regional civil calendars used by people of every faith. The name follows the astronomical literature." The module name stays |
| C-F16 | skill 136-137, `C/bangla/**` | "West Bengal's Bengali calendar is astronomical, a different calculation, so its dates can differ. GMT computes it in the `hindu-solar` module, with the rule `"bengali"`." Check: `2026-04-14` is 30 Chaitra 1432 there |

## Words and characters

- **C-F11:** "Burmese" for the calendar (CLDR's and the literature's name), "Myanmar" for the country, stated once in `convertDateToBurmeseCalendar.ts`. Files: `C/burmese/index.ts:1,3`, `convert…:5,7,17`, `.changeset/burmese-calendar-dates.md:7,11,13`, skill 48. The
  name of a body ("Myanmar Calendar Advisory Board") is kept as it is.
- **C-F13:** the ASCII apostrophe in Baháʼu'lláh becomes U+02BC in every file `grep -rln "ʼu'" src skills ../../.changeset` lists. `grep -rn "Bah[aá]['’]"` finds the other forms.
- **C-F14:** `convertDateToJavaneseCalendar.ts:7,24` "The Mangkunegaran court" becomes "palace"; `grep -rni "court" C/javanese`.
- **A11:** Balinese `pancawara` and Javanese `pasaran` are the same five-day week under two names (Umanis/Legi, Paing/Pahing, Pon, Wage, Kliwon). Both number them 1 to 5 in that order. One line in each type doc names the other.

## References and range on every calendar

Dox copies these. All 27 `convertDateTo…` functions state a range already. Add one line under it: "Checked against: *title*, span." Take titles **only** from what a test, code comment or
the text above cites. Do not add a source nobody opened. A calendar with none says "Computed by rule; no published table was compared."

| Calendar | Line to write |
| --- | --- |
| hindu-lunisolar, hindu-solar | *Rashtriya Panchang*, the editions in the tests |
| japanese-lunisolar, Rokuyō | National Astronomical Observatory of Japan; the 2033 choice as its doc already states |
| javanese, weton | the sources in its test comments, with their years |
| khmer, lao, thai | what the tests cite; when that is an untitled holiday list, the publisher and years. No title: the "by rule" line |
| mongolian, tibetan | Janson, arXiv:1401.6285; Mongolian New Years 1989 to 2026 |
| nanakshahi | Purewal's 2003 tables (two archived PDFs in the tests) |
| nepal-sambat | 730 days published by Nepal's calendar committee, `2025-04-14` to `2027-04-13` |
| vietnamese | the two sources above, for 1968 to 1975 |
| zoroastrian | avesta.org New Years, 2016 to 2021 |
| balinese-pawukon | the published 2026 list in the tests |
| bangla, bikram-sambat, burmese, islamic-crescent, maya, revised-julian | as their docs and tests state |
| armenian, bahai, julian | by rule |

If a reference in the tests has no title or URL, add it there first. Nothing may be cited in JSDoc that a test does not check.

## Done when

- `grep -rnE "India's calendar|Ujjain|Spring day|ʼu'" packages/gmt .changeset` finds nothing in story files; `bo-IN` and `pa-Arab-PK` rows pass.
- Every convert function has a range line and a "Checked against" or "by rule" line; a source test holds this (read the files, as the repo's other source tests do) so a new calendar cannot miss it.
- `skills/gmt-arithmetic/references/computed-calendars.md` reads the same as JSDoc for every row above, including slices 1 to 5.
