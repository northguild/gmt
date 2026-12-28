# CORE-136 spike C: sensitivity and neutrality in calendar features

Scope: the JSDoc and public names in `packages/gmt/src/calendrical/**`, the calendar parts of `packages/gmt/src/calendar/**` and `packages/gmt/src/internal/`, the pending `.changeset/*.md` files, the TanStack Intent skills, both READMEs, the Dox guide, tool pages and chat starters (`apps/dox/src/lib/chat-constants.ts`), and issues 670 to 673.

**Not swept** (time cap): the slides (`slides/give-me-temporal`, `Kicker.astro`), `calendar-systems.mdx` lines 573 to 818, and the tool pages rokuyo, maya, new-year-inside-tagu, watat-year-map, bangla and nineteen-day-year. The chat starters for those tools were checked and are neutral.

Nothing in the sweep is offensive. Every finding is one of three kinds: **takes a side** (it picks one community, church, state or almanac over its peers), **unsourced or objectivity** (a claim is stronger than its source), or **wording**.

Each entry gives the location, why it matters with a source, and a proposed neutral wording. The findings are numbered from F1 by order of weight.

---

## Takes a side

### F1. Issue #671 Nanakshahi: one side of a live dispute under the bare name

- **Location:**
  - #671 title and line 2: "The Nanakshahi calendar sets Sikh festival dates. The version adopted in 2003, often called Mool Nanakshahi…"
  - line 8: "The 2003 Nanakshahi calendar"
  - line 18 (out of scope): "the calendar the Shiromani Gurdwara Parbandhak Committee (SGPC) has published since 2010 under the same name"
  - line 15: locale `pa-IN` only
- **Why it matters:**
  - Sikh bodies are split on which calendar is "Nanakshahi".
  - The SGPC, and the Akal Takht that issues the calendar each year, follow the amended version (2003, amended in 2010).
  - The Pakistan SGPC and several diaspora and Delhi bodies follow the 2003 original.
  - Calling the 2003 text "the Nanakshahi calendar", and the version the Akal Takht issues "the calendar … under the same name", picks a side.
  - Both sources the issue cites (Purewal; the Sikh Research Journal) argue for the 2003 version.
  - `pa-IN` only also leaves out Punjabi in Shahmukhi (`pa-Arab-PK`), the script of the Pakistani community that keeps the 2003 calendar.
- **Sources:**
  - Tribune India, "SGPC to follow Nanakshahi calendar": "an amended version of the original Nanakshahi calendar introduced in 2003, which was further amended in 2010"
    https://www.tribuneindia.com/news/archive/sgpc-follow-nanakshahi-calendar-558016
  - Tribune India, "Akal Takht releases Nanakshahi calendar"
    https://www.tribuneindia.com/news/amritsar/akal-takht-releases-nanakshahi-calendar
  - Dawn, on the Pakistan Sikh Gurdwara Prabandhak Committee keeping the original
    https://www.dawn.com/news/1170098
- **Proposed wording:**
  - Title: "Nanakshahi calendar dates (2003 version)".
  - Body: "Sikh bodies keep two calendars under the name Nanakshahi. The 2003 version fixes every month on a Gregorian date. The version the SGPC and the Akal Takht have issued since 2010 starts its months on Bikrami solar dates. GMT computes the 2003 version, and every function name and doc says so. It does not compute the 2010 version, because no published rule for its month starts was found."
  - Use "the version the SGPC publishes" in place of "under the same name".
  - Add a source from the other side, the Akal Takht's yearly release, beside Purewal.
  - Either add `pa-Arab-PK` beside `pa-IN`, or say why only `pa-IN` is tested.
  - Function names should carry the version (`…Nanakshahi2003…`, or a required `version: "2003"` option), so that adding the 2010 version later breaks no name.
- **Recorded rung:** the dispute is between religious bodies of equal standing, so no rung decides it. The rule "the caller names the variant; GMT sets no default" applies.

### F2. `easterSunday` and `easterRelative` default to the Western computus

