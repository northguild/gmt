# Slice 4: wording in the guide, the tools, the chat and one slide

Findings A9, A10, A11, B-F5, B-F6, B-F9 to B-F11, C-F1, C-F3 to C-F5, C-F8, C-F9, C-F11, C-F13, C-F14,
C-F16 to C-F19. Paths are under `apps/dox/src/`; "guide" is
`content/docs/guides/core-date-operations/calendar-systems.mdx`; line numbers are from before slices 1 to 3.
**Shares files with** slice 2 (`tools/*.mdx`) and 3 (guide, `lib/calendar-introductions.ts`).

Use the exact text below unless a source contradicts it. Then stop and report. Open every link once. Use the
`plain-english` skill.

## 1. Wrong facts

| Where | Change |
| --- | --- |
| guide:550-551 (C-F16) | "West Bengal's Bengali calendar is astronomical, a different calculation, so its dates can differ. GMT computes it in the `hindu-solar` module, with the rule `"bengali"`." Link the module and When Each Solar Month Begins |
| `tools/bangla-anniversary-dates.mdx:33` | "No tool here computes it" becomes: "[When Each Solar Month Begins](/tools/when-each-solar-month-begins/) shows its month starts" |
| `lib/calendar-introductions.ts` (bangla), `tools/bangla-rule-split.mdx:35`, `tools/printed-bangla-date-check.mdx:31`, `lib/printed-bangla-date-check.ts:52` | The same pointer. Update the pinned text in `printed-bangla-date-check.test.ts:48`; keep the rule in `bangla-words.test.ts:25-28` |
| `slides/give-me-temporal/calendars.ts` `NEXT_CALENDARS`, `nextCalendars` (C-F17) | See section 4 |

## 2. Whose calendar it is

