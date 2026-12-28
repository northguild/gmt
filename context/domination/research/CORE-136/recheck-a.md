# Recheck of spike A, and an audit of the four new calendars

Code read: main at 2f59538e. Paths are under `packages/gmt/src/` unless they say otherwise. "Probe"
means a throwaway script run against the source. No source file was changed.

Labels: **verified** = run or read here; **inferred** = follows from what was read but was not run;
**unverified** = the source could not be opened.

## 1. Findings A1 to A8 on the current code

| Id | State | Where now | Do the four new calendars share it? |
| --- | --- | --- | --- |
| A1 leap month code on two sides of `Mnn` | still present | `internal/computedCalendar/monthCode.ts:48` (`leapFirstMonthCodeKey`), used by `kalacakra.ts:26,324` (Tibetan, Mongolian) and `tithiMonths.ts:16,326` (Nepal Sambat, Hindu lunisolar) | No. None has leap months |
| A2 Baháʼí `M18L` for days that come every year | still present | `internal/computedCalendar/bahai.ts:3,81,176,290`; docs in `calendrical/bahai/calculate/*` | No. Zoroastrian Gatha days are `M13`, as the spec does for coptic |
| A3 Vietnamese 1968 to 1975 is Hanoi's calendar only | still present | `calendrical/vietnamese/convert/convertDateToVietnameseCalendar.ts:7,12,15`; `internal/lunisolar/vietnamYears.ts:7` | No |
| A4 Odia rule | **not a defect**; one doc line is unclear | section 3 | No |
| A5 Hindu lunisolar arithmetic takes no reckoning | still present, and **now a proved wrong result** for `"vikram-purnimanta"` | `calendrical/hindu-lunisolar/calculate/{add,subtract,diff}*.ts:11` | No. Zoroastrian and Javanese pass their variant to add, subtract and diff |
| A6 result fields differ | still present | `types/*-calendar-date.ts`, matrix in section 5 | **Yes.** Zoroastrian, Nanakshahi and Javanese have no `monthsInYear` |
| A7 holiday kinds cover two computed calendars | still present | `internal/holidayRules.ts:79,184-187,265-266,283-284,486-494`; `types/holiday-rule.ts:94,108` | **Yes.** No kind for any of them |
| A8 variant names differ | still present | matrix in section 5 | **Yes.** Two more names: `variant` (Zoroastrian), `kurup` (Javanese). Eight names in all |

### A1, one point the fix must decide

If the leap codes move to the spec's side, Hindu `"vikram-purnimanta"` needs a decision. There the
leap month sits inside the ordinary month: krishna of `Mnn`, then both halves of the leap month, then
shukla of `Mnn`. No code can put it cleanly before or after. Recommended: one code for the leap month
in all three reckonings, named for the month before it, and one doc line on the order.

Source: a code `MnnL` is a leap month inserted after month nn
(https://tc39.es/proposal-intl-era-monthcode/, section 4.1.14).

## 2. A5, settled by probe

The docs say: "every reckoning labels the same days, so the result is the same under each". This is
true for two reckonings and false for the third.

Every start from 1983-04-14 to 2123-03-27 was run with +1, -1 and +3 years. Each result was compared
with what the reckoning's own labels and the documented constrain rule give.

| Case | shaka-amanta | vikram-kartikadi | vikram-purnimanta |
| --- | --- | --- | --- |
| The same label exists in the target year | 0 differ | 0 differ | 0 differ |
| Krishna start in a leap month that the target year lacks | 0 differ | 0 differ | **all differ, by a month** (748 starts at +1 year) |
| The target tithi is skipped, next to a month boundary | 0 differ | 0 differ | **216 differ by a day** at +1 year |

Examples in `"vikram-purnimanta"` (verified):

- `1985-08-01` is 2042 `M05L` krishna 1. Add one year: GMT gives `1986-08-20`, which is 2043 `M06`
  krishna 1. The documented rule ("`MnnL` becomes `Mnn`") gives `1986-07-22`, 2043 `M05` krishna 1.
- Diff has the same fault. From `1985-08-01` to `1986-07-22` in years gives `"P12M"`, and to
  `1986-08-20` gives `"P1Y"`.
- `1984-01-19` is 2040 `M11` krishna 1. Add one year: GMT gives `1985-01-07` (`M10` shukla 15); the
  labels give `1985-01-08` (`M11` krishna 2).
- `overflow: "reject"` on `1985-08-01` gives `""`, which is right in every reckoning.

Fix: add a required `reckoning` to `addDateInHinduLunisolarCalendar`,
`subtractDateInHinduLunisolarCalendar` and `diffDateAsDurationInHinduLunisolarCalendar`, in the same
place as the other calendars: `(value, units, reckoning, options)`. Constrain by the months of that
reckoning. Delete the sentence at line 11 of the three files.

## 3. A4, the Odia solar rule

**Result: the rule in the code is right. Do not change it.** The spike misread the almanac.

The spike took 14 April 2025 for the Odia month start. In the _Rashtriya Panchang_ for 1947 Saka,
14 April 2025 is the start of the **all-India** Kali year (page ix). The Odia column is on page x, and
it prints **13 April 2025** (verified: page rendered and read). The daily page also puts "Mesa
Samkranti (Odisha)" on Sunday 13 April. The code gives `2025-04-13`.

Eight editions were downloaded and opened: 1940 to 1942 and 1944 to 1948 Saka (April 2018 to March
2021, April 2022 to March 2027).
Address: `https://packolkata.imd.gov.in/download/EnglishRP2526.zip`, with the two years in the name.
The column is headed "Punjab, Haryana etc. and Odisha (Solar)". Each edition gives 12 starts: 96.

| Rule | Agree | Misses |
| --- | --- | --- |
| Sankranti's day, sunrise to sunrise at Bhubaneswar (the code) | **93 of 96** | 3 |
| Sankranti's day, midnight to midnight (the spike's proposal) | 80 of 95 | 15 |
| The day after the sunrise day | 3 of 95 | 92 |