- **Location:**
  - `packages/gmt/src/calendar/rules/easterSunday.ts:7`, `:32-34` and `:44`: `computus` defaults to `"gregorian"`
  - `packages/gmt/src/calendar/types/holiday-rule.ts:136-138`: `@defaultValue "gregorian"`
  - `packages/gmt/src/calendar/holidayDates.ts:36`: "by the Gregorian method (or `computus: \"julian\"`)"
- **Why it matters:**
  - Western and Eastern churches compute Easter differently, and no body speaks for both.
  - The WCC/MECC Aleppo consultation (1997) proposed a common date. Its statement is a proposal, not an agreed rule, so there is still no shared authority.
  - A default makes the Western date the norm and the Orthodox date the exception. This breaks the house rule "where a community has variants, the caller names one".
- **Sources:**
  - WCC, "Towards a common date for Easter" (Aleppo, 1997)
    https://www.oikoumene.org/resources/documents/towards-a-common-date-for-easter
  - Anglican News, 1997
    https://anglicannews.org/news/1997/04/churches-discuss-date-of-easter.aspx
- **Proposed fix:**
  - Make `computus` required on `easterSunday` and on the `easterRelative` rule kind. Breaking changes are allowed in this release.
  - JSDoc: "`computus` names the Easter rule: `\"gregorian\"` (the rule of the Western churches) or `\"julian\"` (the rule of most Eastern Orthodox churches). It has no default."
  - Replace line 36 of `holidayDates.ts` with "by the named computus".

### F3. Vietnamese: "since 1968" tells only North Vietnam's history

- **Location:**
  - "Before 1968 the year, month and day are those of the Chinese calendar" appears in:
    - `packages/gmt/src/calendrical/vietnamese/convertDateToVietnameseCalendar.ts:15`
    - `buildDateFromVietnameseCalendarYear.ts:15`
    - `addDateInVietnameseCalendar.ts:20`
    - `subtractDateInVietnameseCalendar.ts:20`
    - `diffDateAsDurationInVietnameseCalendar.ts:19`
  - `convertDateToVietnameseCalendar.ts:7`: "UTC+7, the time of Hanoi"
  - `.changeset/vietnamese-calendar-dates.md`: "the rule in use since 1968"
  - `packages/gmt/skills/gmt-arithmetic/references/computed-calendars.md:26-30`
- **Why it matters:**
  - The decree that moved the lunar calendar to UTC+7 (8 August 1967) applied in the North (the DRV).
  - South Vietnam kept the UTC+8 reckoning until 1975.
  - The two calendars split at once: Tết 1968 fell on 29 January in the North and on 30 January in the South. This is part of why the Tết Offensive began on different nights.
  - Calling the Hanoi rule simply "the rule since 1968" writes the Southern calendar out of 1968 to 1975.
  - This is also a correctness question. For Southern dates from 1968 to 1975, the library gives the Northern date. **Handed to spike A** to check against printed Southern almanacs.
- **Sources:**
  - US Army history, "A new year and a new war: the Tet Offensive 1968" (the one-day split)
    https://www.army.mil/article/6995/a_new_year_and_a_new_war_the_tet_offensive_1968
  - Texas Tech Vietnam Center, Hieu presentation on the 1967 calendar change. The fetch failed on a certificate error; the cited claim comes from search excerpts and needs reading before anyone quotes it.
    https://www.vietnam.ttu.edu/events/presentations/5b-Hieu.pdf
- **Proposed wording:** "Months start at UTC+7. North Vietnam adopted this in 1968, and all of Vietnam has used it since 1976. Before 1968, and in South Vietnam until 1975, months started at UTC+8, the same as the Chinese calendar. Before 1968 this function gives the UTC+8 dates. For 1968 to 1975 it gives the UTC+7 dates, which can differ from Southern almanacs by a day." The second half depends on what spike A finds.
- Changeset: "the UTC+7 rule, used in the North from 1968 and nationwide since 1976".

