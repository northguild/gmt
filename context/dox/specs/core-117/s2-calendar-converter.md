# Slice 2 — Calendar Converter

Index: [index.md](./index.md). Waits for library slice 4 (formatting from twins). Slice 4 needs
slice 2 of the library. Page: `/tools/calendar-converter/`.

## What the reader does

They pick an ISO date, one of the 16 calendars and a locale. They read:

- the date's fields in that calendar;
- the RFC 9557 string GMT writes;
- the date's text in the locale;
- the date rebuilt from those fields.

Beside GMT's fields, they see the browser's built-in Temporal for the same date, if it has one.

## Sections

1. **Controls.** `dateInput` (ISO date), a `select` of calendar ids, a `select` of locales and the
   presets.
   - The calendar options are `CALENDAR_SYSTEMS` (new shared, below), all 16, in library order.
     The option text is the id itself, as the library writes it. The site adds no display names.
   - The locale options are `CONVERTER_LOCALES`.
2. **Plates** (`signalPlates`, pinned with `justify-content: space-between`):
   - "Written as": `convertDateToCalendar(iso, id)`.
   - "Year": `parseYearFromCalendarDate`.
   - "Month code": `parseMonthCodeFromCalendarDate`.
   - "Day": `parseDayFromCalendarDate`.
   - "Era": `parseEraFromCalendarDate` and `parseEraYearFromCalendarDate`, or the words "no era" when
     the library returned `""` for a date it accepted (`isValidCalendarDate` is true).

   Samples: the widest string `convertDateToCalendar` can write for these ids. It is measured at
   mount over `CALENDAR_SYSTEMS` at `+275760-09-13`, never typed in. Values use tabular figures and
   do not wrap.
3. **Reads as** (a card with a full bevelled border):
   - `formatDate(iso, locale, { calendar: id, dateStyle: "long" })`;
   - under it, the `month` part of `formatDateToParts` with the same arguments, so the reader sees
     the leap marker (`閏`, `윤`, `bis`) in the month text exactly when the month code ends in `L`.

   The site never adds or checks a marker; it shows the two library answers side by side. The
   card's height is set by ghosts measured over the preset locales.
4. **Back from fields** (a card with a full bevelled border):
   - `buildCalendarDateFromYear(year, monthCode, day, id)`;
   - and, only when section 2 returned an era, `buildCalendarDateFromEra(era, eraYear, monthCode, day, id)`;
   - each followed by "same date" or "differs": whether the string it returned equals the "Written
     as" string.

   With no era, the era row reads "no era: built from the year only". The row stays laid out.
5. **Your browser's Temporal** (a card with a full bevelled border):
   - `nativeTemporal()` from slice 1;
   - `PlainDate.from(iso).withCalendar(id)` gives `toString()`, `year`, `monthCode`, `day` and,
     where it has them, `era` and `eraYear`;
   - each field reads `same` or `differs` against the GMT plate.

   With no native Temporal: "This browser has no built-in Temporal", and nothing else. A native
   call that throws reads "refused".
6. **Calls** (`codeFrame` in a `disclosure`).

A date the library refuses (typed text) shows NO SIGNAL across the plates. The native card then
shows nothing, because nothing was asked.

## Shared calendar list

`src/lib/calendar-systems.ts`:

```ts
import type { CalendarSystem } from "@northguild/gmt";
export const CALENDAR_SYSTEMS = [/* the 16 ids */] as const satisfies readonly CalendarSystem[];
// Fails astro check when the library adds an id the list lacks.
type Missing = Exclude<CalendarSystem, (typeof CALENDAR_SYSTEMS)[number]>;
const complete: [Missing] extends [never] ? true : Missing = true;
```

- A type-only import, as `holiday-rule-builder.ts` does it. The module has no value import from
  gmt, so it stays off the polyfill.
- `holiday-rule-builder-mount.ts` drops its `CALENDARS` list and uses `CALENDAR_SYSTEMS`. Its
  select keeps its current order and its current first option (`islamic-umalqura`); the order is
  passed in as data from that feature. Its tests pass, and its select gains `chinese` and `dangi`
  (owner question 2).