The first row is GMT's own output against the print. The other two rows use the time of the Sun's
entry that the same edition prints. One entry (August 2026) was not found in the text, so they have
95. One printed day label (August 2018) was read a day early; the computed entry corrected it.

The three misses are all in one edition, 1941 Saka:

| Printed start | GMT | Sun's entry, printed | Sunrise day | Midnight day |
| --- | --- | --- | --- | --- |
| 2019-10-18 | 2019-10-17 | 2019-10-18 01:03 | 17 October | 18 October |
| 2019-11-17 | 2019-11-16 | 2019-11-17 00:51 | 16 November | 17 November |
| 2020-01-15 | 2020-01-14 | 2020-01-15 02:08 | 14 January | 15 January |

That edition contradicts itself. For Sravana 2019 the entry is 17 July at 04:34 and it prints 16 July,
which is the sunrise day. Later editions print the sunrise day for the same months: 17 October 2023
(entry 18 October 01:30), 16 November 2023 (17 November 01:19) and 14 January 2024 (15 January 02:44).
So no one rule fits that edition, and the midnight rule breaks 15 starts that now agree and mends 3.

The fourth known miss, 2017-04-14 (GMT 04-13), is in the 1939 Saka Sanskrit edition. **Unverified
here**: that scan was not opened, and neither were the 1906 and 1914 Saka editions behind the older
test rows.

Exact fix, in docs only:

1. In the five files of `calendrical/hindu-solar`, replace "The day changes at midnight here, as
   printed dates do, so one day of the calendar is one ISO day." with: "Each day of the calendar is
   one ISO date. The rule that picks a month's first day counts from sunrise, so when the Sun enters
   the sign between midnight and sunrise, an Odia month starts on the date before."
2. In the same files, extend "four Odia starts printed a day after": "three of them are in the 1941
   Saka edition, which prints other months by the rule GMT uses."
3. No change to `internal/lunisolar/hinduSolarMonths.ts` or `scripts/hindu-years.py`.

## 4. The four new calendars

### Accuracy

A probe ran each day from 1937 to 2052 through convert and build for six counts (three Zoroastrian,
Nanakshahi, two Javanese): 252,000 reads. Every date came back unchanged, and `dayOfYear` and the
year moved by one with no gap. Zero faults (verified).