### F4. "India's calendar" for one religion's lunisolar reckoning

- **Location:**
  - `apps/dox/src/content/docs/tools/india-and-nepal-day-by-day.mdx:3`: "Set India's printed lunar days beside Nepal's"
  - same file, line 21: "India's calendar, read here with months ending at the new moon"
  - chat starters, `apps/dox/src/lib/chat-constants.ts`:
    - line 1203: "two month names in India's lunar calendar"
    - line 1215: "the solar months of India and Nepal"
    - line 1221: "India and Nepal print different lunar days"
  - skill `packages/gmt/skills/gmt-arithmetic/references/computed-calendars.md:142`: "The Hindu lunisolar and solar calendars of India"
- **Why it matters:**
  - India is a secular state with many faiths.
  - Its national civil calendar is the Saka calendar, which already has a CLDR and Temporal id (`indian`).
  - Calling the Hindu lunisolar reckoning "India's calendar" (a) treats one faith's calendar as the country's, and (b) clashes with the `indian` id, so a reader can confuse the two.
  - The skill line also leaves out Nepal and the diaspora, who keep the same calendar family.
  - On the other side, Bikram Sambat really is Nepal's official civil calendar, so "Nepal's" is accurate there.
- **Proposed wording:**
  - Line 3: "Set the Hindu lunisolar days printed in India beside those printed in Nepal".
  - Line 21: "the Hindu lunisolar calendar as Indian almanacs print it, with months ending at the new moon (amanta)".
  - Chat starters: "two month names in the Hindu lunisolar calendar", "the Hindu solar months in India and Nepal", "India's and Nepal's almanacs print different lunar days".
  - Skill line 142: "The Hindu lunisolar and solar calendars, kept in India, Nepal and the diaspora".

### F5. Hindu lunisolar: one state almanac's method presented as the religion's calendar

- **Location:**
  - `packages/gmt/src/calendrical/hindu-lunisolar/addDateInHinduLunisolarCalendar.ts:25`, `diffDateAsDurationInHinduLunisolarCalendar.ts:23` and `subtractDateInHinduLunisolarCalendar.ts:26`: "Calendar Reform Committee (1955), for its Central Station"
  - the namespace name `hindu-lunisolar`, with no qualifier
- **Why it matters:**
  - The 1955 committee's rules underlie India's Rashtriya Panchang.
  - Many Hindu almanacs (panchangs) in India and Nepal compute by other siddhantas and other reference places. They print different days, which is exactly what F4's tool shows.
  - Naming the committee is good sourcing. The issue is that it reads as *the* Hindu calendar, not one peer computation among several.
- **Proposed wording** (namespace JSDoc and convert/build): "Computes the Hindu lunisolar calendar by the rules of India's Calendar Reform Committee (1955), at its Central Station (Ujjain), as the Rashtriya Panchang does. Other almanacs use other rules and places and can print a different day; each is a valid reading."

### F6. Tibetan: one exile institute named as the reference

- **Location:** `packages/gmt/src/calendrical/tibetan/convertDateToTibetanCalendar.ts:13` and `buildDateFromTibetanCalendarYear.ts:25`: "the Phugpa form, which the Men-Tsee-Khang almanacs follow"
- **Why it matters:**
  - Phugpa almanacs are also printed inside Tibet, for example by the Lhasa Mentsikhang.
  - Naming only the Dharamsala Men-Tsee-Khang ties the computation to the exile government's side of a political divide.
  - Janson describes Phugpa by how widely it is used, not by one institution.
- **Source:** Svante Janson, "Tibetan calendar mathematics", arXiv:1401.6285, §1. Phugpa "is the version followed by e.g. the Dalai Lama"; the versions are "in use today by different groups inside and outside Tibet".
  https://arxiv.org/abs/1401.6285
- **Proposed wording:** "the Phugpa form, the version most widely used inside and outside Tibet (Janson, Tibetan calendar mathematics, §1)". If the oracle rows come from Men-Tsee-Khang almanacs, say that in the test file, not in the public JSDoc.