| Finding | Where | Text or rule |
| --- | --- | --- |
| C-F1, A9 | guide:646 | "This is the Nanakshahi calendar of 2003, also called Mool Nanakshahi. Another calendar has been published under the same name since 2010, and Sikh communities keep one or the other. GMT computes the 2003 one." Link one opened source for each: the 2003 text the library cites, and for the other the [2017 report](https://www.tribuneindia.com/news/archive/community/nanakshahi-calendar-released-374766). The page names no body; the links do |
| C-F19 | `lib/chat-constants.ts:1299,1305` | Both starters say "in the Nanakshahi calendar of 2003" |
| C-F8, C-F18, A10 | guide:574-616, and the three Zoroastrian tool pages through slice 2's evidence note | "Many Parsis keep Shahenshahi ([source](https://www.avesta.org/zcal.html)). Kadmi began with a group in Surat in 1746 that took up the count then used in Iran (same source), and some in Yazd keep it ([Kadva, p. 4](https://www.zoroastrian.ru/files/users/user5/bastani-3758-3768-zre.pdf)). Fasli comes from a society founded in Bombay in 1906 and gained ground in Iran after 1930 (same page). A family or community may differ, so ask." Do not write that Fasli is Iran's calendar |
| C-F4 | `tools/india-and-nepal-day-by-day.mdx:3,21`, `chat-constants.ts:1251,1263,1269`, `lib/dox-tool-schemas.ts:3886` | "India's calendar" becomes "the Hindu lunisolar calendar", and names the reckoning where one is used. India's civil calendar is `indian`; say so once |
| C-F4 | guide:671 heading | "Hindu and Nepali calendars", keeping the old anchor id. Several tools link the anchors below it |
| C-F5 | guide, under Hindu lunisolar and Hindu solar | "GMT uses one published method: the Indian Calendar Reform Committee's, with sunrise at its Central Station. Regional almanacs use other places and methods, so a printed date can differ by a day or a month." Take the wording from the library's JSDoc. Never write "Ujjain" |
| C-F9 | guide:103, `tools/crescent-month-starts.mdx:3,33,47`, `lib/crescent-month-starts.ts` labels | "the Umm al-Qura calendar, Saudi Arabia's civil calendar". It is one country's, not the reference for the rest |
| C-F11 | guide:306-343, `chat-constants.ts:1137,1143,1149,1155`, `data/core-topics.ts` | "Burmese calendar" for the calendar, "Myanmar" for the country. Say once in the guide: "Burmese is the calendar's name in English; Myanmar is the country" |
| C-F14 | guide:831, `data/javanese-names.ts:90` `RULE_NOTE` | "Mangkunegaran court" becomes "Mangkunegaran palace" |
| A11 | guide:755 and 799 sections, `tools/ten-weeks-side-by-side.mdx`, `tools/weton-wheel.mdx` | One line in each, naming the other: "Bali's five-day week, `pancawara`, is the same week Java calls `pasaran`" |

## 3. Limits and parsing

- **C-F3, A3**, guide:286 and the Vietnamese paragraph in `lib/calendar-introductions.ts`: "Months start
  at UTC+7. Northern Vietnam has counted this way since 1968 and all of Vietnam since 1976. Until then
  Southern Vietnam counted at UTC+8, so four of its months between 1968 and 1975 start a day later, Tết of
  1968 and 1969 among them. For those dates use the `chinese` calendar." The introduction may carry a
  shorter form. Name no decree. Confirm the four months with the library's test before publishing.
- **B-F5, B-F11**, `guides/core-date-operations/parsing.mdx`, after the `locale` paragraph (about l.127):
  "Some locales use a calendar of their own: `fa-IR` writes Persian years and `th-TH` Buddhist ones. The text
  does not say which calendar its year is in, so the parsers return `""` for these locales until you name
  one. `fa-IR-u-ca-gregory` reads `۲۰۲۴` as 2024; `fa-IR-u-ca-persian` reads `۱۴۰۳` as a Persian year." One
  code block with three calls, results run against the build. `month-day-values.mdx:58-72` gets one
  sentence and a link. First confirm what the parsers do with no locale at all.
- **B-F6**, the guide's annotations section: a formatter prints in the calendar its locale names, so
  `formatDate("2024-03-20[u-ca=hebrew]", "en", …)` gives `""` and `en-u-ca-hebrew` gives "10 Adar II 5784".
- **B-F9**: the guide's list of ids for `convertDateToCalendar` includes `chinese` and `dangi`.
- **B-F10**, guide:99-106: print the Persian and dangi ranges beside Umm al-Qura's, from `CALENDAR_FACTS`
  (slice 2). Add once: "CLDR now writes Hijri where this page writes Islamic", if the owner keeps "Islamic".
- **Dangi**, guide: "Dangi is the traditional Korean calendar; Koreans call it 음력, the lunar calendar."
- **C-F13**: guide:232 heading uses U+02BC ("Baháʼí dates"). Replace the ASCII apostrophe in "Baháʼu'lláh"
  with U+02BC in every Dox file that `grep -rln "ʼu'" apps/dox/src` lists, chat schemas included.

## 4. The slide (C-F17)

`slides/give-me-temporal/calendars.ts` says four calendars are "Coming to GMT". They shipped.

- Delete `NEXT_CALENDARS`. The line becomes generated from slice 1's list: "GMT also computes {n} calendars
  that Temporal does not cover, such as Burmese, Hindu lunisolar, Khmer lunar and Tibetan." The four names are ids whose
  names are read from the list. Rename the export to `moreCalendars`.
- It stays on screen, not only in the notes. `Deck0.astro:67,409` and
  `components/CalendarExperiment.astro` read the same export.
- **The guard.** The present test compares whole labels ("Hindu lunisolar") with the text, so "Hindu" passed.
  Replace it: (a) no slide source holds "Coming to GMT"; (b) every calendar the line names is one GMT ships;
  (c) any text saying a calendar is planned fails when a word of it starts the label or id of a shipped
  calendar. Prove (c) by feeding it the old sentence.

## Tests and acceptance

- [ ] Section 4's guard fails on the old sentence and passes on the new one.
- [ ] A wording test beside `bangla-words.test.ts` covers guide, tools and chat constants: no "India's
      calendar", "India's lunar calendar", "GMT does not compute it", "Myanmar year" or "Bahá’í".
- [ ] Every heading anchor that another page links still resolves.
- [ ] `grep -rn "Coming to GMT" src` finds the guard only.
- [ ] Every code result in changed blocks was run, not typed.
- [ ] The library's JSDoc and skill say the same thing in the same words. Report a difference; do not edit
      `packages/gmt` here.
- [ ] Duplication pass: `/ui-standards` clean; `dox-tester` greps for the West Bengal and Nanakshahi sentences
      typed in more than one `lib/*.ts` file. A sentence used twice in code is one constant.