| Calendar | Checked against | Result |
| --- | --- | --- |
| Zoroastrian | https://www.avesta.org/zcal.html, New Year in 2016 to 2021 for three calendars. Compared in full for 2016, 2019, 2020 and 2021 | 12 of 12 agree (such as 2020: 21 March, 16 August, 17 July) |
| Zoroastrian, `"fasli"` | https://avesta.org/zcal2026.pdf, summary of holy days | Sadeh 24 January, Farvardin 19 on 8 April, Tiragan 1 July, Gatha days from 16 March and 26 December agree. Mihragan is printed 1 October and the rule gives 2 October; the test file already records this |
| Zoroastrian, rules | https://zanc.org/zcal/zcal.html | Agrees: 365-day years with five Gathas, last added month in 1129, day from sunrise, a Fasli leap day |
| Nanakshahi | https://web.archive.org/web/20161123090331/http://www.purewal.biz/fixed_sangrand_dates.pdf | All 12 month starts agree |
| Nanakshahi, lengths and year number | https://web.archive.org/web/20161123081826/http://www.purewal.biz/Gurbani_and_Nanakshahi_Calendar.pdf | Agrees: five months of 31 days, seven of 30, the last 31 when it holds a leap February; year 536 from 14 March 2004 |
| Javanese, year and week | https://www.kratonjogja.id/ragam/21-kalender-jawa-sultan-agungan/ | Agrees: long years 2, 5 and 8, the extra day in Besar, 120-year kurup. "1 Sura of an Alip year is always Tuesday Pon": 15 of 15 in `"asapon"`. Wednesday Wage in `"aboge"`: 30 of 30 |
| Javanese, dates | https://rri.co.id/en/art-and-culture/1816601/yogyakarta-s-garebeg-mulud-2025-features-once-in-eight-year-rituals and https://www.cnnindonesia.com/nasional/20260617095452-20-1369876/cerita-dari-dualisme-prosesi-1-suro-gegara-konflik-takhta-keraton-solo | Garebeg Mulud 5 September 2025 in Dal 1959, and the eve of 1 Suro 1960 on 16 June 2026: both agree |
| Balinese Pawukon | https://www.detik.com/bali/berita/d-8293016/jadwal-lengkap-hari-raya-hindu-sepanjang-tahun-2026-menurut-kalender-bali | Galungan 17 June, Kuningan 27 June and Saraswati 4 April 2026 agree |

Unverified: the 1-, 2- and 10-day Pawukon weeks (their published rule was not opened), Proudfoot's
Javanese page, the 1956 Yogyakarta book, and the SGPC introduction (a scan with no text).

Open in the sources, and already stated in the code: two dates printed in 1937 and 1940 are a day
behind the `"asapon"` rule. The palace page ends `"asapon"` at "1987 J / 2053 M". Its ranges share
their end years with the next range, and 120 years from 1867 end with 1986, so GMT's last day,
`2052-08-25`, fits. The CE year on the page does not; the same line has a clear slip for Aboge.

### Contract

The four follow the shared contract (verified by reading and by probe):

- Names, argument order, `null` and `""` for bad input, no default variant, and JSDoc shape match.
- An unknown or missing variant gives `null`. So do null, undefined, a number, a date-time and
  `2026-02-30`.
- The documented range ends are exact. `1936-03-23` and `2052-08-26` are `null` in `"asapon"`,
  `1819-10-19` is `null` in `"aboge"`, and the rest run to both Temporal limits.
- Fasli day 6 of `M13` plus one year clamps to day 5, and is `""` with `"reject"`. Nanakshahi 31 Phagun
  acts the same way with day 30.
- Pawukon has no year, so it has no build-by-year, add or diff. That is right, not a gap.

### New findings

**A9. Nanakshahi docs do not say whose calendar this is.** Doc gap, medium. The five files of
`calendrical/nanakshahi` (`convertDateToNanakshahiCalendar.ts:17-21`) say "Some bodies replaced it in
2010". A caller cannot tell that the calendar now released by the Shiromani Gurdwara Parbandhak
Committee (SGPC) is the amended one, whose months start on other dates. Source:
https://www.tribuneindia.com/news/archive/community/nanakshahi-calendar-released-374766 (SGPC and the
Akal Takht released it; first introduced in 2003, amended in 2010). Fix: name both, and say that GMT
gives the 2003 calendar, called Mool Nanakshahi.

**A10. Zoroastrian docs do not say who keeps each variant.** Doc gap, low to medium.
`convertDateToZoroastrianCalendar.ts:18-22` gives the day rule only. The choice has no default, so the
caller needs it. The sources opened support this:

- Shahenshahi: many Parsis (https://www.avesta.org/zcal.html).
- Kadmi: priests and laymen of Surat took up the Iranian count in 1746 (same page). Yazd still keeps
  it (Kadva, page 4,
  https://www.zoroastrian.ru/files/users/user5/bastani-3758-3768-zre.pdf).
- Fasli: a seasonal-year society founded in Bombay in 1906; it gained ground in Iran after 1930 (Kadva,
  page 4). Kadva titles the calendar "Fasli/Bastani".

**Unverified:** whether Iran's Zoroastrians keep 21 March in a year such as 2024, when the civil new
year was 20 March. Kadva is compiled in India and follows the 21 March rule. The one page found with
an "Iranian" date (https://www.reonline.org.uk/festivals-calendar/khordad-sal/) prints 25 March 2027
for 6 Farvardin, and `"fasli"` gives 26 March. The test file already sets that page aside, because
its pages disagree with each other. So do not write that `"fasli"` is the calendar of Iran.

**A11. One five-day week has two names.** Inconsistency, low. The Balinese result says `pancawara` and
the Javanese result says `pasaran`; both share one core (`internal/computedCalendar/pancawara.ts`) and
number the days 1 to 5 alike. Each is the community's own word. Keep both. Add a line to each doc that
names the other.

## 5. Matrix of all calendars under `calendrical/`

"Std" = convert, build by year, add, subtract, diff. All variant arguments are required and come after
the value. "Missing" is measured against Temporal's set: `year`, `month`, `monthCode`, `day`,
`dayOfYear`, `daysInMonth`, `daysInYear`, `monthsInYear`, `inLeapYear`. "All" = `-271821-04-19` to
`+275760-09-13`.

| Calendar | Functions | Variant argument | Add, diff | Extra or leap month | Missing fields | Documented range |
| --- | --- | --- | --- | --- | --- | --- |
| armenian | std | none | yes | `M13`, every year | `monthsInYear` | All |
| bahai | std + `birthOfTheBab`, `birthOfBahaullah` | none | yes | `M18L`, every year (A2) | `monthsInYear` | 2015-03-21 to 2205-03-20 |
| balinese-pawukon | convert, find on or after, find on or before | none | no | none | no year, by design | All |
| bangla | std | `rule` | yes | none | `monthsInYear` | All |
| bikram-sambat | std | none | yes | none | `monthsInYear` | 1943-04-14 to 2123-04-15 |
| burmese | std | none | yes | `M03L` before `M04` | none | 1855-04-15 to +275760-09-13 |
| hindu-lunisolar | std | `reckoning`, on convert and build only (A5) | yes | `MnnL` before `Mnn` (A1) | `month`, `daysInMonth` | 1983-04-14 to 2123-03-27 |
| hindu-solar | std | `rule` | yes | none | `monthsInYear` | odia, tamil 1983-04-14 to 2123-04-15; bengali 1983-04-15 to 2123-04-16; malayalam 1983-08-17 to 2123-08-18 |
| islamic-crescent | std | `criterion`, plus `options.monthStarts` | yes | none | `monthsInYear`, `inLeapYear` | 1438 to 1631 AH; exact ends depend on the criterion |
| japanese-lunisolar | std + `convertDateToRokuyo` | `resolution` | yes | `MnnL` after `Mnn` | none | 1888-02-12 to 2103-02-06 |
| javanese | std + weton convert and two finders | `kurup` | yes | none | `monthsInYear` | asapon 1936-03-24 to 2052-08-25; aboge from 1819-10-20 |
| julian | std + era build, format | none | yes | none | `monthsInYear` | All |
| khmer-lunar | std | none | yes | `M07L` before `M08` | none | from 1912-12-10 |
| lao-lunar | std | none | yes | `M07L` before `M08` | none | from 1954-11-26 |
| maya | Long Count, Tzolkʼin, Haab, Calendar Round | `correlation` | no | none | no year, by design | All |
| mongolian | std | none | yes | `MnnL` before `Mnn` (A1) | none | from 1747-02-10 |
| nanakshahi | std | none | yes | none | `monthsInYear` | All |
| nepal-sambat | std | none | yes | `MnnL` before `Mnn` (A1) | `month`, `daysInMonth`; three others can be `null` | 2025-04-14 to 2028-10-18 |
| revised-julian | std + era build, format | none | yes | none | `monthsInYear` | All |
| thai-lunar | std | none | yes | `M07L` before `M08` | none | from 1991-12-07 |
| tibetan | std | none | yes | `MnnL` before `Mnn` (A1) | none | from 1447-01-26 |
| vietnamese | std | none | yes | `MnnL` after `Mnn` | none | All |
| zoroastrian | std | `variant` | yes | `M13`, every year; Fasli leap day is `M13` 6 | `monthsInYear` | All |

Two facts the matrix shows:

- Ten calendars lack only `monthsInYear`: Armenian, Baháʼí, Bangla, Bikram Sambat, Hindu solar,
  Javanese, Julian, Nanakshahi, Revised Julian and Zoroastrian. It is a constant in each (12, 13 or
  20), so the fix is cheap. Islamic crescent also lacks `inLeapYear`.
- `M07L` before `M08` follows the spec's rule: it comes after `M07`. `M08L` before `M08` does not.