### F7. Tibetan locale: only `bo-CN`

- **Location:** `packages/gmt/src/test/localeMatrix.ts:29` (`boCN: "bo-CN"`) and `:87-88` (zone `Asia/Shanghai`, "Tibet keeps +08:00 all year"); `.changeset/tibetan-mongolian-calendar-dates.md`
- **Why it matters:**
  - CLDR has both `bo-CN` and `bo-IN`.
  - Testing only `bo-CN` frames written Tibetan as a locale of China and leaves out the Tibetan-speaking communities in India and Nepal that the F6 almanacs serve.
  - The zone comment is factually fine.
- **Proposed fix:** add `bo-IN` (zone `Asia/Kolkata`), or test bare `bo`. In the changeset, name the locale as "Tibetan (`bo`)".

### F8. Issue #670 Zoroastrian: Parsi-only locale

- **Location:** #670 line 21: "add `gu-IN` … It is the matrix's first locale in Gujarati script"
- **Why it matters:**
  - Kadmi and Shahenshahi are kept mainly by Parsis in India.
  - Fasli-type calendars are also kept by Iranian Zoroastrians.
  - The issue's own sources include a *Bastani* (Iranian) calendar (zoroastrian.ru), and `fa-IR` is already in the matrix.
  - Testing only Gujarati frames the calendar as Parsi.
- **Proposed fix:**
  - Run the Zoroastrian tests on `fa-IR` as well as `gu-IN`.
  - In the docs, say who keeps each variant: "Shahenshahi and Kadmi are kept mainly by Parsis in India; Fasli by some Parsis and, in a closely related form, by Zoroastrians in Iran."
  - The last clause needs a primary source before it ships; the Bastani pdf the issue cites is the place to start.
- The Kadmi / Shahenshahi / Fasli table order is chronological (Kadmi is the epoch, Shahenshahi is defined as Kadmi + 30). That is a defensible order. Keep it, and say in the docs that it is chronological.

---

## Unsourced or objectivity

### F9. Umm al-Qura used as the example of an Islamic date, unlabelled

- **Location:**
  - `packages/gmt/src/calendar/types/holiday-rule.ts:37-38`: "(1 Shawwal in `islamic-umalqura`)"
  - `apps/dox/src/content/docs/tools/crescent-month-starts.mdx:33`: "the Umm al-Qura calendar"
- **Why it matters:**
  - Umm al-Qura is Saudi Arabia's civil calendar.
  - Most Muslim countries and communities set Eid al-Fitr by sighting or by their own criterion.
  - An unlabelled 1 Shawwal example suggests a single Eid date.
  - Line 47 of the same file already offers the `dates` kind "for sightings". The calendarFixed example should point there.
- **Proposed wording:**
  - Line 37: "(1 Shawwal in `islamic-umalqura`, Saudi Arabia's civil calendar; where a community sets the day by sighting, use the `dates` kind)".
  - Crescent page: "Saudi Arabia's Umm al-Qura calendar".

### F10. Mongolian: the hedged source stated as fact

- **Location:** "not the Chinese-style calendar of Inner Mongolia" appears in:
  - `packages/gmt/src/calendrical/mongolian/convertDateToMongolianCalendar.ts:14`
  - `buildDateFromMongolianCalendarYear.ts:26`
  - `addDateInMongolianCalendar.ts:24`
  - `diffDateAsDurationInMongolianCalendar.ts:21`
  - `subtractDateInMongolianCalendar.ts:25`
- **Why it matters:**
  - Janson App. A.11 says Inner Mongolia "follows the yellow system", which "seems to be a version of the Chinese calendar (or astrology) rather than the Tibetan".
  - The JSDoc drops the hedge, and "Chinese-style" applied to Inner Mongolia's practice can read as political.
- **Proposed wording:** "not the 'yellow' calendar followed in Inner Mongolia, which Janson (App. A.11) describes as probably a form of the Chinese calendar".