- `calendar-systems.test.ts` asserts the length equals the count the generated corpus gives for
  `CalendarSystem`'s members, read from the corpus. It never asserts a literal 16.

## Presets (feature file `src/lib/calendar-converter-presets.ts`)

| id | ISO date | calendar | locale | Why |
| --- | --- | --- | --- | --- |
| `chinese-control` | 2024-07-10 | chinese | `zh` | a date every host reads the same way |
| `chinese-leap` | 1917-03-23 | chinese | `zh` | a leap month's first day, which some hosts read as the next month |
| `dangi-month` | 2017-02-26 | dangi | `ko` | a first day some hosts read as the last day of the month before |
| `hebrew-leap` | 2024-02-10 | hebrew | `he` | Adar I, a leap month code in another calendar |
| `persian-new-year` | 2025-03-21 | persian | `fa` | Nowruz |
| `japanese-era` | 2019-05-01 | japanese | `ja` | the first day of an era |

- The descriptions name no host, engine or ICU version.
- The preset test asserts nothing typed about the result. It calls the library and checks only the
  claim each row makes: a leap preset's month code ends in `L`, and the era preset has an era.

## Files

| File | Layer |
| --- | --- |
| `src/lib/calendar-systems.ts` (+ test) | shared, new |
| `src/lib/holiday-rule-builder-mount.ts` | changed: uses `CALENDAR_SYSTEMS` |
| `src/lib/calendar-converter.ts` (+ test) | feature: pure facts `buildModel(lib, native, state)`, args, `permalinkOf` |
| `src/lib/calendar-converter-presets.ts` | feature |
| `src/lib/calendar-converter-mount.ts` (+ `.test.tsx`) | feature |
| `src/widgets/tools/calendar-converter.module.css` | feature |
| `src/components/CalendarConverter.astro` | feature |
| `src/content/docs/tools/calendar-converter.mdx` | feature, `industries: [core]` |
| `src/lib/webmcp/tools/calendar-converter.ts` (+ test) | feature |
| chat registry rows | shared lists, appended |

It reuses `loadCalendarLib` and `nativeTemporal` from slice 1 unchanged.

## Chat

- Schema `calendarConverter`: `{ date?: string, calendar?: z.enum(CALENDAR_SYSTEMS), locale?: string, preset?: string }`.
  The date is passed as typed. Never supply a calendar the reader did not name.
- Starter card: "What is 10 July 2024 in the Chinese calendar?". Seed:
  `{ date: "2024-07-10", calendar: "chinese" }`. Appended.
- `Call when`: convert a date to another calendar, Hebrew, Persian, Islamic, Japanese era,
  Buddhist, Ethiopic, Chinese or Korean calendar date, month code.
- Permalink: `?w=calendar-converter&wa={"date":…,"calendar":…,"locale":…}`.

## Page text (MDX)

`ToolLayout`, use case "A date in another calendar". The keypoint: the string keeps ISO digits and
names the calendar in its annotation (RFC 9557 §3.3). Chinese and Korean dates are the same on
every machine. "How it works" pastes each function's results from `dist`. It links the calendar
guide and the Lunar New Year Finder.

## Definition of done

- All 16 ids appear in the select, from `CALENDAR_SYSTEMS`. A mount test walks every id for one
  ISO date and asserts that each plate shows what the library returns for that id.
- Mount tests: with no native Temporal, the native card reads only "This browser has no built-in
  Temporal". With a fake native that agrees, every field reads `same`. With one that differs in
  `day`, only the day reads `differs`. Signals are aborted in `afterEach`.
- **Hold-still browser test** (`scripts/calendar-converter-holds.browser.test.ts`). It runs at
  300, 390, 1280 and 1440 px, in both themes. It switches through every calendar id and every
  preset locale, and checks that each plate and card stays within 0.5 px of its starting width and
  height.
- The Holiday Rule Builder's tests pass, and the grep for a second calendar id list finds none.
- `MOUNTS`, `heavy` and forced-colours rules updated.
- Duplication pass ([index](./index.md#definition-of-done-story)). Own tests, lint and
  `astro check` only.