---

## Wording

### F11. Burmese and Myanmar used interchangeably

- **Location:**
  - The function names say Burmese.
  - `convertDateToBurmeseCalendar.ts:5`: "Burmese (Myanmar) calendar"
  - add/diff/subtract lines 22-24: "Myanmar Calendar Advisory Board's rule"
  - `burmese/index.ts`: "Myanmar-calendar month names", "Myanmar Era"
  - `.changeset/burmese-calendar-dates.md`
  - `apps/dox/src/content/docs/guides/core-date-operations/calendar-systems.mdx:305-318`
  - chat starters `chat-constants.ts:1089`, `1095`, `1101` and `1107`
- **Why it matters:**
  - "Burmese" and "Myanmar" are themselves politically loaded: the 1989 renaming.
  - Using both at random looks careless, not neutral.
  - The country's own bodies say "Myanmar calendar" and "Myanmar Era".
  - "Burmese" also names one ethnic group (Bamar), while the calendar is national. Shan, Mon and Rakhine people keep it too.
- **Proposed fix:**
  - Keep the function names; they are public API and the renaming question is the owner's.
  - In prose, use one form everywhere: "the Myanmar (Burmese) calendar" on first mention and "the Myanmar calendar" after that. Keep "Myanmar Era (ME)".
  - Add one line to the guide: "GMT's function names say Burmese; the calendar is Myanmar's national calendar, kept by all its peoples."

### F12. `hindu-solar` named for a religion, described as Indian, and covering civil calendars of all faiths

- **Location:**
  - The namespace is `hindu-solar`.
  - The JSDoc says "an Indian solar calendar": `convertDateToHinduSolarCalendar.ts:9`, `buildDateFromHinduSolarCalendarYear.ts:6`, add/subtract `:8`, diff `:8`.
  - The rules `"bengali" | "malayalam" | "odia" | "tamil"` are regional civil calendars that people of every faith use (for example, Pohela Boishakh and Vishu are civic new years).
- **Proposed wording:** "a solar calendar of South Asia, of the family Calendrical Calculations calls the Hindu solar calendar. The `rule` names the regional calendar: Bengali, Malayalam, Odia or Tamil. Each is kept as a civil calendar in its region." Keep the API name, and give the term's source.

### F13. The Baháʼí names mix three apostrophe characters

- **Location:**
  - The heading at `calendar-systems.mdx:231` uses U+2019 (`Bahá’í`), while the body uses U+02BC.
  - "Baháʼu'lláh" is written as U+02BC followed by ASCII `'` (bytes `…cabc 75 27 6c…`). It appears at:
    - `packages/gmt/src/calendrical/bahai/rules/birthOfBahaullah.ts:5`
    - `packages/gmt/src/internal/bahaiHolyDays.ts:41`
    - `packages/gmt/src/test/computedCalendar/bahaiWorldCentreRows.ts:7`
    - `.changeset/bahai-calendar-dates.md:11`
    - `apps/dox/src/content/docs/tools/index.mdx:53`
    - `tools/twin-birthdays-finder.mdx:3, 22, 41`
    - `reference/calendrical/bahai/birthOfBahaullah.mdx:3, 4, 20`
    - `reference/calendrical/index.mdx:22`
    - `reference/calendrical/bahai/index.mdx:12`
    - `TwinBirthdaysFinder.astro:5`
    - `dox-tool-schemas.ts:3321-3322`
    - `twin-birthdays-finder-view.ts:164`
    - `twin-birthdays-finder-mount.ts:5`
    - `twin-birthdays-finder-read.ts:63`
    - `nineteen-day-year-read.ts:76`
    - `webmcp/tools/twin-birthdays-finder.ts:3`
  - Chat starters 1053 and 1065 use U+02BC.
- **Why it matters:**
  - The name of a faith's founder is spelled three ways.
  - The community's own site uses U+2019 in both places: "Bahá’u’lláh", "Bahá’í".
    https://www.bahai.org/bahaullah/
- **Proposed fix:** one character in both apostrophes of every Baháʼí name. Either follow bahai.org (U+2019), or keep the house U+02BC but use it in both places (`Baháʼuʼlláh`). Never ASCII. A grep for `ʼu'` finds every case.

### F14. Issue #673 Javanese: "courts" reads as law courts

- **Location:** #673 lines 16, 28, 29, 31: "The courts did not follow one rule before 1936", "the courts adopted it at different times", "the Mangkunegaran court"
- **Why it matters:** the issue means the palaces (kraton). A reader can take "courts" as judicial courts, which would wrongly suggest a legal authority. Line 2 already says "palaces".
- **Proposed wording:** "the palaces (kraton)" throughout, and "the Mangkunegaran palace".
- "before 1936": the Asapon epoch (1 Sura 1867 = 24 March 1936) is sourced to the Yogyakarta palace page. The claim that the palaces had no common rule before then needs its own citation, from Proudfoot or the theses, or it should be cut.

### F15. `buildBusinessCalendar` example: "Winter day" and "Spring day"

- **Location:** `packages/gmt/src/calendar/buildBusinessCalendar.ts:47`: 25 December named "Winter day", 1 May named "Spring day".
- **Why it matters:** this is not offensive. But renaming Christmas and May Day avoids naming them, and that reads as odd. On 25 December, "Winter" is also wrong for the Southern Hemisphere.
- **Proposed wording:** use neutral real names ("Christmas Day", "Labour Day"), or use labels with no meaning ("Holiday A"). The Riyadh and Kigali examples elsewhere already show that real names are fine.

---

## Done well (keep)

- **The caller names every variant**, with no default: Islamic crescent criterion ("authorities use different rules"), Maya correlation, Bangla rule by year, Thai/Lao/Khmer reckoning, and the Javanese kurup and Zoroastrian variant in #673 and #670. F2 is the one place this slips.
- **Bangla:** Bangladesh and West Bengal are named as two rules by year. No statute is cited.
- **Thai, Lao and Khmer:** "Each country announces its own holy days. This result is not an official calendar." `holy-day-across-three-calendars.mdx` orders the lanes alphabetically and gives each country's own spelling.
- **Baháʼí:** cites the Universal House of Justice message of 10 July 2014, the faith's own authority. "Work … closed on both days" matches the suspension of work on holy days.
- **Nepal Sambat** is "kept by the Newar people". **Bikram Sambat** says plainly that dates ahead are predictions.
- **Japanese rokuyō** is called a folk custom, and "no public body decides it".
- **Maya** uses U+02BC correctly, and the correlation is required.
- **Julian and Revised Julian:** eras are `ce` and `bce`, with `ad` and `bc` as aliases. "Milanković, adopted 1923" is sourced.
- **The Armenian docs** are neutral.
- **The `roc` id:** the docs use the Temporal id only. The CLDR alias `taiwan` appears only as a rejected input, so the docs take no position on what the era is called.
- **Business calendars** require `weekend`. The examples include `Asia/Riyadh` with a Friday and Saturday weekend, and Kigali's Liberation Day, so they are not West-led.
- **Crescent tools:** the examples are Kuala Lumpur, Cape Town and 60°N, and they cite Malaysia's e-solat.
- **`india-and-nepal-day-by-day.mdx:31`:** "Each calendar is read by its own method, and both are good readings." This is the model for F4 and F5.
- **`losar-and-tsagaan-sar.mdx:31`:** "Losar is a family of New Years… regional New Years kept on other days are not shown."
- **`four-moon-days-planner.mdx:33`:** "A community may keep a day by its own printed calendar."
- **No statute, section or docket** turned up anywhere in the sweep. No business wording turned up either.

## Handed to other spikes

- **Spike A:** check the Vietnamese dates from 1968 to 1975 against Southern (UTC+8) almanacs (F3), and whether the Mongolian computation's scope statement holds (F10).
